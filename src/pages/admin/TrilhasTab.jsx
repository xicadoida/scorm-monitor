// Aba Trilhas do painel: cartões com filtros de área e perfil, `+ Nova trilha`, a ficha e a janela de
// edição. Só lê as rotas de trilha; a escrita vem de AdminPage e a permissão, do `access` de
// utils/roles.js.
import { useEffect, useState } from 'react'
import AdminBadge from '../../components/admin/AdminBadge'
import AdminButton from '../../components/admin/AdminButton'
import { adminRequest } from '../../components/admin/adminRequest.js'
import LoadFailure from '../../components/admin/LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import TrackFormWindow from '../../components/admin/TrackFormWindow'
import TrackWindow from '../../components/admin/TrackWindow'
import { PUBLICATION_BADGES, catalogPath, coursesLabel, filterOptions, publicationByCode, writerTracks } from '../../components/admin/trackRules.js'
import { applyCatalogFilters, hasCatalogFilters } from '../../utils/catalogFilters.js'
import { seesTracks } from '../../utils/adminHome'

const IN_EVENT = 'Trilhas existem só no IAClube, e você está no ambiente de um evento. Para ver as trilhas, troque para o IAClube.'

/**
 * Trilhas, o estado de publicação de cada uma e as áreas com os perfis. Quem escreve lista as da
 * exportação, que inclui as sem curso ativo; a consulta, as de `GET /tracks`. `tracks` e `states`
 * ficam null quando a leitura falha, e `failure` diz por quê; `loading` acaba quando as duas rotas respondem. `reload` lê de
 * novo sem apagar o que está na tela.
 */
function useTracks(API_URL, path, writer, enabled) {
  const [data, setData] = useState({ loading: true, tracks: null, states: null, areas: [] })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    const get = route => adminRequest(`${API_URL}${route}`)
    Promise.all([get('/tracks'), get(path)]).then(([listResult, catalogResult]) => {
      if (cancelled) return
      const list = listResult.data
      const catalog = catalogResult.data ?? null
      const listed = Array.isArray(list?.tracks) ? list.tracks : null
      const complete = Array.isArray(catalog?.trails) && Array.isArray(catalog?.areas)
      setData({
        loading: false,
        tracks: writer ? (listed && complete ? writerTracks(catalog, listed) : null) : listed,
        states: publicationByCode(catalog),
        areas: catalog?.areas ?? [],
        // Resposta que chegou sem o formato esperado conta como erro do servidor.
        failure: listResult.failure ?? catalogResult.failure ?? (listed && complete ? null : describeFailure({ status: 200 })),
      })
    })
    return () => { cancelled = true }
  }, [API_URL, path, writer, enabled, version])

  const setPublication = (code, publication) =>
    setData(current => ({ ...current, states: new Map(current.states).set(code, publication) }))

  return { ...data, setPublication, reload: () => setVersion(value => value + 1) }
}

/** Faixa de capa do cartão: código, número de cursos e uma linha de pontos (de 2 a 6). */
function TrackCover({ code, count }) {
  const dots = Math.max(2, Math.min(6, count))
  return (
    <span className="adm-cover adm-cover--track">
      <span className="adm-cover-top">
        <span className="adm-cover-badge">{code}</span>
        <span className="adm-cover-count">{coursesLabel(count)}</span>
      </span>
      <span className="adm-dots" aria-hidden="true">
        {Array.from({ length: dots }, (_, index) => <span key={index} />)}
      </span>
    </span>
  )
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {boolean} props.inEvent a sessão está num ambiente de evento
 * @param {object[]} props.courses resposta de GET /courses
 * @param {(courseCode: string) => void} props.onOpenCourse abre a janela do curso
 * @param {boolean} props.creating a janela `Nova trilha` está aberta
 * @param {(open: boolean) => void} props.onCreatingChange
 * @param {object} props.actions escritas de AdminPage: `publish(code, publication)` e `archive(code)`
 *   devolvem true quando a API aceitou; `save(code, payload, file)` devolve a recusa, ou ''
 */
function TrilhasTab({ API_URL, access, inEvent, courses, creating, onCreatingChange, onOpenCourse, actions }) {
  const enabled = seesTracks(access, inEvent)
  const canWrite = !access.readOnly
  const { loading, tracks, states, areas, failure, setPublication, reload } = useTracks(API_URL, catalogPath(access), canWrite, enabled)
  const [area, setArea] = useState('')
  const [profile, setProfile] = useState('')
  const [openCode, setOpenCode] = useState(null)
  // Ficha da trilha em edição (resposta de `GET /tracks/{code}`).
  const [editing, setEditing] = useState(null)

  if (inEvent) return <p className="adm-muted" role="status">{IN_EVENT}</p>
  if (!enabled) return null
  if (loading) return <p className="adm-muted">Carregando...</p>
  if (!tracks) return <LoadFailure failure={failure ?? undefined} onRetry={reload} />

  const options = filterOptions(tracks)
  const filters = { areas: area ? [area] : [], profiles: profile ? [profile] : [] }
  const shown = applyCatalogFilters(tracks, filters)
  const openTrack = tracks.find(track => track.code === openCode)

  async function publish(code, publication) {
    if (await actions.publish(code, publication)) setPublication(code, publication)
  }

  async function save(code, payload, file) {
    const message = await actions.save(code, payload, file)
    if (!message) reload()
    return message
  }

  async function archive(code) {
    const archived = await actions.archive(code)
    if (archived) reload()
    return archived
  }

  const formProps = {
    areas,
    courses,
    takenCodes: tracks.map(track => track.code),
    allowSvg: access.profile === 'master',
    onSave: save,
  }

  return (
    <>
      {!states && (
        <p role="alert" className="adm-warning">
          Não foi possível carregar o estado de publicação. {failure?.message}{' '}
          <button type="button" className="adm-link" onClick={reload}>Tentar de novo</button>
        </p>
      )}
      <div className="adm-chips">
        <select className="adm-input adm-track-filter" aria-label="Filtrar por área de conhecimento" value={area} onChange={event => setArea(event.target.value)}>
          <option value="">Todas as áreas</option>
          {options.areas.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
        <select className="adm-input adm-track-filter" aria-label="Filtrar por perfil" value={profile} onChange={event => setProfile(event.target.value)}>
          <option value="">Todos os perfis</option>
          {options.profiles.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
        {hasCatalogFilters(filters) && (
          <AdminButton variant="secondary" onClick={() => { setArea(''); setProfile('') }}>Limpar filtros</AdminButton>
        )}
        <span className="adm-muted" role="status">Mostrando {shown.length} de {tracks.length} {tracks.length === 1 ? 'trilha' : 'trilhas'}</span>
        {canWrite && <AdminButton variant="accent" className="adm-chips-action" onClick={() => onCreatingChange(true)}>+ Nova trilha</AdminButton>}
      </div>

      {tracks.length === 0 ? (
        <p className="adm-muted">{canWrite ? 'Nenhuma trilha cadastrada.' : 'Nenhuma trilha com curso cadastrado.'}</p>
      ) : shown.length === 0 ? (
        <p className="adm-muted">Nenhuma trilha encontrada para esses filtros.</p>
      ) : (
        <div className="adm-courses">
          {shown.map(track => {
            const badge = PUBLICATION_BADGES[states?.get(track.code)]
            return (
              <button key={track.code} type="button" className="adm-course adm-track" onClick={() => setOpenCode(track.code)}>
                <TrackCover code={track.code} count={track.courses_count} />
                <span className="adm-course-body">
                  <strong>{track.name}</strong>
                  <span className="adm-muted">{track.area || track.areas?.join(', ') || 'Sem área'}</span>
                  <span className="adm-course-foot">
                    <span className="adm-badges">
                      {badge && <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>}
                      {track.profiles?.map(name => <AdminBadge key={name}>{name}</AdminBadge>)}
                    </span>
                    <span className="adm-course-cta">Acessar</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {openTrack && !editing && (
        <TrackWindow
          key={openTrack.code}
          API_URL={API_URL}
          track={openTrack}
          publication={states?.get(openTrack.code)}
          canWrite={canWrite}
          onPublish={publication => publish(openTrack.code, publication)}
          onEdit={setEditing}
          onArchive={() => archive(openTrack.code)}
          openableCodes={new Set(courses.map(course => course.course_code))}
          onOpenCourse={onOpenCourse}
          onClose={() => setOpenCode(null)}
        />
      )}
      {editing && canWrite && <TrackFormWindow {...formProps} track={editing} onClose={() => setEditing(null)} />}
      {creating && canWrite && <TrackFormWindow {...formProps} onClose={() => onCreatingChange(false)} />}
    </>
  )
}

export default TrilhasTab
