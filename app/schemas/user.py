from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole, DocumentType


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre1: str
    nombre2: str | None = None
    apellido1: str
    apellido2: str | None = None
    tipo_documento: DocumentType
    numero_documento: str
    email: str
    rol: UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime | None = None


class UserCreate(BaseModel):
    nombre1: str
    nombre2: str | None = None
    apellido1: str
    apellido2: str | None = None
    tipo_documento: DocumentType
    numero_documento: str
    email: str
    password: str
    rol: UserRole
    is_active: bool


class UserUpdate(BaseModel):
    nombre1: str | None = None
    nombre2: str | None = None
    apellido1: str | None = None
    apellido2: str | None = None
    tipo_documento: DocumentType | None = None
    numero_documento: str | None = None
    email: str | None = None
    rol: UserRole | None = None
    is_active: bool | None = None
