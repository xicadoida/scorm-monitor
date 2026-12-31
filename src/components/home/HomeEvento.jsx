// Aba Início da variante de evento no desenho H3: "Últimos acessos", "Outros {itens}" e Resumo.
// Só apresenta: as listas, os números e os estados chegam prontos do Dashboard.
import { CatalogCard } from '../catalog/CatalogCard'
import { CatalogGrid } from '../catalog/CatalogGrid'
import { HomeFeatured } from './HomeFeatured'
import { HomeNotice } from './HomeNotice'
import { HomeSideCard } from './HomeSideCard'
import { HomeSummary } from './HomeSummary'
import { buildCourseCard } from '../../utils/catalogCards'
import { splitFeatured } from '../../utils/homeCourses'
import { buildItemLabels, courseStatus, formatScore } from '../../utils/homeEvent'
import '../catalog/catalog.css'
import './Home.css'

/** Os três blocos do Resumo. Enquanto carrega mostra "—", para não afirmar um zero que ainda não se sabe. */
function summaryItems({ inProgress, completed, frequencia }, loading, { singular, plural }) {
  return [
    {
      value: loading ? "—" : inProgress,
      label: `${!loading && inProgress === 1 ? singular : plural} em andamento`
    },
    { value: loading ? "—" : completed, label: !loading && completed === 1 ? "Concluído" : "Concluídos" },
    { value: loading ? "—" : frequencia, label: "Frequência" }
  ]
}

/**
 * Conteúdo da aba Início da variante de evento. Não busca dados: recebe as listas já ordenadas e
 * limitadas (ver utils/homeCourses.js). Os rótulos saem do nome do item do evento.
 * @param {object} props
 * @param {Array} props.latestCourses módulos inscritos, do acesso mais recente ao mais antigo e com
 *   os concluídos no fim; trazem `thumbnail_url` (ver `mergeCovers`)
 * @param {Array} props.otherCourses módulos do evento sem inscrição; vazio esconde a seção
 * @param {Record<string, object | null>} props.progressData progresso por `course_code`; com `null`
 *   (não se sabe) o cartão fica sem status e sem nota
 * @param {{inProgress: number, completed: number, frequencia: string}} props.summary ver `buildEventSummary`
 * @param {boolean} props.loading true enquanto a lista de inscritos ou o progresso não chegaram
 * @param {boolean} [props.othersLoading] true enquanto a lista pública ou a de inscritos não chegaram,
 *   inclusive em nova tentativa
 * @param {object | null} [props.othersError] falha da lista pública (`describeFailure`) quando não há o
 *   que mostrar; null caso contrário
 * @param {boolean} props.showProgress false esconde status e nota (`show_progress` do evento)
 * @param {string | null} [props.itemName] `item_name` do evento (ex.: "Módulo")
 * @param {string | null} props.enrollingCode módulo com inscrição em andamento
 * @param {(course: object) => void} props.onOpenCourse abre o módulo
 * @param {(course: object) => void} [props.onOpenCourseDetail] clique no cartão, fora do botão: abre o pop-up
 *   de detalhes
 * @param {(course: object) => void} props.onEnroll inscreve a pessoa no módulo
 * @param {() => void} props.onRetryOthers busca a lista pública outra vez
 * @param {() => void} props.onSeeAll abre a aba "Todos os {itens}"
 * @param {boolean} [props.emptyCatalog] true quando o evento não tem nenhum módulo na lista pública: o
 *   aviso de "nenhum módulo" não oferece a aba "Todos os {itens}"
 */
function HomeEvento({
  latestCourses,
  otherCourses,
  progressData,
  summary,
  loading,
  othersLoading = false,
  othersError = null,
  showProgress,
  itemName,
  enrollingCode,
  onOpenCourse,
  onOpenCourseDetail,
  onEnroll,
  onRetryOthers,
  onSeeAll,
  emptyCatalog = false
}) {
  const labels = buildItemLabels(itemName)
  const { featured, side } = splitFeatured(latestCourses)
  const seeAllLabel = `Ver todos os ${labels.pluralLower}`
  const othersTitle = `Outros ${labels.pluralLower}`

  function cardProps(course) {
    const progress = progressData[course.course_code]
    const known = showProgress && progress !== null
    return {
      title: course.title,
      imageUrl: course.thumbnail_url,
      status: known ? courseStatus(progress) : null,
      score: known ? formatScore(progress) : null,
      isEvent: true,
      onAction: () => onOpenCourse(course),
      onOpenDetail: onOpenCourseDetail && (() => onOpenCourseDetail(course))
    }
  }

  function renderLatest() {
    // Sem módulo na lista ainda não se sabe quantos virão: vale o desenho padrão.
    if (loading) return <HomeNotice state="loading" count={featured ? side.length : undefined} />
    if (!featured) {
      return (
        <HomeNotice
          state="empty"
          isEvent
          message={`Você ainda não acessou nenhum ${labels.singularLower}.`}
          actionLabel={emptyCatalog ? null : seeAllLabel}
          onAction={onSeeAll}
        />
      )
    }
    return (
      <div className="home-highlight">
        <HomeFeatured {...cardProps(featured)} />
        {side.length > 0 && (
          <div className="home-highlight-side">
            {side.map(course => <HomeSideCard key={course.course_code} {...cardProps(course)} />)}
          </div>
        )}
      </div>
    )
  }

  function renderOthers() {
    if (othersLoading) {
      return <HomeNotice state="loading" variant="grid" count={otherCourses.length || undefined} />
    }
    if (othersError) return <HomeNotice state="error" failure={othersError} onRetry={onRetryOthers} />
    return (
      <CatalogGrid label={othersTitle}>
        {otherCourses.map(course => {
          const { key, title, imageUrl } = buildCourseCard(course)
          const isEnrolling = enrollingCode === course.course_code
          return (
            <CatalogCard
              key={key}
              title={title}
              imageUrl={imageUrl}
              actionLabel={isEnrolling ? "Inscrevendo..." : "Inscrever"}
              disabled={isEnrolling}
              onAction={() => onEnroll(course)}
              onOpenDetail={onOpenCourseDetail && (() => onOpenCourseDetail(course))}
            />
          )
        })}
      </CatalogGrid>
    )
  }

  function renderSectionHead(id, title) {
    return (
      <div className="home-section-head">
        <h2 id={id} className="catalog-title">{title}</h2>
        <button type="button" className="home-link-button" onClick={onSeeAll}>
          {seeAllLabel} →
        </button>
      </div>
    )
  }

  return (
    <div className="home-event">
      <section className="home-section" aria-labelledby="home-latest-title">
        {renderSectionHead("home-latest-title", "Últimos acessos")}
        {renderLatest()}
      </section>

      {(othersLoading || othersError || otherCourses.length > 0) && (
        <section className="home-section home-others" aria-labelledby="home-others-title">
          {renderSectionHead("home-others-title", othersTitle)}
          {renderOthers()}
        </section>
      )}

      <section className="home-section" aria-label="Resumo" aria-busy={loading}>
        <HomeSummary items={summaryItems(summary, loading, labels)} />
      </section>
    </div>
  )
}

export default HomeEvento
