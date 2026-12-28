"""Áreas e perfis preferidos do aluno: leitura, validação e gravação.

Não decide quem pode ler ou gravar (isso é da rota) nem filtra o catálogo.
As áreas ficam em ``student_area_preferences`` e os perfis em
``student_learning_profiles``.
"""
from models import KnowledgeArea, LearningProfile, StudentAreaPreference, StudentLearningProfile

# Resposta de quem não tem preferência (e da sessão de evento).
EMPTY_PREFERENCES = {"areas": [], "profiles": [], "area": None, "profile": None}


class PreferenceError(ValueError):
    """Escolha recusada; a mensagem é mostrada ao aluno."""


def read_preferences(db, student_id):
    """Devolve as áreas e os perfis preferidos do aluno, pelos nomes.

    Chaves: ``areas`` (em ordem de id da área), ``profiles`` (em ordem de id do
    perfil) e, para o frontend que ainda lê um valor só, ``area`` (primeira de
    ``areas``) e ``profile`` (primeiro perfil dessa área; sem área nenhuma, o
    primeiro de ``profiles``). Listas vazias e ``None`` quando não há escolha.

    Entidade desativada depois da escolha some da resposta, como em
    ``GET /catalog/filters``, que também não a oferece.
    """
    areas = (
        db.query(KnowledgeArea.id, KnowledgeArea.name)
        .join(StudentAreaPreference, StudentAreaPreference.area_id == KnowledgeArea.id)
        .filter(StudentAreaPreference.student_id == student_id, KnowledgeArea.active.is_(True))
        .order_by(KnowledgeArea.id)
        .all()
    )
    profiles = (
        db.query(LearningProfile.name, LearningProfile.area_id)
        .join(StudentLearningProfile, StudentLearningProfile.profile_id == LearningProfile.id)
        .filter(StudentLearningProfile.student_id == student_id, LearningProfile.active.is_(True))
        .order_by(LearningProfile.id)
        .all()
    )
    if areas:
        # O frontend antigo filtra o catálogo por área e perfil juntos: um
        # perfil de outra área deixaria a lista dele vazia.
        first_area_id = areas[0][0]
        profile = next((name for name, area_id in profiles if area_id == first_area_id), None)
    else:
        profile = profiles[0][0] if profiles else None
    return {
        "areas": [name for _, name in areas],
        "profiles": [name for name, _ in profiles],
        "area": areas[0][1] if areas else None,
        "profile": profile,
    }


def save_preferences(db, student_id, area_names, profile_names):
    """Substitui a escolha do aluno pelas listas de nomes; lista vazia limpa.

    Com áreas dadas, cada perfil que tem área ativa precisa ser de uma delas.
    Sem áreas, cada perfil leva junto a área dele, se houver. Nome repetido
    conta uma vez. Levanta ``PreferenceError`` antes de qualquer escrita. Quem
    chama faz o commit.
    """
    area_ids, profile_ids = _resolve_ids(db, area_names, profile_names)
    for model in (StudentAreaPreference, StudentLearningProfile):
        db.query(model).filter(model.student_id == student_id).delete()
    db.add_all(StudentAreaPreference(student_id=student_id, area_id=area_id) for area_id in area_ids)
    db.add_all(
        StudentLearningProfile(student_id=student_id, profile_id=profile_id)
        for profile_id in profile_ids
    )


def _resolve_ids(db, area_names, profile_names):
    """Traduz os nomes em ``(ids de área, ids de perfil)``, só entre entidades ativas."""
    area_ids = []
    for name in dict.fromkeys(area_names):
        area_id = (
            db.query(KnowledgeArea.id)
            .filter(KnowledgeArea.name == name, KnowledgeArea.active.is_(True))
            .order_by(KnowledgeArea.id)
            .limit(1)
            .scalar()
        )
        if area_id is None:
            raise PreferenceError("Área não encontrada.")
        area_ids.append(area_id)

    chosen_areas = set(area_ids)
    profile_ids = []
    for name in dict.fromkeys(profile_names):
        # Área desativada vale como "sem área", como em GET /catalog/filters:
        # a junção externa devolve None para ela.
        candidates = (
            db.query(LearningProfile.id, KnowledgeArea.id)
            .outerjoin(
                KnowledgeArea,
                (KnowledgeArea.id == LearningProfile.area_id) & KnowledgeArea.active.is_(True),
            )
            .filter(LearningProfile.name == name, LearningProfile.active.is_(True))
            .order_by(LearningProfile.id)
            .all()
        )
        if not candidates:
            raise PreferenceError("Perfil não encontrado.")
        if not chosen_areas:
            profile_id, profile_area_id = candidates[0]
            if profile_area_id is not None and profile_area_id not in area_ids:
                area_ids.append(profile_area_id)
        else:
            # O banco não garante nome único: vale o perfil de uma das áreas
            # escolhidas e, na falta, o que não tem área ativa.
            profile_id = next(
                (pid for pid, area_id in candidates if area_id in chosen_areas),
                next((pid for pid, area_id in candidates if area_id is None), None),
            )
            if profile_id is None:
                raise PreferenceError("Esse perfil não pertence às áreas escolhidas.")
        if profile_id not in profile_ids:
            profile_ids.append(profile_id)
    return area_ids, profile_ids
