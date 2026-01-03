"""create gfd turnos

Revision ID: 1a22086c1ca1
Revises: 8690725d2a82
Create Date: 2025-12-31 06:16:58.209074

"""
from alembic import op
import sqlalchemy as sa



revision = '1a22086c1ca1'
down_revision = '8690725d2a82'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "turnos",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("tipo", sa.String(length=30), nullable=False),
        sa.Column("hora_inicio", sa.Time(), nullable=False),
        sa.Column("hora_fin", sa.Time(), nullable=False),
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_turnos_tipo",
        "turnos",
        ["tipo"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_turnos_tipo", table_name="turnos", schema="gfd")
    op.drop_table("turnos", schema="gfd")