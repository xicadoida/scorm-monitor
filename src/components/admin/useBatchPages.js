// Estado das páginas do `Adicionar em lote`: um item por página, o que já foi enviado e a recusa de
// cada um. Não lê o JSON nem envia: quem usa faz as duas coisas.
import { useState } from 'react'

/** Item da janela: o que está no formulário e o que já aconteceu com ele. */
const newItem = (form, warnings = []) => ({ form, warnings, sent: false, failure: '' })

/**
 * Guarda os itens da janela; sem lote, é um só.
 * @param {object} blank formulário vazio
 * @returns {{items: object[], page: number, setPage: (page: number) => void,
 *   item: {form: object, warnings: string[], sent: boolean, failure: string},
 *   patch: (patch: object) => void, clear: () => void,
 *   load: (read: Array<{form: object, warnings: string[]}>) => void, finish: () => boolean}}
 *   `patch` altera o item da página, inclusive com chaves de quem usa; `clear` o esvazia; `finish`
 *   o marca como enviado, vai para o próximo que falta e devolve true quando não sobrou nenhum
 */
export function useBatchPages(blank) {
  const [items, setItems] = useState(() => [newItem(blank)])
  const [page, setPage] = useState(0)
  const replace = change => setItems(current => current.map((item, index) => (index === page ? change(item) : item)))
  const patch = values => replace(item => ({ ...item, ...values }))

  function load(read) {
    setItems(read.map(item => newItem(item.form, item.warnings)))
    setPage(0)
  }

  function finish() {
    patch({ sent: true, failure: '' })
    const unsent = items.map((item, index) => index).filter(index => index !== page && !items[index].sent)
    if (unsent.length === 0) return true
    setPage(unsent.find(index => index > page) ?? unsent[0])
    return false
  }

  return { items, page, setPage, item: items[page], patch, clear: () => replace(() => newItem(blank)), load, finish }
}
