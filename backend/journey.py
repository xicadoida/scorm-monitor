"""Regras da tela "Minha jornada": percentual, status, horas e último acesso.

Não monta a resposta; isso fica na rota ``GET /students/{student_code}/journey``
(``routes/students.py``). Só ``completed_course_hours`` consulta o banco, por
ser a conta de horas que a jornada e o Início dividem. "Sessões" são quaisquer
objetos com ``status``, ``updated_at`` e ``started_at``.
"""
from models import Course

STATUS_NOT_STARTED = "not_started"
STATUS_IN_PROGRESS = "in_progress"
STATUS_COMPLETED = "completed"


def is_course_completed(sessions):
    """Diz se o curso está concluído: alguma sessão dele terminou em ``passed``."""
    return any(session.status == "passed" for session in sessions)


def course_progress(sessions):
    """Estima o percentual (0, 50 ou 100) de um curso pelas sessões do aluno.

    100 se concluído, 0 se nunca aberto, 50 nos demais casos. É a única função a
    trocar quando houver a medida real do pacote.
    """
    if is_course_completed(sessions):
        return 100
    return 50 if sessions else 0


def track_progress(completed_courses, total_courses):
    """Calcula o percentual (0 a 100) de unidades concluídas de uma trilha.

    Os dois números vêm de ``course_pairs.count_units`` (o par Essentials e
    Hands On vale 1). Arredonda a metade para cima, como o ``Math.round`` do
    cartão de trilha da home; o ``round`` do Python daria outro número (ex.: 1
    de 8). Sem cursos, 0.
    """
    if total_courses <= 0:
        return 0
    return (200 * completed_courses + total_courses) // (2 * total_courses)


def progress_status(progress):
    """Converte o percentual em ``not_started``, ``in_progress`` ou ``completed``."""
    if progress >= 100:
        return STATUS_COMPLETED
    if progress <= 0:
        return STATUS_NOT_STARTED
    return STATUS_IN_PROGRESS


def hours_converted(durations):
    """Soma cargas horárias (em horas) e arredonda para inteiro, metade para cima.

    Recebe as cargas dos cursos concluídos; curso sem carga (``None``) vale 0.
    """
    return int(sum(duration or 0 for duration in durations) + 0.5)


def completed_course_hours(db, sessions_by_course, current_user):
    """Devolve as horas convertidas do aluno: a carga atual dos cursos concluídos.

    ``sessions_by_course`` são as sessões do aluno por ``course_code``. Cada
    curso conta uma vez e continua contando depois de desativado, ocultado ou
    com a matrícula revogada; apagado do banco, vale 0. Para o aluno entram só
    os cursos do ambiente da sessão (IAClube ou o evento); o administrador
    recebe os de todos os ambientes.
    """
    # A conclusão é do histórico do aluno: por isso a consulta não filtra
    # matrícula, ``active`` nem ``publication``.
    query = db.query(Course.duration_hours).filter(
        Course.course_code.in_([
            code for code, items in sessions_by_course.items() if is_course_completed(items)
        ])
    )
    if not current_user.is_admin:
        query = query.filter(Course.event_id == current_user.active_event_id)
    return hours_converted(duration for duration, in query.all())


def last_access(sessions, visited_at=None):
    """Devolve a data mais recente entre as sessões e ``visited_at``, ou ``None``.

    De cada sessão vale ``updated_at`` e, na falta dele, ``started_at``.
    """
    dates = [session.updated_at or session.started_at for session in sessions]
    dates.append(visited_at)
    return max((date for date in dates if date is not None), default=None)


def utc_iso(value):
    """Formata uma data gravada em UTC sem fuso como ISO 8601 com "Z"; ``None`` passa."""
    return value.isoformat() + "Z" if value else None
