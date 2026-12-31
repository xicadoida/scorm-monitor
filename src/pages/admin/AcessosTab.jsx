// Aba `Acessos e perfis` do painel: filtros, números, perfis, últimos acessos e auditoria de
// `/admin/insights/*` e, embaixo, nesta ordem, o cartão de conceder cargo, a matriz do que cada cargo
// pode e o cartão `Pessoas e cargos`.
// Não decide quem vê a aba nem os blocos: isso é do `access` de utils/roles.js.
import { useEffect, useState } from 'react'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminButton from '../../components/admin/AdminButton'
import AdminCard from '../../components/admin/AdminCard'
import AdminStat from '../../components/admin/AdminStat'
import AdminTable from '../../components/admin/AdminTable'
import GrantRoleForm from '../../components/admin/GrantRoleForm'
import PeopleRoles from '../../components/admin/PeopleRoles'
import RolePermissions from '../../components/admin/RolePermissions'
import { adminRequest } from '../../components/admin/adminRequest.js'
import LoadFailure from '../../components/admin/LoadFailure'

const EMPTY_FILTERS = {
  start_date: "",
  end_date: "",
  event_id: "",
  person_type: "",
  success: ""
}

const PERSON_TYPE_LABELS = { pf: "Pessoa física", pj: "Pessoa jurídica", not_informed: "Não informado" }

const personTypeLabel = value => PERSON_TYPE_LABELS[value] || "Não informado"
const formatDateTime = value => value ? new Date(value).toLocaleString("pt-BR") : "—"

/**
 * Aba `Acessos e perfis`. Fica montada com o painel e, fechada, não desenha nada: assim os filtros
 * e os últimos números continuam os mesmos ao voltar para a aba.
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {boolean} props.open a aba é a escolhida; cada abertura busca os indicadores de novo
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {Array<object>} props.events resposta de GET /events
 * @param {Array<object>} props.courses resposta de GET /courses
 */
function AcessosTab({ API_URL, open, access, events, courses }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [summary, setSummary] = useState(null)
  const [profileStats, setProfileStats] = useState(null)
  const [accessLog, setAccessLog] = useState([])
  const [ipActivity, setIpActivity] = useState([])
  const [loading, setLoading] = useState(false)
  // Falha da última busca; sai quando uma busca dá certo.
  const [failure, setFailure] = useState(null)
  // Cargos concedidos pelo cartão `Conceder um cargo`: o cartão de pessoas busca a lista de novo.
  const [granted, setGranted] = useState(0)
  // Cargos mudados pelo cartão de pessoas, que já se recarrega sozinho: só a matriz precisa saber.
  const [changed, setChanged] = useState(0)

  /** Busca os quatro indicadores com os filtros da tela; se um falhar, mantém os números anteriores. */
  async function loadInsights() {
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "") params.set(key, value)
    })
    params.set("limit", "100")
    const query = params.toString()
    const results = await Promise.all(['summary', 'profile-stats', 'access-log', 'ip-activity']
      .map(name => adminRequest(`${API_URL}/admin/insights/${name}?${query}`)))
    const failed = results.find(result => result.failure)
    if (failed) setFailure(failed.failure)
    else {
      const [summaryData, profilesData, logData, ipData] = results.map(result => result.data)
      setFailure(null)
      setSummary(summaryData.summary || null)
      setProfileStats(profilesData)
      setAccessLog(logData.entries || [])
      setIpActivity(ipData.hashes || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    // O indicador de carregamento acompanha uma requisição externa ao abrir a aba. Só a abertura
    // busca: mudar um filtro espera o botão.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) loadInsights()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const setFilter = key => event => {
    const { value } = event.target
    setFilters(current => ({ ...current, [key]: value }))
  }
  const lastAccesses = summary?.last_accesses || []
  const byEvent = profileStats?.by_event || []

  return (
    <>
      <p className="adm-muted">Indicadores administrativos sem armazenar IPs reais. O identificador de origem abaixo é um hash irreversível.</p>

      <AdminCard>
        <form className="adm-filters" onSubmit={event => { event.preventDefault(); loadInsights() }}>
          <label className="adm-field">Início<input type="date" className="adm-input" value={filters.start_date} onChange={setFilter("start_date")} /></label>
          <label className="adm-field">Fim<input type="date" className="adm-input" value={filters.end_date} onChange={setFilter("end_date")} /></label>
          <label className="adm-field">Evento
            <select className="adm-input" value={filters.event_id} onChange={setFilter("event_id")}>
              <option value="">Todos</option>
              {events.filter(event => access.coversEvent(event.id)).map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
          <label className="adm-field">Perfil
            <select className="adm-input" value={filters.person_type} onChange={setFilter("person_type")}>
              <option value="">Todos</option>
              {Object.entries(PERSON_TYPE_LABELS).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
            </select>
          </label>
          <label className="adm-field">Resultado
            <select className="adm-input" value={filters.success} onChange={setFilter("success")}>
              <option value="">Todos</option>
              <option value="true">Sucesso</option>
              <option value="false">Falha</option>
            </select>
          </label>
          <AdminButton type="submit" disabled={loading}>{loading ? "Atualizando…" : "Aplicar filtros"}</AdminButton>
        </form>
      </AdminCard>

      {failure && <LoadFailure failure={failure} onRetry={loadInsights} />}

      {/* Sem nenhuma busca certa, os quadros zerados diriam que não houve acesso. */}
      {(!failure || summary) && <>
        <div className="adm-stats adm-stats--four">
          <AdminStat value={summary?.total_registrations ?? "—"} label="Cadastros" />
          <AdminStat value={summary?.total_successful_logins ?? "—"} label="Logins bem-sucedidos" />
          <AdminStat value={summary?.unique_people_accessed ?? "—"} label="Pessoas que acessaram" />
          <AdminStat value={ipActivity.length} label="Eventos de origem" />
        </div>

        <div className="adm-access-columns">
          <div>
            <AdminCard title="Perfis de cadastro">
              <ul className="adm-lines">
                {Object.keys(PERSON_TYPE_LABELS).map(type => (
                  <li key={type}><span>{personTypeLabel(type)}</span><strong>{profileStats?.by_person_type?.[type] ?? 0}</strong></li>
                ))}
              </ul>
            </AdminCard>
            <AdminCard title="Cadastros por evento">
              {byEvent.length === 0 ? <p className="adm-muted">Ainda não há dados de perfil.</p> : (
                <ul className="adm-lines">
                  {byEvent.map(row => <li key={row.event}><span>{row.event}</span><strong>{row.count}</strong></li>)}
                </ul>
              )}
            </AdminCard>
          </div>
          <AdminCard title="Últimos acessos">
            {lastAccesses.length === 0 ? <p className="adm-muted">Nenhum login registrado para este filtro.</p> : (
              <ul className="adm-lines">
                {lastAccesses.map((row, index) => (
                  <li key={`${row.student_code}-${index}`}>
                    <span>{row.name || "—"}<small>{row.email || "—"}</small></span>
                    <time>{formatDateTime(row.at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>

        <details className="adm-card adm-collapse">
          <summary>Ver trilha de auditoria ({accessLog.length} registros)</summary>
          <AdminTable>
            <thead><tr><th>Quando</th><th>Ação</th><th>Resultado</th><th>Pessoa</th><th>Perfil</th><th>Evento</th><th>Origem anonimizada</th></tr></thead>
            <tbody>{accessLog.map(entry => (
              <tr key={entry.id}>
                <td>{formatDateTime(entry.created_at)}</td>
                <td>{entry.event_type}</td>
                <td><AdminBadge tone={entry.success ? "ok" : "warn"}>{entry.success ? "Sucesso" : "Falha"}</AdminBadge></td>
                <td>{entry.name || "Não identificado"}{entry.email ? <><br /><small>{entry.email}</small></> : null}</td>
                <td>{personTypeLabel(entry.person_type)}</td>
                <td>{entry.event || "Padrão/legado"}</td>
                <td className="adm-hash">{entry.ip_hash || "Não configurado"}</td>
              </tr>
            ))}</tbody>
          </AdminTable>
        </details>

        <details className="adm-card adm-collapse">
          <summary>Ver origens com mais atividade</summary>
          <AdminTable>
            <thead><tr><th>Identificador anonimizado</th><th>Eventos</th><th>Sinal</th></tr></thead>
            <tbody>{ipActivity.length === 0 ? <tr><td colSpan="3">Nenhuma origem anonimizada registrada.</td></tr> : ipActivity.map(row => (
              <tr key={row.ip_hash}>
                <td className="adm-hash">{row.ip_hash}</td>
                <td>{row.count}</td>
                <td><AdminBadge tone={row.suspicious ? "warn" : "ok"}>{row.suspicious ? "Acima do limite" : "Normal"}</AdminBadge></td>
              </tr>
            ))}</tbody>
          </AdminTable>
        </details>
      </>}

      {access.shows.roles && (
        <GrantRoleForm API_URL={API_URL} events={events} courses={courses} onGranted={() => setGranted(current => current + 1)} />
      )}
      <RolePermissions API_URL={API_URL} access={access} peopleVersion={granted + changed} />
      {access.shows.roles && (
        <PeopleRoles API_URL={API_URL} events={events} courses={courses} version={granted}
          onChanged={() => setChanged(current => current + 1)} />
      )}
    </>
  )
}

export default AcessosTab
