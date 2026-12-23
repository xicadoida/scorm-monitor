// Cartão pequeno da última trilha, na home do IAClube: mini caminho na capa e pilha de cartões atrás.
// Só apresenta: não busca, não calcula a contagem nem navega.
import { Fragment } from "react"
import { HomeButton, HomeCardInfo } from "./HomeParts"
import './Home.css'

/** Ícone de caminho do selo. Decorativo. */
function PathIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="6" r="2" />
      <path d="M7 18h6a4 4 0 0 0 0-8h-2a4 4 0 0 1 0-8" />
    </svg>
  )
}

/**
 * Mostra a última trilha por onde a pessoa passou. Vai no último lugar de `.home-highlight-side`.
 * @param {object} props os campos de `buildHomeTrack` (utils/homeCourses.js) e `onAction`
 * @param {string} props.code código da trilha (ex.: "T1")
 * @param {string} props.name nome da trilha
 * @param {string} props.countLabel ex.: "1 de 4 cursos"
 * @param {number} props.percent 0 a 100
 * @param {number} props.pathCount pontos do mini caminho, um por curso
 * @param {() => void} props.onAction clique de "Continuar"
 */
export function HomeTrackCard({ code, name, countLabel, percent, pathCount, onAction }) {
  return (
    <div className="home-stack">
      <article className="home-side home-side--track">
        <div className="home-cover home-side-cover">
          <div className="home-path" aria-hidden="true">
            {Array.from({ length: pathCount }, (_, index) => (
              <Fragment key={index}>
                {index > 0 && <b />}
                <i />
              </Fragment>
            ))}
          </div>
        </div>

        <div className="home-side-body">
          <div className="home-track-head">
            <span className="home-track-seal"><PathIcon />Trilha {code}</span>
            <span className="home-track-count">{countLabel}</span>
          </div>
          <h3 className="home-side-title">{name}</h3>
          <div className="home-side-row">
            <HomeCardInfo percent={percent} label={`Progresso de ${name}`} />
            <HomeButton onClick={onAction}>Continuar</HomeButton>
          </div>
        </div>
      </article>
    </div>
  )
}
