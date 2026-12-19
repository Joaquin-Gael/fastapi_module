import json
from uuid import uuid4

from rich import traceback

from core.cache import rc
from core.spi.base.logs import SPILogs
from core.models.enums.base import LogAction, LogLevel, LogStatus, LogType
from core.utils.logger import _get_stealth_logger
from ...database.main import engine
from sqlmodel.ext.asyncio.session import AsyncSession
from ...config import settings
from ...utils.async_runner import run_async


traceback.install()

logger = _get_stealth_logger(__name__)

spi_logs = SPILogs()


def _safe_enum(enum_cls, value:str|None, default):
    """Retorna el enum correspondiente al valor, o el default si es None o inválido."""
    if value is None:
        return default
    try:
        return enum_cls(value.lower())
    except (ValueError, KeyError):
        return default


async def _async_rsave_log(data: dict):
    try:
        ID_LOG = uuid4()
        key = f"log:{ID_LOG}"
        await rc.set(key, json.dumps(data, default=str))
        await rc.expire(key, 60 * 60 * 24)
    except Exception as e:
        logger.error(f"Error al guardar log en redis: {e}")


async def _async_save_to_db(data: dict):
    """
    Guarda el log en la base de datos usando SPI (correcto según arquitectura).
    """
    try:
        async with AsyncSession(engine) as session:
            await spi_logs.create_log(
                session=session,
                meta=data.get("meta", {}),
                log_type=_safe_enum(LogType, data.get("type"), LogType.NOT_TYPE),
                log_level=_safe_enum(LogLevel, data.get("level"), LogLevel.NOT_LEVEL),
                log_status=_safe_enum(
                    LogStatus, data.get("status"), LogStatus.NOT_STATUS
                ),
                log_action=_safe_enum(
                    LogAction, data.get("action"), LogAction.NOT_REGISTERED
                ),
                assistant_message=data.get("assistant_message", "N/A"),
                source=data.get("source", "N/A"),
                final_message=data.get("final_message", ""),
            )
    except Exception as e:
        logger.error(f"Error interno guardando log en DB: {e}")


if settings.redis_available:
    from .main import make


    @make.task
    def rsave_log(data: dict):
        """Guarda el log en Redis (cola temporal)."""
        try:
            run_async(_async_rsave_log(data))
        except Exception as e:
            logger.error(f"Error al ejecutar tarea rsave_log: {e}")


    @make.task
    def save_log(data: dict):
        """Guarda el log en la base de datos usando SPI."""
        try:
            run_async(_async_save_to_db(data))
        except Exception as e:
            logger.error(f"Error al ejecutar tarea save_log: {e}")
else:
    def rsave_log(data):
        pass

    def save_log(data):
        try:
            run_async(_async_save_to_db(data))
        except Exception as e:
            logger.error(f"Error al ejecutar tarea save_log: {e}")
