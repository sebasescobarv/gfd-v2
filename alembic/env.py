from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool, text

from app.core.config import settings
from app.core.db import Base
import app.models  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

APP_SCHEMA = "gfd"
target_metadata = Base.metadata


def include_object(object_, name, type_, reflected, compare_to):
    schema = getattr(object_, "schema", None)
    if reflected and schema is None:
        return False
    return schema == APP_SCHEMA


def run_migrations_offline() -> None:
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
    connectable = create_engine(settings.DATABASE_URL_SYNC, poolclass=pool.NullPool)

    # First, create the schema in a separate connection with autocommit
    # This ensures the schema exists before migrations run.
    schema_conn = connectable.connect().execution_options(isolation_level="AUTOCOMMIT")
    try:
        schema_conn.execute(text(f"CREATE SCHEMA IF NOT EXISTS {APP_SCHEMA}"))
    finally:
        schema_conn.close()

    # Now run migrations with a normal connection
    with connectable.connect() as connection:
        # **FIX 1: Removed the problematic connection.execution_options(isolation_level=None)**
        # The connection starts in autocommit=False mode. The schema is set next, 
        # and context.begin_transaction() handles the rest.

        # Set search path for this session to ensure tables land in 'gfd'
        connection.execute(text(f"SET search_path TO {APP_SCHEMA}"))

        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            include_schemas=True,
            version_table="alembic_version",
            version_table_schema=APP_SCHEMA,
            include_object=include_object,
            # We explicitly handle the schema creation above, so transactional 
            # DDL is usually safe to leave to the default or force True.
            # If DDL still isn't committed, transactional_ddl=False is the next step.
        )

        # FIX 2: Added connection.commit() inside the transaction block 
        # to ensure the Alembic version update is persisted.
        with context.begin_transaction():
            context.run_migrations()
            connection.commit() # <-- Explicit commit for transactional DDL

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()