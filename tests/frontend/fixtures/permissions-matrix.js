// Matriz fictícia de `GET /roles/permissions`, com o teto de `backend/access_control.py`
// (`ROLE_COLUMNS`). Usada por permissions.test.mjs e pelos fixtures de navegador do painel.
import { PERMISSION_COLUMNS } from '../../../src/utils/permissions.js'

const ROLES = {
  admin_delegado: { label: 'Administrador delegado', people: 1, ceiling: ['painel', 'editar', 'contas', 'freq', 'lanca', 'pessoal', 'coment'] },
  admin_evento: { label: 'Administrador de evento', people: 2, ceiling: ['painel', 'editar', 'freq', 'lanca', 'pessoal', 'coment'] },
  consulta: { label: 'Consulta', people: 0, ceiling: ['painel', 'freq'] },
  professor: { label: 'Professor', people: 1, ceiling: ['freq', 'lanca', 'coment'] },
  empresa: { label: 'Empresa', people: 1, ceiling: ['freq'] },
}

/** Um cargo como a API o devolve, com as colunas `off` retiradas. */
export function permissionRole(role, off = []) {
  const { label, people, ceiling } = ROLES[role]
  const cells = Object.fromEntries(PERMISSION_COLUMNS.map(({ key }) =>
    [key, { editable: ceiling.includes(key), on: ceiling.includes(key) && !off.includes(key) }]))
  return { role, label, people, cells }
}

/** O corpo de `GET /roles/permissions`; `removed` leva cada cargo às colunas retiradas. */
export function permissionMatrix(removed = {}) {
  return {
    columns: PERMISSION_COLUMNS.map(({ key, label, personalData }) => ({ key, label, personal_data: Boolean(personalData) })),
    roles: Object.keys(ROLES).map(role => permissionRole(role, removed[role])),
  }
}
