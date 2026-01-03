from __future__ import annotations

from datetime import time
from sqlalchemy import Integer, String, Time
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Turno(Base):
    __tablename__ = "turnos"
    __table_args__ = {"schema": "gfd"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tipo: Mapped[str] = mapped_column(String(30), nullable=False)
    hora_inicio: Mapped[time] = mapped_column(Time, nullable=False)
    hora_fin: Mapped[time] = mapped_column(Time, nullable=False)
