// Protege o limite de largura do dashboard; a medida em pixels é conferida no navegador.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8')
const css = read('styles/lmsFont.css').replace(/\/\*[\s\S]*?\*\//g, '')

test('dashboard_limita_e_centraliza_a_largura_util', () => {
  const rule = css.match(/\.lms-page\s*\{([^}]*)\}/)?.[1] ?? ''
  assert.match(rule, /max-width:\s*1376px\s*;/)
  assert.match(rule, /margin:\s*0 auto\s*;/)
  assert.match(css, /\bbody\s*\{\s*margin:\s*0\s*;\s*\}/)
})

test('cabecalho_fica_no_conteiner_e_rodape_fica_fora', () => {
  const dashboard = read('pages/Dashboard.jsx')
  const container = dashboard.match(/<div className="lms-page">([\s\S]*?)<Footer event=\{event\}/)?.[1] ?? ''
  assert.match(container, /<Navbar/)
  assert.match(container, /renderConta\(\)\}\s*<\/div>\s*<\/div>\s*$/)
})

test('estilos_do_modelo_vite_nao_sao_importados', () => {
  for (const file of ['main.jsx', 'App.jsx', 'pages/Dashboard.jsx']) {
    assert.doesNotMatch(read(file), /import\s+['"][^'"]*\/(index|App)\.css['"]/)
  }
})

test('rodape_vai_ate_o_pe_da_pagina_mesmo_com_o_dock', () => {
  const dashboard = read('pages/Dashboard.jsx')
  assert.match(dashboard, /<Footer event=\{event\} bottomSpace=\{showDock \? ADMIN_DOCK_SPACE/)
  assert.match(dashboard, /!shouldShowFooter\(event\) && \(\s*<div aria-hidden="true"/)
  assert.match(read('components/Footer.jsx'), /paddingBottom: 24 \+ bottomSpace/)
})
