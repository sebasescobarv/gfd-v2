from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ProduccionCreate(BaseModel):
    id_titulo_minero: int = Field(gt=0)
    id_frente_produccion: int = Field(gt=0)
    id_turno: int = Field(gt=0)
    id_mineral: int = Field(gt=0)

    fecha_produccion: datetime

    cantidad_bruto: float
    unidad_cantidad_bruto: str = Field(min_length=1, max_length=10)

    cantidad_puro: float
    unidad_cantidad_puro: str = Field(min_length=1, max_length=10)

    ley_mineral: float | None = None
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionUpdate(BaseModel):
    # Correcciones: solo titular/admin
    fecha_produccion: datetime | None = None

    cantidad_bruto: float | None = None
    unidad_cantidad_bruto: str | None = Field(default=None, min_length=1, max_length=10)

    cantidad_puro: float | None = None
    unidad_cantidad_puro: str | None = Field(default=None, min_length=1, max_length=10)

    ley_mineral: float | None = None
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    id_operario: int
    id_titulo_minero: int
    id_frente_produccion: int
    id_turno: int
    id_mineral: int

    fecha_produccion: datetime

    cantidad_bruto: float
    unidad_cantidad_bruto: str

    cantidad_puro: float
    unidad_cantidad_puro: str

    ley_mineral: float | None
    observaciones: str | None

    created_at: datetime
    updated_at: datetime | None


class ProduccionListOut(BaseModel):
    id: int
    id_operario: int
    id_titulo_minero: int
    id_frente_produccion: int
    id_turno: int
    id_mineral: int
    fecha_produccion: datetime
    cantidad_bruto: float
    unidad_cantidad_bruto: str
    cantidad_puro: float
    unidad_cantidad_puro: str
