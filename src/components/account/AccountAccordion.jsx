// Acordeão da aba "Conta": uma seção recolhível por cartão branco. Guarda só o aberto/fechado de cada
// seção; o conteúdo e o que ele faz vêm de quem usa.
import { useState } from "react"
import "./account.css"

/**
 * Empilha as seções do acordeão.
 * @param {object} props
 * @param {import('react').ReactNode} props.children uma `AccountSection` por seção
 */
export function AccountAccordion({ children }) {
  return <div className="account-accordion">{children}</div>
}

/**
 * Desenha uma seção recolhível: cabeçalho em botão (título, resumo e seta) e o conteúdo quando aberta.
 * O aberto/fechado vive aqui e não é gravado: ao sair da aba e voltar, vale `defaultOpen` de novo.
 * @param {object} props
 * @param {string} props.id prefixo dos ids; o título fica em `<id>-title` e o conteúdo em `<id>-panel`
 * @param {string} props.title
 * @param {string} [props.summary] texto curto à direita do título; "" não desenha nada
 * @param {boolean} [props.defaultOpen] se a seção começa aberta
 * @param {boolean} [props.danger] cabeçalho e borda em vermelho de alerta (ação que não se desfaz)
 * @param {import('react').ReactNode} props.children conteúdo; só existe na página com a seção aberta
 */
export function AccountSection({ id, title, summary = "", defaultOpen = false, danger = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  const titleId = `${id}-title`
  const panelId = `${id}-panel`

  return (
    <section
      className={`account-section${danger ? " account-section-danger" : ""}`}
      aria-labelledby={titleId}
    >
      <h2 className="account-section-heading">
        <button
          type="button"
          className="account-section-toggle"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen(current => !current)}
        >
          <span id={titleId} className="account-section-title">{title}</span>
          {summary && <span className="account-section-summary">{summary}</span>}
          <svg className="account-section-arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h2>
      {open && <div id={panelId} className="account-section-panel">{children}</div>}
    </section>
  )
}
