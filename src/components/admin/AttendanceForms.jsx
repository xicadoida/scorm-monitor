// Janelas de módulo e de aula: criar, editar e excluir. Não chamam a API: recebem as ações de
// AdminPage, que devolvem o texto da recusa ou ''.
import { useState } from 'react'
import AdminButton from './AdminButton'
import { DownloadFileButton } from './CourseFields'
import AdminPick from './AdminPick'
import AdminWindow from './AdminWindow'

/** Envio de formulário com a recusa mostrada na própria janela; fecha quando aceito. */
function useSubmit(onClose) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function run(action) {
    setBusy(true)
    setError('')
    const message = await action()
    if (message) {
      setError(message)
      setBusy(false)
    } else onClose()
  }
  return { error, setError, busy, run }
}

/**
 * @param {object} props
 * @param {object} [props.module] item de GET /attendance/modules; sem ele, cria
 * @param {?number} props.eventId ambiente do módulo novo
 * @param {object[]} props.events eventos ao alcance de escrita
 * @param {boolean} props.allowPlatform pode deixar o módulo sem evento
 * @param {{createModule: Function, updateModule: Function, removeModule: Function}} props.actions
 * @param {() => void} props.onClose
 */
export function ModuleWindow({ module, eventId, events, allowPlatform, actions, onClose }) {
  const [form, setForm] = useState({
    name: module?.name || '',
    event_id: String((module ? module.event_id : eventId) || ''),
    position: module?.position ?? '',
  })
  const { error, setError, busy, run } = useSubmit(onClose)

  function save(submit) {
    submit.preventDefault()
    if (!form.name.trim()) return setError('Informe o nome do módulo.')
    if (!allowPlatform && !form.event_id) return setError('Selecione o evento do módulo.')
    const body = { name: form.name.trim(), position: Number(form.position) || 0 }
    const chosen = Number(form.event_id) || null
    if (!module) return run(() => actions.createModule({ ...body, event_id: chosen }))
    // O evento só vai se mudou (a API recusa o de evento encerrado); 0 é o módulo sem evento.
    if (chosen !== (module.event_id || null)) body.event_id = chosen ?? 0
    run(() => actions.updateModule(module.id, body))
  }

  return (
    <AdminWindow title={module ? 'Editar módulo' : 'Novo módulo'} onClose={onClose} narrow bare>
      <form onSubmit={save}>
        <div className="adm-window-body">
          <label className="adm-field">Nome do módulo
            <input className="adm-input" value={form.name} placeholder="Ex.: Módulo 1" onChange={input => setForm({ ...form, name: input.target.value })} />
          </label>
          <label className="adm-field">Evento do módulo
            <select className="adm-input" value={form.event_id} onChange={input => setForm({ ...form, event_id: input.target.value })}>
              <option value="">{allowPlatform ? 'Disponível para todos' : 'Selecione o evento'}</option>
              {events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
          <label className="adm-field">Ordem (opcional)
            <input className="adm-input" type="number" min="0" value={form.position} onChange={input => setForm({ ...form, position: input.target.value })} />
          </label>
          {error && <p role="alert" className="adm-warning">{error}</p>}
        </div>
        <div className="adm-window-footer">
          {module && (
            <AdminButton variant="secondary" className="adm-btn--left" disabled={busy} onClick={() => {
              if (window.confirm(`Excluir "${module.name}" e todas as suas aulas?`)) run(() => actions.removeModule(module.id))
            }}>
              Excluir módulo
            </AdminButton>
          )}
          <AdminButton variant="secondary" onClick={onClose}>Cancelar</AdminButton>
          <AdminButton variant="accent" type="submit" disabled={busy}>{module ? 'Salvar alterações' : 'Criar módulo'}</AdminButton>
        </div>
      </form>
    </AdminWindow>
  )
}

/**
 * Janela de uma aula (a "parte" de um módulo, na API).
 *
 * @param {object} props
 * @param {object} [props.lesson] aula a alterar; sem ela, cria
 * @param {number} [props.moduleId] módulo já escolhido para a aula nova
 * @param {object[]} props.modules módulos do ambiente
 * @param {object[]} props.courses resposta de GET /courses
 * @param {boolean} props.allowFile pode trocar e baixar o arquivo SCORM do curso vinculado
 * @param {{createLesson: Function, updateLesson: Function, removeLesson: Function,
 *   replaceFile: Function, downloadFile: Function, isDownloading: Function}} props.actions
 * @param {() => void} props.onClose
 */
export function LessonWindow({ lesson, moduleId, modules, courses, allowFile, actions, onClose }) {
  const initial = {
    module_id: String(lesson?.module_id ?? moduleId ?? (modules.length === 1 ? modules[0].id : '')),
    label: lesson?.label || '',
    date: lesson?.date || '',
    hours: String(lesson?.hours ?? ''),
    course_code: lesson?.course_code || '',
    position: lesson?.position ?? '',
  }
  const [form, setForm] = useState(initial)
  const { error, setError, busy, run } = useSubmit(onClose)

  const environment = modules.find(module => String(module.id) === form.module_id)?.event_id || null
  const linked = courses.find(course => course.course_code === form.course_code)
  // A API só aceita curso ativo do mesmo ambiente do módulo.
  const options = courses
    .filter(course => course.active && (course.event_id || null) === environment && course.course_code !== form.course_code)
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
    .map(course => ({ value: course.course_code, label: course.title }))

  function save(submit) {
    submit.preventDefault()
    if (!form.module_id) return setError('Selecione o módulo da aula.')
    const body = {
      course_code: form.course_code,
      label: form.label.trim() || null,
      date: form.date || null,
      hours: form.hours === '' ? null : Number(form.hours),
      position: Number(form.position) || 0,
    }
    if (!lesson) return run(() => actions.createLesson(Number(form.module_id), { ...body, course_code: form.course_code || null }))
    // Só o que mudou: aula com presença recusa troca de curso, e o nome que a API mostra pode ser o
    // do curso, que não deve virar nome próprio.
    if (form.course_code === initial.course_code) delete body.course_code
    if (form.label === initial.label) delete body.label
    if (form.hours === initial.hours) delete body.hours
    run(() => actions.updateLesson(lesson.id, body))
  }

  return (
    <AdminWindow title={lesson ? 'Editar aula' : 'Nova aula'} onClose={onClose} narrow bare>
      <form onSubmit={save}>
        <div className="adm-window-body">
          {!lesson && (
            <label className="adm-field">Módulo
              <select className="adm-input" value={form.module_id} onChange={input => setForm({ ...form, module_id: input.target.value, course_code: '' })}>
                <option value="">Selecione o módulo</option>
                {modules.map(module => <option key={module.id} value={module.id}>{module.name}</option>)}
              </select>
            </label>
          )}
          <label className="adm-field">Nome da aula
            <input className="adm-input" value={form.label} placeholder="Ex.: Aula 1" onChange={input => setForm({ ...form, label: input.target.value })} />
          </label>
          <div className="adm-pair">
            <label className="adm-field">Data da aula
              <input className="adm-input" type="date" value={form.date} onChange={input => setForm({ ...form, date: input.target.value })} />
            </label>
            <label className="adm-field">Horas (opcional)
              <input className="adm-input" type="number" min="0" step="any" placeholder="Ex.: 1,5" value={form.hours}
                onChange={input => setForm({ ...form, hours: input.target.value })} />
            </label>
          </div>
          {form.course_code && (
            <p className="adm-linked">
              <span>Curso vinculado: <b>{linked?.title || form.course_code}</b></span>
              <button type="button" className="adm-unlink" aria-label="Remover curso vinculado" onClick={() => setForm({ ...form, course_code: '' })}>×</button>
            </p>
          )}
          <AdminPick label="Curso vinculado (opcional)" placeholder="Buscar pelo título" options={options}
            onPick={course_code => setForm(current => ({ ...current, course_code }))} />
          <label className="adm-field">Ordem (opcional)
            <input className="adm-input" type="number" min="0" value={form.position} onChange={input => setForm({ ...form, position: input.target.value })} />
          </label>
          {lesson && allowFile && linked && (
            <>
              <label className="adm-field">Trocar SCORM do curso vinculado
                <input type="file" accept=".zip,application/zip" onChange={input => {
                  actions.replaceFile(linked, input.target.files?.[0])
                  input.target.value = ''
                }} />
              </label>
              <div className="adm-file-actions adm-file-actions--field">
                <DownloadFileButton busy={actions.isDownloading?.(linked.course_code)} onClick={() => actions.downloadFile(linked)} />
              </div>
            </>
          )}
          {error && <p role="alert" className="adm-warning">{error}</p>}
        </div>
        <div className="adm-window-footer">
          {lesson && (
            <AdminButton variant="secondary" className="adm-btn--left" disabled={busy} onClick={() => {
              if (window.confirm(`Excluir a aula "${lesson.label}"?`)) run(() => actions.removeLesson(lesson.id))
            }}>
              Excluir aula
            </AdminButton>
          )}
          <AdminButton variant="secondary" onClick={onClose}>Cancelar</AdminButton>
          <AdminButton variant="accent" type="submit" disabled={busy}>{lesson ? 'Salvar alterações' : 'Adicionar aula'}</AdminButton>
        </div>
      </form>
    </AdminWindow>
  )
}
