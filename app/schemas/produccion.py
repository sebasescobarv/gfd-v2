from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ProduccionCreate(BaseModel):
    id_turno: int = Field(gt=0)

    cantidad_bruto: float = Field(gt=0)
    unidad_cantidad_bruto: str = Field(min_length=1, max_length=10)

    cantidad_puro: float = Field(ge=0)
    unidad_cantidad_puro: str = Field(min_length=1, max_length=10)

    ley_mineral: float | None = None
    observaciones: str | None = Field(default=None, max_length=255)


class ProduccionUpdate(BaseModel):
    # Correcciones: solo titular/admin
    fecha_produccion: datetime | None = None

    cantidad_bruto: float | None = None
    unidad_cantidad_bruto: str | None = Field(
        default=None, min_length=1, max_length=10
    )

    cantidad_puro: float | None = None
    unidad_cantidad_puro: str | None = Field(
        default=None, min_length=1, max_length=10
    )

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
    operario_nombre: str

    id_titulo_minero: int
    titulo_nombre: str
    titulo_placa: str

    id_frente_produccion: int
    frente_nombre: str

    id_turno: int
    turno_nombre: str

    id_mineral: int
    mineral_nombre: str

    fecha_produccion: datetime
    cantidad_bruto: float
    unidad_cantidad_bruto: str
    cantidad_puro: float
    unidad_cantidad_puro: str


class ProduccionContextTurnoOut(BaseModel):
    id: int


class ProduccionContextOut(BaseModel):
    id_operario: int
    id_titulo_minero: int
    id_frente_produccion: int
    id_mineral: int
    turnos: list[ProduccionContextTurnoOut]

class ProduccionResumenTituloOut(BaseModel):
    id_titulo_minero: int
    total_registros: int

    total_bruto: float
    unidad_bruto: str | None

    total_puro: float
    unidad_puro: str | None

    primera_fecha: datetime | None
    ultima_fecha: datetime | None

class ProduccionDashboardTituloOut(BaseModel):
    id_titulo_minero: int

    total_registros: int
    total_bruto: float
    unidad_bruto: str | None

    total_puro: float
    unidad_puro: str | None

    ley_promedio: float | None
    total_frentes_activos: int

    primera_fecha: datetime | None
    ultima_fecha: datetime | None