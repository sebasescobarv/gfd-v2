"""restructure produccion: remove frentes, add produccion_cruda/mineral

Revision ID: a1b2c3d4e5f6
Revises: fix001_restore_postgis
Create Date: 2026-04-12 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "a1b2c3d4e5f6"
down_revision = "fix001_restore_postgis"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Eliminar tabla produccion (depende de frentes_produccion)
    op.drop_table("produccion", schema="gfd")

    # 2. Eliminar tabla operarios_frentes (depende de frentes_produccion)
    op.drop_table("operarios_frentes", schema="gfd")

    # 3. Eliminar tabla frentes_produccion
    op.drop_table("frentes_produccion", schema="gfd")

    # 4. Modificar usuarios_operarios: eliminar id_titulo_principal, agregar id_titulo_minero FK
    op.drop_column("usuarios_operarios", "id_titulo_principal", schema="gfd")
    # nullable=True para compatibilidad con filas existentes;
    # la restricción NOT NULL se aplica a nivel ORM.
    op.add_column(
        "usuarios_operarios",
        sa.Column("id_titulo_minero", sa.Integer(), nullable=True),
        schema="gfd",
    )
    op.create_foreign_key(
        "fk_usuarios_operarios_titulo_minero",
        "usuarios_operarios",
        "titulos_mineros",
        ["id_titulo_minero"],
        ["id"],
        source_schema="gfd",
        referent_schema="gfd",
        ondelete="RESTRICT",
    )

    # 5. Crear tabla produccion_cruda
    op.create_table(
        "produccion_cruda",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("id_operario", sa.Integer(), nullable=False),
        sa.Column("id_titulo_minero", sa.Integer(), nullable=False),
        sa.Column("fecha", sa.DateTime(timezone=True), nullable=False),
        sa.Column("cantidad_toneladas", sa.Numeric(), nullable=False),
        sa.Column("observaciones", sa.String(255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["id_operario"], ["gfd.usuarios.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["id_titulo_minero"], ["gfd.titulos_mineros.id"], ondelete="RESTRICT"
        ),
        schema="gfd",
    )

    # 6. Crear tabla produccion_mineral
    op.create_table(
        "produccion_mineral",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("id_operario", sa.Integer(), nullable=False),
        sa.Column("id_titulo_minero", sa.Integer(), nullable=False),
        sa.Column("id_mineral", sa.Integer(), nullable=False),
        sa.Column("fecha", sa.DateTime(timezone=True), nullable=False),
        sa.Column("cantidad_gramos", sa.Numeric(), nullable=False),
        sa.Column("observaciones", sa.String(255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["id_operario"], ["gfd.usuarios.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["id_titulo_minero"], ["gfd.titulos_mineros.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["id_mineral"], ["gfd.minerales.id"], ondelete="RESTRICT"
        ),
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_table("produccion_mineral", schema="gfd")
    op.drop_table("produccion_cruda", schema="gfd")

    op.drop_constraint(
        "fk_usuarios_operarios_titulo_minero",
        "usuarios_operarios",
        schema="gfd",
        type_="foreignkey",
    )
    op.drop_column("usuarios_operarios", "id_titulo_minero", schema="gfd")
    op.add_column(
        "usuarios_operarios",
        sa.Column("id_titulo_principal", sa.Integer(), nullable=True),
        schema="gfd",
    )

    op.create_table(
        "frentes_produccion",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("id_usuario_creador", sa.Integer(), nullable=False),
        sa.Column("id_titular", sa.Integer(), nullable=False),
        sa.Column("id_titulo_minero", sa.Integer(), nullable=False),
        sa.Column("nombre", sa.String(100), nullable=False),
        sa.Column("lat", sa.Float(), nullable=False),
        sa.Column("lng", sa.Float(), nullable=False),
        sa.Column("coordenadas", sa.Text(), nullable=True),
        sa.Column("tipo_frente", sa.String(50), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        schema="gfd",
    )

    op.create_table(
        "operarios_frentes",
        sa.Column("id_operario", sa.Integer(), nullable=False),
        sa.Column("id_frente_produccion", sa.Integer(), nullable=False),
        schema="gfd",
    )

    op.create_table(
        "produccion",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("id_operario", sa.Integer(), nullable=False),
        sa.Column("id_titulo_minero", sa.Integer(), nullable=False),
        sa.Column("id_frente_produccion", sa.Integer(), nullable=False),
        sa.Column("id_turno", sa.Integer(), nullable=False),
        sa.Column("id_mineral", sa.Integer(), nullable=False),
        sa.Column("fecha_produccion", sa.DateTime(timezone=True), nullable=False),
        sa.Column("cantidad_bruto", sa.Numeric(), nullable=False),
        sa.Column("unidad_cantidad_bruto", sa.String(10), nullable=False),
        sa.Column("cantidad_puro", sa.Numeric(), nullable=False),
        sa.Column("unidad_cantidad_puro", sa.String(10), nullable=False),
        sa.Column("ley_mineral", sa.Numeric(), nullable=True),
        sa.Column("observaciones", sa.String(255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        schema="gfd",
    )
