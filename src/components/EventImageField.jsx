import { useState } from 'react'
import InfoHint from './InfoHint'
import { validateImageLink } from '../utils/eventImages'

const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,.ico'

const inputStyle = {
  width: '100%',
  padding: '10px',
  marginBottom: '8px',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  boxSizing: 'border-box'
}

const noteStyle = { margin: '0 0 8px', color: '#64748b', fontSize: '12px' }
const errorStyle = { margin: '0 0 8px', color: '#b91c1c', fontSize: '13px' }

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
    return <span style={{ color: '#b91c1c', fontSize: '12px' }}>Não foi possível carregar a miniatura.</span>
  }
  return (
    <img
      src={src}
      alt="Miniatura da imagem atual"
      onError={() => setFailedSrc(src)}
      style={{ maxWidth: '120px', maxHeight: '60px', objectFit: 'contain', background: '#e2e8f0', borderRadius: '6px' }}
    />
  )
}

/**
 * Campo de imagem do evento: dica "i", miniatura com "Remover" e duas formas de
 * informar a imagem, "Enviar arquivo" e "Colar link".
 *
 * O campo não chama a API: quem usa decide o que `onChange`, `onRemove`,
 * `onUploadFile` e `onSubmitLink` fazem. Sem `onUploadFile`, a aba de arquivo
 * mostra `uploadDisabledReason` (ex.: evento ainda não criado).
 *
 * @param {object} props
 * @param {string} props.id prefixo dos ids do campo (único na página)
 * @param {string} props.label nome do campo, ex.: "Logo completa"
 * @param {string} props.hint texto da dica "i"
 * @param {string} props.value link atual (texto do campo "Colar link")
 * @param {(link: string) => void} props.onChange chamado a cada edição do link
 * @param {() => void} [props.onRemove] se existir, mostra a miniatura de `value` com "Remover"
 * @param {(file: File) => Promise<void>} [props.onUploadFile] envia o arquivo escolhido
 * @param {() => void} [props.onSubmitLink] se existir, mostra "Adicionar" ao lado do link (lista de logos de apoio)
 * @param {string} [props.linkSubmitLabel] mostra ao lado do link um botão que envia o formulário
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
  onSubmitLink,
  linkSubmitLabel = '',
  linkNote = '',
  uploadDisabledReason = '',
  error = ''
}) {
  const canUpload = typeof onUploadFile === 'function'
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
    <div role="group" aria-labelledby={`${id}-rotulo`} style={{ marginBottom: '14px' }}>
      <div style={{ marginBottom: '6px' }}>
        <strong id={`${id}-rotulo`} style={{ fontSize: '14px' }}>{label}</strong>
        <InfoHint id={hintId} label={`Sobre: ${label}`} text={hint} />
      </div>

      {onRemove && typedLink && link.ok && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <ImageThumb key={link.url} src={link.url} />
          <button type="button" onClick={onRemove} style={{ color: '#b91c1c' }}>Remover</button>
        </div>
      )}

      <div role="radiogroup" aria-label={`Como informar: ${label}`} style={{ display: 'flex', gap: '16px', marginBottom: '8px' }}>
        <label>
          <input
            type="radio"
            name={`${id}-forma`}
            checked={activeMode === 'file'}
            disabled={!canUpload}
            onChange={() => setMode('file')}
          />
          {' '}Enviar arquivo
        </label>
        <label>
          <input
            type="radio"
            name={`${id}-forma`}
            checked={activeMode === 'link'}
            onChange={() => setMode('link')}
          />
          {' '}Colar link
        </label>
      </div>

      {!canUpload && uploadDisabledReason && <p style={noteStyle}>{uploadDisabledReason}</p>}

      {activeMode === 'file' ? (
        <div>
          <p style={noteStyle}>Aceita PNG, JPG, WEBP, SVG e ICO, até 2 MiB.</p>
          <input
            key={fileInputKey}
            id={`${id}-arquivo`}
            type="file"
            accept={ACCEPTED_TYPES}
            aria-describedby={hintId}
            onChange={e => setFile(e.target.files?.[0] || null)}
            style={inputStyle}
          />
          <button type="button" onClick={sendFile} disabled={!file || busy}>
            {busy ? 'Enviando...' : 'Enviar arquivo'}
          </button>
        </div>
      ) : (
        <div>
          <input
            id={`${id}-link`}
            type="text"
            inputMode="url"
            placeholder="https://..."
            aria-label={`Link: ${label}`}
            aria-describedby={hintId}
            aria-invalid={Boolean(linkError)}
            value={value}
            onChange={e => onChange(e.target.value)}
            style={inputStyle}
          />
          {onSubmitLink && (
            <button type="button" onClick={onSubmitLink} disabled={!link.ok}>Adicionar link</button>
          )}
          {/* Sem `disabled`: como primeiro botão de envio do formulário, desligado ele travaria o Enter. */}
          {linkSubmitLabel && <button type="submit">{linkSubmitLabel}</button>}
          {linkNote && <p style={noteStyle}>{linkNote}</p>}
        </div>
      )}

      {linkError && <p role="alert" style={errorStyle}>{linkError}</p>}
      {error && <p role="alert" style={errorStyle}>{error}</p>}
    </div>
  )
}

export default EventImageField
