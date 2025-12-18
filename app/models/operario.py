from sqlalchemy import String, ForeignKey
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

    id_titulo_principal: Mapped[int | None] = mapped_column(nullable=True)

    telefono: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tipo_direccion: Mapped[str | None] = mapped_column(String(20), nullable=True)
    direccion: Mapped[str | None] = mapped_column(String(200), nullable=True)

    user = relationship("User", foreign_keys=[id_usuario], lazy="joined")
