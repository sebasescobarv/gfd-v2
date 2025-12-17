import os
import sys
from sqlalchemy import select, or_
from sqlalchemy.orm import Session

from app.core.db import SessionLocal
from app.core.security import get_password_hash
from app.models.user import User, UserRole, DocumentType

ADMIN_EMAIL = os.getenv("GFD_ADMIN_EMAIL", "admin@gfd.local")
ADMIN_DOCUMENT = os.getenv("GFD_ADMIN_DOCUMENT", "999999999")
ADMIN_PASSWORD = os.getenv("GFD_ADMIN_PASSWORD", "admin123")


def seed_admin():
    db: Session = SessionLocal()
    try:
        stmt = select(User).where(
            or_(
                User.email == ADMIN_EMAIL,
                User.numero_documento == ADMIN_DOCUMENT,
            )
        )
        existing = db.execute(stmt).scalar_one_or_none()

        if existing:
            print("✔ admin_gfd ya existe")
            return

        admin = User(
            nombre1="Admin",
            nombre2=None,
            apellido1="GFD",
            apellido2=None,
            tipo_documento=DocumentType.cedula,
            numero_documento=ADMIN_DOCUMENT,
            email=ADMIN_EMAIL,
            password_hash=get_password_hash(ADMIN_PASSWORD),
            rol=UserRole.admin_gfd,
            is_active=True,
        )

        db.add(admin)
        db.commit()
        print("✅ admin_gfd creado correctamente")

    except Exception as e:
        db.rollback()
        print("❌ Error creando admin_gfd:", e)
        sys.exit(1)
    finally:
        db.close()


if __name__ == "__main__":
    seed_admin()
