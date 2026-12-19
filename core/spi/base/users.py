from sqlmodel import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from uuid import UUID
from typing import Optional, Sequence
from core.models.base import User
from core.database.main import get_session
from ...config import settings
from . import ModelSPI



class SPIBaseUsers(ModelSPI[User]):
    def __init__(self, user_class: type[User] = settings.class_user):
        self.user_class = user_class

    async def get_by_id(self, entity_id: UUID, session: AsyncSession) -> Optional[User]:
        try:
            statement = select(self.user_class).options(
                selectinload(getattr(self.user_class, "groups")),
                selectinload(getattr(self.user_class, "scopes"))
            ).where(
                getattr(self.user_class, "id") == entity_id
            )
            result = await session.execute(statement)
            return result.scalars().first()
        except Exception as e:
            raise e

    async def get_all(
        self,
        session: AsyncSession,
        skip: int = 0,
        limit: int = 100,
        active: Optional[bool] = None,
    ) -> Sequence[User]:
        """
        Lista usuarios con paginación y filtro opcional por estado.
        """
        try:
            statement = select(self.user_class)

            # Filtrar por estado active si se especifica
            if active is not None:
                statement = statement.where(self.user_class.active == active)

            statement = statement.offset(skip).limit(limit)
            result = await session.execute(statement)
            return list(result.scalars().all())
        except Exception as e:
            raise e

    async def save(self, entity: User, session: AsyncSession) -> User:
        try:
            session.add(entity)
            await session.commit()
            await session.refresh(entity)
            return entity
        except Exception as e:
            raise e

    async def delete(self, entity_id: UUID, session: AsyncSession) -> bool:
        try:
            statement = select(self.user_class).where(
                getattr(self.user_class, "id") == entity_id
            )
            result = await session.execute(statement)
            user = result.scalars().first()
            if not user:
                raise ValueError("User not found")
            await session.delete(user)
            await session.commit()
            return True
        except Exception as e:
            raise e

    async def exists(self, entity_id: UUID, session: AsyncSession) -> bool:
        try:
            statement = select(self.user_class.id).where(
                getattr(self.user_class, "id") == entity_id
            )
            result = await session.execute(statement)
            return result.scalars().first() is not None
        except Exception as e:
            raise e

    # --- Métodos adicionales (no forman parte de ModelSPI) ---

    async def get_user_by_email(self, email: str, session: AsyncSession):
        try:
            statement = select(self.user_class).where(
                getattr(self.user_class, "email") == email
            )
            result = await session.execute(statement)
            return result.scalars().first()
        except Exception as e:
            raise e

    async def get_user_by_username(self, username: str, session: AsyncSession):
        try:
            statement = select(self.user_class).where(
                getattr(self.user_class, "name") == username
            )
            result = await session.execute(statement)
            return result.scalars().first()
        except Exception as e:
            raise e

    async def change_password(self, user: User, password: str, session: AsyncSession):
        try:
            user.password = password
            session.add(user)
            await session.commit()
            await session.refresh(user)
            return user
        except Exception as e:
            raise e

    async def count_users(
        self, session: AsyncSession, active: Optional[bool] = None
    ) -> int:
        """
        Cuenta el total de usuarios, opcionalmente filtrado por estado.
        """
        try:
            statement = select(func.count(self.user_class.id))

            if active is not None:
                statement = statement.where(self.user_class.active == active)

            result = await session.execute(statement)
            return result.scalar() or 0
        except Exception as e:
            raise e

    async def update_user(self, user: User, session: AsyncSession):
        try:
            session.add(user)
            await session.commit()
            await session.refresh(user)
            return user
        except Exception as e:
            raise e
