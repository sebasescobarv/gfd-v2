"""create gfd titulo_mineral m2m

Revision ID: 8690725d2a82
Revises: 46ad7395e4dd
Create Date: 2025-12-30 03:27:58.611193

"""
from alembic import op
import sqlalchemy as sa



revision = '8690725d2a82'
down_revision = '46ad7395e4dd'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "titulos_mineros_minerales",
        sa.Column(
            "id_titulo_minero",
            sa.Integer(),
            sa.ForeignKey("gfd.titulos_mineros.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_mineral",
            sa.Integer(),
            sa.ForeignKey("gfd.minerales.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id_titulo_minero", "id_mineral", name="pk_titulo_mineral"),
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_tmm_id_titulo_minero",
        "titulos_mineros_minerales",
        ["id_titulo_minero"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_tmm_id_mineral",
        "titulos_mineros_minerales",
        ["id_mineral"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_tmm_id_mineral", table_name="titulos_mineros_minerales", schema="gfd")
    op.drop_index("ix_gfd_tmm_id_titulo_minero", table_name="titulos_mineros_minerales", schema="gfd")
    op.drop_table("titulos_mineros_minerales", schema="gfd")