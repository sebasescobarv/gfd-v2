from __future__ import annotations

from pydantic import BaseModel, Field


class TituloMineralAssign(BaseModel):
    """
    Asignación masiva de minerales a un título.
    Reemplaza completamente los minerales actuales del título.
    """
    minerales_ids: list[int] = Field(..., min_length=1)


class TituloMineralOut(BaseModel):
    id_mineral: int