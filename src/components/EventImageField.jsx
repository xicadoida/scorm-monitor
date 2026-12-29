import { useState } from 'react'
import InfoHint from './InfoHint'
import AdminButton from './admin/AdminButton'
import { validateImageLink } from '../utils/eventImages'

const RASTER_TYPES = 'image/png,image/jpeg,image/webp,image/x-icon,.ico'

/**
 * Miniatura de uma imagem já salva (ou escolhida por link).
 * Se o endereço não carregar, avisa em texto em vez de deixar um quadro vazio.
 *
 * @param {object} props
 * @param {string} props.src endereço da imagem
 */
export function ImageThumb({ src }) {
  const [failedSrc, setFailedSrc] = useState('')
  if (failedSrc === src) {
    return <span className="adm-warning">Não foi possível carregar a miniatura.</span>
  }
  return (
    <img
      src={src}
      alt="Miniatura da imagem atual"
      onError={() => setFailedSrc(src)}
      className="adm-thumb"
    />
  )
}

/**
 * Campo de imagem (evento e trilha): dica "i", miniatura com "Remover" e duas formas de
 * informar a imagem, "Enviar arquivo" e "Colar link".
 *
 * O campo não chama a API: quem usa decide o que `onChange`, `onRemove`,
 * `onUploadFile`, `onPickFile` e `onSubmitLink` fazem. Sem `onUploadFile` nem `onPickFile`, a aba de arquivo
 * mostra `uploadDisabledReason` (ex.: evento ainda não criado). Usa os estilos do modo
 * admin (`.adm`).
 *
 * @param {object} props
 * @param {string} props.id prefixo dos ids do campo (único na página)
 * @param {string} props.label nome do campo, ex.: "Logo completa"
 * @param {string} props.hint texto da dica "i"
 * @param {string} props.value link atual (texto do campo "Colar link")
 * @param {(link: string) => void} props.onChange chamado a cada edição do link
 * @param {() => void} [props.onRemove] se existir, mostra a miniatura de `value` com "Remover"
 * @param {(file: File) => Promise<void>} [props.onUploadFile] envia o arquivo escolhido
 * @param {(file: ?File) => void} [props.onPickFile] no lugar de `onUploadFile`: só avisa a escolha,
 *   sem botão de envio, e o arquivo vai junto com o formulário de quem usa; recebe null ao trocar para link
 * @param {() => void} [props.onSubmitLink] se existir, mostra "Adicionar" ao lado do link (lista de logos de apoio)
 * @param {boolean} [props.allowSvg] anuncia e oferece SVG; só o mestre pode enviá-lo
 * @param {string} [props.linkNote] diz quando o link passa a valer, se não há botão ao lado
 * @param {string} [props.uploadDisabledReason] por que o envio de arquivo não está disponível
 * @param {string} [props.error] erro devolvido pela API, mostrado junto ao campo
 */
function EventImageField({
  id,
  label,
  hint,
  value,
  onChange,
  onRemove,
  onUploadFile,
  onPickFile,
  onSubmitLink,
  allowSvg = false,
  linkNote = '',
  uploadDisabledReason = '',
  error = ''
}) {
  const canUpload = typeof onUploadFile === 'function' || typeof onPickFile === 'function'
  const [mode, setMode] = useState(canUpload ? 'file' : 'link')
  const [file, setFile] = useState(null)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [busy, setBusy] = useState(false)

  const hintId = `${id}-dica`
  const link = validateImageLink(value)
  const typedLink = String(value ?? '').trim() !== ''
  const linkError = typedLink && !link.ok ? link.message : ''
  const activeMode = canUpload ? mode : 'link'

  async function sendFile() {
    if (!file) return
    setBusy(true)
    try {
      await onUploadFile(file)
      setFile(null)
      setFileInputKey(key => key + 1)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-rotulo`} className="adm-field">
      <div>
        <strong id={`${id}-rotulo`}>{label}</strong>
        <InfoHint id={hintId} label={`Sobre: ${label}`} text={allowSvg ? hint : hint.replace(' ou SVG', '')} />
      </div>

      {onRemove && typedLink && link.ok && (
        <div className="adm-image-current">
          <ImageThumb key={link.url} src={link.url} />
          <AdminButton variant="secondary" onClick={onRemove}>Remover</AdminButton>
        </div>
      )}

      <div role="radiogroup" aria-label={`Como informar: ${label}`} className="adm-image-modes">
        <label className="adm-check">
          <input
            type="radio"
            name={`${id}-forma`}
            checked={activeMode === 'file'}
            disabled={!canUpload}
            onChange={() => setMode('file')}
          />
          {' '}Enviar arquivo
        </label>
        <label className="adm-check">
          <input
            type="radio"
            name={`${id}-forma`}
            checked={activeMode === 'link'}
            onChange={() => { setMode('link'); onPickFile?.(null) }}
          />
          {' '}Colar link
        </label>
      </div>

      {!canUpload && uploadDisabledReason && <small className="adm-muted">{uploadDisabledReason}</small>}

      {activeMode === 'file' ? (
        <>
          <small className="adm-muted">Aceita PNG, JPG, WEBP{allowSvg ? ', SVG' : ''} e ICO, até 2 MiB.</small>
          <input
            key={fileInputKey}
            id={`${id}-arquivo`}
            className="adm-input"
            type="file"
            accept={allowSvg ? `${RASTER_TYPES},image/svg+xml` : RASTER_TYPES}
            aria-describedby={hintId}
            onChange={e => {
              const chosen = e.target.files?.[0] || null
              if (onPickFile) onPickFile(chosen)
              else setFile(chosen)
            }}
          />
          {!onPickFile && (
            <AdminButton variant="secondary" onClick={sendFile} disabled={!file || busy}>
              {busy ? 'Enviando...' : 'Enviar arquivo'}
            </AdminButton>
          )}
        </>
      ) : (
        <>
          <input
            id={`${id}-link`}
            className="adm-input"
            type="text"
            inputMode="url"
            placeholder="https://..."
            aria-label={`Link: ${label}`}
            aria-describedby={hintId}
            aria-invalid={Boolean(linkError)}
            value={value}
            onChange={e => onChange(e.target.value)}
          />
          {onSubmitLink && (
            <AdminButton variant="secondary" onClick={onSubmitLink} disabled={!link.ok}>Adicionar link</AdminButton>
          )}
          {linkNote && <small className="adm-muted">{linkNote}</small>}
        </>
      )}

      {linkError && <span role="alert" className="adm-warning">{linkError}</span>}
      {error && <span role="alert" className="adm-warning">{error}</span>}
    </div>
  )
}

export default EventImageField
