from re import compile, escape

from argon2 import PasswordHasher
from pydantic import EmailStr, validate_email, ValidationError, field_validator
from sqlmodel import Field, Relationship, or_, select
from sqlmodel.ext.asyncio.session import AsyncSession
from pydantic import PrivateAttr

from core.config import settings
from core.models.base.decorators.register import register
from core.utils.logger import get_logger
from core.utils.tables import get_model_by_name
from core.utils.base import binary_search, short

from ..links.base.users_groups import UserGroupLink
from ..links.base.users_scopes import UserScopeLink
from .main import BaseSQLModel


from ...utils.tz import async_timer


logger = get_logger(__name__)
hasher = PasswordHasher(
    time_cost=16,
    memory_cost=65536,
    parallelism=2,
    salt_len=16,
    hash_len=32,
)

PUNCTUATION = r"!\"#$%&'()*+,-./:;<=>?@[\]^_`{|}~"


def get_password_regex():
    """Genera el regex de validación de password."""
    return rf"^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[{escape(PUNCTUATION)}]).{{8,}}$"

@register(fields=["*"], tag="Users")
class User(BaseSQLModel, table=True):
    __tablename__ = "users"
    __table_args__ = {"extend_existing": True}
    name: str = Field(max_length=30, nullable=False)
    email: EmailStr = Field(max_length=30, nullable=False, unique=True)
    hash_password: str = Field(max_length=128, nullable=False)

    active: bool = Field(default=True, nullable=False)

    scopes: list["Scope"] = Relationship(
        link_model=UserScopeLink,
        back_populates="users",
    )
    groups: list["Group"] = Relationship(
        link_model=UserGroupLink,
        back_populates="users",
    )

    @property
    def _scope_model(self):
        return get_model_by_name("scopes")

    @property
    def _group_model(self):
        return get_model_by_name("groups")

    # --- Autorización -----------------------------------------------------

    async def append_scope(self, scope, session: AsyncSession) -> bool:
        try:
            await session.refresh(self, attribute_names=["scopes"])
            self.scopes.append(scope)
            session.add(self)
            await session.commit()
            return True
        except Exception as e:
            logger.debug(f"User.append_scope: {e=}")
            return False

    async def append_scopes(self, scopes: list, session: AsyncSession) -> list[bool]:
        await session.refresh(self, attribute_names=["groups", "scopes"])
        return [await self.append_scope(s, session) for s in scopes]

    async def append_group(self, group, session: AsyncSession) -> bool:
        try:
            await session.refresh(self, attribute_names=["groups"])
            self.groups.append(group)
            session.add(self)
            await session.commit()
            return True
        except Exception as e:
            logger.debug(f"User.append_group: {e=}")
            return False

    async def append_groups(self, groups: list, session: AsyncSession) -> list[bool]:
        await session.refresh(self, attribute_names=["groups", "scopes"])
        return [await self.append_group(g, session) for g in groups]

    async def get_scopes(self, session: AsyncSession, entity: BaseSQLModel | None = None) -> list[type["Scope"]]:
        try:
            statement = select(
                self._scope_model
            ).where(
                or_(
                    self._scope_model.users.contains(self),
                    self._scope_model.groups.any(
                        self._group_model.users.contains(self)
                    )
                )
            )
            if entity:
                statement = statement.where(
                    self._scope_model.object_id == entity.id,
                    self._scope_model.object_table_name == entity.__tablename__
                )
            scopes: list["Scope"] = (
                await session.exec(
                    statement
                )
            ).unique().all()
            return scopes
        except Exception as e:
            logger.debug(f"User.get_scopes: {e=}")
            raise e

    async def get_groups(self, session: AsyncSession) -> list["Group"]:
        statement = select(
            self._group_model
        ).where(
            self._group_model.users.contains(self)
        ).order_by(
            self._group_model.name
        )
        result = (await session.exec(statement)).all()
        return [g for g in result]


    #TODO: pasar estas funciones a versiones que utilizen sql para la busqueda optima
    @async_timer()
    async def has_perm(self, scope_name: str, session: AsyncSession, entity: BaseSQLModel | None = None) -> bool:
        try:
            statement = select(
                self._scope_model
            ).where(
                or_(
                    self._scope_model.users.contains(self),
                    self._scope_model.groups.any(
                        self._group_model.users.contains(self)
                    )
                ),
            ).where(
                self._scope_model.name == scope_name
            )
            if entity:
                statement = statement.where(
                    self._scope_model.object_id == entity.id,
                    self._scope_model.object_table_name == entity.__tablename__
                )
            result = (await session.exec(statement)).first()
            return result is not None
        except Exception as e:
            logger.debug(f"User.has_perm: {e=}")
            return False

    @async_timer()
    async def has_perms(self, scopes: list[str], session: AsyncSession, entity: BaseSQLModel | None = None) -> bool:
        for s in scopes:
            if await self.has_perm(s, session, entity):
                return True
        return False

    @async_timer()
    async def is_in_group(self, group_name: str, session: AsyncSession, scopes: list[str] | None = None, entity: BaseSQLModel | None = None):
        if binary_search(await self.get_groups(session), value=group_name, field="name") is None:
            return False
        if scopes is None:
            return True
        return await self.has_perms(scopes, session, entity)

    async def is_in_groups(self, groups: list[str], session: AsyncSession, scopes: list[str] | None = None, entity: BaseSQLModel | None = None):
        for g in groups:
            if await self.is_in_group(g, session, scopes, entity):
                return True
        return False

    # --- Validación -------------------------------------------------------

    @field_validator("email")
    @classmethod
    def v_email(cls, value: EmailStr | None):
        """Revalida el email con la librería de pydantic."""
        if value is None:
            return None
        try:
            validate_email(value)
            return value
        except ValidationError:
            return value

    def verify_password(self, password: str) -> bool:
        return hasher.verify(self.hash_password, password)

    @property
    def password(self):
        return self.hash_password

    @password.setter
    def password(self, password: str):
        regex = (
            get_password_regex()
            if not settings.password_regex
            else settings.password_regex
        )

        if not compile(regex).fullmatch(password):
            logger.error(f"Password does not match regex: {regex}")
            raise ValueError("Password does not match regex")

        self.hash_password = hasher.hash(password)