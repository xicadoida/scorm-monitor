// Pop-up do curso na tela da trilha: uma coluna por versão (Essentials e Hands On lado a lado, ou a
// única que existe), cada uma com o seu detalhe e o seu botão de entrada, e uma segunda tela, na mesma
// janela, com os comentários do professor. Só busca os comentários: os cursos vêm de
// `GET /tracks/{code}`, e o estado de matrícula e progresso, a inscrição e o cancelamento, do Dashboard.
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import CourseDetailComments from "./CourseDetailComments"
import CourseUnenrollConfirm from "./CourseUnenrollConfirm"
import ErrorScreen from "./ErrorScreen"
import Modal from "./Modal"
import { RestrictedBadge } from "./catalog/CatalogCard"
import { RESTRICTED_LABEL, isRestricted } from "../utils/catalogCards"
import { apiErrorMessage, mergeCourseComments, showsCommentBubble } from "../utils/comments"
import { courseDetailTitle, courseTypeLabel, formatHours, pairRoleLabel, versionProgressLabel } from "../utils/courseDetail"
import { describeFailure, describeResponse } from "../utils/serverErrors"
import { colors } from "../styles/theme"
import "./CourseDetailModal.css"

const NOT_OPENED = "Inscrição confirmada, mas não foi possível abrir o curso. Feche e tente de novo pela sua lista de cursos."

/**
 * Botão que inscreve (se preciso) e abre uma versão do curso, com o aviso de erro acima dele. Curso
 * na vitrine (`isRestricted`) não tem entrada, a não ser para o administrador.
 * @param {object} props
 * @param {object} props.course item de `courses[]` da trilha
 * @param {object} [props.enrolledCourse] o mesmo curso na lista do aluno; ausente se não matriculado.
 *   É este objeto (com `scorm_path`) que o player recebe.
 * @param {boolean} props.enrolling inscrição deste curso em andamento
 * @param {(course: object) => Promise<string>} props.onEnroll ver `CourseDetailModal`
 * @param {(course: object) => void} props.onOpenCourse abre o player
 * @param {boolean} props.isAdmin curso na vitrine: o administrador vê o cadeado e entra
 */
function CourseEntry({ course, enrolledCourse, enrolling, onEnroll, onOpenCourse, isAdmin }) {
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

  const version = pairRoleLabel(course.pair_role)
  const restricted = isRestricted(course)
  const error = enrollError || (openRequested && !enrolledCourse ? NOT_OPENED : "")

  return (
    <>
      {error && <p className="course-detail-error" role="alert">{error}</p>}

      <div className="course-detail-actions">
        {restricted && isAdmin && <RestrictedBadge variant="inline" />}
        {restricted && !isAdmin ? (
          <button type="button" className="course-detail-go" aria-disabled="true">{RESTRICTED_LABEL}</button>
        ) : (
          <button type="button" className="course-detail-go" disabled={enrolling} onClick={goToCourse}>
            {enrolling ? "Inscrevendo…" : `Ir para ${version ?? "o curso"}`}
          </button>
        )}
      </div>
    </>
  )
}

/** Etiqueta "Cancelar inscrição", na linha do tipo e das horas. */
function UnenrollChip({ onClick }) {
  return (
    <button
      type="button"
      className="course-detail-unenroll"
      style={{ "--lms-orange-hover": colors.orangeHover }}
      onClick={onClick}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </svg>
      Cancelar inscrição
    </button>
  )
}

/**
 * Coluna de uma versão do curso: tipo, horas, nome da versão, progresso, descrição, capítulos e o
 * botão de entrada (`CourseEntry`, que recebe os demais `props`). Informação ausente some junto com o
 * seu rótulo; as quatro células existem sempre, para as linhas das duas colunas ficarem alinhadas.
 * @param {object} props
 * @param {object} props.course item de `courses[]` da trilha
 * @param {object} [props.enrolledCourse] ver `CourseEntry`
 * @param {object} [props.progress] item de `progressData` deste curso
 * @param {ReturnType<typeof describeFailure> | null} [props.detailFailure] o detalhe não carregou: a
 *   tela de erro ocupa o lugar da descrição
 * @param {() => void} [props.onRetryDetail] "Tentar de novo" do detalhe
 * @param {(course: object, trigger: HTMLElement) => void} [props.onAskUnenroll] clique na etiqueta
 *   "Cancelar inscrição", que só aparece com `enrolledCourse.can_unenroll` verdadeiro e o curso não
 *   concluído
 */
function CourseVersion({ course, enrolledCourse, progress, detailFailure, onRetryDetail, onAskUnenroll, ...entryProps }) {
  const version = pairRoleLabel(course.pair_role)
  const type = courseTypeLabel(course.course_type)
  const hours = formatHours(course.duration_hours)
  const description = course.description || course.short_description
  const chapters = (course.chapters ?? []).filter(chapter => chapter?.title)
  // A lista de cursos não é pedida de novo na volta do player, mas o progresso é: sem olhar para ele,
  // o curso recém-concluído ainda ofereceria o cancelamento.
  const canUnenroll = Boolean(onAskUnenroll) && enrolledCourse?.can_unenroll === true && !progress?.completed

  return (
    <section className="course-detail-version" aria-label={version ?? undefined}>
      <div className="course-detail-cell">
        {(type || hours || canUnenroll) && (
          <div className="course-detail-chips">
            {type && <span className="course-detail-chip course-detail-chip--type">{type}</span>}
            {hours && <span className="course-detail-chip">{hours}</span>}
            {canUnenroll && <UnenrollChip onClick={event => onAskUnenroll(course, event.currentTarget)} />}
          </div>
        )}
        {version && <h3 className="course-detail-version-title">{version}</h3>}
        {/* Sem matrícula não há progresso a mostrar, mesmo que reste registro antigo. Com matrícula e
            `null` (não se sabe), a linha sai: "Não iniciado" seria uma afirmação. */}
        {!(enrolledCourse && progress === null) && (
          <p className="course-detail-progress">{versionProgressLabel(enrolledCourse ? progress : null)}</p>
        )}
      </div>

      <div className="course-detail-cell">
        {detailFailure ? (
          <ErrorScreen
            compact
            {...detailFailure}
            code={detailFailure.status >= 400 ? detailFailure.status : null}
            actionLabel="Tentar de novo"
            onAction={onRetryDetail}
          />
        ) : description && <p className="course-detail-description">{description}</p>}
      </div>

      <div className="course-detail-cell">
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
      </div>

      <div className="course-detail-cell course-detail-cell--end">
        <CourseEntry course={course} enrolledCourse={enrolledCourse} {...entryProps} />
      </div>
    </section>
  )
}

/**
 * Busca os comentários das versões do pop-up, uma vez ao abrir e de novo depois de cada gravação. Quem
 * pode ler é decidido pela API: versão recusada (403 e demais 4xx sem nova tentativa possível) fica de
 * fora, sem aviso; a que não carregou por falha de servidor ou de rede vira `failure`.
 * @param {string | undefined} API_URL endereço base da API; sem ele nada é buscado
 * @param {object[]} courses cursos do pop-up
 * @returns {{comments: ReturnType<typeof mergeCourseComments> | null,
 *   failure: ReturnType<typeof describeFailure> | null, reload: () => void,
 *   send: (path: string, method: string, body?: object) => Promise<string>}}
 *   `comments` é `null` enquanto carrega; `reload` busca de novo; `send` grava, relê a lista e resolve
 *   com "" ou com o erro
 */
function useCourseComments(API_URL, courses) {
  const [result, setResult] = useState({ comments: null, failure: null })
  const [version, setVersion] = useState(0)
  // Texto, e não a lista, para o efeito não rodar a cada renderização de quem chama.
  const codes = courses.map(course => course.course_code).join("\n")

  useEffect(() => {
    if (!API_URL) return undefined
    let cancelled = false
    async function load() {
      const responses = await Promise.all(codes.split("\n").map(async course_code => {
        let response
        let data = null
        let failure = null
        try {
          response = await fetch(`${API_URL}/courses/${encodeURIComponent(course_code)}/comments`)
          if (response.ok) {
            // JSON sem a lista fica de fora sem aviso; corpo que não é JSON cai no `catch`.
            const body = await response.json()
            if (Array.isArray(body?.comments)) data = body
          } else failure = await describeResponse(response)
        } catch (error) {
          failure = describeFailure({ status: response?.status, error })
        }
        return { course_code, data, failure }
      }))
      if (cancelled) return
      setResult({
        comments: mergeCourseComments(responses),
        failure: responses.find(item => item.failure?.retryable)?.failure ?? null
      })
    }
    load()
    return () => { cancelled = true }
  }, [API_URL, codes, version])

  async function send(path, method, body) {
    let failure = ""
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data) {
        failure = describeFailure({ status: response.status, data, retryAfter: response.headers.get("Retry-After") }).message
      } else if (data.success === false) failure = apiErrorMessage(data, "Não foi possível concluir a operação.")
    } catch (error) {
      failure = describeFailure({ error }).message
    }
    reload()
    return failure
  }

  function reload() {
    setVersion(current => current + 1)
  }

  return { ...result, reload, send }
}

/**
 * Guarda no balão a posição do canto inferior direito do cartão do pop-up (`--card-right` e
 * `--card-bottom`, em px da janela). Em tela larga o balão fica metade para fora do cartão, que corta
 * o que sai dele (tem rolagem própria); por isso o CSS o põe `fixed`, a partir destas medidas.
 * @param {import("react").RefObject<HTMLElement | null>} bubbleRef
 * @param {boolean} shown o balão está na tela
 */
function useCardCorner(bubbleRef, shown) {
  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    const card = bubble?.closest(".modal-card")
    if (!card || typeof ResizeObserver === "undefined") return undefined
    function place() {
      const box = card.getBoundingClientRect()
      bubble.style.setProperty("--card-right", `${box.right}px`)
      bubble.style.setProperty("--card-bottom", `${box.bottom}px`)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(card)
    // O cartão fica centrado: mudar a janela muda a posição dele sem mudar o tamanho.
    window.addEventListener("resize", place)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", place)
    }
  }, [bubbleRef, shown])
}

const BACK_LABEL = "Voltar aos detalhes do curso"

/** Seta de voltar, a mesma no balão e na frente do título da tela de comentários. */
function BackArrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

/**
 * Mostra o detalhe de um item da lista da trilha. Com as duas versões do par, o cartão fica largo e
 * elas aparecem lado a lado; com um curso só, uma coluna no mesmo padrão. Havendo comentários para quem
 * abriu (ou podendo ele escrever ou moderar), um balão no canto troca os detalhes pela tela de
 * comentários, sem a janela mudar de tamanho. Se os comentários não carregaram por falha de servidor ou
 * de rede, o balão aparece do mesmo jeito (com "!") e a tela deles mostra o erro com "Tentar de novo".
 * O cancelamento da inscrição é confirmado num segundo pop-up, por cima deste, que continua aberto.
 * @param {object} props
 * @param {string} [props.API_URL] endereço base da API, para os comentários; sem ele não há balão
 * @param {object[]} props.courses cursos do item (`groupCoursePairs`): um, ou as duas versões do par
 * @param {object[]} [props.enrolledCourses] cursos em que o aluno está matriculado
 * @param {Record<string, object>} [props.progressData] progresso por `course_code`
 * @param {string | null} [props.enrollingCode] curso com inscrição em andamento
 * @param {(course: object) => Promise<string>} props.onEnroll inscreve e recarrega a lista do aluno;
 *   resolve com "" ou com a mensagem de erro
 * @param {(course: object) => Promise<string>} [props.onUnenroll] cancela a inscrição e recarrega os
 *   dados do aluno; resolve com "" ou com a mensagem de erro. Sem ele não há etiqueta de cancelar
 * @param {(course: object) => void} props.onOpenCourse abre o player
 * @param {() => void} props.onClose
 * @param {ReturnType<typeof describeFailure> | null} [props.detailFailure] ver `CourseVersion`; usado
 *   pelo pop-up de um curso só
 * @param {() => void} [props.onRetryDetail] ver `CourseVersion`
 * @param {boolean} [props.isAdmin] curso na vitrine: o administrador vê o cadeado e entra
 */
function CourseDetailModal({
  API_URL,
  courses,
  enrolledCourses = [],
  progressData = {},
  enrollingCode = null,
  onEnroll,
  onUnenroll,
  onOpenCourse,
  onClose,
  detailFailure = null,
  onRetryDetail,
  isAdmin = false
}) {
  const titleId = useId()
  const bubbleRef = useRef(null)
  const [onComments, setOnComments] = useState(false)
  const { comments, failure, reload, send } = useCourseComments(API_URL, courses)
  const hasComments = showsCommentBubble(comments)
  // Há segunda tela: com comentários para mostrar ou com a falha que impediu de saber deles.
  const hasCommentsPage = hasComments || Boolean(failure)
  const showComments = hasCommentsPage && onComments
  useCardCorner(bubbleRef, hasCommentsPage)

  // Versão com a confirmação de cancelamento aberta; null = fechada.
  const [leaving, setLeaving] = useState(null)
  // Etiqueta que abriu a confirmação e a coluna dela, para devolver o foco quando ela fechar.
  const returnFocusRef = useRef(null)

  // Depois do `Modal` da confirmação, que só sabe devolver o foco a quem ainda está na tela.
  useEffect(() => {
    if (leaving || !returnFocusRef.current) return
    const { chip, column } = returnFocusRef.current
    returnFocusRef.current = null
    const target = chip.isConnected ? chip : column.querySelector(".course-detail-go")
    target?.focus()
  }, [leaving])

  function askUnenroll(course, chip) {
    returnFocusRef.current = { chip, column: chip.closest(".course-detail-version") }
    setLeaving(course)
  }

  const paired = courses.length > 1
  const title = courseDetailTitle(courses[0])
  const entryProps = course => ({
    course,
    enrolledCourse: enrolledCourses.find(enrolled => enrolled.course_code === course.course_code),
    enrolling: enrollingCode === course.course_code,
    onEnroll,
    onOpenCourse,
    isAdmin
  })

  function backToDetails() {
    setOnComments(false)
    // O título-botão some com a tela de comentários: o foco vai para o balão, que continua.
    bubbleRef.current?.focus()
  }

  const confirmation = leaving && (
    <CourseUnenrollConfirm
      courseName={[courseDetailTitle(leaving), pairRoleLabel(leaving.pair_role)].filter(Boolean).join(" · ")}
      onConfirm={() => onUnenroll(leaving)}
      onClose={() => setLeaving(null)}
    />
  )

  const detail = (
    <Modal
      labelledBy={titleId}
      onClose={onClose}
      wide={paired}
      header={
        // Os dois títulos ocupam a mesma célula, para a troca de tela não mudar a altura da janela.
        <div className="course-detail-heads">
          <h2 id={titleId} className="course-detail-title" inert={showComments}>{title}</h2>
          {hasCommentsPage && (
            <h2 className="course-detail-title" inert={!showComments}>
              {/* `disabled` além de `inert`: o Modal conta os botões não desabilitados ao prender o foco. */}
              <button type="button" className="course-detail-back" aria-label={BACK_LABEL} disabled={!showComments} onClick={backToDetails}>
                <BackArrow />
                {title}
              </button>
            </h2>
          )}
        </div>
      }
    >
      {/* As duas telas ocupam a mesma célula: a janela tem a altura da maior e não muda na troca. */}
      <div className="course-detail-pages">
        <div className="course-detail-page" inert={showComments}>
          <div className={paired ? "course-detail-versions" : "course-detail-versions course-detail-versions--single"}>
            {courses.map(course => (
              <CourseVersion
                key={course.course_code}
                progress={progressData[course.course_code]}
                detailFailure={detailFailure}
                onRetryDetail={onRetryDetail}
                onAskUnenroll={onUnenroll ? askUnenroll : undefined}
                {...entryProps(course)}
              />
            ))}
          </div>
        </div>

        {hasCommentsPage && (
          <div className="course-detail-page" inert={!showComments}>
            {failure && (
              <ErrorScreen
                compact
                {...failure}
                code={failure.status >= 400 ? failure.status : null}
                actionLabel="Tentar de novo"
                onAction={reload}
              />
            )}
            {hasComments && <CourseDetailComments courses={courses} comments={comments} send={send} />}
            <div className="course-detail-foot">
              {courses.map(course => (
                <div key={course.course_code}><CourseEntry {...entryProps(course)} /></div>
              ))}
            </div>
          </div>
        )}
      </div>

      {hasCommentsPage && (
        <button
          ref={bubbleRef}
          type="button"
          className={paired ? "course-detail-bubble course-detail-bubble--pair" : "course-detail-bubble"}
          aria-label={showComments ? BACK_LABEL : `Ver comentários do curso (${hasComments ? comments.comments.length : "não carregaram"})`}
          onClick={() => setOnComments(!showComments)}
        >
          {showComments ? <BackArrow /> : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 5h16v11H9l-5 4z" />
              </svg>
              <span className="course-detail-bubble-count" aria-hidden="true">{hasComments ? comments.comments.length : "!"}</span>
            </>
          )}
        </button>
      )}
    </Modal>
  )

  return (
    <>
      {detail}
      {confirmation}
    </>
  )
}

export default CourseDetailModal
