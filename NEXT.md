# Próximos passos

Situação em 30/12/2026. O Bloco 26 está rodando (Fase 01 implementada, ainda sem verificação). Não abra outra execução enquanto ele roda.

Quando o 26 terminar:

```
/orquestrador 27
```

Se o 26 parar no meio:

```
/orquestrador fila 26,27 commit=por_bloco
```

O orquestrador pergunta entre as fases (`parar_entre_fases: true` e `aceitar_ressalvas: perguntar` em `.claude/skills/orquestrador/config.yaml`). Para rodar sozinho, mude para `false` e `aceitar`.

# Lista

Rodar, nesta ordem:
1. [Rodando] Bloco 26: cancelar inscrição, 3 fases (a Fase 01 tem migração: `backend/migrate_add_enrollment_source.py`)
2. [Implementar] Bloco 27: revisão das ressalvas, 9 ondas, da mais recente para a mais antiga

Testar e publicar:
3. [Enviar] `git push` da branch `maintenance` (há commits só no computador)
4. [Testar] No computador, o que entrou nos Blocos 18 e 21 a 25; o Bloco 20, um cargo de cada vez (`_plan/Implementacao/Bloco_20/roteiro_de_teste.md`)
5. [Publicar] Backend e migrações na VPS, depois o frontend na Hostinger. A ordem e o que cada bloco exige estão em `_plan/Implementacao/Bloco_X/pendencias_vps.md`

Em espera:
6. [Verificar] Bloco 10, Fase 00: só falta a verificação
7. [Espera] Bloco 11: aguarda os ícones do design
8. [Espera] Triagem e limpeza, e Bloco X (glossário do modo administrador): sob demanda
