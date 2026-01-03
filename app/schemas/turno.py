from __future__ import annotations

from datetime import time
from pydantic import BaseModel, ConfigDict, Field


class TurnoCreate(BaseModel):
    tipo: str = Field(min_length=2, max_length=30)
    hora_inicio: time
    hora_fin: time


class TurnoUpdate(BaseModel):
    tipo: str | None = Field(default=None, min_length=2, max_length=30)
    hora_inicio: time | None = None
    hora_fin: time | None = None


class TurnoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tipo: str
    hora_inicio: time
    hora_fin: time
