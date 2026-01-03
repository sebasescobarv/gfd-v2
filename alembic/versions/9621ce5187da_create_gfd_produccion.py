"""create gfd produccion

Revision ID: 9621ce5187da
Revises: 72aa10ccd04f
Create Date: 2025-12-31 06:41:16.513092

"""
from alembic import op
import sqlalchemy as sa



revision = '9621ce5187da'
down_revision = '72aa10ccd04f'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "produccion",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),

        sa.Column(
            "id_operario",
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
        sa.Column(
            "id_frente_produccion",
            sa.Integer(),
            sa.ForeignKey("gfd.frentes_produccion.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_turno",
            sa.Integer(),
            sa.ForeignKey("gfd.turnos.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_mineral",
            sa.Integer(),
            sa.ForeignKey("gfd.minerales.id", ondelete="RESTRICT"),
            nullable=False,
        ),

        sa.Column("fecha_produccion", sa.DateTime(timezone=True), nullable=False),

        sa.Column("cantidad_bruto", sa.Numeric(), nullable=False),
        sa.Column("unidad_cantidad_bruto", sa.String(length=10), nullable=False),

        sa.Column("cantidad_puro", sa.Numeric(), nullable=False),
        sa.Column("unidad_cantidad_puro", sa.String(length=10), nullable=False),

        sa.Column("ley_mineral", sa.Numeric(), nullable=True),
        sa.Column("observaciones", sa.String(length=255), nullable=True),

        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),

        schema="gfd",
    )

    op.create_index("ix_gfd_produccion_id_operario", "produccion", ["id_operario"], unique=False, schema="gfd")
    op.create_index("ix_gfd_produccion_id_titulo_minero", "produccion", ["id_titulo_minero"], unique=False, schema="gfd")
    op.create_index("ix_gfd_produccion_id_frente_produccion", "produccion", ["id_frente_produccion"], unique=False, schema="gfd")
    op.create_index("ix_gfd_produccion_id_turno", "produccion", ["id_turno"], unique=False, schema="gfd")
    op.create_index("ix_gfd_produccion_id_mineral", "produccion", ["id_mineral"], unique=False, schema="gfd")
    op.create_index("ix_gfd_produccion_fecha_produccion", "produccion", ["fecha_produccion"], unique=False, schema="gfd")


def downgrade() -> None:
    op.drop_index("ix_gfd_produccion_fecha_produccion", table_name="produccion", schema="gfd")
    op.drop_index("ix_gfd_produccion_id_mineral", table_name="produccion", schema="gfd")
    op.drop_index("ix_gfd_produccion_id_turno", table_name="produccion", schema="gfd")
    op.drop_index("ix_gfd_produccion_id_frente_produccion", table_name="produccion", schema="gfd")
    op.drop_index("ix_gfd_produccion_id_titulo_minero", table_name="produccion", schema="gfd")
    op.drop_index("ix_gfd_produccion_id_operario", table_name="produccion", schema="gfd")
    op.drop_table("produccion", schema="gfd")