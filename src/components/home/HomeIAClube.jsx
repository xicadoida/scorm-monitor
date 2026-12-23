import { CatalogCard } from '../catalog/CatalogCard'
import { CatalogGrid } from '../catalog/CatalogGrid'
import { HomeFeatured } from './HomeFeatured'
import { HomeNotice } from './HomeNotice'
import { HomeSideCard } from './HomeSideCard'
import { HomeSummary } from './HomeSummary'
import { buildCourseCard } from '../../utils/catalogCards'
import { estimateProgress, splitFeatured } from '../../utils/homeCourses'
import '../catalog/catalog.css'
import './Home.css'

/** Os três blocos do Resumo. Enquanto carrega mostra "—", para não afirmar um zero que ainda não se sabe. */
function summaryItems({ inProgress, completed, hours }, loading) {
  return [
    {
      value: loading ? "—" : inProgress,
      label: !loading && inProgress === 1 ? "Curso em andamento" : "Cursos em andamento"
    },
    { value: loading ? "—" : completed, label: !loading && completed === 1 ? "Concluído" : "Concluídos" },
    { value: loading ? "—" : hours, label: "Horas de estudo" }
  ]
}

/**
 * Conteúdo da aba Início da variante IAClube (sem evento): "Últimos acessos" (destaque e laterais),
 * "Outros cursos" e o Resumo. Não busca dados: recebe as listas já ordenadas e limitadas
 * (ver utils/homeCourses.js).
 * @param {object} props
 * @param {Array} props.latestCourses cursos inscritos, do acesso mais recente ao mais antigo, com
 *   `thumbnail_url` (ver `mergeCovers`)
 * @param {Array} props.otherCourses cursos do ambiente sem inscrição; vazio esconde a seção
 * @param {Record<string, object>} props.progressData progresso por `course_code`
 * @param {{inProgress: number, completed: number, hours: string}} props.summary ver `buildHomeSummary`
 * @param {boolean} props.loading true enquanto a lista de inscritos, o progresso ou a lista pública
 *   não chegaram
 * @param {boolean} [props.othersLoading] true durante uma nova tentativa da lista pública
 * @param {boolean} [props.othersError] true se a lista pública falhou e não há o que mostrar
 * @param {string | null} props.enrollingCode curso com inscrição em andamento
 * @param {(course: object) => void} props.onOpenCourse abre o curso
 * @param {(course: object) => void} props.onEnroll inscreve a pessoa no curso
 * @param {() => void} props.onRetryOthers busca a lista pública outra vez
 * @param {() => void} props.onSeeAllMine abre a lista "Meus Cursos"
 * @param {() => void} props.onSeeCourses abre a aba Cursos
 */
function HomeIAClube({
  latestCourses,
  otherCourses,
  progressData,
  summary,
  loading,
  othersLoading = false,
  othersError = false,
  enrollingCode,
  onOpenCourse,
  onEnroll,
  onRetryOthers,
  onSeeAllMine,
  onSeeCourses
}) {
  const { featured, side } = splitFeatured(latestCourses)
  const othersBusy = loading || othersLoading

  function cardProps(course) {
    return {
      title: course.title,
      imageUrl: course.thumbnail_url,
      percent: estimateProgress(progressData[course.course_code]),
      onAction: () => onOpenCourse(course)
    }
  }

  function renderLatest() {
    // Sem curso na lista ainda não se sabe quantos virão: vale o desenho padrão.
    if (loading) return <HomeNotice state="loading" count={featured ? side.length : undefined} />
    if (!featured) {
      return (
        <HomeNotice
          state="empty"
          message="Você ainda não acessou nenhum curso."
          actionLabel="Ver cursos disponíveis"
          onAction={onSeeCourses}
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
    if (othersBusy) {
      return <HomeNotice state="loading" variant="grid" count={otherCourses.length || undefined} />
    }
    if (othersError) return <HomeNotice state="error" onRetry={onRetryOthers} />
    return (
      <CatalogGrid label="Outros cursos">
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
            />
          )
        })}
      </CatalogGrid>
    )
  }

  return (
    <div>
      <section className="home-section" aria-labelledby="home-latest-title">
        <div className="home-section-head">
          <h2 id="home-latest-title" className="catalog-title">Últimos acessos</h2>
          <button type="button" className="home-link-button" onClick={onSeeAllMine}>
            Ver todos os meus cursos →
          </button>
        </div>
        {renderLatest()}
      </section>

      {(othersBusy || othersError || otherCourses.length > 0) && (
        <section className="home-section home-others" aria-labelledby="home-others-title">
          <div className="home-section-head">
            <h2 id="home-others-title" className="catalog-title">Outros cursos</h2>
            <button type="button" className="home-link-button" onClick={onSeeCourses}>
              Ver todos os cursos →
            </button>
          </div>
          {renderOthers()}
        </section>
      )}

      <section className="home-section" aria-label="Resumo" aria-busy={loading}>
        <HomeSummary items={summaryItems(summary, loading)} />
      </section>
    </div>
  )
}

export default HomeIAClube
