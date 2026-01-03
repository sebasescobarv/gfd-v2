"""create gfd frentes_produccion

Revision ID: 72aa10ccd04f
Revises: 1a22086c1ca1
Create Date: 2025-12-31 06:25:01.140262

"""
from alembic import op
import sqlalchemy as sa



revision = '72aa10ccd04f'
down_revision = '1a22086c1ca1'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "frentes_produccion",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),

        sa.Column(
            "id_usuario_creador",
            sa.Integer(),
            sa.ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_titular",
            sa.Integer(),
            sa.ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_titulo_minero",
            sa.Integer(),
            sa.ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
            nullable=False,
        ),

        sa.Column("nombre", sa.String(length=100), nullable=False),

        # Geometry(Point, 4326)
        sa.Column("coordenadas", sa.Text(), nullable=False),  # se ajusta a Geometry via ALTER abajo

        sa.Column("tipo_frente", sa.String(length=50), nullable=True),

        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),

        schema="gfd",
    )

    # Convertimos 'coordenadas' a geometry(Point,4326) usando PostGIS
    op.execute(
        "ALTER TABLE gfd.frentes_produccion "
        "ALTER COLUMN coordenadas TYPE geometry(Point,4326) "
        "USING ST_SetSRID(coordenadas::geometry, 4326);"
    )

    op.create_index(
        "ix_gfd_frentes_produccion_id_titulo_minero",
        "frentes_produccion",
        ["id_titulo_minero"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_frentes_produccion_id_titular",
        "frentes_produccion",
        ["id_titular"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_frentes_produccion_is_active",
        "frentes_produccion",
        ["is_active"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_frentes_produccion_is_active", table_name="frentes_produccion", schema="gfd")
    op.drop_index("ix_gfd_frentes_produccion_id_titular", table_name="frentes_produccion", schema="gfd")
    op.drop_index("ix_gfd_frentes_produccion_id_titulo_minero", table_name="frentes_produccion", schema="gfd")
    op.drop_table("frentes_produccion", schema="gfd")
