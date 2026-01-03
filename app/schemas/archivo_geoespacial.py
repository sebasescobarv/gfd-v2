from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ArchivoGeoespacialCreate(BaseModel):
    id_titulo_minero: int = Field(gt=0)
    tipo_archivo: str = Field(min_length=1, max_length=30)
    nombre: str = Field(min_length=1, max_length=100)
    ruta_url: str = Field(min_length=1, max_length=255)
    descripcion: str | None = Field(default=None, max_length=255)


class ArchivoGeoespacialUpdate(BaseModel):
    tipo_archivo: str | None = Field(default=None, min_length=1, max_length=30)
    nombre: str | None = Field(default=None, min_length=1, max_length=100)
    ruta_url: str | None = Field(default=None, min_length=1, max_length=255)
    descripcion: str | None = Field(default=None, max_length=255)


class ArchivoGeoespacialOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    id_titulo_minero: int
    tipo_archivo: str
    nombre: str
    ruta_url: str
    fecha_carga: datetime
    descripcion: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime | None


class ArchivoGeoespacialListOut(BaseModel):
    id: int
    id_titulo_minero: int
    tipo_archivo: str
    nombre: str
    ruta_url: str
    fecha_carga: datetime
