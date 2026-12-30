// Aba Turmas e matrículas do painel: cartões das turmas, janela da turma e janela `Nova turma`. Não
// chama as rotas de escrita nem decide permissão: recebe as ações de AdminPage e o `access` de
// utils/roles.js. Não renomeia, apaga turma nem tira aluno dela (a API não tem essas rotas).
import { useCallback, useEffect, useState } from 'react'
import AdminButton from '../../components/admin/AdminButton'
import ClassWindow from '../../components/admin/ClassWindow'
import NewClassWindow from '../../components/admin/NewClassWindow'
import { adminRequest } from '../../components/admin/adminRequest.js'
import { describeFailure } from '../../utils/serverErrors.js'

/**
 * Códigos dos alunos de cada turma (`GET /classes/{id}/student-codes`), por id da turma. Turma ainda
 * sem resposta fica sem chave; leitura que falhou fica null, com o motivo no terceiro retorno.
 * `load(id)` relê uma turma.
 */
function useClassMembers(API_URL, classes) {
  const [members, setMembers] = useState({})

  const [failures, setFailures] = useState({})

  const load = useCallback(async classId => {
    const { data, failure } = await adminRequest(`${API_URL}/classes/${classId}/student-codes`)
    const codes = Array.isArray(data) ? data : null
    setMembers(current => ({ ...current, [classId]: codes }))
    setFailures(current => ({ ...current, [classId]: codes ? null : failure ?? describeFailure({ status: 200 }) }))
  }, [API_URL])

  useEffect(() => {
    classes.forEach(classGroup => load(classGroup.id))
  }, [classes, load])

  return [members, load, failures]
}

function countLabel(codes, known) {
  if (codes === undefined) return 'Carregando...'
  if (codes === null) return 'Alunos não carregados'
  // Conta excluída continua vinculada no banco; o cartão conta só quem a janela mostra.
  const count = codes.filter(code => known.has(code)).length
  return `${count} ${count === 1 ? 'aluno' : 'alunos'}`
}

/**
 * @param {object} props
 * @param {string} props.API_URL base da API
 * @param {ReturnType<import('../../utils/roles').panelAccess>} props.access
 * @param {Array<{id: number, name: string}>} props.classes resposta de GET /classes
 * @param {object[]} props.students contas da lista administrativa (sem e-mail para quem não vê dado pessoal)
 * @param {object[]} props.courses resposta de GET /courses
 * @param {object[]} props.events eventos ao alcance de escrita
 * @param {object} props.actions escritas de AdminPage; cada uma devolve true quando a API aceitou:
 *   `create(name, eventId)`, `addStudents(classId, studentCodes)`, `enroll(classId, courseCode)`
 */
function TurmasTab({ API_URL, access, classes, students, courses, events, actions }) {
  const [members, loadMembers, memberFailures] = useClassMembers(API_URL, classes)
  const [creating, setCreating] = useState(false)
  const [openId, setOpenId] = useState(null)
  const locked = access.readOnly
  const known = new Set(students.map(student => student.student_code))
  const openClass = classes.find(classGroup => classGroup.id === openId)

  function open(classId) {
    setOpenId(classId)
    // Relê a cada abertura: a turma pode ter mudado em outra sessão.
    loadMembers(classId)
  }

  async function addStudents(classId, codes) {
    const added = await actions.addStudents(classId, codes)
    if (added) await loadMembers(classId)
    return added
  }

  return (
    <>
      <div className="adm-chips">
        <AdminButton className="adm-chips-action" disabled={locked} onClick={() => setCreating(true)}>+ Nova turma</AdminButton>
      </div>

      {classes.length === 0 ? (
        <p className="adm-muted">Nenhuma turma nesta lista.</p>
      ) : (
        <div className="adm-courses">
          {classes.map(classGroup => (
            <button key={classGroup.id} type="button" className="adm-course adm-class" onClick={() => open(classGroup.id)}>
              <span className="adm-course-body">
                <strong>{classGroup.name}</strong>
                <span className="adm-course-foot">
                  <span className="adm-muted">{countLabel(members[classGroup.id], known)}</span>
                  <span className="adm-course-cta">Acessar</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {openClass && (
        <ClassWindow
          key={openClass.id}
          name={openClass.name}
          memberCodes={members[openClass.id]}
          memberFailure={memberFailures[openClass.id] ?? undefined}
          onRetry={() => loadMembers(openClass.id)}
          students={students}
          courses={courses}
          personalData={access.shows.personalData}
          locked={locked}
          onAddStudents={codes => addStudents(openClass.id, codes)}
          onEnroll={courseCode => actions.enroll(openClass.id, courseCode)}
          onClose={() => setOpenId(null)}
        />
      )}

      {creating && !locked && (
        <NewClassWindow
          needsEvent={!access.shows.platformContent}
          events={events}
          onCreate={actions.create}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  )
}

export default TurmasTab
