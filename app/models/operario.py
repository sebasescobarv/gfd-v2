from sqlalchemy import Integer, String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base


class OperarioProfile(Base):
    __tablename__ = "usuarios_operarios"
    __table_args__ = {"schema": "gfd"}

    id_usuario: Mapped[int] = mapped_column(
        ForeignKey("gfd.usuarios.id", ondelete="CASCADE"),
        primary_key=True,
    )

    id_titular: Mapped[int] = mapped_column(
        ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
        nullable=False,
    )

    # DB column is nullable=True (migration adds it that way for compatibility
    # with pre-existing rows).  A None value must be rejected at the API layer.
    id_titulo_minero: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
        nullable=True,
    )

    telefono: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tipo_direccion: Mapped[str | None] = mapped_column(String(20), nullable=True)
    direccion: Mapped[str | None] = mapped_column(String(200), nullable=True)

    user = relationship("User", foreign_keys=[id_usuario], lazy="joined")
