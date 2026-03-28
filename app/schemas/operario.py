from pydantic import BaseModel, ConfigDict, Field

# ---------------- Titular ----------------
class OperarioCreateByTitular(BaseModel):
    # --- datos usuario base ---
    nombre1: str
    nombre2: str | None = None
    apellido1: str
    apellido2: str | None = None
    tipo_documento: str
    numero_documento: str
    email: str
    password: str
    # --- datos perfil operario ---
    id_titulo_principal: int
    # frentes asignados: exactamente uno
    ids_frentes: list[int] = Field(min_length=1, max_length=1)
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None

class OperarioUpdateByTitular(BaseModel):
    id_titulo_principal: int | None = None
    ids_frentes: list[int] | None = Field(default=None, min_length=1, max_length=1)
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None

# ---------------- Admin ----------------
class OperarioUserCreate(BaseModel):
    nombre1: str
    nombre2: str | None = None
    apellido1: str
    apellido2: str | None = None
    tipo_documento: str
    numero_documento: str
    email: str
    password: str
    is_active: bool | None = True

class OperarioCreateByAdmin(BaseModel):
    user: OperarioUserCreate
    id_titular: int
    id_titulo_principal: int
    ids_frentes: list[int] = Field(min_length=1, max_length=1)
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None

# ---------------- Output ----------------
class FrenteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    nombre: str
    id_titulo_minero: int
    is_active: bool

class OperarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_usuario: int
    id_titular: int
    id_titulo_principal: int
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None
    ids_frentes: list[int] = []
