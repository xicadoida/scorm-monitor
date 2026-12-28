import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CatalogGrid } from '/src/components/catalog/CatalogGrid.jsx'
import { CatalogSearch } from '/src/components/catalog/CatalogSearch.jsx'
import { JourneyCourseCard } from '/src/components/journey/JourneyCourseCard.jsx'
import { JourneyPanel } from '/src/components/journey/JourneyPanel.jsx'
import { JourneyTabs } from '/src/components/journey/JourneyTabs.jsx'
import { JourneyTrackCard } from '/src/components/journey/JourneyTrackCard.jsx'
import { StatusFilter } from '/src/components/journey/StatusFilter.jsx'
import { buildSummary, countByStatus, tabCounts } from '/src/utils/journey.js'
import '/src/styles/lmsFont.css'

// Dados fictícios; a fixture não faz requisição alguma.
const courses = [
  { course_code: 'C1', title: 'Perplexity - Essentials', progress: 0 },
  { course_code: 'C2', title: 'Deep Research - Hands On para pesquisadores', progress: 50, last_access_at: '2026-12-20T10:00:00Z' },
  { course_code: 'C3', title: 'Checagem de Fontes e Citações', progress: 100 },
]
const track = (code, name, total, done) => ({
  code, name, courses_count: total, progress: Math.round((100 * done) / total),
  courses: Array.from({ length: total }, (_, i) => ({ course_code: `${code}-${i}`, progress: i < done ? 100 : 0 })),
})
const tracks = [track('T1', 'Primeiros passos em IA', 4, 2), track('T2', 'Pesquisa com IA', 12, 0), track('T3', 'IA para gestores', 6, 6), track('T4', 'IA no dia a dia', 2, 1)]

window.actions = []

// `?caminho` mostra só trilhas de 1 a 24 cursos, para medir o caminho de pontos em todos os tamanhos,
// e por último uma de 4 cursos em que o 2º e o 4º são o par Essentials e Hands On (3 unidades).
const onlyPaths = new URLSearchParams(window.location.search).has('caminho')
const pairTrack = { ...track('TP', 'Trilha com par', 4, 0), courses_count: 3 }
pairTrack.courses[1] = { ...pairTrack.courses[1], pair_key: 'ia', pair_role: 'essentials' }
pairTrack.courses[3] = { ...pairTrack.courses[3], pair_key: 'ia', pair_role: 'hands_on' }
const pathTracks = [...Array.from({ length: 24 }, (_, i) => track(`T${i + 1}`, `Trilha com ${i + 1}`, i + 1, 0)), pairTrack]

export function Fixture() {
  const [tab, setTab] = useState('tudo')
  const [status, setStatus] = useState('todas')
  const [query, setQuery] = useState('')

  if (onlyPaths) {
    return (
      <CatalogGrid label="Trilhas">
        {pathTracks.map(item => <JourneyTrackCard key={item.code} track={item} />)}
      </CatalogGrid>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 24, fontFamily: 'var(--lms-font)' }}>
      <JourneyPanel summary={buildSummary(courses, tracks, 12)} onContinue={item => window.actions.push(`continuar ${item.course_code ?? item.code}`)} />
      <JourneyTabs value={tab} counts={tabCounts(courses, tracks)} onChange={setTab} />
      <div className="catalog-tools">
        <StatusFilter value={status} counts={countByStatus([...courses, ...tracks])} onChange={setStatus} />
        <CatalogSearch value={query} onChange={setQuery} placeholder="Pesquise trilhas ou cursos" />
      </div>
      <CatalogGrid label="Jornada">
        {tracks.map(item => <JourneyTrackCard key={item.code} track={item} onOpen={opened => window.actions.push(`abrir ${opened.code}`)} />)}
        {courses.map(item => <JourneyCourseCard key={item.course_code} course={item} onAction={opened => window.actions.push(`curso ${opened.course_code}`)} />)}
      </CatalogGrid>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><Fixture /></StrictMode>)
