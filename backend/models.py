from datetime import datetime
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
    true,
)
from database import Base


# Valores aceitos em ``courses.course_type``; NULL = tipo não informado.
COURSE_TYPES = ("theoretical", "workshop")

# Estado de publicação de curso e trilha; só ``published`` é apresentável.
PUBLICATION_STATES = ("pending", "published", "hidden")
# Tipo de acesso de curso e trilha.
ACCESS_TYPES = ("open", "closed", "paid")
# Relação entre os cursos de uma trilha, na tela: ordem livre, em sequência ou
# pré-requisitos por curso. É só informação: a API não bloqueia curso por ela.
COURSE_RELATIONS = ("free", "sequential", "prerequisites")

# Cargos gravados em ``role_grants``. O administrador mestre não entra: é quem
# está em ``ADMIN_EMAILS``. O que cada cargo pode fazer está em ``access_control``.
PLATFORM_ROLES = ("admin_delegado", "consulta")  # valem em tudo, sem evento
EVENT_ROLES = ("admin_evento", "professor", "empresa")  # um evento por concessão
ROLES = PLATFORM_ROLES + EVENT_ROLES

# ``course_comments``: sobre o que o comentário fala e quem o lê.
COMMENT_ABOUT = ("curso", "essentials", "hands_on")
COMMENT_VISIBILITY = ("admin", "public")  # só administradores, ou também os alunos
COMMENT_MAX_LENGTH = 1000

# ``enrollments.source``, de onde veio a inscrição: o próprio aluno, um
# administrador ou uma turma. ``legacy`` = anterior à coluna, origem desconhecida.
ENROLLMENT_SOURCES = ("self", "admin", "class", "legacy")

# Regras de e-mail automático, por camada: as do IAClube têm um texto só; as de
# evento têm texto e liga/desliga por evento.
PLATFORM_EMAIL_RULES = ("lembrete_acesso", "proximo_curso_trilha")
EVENT_EMAIL_RULES = ("convite_evento", "lembrete_acesso_evento")
EMAIL_RULES = PLATFORM_EMAIL_RULES + EVENT_EMAIL_RULES


def _publication_access_checks(table_name):
    # migrate_add_estado_acesso.py repete estes CHECK.
    return (
        CheckConstraint(f"publication IN {PUBLICATION_STATES}", name=f"ck_{table_name}_publication"),
        CheckConstraint(f"access IN {ACCESS_TYPES}", name=f"ck_{table_name}_access"),
    )


class CourseSession(Base):
    __tablename__ = "course_sessions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(100), index=True)
    course_id = Column(String(100), index=True)
    status = Column(String(50), default="not_attempted")
    completed = Column(Boolean, default=False)
    session_time = Column(String(50), default="")
    score_raw = Column(Integer, nullable=True)
    suspend_data = Column(String(5000), default="")
    lesson_location = Column(String(255), default="")
    started_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    ended_at = Column(DateTime, nullable=True)
    # Tempo com o curso aberto, somado pelo servidor a cada batimento
    # (migrate_add_session_active_seconds.py). NULL em last_heartbeat_at = a
    # sessão ainda não recebeu batimento, e o trecho conta desde started_at.
    active_seconds = Column(Integer, nullable=False, default=0, server_default="0")
    last_heartbeat_at = Column(DateTime, nullable=True)


class CourseSessionArchive(Base):
    """Sessão tirada de ``course_sessions``: progresso zerado ou inscrição cancelada.

    Ao zerar, guarda as mesmas colunas, o id original em ``session_id``, quando foi
    (``reset_at``, UTC) e quem zerou (``reset_by``, ``student_code``). No
    cancelamento (``routes/enrollments.py``) fica só o número: as colunas copiadas
    ficam vazias e ``reset_by`` é ``""``.

    Nenhuma leitura de progresso passa por aqui. ``session_id`` também impede que
    o número volte a ser usado (``POST /sessions/start``). Criada por
    ``migrate_add_session_archive.py``, que repete este esquema.
    """
    __tablename__ = "course_sessions_archive"

    id = Column(Integer, primary_key=True)
    session_id = Column(Integer, nullable=False, index=True)
    # As colunas copiadas aceitam vazio e não têm padrão: uma linha pode guardar
    # só o número de uma sessão apagada.
    student_id = Column(String(100))
    course_id = Column(String(100))
    status = Column(String(50))
    completed = Column(Boolean)
    session_time = Column(String(50))
    score_raw = Column(Integer)
    suspend_data = Column(String(5000))
    lesson_location = Column(String(255))
    started_at = Column(DateTime)
    updated_at = Column(DateTime)
    completed_at = Column(DateTime)
    ended_at = Column(DateTime)
    active_seconds = Column(Integer)
    last_heartbeat_at = Column(DateTime)
    reset_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    reset_by = Column(String(100), nullable=False)


class Course(Base):
    __tablename__ = "courses"
    __table_args__ = (
        CheckConstraint(
            "course_type IS NULL OR course_type IN ('theoretical', 'workshop')",
            name="ck_courses_course_type",
        ),
        *_publication_access_checks(__tablename__),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), index=True)
    course_code = Column(String(100), unique=True, index=True)
    scorm_path = Column(String(500))
    active = Column(Boolean, default=True)
    # Uma exclusão administrativa arquiva o curso em vez de apagar sessões,
    # matrículas e referências de frequência que usam o course_code.
    archived_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    # NULL = curso público (aparece pra todo mundo que não é de evento nenhum)
    # preenchido = curso só aparece pra alunos cujo email está na lista do evento
    event_id = Column(Integer, nullable=True, index=True)
    # Cor usada nos elementos de ação do cartão deste curso.
    color_primary = Column(String(20), nullable=True)
    passing_score = Column(Integer, default=80)
    # Metadados usados pelo catálogo público. São opcionais para preservar os
    # cursos existentes, que podem ser enriquecidos aos poucos pelo admin.
    tool = Column(String(255), nullable=True)
    duration_hours = Column(Integer, nullable=True)
    catalog_url = Column(String(500), nullable=True)
    thumbnail_url = Column(String(500), nullable=True)
    short_description = Column(String(500), nullable=True)
    # Ficha do curso (migrate_add_trilha_ficha.py); os capítulos ficam em CourseChapter.
    description = Column(Text, nullable=True)
    course_type = Column(String(20), nullable=True)
    catalog_status = Column(String(30), default="active")
    # migrate_add_estado_acesso.py. O padrão ``published`` mantém visível o curso
    # criado pelo admin; quem precisa de ``pending`` grava explicitamente.
    publication = Column(String(20), nullable=False, default="published", server_default="published")
    access = Column(String(20), nullable=False, default="open", server_default="open")
    # ``slug`` do arquivo de catálogo: serve só para reconhecer o mesmo curso na
    # próxima importação. Não é identidade nem link.
    source_key = Column(String(100), nullable=True, unique=True, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow)


class _LearningCatalogEntity:
    """Identidade estável das entidades C1; nomes não são identificadores."""

    id = Column(Integer, primary_key=True)
    code = Column(String(100), nullable=False, unique=True)
    name = Column(String(255), nullable=False)
    active = Column(Boolean, nullable=False, default=True, server_default=true())


def _learning_catalog_checks(table_name):
    # SQLite não aplica o limite VARCHAR; as checks também protegem escrita SQL.
    return (
        CheckConstraint("length(trim(code)) > 0 AND length(code) <= 100", name=f"ck_{table_name}_code"),
        CheckConstraint("length(name) <= 255", name=f"ck_{table_name}_name"),
        CheckConstraint("active IN (false, true)", name=f"ck_{table_name}_active"),
    )


class Tool(_LearningCatalogEntity, Base):
    __tablename__ = "tools"
    # migrate_add_contrato_catalogo.py repete o padrão e o CHECK de has_slug.
    __table_args__ = _learning_catalog_checks(__tablename__) + (
        CheckConstraint("has_slug IN (false, true)", name="ck_tools_has_slug"),
    )
    # Falso = a ferramenta não tem ``slug`` no arquivo de catálogo: ``code`` foi
    # derivado do nome e não sai como ``slug`` nas rotas do contrato.
    has_slug = Column(Boolean, nullable=False, default=True, server_default=true())


class Track(_LearningCatalogEntity, Base):
    __tablename__ = "tracks"
    __table_args__ = (
        _learning_catalog_checks(__tablename__)
        + _publication_access_checks(__tablename__)
        + (
            # migrate_add_track_editing.py repete este CHECK.
            CheckConstraint(
                f"course_relation IS NULL OR course_relation IN {COURSE_RELATIONS}",
                name="ck_tracks_course_relation",
            ),
        )
    )
    # Área única da trilha (areas.json); NULL = ainda sem área. Preenchida por
    # migrate_add_track_area.py.
    area_id = Column(
        Integer, ForeignKey("knowledge_areas.id", ondelete="RESTRICT"),
        nullable=True, index=True,
    )
    # Tema da ficha da trilha (migrate_add_trilha_ficha.py); NULL = sem tema.
    theme = Column(String(255), nullable=True)
    # migrate_add_estado_acesso.py. O padrão no banco cobre o importador C1,
    # que só insere code, name e active.
    publication = Column(String(20), nullable=False, default="published", server_default="published")
    access = Column(String(20), nullable=False, default="open", server_default="open")
    # NULL = trilha sem evento. Sem FK, como ``courses.event_id``.
    event_id = Column(Integer, nullable=True, index=True)
    # Ficha editada no painel (migrate_add_track_editing.py); NULL = não informado.
    summary = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    course_relation = Column(String(20), nullable=True)  # um de COURSE_RELATIONS
    # Preenchido = trilha arquivada ("apagada"): some das telas, mas a linha, o
    # histórico e o código continuam.
    archived_at = Column(DateTime, nullable=True)


class LearningProfile(_LearningCatalogEntity, Base):
    __tablename__ = "learning_profiles"
    __table_args__ = _learning_catalog_checks(__tablename__)
    # Área a que o perfil pertence (areas.json); NULL = sem área. Preenchida por
    # migrate_add_track_area.py.
    area_id = Column(
        Integer, ForeignKey("knowledge_areas.id", ondelete="RESTRICT"),
        nullable=True, index=True,
    )


class KnowledgeArea(_LearningCatalogEntity, Base):
    __tablename__ = "knowledge_areas"
    __table_args__ = _learning_catalog_checks(__tablename__)


class CourseTool(Base):
    __tablename__ = "course_tools"
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="RESTRICT"), primary_key=True)
    tool_id = Column(Integer, ForeignKey("tools.id", ondelete="RESTRICT"), primary_key=True)
    __table_args__ = (Index("ix_course_tools_tool_id", "tool_id"),)


class TrackCourse(Base):
    __tablename__ = "track_courses"
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="RESTRICT"), primary_key=True)
    position = Column(Integer, nullable=True)
    __table_args__ = (
        CheckConstraint(
            "position IS NULL OR (position > 0 AND position = CAST(position AS INTEGER))",
            name="ck_track_courses_position",
        ),
        UniqueConstraint("track_id", "position", name="uq_track_courses_track_position"),
        Index("ix_track_courses_course_id", "course_id"),
    )


class TrackCompetency(Base):
    """Competência de saída de uma trilha; ``position`` (a partir de 1) dá a ordem."""
    __tablename__ = "track_competencies"
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    position = Column(Integer, primary_key=True)
    text = Column(Text, nullable=False)
    __table_args__ = (CheckConstraint("position > 0", name="ck_track_competencies_position"),)


class TrackPlannedCourse(Base):
    """Curso citado numa trilha e ainda sem cadastro: só o título, na ordem de ``position``."""
    __tablename__ = "track_planned_courses"
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    position = Column(Integer, primary_key=True)
    title = Column(Text, nullable=False)
    __table_args__ = (CheckConstraint("position > 0", name="ck_track_planned_courses_position"),)


class TrackVisit(Base):
    """Última vez (UTC) que o aluno abriu a tela de uma trilha.

    Uma linha por aluno e trilha: nova visita só atualiza ``visited_at``. Criada
    por ``migrate_add_track_visits.py``.
    """
    __tablename__ = "track_visits"
    # Sem FK, como em ``course_sessions``: o código do aluno é o vínculo lógico.
    student_code = Column(String(100), primary_key=True)
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    visited_at = Column(DateTime, nullable=False)


class TrackFavorite(Base):
    """Trilha que o aluno marcou como favorita; a linha existe enquanto a marca vale.

    Uma linha por aluno e trilha; ``created_at`` (UTC) é quando ela foi marcada.
    Criada por ``migrate_add_track_favorites.py``.
    """
    __tablename__ = "track_favorites"
    # Sem FK, como em ``track_visits``: o código do aluno é o vínculo lógico.
    student_code = Column(String(100), primary_key=True)
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    created_at = Column(DateTime, nullable=False)


class CourseChapter(Base):
    """Capítulo de um curso; ``position`` é o número do capítulo (a partir de 1)."""
    __tablename__ = "course_chapters"
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="RESTRICT"), primary_key=True)
    position = Column(Integer, primary_key=True)
    title = Column(Text, nullable=False)
    __table_args__ = (CheckConstraint("position > 0", name="ck_course_chapters_position"),)


class CourseArea(Base):
    __tablename__ = "course_areas"
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="RESTRICT"), primary_key=True)
    area_id = Column(Integer, ForeignKey("knowledge_areas.id", ondelete="RESTRICT"), primary_key=True)
    __table_args__ = (Index("ix_course_areas_area_id", "area_id"),)


class CourseProfile(Base):
    __tablename__ = "course_profiles"
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="RESTRICT"), primary_key=True)
    profile_id = Column(Integer, ForeignKey("learning_profiles.id", ondelete="RESTRICT"), primary_key=True)
    __table_args__ = (Index("ix_course_profiles_profile_id", "profile_id"),)


class TrackProfile(Base):
    __tablename__ = "track_profiles"
    track_id = Column(Integer, ForeignKey("tracks.id", ondelete="RESTRICT"), primary_key=True)
    profile_id = Column(Integer, ForeignKey("learning_profiles.id", ondelete="RESTRICT"), primary_key=True)
    # Ordem da trilha no percurso do perfil (a partir de 1); NULL vai para o fim.
    # Pode repetir. migrate_add_contrato_catalogo.py repete o CHECK.
    position = Column(Integer, nullable=True)
    __table_args__ = (
        CheckConstraint(
            "position IS NULL OR (position > 0 AND position = CAST(position AS INTEGER))",
            name="ck_track_profiles_position",
        ),
        Index("ix_track_profiles_profile_id", "profile_id"),
    )


class StudentLearningProfile(Base):
    __tablename__ = "student_learning_profiles"
    student_id = Column(Integer, ForeignKey("students.id", ondelete="RESTRICT"), primary_key=True)
    profile_id = Column(Integer, ForeignKey("learning_profiles.id", ondelete="RESTRICT"), primary_key=True)
    __table_args__ = (Index("ix_student_learning_profiles_profile_id", "profile_id"),)


class StudentAreaPreference(Base):
    """Área preferida do aluno; uma linha por área escolhida.

    Os perfis preferidos ficam em ``student_learning_profiles``. Criada por
    ``migrate_add_student_preferences.py``; a chave com as duas colunas vem de
    ``migrate_student_preferences_many_areas.py``.
    """
    __tablename__ = "student_area_preferences"
    student_id = Column(Integer, ForeignKey("students.id", ondelete="RESTRICT"), primary_key=True)
    area_id = Column(Integer, ForeignKey("knowledge_areas.id", ondelete="RESTRICT"), primary_key=True)


class CatalogState(Base):
    """Registro único com a versão atual do catálogo público."""
    __tablename__ = "catalog_state"

    id = Column(Integer, primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ScormPublication(Base):
    """Intenção durável e exclusão por curso; committed acompanha Course no commit."""
    __tablename__ = 'scorm_publications'

    course_code = Column(String(100), primary_key=True)
    token = Column(String(32), nullable=False)
    state = Column(String(20), nullable=False, default='pending')
    target_key = Column(String(64), nullable=False)
    had_previous = Column(Boolean, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class ScormContentGrant(Base):
    """Acesso curto de um lançamento; nunca contém o bearer do LMS."""
    __tablename__ = 'scorm_content_grants'

    id = Column(String(32), primary_key=True)
    session_id = Column(Integer, nullable=False, index=True)
    student_code = Column(String(100), nullable=False)
    course_code = Column(String(100), nullable=False)
    auth_version = Column(Integer, nullable=False)
    auth_epoch = Column(String(64), nullable=False)
    active_event_id = Column(Integer, nullable=True)
    auth_expires_at = Column(Integer, nullable=False)
    expires_at = Column(Integer, nullable=False, index=True)
    ticket_expires_at = Column(Integer, nullable=False)
    ticket_hash = Column(String(64), nullable=True, unique=True)
    cookie_hash = Column(String(64), nullable=True)
    redeemed_at = Column(DateTime, nullable=True)
    revoked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    # Logo completa, exibida no topo do site do evento.
    logo_url = Column(String(500), nullable=True)
    # Ícone exibido no círculo da tela de escolha de ambiente.
    icon_url = Column(String(500), nullable=True)
    slug = Column(String(100), unique=True, nullable=True, index=True)
    # Identificação interna do painel. Não é o ``slug`` (o endereço do evento) e não vai
    # para as respostas do aluno; o mesmo vale para ``description``.
    code = Column(String(50), unique=True, nullable=True, index=True)
    description = Column(Text, nullable=True)
    color_primary = Column(String(20), nullable=True)
    color_secondary = Column(String(20), nullable=True)
    # nome usado no lugar de "Curso" nos textos da plataforma (ex: "Módulo")
    item_name = Column(String(50), nullable=True)
    show_progress = Column(Boolean, default=True)
    show_footer = Column(Boolean, default=False)
    # Falso por padrão: só aparece na tela de escolha de ambiente quando o
    # administrador liga, para não expor sem querer um evento por convite.
    show_in_chooser = Column(Boolean, default=False, nullable=False, server_default="0")
    # Eventos arquivados continuam existindo para manter o contexto histórico
    # de cursos, perfis, presenças e auditoria, mas não aceitam acesso.
    active = Column(Boolean, default=True, nullable=False, index=True)
    archived_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class EventFooterLogo(Base):
    """Logo de apoio do rodapé de um evento (uma linha por imagem)."""
    __tablename__ = "event_footer_logos"

    id = Column(Integer, primary_key=True, index=True)
    # Sem FK, como o resto do módulo: a integridade é da aplicação.
    event_id = Column(Integer, index=True)
    url = Column(String(500))
    # Ordem de exibição, crescente.
    position = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)


class EventEmail(Base):
    __tablename__ = "event_emails"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, index=True)
    email = Column(String(255), index=True)
    # Convites removidos são revogados para preservar a trilha do vínculo
    # sem continuarem elegíveis para o evento.
    active = Column(Boolean, default=True, nullable=False, index=True)
    revoked_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), unique=True, index=True)
    name = Column(String(255))
    email = Column(String(255), unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    # O código permanece reservado após a desativação. Isso preserva o
    # histórico e impede que uma nova pessoa herde registros antigos.
    active = Column(Boolean, default=True, nullable=False, index=True)
    deactivated_at = Column(DateTime, nullable=True, index=True)
    password_hash = Column(String(255))
    # Incrementado ao trocar senha para invalidar tokens de sessões antigas.
    auth_token_version = Column(Integer, default=0, nullable=False)
    # NULL significa que a posse do endereço ainda não foi comprovada. A
    # migração deliberadamente não preenche esse campo para contas antigas.
    email_verified_at = Column(DateTime, nullable=True, index=True)
    __table_args__ = (
        # Login e verificacao normalizam espacos e maiusculas. O indice impede
        # que duas contas virem o mesmo endereco logico em uma corrida.
        Index("uq_students_email_normalized", func.lower(func.trim(email)), unique=True),
    )


class RegistrationProfile(Base):
    """Dados de inscrição da pessoa, separados de matrículas em cursos."""
    __tablename__ = "registration_profiles"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), unique=True, index=True, nullable=False)
    # pf | pj | not_informed (contas criadas antes desta funcionalidade)
    person_type = Column(String(20), default="not_informed", nullable=False, index=True)
    accepted_terms_at = Column(DateTime, nullable=True)
    accepted_terms_url = Column(String(500), nullable=True)
    event_id = Column(Integer, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class AccessEvent(Base):
    """Auditoria sem IP real: apenas identificador HMAC não reversível."""
    __tablename__ = "access_events"

    id = Column(Integer, primary_key=True, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    success = Column(Boolean, default=True, nullable=False, index=True)
    student_code = Column(String(100), nullable=True, index=True)
    event_id = Column(Integer, nullable=True, index=True)
    ip_hash = Column(String(64), nullable=True, index=True)
    user_agent = Column(String(500), nullable=True)
    route = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)


class PasswordResetToken(Base):
    """Token de recupera\u00e7\u00e3o salvo apenas como hash, nunca em texto puro."""
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), nullable=False, index=True)
    token_hash = Column(String(64), nullable=False, unique=True, index=True)
    expires_at = Column(DateTime, nullable=False, index=True)
    used_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)


class EmailVerificationToken(Base):
    """Token de confirmação salvo apenas como hash, nunca em texto puro.

    ``purpose`` separa confirmação de cadastro, acesso a evento e troca de
    e-mail. O token bruto é enviado somente ao endereço informado e não é
    persistido nem devolvido por esta tabela.
    """
    __tablename__ = "email_verification_tokens"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    event_id = Column(Integer, nullable=True, index=True)
    purpose = Column(String(50), nullable=False, index=True)
    token_hash = Column(String(64), nullable=False, unique=True, index=True)
    expires_at = Column(DateTime, nullable=False, index=True)
    used_at = Column(DateTime, nullable=True, index=True)
    # Contador persistido para que tentativas contra um token válido possam
    # ser bloqueadas sem manter o token em texto puro.
    failed_attempts = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)


class EventMembership(Base):
    """Vínculo confirmado de uma conta a um evento específico.

    ``EventEmail`` continua sendo uma lista de convidados. Ela não concede
    acesso por si só: apenas uma associação com status ``confirmed`` deve ser
    aceita pelas rotas protegidas.
    """
    __tablename__ = "event_memberships"
    __table_args__ = (
        UniqueConstraint(
            "student_code",
            "event_id",
            name="uq_event_memberships_student_event",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), nullable=False, index=True)
    event_id = Column(Integer, nullable=False, index=True)
    # Endereço comprovado ao criar/reativar este vínculo. Ele permite
    # invalidar imediatamente a associação quando a conta troca de e-mail.
    email = Column(String(255), nullable=False, index=True)
    # pending | confirmed | revoked. O padrão falha fechado: pendente não
    # concede acesso até a confirmação explícita.
    status = Column(String(20), default="pending", nullable=False, index=True)
    confirmed_at = Column(DateTime, nullable=True, index=True)
    revoked_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)


class Enrollment(Base):
    __tablename__ = "enrollments"
    __table_args__ = (
        # migrate_add_enrollment_source.py repete este CHECK e o padrão da coluna.
        CheckConstraint(f"source IN {ENROLLMENT_SOURCES}", name="ck_enrollments_source"),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), index=True)
    course_code = Column(String(100), index=True)
    active = Column(Boolean, default=True)
    assigned_at = Column(DateTime, default=datetime.utcnow)
    # O padrão é ``legacy`` para que um caminho que esqueça a origem nunca
    # libere o cancelamento pelo aluno.
    source = Column(String(20), nullable=False, default="legacy", server_default="legacy")


class ClassGroup(Base):
    __tablename__ = "class_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    # NULL = turma da plataforma. Sem FK, como ``courses.event_id``.
    # migrate_add_role_grants.py.
    event_id = Column(Integer, nullable=True, index=True)


class ClassStudent(Base):
    __tablename__ = "class_students"

    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, index=True)
    student_code = Column(String(100), index=True)

class AttendanceModule(Base):
    __tablename__ = "attendance_modules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50))
    event_id = Column(Integer, nullable=True, index=True)
    position = Column(Integer, default=0)
    active = Column(Boolean, default=True, nullable=False, index=True)
    archived_at = Column(DateTime, nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AttendanceModulePart(Base):
    __tablename__ = "attendance_module_parts"

    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, index=True)
    course_code = Column(String(100), nullable=True)
    label = Column(String(255), nullable=True)
    date = Column(Date, nullable=True)
    # Carga horária da aula, com fração (1,5). O total do evento é somado na hora, não gravado.
    hours = Column(Float, nullable=True)
    position = Column(Integer, default=0)
    active = Column(Boolean, default=True, nullable=False, index=True)
    archived_at = Column(DateTime, nullable=True, index=True)


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, index=True)
    student_code = Column(String(100), index=True)
    part_id = Column(Integer, index=True)
    # presente | falta | justificada | a_realizar
    status = Column(String(20), default="a_realizar")
    updated_at = Column(DateTime, default=datetime.utcnow)


class RoleGrant(Base):
    """Concessão de um cargo a uma pessoa; a revogação preserva a linha.

    Há no máximo uma concessão ativa (``revoked_at`` NULL) por pessoa, cargo e
    evento. Criada por ``migrate_add_role_grants.py``, que repete este esquema.
    """
    __tablename__ = "role_grants"

    id = Column(Integer, primary_key=True)
    # Sem FK, como em ``course_sessions``: o código do aluno é o vínculo lógico.
    student_code = Column(String(100), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    # NULL só nos cargos de plataforma.
    event_id = Column(Integer, nullable=True, index=True)
    # Libera o professor para lançar frequência.
    can_mark_attendance = Column(Boolean, nullable=False, default=False, server_default="0")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # ``student_code`` de quem concedeu e de quem revogou.
    created_by = Column(String(100), nullable=False)
    revoked_at = Column(DateTime, nullable=True)
    revoked_by = Column(String(100), nullable=True)

    __table_args__ = (
        CheckConstraint(f"role IN {ROLES}", name="ck_role_grants_role"),
        CheckConstraint(
            f"(role IN {PLATFORM_ROLES} AND event_id IS NULL) "
            f"OR (role IN {EVENT_ROLES} AND event_id IS NOT NULL)",
            name="ck_role_grants_scope",
        ),
        CheckConstraint(
            "can_mark_attendance IN (false, true) "
            "AND (NOT can_mark_attendance OR role = 'professor')",
            name="ck_role_grants_attendance",
        ),
        # ``coalesce``: NULL não colide com NULL num índice único.
        Index(
            "uq_role_grants_active",
            student_code, role, func.coalesce(event_id, 0),
            unique=True,
            sqlite_where=text("revoked_at IS NULL"),
            postgresql_where=text("revoked_at IS NULL"),
        ),
    )


class RoleGrantCourse(Base):
    """Curso atribuído a uma concessão de professor.

    Concessão sem nenhuma linha aqui vale para todos os cursos do evento.
    """
    __tablename__ = "role_grant_courses"
    grant_id = Column(Integer, ForeignKey("role_grants.id", ondelete="RESTRICT"), primary_key=True)
    course_code = Column(String(100), primary_key=True)


class RolePermissionRemoval(Base):
    """Poder retirado de um cargo pelo mestre; a linha existe enquanto durar a retirada.

    Guarda só o que saiu do padrão de fábrica: devolver o poder é apagar a linha,
    e nenhuma linha aqui dá poder a ninguém. Criada por
    ``migrate_add_role_permission_removals.py``, que repete este esquema.
    """
    __tablename__ = "role_permission_removals"

    role = Column(String(20), primary_key=True)
    # Chave de ``access_control.PERMISSION_COLUMNS``; a que o cargo não tem de
    # fábrica é ignorada no cálculo.
    column_key = Column(String(20), primary_key=True)
    removed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # ``student_code`` de quem retirou.
    removed_by = Column(String(100), nullable=False)

    __table_args__ = (
        CheckConstraint(f"role IN {ROLES}", name="ck_role_permission_removals_role"),
    )


class CourseComment(Base):
    """Comentário de um professor sobre um curso.

    Apagar e ocultar não removem a linha: ``deleted_at`` tira o comentário de
    todos; ``hidden_at`` (com ``hidden_by``) tira de professor e aluno até um
    administrador reexibir. Criada por ``migrate_add_course_comments.py``, que
    repete este esquema.
    """
    __tablename__ = "course_comments"

    id = Column(Integer, primary_key=True)
    # Sem FK, como em ``course_sessions``: os códigos são o vínculo lógico.
    course_code = Column(String(100), nullable=False, index=True)
    author_student_code = Column(String(100), nullable=False)
    about = Column(String(20), nullable=False, default="curso", server_default="curso")
    visibility = Column(String(20), nullable=False, default="admin", server_default="admin")
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    hidden_at = Column(DateTime, nullable=True)
    hidden_by = Column(String(100), nullable=True)

    __table_args__ = (
        CheckConstraint(f"about IN {COMMENT_ABOUT}", name="ck_course_comments_about"),
        CheckConstraint(f"visibility IN {COMMENT_VISIBILITY}", name="ck_course_comments_visibility"),
    )


class EmailRuleSetting(Base):
    """Liga/desliga e texto próprio de uma regra de e-mail.

    Sem linha, a regra está desligada e usa o texto padrão
    (``email_templates.RULES``). ``subject``, ``title``, ``body``, ``button`` e
    ``footer`` nulos também significam padrão. ``event_id`` é nulo nas regras do
    IAClube. Criada por ``migrate_add_email_rules.py``, que repete este esquema.
    """
    __tablename__ = "email_rule_settings"

    id = Column(Integer, primary_key=True)
    rule_key = Column(String(40), nullable=False)
    # Sem FK, como ``courses.event_id``.
    event_id = Column(Integer, nullable=True)
    enabled = Column(Boolean, nullable=False, default=False, server_default="0")
    subject = Column(String(200), nullable=True)
    title = Column(String(200), nullable=True)
    body = Column(Text, nullable=True)
    button = Column(String(60), nullable=True)
    footer = Column(String(500), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # ``student_code`` de quem gravou por último.
    updated_by = Column(String(100), nullable=False)

    __table_args__ = (
        CheckConstraint(f"rule_key IN {EMAIL_RULES}", name="ck_email_rule_settings_rule"),
        CheckConstraint(
            f"(rule_key IN {PLATFORM_EMAIL_RULES} AND event_id IS NULL) "
            f"OR (rule_key IN {EVENT_EMAIL_RULES} AND event_id IS NOT NULL)",
            name="ck_email_rule_settings_scope",
        ),
        # ``coalesce``: NULL não colide com NULL num índice único.
        Index("uq_email_rule_settings_rule_event", rule_key, func.coalesce(event_id, 0), unique=True),
    )


class EmailOptout(Base):
    """Endereço que pediu para não receber os e-mails das regras."""
    __tablename__ = "email_optouts"

    # Normalizado: minúsculas, sem espaços nas pontas.
    email = Column(String(255), primary_key=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class EmailSendLog(Base):
    """Um envio de uma regra a um endereço; o envio de teste não entra."""
    __tablename__ = "email_send_log"

    id = Column(Integer, primary_key=True)
    rule_key = Column(String(40), nullable=False)
    event_id = Column(Integer, nullable=True)
    email = Column(String(255), nullable=False)
    sent_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    # Verdadeiro = enviado; falso = o provedor recusou. Nulo = envio iniciado e
    # sem resultado gravado: conta como recebido, para não mandar duas vezes.
    success = Column(Boolean, nullable=True)
    # Verdadeiro enquanto o envio impede repetir; nulo depois que a janela vence
    # ou o provedor recusa. O índice único abaixo deixa só uma linha assim por
    # regra, evento e endereço (NULL não colide), mesmo com pedidos simultâneos.
    holds_window = Column(Boolean, nullable=True)

    __table_args__ = (
        Index("ix_email_send_log_rule_email", rule_key, email),
        Index(
            "uq_email_send_log_window",
            rule_key, func.coalesce(event_id, 0), email, holds_window,
            unique=True,
        ),
    )
