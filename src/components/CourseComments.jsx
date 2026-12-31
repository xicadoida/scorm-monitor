// Comentários de um curso: lista, menu Filtrar, escrita do professor e moderação do administrador.
// O que aparece segue `can_write` e `can_moderate` da API; sem os dois, é só a lista.
import { useEffect, useRef, useState } from 'react'
import ErrorScreen from './ErrorScreen'
import {
  ABOUT_LABELS,
  COMMENT_MAX_LENGTH,
  EMPTY_COMMENT_FILTERS,
  NEW_COMMENT,
  VISIBILITY_LABELS,
  apiErrorMessage,
  audienceOptions,
  commentAuthors,
  filterComments,
  formatCommentDate
} from '../utils/comments'
import { describeFailure, describeResponse } from '../utils/serverErrors'

// Estilos no próprio elemento: o componente entra em telas com folhas de estilo diferentes.
const buttonStyle = {
  background: '#152A47', color: '#fff', border: '1px solid #152A47', borderRadius: '8px',
  padding: '8px 14px', fontWeight: 700, fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit'
}
const outlineStyle = { ...buttonStyle, background: '#fff', color: '#152A47', borderColor: '#cbd5e1' }
const dangerStyle = { ...buttonStyle, background: '#fff1f2', color: '#b91c1c', borderColor: '#fecdd3' }
const fieldStyle = {
  width: '100%', boxSizing: 'border-box', padding: '9px', borderRadius: '8px',
  border: '1px solid #cbd5e1', background: '#fff', color: '#1f2937', font: 'inherit', fontSize: '14px'
}
const labelStyle = { display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#475569' }
const badgeStyle = { padding: '2px 8px', borderRadius: '999px', background: '#eef1f6', color: '#475569', fontSize: '11px', fontWeight: 700 }
const rowStyle = { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }

/** Campos de um comentário (texto, assunto e quem vê), usados para publicar e para editar. */
function CommentForm({ value, onChange, onSubmit, onCancel, busy, submitLabel, bodyLabel }) {
  const set = field => event => onChange({ ...value, [field]: event.target.value })

  return (
    <form
      aria-label={bodyLabel}
      onSubmit={event => { event.preventDefault(); onSubmit() }}
      style={{ display: 'grid', gap: '8px' }}
    >
      <label style={labelStyle}>{bodyLabel}
        <textarea required rows={3} maxLength={COMMENT_MAX_LENGTH} value={value.body} onChange={set('body')} style={{ ...fieldStyle, resize: 'vertical' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
        <label style={labelStyle}>Sobre
          <select value={value.about} onChange={set('about')} style={fieldStyle}>
            {Object.entries(ABOUT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label style={labelStyle}>Quem vê
          <select value={value.visibility} onChange={set('visibility')} style={fieldStyle}>
            {Object.entries(VISIBILITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <div style={rowStyle}>
        <button type="submit" disabled={busy || !value.body.trim()} style={{ ...buttonStyle, opacity: busy || !value.body.trim() ? 0.55 : 1 }}>{submitLabel}</button>
        {onCancel && <button type="button" onClick={onCancel} style={outlineStyle}>Cancelar</button>}
      </div>
    </form>
  )
}

/** Botão "Filtrar" com o painel dos três critérios e "Limpar filtros". */
function CommentFilterMenu({ filters, onChange, authors, canModerate }) {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const trigger = useRef(null)
  // Dentro de uma janela com rolagem (detalhe do curso), o painel abre abaixo da borda visível.
  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [open])
  const active = Object.values(filters).filter(Boolean).length
  const set = field => event => onChange({ ...filters, [field]: event.target.value })

  return (
    <div
      style={{ position: 'relative', marginLeft: 'auto' }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !open) return
        // Só o menu fecha; sem isso o Esc fecharia também a janela do curso.
        event.stopPropagation()
        trigger.current.focus()
        setOpen(false)
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={outlineStyle}>
        {active ? `Filtrar (${active})` : 'Filtrar'}
      </button>
      {open && (
        <div
          ref={panel}
          role="group"
          aria-label="Filtrar comentários"
          style={{ position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 5, width: '220px', display: 'grid', gap: '10px', padding: '12px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '10px', boxShadow: '0 8px 20px rgba(0,0,0,.14)' }}
        >
          <label style={labelStyle}>Quem vê
            <select value={filters.audience} onChange={set('audience')} style={fieldStyle}>
              <option value="">Todos</option>
              {audienceOptions(canModerate).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Sobre
            <select value={filters.about} onChange={set('about')} style={fieldStyle}>
              <option value="">Qualquer assunto</option>
              {Object.entries(ABOUT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Autor
            <select value={filters.author} onChange={set('author')} style={fieldStyle}>
              <option value="">Todos os autores</option>
              {authors.map(author => <option key={author} value={author}>{author}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => { onChange(EMPTY_COMMENT_FILTERS); setOpen(false) }} style={outlineStyle}>Limpar filtros</button>
        </div>
      )}
    </div>
  )
}

/**
 * Lista os comentários do curso e oferece as ações que a API liberar para quem está logado.
 * Monte com `key={courseCode}`, para filtro e rascunho não passarem de um curso para outro.
 *
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {string} props.courseCode curso dos comentários
 */
function CourseComments({ API_URL, courseCode }) {
  const [result, setResult] = useState({ data: null, failure: null })
  const [version, setVersion] = useState(0)
  const [filters, setFilters] = useState(EMPTY_COMMENT_FILTERS)
  const [draft, setDraft] = useState(NEW_COMMENT)
  const [editing, setEditing] = useState(null)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      let response
      let next
      try {
        response = await fetch(`${API_URL}/courses/${encodeURIComponent(courseCode)}/comments`)
        if (response.ok) {
          const data = await response.json()
          next = Array.isArray(data?.comments)
            ? { data, failure: null }
            : { data: null, failure: describeFailure({ status: response.status }) }
        } else next = { data: null, failure: await describeResponse(response) }
      } catch (error) {
        next = { data: null, failure: describeFailure({ status: response?.status, error }) }
      }
      if (!cancelled) setResult(next)
    }
    load()
    return () => { cancelled = true }
  }, [API_URL, courseCode, version])

  // Escreve e relê a lista; devolve se deu certo.
  async function send(path, method, body) {
    setBusy(true)
    setActionError('')
    let failure = ''
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data) {
        failure = describeFailure({ status: response.status, data, retryAfter: response.headers.get('Retry-After') }).message
      } else if (data.success === false) failure = apiErrorMessage(data, 'Não foi possível concluir a operação.')
    } catch (error) {
      failure = describeFailure({ error }).message
    }
    setActionError(failure)
    setBusy(false)
    setVersion(current => current + 1)
    return !failure
  }

  async function publish() {
    if (await send(`/courses/${encodeURIComponent(courseCode)}/comments`, 'POST', draft)) setDraft(NEW_COMMENT)
  }

  async function saveEdit() {
    const { id, body, about, visibility } = editing
    if (await send(`/comments/${id}`, 'PUT', { body, about, visibility })) setEditing(null)
  }

  async function remove(comment) {
    if (!window.confirm('Apagar este comentário para todos?')) return
    if (await send(`/comments/${comment.id}`, 'DELETE') && editing?.id === comment.id) setEditing(null)
  }

  const { data, failure } = result
  const comments = data?.comments || []
  const visible = filterComments(comments, filters)
  const canFilter = Boolean(data && (data.can_write || data.can_moderate))

  return (
    <section className="course-comments" aria-label="Comentários do curso" style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
      <div style={rowStyle}>
        <h3 style={{ margin: 0, fontSize: '16px', color: '#1e293b' }}>Comentários</h3>
        {canFilter && <CommentFilterMenu filters={filters} onChange={setFilters} authors={commentAuthors(comments)} canModerate={data.can_moderate} />}
      </div>

      {failure && (
        <ErrorScreen
          compact
          {...failure}
          code={failure.status >= 400 ? failure.status : null}
          actionLabel="Tentar de novo"
          onAction={() => setVersion(current => current + 1)}
        />
      )}
      {actionError && <p role="alert" style={{ margin: 0, color: '#b91c1c' }}>{actionError}</p>}
      {!data && !failure && <p style={{ margin: 0, color: '#64748b' }}>Carregando comentários...</p>}

      {data?.can_write && (
        <CommentForm value={draft} onChange={setDraft} onSubmit={publish} busy={busy} submitLabel="Publicar" bodyLabel="Novo comentário" />
      )}

      {data && comments.length === 0 && <p style={{ margin: 0, color: '#64748b' }}>Nenhum comentário neste curso.</p>}
      {comments.length > 0 && visible.length === 0 && (
        <div style={rowStyle}>
          <span style={{ color: '#64748b' }}>Nenhum comentário com esses filtros.</span>
          <button type="button" onClick={() => setFilters(EMPTY_COMMENT_FILTERS)} style={outlineStyle}>Limpar filtros</button>
        </div>
      )}

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '10px' }}>
        {visible.map(comment => {
          // O autor não altera comentário oculto (a API responde 404).
          const own = data.can_write && comment.is_mine && !comment.hidden
          return (
            <li key={comment.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', background: comment.hidden ? '#f1f5f9' : '#fff' }}>
              <div style={rowStyle}>
                <strong style={{ fontSize: '14px', color: '#152A47' }}>{comment.author_name}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {formatCommentDate(comment.created_at)}{comment.updated_at !== comment.created_at && ' (editado)'}
                </span>
                <span style={badgeStyle}>{ABOUT_LABELS[comment.about] || comment.about}</span>
                {comment.visibility && <span style={badgeStyle}>{comment.visibility === 'public' ? 'Público' : 'Só administradores'}</span>}
                {comment.hidden && <span style={{ ...badgeStyle, background: '#fef3c7', color: '#92400e' }}>Oculto</span>}
              </div>

              {editing?.id === comment.id && own ? (
                <div style={{ marginTop: '10px' }}>
                  <CommentForm value={editing} onChange={setEditing} onSubmit={saveEdit} onCancel={() => setEditing(null)} busy={busy} submitLabel="Salvar" bodyLabel="Texto do comentário" />
                </div>
              ) : (
                <p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: '#1f2937', fontSize: '14px' }}>{comment.body}</p>
              )}

              {(data.can_moderate || (own && editing?.id !== comment.id)) && (
                <div style={{ ...rowStyle, marginTop: '10px' }}>
                  {own && editing?.id !== comment.id && <>
                    <button type="button" disabled={busy} style={outlineStyle} onClick={() => setEditing({ id: comment.id, body: comment.body, about: comment.about, visibility: comment.visibility })}>Editar</button>
                    <button type="button" disabled={busy} style={dangerStyle} onClick={() => remove(comment)}>Apagar</button>
                  </>}
                  {data.can_moderate && (
                    <button type="button" disabled={busy} style={outlineStyle} onClick={() => send(`/comments/${comment.id}/${comment.hidden ? 'unhide' : 'hide'}`, 'POST')}>
                      {comment.hidden ? 'Reexibir' : 'Ocultar'}
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default CourseComments
