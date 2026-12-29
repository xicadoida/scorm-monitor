// Corpo e pé da janela `Adicionar em lote`: colar o JSON, copiar o modelo e pedir a leitura. Não
// interpreta o texto nem envia nada; quem usa monta a janela e lê com utils/batchJson.js.
import { useState } from 'react'
import AdminButton from './AdminButton'

/**
 * @param {object} props
 * @param {string} props.template JSON de exemplo
 * @param {(text: string) => string[]} props.onRead lê o texto; devolve os erros (vazio quando leu,
 *   e então quem usa já trocou de tela)
 * @param {() => void} props.onCancel
 */
function AdminBatchPaste({ template, onRead, onCancel }) {
  const [text, setText] = useState('')
  const [errors, setErrors] = useState([])
  const [copied, setCopied] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(template)
      setCopied('Modelo copiado.')
    } catch {
      // Sem área de transferência (página sem HTTPS ou permissão negada), o modelo segue visível.
      setCopied('Não deu para copiar: selecione o texto em "Ver o modelo".')
    }
  }

  return (
    <>
      <div className="adm-window-body">
        <p className="adm-muted">
          Cole um item <code>{'{ ... }'}</code> ou uma lista <code>{'[ ... ]'}</code> em JSON. Um item preenche o
          formulário; vários viram uma página por item, para conferir antes de enviar.
        </p>
        <label className="adm-field">JSON
          <textarea className="adm-input adm-textarea" autoFocus spellCheck="false" placeholder={template}
            value={text} onChange={event => { setText(event.target.value); setErrors([]) }} />
        </label>
        {errors.length > 0 && (
          <ul role="alert" className="adm-batch-errors">
            {errors.map(error => <li key={error}>{error}</li>)}
          </ul>
        )}
        <div className="adm-inline">
          <AdminButton variant="secondary" onClick={copy}>Copiar modelo</AdminButton>
          <span role="status" className="adm-muted">{copied}</span>
        </div>
        <details className="adm-batch-template">
          <summary>Ver o modelo</summary>
          <pre>{template}</pre>
        </details>
      </div>
      <div className="adm-window-footer">
        <AdminButton variant="secondary" className="adm-btn--left" onClick={() => { setText(''); setErrors([]) }}>Limpar</AdminButton>
        <AdminButton variant="secondary" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton variant="accent" disabled={!text.trim()} onClick={() => setErrors(onRead(text))}>Ler JSON e preencher</AdminButton>
      </div>
    </>
  )
}

export default AdminBatchPaste
