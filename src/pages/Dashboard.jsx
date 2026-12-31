import { useEffect, useMemo, useRef, useState } from 'react'
import TrackDetail from './TrackDetail'
import Journey from './Journey'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AdminDock from '../components/AdminDock'
import CourseDetailPopup from '../components/CourseDetailPopup'
import HomeIAClube from '../components/home/HomeIAClube'
import HomeEvento from '../components/home/HomeEvento'
import { CardOpenButton, CatalogCard } from '../components/catalog/CatalogCard'
import { CatalogTrackCard } from '../components/catalog/CatalogTrackCard'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { CatalogSearch } from '../components/catalog/CatalogSearch'
import { CatalogFilters } from '../components/catalog/CatalogFilters'
import { CatalogFilterSummary } from '../components/catalog/CatalogFilterSummary'
import { CatalogPagination } from '../components/catalog/CatalogPagination'
import { AccountProfileStrip } from '../components/account/AccountProfileStrip'
import { AccountAccordion, AccountSection } from '../components/account/AccountAccordion'
import { AccountDeleteForm, AccountPasswordForm } from '../components/account/AccountForms'
import { AccountAttendance } from '../components/account/AccountAttendance'
import { AccountPreferenceMenus } from '../components/account/AccountPreferenceMenus'
import { DELETE_ACCOUNT_SUMMARY, attendanceStats, attendanceSummary, preferenceSummary } from '../utils/accountSummary'
import { buildAdminDockEnvironments, buildSwitchErrorView } from '../utils/adminDock'
import ErrorScreen from "../components/ErrorScreen"
import { describeFailure, describeResponse } from "../utils/serverErrors"
import { requestUnenroll } from '../utils/unenroll'
import { panelAccess } from '../utils/roles'
import {
  decideJourneyPopstate,
  decideTrackPopstate,
  isInternalPage,
  journeyEntryState,
  journeyFromState,
  trackCodeFromState,
  trackEntryState
} from '../utils/appHistory'
import {
  IACLUBE_TABS,
  buildLatestAccess,
  buildOtherCourses,
  buildHomeSummary,
  buildHomeTrack,
  buildEventSummary,
  shuffleWithSeed,
  estimateProgress,
  formatHours,
  mergeCovers
} from '../utils/homeCourses'
import { HOME_TIMEOUT_MS, loadCoursesProgress } from '../utils/homeRequests'
import { buildEventTabs, buildItemLabels, courseStatus, shouldShowFooter } from '../utils/homeEvent'
import { buildCourseCard, buildTrackCard, catalogEmptyMessage, paginate } from '../utils/catalogCards'
import { searchItems } from '../utils/search'
import {
  applyCatalogFilters,
  catalogFilterSummary,
  countByOption,
  hasCatalogFilters,
  initialCatalogFilters,
  preferencesBody,
  readPreferences
} from '../utils/catalogFilters'
import { EMPTY_PREFERENCE_CHOICE } from '../utils/preferenceChoices'
import './AccountPreferences.css'
import {
  pageBackground,
  sectionTitle,
  searchInput,
  courseGrid,
  courseCard,
  courseCardHeader,
  courseCardTitle,
  courseCardSubtitle,
  coursePillButton,
  buttonOutline,
  progressWrapper,
  progressPercentLabel,
  progressTrack,
  progressFill,
  emptyStateText
} from '../styles/theme'

// Página de evento: o rodapé fica fora do espaçamento (largura total) e desce até o fim da tela.
const eventPageStyle = {
  ...pageBackground,
  padding: 0,
  display: "flex",
  flexDirection: "column"
}

const eventContentStyle = { flex: 1, padding: "32px" }

// Botão de entrada do Acompanhamento (professor e empresa), no topo do Início.
const followBarStyle = { display: "flex", justifyContent: "flex-end", marginBottom: "16px" }
const followButtonStyle = {
  ...buttonOutline,
  border: "1.5px solid var(--lms-navy, #0F3B6F)",
  color: "var(--lms-navy, #0F3B6F)"
}

// Altura reservada no pé da página, só para o administrador, para o dock fixo não cobrir a paginação
// nem o rodapé. O aviso de erro do dock soma a própria altura a ela.
const ADMIN_DOCK_SPACE = 96

// Sorteio de "Outros módulos" (home de evento): uma semente por carregamento da página. Fica fora do
// componente porque abrir um módulo desmonta o Dashboard, e a ordem tem de ser a mesma na volta.
const OTHERS_SEED = Date.now()

// Espera máxima, em milissegundos, de cada pedido da última trilha (registro da visita e consulta):
// a home do IAClube aguarda os dois para sair do esqueleto, então nenhum pode ficar sem resposta.
const TRACK_TIMEOUT_MS = 5000

// `history.state` atual; nulo fora do navegador (renderização no servidor, nos testes).
function currentHistoryState() {
  return typeof window === "undefined" ? null : window.history.state
}

// Desfaz as `depth` entradas da jornada no topo do histórico (ver utils/appHistory.js). Com 0, a
// própria entrada comum é que está marcada: só tira a marca.
function discardJourneyEntries(depth, keepTabRef) {
  if (depth > 0) {
    keepTabRef.current = true
    window.history.go(-depth)
  } else {
    window.history.replaceState(null, "")
  }
}

function Dashboard({
  selectedStudent,
  courses,
  // true enquanto a lista de cursos da conta não respondeu (ver App.jsx).
  coursesLoading = false,
  // Falha da lista de cursos da conta (`describeFailure`, ou null) e a nova tentativa.
  coursesFailure = null,
  onRetryCourses,
  onOpenCourse,
  // Ref do App com o encerramento da última sessão do player; ausente nos testes do Dashboard.
  endStudyRef,
  onOpenReport,
  onLogout,
  onOpenAdmin,
  // Abre o Acompanhamento; só chega para quem é professor ou empresa.
  onOpenFollow,
  isAdmin,
  // Acesso ao painel (`panelAccess`); sem ele, segue o `isAdmin`.
  panel = panelAccess({ is_admin: isAdmin }),
  API_URL,
  event,
  reloadCourses,
  onSwitchEnvironment,
  initialTab = "inicio"
}) {
  const safeCourses = useMemo(() => Array.isArray(courses) ? courses : [], [courses])
  // Sem a lista de matriculados, o Início e "Meus cursos" do evento não têm o que afirmar.
  const coursesError = coursesLoading ? null : coursesFailure
  // Sem evento (variante IAClube) a home é a da Fase 07; com evento, a home de evento.
  // A aba inicial é "inicio", ou a chave pedida em `initialTab` (usada ao voltar do curso
  // pelo cabeçalho do player). Só vale na montagem.
  const isIAClubeHome = !event
  // Trilha aberta (subestado da aba "Trilhas"). Ao montar, vem da entrada de histórico: assim
  // recarregar a página, ou voltar do curso pelo navegador, reabre a mesma trilha.
  const [selectedTrackCode, setSelectedTrackCode] = useState(() => trackCodeFromState(currentHistoryState()))
  // Aba da "Minha jornada" (só IAClube). Como a trilha, ao montar vem da entrada de histórico: é o
  // que faz o Voltar do curso e o F5 caírem na mesma aba.
  const [journeyTab, setJourneyTab] = useState(() => journeyFromState(currentHistoryState())?.tab ?? "tudo")
  const [activeTab, setActiveTab] = useState(() => {
    if (selectedTrackCode) return "trilhas"
    return isIAClubeHome && journeyFromState(currentHistoryState()) ? "meus-cursos" : initialTab
  })
  const journeyOpen = isIAClubeHome && activeTab === "meus-cursos"
  // Entradas da jornada sobre a entrada comum; 0 = o Voltar do navegador não é assunto da jornada.
  const journeyDepthRef = useRef(journeyFromState(currentHistoryState())?.depth ?? 0)
  // Aba de onde a pessoa entrou na jornada: o Voltar a partir da primeira entrada leva a ela. Também vai
  // na entrada de histórico, para não se perder com o F5 nem com a abertura de um curso.
  const journeyOriginRef = useRef(journeyFromState(currentHistoryState())?.origin ?? "inicio")
  // O próximo popstate vem de um back() ou go() pedido aqui: vale a aba que a pessoa escolheu.
  const keepTabRef = useRef(false)
  // Montou ainda sobre a entrada de um curso, painel ou relatório: o App vai desfazê-la com back().
  const returningFromInternalRef = useRef(isInternalPage(currentHistoryState()?.lms))
  // Cartão da última trilha (só IAClube): `undefined` enquanto não se sabe; `null` sem trilha ou com falha.
  const [lastTrack, setLastTrack] = useState(undefined)
  // Resposta de GET /students/{código}/study-time (só IAClube); null enquanto não chega ou se falhar.
  const [studyTime, setStudyTime] = useState(null)
  // Registro da visita mais recente, para o Início só pedir a última trilha depois que ele chegar.
  const trackVisitRef = useRef(Promise.resolve())
  // Progresso por `course_code`. `null` = o pedido não trouxe resposta utilizável: não é "sem progresso".
  const [progressData, setProgressData] = useState({})
  // Falha do progresso que vale tentar de novo (`describeFailure`), ou null.
  const [progressFailure, setProgressFailure] = useState(null)
  // Muda a cada "Tentar de novo" do Início e refaz os pedidos que não têm contador próprio.
  const [homeAttempt, setHomeAttempt] = useState(0)
  // Muda quando a nova tentativa também tem de pedir o progresso outra vez.
  const [progressAttempt, setProgressAttempt] = useState(0)
  // Lista de cursos para a qual o progresso já chegou: enquanto diferir de `safeCourses`,
  // a home mostra cartões esqueleto.
  const [progressLoadedFor, setProgressLoadedFor] = useState(null)
  const [publicLoaded, setPublicLoaded] = useState(false)
  // Falha de GET /courses/public (`describeFailure`, ou null) e a nova tentativa pedida na segunda seção
  // das duas homes e na aba "Cursos".
  const [publicError, setPublicError] = useState(null)
  const [publicRetrying, setPublicRetrying] = useState(false)
  // true entre a troca de aba (ou nova tentativa) e a resposta: nesse meio a falha guardada é do pedido anterior.
  const [publicOutdated, setPublicOutdated] = useState(false)
  const [publicAttempt, setPublicAttempt] = useState(0)
  const [attendance, setAttendance] = useState(null)
  const [attendanceError, setAttendanceError] = useState("")
  // Preenchida só quando o pedido falhou (não na recusa com 200): aí a tela de erro substitui a carteira.
  const [attendanceFailure, setAttendanceFailure] = useState(null)
  const [attendanceAttempt, setAttendanceAttempt] = useState(0)
  const [search, setSearch] = useState("")

  const [publicCourses, setPublicCourses] = useState([])
  const [publicSearch, setPublicSearch] = useState("")
  const [publicPage, setPublicPage] = useState(1)
  // Filtros D4 da aba "Cursos" (cada tela tem os seus) e as opções de Área/Perfil de GET /catalog/filters.
  // `publicChoice` é o que o aluno marcou nos menus; null = ainda não mexeu, e vale o filtro inicial.
  const [publicChoice, setPublicChoice] = useState(null)
  const [filterOptions, setFilterOptions] = useState({ areas: [], profiles: [] })
  const [enrollingCode, setEnrollingCode] = useState(null)
  // Inscrições canceladas nesta tela: cada uma pede de novo a jornada, a última trilha e o tempo de estudo.
  const [unenrollCount, setUnenrollCount] = useState(0)
  // Curso com o pop-up de detalhes aberto, como o cartão clicado o conhece; null = fechado.
  const [detailCourse, setDetailCourse] = useState(null)

  // Áreas e perfis preferidos (só IAClube). `preferences` é o que está gravado na conta, ou null enquanto
  // não se sabe; `preferenceDraft` ({ areas, profiles }) é o que foi mexido nos menus e ainda não foi salvo.
  const [preferences, setPreferences] = useState(null)
  const [preferenceDraft, setPreferenceDraft] = useState(null)
  // Mensagem da falha ao ler a preferência; "" = nenhuma.
  const [preferenceLoadError, setPreferenceLoadError] = useState("")
  const [preferenceMessage, setPreferenceMessage] = useState(null)
  const [savingPreference, setSavingPreference] = useState(false)

  // Aba "Trilhas" (só IAClube). `tracksStatus`: "loading" até a primeira resposta, depois "loaded" ou "error".
  const [tracks, setTracks] = useState([])
  const [tracksStatus, setTracksStatus] = useState("loading")
  const [tracksFailure, setTracksFailure] = useState(null)
  const [tracksAttempt, setTracksAttempt] = useState(0)
  const [trackSearch, setTrackSearch] = useState("")
  const [trackPage, setTrackPage] = useState(1)
  // Filtros D4 da aba "Trilhas": estado próprio, separado do da aba "Cursos", com a mesma regra.
  const [trackChoice, setTrackChoice] = useState(null)

  // O filtro inicial é derivado, e não copiado para o estado: assim ele acompanha a preferência salva na
  // Conta enquanto o aluno não mexe na aba, e não vaza para o ambiente de evento.
  const initialFilters = useMemo(
    () => initialCatalogFilters(isIAClubeHome ? preferences : null, filterOptions),
    [isIAClubeHome, preferences, filterOptions]
  )
  const publicFilters = publicChoice ?? initialFilters
  const trackFilters = trackChoice ?? initialFilters
  const hasPreference = isIAClubeHome && Boolean(preferences?.areas.length || preferences?.profiles.length)

  // Dock do painel (relatório, painel e, para mestre e delegado, troca de ambiente).
  const showDock = panel.canOpen
  const canSwitch = panel.shows.environments
  // Dock do administrador (troca de ambiente): eventos vêm de GET /events.
  const [environmentEvents, setEnvironmentEvents] = useState([])
  const [switchingEnvironment, setSwitchingEnvironment] = useState(false)
  const [switchError, setSwitchError] = useState("")
  const [dockErrorSpace, setDockErrorSpace] = useState(0)

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })
  const [passwordError, setPasswordError] = useState("")
  const [passwordSuccess, setPasswordSuccess] = useState("")

  const [deletePassword, setDeletePassword] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const [deleting, setDeleting] = useState(false)

  // Cada evento pode trocar "Curso" por outra palavra (ex: "Módulo").
  // Tudo abaixo deriva dessa única palavra, pra manter a gramática consistente
  // nos vários lugares que mencionam "curso" na tela.
  const {
    plural: itemPlural,
    singularLower: itemSingularLower,
    pluralLower: itemPluralLower
  } = buildItemLabels(event?.item_name)
  const showProgress = event?.show_progress !== false

  const eventTabs = useMemo(() => buildEventTabs(event?.item_name), [event?.item_name])

  // A lista pública e a frequência em memória são de um ambiente. Trocado o ambiente (só o administrador
  // troca), elas saem antes de a tela ser desenhada: até as novas chegarem, vale "carregando".
  const environmentId = event?.id ?? null
  const [dataEnvironmentId, setDataEnvironmentId] = useState(environmentId)
  if (dataEnvironmentId !== environmentId) {
    setDataEnvironmentId(environmentId)
    setPublicCourses([])
    setPublicLoaded(false)
    setPublicError(null)
    setAttendance(null)
  }

  // Trilhas não existem em evento: ao trocar de ambiente estando nessa aba, volta para o início.
  // Ajuste durante a renderização (e não em efeito) para a aba nunca chegar a ser desenhada em evento.
  if (!isIAClubeHome && activeTab === "trilhas") setActiveTab("inicio")
  if (!isIAClubeHome && selectedTrackCode) setSelectedTrackCode(null)

  // Voltar e avançar do navegador: abas da jornada e tela de uma trilha.
  useEffect(() => {
    function handlePopState(popEvent) {
      // O pop-up é da tela em que foi aberto: não acompanha a troca feita pelo navegador.
      setDetailCourse(null)
      const returningFromInternal = returningFromInternalRef.current
      const appPop = keepTabRef.current || returningFromInternal
      returningFromInternalRef.current = false
      keepTabRef.current = false

      if (isIAClubeHome) {
        const journey = journeyFromState(popEvent.state)
        const journeyDecision = decideJourneyPopstate({ state: popEvent.state, appPop })

        if (journeyDecision === "show") {
          journeyDepthRef.current = journey.depth
          journeyOriginRef.current = journey.origin ?? journeyOriginRef.current
          setJourneyTab(journey.tab)
          setSelectedTrackCode(null)
          setActiveTab("meus-cursos")
          return
        }
        if (journeyDecision === "discard") {
          journeyDepthRef.current = 0
          setSelectedTrackCode(null)
          discardJourneyEntries(journey.depth, keepTabRef)
          return
        }
        if (journeyDecision === "leave" && journeyDepthRef.current > 0) {
          journeyDepthRef.current = 0
          const origin = journeyOriginRef.current
          setActiveTab(current => current === "meus-cursos" ? origin : current)
        }
      }

      const decision = decideTrackPopstate({ state: popEvent.state, returningFromInternal })

      if (decision === "discard") {
        // Ainda é a volta de uma tela interna: a entrada de baixo também não troca a aba escolhida.
        keepTabRef.current = true
        window.history.back()
      } else if (decision === "open" && isIAClubeHome) {
        setActiveTab("trilhas")
        setSelectedTrackCode(trackCodeFromState(popEvent.state))
      } else if (decision !== "none") {
        setSelectedTrackCode(null)
      }
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [isIAClubeHome])

  // Uma entrada só para a tela da trilha: trocar de trilha (pré-requisito) a substitui, então o
  // Voltar do navegador sempre leva a de onde ela foi aberta (lista, home ou jornada).
  function openTrack(code) {
    returningFromInternalRef.current = false
    const state = window.history.state
    const onTrack = trackCodeFromState(state) !== null
    const overJourney = onTrack ? state.overJourney === true : journeyFromState(state) !== null
    const method = onTrack ? "replaceState" : "pushState"
    window.history[method](trackEntryState(code, overJourney), "")
    setSelectedTrackCode(code)
    window.scrollTo(0, 0)
  }

  function closeTrack() {
    setSelectedTrackCode(null)
    if (trackCodeFromState(window.history.state)) {
      keepTabRef.current = true
      window.history.back()
    }
  }

  // Garante a entrada da aba atual da jornada, para o Voltar (do curso, da trilha ou de outra aba)
  // cair nela.
  function markJourneyEntry() {
    const current = journeyFromState(window.history.state)
    if (current) return current
    window.history.replaceState(journeyEntryState(journeyTab, 0), "")
    return { tab: journeyTab, depth: 0 }
  }

  function changeJourneyTab(tab) {
    if (tab === journeyTab) return
    const depth = markJourneyEntry().depth + 1
    window.history.pushState(journeyEntryState(tab, depth, journeyOriginRef.current), "")
    journeyDepthRef.current = depth
    setJourneyTab(tab)
  }

  // Depois de um F5 no curso a entrada do player fica para trás. Nada pode ser empilhado sobre ela:
  // ao voltar para essa entrada, o App daria mais um back(), até sair da plataforma.
  function dropStaleInternalEntry() {
    if (isInternalPage(window.history.state?.lms)) window.history.replaceState(null, "")
  }

  // Entrada na jornada vinda de outra aba: empilha uma entrada, para o Voltar levar de volta a ela.
  function enterJourney(tab) {
    returningFromInternalRef.current = false
    const state = window.history.state
    const onTrack = trackCodeFromState(state) !== null
    setSelectedTrackCode(null)
    setActiveTab("meus-cursos")

    if (onTrack && state.overJourney) {
      // A trilha foi aberta pela própria jornada: basta voltar à entrada de baixo.
      window.history.back()
      return
    }

    journeyOriginRef.current = activeTab
    dropStaleInternalEntry()
    // Uma trilha aberta por outro caminho cede a entrada dela à jornada.
    window.history[onTrack ? "replaceState" : "pushState"](journeyEntryState(tab, 1, activeTab), "")
    journeyDepthRef.current = 1
    setJourneyTab(tab)
  }

  function leaveJourney() {
    const current = journeyFromState(window.history.state)
    journeyDepthRef.current = 0
    setJourneyTab("tudo")
    if (current) discardJourneyEntries(current.depth, keepTabRef)
  }

  function openTrackFromJourney(code) {
    markJourneyEntry()
    setActiveTab("trilhas")
    openTrack(code)
  }

  // A resposta da jornada não traz o `scorm_path`: o player recebe o curso da lista de matriculados.
  function openCourseFromJourney(code) {
    const course = safeCourses.find(item => item.course_code === code)
    if (!course) {
      alert("Não foi possível abrir este curso. Recarregue a página.")
      return
    }
    markJourneyEntry()
    onOpenCourse(course)
  }

  // Abre o pop-up de detalhes do curso de um cartão. O detalhe da API não traz `event_id`, e é ele que
  // separa o módulo de evento gravado como `closed` do curso restrito da plataforma.
  function openCourseDetail(course) {
    setDetailCourse({ ...course, event_id: course.event_id ?? event?.id ?? null })
  }

  // "Ir para o curso" do pop-up. Na jornada, marca antes a entrada, como o botão do cartão.
  function openCourseFromDetail(course) {
    if (journeyOpen) markJourneyEntry()
    onOpenCourse(course)
  }

  // Lista (e tentativa) para a qual o progresso já foi pedido, para trocar de aba não repetir os pedidos.
  const progressRequestedForRef = useRef(null)
  // Número do pedido de progresso que ainda vale.
  const progressRequestRef = useRef(0)
  useEffect(() => {
    // A "Minha jornada" recebe o progresso na própria resposta: os pedidos por curso esperam outra aba.
    const asked = progressRequestedForRef.current
    if (!selectedStudent || journeyOpen) return
    if (asked?.courses === safeCourses && asked.attempt === progressAttempt) return
    progressRequestedForRef.current = { courses: safeCourses, attempt: progressAttempt }
    const request = ++progressRequestRef.current

    async function loadProgress() {
      const { progress, failure } = await loadCoursesProgress(safeCourses, code => fetch(
        `${API_URL}/progress/${encodeURIComponent(selectedStudent.student_code)}/${encodeURIComponent(code)}`,
        { signal: AbortSignal.timeout(HOME_TIMEOUT_MS) }
      ))

      // A lista mudou com os pedidos no ar: vale a resposta da lista nova.
      if (request !== progressRequestRef.current) return
      setProgressData(progress)
      setProgressFailure(failure)
      setProgressLoadedFor(safeCourses)
    }

    loadProgress()
  }, [safeCourses, selectedStudent, API_URL, journeyOpen, progressAttempt])

  useEffect(() => {
    async function loadAttendance() {
      // A carteira de frequência é exclusiva dos ambientes de evento.
      // Contas da plataforma padrão não devem vê-la nem consultar seus dados.
      if (!selectedStudent || !event?.id) {
        setAttendance(null)
        setAttendanceError("")
        setAttendanceFailure(null)
        return
      }

      setAttendanceError("")
      setAttendanceFailure(null)
      let response
      let failure
      try {
        response = await fetch(
          `${API_URL}/attendance/students/${selectedStudent.student_code}`
        )
        if (response.ok) {
          const data = await response.json()
          if (data.success) setAttendance(data)
          else setAttendanceError(data.message || "Não foi possível carregar a frequência.")
          return
        }
        failure = await describeResponse(response)
      } catch (error) {
        failure = describeFailure({ status: response?.status, error })
      }
      setAttendanceFailure(failure)
      setAttendanceError(failure.message)
    }

    loadAttendance()
  }, [selectedStudent, event?.id, API_URL, attendanceAttempt])

  useEffect(() => {
    async function loadEnvironmentEvents() {
      if (!canSwitch) return
      try {
        const response = await fetch(`${API_URL}/events`)
        const data = response.ok ? await response.json() : []
        setEnvironmentEvents(Array.isArray(data) ? data : [])
      } catch {
        // Sem a lista, o dock ainda oferece a plataforma padrão e o ambiente atual.
        setEnvironmentEvents([])
      }
    }

    loadEnvironmentEvents()
  }, [canSwitch, API_URL, homeAttempt])

  // Enquanto o ambiente atual não está na lista (GET /events pendente, com falha ou sem ele), entra o
  // evento da sessão, para o dock mostrar o nome dele e não o slug.
  function buildDockEnvironments() {
    const listed = buildAdminDockEnvironments(environmentEvents)
    const missing = event?.slug && !listed.some(environment => environment.value === event.slug)
    const events = missing
      ? [...environmentEvents, { ...event, active: true, archived_at: null }]
      : environmentEvents
    return buildAdminDockEnvironments(events, event?.slug)
  }

  function renderDock() {
    const environments = buildDockEnvironments()
    const dock = (
      <AdminDock
        // Sem troca de ambiente, sobra só o atual, que dá nome à barra recolhida.
        environments={canSwitch ? environments : environments.filter(environment => environment.current)}
        switching={switchingEnvironment}
        error={switchError ? buildSwitchErrorView(switchError) : null}
        onSwitch={handleSwitchEnvironment}
        onOpenReport={onOpenReport}
        onOpenAdmin={onOpenAdmin}
        onErrorSpace={setDockErrorSpace}
      />
    )
    if (canSwitch) return dock
    return (
      <div className="dock-sem-ambientes">
        <style>{".dock-sem-ambientes .admin-dock-environments { display: none; }"}</style>
        {dock}
      </div>
    )
  }

  async function handleSwitchEnvironment(eventSlug) {
    if (eventSlug === (event?.slug || "")) return
    setSwitchError("")
    setSwitchingEnvironment(true)
    try {
      await onSwitchEnvironment(eventSlug)
    } catch (error) {
      setSwitchError(error.message || "Não foi possível trocar de ambiente.")
    } finally {
      setSwitchingEnvironment(false)
    }
  }

  useEffect(() => {
    async function loadPublicCourses() {
      // A lista pública serve à aba "Todos" e às duas homes (segunda seção e capas).
      const needsPublicList = activeTab === "todos-cursos" || activeTab === "inicio"
      if (!selectedStudent || !needsPublicList) return

      let response
      try {
        response = await fetch(
          `${API_URL}/courses/public?email=${encodeURIComponent(selectedStudent.email)}`,
          { signal: AbortSignal.timeout(HOME_TIMEOUT_MS) }
        )

        if (response.ok) {
          const data = await response.json()
          setPublicCourses(data.courses || [])
          setPublicError(null)
        } else {
          // A home não espera para sempre: a segunda seção mostra o aviso com "Tentar de novo".
          setPublicError(await describeResponse(response))
        }
      } catch (error) {
        setPublicError(describeFailure({ status: response?.status, error }))
      }
      setPublicRetrying(false)
      setPublicLoaded(true)
      setPublicOutdated(false)
    }

    loadPublicCourses()
    return () => setPublicOutdated(true)
  }, [activeTab, selectedStudent, API_URL, publicAttempt])

  // Opções dos filtros D4: ao abrir a aba "Cursos", "Trilhas" ou, no IAClube, "Conta" (a mesma lista serve
  // às três). Quem tem preferência já as recebe no Início, para o catálogo abrir filtrado sem piscar. Sem
  // elas os menus ficam vazios e nada quebra.
  useEffect(() => {
    const needsOptions = activeTab === "todos-cursos" || activeTab === "trilhas" || (activeTab === "conta" && isIAClubeHome) ||
      (activeTab === "inicio" && hasPreference)
    if (!needsOptions || !selectedStudent) return undefined
    let cancelled = false

    async function loadFilterOptions() {
      try {
        const response = await fetch(`${API_URL}/catalog/filters`)
        if (!response.ok) return
        const data = await response.json()
        if (cancelled) return
        setFilterOptions({
          areas: Array.isArray(data.areas) ? data.areas : [],
          profiles: Array.isArray(data.profiles) ? data.profiles : []
        })
      } catch {
        // Sem a lista, os menus Área e Perfil ficam sem opções.
      }
    }

    loadFilterOptions()
    return () => { cancelled = true }
  }, [activeTab, isIAClubeHome, hasPreference, selectedStudent, API_URL, homeAttempt])

  // Preferência gravada: lida uma vez ao abrir o dashboard e relida a cada abertura da aba "Conta" e a
  // cada "Tentar de novo" do Início. Uma falha não apaga a que já se conhecia; na primeira leitura, o
  // catálogo só abre sem filtro marcado.
  const accountOpen = activeTab === "conta"
  const preferenceOwnerRef = useRef(null)
  // Número do pedido que ainda vale: resposta de um anterior (ou de antes de uma gravação) é descartada.
  // Não há cancelamento na limpeza do efeito, para a leitura inicial sobreviver a uma troca de aba.
  const preferenceRequestRef = useRef(0)
  useEffect(() => {
    if (!isIAClubeHome || !selectedStudent) return
    const asked = preferenceOwnerRef.current
    if (!accountOpen && asked?.student === selectedStudent && asked.attempt === homeAttempt) return
    preferenceOwnerRef.current = { student: selectedStudent, attempt: homeAttempt }
    const request = ++preferenceRequestRef.current

    async function loadPreferences() {
      let response
      let saved = null
      let failure = null
      try {
        response = await fetch(
          `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/preferences`
        )
        if (response.ok) saved = readPreferences(await response.json())
        else failure = await describeResponse(response)
      } catch (error) {
        failure = describeFailure({ status: response?.status, error })
      }
      if (request !== preferenceRequestRef.current) return
      if (saved) setPreferences(saved)
      // Resposta 200 em formato desconhecido também é falha, e não tem `failure`.
      else failure ??= describeFailure({ status: response.status })
      setPreferenceLoadError(saved ? "" : failure.message)
    }

    loadPreferences()
  }, [accountOpen, isIAClubeHome, selectedStudent, API_URL, homeAttempt])

  // Sair da aba "Conta" descarta o que não foi salvo e a mensagem da última gravação.
  useEffect(() => {
    if (!accountOpen) return undefined
    return () => {
      setPreferenceDraft(null)
      setPreferenceMessage(null)
    }
  }, [accountOpen])

  useEffect(() => {
    if (!isIAClubeHome || activeTab !== "trilhas" || !selectedStudent) return undefined
    // Resposta de uma abertura anterior da aba não deve sobrescrever a atual.
    let cancelled = false

    async function loadTracks() {
      let response
      let failure
      try {
        response = await fetch(`${API_URL}/tracks`)
        if (response.ok) {
          const data = await response.json()
          if (cancelled) return
          setTracks(Array.isArray(data.tracks) ? data.tracks : [])
          setTracksStatus("loaded")
          return
        }
        failure = await describeResponse(response)
      } catch (error) {
        failure = describeFailure({ status: response?.status, error })
      }
      if (cancelled) return
      setTracksFailure(failure)
      setTracksStatus("error")
    }

    loadTracks()
    return () => { cancelled = true }
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL, tracksAttempt])

  // Abrir a tela de uma trilha, por qualquer caminho (cartão, pré-requisito, navegador ou recarga),
  // conta como passar por ela. A falha é silenciosa.
  useEffect(() => {
    if (!isIAClubeHome || !selectedTrackCode || !selectedStudent) return
    const visit = fetch(`${API_URL}/tracks/${encodeURIComponent(selectedTrackCode)}/visit`, {
      method: "POST",
      signal: AbortSignal.timeout(TRACK_TIMEOUT_MS)
    })
      .catch(() => {})
      .then(() => {
        // A trilha guardada ficou velha: o Início espera a nova em vez de mostrar a anterior.
        // Só a visita mais recente pode descartá-la: o Início só espera por ela, e depois de uma
        // anterior que termine atrasada ninguém pediria a trilha de novo.
        if (trackVisitRef.current === visit) setLastTrack(undefined)
      })
    trackVisitRef.current = visit
  }, [selectedTrackCode, isIAClubeHome, selectedStudent, API_URL])

  useEffect(() => {
    if (!isIAClubeHome || activeTab !== "inicio" || !selectedStudent) return undefined
    let cancelled = false

    async function loadLastTrack() {
      await trackVisitRef.current
      let track = null
      try {
        const response = await fetch(
          `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/last-track`,
          { signal: AbortSignal.timeout(TRACK_TIMEOUT_MS) }
        )
        if (response.ok) track = buildHomeTrack(await response.json())
      } catch {
        // Sem a trilha, o lugar lateral volta a ser do terceiro curso.
      }
      if (!cancelled) setLastTrack(track)
    }

    loadLastTrack()
    return () => { cancelled = true }
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL, unenrollCount, homeAttempt])

  // Fica fora de `homeLoading`: a home não espera nem quebra por causa das horas de estudo.
  useEffect(() => {
    if (!isIAClubeHome || activeTab !== "inicio" || !selectedStudent) return undefined
    let cancelled = false

    async function loadStudyTime() {
      // Na volta do curso o último batimento ainda pode estar a caminho.
      await endStudyRef?.current()
      if (cancelled) return
      let data = null
      try {
        const response = await fetch(
          `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/study-time`
        )
        if (response.ok) data = await response.json()
      } catch {
        // Sem o dado, o cartão mostra "—".
      }
      if (!cancelled) setStudyTime(data)
    }

    loadStudyTime()
    return () => { cancelled = true }
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL, unenrollCount, endStudyRef, homeAttempt])

  const enrolledCodes = useMemo(
    () => new Set(safeCourses.map(c => c.course_code)),
    [safeCourses]
  )

  // A "Minha jornada" não roda o laço do progresso: o pop-up de detalhes pede o do curso aberto.
  const detailCode = detailCourse?.course_code
  const detailNeedsProgress = Boolean(detailCode) && enrolledCodes.has(detailCode) && !progressData[detailCode]
  useEffect(() => {
    if (!detailNeedsProgress || !selectedStudent) return undefined
    let cancelled = false

    async function loadDetailProgress() {
      try {
        const response = await fetch(
          `${API_URL}/progress/${encodeURIComponent(selectedStudent.student_code)}/${encodeURIComponent(detailCode)}`,
          { signal: AbortSignal.timeout(HOME_TIMEOUT_MS) }
        )
        // O corpo de uma recusa não é progresso.
        if (!response.ok) return
        const data = await response.json()
        if (!cancelled) setProgressData(current => ({ ...current, [detailCode]: data }))
      } catch {
        // Sem o dado, o pop-up fica com o que já se sabia.
      }
    }

    loadDetailProgress()
    return () => { cancelled = true }
  }, [detailNeedsProgress, detailCode, selectedStudent, API_URL])

  // "Meus cursos" agora mostra tudo, dividido em duas seções:
  // o que ainda está em andamento e o que já foi concluído.
  const filteredCourses = useMemo(() => {
    return safeCourses.filter(course =>
      course.title.toLowerCase().includes(search.toLowerCase())
    )
  }, [safeCourses, search])

  const inProgressCourses = useMemo(
    () => filteredCourses.filter(
      course => !progressData[course.course_code]?.completed
    ),
    [filteredCourses, progressData]
  )

  const completedCourses = useMemo(
    () => filteredCourses.filter(
      course => progressData[course.course_code]?.completed
    ),
    [filteredCourses, progressData]
  )

  // "Todos cursos" agora mostra tudo, mas os já inscritos perdem prioridade
  // na ordenação: primeiro o que ainda não tem acesso, depois o que já está
  // em andamento, e por último o que já foi concluído.
  const availablePublicCourses = useMemo(() => {
    function getPublicPriority(course) {
      const progress = progressData[course.course_code]
      if (progress?.completed) return 2
      if (enrolledCodes.has(course.course_code)) return 1
      return 0
    }
    // Cada entrada leva o cartão N2 (para a busca) e o curso original (para os botões).
    const entries = publicCourses.map(course => ({ ...buildCourseCard(course), course }))
    // A prioridade vem antes da busca: a relevância manda, e dentro de cada grupo vale esta ordem.
    entries.sort((a, b) => getPublicPriority(a.course) - getPublicPriority(b.course))
    return searchItems(entries, publicSearch)
  }, [publicCourses, publicSearch, enrolledCodes, progressData])

  // Ordem: busca (no memo acima), depois filtros D4, depois paginação.
  const visiblePublicCourses = useMemo(
    () => applyCatalogFilters(availablePublicCourses, publicFilters),
    [availablePublicCourses, publicFilters]
  )
  const publicFilterCounts = useMemo(
    () => countByOption(availablePublicCourses, publicFilters),
    [availablePublicCourses, publicFilters]
  )
  const publicPagination = paginate(visiblePublicCourses, publicPage)

  // Busca no cliente por nome e código da trilha, sobre os cartões de `buildTrackCard`; depois os filtros D4.
  const searchedTracks = useMemo(
    () => searchItems(tracks.map(buildTrackCard), trackSearch),
    [tracks, trackSearch]
  )
  const visibleTracks = useMemo(
    () => applyCatalogFilters(searchedTracks, trackFilters),
    [searchedTracks, trackFilters]
  )
  const trackFilterCounts = useMemo(
    () => countByOption(searchedTracks, trackFilters),
    [searchedTracks, trackFilters]
  )
  const trackPagination = paginate(visibleTracks, trackPage)

  // Home do IAClube: as duas seções saem das mesmas listas da tela de cursos.
  const latestCourses = useMemo(
    () => buildLatestAccess(safeCourses, progressData),
    [safeCourses, progressData]
  )
  const otherCourses = useMemo(
    () => buildOtherCourses(publicCourses, enrolledCodes),
    [publicCourses, enrolledCodes]
  )
  // Sem a lista de inscritos, uma lista vazia não quer dizer "nenhum curso", e nada da lista pública
  // pode ser oferecido como não inscrito: as duas homes esperam por ela.
  const eventHomeLoading = coursesLoading || progressLoadedFor !== safeCourses
  // A home do IAClube espera também a última trilha, para o terceiro curso não piscar no lugar dela.
  const homeLoading = eventHomeLoading || !publicLoaded || lastTrack === undefined
  // Uma resposta pedida antes da troca de ambiente ainda pode chegar depois dela: na home de evento só
  // entram os módulos do próprio evento.
  const eventModules = useMemo(
    () => publicCourses.filter(course => course.event_id === event?.id),
    [publicCourses, event?.id]
  )
  // Sorteia a lista inteira, em ordem fixa de código, e só depois tira os inscritos: nem a ordem da
  // resposta nem uma inscrição reorganizam os cartões que sobram.
  const otherModules = useMemo(() => {
    const byCode = [...eventModules].sort((a, b) => String(a.course_code).localeCompare(String(b.course_code)))
    return buildOtherCourses(shuffleWithSeed(byCode, OTHERS_SEED), enrolledCodes)
  }, [eventModules, enrolledCodes])

  function retryPublicCourses() {
    setPublicRetrying(true)
    setPublicAttempt(attempt => attempt + 1)
  }

  // Aviso do progresso no Início: só enquanto algum curso da lista segue sem o dado.
  const progressWarning = progressLoadedFor === safeCourses &&
    safeCourses.some(course => progressData[course.course_code] === null) ? progressFailure : null

  // "Tentar de novo" do Início. Uma queda derruba vários pedidos juntos, inclusive os que falham em
  // silêncio (trilha, horas, preferência, frequência e ambientes): todos voltam a ser feitos.
  function retryHome() {
    if (coursesError) onRetryCourses()
    if (coursesError || progressWarning) {
      setProgressLoadedFor(null)
      setProgressAttempt(attempt => attempt + 1)
    }
    if (publicError || !publicLoaded) retryPublicCourses()
    setAttendanceAttempt(attempt => attempt + 1)
    setHomeAttempt(attempt => attempt + 1)
  }

  // Lista que não carregou: a tela de erro compacta no lugar dela. Sem status de erro (rede, resposta
  // ilegível) não há código para destacar.
  function renderLoadFailure(failure, onRetry) {
    return (
      <ErrorScreen
        compact
        {...failure}
        code={failure.status >= 400 ? failure.status : null}
        actionLabel="Tentar de novo"
        onAction={onRetry}
      />
    )
  }

  // Inscreve e recarrega os cursos do aluno. Devolve "" ou a mensagem de erro, para quem chama mostrar.
  // `enrollingCode` só é solto depois da recarga, para o botão não voltar a ficar clicável antes dela.
  async function enrollCourse(course) {
    const failure = "Não foi possível se inscrever nesse curso."
    setEnrollingCode(course.course_code)
    let response
    let data

    try {
      response = await fetch(
        `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/enroll/${encodeURIComponent(course.course_code)}`,
        { method: "POST" }
      )
      if (!response.ok) return (await describeResponse(response)).message

      data = await response.json()
      if (!data.success) return data.message || failure

      // Inscrição feita, mas a lista pode não ter voltado: aí vale o texto da falha dela.
      const reloadFailure = await reloadCourses()
      return reloadFailure?.message ?? ""
    } catch (error) {
      // Com `data` lido, quem falhou foi a recarga da lista: o status da inscrição não a descreve.
      return describeFailure({ status: data ? undefined : response?.status, error }).message
    } finally {
      setEnrollingCode(null)
    }
  }

  // Cancela a inscrição e recarrega o que dependia dela. Devolve "" ou a mensagem de erro. Cancelada a
  // inscrição, uma falha na recarga da lista não é erro do cancelamento: a tela da lista a mostra.
  async function unenrollCourse(course) {
    const error = await requestUnenroll(API_URL, selectedStudent.student_code, course.course_code)
    if (error) return error

    await reloadCourses()
    // A "Minha jornada" não refaz o laço do progresso: sem isto, uma nova inscrição mostraria o antigo.
    setProgressData(current => {
      const next = { ...current }
      delete next[course.course_code]
      return next
    })
    setUnenrollCount(count => count + 1)
    return ""
  }

  async function handleEnroll(course) {
    const error = await enrollCourse(course)
    if (error) alert(error)
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPasswordError("")
    setPasswordSuccess("")

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("A confirmação não bate com a nova senha.")
      return
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError("A nova senha precisa ter pelo menos 6 caracteres.")
      return
    }

    let response
    let data
    try {
      response = await fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_code: selectedStudent.student_code,
          current_password: passwordForm.currentPassword,
          new_password: passwordForm.newPassword
        })
      })
      // A falha descrita não tem `success`, então cai na mesma mensagem da recusa.
      data = response.ok ? await response.json() : await describeResponse(response)
    } catch (error) {
      data = describeFailure({ status: response?.status, error })
    }

    if (!data.success) {
      setPasswordError(data.message || "Não foi possível trocar a senha.")
      return
    }

    if (data.access_token) {
      localStorage.setItem("accessToken", data.access_token)
    }

    setPasswordSuccess("Senha alterada com sucesso.")
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    })
  }

  async function handleDeleteAccount(e) {
    e.preventDefault()
    setDeleteError("")

    if (!deletePassword) {
      setDeleteError("Digite sua senha pra confirmar.")
      return
    }

    const confirmed = window.confirm(
      "Tem certeza que quer excluir sua conta? Isso remove seu acesso a todos os cursos e não pode ser desfeito."
    )

    if (!confirmed) return

    setDeleting(true)

    let response
    let data
    try {
      response = await fetch(
        `${API_URL}/students/${selectedStudent.student_code}/delete-account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: deletePassword })
        }
      )
      data = response.ok ? await response.json() : await describeResponse(response)
    } catch (error) {
      data = describeFailure({ status: response?.status, error })
    }

    setDeleting(false)

    if (!data.success) {
      setDeleteError(data.message || "Não foi possível excluir a conta.")
      return
    }

    localStorage.removeItem("loggedStudent")
    onLogout()
  }

  function renderCourseCard(course, { context = "meus" } = {}) {
    const progress = progressData[course.course_code]
    const percent = estimateProgress(progress)
    const isMeus = context === "meus"

    const isEnrolled = enrolledCodes.has(course.course_code)
    const status = courseStatus(progress)

    let buttonLabel = "Inscrever"
    let buttonAction = () => handleEnroll(course)
    let buttonDisabled = enrollingCode === course.course_code
    let buttonStyle = coursePillButton

    if (!isMeus) {
      if (isEnrolled) {
        buttonLabel = "Acessar"
        buttonAction = () => onOpenCourse(course)
        buttonDisabled = false
      } else if (enrollingCode === course.course_code) {
        buttonLabel = "Inscrevendo..."
      }
    }

    return (
      <div key={course.course_code} className="card-clickable" style={{ ...courseCard, "--card-open-radius": courseCard.borderRadius }}>
        <div style={courseCardHeader}>
          <span style={{ ...courseCardSubtitle, color: "#FFFFFF", fontWeight: "bold" }}>{status}</span>

          {isMeus ? (
            <button
              type="button"
              className="card-action"
              onClick={() => onOpenCourse(course)}
              style={coursePillButton}
            >
              Acessar
            </button>
          ) : !isMeus ? (
            <button
              type="button"
              className="card-action"
              onClick={buttonAction}
              disabled={buttonDisabled}
              style={buttonStyle}
            >
              {buttonLabel}
            </button>
          ) : null}
        </div>

        <p style={courseCardTitle}>
          <CardOpenButton onClick={() => openCourseDetail(course)}>{course.title}</CardOpenButton>
        </p>

        {isMeus && showProgress && (
          <p style={courseCardSubtitle}>{formatHours(progress?.total_session_time)}</p>
        )}

        {isMeus && showProgress && (
          <div style={progressWrapper}>
            <p style={progressPercentLabel}>{percent}%</p>
            <div style={progressTrack}>
              <div style={progressFill(percent)} />
            </div>
          </div>
        )}
      </div>
    )
  }

  // Fica como função porque a "Minha jornada" também a recebe, para o passador ser um só.
  function renderPagination(currentPage, total, onChange) {
    return <CatalogPagination page={currentPage} totalPages={total} onChange={onChange} />
  }

  function renderMeusCursos() {
    return (
      <>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "16px"
          }}
        >
          <p style={sectionTitle}>Meus {itemPluralLower}</p>

          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={`Pesquise o ${itemSingularLower}`}
            style={searchInput}
          />
        </div>

        <p style={{ ...sectionTitle, fontSize: "15px" }}>
          {itemPlural} em andamento
        </p>

        <div style={courseGrid}>
          {inProgressCourses.map(c => renderCourseCard(c))}

          {inProgressCourses.length === 0 && (
            <p style={emptyStateText}>
              Nenhum {itemSingularLower} em andamento no momento.
            </p>
          )}
        </div>

        <p style={{ ...sectionTitle, fontSize: "15px" }}>
          {itemPlural} concluídos
        </p>

        <div style={courseGrid}>
          {completedCourses.map(c => renderCourseCard(c))}

          {completedCourses.length === 0 && (
            <p style={emptyStateText}>
              Nenhum {itemSingularLower} concluído ainda.
            </p>
          )}
        </div>
      </>
    )
  }

  // Cartão N2 da aba "Todos os cursos". O botão e a etiqueta de status seguem a regra antiga:
  // "Acessar" se matriculado, "Inscrever" se não, "Inscrevendo..." (desabilitado) durante a
  // inscrição; o status aparece só para curso em que o aluno está matriculado.
  function renderCatalogCard({ course, key, title, imageUrl, restricted }) {
    const isEnrolled = enrolledCodes.has(course.course_code)
    const isEnrolling = enrollingCode === course.course_code

    let actionLabel = "Inscrever"
    if (isEnrolled) actionLabel = "Acessar"
    else if (isEnrolling) actionLabel = "Inscrevendo..."

    return (
      <CatalogCard
        key={key}
        title={title}
        imageUrl={imageUrl}
        restricted={restricted}
        canEnter={isAdmin}
        actionLabel={actionLabel}
        onAction={isEnrolled ? () => onOpenCourse(course) : () => handleEnroll(course)}
        disabled={!isEnrolled && isEnrolling}
        onOpenDetail={() => openCourseDetail(course)}
        footer={isEnrolled ? (
          <span className="catalog-status">{courseStatus(progressData[course.course_code])}</span>
        ) : null}
      />
    )
  }

  // O que ocupa o lugar da grade: carregando, erro, vazio ou nada (`null`). Com uma lista em mãos ela
  // continua na tela, mesmo que a recarga demore ou falhe.
  function renderPublicState() {
    // Sem a lista de matriculados, um curso já inscrito apareceria com "Inscrever".
    if (coursesLoading) return <p className="catalog-empty" role="status">Carregando {itemPluralLower}...</p>
    if (publicCourses.length === 0) {
      if (!publicLoaded || (publicError && publicOutdated)) {
        return <p className="catalog-empty" role="status">Carregando {itemPluralLower}...</p>
      }
      if (publicError) return renderLoadFailure(publicError, retryPublicCourses)
    }

    const emptyMessage = catalogEmptyMessage(
      visiblePublicCourses.length, publicSearch, itemSingularLower, hasCatalogFilters(publicFilters)
    )
    return emptyMessage ? <p className="catalog-empty">{emptyMessage}</p> : null
  }

  function renderTodosCursos() {
    return (
      <>
        <div className="catalog-header">
          <h2 className="catalog-title">{itemPlural}</h2>

          <div className="catalog-tools">
            <CatalogSearch
              value={publicSearch}
              onChange={value => { setPublicSearch(value); setPublicPage(1) }}
              placeholder={`Pesquise o ${itemSingularLower}`}
            />
            <CatalogFilters
              options={filterOptions}
              value={publicFilters}
              counts={publicFilterCounts}
              onChange={next => { setPublicChoice(next); setPublicPage(1) }}
            />
          </div>
        </div>

        {isIAClubeHome && (
          <CatalogFilterSummary
            summary={catalogFilterSummary({
              filters: publicFilters,
              initial: initialFilters,
              shown: visiblePublicCourses.length,
              total: publicCourses.length,
              singular: itemSingularLower,
              plural: itemPluralLower
            })}
          />
        )}

        {renderPublicState() ?? (
          <CatalogGrid label={itemPlural}>
            {publicPagination.items.map(renderCatalogCard)}
          </CatalogGrid>
        )}

        {renderPagination(publicPagination.page, publicPagination.totalPages, setPublicPage)}
      </>
    )
  }

  // Cartão de trilha T5 (caminho com área única). O botão abre a tela da trilha.
  function renderTrackCard({ key, title, code, coursesLabel, area, areas, pathCount, restricted }) {
    // Enquanto `GET /tracks` não trouxer `area`, usa a primeira de `areas` (provisório, nada é adivinhado além disso).
    return (
      <CatalogTrackCard
        key={key}
        title={title}
        code={code}
        coursesLabel={coursesLabel}
        area={area || areas[0] || ""}
        pathCount={pathCount}
        restricted={restricted}
        canEnter={isAdmin}
        actionLabel="Acessar"
        onAction={() => openTrack(code)}
      />
    )
  }

  function renderTrilhas() {
    let emptyMessage = null
    if (tracksStatus === "loading") emptyMessage = "Carregando trilhas..."
    else if (tracksStatus === "loaded" && visibleTracks.length === 0) {
      const searching = trackSearch.trim() || hasCatalogFilters(trackFilters)
      emptyMessage = searching ? "Nenhuma trilha encontrada." : "Nenhuma trilha cadastrada ainda."
    }

    return (
      <>
        <div className="catalog-header">
          <h2 className="catalog-title">Trilhas de Aprendizagem</h2>

          <div className="catalog-tools">
            <CatalogSearch
              value={trackSearch}
              onChange={value => { setTrackSearch(value); setTrackPage(1) }}
              placeholder="Pesquise a trilha"
            />
            <CatalogFilters
              options={filterOptions}
              value={trackFilters}
              counts={trackFilterCounts}
              onChange={next => { setTrackChoice(next); setTrackPage(1) }}
            />
          </div>
        </div>

        {/* Sem a lista na tela, a contagem da leitura anterior não vale. */}
        {tracksStatus === "loaded" && (
          <CatalogFilterSummary
            summary={catalogFilterSummary({
              filters: trackFilters,
              initial: initialFilters,
              shown: visibleTracks.length,
              total: tracks.length,
              singular: "trilha",
              plural: "trilhas"
            })}
          />
        )}

        {tracksStatus === "error" ? (
          renderLoadFailure(tracksFailure ?? describeFailure(), () => {
            setTracksStatus("loading")
            setTracksAttempt(attempt => attempt + 1)
          })
        ) : emptyMessage ? (
          <p className="catalog-empty">{emptyMessage}</p>
        ) : (
          <CatalogGrid label="Trilhas">
            {trackPagination.items.map(renderTrackCard)}
          </CatalogGrid>
        )}

        {tracksStatus !== "error" && !emptyMessage && renderPagination(trackPagination.page, trackPagination.totalPages, setTrackPage)}
      </>
    )
  }

  // Grava a escolha na conta. Em qualquer falha, a preferência conhecida continua a mesma.
  async function savePreference(choice) {
    // Sem a preferência lida não se grava: os menus vazios apagariam uma escolha que não apareceu.
    if (!preferences || savingPreference) return
    const body = preferencesBody(choice, filterOptions.profiles)
    let response
    let failure = null
    setSavingPreference(true)
    setPreferenceMessage(null)

    try {
      response = await fetch(
        `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/preferences`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }
      )
      const data = await response.json().catch(() => null)
      const saved = response.ok ? readPreferences(data) : null

      if (saved) {
        preferenceRequestRef.current += 1
        setPreferences(saved)
        setPreferenceDraft(null)
        setPreferenceLoadError("")
        setPreferenceMessage({ ok: true, text: body.areas.length || body.profiles.length ? "Preferência salva." : "Preferência apagada." })
      } else if (response.status === 422 && typeof data?.detail === "string") {
        // Recusa da API, já escrita para o aluno.
        failure = data.detail
      } else {
        failure = describeFailure({
          status: response.status,
          data,
          retryAfter: response.headers.get("Retry-After")
        }).message
      }
    } catch (error) {
      failure = describeFailure({ status: response?.status, error }).message
    }

    if (failure) setPreferenceMessage({ ok: false, text: failure })
    setSavingPreference(false)
  }

  // Conteúdo da seção "Área e perfis preferidos" da aba "Conta": menus de escolha múltipla, Salvar e Limpar.
  function renderPreferences() {
    const shown = preferenceDraft ?? preferences ?? EMPTY_PREFERENCE_CHOICE
    const unavailable = !preferences || savingPreference
    const listed = (names, one, many) => names.length > 0 && `${names.length === 1 ? one : many}: ${names.join(", ")}`
    const savedParts = [
      listed(preferences?.areas ?? [], "Área", "Áreas"),
      listed(preferences?.profiles ?? [], "Perfil", "Perfis")
    ].filter(Boolean)

    let summary = null
    if (savedParts.length > 0) summary = `Na sua conta · ${savedParts.join(" · ")}`
    else if (preferences) summary = "Sem preferência: você vê tudo."
    else if (!preferenceLoadError) summary = "Carregando sua preferência..."

    return (
      <div className="account-preferences">
        {summary && <p className="account-preferences-text" role="status">{summary}</p>}
        {preferenceLoadError && (
          <p className="account-preferences-text account-text-error" role="alert">
            Não foi possível carregar sua preferência. {preferenceLoadError}
          </p>
        )}

        <div className="catalog-tools">
          <AccountPreferenceMenus
            options={filterOptions}
            value={shown}
            onChange={next => { setPreferenceDraft(next); setPreferenceMessage(null) }}
          />
        </div>

        {preferenceMessage && (
          <p
            className={`account-preferences-text ${preferenceMessage.ok ? "account-text-success" : "account-text-error"}`}
            role={preferenceMessage.ok ? "status" : "alert"}
          >
            {preferenceMessage.text}
          </p>
        )}

        {/* `aria-disabled`, e não `disabled`: o foco do teclado fica no botão durante a gravação. */}
        <div className="account-preferences-actions">
          <button type="button" className="account-button" aria-disabled={unavailable} onClick={() => savePreference(shown)}>
            Salvar
          </button>
          <button type="button" className="account-button" aria-disabled={unavailable} onClick={() => savePreference(EMPTY_PREFERENCE_CHOICE)}>
            Limpar
          </button>
        </div>
      </div>
    )
  }

  // Aba "Conta" do IAClube (estilo C6): faixa de perfil e, abaixo, as seções em acordeão.
  function renderContaIAClube() {
    return (
      <>
        <AccountProfileStrip name={selectedStudent?.name} email={selectedStudent?.email} />

        <AccountAccordion>
          <AccountSection
            id="account-preferences"
            title="Área e perfis preferidos"
            // Com a leitura falhando, a preferência em mãos pode estar velha: o cabeçalho não a afirma.
            summary={preferenceSummary(preferenceLoadError ? null : preferences)}
            defaultOpen
          >
            {renderPreferences()}
          </AccountSection>

          <AccountSection id="account-password" title="Alterar senha">
            <AccountPasswordForm
              form={passwordForm}
              onChange={setPasswordForm}
              error={passwordError}
              success={passwordSuccess}
              onSubmit={handleChangePassword}
            />
          </AccountSection>

          <AccountSection id="account-delete" title="Excluir conta" summary={DELETE_ACCOUNT_SUMMARY} danger>
            <AccountDeleteForm
              itemPluralLower={itemPluralLower}
              password={deletePassword}
              onPasswordChange={setDeletePassword}
              error={deleteError}
              deleting={deleting}
              onSubmit={handleDeleteAccount}
            />
          </AccountSection>
        </AccountAccordion>
      </>
    )
  }

  // Aba "Conta" de evento (estilo C6): a faixa de perfil leva os números da frequência, e a carteira abre o
  // acordeão. Evento não tem Área nem Perfil, então essa seção não existe aqui.
  function renderContaEvento() {
    // Com a leitura falhando, a frequência em mãos pode estar velha: a faixa e o cabeçalho não a afirmam.
    const knownAttendance = attendanceError ? null : attendance

    return (
      <>
        <AccountProfileStrip
          name={selectedStudent?.name}
          email={selectedStudent?.email}
          stats={attendanceStats(knownAttendance)}
        />

        <AccountAccordion>
          <AccountSection
            id="account-attendance"
            title="Frequência"
            summary={attendanceSummary(knownAttendance)}
            defaultOpen
          >
            {attendanceFailure
              ? renderLoadFailure(attendanceFailure, () => setAttendanceAttempt(attempt => attempt + 1))
              : <AccountAttendance attendance={attendance} error={attendanceError} />}
          </AccountSection>

          <AccountSection id="account-password" title="Alterar senha">
            <AccountPasswordForm
              form={passwordForm}
              onChange={setPasswordForm}
              error={passwordError}
              success={passwordSuccess}
              onSubmit={handleChangePassword}
            />
          </AccountSection>

          <AccountSection id="account-delete" title="Excluir conta" summary={DELETE_ACCOUNT_SUMMARY} danger>
            <AccountDeleteForm
              itemPluralLower={itemPluralLower}
              password={deletePassword}
              onPasswordChange={setDeletePassword}
              error={deleteError}
              deleting={deleting}
              onSubmit={handleDeleteAccount}
            />
          </AccountSection>
        </AccountAccordion>
      </>
    )
  }

  // Aba "Conta": faixa de perfil e acordeão (estilo C6), com seções próprias do IAClube ou do evento.
  function renderConta() {
    return isIAClubeHome ? renderContaIAClube() : renderContaEvento()
  }

  return (
    <div style={isIAClubeHome ? pageBackground : eventPageStyle}>
      <div style={isIAClubeHome ? undefined : eventContentStyle}>
        <div className="lms-page">
          <Navbar
            activeTab={activeTab}
            onTabChange={tab => {
              dropStaleInternalEntry()
              if (isIAClubeHome && tab === "meus-cursos") {
                if (activeTab !== tab) enterJourney("tudo")
              } else {
                if (journeyOpen) leaveJourney()
                setActiveTab(tab)
                if (selectedTrackCode) closeTrack()
              }
              if (tab !== activeTab) { setPublicPage(1); setTrackPage(1) }
            }}
            logoUrl={event?.logo_url}
            tabs={isIAClubeHome ? IACLUBE_TABS : eventTabs}
            eventMode={!isIAClubeHome}
            onLogout={() => {
              localStorage.removeItem("loggedStudent")
              onLogout()
            }}
          />

          {onOpenFollow && activeTab === "inicio" && (
            <div style={followBarStyle}>
              <button
                type="button"
                style={followButtonStyle}
                onClick={() => {
                  dropStaleInternalEntry()
                  onOpenFollow()
                }}
              >
                Acompanhamento
              </button>
            </div>
          )}

          {activeTab === "inicio" && coursesError && renderLoadFailure(coursesError, retryHome)}
          {activeTab === "inicio" && !coursesError && progressWarning && renderLoadFailure(progressWarning, retryHome)}

          {!isIAClubeHome && activeTab === "inicio" && !coursesError && (
            <HomeEvento
              latestCourses={mergeCovers(latestCourses, publicCourses)}
              otherCourses={otherModules}
              progressData={progressData}
              // Frequência com falha vale como sem dado: não sobra a de um ambiente anterior.
              summary={buildEventSummary(safeCourses, progressData, attendanceError ? null : attendance)}
              loading={eventHomeLoading}
              othersLoading={coursesLoading || !publicLoaded || publicRetrying}
              othersError={eventModules.length === 0 ? publicError : null}
              showProgress={showProgress}
              itemName={event?.item_name}
              enrollingCode={enrollingCode}
              onOpenCourse={onOpenCourse}
              onOpenCourseDetail={openCourseDetail}
              onEnroll={handleEnroll}
              onRetryOthers={retryHome}
              onSeeAll={() => { setActiveTab("todos-cursos"); setPublicPage(1) }}
              emptyCatalog={publicLoaded && !publicError && eventModules.length === 0}
            />
          )}
          {isIAClubeHome && activeTab === "inicio" && !coursesError && (
            <HomeIAClube
              latestCourses={mergeCovers(latestCourses, publicCourses)}
              lastTrack={lastTrack}
              onOpenTrack={code => { setActiveTab("trilhas"); openTrack(code) }}
              otherCourses={otherCourses}
              progressData={progressData}
              summary={buildHomeSummary(safeCourses, progressData, studyTime)}
              loading={homeLoading}
              othersLoading={publicRetrying}
              // Com uma lista anterior em mãos, uma falha na recarga não a troca pelo aviso.
              othersError={publicCourses.length === 0 ? publicError : null}
              enrollingCode={enrollingCode}
              onOpenCourse={onOpenCourse}
              onOpenCourseDetail={openCourseDetail}
              onEnroll={handleEnroll}
              onRetryOthers={retryHome}
              emptyCatalog={publicLoaded && !publicError && publicCourses.length === 0}
              onSeeAllMine={() => enterJourney("cursos")}
              onSeeCourses={() => { setActiveTab("todos-cursos"); setPublicPage(1) }}
              isAdmin={isAdmin}
            />
          )}
          {journeyOpen && selectedStudent && (
            <Journey
              // A jornada busca uma vez por montagem: a chave nova a remonta.
              key={unenrollCount}
              API_URL={API_URL}
              studentCode={selectedStudent.student_code}
              waiting={coursesLoading}
              tab={journeyTab}
              onTabChange={changeJourneyTab}
              onOpenCourse={openCourseFromJourney}
              onOpenCourseDetail={openCourseDetail}
              onOpenTrack={openTrackFromJourney}
              renderPagination={renderPagination}
              isAdmin={isAdmin}
            />
          )}
          {!isIAClubeHome && activeTab === "meus-cursos" && (
            coursesError ? renderLoadFailure(coursesError, retryHome)
              // Sem a lista, "nenhum em andamento" e "nenhum concluído" ainda não se podem afirmar.
              : coursesLoading ? <p className="catalog-empty" role="status">Carregando {itemPluralLower}...</p>
              : renderMeusCursos()
          )}
          {activeTab === "todos-cursos" && renderTodosCursos()}
          {isIAClubeHome && activeTab === "trilhas" && !selectedTrackCode && renderTrilhas()}
          {isIAClubeHome && activeTab === "trilhas" && selectedTrackCode && selectedStudent && (
            <TrackDetail
              code={selectedTrackCode}
              API_URL={API_URL}
              onBack={closeTrack}
              onOpenTrack={openTrack}
              enrolledCourses={safeCourses}
              progressData={progressData}
              enrollingCode={enrollingCode}
              onEnroll={enrollCourse}
              onUnenroll={unenrollCourse}
              onOpenCourse={onOpenCourse}
              isAdmin={isAdmin}
            />
          )}
          {detailCourse && (
            <CourseDetailPopup
              API_URL={API_URL}
              course={detailCourse}
              isAdmin={isAdmin}
              enrolledCourses={safeCourses}
              progressData={progressData}
              enrollingCode={enrollingCode}
              onEnroll={enrollCourse}
              onUnenroll={unenrollCourse}
              onOpenCourse={openCourseFromDetail}
              onClose={() => setDetailCourse(null)}
            />
          )}
          {activeTab === "conta" && renderConta()}
        </div>
      </div>

      <Footer event={event} bottomSpace={showDock ? ADMIN_DOCK_SPACE + dockErrorSpace : 0} />

      {showDock && (
        <>
          {/* Com rodapé, o espaço do dock fica dentro dele, para a faixa chegar ao pé da página. */}
          {!shouldShowFooter(event) && (
            <div aria-hidden="true" style={{ height: ADMIN_DOCK_SPACE + dockErrorSpace, flex: "none" }} />
          )}
          {renderDock()}
        </>
      )}
    </div>
  )
}

export default Dashboard
