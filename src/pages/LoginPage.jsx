import { useState } from 'react'
import './LoginPage.css'
import { requiresEmailVerification } from '../utils/accessSupport'
import {
  pageWrapper,
  card,
  logo,
  input,
  buttonRow,
  buttonPrimary,
  buttonOutline
} from '../styles/theme'

function LoginPage({
  API_URL,
  onLogin,
  onGoToRegister,
  event,
  resetToken,
  verificationToken,
  onResetFinished,
  onVerificationFinished,
  onChangeEnvironment,
  initialNotice = ""
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [noticeOverride, setNoticeOverride] = useState(null)
  const [showRecovery, setShowRecovery] = useState(false)
  const [showVerificationResend, setShowVerificationResend] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [verificationPassword, setVerificationPassword] = useState("")
  const [verificationNeedsPassword, setVerificationNeedsPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState(null)
  const needsVerification = verificationEmail === email.trim().toLowerCase()
  const secondaryButton = { ...buttonOutline, background: "#fff", color: "#152a47" }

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
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password, event_slug: event?.slug || null })
      })

      const data = await response.json()

      if (!data.success) {
        if (requiresEmailVerification(data)) {
          setVerificationEmail(email.trim().toLowerCase())
        }
        setError(data.message || "Não foi possível entrar.")
        return
      }

      if (!data.access_token) {
        setError("Não foi possível iniciar uma sessão segura. Tente novamente.")
        return
      }

      localStorage.setItem(
        "loggedStudent",
        JSON.stringify(data.student)
      )
      localStorage.setItem("accessToken", data.access_token)

      onLogin(data.student)
    } catch {
      setError("Não foi possível entrar. Tente novamente.")
    }
  }

  async function requestRecovery(e) {
    e.preventDefault()
    setError("")
    setNotice("")
    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, event_slug: event?.slug || null })
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        setError(data.message || "Não foi possível solicitar a recuperação. Tente novamente.")
        return
      }
      setNotice(data.message || "Se o e-mail estiver cadastrado, enviaremos as instruções.")
    } catch {
      setError("Não foi possível solicitar a recuperação. Tente novamente.")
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
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, new_password: newPassword })
      })
      const data = await response.json()
      if (!data.success) {
        setError(data.message || "Não foi possível redefinir a senha.")
        return
      }
      setNotice(data.message || "Senha redefinida.")
    } catch {
      setError("Não foi possível redefinir a senha.")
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
      const response = await fetch(`${API_URL}/auth/resend-email-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, event_slug: event?.slug || null })
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        const retryAfter = Number(response.headers.get('Retry-After'))
        setError(response.status === 429 && retryAfter > 0
          ? `Muitas solicitações. Aguarde ${Math.ceil(retryAfter / 60)} minuto(s) antes de pedir outro link.`
          : data.message || "Não foi possível solicitar a confirmação. Tente novamente.")
        return
      }
      setNotice(data.message || "Se houver uma conta elegível, enviaremos as instruções.")
    } catch {
      setError("Não foi possível solicitar a confirmação. Tente novamente.")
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

      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
      const data = await response.json()

      // Uma conta pendente não mantém a senha escolhida por quem iniciou o
      // cadastro: somente a pessoa que recebeu o link poderá defini-la.
      if (data.requires_new_password) {
        setVerificationNeedsPassword(true)
        setNotice(data.message || "Defina uma senha para concluir a confirmação.")
        return
      }

      if (!response.ok || !data.success) {
        setError(data.message || "Não foi possível confirmar este e-mail.")
        return
      }

      setVerificationPassword("")
      setVerificationEmail(null)
      onVerificationFinished?.(data.message || "E-mail confirmado. Agora você já pode entrar.")
    } catch {
      setError("Não foi possível confirmar este e-mail.")
    } finally {
      setLoading(false)
    }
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

  const theme = event ? {
    "--lms-login-primary": event.color_primary || "#152A47",
    "--lms-login-secondary": event.color_secondary || "#EF4923"
  } : {}

  return (
    <div className="login-page" style={{ ...pageWrapper, ...theme }}>
      <form className="login-card" onSubmit={submitHandler} style={{ ...card, background: "var(--lms-login-primary, #152A47)" }}>
        <img
          src={event?.logo_url || "/logo-iaclube.png"}
          alt={event ? event.name : "iaclube.help - IA para todos"}
          style={logo}
        />

        {isVerifyingEmail ? (
          <>
            <p style={{ color: "white", textAlign: "center", margin: "0 0 18px" }}>
              {verificationNeedsPassword
                ? "Defina uma senha para concluir a confirma\u00e7\u00e3o."
                : "Confirme seu e-mail para ativar o acesso."}
            </p>
            {verificationNeedsPassword && (
              <input
                type="password"
                value={verificationPassword}
                onChange={e => setVerificationPassword(e.target.value)}
                placeholder="Defina uma senha (mínimo 6 caracteres)"
                autoComplete="new-password"
                style={input}
                required
              />
            )}
          </>
        ) : resetToken ? (
          <>
            <p style={{ color: "white", textAlign: "center", margin: "0 0 18px" }}>Crie uma nova senha</p>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Nova senha (mínimo 6 caracteres)"
              autoComplete="new-password"
              style={input}
              required
            />
          </>
        ) : (
          <>
            <input value={email} onChange={e => { setEmail(e.target.value); setVerificationEmail(null) }} placeholder="E-mail" aria-label="E-mail" autoComplete="email" type="email" style={input} required />
            {!showRecovery && !showVerificationResend && (
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Senha"
                aria-label="Senha"
                autoComplete="current-password"
                style={input}
                required
              />
            )}
          </>
        )}

        {error && <p className="login-feedback login-error" role="alert">{error}</p>}
        {notice && <p className="login-feedback login-notice" role="status">{notice}</p>}

        {!isVerifyingEmail && !resetToken && !showRecovery && !showVerificationResend && <>
          <button className="login-help" type="button" onClick={() => { setShowRecovery(true); setError(""); setNotice("") }}>
            Esqueci a senha
          </button>
          {needsVerification && (
            <div className="login-verification">
              <p>Seu e-mail ainda precisa de confirmação.</p>
              <button className="login-help" type="button" onClick={() => { setShowVerificationResend(true); setError(""); setNotice("") }}>
                Enviar novo link de confirmação
              </button>
            </div>
          )}
          {!needsVerification && (
            <details className="login-verification">
              <summary>Não recebeu a confirmação de e-mail?</summary>
              <p>Você pode solicitar outro link sem tentar entrar primeiro.</p>
              <button className="login-help" type="button" onClick={() => { setShowVerificationResend(true); setError(""); setNotice("") }}>
                Reenviar confirmação de e-mail
              </button>
            </details>
          )}
        </>}

        {showRecovery && (
          <div className="login-verification">
            <p>Precisa confirmar seu e-mail?</p>
            <button className="login-help" type="button" onClick={() => { setShowRecovery(false); setShowVerificationResend(true); setError(""); setNotice("") }}>
              Enviar link de confirmação
            </button>
          </div>
        )}

        {showVerificationResend && <p className="login-feedback">Confira o endereço informado e solicite o link por esta página do evento. Veja também spam e lixo eletrônico. Se pedir outro link, use o mais recente. Se não chegar, procure a organização do evento para verificar o envio.</p>}

        <div style={{ ...buttonRow, flexWrap: "wrap" }}>
          {isVerifyingEmail ? (
            <button type="button" onClick={() => onVerificationFinished?.()} style={secondaryButton}>Voltar</button>
          ) : resetToken ? (
            <button type="button" onClick={onResetFinished} style={secondaryButton}>Voltar</button>
          ) : showRecovery || showVerificationResend ? (
            <button type="button" onClick={closeSecondaryMode} style={secondaryButton}>Voltar</button>
          ) : (
            <button type="button" onClick={onGoToRegister} style={secondaryButton}>Criar conta</button>
          )}
          <button className="login-submit" type="submit" disabled={loading} style={{ ...buttonPrimary, background: "#152a47", border: "1.5px solid #fff", opacity: loading ? 0.75 : 1 }}>
            {loading ? "Enviando…" : isVerifyingEmail
              ? verificationNeedsPassword ? "Definir senha e confirmar" : "Confirmar e-mail"
              : resetToken ? "Salvar senha" : showRecovery ? "Enviar link" : showVerificationResend ? "Reenviar link" : "Entrar"}
          </button>
        </div>

        {onChangeEnvironment && !isVerifyingEmail && !resetToken && (
          <button
            type="button"
            onClick={onChangeEnvironment}
            style={{
              display: "block",
              margin: "18px auto 0",
              padding: 0,
              border: "none",
              background: "none",
              color: "#fff",
              fontSize: "13px",
              fontFamily: "inherit",
              textDecoration: "underline",
              cursor: "pointer"
            }}
          >
            Trocar de ambiente
          </button>
        )}
      </form>
    </div>
  )
}

export default LoginPage
