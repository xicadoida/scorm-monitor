// Tela de uma trilha de aprendizagem (estilo V4): título, ficha, lista de cursos e pop-up do curso. Só
// lê `GET /tracks/{code}`; o histórico do navegador e a matrícula ficam com o Dashboard.
import { useEffect, useState } from "react"
import CourseDetailModal from "../components/CourseDetailModal"
import { RestrictedBadge } from "../components/catalog/CatalogCard"
import { pageBackground } from "../styles/theme"
import { RESTRICTED_LABEL, isRestricted } from "../utils/catalogCards"
import { buildTrackDetail } from "../utils/trackDetail"
import "./TrackDetail.css"

// Os chips da ficha usam a cor de fundo da página.
const themeVars = { "--track-chip-bg": pageBackground.background }

function noop() {}

/**
 * Chip de um perfil do público-alvo. Recebe o perfil inteiro (`name`, `area`) e é flexível, para que
 * um ícone possa entrar antes do nome.
 */
function ProfileChip({ profile }) {
  return (
    <li className="track-chip">
      <span>{profile.name}</span>
    </li>
  )
}

/** Conteúdo de um grupo da ficha, conforme a `key` montada por `buildTrackDetail`. */
function SheetValue({ group, onOpenTrack }) {
  if (group.key === "theme") return <span className="track-chip">{group.value}</span>

  if (group.key === "target_audience") {
    return (
      <ul className="track-chips">
        {group.profiles.map(profile => <ProfileChip key={profile.name} profile={profile} />)}
      </ul>
    )
  }

  if (group.key === "prerequisite") {
    return (
      <button
        type="button"
        className="track-chip track-chip-link"
        aria-label={`Abrir a trilha ${group.code}`}
        onClick={() => onOpenTrack(group.code)}
      >
        {group.code}
      </button>
    )
  }

  return (
    <ul className="track-competencies">
      {group.items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  )
}

/**
 * Botão de entrada de um curso na ficha. Na vitrine, o aluno recebe "Acesso restrito" sem ação; o
 * administrador mantém o "Acessar", com o cadeado ao lado.
 */
function CourseEntry({ course, isAdmin, onOpen }) {
  const restricted = isRestricted(course)

  if (restricted && !isAdmin) {
    return (
      <button
        type="button"
        className="track-button"
        aria-label={`${RESTRICTED_LABEL}: ${course.title}`}
        aria-disabled="true"
      >
        {RESTRICTED_LABEL}
      </button>
    )
  }

  const button = (
    <button type="button" className="track-button" aria-label={`Acessar ${course.title}`} onClick={onOpen}>
      Acessar
    </button>
  )
  if (!restricted) return button

  return (
    <span className="track-course-entry">
      <RestrictedBadge variant="inline" />
      {button}
    </span>
  )
}

/**
 * Desenha a tela da trilha a partir do estado de carregamento. Só apresenta: não busca nem navega.
 * @param {object} props
 * @param {"loading" | "loaded" | "error" | "not-found"} props.status
 * @param {object} [props.track] resposta de `GET /tracks/{code}` quando `status` é "loaded"
 * @param {() => void} [props.onBack] "← Voltar às trilhas"
 * @param {() => void} [props.onRetry] "Tentar de novo" (só no erro)
 * @param {(code: string) => void} [props.onOpenTrack] chip do pré-requisito
 * @param {(course: object) => void} [props.onOpenCourseDetail] pílula ou "Acessar" de um curso
 * @param {boolean} [props.isAdmin] o administrador vê o cadeado, mas o "Acessar" continua valendo
 */
export function TrackDetailView({
  status,
  track,
  onBack = noop,
  onRetry = noop,
  onOpenTrack = noop,
  onOpenCourseDetail = noop,
  isAdmin = false
}) {
  const detail = status === "loaded" ? buildTrackDetail(track) : null

  return (
    <div className="track" style={themeVars}>
      <button type="button" className="track-back" onClick={onBack}>
        ← Voltar às trilhas
      </button>

      <h1 className="track-title">Trilhas de Aprendizagem</h1>

      {status === "loading" && <p className="track-message" role="status">Carregando trilha...</p>}

      {status === "not-found" && <p className="track-message" role="alert">Trilha não encontrada.</p>}

      {status === "error" && (
        <div className="track-message" role="alert">
          <p>Não foi possível carregar a trilha.</p>
          <button type="button" className="track-button" onClick={onRetry}>Tentar de novo</button>
        </div>
      )}

      {detail && (
        <>
          <div className="track-id">
            {detail.code && <span className="track-code">{detail.code}</span>}
            <h2 className="track-name">{detail.name}</h2>
          </div>

          <div className={detail.groups.length > 0 ? "track-columns" : "track-columns track-columns--single"}>
            {detail.groups.length > 0 && (
              <dl className="track-sheet" aria-label="Ficha da trilha">
                {detail.groups.map(group => (
                  <div key={group.key} className="track-group">
                    <dt className="track-label">{group.label}</dt>
                    <dd className="track-value">
                      <SheetValue group={group} onOpenTrack={onOpenTrack} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {detail.courses.length === 0 ? (
              <p className="track-message">Nenhum curso nesta trilha ainda.</p>
            ) : (
              <ul className="track-courses" aria-label="Cursos da trilha">
                {detail.courses.map(course => (
                  <li key={course.course_code} className="track-course">
                    <button type="button" className="track-course-name" onClick={() => onOpenCourseDetail(course)}>
                      {course.title}
                    </button>
                    <CourseEntry course={course} isAdmin={isAdmin} onOpen={() => onOpenCourseDetail(course)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Busca a trilha, mostra a tela e abre o pop-up do curso clicado. Os demais `props` são os de
 * `TrackDetailView`.
 * @param {object} props
 * @param {string} props.code código da trilha (ex.: "T2")
 * @param {string} props.API_URL endereço base da API
 * @param {object[]} [props.enrolledCourses] cursos em que o aluno está matriculado
 * @param {string | null} [props.enrollingCode] curso com inscrição em andamento
 * @param {(course: object) => Promise<string>} props.onEnroll ver `CourseDetailModal`
 * @param {(course: object) => void} props.onOpenCourse abre o player
 * @param {boolean} [props.isAdmin] ver `TrackDetailView` e `CourseDetailModal`
 */
function TrackDetail({ code, API_URL, enrolledCourses = [], enrollingCode, onEnroll, onOpenCourse, isAdmin = false, ...viewProps }) {
  // Curso com o pop-up aberto. Sai junto com a tela quando o navegador volta à lista.
  const [detailCode, setDetailCode] = useState(null)
  const [attempt, setAttempt] = useState(0)
  // A resposta guarda o código pedido: enquanto for o de outra trilha, a tela está carregando.
  const [result, setResult] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadTrack() {
      let next = { status: "error" }
      try {
        const response = await fetch(`${API_URL}/tracks/${encodeURIComponent(code)}`)
        if (response.status === 404) next = { status: "not-found" }
        else if (response.ok) next = { status: "loaded", track: await response.json() }
      } catch {
        // Falha de rede ou corpo inválido: fica o estado de erro.
      }
      if (!cancelled) setResult({ ...next, code })
    }

    loadTrack()
    return () => { cancelled = true }
  }, [code, API_URL, attempt])

  const current = result?.code === code ? result : { status: "loading" }

  const detailCourse = current.track?.courses?.find(course => course?.course_code === detailCode)

  return (
    <>
      <TrackDetailView
        {...viewProps}
        isAdmin={isAdmin}
        status={current.status}
        track={current.track}
        onRetry={() => { setResult(null); setAttempt(value => value + 1) }}
        onOpenCourseDetail={course => setDetailCode(course.course_code)}
      />

      {detailCourse && (
        <CourseDetailModal
          course={detailCourse}
          isAdmin={isAdmin}
          enrolledCourse={enrolledCourses.find(course => course.course_code === detailCourse.course_code)}
          enrolling={enrollingCode === detailCourse.course_code}
          onEnroll={onEnroll}
          onOpenCourse={onOpenCourse}
          onClose={() => setDetailCode(null)}
        />
      )}
    </>
  )
}

export default TrackDetail
