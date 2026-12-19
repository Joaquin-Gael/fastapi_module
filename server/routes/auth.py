from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status, Form, Request

from core import SessionDep
from core.models.base.user import User
from core.spi.base.users import SPIBaseUsers
from core.models.base.user import hasher
from core.auth.keep_secret import get_token, read_token
from core.auth.dependencies import get_current_user
from core.utils.logger import get_logger

from server.schemas.base.auth import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    CurrentUser,
)


logger = get_logger("auth router")

router = APIRouter(prefix="/auth", tags=["Auth"])
spi_users = SPIBaseUsers()


@router.post(
    "/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED
)
async def register(request: Request, register_request: Annotated[RegisterRequest, Form(...)], session: SessionDep):
    """Registrar un nuevo usuario"""
    try:
        existing = await spi_users.get_user_by_email(register_request.email, session)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El email ya está registrado",
            )

        new_user = User(
            name=register_request.name,
            email=register_request.email,
            hash_password="None",
            active=True,
        )

        new_user.password = register_request.password

        created_user = await spi_users.save(new_user, session)

        token = await get_token(
            {
                "uid": str(created_user.id),
                "email": created_user.email,
                "name": created_user.name,
            }
        )

        return TokenResponse(access_token=token, token_type="bearer")

    except HTTPException as e:
        logger.debug(f"Error en el register: {e}")
        raise e
    except Exception as e:
        logger.debug(f"Error en el register: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al registrar usuario: {str(e)}",
        )


@router.post("/login", response_model=TokenResponse)
async def login(request: Request, login_request: Annotated[LoginRequest, Form(...)], session: SessionDep):
    """Iniciar sesión y obtener token"""
    try:
        # Buscar usuario por email
        user = await spi_users.get_user_by_email(login_request.email, session)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Credenciales inválidas",
            )

        # Verificar password
        try:
            result = user.verify_password(login_request.password)
            if not result:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail={"msg": "Credenciales invalidas"}
                )
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Credenciales inválidas",
            )

        if not user.active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Usuario inactivo"
            )

        # Generar token
        token = await get_token(
            {"uid": str(user.id), "email": user.email, "name": user.name}
        )

        return TokenResponse(
            access_token=token,
            token_type="bearer"
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al iniciar sesión: {str(e)}",
        )


@router.get("/me", response_model=CurrentUser)
async def get_me(current_user: spi_users.user_class = Depends(get_current_user)):
    """Obtener información del usuario actual"""
    return CurrentUser(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        active=current_user.active,
        scopes=[s.name for s in current_user.scopes],
        groups=[g.name for g in current_user.groups]
    )
