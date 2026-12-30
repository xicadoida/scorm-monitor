// Faixa "sem conexão" no topo, ligada aos eventos `online` e `offline` do navegador. Não testa se a
// API responde.
import { useEffect, useRef, useState } from 'react'

/**
 * Avisa que o navegador perdeu a internet. A faixa empurra o conteúdo e acompanha a rolagem; os
 * cabeçalhos presos ao topo descem pela altura dela.
 */
export default function OfflineBanner() {
  const [offline, setOffline] = useState(() => globalThis.navigator?.onLine === false)
  const [height, setHeight] = useState(0)
  const bannerRef = useRef(null)

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  // Medida, e não fixa: em tela estreita o texto quebra em mais linhas.
  useEffect(() => {
    if (!offline) return undefined
    const observer = new ResizeObserver(() => setHeight(bannerRef.current.offsetHeight))
    observer.observe(bannerRef.current)
    return () => observer.disconnect()
  }, [offline])

  return (
    <>
      {/* A região existe mesmo vazia para o leitor de tela anunciar o texto quando ele entrar.
          `output`, e não `div`, para a tela continuar sendo o primeiro `div` da raiz. */}
      <output
        ref={bannerRef}
        role="status"
        aria-live="polite"
        style={{ display: 'block', position: 'sticky', top: 0, zIndex: 2001 }}
      >
        {offline && (
          <span style={{
            display: 'block', padding: '6px 16px', background: '#152A47', color: '#fff',
            font: "600 13px/1.4 var(--lms-font, 'Segoe UI', Arial, sans-serif)", textAlign: 'center',
          }}>
            Sem conexão com a internet. Algumas ações não vão funcionar até a conexão voltar.
          </span>
        )}
      </output>
      {/* Elementos presos ao topo da janela não são empurrados pela faixa; o curso, que mede a
          janela inteira, encolhe para os controles de baixo continuarem visíveis. */}
      {offline && (
        <style>{`
          .player-header, .env-switcher { margin-top: ${height}px; }
          .adm .adm-header { top: ${12 + height}px; }
          div:has(> .player-header) { height: calc(100vh - ${height}px) !important; }
        `}</style>
      )}
    </>
  )
}
