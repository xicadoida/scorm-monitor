"""Testes da lista pública de ambientes (GET /environments).

Usam SQLite temporario e dados sinteticos; nada toca banco ou VPS reais.
"""
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base
from models import Event
from routes import catalog as catalog_routes

EVENT_KEYS = {"kind", "name", "slug", "icon_url", "color_primary"}


class EnvironmentsApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        path = Path(self.temp.name) / "environments.db"
        self.engine = create_engine(
            f"sqlite:///{path.as_posix()}", connect_args={"check_same_thread": False}
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        database_patch = patch.object(catalog_routes, "SessionLocal", self.sessions)
        database_patch.start()
        self.addCleanup(database_patch.stop)

        from main import app

        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def add_events(self, *events):
        with self.sessions() as db:
            db.add_all(events)
            db.commit()

    def get_environments(self):
        response = self.client.get("/environments")
        self.assertEqual(response.status_code, 200)
        return response.json()["environments"]

    def test_lista_sem_token_comeca_pela_plataforma(self):
        environments = self.get_environments()
        self.assertEqual(environments, [{
            "kind": "platform",
            "name": "IAClube",
            "slug": None,
            "icon_url": None,
            "color_primary": None,
        }])

    def test_so_aparece_evento_ativo_com_slug_e_caixa_ligada(self):
        self.add_events(
            Event(name="Visivel", slug="visivel", show_in_chooser=True),
            Event(name="Caixa desligada", slug="desligada", show_in_chooser=False),
            Event(name="Inativo", slug="inativo", show_in_chooser=True, active=False),
            Event(
                name="Arquivado", slug="arquivado", show_in_chooser=True,
                archived_at=datetime.utcnow(),
            ),
            Event(name="Sem slug", slug=None, show_in_chooser=True),
            Event(name="Slug vazio", slug="  ", show_in_chooser=True),
        )
        environments = self.get_environments()
        self.assertEqual([item["name"] for item in environments], ["IAClube", "Visivel"])

    def test_item_de_evento_tem_exatamente_as_chaves_publicas(self):
        self.add_events(Event(
            name="Arctel",
            slug="arctel",
            icon_url="https://exemplo.invalid/icone.png",
            color_primary="#112233",
            color_secondary="#445566",
            logo_url="https://exemplo.invalid/logo.png",
            show_in_chooser=True,
        ))
        item = self.get_environments()[1]
        self.assertEqual(set(item), EVENT_KEYS)
        self.assertEqual(item, {
            "kind": "event",
            "name": "Arctel",
            "slug": "arctel",
            "icon_url": "https://exemplo.invalid/icone.png",
            "color_primary": "#112233",
        })

    def test_eventos_vem_em_ordem_alfabetica_pelo_nome(self):
        self.add_events(
            Event(name="zeta", slug="zeta", show_in_chooser=True),
            Event(name="Beta", slug="beta", show_in_chooser=True),
            Event(name="alfa", slug="alfa", show_in_chooser=True),
        )
        names = [item["name"] for item in self.get_environments()[1:]]
        self.assertEqual(names, ["alfa", "Beta", "zeta"])


if __name__ == "__main__":
    unittest.main()
