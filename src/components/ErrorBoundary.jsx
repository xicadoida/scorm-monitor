// Rede de segurança contra erro de desenho. Não pega erro em evento nem em `fetch` e não tenta
// recuperar sozinha.
import { Component } from 'react'
import ErrorScreen from './ErrorScreen'

/**
 * Troca a árvore que quebrou ao desenhar pela tela de erro `500`, com o botão que recarrega a página.
 *
 * @example
 * <ErrorBoundary><App /></ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Erro ao desenhar a tela:', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <ErrorScreen code={500} actionLabel="Recarregar a página" onAction={() => window.location.reload()} />
  }
}
