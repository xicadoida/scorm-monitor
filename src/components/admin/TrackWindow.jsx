// Ficha de uma trilha: descrição, tema, público, competências, cursos em ordem, publicar ou ocultar,
// editar e apagar. Lê `GET /tracks/{code}`; não grava nem decide permissão: quem usa entrega as ações.
import { useEffect, useState } from 'react'
import AdminBadge from './AdminBadge'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminWindow from './AdminWindow'
import { adminRequest } from './adminRequest.js'
import LoadFailure from './LoadFailure'
import { describeFailure } from '../../utils/serverErrors.js'
import PencilIcon from './PencilIcon'
import { PUBLICATION_BADGES, coursesLabel, relationLabel } from './trackRules.js'

/**
 * Ficha da trilha; a API recusa com texto próprio a trilha restrita para quem só consulta.
 * `version` muda para ler de novo.
 */
function useTrackDetail(API_URL, code, version) {
  const [state, setState] = useState({ detail: null, failure: null })

  useEffect(() => {
    let cancelled = false
    adminRequest(`${API_URL}/tracks/${encodeURIComponent(code)}`).then(({ data, failure }) => {
      if (cancelled) return
      if (!failure && Array.isArray(data.courses)) setState({ detail: data, failure: null })
      else setState({ detail: null, failure: failure ?? describeFailure({ status: 200 }) })
    })
    return () => { cancelled = true }
  }, [API_URL, code, version])

  return state
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {object} props.track item de `GET /tracks`
 * @param {?string} props.publication estado atual; sem ele não há selo nem botão de publicar
 * @param {boolean} props.canWrite a conta escreve (falso para a consulta): publicar, editar e apagar
 * @param {(detail: object) => void} props.onEdit recebe a ficha carregada
 * @param {() => Promise<boolean>} props.onArchive true quando a API aceitou
 * @param {(publication: 'published'|'hidden') => Promise<void>} props.onPublish
 * @param {Set<string>} props.openableCodes cursos que o painel sabe abrir
 * @param {(courseCode: string) => void} props.onOpenCourse
 * @param {() => void} props.onClose
 */
function TrackWindow({ API_URL, track, publication, canWrite, onPublish, onEdit, onArchive, openableCodes, onOpenCourse, onClose }) {
  const [version, setVersion] = useState(0)
  const { detail, failure } = useTrackDetail(API_URL, track.code, version)
  const [saving, setSaving] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [typed, setTyped] = useState('')
  const badge = PUBLICATION_BADGES[publication]
  const published = publication === 'published'

  async function toggle() {
    setSaving(true)
    await onPublish(published ? 'hidden' : 'published')
    setSaving(false)
  }

  async function archive(event) {
    event.preventDefault()
    if (typed !== 'EXCLUIR' || saving) return
    setSaving(true)
    if (await onArchive()) onClose()
    else setSaving(false)
  }

  return (
    <AdminWindow
      title={track.name}
      onClose={onClose}
      wide
      actions={canWrite && (
        <div className="adm-window-actions">
          <button type="button" className="adm-icon-btn" aria-label="Editar trilha" title="Editar trilha"
            disabled={!detail} onClick={() => onEdit(detail)}>
            <PencilIcon />
          </button>
        </div>
      )}
      footer={<>
        {canWrite && (
          <AdminButton variant="secondary" className="adm-btn--left" onClick={() => { setArchiving(true); setTyped('') }}>
            Apagar trilha
          </AdminButton>
        )}
        {canWrite && badge && (
          <AdminButton variant={published ? 'secondary' : 'accent'} disabled={saving} onClick={toggle}>
            {published ? 'Ocultar trilha' : 'Publicar trilha'}
          </AdminButton>
        )}
        <AdminButton variant="secondary" onClick={onClose}>Fechar</AdminButton>
      </>}
    >
      <div className="adm-ficha-head">
        <p className="adm-muted">
          {[track.code, track.area, coursesLabel(track.courses_count), detail && relationLabel(detail.course_relation)].filter(Boolean).join(' · ')}
        </p>
        {badge && <span className="adm-badges" role="status"><AdminBadge tone={badge.tone}>{badge.label}</AdminBadge></span>}
      </div>

      {failure && <LoadFailure failure={failure} onRetry={() => setVersion(value => value + 1)} />}
      {!detail && !failure && <p className="adm-muted">Carregando...</p>}
      {detail && (
        <div className="adm-columns adm-columns--preview">
          <div>
            <AdminCard title="Descrição da trilha">
              <p className="adm-course-text">{detail.description || 'Sem descrição cadastrada.'}</p>
            </AdminCard>
            <AdminCard title="Tema">
              <p className="adm-course-text">{detail.theme || 'Sem tema cadastrado.'}</p>
            </AdminCard>
            <AdminCard title="Público">
              {detail.target_audience?.length > 0
                ? (
                  <div className="adm-badges">
                    {detail.target_audience.map(profile => (
                      <AdminBadge key={profile.name}>{[profile.name, profile.area].filter(Boolean).join(' · ')}</AdminBadge>
                    ))}
                  </div>
                )
                : <p className="adm-muted">Nenhum perfil ligado.</p>}
            </AdminCard>
            <AdminCard title="Competências">
              {detail.exit_competencies?.length > 0
                ? <ul className="adm-track-list">{detail.exit_competencies.map(text => <li key={text}>{text}</li>)}</ul>
                : <p className="adm-muted">Nenhuma competência cadastrada.</p>}
            </AdminCard>
          </div>
          <AdminCard title="Cursos da trilha">
            {detail.courses.length === 0
              ? <p className="adm-muted">Nenhum curso vinculado ainda.</p>
              : (
                <ol className="adm-att adm-track-courses">
                  {detail.courses.map((course, index) => (
                    <li key={course.course_code} className="adm-att-row">
                      <span>
                        <strong>{index + 1}. {course.title}</strong>
                        <small className="adm-muted">{[course.course_code, course.duration_hours ? `${course.duration_hours} h` : null].filter(Boolean).join(' · ')}</small>
                      </span>
                      {openableCodes.has(course.course_code) && (
                        <AdminButton variant="secondary" aria-label={`Ver curso ${course.title}`} onClick={() => onOpenCourse(course.course_code)}>Ver curso</AdminButton>
                      )}
                    </li>
                  ))}
                </ol>
              )}
          </AdminCard>
        </div>
      )}

      {archiving && (
        <form className="adm-box adm-box--danger" onSubmit={archive}>
          <p>Apagar <b>{track.name}</b> tira a trilha das telas. Cursos e histórico são preservados, e o código continua reservado.</p>
          <label className="adm-field">Digite EXCLUIR para confirmar
            <input className="adm-input" autoFocus autoComplete="off" value={typed} onChange={event => setTyped(event.target.value)} />
          </label>
          <div className="adm-box-actions">
            <AdminButton variant="secondary" onClick={() => setArchiving(false)}>Cancelar</AdminButton>
            <AdminButton variant="accent" type="submit" disabled={typed !== 'EXCLUIR' || saving}>Confirmar exclusão</AdminButton>
          </div>
        </form>
      )}
    </AdminWindow>
  )
}

export default TrackWindow
