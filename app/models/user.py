import enum
from datetime import datetime

from sqlalchemy import String, Boolean, DateTime, Enum, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class UserRole(str, enum.Enum):
    admin_gfd = "admin_gfd"
    titular = "titular"
    operario = "operario"

class DocumentType(str, enum.Enum):
    cedula = "cedula"
    tarjeta_de_identidad = "tarjeta_de_identidad"
    cedula_extranjeria = "cedula_de_extranjeria"
    pasaporte = "pasaporte"
    nit = "nit"


class User(Base):
    __tablename__ = "usuarios"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(primary_key=True)

    nombre1: Mapped[str] = mapped_column(String(100), nullable=False)
    nombre2: Mapped[str | None] = mapped_column(String(100), nullable=True)
    apellido1: Mapped[str] = mapped_column(String(100), nullable=False)
    apellido2: Mapped[str | None] = mapped_column(String(100), nullable=True)

    tipo_documento: Mapped[DocumentType] = mapped_column(Enum(DocumentType, name="document_type"), nullable=False)
    numero_documento: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)

    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    rol: Mapped[UserRole] = mapped_column(Enum(UserRole, name="user_role"), nullable=False)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
