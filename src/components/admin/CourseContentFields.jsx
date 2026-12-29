// Capítulos e trilhas das janelas de curso. Não chama a API nem decide permissão: quem usa guarda a
// escolha e grava.
import { useId, useState } from 'react'
import AdminBadge from './AdminBadge'
import AdminButton from './AdminButton'
import AdminPick from './AdminPick'

/**
 * Lista de capítulos: adicionar, renomear, ordenar e remover. O capítulo tem só nome e posição.
 * @param {object} props
 * @param {string[]} props.chapters títulos na ordem
 * @param {(chapters: string[]) => void} props.onChange
 */
export function ChapterFields({ chapters, onChange }) {
  const id = useId()
  const [name, setName] = useState('')

  function add() {
    if (!name.trim()) return
    onChange([...chapters, name.trim()])
    setName('')
  }

  function move(index, step) {
    const next = [...chapters]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    onChange(next)
  }

  return (
    <div className="adm-field">
      <label htmlFor={id}>Capítulos</label>
      <span className="adm-inline">
        <input id={id} className="adm-input" placeholder="Nome do capítulo" value={name}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            if (event.key !== 'Enter') return
            // Enter adiciona o capítulo; não envia o formulário em volta.
            event.preventDefault()
            add()
          }} />
        <AdminButton variant="secondary" disabled={!name.trim()} onClick={add}>Adicionar capítulo</AdminButton>
      </span>
      {chapters.length > 0 && (
        <ol className="adm-att" aria-label="Capítulos do curso">
          {chapters.map((title, index) => (
            <li key={index} className="adm-att-row adm-chapter-row">
              <span className="adm-muted" aria-hidden="true">{index + 1}.</span>
              <input className="adm-input" aria-label={`Nome do capítulo ${index + 1}`} value={title}
                onChange={event => onChange(chapters.map((item, at) => (at === index ? event.target.value : item)))} />
              <div className="adm-track-order">
                <button type="button" className="adm-unlink" aria-label={`Subir capítulo ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                <button type="button" className="adm-unlink" aria-label={`Descer capítulo ${index + 1}`} disabled={index === chapters.length - 1} onClick={() => move(index, 1)}>↓</button>
                <button type="button" className="adm-unlink" aria-label={`Remover capítulo ${index + 1}`}
                  onClick={() => onChange(chapters.filter((_, at) => at !== index))}>×</button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/**
 * Trilhas marcadas no curso, com busca para marcar outra e `×` para desmarcar.
 * @param {object} props
 * @param {Array<{code: string, name: string}>} props.options trilhas da plataforma
 * @param {string[]} props.chosen códigos marcados
 * @param {(chosen: string[]) => void} props.onChange
 */
export function CourseTrackFields({ options, chosen, onChange }) {
  const marked = options.filter(trail => chosen.includes(trail.code))
  return (
    <>
      <AdminPick
        label="Trilhas (um curso pode estar em várias)"
        placeholder="Pesquisar ou adicionar trilha"
        options={options.filter(trail => !chosen.includes(trail.code)).map(trail => ({ value: trail.code, label: `${trail.name} · ${trail.code}` }))}
        onPick={code => onChange([...chosen, code])}
      />
      {marked.length > 0 && (
        <div className="adm-badges adm-track-chips">
          {marked.map(trail => (
            <span key={trail.code} className="adm-linked">
              <AdminBadge>{trail.name}</AdminBadge>
              <button type="button" className="adm-unlink" aria-label={`Desmarcar trilha ${trail.name}`}
                onClick={() => onChange(chosen.filter(code => code !== trail.code))}>×</button>
            </span>
          ))}
        </div>
      )}
    </>
  )
}

/**
 * `Vincular`, na visão do administrador: põe o curso em mais uma trilha sem abrir a edição.
 * @param {object} props
 * @param {Array<{code: string, name: string}>} props.options trilhas em que o curso não está
 * @param {(code: string) => Promise<void>} props.onLink
 */
export function LinkTrackForm({ options, onLink }) {
  const [code, setCode] = useState('')
  const [saving, setSaving] = useState(false)

  async function send(event) {
    event.preventDefault()
    if (!code || saving) return
    setSaving(true)
    await onLink(code)
    setCode('')
    setSaving(false)
  }

  return (
    <form className="adm-inline adm-link-track" onSubmit={send}>
      <select className="adm-input" aria-label="Trilha para vincular" value={code} onChange={event => setCode(event.target.value)}>
        <option value="">Escolha a trilha</option>
        {options.map(trail => <option key={trail.code} value={trail.code}>{trail.name}</option>)}
      </select>
      <AdminButton variant="secondary" type="submit" disabled={!code || saving}>Vincular</AdminButton>
    </form>
  )
}
