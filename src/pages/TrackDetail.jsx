// Tela de uma trilha de aprendizagem (estilo V4): título, ficha, lista de cursos, pop-up do curso e o
// marcador de favorita. Lê `GET /tracks/{code}` e grava só a marca de favorita
// (`PUT`/`DELETE /tracks/{code}/favorite`); o histórico do navegador, a matrícula e o cancelamento dela
// ficam com o Dashboard.
import { useEffect, useState } from "react"
import CourseDetailModal from "../components/CourseDetailModal"
import { RestrictedBadge } from "../components/catalog/CatalogCard"
import ErrorScreen from "../components/ErrorScreen"
import { pageBackground } from "../styles/theme"
import { RESTRICTED_LABEL, isRestricted } from "../utils/catalogCards"
import { describeFailure, describeResponse } from "../utils/serverErrors"
import { buildTrackDetail, groupCoursePairs } from "../utils/trackDetail"
import "./TrackDetail.css"

// Os chips da ficha usam a cor de fundo da página.
const themeVars = { "--track-chip-bg": pageBackground.background }

function noop() {}

/**
 * Marcador de livro que liga e desliga a marca de favorita: contorno quando a trilha não é favorita,
 * cheio quando é. O estado vai em `aria-pressed`; o marcador é só ícone, então o nome vem de `aria-label`.
 * @param {object} props
 * @param {boolean} props.favorite
 * @param {() => void} props.onToggle
 * @param {boolean} [props.inline] fora da ficha (trilha sem ficha): fica no fluxo, sem pendurar
 */
function FavoriteMarker({ favorite, onToggle, inline = false }) {
  return (
    <button
      type="button"
      className={inline ? "track-favorite track-favorite--inline" : "track-favorite"}
      aria-pressed={favorite}
      aria-label={favorite ? "Trilha favorita" : "Favoritar trilha"}
      title={favorite ? "Favorita" : "Favoritar"}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"
          fill={favorite ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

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
 * Botão de entrada de um item da lista (curso ou par). Na vitrine, o aluno recebe "Acesso restrito"
 * sem ação; o administrador mantém o "Acessar", com o cadeado ao lado. O par só é restrito se as
 * duas versões forem: com uma aberta, o pop-up decide versão a versão.
 */
function CourseEntry({ item, isAdmin, onOpen }) {
  const restricted = item.courses.every(isRestricted)

  if (restricted && !isAdmin) {
    return (
      <button
        type="button"
        className="track-button"
        aria-label={`${RESTRICTED_LABEL}: ${item.title}`}
        aria-disabled="true"
      >
        {RESTRICTED_LABEL}
      </button>
    )
  }

  const button = (
    <button type="button" className="track-button" aria-label={`Acessar ${item.title}`} onClick={onOpen}>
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
 * @param {ReturnType<typeof describeFailure>} [props.failure] o que falhou, quando `status` é "error"
 * @param {(code: string) => void} [props.onOpenTrack] chip do pré-requisito
 * @param {(item: object) => void} [props.onOpenCourseDetail] pílula ou "Acessar" de um item da lista
 *   (`groupCoursePairs`: um curso, ou o par Essentials e Hands On como um só)
 * @param {boolean} [props.isAdmin] o administrador vê o cadeado, mas o "Acessar" continua valendo
 * @param {boolean} [props.favorite] a trilha é favorita de quem está logado
 * @param {() => void} [props.onToggleFavorite] clique no marcador de favorita
 * @param {string | null} [props.favoriteError] aviso de que a marca não foi salva
 */
export function TrackDetailView({
  status,
  track,
  failure = describeFailure(),
  onBack = noop,
  onRetry = noop,
  onOpenTrack = noop,
  onOpenCourseDetail = noop,
  isAdmin = false,
  favorite = false,
  onToggleFavorite = noop,
  favoriteError = null
}) {
  const detail = status === "loaded" ? buildTrackDetail(track) : null
  const hasSheet = detail?.groups.length > 0

  return (
    <div className="track" style={themeVars}>
      <button type="button" className="track-back" onClick={onBack}>
        ← Voltar às trilhas
      </button>

      <h1 className="track-title">Trilhas de Aprendizagem</h1>

      {status === "loading" && <p className="track-message" role="status">Carregando trilha...</p>}

      {status === "not-found" && <p className="track-message" role="alert">Trilha não encontrada.</p>}

      {status === "error" && (
        <ErrorScreen
          compact
          {...failure}
          code={failure.status >= 400 ? failure.status : null}
          actionLabel="Tentar de novo"
          onAction={onRetry}
        />
      )}

      {detail && (
        <>
          <div className="track-id">
            {detail.code && <span className="track-code">{detail.code}</span>}
            <h2 className="track-name">{detail.name}</h2>
            {/* Sem ficha não há onde pendurar o marcador: ele fica ao lado do nome. */}
            {!hasSheet && <FavoriteMarker favorite={favorite} onToggle={onToggleFavorite} inline />}
          </div>

          {favoriteError && <p className="track-favorite-error" role="alert">{favoriteError}</p>}

          <div className={hasSheet ? "track-columns" : "track-columns track-columns--single"}>
            {hasSheet && (
              <div className="track-sheet-wrap">
                <FavoriteMarker favorite={favorite} onToggle={onToggleFavorite} />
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
              </div>
            )}

            {detail.items.length === 0 ? (
              <p className="track-message">Nenhum curso nesta trilha ainda.</p>
            ) : (
              <ul className="track-courses" aria-label="Cursos da trilha">
                {detail.items.map(item => (
                  <li key={item.key} className="track-course">
                    <button type="button" className="track-course-name" onClick={() => onOpenCourseDetail(item)}>
                      {item.title}
                    </button>
                    <CourseEntry item={item} isAdmin={isAdmin} onOpen={() => onOpenCourseDetail(item)} />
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
 * Busca a trilha, mostra a tela, abre o pop-up do curso clicado e grava a marca de favorita. Os demais
 * `props` são os de `TrackDetailView`.
 * @param {object} props
 * @param {string} props.code código da trilha (ex.: "T2")
 * @param {string} props.API_URL endereço base da API
 * @param {object[]} [props.enrolledCourses] cursos em que o aluno está matriculado
 * @param {Record<string, object>} [props.progressData] progresso por `course_code`, para o pop-up
 * @param {string | null} [props.enrollingCode] curso com inscrição em andamento
 * @param {(course: object) => Promise<string>} props.onEnroll ver `CourseDetailModal`
 * @param {(course: object) => Promise<string>} [props.onUnenroll] ver `CourseDetailModal`
 * @param {(course: object) => void} props.onOpenCourse abre o player
 * @param {boolean} [props.isAdmin] ver `TrackDetailView` e `CourseDetailModal`
 */
function TrackDetail({ code, API_URL, enrolledCourses = [], progressData, enrollingCode, onEnroll, onUnenroll, onOpenCourse, isAdmin = false, ...viewProps }) {
  // Item da lista (`key`) com o pop-up aberto. Sai junto com a tela quando o navegador volta à lista.
  const [detailKey, setDetailKey] = useState(null)
  const [attempt, setAttempt] = useState(0)
  // A resposta guarda o código pedido: enquanto for o de outra trilha, a tela está carregando.
  const [result, setResult] = useState(null)
  // Marca de favorita depois de um clique: `value` vale no lugar do que a API trouxe, `saving` segura
  // um segundo clique e `error` é o aviso. Guarda o código, como `result`: é de uma trilha só.
  const [favoriteState, setFavoriteState] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadTrack() {
      let response
      let next
      try {
        response = await fetch(`${API_URL}/tracks/${encodeURIComponent(code)}`)
        if (response.status === 404) next = { status: "not-found" }
        else if (response.ok) next = { status: "loaded", track: await response.json() }
        else next = { status: "error", failure: await describeResponse(response) }
      } catch (error) {
        next = { status: "error", failure: describeFailure({ status: response?.status, error }) }
      }
      if (!cancelled) setResult({ ...next, code })
    }

    loadTrack()
    return () => { cancelled = true }
  }, [code, API_URL, attempt])

  const current = result?.code === code ? result : { status: "loading" }

  const detailItem = groupCoursePairs(current.track?.courses).find(item => item.key === detailKey)

  const ownFavorite = favoriteState?.code === code ? favoriteState : null
  const favorite = ownFavorite?.value ?? Boolean(current.track?.favorite)

  // A tela muda na hora e volta atrás, com aviso, se a API recusar ou a rede falhar.
  async function toggleFavorite() {
    if (ownFavorite?.saving) return
    const next = !favorite
    setFavoriteState({ code, value: next, saving: true, error: null })
    let failure = null
    try {
      const response = await fetch(`${API_URL}/tracks/${encodeURIComponent(code)}/favorite`, {
        method: next ? "PUT" : "DELETE"
      })
      if (!response.ok) failure = (await describeResponse(response)).message
    } catch (error) {
      failure = describeFailure({ error }).message
    }
    setFavoriteState(failure
      ? { code, value: !next, saving: false, error: failure }
      : { code, value: next, saving: false, error: null })
  }

  return (
    <>
      <TrackDetailView
        {...viewProps}
        isAdmin={isAdmin}
        status={current.status}
        track={current.track}
        failure={current.failure}
        favorite={favorite}
        onToggleFavorite={toggleFavorite}
        favoriteError={ownFavorite?.error ?? null}
        onRetry={() => { setResult(null); setAttempt(value => value + 1) }}
        onOpenCourseDetail={item => setDetailKey(item.key)}
      />

      {detailItem && (
        <CourseDetailModal
          API_URL={API_URL}
          courses={detailItem.courses}
          isAdmin={isAdmin}
          enrolledCourses={enrolledCourses}
          progressData={progressData}
          enrollingCode={enrollingCode}
          onEnroll={onEnroll}
          onUnenroll={onUnenroll}
          onOpenCourse={onOpenCourse}
          onClose={() => setDetailKey(null)}
        />
      )}
    </>
  )
}

export default TrackDetail
