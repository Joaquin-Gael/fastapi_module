from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional

from uuid import UUID

from core import SessionDep
from core.spi.base.users import SPIBaseUsers
from core.auth.keep_secret import read_token
from core.utils.logger import get_logger

logger = get_logger()

security = HTTPBearer(auto_error=False)

spi_users = SPIBaseUsers()

async def get_current_user(
        session: SessionDep,
        credentials: HTTPAuthorizationCredentials = Depends(security),
) -> spi_users.user_class:
    """
    Dependencia para obtener el usuario actual desde el token JWT.
    Se usa como: current_user: CurrentUser = Depends(get_current_user)
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token no proporcionado",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        
        if not credentials:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="No credenciales precentadas"
            )

        #logger.debug(f"credenciales del usuario: {credentials.credentials.split(",")[0]}")

        user_data = await read_token(credentials.credentials.strip().split(",")[0])

        user = await spi_users.get_by_id(UUID(user_data["uid"]), session)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado"
            )

        if not user.active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Usuario inactivo"
            )

        return user

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token inválido o expirado: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_optional_user(
        session: SessionDep,
        credentials: HTTPAuthorizationCredentials = Depends(security),
) -> Optional[spi_users.user_class]:
    """
    Dependencia opcional - retorna None si no hay token válido.
    Útil para endpoints públicos que pueden comportarse diferente si hay auth.
    """
    try:
        return await get_current_user(session, credentials)
    except HTTPException:
        return None
