# Próximos passos:
```
/orquestrador fila [[14, all],[10, all],[12, all],[23, all]] commit=por_bloco
/orquestrador 14 all
/orquestrador 10 all
/orquestrador 12 all
/orquestrador 23 all
/orquestrador 21 all
/planejador Bloco 22: fases do painel de permissões (depois de escolher o visual)
```

# Lista

Rodar agora, nesta ordem (blocos inteiros, nada trava):
1. [Implementar] Bloco 14, Fase 07: a nota só sobe (só backend, sem migração)
2. [Implementar] Bloco 10: Fases 09 a 13 (par, pop-up P6, favoritar, comentários C2.1; a 12 tem migração; a Fase 00 já foi feita e aguarda verificação)
3. [Implementar] Bloco 12: Conta no estilo C6 e várias áreas, 5 fases (a Fase 03 tem migração)
4. [Implementar] Bloco 23: modo admin com a marca, fases 00 a 10 (a 11 espera o retorno do design sobre o cantinho)
5. [Implementar] Bloco 21: baixar o pacote SCORM, fases 03 e 04 (sem migração)

Testar e publicar:
6. [Testar] Bloco 20 no computador, um cargo de cada vez (`_plan/Implementacao/Bloco_20/roteiro_de_teste.md`)
7. [Publicar] Bloco 20: migrações e backend na VPS (ver Bloco X), depois o frontend na Hostinger
8. [Publicar] Blocos 16 e 17: backend do 17 com migração na VPS antes, depois o frontend
9. [Publicar] Bloco 14: backend na VPS, depois o frontend

Precisa de você:
10. [Decisão] Bloco 22: escolher o visual (`_plan/Implementacao/Bloco_22/modelos/painel_permissoes.html`); aí vai para o planejador
11. [Decisão] Bloco 23, dúvidas 1 e 2: funções novas e trilhas (não travam as fases)
12. [Decisão] Bloco 21, dúvida 1: guardar também o .zip enviado (não trava)

Em espera:
13. [Espera] Bloco 11: aguarda ícones do design
14. [Espera] Bloco 18: só depois das outras pendências (roda completo se você liberar)
15. [Espera] VPS: demais deploys e migrações adiados (`_plan/Implementacao/Bloco_X/pendencias_vps.md`)
16. [Bloqueado] Triagem e limpeza, e Bloco X (glossário do modo administrador): só quando não houver mais problema conhecido
