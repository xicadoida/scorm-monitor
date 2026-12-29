// Cartão de uma camada de regras (IAClube ou um evento): cada linha escolhe a regra e tem o seu
// liga/desliga. Não grava nada: avisa quem usa.

/**
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.hint para quem as regras da camada valem
 * @param {string} [props.color] cor da faixa de cima: a secundária do evento
 * @param {Array<{rule: string, name: string, description: string, enabled: boolean,
 *   custom: boolean}>} props.rules as da camada, como vêm de `GET /email-rules`
 * @param {?string} props.selected chave da regra aberta nesta camada
 * @param {?string} props.saving chave da regra desta camada cujo liga/desliga está sendo gravado
 * @param {?{rule: string, message: string}} props.failure recusa do último liga/desliga
 * @param {(rule: string) => void} props.onSelect
 * @param {(rule: object) => void} props.onToggle
 */
function RuleLayer({ title, hint, color, rules, selected, saving, failure, onSelect, onToggle }) {
  return (
    <section className="adm-card" aria-label={title} style={color ? { borderTop: `6px solid ${color}` } : undefined}>
      <h2 className="adm-card-title adm-rule-layer">{title}</h2>
      <p className="adm-muted">{hint}</p>
      <ul className="adm-rule-list">
        {rules.map(rule => (
          <li key={rule.rule} className={rule.rule === selected ? 'adm-rule is-selected' : 'adm-rule'}>
            <button type="button" className="adm-rule-pick" aria-current={rule.rule === selected ? 'true' : undefined} onClick={() => onSelect(rule.rule)}>
              <strong>{rule.name}</strong>
              {rule.custom && <span className="adm-badge adm-badge--warn">Texto próprio</span>}
              <span className="adm-rule-description">{rule.description}</span>
            </button>
            <button
              type="button"
              role="switch"
              className="adm-switch"
              aria-checked={rule.enabled}
              aria-label={`Ligar a regra ${rule.name} (${title})`}
              disabled={saving === rule.rule}
              onClick={() => onToggle(rule)}
            />
            {failure?.rule === rule.rule && <p role="alert" className="adm-rule-error">{failure.message}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default RuleLayer
