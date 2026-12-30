// Aba `Regras automáticas`: as regras à esquerda e, à direita, o e-mail da escolhida. Lê e grava em
// `/email-rules`; não envia nada sozinha e não decide quem a vê (utils/roles.js).
import { useEffect, useState } from 'react'
import RuleEmail from '../../components/admin/RuleEmail'
import RuleLayer from '../../components/admin/RuleLayer'
import LoadFailure from '../../components/admin/LoadFailure'
import { callEmailRules, ruleUrl } from '../../components/admin/emailRules.js'
import { eventForm } from '../../components/admin/eventRules.js'

const FIRST_RULE = { eventId: null, rule: 'lembrete_acesso' }

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {object[]} props.events resposta de GET /events; daqui vem a cor de cada evento
 */
function RegrasTab({ API_URL, events }) {
  // Resposta de `GET /email-rules`: `{platform: regra[], events: [{id, name, rules}]}`.
  const [data, setData] = useState(null)
  // A leitura das regras falhou; `version` muda no `Tentar de novo`.
  const [loadFailure, setLoadFailure] = useState(null)
  const [version, setVersion] = useState(0)
  const [picked, setPicked] = useState(FIRST_RULE)
  const [saving, setSaving] = useState(null)
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    let cancelled = false
    callEmailRules(fetch, `${API_URL}/email-rules`).then(result => {
      if (cancelled) return
      if (result.data) setData(result.data)
      setLoadFailure(result.data ? null : result.failure)
    })
    return () => { cancelled = true }
  }, [API_URL, version])

  function replaceRule(eventId, saved) {
    const swap = rules => rules.map(rule => (rule.rule === saved.rule ? saved : rule))
    setData(current => (eventId == null
      ? { ...current, platform: swap(current.platform) }
      : { ...current, events: current.events.map(event => (event.id === eventId ? { ...event, rules: swap(event.rules) } : event)) }))
  }

  async function toggle(eventId, rule) {
    setSaving({ eventId, rule: rule.rule })
    setFailure(null)
    const result = await callEmailRules(fetch, ruleUrl(API_URL, rule.rule), 'PUT', { event_id: eventId, enabled: !rule.enabled })
    if (result.data) replaceRule(eventId, result.data)
    else {
      setFailure({ eventId, rule: rule.rule, message: result.failure.message })
    }
    setSaving(null)
  }

  const layerProps = eventId => ({
    selected: picked.eventId === eventId ? picked.rule : null,
    saving: saving?.eventId === eventId ? saving.rule : null,
    failure: failure?.eventId === eventId ? failure : null,
    onSelect: rule => setPicked({ eventId, rule }),
    onToggle: rule => toggle(eventId, rule),
  })

  const pickedEvent = data?.events.find(event => event.id === picked.eventId)
  const pickedRule = (picked.eventId == null ? data?.platform : pickedEvent?.rules)?.find(rule => rule.rule === picked.rule)

  return (
    <div className="adm-rules-screen">
      <p className="adm-note">
        <b>O que são regras automáticas?</b> São ações que o sistema executa sozinho quando algo acontece. Cada regra tem um gatilho (o que aconteceu) e uma ação (o que o sistema faz). Você liga ou desliga cada uma.
      </p>
      <p className="adm-rules-alert" role="note">
        <strong>O disparo automático ainda não está ativo.</strong> Ligar uma regra só deixa o sistema pronto para quando o envio automático existir; nada é enviado sozinho.
      </p>

      {!data && loadFailure && <LoadFailure failure={loadFailure} onRetry={() => setVersion(value => value + 1)} />}
      {!data && !loadFailure && <p className="adm-muted">Carregando as regras…</p>}

      {data && (
        <div className="adm-rules">
          <div>
            <RuleLayer title="Regras do IAClube" hint="A plataforma principal: vale para quem estuda no IAClube." rules={data.platform} {...layerProps(null)} />
            {data.events.map(event => (
              <RuleLayer
                key={event.id}
                title={event.name}
                hint="Evento: vale para os participantes dele."
                color={eventForm(events.find(item => item.id === event.id)).color_secondary}
                rules={event.rules}
                {...layerProps(event.id)}
              />
            ))}
          </div>
          {pickedRule && (
            <RuleEmail
              key={`${picked.eventId}:${picked.rule}`}
              API_URL={API_URL}
              rule={pickedRule}
              eventId={picked.eventId}
              eventName={pickedEvent?.name}
              onSaved={saved => replaceRule(picked.eventId, saved)}
            />
          )}
        </div>
      )}
    </div>
  )
}

export default RegrasTab
