from datetime import date
from pydantic import BaseModel, ConfigDict


class TitularBase(BaseModel):
    tipo_persona: str  # Juridica, Natural, Comunidad etnica
    usuario_anm: str | None = None

    fecha_nacimiento: date | None = None
    fecha_establecimiento: date | None = None
    sexo: str | None = None

    pais: str | None = None
    departamento: str | None = None
    municipio: str | None = None

    tipo_direccion: str | None = None  # Rural/Urbana
    direccion: str | None = None
    codigo_postal: str | None = None

    telefono1: str | None = None
    telefono2: str | None = None
    correo_alterno: str | None = None


class TitularCreate(TitularBase):
    id_usuario: int  # usuario base (rol=titular)


class TitularUpdate(BaseModel):
    tipo_persona: str | None = None
    usuario_anm: str | None = None

    fecha_nacimiento: date | None = None
    fecha_establecimiento: date | None = None
    sexo: str | None = None

    pais: str | None = None
    departamento: str | None = None
    municipio: str | None = None

    tipo_direccion: str | None = None
    direccion: str | None = None
    codigo_postal: str | None = None

    telefono1: str | None = None
    telefono2: str | None = None
    correo_alterno: str | None = None


class TitularOut(TitularBase):
    model_config = ConfigDict(from_attributes=True)

    id_usuario: int
