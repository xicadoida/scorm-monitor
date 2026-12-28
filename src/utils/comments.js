// Regras de tela dos comentários de curso: opções, filtro e textos. Quem pode ler, escrever ou
// ocultar é decidido pela API; aqui não há React nem DOM.

export const COMMENT_MAX_LENGTH = 1000

/** Assunto do comentário (`about` da API), na ordem da tela. */
export const ABOUT_LABELS = {
  curso: 'Curso todo',
  essentials: 'Essentials',
  hands_on: 'Hands On',
}

/** Quem lê o comentário (`visibility` da API). */
export const VISIBILITY_LABELS = {
  admin: 'Só administradores',
  public: 'Público (também para os alunos)',
}

/** Formulário em branco: todo comentário novo começa como administrativo. */
export const NEW_COMMENT = Object.freeze({ body: '', about: 'curso', visibility: 'admin' })

/** Filtro limpo; texto vazio em um critério significa "todos". */
export const EMPTY_COMMENT_FILTERS = Object.freeze({ audience: '', about: '', author: '' })

// "Quem vê" olha o resultado: o oculto não é visto pelo professor nem pelo aluno, então não conta
// como público nem como administrativo.
const AUDIENCES = {
  admin: comment => !comment.hidden && comment.visibility === 'admin',
  public: comment => !comment.hidden && comment.visibility === 'public',
  hidden: comment => Boolean(comment.hidden),
}

/**
 * Lista as opções de "Quem vê" do menu Filtrar, sem a opção "Todos".
 * @param {boolean} canModerate `can_moderate` da API; só quem modera recebe comentários ocultos
 * @returns {Array<{value: 'admin'|'public'|'hidden', label: string}>}
 */
export function audienceOptions(canModerate) {
  const options = [
    { value: 'admin', label: 'Só administradores' },
    { value: 'public', label: 'Públicos' },
  ]
  return canModerate ? [...options, { value: 'hidden', label: 'Ocultos' }] : options
}

/**
 * Aplica os três critérios juntos, mantendo a ordem recebida.
 * @param {Array<object>} comments `comments` de `GET /courses/{código}/comments`
 * @param {{audience: string, about: string, author: string}} filters ver `EMPTY_COMMENT_FILTERS`
 * @returns {Array<object>}
 */
export function filterComments(comments, { audience, about, author }) {
  return comments.filter(comment =>
    (!audience || AUDIENCES[audience](comment))
    && (!about || comment.about === about)
    && (!author || comment.author_name === author))
}

/**
 * Lista os nomes dos autores, sem repetir, em ordem alfabética. A API não dá o código do autor,
 * então duas pessoas de mesmo nome aparecem como uma opção só.
 * @param {Array<{author_name: string}>} comments
 * @returns {string[]}
 */
export function commentAuthors(comments) {
  return [...new Set(comments.map(comment => comment.author_name))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }))
}

/**
 * Formata a data do comentário no horário do navegador.
 * @param {string} value data da API, em UTC e sem fuso no texto
 * @returns {string} ex.: "27/12/2026, 09:30"; vazio se a data for inválida
 */
export function formatCommentDate(value) {
  const text = String(value || '')
  const date = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(text) ? text : `${text}Z`)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

/**
 * Extrai o texto de uma recusa da API (`message`, `detail` em texto ou o erro de validação).
 * @param {object | null} data corpo JSON da resposta
 * @param {string} fallback usado quando a resposta não traz texto em português
 * @returns {string}
 */
export function apiErrorMessage(data, fallback) {
  if (data?.message) return data.message
  if (typeof data?.detail === 'string') return data.detail
  // Só o erro levantado pelas regras do backend está em português; os do Pydantic, não.
  const message = Array.isArray(data?.detail) ? data.detail[0]?.msg : ''
  return message?.startsWith('Value error, ') ? message.slice('Value error, '.length) : fallback
}
