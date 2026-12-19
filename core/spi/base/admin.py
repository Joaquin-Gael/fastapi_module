"""Lógica de negocio del panel de administración.

Las rutas de ``server/routes/admin.py`` solo traducen HTTP -> SPI: acá vive
todo el comportamiento (registry de modelos, autorización y gestión de
usuarios/logs).

Errores de negocio: se lanzan como ``AdminError`` y el handler global de
``server/main.py`` los convierte en respuestas HTTP.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any
from uuid import UUID

from anyio import open_file
from sqlmodel.ext.asyncio.session import AsyncSession

from ...cache import rc
from ...config import settings
from ...models.base import Log
from ...utils import get_logger
from . import ServiceSPI
from .logs import SPILogs
from .users import SPIBaseUsers


logger = get_logger(__name__)

DEFAULT_LIMIT = 50
MAX_LIMIT = 200


class AdminError(Exception):
    """Error de negocio del panel de administración."""

    status_code: int = 400
    detail: str = "Error de administración"

    def __init__(self, detail: str | None = None):
        self.detail = detail or type(self).detail
        super().__init__(self.detail)


class AdminBadRequest(AdminError):
    status_code = 400
    detail = "Solicitud inválida"


class AdminForbidden(AdminError):
    status_code = 403
    detail = "No tenés permisos de administrador"


class AdminNotFound(AdminError):
    status_code = 404
    detail = "Recurso no encontrado"


class AdminConflict(AdminError):
    status_code = 409
    detail = "Conflicto con el estado actual del recurso"


class SPIAdmin(ServiceSPI):
    """Servicio de administración.

    - Registry de modelos (Redis ``admin:registry`` o ``data/register.json``).
    - Autorización de administradores.
    - Gestión de usuarios y lectura de logs.
    """

    REGISTRY_KEY = "admin:registry"
    ADMIN_SCOPE = "admin"

    def __init__(
        self,
        spi_users: SPIBaseUsers | None = None,
        spi_logs: SPILogs | None = None,
        default_limit: int = DEFAULT_LIMIT,
        max_limit: int = MAX_LIMIT,
    ):
        self.spi_users = spi_users or SPIBaseUsers()
        self.spi_logs = spi_logs or SPILogs()
        self.default_limit = default_limit
        self.max_limit = max_limit
        # Cache en memoria del registry. Se llena en el primer ``get_members``;
        # no se toca Redis/FS al importar el módulo.
        self._members: list[dict] = []
        self._members_loaded = False

    # ------------------------------------------------------------------
    # Registry de modelos
    # ------------------------------------------------------------------

    def _registry_file(self) -> Path:
        return Path(__file__).parents[2].joinpath(
            settings.data_source_dir, "register.json"
        )

    async def _read_members_local_file(self) -> list:
        path_file = self._registry_file()
        if not path_file.exists():
            logger.debug(f"Registry local no encontrado: {path_file}")
            return []
        try:
            async with await open_file(path_file, "r", encoding="utf-8") as f:
                buffer = await f.read()
            return json.loads(buffer).get("data", [])
        except (OSError, json.JSONDecodeError) as e:
            logger.error(f"No se pudo leer el registry local {path_file}: {e}")
            return []

    async def _read_registry(self) -> list:
        if settings.redis_available and rc is not None:
            try:
                return list(await rc.smembers(self.REGISTRY_KEY))
            except Exception as e:
                logger.error(f"No se pudo leer '{self.REGISTRY_KEY}' de Redis: {e}")
        return await self._read_members_local_file()

    @staticmethod
    def _parse_members(raw_members: list | None) -> list[dict]:
        result: list[dict] = []
        for raw in raw_members or []:
            try:
                data = json.loads(raw) if isinstance(raw, (str, bytes, bytearray)) else dict(raw)
                data.pop("model_module", None)
                result.append(data)
            except (json.JSONDecodeError, TypeError, ValueError) as e:
                logger.error(f"No se pudo parsear el modelo {raw!r}: {e}")
        return result

    async def get_members(self, refresh: bool = False) -> list[dict]:
        """Modelos registrados en el admin (con cache en memoria)."""
        if refresh or not self._members_loaded:
            self._members = self._parse_members(await self._read_registry())
            self._members_loaded = True
        return self._members

    @property
    def members(self) -> list[dict]:
        """Última lista cargada, sin consultar Redis/FS."""
        return self._members

    def invalidate_members(self) -> None:
        """Fuerza a recargar el registry en la próxima llamada."""
        self._members_loaded = False

    # ------------------------------------------------------------------
    # Autorización
    # ------------------------------------------------------------------

    async def is_admin(self, user: Any, session: AsyncSession) -> bool:
        """Admin si es el email inicial configurado o tiene el scope ``admin``."""
        if user is None:
            return False

        email = getattr(user, "email", None)
        if email and str(email).lower() == str(settings.admin_initial_email).lower():
            return True

        has_perm = getattr(user, "has_perm", None)
        if has_perm is None:
            return False

        try:
            return bool(await has_perm(self.ADMIN_SCOPE, session))
        except Exception as e:
            logger.debug(f"No se pudo verificar el scope '{self.ADMIN_SCOPE}': {e}")
            return False

    async def require_admin(self, user: Any, session: AsyncSession) -> Any:
        if not await self.is_admin(user, session):
            raise AdminForbidden()
        return user

    # ------------------------------------------------------------------
    # Usuarios
    # ------------------------------------------------------------------

    @staticmethod
    def _as_uuid(value: UUID | str) -> UUID:
        if isinstance(value, UUID):
            return value
        try:
            return UUID(str(value))
        except (ValueError, AttributeError, TypeError) as e:
            raise AdminBadRequest("Identificador de usuario inválido") from e

    def _clamp_limit(self, limit: int | None) -> int:
        if limit is None:
            return self.default_limit
        return max(0, min(int(limit), self.max_limit))

    @staticmethod
    def _is_self(user: Any, actor: Any) -> bool:
        if actor is None:
            return False
        return str(getattr(user, "id", "")) == str(getattr(actor, "id", ""))

    async def list_users(
        self,
        session: AsyncSession,
        skip: int = 0,
        limit: int | None = None,
        active: bool | None = None,
    ) -> list:
        return list(
            await self.spi_users.get_all(
                session,
                skip=max(0, int(skip)),
                limit=self._clamp_limit(limit),
                active=active,
            )
        )

    async def get_user(self, user_id: UUID | str, session: AsyncSession):
        user = await self.spi_users.get_by_id(self._as_uuid(user_id), session)
        if user is None:
            raise AdminNotFound("Usuario no encontrado")
        return user

    async def count_users(self, session: AsyncSession, active: bool | None = None) -> int:
        return await self.spi_users.count_users(session, active)

    async def update_user(
        self,
        user_id: UUID | str,
        data: dict,
        session: AsyncSession,
        actor: Any = None,
    ):
        user = await self.get_user(user_id, session)

        if data.get("name") is not None:
            name = str(data["name"]).strip()
            if not name:
                raise AdminBadRequest("El nombre no puede estar vacío")
            if len(name) > 30:
                raise AdminBadRequest("El nombre no puede superar los 30 caracteres")
            user.name = name

        if data.get("email") is not None:
            email = str(data["email"]).strip().lower()
            existing = await self.spi_users.get_user_by_email(email, session)
            if existing is not None and str(existing.id) != str(user.id):
                raise AdminConflict("El email ya está en uso")
            user.email = email

        if data.get("active") is not None:
            active = bool(data["active"])
            if not active and self._is_self(user, actor):
                raise AdminBadRequest("No podés desactivar tu propia cuenta")
            user.active = active

        return await self.spi_users.update_user(user, session)

    async def deactivate_user(
        self,
        user_id: UUID | str,
        session: AsyncSession,
        actor: Any = None,
    ):
        """Soft delete: marca ``active=False``."""
        user = await self.get_user(user_id, session)
        if self._is_self(user, actor):
            raise AdminBadRequest("No podés desactivar tu propia cuenta")
        if not user.active:
            return user
        user.active = False
        return await self.spi_users.update_user(user, session)

    # ------------------------------------------------------------------
    # Logs
    # ------------------------------------------------------------------

    async def read_logs(
        self,
        session: AsyncSession,
        offset: int = 0,
        limit: int | None = None,
        word_key: str | None = None,
    ) -> list[Log]:
        word = word_key.strip() if isinstance(word_key, str) else None
        return list(
            await self.spi_logs.get_all(
                session,
                max(0, int(offset)),
                self._clamp_limit(limit),
                word or None,
            )
        )
