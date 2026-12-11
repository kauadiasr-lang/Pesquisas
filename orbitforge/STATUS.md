# Orbitforge — estado do projeto (v0.16.36)

## O que está implementado e testado (simulação/navegador)
| Área | Itens | Verificação |
|---|---|---|
| Física | gravidade multi‑corpo (SOI), arrasto com curva de Mach, vento de altitude, CM/CP, aletas, cardan, tombamento, carga lateral, aquecimento de reentrada | `tests/physics, ascent, reentry, chute` |
| RCS e acoplamento | peça RCS (giro sem energia + translação ▲◀▶▼ / I J K L, gasta combustível), porta de acoplamento, botão ACOPLAR/DESACOPLAR, SAS ALVO, linha ALVO no HUD, missão *Encontro orbital* | `tests/rcs, dock, dock2, rendezvous, sastarget`, `tests/ui/dk.js, rc.js` |
| Foguetes | construtor com encaixe, espelho, rotação, estágios, desacopladores radiais, combustível por estágio, boosters, paraquedas, análise de Δv por estágio | `tests/fuel, radial, legs, hull` + UI |
| Órbitas | mapa, Ap/Pe, Δv de circularização e para a Luna, nós de manobra | `tests/node, luna` |
| Exploração | Terra, Luna, Mira, Nix (com atmosfera), Eos (lua gelada distante) | `tests/luna, nix, eos` |
| Progressão | fundos, custo/recuperação, recompensas, desbloqueio de peças por missão, modo livre | `tests/ui/ec, lk` |
| Qualidade de vida | salvar/retomar voo, pausa, tutorial, dicas de voo (Max-Q, calor, pouso, estágio vazio), avisos de montagem (TWR, motor sem estágio/combustível), warp limitado na aproximação do solo, áudio suspende em segundo plano, volume, gráficos, pt/en | `tests/ui/*`, `tests/save` |
| Android | ícone adaptativo, release com R8/AAB, ciclo de vida, WebView resiliente | build |

Rodar tudo: `sh tests/run-all.sh` e `NODE_PATH=$(npm root -g) node tests/ui/<teste>.js`.

## Limites conhecidos (honestos)
- **Nunca rodou num aparelho Android real**: desempenho, toque e áudio só foram verificados em Chromium headless (inclusive com CPU 4× mais lenta e emulação de toque).
- O jogo é um WebView (HTML/JS). Para a Play Store funciona, mas o desempenho em aparelhos fracos depende do WebView do sistema.
- Sem tripulação nem múltiplos sistemas solares. Acoplamento só com as duas naves na mesma orientação.
- Áudio é sintetizado (Web Audio), sem arquivos de som profissionais.
- Tradução em inglês é por dicionário (`i18n.js`): texto novo precisa ser adicionado lá.

## Para publicar
Veja `STORE.md` (chave, AAB, ficha, declarações) e `PRIVACY.md`. Arte em `store/`.

## Medição de desempenho (headless, 0.15.11)
- 2000 passos de 1 s simulados (órbita circular de 300 km, uma nave) levam ~26 ms em Chromium headless no container; a altitude permanece constante (órbita circular estável). Não representa um celular real — só indica que o custo da física por passo é baixo.
- Quadros (Chromium headless por software, 412×915 @2x, foguete em voo com motor ligado): ~56 fps em voo e ~60 fps no mapa; pior quadro ~33 ms. Renderização por software no container, portanto não prevê o desempenho de um celular real.
- Progressão verificada em simulação (`tests/feasible.js`, `tests/ascent2.js`): um foguete de 2 estágios só com peças liberadas até "Espaço" (eng_big + tank_xl…) chega à órbita baixa (90×110 km) com piloto automático e ainda sobra ≈4600 m/s de Δv — mais que o necessário para pousar em qualquer lua (≈1150 m/s depois da órbita). Observação de jogabilidade: sem reduzir a aceleração na parte baixa da atmosfera (limite de pressão dinâmica), a cápsula superaquece (1700 K) e a nave é destruída — comportamento intencional da física, mas o tutorial só dá uma dica de aceleração em `h_...` se existir; vale observar se jogadores novos tropeçam nisso.
- `bundleRelease` (R8) reconstruído e compilando sem erros na 0.16.18 (AAB ≈99 KB, sem assinatura — a chave é do dono do projeto, ver `STORE.md`).
- `lintDebug` (Android Lint, 0.16.34): 0 erros, 3 avisos (orientação `fullSensor` é intencional; `setJavaScriptEnabled` necessário; `allowBackup` em Android 12+ pede `dataExtractionRules` se o backup for ativado — decisão do dono do projeto).
