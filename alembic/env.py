from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool, text

from app.core.config import settings
from app.core.db import Base
import app.models  # noqa: F401

# Alembic Config object
config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

APP_SCHEMA = "gfd"
target_metadata = Base.metadata


def include_object(object_, name, type_, reflected, compare_to):
    """
    Limit Alembic autogenerate and reflection to objects
    that belong to APP_SCHEMA only.
    """
    schema = getattr(object_, "schema", None)
    if reflected and schema is None:
        return False
    return schema == APP_SCHEMA


def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode.
    """
    context.configure(
        url=settings.DATABASE_URL_SYNC,
        target_metadata=target_metadata,
        compare_type=True,
        include_schemas=True,
        version_table="alembic_version",
        version_table_schema=APP_SCHEMA,
        include_object=include_object,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode.
    """
    connectable = create_engine(
        settings.DATABASE_URL_SYNC,
        poolclass=pool.NullPool,
        echo=True,
    )

    # Ensure schema exists (autocommit connection)
    schema_conn = connectable.connect().execution_options(
        isolation_level="AUTOCOMMIT"
    )
    try:
        schema_conn.execute(
            text(f"CREATE SCHEMA IF NOT EXISTS {APP_SCHEMA}")
        )
    finally:
        schema_conn.close()

    # Normal migration connection
    with connectable.connect() as connection:
        # IMPORTANT:
        # Include `public` so PostGIS types/functions (geometry, ST_*)
        # are visible while still defaulting objects to `gfd`
        """connection.execute(
            text(f"SET search_path TO {APP_SCHEMA}, public")
        )"""

        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            include_schemas=True,
            version_table="alembic_version",
            version_table_schema=APP_SCHEMA,
            include_object=include_object,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
