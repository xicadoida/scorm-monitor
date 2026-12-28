// Navegação do painel: rótulos das abas, grupos da barra e nome do cargo no selo. Não decide quem vê
// cada aba: isso é de `panelAccess` (utils/roles.js).
import { ROLE_LABELS } from '../../utils/roles.js'

/** Rótulo de cada aba, pela chave que `panelAccess().tabs` devolve. */
export const ADMIN_TAB_LABELS = {
  alunos: 'Alunos',
  cursos: 'Cursos',
  turmas: 'Turmas e matrículas',
  frequencia: 'Frequência',
  eventos: 'Eventos',
  acessos: 'Acessos e perfis',
}

const GROUPS = [
  { key: 'pessoas', label: 'Pessoas', tabs: ['alunos', 'turmas', 'eventos', 'frequencia'] },
  { key: 'conteudo', label: 'Conteúdo', tabs: ['cursos'] },
  { key: 'acompanhamento', label: 'Acompanhamento', tabs: ['acessos'] },
]

/** Texto do selo `Perfil: <cargo>`, pela chave de `panelAccess().profile`. */
export const PROFILE_LABELS = {
  master: 'Administrador mestre',
  delegate: ROLE_LABELS.admin_delegado,
  eventAdmin: ROLE_LABELS.admin_evento,
  viewer: ROLE_LABELS.consulta,
}

/**
 * Devolve os grupos da barra só com as abas permitidas; grupo sem nenhuma não vem.
 * @param {string[]} allowedTabs `panelAccess().tabs`
 * @returns {Array<{key: string, label: string, tabs: string[]}>}
 */
export function adminNavGroups(allowedTabs) {
  return GROUPS
    .map(group => ({ ...group, tabs: group.tabs.filter(tab => allowedTabs.includes(tab)) }))
    .filter(group => group.tabs.length > 0)
}
