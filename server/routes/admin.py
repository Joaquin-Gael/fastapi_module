"""Rutas del panel de administración.

Capa fina: valida HTTP, delega en ``SPIAdmin`` y serializa. La lógica de
negocio (autorización, reglas de usuarios, registry, logs) vive en
``core/spi/base/admin.py``. Los ``AdminError`` se traducen a HTTP/JSON por el
handler global registrado en ``server/main.py``.
"""
from typing import Any

from fastapi import APIRouter, Depends, Form, status, Request
from pydantic import BaseModel, create_model, Field
from pydantic.fields import FieldInfo

from core import SessionDep
from core.database.main import get_session
from core.auth.dependencies import get_current_user
from core.spi.base.admin import SPIAdmin
from core.utils.logger import get_logger
from core.utils.async_runner import run_async
from core.auth.decorators import require_auth_atts
from core.utils.tables import get_model_by_name
from libs.fastapi_crudrouter.core.sqlmodel_async import SQLModelAsyncCRUDRouter

from server.forms.logs import LogsFilterForm
from server.schemas.base.admin import UserListResponse, UserUpdateRequest
from server.schemas.base.logs import BaseLogSchema
from server.schemas.base.main import BaseSchema


logger = get_logger(__name__)

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)

spi_admin = SPIAdmin()


def create_field_from_info(info: FieldInfo) -> tuple[Any|None, FieldInfo]:
    return info.annotation, info


def create_model_schema(model_data: dict):
    model_sql = get_model_by_name(model_data["table_name"])
    fields: dict[str, FieldInfo] = model_sql.model_fields
    schema = create_model(
        model_data["name"] + "Schema",
        **{
            k: create_field_from_info(fields[k]) for k in model_data["fields"]
        },
        __config__=BaseSchema.model_config
    )
    return schema


models_routers = [
    SQLModelAsyncCRUDRouter(
        schema=create_model_schema(m),
        db_model=get_model_by_name(m["table_name"]),
        prefix=f"/{m["table_name"]}",
        tags=["Admin-"+m["object_name"]],
        db=get_session,
        route_decorator={
            "get_all_route":require_auth_atts(groups=["admin"]),
            "create_route":require_auth_atts(groups=["admin"]),
            "delete_all_route":require_auth_atts(groups=["admin"]),
            "get_one_route":require_auth_atts(groups=["admin"]),
            "update_route":require_auth_atts(groups=["admin"]),
            "delete_one_route":require_auth_atts(groups=["admin"]),
        },
        paginate=50
    )
    for m in run_async(spi_admin.get_members(refresh=True))
]


async def require_admin(
    session: SessionDep,
    current_user=Depends(get_current_user),
):
    """Exige que el usuario autenticado sea administrador."""
    return await spi_admin.require_admin(current_user, session)


def _user_response(user) -> UserListResponse:
    return UserListResponse(
        id=str(user.id),
        name=user.name,
        email=str(user.email),
        active=user.active,
    )


# ===== Registry de modelos =====


@router.get("/test")
async def test() -> dict|str:
    a = create_model_schema((await spi_admin.get_members())[0])
    logger.debug(f"Type: {type(a)}")
    logger.debug(f"Fields: {a.metadata.schema}")
    logger.debug(f"{a.model_fields}")
    return str(a)


@router.get("/")
@require_auth_atts(groups=["admin"])
async def models(
        request: Request,
        session: SessionDep,
        user= Depends(get_current_user),
        refresh: bool = False
) -> list[dict]:
    """Modelos registrados en el admin (Redis o data/register.json)."""
    return await spi_admin.get_members(refresh=refresh)


@router.post("/logs")
async def read_logs(
    session: SessionDep,
    filter_form: LogsFilterForm = Form(...),
    current_user=Depends(require_admin),
):
    logs = await spi_admin.read_logs(
        session,
        offset=filter_form.offset or 0,
        limit=filter_form.limit,
        word_key=filter_form.word_key,
    )
    return [BaseLogSchema.model_validate(log) for log in logs]


# ===== Gestión de usuarios =====


@router.get("/users", response_model=list[UserListResponse])
async def list_users(
    session: SessionDep,
    limit: int = 50,
    offset: int = 0,
    active: bool | None = None,
    current_user=Depends(require_admin),
):
    users = await spi_admin.list_users(
        session, skip=offset, limit=limit, active=active
    )
    return [_user_response(user) for user in users]


@router.get("/users/{user_id}", response_model=UserListResponse)
async def get_user(
    user_id: str,
    session: SessionDep,
    current_user=Depends(require_admin),
):
    return _user_response(await spi_admin.get_user(user_id, session))


@router.patch("/users/{user_id}", response_model=UserListResponse)
async def update_user(
    user_id: str,
    update_data: UserUpdateRequest,
    session: SessionDep,
    current_user=Depends(require_admin),
):
    user = await spi_admin.update_user(
        user_id,
        update_data.model_dump(exclude_unset=True),
        session,
        actor=current_user,
    )
    return _user_response(user)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str,
    session: SessionDep,
    current_user=Depends(require_admin),
):
    """Soft delete: desactiva el usuario."""
    await spi_admin.deactivate_user(user_id, session, actor=current_user)
    return None


for r in models_routers:
    router.include_router(
        router=r
    )