// Dados puros do dock do administrador: a lista de ambientes e o aviso de erro da troca.
// Nao toca em React nem no DOM, nao chama a rede e nao troca de ambiente (isso e de switchEvent.js).

import { colors } from '../styles/theme.js'
import { environmentIconSrc, environmentInitial, PLATFORM_ICON_SRC } from './environmentChooser.js'
import { safeLoginColor } from './loginTheme.js'
import { buildEnvironmentOptions } from './switchEvent.js'

const PLATFORM_NAME = 'IAClube'
const PLATFORM_TYPE = 'Plataforma padrão'
const EVENT_TYPE = 'Evento'
const SWITCH_ERROR_TITLE = 'Não foi possível trocar de ambiente.'
const SWITCH_ERROR_FALLBACK_DETAIL = 'O ambiente atual foi mantido.'

/** Monta um item de evento; `current` e marcado depois, sobre a lista pronta. */
function eventEnvironment({ value, name, iconUrl, colorPrimary }) {
  return {
    value,
    name,
    type: EVENT_TYPE,
    initial: environmentInitial(name),
    iconSrc: environmentIconSrc({ kind: 'event', icon_url: iconUrl }),
    color: safeLoginColor(colorPrimary, colors.navy),
    current: false,
  }
}

/**
 * Monta a lista de ambientes do dock: o IAClube primeiro, depois os eventos que
 * `buildEnvironmentOptions` aceita, na mesma ordem.
 *
 * O IAClube usa `colors.navy`, e não a cor da bolinha do login. Um `currentSlug`
 * fora da lista (evento arquivado depois do login, por exemplo) vira um item
 * extra no fim, com o slug como nome.
 * @param {Array<object>} events resposta de GET /events; outro valor conta como lista vazia
 * @param {string | null | undefined} currentSlug slug do ambiente atual; vazio é o IAClube
 * @returns {Array<{value: string, name: string, type: string, initial: string,
 *   iconSrc: string | null, color: string, current: boolean}>} `value` é o slug ('' no IAClube)
 *   e `iconSrc` é null quando o ambiente não tem ícone
 */
export function buildAdminDockEnvironments(events, currentSlug) {
  const platform = {
    value: '',
    name: PLATFORM_NAME,
    type: PLATFORM_TYPE,
    initial: environmentInitial(PLATFORM_NAME),
    iconSrc: PLATFORM_ICON_SRC,
    color: colors.navy,
    current: false,
  }

  // O filtro de evento aceito é o de buildEnvironmentOptions, aplicado um a um
  // porque as opções dele não levam ícone nem cor.
  const eventItems = (Array.isArray(events) ? events : []).flatMap(event =>
    buildEnvironmentOptions([event])
      .slice(1)
      .map(option => eventEnvironment({
        value: option.value,
        name: option.label,
        iconUrl: event.icon_url,
        colorPrimary: event.color_primary,
      })),
  )

  const environments = [platform, ...eventItems]
  const current = currentSlug || ''
  if (!environments.some(item => item.value === current)) {
    environments.push(eventEnvironment({ value: current, name: current }))
  }
  return environments.map(item => ({ ...item, current: item.value === current }))
}

/**
 * Texto do aviso mostrado quando a troca de ambiente falha.
 * @param {unknown} message mensagem do erro lançado por `requestEventSwitch`
 * @returns {{title: string, detail: string}} `detail` cai no texto padrão se não houver mensagem
 */
export function buildSwitchErrorView(message) {
  const hasMessage = typeof message === 'string' && message.trim() !== ''
  return { title: SWITCH_ERROR_TITLE, detail: hasMessage ? message : SWITCH_ERROR_FALLBACK_DETAIL }
}
