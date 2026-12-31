// Tela de erro do LMS (código grande, título, mensagem e botão). Só desenha o que recebe: não faz
// pedidos, não classifica a falha e não sabe o que o botão faz.
import { ERROR_TEXTS } from '../utils/serverErrors'
import './ErrorScreen.css'

// Referência estável: o React só a chama quando o botão aparece, como faria com `autoFocus`. Sem
// rolar, porque a versão compacta fica no meio de uma tela e abri-la não pode pular até a falha.
const focusWithoutScrolling = button => { button?.focus({ preventScroll: true }) }

/**
 * Mostra uma falha com um botão de saída, que recebe o foco ao abrir, sem rolar a página.
 *
 * @param {object} props
 * @param {number|null} [props.code] status HTTP mostrado em destaque; sem ele aparece "!"
 * @param {string} [props.kind] para falha sem status: `offline`, `unreachable` ou `timeout`
 * @param {string} [props.title] substitui o título de `ERROR_TEXTS`
 * @param {string} [props.message] substitui a mensagem de `ERROR_TEXTS`
 * @param {string} [props.actionLabel] texto do botão; sem ele não há botão
 * @param {() => void} [props.onAction] chamado ao clicar no botão
 * @param {boolean} [props.compact] sem a altura de página e o espaço em cima, para uso dentro de uma tela
 *
 * @example
 * <ErrorScreen code={503} actionLabel="Tentar de novo" onAction={retry} />
 */
export default function ErrorScreen({ code, kind, title, message, actionLabel, onAction, compact = false }) {
  const texts = ERROR_TEXTS[code ?? kind]

  return (
    <div className={`error-screen${compact ? ' error-screen--compact' : ''}`}>
      <div className="error-screen-block" role="alert">
        <p className="error-screen-code" aria-hidden={code ? undefined : true}>{code ?? '!'}</p>
        <h1 className="error-screen-title">{title ?? texts?.title}</h1>
        <p className="error-screen-message">{message ?? texts?.message.replace('{tempo}', 'um pouco')}</p>
        {actionLabel && (
          <button type="button" className="error-screen-button" onClick={onAction} ref={focusWithoutScrolling}>
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}
