"""Add a dedicated staging administrator with a password read from a terminal."""
from getpass import getpass
import os
from pathlib import Path
import sys
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from staging_config import validate  # noqa: E402


def main():
    validate()
    email = input("Email do administrador de homologacao: ").strip().lower()
    admins = {value.strip().lower() for value in os.environ["ADMIN_EMAILS"].split(",")}
    if not email or email not in admins:
        raise SystemExit("Email nao autorizado em ADMIN_EMAILS da homologacao.")
    password = getpass("Senha nova, nao usada em producao: ")
    if len(password) < 12 or password != getpass("Confirme a senha: "):
        raise SystemExit("Senha deve ter ao menos 12 caracteres e as duas entradas devem coincidir.")
    from database import SessionLocal
    from models import Student
    from security import hash_password
    from sqlalchemy import func
    with SessionLocal() as db:
        if db.query(Student).filter(func.lower(func.trim(Student.email)) == email).first():
            raise SystemExit("Conta ja existe; nenhuma senha foi alterada.")
        db.add(Student(student_code="hml_" + uuid4().hex, name="Admin homologacao", email=email, password_hash=hash_password(password)))
        db.commit()
    print("Administrador de homologacao criado. Nenhum email foi enviado.")


if __name__ == "__main__":
    main()
