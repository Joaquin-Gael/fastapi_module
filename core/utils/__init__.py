#from cachetools import cached, TTLCache
from typing import TypeVar, List, Any

from .async_runner import run_async
from .logger import get_logger, _get_celery_logger
from .tables import get_model_by_name


T = TypeVar("T")

#@cached(cache=TTLCache(maxsize=100_000, ttl=300))
def short(iterable:List[T], field: str|None = None, iz:int|None = None, de:int|None = None) -> None:
    n = len(iterable)
    if n <= 1:
        return None
    iz = 0 if iz is None else iz
    de = (n - 1) if de is None else de
    c = (iz + de) // 2
    if (iterable[de] < iterable[iz]) if field is None else (getattr(iterable[de], field) < getattr(iterable[iz], field)):
        iterable[de], iterable[iz] = iterable[iz], iterable[de]
    if (iterable[iz] > iterable[c]) if field is None else (getattr(iterable[iz], field) > getattr(iterable[c], field)):
        iterable[c], iterable[iz] = iterable[iz], iterable[c]
    if (iterable[de] < iterable[iz]) if field is None else (getattr(iterable[de], field) < getattr(iterable[iz], field)):
        iterable[c], iterable[de] = iterable[de], iterable[c]
    pivot = iterable[c]
    i, j = iz, de
    while i <= j:
        while (iterable[i] < pivot) if field is None else (getattr(iterable[i], field) < getattr(pivot, field)) and i < de:
            i += 1
        while (pivot < iterable[j]) if field is None else (getattr(iterable[j], field) < getattr(pivot, field)) and j > iz:
            j -= 1

        if i <= j:
            iterable[i], iterable[j] = iterable[j], iterable[i]
            i += 1
            j -= 1
    if iz < j:
        short(iterable, field, iz, j)
    if de > i:
        short(iterable, field, i, de)

    return None



def binary_search(
        iterable: List[T],
        value: Any|T,
        field: None|str = None,
) -> T|None:
    n = len(iterable)
    if not n > 1:
        return iterable[0]
    iz, de = 0, n - 1
    while iz < de:
        c = (iz + de) // 2
        c_item = iterable[c]
        eq_item = value == (getattr(c_item, field) if not field is None else c_item)
        lt_item = value < (getattr(c_item, field) if not field is None else c_item)
        if eq_item:
            return c_item
        if lt_item:
            de = c - 1
        else:
            iz = c + 1
    if iz >= de:
        return iterable[iz]
    return None


__all__ = [
    'run_async',
    'get_model_by_name',
    'get_logger',
    '_get_celery_logger',
    'binary_search',
    'short'
]
