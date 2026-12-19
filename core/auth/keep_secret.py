from datetime import timedelta
import traceback
import json
import base64
import hashlib
from functools import singledispatch
from json import JSONDecodeError
from typing import TypeVar, Type, Any
from uuid import UUID

from jwt import JWT
from jwt.jwk import jwk_from_dict
from pydantic import BaseModel

from core.config import settings
from cryptography.fernet import Fernet, MultiFernet
from ..utils.logger import get_logger
from ..utils.tz import get_now
from ..spi.base.encryption_key import SPIEncryptionKey


logger = get_logger(__name__)


# Derivamos una clave determinista a partir del initial_secret_key de la configuración
# para que los tokens sean persistentes entre reinicios del servidor.
def _derive_fernet_key(secret: str, salt: str = "auth_salt") -> bytes:
    key = hashlib.pbkdf2_hmac("sha256", secret.encode(), salt.encode(), 100000)
    return base64.urlsafe_b64encode(key[:32])

spi = SPIEncryptionKey(_derive_fernet_key)

_persistent_key = _derive_fernet_key(settings.initial_secret_key)


_jwt = JWT()

encoder_f = MultiFernet(
    fernets=[Fernet(_persistent_key)]
) #TODO: arreglar la clase de MultiFernet para que la encriptacion rote

user_data_template = {
    "uid": "",
    "iat": 0,
    "exp": 0,
    "iss": settings.system_name,
    "sub": "auth",
}


@singledispatch
def encode(data: object) -> bytes:
    try:
        if isinstance(data, BaseModel):
            text = data.model_dump_json()
        else:
            text = json.dumps(data, default=lambda o: o.__dict__, sort_keys=True)
    except TypeError:
        text = str(data)
    return encoder_f.encrypt(text.encode("utf-8"))


@encode.register
def _(data: str) -> bytes:
    return encoder_f.encrypt(data.encode("utf-8"))


@encode.register
def _(data: UUID) -> bytes:
    return encoder_f.encrypt(str(data).encode("utf-8"))


@encode.register
def _(data: BaseModel) -> bytes:
    return encoder_f.encrypt(data.model_dump_json().encode("utf-8"))


@encode.register
def _(data: dict) -> bytes:
    text = json.dumps(data, separators=(",", ":"), sort_keys=True).encode("utf-8")
    return encoder_f.encrypt(text)


T = TypeVar("T")


def decode(data: bytes, dtype: Type[T] | None = None) -> T | Any:
    try:
        plaintext: bytes = encoder_f.decrypt(data)
    except Exception as e:
        logger.error(f"Error decodificando: {e}")
        raise ValueError("Token inválido o expirado") from e

    text = plaintext.decode("utf-8")

    try:
        obj = json.loads(text)
    except JSONDecodeError:
        obj = text

    if dtype is None:
        return obj

    if isinstance(dtype, type) and issubclass(dtype, BaseModel):
        return dtype.model_validate(obj)

    return dtype(obj)

# Firmamos el JWT (usando el initial_secret_key como llave oct)
signing_key = jwk_from_dict(
        {
            "kty": "oct",
            "k": base64.urlsafe_b64encode(
                settings.initial_secret_key.encode()[:32]
            ).decode(),
        }
    )

async def get_token(data: dict) -> str:
    """
    Genera un JWT cuyo contenido (payload) está encriptado.
    """
    try:
        # Encriptamos el contenido real
        encrypted_content = encode(data).decode("utf-8")

        # El payload del JWT solo contiene el dato encriptado
        now_tz = get_now()
        jwt_payload = {
            "pld": encrypted_content,
            "iss": user_data_template["iss"],
            "sub": user_data_template["sub"],
            "iat": int(now_tz.timestamp()),
            "exp": int((now_tz + timedelta(minutes=settings.access_token_expire_minutes)).timestamp()),
        }

        return _jwt.encode(jwt_payload, signing_key, alg=settings.jwt_algorithm)
    except Exception as e:
        logger.error(f"Error generando token: {e}")
        logger.error(traceback.format_exc())
        raise


async def read_token(token: str) -> dict:
    """
    Lee un JWT, verifica su firma y desencripta su contenido.
    """
    try:
        # Verificamos y decodificamos el JWT
        claims = _jwt.decode(token, signing_key, algorithms=[settings.jwt_algorithm])

        # Extraemos y desencriptamos el contenido real
        encrypted_pld: bytes | str | None = claims.get("pld")
        if not encrypted_pld:
            raise ValueError("Token no contiene contenido encriptado")

        decrypted_data = decode(
            encrypted_pld.encode("utf-8") if isinstance(encrypted_pld, str) else encrypted_pld
        )
        return decrypted_data
    except Exception as e:
        logger.error(f"Error leyendo token: {e}")
        logger.error(traceback.format_exc())
        raise ValueError("Token inválido") from e


if __name__ == "__main__":
    pass