// Aba Início do IAClube (Bloco 09): ordem dos blocos e estados, por renderização no servidor.
// Medidas, cliques e a nova tentativa ficam em homeIAClube.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let HomeIAClube
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  HomeIAClube = (await server.ssrLoadModule('/src/components/home/HomeIAClube.jsx')).default
})
after(async () => {
  await server?.close()
})

const courses = codes => codes.map(code => ({ course_code: code, title: `Curso ${code}`, thumbnail_url: null }))
const render = props => renderToStaticMarkup(createElement(HomeIAClube, {
  latestCourses: courses(['A', 'B', 'C']),
  otherCourses: courses(['D', 'E', 'F', 'G']),
  progressData: { A: { sessions_count: 1 }, B: { completed: true } },
  summary: { inProgress: 1, completed: 1, convertedHours: '12h', platformTime: '2h 15min' },
  loading: false,
  enrollingCode: null,
  ...props,
}))
const count = (html, pattern) => (html.match(pattern) ?? []).length

// Falha como `describeFailure` a entrega.
const FAILURE = { kind: 'server', status: 500, title: 'Erro interno', message: 'Algo deu errado do nosso lado.' }

test('blocos na ordem: destaque e 2 laterais, 4 cartões e Resumo com 3 números', () => {
  const html = render()
  assert.match(html, /Últimos acessos<\/h2>.*Outros cursos<\/h2>.*aria-label="Resumo"/)
  assert.equal(count(html, /<article class="home-featured">/g), 1)
  assert.equal(count(html, /<article class="home-side">/g), 2)
  assert.equal(count(html, /<article class="catalog-card"/g), 4)
  assert.equal(count(html, /<li class="home-summary-item[ "]/g), 3)
  assert.match(html, />Ver todos os meus cursos →<\/button>/)
  assert.match(html, />Ver todos os cursos →<\/button>/)
  assert.match(html, />Curso em andamento<.*>Concluído<.*>Horas de estudo</)
  assert.equal(count(html, />Inscrever<\/button>/g), 4)
  assert.doesNotMatch(html, />0h</)
})

test('horas de estudo: botão fechado com as convertidas e, nos detalhes, as duas medidas e a explicação', () => {
  const html = render()
  assert.equal(count(html, /aria-expanded="false"/g), 1)
  assert.match(html, /<button type="button" class="home-summary-toggle" aria-expanded="false"[^>]*><strong class="home-summary-value">12h<\/strong><span class="home-summary-label">Horas de estudo<\/span><\/button>/)
  assert.match(html, /class="home-summary-details" hidden="">.*<dt>Convertidas<\/dt><dd>12h<\/dd>.*<dt>Na plataforma<\/dt><dd>2h 15min<\/dd>/)
  assert.match(html, /<p>Convertidas: carga horária dos cursos concluídos\. Na plataforma: tempo com o curso aberto, contado a partir de agora\.<\/p>/)
})

test('horas de estudo sem a resposta da rota: "—" no cartão e o resto do Resumo de pé', () => {
  const html = render({ summary: { inProgress: 1, completed: 1, convertedHours: '—', platformTime: '—' } })
  assert.equal(count(html, /class="home-summary-value">—</g), 1)
  assert.equal(count(html, /class="home-summary-value">1</g), 2)
  assert.match(html, /<dd>—<\/dd>.*<dd>—<\/dd>/)
})

test('um inscrito: só o destaque, sem coluna lateral', () => {
  const html = render({ latestCourses: courses(['A']) })
  assert.equal(count(html, /home-featured"/g), 1)
  assert.doesNotMatch(html, /home-highlight-side|home-side/)
})

test('sem inscritos: frase e "Ver cursos disponíveis"', () => {
  const html = render({ latestCourses: [] })
  assert.match(html, /Você ainda não acessou nenhum curso\.<\/p><button[^>]*>Ver cursos disponíveis</)
  assert.doesNotMatch(html, /home-featured/)
})

test('carregando: esqueletos nos dois blocos e Resumo sem afirmar números', () => {
  const html = render({ loading: true, latestCourses: [], otherCourses: [] })
  assert.match(html, /home-sk--featured.*home-sk--card/)
  assert.equal(count(html, /class="home-summary-value">—</g), 3)
  assert.doesNotMatch(html, /não acessou|catalog-card|>12h</)
})

test('carregando: o esqueleto desenha a quantidade de cartões que já se conhece', () => {
  const skeletons = html => [count(html, /home-sk--side/g), count(html, /home-sk--card/g)]
  const loading = (mine, others) => render({ loading: true, latestCourses: courses(mine), otherCourses: courses(others) })
  assert.deepEqual(skeletons(loading(['A', 'B'], ['D', 'E'])), [1, 2])
  assert.deepEqual(skeletons(loading(['A'], ['D'])), [0, 1])
  assert.doesNotMatch(loading(['A'], ['D']), /home-highlight-side/)
  assert.deepEqual(skeletons(loading([], [])), [2, 4])
})

test('erro da lista pública: aviso com "Tentar de novo" e o resto da home de pé', () => {
  const html = render({ otherCourses: [], othersError: FAILURE })
  assert.match(html, /role="alert">.*Tentar de novo/)
  assert.match(html, /home-featured/)
  assert.match(render({ otherCourses: [], othersError: FAILURE, othersLoading: true }), /home-sk--card/)
})

test('sem outros cursos e sem erro: a seção não aparece', () => {
  assert.doesNotMatch(render({ otherCourses: [] }), /Outros cursos/)
})

test('inscrição em andamento: "Inscrevendo..." e botão desativado só naquele cartão', () => {
  const html = render({ enrollingCode: 'E' })
  assert.equal(count(html, /disabled="">Inscrevendo\.\.\.<\/button>/g), 1)
  assert.equal(count(html, />Inscrever<\/button>/g), 3)
})

const track = { code: 'T1', name: 'Fundamentos de IA', percent: 25, pathCount: 4 }

test('com trilha: destaque, curso anterior em cima e a trilha no lugar de baixo, com pilha e sem etiqueta nem contagem', () => {
  const html = render({ lastTrack: track, otherCourses: [] })
  assert.match(html, /home-featured-title">Curso A<.*home-side-title">Curso B<.*<div class="home-stack">.*home-side-title">Fundamentos de IA<.*>Continuar<\/button>/)
  assert.doesNotMatch(html, /home-track-|>Trilha |de 4 cursos/)
  assert.doesNotMatch(html, /Curso C/)
  assert.equal(count(html, /<article class="home-side">/g), 1)
  assert.equal(count(html, /<article class="home-side home-side--track" aria-label="Trilha T1: Fundamentos de IA">/g), 1)
  assert.match(html, /class="home-path" aria-hidden="true">/)
  assert.equal(count(html, /<i><\/i>/g), 4)
  assert.match(html, /aria-label="Progresso de Fundamentos de IA" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25"/)
})

test('sem trilha: o lugar de baixo é do terceiro curso', () => {
  const html = render({ lastTrack: null })
  assert.match(html, /home-side-title">Curso B<.*home-side-title">Curso C</)
  assert.doesNotMatch(html, /home-stack|Trilha T/)
})

test('trilha com um só curso inscrito ou nenhum: ela segue ao lado, nunca no destaque', () => {
  const one = render({ lastTrack: track, latestCourses: courses(['A']) })
  assert.match(one, /home-featured-title">Curso A<.*home-highlight-side.*home-stack/)
  const none = render({ lastTrack: track, latestCourses: [] })
  assert.match(none, /home-highlight"><div class="home-empty">.*home-highlight-side.*home-stack/)
  assert.doesNotMatch(none, /home-featured/)
})
