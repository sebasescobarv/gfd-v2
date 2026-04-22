from pydantic import BaseModel, ConfigDict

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
    id_titulo_minero: int
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None

class OperarioUpdateByTitular(BaseModel):
    id_titulo_minero: int | None = None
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
    id_titulo_minero: int
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None

# ---------------- Output ----------------
class OperarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_usuario: int
    id_titular: int
    id_titulo_minero: int
    telefono: str | None = None
    tipo_direccion: str | None = None
    direccion: str | None = None
