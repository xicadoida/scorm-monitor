import { CatalogCard } from "../catalog/CatalogCard"
import { buildCourseCard } from "../../utils/catalogCards"
import { actionLabel } from "../../utils/journey"
import { ProgressRing } from "./ProgressRing"
import "./journey.css"

/**
 * Cartão de curso da jornada: o `CatalogCard` (N2) com o anel no canto da capa e sem etiqueta alguma.
 * Só apresenta: não busca nem navega. É um item de lista (`role="listitem"`, como no catálogo).
 * @param {object} props
 * @param {{title?: string, thumbnail_url?: string | null, progress?: number, status?: string}}
 *   props.course item de `courses` em `GET /students/{código}/journey`; o botão segue o `status` e o
 *   anel, o `progress`
 * @param {(course: object) => void} [props.onAction] clique do botão (Iniciar, Continuar ou Revisar)
 * @param {boolean} [props.canEnter] administrador: entra mesmo em curso de acesso restrito
 * @param {(course: object) => void} [props.onOpenDetail] clique no resto do cartão: abre os detalhes
 */
export function JourneyCourseCard({ course, onAction, canEnter = false, onOpenDetail }) {
  const { title, imageUrl, restricted } = buildCourseCard(course)

  return (
    <div className="journey-card">
      <CatalogCard
        title={title}
        imageUrl={imageUrl}
        restricted={restricted}
        canEnter={canEnter}
        actionLabel={actionLabel(course)}
        onAction={() => onAction?.(course)}
        onOpenDetail={onOpenDetail && (() => onOpenDetail(course))}
        // O anel vai no `footer`, para ficar dentro do item da lista; o CSS o leva ao canto da capa.
        footer={<div className="journey-card-ring"><ProgressRing value={course.progress} /></div>}
      />
    </div>
  )
}
