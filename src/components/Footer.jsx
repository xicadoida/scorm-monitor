import { getFooterLogos, shouldShowFooter } from '../utils/homeEvent'

const wrapperStyle = {
  // A faixa vai de ponta a ponta; o conteúdo para nos 1376px de `.lms-page` (ver styles/lmsFont.css).
  padding: "24px max(32px, calc((100% - 1376px) / 2))",
  // --lms-footer-navy só existe em evento com cor primária própria (ver styles/lmsFont.css).
  background: "var(--lms-footer-navy, #152A47)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px 36px",
  flexWrap: "wrap",
  boxSizing: "border-box",
  width: "100%",
  fontFamily: "var(--lms-font)"
}

const labelStyle = {
  color: "rgba(255,255,255,0.8)",
  fontSize: "14px",
  fontWeight: 600
}

const logosStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: "36px",
  flexWrap: "wrap",
  marginLeft: "auto"
}

const logoStyle = {
  height: "32px",
  objectFit: "contain"
}

/**
 * Rodapé de apoio do evento: faixa de largura total na cor primária com as logos de `footer_logos`.
 * Não renderiza nada se o rodapé está desligado ou não há logo (ver `shouldShowFooter`).
 * Deve ficar fora do espaçamento da página, no fim dela, para ocupar a largura toda.
 * @param {{event?: object | null, bottomSpace?: number}} props `event` da sessão; `bottomSpace`
 *   alonga a faixa para baixo quando algo fixo (o dock do admin) passa por cima do pé da página
 */
function Footer({ event, bottomSpace = 0 }) {
  if (!shouldShowFooter(event)) return null

  return (
    <footer style={bottomSpace ? { ...wrapperStyle, paddingBottom: 24 + bottomSpace } : wrapperStyle}>
      <span style={labelStyle}>Apoio</span>
      <div style={logosStyle}>
        {getFooterLogos(event).map((logo, index) => (
          <img key={logo.id ?? index} src={logo.url} alt={`Logo de apoio ${index + 1}`} style={logoStyle} />
        ))}
      </div>
    </footer>
  )
}

export default Footer
