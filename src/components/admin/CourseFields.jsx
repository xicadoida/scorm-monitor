// Campos, pré-visualização e troca de arquivo das janelas de curso (`Novo curso` e `Editar curso`).
// Não chama a API nem decide permissão: quem usa guarda o formulário e envia.
import { useId, useRef } from 'react'
import AdminButton from './AdminButton'
import AdminCard from './AdminCard'

/**
 * Nome, ferramenta, evento, nota, carga horária e descrição, comuns às duas janelas.
 * @param {object} props
 * @param {object} props.form `title`, `tool`, `event_id`, `passing_score`, `duration_hours`,
 *   `short_description` e, com catálogo de ferramentas, `tool_code` (ver `initialToolChoice`)
 * @param {(patch: object) => void} props.onChange
 * @param {object[]} props.events eventos que o curso pode receber
 * @param {string} [props.publicLabel] opção sem evento; sem ela, a opção não aparece
 * @param {string[]} props.tools ferramentas já usadas, para sugerir quando o catálogo está vazio
 * @param {?Array<{code: string, name: string}>} props.toolOptions catálogo de ferramentas; com ele o
 *   campo vira lista, e sem `tool_code` no formulário ele não aparece
 * @param {string} [props.keepLabel] texto da opção de manter o que o curso já tem
 * @param {boolean} [props.hideTool] quem usa mostra as ferramentas de outro jeito
 * @param {boolean} [props.autoFocus] foco no nome
 */
export function CourseFields({ form, onChange, events, publicLabel, tools, toolOptions, keepLabel, hideTool = false, autoFocus = false }) {
  const listId = useId()
  const suggestions = [...new Set(tools.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }))
  const field = key => event => onChange({ [key]: event.target.value })

  return (
    <>
      <label className="adm-field">Nome do curso *
        <input className="adm-input" autoFocus={autoFocus} value={form.title} onChange={field('title')} />
      </label>
      {hideTool ? null : !toolOptions?.length ? (
        <label className="adm-field">Ferramenta de IA
          <input className="adm-input" list={listId} placeholder="Ex.: ChatGPT, Canva, Gemini" value={form.tool} onChange={field('tool')} />
          <datalist id={listId}>{suggestions.map(tool => <option key={tool} value={tool} />)}</datalist>
        </label>
      ) : form.tool_code !== undefined && (
        <label className="adm-field">Ferramenta de IA
          {/* Um espaço nunca é código de ferramenta: é a opção de não mexer. */}
          <select className="adm-input" value={form.tool_code ?? ' '} onChange={event => {
            const code = event.target.value
            onChange(code === ' '
              ? { tool_code: null }
              : { tool_code: code, tool: toolOptions.find(option => option.code === code)?.name ?? '' })
          }}>
            {keepLabel && <option value=" ">{keepLabel}</option>}
            <option value="">Sem ferramenta</option>
            {toolOptions.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
          </select>
        </label>
      )}
      <label className="adm-field">Evento
        <select className="adm-input" value={form.event_id} onChange={field('event_id')}>
          {publicLabel && <option value="">{publicLabel}</option>}
          {events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
        </select>
      </label>
      <div className="adm-pair">
        <label className="adm-field">Nota mínima *
          <input className="adm-input" type="number" min="0" max="100" placeholder="80" value={form.passing_score} onChange={field('passing_score')} />
        </label>
        <label className="adm-field">Carga horária (em horas)
          <input className="adm-input" type="number" min="1" step="1" placeholder="Ex.: 4" value={form.duration_hours} onChange={field('duration_hours')} />
        </label>
      </div>
      <label className="adm-field">Descrição do curso
        <textarea className="adm-input adm-course-desc" rows="3" value={form.short_description} onChange={field('short_description')} />
      </label>
    </>
  )
}

/** Faixa colorida do cartão de curso: ferramenta e carga horária, quando há. */
export function CourseCover({ tool, hours }) {
  return (
    <span className="adm-cover">
      {tool ? <span className="adm-cover-badge">{tool}</span> : null}
      {hours ? <span className="adm-cover-count">{hours} h</span> : null}
    </span>
  )
}

/** Capítulos numerados, só para ler. */
export function ChapterList({ titles }) {
  return (
    <ol className="adm-att" aria-label="Capítulos">
      {titles.map((title, index) => <li key={index} className="adm-att-row">{index + 1}. {title}</li>)}
    </ol>
  )
}

/**
 * Uma barra por capítulo: a parte dos alunos que abriram o curso e o concluíram.
 *
 * @param {object} props
 * @param {Array<{percent: ?number, drop: boolean}>|null|undefined} props.bars `retention` de
 *   `GET /courses/{code}/panel`; ausente, mostra "Sem dado"
 */
export function RetentionChart({ bars }) {
  if (!bars?.length) return <p className="adm-muted">Sem dado.</p>
  return (
    <ol className="adm-funnel" aria-label="Alunos que concluíram cada capítulo">
      {bars.map(({ percent, drop }, index) => {
        const value = percent === null ? 'sem dado' : `${percent}%`
        const label = `Capítulo ${index + 1}: ${value}${drop ? ', queda' : ''}`
        return (
          <li key={index} className={`adm-funnel-item${drop ? ' adm-funnel-item--drop' : ''}`} aria-label={label} title={label}>
            <span>{percent === null ? '—' : value}</span>
            <span className="adm-funnel-bar" style={{ '--adm-funnel-percent': percent ?? 0 }}>{index + 1}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Como o curso fica com o que está no formulário. */
export function CoursePreview({ form }) {
  return (
    <section className="adm-preview" aria-label="Pré-visualização">
      <b>Pré-visualização</b>
      <AdminCard>
        <CourseCover tool={form.tool.trim()} hours={form.duration_hours} />
        <h3 className="adm-preview-title">{form.title.trim() || 'Título do curso'}</h3>
        <p className="adm-muted">
          {form.duration_hours || 0} h · nota mínima {form.passing_score === '' ? '—' : form.passing_score}
        </p>
        {form.short_description.trim() && <p className="adm-muted">{form.short_description}</p>}
        {form.chapters?.length > 0 && <ChapterList titles={form.chapters} />}
      </AdminCard>
    </section>
  )
}

/**
 * Botão `Baixar SCORM`; enquanto `busy`, mostra `Baixando…` e não aceita clique.
 * Só monte para o administrador mestre.
 * @param {object} props
 * @param {boolean} [props.busy]
 * @param {() => void} props.onClick
 */
export function DownloadFileButton({ busy = false, onClick }) {
  return (
    <AdminButton variant="secondary" disabled={busy} onClick={onClick}>{busy ? 'Baixando…' : 'Baixar SCORM'}</AdminButton>
  )
}

/**
 * Botão `Trocar SCORM`: escolhe o .zip e entrega o arquivo; a confirmação é de quem recebe.
 * Só monte para o administrador mestre.
 * @param {object} props
 * @param {(file: File) => void} props.onFile
 */
export function ReplaceFileButton({ onFile }) {
  const input = useRef(null)
  return (
    <>
      <AdminButton variant="secondary" onClick={() => input.current.click()}>Trocar SCORM</AdminButton>
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip"
        hidden
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
    </>
  )
}
