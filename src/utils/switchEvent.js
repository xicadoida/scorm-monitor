// Logica pura da troca de ambiente do administrador (plataforma padrao <-> evento).
// Nao toca em React nem no DOM: recebe fetch, storage e history por parametro.
import { describeFailure } from './serverErrors.js'

export const DEFAULT_ENVIRONMENT_LABEL = 'Plataforma padrão'

/**
 * Monta as opcoes do seletor "Ambiente".
 * A primeira e sempre a plataforma padrao (value ''); depois vem so evento ativo,
 * nao arquivado e com slug, porque a troca no backend e por slug.
 * @param {Array<object>} events resposta de GET /events
 * @returns {Array<{value: string, label: string}>}
 */
export function buildEnvironmentOptions(events) {
  const options = [{ value: '', label: DEFAULT_ENVIRONMENT_LABEL }]
  if (!Array.isArray(events)) return options
  for (const event of events) {
    if (!event || event.active !== true || event.archived_at || !event.slug) continue
    options.push({ value: event.slug, label: event.name || event.slug })
  }
  return options
}

/** Endereco do ambiente: `/<slug>` para evento, `/` para a plataforma padrao. */
export function pathForEvent(slug) {
  return slug ? `/${encodeURIComponent(slug)}` : '/'
}

/**
 * Pede ao backend o token do ambiente escolhido.
 * @param {object} args
 * @param {Function} args.fetchFn fetch que ja envia o bearer atual
 * @param {string} args.apiUrl base da API
 * @param {string} args.eventSlug slug do evento; '' ou null volta ao ambiente padrao
 * @returns {Promise<{student: object, accessToken: string}>}
 * @throws {Error} com mensagem curta em portugues (403, texto da API ou o do dicionario de falhas)
 */
export async function requestEventSwitch({ fetchFn, apiUrl, eventSlug }) {
  let response
  try {
    response = await fetchFn(`${apiUrl}/auth/switch-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_slug: eventSlug || null }),
    })
  } catch (error) {
    throw new Error(describeFailure({ error }).message, { cause: error })
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // Corpo vazio ou nao-JSON fica sem `data` e usa o texto do status abaixo.
  }

  if (response.status === 403) {
    throw new Error('Apenas administradores podem trocar de ambiente.')
  }
  if (!response.ok || !data) {
    const retryAfter = response.headers?.get('Retry-After')
    throw new Error(describeFailure({ status: response.status, data, retryAfter }).message)
  }
  if (!data.success || !data.access_token || !data.student) {
    throw new Error(data.message || 'Não foi possível trocar de ambiente. O ambiente atual foi mantido.')
  }
  return { student: data.student, accessToken: data.access_token }
}

/**
 * Troca a sessao guardada (token e aluno) pela do novo ambiente e ajusta o endereco.
 * So deve ser chamada depois de `requestEventSwitch` ter dado certo, para que uma
 * falha nunca deixe o armazenamento pela metade.
 * @param {object} args
 * @param {{setItem: Function}} args.storage localStorage ou equivalente
 * @param {{pushState: Function}} args.history window.history ou equivalente
 * @param {{student: object, accessToken: string}} args.session retorno de requestEventSwitch
 */
export function applyEventSession({ storage, history, session }) {
  storage.setItem('loggedStudent', JSON.stringify(session.student))
  storage.setItem('accessToken', session.accessToken)
  history.pushState({}, '', pathForEvent(session.student.event?.slug))
}

/**
 * Troca o evento guardado na sessao pelo que a API tem agora. A sessao leva uma copia
 * do evento tirada no login, entao o que o admin edita no painel nao chega sozinho.
 * @param {object | null} student sessao atual
 * @param {Array<object>} events resposta de GET /events
 * @returns {object | null} o proprio `student` quando o evento dele nao esta na lista
 */
export function withFreshEvent(student, events) {
  if (!student?.event || !Array.isArray(events)) return student
  const current = events.find(item => item?.id === student.event.id)
  return current ? { ...student, event: current } : student
}
