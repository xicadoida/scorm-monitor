// Pop-up de detalhes de um curso aberto por um cartão fora da trilha (Minha jornada, Início e aba
// Cursos). Busca o detalhe em `GET /courses/{code}/detail` e o mostra no `CourseDetailModal`, sempre
// em uma coluna: fora da trilha não há par. Não inscreve nem abre o curso: repassa a quem usa.
import { useEffect, useState } from "react"
import CourseDetailModal from "./CourseDetailModal"

const LOAD_ERROR = "Não foi possível carregar os detalhes."

/**
 * Abre o pop-up na hora com o que o cartão já sabe do curso e completa com a resposta da API. Se a
 * busca falhar, o aviso ocupa o lugar da descrição e o botão de entrar continua valendo.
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
  const code = course.course_code

  useEffect(() => {
    let cancelled = false

    async function load() {
      let detail = null
      try {
        const response = await fetch(`${API_URL}/courses/${encodeURIComponent(code)}/detail`)
        const body = response.ok ? await response.json() : null
        if (body?.course_code === code) detail = body
      } catch {
        // Falha de rede ou corpo inválido: fica o aviso.
      }
      if (!cancelled) setResult({ code, detail })
    }

    load()
    return () => { cancelled = true }
  }, [API_URL, code])

  const loaded = result?.code === code ? result : null
  let shown = course
  if (loaded?.detail) shown = { ...course, ...loaded.detail }
  else if (loaded) shown = { ...course, description: LOAD_ERROR }

  return <CourseDetailModal API_URL={API_URL} courses={[shown]} {...modalProps} />
}

export default CourseDetailPopup
