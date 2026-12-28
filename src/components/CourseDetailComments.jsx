// Tela de comentários dentro do pop-up do curso: lista, menu Filtrar, escrita do professor e moderação
// do administrador. Não busca dados: recebe a lista já junta (`mergeCourseComments`) e a função que
// grava. As telas do painel e do Acompanhamento usam `CourseComments`, não este componente.
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  ABOUT_LABELS,
  COMMENT_MAX_LENGTH,
  EMPTY_COMMENT_FILTERS,
  NEW_COMMENT,
  VISIBILITY_LABELS,
  audienceOptions,
  commentAuthors,
  countFilterOption,
  filterComments,
  formatCommentDate,
  writeAboutOptions
} from "../utils/comments"
import "./CourseDetailComments.css"

// A janela cresce até este número de comentários; daí em diante a lista rola.
const VISIBLE_COMMENTS = 3

const NOTES = {
  reader: "Recados dos professores para quem está neste curso.",
  writer: "Você vê os seus comentários e os públicos. Só você altera os seus.",
  moderator: "Você vê todos, inclusive os só para administradores, e pode ocultar qualquer um."
}

const ALL = { value: "", label: "Todos" }

/** Botão "Filtrar" com o painel dos três critérios (Quem vê, Sobre, Autor), contagem por opção e "Limpar filtros". */
function CommentFilterMenu({ comments, filters, onChange, canModerate }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const panel = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    // O cartão do pop-up rola: o painel pode abrir abaixo da borda visível.
    panel.current.scrollIntoView({ block: "nearest" })
    // O painel fica por cima da lista: clicar fora dele o fecha.
    const closeOutside = event => { if (!root.current.contains(event.target)) setOpen(false) }
    document.addEventListener("mousedown", closeOutside)
    return () => document.removeEventListener("mousedown", closeOutside)
  }, [open])

  const active = Object.values(filters).filter(Boolean).length
  const sections = [
    { field: "audience", title: "Quem vê", options: [ALL, ...audienceOptions(canModerate)] },
    { field: "about", title: "Sobre", options: [ALL, ...Object.entries(ABOUT_LABELS).map(([value, label]) => ({ value, label }))] },
    { field: "author", title: "Autor", options: [ALL, ...commentAuthors(comments).map(name => ({ value: name, label: name }))] }
  ]

  return (
    <div ref={root} className="course-comments-filter">
      <button
        type="button"
        className={active ? "course-comments-filter-trigger is-active" : "course-comments-filter-trigger"}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        {active ? `Filtros · ${active}` : "Filtrar"}
      </button>
      {open && (
        <div ref={panel} className="course-comments-filter-panel" role="group" aria-label="Filtrar comentários">
          {sections.map(section => (
            <div key={section.field} className="course-comments-filter-section" role="radiogroup" aria-label={section.title}>
              <p className="course-comments-filter-title" aria-hidden="true">{section.title}</p>
              {section.options.map(option => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={filters[section.field] === option.value}
                  className="course-comments-filter-option"
                  onClick={() => onChange({ ...filters, [section.field]: option.value })}
                >
                  <span>{option.label}</span>
                  <span className="course-comments-filter-count">{countFilterOption(comments, filters, section.field, option.value)}</span>
                </button>
              ))}
            </div>
          ))}
          <button
            type="button"
            className="course-comments-link"
            disabled={!active}
            onClick={() => { onChange(EMPTY_COMMENT_FILTERS); setOpen(false) }}
          >
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Campos de um comentário, para publicar e para editar. Sem `aboutOptions` o assunto não aparece
 * (na edição ele fica como está: o comentário não muda de curso).
 */
function CommentForm({ title, value, onChange, onSubmit, onCancel, busy, submitLabel, aboutOptions }) {
  const set = field => event => onChange({ ...value, [field]: event.target.value })

  return (
    <form className="course-comments-form" aria-label={title} onSubmit={event => { event.preventDefault(); onSubmit() }}>
      <label className="course-comments-field">Comentário
        <textarea required rows={3} maxLength={COMMENT_MAX_LENGTH} placeholder="Escreva sobre o curso..." value={value.body} onChange={set("body")} />
      </label>
      {aboutOptions && (
        <label className="course-comments-field">Sobre
          <select value={value.about} onChange={set("about")}>
            {aboutOptions.map(option => <option key={option.about} value={option.about}>{ABOUT_LABELS[option.about]}</option>)}
          </select>
        </label>
      )}
      <fieldset className="course-comments-radios">
        <legend>Quem vê</legend>
        {Object.entries(VISIBILITY_LABELS).map(([key, label]) => (
          <label key={key}>
            <input type="radio" value={key} checked={value.visibility === key} onChange={set("visibility")} />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="course-comments-actions">
        <button type="button" className="course-comments-mini" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="course-comments-mini course-comments-mini--main" disabled={busy || !value.body.trim()}>{submitLabel}</button>
      </div>
    </form>
  )
}

/**
 * Mostra os comentários do curso do pop-up e as ações que a API liberou para quem está logado: quem
 * só lê vê a lista; quem escreve ganha o menu Filtrar, "Novo comentário" e editar ou apagar os seus;
 * quem modera ganha o menu e ocultar ou reexibir.
 * @param {object} props
 * @param {Array<{course_code: string, pair_role?: string | null}>} props.courses cursos do pop-up
 * @param {ReturnType<typeof import("../utils/comments").mergeCourseComments>} props.comments
 * @param {(path: string, method: string, body?: object) => Promise<string>} props.send grava na API e
 *   relê a lista; resolve com "" ou com a mensagem de erro
 */
function CourseDetailComments({ courses, comments: merged, send }) {
  const [filters, setFilters] = useState(EMPTY_COMMENT_FILTERS)
  // Rascunho do comentário novo; `null` com o formulário fechado.
  const [draft, setDraft] = useState(null)
  const [editing, setEditing] = useState(null)
  const [actionError, setActionError] = useState("")
  const [busy, setBusy] = useState(false)
  const scroller = useRef(null)

  // Altura máxima da lista: a dos primeiros comentários, medida, porque cada um tem a sua altura.
  useLayoutEffect(() => {
    const box = scroller.current
    const list = box.firstElementChild
    if (typeof ResizeObserver === "undefined") return undefined
    function fit() {
      const items = list.children
      box.style.maxHeight = items.length > VISIBLE_COMMENTS
        ? `${Math.ceil(items[VISIBLE_COMMENTS - 1].getBoundingClientRect().bottom - items[0].getBoundingClientRect().top)}px`
        : ""
    }
    fit()
    // Filtro, edição e largura da janela mudam a altura da lista.
    const observer = new ResizeObserver(fit)
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  async function run(path, method, body) {
    setBusy(true)
    const failure = await send(path, method, body)
    setActionError(failure)
    setBusy(false)
    return !failure
  }

  const canWrite = merged.writableCodes.length > 0
  const canModerate = merged.moderatedCodes.length > 0
  const aboutOptions = writeAboutOptions(courses, merged.writableCodes)
  const canFilter = canWrite || canModerate
  const visible = filterComments(merged.comments, filters)
  const filtering = Object.values(filters).some(Boolean)

  async function publish() {
    const { course_code } = aboutOptions.find(option => option.about === draft.about) ?? aboutOptions[0]
    if (await run(`/courses/${encodeURIComponent(course_code)}/comments`, "POST", draft)) setDraft(null)
  }

  async function saveEdit() {
    const { id, body, about, visibility } = editing
    if (await run(`/comments/${id}`, "PUT", { body, about, visibility })) setEditing(null)
  }

  async function remove(comment) {
    if (!window.confirm("Apagar este comentário para todos?")) return
    if (await run(`/comments/${comment.id}`, "DELETE") && editing?.id === comment.id) setEditing(null)
  }

  return (
    <section className="course-comments" aria-label="Comentários do curso">
      <div className="course-comments-head">
        <h3 className="course-comments-title">Comentários do curso</h3>
        {canFilter && <CommentFilterMenu comments={merged.comments} filters={filters} onChange={setFilters} canModerate={canModerate} />}
      </div>
      <p className="course-comments-note">
        {NOTES[canModerate ? "moderator" : canWrite ? "writer" : "reader"]}
        {filtering && ` Mostrando ${visible.length} de ${merged.comments.length}.`}
      </p>

      {actionError && <p className="course-comments-error" role="alert">{actionError}</p>}

      {visible.length === 0 && (
        <p className="course-comments-empty">
          {merged.comments.length === 0 ? "Ainda não há comentários neste curso." : (
            <>Nenhum comentário com esses filtros. <button type="button" className="course-comments-link" onClick={() => setFilters(EMPTY_COMMENT_FILTERS)}>Limpar filtros</button></>
          )}
        </p>
      )}

      {/* tabIndex: a lista que rola precisa ser alcançável pelo teclado. */}
      <div ref={scroller} className="course-comments-scroll" tabIndex={merged.comments.length > VISIBLE_COMMENTS ? 0 : undefined}>
        <ul className="course-comments-list">
          {visible.map(comment => {
            // O autor não altera comentário oculto (a API responde 404).
            const own = merged.writableCodes.includes(comment.course_code) && comment.is_mine && !comment.hidden
            const moderated = merged.moderatedCodes.includes(comment.course_code)
            const isEditing = own && editing?.id === comment.id
            return (
              <li key={comment.id} className={comment.hidden ? "course-comment is-hidden" : "course-comment"}>
                <div className="course-comment-meta">
                  <strong>{comment.author_name}</strong>
                  <span>{formatCommentDate(comment.created_at)}{comment.updated_at !== comment.created_at && " (editado)"}</span>
                  {comment.visibility && (
                    <span className={`course-comment-tag course-comment-tag--${comment.visibility}`}>
                      {comment.visibility === "public" ? "Público" : "Só administradores"}
                    </span>
                  )}
                  <span className="course-comment-tag">{ABOUT_LABELS[comment.about] || comment.about}</span>
                  {comment.hidden && <span className="course-comment-tag">Oculto</span>}
                </div>

                {isEditing ? (
                  <CommentForm title="Editar comentário" value={editing} onChange={setEditing} onSubmit={saveEdit} onCancel={() => setEditing(null)} busy={busy} submitLabel="Salvar" />
                ) : (
                  <p className="course-comment-body">{comment.body}</p>
                )}

                {!isEditing && (own || moderated) && (
                  <div className="course-comments-actions course-comments-actions--start">
                    {own && (
                      <>
                        <button type="button" className="course-comments-mini" disabled={busy} onClick={() => setEditing({ id: comment.id, body: comment.body, about: comment.about, visibility: comment.visibility })}>Editar</button>
                        <button type="button" className="course-comments-mini" disabled={busy} onClick={() => remove(comment)}>Apagar</button>
                      </>
                    )}
                    {moderated && (
                      <button type="button" className="course-comments-mini" disabled={busy} onClick={() => run(`/comments/${comment.id}/${comment.hidden ? "unhide" : "hide"}`, "POST")}>
                        {comment.hidden ? "Reexibir" : "Ocultar"}
                      </button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {canWrite && (draft ? (
        <CommentForm title="Novo comentário" value={draft} onChange={setDraft} onSubmit={publish} onCancel={() => setDraft(null)} busy={busy} submitLabel="Publicar comentário" aboutOptions={aboutOptions} />
      ) : (
        <div className="course-comments-actions course-comments-actions--start">
          <button type="button" className="course-comments-mini" onClick={() => setDraft(NEW_COMMENT)}>+ Novo comentário</button>
        </div>
      ))}
    </section>
  )
}

export default CourseDetailComments
