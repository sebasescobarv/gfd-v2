"""create gfd archivos_geoespaciales

Revision ID: bf0194323ab4
Revises: 9621ce5187da
Create Date: 2025-12-31 07:07:15.059153

"""
from alembic import op
import sqlalchemy as sa



revision = 'bf0194323ab4'
down_revision = '9621ce5187da'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "archivos_geoespaciales",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),

        sa.Column(
            "id_titulo_minero",
            sa.Integer(),
            sa.ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
            nullable=False,
        ),

        sa.Column("tipo_archivo", sa.String(length=30), nullable=False),
        sa.Column("nombre", sa.String(length=100), nullable=False),
        sa.Column("ruta_url", sa.String(length=255), nullable=False),

        sa.Column("fecha_carga", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("descripcion", sa.String(length=255), nullable=True),

        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),

        schema="gfd",
    )

    op.create_index(
        "ix_gfd_archivos_geo_id_titulo_minero",
        "archivos_geoespaciales",
        ["id_titulo_minero"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_archivos_geo_is_active",
        "archivos_geoespaciales",
        ["is_active"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_archivos_geo_is_active", table_name="archivos_geoespaciales", schema="gfd")
    op.drop_index("ix_gfd_archivos_geo_id_titulo_minero", table_name="archivos_geoespaciales", schema="gfd")
    op.drop_table("archivos_geoespaciales", schema="gfd")
