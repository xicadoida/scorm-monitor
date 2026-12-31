// Aba Cursos do painel: cartões com busca e arquivados, a janela do curso e `Novo curso`. Não chama
// as rotas de escrita nem decide permissão: recebe as ações de AdminPage e o `access` de
// utils/roles.js. Só lê: as trilhas de cada curso e as opções de ferramenta e de trilha.
import { useEffect, useState } from 'react'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminButton from '../../components/admin/AdminButton'
import { CourseCover } from '../../components/admin/CourseFields'
import { COURSE_FILES_DENIED } from '../../components/admin/courseRules.js'
import CourseWindow from '../../components/admin/CourseWindow'
import { adminRequest } from '../../components/admin/adminRequest.js'
import NewCourseWindow from '../../components/admin/NewCourseWindow'
import { seesTracks } from '../../utils/adminHome'

/**
 * Nomes das trilhas por código de curso (`GET /tracks` e `GET /tracks/{code}`). `complete` só é
 * true quando todas as fichas responderam: sem isso, não dá para afirmar que um curso não tem trilha.
 * `courses` muda a cada gravação, e a leitura é refeita; `version`, a cada nova tentativa. `failure` é
 * a primeira falha da última leitura.
 */
function useCourseTracks(API_URL, enabled, courses, version) {
  const [tracks, setTracks] = useState({ byCode: new Map(), complete: false, failure: null })

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    const get = path => adminRequest(`${API_URL}${path}`)
    async function load() {
      const listResult = await get('/tracks')
      const list = listResult.data?.tracks
      if (!Array.isArray(list)) {
        if (!cancelled) setTracks(current => ({ ...current, failure: listResult.failure ?? null }))
        return
      }
      const details = await Promise.all(list.map(track => get(`/tracks/${encodeURIComponent(track.code)}`)))
      const byCode = new Map()
      details.forEach(({ data: detail }, index) => {
        for (const course of detail?.courses ?? []) {
          byCode.set(course.course_code, [...(byCode.get(course.course_code) ?? []), list[index].name])
        }
      })
      const complete = details.every(({ data }) => Array.isArray(data?.courses))
      const failure = details.find(detail => detail.failure)?.failure ?? null
      if (!cancelled) setTracks({ byCode, complete, failure })
    }
    load()
    return () => { cancelled = true }
  }, [API_URL, enabled, courses, version])

  return tracks
}

/**
 * O que as janelas de curso oferecem para escolher: `tools`, o catálogo de ferramentas, e `trails`,
 * `[{code, name}]` das trilhas da plataforma, inclusive as sem curso. null enquanto não houver
 * resposta, e `trails` sempre para quem não altera trilha. `failure` é a primeira falha da última
 * leitura.
 */
function useCourseOptions(API_URL, withTrails, version) {
  const [tools, setTools] = useState(null)
  const [trails, setTrails] = useState(null)
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    let cancelled = false
    // Sem a lista, a janela não oferece a escolha.
    async function get(path, keep) {
      const { data, failure: refused } = await adminRequest(`${API_URL}${path}`)
      if (!cancelled && Array.isArray(data)) keep(data)
      return refused
    }
    const requests = [get('/courses/tools', setTools)]
    // `GET /tracks` omite trilha sem curso ativo; a exportação traz todas.
    if (withTrails) requests.push(get('/catalog/export/trails', data => setTrails(data.filter(trail => !trail.event))))
    Promise.all(requests).then(failures => { if (!cancelled) setFailure(failures.find(Boolean) ?? null) })
    return () => { cancelled = true }
  }, [API_URL, withTrails, version])

  return { tools, trails, failure }
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {boolean} props.inEvent a sessão está num ambiente de evento
 * @param {object[]} props.courses resposta de GET /courses
 * @param {object[]} props.events resposta de GET /events
 * @param {boolean} props.creating a janela `Novo curso` está aberta
 * @param {(open: boolean) => void} props.onCreatingChange
 * @param {?string} props.openCode curso com a janela aberta
 * @param {(code: ?string) => void} props.onOpenChange
 * @param {boolean} [props.focusTracks] a janela do curso abre na parte de trilhas
 * @param {object} props.actions escritas de AdminPage: `create(course)`, `createPending(course)`,
 *   `update(code, payload)`, `saveContent(code, content)`, `setActive(course, active)`, `archive(course)` e
 *   `replaceFile(course, file)`; para o arquivo, também `downloadFile(course)` e `isDownloading(code)`
 */
function CursosTab({ API_URL, access, inEvent, courses, events, creating, onCreatingChange, openCode, onOpenChange, focusTracks, actions }) {
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  // Muda no `Tentar de novo`, para trilhas e ferramentas serem lidas outra vez.
  const [version, setVersion] = useState(0)
  const trackData = useCourseTracks(API_URL, seesTracks(access, inEvent), courses, version)
  const options = useCourseOptions(API_URL, access.shows.platformContent && !access.readOnly, version)
  // Recusa de uma ficha (trilha restrita para a consulta) é esperada; só falha que passa é avisada.
  const partFailure = [trackData.failure, options.failure].find(failure => failure?.retryable)
  const canCreate = access.shows.courseFiles && !access.readOnly

  const eventName = id => events.find(event => event.id === id)?.name || 'Público'
  // A trilha só devolve curso ativo, e à consulta só os publicados: para os outros, a ausência não
  // diz nada.
  const tracksOf = course => ({
    names: trackData.byCode.get(course.course_code) ?? [],
    complete: trackData.complete && course.active && (!access.readOnly || course.publication === 'published'),
  })
  // Eventos ao alcance de escrita; são os que os formulários oferecem.
  const scopedEvents = events.filter(event => access.coversEvent(event.id))

  const query = search.trim().toLowerCase()
  const shown = courses
    .filter(course => showArchived || course.active)
    .filter(course => !query || [course.title, course.course_code, course.tool, eventName(course.event_id)]
      .some(value => (value || '').toLowerCase().includes(query)))
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
  const openCourse = courses.find(course => course.course_code === openCode)

  return (
    <>
      <div className="adm-chips">
        <input className="adm-input adm-course-search" aria-label="Pesquisar cursos" value={search}
          placeholder="Pesquisar por título, código, evento ou ferramenta" onChange={event => setSearch(event.target.value)} />
        <label className="adm-check">
          <input type="checkbox" checked={showArchived} onChange={event => setShowArchived(event.target.checked)} /> Mostrar arquivados
        </label>
        <span className="adm-muted adm-chips-action">{shown.length} {shown.length === 1 ? 'curso' : 'cursos'}</span>
        {canCreate && <AdminButton variant="accent" onClick={() => onCreatingChange(true)}>+ Novo curso</AdminButton>}
      </div>
      {!access.shows.courseFiles && <p className="adm-muted">{COURSE_FILES_DENIED}</p>}
      {partFailure && (
        <p role="alert" className="adm-warning">
          Trilhas e ferramentas dos cursos podem estar incompletas. {partFailure.message}{' '}
          <button type="button" className="adm-link" onClick={() => setVersion(value => value + 1)}>Tentar de novo</button>
        </p>
      )}

      {courses.length === 0 ? (
        <p className="adm-muted">Nenhum curso cadastrado.</p>
      ) : shown.length === 0 ? (
        <p className="adm-muted">Nenhum curso encontrado nesta visualização. Use Mostrar arquivados para consultar o histórico.</p>
      ) : (
        <div className="adm-courses">
          {shown.map(course => {
            const tracks = tracksOf(course)
            return (
              <button key={course.id} type="button" className="adm-course" onClick={() => onOpenChange(course.course_code)}>
                <CourseCover tool={course.tool} hours={course.duration_hours} />
                <span className="adm-course-body">
                  <strong>{course.title}</strong>
                  <span className="adm-muted">{course.course_code}</span>
                  <span className="adm-badges">
                    <AdminBadge>{eventName(course.event_id)}</AdminBadge>
                    {!course.active && <AdminBadge tone="warn">Arquivado</AdminBadge>}
                  </span>
                  <span className="adm-course-foot">
                    <span className="adm-badges">
                      {tracks.names.map(name => <AdminBadge key={name}>{name}</AdminBadge>)}
                      {tracks.names.length === 0 && tracks.complete && <AdminBadge>Sem trilha</AdminBadge>}
                    </span>
                    <span className="adm-course-cta">Acessar</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {openCourse && (
        <CourseWindow
          key={openCourse.course_code}
          API_URL={API_URL}
          access={access}
          course={openCourse}
          eventName={eventName(openCourse.event_id)}
          tracks={tracksOf(openCourse)}
          events={scopedEvents}
          tools={courses.map(course => course.tool)}
          options={options}
          actions={actions}
          focusTracks={focusTracks}
          onClose={() => onOpenChange(null)}
        />
      )}
      {creating && canCreate && (
        <NewCourseWindow courses={courses} events={scopedEvents} options={options} onCreate={actions.create}
          onCreatePending={actions.createPending} onClose={() => onCreatingChange(false)} />
      )}
    </>
  )
}

export default CursosTab
