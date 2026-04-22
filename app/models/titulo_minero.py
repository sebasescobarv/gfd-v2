from datetime import date, datetime
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, Numeric, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.db import Base
class TituloMinero(Base):
    __tablename__ = "titulos_mineros"
    __table_args__ = {"schema": "gfd"}
    id: Mapped[int] = mapped_column(primary_key=True)
    id_admin_creador: Mapped[int] = mapped_column(ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"), nullable=False, index=True)
    id_titular: Mapped[int] = mapped_column(ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"), nullable=False, index=True)
    operador: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tipo_operador: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tipo_documento_operador: Mapped[str | None] = mapped_column(String(20), nullable=True)
    numero_documento_operador: Mapped[str | None] = mapped_column(String(30), nullable=True)
    placa_mina: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)
    nombre_proyecto: Mapped[str | None] = mapped_column(String(150), nullable=True)
    etapa_actual: Mapped[str | None] = mapped_column(String(50), nullable=True)
    departamento: Mapped[str | None] = mapped_column(String(50), nullable=True)
    municipio: Mapped[str | None] = mapped_column(String(50), nullable=True)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    # coordenadas is a PostGIS geometry(Point,4326) column managed exclusively
    # by the trg_set_titulo_coordenadas DB trigger.  Mapping it as Text causes
    # asyncpg to bind it as character varying, which PostgreSQL rejects even
    # for NULL values.  Use lat/lng (plain floats) from Python; query the
    # geometry column via raw SQL when needed.
    reservas_minerales: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    tipo_mina: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tipo_explotacion: Mapped[str | None] = mapped_column(String(20), nullable=True)
    vida_util: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fecha_expiracion: Mapped[date | None] = mapped_column(Date, nullable=True)
    licencia_ambiental: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    autoridad_ambiental: Mapped[str | None] = mapped_column(String(50), nullable=True)
    resolucion_licencia_ambiental: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ruta_pdf_licencia_ambiental: Mapped[str | None] = mapped_column(String(255), nullable=True)
    inversion_global: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    inversion_ejecutada: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    empleados: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tipo_yacimiento: Mapped[str | None] = mapped_column(String(50), nullable=True)
    pto: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    resolucion_aprobado_anm: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ruta_pdf_pto: Mapped[str | None] = mapped_column(String(255), nullable=True)
    estado_titulo: Mapped[str | None] = mapped_column(String(20), nullable=True)
    vertices_poligono: Mapped[str | None] = mapped_column(Text, nullable=True)
    area_ha: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    fecha_inscripcion: Mapped[date | None] = mapped_column(Date, nullable=True)
    clasificacion: Mapped[str | None] = mapped_column(String(50), nullable=True)
    observaciones: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("now()"))
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
