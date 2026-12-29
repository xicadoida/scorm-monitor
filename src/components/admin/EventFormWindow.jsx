// Janela `Criar evento` / `Editar evento`: campos, imagens, logos de apoio e pré-visualização. Não
// chama a API: as escritas saem por `actions`. Quem usa só a monta para quem pode criar ou editar.
import { useState } from 'react'
import EventImageField, { ImageThumb } from '../EventImageField'
import InfoHint from '../InfoHint'
import {
  CHOOSER_HINT,
  IMAGE_FIELD_HINTS,
  UPLOAD_AFTER_CREATE_NOTICE,
  chooserBlockReason,
  imageFieldForMessage,
} from '../../utils/eventImages.js'
import AdminButton from './AdminButton'
import AdminWindow from './AdminWindow'
import { eventForm, eventPayload, eventRefusal, newEventCode, textOn } from './eventRules.js'

const COLOR_FIELDS = [['color_primary', 'Cor principal *'], ['color_secondary', 'Cor de destaque *']]
const DISPLAY_OPTIONS = [
  ['show_progress', 'Mostrar barra de progresso nos cards'],
  ['show_footer', 'Mostrar rodapé com logos de apoio'],
]

/** Como o evento aparece para o aluno, com o que está no formulário (salvo ou não). */
function EventPreview({ form, footerLogos }) {
  const primary = { background: form.color_primary, color: textOn(form.color_primary) }
  const secondary = { background: form.color_secondary, color: textOn(form.color_secondary) }
  return (
    <aside className="adm-preview" aria-label="Pré-visualização do evento">
      <b>Pré-visualização do evento</b>
      <div className="adm-event-pv">
        <div className="adm-event-pv-head" style={primary}>{form.name.trim() || 'Nome do evento'}</div>
        <div className="adm-event-pv-body">
          <p className="adm-event-pv-desc">{form.description.trim() || 'Descrição do evento aparecerá aqui.'}</p>
          <strong>{form.item_name.trim() || 'Curso'} de exemplo</strong>
          {form.show_progress && <span className="adm-bar"><i style={{ width: '60%', background: form.color_secondary }} /></span>}
          <span className="adm-event-pv-btn" style={secondary}>Continuar</span>
        </div>
        {form.show_footer && footerLogos.length > 0 && (
          <div className="adm-event-pv-foot" style={primary}>
            <span>Apoio</span>
            {footerLogos.map(logo => <img key={logo.id} src={logo.url} alt="" />)}
          </div>
        )}
      </div>
    </aside>
  )
}

/** Logos de apoio de um evento já criado; cada inclusão e remoção grava na hora. */
function FooterLogos({ logos, allowSvg, error, onAdd, onRemove }) {
  const [link, setLink] = useState('')

  async function addLink() {
    if (await onAdd({ link: link.trim() })) setLink('')
  }

  return (
    <section className="adm-box" aria-label="Logos de apoio (rodapé)">
      <b>Logos de apoio (rodapé)</b>
      <InfoHint id="evento-apoio-lista-dica" label="Sobre: Logos de apoio" text={IMAGE_FIELD_HINTS.footer} />
      {logos.length === 0 ? (
        <p className="adm-muted">Nenhuma logo de apoio ainda.</p>
      ) : (
        <ul className="adm-event-logos">
          {logos.map(logo => (
            <li key={logo.id}>
              <ImageThumb src={logo.url} />
              <AdminButton variant="secondary" onClick={() => onRemove(logo.id)}>Remover</AdminButton>
            </li>
          ))}
        </ul>
      )}
      <EventImageField
        id="evento-apoio"
        label="Adicionar logo de apoio"
        hint={IMAGE_FIELD_HINTS.footer}
        allowSvg={allowSvg}
        value={link}
        onChange={setLink}
        onUploadFile={file => onAdd({ file })}
        onSubmitLink={addLink}
        error={error}
      />
    </section>
  )
}

/**
 * @param {object} props
 * @param {object} [props.event] item de GET /events; sem ele, a janela cria
 * @param {boolean} props.allowSvg a conta pode enviar SVG (só o mestre)
 * @param {string[]} [props.codes] códigos dos outros eventos, que a sugestão não repete
 * @param {object} props.actions `create(payload)`, `update(eventId, payload)`,
 *   `addFooterLogo(eventId, {file, link})` e `removeFooterLogo(eventId, logoId)` devolvem a recusa
 *   da API, ou '' quando ela aceitou; `upload(eventId, kind, file)` devolve `{url}` ou `{message}`
 * @param {() => void} props.onClose também depois de criar ou salvar
 */
function EventFormWindow({ event, allowSvg, codes = [], actions, onClose }) {
  const [form, setForm] = useState(() => eventForm(event))
  // Recusas por lugar: 'logo', 'icon', 'footer' e 'form' (pé da janela).
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  // Muda no `Limpar`, para os campos de imagem voltarem ao começo.
  const [version, setVersion] = useState(0)
  const title = event ? 'Editar evento' : 'Criar evento'
  const chooserReason = chooserBlockReason(form.slug)
  const footerLogos = event?.footer_logos || []

  function change(patch) {
    setForm(current => ({ ...current, ...patch }))
    setErrors({})
  }

  function clear() {
    setForm(eventForm())
    setErrors({})
    setVersion(value => value + 1)
  }

  async function send(submit) {
    submit.preventDefault()
    if (sending) return
    const refusal = eventRefusal(form, !event)
    if (refusal) {
      setErrors({ [refusal.field]: refusal.message })
      return
    }
    setSending(true)
    const payload = eventPayload(form)
    const message = event ? await actions.update(event.id, payload) : await actions.create(payload)
    setSending(false)
    if (message) setErrors({ [imageFieldForMessage(message) || 'form']: message })
    else onClose()
  }

  async function upload(kind, file) {
    const { url, message } = await actions.upload(event.id, kind, file)
    if (url) setForm(current => ({ ...current, [`${kind}_url`]: url }))
    setErrors(current => ({ ...current, [kind]: message || '' }))
  }

  async function addFooterLogo(logo) {
    const message = await actions.addFooterLogo(event.id, logo)
    setErrors(current => ({ ...current, footer: message }))
    return !message
  }

  async function removeFooterLogo(logoId) {
    const message = await actions.removeFooterLogo(event.id, logoId)
    setErrors(current => ({ ...current, footer: message }))
  }

  // O asterisco só aparece onde a exigência vale: na criação.
  const required = event ? '' : ' *'

  const imageField = (kind, label, hint) => (
    <EventImageField
      id={`evento-${kind}`}
      label={label}
      hint={hint}
      allowSvg={allowSvg}
      value={form[`${kind}_url`]}
      onChange={link => change({ [`${kind}_url`]: link })}
      onRemove={() => change({ [`${kind}_url`]: '' })}
      onUploadFile={event ? file => upload(kind, file) : undefined}
      uploadDisabledReason={event ? '' : UPLOAD_AFTER_CREATE_NOTICE}
      linkNote={`O link vale ao clicar em ${event ? 'Salvar evento' : 'Criar evento'}.`}
      error={errors[kind]}
    />
  )

  return (
    <AdminWindow
      wide
      title={title}
      onClose={onClose}
      footer={<>
        <AdminButton variant="secondary" className="adm-btn--left" disabled={sending} onClick={clear}>Limpar</AdminButton>
        {errors.form && <span role="alert" className="adm-warning">{errors.form}</span>}
        <AdminButton variant="secondary" onClick={onClose}>Cancelar</AdminButton>
        <AdminButton variant="accent" type="submit" form="adm-event" disabled={sending}>
          {event ? 'Salvar evento' : 'Criar evento'}
        </AdminButton>
      </>}
    >
      <div className="adm-event-form">
        <div key={version}>
          <form id="adm-event" onSubmit={send} noValidate>
            <div className="adm-event-top">
              <label className="adm-field">Nome do evento *
                <input className="adm-input" value={form.name} onChange={input => change({ name: input.target.value })} />
              </label>
              <div className="adm-field">
                <label htmlFor="evento-codigo">Código{required}</label>
                <span className="adm-inline adm-event-code">
                  <input id="evento-codigo" className="adm-input" placeholder="ev_..." maxLength={50} value={form.code}
                    onChange={input => change({ code: input.target.value })} />
                  <AdminButton variant="secondary" aria-label="Gerar código" title="Gerar código"
                    onClick={() => change({ code: newEventCode(codes) })}>Gerar</AdminButton>
                </span>
              </div>
              {COLOR_FIELDS.map(([field, label]) => (
                <label key={field} className="adm-field">{label}
                  <input className="adm-color" type="color" value={form[field]} onChange={input => change({ [field]: input.target.value })} />
                </label>
              ))}
            </div>
            <label className="adm-field">Descrição do evento{required}
              <textarea className="adm-input adm-course-desc" rows={2} placeholder="Resumo do evento, público e objetivos..."
                value={form.description} onChange={input => change({ description: input.target.value })} />
            </label>
            <div className="adm-pair">
              <label className="adm-field">Endereço público
                <input className="adm-input" placeholder="ex.: arctel" value={form.slug} onChange={input => change({ slug: input.target.value })} />
              </label>
              <label className="adm-field">Nome no lugar de "Curso"
                <input className="adm-input" placeholder="opcional, ex.: Módulo" value={form.item_name} onChange={input => change({ item_name: input.target.value })} />
              </label>
            </div>
            <div className="adm-pair">
              {imageField('logo', 'Logo completa', IMAGE_FIELD_HINTS.logo)}
              {imageField('icon', 'Ícone', IMAGE_FIELD_HINTS.icon)}
            </div>
            {event && <p className="adm-muted">Enviar arquivo grava na hora. Link e Remover só valem depois de Salvar evento.</p>}
            <div className="adm-event-options">
              {DISPLAY_OPTIONS.map(([field, label]) => (
                <label key={field} className="adm-check">
                  <input type="checkbox" checked={form[field]} onChange={input => change({ [field]: input.target.checked })} /> {label}
                </label>
              ))}
              <span>
                <label className="adm-check">
                  <input type="checkbox" checked={form.show_in_chooser && !chooserReason} disabled={Boolean(chooserReason)}
                    aria-describedby="evento-escolha-dica" onChange={input => change({ show_in_chooser: input.target.checked })} />
                  {' '}Mostrar na tela de escolha de ambiente
                </label>
                <InfoHint id="evento-escolha-dica" label="Sobre: Mostrar na tela de escolha de ambiente" text={CHOOSER_HINT} />
              </span>
              {chooserReason && <small className="adm-muted">{chooserReason}</small>}
            </div>
          </form>
          {event ? (
            <FooterLogos logos={footerLogos} allowSvg={allowSvg} error={errors.footer} onAdd={addFooterLogo} onRemove={removeFooterLogo} />
          ) : (
            form.show_footer && <p className="adm-muted">As logos de apoio são adicionadas depois de criar o evento.</p>
          )}
        </div>
        <EventPreview form={form} footerLogos={footerLogos} />
      </div>
    </AdminWindow>
  )
}

export default EventFormWindow
