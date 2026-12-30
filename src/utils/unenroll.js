// Pedido de cancelamento da inscrição do próprio aluno. Não recarrega listas nem toca na tela.
import { describeFailure, describeResponse } from "./serverErrors.js"

const NOT_CANCELLED = "Não foi possível cancelar a inscrição."

/**
 * Chama `DELETE /students/{student_code}/enrollments/{course_code}`. Nunca lança erro.
 *
 * @param {string} API_URL endereço base da API
 * @param {string} studentCode
 * @param {string} courseCode
 * @returns {Promise<string>} "" quando a inscrição foi cancelada; senão, a mensagem para mostrar
 */
export async function requestUnenroll(API_URL, studentCode, courseCode) {
  let response
  try {
    response = await fetch(
      `${API_URL}/students/${encodeURIComponent(studentCode)}/enrollments/${encodeURIComponent(courseCode)}`,
      { method: "DELETE" }
    )
    if (!response.ok) return (await describeResponse(response)).message

    const data = await response.json()
    return data?.success ? "" : data?.message || NOT_CANCELLED
  } catch (error) {
    return describeFailure({ status: response?.status, error }).message
  }
}
