"""add missing titulo fields: vertices, area_ha, fecha_inscripcion, clasificacion

Revision ID: b3f1a2e0d9c7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-19

"""

from alembic import op
import sqlalchemy as sa

revision = "b3f1a2e0d9c7"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "titulos_mineros",
        sa.Column("vertices_poligono", sa.Text(), nullable=True),
        schema="gfd",
    )
    op.add_column(
        "titulos_mineros",
        sa.Column("area_ha", sa.Numeric(), nullable=True),
        schema="gfd",
    )
    op.add_column(
        "titulos_mineros",
        sa.Column("fecha_inscripcion", sa.Date(), nullable=True),
        schema="gfd",
    )
    op.add_column(
        "titulos_mineros",
        sa.Column("clasificacion", sa.String(50), nullable=True),
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_column("titulos_mineros", "clasificacion", schema="gfd")
    op.drop_column("titulos_mineros", "fecha_inscripcion", schema="gfd")
    op.drop_column("titulos_mineros", "area_ha", schema="gfd")
    op.drop_column("titulos_mineros", "vertices_poligono", schema="gfd")
