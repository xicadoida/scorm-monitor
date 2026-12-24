export const SCORM_PROTOCOL = 'iaclube-scorm-v1'
export const SCORM_VALUE_LIMIT = 128000

export function gatewayFrameSource(value, appUrl, apiUrl) {
  const base = webUrl(value)
  const local = base.hostname.endsWith('.localhost')
  if (base.pathname !== '/' || base.search || base.hash ||
      (base.protocol !== 'https:' && !local) || base.origin === new URL(appUrl).origin || base.origin === new URL(apiUrl, appUrl).origin) {
    throw new Error('Configure a origem exclusiva do gateway SCORM.')
  }
  return `${base.protocol}//*.${base.host}`
}

export function resolveProtectedLaunch(data, { gatewayOrigin, appUrl, apiUrl, courseCode }) {
  gatewayFrameSource(gatewayOrigin, appUrl, apiUrl)
  const base = new URL(gatewayOrigin)
  if (!data || !/^[a-f0-9]{32}$/.test(data.grant_id) || data.course_code !== courseCode ||
      !Number.isInteger(data.expires_at) || data.expires_at * 1000 <= Date.now()) throw new Error('Concessão SCORM inválida.')
  const expected = `${base.protocol}//${data.grant_id}.${base.host}`
  const player = webUrl(data.player_origin)
  const src = webUrl(data.src)
  const launch = webUrl(data.launch_url)
  if (player.origin !== expected || player.href !== expected + '/' || src.origin !== expected || src.pathname !== '/bootstrap' ||
      !/^[A-Za-z0-9_-]{43}$/.test(src.searchParams.get('ticket') || '') || launch.origin !== expected ||
      !decodeURIComponent(launch.pathname).startsWith(`/scorm/${courseCode}/`)) throw new Error('Destino SCORM inválido.')
  return { mode: 'isolated', src: src.href, playerOrigin: expected, launchUrl: launch.href,
    expiresAt: data.expires_at, scope: { launchId: data.grant_id, courseCode } }
}

function webUrl(value, base) {
  const url = new URL(value, base)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('O endereço SCORM deve usar HTTP(S), sem credenciais na URL.')
  }
  return url
}

export function resolveScormLaunch({ scormPath, appUrl, apiUrl, playerOrigin = '' }) {
  if (typeof scormPath !== 'string' || !scormPath.trim()) throw new Error('Curso sem endereço SCORM.')
  const app = webUrl(appUrl)
  const launch = webUrl(scormPath, app)
  if (!playerOrigin) return { mode: 'legacy', src: launch.href }
  const player = webUrl(playerOrigin)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(player.hostname)
  if (player.pathname !== '/' || player.search || player.hash ||
      (player.protocol !== 'https:' && !local) || player.origin === app.origin ||
      player.origin === webUrl(apiUrl, app).origin) {
    throw new Error('Configure uma origem SCORM exclusiva, distinta do LMS e da API, com HTTPS.')
  }
  if (![app.origin, player.origin].includes(launch.origin) || !launch.pathname.startsWith('/scorm/')) {
    throw new Error('O curso isolado deve estar em /scorm/ na origem do LMS ou do player configurado.')
  }
  // O operador precisa disponibilizar os arquivos nesta origem. Não há cópia,
  // proxy autenticado nem fallback silencioso para o host legado.
  const content = new URL(launch.pathname + launch.search + launch.hash, player.origin)
  return { mode: 'isolated', src: new URL('/scorm-player.html', player.origin).href, launchUrl: content.href, playerOrigin: player.origin }
}

const methods = {
  '1.2': new Set(['LMSInitialize', 'LMSFinish', 'LMSCommit', 'LMSSetValue']),
  '2004': new Set(['Initialize', 'Terminate', 'Commit', 'SetValue']),
}
const keys = {
  '1.2': new Set(['cmi.suspend_data', 'cmi.core.lesson_location', 'cmi.core.lesson_status', 'cmi.core.session_time', 'cmi.core.score.raw']),
  '2004': new Set(['cmi.suspend_data', 'cmi.location', 'cmi.success_status', 'cmi.completion_status', 'cmi.session_time', 'cmi.score.raw']),
}

export function allowedScormCall(data) {
  if (!data || !['1.2', '2004'].includes(data.version) || !methods[data.version].has(data.method) || !Array.isArray(data.args)) return false
  if (!data.method.endsWith('SetValue')) return data.args.length === 1 && data.args[0] === ''
  const [key, value] = data.args
  return data.args.length === 2 && typeof key === 'string' && typeof value === 'string' &&
    value.length <= SCORM_VALUE_LIMIT && key.length <= 256 &&
    (keys[data.version].has(key) || /^cmi\.interactions\.\d{1,5}\.result$/.test(key))
}

// `onActivity`: o player isolado avisa que há alguém mexendo no curso, que o LMS não enxerga.
export function connectScormBridge({ iframe, launch, api12, api2004, getResume, onError = () => {}, onActivity = () => {}, hostWindow = window }) {
  let disposed = false
  let documentId = null
  let channel = null
  let initialized = false
  const expired = () => launch.expiresAt && Date.now() >= launch.expiresAt * 1000
  const hello = () => iframe.contentWindow?.postMessage({ protocol: SCORM_PROTOCOL, type: 'hello' }, launch.playerOrigin)
  const receive = async event => {
    if (disposed || expired() || event.source !== iframe.contentWindow || event.origin !== launch.playerOrigin) return
    const data = event.data
    if (!data || data.protocol !== SCORM_PROTOCOL) return
    if (data.type === 'ready') {
      if (typeof data.documentId !== 'string' || !/^[\w-]{16,64}$/.test(data.documentId) || data.documentId === documentId) return
      documentId = data.documentId
      channel = hostWindow.crypto.randomUUID()
      initialized = false
      const thisDocument = documentId
      const thisChannel = channel
      try {
        const saved = await getResume()
        if (disposed || expired() || thisDocument !== documentId || thisChannel !== channel) return
        const resume = {}
        for (const key of ['suspend_data', 'lesson_location']) {
          const value = saved?.[key] || ''
          if (typeof value !== 'string' || value.length > SCORM_VALUE_LIMIT) throw new Error('Progresso SCORM fora do limite do player isolado.')
          resume[key] = value
        }
        iframe.contentWindow.postMessage({ protocol: SCORM_PROTOCOL, type: 'init', documentId, channel, launchUrl: launch.launchUrl, resume,
          ...(launch.scope ? { scope: launch.scope } : {}) }, launch.playerOrigin)
        initialized = true
      } catch (error) {
        if (!disposed && thisDocument === documentId && thisChannel === channel) onError(error)
      }
      return
    }
    if (!initialized || data.documentId !== documentId || data.channel !== channel) return
    if (launch.scope && (data.scope?.launchId !== launch.scope.launchId || data.scope?.courseCode !== launch.scope.courseCode)) return
    if (data.type === 'activity') {
      onActivity()
      return
    }
    if (data.type !== 'call' || !allowedScormCall(data)) return
    // Nenhuma URL, identidade ou session_id vindo do pacote é executado.
    // As APIs capturadas pertencem somente ao curso/sessão abertos pelo LMS.
    const api = data.version === '1.2' ? api12 : api2004
    try {
      api[data.method](...data.args)
    } catch (error) {
      onError(error)
    }
  }
  hostWindow.addEventListener('message', receive)
  iframe.addEventListener('load', hello)
  hello()
  const expiryTimer = launch.expiresAt ? hostWindow.setTimeout(() => {
    disposed = true
    hostWindow.removeEventListener('message', receive)
    onError(new Error('Acesso SCORM expirado.'))
  }, Math.max(0, launch.expiresAt * 1000 - Date.now())) : null
  return () => {
    disposed = true
    channel = null
    hostWindow.removeEventListener('message', receive)
    iframe.removeEventListener('load', hello)
    if (expiryTimer !== null) hostWindow.clearTimeout(expiryTimer)
  }
}
