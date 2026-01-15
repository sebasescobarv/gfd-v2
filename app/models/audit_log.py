# app/models/audit_log.py
from __future__ import annotations

from sqlalchemy import DateTime, ForeignKey, Integer, String, func, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        # Índices útiles para FE + debugging
        Index("ix_audit_logs_entidad_entidad_id", "entidad", "entidad_id"),
        Index("ix_audit_logs_user_fecha", "user_id", "fecha_hora"),
        Index("ix_audit_logs_entidad_fecha", "entidad", "fecha_hora"),
        {"schema": "gfd"},
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("gfd.usuarios.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    accion: Mapped[str] = mapped_column(String(50), nullable=False)
    entidad: Mapped[str] = mapped_column(String(50), nullable=False)
    entidad_id: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # Si quieres más contexto, puedes subir a 500/1000
    descripcion: Mapped[str | None] = mapped_column(String(255), nullable=True)

    fecha_hora: Mapped[object] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    origen_ip: Mapped[str | None] = mapped_column(String(50), nullable=True)
