// Cartão `Pessoas e cargos` da aba `Acessos e perfis`: uma linha por pessoa com cargo, o `×` que
// revoga e o pop-up da pessoa. Não decide quem o vê (isso é do `access` de utils/roles.js) nem
// permissão: quem recusa é a API.
import { useEffect, useRef, useState } from 'react'
import AdminCard from './AdminCard'
import AdminTable from './AdminTable'
import PersonRolesModal, { RevokeConfirm, RoleFeedback } from './PersonRolesModal'
import { grantLabel, groupByPerson, initials, teacherDetails } from '../../utils/roleGroups.js'

const LOAD_FAILED = 'Não foi possível carregar os cargos.'
const NO_SERVER = 'Não foi possível conectar ao servidor.'

/**
 * Lista quem tem cargo e grava as mudanças, buscando a lista de novo depois de cada uma.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {Array<object>} props.events resposta de GET /events
 * @param {Array<object>} props.courses resposta de GET /courses
 * @param {Function} props.apiMessage texto da recusa da API
 * @param {number} props.version muda quando outra parte da aba grava um cargo; a lista é buscada de novo
 */
function PeopleRoles({ API_URL, events, courses, apiMessage, version }) {
  // null até a primeira resposta.
  const [people, setPeople] = useState(null)
  const [loadError, setLoadError] = useState('')
  // Pessoa do pop-up: guardada aqui porque some da lista ao perder o último cargo.
  const [opened, setOpened] = useState(null)
  // Concessão que o `×` da tabela quer revogar.
  const [confirming, setConfirming] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)
  const heading = useRef(null)
  const revokeButton = useRef(null)
  // Só a resposta do pedido mais novo vale.
  const latest = useRef(0)

  async function load() {
    const turn = ++latest.current
    try {
      const [grants, masters] = await Promise.all(['/roles', '/roles/masters'].map(async path => {
        const response = await fetch(`${API_URL}${path}`)
        const data = await response.json()
        if (!response.ok || !Array.isArray(data)) throw new Error(apiMessage(data, LOAD_FAILED))
        return data
      }))
      if (turn !== latest.current) return
      setPeople(groupByPerson(grants, masters))
      setLoadError('')
    } catch (error) {
      if (turn === latest.current) setLoadError(error.message || LOAD_FAILED)
    }
  }

  useEffect(() => {
    // Lista externa; os setters seguem a resposta HTTP.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  /** Grava e, aceito pela API, recarrega a lista antes de responder: o id da concessão pode mudar. */
  async function write(method, path, body, fallback) {
    setBusy(true)
    setFeedback(null)
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.success === false) return { message: apiMessage(data, fallback) }
      await load()
      return { data }
    } catch {
      return { message: NO_SERVER }
    } finally {
      setBusy(false)
    }
  }

  async function revoke({ grant }) {
    const { data, message } = await write('DELETE', `/roles/${grant.id}`, undefined, 'Não foi possível revogar o cargo.')
    setConfirming(null)
    setFeedback(data ? { ok: true, text: data.message || 'Cargo revogado.' } : { ok: false, text: message })
  }

  const person = opened && (people?.find(item => item.student_code === opened.student_code) || { ...opened, grants: [] })

  function close() {
    // Sem a linha, o nome que abriu a janela não existe mais; o foco vai para o título do cartão.
    if (!people?.some(item => item.student_code === opened.student_code)) heading.current.focus()
    setOpened(null)
  }

  return (
    <div className="adm-people">
      <AdminCard title={<span ref={heading} tabIndex={-1}>Pessoas e cargos</span>}>
        <p className="adm-muted">Uma pessoa pode ter vários cargos; eles se somam. O × tira só aquele cargo. Clique no nome para editar a pessoa.</p>
        {loadError && <p role="alert" className="adm-rule-error">{loadError}</p>}
        {people === null && !loadError && <p className="adm-muted">Carregando…</p>}
        {people?.length === 0 && <p className="adm-muted">Ninguém tem cargo ainda.</p>}
        {people?.length > 0 && (
          <AdminTable>
            <thead><tr><th>Pessoa</th><th>Cargos</th><th>Detalhes</th></tr></thead>
            <tbody>{people.map(item => {
              const details = item.grants.filter(grant => grant.role === 'professor')
              return (
                <tr key={item.student_code}>
                  <td>
                    <div className="adm-person">
                      <span className="adm-person-avatar" aria-hidden="true">{initials(item.name)}</span>
                      <span className="adm-person-text">
                        <button type="button" className="adm-person-name" aria-haspopup="dialog"
                          onClick={event => {
                            // Nem todo navegador dá foco no clique; a janela devolve o foco a quem o tinha.
                            event.currentTarget.focus()
                            setConfirming(null)
                            setFeedback(null)
                            setOpened(item)
                          }}>
                          {item.name}
                        </button>
                        <small>{item.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <ul className="adm-role-tags">
                      {item.master && <li className="adm-role-tag adm-role-tag--fixed">Administrador mestre · fixo</li>}
                      {item.grants.map(grant => (
                        <li key={grant.id} className={grant.role === 'professor' ? 'adm-role-tag adm-role-tag--teacher' : 'adm-role-tag'}>
                          {grantLabel(grant)}
                          <button type="button" className="adm-unlink" disabled={busy}
                            aria-label={`Revogar ${grantLabel(grant)} de ${item.name}`}
                            onClick={event => {
                              revokeButton.current = event.currentTarget
                              setFeedback(null)
                              setConfirming({ grant, name: item.name })
                            }}>×</button>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    {details.length === 0
                      ? <span className="adm-muted">n/a</span>
                      : details.map(grant => <div key={grant.id}>{teacherDetails(grant)}</div>)}
                  </td>
                </tr>
              )
            })}</tbody>
          </AdminTable>
        )}
        {confirming && (
          <RevokeConfirm key={confirming.grant.id} grant={confirming.grant} name={confirming.name} busy={busy}
            onCancel={() => { revokeButton.current.focus(); setConfirming(null) }}
            onConfirm={() => revoke(confirming)} />
        )}
        {feedback && <RoleFeedback feedback={feedback} />}
      </AdminCard>
      {person && (
        <PersonRolesModal key={person.student_code} person={person} events={events} courses={courses}
          busy={busy} write={write} onClose={close} />
      )}
    </div>
  )
}

export default PeopleRoles
