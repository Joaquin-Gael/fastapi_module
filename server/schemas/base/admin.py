from typing import Optional

from pydantic import BaseModel

class UserListResponse(BaseModel):
    id: str
    name: str
    email: str
    active: bool


class UserUpdateRequest(BaseModel):
    active: Optional[bool] = None
    name: Optional[str] = None