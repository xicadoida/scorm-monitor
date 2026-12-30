// Tela "Minha jornada" do IAClube: abas Tudo, Trilhas e Cursos sobre uma única chamada a
// `GET /students/{código}/journey`. Não guarda a aba aberta nem mexe no histórico (é do Dashboard),
// não abre o player nem a trilha: só avisa quem usa.
import { useEffect, useRef, useState } from "react"
import { CatalogSearch } from "../components/catalog/CatalogSearch"
import { JourneyCourseCard } from "../components/journey/JourneyCourseCard"
import { JourneyPanel } from "../components/journey/JourneyPanel"
import { JourneyTabs } from "../components/journey/JourneyTabs"
import { JourneyTrackCard } from "../components/journey/JourneyTrackCard"
import ErrorScreen from "../components/ErrorScreen"
import { StatusFilter } from "../components/journey/StatusFilter"
import { paginate } from "../utils/catalogCards"
import {
  buildSummary,
  completedLast,
  countByStatus,
  favoritesFirst,
  filterJourney,
  journeyEmptyMessage,
  sortByLastAccess,
  tabCounts
} from "../utils/journey"
import { describeFailure, describeResponse } from "../utils/serverErrors"
import "../components/catalog/catalog.css"
import "./Journey.css"

/** Quanto cada seta do teclado anda no carrossel: um cartão (272px) e o vão (24px). */
const CAROUSEL_STEP = 296

/**
 * Fileira de cartões sem setas nem barra de rolagem: arrasta com o mouse, desliza no toque e anda
 * com as setas do teclado quando tem o foco.
 * @param {object} props
 * @param {string} props.label nome da região para leitores de tela
 * @param {import("react").ReactNode} props.children cartões com `role="listitem"`
 */
function Carousel({ label, children }) {
  const rootRef = useRef(null)
  const dragRef = useRef({ active: false, moved: false, x: 0, left: 0 })

  // Na janela, para o arraste continuar com o ponteiro fora da fileira.
  useEffect(() => {
    function move(event) {
      const drag = dragRef.current
      if (!drag.active) return
      const delta = event.clientX - drag.x
      if (Math.abs(delta) > 5) {
        drag.moved = true
        rootRef.current?.classList.add("is-dragging")
      }
      if (drag.moved && rootRef.current) rootRef.current.scrollLeft = drag.left - delta
    }
    function stop() {
      dragRef.current.active = false
      rootRef.current?.classList.remove("is-dragging")
    }
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", stop)
    return () => {
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", stop)
    }
  }, [])

  function handleMouseDown(event) {
    if (event.button !== 0) return
    dragRef.current = { active: true, moved: false, x: event.clientX, left: rootRef.current.scrollLeft }
  }

  // Soltar um arraste sobre um botão não é clique nele. `detail` 0 é clique de teclado, que sempre vale.
  function handleClickCapture(event) {
    if (dragRef.current.moved && event.detail > 0) {
      event.preventDefault()
      event.stopPropagation()
    }
    dragRef.current.moved = false
  }

  function handleKeyDown(event) {
    const step = { ArrowLeft: -CAROUSEL_STEP, ArrowRight: CAROUSEL_STEP }[event.key]
    if (!step) return
    event.preventDefault()
    rootRef.current.scrollBy({ left: step, behavior: "smooth" })
  }

  return (
    <div
      ref={rootRef}
      className="journey-carousel"
      role="region"
      aria-label={label}
      tabIndex={0}
      onMouseDown={handleMouseDown}
      onClickCapture={handleClickCapture}
      onKeyDown={handleKeyDown}
      // Sem isto o navegador arrasta a capa como imagem, em vez de rolar.
      onDragStart={event => event.preventDefault()}
    >
      <div className="journey-carousel-list" role="list">{children}</div>
    </div>
  )
}

/**
 * Desenha a "Minha jornada" para os dados e o estado recebidos. Situação, busca e página ficam aqui e
 * valem nas três abas; a página volta a 1 quando um deles (ou a aba) muda.
 * @param {object} props
 * @param {"loading" | "error" | "loaded"} props.status
 * @param {{courses: Array, tracks: Array, summary?: {hours_converted?: number}} | null} [props.data]
 *   resposta de `GET /students/{código}/journey`
 * @param {ReturnType<typeof describeFailure>} [props.failure] o que falhou, quando `status` é "error"
 * @param {"tudo" | "trilhas" | "cursos"} [props.tab] aba aberta
 * @param {(tab: "tudo" | "trilhas" | "cursos") => void} props.onTabChange
 * @param {(courseCode: string) => void} props.onOpenCourse
 * @param {(course: object) => void} [props.onOpenCourseDetail] clique no cartão de um curso, fora do
 *   botão: abre o pop-up de detalhes (item de `courses` da jornada)
 * @param {(trackCode: string) => void} props.onOpenTrack
 * @param {() => void} [props.onRetry] nova tentativa depois de um erro
 * @param {(page: number, totalPages: number, onChange: (page: number) => void) =>
 *   import("react").ReactNode} props.renderPagination passador de páginas das abas Trilhas e Cursos
 * @param {boolean} [props.isAdmin] o administrador vê o cadeado, mas entra em curso e trilha restritos
 */
export function JourneyView({
  status,
  data = null,
  failure = describeFailure(),
  tab = "tudo",
  onTabChange,
  onOpenCourse,
  onOpenCourseDetail,
  onOpenTrack,
  onRetry,
  renderPagination,
  isAdmin = false
}) {
  const [situation, setSituation] = useState("todas")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageTab, setPageTab] = useState(tab)

  // Ajuste durante a renderização: a aba também muda pelo Voltar do navegador, sem passar por aqui.
  if (pageTab !== tab) {
    setPageTab(tab)
    setPage(1)
  }

  function renderCourse(course) {
    return (
      <JourneyCourseCard
        key={course.course_code}
        course={course}
        canEnter={isAdmin}
        onAction={() => onOpenCourse(course.course_code)}
        onOpenDetail={onOpenCourseDetail}
      />
    )
  }

  function renderTrack(track) {
    return <JourneyTrackCard key={track.code} track={track} canEnter={isAdmin} onOpen={() => onOpenTrack(track.code)} />
  }

  // O item em destaque do painel pode ser curso (tem `course_code`) ou trilha (tem `code`).
  function openItem(item) {
    if (item.course_code) onOpenCourse(item.course_code)
    else onOpenTrack(item.code)
  }

  function seeAll(next) {
    onTabChange(next)
    window.scrollTo(0, 0)
  }

  function renderContent() {
    const courses = completedLast(sortByLastAccess(data.courses))
    // Favoritas na frente; dentro de cada grupo, do acesso mais recente ao mais antigo.
    const tracks = favoritesFirst(sortByLastAccess(data.tracks))
    const filters = { status: situation, query }
    // Só na aba Tudo o código de uma trilha traz os cursos dela; a aba Cursos responde só pelo curso.
    const ownCourses = filterJourney(courses, filters)
    const visibleCourses = tab === "tudo" ? filterJourney(courses, { ...filters, tracks }) : ownCourses
    const visibleTracks = filterJourney(tracks, filters)

    const tabItems = { tudo: [...tracks, ...courses], trilhas: tracks, cursos: courses }[tab]
    const visible = { tudo: [...visibleTracks, ...visibleCourses], trilhas: visibleTracks, cursos: visibleCourses }[tab]
    const emptyMessage = visible.length > 0 ? null : journeyEmptyMessage({
      tab,
      hasAny: tabItems.length > 0,
      hasQuery: Boolean(query.trim()) || situation !== "todas"
    })

    // `seeAllCount` é o que a aba de destino vai mostrar, que pode ser menos que a seção.
    const sections = [
      { id: "trilhas", title: "Minhas trilhas", items: visibleTracks, seeAllCount: visibleTracks.length, render: renderTrack },
      { id: "cursos", title: "Meus cursos", items: visibleCourses, seeAllCount: ownCourses.length, render: renderCourse }
    ]
    const pagination = paginate(visible, page)

    return (
      <>
        {tab === "tudo" && (
          <JourneyPanel
            summary={buildSummary(courses, tracks, data.summary?.hours_converted)}
            onContinue={openItem}
            canEnter={isAdmin}
          />
        )}

        <div className="journey-filters">
          <JourneyTabs value={tab} counts={tabCounts(courses, tracks)} onChange={onTabChange} />
          <div className="catalog-tools">
            <StatusFilter
              value={situation}
              counts={countByStatus(tabItems)}
              onChange={next => { setSituation(next); setPage(1) }}
            />
            <CatalogSearch
              value={query}
              onChange={next => { setQuery(next); setPage(1) }}
              placeholder="Pesquise trilhas ou cursos"
            />
          </div>
        </div>

        {emptyMessage && <p className="catalog-empty">{emptyMessage}</p>}

        {tab === "tudo" && sections.filter(section => section.items.length > 0).map(section => (
          <section key={section.id} className="journey-section" aria-labelledby={`journey-${section.id}-title`}>
            <div className="journey-section-head">
              <h2 id={`journey-${section.id}-title`}>{section.title}</h2>
              {section.seeAllCount > 0 && (
                <button type="button" className="journey-see-all" onClick={() => seeAll(section.id)}>
                  Ver todas ({section.seeAllCount}) →
                </button>
              )}
            </div>
            <Carousel label={`${section.title} (arraste ou use as setas do teclado)`}>
              {section.items.map(section.render)}
            </Carousel>
          </section>
        ))}

        {tab !== "tudo" && visible.length > 0 && (
          <>
            <div className="journey-grid" role="list" aria-label={tab === "cursos" ? "Meus cursos" : "Minhas trilhas"}>
              {pagination.items.map(tab === "cursos" ? renderCourse : renderTrack)}
            </div>
            {renderPagination(pagination.page, pagination.totalPages, setPage)}
          </>
        )}
      </>
    )
  }

  return (
    <div className="journey">
      <h1 className="catalog-title">Minha jornada</h1>

      {status === "loading" && <p className="catalog-empty" role="status">Carregando sua jornada...</p>}

      {status === "error" && (
        <ErrorScreen
          compact
          {...failure}
          code={failure.status >= 400 ? failure.status : null}
          actionLabel="Tentar de novo"
          onAction={onRetry}
        />
      )}

      {status === "loaded" && renderContent()}
    </div>
  )
}

/**
 * Busca a jornada da pessoa e a desenha com `JourneyView`. Busca uma vez por montagem (voltar do curso
 * remonta a tela e traz o progresso novo) e de novo a cada "Tentar de novo".
 * @param {object} props além das de `JourneyView` (menos `status`, `data`, `failure` e `onRetry`):
 * @param {string} props.API_URL
 * @param {string} props.studentCode
 * @param {boolean} [props.waiting] mantém "carregando" enquanto quem usa não está pronto para abrir cursos
 */
function Journey({ API_URL, studentCode, waiting = false, ...view }) {
  const [attempt, setAttempt] = useState(0)
  // `key` diz de qual pedido é a resposta guardada; outra pessoa ou nova tentativa volta a "carregando".
  const [result, setResult] = useState(null)
  const key = `${studentCode}|${attempt}`

  useEffect(() => {
    let cancelled = false

    async function load() {
      let response
      let data = null
      let failure
      try {
        response = await fetch(`${API_URL}/students/${encodeURIComponent(studentCode)}/journey`)
        if (response.ok) {
          const body = await response.json()
          if (Array.isArray(body?.courses) && Array.isArray(body?.tracks)) data = body
          else failure = describeFailure({ status: response.status })
        } else failure = await describeResponse(response)
      } catch (error) {
        failure = describeFailure({ status: response?.status, error })
      }
      if (!cancelled) setResult({ key, data, failure })
    }

    load()
    return () => { cancelled = true }
  }, [API_URL, studentCode, key])

  let status = "loading"
  if (!waiting && result?.key === key) status = result.data ? "loaded" : "error"

  return (
    <JourneyView
      {...view}
      status={status}
      data={result?.data}
      failure={result?.failure}
      onRetry={() => setAttempt(current => current + 1)}
    />
  )
}

export default Journey
