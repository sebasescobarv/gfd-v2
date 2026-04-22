from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


# =========================================================
# BASE (INPUT)
# =========================================================

class TituloMineroBase(BaseModel):
    operador: Optional[str] = None
    tipo_operador: Optional[str] = None
    tipo_documento_operador: Optional[str] = None
    numero_documento_operador: Optional[str] = None

    placa_mina: Optional[str] = None
    nombre_proyecto: Optional[str] = None
    etapa_actual: Optional[str] = None

    departamento: Optional[str] = None
    municipio: Optional[str] = None

    # INPUT: vienen del frontend
    lat: Optional[float] = None
    lng: Optional[float] = None

    reservas_minerales: Optional[float] = None

    tipo_mina: Optional[str] = None
    tipo_explotacion: Optional[str] = None
    vida_util: Optional[int] = None

    fecha_expiracion: Optional[date] = None

    licencia_ambiental: Optional[bool] = None
    autoridad_ambiental: Optional[str] = None
    resolucion_licencia_ambiental: Optional[str] = None
    ruta_pdf_licencia_ambiental: Optional[str] = None

    inversion_global: Optional[float] = None
    inversion_ejecutada: Optional[float] = None
    empleados: Optional[int] = None

    tipo_yacimiento: Optional[str] = None

    pto: Optional[bool] = None
    resolucion_aprobado_anm: Optional[str] = None
    ruta_pdf_pto: Optional[str] = None

    vertices_poligono: Optional[str] = None
    area_ha: Optional[float] = None
    fecha_inscripcion: Optional[date] = None
    clasificacion: Optional[str] = None

    estado_titulo: Optional[str] = None
    observaciones: Optional[str] = None

    is_active: Optional[bool] = None


class TituloMineroCreate(TituloMineroBase):
    id_titular: int
    placa_mina: str


class TituloMineroUpdate(TituloMineroBase):
    pass


# =========================================================
# OUTPUT (GET)
# =========================================================

class TituloMineroOut(BaseModel):
    """
    Schema EXCLUSIVO para respuestas GET.
    NO usa ORM
    NO conoce Geometry
    """
    model_config = ConfigDict(from_attributes=False)

    id: int
    id_admin_creador: int
    id_titular: int

    operador: Optional[str]
    tipo_operador: Optional[str]
    tipo_documento_operador: Optional[str]
    numero_documento_operador: Optional[str]

    placa_mina: str
    nombre_proyecto: Optional[str]
    etapa_actual: Optional[str]

    departamento: Optional[str]
    municipio: Optional[str]

    # 🔑 Coordenadas ya calculadas por PostGIS
    lat: Optional[float]
    lng: Optional[float]

    reservas_minerales: Optional[float]

    tipo_mina: Optional[str]
    tipo_explotacion: Optional[str]
    vida_util: Optional[int]

    fecha_expiracion: Optional[date]

    licencia_ambiental: bool
    autoridad_ambiental: Optional[str]
    resolucion_licencia_ambiental: Optional[str]
    ruta_pdf_licencia_ambiental: Optional[str]

    inversion_global: Optional[float]
    inversion_ejecutada: Optional[float]
    empleados: Optional[int]

    tipo_yacimiento: Optional[str]

    pto: bool
    resolucion_aprobado_anm: Optional[str]
    ruta_pdf_pto: Optional[str]

    vertices_poligono: Optional[str]
    area_ha: Optional[float]
    fecha_inscripcion: Optional[date]
    clasificacion: Optional[str]

    estado_titulo: Optional[str]
    observaciones: Optional[str]

    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]

    nombre_admin_creador: Optional[str] = None
    nombre_titular: Optional[str] = None


class TituloMineroListOut(BaseModel):
    """
    Schema SOLO para el listado.
    No usa ORM
    No expone Geometry
    """
    model_config = ConfigDict(from_attributes=False)

    id: int
    placa_mina: str
    nombre_proyecto: str | None
    departamento: str | None
    municipio: str | None
    lat: float | None
    lng: float | None
    fecha_expiracion: date | None = None
    id_titular: int | None = None
    nombre_titular: str | None = None