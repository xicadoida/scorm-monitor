// Cartão do e-mail da regra escolhida: a prévia montada pelo servidor e, ao editar, o formulário.
// Não monta o e-mail nem conhece o texto padrão: os dois vêm das rotas de `/email-rules`.
import { useEffect, useRef, useState } from 'react'
import AdminButton from './AdminButton'
import {
  EMAIL_FIELDS, callEmailRules, changedFields, insertVariable, layerVariables, refusalByField, ruleUrl,
} from './emailRules.js'

const PREVIEW_DELAY = 400
const NO_REFUSAL = { fields: {}, message: '' }

/**
 * Campos do texto e as variáveis da camada, que entram onde estiver o cursor (sem cursor, no fim
 * do texto).
 * @param {object} props
 * @param {Record<string, string>} props.draft um texto por campo de `EMAIL_FIELDS`
 * @param {?number} props.eventId nulo na regra do IAClube
 * @param {string} [props.eventName]
 * @param {Record<string, string>} [props.errors] recusa de cada campo
 * @param {(draft: Record<string, string>) => void} props.onChange
 */
export function RuleEmailForm({ draft, eventId, eventName, errors = {}, onChange }) {
  const inputs = useRef({})
  const lastField = useRef(null)
  const caret = useRef(null)

  // O cursor só pode voltar depois que o campo já mostra o texto novo.
  useEffect(() => {
    if (!caret.current) return
    const { key, position } = caret.current
    caret.current = null
    inputs.current[key].focus()
    inputs.current[key].setSelectionRange(position, position)
  }, [draft])

  function insert(variable) {
    const key = lastField.current ?? 'body'
    const input = lastField.current ? inputs.current[key] : null
    const next = insertVariable(draft[key], variable, input?.selectionStart, input?.selectionEnd)
    if (next.value.length > EMAIL_FIELDS.find(field => field.key === key).max) return
    caret.current = { key, position: next.caret }
    onChange({ ...draft, [key]: next.value })
  }

  return (
    <div className="adm-rule-form">
      {EMAIL_FIELDS.map(({ key, label, max, rows }) => {
        const Input = rows ? 'textarea' : 'input'
        const errorId = `adm-rule-${key}-error`
        return (
          <div key={key} className="adm-field">
            <label htmlFor={`adm-rule-${key}`}>{label}</label>
            <Input
              id={`adm-rule-${key}`}
              className="adm-input"
              rows={rows}
              maxLength={max}
              value={draft[key]}
              ref={node => { inputs.current[key] = node }}
              aria-invalid={errors[key] ? true : undefined}
              aria-describedby={errors[key] ? errorId : undefined}
              onFocus={() => { lastField.current = key }}
              onChange={event => onChange({ ...draft, [key]: event.target.value })}
            />
            {errors[key] && <p id={errorId} role="alert" className="adm-rule-error">{errors[key]}</p>}
          </div>
        )
      })}
      <div className="adm-rule-vars" role="group" aria-label="Variáveis">
        {layerVariables(eventId).map(variable => (
          <button key={variable} type="button" className="adm-rule-var" onClick={() => insert(variable)}>{variable}</button>
        ))}
      </div>
      <p className="adm-muted">Clique para inserir onde está o cursor. No envio, vira o dado da pessoa.</p>
      {eventId != null && (
        <p className="adm-muted">Este texto é só do evento <b>{eventName}</b>. Todo evento novo começa com o texto padrão, e "Restaurar o padrão" volta a ele.</p>
      )}
    </div>
  )
}

/**
 * E-mail de uma regra. Quem usa troca a `key` ao trocar de regra, e o que não foi salvo se perde.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {{rule: string, name: string, fields: Record<string, string>}} props.rule
 * @param {?number} props.eventId nulo na regra do IAClube
 * @param {string} [props.eventName]
 * @param {(rule: object) => void} props.onSaved recebe a regra como a API a gravou
 */
function RuleEmail({ API_URL, rule, eventId, eventName, onSaved }) {
  const [draft, setDraft] = useState(rule.fields)
  const [editing, setEditing] = useState(false)
  const [preview, setPreview] = useState(null)
  const [refusal, setRefusal] = useState(NO_REFUSAL)
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const loaded = useRef(false)
  const layer = eventId == null ? 'IAClube' : eventName
  const dirty = changedFields(rule.fields, draft)

  // A primeira prévia sai na hora; as seguintes, quando a pessoa para de digitar. A resposta de um
  // texto que já mudou é descartada.
  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      loaded.current = true
      const { data, detail } = await callEmailRules(
        fetch, ruleUrl(API_URL, rule.rule, '/preview'), 'POST', { event_id: eventId, fields: draft }
      )
      if (cancelled) return
      if (data) setPreview(data)
      setRefusal(data ? NO_REFUSAL : refusalByField(detail, draft))
    }, loaded.current ? PREVIEW_DELAY : 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [API_URL, rule.rule, eventId, draft])

  function change(next) {
    setStatus(null)
    setDraft(next)
  }

  async function request(method, suffix, body) {
    setBusy(true)
    setStatus(null)
    const result = await callEmailRules(fetch, ruleUrl(API_URL, rule.rule, suffix), method, body)
    setBusy(false)
    return result
  }

  async function save() {
    const { data, detail } = await request('PUT', '', { event_id: eventId, fields: draft })
    if (!data) {
      setRefusal(refusalByField(detail, draft))
      return
    }
    onSaved(data)
    setDraft(data.fields)
    setEditing(false)
    setStatus({ text: 'Texto salvo.' })
  }

  async function restore() {
    if (!window.confirm(`Restaurar o texto padrão de "${rule.name}" (${layer})? O texto atual será apagado.`)) return
    const { data, detail } = await request('DELETE', eventId == null ? '' : `?event_id=${eventId}`)
    if (!data) {
      setStatus({ text: refusalByField(detail, draft).message || String(detail), failed: true })
      return
    }
    onSaved(data)
    setDraft(data.fields)
    setStatus({ text: 'Texto padrão restaurado.' })
  }

  async function sendTest() {
    const { data, detail } = await request('POST', '/test', { event_id: eventId })
    if (data?.sent) setStatus({ text: 'Enviado para o seu e-mail.' })
    else {
      setStatus({
        text: data ? 'O teste não foi enviado: o servidor de e-mail não aceitou o envio.' : refusalByField(detail, draft).message,
        failed: true,
      })
    }
  }

  return (
    <section className="adm-card adm-rule-email" aria-label={`E-mail: ${rule.name} (${layer})`}>
      <div className="adm-rule-head">
        <h2 className="adm-card-title">{rule.name}</h2>
        <span className={eventId == null ? 'adm-rule-seal' : 'adm-rule-seal adm-rule-seal--event'}>{layer}</span>
      </div>

      {editing && <RuleEmailForm draft={draft} eventId={eventId} eventName={eventName} errors={refusal.fields} onChange={change} />}
      {refusal.message && <p role="alert" className="adm-rule-error">{refusal.message}</p>}

      <div className="adm-rule-inbox">
        <p className="adm-rule-subject">{preview?.subject ?? (refusal.message ? 'Prévia indisponível.' : 'Carregando a prévia…')}</p>
        <p className="adm-muted">De: {eventId == null ? 'IACLUBE LMS' : `${eventName} via IACLUBE LMS`}</p>
        {/* `sandbox` vazio: nada roda nem navega. A base em outra aba deixa os links sem efeito. */}
        {preview && <iframe className="adm-rule-frame" title="Prévia do e-mail" sandbox="" srcDoc={preview.html.replace('<head>', '<head><base target="_blank">')} />}
      </div>
      <p className="adm-muted">
        A cor não se escolhe aqui: o e-mail de evento usa a cor principal e a secundária dele (Eventos → editar evento), e o do IAClube usa a cor fixa da marca.
      </p>

      {editing && dirty && <p className="adm-muted">O teste envia o texto salvo. Salve antes para testar as mudanças.</p>}
      {status && <p role={status.failed ? 'alert' : 'status'} className={status.failed ? 'adm-rule-error' : 'adm-rule-ok'}>{status.text}</p>}
      <div className="adm-box-actions">
        {editing ? (
          <>
            <AdminButton variant="secondary" className="adm-btn--left" disabled={busy} onClick={restore}>Restaurar o padrão</AdminButton>
            <AdminButton variant="secondary" disabled={busy} onClick={sendTest}>Enviar teste para mim</AdminButton>
            <AdminButton variant="accent" disabled={busy} onClick={save}>Salvar</AdminButton>
          </>
        ) : (
          <AdminButton variant="accent" onClick={() => { setStatus(null); setEditing(true) }}>Editar texto</AdminButton>
        )}
      </div>
    </section>
  )
}

export default RuleEmail
