// Aba Início do painel: `+ Novo`, três números e o que pede atenção. Não busca dados nem calcula
// regras (utils/adminHome.js): recebe tudo pronto de AdminPage.
import { useEffect, useRef, useState } from 'react'
import AdminButton from '../../components/admin/AdminButton'
import AdminCard from '../../components/admin/AdminCard'
import AdminStat from '../../components/admin/AdminStat'

/** Botão `+ Novo`; o menu fecha ao escolher, com Esc, com clique fora ou quando o foco sai dele. */
function NewMenu({ items, onChoose }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function closeOutside(event) {
      if (!ref.current.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      ref.current.querySelector('button').focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="adm-new" ref={ref}>
      <AdminButton variant="accent" aria-expanded={open} aria-controls="adm-new-menu" onClick={() => setOpen(value => !value)}>
        + Novo <span aria-hidden="true">▾</span>
      </AdminButton>
      <ul id="adm-new-menu" className="adm-new-menu" hidden={!open}>
        {items.map(item => (
          <li key={item.tab}>
            <button type="button" className="adm-new-item" onClick={() => onChoose(item.tab)}>
              <span>{item.label}</span>
              <small>{item.hint}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * @param {object} props
 * @param {ReturnType<import('../../utils/adminHome').newMenuItems>} props.newItems vazio esconde o `+ Novo`
 * @param {Array<{value: number|string, one: string, many: string}>} props.stats números em destaque
 * @param {ReturnType<import('../../utils/adminHome').attentionItems>|null} props.attention null enquanto carrega
 * @param {string[]} props.failed o que não carregou para o cartão
 * @param {string} [props.failureMessage] por que não carregou
 * @param {() => void} [props.onRetry] lê de novo; sem ele não há o botão
 * @param {boolean} [props.sending] o lembrete está em andamento: o botão dele fica desligado
 * @param {(tab: string) => void} props.onOpenTab
 * @param {(item: {tab?: string, course?: object, remind?: boolean, linkTrack?: boolean}) => void} props.onAttention
 */
function InicioTab({ newItems, stats, attention, failed, failureMessage, onRetry, sending = false, onOpenTab, onAttention }) {
  return (
    <>
      {newItems.length > 0 && <NewMenu items={newItems} onChoose={onOpenTab} />}
      <div className="adm-stats">
        {stats.map(stat => (
          <AdminStat key={stat.many} value={stat.value} label={stat.value === 1 ? stat.one : stat.many} />
        ))}
      </div>
      <AdminCard title="Precisa de atenção hoje">
        {failed.length > 0 && (
          <p role="alert" className="adm-att-error">
            Não foi possível carregar: {failed.join(', ')}. {failureMessage}{' '}
            {onRetry && <button type="button" className="adm-link" onClick={onRetry}>Tentar de novo</button>}
          </p>
        )}
        {!attention && <p className="adm-att-empty">Carregando...</p>}
        {attention?.length === 0 && failed.length === 0 && <p className="adm-att-empty">Nada pede atenção agora.</p>}
        {attention?.length > 0 && (
          <ul className="adm-att">
            {attention.map(item => (
              <li key={item.key} className="adm-att-row">
                <span>{item.text}</span>
                {item.action && (
                  <AdminButton variant="secondary" disabled={item.remind && sending} onClick={() => onAttention(item)}>
                    {item.remind && sending ? 'Aguarde...' : item.action}
                  </AdminButton>
                )}
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  )
}

export default InicioTab
