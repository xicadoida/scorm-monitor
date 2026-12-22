# Bloco 02 · Fase 02: Backend, envio de imagens do evento (arquivo ou link)

Status: pendente

## Pedido
Para cada tipo de imagem do evento (logo completa, ícone, logos de apoio) o administrador pode **enviar um arquivo** (que o servidor hospeda) **ou informar um link** de imagem já hospedada. Crie as rotas e as validações. Inclua também `show_in_chooser` e `icon_url` na criação e na edição do evento.

## Premissas
- Rotas hoje: `POST /events/{id}/logo` (só arquivo, vai por FTP para `FTP_LOGO_DIR`) e o campo `logo_url` na criação/edição (link). A logo completa já aceita os dois jeitos; ícone e logos de apoio passam a aceitar também.
- Rotas novas, todas com `require_admin`: `POST /events/{id}/icon` (arquivo), `POST /events/{id}/footer-logos` (arquivo **ou** campo `url`, um dos dois), `DELETE /events/{id}/footer-logos/{logo_id}`. O ícone por link vai pelo campo `icon_url` de `PUT /events/{id}`.
- `EventCreateRequest` e `EventUpdateRequest` (`backend/schemas.py`) ganham `icon_url` e `show_in_chooser`. `PUT` com `logo_url`/`icon_url` vazio apaga a imagem. `show_in_chooser` só pode ser ligado se o evento tem `slug`; sem slug, recusar com mensagem clara.
- Logo de apoio nova entra no fim da lista (`position` = maior atual + 1). Reordenar fica fora do bloco.
- Validação de link (função única, reaproveitada por logo, ícone e logo de apoio): só `http` e `https`, com host, sem usuário/senha na URL, até 500 caracteres. Recusar `javascript:`, `data:`, `ftp:` e semelhantes. Isso evita que um link vire script ou vaze credencial para a página.
- Validação de arquivo: mesmos tipos da rota atual (PNG, JPG, WEBP, SVG, ICO) e limite de **2 MiB** nas rotas novas. O limite não existe hoje na rota da logo; aplicá-lo lá é decisão deste plano, para as três serem iguais, e vale também para a rota existente.
- Extrair uma função de apoio única que grava a imagem por FTP e devolve a URL pública (`store_event_image`). A rota atual da logo passa a usá-la sem mudar o que devolve (`success`, `logo_url`). Nome do arquivo: `evento-{id}-{tipo}-{aleatório}{ext}`.
- Evento inexistente, inativo ou arquivado: recusar, como a rota atual faz.
- Nos testes, trocar a função de gravação por um dublê. Não abrir FTP real.

## Depende de
- Fase 01 (colunas, tabela e serializadores).

## Escopo
- Pode mexer: `backend/routes/events.py`, `backend/schemas.py`, `backend/tests/test_event_images.py` (novo), um módulo auxiliar novo em `backend/` (por exemplo `event_images.py`) para validação e gravação.
- Não mexer: `backend/models.py` (já feito na Fase 01), frontend, `backend/routes/courses.py` (que tem outro código de FTP, fora do escopo), `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `POST /events/{id}/icon` com PNG válido grava `icon_url` e devolve `success: true` com a URL; tipo inválido ou arquivo acima de 2 MiB é recusado e o evento não muda.
- [ ] 2. `POST /events/{id}/footer-logos` aceita arquivo ou `url`, adiciona no fim da lista e devolve a lista atualizada; sem nenhum dos dois, ou com os dois, é recusado.
- [ ] 3. `DELETE /events/{id}/footer-logos/{logo_id}` remove só aquela logo e recusa `logo_id` de outro evento.
- [ ] 4. Links `javascript:`, `data:`, `ftp:`, com usuário/senha, sem host ou com mais de 500 caracteres são recusados em `logo_url`, `icon_url` e na logo de apoio; links `https://` e `http://` válidos passam.
- [ ] 5. `PUT /events/{id}` aceita `icon_url` e `show_in_chooser`; ligar `show_in_chooser` em evento sem slug é recusado; texto vazio em `logo_url`/`icon_url` apaga a imagem.
- [ ] 6. Aluno e visitante recebem 401/403 em todas as rotas novas.
- [ ] 7. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro, e a rota `POST /events/{id}/logo` continua respondendo o mesmo formato.
