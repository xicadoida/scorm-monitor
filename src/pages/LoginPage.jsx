import { useState } from 'react'
import './LoginPage.css'
import { requiresEmailVerification } from '../utils/accessSupport'
import EnvironmentSwitcher from '../components/EnvironmentSwitcher'
import { environmentInitial } from '../utils/environmentChooser'
import { discColors, readableInk, safeLoginColor } from '../utils/loginTheme'
import { pageWrapper } from '../styles/theme'
import { describeFailure, readFailureBody } from '../utils/serverErrors'

// Título, texto e botão principal de cada tela do cartão. `text` do login é vazio (o login não tem título).
const VERIFY_PASSWORD_TEXT = "Defina uma senha para concluir a confirmação."
const SCREENS = {
  login: { title: "", text: "", submit: "Entrar" },
  recovery: {
    title: "Esqueci a senha",
    text: "Informe o e-mail do cadastro e enviaremos um link para criar uma nova senha.",
    submit: "Enviar link"
  },
  resend: {
    title: "Reenviar confirmação de e-mail",
    text: "Confira o endereço informado e solicite o link por esta página do evento. Veja também spam e lixo eletrônico. Se pedir outro link, use o mais recente. Se não chegar, procure a organização do evento para verificar o envio.",
    submit: "Reenviar link"
  },
  reset: { title: "Crie uma nova senha", text: "Escolha uma nova senha para entrar.", submit: "Salvar senha" },
  verify: { title: "Confirmar e-mail", text: "Confirme seu e-mail para ativar o acesso.", submit: "Confirmar e-mail" }
}

/**
 * Faz um POST de autenticação sem lançar erro.
 *
 * @param {string} url
 * @param {object} payload corpo enviado como JSON
 * @returns {Promise<{failure: string}|{ok: boolean, data: object, message?: string}>} `failure` é o
 *   texto do dicionário para falha de rede ou de servidor (sem resposta, 5xx, 429 ou corpo que não é
 *   JSON). Nos demais casos, `data` é o corpo da API e `message`, o texto a mostrar numa recusa.
 */
async function postAuth(url, payload) {
  let response
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
  } catch (error) {
    return { failure: describeFailure({ error }).message }
  }

  const data = await readFailureBody(response)
  const describe = () => describeFailure({
    status: response.status,
    data,
    retryAfter: response.headers.get('Retry-After')
  }).message
  if (!data || response.status >= 500 || response.status === 429) return { failure: describe() }

  // O 401 daqui é credencial recusada, não sessão expirada: vale o texto da API.
  const refused = !response.ok && response.status !== 401
  return { ok: response.ok, data, message: refused ? describe() : data.message }
}

/**
 * Tela de login (IAClube ou evento) no estilo E3, com os modos "Esqueci a senha",
 * "Reenviar confirmação", "Nova senha" e "Confirmar e-mail" como telas próprias no mesmo cartão.
 * Só desenha e chama a API de autenticação; não guarda sessão além do que `onLogin` recebe.
 * @param {object} props
 * @param {object} [props.event] evento do ambiente (`name`, `slug`, `color_primary`, `logo_url`); ausente = IAClube
 * @param {Array<object>} [props.otherEnvironments] outros ambientes (sem o atual); vazio = sem bolinha de troca
 * @param {(environment: object) => void} [props.onSelectEnvironment] chamado ao escolher um ambiente na bolinha
 */
function LoginPage({
  API_URL,
  onLogin,
  onGoToRegister,
  event,
  resetToken,
  verificationToken,
  onResetFinished,
  onVerificationFinished,
  otherEnvironments = [],
  onSelectEnvironment,
  initialNotice = ""
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  // `kind` só existe quando o erro vem do login: 'credentials' | 'verification' | 'other'.
  const [errorState, setErrorState] = useState(null)
  const [noticeOverride, setNoticeOverride] = useState(null)
  const [showRecovery, setShowRecovery] = useState(false)
  const [showVerificationResend, setShowVerificationResend] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [verificationPassword, setVerificationPassword] = useState("")
  const [verificationNeedsPassword, setVerificationNeedsPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState(null)
  const needsVerification = verificationEmail === email.trim().toLowerCase()
  const [failedLogoSrc, setFailedLogoSrc] = useState(null)
  const error = errorState?.message || ""
  const setError = (message, kind = null) => setErrorState(message ? { message, kind } : null)

  // A mensagem vinda da tela anterior não precisa de efeito: um override local
  // só vale enquanto se refere à mesma mensagem de origem. Assim, um retorno
  // posterior (cadastro ou confirmação) aparece sem disparar setState no efeito.
  const notice = noticeOverride?.source === initialNotice
    ? noticeOverride.value
    : initialNotice
  const setNotice = (value) => {
    setNoticeOverride({ source: initialNotice, value })
  }

  async function handleLogin(e) {
    e.preventDefault()
    setError("")
    setVerificationEmail(null)

    try {
      const { failure, data, message } = await postAuth(`${API_URL}/auth/login`,
        { email, password, event_slug: event?.slug || null })

      if (failure) {
        setError(failure, "other")
        return
      }

      if (!data.success) {
        if (requiresEmailVerification(data)) {
          setVerificationEmail(email.trim().toLowerCase())
        }
        setError(message || "Não foi possível entrar.", requiresEmailVerification(data) ? "verification" : "credentials")
        return
      }

      if (!data.access_token) {
        setError("Não foi possível iniciar uma sessão segura. Tente novamente.", "other")
        return
      }

      localStorage.setItem(
        "loggedStudent",
        JSON.stringify(data.student)
      )
      localStorage.setItem("accessToken", data.access_token)

      onLogin(data.student)
    } catch {
      setError("Não foi possível entrar. Tente novamente.", "other")
    }
  }

  async function requestRecovery(e) {
    e.preventDefault()
    setError("")
    setNotice("")
    setLoading(true)
    try {
      const { failure, ok, data, message } = await postAuth(`${API_URL}/auth/forgot-password`,
        { email, event_slug: event?.slug || null })
      if (failure || !ok || !data.success) {
        setError(failure || message || "Não foi possível solicitar a recuperação. Tente novamente.")
        return
      }
      setNotice(data.message || "Se o e-mail estiver cadastrado, enviaremos as instruções.")
    } finally {
      setLoading(false)
    }
  }

  async function resetPassword(e) {
    e.preventDefault()
    setError("")
    setNotice("")
    setLoading(true)
    try {
      const { failure, data, message } = await postAuth(`${API_URL}/auth/reset-password`,
        { token: resetToken, new_password: newPassword })
      if (failure || !data.success) {
        setError(failure || message || "Não foi possível redefinir a senha.")
        return
      }
      setNotice(data.message || "Senha redefinida.")
    } finally {
      setLoading(false)
    }
  }

  async function requestVerification(e) {
    e.preventDefault()
    setError("")
    setNotice("")
    setLoading(true)
    try {
      const { failure, ok, data, message } = await postAuth(`${API_URL}/auth/resend-email-verification`,
        { email, event_slug: event?.slug || null })
      if (failure || !ok || !data.success) {
        setError(failure || message || "Não foi possível solicitar a confirmação. Tente novamente.")
        return
      }
      setNotice(data.message || "Se houver uma conta elegível, enviaremos as instruções.")
    } finally {
      setLoading(false)
    }
  }

  async function verifyEmail(e) {
    e.preventDefault()
    setError("")
    setNotice("")
    setLoading(true)
    try {
      const payload = { token: verificationToken }
      if (verificationPassword) payload.new_password = verificationPassword

      const { failure, ok, data, message } = await postAuth(`${API_URL}/auth/verify-email`, payload)
      if (failure) {
        setError(failure)
        return
      }

      // Uma conta pendente não mantém a senha escolhida por quem iniciou o
      // cadastro: somente a pessoa que recebeu o link poderá defini-la.
      if (data.requires_new_password) {
        setVerificationNeedsPassword(true)
        setNotice(data.message || "Defina uma senha para concluir a confirmação.")
        return
      }

      if (!ok || !data.success) {
        setError(message || "Não foi possível confirmar este e-mail.")
        return
      }

      setVerificationPassword("")
      setVerificationEmail(null)
      onVerificationFinished?.(data.message || "E-mail confirmado. Agora você já pode entrar.")
    } finally {
      setLoading(false)
    }
  }

  /** Abre a tela "recovery" (Esqueci a senha) ou "resend" (Reenviar confirmação), limpando erro e aviso. */
  function openMode(mode) {
    setShowRecovery(mode === "recovery")
    setShowVerificationResend(mode === "resend")
    setError("")
    setNotice("")
  }

  function closeSecondaryMode() {
    setShowRecovery(false)
    setShowVerificationResend(false)
    setError("")
    setNotice("")
  }

  const isVerifyingEmail = Boolean(verificationToken)
  const submitHandler = isVerifyingEmail
    ? verifyEmail
    : resetToken
      ? resetPassword
      : showRecovery
        ? requestRecovery
        : showVerificationResend
          ? requestVerification
          : handleLogin

  const bandColor = safeLoginColor(event?.color_primary)
  const logoSrc = event ? event.logo_url : "/logo-iaclube.svg"
  // Evento sem logo, ou com a imagem quebrada, mostra a inicial e o nome na faixa.
  const showNameInBand = Boolean(event) && (!logoSrc || failedLogoSrc === logoSrc)
  const disc = discColors(bandColor)
  const cardStyle = { "--login-band": bandColor, "--login-ink": readableInk(bandColor) }
  const inputErrorClass = errorState?.kind ? " login-input-error" : ""
  const loginFieldsInvalid = errorState?.kind ? true : undefined
  const screenKey = isVerifyingEmail ? "verify" : resetToken ? "reset" : showRecovery ? "recovery" : showVerificationResend ? "resend" : "login"
  const screen = SCREENS[screenKey]
  const inLoginForm = screenKey === "login"
  const screenText = isVerifyingEmail && verificationNeedsPassword ? VERIFY_PASSWORD_TEXT : screen.text

  const alerts = (
    <>
      {error && (
        <p className="login-error" role="alert">
          <span className="login-error-icon" aria-hidden="true">!</span>
          <span className="login-error-text">
            <strong>{error}</strong>
            {errorState.kind === "credentials" && <small>Confira os dados e tente de novo.</small>}
          </span>
        </p>
      )}
      {notice && <p className="login-notice" role="status">{notice}</p>}
    </>
  )
  const emailField = (
    <input
      className={`login-input${inputErrorClass}`}
      value={email}
      onChange={e => { setEmail(e.target.value); setVerificationEmail(null) }}
      placeholder="E-mail"
      aria-label="E-mail"
      aria-invalid={loginFieldsInvalid}
      autoComplete="email"
      type="email"
      required
    />
  )

  return (
    <div className="login-page" style={{ ...pageWrapper, fontFamily: "var(--lms-font)" }}>
      {!isVerifyingEmail && !resetToken && otherEnvironments.length > 0 && (
        <EnvironmentSwitcher
          currentName={event?.name || "IAClube"}
          environments={otherEnvironments}
          onSelect={onSelectEnvironment}
        />
      )}
      <form className="login-card" onSubmit={submitHandler} style={cardStyle}>
        <div className="login-band">
          {showNameInBand ? (
            <div className="login-band-name" style={{ color: disc.fill }}>
              <span className="login-disc" aria-hidden="true" style={{ background: disc.fill, color: disc.letter }}>
                {environmentInitial(event.name)}
              </span>
              <span>{event.name}</span>
            </div>
          ) : (
            <img
              src={logoSrc}
              alt={event ? event.name : "iaclube.help - IA para todos"}
              onError={event ? () => setFailedLogoSrc(logoSrc) : undefined}
            />
          )}
        </div>

        {inLoginForm ? (
          <>
            {emailField}
            <input
              className={`login-input${inputErrorClass}`}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Senha"
              aria-label="Senha"
              aria-invalid={loginFieldsInvalid}
              autoComplete="current-password"
              required
            />
            {alerts}
            <button className="login-link" type="button" onClick={() => openMode("recovery")}>
              Esqueci a senha
            </button>
            {needsVerification && <p className="login-text">Seu e-mail ainda precisa de confirmação.</p>}
            <button className="login-link" type="button" onClick={() => openMode("resend")}>
              {needsVerification ? "Enviar novo link de confirmação" : "Não recebeu a confirmação de e-mail?"}
            </button>
          </>
        ) : (
          <>
            <h2 className="login-title">{screen.title}</h2>
            <p className="login-lead">{screenText}</p>
            {alerts}
            {isVerifyingEmail ? (
              verificationNeedsPassword && (
                <input
                  className="login-input"
                  type="password"
                  value={verificationPassword}
                  onChange={e => setVerificationPassword(e.target.value)}
                  placeholder="Defina uma senha (mínimo 6 caracteres)"
                  aria-label="Senha"
                  autoComplete="new-password"
                  required
                />
              )
            ) : resetToken ? (
              <input
                className="login-input"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Nova senha (mínimo 6 caracteres)"
                aria-label="Nova senha"
                autoComplete="new-password"
                required
              />
            ) : emailField}
            {screenKey === "recovery" && (
              <button className="login-link login-link-two" type="button" onClick={() => openMode("resend")}>
                <span>Precisa confirmar seu e-mail?</span>
                <span className="login-link-action">Enviar link de confirmação</span>
              </button>
            )}
          </>
        )}

        <div className="login-actions">
          {isVerifyingEmail ? (
            <button className="login-btn login-btn-secondary" type="button" onClick={() => onVerificationFinished?.()}>Voltar</button>
          ) : resetToken ? (
            <button className="login-btn login-btn-secondary" type="button" onClick={onResetFinished}>Voltar</button>
          ) : !inLoginForm ? (
            <button className="login-btn login-btn-secondary" type="button" onClick={closeSecondaryMode}>Voltar</button>
          ) : (
            <button className="login-btn login-btn-secondary" type="button" onClick={onGoToRegister}>Criar conta</button>
          )}
          <button className="login-btn login-btn-primary" type="submit" disabled={loading} style={{ opacity: loading ? 0.75 : 1 }}>
            {loading ? "Enviando…" : isVerifyingEmail && verificationNeedsPassword ? "Definir senha e confirmar" : screen.submit}
          </button>
        </div>

      </form>
    </div>
  )
}

export default LoginPage
