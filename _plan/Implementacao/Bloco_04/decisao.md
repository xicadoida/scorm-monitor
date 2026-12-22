# Decisão do dono · Bloco 04 (login)

Preencher depois de explorar `modelos/login.html`. O planejador lê este arquivo para escrever as fases de código.

- **Estilo escolhido:** **E3** (faixa colorida + corpo branco), nas duas versões (IAClube e evento). A0 serve só de referência do que existe hoje; E1, E2 e E4 (tinta automática e escada de tons) foram descartados. A cor do evento nunca é alterada pelo sistema.
- **Ordem dos elementos:** ⏳ a confirmar. Sem pedido de mudança, vale a ordem original (Logo, E-mail e senha, Esqueci a senha, Confirmação de e-mail, Botões). URL do estado: `#01234-E3-p0.a1.n3.c0.s1111.t12.v0`
- **Interruptores:** regra do dono: **ligado sempre que a lógica permitir**.
  - Bolinha de ambientes: ligada. Pela lógica, só aparece com 2 ou mais ambientes ativos; com 1, some.
  - Rodízio de 3 s: ligado. Pela lógica, só gira com 2 ou mais *outros* ambientes; com 1 outro, a logo fica fixa.
  - Eventos têm logo: ligado. Evento sem logo cai no círculo com a inicial (branco em cor escura, preto em cor clara).
  - Aviso de erro: ligado (painel vermelho centralizado, com campos destacados, quando o login falha).
  - Link de confirmação em duas linhas: **ligado**, sem triângulo de aviso. Texto: "Precisa confirmar seu e-mail?" / quebra de linha / "Enviar link de confirmação".
  - Placa branca atrás da logo do evento: não existe (decisão da rodada 2).
- **Tom base (se E4):** não se aplica (E4 descartado).
- **Aviso no admin ao salvar cor (sim/não):** ⏳ não decidido.
- **Querem mais 3 variantes? (sim/não, e o que mudar):** ⏳ não decidido (implícito: não, já que E3 foi escolhido).
- **Observações:**
  - "Esqueci a senha" e "Confirmação de e-mail" abrem **telas próprias** no mesmo cartão (README), não pop-up. A `Fase_01.md` ainda diz pop-up: ⏳ confirmar qual vale.
  - A bolinha substitui o link "Trocar de ambiente" do Bloco 02, Fase 05.
