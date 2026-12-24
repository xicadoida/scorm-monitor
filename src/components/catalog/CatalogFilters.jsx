import { useEffect, useRef, useState } from "react"
import { chooseArea, chooseProfile, groupProfilesByArea } from "../../utils/catalogFilters"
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
 * Um menu em pílula com painel de opções (lista) fechável por Escape e clique fora.
 * @param {object} props
 * @param {string} props.label texto do botão quando nada está escolhido ("Área"/"Perfil")
 * @param {string} props.title título do painel
 * @param {string} props.selected valor escolhido ("" = todos)
 * @param {string} props.selectedLabel texto do botão quando há escolha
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

  const className = ["catalog-dd", selected ? "on" : "", open ? "open" : ""].filter(Boolean).join(" ")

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
        <span>{selected ? selectedLabel : label}</span>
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
                aria-selected={selected === item.value}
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
 * Sem área escolhida o menu Perfil lista os perfis agrupados por área; escolher um perfil marca a área dele;
 * trocar de área limpa o perfil que não pertence a ela.
 * @param {object} props
 * @param {{areas: Array<{name: string, summary?: string}>, profiles: Array<{name: string, area?: string | null, summary?: string}>}} props.options
 *   opções vindas de `GET /catalog/filters` (o vínculo perfil-área não é inventado aqui)
 * @param {{area: string, profile: string}} props.value filtro atual ("" = sem filtro)
 * @param {(next: {area: string, profile: string}) => void} props.onChange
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

  const visibleProfiles = value.area ? profiles.filter(profile => profile.area === value.area) : null
  const profileItems = [{ value: "", name: "Todos os perfis", count: counts?.allProfiles }]
  const toItem = (profile, group) => ({
    value: profile.name,
    name: profile.name,
    summary: profile.summary,
    count: countOf("profiles", profile.name),
    dot: true,
    group
  })
  if (visibleProfiles) {
    visibleProfiles.forEach(profile => profileItems.push(toItem(profile)))
  } else {
    groupProfilesByArea(profiles).forEach(({ area, profiles: inArea }) => {
      inArea.forEach((profile, index) => profileItems.push(toItem(profile, index === 0 ? area ?? "Sem área" : undefined)))
    })
  }

  return (
    <>
      <FilterMenu
        label="Área"
        title="Filtrar por área"
        selected={value.area}
        selectedLabel={value.area}
        items={areaItems}
        onSelect={area => onChange(chooseArea(value, area, profiles))}
      />
      <FilterMenu
        label="Perfil"
        title={value.area ? `Filtrar por perfil · ${value.area}` : "Filtrar por perfil"}
        selected={value.profile}
        selectedLabel={value.profile}
        items={profileItems}
        onSelect={profile => onChange(chooseProfile(value, profile, profiles))}
      />
      {clearable && (value.area || value.profile) && (
        <button type="button" className="catalog-dd-clear" onClick={() => onChange({ area: "", profile: "" })}>
          Limpar filtros
        </button>
      )}
    </>
  )
}
