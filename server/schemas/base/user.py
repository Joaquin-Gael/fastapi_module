from .main import BaseSchema
from uuid import UUID
from typing import Optional
from pydantic import EmailStr, Field


class CreateUserSchema(BaseSchema):
    name: Optional[str] = Field(max_length=30, nullable=False)
    email: Optional[EmailStr] = Field(max_length=30, nullable=False, unique=True)

    active: Optional[bool] = Field(default=True, nullable=False)



class BaseUserSchema(CreateUserSchema):
    id: Optional[UUID] = None

    scopes: Optional[list] = Field(default_factory=list, nullable=False)
    groups: Optional[list] = Field(default_factory=list, nullable=False)
