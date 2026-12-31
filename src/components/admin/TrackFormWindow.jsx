// Janela `Nova trilha` / `Editar trilha`: campos, cursos em ordem, imagem e pré-visualização; na
// criação, também várias trilhas lidas de um JSON, uma por página. Não chama a API: o envio sai por
// `onSave`. Quem usa só a monta para quem escreve. Tema, resumo, competências, cursos previstos e
// acesso não se editam aqui: só são enviados quando vêm do JSON.
import { useState } from 'react'
import EventImageField from '../EventImageField'
import { readTrackBatch, trackTemplate } from '../../utils/batchJson'
import { validateImageLink } from '../../utils/eventImages.js'
import AdminBadge from './AdminBadge'
import AdminBatchPaste from './AdminBatchPaste'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'
import AdminPick from './AdminPick'
import AdminWindow from './AdminWindow'
import { BatchPageButtons, BatchPageInfo } from './BatchPages'
import { useBatchPages } from './useBatchPages'
import { suggestCode } from './courseRules.js'
import { COURSE_RELATIONS, hiddenProfiles, relationLabel, trackForm, trackPayload, trackRefusal } from './trackRules.js'

const IMAGE_HINT = 'Imagem de capa da trilha, em PNG, JPG, WEBP ou SVG. Por enquanto ela aparece só no painel.'

// Começo da recusa 409 de `POST /tracks`.
const CODE_TAKEN = 'Código de trilha já utilizado'

const ACCESS_LABELS = { open: 'Aberto', closed: 'Fechado', paid: 'Pago' }

/** O que veio do JSON e o formulário não edita. */
function ExtraFields({ extra }) {
  return (
    <div className="adm-field">
      Também vai no envio (do JSON)
      <dl className="adm-data">
        <dt>Acesso</dt><dd>{ACCESS_LABELS[extra.access ?? 'open']}</dd>
        <dt>Resumo</dt><dd>{extra.summary || '—'}</dd>
        <dt>Tema</dt><dd>{extra.theme || '—'}</dd>
        <dt>Competências</dt><dd>{extra.competencies?.join('; ') || '—'}</dd>
        <dt>Cursos previstos</dt><dd>{extra.planned_courses?.join('; ') || '—'}</dd>
      </dl>
    </div>
  )
}

/** Como a trilha fica com o que está no formulário. */
function TrackPreview({ form, image, area, profiles, courses }) {
  return (
    <section className="adm-preview" aria-label="Pré-visualização">
      <b>Pré-visualização</b>
      <AdminCard>
        {image
          ? <img className="adm-track-image" src={image} alt="Imagem da trilha" />
          : <span className="adm-track-image">Imagem da trilha</span>}
        <h3 className="adm-preview-title">{form.name.trim() || 'Nome da trilha'}</h3>
        <p className="adm-muted">{area || 'Área'}</p>
        <div className="adm-badges">{profiles.map(profile => <AdminBadge key={profile.code}>{profile.name}</AdminBadge>)}</div>
        {form.description.trim() && <p className="adm-course-text">{form.description}</p>}
        {courses.length === 0
          ? <p className="adm-muted">Escolha os cursos.</p>
          : <ol className="adm-track-list">{courses.map(course => <li key={course.code}>{course.title}</li>)}</ol>}
        <p className="adm-muted">Relação: {relationLabel(form.course_relation)}</p>
      </AdminCard>
    </section>
  )
}

/**
 * @param {object} props
 * @param {object} [props.track] resposta de `GET /tracks/{code}`; sem ela, a janela cria
 * @param {Array<{slug: string, name: string, trails: string[], profiles: object[]}>} props.areas
 *   `areas` de `GET /catalog/export`
 * @param {object[]} props.courses resposta de GET /courses
 * @param {string[]} props.takenCodes códigos das trilhas em uso, para sugerir um livre
 * @param {boolean} props.allowSvg a conta pode enviar SVG (só o mestre)
 * @param {(code: ?string, payload: object, file: ?File) => Promise<string>} props.onSave `code` nulo
 *   cria; devolve a recusa da API, ou '' quando a trilha foi gravada
 * @param {() => void} props.onClose também depois de salvar
 */
function TrackFormWindow({ track, areas, courses, takenCodes, allowSvg, onSave, onClose }) {
  const [initial] = useState(() => (track ? trackForm(track, areas) : null))
  const pages = useBatchPages(trackForm(track, areas))
  // `picked` é a imagem escolhida e o endereço temporário da prévia dela. Enquanto o código for o
  // `suggested` (ou estiver vazio), ele acompanha o nome.
  const { form, sent, failure, picked = null, suggested = '' } = pages.item
  const [pasting, setPasting] = useState(false)
  // Ao sair da colagem, o botão que a abriu recebe o foco: o que o tinha foi desmontado.
  const [leftPaste, setLeftPaste] = useState(false)
  const [sending, setSending] = useState(false)
  // Muda no `Limpar`, para o campo de imagem voltar ao começo.
  const [version, setVersion] = useState(0)
  // Códigos que a API recusou como usados: os das trilhas apagadas não vêm em `takenCodes`.
  const [refused, setRefused] = useState([])
  const taken = [...takenCodes, ...refused]

  const area = areas.find(item => item.slug === form.area)
  const allProfiles = areas.flatMap(item => item.profiles)
  const chosenProfiles = form.profiles.map(code => allProfiles.find(profile => profile.code === code)).filter(Boolean)
  const hidden = hiddenProfiles(track, areas)

  // Os mesmos cursos que a API aceita numa trilha.
  const eligible = courses.filter(course => course.active && !course.event_id && !course.archived_at)
  const titles = new Map([...(track?.courses ?? []), ...courses].map(course => [course.course_code, course.title]))
  const chosenCourses = form.courses.map(code => ({ code, title: titles.get(code) ?? code }))

  const link = validateImageLink(form.image_url)
  const preview = picked?.url ?? (link.ok ? link.url : '')

  function change(patch) {
    const next = { ...form, ...patch }
    if (!initial && 'name' in patch && (form.code === '' || form.code === suggested)) {
      next.code = suggestCode(patch.name, taken)
      pages.patch({ form: next, suggested: next.code, failure: '' })
      return
    }
    pages.patch({ form: next, failure: '' })
  }

  function generate() {
    const code = suggestCode(form.name, taken)
    pages.patch({ form: { ...form, code }, suggested: code, failure: '' })
  }

  function changeArea(slug) {
    const allowed = areas.find(item => item.slug === slug)?.profiles.map(profile => profile.code) ?? []
    change({ area: slug, profiles: form.profiles.filter(code => allowed.includes(code)) })
  }

  function pickImage(file) {
    if (picked) URL.revokeObjectURL(picked.url)
    pages.patch({ picked: file ? { file, url: URL.createObjectURL(file) } : null, failure: '' })
  }

  function move(index, step) {
    const next = [...form.courses]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    change({ courses: next })
  }

  function clear() {
    if (picked) URL.revokeObjectURL(picked.url)
    pages.clear()
    setVersion(value => value + 1)
  }

  function revokeImages() {
    for (const item of pages.items) if (item.picked) URL.revokeObjectURL(item.picked.url)
  }

  function close() {
    revokeImages()
    onClose()
  }

  function leavePaste() {
    setPasting(false)
    setLeftPaste(true)
  }

  function read(text) {
    // Os mesmos cursos que o formulário oferece.
    const result = readTrackBatch(text, { courses: eligible })
    if (result.errors.length === 0) {
      revokeImages()
      pages.load(result.items)
      leavePaste()
    }
    return result.errors
  }

  async function send(event) {
    event.preventDefault()
    if (sending || sent) return
    const reason = trackRefusal(form, { initial, file: picked?.file, allowSvg })
    if (reason) {
      pages.patch({ failure: reason })
      return
    }
    setSending(true)
    const message = await onSave(track?.code ?? null, trackPayload(form, initial), picked?.file ?? null)
    setSending(false)
    if (!track && message.startsWith(CODE_TAKEN)) setRefused(codes => [...codes, form.code.trim()])
    if (message) pages.patch({ failure: message })
    else if (pages.finish()) close()
  }

  if (pasting) {
    return (
      <AdminWindow bare title="Adicionar trilhas em lote" onClose={leavePaste}>
        <AdminBatchPaste template={trackTemplate(eligible)} onRead={read} onCancel={leavePaste} />
      </AdminWindow>
    )
  }

  return (
    <AdminWindow
      wide
      title={track ? 'Editar trilha' : 'Nova trilha'}
      onClose={close}
      actions={track ? undefined : <AdminButton variant="secondary" autoFocus={leftPaste} disabled={sending} onClick={() => setPasting(true)}>Adicionar em lote</AdminButton>}
      footer={<>
        {!track && <AdminButton variant="secondary" className="adm-btn--left" disabled={sending || sent} onClick={clear}>Limpar</AdminButton>}
        {failure && <span role="alert" className="adm-warning">{failure}</span>}
        {track ? <>
          <AdminButton variant="secondary" disabled={sending} onClick={close}>Cancelar</AdminButton>
          <AdminButton variant="accent" type="submit" form="adm-track" disabled={sending}>
            {sending ? 'Enviando...' : 'Salvar alterações'}
          </AdminButton>
        </> : <BatchPageButtons pages={pages} form="adm-track" sending={sending} />}
      </>}
    >
      <BatchPageInfo pages={pages} />
      <div className="adm-columns adm-columns--preview">
        <form id="adm-track" onSubmit={send} noValidate>
          {/* A chave por página zera o que os campos guardam sozinhos (buscas, arquivo). */}
          <fieldset key={pages.page} className="adm-fieldset" disabled={sending || sent}>
            {track ? <p className="adm-muted">Código: {track.code}</p> : (
              <div className="adm-field">
                <label htmlFor="adm-track-code">Código *</label>
                <span className="adm-inline">
                  <input id="adm-track-code" className="adm-input" value={form.code} onChange={event => change({ code: event.target.value })} />
                  <AdminButton variant="secondary" disabled={!form.name.trim()} onClick={generate}>Gerar código</AdminButton>
                </span>
                <small className="adm-muted">Cada trilha precisa de um código diferente, inclusive das apagadas.</small>
              </div>
            )}
            <label className="adm-field">Nome da trilha *
              <input className="adm-input" value={form.name} onChange={event => change({ name: event.target.value })} />
            </label>
            <label className="adm-field">Área de conhecimento *
              <select className="adm-input" value={form.area} onChange={event => changeArea(event.target.value)}>
                <option value="">Selecione a área</option>
                {areas.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <AdminPick
              label="Perfis da área *"
              placeholder={area ? 'Pesquisar ou adicionar perfil' : 'Selecione a área primeiro'}
              disabled={!area}
              options={(area?.profiles ?? []).filter(profile => !form.profiles.includes(profile.code)).map(profile => ({ value: profile.code, label: profile.name }))}
              onPick={code => change({ profiles: [...form.profiles, code] })}
            />
            <div className="adm-badges adm-track-chips">
              {chosenProfiles.map(profile => (
                <span key={profile.code} className="adm-linked">
                  <AdminBadge>{profile.name}</AdminBadge>
                  <button type="button" className="adm-unlink" aria-label={`Remover perfil ${profile.name}`}
                    onClick={() => change({ profiles: form.profiles.filter(code => code !== profile.code) })}>×</button>
                </span>
              ))}
            </div>
            {hidden.length > 0 && (
              <p className="adm-muted">Fora da lista, por estar sem área ativa: {hidden.join(', ')}. Mudar os perfis desliga da trilha.</p>
            )}
            <label className="adm-field">Relação entre os cursos
              <select className="adm-input" value={form.course_relation} onChange={event => change({ course_relation: event.target.value })}>
                {COURSE_RELATIONS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="adm-field">Descrição da trilha
              <textarea className="adm-input adm-course-desc" rows="3" value={form.description} onChange={event => change({ description: event.target.value })} />
            </label>
            <EventImageField
              key={version}
              id="trilha-imagem"
              label="Imagem da trilha"
              hint={IMAGE_HINT}
              allowSvg={allowSvg}
              value={form.image_url}
              onChange={image_url => change({ image_url })}
              onRemove={() => change({ image_url: '' })}
              onPickFile={pickImage}
              linkNote={`O link vale ao clicar em ${track ? 'Salvar alterações' : 'Enviar'}.`}
            />
            <AdminPick
              label="Cursos da trilha *"
              placeholder="Pesquisar curso pelo nome"
              options={eligible.filter(course => !form.courses.includes(course.course_code)).map(course => ({ value: course.course_code, label: `${course.title} · ${course.course_code}` }))}
              onPick={code => change({ courses: [...form.courses, code] })}
            />
            {chosenCourses.length > 0 && (
              <ol className="adm-att" aria-label="Cursos na ordem da trilha">
                {chosenCourses.map((course, index) => (
                  <li key={course.code} className="adm-att-row">
                    <span>{index + 1}. {course.title}</span>
                    <div className="adm-track-order">
                      <button type="button" className="adm-unlink" aria-label={`Subir ${course.title}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                      <button type="button" className="adm-unlink" aria-label={`Descer ${course.title}`} disabled={index === chosenCourses.length - 1} onClick={() => move(index, 1)}>↓</button>
                      <button type="button" className="adm-unlink" aria-label={`Remover curso ${course.title}`}
                        onClick={() => change({ courses: form.courses.filter(code => code !== course.code) })}>×</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {form.extra && <ExtraFields extra={form.extra} />}
          </fieldset>
        </form>
        <TrackPreview form={form} image={preview} area={area?.name} profiles={chosenProfiles} courses={chosenCourses} />
      </div>
    </AdminWindow>
  )
}

export default TrackFormWindow
