"""Modelo técnico: clave Fernet que rota por fecha.

Cada día tiene su propia clave de cifrado. Se guarda en la DB para poder
descifrar tokens emitidos en fechas anteriores (según su `iat`).
"""
from datetime import date, timedelta

from sqlmodel import Field

from .main import BaseSQLModel
from ...utils.tz import get_now


class EncryptionKey(BaseSQLModel, table=True):
    """Clave Fernet asociada a un día concreto."""

    __tablename__ = "encryption_keys"

    key: str = Field(max_length=128)  # clave Fernet urlsafe-base64 (str)
    day: date = Field(index=True, unique=True)  # fecha a la que aplica

    ttl: float = Field(default=timedelta(days=7).total_seconds())