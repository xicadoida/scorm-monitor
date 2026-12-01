export function requiresEmailVerification(data) {
  if (data?.success) return false
  if (data?.requires_email_verification) return true
  // Compatibilidade com a API anterior, que enviava apenas esta mensagem.
  const message = String(data?.message || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return message.includes('confirme seu e-mail antes de entrar') ||
    message.includes('confirme seu email antes de entrar')
}

export function confirmedStudentEvents(student) {
  return student.events ?? (student.event ? [student.event] : [])
}

export function studentEventAssociations(student) {
  const events = [...confirmedStudentEvents(student), ...(student.event_invitations || [])]
  return [...new Map(events.map(event => [String(event.id), event])).values()]
}

export function hasConfirmedEvent(student, eventId) {
  return confirmedStudentEvents(student).some(event => String(event.id) === String(eventId))
}
