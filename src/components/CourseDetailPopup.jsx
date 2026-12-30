// Pop-up de detalhes de um curso aberto por um cartão fora da trilha (Minha jornada, Início e aba
// Cursos). Busca o detalhe em `GET /courses/{code}/detail` e o mostra no `CourseDetailModal`, sempre
// em uma coluna: fora da trilha não há par. Não inscreve, não cancela nem abre o curso: repassa a quem usa.
import { useEffect, useState } from "react"
import CourseDetailModal from "./CourseDetailModal"
import { describeFailure, describeResponse } from "../utils/serverErrors"

/**
 * Abre o pop-up na hora com o que o cartão já sabe do curso e completa com a resposta da API. Se a
 * busca falhar, a tela de erro compacta ocupa o lugar da descrição, com "Tentar de novo", e o botão
 * de entrar continua valendo.
 * @param {object} props
 * @param {string} props.API_URL endereço base da API
 * @param {{course_code: string, title?: string, access?: string, event_id?: number | null}} props.course
 *   o curso como o cartão o conhece. `event_id` não vem no detalhe e decide o "Acesso restrito"
 *   (`isRestricted`): quem usa precisa mandá-lo.
 * Os demais `props` são os de `CourseDetailModal` (menos `courses`).
 */
function CourseDetailPopup({ API_URL, course, ...modalProps }) {
  // Guarda o código pedido: enquanto for o de outro curso, o detalhe ainda está carregando.
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const code = course.course_code

  useEffect(() => {
    let cancelled = false

    async function load() {
      let response
      let detail = null
      let failure = null
      try {
        response = await fetch(`${API_URL}/courses/${encodeURIComponent(code)}/detail`)
        if (response.ok) {
          const body = await response.json()
          if (body?.course_code === code) detail = body
          else failure = describeFailure({ status: response.status })
        } else failure = await describeResponse(response)
      } catch (error) {
        failure = describeFailure({ status: response?.status, error })
      }
      if (!cancelled) setResult({ code, detail, failure })
    }

    load()
    return () => { cancelled = true }
  }, [API_URL, code, attempt])

  const loaded = result?.code === code ? result : null
  const shown = loaded?.detail ? { ...course, ...loaded.detail } : course

  // Volta a mostrar o que o cartão sabe enquanto a busca é repetida.
  function retry() {
    setResult(null)
    setAttempt(current => current + 1)
  }

  return (
    <CourseDetailModal
      API_URL={API_URL}
      courses={[shown]}
      detailFailure={loaded?.failure}
      onRetryDetail={retry}
      {...modalProps}
    />
  )
}

export default CourseDetailPopup
