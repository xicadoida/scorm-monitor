// Regras de tela da matriz "O que cada cargo pode": colunas, textos de cada célula, cascata das
// dependências e o corpo do pedido. Não toca em React nem no DOM. O teto e o que está ligado vêm de
// `GET /roles/permissions` (`cells`); nada aqui decide permissão.

/** Colunas na ordem da tela; `personalData` marca a que dá acesso a dado pessoal. */
export const PERMISSION_COLUMNS = [
  { key: 'painel', label: 'Ver o painel' },
  { key: 'editar', label: 'Criar e editar cursos, trilhas e eventos' },
  { key: 'scorm', label: 'Baixar o pacote SCORM' },
  { key: 'contas', label: 'Contas de aluno' },
  { key: 'freq', label: 'Ver frequência e progresso' },
  { key: 'lanca', label: 'Lançar frequência' },
  { key: 'pessoal', label: 'Dado pessoal (e-mail, convites, acessos)', personalData: true },
  { key: 'coment', label: 'Comentários dos cursos' },
  { key: 'conceder', label: 'Conceder e revogar cargos' },
]

// Coluna que só fica ligada com a outra ligada (dependente: exigida), como na API.
const DEPENDENCIES = { editar: 'painel', contas: 'painel', lanca: 'freq' }

/** Chave do mestre, que a API não lista porque nada dele se altera. */
export const MASTER = 'master'

/** Até onde cada cargo vale, em texto. */
export const ROLE_SCOPES = {
  [MASTER]: 'fixo, vem da configuração do servidor',
  admin_delegado: 'plataforma',
  admin_evento: 'um evento por concessão',
  consulta: 'plataforma, só leitura',
  professor: 'um evento por concessão',
  empresa: 'um evento por concessão',
}

const YES = 'Sim'
const NO = 'Não'
/** Texto que vem junto com `freq`: não tem interruptor nem cadeado. */
const NAME_ONLY = 'Só o nome'
const OWN_EVENTS = 'Só dos seus eventos'
const OWN_EVENT = 'Do seu evento'

// Um texto por coluna, na ordem de PERMISSION_COLUMNS.
const row = (...texts) => Object.fromEntries(PERMISSION_COLUMNS.map((column, index) => [column.key, texts[index]]))

const CELL_TEXTS = {
  [MASTER]: row(YES, YES, YES, YES, YES, YES, YES, 'Moderar', YES),
  admin_delegado: row(YES, YES, NO, 'Menos contas protegidas', YES, YES, YES, 'Moderar', NO),
  admin_evento: row(OWN_EVENTS, OWN_EVENTS, NO, NO, OWN_EVENTS, OWN_EVENTS, OWN_EVENTS, 'Moderar', NO),
  consulta: row('Sem Acessos e perfis', NO, NO, NO, YES, NO, NAME_ONLY, NO, NO),
  professor: row(NO, NO, NO, NO, OWN_EVENT, 'Se o mestre liberar', NAME_ONLY, 'Escrever', NO),
  empresa: row(NO, NO, NO, NO, OWN_EVENT, NO, NAME_ONLY, NO, NO),
}

const inOrder = keys => PERMISSION_COLUMNS.map(column => column.key).filter(key => keys.has(key))

/**
 * Diz como desenhar o poder de um cargo.
 *
 * @param {string} role chave do cargo (ou `MASTER`)
 * @param {string} column chave da coluna
 * @param {{editable: boolean, on: boolean}} [cell] a célula da API; o mestre não tem
 * @returns {{kind: 'switch'|'locked'|'fixed', text: string}} `switch` tem interruptor; `locked` está
 *   acima do teto; `fixed` é texto sem interruptor (o mestre e "Só o nome")
 */
export function powerView(role, column, cell) {
  const text = CELL_TEXTS[role]?.[column] ?? NO
  if (role === MASTER) return { kind: 'fixed', text }
  if (cell?.editable) return { kind: 'switch', text }
  return text === NAME_ONLY ? { kind: 'fixed', text } : { kind: 'locked', text: NO }
}

/** Texto da célula na tabela de leitura; poder do teto que foi retirado aparece "Desligado". */
export function cellText(role, column, cell) {
  const view = powerView(role, column, cell)
  return view.kind === 'switch' && !cell.on ? 'Desligado' : view.text
}

/** Colunas do teto que estão desligadas no cargo. */
export function offColumns(cells) {
  return PERMISSION_COLUMNS.map(column => column.key)
    .filter(key => cells[key]?.editable && !cells[key].on)
}

/**
 * Liga ou desliga uma coluna levando junto as dependências: desligar a exigida desliga quem depende
 * dela; ligar a dependente liga a exigida.
 *
 * @param {string[]} off colunas desligadas
 * @param {string} column coluna mexida
 * @param {boolean} turnOn
 * @returns {string[]} colunas desligadas depois da mudança, na ordem da tela; pode trazer coluna
 *   fora do teto do cargo, que `toRequestBody` tira
 */
export function cascade(off, column, turnOn) {
  const next = new Set(off)
  if (turnOn) {
    next.delete(column)
    next.delete(DEPENDENCIES[column])
  } else {
    next.add(column)
    for (const [dependent, required] of Object.entries(DEPENDENCIES)) {
      if (required === column) next.add(dependent)
    }
  }
  return inOrder(next)
}

/** Corpo de `PUT /roles/permissions/{role}`: a lista completa, só com colunas do teto em `cells`. */
export function toRequestBody(off, cells) {
  return { off: inOrder(new Set(off.filter(key => cells[key]?.editable))) }
}

/** O cargo da API como fica com as colunas `off` desligadas. */
export function withOff(role, off) {
  const cells = Object.fromEntries(Object.entries(role.cells).map(([key, cell]) =>
    [key, { ...cell, on: cell.editable && !off.includes(key) }]))
  return { ...role, cells }
}

/** Conta os interruptores do cargo: `{on: ligados, total: possíveis}`. */
export function countPowers(role) {
  const switches = Object.values(role.cells).filter(cell => cell.editable)
  return { on: switches.filter(cell => cell.on).length, total: switches.length }
}
