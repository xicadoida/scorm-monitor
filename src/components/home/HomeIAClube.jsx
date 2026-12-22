import './Home.css'
import { HomeCourseCard, HomeSkeletonCard } from './HomeCourseCard'
import { estimateProgress, formatHours } from '../../utils/homeCourses'
import { colors, coursePillButton, emptyStateText, sectionTitle } from '../../styles/theme'

const SKELETON_COUNT = 3

const sectionTitleStyle = {
  ...sectionTitle,
  fontSize: "24px",
  margin: 0,
  fontFamily: "var(--lms-font)"
}

const sectionHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  flexWrap: "wrap",
  gap: "8px 16px",
  marginBottom: "16px"
}

const linkButtonStyle = {
  background: "none",
  border: "none",
  padding: 0,
  cursor: "pointer",
  color: "var(--lms-navy, " + colors.navy + ")",
  fontFamily: "var(--lms-font)",
  fontSize: "14px",
  fontWeight: 600,
  textDecoration: "underline"
}

/**
 * Conteúdo da aba Início da variante IAClube (sem evento): "Últimos acessos" e "Outros cursos".
 * Não busca dados: recebe as listas já ordenadas e limitadas (ver utils/homeCourses.js).
 * @param {object} props
 * @param {Array} props.latestCourses cursos inscritos, do acesso mais recente ao mais antigo
 * @param {Array} props.otherCourses cursos do ambiente sem inscrição
 * @param {Record<string, object>} props.progressData progresso por `course_code`
 * @param {boolean} props.loading true enquanto o progresso ou a lista pública não chegaram
 * @param {string | null} props.enrollingCode curso com inscrição em andamento
 * @param {(course: object) => void} props.onOpenCourse abre o curso
 * @param {(course: object) => void} props.onEnroll inscreve a pessoa no curso
 * @param {() => void} props.onSeeAllMine abre a lista "Meus Cursos"
 * @param {() => void} props.onSeeCourses abre a aba Cursos
 */
function HomeIAClube({
  latestCourses,
  otherCourses,
  progressData,
  loading,
  enrollingCode,
  onOpenCourse,
  onEnroll,
  onSeeAllMine,
  onSeeCourses
}) {
  return (
    <div style={{ fontFamily: "var(--lms-font)" }}>
      <section aria-labelledby="home-latest-title">
        <div style={sectionHeaderStyle}>
          <h2 id="home-latest-title" style={sectionTitleStyle}>Últimos acessos</h2>
          <button type="button" className="home-link-button" style={linkButtonStyle} onClick={onSeeAllMine}>
            Ver todos os meus cursos →
          </button>
        </div>

        {loading ? (
          <div className="home-section-grid" aria-busy="true">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => <HomeSkeletonCard key={i} />)}
          </div>
        ) : latestCourses.length === 0 ? (
          <div style={{ marginBottom: "40px" }}>
            <p style={{ ...emptyStateText, margin: "0 0 16px 0" }}>Você ainda não acessou nenhum curso.</p>
            <button
              type="button"
              onClick={onSeeCourses}
              style={{ ...coursePillButton, fontFamily: "inherit", padding: "10px 22px", fontSize: "14px" }}
            >
              Ver cursos disponíveis
            </button>
          </div>
        ) : (
          <div className="home-section-grid">
            {latestCourses.map(course => {
              const progress = progressData[course.course_code]
              return (
                <HomeCourseCard
                  key={course.course_code}
                  title={course.title}
                  hours={formatHours(progress?.total_session_time)}
                  percent={estimateProgress(progress)}
                  actionLabel="Acessar"
                  onAction={() => onOpenCourse(course)}
                />
              )
            })}
          </div>
        )}
      </section>

      {(loading || otherCourses.length > 0) && (
        <section aria-labelledby="home-others-title">
          <div style={sectionHeaderStyle}>
            <h2 id="home-others-title" style={sectionTitleStyle}>Outros cursos</h2>
          </div>

          <div className="home-section-grid" aria-busy={loading}>
            {loading
              ? Array.from({ length: SKELETON_COUNT }, (_, i) => <HomeSkeletonCard key={i} />)
              : otherCourses.map(course => (
                <HomeCourseCard
                  key={course.course_code}
                  title={course.title}
                  hours={formatHours(null)}
                  actionLabel={enrollingCode === course.course_code ? "Inscrevendo..." : "Inscrever"}
                  disabled={enrollingCode === course.course_code}
                  onAction={() => onEnroll(course)}
                />
              ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default HomeIAClube
