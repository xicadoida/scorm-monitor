# Manutenção de segurança npm — 02/12/2026

## Resumo e estado inicial

Revisão inicial `main` em `c6a4ae8f2eb4ff1d53dcb45d9ef02a0a6d38f20b`, com alterações locais anteriores C0-05, C0-09, C0-10 e correção da aba administrativa preservadas. Apenas `package.json` e `package-lock.json` na raiz formam o projeto npm. Ambiente usado: Windows, Node **24.11.1**, npm **11.6.2** e Python **3.12.10** para regressões.

O scanner informou 28 alertas em 12 pacotes. O `npm audit` inicial analisando o lock retornou **8 pacotes afetados: 3 moderados, 4 altos e 1 crítico**; `npm audit --omit=dev` retornou **0**. Os totais do scanner e do npm não são diretamente equivalentes: podem agrupar avisos, versões e dependentes de maneira diferente. O `npm audit fix --dry-run` foi executado; ele propôs diversas mudanças e terminou com status 1 e avisos da situação anterior. Não foi executado `--force`.

A instalação `node_modules` inicial estava desatualizada: Vite 8.0.11 instalado, enquanto o lock e o manifesto exigiam 8.2.2/^8.2.2; `npm ls` retornou `ELSPROBLEMS` e apontou ainda dois pacotes extras. Os resultados do scanner coincidem com várias versões da instalação antiga, mas não se comprovou de onde o scanner coletou seus dados. A instalação original foi movida, sem exclusão, para `tmp/node_modules-before-security-20261202/`; contém versões antigas e não deve ser usada para builds. As pastas de trabalho desta execução foram adicionadas ao `.gitignore` para evitar inclusão acidental em commits.

## Pacotes indicados e resolução

Todas as 12 entradas listadas são **dependências de desenvolvimento no lock**; `vite` é direta e as demais são transitivas. `eslint`, também direto, e `@eslint/config-array` foram reportados pelo npm como afetados indiretamente pelo `minimatch`. A tabela distingue a versão instalada inicialmente, o lock inicial e o lock/instalação final. Um valor maior que o indicado pelo scanner não comprova automaticamente ausência de todos os avisos: o audit e os advisories aplicáveis também foram consultados.

| Pacote | Instalação inicial | Lock inicial | Final | Relação |
|---|---:|---:|---:|---|
| cross-spawn | 7.0.6 | 7.0.6 | 7.1.2 | ESLint |
| flatted | 3.4.2 | 3.4.2 | 3.5.1 | ESLint → file-entry-cache → flat-cache |
| vite | 8.0.11 | 8.2.2 | 8.4.1 | Direta de desenvolvimento |
| zod | 4.4.3 | 4.4.3 | 4.6.7 | eslint-plugin-react-hooks |
| brace-expansion | 5.0.6 | 5.0.9 | 5.1.2 | minimatch |
| source-map-js | 1.2.1 | 1.2.1 | 1.3.0 | Vite → PostCSS |
| browserslist | 4.28.2 | 4.28.8 | 4.28.8 | ESLint → Babel |
| postcss | 8.5.14 | 8.5.26 | 8.5.34 | Vite |
| minimatch | 10.2.5 | 10.2.5 | 11.0.10 | ESLint e @eslint/config-array |
| baseline-browser-mapping | 2.10.28 | 2.11.19 | 2.11.19 | Browserslist |
| nanoid | 3.3.12 | 3.3.18 | 3.3.20 | PostCSS |
| @babel/core | 7.29.0 | 7.29.7 | 7.29.7 | eslint-plugin-react-hooks |

O registro npm confirmou avisos iniciais diretos para `cross-spawn`, `brace-expansion`, `minimatch`, `source-map-js`, `vite` e `zod`; o total de 8 inclui `eslint` e `@eslint/config-array` como dependentes afetados. `flatted` não apareceu como vulnerável no audit inicial consultado, apesar da lista do scanner; foi atualizado como consequência da atualização compatível da cadeia de cache do ESLint. Os demais itens não apareceram no audit inicial do lock, incluindo os que este já registrava em versões posteriores às fornecidas pelo scanner.

Fontes primárias utilizadas para verificar condições/versões: [cross-spawn GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [minimatch GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4), [zod GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), [source-map-js GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) e [brace-expansion GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr).

A versão Vite 8.1.6 sugerida pelo scanner **não** cobre o [advisory do mantenedor GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7), aplicável a servidores de desenvolvimento expostos sob as condições descritas; o próprio 8.2.2 do lock inicial também está no intervalo informado. O audit consultado não apresentou esse advisory específico. A versão final 8.4.1 está fora do intervalo indicado. O servidor de desenvolvimento não deve ser exposto desnecessariamente, mesmo após atualizar.

### Por que minimatch 11 não foi imposto artificialmente

Na árvore anterior, `eslint@10.3.0` e `@eslint/config-array@0.23.5` exigiam `^10.2.4`; não foi identificada correção suficiente para todos os avisos na linha 10.x. Não foi criado `override` que violasse essa faixa. A atualização compatível do ESLint para **10.16.0**, ainda na linha principal 10, trouxe `@eslint/config-array@0.23.7`; ambos passaram a declarar `minimatch ^11.0.5`, permitindo a resolução normal de **11.0.10**. `npm explain minimatch` e `npm ls --all` confirmaram as dependências declaradas, sem árvore inválida.

`package.json` passou a exigir no mínimo `eslint ^10.16.0` e `vite ^8.4.1`; o `package-lock.json` foi regenerado pelo npm a partir da solução verificada, sem `overrides`, `--force` ou alterações de backend. Outras atualizações transitivas ocorreram de acordo com as faixas dos mantenedores, incluindo a cadeia de cache do ESLint. O `npm ls --all` final e o `npm ls` dos 12 pacotes retornaram **0**.

## Auditoria posterior e risco real

Após a atualização e a instalação limpa, `npm audit --json` e `npm audit --omit=dev --json` retornaram ambos **0 avisos**, exit 0, em 02/12/2026, no registro público npm. Isso não é garantia de ausência de vulnerabilidades desconhecidas nem substitui avisos de mantenedores ainda não indexados, como ilustrado pelo advisory do Vite acima.

Os pacotes indicados são ferramentas de desenvolvimento/build no projeto, não bibliotecas Python executadas pelo VPS. A classificação `--omit=dev` ajuda a separar dependências, mas não demonstra, sozinha, que um artefato frontend esteja imune a todos os impactos da cadeia de build. Também não prova como a Hostinger executa ou examina seus arquivos. Em particular, o risco dos avisos de Vite depende de como o servidor de desenvolvimento é exposto, e o de `cross-spawn` relatado envolve execução de comandos no Windows em condições específicas; não se deve transferir automaticamente a severidade bruta ao backend em produção.

## Testes e evidências

1. Foram criadas cópias isoladas sem banco, `.env` privado ou conteúdo SCORM real. O candidato foi resolvido no registro npm; uma instalação inicial `npm ci --ignore-scripts` aqueceu o cache. Depois, `npm ci --offline --no-audit --no-fund` com scripts habilitados e os manifests finais foi executado em diretório novo: **147 pacotes instalados, exit 0**. A instalação original foi preservada, e o mesmo `npm ci` foi executado com sucesso no projeto. Nenhum pacote foi instalado no VPS.
2. A primeira regressão na cópia isolada teve **129 aprovados e 1 erro** porque a cópia de teste não incluía `backend/.env.example`; não era falha da aplicação nem vazamento de configuração privada. A fixture pública de exemplo foi incluída, e a suíte foi repetida. O teste C0-09 da primeira rodada já havia passado nos 5 cenários. A execução inicial com erro permanece em [regressao](npm-security-20261202/regressao/RESULTADOS.json), sem sobrescrever evidências.
3. O executor C0-10 na raiz, usando a instalação corrigida, aprovou **130/130 testes backend**, incluindo **5/5 C0-09**; **4/4 testes frontend** e **6/6 cenários de navegador**. A falha sintética do probe ocorreu de forma esperada e foi detectada. Resultado: [regressao-raiz](npm-security-20261202/regressao-raiz/RESULTADOS.json). Nenhum teste de usuário ou serviço de produção foi executado.
4. O teste adicional de navegador da aba **Acessos e perfis**, com API simulada e bloqueio de origens externas, também passou com o Vite novo.
5. O build de produção e o build de homologação passaram em diretórios temporários separados. A saída de produção tinha a API pública configurada. A saída de homologação apontou para a API local fictícia e não continha as origens completas `https://api.iaclube.help` e `https://lms.iaclube.help`, nem copiava SCORM ou logos de eventos. Nenhuma saída foi publicada.
6. Com duas credenciais **fictícias** injetadas como sentinelas fora de `VITE_*`, as sentinelas não apareceram nos dois artefatos. Isso verifica esses casos, não constitui prova absoluta de que qualquer configuração futura esteja livre de segredos; variáveis `VITE_*` são públicas no bundle e nunca devem conter segredos reais.
7. A repetição [regressao-isolada-final](npm-security-20261202/regressao-isolada-final/RESULTADOS.json) passou os 130 testes backend, 4 frontend, 6 de navegador e o build. O comando `--quality` retornou **1** por causa do lint, que permanece reprovado por dívida anterior: **16 erros e 11 avisos**, contra **21 erros e 11 avisos** na referência C0-10. A falha do probe de regressão é esperada e foi detectada. Os cinco `no-undef` eliminados correspondem à correção anterior de `labelStyle`, não à atualização npm; os demais grupos de regras mantiveram as mesmas contagens. Não houve refatoração dessas regras fora do escopo. O build apresentou aviso preexistente de bundle acima de 500 kB.

O teste de regressão usa dados e servidores fictícios, com bloqueio de rede externa dos processos Python e do navegador conforme C0-10; não prova a infraestrutura de homologação nem a entrega real de e-mails. As verificações de builds e sentinelas são limitadas aos artefatos locais usados nesta execução.

## Compatibilidade e conclusão operacional

- A árvore atual foi validada com Node 24.11.1. O `eslint@10.16.0` declara Node `^20.19.0 || ^22.13.0 || >=24`; Vite 8.4.1 declara `^20.19.0 || >=22.12.0`. Outras máquinas de build devem satisfazer **ambas** as faixas e usar o lock com `npm ci`.
- Scripts do LMS e ferramentas locais C0-09/C0-10 foram mantidos. A preparação local de homologação permanece funcional nos testes, mas **C0-09 não foi concluída**: não houve instalação segregada nem aceite da equipe. O estado formal de C0-10 também não foi alterado.
- A aplicação está **tecnicamente preparada para gerar um novo build local e ser submetida à publicação controlada**, sujeito à revisão/aceite das mudanças locais e ao lint preexistente. O artefato testado em cópia isolada excluiu SCORM real e não substitui o aceite de cursos reais. Os builds subsequentes devem usar a instalação nova, `.env.production` revisado e não conter segredos; preservar SCORM e `.htaccess` na hospedagem.
- Não houve deploy, commit, push, mudanças na planilha, alterações de banco ou execução remota. O `node_modules` anterior permanece como recuperação local e contém versões vulneráveis: não incluí-lo em commits nem utilizá-lo para o novo build.
