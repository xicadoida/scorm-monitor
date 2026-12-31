import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Scorm12API, Scorm2004API } from 'scorm-again'
import Dashboard from './pages/Dashboard'
import ReportPage from './pages/ReportPage'
import LoginPage from './pages/LoginPage'
import AdminPage from './pages/AdminPage'
import RolePage from './pages/RolePage'
import RegisterPage from './pages/RegisterPage'
import EnvironmentChooser from './pages/EnvironmentChooser'
import { connectScormBridge, resolveScormLaunch, resolveProtectedLaunch, gatewayFrameSource } from './utils/scormIsolation'
import { requestEventSwitch, applyEventSession, withFreshEvent } from './utils/switchEvent'
import PlayerHeader from './components/PlayerHeader'
import ErrorScreen from './components/ErrorScreen'
import OfflineBanner from './components/OfflineBanner'
import { HomeNotice } from './components/home/HomeNotice'
import { ERROR_TEXTS, describeFailure, describeResponse } from './utils/serverErrors'
import { buildPlayerNavItems } from './utils/playerNav'
import { decideHistoryOnPage, decidePopstate, shouldForgetTrack } from './utils/appHistory'
import { canOfferChooser, environmentPath, fetchEnvironments, shouldShowChooser } from './utils/environmentChooser'
import { otherEnvironments } from './utils/environmentSwitcher'
import { startHeartbeat, watchActivity } from './utils/heartbeat'
import { followAccess, panelAccess } from './utils/roles'
import { HOME_TIMEOUT_MS } from './utils/homeRequests'
import { pageBackground } from './styles/theme'

function getVerificationTokenFromLocation() {
  const fragment = window.location.hash.replace(/^#/, "")
  return new URLSearchParams(fragment).get("verify_token")
}

function App({ scormPlayerOrigin = import.meta.env.VITE_SCORM_PLAYER_ORIGIN || '', scormGatewayOrigin = import.meta.env.VITE_SCORM_GATEWAY_ORIGIN || '' } = {}) {
  // "starting" até `initializeApp` decidir a tela: antes disso não se sabe a conta nem o ambiente.
  const [currentPage, setCurrentPage] = useState("starting")
  // Aba que o dashboard abre ao ser montado (o cabeçalho do player escolhe uma). Volta a
  // "inicio" assim que a página muda para qualquer coisa que não seja o dashboard.
  const [dashboardTab, setDashboardTab] = useState("inicio")
  const [lastPage, setLastPage] = useState(currentPage)
  if (lastPage !== currentPage) {
    setLastPage(currentPage)
    if (currentPage !== "dashboard") setDashboardTab("inicio")
  }
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedStudent, setSelectedStudent] = useState(null)
  // Conta cuja lista de cursos já respondeu (com sucesso ou falha). Enquanto for outra, a lista em
  // `courses` está vazia ou é da conta anterior, e o dashboard não pode afirmar nada sobre ela.
  const [coursesLoadedFor, setCoursesLoadedFor] = useState(null)
  // Falha da última carga da lista (`{ student, failure }`, ou null). Guarda a conta para a falha de
  // uma não aparecer na outra. "Tentar de novo" muda a tentativa e refaz a carga.
  const [coursesFailure, setCoursesFailure] = useState(null)
  const [coursesAttempt, setCoursesAttempt] = useState(0)
  // Número do pedido mais recente da lista: resposta de um pedido anterior não é guardada.
  const coursesRequestRef = useRef(0)

  const iframeRef = useRef(null)
  const progressRequestRef = useRef(Promise.resolve())
  const progressGenerationRef = useRef(0)
  const [playerError, setPlayerError] = useState('')
  const [protectedLaunch, setProtectedLaunch] = useState(null)
  const savedProgressRef = useRef({
    suspend_data: "",
    lesson_location: ""
  })

  const studentId = selectedStudent?.student_code || ""
  const courseId = selectedCourse?.course_code || ""
  
  const [, setTrackingData] = useState({
    status: "-",
    completed: false,
    sessionTime: "-",
    completedAt: "-",
    sessionsCount: 0
  })

  // Encerra a sessão aberta no player (último batimento e finish). O logout chama antes de sair,
  // porque a limpeza do efeito do player só roda quando o token já foi apagado.
  const endStudyRef = useRef(() => Promise.resolve())
  // Parado há tempo demais: a contagem parou e o aviso "Você ainda está aí?" está na tela.
  const [idle, setIdle] = useState(false)
  const [loggedStudent, setLoggedStudent] = useState(null)
  const [landingEvent, setLandingEvent] = useState(null)
  // Falha que impediu abrir o link de evento; "Tentar de novo" muda a tentativa e reinicia o app.
  const [startupFailure, setStartupFailure] = useState(null)
  const [startupAttempt, setStartupAttempt] = useState(0)
  const [pendingCourseCode, setPendingCourseCode] = useState(() => new URLSearchParams(window.location.search).get("curso"))
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(window.location.search).get("reset_token"))
  // O token de confirmação fica no fragmento para não ser enviado em logs de
  // servidor, Referer ou requisições de recursos estáticos.
  const [verificationToken, setVerificationToken] = useState(getVerificationTokenFromLocation)
  const [loginNotice, setLoginNotice] = useState("")
  // Há conta aberta nesta aba: só então um 401 significa "sessão expirada". Senha errada no login,
  // com um token velho ainda guardado, dispara o mesmo evento; "Sair" também pode disparar.
  const signedInRef = useRef(false)
  useEffect(() => { signedInRef.current = Boolean(loggedStudent) }, [loggedStudent])
  // Lista pública de ambientes: alimenta a tela de escolha e a bolinha de troca do login.
  // Fica nula enquanto não houver nenhum item (falha de rede ou lista vazia: sem bolinha).
  const [chooserEnvironments, setChooserEnvironments] = useState(null)
  // A lista é buscada uma vez por carregamento; falhar não deve gerar nova tentativa a cada tela.
  const environmentsRequestedRef = useRef(false)
  const isAdmin = Boolean(loggedStudent?.is_admin)
  // Só para o painel; o que o aluno vê como administrador segue `isAdmin`.
  const panel = panelAccess(loggedStudent)
  // Página Acompanhamento, do professor e da empresa; independe do painel.
  const follow = followAccess(loggedStudent)
  const API_URL =
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"

  const scormLaunch = useMemo(() => {
    if (!selectedCourse) return null
    try {
      if (scormGatewayOrigin) {
        gatewayFrameSource(scormGatewayOrigin, window.location.href, API_URL)
        return { mode: 'gateway', src: 'about:blank' }
      }
      return resolveScormLaunch({
        scormPath: selectedCourse.scorm_path,
        appUrl: window.location.href,
        apiUrl: API_URL,
        playerOrigin: scormPlayerOrigin,
      })
    } catch (error) {
      return { mode: 'blocked', error: error.message }
    }
  }, [selectedCourse, API_URL, scormPlayerOrigin, scormGatewayOrigin])


  // Mesma saída para o dashboard e para o cabeçalho do player.
  async function logout() {
    signedInRef.current = false
    try {
      await endStudyRef.current()
      await fetch(`${API_URL}/auth/logout`, { method: "POST" })
    } catch {
      // Mesmo sem rede, nao manter uma sessao local que a pessoa pediu para encerrar.
    } finally {
      localStorage.removeItem("loggedStudent")
      localStorage.removeItem("accessToken")
      setLoggedStudent(null)
      setSelectedStudent(null)
      setCurrentPage("login")
    }
  }

  // Cores do evento (variáveis CSS) para o dashboard e para o cabeçalho do player.
  function buildEventThemeVars(event) {
    if (!event) return {}
    return {
      ...(event.color_primary && { "--lms-navy": event.color_primary }),
      ...(event.color_secondary && { "--lms-orange": event.color_secondary })
    }
  }

  // keepalive: o pedido precisa chegar mesmo com a aba fechando. O Authorization vem de main.jsx.
  async function finishBackendSession(id) {
    if (!id) return

    await fetch(`${API_URL}/sessions/${id}/finish`, {
      method: "POST",
      keepalive: true
    })
  }

  // Avisa que o curso segue aberto; o servidor calcula o trecho desde o aviso anterior.
  // `resume` marca a volta de uma pausa: o servidor não soma o trecho parado.
  async function sendHeartbeat(id, resume) {
    const response = await fetch(`${API_URL}/sessions/${id}/heartbeat${resume ? '?resume=true' : ''}`, {
      method: "POST",
      keepalive: true
    })
    // A recusa também é falha: a retomada que o servidor não gravou precisa ir de novo.
    if (!response.ok) throw new Error('Batimento recusado.')
  }

  async function loadStudentProgress(student, course, isCurrent) {
    if (!student || !course) return

    const response = await fetch(
      `${API_URL}/progress/${encodeURIComponent(student)}/${encodeURIComponent(course)}`
    )

    if (!response.ok) throw new Error('Não foi possível recuperar o progresso deste curso.')

    const data = await response.json()

    const snapshot = {
      suspend_data: data.suspend_data || "",
      lesson_location: data.lesson_location || ""
    }

    // Uma resposta de outro curso/abertura não pode substituir a retomada atual.
    if (!isCurrent()) return snapshot
    savedProgressRef.current = snapshot

    setTrackingData(prev => ({
      ...prev,
      status: data.last_status,
      completed: data.completed,
      sessionTime: data.total_session_time || "-",
      completedAt: data.completed
        ? "Já concluído anteriormente"
        : "-",
      sessionsCount: data.sessions_count || 0
    }))
    return snapshot
  }
  
  function saveCompletion(status) {
    const record = {
      studentId,
      courseId,
      status,
      completed: true,
      completedAt: new Date().toLocaleString()
    }

    localStorage.setItem(
      `completion_${studentId}_${courseId}`,
      JSON.stringify(record)
    )
  }
  async function startBackendSession() {
    const response = await fetch(`${API_URL}/sessions/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        student_id: studentId,
        course_id: courseId
      })
    })

    if (!response.ok) throw new Error('Não foi possível iniciar a sessão do curso.')
    const data = await response.json()
    if (!Number.isInteger(data.session_id) || data.session_id < 1) throw new Error('Sessão SCORM inválida.')
    return data.session_id
  }

  async function updateBackendSession(id, payload, grantId) {
    if (!id) return

    const response = await fetch(`${API_URL}/sessions/${id}/update`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(grantId ? { 'X-Scorm-Grant': grantId } : {}),
      },
      body: JSON.stringify(payload)
    })
    if (!response.ok) throw new Error('Não foi possível gravar o progresso.')
  }
  
  useEffect(() => {
    async function initializeApp() {
      const pathSegments = window.location.pathname.split("/").filter(Boolean)
      const pathSegment = pathSegments[0]
      const resetTokenFromUrl = new URLSearchParams(window.location.search).get("reset_token")
      const verificationTokenFromUrl = getVerificationTokenFromLocation()

      if (pathSegment) {
        let response
        try {
          response = await fetch(`${API_URL}/events/slug/${encodeURIComponent(pathSegment)}`,
            { signal: AbortSignal.timeout(HOME_TIMEOUT_MS) })
        } catch (error) {
          setStartupFailure(describeFailure({ error }))
          return
        }
        if (response.status >= 500) {
          setStartupFailure(await describeResponse(response))
          return
        }
        try {
          const data = await response.json()
          if (data.success) {
            setLandingEvent(data.event)
            // Formato de evento: /arctel/CODIGO-DO-CURSO
            if (pathSegments[1]) setPendingCourseCode(decodeURIComponent(pathSegments[1]))
            if (resetTokenFromUrl || verificationTokenFromUrl) {
              setCurrentPage("login")
              return
            }
            const saved = localStorage.getItem("loggedStudent")
            const accessToken = localStorage.getItem("accessToken")
            if (saved && accessToken) {
              const student = JSON.parse(saved)
              if (student.event?.id === data.event.id) {
                setLoggedStudent(student)
                setSelectedStudent(student)
                setCurrentPage("dashboard")
                return
              }
            }
            setCurrentPage("login")
            return
          }
        } catch (error) {
          if (error?.name === 'TimeoutError') {
            setStartupFailure(describeFailure({ error }))
            return
          }
          // Resposta ilegível sem falha de rede nem 5xx: segue para a tela padrão.
        }
      }

      // Um link de recupera\u00e7\u00e3o precisa abrir a tela de senha mesmo se este
      // navegador ainda tiver uma sess\u00e3o salva de outra pessoa.
      if (resetTokenFromUrl || verificationTokenFromUrl) {
        setCurrentPage("login")
        return
      }

      // Formato pÃºblico: https://lms.iaclube.help/CODIGO-DO-CURSO.
      // O formato antigo ?curso=CODIGO continua funcionando.
      if (pathSegments.length === 1 && pathSegment) {
        setPendingCourseCode(decodeURIComponent(pathSegment))
      }

      const saved = localStorage.getItem("loggedStudent")
      const accessToken = localStorage.getItem("accessToken")

      if (saved && accessToken) {
        const student = JSON.parse(saved)
        // Contas de evento não podem continuar autenticadas na área padrão.
        // O administrador é exceção: ele troca de ambiente sem novo login, então
        // a sessão dele sobrevive e o endereço passa a acompanhar o ambiente.
        if (student.event && !student.is_admin) {
          localStorage.removeItem("loggedStudent")
          localStorage.removeItem("accessToken")
          setCurrentPage("login")
          return
        }
        if (student.event?.slug && pathSegments.length === 0) {
          window.history.replaceState({}, "", `/${encodeURIComponent(student.event.slug)}`)
        }
        setLoggedStudent(student)
        setSelectedStudent(student)
        setCurrentPage("dashboard")
      } else {
        localStorage.removeItem("loggedStudent")
        localStorage.removeItem("accessToken")

        // Só na raiz, sem sessão, sem token de e-mail e sem curso no endereço:
        // a primeira tela passa a ser a escolha de ambiente. Falha ou lista sem
        // evento não bloqueia: o login abre como sempre.
        const chooserContext = {
          pathname: window.location.pathname,
          hasSession: false,
          resetToken: resetTokenFromUrl,
          verificationToken: verificationTokenFromUrl,
          courseCode: new URLSearchParams(window.location.search).get("curso"),
        }
        if (canOfferChooser(chooserContext)) {
          setCurrentPage("chooser-loading")
          environmentsRequestedRef.current = true
          const environments = await fetchEnvironments({ fetchFn: window.fetch.bind(window), apiUrl: API_URL })
          if (environments.length > 0) setChooserEnvironments(environments)
          if (shouldShowChooser(chooserContext, environments)) {
            setCurrentPage("chooser")
            return
          }
        }
        setCurrentPage("login")
      }
    }

    initializeApp()
  }, [startupAttempt])

  // O login (IAClube ou evento) precisa da lista de ambientes para a bolinha de troca. Se a
  // tela ainda não a tem, busca em segundo plano; qualquer falha deixa o login como está.
  useEffect(() => {
    if (currentPage !== "login" || environmentsRequestedRef.current) return
    environmentsRequestedRef.current = true
    fetchEnvironments({ fetchFn: window.fetch.bind(window), apiUrl: API_URL }).then(environments => {
      if (environments.length > 0) setChooserEnvironments(environments)
    })
  }, [currentPage, API_URL])

  // Links de confirma\u00e7\u00e3o usam o fragmento para que o token n\u00e3o seja enviado
  // ao servidor. Quando o link \u00e9 aberto na mesma aba do LMS, a navega\u00e7\u00e3o
  // ocorre apenas como hashchange e o componente n\u00e3o \u00e9 remontado.
  useEffect(() => {
    const showEmailVerification = () => {
      const token = getVerificationTokenFromLocation()
      if (!token) return

      setVerificationToken(token)
      setCurrentPage("login")
    }

    window.addEventListener("hashchange", showEmailVerification)
    return () => window.removeEventListener("hashchange", showEmailVerification)
  }, [])

  useEffect(() => {
    const returnToLogin = () => {
      // Vários pedidos podem voltar 401 juntos: só o primeiro escreve o aviso.
      if (signedInRef.current) setLoginNotice(ERROR_TEXTS[401].message)
      signedInRef.current = false
      setCourses([])
      setSelectedCourse(null)
      setLoggedStudent(null)
      setSelectedStudent(null)
      setCurrentPage("login")
    }
    window.addEventListener("lms-session-expired", returnToLogin)
    return () => window.removeEventListener("lms-session-expired", returnToLogin)
  }, [])


  useEffect(() => {
    const generation = ++progressGenerationRef.current
    let cancelled = false
    if (selectedCourse && currentPage === 'player') {
      savedProgressRef.current = { suspend_data: '', lesson_location: '' }
      // A escrita de estado ocorre apos a resposta externa de progresso.
      progressRequestRef.current = loadStudentProgress(studentId, selectedCourse.course_code,
        () => !cancelled && generation === progressGenerationRef.current)
      // O player isolado aguarda esta mesma leitura antes de abrir o SCO.
      // O catch evita rejeição não tratada no modo legado; não converte falha
      // de leitura em progresso vazio no modo isolado.
      progressRequestRef.current.catch(() => {})
    }
    return () => { cancelled = true }
  }, [studentId, selectedCourse, currentPage])

  // Troca o ambiente do administrador sem novo login nem recarregar a página.
  // Lança Error com mensagem curta; o chamador (Dashboard) a exibe e o ambiente
  // atual permanece intacto, porque nada é gravado antes da resposta ok.
  async function switchEnvironment(eventSlug) {
    const session = await requestEventSwitch({ fetchFn: window.fetch.bind(window), apiUrl: API_URL, eventSlug })
    applyEventSession({ storage: localStorage, history: window.history, session })
    // Zera a lista para não exibir, nem por um instante, cursos do ambiente anterior.
    setCourses([])
    setLandingEvent(session.student.event || null)
    setLoggedStudent(session.student)
    setSelectedStudent(session.student)
  }

  // Ao sair do painel, busca o evento de novo: rodapé, cores e logos podem ter mudado.
  async function refreshSessionEvent() {
    if (!loggedStudent?.event) return
    try {
      const response = await fetch(`${API_URL}/events`)
      const events = await response.json()
      // Casa pelo id, então uma troca de ambiente no meio do caminho não é desfeita.
      setLoggedStudent(current => withFreshEvent(current, events))
      const stored = JSON.parse(localStorage.getItem("loggedStudent") || "null")
      if (stored) localStorage.setItem("loggedStudent", JSON.stringify(withFreshEvent(stored, events)))
    } catch {
      // Sem resposta, a sessão segue com os dados que já tinha.
    }
  }

  // Cargos atuais, buscados pelo painel: a sessão guardada no login pode estar velha.
  function updateAccount(account) {
    setLoggedStudent(current => current && { ...current, ...account })
    const stored = JSON.parse(localStorage.getItem("loggedStudent") || "null")
    if (stored) localStorage.setItem("loggedStudent", JSON.stringify({ ...stored, ...account }))
  }

  // Busca os cursos matriculados e guarda a lista. Nunca lança: devolve a falha
  // (`describeFailure`) quando a lista não vem, e a lista quando vem. Só o pedido mais recente
  // atualiza a tela: trocado o ambiente, a resposta atrasada do anterior não a substitui.
  const loadCourses = useCallback(async () => {
    const request = ++coursesRequestRef.current
    const isLatest = () => request === coursesRequestRef.current
    let response
    let failure
    try {
      response = await fetch(`${API_URL}/students/${selectedStudent.student_code}/courses`,
        { signal: AbortSignal.timeout(HOME_TIMEOUT_MS) })
      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data)) {
          if (isLatest()) {
            setCourses(data)
            setCoursesFailure(null)
          }
          return { data }
        }
        failure = describeFailure({ status: response.status })
      } else failure = await describeResponse(response)
    } catch (error) {
      failure = describeFailure({ status: response?.status, error })
    }
    if (isLatest()) {
      setCourses([])
      setCoursesFailure({ student: selectedStudent, failure })
    }
    return { failure }
  }, [selectedStudent, API_URL])

  /**
   * Recarrega os cursos do aluno e, com a lista em mãos, trata o link de curso pendente. Sem a
   * lista, o link continua pendente e a falha é devolvida para quem pediu a recarga.
   */
  const reloadCourses = useCallback(async () => {
    if (!selectedStudent) return

    let { data, failure: listFailure } = await loadCourses()
    if (listFailure) return listFailure

    if (pendingCourseCode) {
      let targetCourse = data.find(
        c => c.course_code === pendingCourseCode
      )

      // Falha do servidor ao inscrever: já avisada, e não quer dizer que falte acesso ao curso.
      let linkFailed = false

      if (!targetCourse) {
        // O link inscreve automaticamente somente se a API confirmar que este
        // curso ativo est\u00e1 dispon\u00edvel para a conta e para o evento dela.
        let enrollmentResponse
        let enrollmentData
        let failure = null
        try {
          enrollmentResponse = await fetch(
            `${API_URL}/students/${encodeURIComponent(selectedStudent.student_code)}/enroll/${encodeURIComponent(pendingCourseCode)}`,
            { method: "POST" }
          )
          if (enrollmentResponse.ok) enrollmentData = await enrollmentResponse.json()
          else failure = await describeResponse(enrollmentResponse)
        } catch (error) {
          // O link continua pendente para a próxima carga da lista.
          alert(describeFailure({ status: enrollmentResponse?.status, error }).message)
          return
        }
        if (failure) {
          linkFailed = true
          alert(failure.message)
        } else if (enrollmentData.success) {
          const refreshed = await loadCourses()
          // A inscrição valeu: a próxima carga da lista encontra o curso e o abre.
          if (refreshed.failure) return refreshed.failure
          data = refreshed.data
          targetCourse = data.find(course => course.course_code === pendingCourseCode)
        } else {
          alert(enrollmentData.message || "Este curso não está disponível para sua conta.")
        }
      }

      if (targetCourse) {
        setPlayerError('')
        setProtectedLaunch(null)
        setSelectedCourse(targetCourse)
        setCurrentPage("player")
      } else if (!linkFailed) {
        alert("Você não tem acesso a esse curso, ou ele não existe.")
      }

      setPendingCourseCode(null)
      window.history.replaceState({}, "", selectedStudent.event?.slug ? `/${selectedStudent.event.slug}` : "/")
    }
  }, [selectedStudent, pendingCourseCode, API_URL, loadCourses])

  // Volta ao estado de carregando e refaz a carga pelo efeito abaixo.
  function retryCourses() {
    setCoursesLoadedFor(null)
    setCoursesAttempt(attempt => attempt + 1)
  }

  useEffect(() => {
    // Uma busca substituída (outra conta, link de curso já tratado) não encerra o carregamento.
    let cancelled = false
    // Recarrega dados externos; os setters estao nas respostas da API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reloadCourses().finally(() => {
      if (!cancelled) setCoursesLoadedFor(selectedStudent)
    })
    return () => { cancelled = true }
  }, [reloadCourses, selectedStudent, coursesAttempt])

  useEffect(() => {
    if (!selectedCourse || !selectedStudent || currentPage !== "player" || scormLaunch?.mode === 'blocked') return

    let currentSessionId = null
    // Existe do momento em que a sessão abre até o player sair da tela; chamar encerra uma vez só.
    let endStudy = null
    let cancelled = false
    const registerActivity = () => endStudy?.activity()
    // Vê o app e os quadros de mesma origem; o player isolado avisa pela ponte SCORM.
    const stopWatching = watchActivity(window, registerActivity)
    let contentGrantId = null
    let pendingSessionUpdate = {}
    const interactionResults = new Map()
    let completionTimer = null

    // O SCORM pode iniciar e devolver o resultado antes da resposta do
    // endpoint /sessions/start. Guardamos esses dados para não perder
    // aprovação, reprovação ou progresso nesse intervalo.
    const sendSessionUpdate = (payload) => {
      if (currentSessionId) {
        updateBackendSession(currentSessionId, payload, contentGrantId).catch(() => {
          if (!cancelled) setPlayerError('Acesso expirado ou progresso indisponível. Use o menu no topo para voltar.')
        })
      } else {
        pendingSessionUpdate = { ...pendingSessionUpdate, ...payload }
      }
    }

    const sendCalculatedQuizScore = () => {
      const results = [...interactionResults.values()]
      if (results.length === 0) return
      const correct = results.filter(result => result === "correct").length
      const score = (correct / results.length) * 100
      console.info("[SCORM] Nota calculada pelas questões:", score, `${correct}/${results.length}`)
      sendSessionUpdate({ score_raw: score })
    }

    const rememberInteraction = (key, value) => {
      const match = key.match(/^cmi\.interactions\.(\d+)\.result$/)
      const normalizedResult = String(value).toLowerCase() === "wrong"
        ? "incorrect"
        : String(value).toLowerCase()
      if (!match || !["correct", "incorrect"].includes(normalizedResult)) return
      interactionResults.set(match[1], normalizedResult)
      console.info("[SCORM] Resposta capturada:", match[1], normalizedResult)
    }

    // A sessao e criada no servidor; o batimento so comeca apos esse POST.
    const sessionReady = scormLaunch.mode === 'legacy' ? startBackendSession() : progressRequestRef.current.then(() => {
      if (cancelled) throw new Error('Abertura cancelada.')
      return startBackendSession()
    })
    sessionReady.then(id => {
      if (!cancelled) {
        currentSessionId = id
        endStudy = startHeartbeat({
          beat: ({ resume }) => sendHeartbeat(id, resume),
          finish: () => finishBackendSession(id),
          doc: document,
          clock: window,
          onIdle: setIdle,
        })
        endStudyRef.current = endStudy
        if (Object.keys(pendingSessionUpdate).length > 0) {
          updateBackendSession(id, pendingSessionUpdate, contentGrantId).catch(() => {
            if (!cancelled) setPlayerError('Não foi possível gravar o progresso.')
          })
          pendingSessionUpdate = {}
        }
      } else {
        finishBackendSession(id).catch(() => {})
      }
    }).catch(() => {
      if (!cancelled) setPlayerError('Não foi possível iniciar a sessão do curso. Use o menu no topo para voltar.')
    })

    const api = new Scorm12API({
      autocommit: true,
      logLevel: 1
    })
    // Os cursos antigos usam SCORM 1.2; os novos, com quiz, usam SCORM 2004.
    // Os dois objetos precisam estar disponíveis para o pacote identificar a API certa.
    const api2004 = new Scorm2004API({
      autocommit: true,
      logLevel: 1
    })

    const originalSetValue = api.LMSSetValue.bind(api)
    const originalGetValue = api.LMSGetValue.bind(api)
    

    api.LMSGetValue = function(key) {
      if (key === "cmi.suspend_data") {
        return savedProgressRef.current.suspend_data || originalGetValue(key)
      }

      if (key === "cmi.core.lesson_location") {
        return savedProgressRef.current.lesson_location || originalGetValue(key)
      }

      return originalGetValue(key)
    }

    api.LMSSetValue = function(key, value) {
      rememberInteraction(key, value)
      if (
        key.includes("suspend_data") ||
        key.includes("lesson_location") ||
        key.includes("location")
      ) {
        console.log("SCORM PROGRESS:", key, value)
      }
      if (key.includes("suspend_data")) {
        sendSessionUpdate({
          suspend_data: value
        })
      }

      if (
        key.includes("lesson_location") ||
        key.includes("location")
      ) {
        sendSessionUpdate({
          lesson_location: value
        })
      }
      const isStatus = key === "cmi.core.lesson_status"
      const isSessionTime = key === "cmi.core.session_time"
      const isScore = key === "cmi.core.score.raw"

      if (isStatus || isSessionTime) {
        setTrackingData(prev => {
          const updated = { ...prev }

          if (isStatus) {
            sendSessionUpdate({
              status: value,
              completed: value === "passed"
            })  
            updated.status = value

            if (value === "passed") {
              updated.completed = true
              updated.completedAt = new Date().toLocaleString()
              saveCompletion(value)
            }
          }

          if (isSessionTime) {
            sendSessionUpdate({
            session_time: value
          })  
            updated.sessionTime = value
          }

          return updated
        })
      }

      if (key === "cmi.core.lesson_status" && ["completed", "passed"].includes(value)) {
        clearTimeout(completionTimer)
        completionTimer = setTimeout(sendCalculatedQuizScore, 1000)
      }

      if (isScore && !Number.isNaN(Number(value))) {
        console.info("[SCORM 1.2] Nota do quiz:", value)
        sendSessionUpdate({ score_raw: Number(value) })
      }

      return originalSetValue(key, value)
    }

    const originalGetValue2004 = api2004.GetValue.bind(api2004)
    const originalSetValue2004 = api2004.SetValue.bind(api2004)

    api2004.GetValue = function(key) {
      if (key === "cmi.suspend_data") {
        return savedProgressRef.current.suspend_data || originalGetValue2004(key)
      }

      if (key === "cmi.location") {
        return savedProgressRef.current.lesson_location || originalGetValue2004(key)
      }

      return originalGetValue2004(key)
    }

    api2004.SetValue = function(key, value) {
      rememberInteraction(key, value)
      if (key === "cmi.suspend_data") {
        sendSessionUpdate({ suspend_data: value })
      }

      if (key === "cmi.location") {
        sendSessionUpdate({ lesson_location: value })
      }

      // No SCORM 2004, aprovado/reprovado fica em success_status;
      // completion_status sozinho não representa o resultado do quiz.
      if (key === "cmi.success_status") {
        console.info("[SCORM 2004] Resultado do quiz:", value)
        sendSessionUpdate({
          status: value,
          completed: value === "passed"
        })

        setTrackingData(prev => ({
          ...prev,
          status: value,
          completed: value === "passed",
          ...(value === "passed" ? { completedAt: new Date().toLocaleString() } : {})
        }))

        if (value === "passed") {
          saveCompletion(value)
        }

        // Alguns pacotes só declaram sucesso e não escrevem completion_status
        // depois do quiz. A nota calculada pelas interações precisa rodar nos
        // dois casos para substituir esse "passed" incorreto quando necessário.
        if (["passed", "failed"].includes(String(value).toLowerCase())) {
          clearTimeout(completionTimer)
          completionTimer = setTimeout(sendCalculatedQuizScore, 1000)
        }
      }

      if (key === "cmi.completion_status" && value === "completed") {
        clearTimeout(completionTimer)
        completionTimer = setTimeout(sendCalculatedQuizScore, 1000)
      }

      if (key === "cmi.session_time") {
        sendSessionUpdate({ session_time: value })
        setTrackingData(prev => ({ ...prev, sessionTime: value }))
      }

      if (key === "cmi.score.raw" && !Number.isNaN(Number(value))) {
        console.info("[SCORM 2004] Nota do quiz:", value)
        sendSessionUpdate({ score_raw: Number(value) })
      }

      return originalSetValue2004(key, value)
    }

    const iframe = iframeRef.current
    let disconnectBridge = () => {}
    const revokeGrant = id => fetch(`${API_URL}/scorm/launches/${id}/revoke`, { method: 'POST', keepalive: true }).catch(() => {})
    if (scormLaunch.mode === 'gateway' && iframe) {
      const resumeRequest = progressRequestRef.current
      sessionReady.then(async id => {
        if (cancelled) return
        const response = await fetch(`${API_URL}/scorm/launches`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_id: id }),
        })
        if (!response.ok) throw new Error('Conteúdo protegido indisponível.')
        const data = await response.json()
        const launch = resolveProtectedLaunch(data, { gatewayOrigin: scormGatewayOrigin,
          appUrl: window.location.href, apiUrl: API_URL, courseCode: courseId })
        contentGrantId = data.grant_id
        if (cancelled) { revokeGrant(contentGrantId); return }
        disconnectBridge = connectScormBridge({ iframe, launch, api12: api, api2004,
          getResume: () => resumeRequest,
          onActivity: registerActivity,
          onError: () => { revokeGrant(contentGrantId); setPlayerError('Acesso ao conteúdo expirado ou indisponível. Reabra o curso.') },
        })
        setProtectedLaunch({ courseCode: courseId, launch })
      }).catch(() => {
        if (!cancelled) setPlayerError('Não foi possível autorizar o conteúdo protegido. Use o menu no topo para voltar.')
      })
    } else if (scormLaunch.mode === 'isolated' && iframe) {
      const resumeRequest = progressRequestRef.current
      disconnectBridge = connectScormBridge({
        iframe, launch: scormLaunch, api12: api, api2004,
        onActivity: registerActivity,
        getResume: async () => {
          await sessionReady
          return await resumeRequest
        },
        onError: () => setPlayerError('Não foi possível iniciar a comunicação SCORM isolada. Use o menu no topo para voltar.'),
      })
    } else {
      // Compatibilidade legada. Este ramo não oferece isolamento da origem
      // do LMS e permanece até o operador disponibilizar a origem separada.
      window.API = api
      window.API_1484_11 = api2004
      if (iframe) {
        iframe.onload = () => {
          try {
            iframe.contentWindow.API = api
            iframe.contentWindow.API_1484_11 = api2004
          } catch {
            // Uma origem externa não permite injeção; requer o player isolado.
            setPlayerError('O conteúdo usa outra origem. Configure o player SCORM isolado para este ambiente.')
          }
        }
      }
    }

    // Fechar a aba não roda a limpeza do efeito.
    const handleBeforeUnload = () => { endStudy?.({ unloading: true }) }
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      cancelled = true
      window.removeEventListener('beforeunload', handleBeforeUnload)
      endStudy?.()
      stopWatching()
      disconnectBridge()
      if (contentGrantId) revokeGrant(contentGrantId)
      clearTimeout(completionTimer)

      if (iframe) {
        iframe.onload = null
      }

      if (window.API === api) {
        window.API = undefined
      }
      if (window.API_1484_11 === api2004) {
        window.API_1484_11 = undefined
      }
    }
  }, [studentId, selectedCourse, currentPage, scormLaunch, scormGatewayOrigin, courseId, API_URL])

  // Histórico do navegador: curso, painel e relatório ganham uma entrada no mesmo endereço, para o
  // Voltar levar ao dashboard em vez de sair do site. As regras estão em utils/appHistory.js.
  const historyEntryRef = useRef(false)
  // Endereço no momento em que a entrada foi criada; a troca de ambiente o altera (pushState em switchEvent.js).
  const historyEntryUrlRef = useRef("")
  useEffect(() => {
    const url = `${window.location.pathname}${window.location.search}${window.location.hash}`
    const action = decideHistoryOnPage({
      page: currentPage,
      pushed: historyEntryRef.current,
      urlChanged: url !== historyEntryUrlRef.current,
    })
    if (action === "push") {
      window.history.pushState({ lms: currentPage }, "")
      historyEntryRef.current = true
      historyEntryUrlRef.current = url
    } else if (action === "replace") {
      window.history.replaceState({ lms: currentPage }, "", url)
    } else if (action === "leave") {
      // Marca antes: o popstate do próprio back() chega com a entrada já descartada.
      historyEntryRef.current = false
      window.history.back()
    } else if (action === "forget") {
      historyEntryRef.current = false
    }
  }, [currentPage])

  useEffect(() => {
    function handlePopState(event) {
      const action = decidePopstate({ page: currentPage, state: event.state })
      if (action === "go-dashboard") {
        // A entrada da tela já foi desempilhada pelo navegador.
        historyEntryRef.current = false
        setCurrentPage("dashboard")
      } else if (action === "discard-forward") {
        window.history.back()
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [currentPage])

  // Toda saída da conta ("Sair", conta excluída, sessão expirada) termina no login, então a entrada
  // de trilha é descartada só aqui. Quem sai de dentro do curso só chega a ela depois do back() do
  // efeito de histórico, que é assíncrono: por isso a limpeza também escuta o popstate.
  useEffect(() => {
    function forgetTrack() {
      if (shouldForgetTrack({ page: currentPage, state: window.history.state })) {
        window.history.replaceState(null, "")
      }
    }
    forgetTrack()
    window.addEventListener("popstate", forgetTrack)
    return () => window.removeEventListener("popstate", forgetTrack)
  }, [currentPage])

  if (startupFailure) {
    return (
      <ErrorScreen
        code={startupFailure.status}
        kind={startupFailure.kind}
        title={startupFailure.title}
        message={startupFailure.message}
        actionLabel="Tentar de novo"
        onAction={() => {
          setStartupFailure(null)
          setStartupAttempt(attempt => attempt + 1)
        }}
      />
    )
  }
  if (currentPage === "starting") {
    // Só o esqueleto do Início, sem menu: o menu do IAClube não vale num link de evento.
    return (
      <div style={pageBackground}>
        <div className="lms-page">
          <HomeNotice state="loading" />
        </div>
      </div>
    )
  }
  if (currentPage === "report" && panel.canOpen) {
    return (
      <ReportPage
        API_URL={API_URL}
        account={loggedStudent}
        onAccountChange={updateAccount}
        onBack={() => setCurrentPage("dashboard")}
      />
    )
  }
  if (currentPage === "register") {
    return (
      <RegisterPage
        API_URL={API_URL}
        event={landingEvent}
        onBackToLogin={(message) => {
          // Sem mensagem é cancelamento: o cadastro concluído manda o próprio aviso.
          setLoginNotice(message || "")
          setCurrentPage("login")
        }}
      />
    )
  }

  if (currentPage === "chooser-loading" || currentPage === "chooser") {
    return (
      <EnvironmentChooser
        loading={currentPage === "chooser-loading"}
        environments={chooserEnvironments || []}
        onSelect={(environment) => {
          const path = environmentPath(environment)
          // Evento: carregamento completo em /<slug>, que já abre o login dele.
          // IAClube: login na mesma página, sem mudar o endereço.
          if (path) {
            window.location.assign(path)
            return
          }
          setLandingEvent(null)
          setCurrentPage("login")
        }}
      />
    )
  }

  if (currentPage === "login") {
    return (
      <LoginPage
        key={landingEvent?.slug || "iaclube"}
        API_URL={API_URL}
        event={landingEvent}
        otherEnvironments={otherEnvironments(chooserEnvironments, landingEvent?.slug)}
        onSelectEnvironment={(environment) => {
          const path = environmentPath(environment)
          // Evento: carregamento completo em /<slug>, que já abre o login dele.
          if (path) {
            window.location.assign(path)
            return
          }
          // IAClube: login na mesma página (recarregar "/" abriria a tela de escolha).
          // Limpa o que era do ambiente anterior e leva o endereço a "/".
          setLandingEvent(null)
          setPendingCourseCode(null)
          setLoginNotice("")
          window.history.replaceState({}, "", "/")
        }}
        resetToken={resetToken}
        verificationToken={verificationToken}
        initialNotice={loginNotice}
        onResetFinished={() => {
          setResetToken(null)
          const url = new URL(window.location.href)
          url.searchParams.delete("reset_token")
          window.history.replaceState({}, "", `${url.pathname}${url.search}`)
        }}
        onVerificationFinished={(message) => {
          setVerificationToken(null)
          if (message) setLoginNotice(message)
          const url = new URL(window.location.href)
          const fragment = new URLSearchParams(url.hash.replace(/^#/, ""))
          fragment.delete("verify_token")
          url.hash = fragment.toString()
          window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`)
        }}
        onGoToRegister={() => setCurrentPage("register")}
        onLogin={(student) => {
          setLoginNotice("")
          setLoggedStudent(student)
          setSelectedStudent(student)
          setCurrentPage("dashboard")
          
        }}
      />
    )
  }
  if (currentPage === "admin" && panel.canOpen) {
    return (
      <AdminPage
        API_URL={API_URL}
        account={loggedStudent}
        onAccountChange={updateAccount}
        onLogout={logout}
        onBack={() => {
          setCurrentPage("dashboard")
          refreshSessionEvent()
        }}
        // Reaproveita a troca do seletor; a página só muda depois da resposta ok,
        // então uma falha deixa o admin no painel com a mensagem de erro.
        onViewEvent={async (event) => {
          await switchEnvironment(event.slug)
          setCurrentPage("dashboard")
        }}
      />
    )
  }
  if (currentPage === "follow" && follow.canOpen) {
    return (
      <RolePage
        API_URL={API_URL}
        account={loggedStudent}
        onAccountChange={updateAccount}
        onBack={() => setCurrentPage("dashboard")}
      />
    )
  }
  if (currentPage === "dashboard") {
    const event = loggedStudent?.event

    return (
      <div style={buildEventThemeVars(event)}>
        <Dashboard
          onOpenAdmin={() => setCurrentPage("admin")}
          onOpenFollow={follow.canOpen ? () => setCurrentPage("follow") : undefined}
          selectedStudent={selectedStudent}
          courses={courses}
          coursesLoading={coursesLoadedFor !== selectedStudent}
          coursesFailure={coursesFailure?.student === selectedStudent ? coursesFailure.failure : null}
          onRetryCourses={retryCourses}
          API_URL={API_URL}
          isAdmin={isAdmin}
          panel={panel}
          event={event}
          reloadCourses={reloadCourses}
          onSwitchEnvironment={switchEnvironment}
          onOpenReport={() => setCurrentPage("report")}
          onLogout={logout}
          initialTab={dashboardTab}
          endStudyRef={endStudyRef}
          onOpenCourse={(course) => {
            setPlayerError('')
            setProtectedLaunch(null)
            setSelectedCourse(course)
            setCurrentPage("player")
          }}
        />
      </div>
    )
  }
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", ...buildEventThemeVars(loggedStudent?.event) }}>
      {/* Único caminho de volta dentro do curso: aparece também no erro, no bloqueio e no carregamento. */}
      <PlayerHeader
        event={loggedStudent?.event}
        items={buildPlayerNavItems(loggedStudent?.event)}
        onNavigate={(tab) => {
          setDashboardTab(tab)
          setCurrentPage("dashboard")
        }}
        onLogout={logout}
      />

      {/* O curso continua montado por baixo, no mesmo ponto; a caixa não bloqueia a tela. */}
      {idle && (
        <div data-idle-warning role="alert" style={{
          position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 1998,
          width: 'min(340px, calc(100vw - 32px))', boxSizing: 'border-box', padding: '24px',
          background: '#fff', borderRadius: '12px', boxShadow: '0 12px 40px rgba(0, 0, 0, 0.35)',
          textAlign: 'center', color: 'var(--lms-navy, #0f3b6f)', fontFamily: 'var(--lms-font, sans-serif)',
        }}>
          <p style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 700 }}>Você ainda está aí?</p>
          <p style={{ margin: '0 0 16px', color: '#333' }}>O tempo de estudo parou de contar.</p>
          <button type="button" onClick={() => endStudyRef.current.activity?.()} style={{
            padding: '10px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer',
            background: 'var(--lms-navy, #0f3b6f)', color: '#fff', font: 'inherit', fontWeight: 600,
          }}>
            Continuar
          </button>
        </div>
      )}

      <div style={{ flex: 1 }}>
        {scormLaunch?.mode === 'blocked' || playerError ? (
          <p role="alert" style={{ padding: '40px' }}>{scormLaunch?.error || playerError}</p>
        ) : selectedCourse ? (
          <iframe
            ref={iframeRef}
            src={scormLaunch.mode === 'gateway' ? (protectedLaunch?.courseCode === courseId ? protectedLaunch.launch.src : 'about:blank') : scormLaunch.src}
            sandbox={scormLaunch.mode !== 'legacy' ? 'allow-scripts allow-same-origin allow-forms allow-downloads' : undefined}
            referrerPolicy="no-referrer"
            width="100%"
            height="100%"
            title="SCORM"
            style={{ border: "none" }}
          />
        ) : (
          <div style={{ padding: "40px" }}>
            Carregando curso...
          </div>
        )}
      </div>
    </div>
  )
}

/** Monta o app com a faixa "sem conexão", que vale para todas as telas. */
function AppWithOfflineBanner(props) {
  return (
    <>
      <OfflineBanner />
      <App {...props} />
    </>
  )
}

export default AppWithOfflineBanner
