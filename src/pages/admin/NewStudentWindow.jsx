// Janela `Novo aluno`: um cadastro pelo formulário ou vários lidos de um JSON, um por página. Não
// chama a API: cada item sai por `onCreate`, o mesmo caminho do cadastro um a um.
import { useState } from 'react'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminBatchPaste from '../../components/admin/AdminBatchPaste'
import AdminButton from '../../components/admin/AdminButton'
import AdminCard from '../../components/admin/AdminCard'
import AdminPick from '../../components/admin/AdminPick'
import AdminWindow from '../../components/admin/AdminWindow'
import { newStudentCode, readStudentBatch, studentTemplate } from '../../utils/batchJson'

const EMPTY_STUDENT = { student_code: '', name: '', email: '', events: [] }

/** Item da janela: o que está no formulário e o que já aconteceu com ele. */
const newItem = (form = EMPTY_STUDENT, warnings = []) => ({ form, warnings, sent: false, failure: '' })

/** Motivo para não enviar, ou texto vazio. A API não sobrescreve; aqui o motivo fica na janela. */
function refusal(form, taken) {
  const email = form.email.trim()
  if (!form.student_code.trim()) return 'Informe o código do aluno'
  if (!form.name.trim()) return 'Informe o nome'
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return 'Informe um e-mail válido'
  if (taken.some(student => student.email?.trim().toLowerCase() === email.toLowerCase())) {
    return 'Já existe um aluno com este e-mail. Nada foi alterado.'
  }
  if (taken.some(student => student.student_code === form.student_code)) {
    return 'Já existe um aluno com este código. Nada foi alterado.'
  }
  return ''
}

/**
 * Só monte para quem pode cadastrar. O evento é opcional: a API cria aluno sem ele.
 *
 * @param {object} props
 * @param {object[]} props.students contas já cadastradas
 * @param {object[]} props.events eventos que aceitam vínculo
 * @param {(student: object, eventIds: number[]) => Promise<boolean>} props.onCreate devolve true
 *   quando a API criou a conta; a recusa dela é avisada por quem implementa
 * @param {() => void} props.onClose
 */
function NewStudentWindow({ students, events, onCreate, onClose }) {
  const [items, setItems] = useState(() => [newItem()])
  const [page, setPage] = useState(0)
  const [pasting, setPasting] = useState(false)
  // Ao sair da colagem, o botão que a abriu recebe o foco: o que o tinha foi desmontado.
  const [leftPaste, setLeftPaste] = useState(false)
  const [sending, setSending] = useState(false)

  const { form, warnings, sent, failure } = items[page]
  const batch = items.length > 1
  const pending = items.filter(item => !item.sent).length
  const chosen = events.filter(event => form.events.includes(event.id))

  const patchItem = (index, patch) => setItems(current => current.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  const change = patch => patchItem(page, { form: { ...form, ...patch }, failure: '' })

  function read(text) {
    const result = readStudentBatch(text, { events, students })
    if (result.errors.length === 0) {
      setItems(result.items.map(item => newItem(item.form, item.warnings)))
      setPage(0)
      leavePaste()
    }
    return result.errors
  }

  function leavePaste() {
    setPasting(false)
    setLeftPaste(true)
  }

  async function send(event) {
    event.preventDefault()
    if (sending || sent) return
    // Os já enviados contam mesmo antes de a lista de alunos ser lida de novo.
    const reason = refusal(form, [...students, ...items.filter(item => item.sent).map(item => item.form)])
    if (reason) {
      patchItem(page, { failure: reason })
      return
    }
    setSending(true)
    const { events: eventIds, ...student } = form
    const created = await onCreate(student, eventIds)
    setSending(false)
    if (!created) {
      patchItem(page, { failure: 'Não foi enviado.' })
      return
    }
    patchItem(page, { sent: true, failure: '' })
    const unsent = items.map((item, i) => i).filter(i => i !== page && !items[i].sent)
    if (unsent.length === 0) onClose()
    else setPage(unsent.find(i => i > page) ?? unsent[0])
  }

  if (pasting) {
    return (
      <AdminWindow bare title="Adicionar alunos em lote" onClose={leavePaste}>
        <AdminBatchPaste template={studentTemplate(events)} onRead={read} onCancel={leavePaste} />
      </AdminWindow>
    )
  }

  return (
    <AdminWindow
      title="Novo aluno"
      onClose={onClose}
      actions={<AdminButton variant="secondary" autoFocus={leftPaste} disabled={sending} onClick={() => setPasting(true)}>Adicionar em lote</AdminButton>}
      footer={<>
        <AdminButton variant="secondary" className="adm-btn--left" disabled={sending || sent}
          onClick={() => patchItem(page, newItem())}>Limpar</AdminButton>
        {failure && <span role="alert" className="adm-warning">{failure}</span>}
        {batch && <>
          <AdminButton variant="secondary" disabled={sending || page === 0} onClick={() => setPage(page - 1)}>Anterior</AdminButton>
          <AdminButton variant="secondary" disabled={sending || page === items.length - 1} onClick={() => setPage(page + 1)}>Próximo</AdminButton>
        </>}
        <AdminButton variant="accent" type="submit" form="adm-new-student" disabled={sending || sent}>
          {!batch ? 'Enviar' : pending > 1 ? 'Enviar e ir para o próximo' : 'Enviar e concluir'}
        </AdminButton>
      </>}
    >
      {batch && (
        <p className="adm-batch-page" aria-live="polite">
          <b>Item {page + 1} de {items.length}</b>
          <span className="adm-muted">{items.length - pending} {items.length - pending === 1 ? 'enviado' : 'enviados'}</span>
          {sent && <AdminBadge tone="ok">Enviado</AdminBadge>}
        </p>
      )}
      {warnings.length > 0 && (
        <ul role="status" className="adm-batch-warnings">
          {warnings.map(warning => <li key={warning}>{warning}</li>)}
        </ul>
      )}
      <div className="adm-columns adm-columns--preview">
        <form id="adm-new-student" onSubmit={send} noValidate>
          <fieldset className="adm-fieldset" disabled={sending || sent}>
            <div className="adm-field">
              <label htmlFor="adm-student-code">Código *</label>
              <span className="adm-inline">
                <input id="adm-student-code" className="adm-input" value={form.student_code} onChange={event => change({ student_code: event.target.value })} />
                <AdminButton variant="secondary" onClick={() => change({ student_code: newStudentCode(students.map(student => student.student_code)) })}>Gerar código</AdminButton>
              </span>
            </div>
            <label className="adm-field">Nome *
              <input className="adm-input" value={form.name} onChange={event => change({ name: event.target.value })} />
            </label>
            <label className="adm-field">E-mail *
              <input className="adm-input" type="email" placeholder="nome@exemplo.com" value={form.email} onChange={event => change({ email: event.target.value })} />
            </label>
            <AdminPick
              label="Matricular em um evento"
              placeholder="Pesquisar evento"
              options={events.filter(event => !form.events.includes(event.id)).map(event => ({ value: event.id, label: event.name }))}
              onPick={id => change({ events: [...form.events, id] })}
            />
            <div className="adm-badges">
              {chosen.map(item => (
                <span key={item.id} className="adm-linked">
                  <AdminBadge>{item.name}</AdminBadge>
                  <button type="button" className="adm-unlink" aria-label={`Remover ${item.name}`}
                    onClick={() => change({ events: form.events.filter(id => id !== item.id) })}>×</button>
                </span>
              ))}
            </div>
          </fieldset>
        </form>
        <section className="adm-preview" aria-label="Pré-visualização">
          <b>Pré-visualização</b>
          <AdminCard title={form.name.trim() || 'Nome do aluno'}>
            <p className="adm-muted">{form.student_code.trim() || 'código'} · {form.email.trim() || 'e-mail'}</p>
            <div className="adm-badges">
              {chosen.length === 0 && <span className="adm-muted">Sem evento</span>}
              {chosen.map(item => <AdminBadge key={item.id}>{item.name}</AdminBadge>)}
            </div>
          </AdminCard>
        </section>
      </div>
    </AdminWindow>
  )
}

export default NewStudentWindow
