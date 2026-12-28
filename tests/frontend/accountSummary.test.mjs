// Textos da aba "Conta": iniciais do avatar, números da faixa de evento e resumo dos cabeçalhos do acordeão.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DELETE_ACCOUNT_SUMMARY, accountInitials, attendanceStats, attendanceSummary, preferenceSummary,
} from '../../src/utils/accountSummary.js'

const summary = (areas, profiles) => preferenceSummary({ areas, profiles })

test('resumo_sem_preferencia_diz_nao_definido', () => {
  assert.equal(summary([], []), 'Não definido')
})

test('resumo_com_uma_area_mostra_o_nome_e_conta_os_perfis', () => {
  assert.equal(summary(['Dados'], []), 'Dados · sem perfil')
  assert.equal(summary(['Dados'], ['Analista']), 'Dados · 1 perfil')
  assert.equal(summary(['Dados'], ['Analista', 'Cientista']), 'Dados · 2 perfis')
})

test('resumo_com_duas_areas_junta_os_nomes_com_e', () => {
  assert.equal(summary(['Saúde', 'Direito'], ['A', 'B', 'C']), 'Saúde e Direito · 3 perfis')
  assert.equal(summary(['Saúde', 'Direito'], []), 'Saúde e Direito · sem perfil')
})

test('resumo_com_tres_ou_mais_areas_mostra_duas_e_conta_o_resto', () => {
  assert.equal(summary(['Saúde', 'Direito', 'Dados'], ['A']), 'Saúde, Direito e mais 1 · 1 perfil')
  assert.equal(summary(['Saúde', 'Direito', 'Dados', 'Gestão', 'Artes'], ['A', 'B']), 'Saúde, Direito e mais 3 · 2 perfis')
})

test('resumo_de_perfil_sem_area_conta_so_os_perfis', () => {
  assert.equal(summary([], ['Analista']), '1 perfil')
  assert.equal(summary([], ['Analista', 'Avulso']), '2 perfis')
})

test('resumo_fica_vazio_enquanto_a_preferencia_nao_e_conhecida', () => {
  assert.equal(preferenceSummary(null), '')
  assert.equal(preferenceSummary(undefined), '')
})

test('resumo_mantem_o_nome_longo_da_area_inteiro', () => {
  // O corte com reticências é do CSS; o texto não é abreviado aqui.
  const area = 'Tecnologia, Engenharia e Ciência de Dados aplicadas à Educação Básica e Superior'
  assert.equal(summary([area], []), `${area} · sem perfil`)
  assert.equal(summary([area], ['Perfil de nome igualmente comprido']), `${area} · 1 perfil`)
})

test('resumo_de_excluir_conta_e_fixo', () => {
  assert.equal(DELETE_ACCOUNT_SUMMARY, 'Ação permanente')
})

test('iniciais_usam_o_primeiro_e_o_ultimo_nome', () => {
  assert.equal(accountInitials('Maria da Silva Souza'), 'MS')
  assert.equal(accountInitials('  ana   beatriz '), 'AB')
  assert.equal(accountInitials('Aluno'), 'A')
  assert.equal(accountInitials('élcio ávila'), 'ÉÁ')
})

test('iniciais_ficam_vazias_sem_nome', () => {
  assert.equal(accountInitials(''), '')
  assert.equal(accountInitials(undefined), '')
  assert.equal(accountInitials(null), '')
})

const values = attendance => attendanceStats(attendance).map(item => item.value)

test('resumo_de_frequencia_com_dado_mostra_o_percentual', () => {
  assert.equal(attendanceSummary({ stats: { frequencia: 87, presencas: 7, a_realizar: 1 } }), '87% de frequência')
  assert.equal(attendanceSummary({ stats: { frequencia: 0, presencas: 0, a_realizar: 0 } }), '0% de frequência')
})

test('resumo_de_frequencia_sem_dado_ou_nulo_e_um_travessao', () => {
  // Evento ainda sem chamada aferida: a API responde, mas sem percentual.
  assert.equal(attendanceSummary({ stats: { frequencia: null, presencas: 0, a_realizar: 3 } }), '—')
  assert.equal(attendanceSummary(null), '—')
  assert.equal(attendanceSummary(undefined), '—')
  assert.equal(attendanceSummary({}), '—')
})

test('numeros_da_faixa_vem_na_ordem_frequencia_presencas_a_realizar', () => {
  assert.deepEqual(attendanceStats({ stats: { frequencia: 87, presencas: 7, a_realizar: 1 } }), [
    { label: 'Frequência', value: '87%' },
    { label: 'Presenças', value: '7' },
    { label: 'A realizar', value: '1' },
  ])
})

test('numeros_da_faixa_mantem_o_zero_e_trocam_so_o_desconhecido_por_travessao', () => {
  assert.deepEqual(values({ stats: { frequencia: null, presencas: 0, a_realizar: 3 } }), ['—', '0', '3'])
  assert.deepEqual(values({ stats: { frequencia: 0, presencas: 0, a_realizar: 0 } }), ['0%', '0', '0'])
  assert.deepEqual(values(null), ['—', '—', '—'])
  assert.deepEqual(values(undefined), ['—', '—', '—'])
})
