// Os campos novos vêm da API; respostas legadas conservam seu comportamento.
// Visibilidade no catálogo não revoga o acesso de uma matrícula existente.
export function canExecuteCourse(course) {
  if (!course || course.active === false) return false
  if (course.publication_state !== undefined && course.publication_state !== 'published') return false
  return course.executable === undefined || course.executable === true
}

export function isCatalogCourseVisible(course) {
  return Boolean(course && course.active !== false && course.catalog_visible !== false)
}
