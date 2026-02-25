"""create operarios_frentes relation

Revision ID: 560f7b227ad4
Revises: bf0194323ab4
Create Date: 2026-02-23 04:17:34.607274

"""
from alembic import op
import sqlalchemy as sa



revision = '560f7b227ad4'
down_revision = 'bf0194323ab4'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "operarios_frentes",
        sa.Column(
            "id_operario",
            sa.Integer(),
            sa.ForeignKey("gfd.usuarios.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "id_frente_produccion",
            sa.Integer(),
            sa.ForeignKey("gfd.frentes_produccion.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        schema="gfd",
    )

    op.create_index(
        "ix_operarios_frentes_operario",
        "operarios_frentes",
        ["id_operario"],
        unique=False,
        schema="gfd",
    )

    op.create_index(
        "ix_operarios_frentes_frente",
        "operarios_frentes",
        ["id_frente_produccion"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index(
        "ix_operarios_frentes_frente",
        table_name="operarios_frentes",
        schema="gfd",
    )
    op.drop_index(
        "ix_operarios_frentes_operario",
        table_name="operarios_frentes",
        schema="gfd",
    )
    op.drop_table("operarios_frentes", schema="gfd")
