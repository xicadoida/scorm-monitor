// Organiza a resposta de `GET /tracks/{code}` no que a tela da trilha mostra: ficha em grupos e lista
// de cursos. Sem React nem DOM, para testar com Node. Não busca dados.

/** Texto limpo ou "" quando o valor não é texto utilizável. */
function cleanText(value) {
  return typeof value === "string" ? value.trim() : ""
}

/**
 * Limpa as frases de competência de saída: sem espaços nas pontas, sem "." nem ";" no fim e sem item
 * vazio. A ordem é a recebida.
 * @param {string[]} [phrases]
 * @returns {string[]}
 */
function competencyItems(phrases) {
  if (!Array.isArray(phrases)) return []
  return phrases.map(phrase => cleanText(phrase).replace(/[\s.;]+$/, "")).filter(Boolean)
}

/**
 * Junta as frases de competência de saída num texto corrido, separadas por "; " e com ponto final.
 * A pontuação que a frase já traz no fim sai, para não dobrar.
 * @param {string[]} [phrases]
 * @returns {string} "" se não houver frase
 */
export function joinCompetencies(phrases) {
  const parts = competencyItems(phrases)
  return parts.length > 0 ? `${parts.join("; ")}.` : ""
}

/**
 * Agrupa os cursos da trilha em itens da lista: o par Essentials e Hands On vira um item só, na
 * posição do primeiro dos dois; curso sem `pair_key` fica sozinho. O par é reconhecido só pelo
 * `pair_key` que a API manda, nunca pelo título.
 * @param {object[]} [courses] `courses` de `GET /tracks/{code}`, na ordem da trilha
 * @returns {Array<{key: string, title: string, courses: object[]}>} `key` é o `course_code` do
 *   primeiro curso do item na trilha; `title` é o `pair_name` do par ou o título do curso sozinho;
 *   `courses` traz os objetos da API, com a versão Essentials antes da Hands On.
 */
export function groupCoursePairs(courses) {
  const items = []
  const byPair = new Map()

  for (const course of Array.isArray(courses) ? courses.filter(Boolean) : []) {
    const item = course.pair_key ? byPair.get(course.pair_key) : undefined
    if (item) {
      // Essentials fica à esquerda no pop-up, qualquer que seja a ordem na trilha.
      if (course.pair_role === "essentials") item.courses.unshift(course)
      else item.courses.push(course)
      continue
    }

    const created = {
      key: course.course_code,
      title: (course.pair_key && course.pair_name) || course.title,
      courses: [course]
    }
    if (course.pair_key) byPair.set(course.pair_key, created)
    items.push(created)
  }

  return items
}

/**
 * Monta os dados da tela de uma trilha. Grupo da ficha sem dado não entra em `groups`.
 * @param {object} track resposta de `GET /tracks/{code}`; campos ausentes são tolerados
 * @returns {{code: string, name: string, groups: object[], courses: object[], items: object[]}}
 *   `groups` vem na ordem da tela, cada um com `key` (nome do campo na API), `label` e o seu valor:
 *   `theme` → `value` (texto); `target_audience` → `profiles` ([{name, area}], `area` nula se o perfil
 *   não tiver); `prerequisite` → `code` (código da trilha exigida); `exit_competencies` → `items`
 *   (uma frase por tópico) e `text` (as mesmas frases num texto corrido).
 *   `courses` são os objetos da API, na ordem recebida; `items` são os mesmos cursos agrupados por
 *   `groupCoursePairs`, que é o que a lista mostra.
 */
export function buildTrackDetail(track) {
  const safe = track ?? {}
  const courses = Array.isArray(safe.courses) ? safe.courses.filter(Boolean) : []
  const theme = cleanText(safe.theme)
  const profiles = (Array.isArray(safe.target_audience) ? safe.target_audience : [])
    .map(profile => ({ name: cleanText(profile?.name), area: cleanText(profile?.area) || null }))
    .filter(profile => profile.name)
  const prerequisite = cleanText(safe.prerequisite)
  const competencies = competencyItems(safe.exit_competencies)

  const groups = [
    theme && { key: "theme", label: "Tema", value: theme },
    profiles.length > 0 && { key: "target_audience", label: "Público-alvo", profiles },
    prerequisite && { key: "prerequisite", label: "Pré-requisito", code: prerequisite },
    competencies.length > 0 && {
      key: "exit_competencies",
      label: "Competência de saída",
      items: competencies,
      text: joinCompetencies(competencies)
    }
  ].filter(Boolean)

  return {
    code: cleanText(safe.code),
    name: cleanText(safe.name),
    groups,
    courses,
    items: groupCoursePairs(courses)
  }
}
