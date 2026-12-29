// Janela `Nova turma`. Não chama a API: entrega nome e evento a quem a usa, que também avisa a
// recusa.
import { useState } from 'react'
import AdminButton from './AdminButton'
import AdminWindow from './AdminWindow'

/**
 * Só monte para quem pode escrever.
 *
 * @param {object} props
 * @param {boolean} props.needsEvent a turma precisa de evento (quem só administra eventos)
 * @param {object[]} props.events eventos ao alcance de escrita
 * @param {(name: string, eventId: string) => Promise<boolean>} props.onCreate true quando a API criou
 * @param {() => void} props.onClose
 */
function NewClassWindow({ needsEvent, events, onCreate, onClose }) {
  const [name, setName] = useState('')
  const [eventId, setEventId] = useState('')
  const [sending, setSending] = useState(false)

  async function send(event) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    const created = await onCreate(name, eventId)
    setSending(false)
    if (created) onClose()
  }

  return (
    <AdminWindow
      narrow
      title="Nova turma"
      onClose={onClose}
      footer={<>
        <AdminButton variant="secondary" onClick={onClose}>Cancelar</AdminButton>
        <AdminButton variant="accent" type="submit" form="adm-new-class" disabled={sending}>Criar turma</AdminButton>
      </>}
    >
      <form id="adm-new-class" onSubmit={send}>
        <label className="adm-field">Nome
          <input className="adm-input" autoFocus placeholder="Nome da turma" value={name} onChange={event => setName(event.target.value)} />
        </label>
        {needsEvent && (
          <label className="adm-field">Evento
            <select className="adm-input" aria-label="Evento da turma" value={eventId} onChange={event => setEventId(event.target.value)}>
              <option value="">Selecione o evento</option>
              {events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
        )}
      </form>
    </AdminWindow>
  )
}

export default NewClassWindow
