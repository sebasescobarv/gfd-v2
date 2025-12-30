from __future__ import annotations

from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class MineralCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=50)
    precio_referencia: Decimal | None = None
    unidad_referencia: str | None = Field(default=None, max_length=20)
    uso_descripcion: str | None = Field(default=None, max_length=255)


class MineralUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=50)
    precio_referencia: Decimal | None = None
    unidad_referencia: str | None = Field(default=None, max_length=20)
    uso_descripcion: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None


class MineralOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    precio_referencia: Decimal | None = None
    unidad_referencia: str | None = None
    uso_descripcion: str | None = None
    is_active: bool
