"""create gfd audit_logs

Revision ID: a33028bb8906
Revises: dbcf57bd5eda
Create Date: 2025-12-29 19:52:30.611659

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "a33028bb8906"
down_revision = "dbcf57bd5eda"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("gfd.usuarios.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("accion", sa.String(length=50), nullable=False),
        sa.Column("entidad", sa.String(length=50), nullable=False),
        sa.Column("entidad_id", sa.String(length=50), nullable=True),
        sa.Column("descripcion", sa.String(length=255), nullable=True),
        sa.Column(
            "fecha_hora",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("origen_ip", sa.String(length=50), nullable=True),
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_audit_logs_user_id",
        "audit_logs",
        ["user_id"],
        unique=False,
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_audit_logs_entidad_entidad_id",
        "audit_logs",
        ["entidad", "entidad_id"],
        unique=False,
        schema="gfd",
    )

    op.create_index(
        "ix_gfd_audit_logs_fecha_hora",
        "audit_logs",
        ["fecha_hora"],
        unique=False,
        schema="gfd",
    )


def downgrade() -> None:
    op.drop_index("ix_gfd_audit_logs_fecha_hora", table_name="audit_logs", schema="gfd")
    op.drop_index("ix_gfd_audit_logs_entidad_entidad_id", table_name="audit_logs", schema="gfd")
    op.drop_index("ix_gfd_audit_logs_user_id", table_name="audit_logs", schema="gfd")
    op.drop_table("audit_logs", schema="gfd")
