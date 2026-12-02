from abc import ABC, abstractmethod, abstractclassmethod
from uuid import UUID
from typing import TypeVar, Generic, Optional, Sequence

from sqlmodel.ext.asyncio.session import AsyncSession


T = TypeVar("T")

class ModelSPI(ABC, Generic[T]):
    @abstractmethod
    async def get_by_id(self, entity_id: UUID, session: AsyncSession) -> Optional[T]:
        """Obtiene una entidad por su identificador o `None`."""

    @abstractmethod
    async def get_all(self, session: AsyncSession , skip: int = 0, limit: int = 100) -> Sequence[T]:
        """Obtiene entidades con paginación."""

    @abstractmethod
    async def save(self, entity: T, session: AsyncSession) -> T:
        """Crea o actualiza una entidad y la retorna."""

    @abstractmethod
    async def delete(self, entity_id: UUID, session: AsyncSession) -> bool:
        """Elimina una entidad por ID. Retorna `True` si existía."""

    @abstractmethod
    async def exists(self, entity_id: UUID, session: AsyncSession) -> bool:
        """Indica si la entidad existe."""


class ServiceSPI(ABC):
    pass


