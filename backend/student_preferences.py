"""Área e perfil preferidos do aluno: leitura, validação e gravação.

Não decide quem pode ler ou gravar (isso é da rota) nem filtra o catálogo.
A área fica em ``student_area_preferences`` e o perfil em
``student_learning_profiles``.
"""
from models import KnowledgeArea, LearningProfile, StudentAreaPreference, StudentLearningProfile


class PreferenceError(ValueError):
    """Escolha recusada; a mensagem é mostrada ao aluno."""


def read_preferences(db, student_id):
    """Devolve ``{"area": nome|None, "profile": nome|None}`` do aluno.

    Entidade desativada depois da escolha volta como ``None``, como em
    ``GET /catalog/filters``, que também não a oferece.
    """
    area = (
        db.query(KnowledgeArea.name)
        .join(StudentAreaPreference, StudentAreaPreference.area_id == KnowledgeArea.id)
        .filter(StudentAreaPreference.student_id == student_id, KnowledgeArea.active.is_(True))
        .scalar()
    )
    # A tabela aceita vários perfis por aluno (o importador C1 grava assim).
    profile = (
        db.query(LearningProfile.name)
        .join(StudentLearningProfile, StudentLearningProfile.profile_id == LearningProfile.id)
        .filter(StudentLearningProfile.student_id == student_id, LearningProfile.active.is_(True))
        .order_by(LearningProfile.id)
        .limit(1)
        .scalar()
    )
    return {"area": area, "profile": profile}


def save_preferences(db, student_id, area_name, profile_name):
    """Substitui a escolha do aluno pelos nomes dados; ``None`` limpa o campo.

    Perfil sem área leva junto a área dele, se houver. Levanta
    ``PreferenceError`` antes de qualquer escrita. Quem chama faz o commit.
    """
    area_id, profile_id = _resolve_ids(db, area_name, profile_name)
    for model in (StudentAreaPreference, StudentLearningProfile):
        db.query(model).filter(model.student_id == student_id).delete()
    if area_id is not None:
        db.add(StudentAreaPreference(student_id=student_id, area_id=area_id))
    if profile_id is not None:
        db.add(StudentLearningProfile(student_id=student_id, profile_id=profile_id))


def _resolve_ids(db, area_name, profile_name):
    """Traduz os nomes em ``(area_id, profile_id)``, só entre entidades ativas."""
    area_id = None
    if area_name is not None:
        area_id = (
            db.query(KnowledgeArea.id)
            .filter(KnowledgeArea.name == area_name, KnowledgeArea.active.is_(True))
            .order_by(KnowledgeArea.id)
            .limit(1)
            .scalar()
        )
        if area_id is None:
            raise PreferenceError("Área não encontrada.")
    if profile_name is None:
        return area_id, None

    # O banco não garante nome único: com área escolhida, vale o perfil dela.
    profiles = (
        db.query(LearningProfile.id, LearningProfile.area_id)
        .filter(LearningProfile.name == profile_name, LearningProfile.active.is_(True))
        .order_by(LearningProfile.id)
        .all()
    )
    if not profiles:
        raise PreferenceError("Perfil não encontrado.")
    if area_id is not None:
        for profile_id, profile_area_id in profiles:
            if profile_area_id == area_id:
                return area_id, profile_id
        raise PreferenceError("Esse perfil não pertence à área escolhida.")

    profile_id, profile_area_id = profiles[0]
    # Área desativada vale como "sem área", como em GET /catalog/filters.
    area_id = (
        db.query(KnowledgeArea.id)
        .filter(KnowledgeArea.id == profile_area_id, KnowledgeArea.active.is_(True))
        .scalar()
    )
    return area_id, profile_id
