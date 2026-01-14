from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class FrenteProduccionCreate(BaseModel):
    id_titular: int = Field(gt=0)
    id_titulo_minero: int = Field(gt=0)
    nombre: str = Field(min_length=2, max_length=100)
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    tipo_frente: str | None = Field(default=None, max_length=50)


class FrenteProduccionUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=100)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    tipo_frente: str | None = Field(default=None, max_length=50)


class FrenteProduccionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    id_usuario_creador: int
    id_titular: int
    id_titulo_minero: int
    nombre: str
    lat: float
    lng: float
    tipo_frente: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime | None


class FrenteProduccionListOut(BaseModel):
    id: int
    id_titulo_minero: int
    nombre: str
    lat: float
    lng: float
