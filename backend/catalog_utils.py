from datetime import datetime

from models import (
    CatalogState,
    CourseArea,
    CourseProfile,
    CourseTool,
    KnowledgeArea,
    LearningProfile,
    Tool,
)


def touch_catalog(db):
    """Marca que o catálogo mudou dentro da mesma transação da alteração."""
    state = db.query(CatalogState).filter(CatalogState.id == 1).first()
    if state is None:
        state = CatalogState(id=1, updated_at=datetime.utcnow())
        db.add(state)
    else:
        state.updated_at = datetime.utcnow()
    return state


def load_course_catalog_labels(db, courses):
    """Devolve os nomes de ferramentas, áreas e perfis ligados a cada curso.

    ``courses`` é uma lista de ``Course``. O retorno é ``{course.id: {"tools":
    [...], "areas": [...], "profiles": [...]}}`` com uma entrada para cada
    curso, mesmo sem vínculo (listas vazias). Só entram entidades ativas e cada
    lista sai ordenada por nome, sem diferenciar maiúsculas.

    Faz uma consulta por tabela de vínculo (``course_id IN (...)``), nunca uma
    por curso, para o custo não crescer com o tamanho do catálogo. Só leitura.
    """
    labels = {
        course.id: {"tools": [], "areas": [], "profiles": []} for course in courses
    }
    if not labels:
        return labels

    # (chave do resultado, tabela de vínculo, coluna do vínculo, entidade)
    sources = (
        ("tools", CourseTool, CourseTool.tool_id, Tool),
        ("areas", CourseArea, CourseArea.area_id, KnowledgeArea),
        ("profiles", CourseProfile, CourseProfile.profile_id, LearningProfile),
    )
    for key, link, link_column, entity in sources:
        rows = (
            db.query(link.course_id, entity.name)
            .join(entity, entity.id == link_column)
            .filter(link.course_id.in_(list(labels)), entity.active.is_(True))
            .all()
        )
        for course_id, name in rows:
            labels[course_id][key].append(name)
        for course_labels in labels.values():
            course_labels[key].sort(key=str.casefold)
    return labels
