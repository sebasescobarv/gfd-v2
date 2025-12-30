from __future__ import annotations

from pydantic import BaseModel, Field


class TituloMineralCreate(BaseModel):
    id_titulo_minero: int = Field(gt=0)
    id_mineral: int = Field(gt=0)


class TituloMineralOut(BaseModel):
    id_titulo_minero: int
    id_mineral: int
