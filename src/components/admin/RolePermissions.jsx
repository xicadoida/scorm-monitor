// "O que cada cargo pode": cartões com interruptores para o mestre, tabela só de leitura para o
// delegado; os demais não veem nada. Lê e grava em `/roles/permissions`; quem recusa é a API.
import { useEffect, useRef, useState } from 'react'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminTable from './AdminTable'
import { adminRequest } from './adminRequest.js'
import LoadFailure from './LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import {
  MASTER, PERMISSION_COLUMNS, ROLE_SCOPES, cascade, cellText, countPowers, offColumns, powerView,
  toRequestBody, withOff,
} from '../../utils/permissions.js'

const people = count => `${count} ${count === 1 ? 'pessoa' : 'pessoas'}`

const lock = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

/** Cartão de um cargo: cada poder com interruptor, cadeado ou texto fixo, e o "Restaurar padrão". */
function RoleCard({ role, saving, failure, onChange }) {
  const count = countPowers(role)

  function toggle(column) {
    onChange(cascade(offColumns(role.cells), column, !role.cells[column].on))
  }

  return (
    <article className="adm-perm-role" aria-label={role.label} aria-busy={saving}>
      <header className="adm-perm-head">
        <div>
          <h3 className="adm-perm-name">{role.label}</h3>
          <p className="adm-perm-scope">{ROLE_SCOPES[role.role]} · {people(role.people)}</p>
        </div>
        <span className="adm-perm-count" title="Poderes ligados">{count.on}/{count.total}</span>
      </header>
      {failure && <p role="alert" className="adm-rule-error">{failure}</p>}
      <ul className="adm-perm-list">
        {PERMISSION_COLUMNS.map(({ key, label }) => {
          const view = powerView(role.role, key, role.cells[key])
          return (
            <li key={key} data-column={key}>
              <span>
                {label}
                {view.kind === 'switch' && view.text !== 'Sim' && <small>{view.text}</small>}
              </span>
              {view.kind === 'switch' && (
                <button
                  type="button"
                  className="adm-perm-switch"
                  role="switch"
                  aria-checked={role.cells[key].on}
                  aria-pressed={role.cells[key].on}
                  aria-disabled={saving}
                  aria-label={`${label} para ${role.label}`}
                  onClick={() => toggle(key)}
                />
              )}
              {view.kind === 'locked' && <span className="adm-perm-locked">{lock}Fora do teto</span>}
              {view.kind === 'fixed' && <span className="adm-perm-fixed">{view.text}</span>}
            </li>
          )
        })}
      </ul>
      <AdminButton variant="secondary" aria-disabled={saving} onClick={() => onChange([])}>Restaurar padrão</AdminButton>
    </article>
  )
}

/** Tabela de leitura: uma linha por cargo, com o mestre na primeira. */
function PermissionsTable({ roles }) {
  const lines = [{ role: MASTER, label: 'Administrador mestre', cells: {} }, ...roles]
  return (
    <div className="adm-perm-table">
      <AdminTable>
        <thead>
          <tr>
            <th scope="col">Cargo</th>
            {PERMISSION_COLUMNS.map(column => (
              <th key={column.key} scope="col" className={column.personalData ? 'adm-perm-personal' : undefined}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map(line => (
            <tr key={line.role}>
              <th scope="row">{line.label}<small>{ROLE_SCOPES[line.role]}</small></th>
              {PERMISSION_COLUMNS.map(column => {
                const text = cellText(line.role, column.key, line.cells[column.key])
                const classes = [column.personalData && 'adm-perm-personal', (text === 'Não' || text === 'Desligado') && 'adm-perm-no']
                return <td key={column.key} className={classes.filter(Boolean).join(' ') || undefined}>{text}</td>
              })}
            </tr>
          ))}
        </tbody>
      </AdminTable>
    </div>
  )
}

/**
 * Matriz de poderes da aba `Acessos e perfis`. Cada interruptor grava na hora; na recusa, o cartão
 * volta ao que era e mostra a mensagem da API. Enquanto um cargo grava, os cliques nele são ignorados,
 * para um pedido não sair com a lista calculada antes da resposta do outro.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {number} props.peopleVersion muda quando um cargo é concedido, trocado ou revogado; as
 *   contagens de pessoas são lidas de novo
 */
function RolePermissions({ API_URL, access, peopleVersion }) {
  const editable = access.shows.roles
  const visible = editable || access.profile === 'delegate'
  const [roles, setRoles] = useState(null)
  // A leitura da matriz falhou; `version` muda no `Tentar de novo`.
  const [loadFailure, setLoadFailure] = useState(null)
  const [version, setVersion] = useState(0)
  const [saving, setSaving] = useState({})
  const [failures, setFailures] = useState({})
  // Trava imediata: o estado só muda no próximo desenho e não segura o segundo clique.
  const pending = useRef(new Set())

  useEffect(() => {
    if (!visible) return undefined
    let cancelled = false
    adminRequest(`${API_URL}/roles/permissions`).then(({ data, failure }) => {
      if (cancelled) return
      if (failure || !Array.isArray(data.roles)) {
        setLoadFailure(failure ?? describeFailure({ status: 200 }))
        return
      }
      // Numa releitura só a contagem entra: os interruptores podem estar no meio de uma gravação.
      setRoles(current => current
        ? current.map(item => ({ ...item, people: data.roles.find(next => next.role === item.role)?.people ?? item.people }))
        : data.roles)
      setLoadFailure(null)
    })
    return () => { cancelled = true }
  }, [API_URL, visible, version, peopleVersion])

  if (!visible) return null

  const replace = next => setRoles(current => current.map(item => item.role === next.role ? next : item))

  async function save(role, off) {
    const key = role.role
    if (pending.current.has(key)) return
    pending.current.add(key)
    const body = toRequestBody(off, role.cells)
    setSaving(current => ({ ...current, [key]: true }))
    setFailures(current => ({ ...current, [key]: '' }))
    replace(withOff(role, body.off))

    const refuse = message => {
      replace(role)
      setFailures(current => ({ ...current, [key]: message }))
    }
    const { data, failure } = await adminRequest(`${API_URL}/roles/permissions/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (failure) refuse(failure.message)
    else if (data.role) replace(data.role)
    pending.current.delete(key)
    setSaving(current => ({ ...current, [key]: false }))
  }

  return (
    <div className="adm-perm">
      <AdminCard title="O que cada cargo pode">
        <p className="adm-muted">{editable
          ? 'Um cartão por cargo. Ligue e desligue os poderes; os travados estão acima do teto.'
          : 'Poderes de fábrica de cada cargo (o teto). A coluna amarela é o dado pessoal: só administradores veem e-mail, convites e acessos. Todo cargo também tem o que o aluno tem.'}</p>
        {!roles && loadFailure && <LoadFailure failure={loadFailure} onRetry={() => setVersion(value => value + 1)} />}
        {!roles && !loadFailure && <p className="adm-muted">Carregando permissões…</p>}
        {roles && editable && <>
          <p className="adm-perm-note">
            <strong>Regra:</strong> dá para tirar um poder de um cargo e devolver depois, mas só até o <strong>teto</strong> do cargo, o que ele tem de fábrica (o cadeado marca o que está acima). Nenhum cargo chega ao poder total do mestre.
            <br />
            <strong>Prioridade:</strong> quem tem prioridade maior só altera as permissões e os cargos de quem tem prioridade menor. Ninguém mexe no próprio nível nem acima.
          </p>
          <p className="adm-perm-note">O <strong>Administrador mestre</strong> tem tudo e não é editável.</p>
          <div className="adm-perm-grid">
            {roles.map(role => (
              <RoleCard
                key={role.role}
                role={role}
                saving={Boolean(saving[role.role])}
                failure={failures[role.role]}
                onChange={off => save(role, off)}
              />
            ))}
          </div>
        </>}
        {roles && !editable && <PermissionsTable roles={roles} />}
      </AdminCard>
    </div>
  )
}

export default RolePermissions
