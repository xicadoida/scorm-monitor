// Pop-up 7.1: detalhe de um curso da trilha e o botão "Ir para o curso". Não busca dados nem guarda
// matrícula: recebe o curso de `GET /tracks/{code}` e o estado de matrícula do Dashboard.
import { useEffect, useId, useState } from "react"
import Modal from "./Modal"
import { RestrictedBadge } from "./catalog/CatalogCard"
import { RESTRICTED_LABEL, isRestricted } from "../utils/catalogCards"
import { courseTypeLabel, formatHours } from "../utils/courseDetail"
import "./CourseDetailModal.css"

const NOT_OPENED = "Inscrição confirmada, mas não foi possível abrir o curso. Feche e tente de novo pela sua lista de cursos."

/**
 * Mostra o detalhe do curso. Informação ausente some junto com o seu rótulo. Curso na vitrine
 * (`isRestricted`) mostra o detalhe, sem entrada.
 * @param {object} props
 * @param {object} props.course item de `courses[]` da trilha
 * @param {object} [props.enrolledCourse] o mesmo curso na lista do aluno; ausente se não matriculado.
 *   É este objeto (com `scorm_path`) que o player recebe.
 * @param {boolean} [props.enrolling] inscrição deste curso em andamento
 * @param {(course: object) => Promise<string>} props.onEnroll inscreve e recarrega a lista do aluno;
 *   resolve com "" ou com a mensagem de erro
 * @param {(course: object) => void} props.onOpenCourse abre o player
 * @param {() => void} props.onClose
 * @param {boolean} [props.isAdmin] curso na vitrine: o administrador vê o cadeado e entra
 */
function CourseDetailModal({ course, enrolledCourse, enrolling = false, onEnroll, onOpenCourse, onClose, isAdmin = false }) {
  const titleId = useId()
  const [enrollError, setEnrollError] = useState("")
  const [openRequested, setOpenRequested] = useState(false)

  // Depois de inscrever, o curso só pode abrir quando aparecer na lista recarregada do aluno.
  useEffect(() => {
    if (openRequested && enrolledCourse) onOpenCourse(enrolledCourse)
  }, [openRequested, enrolledCourse, onOpenCourse])

  async function goToCourse() {
    if (enrolledCourse) {
      onOpenCourse(enrolledCourse)
      return
    }

    setEnrollError("")
    setOpenRequested(false)
    const error = await onEnroll(course)
    // Se o pop-up foi fechado durante a espera, estas atualizações não fazem nada e o curso não abre.
    if (error) setEnrollError(error)
    else setOpenRequested(true)
  }

  const type = courseTypeLabel(course.course_type)
  const hours = formatHours(course.duration_hours)
  const description = course.description || course.short_description
  const chapters = (course.chapters ?? []).filter(chapter => chapter?.title)
  const restricted = isRestricted(course)
  const error = enrollError || (openRequested && !enrolledCourse ? NOT_OPENED : "")

  return (
    <Modal
      labelledBy={titleId}
      onClose={onClose}
      header={(type || hours) && (
        <div className="course-detail-chips">
          {type && <span className="course-detail-chip course-detail-chip--type">{type}</span>}
          {hours && <span className="course-detail-chip">{hours}</span>}
        </div>
      )}
    >
      <h2 id={titleId} className="course-detail-title">{course.title}</h2>

      {description && <p className="course-detail-description">{description}</p>}

      {chapters.length > 0 && (
        <>
          <h3 className="course-detail-subtitle">Capítulos do curso</h3>
          <ol className="course-detail-chapters">
            {chapters.map((chapter, index) => (
              <li key={chapter.position ?? index}>
                <span className="course-detail-number" aria-hidden="true">{index + 1}</span>
                <span>{chapter.title}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      {error && <p className="course-detail-error" role="alert">{error}</p>}

      <div className="course-detail-actions">
        {restricted && isAdmin && <RestrictedBadge variant="inline" />}
        {restricted && !isAdmin ? (
          <button type="button" className="course-detail-go" aria-disabled="true">{RESTRICTED_LABEL}</button>
        ) : (
          <button type="button" className="course-detail-go" disabled={enrolling} onClick={goToCourse}>
            {enrolling ? "Inscrevendo…" : "Ir para o curso"}
          </button>
        )}
      </div>
    </Modal>
  )
}

export default CourseDetailModal
