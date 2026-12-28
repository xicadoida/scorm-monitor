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
  const date = commentDate(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// A API manda a data em UTC e sem fuso no texto.
function commentDate(value) {
  const text = String(value || '')
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(text) ? text : `${text}Z`)
}

/**
 * Conta quantos comentários uma opção do menu Filtrar traria, mantidos os outros dois critérios.
 * @param {Array<object>} comments lista sem filtro
 * @param {{audience: string, about: string, author: string}} filters filtro atual
 * @param {'audience'|'about'|'author'} field critério da opção
 * @param {string} value valor da opção; vazio é "todos"
 * @returns {number}
 */
export function countFilterOption(comments, filters, field, value) {
  return filterComments(comments, { ...filters, [field]: value }).length
}

/**
 * Junta os comentários das versões mostradas no pop-up do curso (uma, ou as duas do par), do mais
 * novo ao mais antigo. Versão sem resposta (403 ou falha de rede) fica de fora.
 * @param {Array<{course_code: string, data: object | null}>} responses uma entrada por curso, com o
 *   corpo de `GET /courses/{código}/comments` ou `null`
 * @returns {{loaded: boolean, comments: Array<object>, writableCodes: string[], moderatedCodes: string[]}}
 *   `loaded`: alguma versão respondeu. `comments`: cada item ganha o `course_code` de onde veio.
 *   `writableCodes` e `moderatedCodes`: cursos com `can_write` e com `can_moderate`.
 */
export function mergeCourseComments(responses) {
  const loaded = responses.filter(response => response.data)
  const codes = field => loaded.filter(response => response.data[field]).map(response => response.course_code)
  return {
    loaded: loaded.length > 0,
    comments: loaded
      .flatMap(({ course_code, data }) => data.comments.map(comment => ({ ...comment, course_code })))
      .sort((a, b) => commentDate(b.created_at) - commentDate(a.created_at) || b.id - a.id),
    writableCodes: codes('can_write'),
    moderatedCodes: codes('can_moderate'),
  }
}

/**
 * Diz se o pop-up mostra o balão de comentários: quem só lê precisa ter o que ler; quem escreve ou
 * modera vê o balão mesmo com a lista vazia.
 * @param {ReturnType<typeof mergeCourseComments> | null} merged `null` enquanto carrega
 * @returns {boolean}
 */
export function showsCommentBubble(merged) {
  return Boolean(merged?.loaded)
    && (merged.comments.length > 0 || merged.writableCodes.length > 0 || merged.moderatedCodes.length > 0)
}

/**
 * Lista os assuntos que o professor pode escolher ao escrever no pop-up, cada um com o curso que
 * recebe o comentário: "Curso todo" vai para a primeira versão em que ele escreve; "Essentials" e
 * "Hands On", para a própria versão, se ele escreve nela.
 * @param {Array<{course_code: string, pair_role?: string | null}>} courses cursos do pop-up, na ordem da tela
 * @param {string[]} writableCodes ver `mergeCourseComments`
 * @returns {Array<{about: keyof typeof ABOUT_LABELS, course_code: string}>} vazio se ele não escreve
 */
export function writeAboutOptions(courses, writableCodes) {
  const writable = courses.filter(course => writableCodes.includes(course.course_code))
  if (writable.length === 0) return []
  return [
    { about: 'curso', course_code: writable[0].course_code },
    ...writable
      // O `pair_role` da versão tem os mesmos valores do assunto: "essentials" e "hands_on".
      .filter(course => ['essentials', 'hands_on'].includes(course.pair_role))
      .map(course => ({ about: course.pair_role, course_code: course.course_code })),
  ]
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
