"""add_nombre_proyecto_to_titulos_mineros

Revision ID: c8bba49fd7a4
Revises: 560f7b227ad4
Create Date: 2026-03-13 05:02:03.679281

"""
from alembic import op
import sqlalchemy as sa



revision = 'c8bba49fd7a4'
down_revision = '560f7b227ad4'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "titulos_mineros",
        sa.Column("nombre_proyecto", sa.String(length=150), nullable=True),
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_column(
        "titulos_mineros",
        "nombre_proyecto",
        schema="gfd",
    )