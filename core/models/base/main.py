from sqlmodel import SQLModel, Field, select
from sqlalchemy.dialects.postgresql import UUID as PSUUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import declared_attr, mapped_column
from sqlalchemy import event, DateTime
from uuid import UUID, uuid6
from typing import Any, Self
from datetime import datetime, timezone

#from core.database import get_session
from core.utils.logger import get_logger


logger = get_logger(__name__)


class BaseSQLModel(SQLModel, table=False):
    id: UUID = Field(
        default_factory=uuid6,
        primary_key=True,
        index=True,
        nullable=False,
    )
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=DateTime(timezone=True),
        sa_column_kwargs={"name": "created_at"}
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_type=DateTime(timezone=True),
        sa_column_kwargs={"name": "updated_at"}
    )

    @classmethod
    async def get_by_id(cls, id: UUID, session: AsyncSession) -> Self | None:
        try:
            result = await session.get(cls, id)
            return result
        except Exception as e:
            logger.debug(f"Error al obtener {cls.__name__} por id {id}: {e}")
            raise e

    @classmethod
    async def get(cls, form: dict, session: AsyncSession) -> list[Self]:
        try:
            query = select(cls)
            fields: dict = form.pop("fields")
            limit = form["limit"]
            offset = form.get("offset", 0)
            page = form.get("page", 0)
            for key, value in fields.items():
                if value is not None:
                    query = query.where(getattr(cls, key) == value)
            
            if not offset:
                query.offset(page * limit).limit(limit)
            else:
                query.offset(offset).limit(limit)
            
            query.order_by(cls.id)

            results = await session.execute(query)
            return results.fetchall()
        except Exception as e:
            logger.debug(f"Error al obtener {cls.__name__} por {form}: {e}")
            raise e
    @classmethod
    async def create(cls, data: dict, session: AsyncSession) -> Self:
        try:
            instance = cls(**data)
            session.add(instance)
            await session.commit()
            return instance
        except Exception as e:
            logger.debug(f"Error al crear {cls.__name__} por {data}: {e}")
            raise e

    async def delete(self, session: AsyncSession):
        try:
            await session.delete(self)
            await session.commit()
        except Exception as e:
            logger.debug(f"Error al eliminar {self.__class__.__name__} por id {self.id}: {e}")
            raise e
    
    @classmethod
    async def delete_by(cls, field: str, value: Any, session: AsyncSession) -> None:
        try:
            query = select(cls).where(getattr(cls, field) == value)
            result = await session.execute(query)
            values = result.fetchall()
            if values:
                for v in values:
                    await session.delete(v)
                await session.commit()
            else:
                logger.info(f"No se encontraron {cls.__name__} con {field} {value}")
        except Exception as e:
            logger.debug(f"Error al eliminar {cls.__name__} por {field} {value}: {e}")
            raise e

@event.listens_for(BaseSQLModel, "before_insert")
def before_insert(mapper, connection, target):
    target.created_at = datetime.now(timezone.utc)
    target.updated_at = datetime.now(timezone.utc)

@event.listens_for(BaseSQLModel, "before_update")
def before_update(mapper, connection, target):
    target.updated_at = datetime.now(timezone.utc)
