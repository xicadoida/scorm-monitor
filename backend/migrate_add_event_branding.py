"""Adiciona os dados de marca do evento: ícone, escolha de ambiente e logos de apoio.

Execute a partir da pasta backend, depois de fazer backup do banco:
``python migrate_add_event_branding.py``. Usa ``database.engine`` (respeita
``DATABASE_URL``) e pode rodar mais de uma vez sem erro nem duplicação.
"""

from datetime import datetime

from sqlalchemy import inspect, text

from database import engine as default_engine
from models import EventFooterLogo

# Logos que o rodapé fixo (Footer.jsx) mostrava antes desta migração. Caminhos
# relativos ao site do frontend, que já guarda os arquivos em public/.
LEGACY_FOOTER_LOGOS = ("/footer-ccom.png", "/footer-nmi.png", "/footer-unb.png")


def _boolean_false_literal(engine) -> str:
    return "FALSE" if engine.dialect.name == "postgresql" else "0"


def migrate(engine=default_engine) -> dict:
    """Aplica a migração em ``engine`` e devolve um resumo do que mudou.

    O resumo traz ``columns_added`` (colunas novas em ``events``), ``table_created``
    (se ``event_footer_logos`` foi criada agora) e ``events_seeded`` (eventos que
    receberam as logos de apoio atuais).
    """

    summary = {"columns_added": [], "table_created": False, "events_seeded": []}
    with engine.begin() as conn:
        existing_columns = {column["name"] for column in inspect(conn).get_columns("events")}
        new_columns = (
            ("icon_url", "VARCHAR(500)"),
            ("show_in_chooser", f"BOOLEAN NOT NULL DEFAULT {_boolean_false_literal(engine)}"),
        )
        for name, definition in new_columns:
            if name not in existing_columns:
                conn.execute(text(f"ALTER TABLE events ADD COLUMN {name} {definition}"))
                summary["columns_added"].append(name)

        summary["table_created"] = not inspect(conn).has_table(EventFooterLogo.__tablename__)
        EventFooterLogo.__table__.create(bind=conn, checkfirst=True)

        # Preserva o rodapé atual: só evento com rodapé ligado e sem nenhuma
        # logo de apoio recebe as três logos fixas, o que torna a regra repetível.
        events_without_logos = conn.execute(
            text(
                "SELECT id FROM events WHERE show_footer = :on "
                "AND id NOT IN (SELECT event_id FROM event_footer_logos "
                "WHERE event_id IS NOT NULL) ORDER BY id"
            ),
            {"on": True},
        ).scalars().all()
        now = datetime.utcnow()
        for event_id in events_without_logos:
            for position, url in enumerate(LEGACY_FOOTER_LOGOS, start=1):
                conn.execute(
                    EventFooterLogo.__table__.insert().values(
                        event_id=event_id, url=url, position=position, created_at=now
                    )
                )
            summary["events_seeded"].append(event_id)
    return summary


if __name__ == "__main__":
    result = migrate()
    print("Colunas adicionadas:", ", ".join(result["columns_added"]) or "nenhuma (já existiam)")
    print("Tabela event_footer_logos:", "criada" if result["table_created"] else "já existia")
    print("Eventos com logos de apoio preservadas:", result["events_seeded"] or "nenhum")
    print("Migração de marca do evento concluída.")
