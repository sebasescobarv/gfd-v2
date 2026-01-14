"""create gfd frentes_produccion (lat/lng + geometry trigger)

Revision ID: 72aa10ccd04f
Revises: 1a22086c1ca1
Create Date: 2025-12-31 06:25:01.140262

"""
from alembic import op
import sqlalchemy as sa

revision = "72aa10ccd04f"
down_revision = "1a22086c1ca1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Requisito para geometry(Point,4326)
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis;")

    op.create_table(
        "frentes_produccion",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),

        sa.Column(
            "id_usuario_creador",
            sa.Integer(),
            sa.ForeignKey("gfd.usuarios.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "id_titular",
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

        sa.Column("nombre", sa.String(length=100), nullable=False),

        # Request llega como lat/lng separados => columnas reales
        sa.Column("lat", sa.Float(), nullable=False),
        sa.Column("lng", sa.Float(), nullable=False),

        # Geometry(Point, 4326) - se setea por trigger
        sa.Column("coordenadas", sa.Text(), nullable=True),  # convertimos abajo

        sa.Column("tipo_frente", sa.String(length=50), nullable=True),

        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),

        schema="gfd",
    )

    # Convertir coordenadas a geometry(Point,4326)
    op.execute(
        "ALTER TABLE gfd.frentes_produccion "
        "ALTER COLUMN coordenadas TYPE geometry(Point,4326) "
        "USING NULL;"
    )

    # Rango válido coordenadas
    op.create_check_constraint(
        "ck_gfd_frentes_produccion_lat_range",
        "frentes_produccion",
        "lat >= -90 AND lat <= 90",
        schema="gfd",
    )
    op.create_check_constraint(
        "ck_gfd_frentes_produccion_lng_range",
        "frentes_produccion",
        "lng >= -180 AND lng <= 180",
        schema="gfd",
    )

    # Trigger: siempre que se inserte o cambie lat/lng => recalcula geometry + updated_at
    op.execute(
        """
        CREATE OR REPLACE FUNCTION gfd.set_frente_coordenadas()
        RETURNS trigger AS $$
        BEGIN
          NEW.coordenadas := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326);
          NEW.updated_at := now();
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )

    op.execute(
        """
        CREATE TRIGGER trg_set_frente_coordenadas
        BEFORE INSERT OR UPDATE OF lat, lng
        ON gfd.frentes_produccion
        FOR EACH ROW
        EXECUTE FUNCTION gfd.set_frente_coordenadas();
        """
    )

    op.create_index(
        "ix_gfd_frentes_produccion_id_titulo_minero",
        "frentes_produccion",
        ["id_titulo_minero"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_frentes_produccion_id_titular",
        "frentes_produccion",
        ["id_titular"],
        unique=False,
        schema="gfd",
    )
    op.create_index(
        "ix_gfd_frentes_produccion_is_active",
        "frentes_produccion",
        ["is_active"],
        unique=False,
        schema="gfd",
    )

    # Índice espacial recomendado
    op.execute(
        "CREATE INDEX ix_gfd_frentes_produccion_coordenadas "
        "ON gfd.frentes_produccion USING GIST (coordenadas);"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_set_frente_coordenadas ON gfd.frentes_produccion;")
    op.execute("DROP FUNCTION IF EXISTS gfd.set_frente_coordenadas();")

    op.execute("DROP INDEX IF EXISTS gfd.ix_gfd_frentes_produccion_coordenadas;")

    op.drop_constraint("ck_gfd_frentes_produccion_lng_range", "frentes_produccion", schema="gfd", type_="check")
    op.drop_constraint("ck_gfd_frentes_produccion_lat_range", "frentes_produccion", schema="gfd", type_="check")

    op.drop_index("ix_gfd_frentes_produccion_is_active", table_name="frentes_produccion", schema="gfd")
    op.drop_index("ix_gfd_frentes_produccion_id_titular", table_name="frentes_produccion", schema="gfd")
    op.drop_index("ix_gfd_frentes_produccion_id_titulo_minero", table_name="frentes_produccion", schema="gfd")

    op.drop_table("frentes_produccion", schema="gfd")
