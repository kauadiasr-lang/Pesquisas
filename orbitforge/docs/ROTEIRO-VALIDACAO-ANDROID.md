# Roteiro de validação no Android real — Orbitforge 0.32.9 + Etapa 1

> Só você pode executar: o ambiente de nuvem não enxerga o seu aparelho (sem ADB, USB ou emulador). Este roteiro amplia `QA-CELULAR.md`.
> Registre cada item como **APROVADO / REPROVADO / PARCIAL / NÃO TESTADO** e cole o bloco "Resultado" no fim.

## 0. Antes de começar
- **Qual APK testar:** o APK enviado antes (SHA-256 `5069b262…dc02`) é da 0.32.9 **sem** a Etapa 1 (passo fixo). Para validar a Etapa 1 é preciso um APK construído do commit `5682973`.
  Nenhum APK novo foi gerado (proibido nesta fase) — preciso da sua autorização expressa para gerar um APK de **teste**, mesma assinatura, entregue só pelo chat e sem commit.
  Sugestão: instalar primeiro o APK atual (linha de base) e anotar os itens 1–10; depois o APK da Etapa 1 e repetir, para comparar A/B.
- Instalar por cima mantém o save (mesma assinatura). Antes, faça backup se importar: o jogo guarda tudo no armazenamento do WebView.
- Bateria > 50%, brilho médio, modo avião opcional, **outros apps fechados**, modo economia de bateria **desligado**. Anote: modelo, versão do Android, versão do WebView (Play Store → Android System WebView), taxa de atualização da tela (60/90/120 Hz).
- Dica de medição sem PC: Configurações → Opções do desenvolvedor → **Perfil de renderização de GPU → Na tela como barras** (mostra quadros lentos) e, se existir, **Mostrar taxa de atualização**.
- Registre a hora de início e a temperatura aproximada ao início (toque na traseira: fria/morna/quente).

## 1. Inicialização e carregamento
1.1 Abrir o app (toque no ícone → primeira imagem útil): tempo com cronômetro do celular; tela branca? Repita 3× (a frio, após "forçar parada").
1.2 Menu inicial → novo mundo modo **livre** → Construtor → **Lançar**: tempo até a nave aparecer; houve engasgo?

## 2. Movimento, física e passo fixo (atenção à Etapa 1)
2.1 Subida de 1 min com SAS: o movimento é contínuo, sem "pulos" da nave ou do cenário? (visual)
2.2 Ao acelerar/desacelerar o gás, a trajetória prevista e a nave concordam? (físico)
2.3 Telas de 90/120 Hz: o movimento fica tão suave quanto em 60 Hz? Existe "micro-engasgo" periódico (a cada ~1 s)? (visual)
2.4 Órbita: faça uma órbita circular (~100–300 km) e deixe dar 2 voltas em 1×. A órbita fecha, sem deriva visível no apoastro/periastro? (físico)
2.5 Compare as leituras de apoastro/periastro/velocidade com e sem tocar na tela (a leitura não deve mudar por causa do toque).

## 3. Aceleração temporal (warp)
3.1 Em órbita: suba o warp passo a passo (×2, ×5, ×10, ×100…). A nave desliza sem saltos e sem sumir? Ao descer de volta a ×1 há "salto" da nave?
3.2 Aproxime-se da atmosfera com warp alto: o jogo reduz o warp sozinho (aviso)? Houve travada?
3.3 Anote qualquer comportamento estranho (nave tremendo, trajetória "pulando", HUD congelando).

## 4. Pausa e retomada
4.1 Tocar em pausar e em continuar 5×: a nave retoma sem salto nem teleporte?
4.2 Pausar por 1 min e continuar: o tempo perdido não vira "pulo" de simulação (tempo simulado só avança jogando).
4.3 Estágios: **separar um estágio** (ESTÁGIO) em voo: sem salto visual, sem fragmentos estranhos; "Limpar detritos" funciona.

## 5. Troca de corpo e reentrada
5.1 Lua: com warp, vá até a influência da Lua (SOI): a mudança de referencial não causa salto/sumiço da nave? (físico/visual)
5.2 Reentrada: de órbita baixa desça na atmosfera: fogo/plasma aparece; fluidez? tremor de tela excessivo? aquecimento do celular?
5.3 Pouso: toque suave e colisão forte — som, vibração (se ligada), nave pousa estável na superfície em rotação.

## 6. Interface e controles
6.1 **GÁS + giro ao mesmo tempo** (multitoque): os dois respondem sempre? Solte um dedo e confirme que o outro continua.
6.2 Botão **MAPA (`#bmap`)** — largura conhecida 40–42 px (abaixo de 44): acerta de primeira com o polegar? Quantos erros em 10 toques? Em qual orientação?
6.3 **Arrasto/redimensionar painéis** e **CP** (painel recolhido): o painel arrasta sem "pular"? CP recolhido responde ao toque no lugar certo (anote se o ponto de toque parece deslocado)?
6.4 Sobreposição: algum botão coberto por outro, entalhe/câmera ou barra de gestos? (retrato, paisagem, e com o telefone invertido)
6.5 Girar o aparelho durante o voo e dentro do mapa, 3× cada: nada se perde, canvas redimensiona sem esticar?
6.6 Mapa: abrir/fechar 5×, arrastar e zoom (pinça): fluido?

## 7. Áudio e vibração
7.1 Som de motor/estágio/explosão presente? Volume/mudo funciona? Latência perceptível ao tocar ESTÁGIO?
7.2 Vibração (se houver) em colisão/estágio: sente? Em modo silencioso?

## 8. Ciclo de vida
8.1 Botão início → voltar ao jogo (5 s fora): voo continua? som volta? sem salto de tempo?
8.2 Ficar 2 min fora e voltar; depois 10 min fora (sistema pode matar o app): o voo foi salvo/restaurado?
8.3 Receber notificação/ligação durante o voo (se possível).
8.4 Alternar para outro app pelo menu recente e voltar.

## 9. Desempenho (percepção + medições simples)
9.1 Cenas: chão, subida, mapa, órbita, **reentrada** e **frota** (várias naves): fluido / meio travado / muito travado; picos de travada (contar em 1 min).
9.2 Barras de GPU (ver item 0): proporção de barras acima da linha de 16 ms por cena.
9.3 Aquecimento após 5 e 10 min: nada / morno / quente; queda de bateria em 10 min (%).
9.4 Memória: Configurações → Aplicativos → Orbitforge → memória (se disponível) no início e após 10 min jogando; o app foi encerrado pelo sistema?
Referência de simulação (Chromium sem GPU, CPU 4×; **não equivale** ao Android): chão ~33 ms, subida 33–50 ms, mapa 17–33 ms, órbita ~33 ms, reentrada 67–83 ms, frota 67–83 ms (medianas).

## Resultado (copie, preencha e envie; capturas de tela dos problemas ajudam muito)
```
Dispositivo / Android / WebView / Hz da tela:
APK testado (linha de base ou Etapa 1) e versão exibida na Ajuda:
1.1 abrir (s):        1.2 lançar (s):
2.1 movimento:   2.2 trajetória:   2.3 90/120 Hz:   2.4 órbita:   2.5 leituras:
3.1 warp:   3.2 aproximação atmosfera:   3.3 estranhezas:
4.1 pausa:   4.2 pausa longa:   4.3 estágio/detritos:
5.1 troca de corpo:   5.2 reentrada:   5.3 pouso:
6.1 multitoque:   6.2 #bmap (erros/10):   6.3 painéis/CP:   6.4 sobreposição:   6.5 girar:   6.6 mapa:
7.1 áudio:   7.2 vibração:
8.1 sair/voltar:   8.2 fora 2/10 min:   8.3 chamada:   8.4 recentes:
9.1 fluidez por cena:   9.2 barras GPU:   9.3 aquecimento/bateria:   9.4 memória/encerrado:
Observações:
```

## Classificação de problemas (usarei esta régua)
- **Bloqueante:** perda de save, travamento/fechamento, física errada (órbita não fecha, salto de posição real), controle principal inutilizável.
- **Alto:** queda forte de FPS em cena comum, salto visual recorrente, multitoque falhando.
- **Médio:** botão difícil de tocar, glitch visual raro, aquecimento acima do esperado.
- **Baixo:** cosmético.
- Separo sempre **problema físico** (estado da simulação) de **problema só visual** (apresentação/interpolação).
