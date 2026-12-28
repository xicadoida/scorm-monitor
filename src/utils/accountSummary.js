// Textos curtos da aba "Conta" (IAClube e evento): iniciais do avatar, números da faixa de perfil e resumo
// no cabeçalho de cada seção do acordeão. Só deriva texto do que já foi lido; não busca nem grava nada.
import { joinNames } from "./preferenceChoices.js"

/** Resumo fixo do cabeçalho "Excluir conta". */
export const DELETE_ACCOUNT_SUMMARY = "Ação permanente"

/**
 * Monta as iniciais do avatar: primeira letra do primeiro e do último nome, em maiúsculas.
 * @param {string} [name] nome completo do aluno
 * @returns {string} uma ou duas letras; "" sem nome
 */
export function accountInitials(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  const letters = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]]
  return letters.map(word => [...word][0].toLocaleUpperCase("pt-BR")).join("")
}

/**
 * Resume a preferência gravada para o cabeçalho "Área e perfis preferidos".
 * @param {{areas: string[], profiles: string[]} | null} preferences preferência já lida (listas vazias =
 *   sem escolha); `null` enquanto carrega ou se a leitura falhou
 * @returns {string} "Não definido" ou "<áreas> · N perfil(is)" (duas áreas: "A e B"; mais: "A, B e mais N";
 *   nenhum perfil: "sem perfil"). "" quando não se sabe a preferência: o cabeçalho fica sem resumo, e
 *   nunca afirma "Não definido" sobre um dado que não chegou
 */
export function preferenceSummary(preferences) {
  if (!preferences) return ""
  const { areas, profiles } = preferences
  if (areas.length === 0 && profiles.length === 0) return "Não definido"
  const count = profiles.length === 1 ? "1 perfil" : `${profiles.length} perfis`
  if (areas.length === 0) return count
  return `${joinNames(areas)} · ${profiles.length === 0 ? "sem perfil" : count}`
}

/** Texto no lugar de um número de frequência que não se conhece. */
const UNKNOWN = "—"

/**
 * Monta os três números da faixa de perfil da conta de evento, na ordem em que aparecem.
 * @param {{stats: {frequencia: number | null, presencas: number, a_realizar: number}} | null} attendance
 *   resposta de `GET /attendance/students/{código}`; `null` enquanto carrega ou se a leitura falhou
 * @returns {{label: string, value: string}[]} sempre três itens; "—" no valor que não se conhece
 */
export function attendanceStats(attendance) {
  const stats = attendance?.stats
  const text = value => (value == null ? UNKNOWN : String(value))
  return [
    { label: "Frequência", value: stats?.frequencia == null ? UNKNOWN : `${stats.frequencia}%` },
    { label: "Presenças", value: text(stats?.presencas) },
    { label: "A realizar", value: text(stats?.a_realizar) },
  ]
}

/**
 * Resume a frequência para o cabeçalho "Frequência" do acordeão.
 * @param {{stats: {frequencia: number | null}} | null} attendance a mesma resposta de `attendanceStats`
 * @returns {string} "N% de frequência"; "—" sem dado (carregando, erro ou evento ainda sem chamada)
 */
export function attendanceSummary(attendance) {
  const percent = attendance?.stats?.frequencia
  return percent == null ? UNKNOWN : `${percent}% de frequência`
}
