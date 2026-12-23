// Protege as cores padrão do catálogo: sem elas, botões e filtros ficam invisíveis fora de evento.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { colors } from '../../src/styles/theme.js'

const read = path => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8')
const css = read('styles/lmsFont.css').replace(/\/\*[\s\S]*?\*\//g, '')
const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''

test('root_define_as_cores_padrao_da_marca', () => {
  assert.match(root, /--lms-navy:\s*#0F3B6F\s*;/i)
  assert.match(root, /--lms-orange:\s*#E63616\s*;/i)
  assert.equal(colors.navy.toUpperCase(), '#0F3B6F')
  assert.equal(colors.orange.toUpperCase(), '#E63616')
})

test('rodape_mantem_azul_proprio_e_so_troca_pela_cor_do_evento', () => {
  assert.match(read('components/Footer.jsx'), /var\(--lms-footer-navy, #152A47\)/)
  assert.match(css, /\[style\*="--lms-navy:"\]\s*\{\s*--lms-footer-navy:\s*var\(--lms-navy\);\s*\}/)
  assert.doesNotMatch(root, /--lms-footer-navy/)
})
