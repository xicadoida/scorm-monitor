"""Regras de escopo de evento aplicadas no servidor.

``EventEmail`` e uma lista de convidados, nunca uma autorizacao por si so.
Participar de um evento depende de ``EventMembership`` confirmada para a conta
e do endereco que ela comprovou controlar. Cargo no evento tambem permite
entrar nele, sem tornar a pessoa participante.
"""

from sqlalchemy import func

from models import Event, EventEmail, EventFooterLogo, EventMembership, Student


def normalize_email(email: str | None) -> str:
    return (email or "").strip().lower()


def load_footer_logos(db, event_id: int | None) -> list[dict]:
    """Lista as logos de apoio do rodapé como ``{id, url}``, na ordem de exibição.

    Sem sessão (``db`` nulo) ou sem logos, devolve lista vazia.
    """

    if db is None or event_id is None:
        return []
    rows = db.query(EventFooterLogo).filter(
        EventFooterLogo.event_id == event_id,
    ).order_by(EventFooterLogo.position, EventFooterLogo.id).all()
    return [{"id": row.id, "url": row.url} for row in rows]


def serialize_event(event: Event | None, db=None) -> dict | None:
    """Converte o evento no dicionário devolvido pela API.

    ``db`` é opcional: sem ele, ``footer_logos`` sai vazio porque as logos
    moram em outra tabela e só podem ser lidas com a sessão.
    """

    if not event:
        return None
    return {
        "id": event.id,
        "name": event.name,
        "slug": event.slug,
        "logo_url": event.logo_url,
        "icon_url": event.icon_url,
        "footer_logos": load_footer_logos(db, event.id),
        "show_in_chooser": bool(event.show_in_chooser),
        "color_primary": event.color_primary,
        "color_secondary": event.color_secondary,
        "item_name": event.item_name,
        "show_progress": event.show_progress,
        "show_footer": event.show_footer,
        "active": event.active,
        "archived_at": event.archived_at,
    }


def get_event_by_slug(db, slug: str | None) -> Event | None:
    normalized_slug = (slug or "").strip().lower()
    if not normalized_slug:
        return None
    return db.query(Event).filter(
        func.lower(Event.slug) == normalized_slug,
        Event.active.is_(True),
    ).first()


def is_email_invited_to_event(db, email: str | None, event_id: int | None) -> bool:
    """Retorna apenas elegibilidade administrativa, sem conceder acesso."""

    normalized_email = normalize_email(email)
    if not normalized_email or event_id is None:
        return False
    return db.query(EventEmail.id).join(
        Event, Event.id == EventEmail.event_id
    ).filter(
        EventEmail.event_id == event_id,
        EventEmail.active.is_(True),
        Event.active.is_(True),
        func.lower(EventEmail.email) == normalized_email,
    ).first() is not None


def has_any_event_invitation(db, email: str | None) -> bool:
    """Mantém o isolamento de contas mesmo depois de arquivar um evento.

    Esta consulta não concede acesso. Ao contrário de
    :func:`is_email_invited_to_event`, ela preserva o escopo de uma conta que
    teve convite para um evento arquivado, evitando que passe a usar o catálogo
    padrão apenas porque o evento deixou de aceitar logins.
    """

    normalized_email = normalize_email(email)
    if not normalized_email:
        return False
    return db.query(EventEmail.id).filter(
        EventEmail.active.is_(True),
        func.lower(EventEmail.email) == normalized_email,
    ).first() is not None


def student_has_active_event_membership(db, student, event_id: int | None) -> bool:
    """Confere o vinculo explicito, o convite atual e a posse do e-mail.

    Esta funcao e deliberadamente usada tanto ao emitir como ao consumir uma
    sessao. Assim, remover um convidado ou trocar o e-mail da conta derruba o
    acesso mesmo que ainda exista um token de sessao assinado e valido.
    """

    if (
        not student
        or not student.active
        or not student.email_verified_at
        or event_id is None
    ):
        return False
    normalized_email = normalize_email(student.email)
    membership = db.query(EventMembership).filter(
        EventMembership.student_code == student.student_code,
        EventMembership.event_id == event_id,
        EventMembership.status == "confirmed",
        EventMembership.revoked_at.is_(None),
        func.lower(EventMembership.email) == normalized_email,
    ).first()
    return membership is not None and is_email_invited_to_event(db, normalized_email, event_id)


def get_event_for_student(db, student, event_id: int | None) -> dict | None:
    if not student_has_active_event_membership(db, student, event_id):
        return None
    return serialize_event(db.query(Event).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first(), db)


def get_confirmed_events_for_student(db, student) -> list[dict]:
    """Lista todos os eventos efetivamente autorizados para exibicao admin."""

    if not student or not student.active or not student.email_verified_at:
        return []
    memberships = db.query(EventMembership).filter(
        EventMembership.student_code == student.student_code,
        EventMembership.status == "confirmed",
        EventMembership.revoked_at.is_(None),
        func.lower(EventMembership.email) == normalize_email(student.email),
    ).all()
    result = []
    for membership in memberships:
        event = get_event_for_student(db, student, membership.event_id)
        if event:
            result.append(event)
    return result


def current_participants(db, event_id: int) -> list:
    """Lista os participantes atuais do evento, como ``Student``, por ``id``.

    É quem tem vínculo confirmado e não revogado, conta ativa, e-mail confirmado
    e convite ativo, tudo no e-mail atual da conta. Cargo não torna ninguém
    participante.
    """
    emails = {
        membership.student_code: normalize_email(membership.email)
        for membership in db.query(EventMembership).filter(
            EventMembership.event_id == event_id,
            EventMembership.status == "confirmed",
            EventMembership.revoked_at.is_(None),
        )
    }
    students = db.query(Student).filter(
        Student.active.is_(True), Student.student_code.in_(emails),
    ).order_by(Student.id).all()
    return [
        student for student in students
        if student.email_verified_at is not None
        and emails[student.student_code] == normalize_email(student.email)
        and is_email_invited_to_event(db, student.email, event_id)
    ]


def has_event_scope(db, student) -> bool:
    """Indica se a conta deve entrar pelo ambiente de evento, nao pelo padrao."""

    if not student or not student.active:
        return False
    if has_any_event_invitation(db, student.email):
        return True
    return bool(get_confirmed_events_for_student(db, student))


def course_is_available_for_event(course, event_id: int | None) -> bool:
    """Mantem a separacao entre catalogo padrao e catalogos de evento."""

    return bool(course and course.active and course.event_id == event_id)


def _teaches_course(db, student, course) -> bool:
    """Diz se um cargo de professor vigente inclui o curso."""
    # Import local: ``auth_utils`` importa este módulo.
    from access_control import teacher_courses
    from auth_utils import active_grants

    courses = teacher_courses(active_grants(db, student.student_code))
    if course.event_id not in courses:
        return False
    assigned = courses[course.event_id]
    return assigned is None or course.course_code in assigned


def student_can_access_course(db, student, course, active_event_id: int | None = None) -> bool:
    """Aplica identidade, vinculo de evento, cargo de professor e estado do curso.

    No ambiente de um evento entra quem participa dele e, só nos cursos dele, o
    professor. Outros cargos não abrem curso.
    """

    if not student or not student.active or student.email_verified_at is None:
        return False
    if active_event_id is not None:
        return course_is_available_for_event(course, active_event_id) and (
            student_has_active_event_membership(db, student, active_event_id)
            or _teaches_course(db, student, course)
        )
    return not has_event_scope(db, student) and course_is_available_for_event(course, None)
