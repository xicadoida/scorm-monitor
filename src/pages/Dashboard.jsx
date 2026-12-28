import { useEffect, useMemo, useRef, useState } from 'react'
import TrackDetail from './TrackDetail'
import Journey from './Journey'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AdminDock from '../components/AdminDock'
import CourseDetailPopup from '../components/CourseDetailPopup'
import HomeIAClube from '../components/home/HomeIAClube'
import HomeEvento from '../components/home/HomeEvento'
import { HomeNotice } from '../components/home/HomeNotice'
import { CardOpenButton, CatalogCard } from '../components/catalog/CatalogCard'
import { CatalogTrackCard } from '../components/catalog/CatalogTrackCard'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { CatalogSearch } from '../components/catalog/CatalogSearch'
import { CatalogFilters } from '../components/catalog/CatalogFilters'
import { CatalogFilterSummary } from '../components/catalog/CatalogFilterSummary'
import { CatalogPagination } from '../components/catalog/CatalogPagination'
import { buildAdminDockEnvironments, buildSwitchErrorView } from '../utils/adminDock'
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
import { buildEventTabs, buildItemLabels, courseStatus, shouldShowFooter } from '../utils/homeEvent'
import { buildCourseCard, buildTrackCard, catalogEmptyMessage, paginate } from '../utils/catalogCards'
import { searchItems } from '../utils/search'
import {
  EMPTY_CATALOG_FILTERS,
  applyCatalogFilters,
  catalogFilterSummary,
  countByOption,
  initialCatalogFilters,
  preferencesBody,
  readPreferences
} from '../utils/catalogFilters'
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
  emptyStateText,
  accountCard,
  input,
  errorMessage,
  successMessage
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
  onOpenCourse,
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
  // Aba de onde a pessoa entrou na jornada: o Voltar a partir da primeira entrada leva a ela.
  const journeyOriginRef = useRef("inicio")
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
  const [progressData, setProgressData] = useState({})
  // Lista de cursos para a qual o progresso já chegou: enquanto diferir de `safeCourses`,
  // a home mostra cartões esqueleto.
  const [progressLoadedFor, setProgressLoadedFor] = useState(null)
  const [publicLoaded, setPublicLoaded] = useState(false)
  // Falha de GET /courses/public e a nova tentativa pedida na segunda seção das duas homes e na aba "Cursos".
  const [publicError, setPublicError] = useState(false)
  const [publicRetrying, setPublicRetrying] = useState(false)
  // true entre a troca de aba (ou nova tentativa) e a resposta: nesse meio a falha guardada é do pedido anterior.
  const [publicOutdated, setPublicOutdated] = useState(false)
  const [publicAttempt, setPublicAttempt] = useState(0)
  const [attendance, setAttendance] = useState(null)
  const [attendanceError, setAttendanceError] = useState("")
  const [search, setSearch] = useState("")

  const [publicCourses, setPublicCourses] = useState([])
  const [publicSearch, setPublicSearch] = useState("")
  const [publicPage, setPublicPage] = useState(1)
  // Filtros D4 da aba "Cursos" (cada tela tem os seus) e as opções de Área/Perfil de GET /catalog/filters.
  // `publicChoice` é o que o aluno marcou nos menus; null = ainda não mexeu, e vale o filtro inicial.
  const [publicChoice, setPublicChoice] = useState(null)
  const [filterOptions, setFilterOptions] = useState({ areas: [], profiles: [] })
  const [enrollingCode, setEnrollingCode] = useState(null)
  // Curso com o pop-up de detalhes aberto, como o cartão clicado o conhece; null = fechado.
  const [detailCourse, setDetailCourse] = useState(null)

  // Área e perfil preferidos (só IAClube). `preferences` é o que está gravado na conta, ou null enquanto
  // não se sabe; `preferenceDraft` é o que foi mexido nos menus e ainda não foi salvo.
  const [preferences, setPreferences] = useState(null)
  const [preferenceDraft, setPreferenceDraft] = useState(null)
  const [preferenceLoadError, setPreferenceLoadError] = useState(false)
  const [preferenceMessage, setPreferenceMessage] = useState(null)
  const [savingPreference, setSavingPreference] = useState(false)

  // Aba "Trilhas" (só IAClube). `tracksStatus`: "loading" até a primeira resposta, depois "loaded" ou "error".
  const [tracks, setTracks] = useState([])
  const [tracksStatus, setTracksStatus] = useState("loading")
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
  const hasPreference = isIAClubeHome && Boolean(preferences?.area || preferences?.profile)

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
    window.history.pushState(journeyEntryState(tab, depth), "")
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
    window.history[onTrack ? "replaceState" : "pushState"](journeyEntryState(tab, 1), "")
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

  // Lista de cursos para a qual o progresso já foi pedido, para trocar de aba não repetir o laço.
  const progressRequestedForRef = useRef(null)
  useEffect(() => {
    // A "Minha jornada" recebe o progresso na própria resposta: o laço curso a curso espera outra aba.
    if (!selectedStudent || journeyOpen || progressRequestedForRef.current === safeCourses) return
    progressRequestedForRef.current = safeCourses

    async function loadProgress() {
      const results = {}

      try {
        for (const course of safeCourses) {
          const response = await fetch(
            `${API_URL}/progress/${encodeURIComponent(selectedStudent.student_code)}/${encodeURIComponent(course.course_code)}`
          )

          const data = await response.json()
          results[course.course_code] = data
        }
      } catch {
        // Falha de rede: segue com o que chegou, para a home não ficar em esqueleto para sempre.
      }

      setProgressData(results)
      setProgressLoadedFor(safeCourses)
    }

    loadProgress()
  }, [safeCourses, selectedStudent, API_URL, journeyOpen])

  useEffect(() => {
    async function loadAttendance() {
      // A carteira de frequência é exclusiva dos ambientes de evento.
      // Contas da plataforma padrão não devem vê-la nem consultar seus dados.
      if (!selectedStudent || !event?.id) {
        setAttendance(null)
        setAttendanceError("")
        return
      }

      setAttendanceError("")
      try {
        const response = await fetch(
          `${API_URL}/attendance/students/${selectedStudent.student_code}`
        )
        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Não foi possível carregar a frequência.")
        }

        setAttendance(data)
      } catch (error) {
        setAttendanceError(error.message)
      }
    }

    loadAttendance()
  }, [selectedStudent, event?.id, API_URL])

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
  }, [canSwitch, API_URL])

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

      try {
        const response = await fetch(
          `${API_URL}/courses/public?email=${encodeURIComponent(selectedStudent.email)}`
        )

        if (!response.ok) throw new Error("Resposta inválida de /courses/public.")

        const data = await response.json()
        setPublicCourses(data.courses || [])
        setPublicError(false)
      } catch {
        // A home não espera para sempre: a segunda seção mostra o aviso com "Tentar de novo".
        setPublicError(true)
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
  }, [activeTab, isIAClubeHome, hasPreference, selectedStudent, API_URL])

  // Preferência gravada: lida uma vez ao abrir o dashboard e relida a cada abertura da aba "Conta". Uma
  // falha não apaga a que já se conhecia; na primeira leitura, o catálogo só abre sem filtro marcado.
  const accountOpen = activeTab === "conta"
  const preferenceOwnerRef = useRef(null)
  // Número do pedido que ainda vale: resposta de um anterior (ou de antes de uma gravação) é descartada.
  // Não há cancelamento na limpeza do efeito, para a leitura inicial sobreviver a uma troca de aba.
  const preferenceRequestRef = useRef(0)
  useEffect(() => {
    if (!isIAClubeHome || !selectedStudent) return
    if (!accountOpen && preferenceOwnerRef.current === selectedStudent) return
    preferenceOwnerRef.current = selectedStudent
    const request = ++preferenceRequestRef.current

    async function loadPreferences() {
      let saved = null
      try {
        const response = await fetch(
          `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/preferences`
        )
        if (response.ok) saved = readPreferences(await response.json())
      } catch {
        // Sem resposta: cai no aviso de falha abaixo.
      }
      if (request !== preferenceRequestRef.current) return
      if (saved) setPreferences(saved)
      setPreferenceLoadError(!saved)
    }

    loadPreferences()
  }, [accountOpen, isIAClubeHome, selectedStudent, API_URL])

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
      try {
        const response = await fetch(`${API_URL}/tracks`)
        if (!response.ok) throw new Error("Resposta inválida de /tracks.")

        const data = await response.json()
        if (cancelled) return
        setTracks(Array.isArray(data.tracks) ? data.tracks : [])
        setTracksStatus("loaded")
      } catch {
        if (!cancelled) setTracksStatus("error")
      }
    }

    loadTracks()
    return () => { cancelled = true }
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL])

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
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL])

  // Fica fora de `homeLoading`: a home não espera nem quebra por causa das horas de estudo.
  useEffect(() => {
    if (!isIAClubeHome || activeTab !== "inicio" || !selectedStudent) return undefined
    let cancelled = false

    async function loadStudyTime() {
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
  }, [activeTab, isIAClubeHome, selectedStudent, API_URL])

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
          `${API_URL}/progress/${encodeURIComponent(selectedStudent.student_code)}/${encodeURIComponent(detailCode)}`
        )
        const data = await response.json()
        if (!cancelled) setProgressData(current => ({ ...current, [detailCode]: data }))
      } catch {
        // Sem o dado, o pop-up mostra "Não iniciado".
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
  // Depois de uma troca de ambiente a lista anterior fica em memória até a nova chegar: na home de
  // evento só entram os módulos do próprio evento.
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

  // Inscreve e recarrega os cursos do aluno. Devolve "" ou a mensagem de erro, para quem chama mostrar.
  // `enrollingCode` só é solto depois da recarga, para o botão não voltar a ficar clicável antes dela.
  async function enrollCourse(course) {
    const failure = "Não foi possível se inscrever nesse curso."
    setEnrollingCode(course.course_code)

    try {
      const response = await fetch(
        `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/enroll/${encodeURIComponent(course.course_code)}`,
        { method: "POST" }
      )

      const data = await response.json()
      if (!data.success) return data.message || failure

      await reloadCourses()
      return ""
    } catch {
      return failure
    } finally {
      setEnrollingCode(null)
    }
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

    const response = await fetch(`${API_URL}/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_code: selectedStudent.student_code,
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword
      })
    })

    const data = await response.json()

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

    const response = await fetch(
      `${API_URL}/students/${selectedStudent.student_code}/delete-account`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword })
      }
    )

    const data = await response.json()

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
    if (publicCourses.length === 0) {
      if (!publicLoaded || (publicError && publicOutdated)) {
        return <p className="catalog-empty" role="status">Carregando {itemPluralLower}...</p>
      }
      if (publicError) return <HomeNotice state="error" isEvent={!isIAClubeHome} onRetry={retryPublicCourses} />
    }

    const filtersActive = Boolean(publicFilters.area || publicFilters.profile)
    const emptyMessage = catalogEmptyMessage(visiblePublicCourses.length, publicSearch, itemSingularLower, filtersActive)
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
    else if (tracksStatus === "error") emptyMessage = "Não foi possível carregar as trilhas."
    else if (visibleTracks.length === 0) {
      const searching = trackSearch.trim() || trackFilters.area || trackFilters.profile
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

        {emptyMessage ? (
          <p className="catalog-empty" role={tracksStatus === "error" ? "alert" : undefined}>{emptyMessage}</p>
        ) : (
          <CatalogGrid label="Trilhas">
            {trackPagination.items.map(renderTrackCard)}
          </CatalogGrid>
        )}

        {!emptyMessage && renderPagination(trackPagination.page, trackPagination.totalPages, setTrackPage)}
      </>
    )
  }

  // Grava a escolha na conta. Em qualquer falha, a preferência conhecida continua a mesma.
  async function savePreference(choice) {
    // Sem a preferência lida não se grava: os menus vazios apagariam uma escolha que não apareceu.
    if (!preferences || savingPreference) return
    const body = preferencesBody(choice)
    let failure = "Não foi possível salvar. Confira a conexão e tente de novo."
    setSavingPreference(true)
    setPreferenceMessage(null)

    try {
      const response = await fetch(
        `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/preferences`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }
      )
      const data = await response.json()
      const saved = response.ok ? readPreferences(data) : null

      if (saved) {
        preferenceRequestRef.current += 1
        setPreferences(saved)
        setPreferenceDraft(null)
        setPreferenceLoadError(false)
        setPreferenceMessage({ ok: true, text: body.area || body.profile ? "Preferência salva." : "Preferência apagada." })
        failure = null
      } else if (response.status === 422 && typeof data.detail === "string") {
        // Recusa da API, já escrita para o aluno.
        failure = data.detail
      }
    } catch {
      // Falha de rede ou resposta ilegível: vale a mensagem padrão.
    }

    if (failure) setPreferenceMessage({ ok: false, text: failure })
    setSavingPreference(false)
  }

  // Seção "Área e perfil preferidos" da aba "Conta", com os mesmos menus do catálogo.
  function renderPreferences() {
    const shown = preferenceDraft ?? preferences ?? EMPTY_CATALOG_FILTERS
    const unavailable = !preferences || savingPreference
    const savedParts = [
      preferences?.area && `Área: ${preferences.area}`,
      preferences?.profile && `Perfil: ${preferences.profile}`
    ].filter(Boolean)
    const buttonStyle = { ...buttonOutline, fontSize: "15px", opacity: unavailable ? 0.6 : 1 }

    let summary = null
    if (savedParts.length > 0) summary = `Na sua conta · ${savedParts.join(" · ")}`
    else if (preferences) summary = "Sem preferência: você vê tudo."
    else if (!preferenceLoadError) summary = "Carregando sua preferência..."

    return (
      <section aria-labelledby="account-preferences-title">
        <p id="account-preferences-title" style={sectionTitle}>Área e perfil preferidos</p>

        <div className="account-preferences" style={accountCard}>
          {summary && <p className="account-preferences-text" role="status">{summary}</p>}
          {preferenceLoadError && (
            <p className="account-preferences-text" role="alert" style={{ color: errorMessage.color }}>
              Não foi possível carregar sua preferência. Abra a Conta de novo para tentar outra vez.
            </p>
          )}

          <div className="catalog-tools">
            <CatalogFilters
              options={filterOptions}
              value={shown}
              clearable={false}
              onChange={next => { setPreferenceDraft(next); setPreferenceMessage(null) }}
            />
          </div>

          {preferenceMessage && (
            <p
              className="account-preferences-text"
              role={preferenceMessage.ok ? "status" : "alert"}
              style={{ color: preferenceMessage.ok ? successMessage.color : errorMessage.color }}
            >
              {preferenceMessage.text}
            </p>
          )}

          {/* `aria-disabled`, e não `disabled`: o foco do teclado fica no botão durante a gravação. */}
          <div className="account-preferences-actions">
            <button type="button" style={buttonStyle} aria-disabled={unavailable} onClick={() => savePreference(shown)}>
              Salvar
            </button>
            <button type="button" style={buttonStyle} aria-disabled={unavailable} onClick={() => savePreference(EMPTY_CATALOG_FILTERS)}>
              Limpar
            </button>
          </div>
        </div>
      </section>
    )
  }

  function renderConta() {
    const attendanceStatuses = {
      presente: { symbol: "Presença aula", color: "#63bf7f", background: "#EAF7EE" },
      atividade_substitutiva: { symbol: "Atividade", color: "#497c7e", background: "#E8F0F0" },
      justificada: { symbol: "!", color: "#D88400", background: "#FFF5DF" },
      falta: { symbol: "×", color: "#E34B4B", background: "#FDEBEB" },
      a_realizar: { symbol: "Não aferida", color: "#9AA8BA", background: "#FFFFFF" }
    }
    const formatAttendanceDate = value => {
      if (!value) return "—"
      const [year, month, day] = value.split("-")
      return year && month && day ? `${day}/${month}` : value
    }

    return (
      <>
        <p style={sectionTitle}>Conta</p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "32px", alignItems: "start" }}>
        <div>

        <div style={accountCard}>
          <p style={{ margin: 0, fontWeight: "bold", fontSize: "16px" }}>
            {selectedStudent?.name}
          </p>
          <p style={{ margin: "4px 0 0 0", color: "rgba(255,255,255,0.9)", fontSize: "14px" }}>
            {selectedStudent?.email}
          </p>
        </div>

        {isIAClubeHome && renderPreferences()}

        <p style={sectionTitle}>Alterar senha</p>

        <form
          onSubmit={handleChangePassword}
          style={{ ...accountCard, display: "flex", flexDirection: "column" }}
        >
          <input
            type="password"
            placeholder="Senha atual"
            value={passwordForm.currentPassword}
            onChange={e =>
              setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
            }
            style={input}
          />

          <input
            type="password"
            placeholder="Nova senha"
            value={passwordForm.newPassword}
            onChange={e =>
              setPasswordForm({ ...passwordForm, newPassword: e.target.value })
            }
            style={input}
          />

          <input
            type="password"
            placeholder="Confirmar nova senha"
            value={passwordForm.confirmPassword}
            onChange={e =>
              setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
            }
            style={{ ...input, marginBottom: "24px" }}
          />

          {(passwordError || passwordSuccess) && (
            <div style={{ marginTop: "-12px", marginBottom: "16px" }}>
              {passwordError && <p style={{ ...errorMessage, margin: 0 }}>{passwordError}</p>}
              {passwordSuccess && <p style={{ ...successMessage, margin: 0 }}>{passwordSuccess}</p>}
            </div>
          )}

          <button type="submit" style={{ ...buttonOutline, alignSelf: "flex-start" }}>
            Trocar senha
          </button>
        </form>

        <p style={{ ...sectionTitle, color: "#FF6B6B" }}>Excluir conta</p>

        <form
          onSubmit={handleDeleteAccount}
          style={{
            ...accountCard,
            display: "flex",
            flexDirection: "column",
            border: "1px solid rgba(255,107,107,0.4)"
          }}
        >
          <p style={{ margin: "0 0 12px 0", color: "rgba(255,255,255,0.9)", fontSize: "13px" }}>
            Isso remove sua conta e seu acesso a todos os {itemPluralLower} de
            forma permanente. Não tem como desfazer.
          </p>

          <input
            type="password"
            placeholder="Digite sua senha pra confirmar"
            value={deletePassword}
            onChange={e => setDeletePassword(e.target.value)}
            style={{ ...input, marginBottom: "8px" }}
          />

          {deleteError && <p style={{ ...errorMessage, marginBottom: "8px" }}>{deleteError}</p>}

          <button
            type="submit"
            disabled={deleting}
            style={{
              alignSelf: "flex-start",
              padding: "12px 26px",
              borderRadius: "999px",
              border: "1.5px solid #FF6B6B",
              background: "transparent",
              color: "#FF6B6B",
              fontWeight: "bold",
              fontSize: "14px",
              cursor: deleting ? "default" : "pointer",
              opacity: deleting ? 0.6 : 1
            }}
          >
            {deleting ? "Excluindo..." : "Excluir minha conta"}
          </button>
        </form>
        </div>

        {event && <section style={{ background: "#FFFFFF", border: "1px solid #D9DEE7", borderRadius: "16px", overflow: "hidden", color: "#16465A", minWidth: 0 }}>
          <div style={{ padding: "22px 28px 18px", borderBottom: "1px solid #E8ECF1" }}>
            <p style={{ margin: 0, fontSize: "12px", letterSpacing: "1.6px", color: "#22B95E", fontWeight: "bold" }}>CARTEIRA DE FREQUÊNCIA</p>
            <h2 style={{ margin: "6px 0 4px", fontSize: "26px", lineHeight: 1.1 }}>{attendance?.student?.name || selectedStudent?.name}</h2>
            <p style={{ margin: 0, color: "#718096", fontSize: "13px" }}>{attendance?.student?.email || selectedStudent?.email}</p>
          </div>

          {attendanceError ? <p style={{ padding: "24px 28px", color: "#E34B4B", margin: 0 }}>{attendanceError}</p> : !attendance ? <p style={{ padding: "24px 28px", color: "#718096", margin: 0 }}>Carregando frequência...</p> : <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(70px, 1fr))", gap: "14px", padding: "20px 28px", borderBottom: "1px solid #E8ECF1" }}>
              {[[`${attendance.stats.frequencia ?? "—"}${attendance.stats.frequencia != null ? "%" : ""}`, "Frequência"], [attendance.stats.presencas, "Presenças"], [attendance.stats.a_realizar, "A realizar"]].map(([value, label]) => <div key={label}><strong style={{ fontSize: "25px" }}>{value}</strong><span style={{ display: "block", marginTop: "4px", color: "#718096", textTransform: "uppercase", fontSize: "10px", letterSpacing: "1px" }}>{label}</span></div>)}
            </div>
            <div style={{ padding: "14px 28px 22px" }}>
              <div aria-label="Legenda da frequência" style={{ display: "flex", gap: "12px", flexWrap: "wrap", margin: "0 0 10px", fontSize: "11px", color: "#526579" }}>
                {[['#63bf7f', 'Presença aula síncrona'], ['#497c7e', 'Atividade substitutiva'], ['#9aa8ba', 'Presença não aferida']].map(([color, label]) => <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}><i style={{ width: "9px", height: "9px", background: color, borderRadius: "50%", display: "inline-block" }} />{label}</span>)}
              </div>
              {attendance.modules.length === 0 ? <p style={{ color: "#718096", margin: "8px 0" }}>Nenhuma chamada disponível ainda.</p> : attendance.modules.map((module, index) => <div key={module.id} style={{ display: "grid", gridTemplateColumns: "92px minmax(0, 1fr) 48px", gap: "14px", alignItems: "center", padding: "12px 0" }}>
                <div><strong style={{ fontSize: "14px" }}>{module.name || `M${index + 1}`}</strong></div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>{module.parts.map(part => { const partStatus = attendanceStatuses[part.status] || attendanceStatuses.a_realizar; return <div key={part.id} title={part.label} style={{ width: "94px", minHeight: "46px", borderRadius: "8px", border: `1px solid ${partStatus.color}`, background: partStatus.background, color: partStatus.color, textAlign: "center", padding: "5px 3px 0", boxSizing: "border-box" }}><strong style={{ display: "block", lineHeight: 1, fontSize: "10px" }}>{partStatus.symbol}</strong><span style={{ fontSize: "10px" }}>{formatAttendanceDate(part.date)}</span></div> })}</div>
                <strong style={{ color: module.percent == null ? "#718096" : module.percent >= 75 ? "#22B95E" : "#E34B4B", textAlign: "right", fontSize: "12px" }}>{module.percent == null ? "—" : `${module.percent}%`}</strong>
              </div>)}
            </div>
          </>}
        </section>}
        </div>
      </>
    )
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

          {!isIAClubeHome && activeTab === "inicio" && (
            <HomeEvento
              latestCourses={mergeCovers(latestCourses, publicCourses)}
              otherCourses={otherModules}
              progressData={progressData}
              // Frequência com falha vale como sem dado: não sobra a de um ambiente anterior.
              summary={buildEventSummary(safeCourses, progressData, attendanceError ? null : attendance)}
              loading={eventHomeLoading}
              othersLoading={coursesLoading || !publicLoaded || publicRetrying}
              othersError={publicError && eventModules.length === 0}
              showProgress={showProgress}
              itemName={event?.item_name}
              enrollingCode={enrollingCode}
              onOpenCourse={onOpenCourse}
              onOpenCourseDetail={openCourseDetail}
              onEnroll={handleEnroll}
              onRetryOthers={retryPublicCourses}
              onSeeAll={() => { setActiveTab("todos-cursos"); setPublicPage(1) }}
            />
          )}
          {isIAClubeHome && activeTab === "inicio" && (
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
              othersError={publicError && publicCourses.length === 0}
              enrollingCode={enrollingCode}
              onOpenCourse={onOpenCourse}
              onOpenCourseDetail={openCourseDetail}
              onEnroll={handleEnroll}
              onRetryOthers={retryPublicCourses}
              onSeeAllMine={() => enterJourney("cursos")}
              onSeeCourses={() => { setActiveTab("todos-cursos"); setPublicPage(1) }}
              isAdmin={isAdmin}
            />
          )}
          {journeyOpen && selectedStudent && (
            <Journey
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
          {!isIAClubeHome && activeTab === "meus-cursos" && renderMeusCursos()}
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
