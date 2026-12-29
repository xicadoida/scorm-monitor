// Regras de tela da aba Trilhas: estado de publicação, lista editável, opções dos filtros e o
// formulário da trilha. Puro: sem React nem DOM; não chama a API nem decide permissão
// (utils/roles.js).
import { countByOption } from '../../utils/catalogFilters.js'
import { validateImageLink } from '../../utils/eventImages.js'

/** Selo de cada valor de `publication`. */
export const PUBLICATION_BADGES = {
  published: { label: 'Publicada', tone: 'ok' },
  hidden: { label: 'Oculta', tone: 'warn' },
  pending: { label: 'Pendente', tone: 'neutral' },
}

/** Valores de `course_relation` e o rótulo de cada um. */
export const COURSE_RELATIONS = [
  ['free', 'Ordem livre'],
  ['sequential', 'Em sequência'],
  ['prerequisites', 'Pré-requisitos por curso'],
]

/** Rótulo da relação entre os cursos; sem valor gravado, ordem livre. */
export function relationLabel(value) {
  return (COURSE_RELATIONS.find(([key]) => key === value) ?? COURSE_RELATIONS[0])[1]
}

/**
 * Rota do catálogo que acompanha `GET /tracks`. `GET /catalog/trails` só devolve as publicadas,
 * então quem escreve lê a exportação, que a API só entrega ao mestre e ao delegado e que traz também
 * as ocultas, as pendentes, as sem curso ativo e as áreas com os perfis. A consulta só recebe
 * trilhas publicadas e não passa na exportação.
 * @param {ReturnType<import('../../utils/roles.js').panelAccess>} access
 * @returns {string}
 */
export function catalogPath(access) {
  return access.readOnly ? '/catalog/trails' : '/catalog/export'
}

/**
 * Indexa o estado de publicação pelo código da trilha.
 * @param {{trails: object[]}|null} data resposta de `catalogPath`
 * @returns {Map<string, string>|null} `publication` por código; null se a resposta não serve
 */
export function publicationByCode(data) {
  const trails = data?.trails
  return Array.isArray(trails) ? new Map(trails.map(trail => [trail.code, trail.publication])) : null
}

/**
 * Áreas e perfis que aparecem nas trilhas, pela mesma regra de área do catálogo do aluno.
 * @param {object[]} tracks `tracks` de `GET /tracks`
 * @returns {{areas: string[], profiles: string[]}} em ordem alfabética
 */
export function filterOptions(tracks) {
  const counts = countByOption(tracks)
  const names = byName => Object.keys(byName).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return { areas: names(counts.areas), profiles: names(counts.profiles) }
}

/** `1 curso`, `3 cursos`. */
export function coursesLabel(count) {
  return `${count} ${count === 1 ? 'curso' : 'cursos'}`
}

const areaOfTrack = (areas, code) => areas.find(area => area.trails.includes(code))

/** Perfis ligados à trilha, pelo percurso (`path`) de cada perfil das áreas. */
const profilesOfTrack = (areas, code) =>
  areas.flatMap(area => area.profiles).filter(profile => profile.path.includes(code))

/**
 * Trilhas que o painel edita: as da exportação, inclusive as que `GET /tracks` omite por não terem
 * curso ativo. Trilha de evento fica de fora: trilhas só existem no IAClube.
 * @param {{trails: object[], areas: object[]}} exported resposta de `GET /catalog/export`
 * @param {object[]} listed `tracks` de `GET /tracks`, de onde vem a contagem de cursos
 * @returns {object[]} no formato de `GET /tracks`, em ordem de nome
 */
export function writerTracks(exported, listed) {
  const byCode = new Map(listed.map(track => [track.code, track]))
  return exported.trails
    .filter(trail => !trail.event)
    .map(trail => ({
      code: trail.code,
      name: trail.name,
      courses_count: byCode.get(trail.code)?.courses_count ?? 0,
      area: areaOfTrack(exported.areas, trail.code)?.name ?? null,
      areas: byCode.get(trail.code)?.areas ?? [],
      profiles: byCode.get(trail.code)?.profiles
        ?? profilesOfTrack(exported.areas, trail.code).map(profile => profile.name).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

/**
 * Valores iniciais da janela da trilha.
 * @param {?object} detail resposta de `GET /tracks/{code}`; sem ela, trilha nova
 * @param {object[]} areas `areas` da exportação
 */
export function trackForm(detail, areas) {
  if (!detail) {
    return { code: '', name: '', area: '', profiles: [], course_relation: 'free', description: '', image_url: '', courses: [] }
  }
  return {
    code: detail.code,
    name: detail.name,
    area: areaOfTrack(areas, detail.code)?.slug ?? '',
    profiles: profilesOfTrack(areas, detail.code).map(profile => profile.code),
    course_relation: detail.course_relation || 'free',
    description: detail.description || '',
    image_url: detail.image_url || '',
    courses: detail.courses.map(course => course.course_code),
  }
}

/**
 * Perfis ligados à trilha que a janela não consegue mostrar (área inativa ou sem área).
 * @returns {string[]} nomes; a API os desliga se `profiles` for enviado
 */
export function hiddenProfiles(detail, areas) {
  if (!detail) return []
  const shown = new Set(profilesOfTrack(areas, detail.code).map(profile => profile.name))
  return detail.target_audience.map(profile => profile.name).filter(name => !shown.has(name))
}

/**
 * Corpo de `POST /tracks` (sem `initial`) ou de `PUT /tracks/{code}`. Na edição vai só o que mudou:
 * o que não vai, inclusive tema, competências, cursos previstos e acesso, a API mantém. Na criação,
 * o que veio de um JSON e o formulário não edita (`form.extra`) vai como chaves do corpo.
 * @param {ReturnType<typeof trackForm>} form
 * @param {?ReturnType<typeof trackForm>} initial
 */
export function trackPayload(form, initial) {
  const current = { ...form, code: form.code.trim(), name: form.name.trim(), image_url: form.image_url.trim() }
  if (!initial) {
    const { description, image_url, extra, ...required } = current
    return { ...required, ...extra, ...(description.trim() && { description }), ...(image_url && { image_url }) }
  }
  return Object.fromEntries(Object.entries(current).filter(([key, value]) =>
    key !== 'code' && JSON.stringify(value) !== JSON.stringify(initial[key])))
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024

/**
 * Motivo para não enviar a trilha, ou texto vazio.
 * @param {ReturnType<typeof trackForm>} form
 * @param {object} options
 * @param {?ReturnType<typeof trackForm>} options.initial nulo na trilha nova
 * @param {?{size: number, type: string}} options.file imagem escolhida
 * @param {boolean} options.allowSvg só o mestre envia SVG
 */
export function trackRefusal(form, { initial, file, allowSvg }) {
  if (!form.name.trim()) return 'Informe o nome da trilha'
  if (!initial) {
    if (!form.code.trim()) return 'Informe o código da trilha'
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(form.code.trim())) {
      return 'Informe um código sem espaços, com até 100 letras, números, _ ou -.'
    }
  }
  if (!form.area) return 'Selecione a área de conhecimento'
  if (form.profiles.length === 0) return 'Selecione pelo menos um perfil'
  if (form.courses.length === 0) return 'Adicione pelo menos um curso à trilha'
  // Conferida aqui porque a imagem vai depois de a trilha estar gravada.
  if (file && file.size > MAX_IMAGE_BYTES) return 'Imagem: o arquivo deve ter no máximo 2 MiB.'
  if (file?.type === 'image/svg+xml' && !allowSvg) return 'Imagem: só o administrador mestre envia SVG.'
  // Link que já estava gravado não impede salvar o resto.
  const link = form.image_url.trim()
  if (link && link !== initial?.image_url) {
    const checked = validateImageLink(link)
    if (!checked.ok) return `Imagem: ${checked.message}`
  }
  return ''
}
