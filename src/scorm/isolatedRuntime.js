import { Scorm12API, Scorm2004API } from 'scorm-again'
import { SCORM_PROTOCOL, SCORM_VALUE_LIMIT } from '../utils/scormIsolation'
import { watchActivity } from '../utils/heartbeat'

// O LMS só precisa saber que há alguém: um aviso a cada 5 s basta para o limite de 10 minutos.
const ACTIVITY_REPORT_MS = 5_000

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

function secureOrigin(value) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash ||
      (url.protocol !== 'https:' && !localHosts.has(url.hostname) && !url.hostname.endsWith('.localhost'))) {
    throw new Error('O player exige uma origem HTTPS exclusiva ou loopback local.')
  }
  return url.origin
}

export function bootIsolatedRuntime({ lmsOrigin, hostWindow = window, document = hostWindow.document }) {
  let disposed = false
  let initialized = false
  let courseFrame = null
  let api12 = null
  let api2004 = null
  let receive = null
  let stopWatching = () => {}
  const status = document.getElementById('scorm-status') || document.createElement('p')
  if (!status.parentNode) document.body.append(status)
  const showError = message => {
    status.hidden = false
    status.setAttribute('role', 'alert')
    status.textContent = message
  }
  const cleanup = () => {
    disposed = true
    if (receive) hostWindow.removeEventListener('message', receive)
    stopWatching()
    courseFrame?.remove()
    if (api12 && hostWindow.API === api12) delete hostWindow.API
    if (api2004 && hostWindow.API_1484_11 === api2004) delete hostWindow.API_1484_11
  }

  let targetOrigin
  let ownOrigin
  let documentId
  try {
    targetOrigin = secureOrigin(lmsOrigin)
    ownOrigin = secureOrigin(hostWindow.location.origin)
    if (targetOrigin === ownOrigin || hostWindow.parent === hostWindow) {
      throw new Error('O player deve ser aberto pelo LMS em uma origem de conteudo separada.')
    }
    documentId = hostWindow.crypto.randomUUID()
  } catch {
    showError('Configuracao invalida do player isolado. Abra o curso pelo LMS e solicite a verificacao da origem de conteudo.')
    return cleanup
  }

  const ready = () => {
    if (!disposed) hostWindow.parent.postMessage({ protocol: SCORM_PROTOCOL, type: 'ready', documentId }, targetOrigin)
  }

  receive = event => {
    if (disposed || event.source !== hostWindow.parent || event.origin !== targetOrigin) return
    const data = event.data
    if (!data || data.protocol !== SCORM_PROTOCOL) return
    if (data.type === 'hello') {
      ready()
      return
    }
    if (initialized || data.type !== 'init' || data.documentId !== documentId) return

    let launch
    try {
      if (typeof data.channel !== 'string' || !uuid.test(data.channel) ||
          typeof data.launchUrl !== 'string' || data.launchUrl.length > SCORM_VALUE_LIMIT ||
          !data.resume || Array.isArray(data.resume)) throw new Error('init invalido')
      if (data.scope && (!/^[a-f0-9]{32}$/.test(data.scope.launchId) || typeof data.scope.courseCode !== 'string' || data.scope.courseCode.length > 100)) {
        throw new Error('escopo invalido')
      }
      for (const key of ['suspend_data', 'lesson_location']) {
        if (typeof data.resume[key] !== 'string' || data.resume[key].length > SCORM_VALUE_LIMIT) {
          throw new Error('progresso invalido')
        }
      }
      launch = new URL(data.launchUrl)
      if (launch.origin !== ownOrigin || launch.username || launch.password || !launch.pathname.startsWith('/scorm/')) {
        throw new Error('destino invalido')
      }
    } catch {
      showError('O LMS enviou uma inicializacao invalida. O conteudo nao foi carregado.')
      return
    }

    // O primeiro init valido fixa o canal e o curso para este documento.
    initialized = true
    const channel = data.channel
    const scope = data.scope ? { launchId: data.scope.launchId, courseCode: data.scope.courseCode } : null
    const settings = {
      autocommit: false,
      lmsCommitUrl: false,
      enableOfflineSupport: false,
      syncOnInitialize: false,
      syncOnTerminate: false,
      globalStudentPreferences: false,
      autoProgress: false,
      useAsynchronousCommits: false,
      logLevel: 4,
    }
    const forward = (version, method, args) => {
      if (!disposed) hostWindow.parent.postMessage({
        protocol: SCORM_PROTOCOL, type: 'call', documentId, channel, version, method, args,
        ...(scope ? { scope } : {}),
      }, targetOrigin)
    }
    const configure = (api, version, names) => {
      const resumeKeys = {
        'cmi.suspend_data': data.resume.suspend_data,
        [version === '1.2' ? 'cmi.core.lesson_location' : 'cmi.location']: data.resume.lesson_location,
      }
      // Carrega o CMI antes de Initialize. A copia de retomada preserva valores
      // legados ate 128k, mesmo quando excedem o limite interno de uma versao.
      // GetValue ainda chama a biblioteca: estado de inicializacao e erros
      // permanecem sincronos e locais. SetValue valido substitui essa copia.
      const startingData = Object.fromEntries(
        Object.entries(resumeKeys).map(([key, value]) => [key, value.length <= (key === 'cmi.core.lesson_location' ? 256 : key === 'cmi.location' ? 1000 : 64000) ? value : ''])
      )
      if (data.resume.suspend_data || data.resume.lesson_location) {
        startingData[version === '1.2' ? 'cmi.core.entry' : 'cmi.entry'] = 'resume'
      }
      api.loadFromFlattenedJSON(startingData)
      const originalGet = api[names.get].bind(api)
      api[names.get] = key => {
        const value = originalGet(key)
        return api[names.error]() === '0' && Object.hasOwn(resumeKeys, key) ? resumeKeys[key] : value
      }
      for (const method of names.calls) {
        const original = api[method].bind(api)
        api[method] = (...args) => {
          const result = original(...args)
          if (result !== 'true' && result !== true) return result
          let values
          if (method.endsWith('SetValue')) {
            const [key, rawValue] = args
            const value = typeof rawValue === 'string' ? rawValue
              : typeof rawValue === 'number' && Number.isFinite(rawValue) ? String(rawValue) : null
            if (typeof key !== 'string' || key.length > 256 || value === null || value.length > SCORM_VALUE_LIMIT) return result
            if (Object.hasOwn(resumeKeys, key)) resumeKeys[key] = value
            values = [key, value]
          } else {
            const value = args[0] === undefined ? '' : args[0]
            if (typeof value !== 'string' || value.length > SCORM_VALUE_LIMIT) return result
            values = [value]
          }
          forward(version, method, values)
          return result
        }
      }
      return api
    }

    try {
      api12 = configure(new Scorm12API(settings), '1.2', {
        get: 'LMSGetValue', error: 'LMSGetLastError', calls: ['LMSInitialize', 'LMSFinish', 'LMSCommit', 'LMSSetValue'],
      })
      api2004 = configure(new Scorm2004API(settings), '2004', {
        get: 'GetValue', error: 'GetLastError', calls: ['Initialize', 'Terminate', 'Commit', 'SetValue'],
      })
      hostWindow.API = api12
      hostWindow.API_1484_11 = api2004
      courseFrame = document.createElement('iframe')
      courseFrame.title = 'Conteúdo SCORM'
      courseFrame.referrerPolicy = 'no-referrer'
      courseFrame.style.cssText = 'display:block;width:100%;height:100vh;border:0'
      courseFrame.src = launch.href
      status.hidden = true
      ;(document.getElementById('scorm-content') || document.body).append(courseFrame)

      let reportedAt = -Infinity
      stopWatching = watchActivity(hostWindow, () => {
        const now = Date.now()
        if (disposed || now - reportedAt < ACTIVITY_REPORT_MS) return
        reportedAt = now
        hostWindow.parent.postMessage({
          protocol: SCORM_PROTOCOL, type: 'activity', documentId, channel,
          ...(scope ? { scope } : {}),
        }, targetOrigin)
      })
    } catch {
      cleanup()
      showError('Nao foi possivel preparar o runtime SCORM. O conteudo nao foi carregado.')
    }
  }
  hostWindow.addEventListener('message', receive)
  ready()
  return cleanup
}
