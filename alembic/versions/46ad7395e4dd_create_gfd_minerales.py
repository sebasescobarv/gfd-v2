"""create gfd minerales

Revision ID: 46ad7395e4dd
Revises: a33028bb8906
Create Date: 2025-12-30 03:03:44.372610

"""
from alembic import op
import sqlalchemy as sa



revision = '46ad7395e4dd'
down_revision = 'a33028bb8906'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "minerales",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("nombre", sa.String(length=50), nullable=False, unique=True),
        sa.Column("precio_referencia", sa.Numeric(14, 4), nullable=True),
        sa.Column("unidad_referencia", sa.String(length=20), nullable=True),
        sa.Column("uso_descripcion", sa.String(length=255), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_minerales_nombre",
        "minerales",
        ["nombre"],
        unique=True,
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_minerales_is_active",
        "minerales",
        ["is_active"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_minerales_is_active", table_name="minerales", schema="gfd")
    op.drop_index("ix_gfd_minerales_nombre", table_name="minerales", schema="gfd")
    op.drop_table("minerales", schema="gfd")