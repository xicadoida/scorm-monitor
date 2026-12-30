// Busca de cursos em balões do modo admin: digitar sugere, escolher vira balão com `×`. Não guarda a
// escolha (quem usa guarda) nem decide quais cursos podem ser escolhidos.
import { useId, useRef, useState } from 'react'
import { searchCourses } from '../../utils/grantForm.js'

/**
 * Campo de buscar cursos pelo nome. Enter escolhe a primeira sugestão e Esc fecha a lista.
 * @param {object} props
 * @param {string} props.label rótulo do campo
 * @param {Array<{course_code: string, title: string}>} props.courses cursos que podem ser escolhidos
 * @param {string[]} props.selected códigos escolhidos, na ordem dos balões; o que não está em
 *   `courses` aparece pelo código
 * @param {(codes: string[]) => void} props.onChange recebe a lista nova
 * @param {boolean} [props.disabled]
 */
function CourseChips({ label, courses, selected, onChange, disabled = false }) {
  const id = useId()
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const found = searchCourses(courses, query, selected)
  const listed = open && !disabled && query.trim() !== ''
  const titleOf = code => courses.find(course => course.course_code === code)?.title || code

  // O foco volta ao campo antes de fechar: o `onFocus` dele reabriria a lista.
  function closeList() {
    input.current.focus()
    setOpen(false)
  }

  function pick(code) {
    onChange([...selected, code])
    setQuery('')
    closeList()
  }

  return (
    <div
      className="adm-field adm-pick"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !listed) return
        // Só a lista fecha; sem isso o Esc fecharia a janela em volta.
        event.stopPropagation()
        closeList()
      }}
    >
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        className="adm-input"
        autoComplete="off"
        placeholder="Buscar curso pelo nome"
        disabled={disabled}
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={event => { setQuery(event.target.value); setOpen(true) }}
        onKeyDown={event => {
          if (event.key !== 'Enter') return
          // Enter na busca não pode enviar o formulário em volta.
          event.preventDefault()
          if (listed && found.length > 0) pick(found[0].course_code)
        }}
      />
      {listed && (
        <ul className="adm-pick-list">
          {found.length === 0 && <li className="adm-pick-none">Nenhum curso encontrado.</li>}
          {found.map(course => (
            <li key={course.course_code}>
              <button
                type="button"
                className="adm-pick-item"
                // O clique não pode tirar o foco do campo antes de chegar à opção.
                onMouseDown={event => event.preventDefault()}
                onClick={() => pick(course.course_code)}
              >
                {course.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected.length === 0 ? <p className="adm-muted">Nenhum curso escolhido.</p> : (
        <div className="adm-course-chips">
          {selected.map(code => (
            <span key={code} className="adm-course-chip">
              {titleOf(code)}
              <button type="button" className="adm-unlink" aria-label={`Tirar ${titleOf(code)}`}
                onClick={() => { onChange(selected.filter(other => other !== code)); closeList() }}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default CourseChips
