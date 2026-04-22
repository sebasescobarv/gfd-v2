from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


# ── Produccion Cruda ──────────────────────────────────────────────────────

class ProduccionCrudaCreate(BaseModel):
    cantidad_toneladas: float = Field(gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionCrudaUpdate(BaseModel):
    fecha: datetime | None = None
    cantidad_toneladas: float | None = Field(default=None, gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionCrudaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    id_operario: int
    id_titulo_minero: int
    fecha: datetime
    cantidad_toneladas: float
    observaciones: str | None
    created_at: datetime
    updated_at: datetime | None


class ProduccionCrudaListOut(BaseModel):
    id: int
    id_operario: int
    operario_nombre: str
    id_titulo_minero: int
    titulo_nombre: str
    titulo_placa: str
    fecha: datetime
    cantidad_toneladas: float


# ── Produccion Mineral ────────────────────────────────────────────────────

class ProduccionMineralCreate(BaseModel):
    id_mineral: int = Field(gt=0)
    cantidad_gramos: float = Field(gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionMineralUpdate(BaseModel):
    fecha: datetime | None = None
    id_mineral: int | None = Field(default=None, gt=0)
    cantidad_gramos: float | None = Field(default=None, gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionMineralOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    id_operario: int
    id_titulo_minero: int
    id_mineral: int
    fecha: datetime
    cantidad_gramos: float
    observaciones: str | None
    created_at: datetime
    updated_at: datetime | None


class ProduccionMineralListOut(BaseModel):
    id: int
    id_operario: int
    operario_nombre: str
    id_titulo_minero: int
    titulo_nombre: str
    titulo_placa: str
    id_mineral: int
    mineral_nombre: str
    fecha: datetime
    cantidad_gramos: float


# ── Admin create schemas ──────────────────────────────────────────────────

class ProduccionCrudaAdminCreate(BaseModel):
    id_operario: int = Field(gt=0)
    id_titulo_minero: int = Field(gt=0)
    fecha: datetime
    cantidad_toneladas: float = Field(gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionMineralAdminCreate(BaseModel):
    id_operario: int = Field(gt=0)
    id_titulo_minero: int = Field(gt=0)
    id_mineral: int = Field(gt=0)
    fecha: datetime
    cantidad_gramos: float = Field(gt=0)
    observaciones: str | None = Field(default=None, max_length=255)


# ── Contexto para operario ────────────────────────────────────────────────

class ProduccionContextOut(BaseModel):
    id_operario: int
    id_titulo_minero: int
    id_mineral: int | None
    minerales_ids: list[int]
