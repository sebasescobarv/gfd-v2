"""create titulos mineros

Revision ID: dbcf57bd5eda
Revises: f9e346b56e92
Create Date: 2024-05-20 10:00:00.000000
"""

from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geometry

# revision identifiers, used by Alembic.
revision = 'dbcf57bd5eda'
down_revision = 'f9e346b56e92'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.execute("SET search_path TO gfd, public;")
    try:
        op.execute("CREATE EXTENSION IF NOT EXISTS postgis SCHEMA public;")
    except Exception:
        pass


    op.create_table(
        "titulos_mineros",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("id_admin_creador", sa.Integer(), nullable=False),
        sa.Column("id_titular", sa.Integer(), nullable=False),
        sa.Column("operador", sa.String(length=100), nullable=True),
        sa.Column("tipo_operador", sa.String(length=20), nullable=True),
        sa.Column("tipo_documento_operador", sa.String(length=20), nullable=True),
        sa.Column("numero_documento_operador", sa.String(length=30), nullable=True),
        sa.Column("placa_mina", sa.String(length=50), nullable=False),
        sa.Column("etapa_actual", sa.String(length=50), nullable=True),
        sa.Column("departamento", sa.String(length=50), nullable=True),
        sa.Column("municipio", sa.String(length=50), nullable=True),
        
        # Geometría simplificada para evitar errores de argumentos
        sa.Column("coordenadas", Geometry(geometry_type="POINT", srid=4326, spatial_index=False), nullable=True),
        
        sa.Column("reservas_minerales", sa.Numeric(), nullable=True),
        sa.Column("tipo_mina", sa.String(length=100), nullable=True),
        sa.Column("tipo_explotacion", sa.String(length=20), nullable=True),
        sa.Column("vida_util", sa.Integer(), nullable=True),
        sa.Column("fecha_expiracion", sa.Date(), nullable=True),
        sa.Column("licencia_ambiental", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("autoridad_ambiental", sa.String(length=50), nullable=True),
        sa.Column("resolucion_licencia_ambiental", sa.String(length=100), nullable=True),
        sa.Column("ruta_pdf_licencia_ambiental", sa.String(length=255), nullable=True),
        sa.Column("inversion_global", sa.Numeric(), nullable=True),
        sa.Column("inversion_ejecutada", sa.Numeric(), nullable=True),
        sa.Column("empleados", sa.Integer(), nullable=True),
        sa.Column("tipo_yacimiento", sa.String(length=50), nullable=True),
        sa.Column("pto", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("resolucion_aprobado_anm", sa.String(length=100), nullable=True),
        sa.Column("ruta_pdf_pto", sa.String(length=255), nullable=True),
        sa.Column("estado_titulo", sa.String(length=20), nullable=True),
        sa.Column("observaciones", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),

        sa.ForeignKeyConstraint(["id_admin_creador"], ["gfd.usuarios.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["id_titular"], ["gfd.usuarios.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("placa_mina", name="uq_titulos_mineros_placa_mina"),
        schema="gfd",
    )

    # Índices
    op.create_index("ix_gfd_titulos_mineros_id_admin_creador", "titulos_mineros", ["id_admin_creador"], unique=False, schema="gfd")
    op.create_index("ix_gfd_titulos_mineros_id_titular", "titulos_mineros", ["id_titular"], unique=False, schema="gfd")
    op.create_index("ix_gfd_titulos_mineros_placa_mina", "titulos_mineros", ["placa_mina"], unique=False, schema="gfd")
    
    # Índice espacial manual (usando GIST)
    op.execute("CREATE INDEX idx_gfd_titulos_mineros_coordenadas ON gfd.titulos_mineros USING GIST (coordenadas);")

def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS gfd.idx_gfd_titulos_mineros_coordenadas;")
    op.drop_index("ix_gfd_titulos_mineros_placa_mina", table_name="titulos_mineros", schema="gfd")
    op.drop_index("ix_gfd_titulos_mineros_id_titular", table_name="titulos_mineros", schema="gfd")
    op.drop_index("ix_gfd_titulos_mineros_id_admin_creador", table_name="titulos_mineros", schema="gfd")
    op.drop_table("titulos_mineros", schema="gfd")