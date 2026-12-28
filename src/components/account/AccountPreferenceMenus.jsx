// Menus "Áreas" e "Perfis" da seção "Área e perfis preferidos" da aba "Conta" (só IAClube). Controlado:
// não guarda a escolha, não busca as opções e não grava nada; as regras entre os dois menus são as de
// utils/preferenceChoices.js.
import { MultiSelectMenu } from "../catalog/MultiSelectMenu"
import { choiceLabel, offeredProfiles, toggleArea, toggleProfile } from "../../utils/preferenceChoices"

/**
 * Desenha os dois menus de escolha múltipla. Marcar um perfil marca a área dele; desmarcar uma área
 * desmarca os perfis dela; com área marcada, o menu Perfis só lista os perfis das áreas marcadas.
 * @param {object} props
 * @param {{areas: Array<{name: string, summary?: string}>, profiles: Array<{name: string, area?: string | null, summary?: string}>}} props.options
 *   opções vindas de `GET /catalog/filters`
 * @param {{areas: string[], profiles: string[]}} props.value áreas e perfis marcados
 * @param {(next: {areas: string[], profiles: string[]}) => void} props.onChange
 */
export function AccountPreferenceMenus({ options, value, onChange }) {
  const areaItems = (options?.areas ?? []).map(area => ({ value: area.name, name: area.name, summary: area.summary }))
  const profileItems = offeredProfiles(value, options?.profiles).flatMap(({ area, profiles }) =>
    profiles.map((profile, index) => ({
      value: profile.name,
      name: profile.name,
      summary: profile.summary,
      group: index === 0 ? area ?? "Sem área" : undefined
    }))
  )

  return (
    <>
      <MultiSelectMenu
        label="Áreas"
        triggerLabel={choiceLabel(value.areas, "Áreas", "áreas")}
        title="Áreas preferidas"
        selected={value.areas}
        items={areaItems}
        emptyText="Nenhuma área disponível."
        onToggle={area => onChange(toggleArea(value, area, options))}
        // Uma área por vez, pela mesma regra do clique: cada uma leva junto os perfis dela.
        onClear={() => onChange(value.areas.reduce((choice, area) => toggleArea(choice, area, options), value))}
      />
      <MultiSelectMenu
        label="Perfis"
        triggerLabel={choiceLabel(value.profiles, "Perfis", "perfis")}
        title={value.areas.length > 0 ? "Perfis das áreas escolhidas" : "Perfis preferidos"}
        selected={value.profiles}
        items={profileItems}
        emptyText="Nenhum perfil disponível."
        onToggle={profile => onChange(toggleProfile(value, profile, options))}
        onClear={() => onChange({ areas: value.areas, profiles: [] })}
      />
    </>
  )
}
