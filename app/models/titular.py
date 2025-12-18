from datetime import date
from sqlalchemy import String, Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base


class TitularProfile(Base):
    __tablename__ = "usuarios_titulares"
    __table_args__ = {"schema": "gfd"}

    id_usuario: Mapped[int] = mapped_column(
        ForeignKey("gfd.usuarios.id", ondelete="CASCADE"),
        primary_key=True,
    )

    tipo_persona: Mapped[str] = mapped_column(String(30), nullable=False)  # Juridica, Natural, Comunidad etnica
    usuario_anm: Mapped[str | None] = mapped_column(String(50), nullable=True)

    fecha_nacimiento: Mapped[date | None] = mapped_column(Date, nullable=True)
    fecha_establecimiento: Mapped[date | None] = mapped_column(Date, nullable=True)
    sexo: Mapped[str | None] = mapped_column(String(10), nullable=True)

    pais: Mapped[str | None] = mapped_column(String(50), nullable=True)
    departamento: Mapped[str | None] = mapped_column(String(50), nullable=True)
    municipio: Mapped[str | None] = mapped_column(String(50), nullable=True)

    tipo_direccion: Mapped[str | None] = mapped_column(String(20), nullable=True)  # Rural/Urbana
    direccion: Mapped[str | None] = mapped_column(String(200), nullable=True)
    codigo_postal: Mapped[str | None] = mapped_column(String(20), nullable=True)

    telefono1: Mapped[str | None] = mapped_column(String(20), nullable=True)
    telefono2: Mapped[str | None] = mapped_column(String(20), nullable=True)
    correo_alterno: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # (opcional) relación al usuario, útil más adelante
    user = relationship("User", lazy="joined")
