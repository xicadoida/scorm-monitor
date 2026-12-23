import './Home.css'
import { HomeSkeletonCard } from './HomeCourseCard'
import { HomeEventCard } from './HomeEventCard'
import { formatHours } from '../../utils/homeCourses'
import { courseStatus, formatScore } from '../../utils/homeEvent'
import { colors, coursePillButton, emptyStateText } from '../../styles/theme'

const SKELETON_COUNT = 3

// No evento o título leva a cor primária (no IAClube é a secundária).
const sectionTitleStyle = {
  color: "var(--lms-navy, " + colors.navy + ")",
  fontSize: "24px",
  fontWeight: "bold",
  margin: "0 0 16px 0",
  fontFamily: "var(--lms-font)"
}

/**
 * Conteúdo da aba Início da variante de evento: só "Últimos acessos", sem "Outros".
 * Não busca dados: recebe a lista já ordenada e limitada (ver utils/homeCourses.js).
 * @param {object} props
 * @param {Array} props.latestCourses cursos inscritos, do acesso mais recente ao mais antigo
 * @param {Record<string, object>} props.progressData progresso por `course_code`
 * @param {boolean} props.loading true enquanto o progresso não chegou
 * @param {boolean} props.showProgress false esconde chip de status e nota (`show_progress` do evento)
 * @param {string} props.itemSingularLower nome do item em minúscula (ex.: "módulo")
 * @param {string} props.itemPlural nome do item no plural (ex.: "Módulos")
 * @param {(course: object) => void} props.onOpenCourse abre o curso
 * @param {() => void} props.onSeeAll abre a aba "Todos os {itens}"
 */
function HomeEvento({
  latestCourses,
  progressData,
  loading,
  showProgress,
  itemSingularLower,
  itemPlural,
  onOpenCourse,
  onSeeAll
}) {
  return (
    <div style={{ fontFamily: "var(--lms-font)" }}>
      <section aria-labelledby="home-latest-title">
        <h2 id="home-latest-title" style={sectionTitleStyle}>Últimos acessos</h2>

        {loading ? (
          <div className="home-section-grid" aria-busy="true">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => <HomeSkeletonCard key={i} />)}
          </div>
        ) : latestCourses.length === 0 ? (
          <div style={{ marginBottom: "40px" }}>
            <p style={{ ...emptyStateText, margin: "0 0 16px 0" }}>
              Você ainda não acessou nenhum {itemSingularLower}.
            </p>
            <button
              type="button"
              onClick={onSeeAll}
              // O nome do item vem do evento e pode ser longo: o rótulo quebra em vez de rolar a página.
              style={{ ...coursePillButton, fontFamily: "inherit", padding: "10px 22px", fontSize: "14px", whiteSpace: "normal", overflowWrap: "anywhere" }}
            >
              Ver todos os {itemPlural}
            </button>
          </div>
        ) : (
          <div className="home-section-grid">
            {latestCourses.map(course => {
              const progress = progressData[course.course_code]
              return (
                <HomeEventCard
                  key={course.course_code}
                  title={course.title}
                  hours={formatHours(progress?.total_session_time)}
                  status={showProgress ? courseStatus(progress) : null}
                  score={showProgress ? formatScore(progress) : null}
                  onAction={() => onOpenCourse(course)}
                />
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default HomeEvento
