import { CatalogCard } from '../catalog/CatalogCard'
import { CatalogGrid } from '../catalog/CatalogGrid'
import { HomeFeatured } from './HomeFeatured'
import { HomeNotice } from './HomeNotice'
import { HomeSideCard } from './HomeSideCard'
import { HomeSummary } from './HomeSummary'
import { HomeTrackCard } from './HomeTrackCard'
import { buildCourseCard, isRestricted } from '../../utils/catalogCards'
import { estimateProgress, splitFeatured } from '../../utils/homeCourses'
import '../catalog/catalog.css'
import './Home.css'

const STUDY_TIME_NOTE = "Convertidas: carga horária dos cursos concluídos. Na plataforma: tempo com o curso aberto, contado a partir de agora."

/**
 * Os três blocos do Resumo; o de horas abre as duas medidas. Enquanto carrega mostra "—", para não
 * afirmar um zero que ainda não se sabe.
 */
function summaryItems({ inProgress, completed, convertedHours, platformTime }, loading) {
  const converted = loading ? "—" : convertedHours
  return [
    {
      value: loading ? "—" : inProgress,
      label: !loading && inProgress === 1 ? "Curso em andamento" : "Cursos em andamento"
    },
    { value: loading ? "—" : completed, label: !loading && completed === 1 ? "Concluído" : "Concluídos" },
    {
      value: converted,
      label: "Horas de estudo",
      details: [
        { label: "Convertidas", value: converted },
        { label: "Na plataforma", value: loading ? "—" : platformTime }
      ],
      note: STUDY_TIME_NOTE
    }
  ]
}

/**
 * Conteúdo da aba Início da variante IAClube (sem evento): "Últimos acessos" (destaque e laterais),
 * "Outros cursos" e o Resumo. Não busca dados: recebe as listas já ordenadas e limitadas
 * (ver utils/homeCourses.js). O destaque é sempre um curso; a última trilha, se houver, fica no
 * lugar lateral de baixo.
 * @param {object} props
 * @param {Array} props.latestCourses cursos inscritos, do acesso mais recente ao mais antigo e com
 *   os concluídos no fim; trazem `thumbnail_url` (ver `mergeCovers`)
 * @param {object | null} [props.lastTrack] ver `buildHomeTrack`; null = sem trilha
 * @param {Array} props.otherCourses cursos do ambiente sem inscrição; vazio esconde a seção
 * @param {Record<string, object | null>} props.progressData progresso por `course_code`; com `null`
 *   (não se sabe) o cartão fica sem barra
 * @param {{inProgress: number, completed: number, convertedHours: string, platformTime: string}} props.summary
 *   ver `buildHomeSummary`
 * @param {boolean} props.loading true enquanto a lista de inscritos, o progresso ou a lista pública
 *   não chegaram
 * @param {boolean} [props.othersLoading] true durante uma nova tentativa da lista pública
 * @param {object | null} [props.othersError] falha da lista pública (`describeFailure`) quando não há o
 *   que mostrar; null caso contrário
 * @param {string | null} props.enrollingCode curso com inscrição em andamento
 * @param {(course: object) => void} props.onOpenCourse abre o curso
 * @param {(course: object) => void} [props.onOpenCourseDetail] clique no cartão, fora do botão: abre o pop-up
 *   de detalhes
 * @param {(code: string) => void} props.onOpenTrack abre a tela da trilha
 * @param {(course: object) => void} props.onEnroll inscreve a pessoa no curso
 * @param {() => void} props.onRetryOthers busca a lista pública outra vez
 * @param {() => void} props.onSeeAllMine abre a aba Cursos da "Minha jornada"
 * @param {() => void} props.onSeeCourses abre a aba Cursos
 * @param {boolean} [props.emptyCatalog] true quando a lista pública chegou sem nenhum curso: o aviso
 *   de "nenhum curso" não oferece a aba Cursos
 * @param {boolean} [props.isAdmin] o administrador vê o cadeado, mas entra em curso e trilha restritos
 */
function HomeIAClube({
  latestCourses,
  lastTrack = null,
  otherCourses,
  progressData,
  summary,
  loading,
  othersLoading = false,
  othersError = null,
  enrollingCode,
  onOpenCourse,
  onOpenCourseDetail,
  onOpenTrack,
  onEnroll,
  onRetryOthers,
  onSeeAllMine,
  onSeeCourses,
  emptyCatalog = false,
  isAdmin = false
}) {
  const { featured, side } = splitFeatured(latestCourses, lastTrack)
  const sideCount = side.length + (lastTrack ? 1 : 0)
  const othersBusy = loading || othersLoading

  function cardProps(course) {
    const progress = progressData[course.course_code]
    return {
      title: course.title,
      imageUrl: course.thumbnail_url,
      percent: progress === null ? null : estimateProgress(progress),
      restricted: isRestricted(course),
      canEnter: isAdmin,
      onAction: () => onOpenCourse(course),
      onOpenDetail: onOpenCourseDetail && (() => onOpenCourseDetail(course))
    }
  }

  function renderLatest() {
    // Sem curso na lista ainda não se sabe quantos virão: vale o desenho padrão.
    if (loading) return <HomeNotice state="loading" count={featured ? sideCount : undefined} />
    const empty = !featured && (
      <HomeNotice
        state="empty"
        message="Você ainda não acessou nenhum curso."
        actionLabel={emptyCatalog ? null : "Ver cursos disponíveis"}
        onAction={onSeeCourses}
      />
    )
    if (!featured && !lastTrack) return empty
    return (
      <div className="home-highlight">
        {featured ? <HomeFeatured {...cardProps(featured)} /> : empty}
        {sideCount > 0 && (
          <div className="home-highlight-side">
            {side.map(course => <HomeSideCard key={course.course_code} {...cardProps(course)} />)}
            {lastTrack && <HomeTrackCard {...lastTrack} canEnter={isAdmin} onAction={() => onOpenTrack(lastTrack.code)} />}
          </div>
        )}
      </div>
    )
  }

  function renderOthers() {
    if (othersBusy) {
      return <HomeNotice state="loading" variant="grid" count={otherCourses.length || undefined} />
    }
    if (othersError) return <HomeNotice state="error" failure={othersError} onRetry={onRetryOthers} />
    return (
      <CatalogGrid label="Outros cursos">
        {otherCourses.map(course => {
          const { key, title, imageUrl, restricted } = buildCourseCard(course)
          const isEnrolling = enrollingCode === course.course_code
          return (
            <CatalogCard
              key={key}
              title={title}
              imageUrl={imageUrl}
              restricted={restricted}
              canEnter={isAdmin}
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
