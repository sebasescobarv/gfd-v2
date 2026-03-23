"""fix: restore postgis geometry column and add lat/lng to titulos_mineros
Revision ID: fix001_restore_postgis
Revises: c8bba49fd7a4
Create Date: 2026-03-23
"""
from alembic import op
revision = "fix001_restore_postgis"
down_revision = "c8bba49fd7a4"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis;")
    op.execute("ALTER TABLE gfd.titulos_mineros ADD COLUMN IF NOT EXISTS lat FLOAT;")
    op.execute("ALTER TABLE gfd.titulos_mineros ADD COLUMN IF NOT EXISTS lng FLOAT;")
    op.execute(
        "ALTER TABLE gfd.titulos_mineros "
        "ALTER COLUMN coordenadas TYPE geometry(Point,4326) "
        "USING NULL;"
    )
    op.execute("""
        CREATE OR REPLACE FUNCTION gfd.set_titulo_coordenadas()
        RETURNS trigger AS $$
        BEGIN
          IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
            NEW.coordenadas := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326);
          END IF;
          NEW.updated_at := now();
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)
    op.execute("""
        CREATE TRIGGER trg_set_titulo_coordenadas
        BEFORE INSERT OR UPDATE OF lat, lng
        ON gfd.titulos_mineros
        FOR EACH ROW EXECUTE FUNCTION gfd.set_titulo_coordenadas();
    """)
def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_set_titulo_coordenadas ON gfd.titulos_mineros;")
    op.execute("DROP FUNCTION IF EXISTS gfd.set_titulo_coordenadas();")
    op.execute("ALTER TABLE gfd.titulos_mineros DROP COLUMN IF EXISTS lat;")
    op.execute("ALTER TABLE gfd.titulos_mineros DROP COLUMN IF EXISTS lng;")
    op.execute(
        "ALTER TABLE gfd.titulos_mineros "
        "ALTER COLUMN coordenadas TYPE TEXT USING NULL;"
    )
