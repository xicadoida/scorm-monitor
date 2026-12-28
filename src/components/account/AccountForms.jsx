// Formulários "Alterar senha" e "Excluir conta" da aba "Conta", no desenho do cartão branco. Só desenham:
// os valores, as mensagens e o envio vêm do Dashboard, que continua dono das chamadas à API.
import "./account.css"

/**
 * Desenha os três campos de senha e o botão "Trocar senha".
 * @param {object} props
 * @param {{currentPassword: string, newPassword: string, confirmPassword: string}} props.form
 * @param {(form: object) => void} props.onChange recebe o formulário inteiro já com o campo alterado
 * @param {string} [props.error] mensagem de erro; "" = nenhuma
 * @param {string} [props.success] mensagem de sucesso; "" = nenhuma
 * @param {(event: import('react').FormEvent) => void} props.onSubmit
 */
export function AccountPasswordForm({ form, onChange, error, success, onSubmit }) {
  const field = (key, label) => (
    <input
      type="password"
      className="account-input"
      placeholder={label}
      aria-label={label}
      value={form[key]}
      onChange={e => onChange({ ...form, [key]: e.target.value })}
    />
  )

  return (
    <form className="account-form" onSubmit={onSubmit}>
      {field("currentPassword", "Senha atual")}
      {field("newPassword", "Nova senha")}
      {field("confirmPassword", "Confirmar nova senha")}
      {error && <p className="account-text account-text-error" role="alert">{error}</p>}
      {success && <p className="account-text account-text-success" role="status">{success}</p>}
      <button type="submit" className="account-button">Trocar senha</button>
    </form>
  )
}

/**
 * Desenha o aviso, o campo de senha de confirmação e o botão "Excluir minha conta".
 * @param {object} props
 * @param {string} props.itemPluralLower palavra do ambiente para "cursos", em minúsculas
 * @param {string} props.password
 * @param {(password: string) => void} props.onPasswordChange
 * @param {string} [props.error] mensagem de erro; "" = nenhuma
 * @param {boolean} props.deleting true enquanto a exclusão não responde: o botão fica desligado
 * @param {(event: import('react').FormEvent) => void} props.onSubmit
 */
export function AccountDeleteForm({ itemPluralLower, password, onPasswordChange, error, deleting, onSubmit }) {
  return (
    <form className="account-form" onSubmit={onSubmit}>
      <p className="account-text account-text-muted">
        Isso remove sua conta e seu acesso a todos os {itemPluralLower} de
        forma permanente. Não tem como desfazer.
      </p>
      <input
        type="password"
        className="account-input"
        placeholder="Digite sua senha pra confirmar"
        aria-label="Digite sua senha pra confirmar"
        value={password}
        onChange={e => onPasswordChange(e.target.value)}
      />
      {error && <p className="account-text account-text-error" role="alert">{error}</p>}
      <button type="submit" className="account-button account-button-danger" disabled={deleting}>
        {deleting ? "Excluindo..." : "Excluir minha conta"}
      </button>
    </form>
  )
}
