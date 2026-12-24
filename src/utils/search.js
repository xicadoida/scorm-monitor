// Comparação das barras de pesquisa (catálogo de cursos e de trilhas, Minha jornada): acerto por nome,
// código e palavras soltas, sem acento nem maiúscula, com ordem por relevância. Sem React nem DOM, para
// testar com Node. Não olha o conteúdo dos cursos, não filtra por área ou situação e não pagina.

/**
 * Deixa o texto comparável: minúsculas, sem acentos e com um espaço só entre as palavras.
 * @param {unknown} text ausente vira ""
 * @returns {string}
 */
export function normalizeSearch(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

/** Código comparável: sem nenhum espaço, para "T 4" valer "T4". */
function normalizeCode(code) {
  return normalizeSearch(code).replaceAll(" ", "")
}

/** Grupo de relevância do item (menor vem antes), ou null se ele não for um acerto. */
function relevance({ name, code, parentCodes = [] }, needle) {
  const title = normalizeSearch(name)
  const ownCode = normalizeCode(code)
  const wanted = needle.replaceAll(" ", "")

  if (ownCode === wanted) return 0
  if (parentCodes.some(parent => normalizeCode(parent) === wanted)) return 1
  if (title.startsWith(needle)) return 2

  const contains = ownCode.includes(wanted) ||
    needle.split(" ").every(word => title.includes(word) || ownCode.includes(word))
  return contains ? 3 : null
}

/** Cartões do catálogo (curso e trilha) trazem `title` e `code`. */
function readCard(card) {
  return { name: card.title, code: card.code }
}

/**
 * Filtra pela consulta e ordena por relevância: código exato; item de um pai cujo código é a consulta;
 * nome que começa com ela; nome ou código que a contém, ou que têm todas as palavras dela em qualquer
 * ordem. Dentro de cada grupo vale a ordem recebida.
 * @param {Array} items
 * @param {string} query vazia (ou só espaços) devolve tudo, na ordem recebida
 * @param {(item: any) => {name?: string, code?: string, parentCodes?: string[]}} [read] onde estão o nome e
 *   o código de cada item (padrão: `title` e `code`). `parentCodes` são códigos que também trazem o item,
 *   só quando digitados por inteiro (as trilhas de um curso)
 * @returns {Array} nova lista com os mesmos objetos
 * @example searchItems([{ title: "Ética e privacidade com IA", code: "c2" }], "ia etica")
 */
export function searchItems(items, query, read = readCard) {
  const needle = normalizeSearch(query)
  if (!needle) return [...items]

  return items
    .map(item => ({ item, group: relevance(read(item), needle) }))
    .filter(entry => entry.group !== null)
    .sort((a, b) => a.group - b.group)
    .map(entry => entry.item)
}
