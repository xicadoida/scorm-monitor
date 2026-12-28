// Janela do modo admin, sobre o `Modal` da plataforma (foco preso, Esc, clique no fundo e rolagem
// travada vêm dele). Aqui só o desenho. O modo admin não tem painel lateral: tudo abre nesta janela.
import { useId } from 'react'
import Modal from '../Modal'

/**
 * Só existe enquanto montada: quem usa decide quando mostrar.
 * @param {object} props
 * @param {import('react').ReactNode} props.title título da janela
 * @param {() => void} props.onClose pedido de fechamento
 * @param {boolean} [props.wide] versão larga, para conteúdo em duas colunas
 * @param {import('react').ReactNode} [props.footer] linha de botões no pé
 * @param {import('react').ReactNode} props.children
 */
function AdminWindow({ title, onClose, wide = false, footer, children }) {
  const titleId = useId()
  return (
    <div className="adm-window">
      <Modal labelledBy={titleId} onClose={onClose} wide={wide} header={<h2 id={titleId} className="adm-window-title">{title}</h2>}>
        <div className="adm-window-body">{children}</div>
        {footer && <div className="adm-window-footer">{footer}</div>}
      </Modal>
    </div>
  )
}

export default AdminWindow
