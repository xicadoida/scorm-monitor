# Caso de origem: prévias de um LMS em React/Vite

> **Exemplo, não modelo.** É o projeto em que a `prototipador` nasceu. Serve para ver como fica a seção **Interface e prévias** do `projeto.md` preenchida e quais decisões eram só dele. Nenhum valor daqui vale para outro projeto.

## A seção "Interface e prévias" daquele projeto

| Item | Valor |
|---|---|
| Onde ficam as telas | `src/pages/` e `src/components/` (JSX, muito estilo inline); estilos gerais em `src/App.css` e `src/index.css` |
| Como a tela nasce | aplicação de página única (React/Vite); depende de login e de API, não há HTML de página para referenciar |
| Fonte da marca | `src/styles/theme.js`, objeto `colors`: navy `#152A47`, orange `#EF4923`, orangeHover `#D63F1A`, yellow `#F2B134`, white, pageBackground `#EEF1F6`, textMuted `#94A3B8`; fonte `'Segoe UI', Arial, sans-serif` |
| O que parece marca mas não é | variáveis CSS do `index.css` (`--accent` roxo etc.): vieram do template do Vite |
| Cortes de largura | um só: 1024 px (`@media (max-width: 1024px)`) |
| Prioridade | computador primeiro, celular sempre |
| Fonte do desenho | Figma, com os nós listados em `_plan/figma_links.md`; leitura pelas ferramentas do servidor do Figma (captura e contexto do nó) |
| Pastas que a prévia nunca toca | `src/`, `public/` (principalmente `public/scorm/`), `dist/`, `backend/`, `index.html` |
| Navegador de conferência | Edge: `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |

## O que era decisão só dele

- Larguras conferidas: 1280, 1024 e 500 px, e 375 px por `<iframe>`.
- Variáveis de marca da prévia com os nomes do tema: `--navy`, `--orange`, `--yellow`...
- Destaque do menu flutuante igual ao amarelo da marca (`#F2B134`), que virou o padrão de `--pt-destaque`.
- Hash do estado no formato `#E2-3201-f`.
- `_plan/` ignorado pelo git: a prévia nunca era versionada nem publicada.
- As capturas da conferência iam para fora do repositório porque a raiz já tinha capturas soltas.
