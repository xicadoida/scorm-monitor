// Cabeçalho e botões das páginas do `Adicionar em lote`. O estado vem de `useBatchPages`.
import AdminBadge from './AdminBadge'
import AdminButton from './AdminButton'

/** `Item 1 de 3`, quantos já foram e os avisos da leitura do item. */
export function BatchPageInfo({ pages }) {
  const { items, page, item } = pages
  const sent = items.filter(other => other.sent).length
  return (
    <>
      {items.length > 1 && (
        <p className="adm-batch-page" aria-live="polite">
          <b>Item {page + 1} de {items.length}</b>
          <span className="adm-muted">{sent} {sent === 1 ? 'enviado' : 'enviados'}</span>
          {item.sent && <AdminBadge tone="ok">Enviado</AdminBadge>}
        </p>
      )}
      {item.warnings.length > 0 && (
        <ul role="status" className="adm-batch-warnings">
          {item.warnings.map(warning => <li key={warning}>{warning}</li>)}
        </ul>
      )}
    </>
  )
}

/**
 * `Anterior`, `Próximo` e o botão de envio do pé da janela.
 * @param {object} props
 * @param {ReturnType<import('./useBatchPages').useBatchPages>} props.pages
 * @param {string} props.form `id` do formulário que o envio submete
 * @param {boolean} props.sending
 */
export function BatchPageButtons({ pages, form, sending }) {
  const { items, page, item, setPage } = pages
  const batch = items.length > 1
  const pending = items.filter(other => !other.sent).length
  return (
    <>
      {batch && <>
        <AdminButton variant="secondary" disabled={sending || page === 0} onClick={() => setPage(page - 1)}>Anterior</AdminButton>
        <AdminButton variant="secondary" disabled={sending || page === items.length - 1} onClick={() => setPage(page + 1)}>Próximo</AdminButton>
      </>}
      <AdminButton variant="accent" type="submit" form={form} disabled={sending || item.sent}>
        {sending ? 'Enviando...' : !batch ? 'Enviar' : pending > 1 ? 'Enviar e ir para o próximo' : 'Enviar e concluir'}
      </AdminButton>
    </>
  )
}
