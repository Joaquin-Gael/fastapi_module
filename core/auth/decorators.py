from functools import wraps
from types import CoroutineType
from typing import Callable, Awaitable, Any
from fastapi import Response, Request, HTTPException
from sqlmodel.ext.asyncio.session import AsyncSession
from ..config import settings


def auth_scopes(scopes: list[str]) -> Callable[..., Callable[..., CoroutineType[Any, Any, Awaitable[Response]]]]:
    def decorator(fn: Callable[[Request, Any], Awaitable[Response]]) -> Callable[
        ..., CoroutineType[Any, Any, Awaitable[Response]]]:
        @wraps(fn)
        async def wrapper(request: Request, *args, **kwargs) -> Awaitable[Response]:
            if not "user" in kwargs.keys() or not "session" in kwargs.keys():
                raise ValueError("No esta en los parametros el valor de 'user' o el de 'session'")
            user: settings.class_user = kwargs.get("user")
            session: AsyncSession = kwargs.keys("session")
            result = await user.has_scopes(scopes, session)
            if not result:
                raise HTTPException(status_code=403, detail={"msg": "Not Auth"})
            response = await fn(request, *args, **kwargs)
            return response
        return wrapper
    return decorator