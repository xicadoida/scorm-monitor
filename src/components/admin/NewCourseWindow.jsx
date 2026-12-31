// Janela `Novo curso`: dados, capítulos, trilhas, arquivo SCORM e pré-visualização, de um curso
// pelo formulário ou de vários lidos de um JSON, um por página. Não chama a API: o envio sai por
// `onCreate` (com arquivo) ou `onCreatePending` (item do JSON). Só monte para o administrador mestre.
import { useState } from 'react'
import AdminBadge from './AdminBadge'
import AdminBatchPaste from './AdminBatchPaste'
import AdminButton from './AdminButton'
import AdminPick from './AdminPick'
import AdminWindow from './AdminWindow'
import { BatchPageButtons, BatchPageInfo } from './BatchPages'
import { useBatchPages } from './useBatchPages'
import { ChapterFields, CourseTrackFields } from './CourseContentFields'
import { CourseFields, CoursePreview } from './CourseFields'
import { courseFieldsRefusal, newCourseRefusal, suggestCode } from './courseRules.js'
import { courseTemplate, readCourseBatch } from '../../utils/batchJson'

const EMPTY_COURSE = {
  title: '', course_code: '', file: null, event_id: '', color_primary: '#152A47',
  passing_score: 80, tool: '', tool_code: '', duration_hours: '', short_description: '', chapters: [], tracks: [],
}

const ACCESS_LABELS = { open: 'Aberto', closed: 'Fechado', paid: 'Pago' }
const TYPE_LABELS = { theoretical: 'Teórico', workshop: 'Oficina' }

/** Ferramentas do item do JSON (pode ser mais de uma) e o resto que o formulário não edita. */
function CatalogFields({ catalog, options, onChange }) {
  const chosen = new Set(catalog.tools.map(tool => tool.name.toLowerCase()))
  return (
    <>
      <AdminPick
        label="Ferramentas de IA"
        placeholder="Pesquisar ou adicionar ferramenta"
        options={(options ?? []).filter(tool => !chosen.has(tool.name.toLowerCase())).map(tool => ({ value: tool.code, label: tool.name }))}
        onPick={code => onChange({ tools: [...catalog.tools, { name: options.find(tool => tool.code === code).name, slug: code }] })}
      />
      <div className="adm-badges adm-track-chips">
        {catalog.tools.map(tool => (
          <span key={tool.name} className="adm-linked">
            <AdminBadge>{tool.name}</AdminBadge>
            <button type="button" className="adm-unlink" aria-label={`Remover ferramenta ${tool.name}`}
              onClick={() => onChange({ tools: catalog.tools.filter(other => other !== tool) })}>×</button>
          </span>
        ))}
      </div>
      <div className="adm-field">
        Também vai no envio (do JSON)
        <dl className="adm-data">
          <dt>Slug</dt><dd>{catalog.slug}</dd>
          <dt>Acesso</dt><dd>{ACCESS_LABELS[catalog.access]}</dd>
          <dt>Tipo</dt><dd>{TYPE_LABELS[catalog.type] ?? '—'}</dd>
          <dt>Texto longo</dt><dd>{catalog.description || '—'}</dd>
        </dl>
      </div>
    </>
  )
}

/**
 * @param {object} props
 * @param {object[]} props.courses resposta de GET /courses
 * @param {object[]} props.events eventos que o curso pode receber
 * @param {{tools: ?object[], trails: ?object[]}} props.options ferramentas e trilhas para escolher
 * @param {(course: object) => Promise<boolean>} props.onCreate devolve true quando a API publicou;
 *   a recusa dela é avisada por quem implementa
 * @param {(course: object) => Promise<string>} props.onCreatePending cria, pendente e sem arquivo,
 *   um item do JSON; devolve a recusa da API, ou ''
 * @param {() => void} props.onClose
 */
function NewCourseWindow({ courses, events, options, onCreate, onCreatePending, onClose }) {
  const pages = useBatchPages(EMPTY_COURSE)
  const { form, sent, failure, suggested = '' } = pages.item
  const [pasting, setPasting] = useState(false)
  // Ao sair da colagem, o botão que a abriu recebe o foco: o que o tinha foi desmontado.
  const [leftPaste, setLeftPaste] = useState(false)
  const [sending, setSending] = useState(false)
  // Muda no `Limpar`, para o campo de arquivo voltar a ficar vazio.
  const [version, setVersion] = useState(0)
  // Arquivados contam: o código deles continua reservado.
  const taken = courses.map(course => course.course_code)

  function change(patch) {
    const next = { ...form, ...patch }
    // No item do JSON o código vazio fica vazio: a API o gera do nome.
    if (!form.catalog && 'title' in patch && (form.course_code === '' || form.course_code === suggested)) {
      next.course_code = suggestCode(patch.title, taken)
      pages.patch({ form: next, suggested: next.course_code, failure: '' })
      return
    }
    pages.patch({ form: next, failure: '' })
  }

  function generate() {
    const code = suggestCode(form.title, taken)
    pages.patch({ form: { ...form, course_code: code }, suggested: code, failure: '' })
  }

  function clear() {
    pages.clear()
    setVersion(value => value + 1)
  }

  function read(text) {
    const result = readCourseBatch(text, { events })
    if (result.errors.length === 0) {
      pages.load(result.items)
      leavePaste()
    }
    return result.errors
  }

  function leavePaste() {
    setPasting(false)
    setLeftPaste(true)
  }

  // A janela do lote desmonta o formulário e o campo volta vazio: devolve a ele o arquivo guardado,
  // que é o que vai no envio.
  function showChosenFile(input) {
    if (!input || !form.file || input.files.length > 0) return
    const chosen = new DataTransfer()
    chosen.items.add(form.file)
    input.files = chosen.files
  }

  async function send(event) {
    event.preventDefault()
    if (sending || sent) return
    const reason = (!form.catalog && !form.course_code.trim() && 'Informe o código do curso') ||
      courseFieldsRefusal(form) || newCourseRefusal(form) ||
      (!form.catalog && !form.file && 'Selecione o arquivo SCORM (.zip)')
    if (reason) {
      pages.patch({ failure: reason })
      return
    }
    setSending(true)
    const message = form.catalog ? await onCreatePending(form) : (await onCreate(form)) ? '' : 'Não foi enviado.'
    setSending(false)
    if (message) pages.patch({ failure: message })
    else if (pages.finish()) onClose()
  }

  if (pasting) {
    return (
      <AdminWindow bare title="Adicionar cursos em lote" onClose={leavePaste}>
        <AdminBatchPaste template={courseTemplate(events)} onRead={read} onCancel={leavePaste} />
      </AdminWindow>
    )
  }

  return (
    <AdminWindow
      title="Novo curso"
      onClose={onClose}
      actions={<AdminButton variant="secondary" autoFocus={leftPaste} disabled={sending} onClick={() => setPasting(true)}>Adicionar em lote</AdminButton>}
      footer={<>
        <AdminButton variant="secondary" className="adm-btn--left" disabled={sending || sent} onClick={clear}>Limpar</AdminButton>
        {failure && <span role="alert" className="adm-warning">{failure}</span>}
        <BatchPageButtons pages={pages} form="adm-new-course" sending={sending} />
      </>}
    >
      <BatchPageInfo pages={pages} />
      <div className="adm-columns adm-columns--preview">
        <form id="adm-new-course" onSubmit={send} noValidate>
          {/* A chave por página zera o que os campos guardam sozinhos (busca, nome do capítulo). */}
          <fieldset key={`${pages.page}-${version}`} className="adm-fieldset" disabled={sending || sent}>
            <div className="adm-field">
              <label htmlFor="adm-course-code">{form.catalog ? 'Código' : 'Código *'}</label>
              <span className="adm-inline">
                <input id="adm-course-code" className="adm-input" placeholder={form.catalog ? 'Gerado do nome ao enviar' : undefined}
                  value={form.course_code} onChange={event => change({ course_code: event.target.value })} />
                <AdminButton variant="secondary" disabled={!form.title.trim()} onClick={generate}>Gerar código</AdminButton>
              </span>
              <small className="adm-muted">O nome pode se repetir. Cada curso precisa de um código diferente, inclusive dos arquivados.</small>
            </div>
            <CourseFields form={form} onChange={change} events={events} publicLabel="Curso público (visível pra todo mundo)"
              tools={courses.map(course => course.tool)} toolOptions={options.tools} hideTool={Boolean(form.catalog)} />
            {form.catalog && (
              <CatalogFields catalog={form.catalog} options={options.tools}
                onChange={patch => change({ catalog: { ...form.catalog, ...patch } })} />
            )}
            {!form.event_id && options.trails && (
              <CourseTrackFields options={options.trails} chosen={form.tracks} onChange={tracks => change({ tracks })} />
            )}
            <ChapterFields chapters={form.chapters} onChange={chapters => change({ chapters })} />
            <label className="adm-field">Cor principal do curso
              <input className="adm-color" type="color" value={form.color_primary} onChange={event => change({ color_primary: event.target.value })} />
            </label>
            {form.catalog ? (
              <p className="adm-muted">O curso é criado pendente, sem aparecer para aluno. Envie o arquivo SCORM depois, na janela do curso.</p>
            ) : (
              <label className="adm-field">Arquivo SCORM (.zip)
                <input ref={showChosenFile} className="adm-input" type="file" accept=".zip" onChange={event => change({ file: event.target.files[0] || null })} />
              </label>
            )}
          </fieldset>
        </form>
        <CoursePreview form={form} />
      </div>
    </AdminWindow>
  )
}

export default NewCourseWindow
