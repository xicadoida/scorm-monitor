// Regras puras dos campos de imagem do formulario de evento (admin).
// So avisa o usuario antes de enviar: a regra de verdade e a do servidor (backend/event_images.py).

export const MAX_IMAGE_URL_LENGTH = 500

/** Textos das dicas "i" de cada campo de imagem, na ordem em que aparecem no formulario. */
export const IMAGE_FIELD_HINTS = {
  logo: 'Aparece no topo do site do evento, ao lado do menu. Use a versão horizontal, com o nome, de preferência com fundo transparente (PNG ou SVG). Se ficar vazio, o topo do evento fica sem logo.',
  icon: 'Aparece dentro de um círculo na tela de escolha de ambiente. Use só o símbolo, em formato quadrado e sem texto. Se ficar vazio, mostramos a primeira letra do nome do evento.',
  footer: 'Aparecem no rodapé do evento, depois da palavra Apoio. Envie uma de cada vez. Se o rodapé estiver ligado e não houver nenhuma logo, o rodapé não aparece.',
}

/** Dica da caixa "Mostrar na tela de escolha de ambiente". */
export const CHOOSER_HINT = 'Desligada, o evento só abre pelo endereço direto (/endereço). Ligada, aparece como opção na primeira tela do site.'

/** Motivo mostrado ao lado da caixa quando o evento ainda nao tem endereco publico. */
export const CHOOSER_NEEDS_SLUG_REASON = 'Defina o endereço público do evento para poder ligar esta opção.'

/** Texto da criacao: o evento ainda nao tem id, entao so o link funciona. */
export const UPLOAD_AFTER_CREATE_NOTICE = 'O envio de arquivo libera depois de criar o evento. Por enquanto, cole um link.'

/**
 * Confere o link de uma imagem com a mesma regra do servidor: so http/https,
 * com host, sem espaços, sem usuario/senha e ate 500 caracteres.
 * @param {string | null | undefined} value texto digitado
 * @returns {{ ok: boolean, url: string, message: string }} `url` ja sem espaços nas pontas;
 *   `message` vazia quando `ok`.
 */
export function validateImageLink(value) {
  const url = String(value ?? '').trim()
  const refuse = message => ({ ok: false, url, message })

  if (!url) return refuse('Informe o link da imagem.')
  if (url.length > MAX_IMAGE_URL_LENGTH) {
    return refuse(`O link da imagem deve ter até ${MAX_IMAGE_URL_LENGTH} caracteres.`)
  }
  // Controle e espaço: o servidor recusa os mesmos caracteres.
  // eslint-disable-next-line no-control-regex
  if (/[\s\x00-\x1f\x7f]/.test(url)) return refuse('O link da imagem não pode ter espaços.')

  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return refuse('O link da imagem deve começar com http:// ou https://.')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return refuse('O link da imagem deve começar com http:// ou https://.')
  }
  if (!parsed.hostname) return refuse('O link da imagem precisa de um endereço (host).')
  if (parsed.username || parsed.password) {
    return refuse('O link da imagem não pode ter usuário ou senha.')
  }
  return { ok: true, url, message: '' }
}

/**
 * Normaliza o endereço publico como o servidor: minusculas, só a-z, 0-9 e "-".
 * @param {string | null | undefined} value
 * @returns {string} vazio quando nao sobra nada utilizavel
 */
export function normalizeEventSlug(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
}

/**
 * Diz por que "Mostrar na tela de escolha de ambiente" esta bloqueada.
 * @param {string | null | undefined} slug endereço digitado no formulario
 * @returns {string} motivo, ou texto vazio quando a caixa pode ser usada
 */
export function chooserBlockReason(slug) {
  return normalizeEventSlug(slug) ? '' : CHOOSER_NEEDS_SLUG_REASON
}

/**
 * Descobre a qual campo de imagem uma mensagem de erro da API se refere.
 * O servidor prefixa o nome do campo ("Logo: ...", "Ícone: ...").
 * @param {string | null | undefined} message
 * @returns {'logo' | 'icon' | ''} vazio quando a mensagem nao e de imagem
 */
export function imageFieldForMessage(message) {
  const text = String(message ?? '')
  if (text.startsWith('Logo:')) return 'logo'
  if (text.startsWith('Ícone:')) return 'icon'
  return ''
}
