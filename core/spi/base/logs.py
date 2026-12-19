from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, Sequence
from uuid import UUID
#from anyio import open_file
from ...models.base import Log
from ...models.enums.base import LogType, LogLevel, LogStatus, LogAction
from . import ModelSPI
#from ...config import settings



class SPILogs(ModelSPI[Log]):
    def __init__(self, log_class: type[Log] = Log):
        self.log_class = log_class

    # --- Métodos abstractos de ModelSPI ---

    async def get_by_id(self, entity_id: UUID, session: AsyncSession) -> Optional[Log]:
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "id") == entity_id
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
        word_key: str | None = None,
    ) -> Sequence[Log]:
        try:
            if word_key:
                statement = (
                    select(self.log_class)
                    .where(
                        getattr(self.log_class, "final_message").like(f"%{word_key}%")
                    )
                    .offset(skip)
                    .limit(limit)
                )
            else:
                statement = select(self.log_class).offset(skip).limit(limit)
            result = await session.execute(statement)
            return result.scalars().all()
        except Exception as e:
            raise e

    async def save(self, entity: Log, session: AsyncSession) -> Log:
        try:
            session.add(entity)
            await session.commit()
            await session.refresh(entity)
            return entity
        except Exception as e:
            raise e

    async def delete(self, entity_id: UUID, session: AsyncSession) -> bool:
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "id") == entity_id
            )
            result = await session.execute(statement)
            log = result.scalars().first()
            if not log:
                return False
            await session.delete(log)
            await session.commit()
            return True
        except Exception as e:
            raise e

    async def exists(self, entity_id: UUID, session: AsyncSession) -> bool:
        try:
            statement = select(self.log_class.id).where(
                getattr(self.log_class, "id") == entity_id
            )
            result = await session.execute(statement)
            return result.scalars().first() is not None
        except Exception as e:
            raise e

    # --- Métodos adicionales (no forman parte de ModelSPI) ---

    async def create_log(
        self,
        session: AsyncSession,
        meta: Optional[dict] = None,
        log_type: LogType = LogType.INFO,
        log_level: LogLevel = LogLevel.MEDIUM,
        log_status: LogStatus = LogStatus.NOT_STATUS,
        log_action: LogAction = LogAction.NOT_REGISTERED,
        assistant_message: str = "N/A",
        source: str = "N/A",
        final_message: str = "",
    ) -> Log:
        """
        Crea un nuevo registro de log en la base de datos.
        """
        try:
            log = self.log_class(
                meta=meta or {},
                type=log_type,
                level=log_level,
                status=log_status,
                action=log_action,
                assistant_message=assistant_message,
                source=source,
                final_message=final_message,
            )
            session.add(log)
            await session.commit()
            await session.refresh(log)
            return log
        except Exception as e:
            raise e

    async def get_logs_by_type(self, log_type: LogType, session: AsyncSession):
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "type") == log_type
            )
            result = await session.execute(statement)
            return result.scalars().all()
        except Exception as e:
            raise e

    async def get_logs_by_level(self, log_level: LogLevel, session: AsyncSession):
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "level") == log_level
            )
            result = await session.execute(statement)
            return result.scalars().all()
        except Exception as e:
            raise e

    async def get_logs_by_status(self, log_status: LogStatus, session: AsyncSession):
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "status") == log_status
            )
            result = await session.execute(statement)
            return result.scalars().all()
        except Exception as e:
            raise e

    async def get_logs_by_action(self, log_action: LogAction, session: AsyncSession):
        try:
            statement = select(self.log_class).where(
                getattr(self.log_class, "action") == log_action
            )
            result = await session.execute(statement)
            return result.scalars().all()
        except Exception as e:
            raise e
