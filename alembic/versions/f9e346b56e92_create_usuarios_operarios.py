"""create usuarios_operarios

Revision ID: REPLACE_ME
Revises: PREVIOUS_REV
Create Date: REPLACE_DATE
"""

from alembic import op
import sqlalchemy as sa


revision = 'f9e346b56e92'
down_revision = 'c25006f0bc93'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "usuarios_operarios",
        sa.Column("id_usuario", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("id_titular", sa.Integer(), nullable=False),
        sa.Column("id_titulo_principal", sa.Integer(), nullable=True),  # opcional (lo conectamos después)
        sa.Column("telefono", sa.String(length=20), nullable=True),
        sa.Column("tipo_direccion", sa.String(length=20), nullable=True),  # Rural/Urbana
        sa.Column("direccion", sa.String(length=200), nullable=True),
        sa.ForeignKeyConstraint(
            ["id_usuario"],
            ["gfd.usuarios.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["id_titular"],
            ["gfd.usuarios.id"],
            ondelete="RESTRICT",
        ),
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_table("usuarios_operarios", schema="gfd")
