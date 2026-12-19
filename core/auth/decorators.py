from functools import wraps
from types import CoroutineType
from typing import Callable, Awaitable, Any
from fastapi import Response, Request, HTTPException
from sqlmodel.ext.asyncio.session import AsyncSession
from ..config import settings
from ..models.base.user import User


def require_auth_atts(scopes: list[str] | None = None, groups: list[str] | None = None) -> Callable[..., Callable[..., CoroutineType[Any, Any, Awaitable[Response]]]]:
    def decorator(fn: Callable[[Request, Any], Awaitable[Response]]) -> Callable[
        ..., CoroutineType[Any, Any, Awaitable[Response]]]:
        @wraps(fn)
        async def wrapper(request: Request, *args, **kwargs) -> Awaitable[Response]:
            if not "user" in kwargs.keys() or not "session" in kwargs.keys():
                raise ValueError("No esta en los parametros el valor de 'user' o el de 'session'")
            user: settings.class_user|User = kwargs.get("user")
            session: AsyncSession|None = kwargs.get("session")
            if not session:
                raise HTTPException(status_code=500, detail={"msg": "Not session"})
            if scopes is None and groups is None:
                raise HTTPException(status_code=500, detail={"msg": "Not sense remove 'require_auth_atts'"})
            if groups is None:
                result = await user.has_perms(scopes, session)
            else:
                result = await user.is_in_groups(groups, session, scopes)
            if not result:
                raise HTTPException(status_code=403, detail={"msg": "Not Auth"})
            response = await fn(request, *args, **kwargs)
            return response
        return wrapper
    return decorator