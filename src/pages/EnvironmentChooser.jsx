import { useState } from 'react'
import './EnvironmentChooser.css'
import { pageWrapper } from '../styles/theme'
import { environmentIconSrc, environmentInitial } from '../utils/environmentChooser'

const DEFAULT_INITIAL_COLOR = '#152A47'

/** Círculo de um ambiente: imagem do ícone ou, sem ela (ou se falhar), a inicial do nome. */
function EnvironmentCircle({ environment, onSelect }) {
  const [imageFailed, setImageFailed] = useState(false)
  const iconSrc = environmentIconSrc(environment)
  const showImage = Boolean(iconSrc) && !imageFailed

  return (
    <li className="env-chooser-item">
      <button
        type="button"
        className={`env-chooser-circle env-chooser-circle-${environment.kind}`}
        aria-label={environment.name}
        onClick={() => onSelect(environment)}
        style={showImage ? undefined : { color: environment.color_primary || DEFAULT_INITIAL_COLOR }}
      >
        {showImage
          ? <img src={iconSrc} alt="" draggable="false" onError={() => setImageFailed(true)} />
          : environmentInitial(environment.name)}
      </button>
      <span className="env-chooser-caption" aria-hidden="true">{environment.name}</span>
    </li>
  )
}

/**
 * Primeira tela do site na raiz: cartão "Bem vindo(a)" com um círculo por ambiente.
 * Não busca dados nem navega: quem a usa passa a lista e decide o que fazer ao escolher.
 * @param {object} props
 * @param {boolean} [props.loading] mostra só um aviso de espera (lista ainda não chegou)
 * @param {Array<object>} [props.environments] lista normalizada, IAClube primeiro
 * @param {(environment: object) => void} props.onSelect chamada com o ambiente escolhido
 */
function EnvironmentChooser({ loading = false, environments = [], onSelect }) {
  return (
    <div className="env-chooser" style={{ ...pageWrapper, fontFamily: 'var(--lms-font)' }}>
      <div className="env-chooser-card">
        {loading ? (
          <p className="env-chooser-wait" role="status">Carregando…</p>
        ) : (
          <>
            <h1 className="env-chooser-title">Bem vindo(a)</h1>
            <p className="env-chooser-text">
              a nossa plataforma de cursos, selecione qual versão da plataforma que você quer acessar
            </p>
            <ul className="env-chooser-list">
              {environments.map(environment => (
                <EnvironmentCircle
                  key={environment.kind === 'event' ? `event:${environment.slug}` : 'platform'}
                  environment={environment}
                  onSelect={onSelect}
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

export default EnvironmentChooser
