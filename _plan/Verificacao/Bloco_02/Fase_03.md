# Verificação · Bloco 02 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código). Conferência visual (estética, balão "i" no mouse/teclado/toque) é do dono, como o pedido prevê.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | Criar evento: Logo completa e Ícone, cada um com "i" e a dica do pedido, só link | OK | `AdminPage.jsx` `renderEventosTab` (dois `EventImageField` com `IMAGE_FIELD_HINTS.logo`/`.icon`, sem `onUploadFile`, `uploadDisabledReason={UPLOAD_AFTER_CREATE_NOTICE}`); `EventImageField.jsx`: sem `onUploadFile`, `canUpload=false`, modo fixo `link`, radio de arquivo `disabled`, aviso exibido |
| 1b | Textos das dicas idênticos ao pedido (logo, ícone, apoio, caixa de escolha) | OK | `src/utils/eventImages.js` `IMAGE_FIELD_HINTS` e `CHOOSER_HINT` comparados palavra a palavra com `Fase_03.md` Premissas; `eventImages.test.mjs` confere trechos-chave |
| 1c | Editar evento: Logo completa e Ícone com "i", arquivo ou link, chamando `POST /events/{id}/logo` e `/icon` | OK | `AdminPage.jsx` `uploadEventImage(kind, file)` → `${API_URL}/events/${id}/${kind}`, campo `file`; rotas existem em `backend/routes/events.py:266` e `:291`; respostas `logo_url`/`icon_url` batem com `data[`${kind}_url`]` |
| 1d | "i" acessível: botão, Esc fecha, `aria-describedby` ligado ao texto | OK | `InfoHint.jsx`: `<button>` com `aria-label`/`aria-expanded`, `onKeyDown` Escape, texto sempre no DOM com `id`; `EventImageField` aponta `aria-describedby={hintId}` nos inputs. Lido, não renderizado (ver item 15) |
| 2a | Edição lista logos de apoio com miniatura e "Remover" (`DELETE .../footer-logos/{id}`) | OK | `AdminPage.jsx`: `footerLogos` de `events[].footer_logos`, `ImageThumb` + botão Remover → `removeFooterLogo`; rota em `events.py:361`; `serialize_event` inclui `footer_logos` (`event_utils.py:46`) e `GET /events` usa o serializador (`events.py` `list_events`) |
| 2b | Adicionar logo de apoio por arquivo ou por link (`POST .../footer-logos`, campos `file`/`url`) | OK | `addFooterLogo` envia `FormData` com `file` ou `url`; rota `events.py:316` aceita `File(None)` e `Form(None)` `url`; botão "Adicionar link" só habilita com link válido |
| 3 | Caixa "Mostrar na tela de escolha de ambiente" desabilitada, com motivo, sem endereço | OK | `AdminPage.jsx` `renderChooserCheckbox`: `disabled={Boolean(reason)}`, motivo ao lado, `checked` forçado falso; usada em criar e editar; envio manda `show_in_chooser && !chooserBlockReason(slug)`. Normalização do slug no front igual à do servidor (`_normalize_slug`, `events.py:50-54`) |
| 4 | Validador recusa `javascript:`, `data:`, `ftp:`, aceita `https://`, com teste | OK | `eventImages.js` `validateImageLink`; `tests/frontend/eventImages.test.mjs` casos `javascript:`, `data:`, `ftp:`, `file:` recusados e `https://` aceito. Regras (espaço, usuário/senha, 500, host) espelham `backend/event_images.py` |
| 5a | `npm run lint` | OK | 0 erros, 7 avisos `exhaustive-deps` em `App.jsx` (4) e `AdminPage.jsx` (linhas 302, 341, 359), todos em código anterior à fase |
| 5b | `node --test tests/frontend/*.test.mjs` | OK | `tests 44 / pass 44 / fail 0` (7 novos em `eventImages.test.mjs`) |
| 5c | `npm run build` | OK | Rodei `vite build` com `--outDir` no scratchpad (para não tocar `dist/`): `built in 698ms`. Verificação do alvo da API do bundle não feita (não é build de produção) |
| 5d | Diff dentro do escopo | OK | `git status`: de frontend só `AdminPage.jsx` (diff em imports, estado de eventos, funções de evento, `renderEventosTab`) e arquivos novos permitidos (`EventImageField.jsx`, `InfoHint.jsx`, `eventImages.js`, teste). Nada em `src/App.jsx`, `Dashboard.jsx`, `LoginPage.jsx`, `public/scorm/`. Modificados em `backend/` são das Fases 01 e 02 |
| 6 | Afirmação: erros da API aparecem junto ao campo (`Logo:`/`Ícone:` por prefixo) | OK | `imageFieldForMessage` + `createImageErrors`/`editImageErrors`; prefixos conferem com `_clean_image_link(..., "Logo")`/`"Ícone"` em `events.py`; teste cobre o mapeamento |
| 7 | Afirmação: criação passou a ler a resposta de `POST /events` | OK, com ressalva | `AdminPage.jsx` checa `data.success === false`. O servidor, no sucesso, devolve o evento sem `success`, então funciona; mas erro `422`/`401` (corpo `{detail}`) não tem `success`, e o formulário é limpo como se tivesse criado. Antes ignorava tudo; não piorou, mas a afirmação cobre só os erros tratados |
| 8 | Documentação de código (cabeçalho/JSDoc dos 3 novos, comentários em funções novas de `AdminPage`) | OK | Presentes em `eventImages.js`, `InfoHint.jsx`, `EventImageField.jsx`; comentários de "porquê" em `uploadEventImage`, `addFooterLogo`, `renderChooserCheckbox`; exceção declarada (`removeFooterLogo`) confere |
| 9 | Texto extra "Enviar arquivo grava na hora. Link e Remover só valem depois de Salvar configurações." e ImageThumb com aviso de falha | NÃO PEDIDO | `AdminPage.jsx` (edição). Não estava no pedido nem foi listado em "O que foi feito"; é pequeno e coerente com o comportamento real, mas não revisado pelo dono |
| 10 | Chamadas contra API real (upload, footer-logos, PUT/POST com campos novos) | NÃO VERIFICÁVEL | Sem API/FTP rodando aqui; só leitura de rotas contra as chamadas. Backend da Fase 02 passou na verificação anterior |
| 11 | Formulário completo no navegador (miniatura, balão "i" por mouse/teclado/toque, Esc) | NÃO VERIFICÁVEL | Sem navegador. Tentei renderizar `EventImageField` por SSR com Vite, mas falhou por cópia dupla do React no carregamento (problema do meu script, não do código); resultado não usado como evidência. Conferência visual é do dono |
| 12 | Produção (deploy da Fase 02 na VPS e upload manual de `dist/`) | NÃO VERIFICÁVEL | Nada publicado. Falta deploy da Fase 02 (e da 01, com migração) na VPS e upload manual de `dist/assets/` e `dist/index.html` na Hostinger |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Ressalva (item 7): resposta de erro sem `success` (`422`, `401`) na criação limpa o formulário sem avisar; vale tratar `!response.ok`.
- Ressalva (declarada no Retorno): evento antigo com `logo_url` relativo não salva até o admin colar um link `https://` ou remover; não conferi se existem eventos assim.
- Menor: o `Esc` só fecha o balão quando o botão "i" tem foco; aberto só por passagem do mouse, Esc não age (sem foco). Os requisitos de acessibilidade do pedido (foco e Esc) valem com foco.
- Fora do escopo desta fase, já presentes no `git status`: `README.md` (+63 linhas), `.gitignore` (+7) e `zLimpar.md` não são da Fase 03 nem do pedido; origem a confirmar (já anotado na Fase 01).

## Não verificado
- Navegador, API real e produção (itens 10 a 12). Alvo da API no bundle de produção não conferido (build feito só para checar compilação).
