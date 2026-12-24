from datetime import datetime as dt, tzinfo
import time
from functools import wraps
from logging import Logger
from typing import SupportsIndex, Self
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from ..config import settings
from .logger import get_logger


logger = get_logger(__file__)


try:
    TZ = ZoneInfo(
        settings.timezone_.replace("\\", "/").strip()
    )
except ZoneInfoNotFoundError as e:
    logger.warning(f"TZ no encontrado: {settings.timezone}")
    TZ = None

def get_now(tz: ZoneInfo|None=None):
    return dt.now(tz=TZ) if tz is None else dt.now(tz=tz)


def sync_timer(logger_timer: Logger = logger):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            start = time.time()
            result = fn(*args, **kwargs)
            end = time.time()
            timestamp = end - start
            logger_timer.debug(f"{timestamp=}")
            return result
        return wrapper
    return decorator

def async_timer(logger_timer: Logger = logger):
    def decorator(fn):
        @wraps(fn)
        async def wrapper(*args, **kwargs):
            start = time.time()
            result = await fn(*args, **kwargs)
            end = time.time()
            timestamp = end - start
            logger_timer.debug(f"{fn.__name__} - {timestamp=}")
            return result
        return wrapper
    return decorator


class datetime(dt):
    def __new__(
        cls,
        year: SupportsIndex,
        month: SupportsIndex,
        day: SupportsIndex,
        hour: SupportsIndex = 0,
        minute: SupportsIndex = 0,
        second: SupportsIndex = 0,
        microsecond: SupportsIndex = 0,
        tzinfo: tzinfo | None = None,
        *,
        fold: int = 0,
    ) -> Self:
        """Construye el datetime aplicando ``TZ`` cuando falta el tzinfo."""
        self = super().__new__(cls, year, month, day, hour, minute, second, microsecond, tzinfo, fold=fold)
        if tzinfo is None:
            self._tzinfo = TZ
        return self