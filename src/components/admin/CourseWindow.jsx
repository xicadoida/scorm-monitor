// Janela de um curso: visão do administrador, prévia do aluno e `Editar curso`, na mesma janela. Lê
// `GET /courses/{code}/panel`; não chama as rotas de escrita nem decide permissão: recebe as ações e
// o `access` de utils/roles.js.
import { useEffect, useRef, useState } from 'react'
import CourseComments from '../CourseComments'
import AdminBadge from './AdminBadge'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminStat from './AdminStat'
import AdminWindow from './AdminWindow'
import { adminRequest } from './adminRequest.js'
import LoadFailure from './LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import PencilIcon from './PencilIcon'
import { ChapterFields, CourseTrackFields, LinkTrackForm } from './CourseContentFields'
import { ChapterList, CourseCover, CourseFields, CoursePreview, DownloadFileButton, ReplaceFileButton, RetentionChart } from './CourseFields'
import { COURSE_FILES_DENIED, contentChanges, courseFieldsRefusal, initialToolChoice } from './courseRules.js'

/** Capítulos, retenção, ferramenta, trilhas e contagens do curso; `version` muda para ler de novo. */
function useCoursePanel(API_URL, code, version) {
  const [state, setState] = useState({ data: null, failed: false, failure: null })

  useEffect(() => {
    let cancelled = false
    adminRequest(`${API_URL}/courses/${encodeURIComponent(code)}/panel`).then(({ data, failure }) => {
      if (cancelled) return
      if (Array.isArray(data?.chapters)) setState({ data, failed: false, failure: null })
      else setState({ data: null, failed: true, failure: failure ?? describeFailure({ status: 200 }) })
    })
    return () => { cancelled = true }
  }, [API_URL, code, version])

  return state
}

/** Formulário da edição; sem o `panel`, sem os campos que só ele conhece. */
const formFrom = (course, panel) => ({
  title: course.title,
  event_id: course.event_id || '',
  passing_score: course.passing_score ?? 80,
  tool: course.tool || '',
  duration_hours: course.duration_hours ?? '',
  short_description: course.short_description || '',
  ...(panel && {
    chapters: panel.chapters,
    tool_code: initialToolChoice(panel.tools, course.tool),
    tracks: panel.tracks.map(track => track.code),
  }),
})

/**
 * Corpo de `PUT /courses/{code}`; a descrição só vai quando mudou. A ferramenta só vai sem catálogo:
 * com ele, quem grava é `PUT /courses/{code}/content`.
 */
function changes(form, course, hasCatalog) {
  return {
    title: form.title,
    event_id: form.event_id ? Number(form.event_id) : 0,
    passing_score: Number(form.passing_score),
    ...(!hasCatalog && { tool: form.tool.trim() }),
    duration_hours: form.duration_hours === '' ? null : Number(form.duration_hours),
    ...(form.short_description !== (course.short_description || '') && { short_description: form.short_description }),
  }
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {object} props.course item de GET /courses
 * @param {string} props.eventName nome do evento, ou `Público`
 * @param {{names: string[], complete: boolean}} props.tracks trilhas do curso; `complete` diz se dá
 *   para afirmar que não há outras
 * @param {object[]} props.events eventos que o curso pode receber
 * @param {string[]} props.tools ferramentas já usadas
 * @param {{tools: ?object[], trails: ?object[]}} props.options catálogo de ferramentas e trilhas que
 *   se pode marcar (`trails` null para quem não altera trilha)
 * @param {object} props.actions `update(code, payload, content)`, `saveContent(code, content)`,
 *   `setActive(course, active)` e `archive(course)` devolvem true quando a API aceitou;
 *   `replaceFile(course, file)`, `downloadFile(course)` e `isDownloading(code)`
 * @param {boolean} [props.focusTracks] ao carregar, leva a tela e o foco às trilhas do curso
 * @param {() => void} props.onClose
 */
function CourseWindow({ API_URL, access, course, eventName, tracks, events, tools, options, actions, focusTracks = false, onClose }) {
  const [view, setView] = useState('admin') // 'admin' | 'student'
  const [form, setForm] = useState(null) // preenchido enquanto edita
  const [failure, setFailure] = useState('')
  const [archiving, setArchiving] = useState(false)
  const [typed, setTyped] = useState('')
  // Para o foco voltar ao lápis depois de editar.
  const [edited, setEdited] = useState(false)
  const [version, setVersion] = useState(0)
  const panel = useCoursePanel(API_URL, course.course_code, version)

  const locked = access.readOnly
  const canSwapFile = access.shows.courseFiles
  const hours = course.duration_hours ? `${course.duration_hours} h` : null
  const fileButtons = (
    <div className="adm-file-actions">
      <ReplaceFileButton onFile={file => actions.replaceFile(course, file)} />
      <DownloadFileButton busy={actions.isDownloading?.(course.course_code)} onClick={() => actions.downloadFile(course)} />
    </div>
  )
  const denied = <p className="adm-muted">{COURSE_FILES_DENIED}</p>
  const data = panel.data
  const hasCatalog = Boolean(options.tools?.length)
  const toolNames = (data?.tools ?? []).map(code => options.tools?.find(tool => tool.code === code)?.name).filter(Boolean)
  const toolText = toolNames.join(', ') || course.tool || ''
  const keepLabel = data && initialToolChoice(data.tools, course.tool) === null
    ? (data.tools.length > 1 ? `Manter as atuais: ${toolText}` : `Manter o texto atual: ${course.tool}`)
    : undefined
  const trackNames = data ? data.tracks.map(track => track.name) : tracks.names
  const showTracks = trackNames.length > 0 || (data ? !course.event_id : tracks.complete)
  // Trilha é da plataforma: só curso sem evento entra numa, e só quem a altera recebe as opções.
  const unlinked = data && options.trails && !locked && !course.event_id && course.active
    ? options.trails.filter(trail => !data.tracks.some(track => track.code === trail.code))
    : []
  const chapterCount = data?.chapters.length
    ? `${data.chapters.length} ${data.chapters.length === 1 ? 'capítulo' : 'capítulos'}`
    : null

  // Uma vez só: voltar da edição ou da prévia não puxa o foco de novo.
  const tracksRef = useRef(null)
  const pointed = useRef(false)
  const canPoint = focusTracks && Boolean(data && options.trails)
  useEffect(() => {
    if (!canPoint || pointed.current || !tracksRef.current) return
    pointed.current = true
    tracksRef.current.scrollIntoView({ block: 'center' })
    tracksRef.current.querySelector('select')?.focus({ preventScroll: true })
  }, [canPoint])

  async function linkTrack(code) {
    const saved = await actions.saveContent(course.course_code, { tracks: [...data.tracks.map(track => track.code), code] })
    if (saved) setVersion(value => value + 1)
  }

  function stopEditing() {
    setForm(null)
    setFailure('')
    setEdited(true)
  }

  async function save(event) {
    event.preventDefault()
    const reason = courseFieldsRefusal(form)
    if (reason) {
      setFailure(reason)
      return
    }
    const content = data ? contentChanges(
      { ...form, ...(form.event_id && { tracks: undefined }), ...(!hasCatalog && { tool_code: undefined }) },
      formFrom(course, data),
    ) : null
    if (await actions.update(course.course_code, changes(form, course, hasCatalog), content)) {
      setVersion(value => value + 1)
      stopEditing()
    }
  }

  async function toggleActive() {
    if (await actions.setActive(course, !course.active)) onClose()
  }

  async function archive(event) {
    event.preventDefault()
    if (typed !== 'EXCLUIR') return
    if (await actions.archive(course)) onClose()
  }

  if (form) {
    return (
      <AdminWindow
        title="Editar curso"
        wide
        onClose={stopEditing}
        footer={<>
          {failure && <span role="alert" className="adm-warning">{failure}</span>}
          <AdminButton variant="secondary" onClick={stopEditing}>Cancelar</AdminButton>
          <AdminButton variant="accent" type="submit" form="adm-edit-course">Salvar alterações</AdminButton>
        </>}
      >
        <div className="adm-columns adm-columns--preview">
          <div>
            <p className="adm-muted">Código: {course.course_code}</p>
            <form id="adm-edit-course" onSubmit={save} noValidate>
              <CourseFields
                autoFocus
                form={form}
                onChange={patch => { setForm({ ...form, ...patch }); setFailure('') }}
                events={events}
                publicLabel={access.shows.platformContent ? 'Público' : undefined}
                tools={tools}
                toolOptions={options.tools}
                keepLabel={keepLabel}
              />
              {form.tracks && !form.event_id && options.trails && (
                <CourseTrackFields options={options.trails} chosen={form.tracks}
                  onChange={chosen => { setForm({ ...form, tracks: chosen }); setFailure('') }} />
              )}
              {form.chapters
                ? <ChapterFields chapters={form.chapters} onChange={chapters => { setForm({ ...form, chapters }); setFailure('') }} />
                : <p className="adm-muted">{panel.failure?.message} Os capítulos e as trilhas ficam como estão.</p>}
            </form>
            <p className="adm-label">Arquivo SCORM</p>
            {canSwapFile ? fileButtons : denied}
          </div>
          <CoursePreview form={form} />
        </div>
      </AdminWindow>
    )
  }

  return (
    <AdminWindow
      title={course.title}
      wide
      onClose={onClose}
      actions={<div className="adm-window-actions">
        <button type="button" className="adm-icon-btn" autoFocus={edited} aria-label="Editar curso" title="Editar curso"
          disabled={locked || (!data && !panel.failed)} onClick={() => { setForm(formFrom(course, data)); setArchiving(false) }}>
          <PencilIcon />
        </button>
        <div className="adm-mode" role="group" aria-label="Modo de visualização">
          {[['admin', 'Admin', 'Ver como administrador'], ['student', 'Aluno', 'Ver como aluno']].map(([key, label, title]) => (
            <button key={key} type="button" aria-label={title} title={title} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
          ))}
        </div>
      </div>}
      footer={<>
        <AdminButton variant="secondary" className="adm-btn--left" disabled={locked || !course.active}
          onClick={() => { setArchiving(true); setTyped('') }}>
          {course.active ? 'Arquivar curso' : 'Já arquivado'}
        </AdminButton>
        <AdminButton variant="secondary" disabled={locked} onClick={toggleActive}>{course.active ? 'Desativar' : 'Ativar'}</AdminButton>
        <AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>
      </>}
    >
      <div className="adm-ficha-head">
        <p className="adm-muted">{[course.course_code, hours, chapterCount].filter(Boolean).join(' · ')}</p>
        <span className="adm-badges">
          <AdminBadge tone={course.active ? 'ok' : 'neutral'}>{course.active ? 'Ativo' : 'Arquivado'}</AdminBadge>
          <AdminBadge>{eventName}</AdminBadge>
        </span>
      </div>

      {view === 'student' ? (
        <section className="adm-preview adm-student" aria-label="Prévia do aluno">
          <AdminCard>
            <CourseCover tool={course.tool} hours={course.duration_hours} />
            <h3 className="adm-preview-title">{course.title}</h3>
            <p className="adm-muted">{[course.tool, chapterCount, hours].filter(Boolean).join(' · ')}</p>
            <p>{course.short_description || 'Sem descrição.'}</p>
            {data?.chapters.length > 0 && <ChapterList titles={data.chapters} />}
          </AdminCard>
        </section>
      ) : (
        <>
          {data && (
            <div className="adm-stats">
              <AdminStat value={data.enrolled} label={data.enrolled === 1 ? 'inscrito' : 'inscritos'} />
              <AdminStat value={data.completed} label={data.completed === 1 ? 'concluiu' : 'concluíram'} />
              {!course.event_id && <AdminStat value={data.tracks.length} label={data.tracks.length === 1 ? 'trilha' : 'trilhas'} />}
            </div>
          )}
          {panel.failed && <LoadFailure failure={panel.failure} onRetry={() => setVersion(value => value + 1)} />}
          <div className="adm-columns adm-columns--preview">
            <div>
              <AdminCard title="Dados do curso">
                <dl className="adm-data">
                  <dt>Evento</dt><dd>{eventName}</dd>
                  <dt>Ferramenta de IA</dt><dd>{toolText || '—'}</dd>
                  <dt>Carga horária</dt><dd>{hours || '—'}</dd>
                  <dt>Nota mínima</dt><dd>{course.passing_score ?? '—'}</dd>
                </dl>
                {canSwapFile ? fileButtons : denied}
              </AdminCard>
            </div>
            <div>
              <AdminCard title="Descrição do curso">
                <p className="adm-course-text">{course.short_description || 'Sem descrição cadastrada.'}</p>
              </AdminCard>
              {showTracks && (
                <div ref={tracksRef}>
                  <AdminCard title="Trilhas deste curso">
                    {trackNames.length > 0
                      ? <div className="adm-badges">{trackNames.map(name => <AdminBadge key={name}>{name}</AdminBadge>)}</div>
                      : <p className="adm-muted">Nenhuma trilha vinculada ainda.</p>}
                    {unlinked.length > 0 && <LinkTrackForm options={unlinked} onLink={linkTrack} />}
                  </AdminCard>
                </div>
              )}
              {data && (
                <AdminCard title="Retenção por capítulo">
                  <RetentionChart bars={data.retention} />
                </AdminCard>
              )}
              {data && (
                <AdminCard title="Capítulos">
                  {data.chapters.length > 0
                    ? <ChapterList titles={data.chapters} />
                    : <p className="adm-muted">Nenhum capítulo cadastrado.</p>}
                </AdminCard>
              )}
            </div>
          </div>
          {/* A consulta não modera; o administrador de evento, só nos cursos do evento dele. */}
          {!locked && access.coversEvent(course.event_id) && (
            <CourseComments key={course.course_code} API_URL={API_URL} courseCode={course.course_code} />
          )}
        </>
      )}

      {archiving && (
        <form className="adm-box adm-box--danger" onSubmit={archive}>
          <p>Arquivar <b>{course.title}</b> tira o curso do catálogo dos alunos. Matrículas e histórico são preservados.</p>
          <label className="adm-field">Digite EXCLUIR para confirmar
            <input className="adm-input" autoFocus autoComplete="off" value={typed} onChange={event => setTyped(event.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => setArchiving(false)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit" disabled={typed !== 'EXCLUIR'}>Confirmar arquivamento</AdminButton>
          </div>
        </form>
      )}
    </AdminWindow>
  )
}

export default CourseWindow
