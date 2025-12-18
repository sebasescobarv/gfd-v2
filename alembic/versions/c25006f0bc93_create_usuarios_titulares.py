"""create usuarios_titulares

Revision ID: REPLACE_ME
Revises: PREVIOUS_REV
Create Date: REPLACE_DATE
"""

from alembic import op
import sqlalchemy as sa



revision = 'c25006f0bc93'
down_revision = 'e9fb0eeac90f'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "usuarios_titulares",
        sa.Column("id_usuario", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("tipo_persona", sa.String(length=30), nullable=False),  # Juridica, Natural, Comunidad etnica
        sa.Column("usuario_anm", sa.String(length=50), nullable=True),
        sa.Column("fecha_nacimiento", sa.Date(), nullable=True),
        sa.Column("fecha_establecimiento", sa.Date(), nullable=True),
        sa.Column("sexo", sa.String(length=10), nullable=True),
        sa.Column("pais", sa.String(length=50), nullable=True),
        sa.Column("departamento", sa.String(length=50), nullable=True),
        sa.Column("municipio", sa.String(length=50), nullable=True),
        sa.Column("tipo_direccion", sa.String(length=20), nullable=True),  # Rural/Urbana
        sa.Column("direccion", sa.String(length=200), nullable=True),
        sa.Column("codigo_postal", sa.String(length=20), nullable=True),
        sa.Column("telefono1", sa.String(length=20), nullable=True),
        sa.Column("telefono2", sa.String(length=20), nullable=True),
        sa.Column("correo_alterno", sa.String(length=100), nullable=True),
        sa.ForeignKeyConstraint(
            ["id_usuario"],
            ["gfd.usuarios.id"],
            ondelete="CASCADE",
        ),
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_table("usuarios_titulares", schema="gfd")
