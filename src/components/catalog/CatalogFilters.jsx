import { useEffect, useRef, useState } from "react"
import { EMPTY_CATALOG_FILTERS, chooseArea, chooseProfile, hasCatalogFilters } from "../../utils/catalogFilters"
import { choiceLabel, offeredProfiles } from "../../utils/preferenceChoices"
import "./catalog.css"

/** Ícone de funil dos menus. */
function FunnelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  )
}

/** Seta do menu (gira quando aberto). */
function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

/** Marca de opção escolhida. */
function CheckIcon() {
  return (
    <svg className="catalog-dd-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  )
}

/**
 * Um menu em pílula com painel de opções (lista) fechável por Escape e clique fora. Clicar numa opção
 * escolhe só ela; várias opções marcadas só chegam de fora (a preferência do aluno).
 * @param {object} props
 * @param {string} props.label texto do botão quando nada está escolhido ("Área"/"Perfil")
 * @param {string} props.title título do painel
 * @param {string[]} props.selected valores marcados (lista vazia = todos)
 * @param {string} props.selectedLabel texto do botão quando há algo marcado
 * @param {Array<{value: string, name: string, summary?: string, count?: number, initial?: string, dot?: boolean, group?: string}>} props.items
 *   opções na ordem; `group` (só na primeira de cada grupo) vira um cabeçalho antes dela; sem `count`
 *   a opção não mostra número
 * @param {(value: string) => void} props.onSelect
 */
function FilterMenu({ label, title, selected, selectedLabel, items, onSelect }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function handlePointer(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", handlePointer)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handlePointer)
      document.removeEventListener("keydown", handleKey)
    }
  }, [open])

  // Ao abrir, o foco vai para a opção escolhida (ou a primeira).
  useEffect(() => {
    if (!open || !panelRef.current) return
    const options = panelRef.current.querySelectorAll('[role="option"]')
    const target = panelRef.current.querySelector('[aria-selected="true"]') || options[0]
    target?.focus()
  }, [open])

  function choose(value) {
    setOpen(false)
    onSelect(value)
    triggerRef.current?.focus()
  }

  function handleOptionKey(event, value) {
    const options = [...panelRef.current.querySelectorAll('[role="option"]')]
    const index = options.indexOf(event.currentTarget)
    if (event.key === "ArrowDown") {
      event.preventDefault()
      options[Math.min(options.length - 1, index + 1)]?.focus()
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      options[Math.max(0, index - 1)]?.focus()
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      choose(value)
    }
  }

  const isOn = selected.length > 0
  const className = ["catalog-dd", isOn ? "on" : "", open ? "open" : ""].filter(Boolean).join(" ")

  return (
    <div className={className} ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className="catalog-dd-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <FunnelIcon />
        <span>{isOn ? selectedLabel : label}</span>
        <ChevronIcon />
      </button>

      {open && (
        <ul className="catalog-dd-panel" role="listbox" aria-label={label} ref={panelRef}>
          <li className="catalog-dd-title" role="presentation">{title}</li>
          {items.map(item => (
            <li key={`${item.group ?? ""}|${item.value}`} role="presentation" className="catalog-dd-entry">
              {item.group && <span className="catalog-dd-group">{item.group}</span>}
              <div
                role="option"
                tabIndex={-1}
                aria-selected={item.value ? selected.includes(item.value) : !isOn}
                className="catalog-dd-option"
                onClick={() => choose(item.value)}
                onKeyDown={event => handleOptionKey(event, item.value)}
              >
                {item.initial && <span className="catalog-dd-initial">{item.initial}</span>}
                {item.dot && <span className="catalog-dd-dot" />}
                <span className="catalog-dd-text">
                  <b>{item.name}</b>
                  {item.summary && <small>{item.summary}</small>}
                </span>
                {item.count !== undefined && <span className="catalog-dd-count">{item.count}</span>}
                <CheckIcon />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Filtros D4: menus "Área" e "Perfil" em pílula com funil, mais "Limpar filtros" quando há filtro.
 * Controlado: não guarda o filtro nem filtra cartões (use `applyCatalogFilters`). Vale para cursos, trilhas
 * e a escolha preferida da aba "Conta".
 * Os menus são de escolha única, mas o filtro pode chegar com várias áreas e perfis (a preferência do aluno):
 * o gatilho mostra então "N áreas" / "N perfis", e escolher uma opção troca aquele menu para ela só.
 * O menu Perfil lista os perfis das áreas marcadas (de todas, sem área marcada) e os já marcados de outra
 * área, agrupados por área quando há mais de uma; escolher uma área mantém só os perfis dela.
 * @param {object} props
 * @param {{areas: Array<{name: string, summary?: string}>, profiles: Array<{name: string, area?: string | null, summary?: string}>}} props.options
 *   opções vindas de `GET /catalog/filters` (o vínculo perfil-área não é inventado aqui)
 * @param {{areas: string[], profiles: string[]}} props.value filtro atual (listas vazias = sem filtro)
 * @param {(next: {areas: string[], profiles: string[]}) => void} props.onChange
 * @param {ReturnType<typeof import("../../utils/catalogFilters").countByOption>} [props.counts] contagens por
 *   opção; sem elas os menus não mostram números
 * @param {boolean} [props.clearable] `false` esconde o "Limpar filtros" (a tela tem o próprio botão)
 */
export function CatalogFilters({ options, value, onChange, counts, clearable = true }) {
  const areas = options?.areas ?? []
  const profiles = options?.profiles ?? []
  const countOf = (group, name) => (counts ? counts[group]?.[name] ?? 0 : undefined)

  const areaItems = [
    { value: "", name: "Todas as áreas", count: counts?.allAreas },
    ...areas.map(area => ({
      value: area.name,
      name: area.name,
      summary: area.summary,
      count: countOf("areas", area.name),
      initial: area.name.charAt(0).toUpperCase()
    }))
  ]

  // Os mesmos grupos do menu da Conta: perfil no filtro continua à vista, mesmo sem a área dele marcada.
  const groups = offeredProfiles(value, profiles)
  const onlyArea = value.areas.length === 1 && groups.every(group => group.area === value.areas[0]) ? value.areas[0] : ""
  const profileItems = [{ value: "", name: "Todos os perfis", count: counts?.allProfiles }]
  const toItem = (profile, group) => ({
    value: profile.name,
    name: profile.name,
    summary: profile.summary,
    count: countOf("profiles", profile.name),
    dot: true,
    group
  })
  groups.forEach(({ area, profiles: inArea }) => {
    inArea.forEach((profile, index) =>
      profileItems.push(toItem(profile, !onlyArea && index === 0 ? area ?? "Sem área" : undefined)))
  })

  return (
    <>
      <FilterMenu
        label="Área"
        title="Filtrar por área"
        selected={value.areas}
        selectedLabel={choiceLabel(value.areas, "Área", "áreas")}
        items={areaItems}
        onSelect={area => onChange(chooseArea(value, area, profiles))}
      />
      <FilterMenu
        label="Perfil"
        title={onlyArea ? `Filtrar por perfil · ${onlyArea}` : "Filtrar por perfil"}
        selected={value.profiles}
        selectedLabel={choiceLabel(value.profiles, "Perfil", "perfis")}
        items={profileItems}
        onSelect={profile => onChange(chooseProfile(value, profile, profiles))}
      />
      {clearable && hasCatalogFilters(value) && (
        <button type="button" className="catalog-dd-clear" onClick={() => onChange(EMPTY_CATALOG_FILTERS)}>
          Limpar filtros
        </button>
      )}
    </>
  )
}
