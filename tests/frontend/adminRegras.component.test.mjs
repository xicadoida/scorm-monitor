// Regras automáticas: as regras puras e a renderização no servidor das peças. O que depende de
// buscar, clicar e digitar fica em adminRegras.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  EMAIL_FIELDS, callEmailRules, changedFields, insertVariable, layerVariables, refusalByField, ruleUrl,
} from '../../src/components/admin/emailRules.js'

let server
let RegrasTab
let RuleLayer
let RuleEmail
let RuleEmailForm
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  RegrasTab = (await server.ssrLoadModule('/src/pages/admin/RegrasTab.jsx')).default
  RuleLayer = (await server.ssrLoadModule('/src/components/admin/RuleLayer.jsx')).default
  ;({ default: RuleEmail, RuleEmailForm } = await server.ssrLoadModule('/src/components/admin/RuleEmail.jsx'))
})
after(async () => {
  await server?.close()
})

const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const noop = () => {}
const draft = { subject: 'Assunto', title: 'Título', body: 'Olá, {nome}.', button: 'Abrir', footer: 'Rodapé' }

test('variáveis: o IAClube não oferece {evento} e o evento não oferece {trilha}', () => {
  assert.deepEqual(layerVariables(null), ['{nome}', '{curso}', '{trilha}', '{dias}'])
  assert.deepEqual(layerVariables(7), ['{nome}', '{curso}', '{evento}', '{dias}'])
})

test('a variável entra no cursor, troca o trecho selecionado ou vai para o fim', () => {
  assert.deepEqual(insertVariable('Olá, .', '{nome}', 5), { value: 'Olá, {nome}.', caret: 11 })
  assert.deepEqual(insertVariable('Olá, você.', '{nome}', 5, 9), { value: 'Olá, {nome}.', caret: 11 })
  assert.deepEqual(insertVariable('Faz ', '{dias}'), { value: 'Faz {dias}', caret: 10 })
})

test('a recusa vai para o campo que tem o problema; sem campo, fica solta', () => {
  const detail = 'Variável não aceita nesta regra: {trilha}.'
  assert.deepEqual(refusalByField(detail, { ...draft, title: '{trilha}', footer: 'da {trilha}' }),
    { fields: { title: detail, footer: detail }, message: '' })
  assert.deepEqual(refusalByField([{ loc: ['body', 'fields', 'button'], msg: 'too long' }], draft),
    { fields: { button: 'Texto não aceito. Use até 60 caracteres.' }, message: '' })
  assert.deepEqual(refusalByField('Evento não encontrado.', draft), { fields: {}, message: 'Evento não encontrado.' })
  assert.deepEqual(refusalByField([], draft), { fields: {}, message: 'A API recusou o pedido.' })
  assert.equal(changedFields(draft, { ...draft }), false)
  assert.equal(changedFields(draft, { ...draft, body: 'outro' }), true)
})

test('chamadas: corpo em JSON, recusa da API e falha de rede', async () => {
  const calls = []
  const answer = (body, status = 200) => async (url, options) => {
    calls.push({ url, ...options })
    return { ok: status < 400, status, json: async () => body }
  }
  assert.deepEqual(await callEmailRules(answer({ sent: true }), ruleUrl('/api', 'convite_evento', '/test'), 'POST', { event_id: 7 }), { data: { sent: true } })
  assert.deepEqual(calls[0], {
    url: '/api/email-rules/convite_evento/test', method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: '{"event_id":7}',
  })
  const detail = async (fetchFn) => (await callEmailRules(fetchFn, '/x')).detail
  assert.equal(await detail(answer({ detail: 'Sem permissão.' }, 403)), 'Sem permissão.')
  assert.equal(await detail(async () => { throw new Error('rede') }), 'Não foi possível falar com o servidor. Tente de novo em instantes.')
  assert.equal(await detail(answer({ detail: 'Traceback' }, 500)), 'Algo deu errado do nosso lado. Tente novamente em instantes.')
  assert.equal(await detail(answer(null)), 'Algo deu errado do nosso lado. Tente novamente em instantes.')
  // A lista de validação segue inteira, para a recusa ir para junto do campo.
  const list = [{ loc: ['body', 'fields', 'subject'] }]
  assert.deepEqual(await detail(answer({ detail: list }, 422)), list)
})

test('a tela abre com a nota e o aviso de que o envio automático não está ativo', () => {
  const html = render(RegrasTab, { API_URL: '/api', events: [] })
  assert.match(html, /<b>O que são regras automáticas\?<\/b>/)
  assert.match(html, /<strong>O disparo automático ainda não está ativo\.<\/strong> Ligar uma regra só deixa o sistema pronto/)
  assert.match(html, /nada é enviado sozinho/)
  assert.match(html, /Carregando as regras/)
})

test('cartão da camada: faixa do evento, liga/desliga por linha e o selo de texto próprio', () => {
  const rules = [
    { rule: 'convite_evento', name: 'Convite para o evento', description: 'Para convidados.', enabled: false, custom: false },
    { rule: 'lembrete_acesso_evento', name: 'Lembrete de acesso ao evento', description: 'Para participantes.', enabled: true, custom: true },
  ]
  const html = render(RuleLayer, { title: 'Evento Um', hint: 'Evento.', color: '#abcdef', rules, selected: 'convite_evento', onSelect: noop, onToggle: noop })
  assert.match(html, /style="border-top:6px solid #abcdef"/)
  assert.deepEqual([...html.matchAll(/role="switch" class="adm-switch" aria-checked="(\w+)" aria-label="([^"]+)"/g)].map(match => match.slice(1)), [
    ['false', 'Ligar a regra Convite para o evento (Evento Um)'],
    ['true', 'Ligar a regra Lembrete de acesso ao evento (Evento Um)'],
  ])
  assert.equal(html.match(/Texto próprio/g).length, 1)
  assert.equal(html.match(/aria-current="true"/g).length, 1)
})

test('formulário: os cinco campos, só as variáveis da camada e a recusa junto do campo', () => {
  const variables = html => [...html.matchAll(/class="adm-rule-var">([^<]+)</g)].map(match => match[1])
  const platform = render(RuleEmailForm, { draft, eventId: null, onChange: noop })
  for (const { label } of EMAIL_FIELDS) assert.match(platform, new RegExp(`>${label}</label>`))
  assert.deepEqual(variables(platform), ['{nome}', '{curso}', '{trilha}', '{dias}'])
  assert.doesNotMatch(platform, /Este texto é só do evento/)
  const event = render(RuleEmailForm, { draft, eventId: 7, eventName: 'Evento Um', errors: { title: 'Recusado.' }, onChange: noop })
  assert.deepEqual(variables(event), ['{nome}', '{curso}', '{evento}', '{dias}'])
  assert.match(event, /Este texto é só do evento <b>Evento Um<\/b>\. Todo evento novo começa com o texto padrão/)
  assert.match(event, /aria-invalid="true" aria-describedby="adm-rule-title-error"[^>]*\/><p id="adm-rule-title-error" role="alert" class="adm-rule-error">Recusado\./)
})

test('cartão do e-mail: selo da camada, remetente, ajuda das cores e só o botão de editar', () => {
  const rule = { rule: 'convite_evento', name: 'Convite para o evento', fields: draft }
  const event = render(RuleEmail, { API_URL: '/api', rule, eventId: 7, eventName: 'Evento Um', onSaved: noop })
  assert.match(event, /adm-rule-seal--event">Evento Um</)
  assert.match(event, />De: Evento Um via IACLUBE LMS</)
  assert.match(event, /A cor não se escolhe aqui/)
  assert.match(event, />Editar texto</)
  assert.doesNotMatch(event, />Salvar<|Restaurar o padrão|Enviar teste/)
  const platform = render(RuleEmail, { API_URL: '/api', rule, eventId: null, onSaved: noop })
  assert.match(platform, /class="adm-rule-seal">IAClube</)
  assert.match(platform, />De: IACLUBE LMS</)
})

test('a prévia vai num iframe com sandbox sem permissões, e a tela vira uma coluna até 1100 px', () => {
  const source = readFileSync(new URL('../../src/components/admin/RuleEmail.jsx', import.meta.url), 'utf8')
  assert.match(source, /<iframe [^>]*sandbox="" srcDoc=/)
  const css = readFileSync(new URL('../../src/components/admin/admin.css', import.meta.url), 'utf8')
  assert.match(css, /@media \(max-width: 1100px\) \{\s*\.adm \.adm-rules \{\s*grid-template-columns: minmax\(0, 1fr\);/)
})
