# LMS IACLUBE — SCORM Monitor

React/Vite no frontend, FastAPI/SQLAlchemy no backend, SQLite local por padrão e pacotes SCORM publicados via FTP. [Arquitetura e mapa de API](docs/ARQUITETURA_EXECUCAO_LOCAL.md).

## Instalar e executar

Ambiente verificado: Python 3.12.14, Node 24.22.1 e npm 11.6.2. Na raiz:

```powershell
python -m venv .venv-c001
& ./.venv-c001/Scripts/python.exe -m pip install -r backend/requirements-test.txt
npm ci
```

Antes de iniciar a API, siga a [configuração isolada e criação do banco descartável](docs/ARQUITETURA_EXECUCAO_LOCAL.md). Banco separado sozinho não isola FTP. Na pasta backend, com essa configuração:

```powershell
& ../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
```

Em outro terminal, na raiz: `npm run dev`. Frontend: http://localhost:5173; API: http://127.0.0.1:8000; OpenAPI: http://127.0.0.1:8000/docs.

Para publicar o frontend, `npm run build` usa `.env.production`, com `VITE_API_URL=https://api.iaclube.help`. Enviar `dist/assets/` e depois `dist/index.html` à hospedagem. O endereço da API é incorporado ao build; mudanças exigem gerar e enviar os arquivos novamente. Variáveis VITE_* não devem conter segredos. Uma variável VITE_API_URL definida no terminal ou em arquivos locais pode sobrescrever essa configuração.

## Testar e migrar

Em backend/: `../.venv-c001/Scripts/python.exe -m unittest discover -s tests -v`. Na raiz: `npm run lint`, `npm run build`, `npm run preview`. Testes usam dados sintéticos e FTP loopback; requerem requirements-test.txt e sockets locais.

Para executar em conjunto a regressão backend, frontend e navegador, use Python 3.12 com `requirements-test.txt`, dependências do frontend instaladas, Microsoft Edge e Playwright Core disponível localmente:

```powershell
& ./.venv-c001/Scripts/python.exe tools/run_regressions.py --playwright-core "C:\caminho\playwright-core\index.mjs"
```

O argumento pode ser omitido se `node_modules/playwright-core/index.mjs` existir. Cada execução cria uma pasta nova em `docs/evidencias/c010/`, com logs e contagens; não modifica evidências anteriores. O backend usa banco temporário, e-mail desativado e conexão Python restrita a loopback. `--skip-browser` registra explicitamente a ausência dessa cobertura. A opção `--quality` acrescenta lint de `src`, `tests/frontend` e configurações Vite/ESLint, além do build; seu resultado fica reprovado enquanto o lint apresentar erros. Veja o [fechamento C0-10](docs/evidencias/FECHAMENTO_C010.md) para versões, cobertura, limitações e diagnóstico dos erros preexistentes.

Os testes de `test_email_delivery_diagnostics.py` caracterizam problemas conhecidos de entrega de e-mail e limite por IP. Passarem não significa que esses problemas foram corrigidos.

A atualização C0-01 exige a tabela scorm_publications. Após revisar backup/apontamento, executar em backend/: `python migrate_add_scorm_publications.py` com o Python do venv, antes do restart da API. A criação automática de schema é desabilitada por padrão. Não usar create_all como migração nem executar todos os scripts indiscriminadamente.

- [Publicação SCORM e recuperação offline](docs/SCORM_PUBLICACAO_RECUPERACAO.md).
- [Guia operacional C0-04: instalação, backup, restauração e responsabilidades](docs/GUIA_OPERACIONAL_LMS.md).
- [Resultados e fechamento AUD-01/C0-01](docs/evidencias/FECHAMENTO_AUD01_C001.md).
- [Requisitos de homologação C0-09](docs/evidencias/C0-09-CHECKLIST.md).

Não versionar .env, credenciais, bancos, venv, node_modules ou dist. Preservar public/scorm e .htaccess: SCORM deve escapar do fallback React. Os comandos de teste não fazem deploy.
