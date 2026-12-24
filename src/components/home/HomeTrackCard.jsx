// Cartão pequeno da última trilha, na home do IAClube: mini caminho na capa e pilha de cartões atrás.
// Só apresenta: não busca, não calcula nem navega.
import { Fragment } from "react"
import { RestrictedBadge } from "../catalog/CatalogCard"
import { HomeButton, HomeCardInfo } from "./HomeParts"
import './Home.css'

/**
 * Mostra a última trilha por onde a pessoa passou. Vai no último lugar de `.home-highlight-side`.
 * Quem diz à vista que é uma trilha é a pilha; para o leitor de tela, o `aria-label` do cartão.
 * @param {object} props os campos de `buildHomeTrack` (utils/homeCourses.js) e `onAction`
 * @param {string} props.code código da trilha (ex.: "T1")
 * @param {string} props.name nome da trilha
 * @param {number} props.percent 0 a 100
 * @param {number} props.pathCount pontos do mini caminho, um por curso
 * @param {() => void} props.onAction clique de "Continuar"
 * @param {boolean} [props.restricted] vitrine: cadeado na capa e botão "Acesso restrito" sem ação
 * @param {boolean} [props.canEnter] administrador: com `restricted`, a ação continua valendo e a
 *   etiqueta vai para o corpo do cartão
 */
export function HomeTrackCard({ code, name, percent, pathCount, onAction, restricted = false, canEnter = false }) {
  return (
    <div className="home-stack">
      <article className="home-side home-side--track" aria-label={`Trilha ${code}: ${name}`}>
        <div className="home-cover home-side-cover">
          <div className="home-path" aria-hidden="true">
            {Array.from({ length: pathCount }, (_, index) => (
              <Fragment key={index}>
                {index > 0 && <b />}
                <i />
              </Fragment>
            ))}
          </div>
          {restricted && <RestrictedBadge variant="icon" />}
        </div>

        <div className="home-side-body">
          <h3 className="home-side-title">{name}</h3>
          {restricted && canEnter && <RestrictedBadge variant="inline" />}
          <div className="home-side-row">
            <HomeCardInfo percent={percent} label={`Progresso de ${name}`} />
            <HomeButton onClick={onAction} locked={restricted && !canEnter}>Continuar</HomeButton>
          </div>
        </div>
      </article>
    </div>
  )
}
