import json
import anyio
from pathlib import Path
from typing import Type, TypeVar

from redis.asyncio import Redis
from sqlmodel import SQLModel

from core.config import settings
from core.utils.logger import _get_stealth_logger


logger = _get_stealth_logger(__name__)

_register_buffer: list[str] = []

# Campos que nunca deben exponerse en el registry del admin (nombres de
# columnas que un CRUD genérico podría listar/serializar).
_SENSITIVE_FIELDS = {
    "password",
    "hash_password",
    "secret",
    "secret_key",
    "token",
    "api_key",
    "private_key",
}


def _build_metadata(
    model: Type[SQLModel],
    tag: str,
    actions: list,
    fields: list,
) -> dict:
    model_name = model.__name__
    table_name = getattr(model, "__tablename__", model_name.lower())

    return {
        "name": model_name,
        "object_name": model_name,
        "model_module": model.__module__,
        "table_name": table_name,
        "admin_url": f"/admin/{table_name}/",
        "tag": tag,
        "actions": actions,
        "fields": [
            field
            for field in model.model_fields.keys()
            if field not in _SENSITIVE_FIELDS and (field in fields or fields == ["*"]) and not field.startswith("_")
        ]
        if hasattr(model, "model_fields")
        else [],
    }


T = TypeVar("T", bound=True)

def register(
    fields=None,
    tag: str = "",
    actions=None,
) -> T:
    """Decorador que registra un modelo en el buffer de admin.

    No se conecta a Redis al importar; solo acumula en memoria.
    Llamar a flush_registry() en el lifespan para volcar a Redis.
    """

    if actions is None:
        actions = ["read", "write", "delete", "update", "export"]
    if fields is None:
        fields = ["*"]

    def wrapper(model: T) -> T:
        try:
            metadata = _build_metadata(model, tag, actions, fields)
            metadata_json = json.dumps(metadata, sort_keys=True)
            if metadata_json not in _register_buffer:
                _register_buffer.append(metadata_json)
        except Exception as e:
            logger.debug(f"Error buffering modelo {model.__name__} en Admin: {e}")
        return model

    return wrapper


async def flush_json_in_data():
    path_data = Path(__file__).parents[3].joinpath(settings.data_source_dir).joinpath("register.json")
    data = {"data":[]}
    async with await anyio.open_file(path_data, "w", encoding="utf-8") as f:
        for m in _register_buffer:
            data["data"].append(
                json.loads(m)
            )
        await f.write(json.dumps(data, sort_keys=True))


async def flush_registry() -> None:
    """Reemplaza atómicamente el set admin:registry en Redis con los modelos
    registrados en este ciclo de import.

    Modelos que fueron removidos del código no quedarán en Redis.
    Debe llamarse una vez en el lifespan de la app, después de importar todos
    los módulos con modelos decorados.
    """
    if not settings.redis_available:
        await flush_json_in_data()
        return
    client = Redis(
        host=settings.redis_host,
        port=settings.redis_port,
        decode_responses=settings.redis_decode_responses,
        username=settings.redis_username,
        password=settings.redis_password,
        db=settings.redis_db[0],
    )
    try:
        async with client.pipeline(transaction=True) as pipe:
            await pipe.delete("admin:registry")
            if _register_buffer:
                pipe.sadd("admin:registry", *_register_buffer)
            await pipe.execute()

        logger.info(f"Admin registry flushed: {len(_register_buffer)} modelo(s) registrados.")
    except Exception as e:
        logger.error(f"Error flushing admin registry a Redis: {e}")
        logger.debug(f"Flushin data in: {settings.data_source_dir}")
        await flush_json_in_data()
    finally:
        await client.close()

if __name__ == "__main__":
    print(Path(__file__).parents[3])
