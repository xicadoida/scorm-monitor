// Download do pacote SCORM que está no ar (`GET /courses/{code}/package`). Não decide permissão nem
// mostra aviso: quem chama faz os dois.

const FAILURE = 'Não foi possível baixar o arquivo SCORM.'
const OFFLINE = 'Não foi possível conectar ao servidor.'

/** Entrega `blob` ao navegador como arquivo chamado `name`. */
export function saveBlob(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Baixa o pacote do curso e o salva como `{courseCode}.zip`.
 * @param {object} options
 * @param {typeof fetch} options.fetchFn `fetch` que já leva a sessão
 * @param {string} options.apiUrl base da API
 * @param {string} options.courseCode
 * @param {(blob: Blob, name: string) => void} [options.save]
 * @returns {Promise<string>} mensagem da recusa ou da falha; `''` quando o arquivo foi salvo
 */
export async function downloadCoursePackage({ fetchFn, apiUrl, courseCode, save = saveBlob }) {
  try {
    const response = await fetchFn(`${apiUrl}/courses/${encodeURIComponent(courseCode)}/package`)
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      return typeof data?.detail === 'string' && data.detail ? data.detail : FAILURE
    }
    // A conexão ainda pode cair aqui, com o cabeçalho já recebido.
    save(await response.blob(), `${courseCode}.zip`)
    return ''
  } catch {
    return OFFLINE
  }
}
