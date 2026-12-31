// Regras dos pedidos da aba Início: o prazo de espera e a busca do progresso dos cursos inscritos.
// Sem React nem DOM, para testar com Node. Não guarda dados nem decide o que a tela mostra.

import { describeFailure, describeResponse } from "./serverErrors.js"

/**
 * Espera máxima, em milissegundos, dos pedidos sem os quais o Início não sai do esqueleto (evento do
 * endereço, cursos inscritos, progresso e lista pública).
 */
export const HOME_TIMEOUT_MS = 20000

/** Pedidos de progresso simultâneos: o limite do navegador por servidor em HTTP/1.1. */
const PROGRESS_CONCURRENCY = 6

/**
 * Busca o progresso de cada curso. A falha de um não interrompe os outros; depois de um prazo
 * estourado, porém, nenhum pedido novo sai, para um servidor parado não somar uma espera por curso.
 *
 * @param {Array<{course_code: string}>} courses cursos inscritos
 * @param {(courseCode: string) => Promise<Response>} request faz `GET /progress/{student_id}/{course_id}`
 * @returns {Promise<{progress: Record<string, object | null>,
 *   failure: ReturnType<typeof describeFailure> | null}>} `progress` tem todos os cursos; `null` quer
 *   dizer "não se sabe", e não "sem progresso". `failure` é a primeira falha que vale tentar de novo;
 *   a recusa da API (ex.: curso restrito) deixa o curso em `null` sem `failure`.
 */
export async function loadCoursesProgress(courses, request) {
  const progress = {}
  let failure = null
  let timedOut = false
  let next = 0

  async function work() {
    while (next < courses.length) {
      const code = courses[next++].course_code
      progress[code] = null
      if (timedOut) continue

      let response
      let failed
      try {
        response = await request(code)
        if (response.ok) {
          progress[code] = await response.json()
          continue
        }
        failed = await describeResponse(response)
      } catch (error) {
        failed = describeFailure({ status: response?.status, error })
      }
      if (failed.kind === "timeout") timedOut = true
      if (failed.retryable) failure ??= failed
    }
  }

  await Promise.all(Array.from({ length: Math.min(PROGRESS_CONCURRENCY, courses.length) }, work))
  return { progress, failure }
}
