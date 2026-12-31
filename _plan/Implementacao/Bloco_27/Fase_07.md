# Bloco 27 · Fase 07: Onda 7: ressalvas dos Blocos 10, 09 e 08
Status: pendente

## Pedido
O dono quer revisar tudo o que ficou em ressalva, começando pelo que foi executado por último, e corrigir o que der.

Esta onda cobre: Blocos 10, 09 e 08. Os vereditos do Bloco 10 podem estar em `_plan/Verificacao/Bloco_03/Bloco_10/`: procure nas duas pastas.

## Premissas
- Fontes desta onda: os vereditos em `_plan/Verificacao/Bloco_NN/` e as pendências dos relatórios em `_plan/Retorno/Bloco_NN/` dos blocos acima. A leitura deles está autorizada nesta fase. Dentro de cada bloco, comece pela última fase.
- Bloco sem veredito ou sem ressalva: anote isso no relatório e siga.
- 🤖 Cada ressalva é reconferida no código atual antes de qualquer mudança. Muitas podem já ter sido resolvidas por um bloco posterior.
- 🤖 **Corrija só se as quatro forem verdade:** o defeito foi confirmado agora; a correção é pequena e localizada; não exige escolha de texto, comportamento ou aparência; não exige migração, dependência nova, apagar dado nem publicar.
- 🤖 O resto não se corrige: entra na lista com uma recomendação para o dono decidir.
- Toda correção de comportamento ganha um teste que falharia sem ela, quando der para testar.

## Entrega
Acrescentar em `_plan/Implementacao/Bloco_27/ressalvas.csv` (criar na primeira onda; UTF-8 com BOM), uma linha por ressalva:

`Onda,Bloco,Fase,Ressalva,Situação,Evidência,Recomendação`

`Situação` é uma destas: `corrigida`, `já resolvida`, `precisa de você`, `não vale corrigir`, `só dá para conferir na mão`.

## Depende de
- Fase 06.

## Escopo
- Pode mexer: `src/`, `backend/` (fora as migrações), `tests/`, `docs/` e `_plan/Implementacao/Bloco_27/ressalvas.csv`.
- Não mexer: `public/scorm/`, `.htaccess`, o banco local, `.env*`, os outros arquivos de `_plan/`.

## Cobertura de testes
`python3 -m unittest discover -s tests` em `backend/` (no ambiente `.venv-c001`), `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build`.

## Checklist de verificação (critérios de aceite)
> Estes itens são a base para seguir em frente; a próxima fase só começa depois de confirmados em `Verificacao`.

- [ ] `ressalvas.csv` tem uma linha para cada ressalva dos blocos desta onda, com `Situação` preenchida
- [ ] Cada `corrigida` e `já resolvida` tem na `Evidência` o arquivo, o teste ou o comando que comprova
- [ ] Cada `precisa de você` tem uma recomendação em uma frase
- [ ] Os testes do backend e do frontend, o lint e o build passam
- [ ] Nenhuma mudança fora do escopo, e nenhuma correção sem ressalva correspondente

## Handoff
Dizer no relatório se a onda mexeu no backend (VPS), no frontend (upload manual) ou nos dois.
