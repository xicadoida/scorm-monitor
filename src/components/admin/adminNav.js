// Navegação do painel: rótulos das abas e grupos da barra. Não decide quem vê
// cada aba: isso é de `panelAccess` (utils/roles.js).

/** Rótulo de cada aba, pela chave que `panelAccess().tabs` devolve. */
export const ADMIN_TAB_LABELS = {
  inicio: 'Início',
  alunos: 'Alunos',
  cursos: 'Cursos',
  trilhas: 'Trilhas',
  turmas: 'Turmas e matrículas',
  frequencia: 'Frequência',
  eventos: 'Eventos',
  acessos: 'Acessos e perfis',
  regras: 'Regras automáticas',
}

// `direct`: o grupo é o próprio botão da aba, sem menu.
const GROUPS = [
  { key: 'inicio', label: 'Início', tabs: ['inicio'], direct: true },
  { key: 'pessoas', label: 'Pessoas', tabs: ['alunos', 'turmas', 'eventos', 'frequencia'] },
  { key: 'conteudo', label: 'Conteúdo', tabs: ['cursos', 'trilhas'] },
  { key: 'acompanhamento', label: 'Acompanhamento', tabs: ['acessos'] },
  { key: 'automacao', label: 'Automação', tabs: ['regras'] },
]

/**
 * Devolve os grupos da barra só com as abas permitidas; grupo sem nenhuma não vem.
 * @param {string[]} allowedTabs `panelAccess().tabs`
 * @returns {Array<{key: string, label: string, tabs: string[], direct?: boolean}>}
 */
export function adminNavGroups(allowedTabs) {
  return GROUPS
    .map(group => ({ ...group, tabs: group.tabs.filter(tab => allowedTabs.includes(tab)) }))
    .filter(group => group.tabs.length > 0)
}
