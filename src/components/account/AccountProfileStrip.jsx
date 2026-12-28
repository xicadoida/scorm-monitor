// Faixa de perfil no topo da aba "Conta": avatar com as iniciais, nome, e-mail e, em conta de evento, os
// números da frequência. Só desenha.
import { accountInitials } from "../../utils/accountSummary"
import "./account.css"

/**
 * Desenha a faixa branca com o avatar e os dados do aluno.
 * @param {object} props
 * @param {string} [props.name] nome completo; as iniciais do avatar saem dele
 * @param {string} [props.email]
 * @param {{label: string, value: string}[]} [props.stats] números à direita (ver `attendanceStats`);
 *   sem eles a faixa fica só com o perfil
 */
export function AccountProfileStrip({ name, email, stats = [] }) {
  return (
    <div className={`account-strip${stats.length > 0 ? " account-strip-with-stats" : ""}`}>
      {/* As iniciais repetem o nome ao lado: ficam fora da leitura de tela. */}
      <div className="account-strip-avatar" aria-hidden="true">{accountInitials(name)}</div>
      <div className="account-strip-text">
        <p className="account-strip-name">{name}</p>
        <p className="account-strip-email">{email}</p>
      </div>
      {stats.length > 0 && (
        <ul className="account-strip-stats">
          {stats.map(({ label, value }) => (
            <li key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
