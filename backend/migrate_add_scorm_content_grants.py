"""Executar explicitamente no banco autorizado antes de ativar o gateway."""
from database import engine
from models import ScormContentGrant


def migrate(bind):
    ScormContentGrant.__table__.create(bind=bind, checkfirst=True)


if __name__ == '__main__':
    migrate(engine)
    print('Tabela scorm_content_grants disponível; nenhum arquivo publicado.')
