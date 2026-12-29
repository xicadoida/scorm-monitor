# Menu flutuante do protótipo (referência de código)

Padrão de menu para as prévias. **Só da prévia; nunca vai para a aplicação.** O menu usa cores próprias (fundo quase preto e um destaque em `--pt-destaque`) e `system-ui` de propósito, para parecer um corpo estranho à página; a **página** continua só com as variáveis de marca declaradas na prévia. O destaque padrão é um âmbar; troque pelo destaque da marca do projeto, se houver um que contraste com fundo escuro.

## Comportamento

- `position: fixed; top: 10px; left: 10px; z-index: 9999`.
- **Fechado:** só o botão "Protótipo ▸". **Aberto:** painel de ~400 px (no celular `calc(100vw - 44px)`), com rolagem própria se passar da tela. Começa aberto.
- Seções: **Ordem** (lista reordenável), **Estilo**, interruptores e, **sempre por último**, **Endereço deste estado**.
- Cada seção é um bloco `.sc` com título (`.rot`, na cor de destaque), uma linha de explicação em linguagem simples (`.ex`) e os controles. Uma linha fina separa as seções.
- **Endereço deste estado** é o último elemento de todo menu, sem exceção: título, a explicação "Copie a URL do navegador para reabrir exatamente esta tela (...)" com os controles da prévia entre parênteses, o hash do estado (`.url`) e o botão **Copiar**. Veja a seção própria abaixo.
- Estado no hash: `#<ordem>-<estilo>[-<interruptores>][-f]`. A ordem vai em letras (uma por elemento, ex.: `apt`) ou em índices (`3201`); `-f` abre fechado; `-nt` e similares para interruptores.
- Mudou a ordem: reinicie a aba ativa (se houver abas) e os padrões que dependem da ordem.

## CSS

```css
.pt-bar { --pt-destaque: #F2B134; position: fixed; top: 10px; left: 10px; z-index: 9999; width: max-content; max-width: calc(100vw - 20px); background: #111; color: #fff; border-radius: 14px; font: 12px/1.3 system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
.pt-bar .topo { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 10px; }
.pt-bar button { border: 1px solid #555; background: #222; color: #fff; border-radius: 8px; padding: 4px 10px; font: inherit; cursor: pointer; }
.pt-bar button[aria-pressed="true"] { background: var(--pt-destaque); color: #111; border-color: var(--pt-destaque); font-weight: 700; }
.pt-bar .corpo { padding: 2px 12px 12px; width: 400px; max-width: calc(100vw - 44px); max-height: calc(100vh - 70px); overflow: auto; }
.pt-bar.fechado .corpo, .pt-bar.fechado .topo b { display: none; }
.pt-bar .sc { border-top: 1px solid #333; margin-top: 12px; padding-top: 10px; }
.pt-bar .sc:first-child { border-top: 0; margin-top: 0; padding-top: 4px; }
.pt-bar .rot { margin: 0 0 3px; color: var(--pt-destaque); font-size: 12px; font-weight: 700; }
.pt-bar .ex { margin: 0 0 8px; color: #aaa; }
.pt-bar .desc { color: #ddd; margin: 8px 0 0; }
/* endereço deste estado: sempre a última seção */
.pt-bar .url { color: #8ab4f8; word-break: break-all; margin: 6px 0 8px; font-size: 11px; }
.pt-bar button.copiar { background: #39FF14; color: #000; border-color: #39FF14; font-weight: 700; }
.pt-bar .linha { display: flex; gap: 6px; flex-wrap: wrap; }
.pt-bar ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.pt-bar li { display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 8px; border: 1px solid #444; border-radius: 10px; background: #1b1b1b; cursor: grab; }
.pt-bar li.arrastando { opacity: .4; }
.pt-bar li.alvo { border-color: var(--pt-destaque); }
.pt-bar li .pos { width: 20px; height: 20px; border-radius: 50%; background: var(--pt-destaque); color: #111; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.pt-bar li .nome { flex: 1; min-width: 0; }
/* interruptor (role="switch") */
.pt-bar .chave { display: flex; align-items: center; gap: 10px; width: 100%; box-sizing: border-box; padding: 6px 8px; text-align: left; }
.pt-bar .chave .trilho { position: relative; width: 34px; height: 18px; border-radius: 9px; background: #555; }
.pt-bar .chave .trilho::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: transform .15s; }
.pt-bar .chave[aria-checked="true"] .trilho { background: var(--pt-destaque); }
.pt-bar .chave[aria-checked="true"] .trilho::after { transform: translateX(16px); background: #111; }
```

## JS (esqueleto)

```js
const N = ITENS.length, ORIGINAL = ITENS.map((_, i) => i);
let est = { e: 'E1', ordem: ORIGINAL.slice(), aba: 0, aberto: true };

function mover(de, para) {                       // setas e arrastar usam a mesma função
  if (para < 0 || para >= N || de === para) return;
  const o = est.ordem.slice(); const [x] = o.splice(de, 1); o.splice(para, 0, x);
  est.ordem = o; est.aba = 0; tudo();
}
// atalhos: Original -> ORIGINAL.slice(); Inverter -> est.ordem.slice().reverse();
// Sortear -> Fisher-Yates sobre est.ordem. Depois de qualquer um: est.aba = 0; tudo();

// arrastar e soltar na lista (delegado no próprio menu)
let origem = null;
barra.addEventListener('dragstart', (ev) => { const li = ev.target.closest('li'); if (!li) return; origem = +li.dataset.pos; li.classList.add('arrastando'); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', String(origem)); } catch (e) {} });
barra.addEventListener('dragover', (ev) => { const li = ev.target.closest('li'); if (!li || origem === null) return; ev.preventDefault(); barra.querySelectorAll('li.alvo').forEach((x) => x.classList.remove('alvo')); li.classList.add('alvo'); });
barra.addEventListener('drop', (ev) => { const li = ev.target.closest('li'); if (!li || origem === null) return; ev.preventDefault(); const de = origem; origem = null; mover(de, +li.dataset.pos); });
barra.addEventListener('dragend', () => { origem = null; barra.querySelectorAll('li').forEach((x) => x.classList.remove('arrastando', 'alvo')); });

// hash: gravar com history.replaceState; ler na abertura e validar (permutação válida, estilo existente)

// cada seção do menu: título, explicação e controles
function msec(tit, ex, corpo) {
  return '<div class="sc"><p class="rot">' + tit + '</p><p class="ex">' + ex + '</p>' + corpo + '</div>';
}
```

## Endereço deste estado (última seção, sempre)

Fecha **todo** menu de prévia. O texto é fixo; só muda a lista entre parênteses, que nomeia os controles daquela prévia.

```js
// última chamada de msec() na montagem do menu; hash = estado atual, sem o "#"
msec('Endereço deste estado',
  'Copie a URL do navegador para reabrir exatamente esta tela (estilo, ordem e opções).',
  '<p class="url">#' + hash + '</p><button class="copiar" data-copiar>Copiar</button>')

// clique (delegado no menu): copia a URL inteira, com o hash
barra.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-copiar]'); if (!b) return;
  const url = location.href;
  const ok = () => { b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); };
  const reserva = () => {                        // arquivo aberto em file:// pode não ter navigator.clipboard
    const t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); ok(); } catch (e) { b.textContent = 'Copie da barra de endereço'; }
    t.remove();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, reserva); else reserva();
});
```

- O botão **Copiar** é verde fluorescente (`#39FF14`) com letra preta, de propósito diferente do resto do menu, para ser achado de imediato.
- Copia a **URL inteira** (`location.href`), não só o hash: é o que se cola no navegador ou se manda para alguém.
- O hash mostrado e a URL copiada mudam junto com qualquer controle; grave o hash antes de montar a seção.

Cada item da lista tem `data-pos`, `draggable="true"`, um número, o nome e os botões ▲ (`data-mv`, `data-d="-1"`) e ▼ (`data-d="1"`), desabilitados nas pontas.
