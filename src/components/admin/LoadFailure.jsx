// Aba ou lista do painel e do relatório que não carregou: a tela de erro compacta com
// "Tentar de novo". Não faz o pedido nem classifica a falha.
import ErrorScreen from '../ErrorScreen'
import { describeFailure } from '../../utils/serverErrors.js'

/**
 * @param {object} props
 * @param {ReturnType<typeof describeFailure>} [props.failure] sem ela, "servidor fora do ar"
 * @param {() => void} props.onRetry faz o pedido de novo
 */
export default function LoadFailure({ failure = describeFailure(), onRetry }) {
  return (
    <ErrorScreen
      compact
      {...failure}
      code={failure.status >= 400 ? failure.status : null}
      actionLabel="Tentar de novo"
      onAction={onRetry}
    />
  )
}
