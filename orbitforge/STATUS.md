# Orbitforge — estado do projeto (v0.12.0)

## O que está implementado e testado (simulação/navegador)
| Área | Itens | Verificação |
|---|---|---|
| Física | gravidade multi‑corpo (SOI), arrasto com curva de Mach, vento de altitude, CM/CP, aletas, cardan, tombamento, carga lateral, aquecimento de reentrada | `tests/physics, ascent, reentry, chute` |
| RCS e acoplamento | peça RCS (giro sem energia, gasta combustível), porta de acoplamento, botão ACOPLAR/DESACOPLAR, missão *Encontro orbital* | `tests/rcs, dock, dock2`, `tests/ui/dk.js` |
| Foguetes | construtor com encaixe, espelho, rotação, estágios, desacopladores radiais, combustível por estágio, boosters, paraquedas, análise de Δv por estágio | `tests/fuel, radial, legs, hull` + UI |
| Órbitas | mapa, Ap/Pe, Δv de circularização e para a Luna, nós de manobra | `tests/node, luna` |
| Exploração | Terra, Luna, Mira, Nix (com atmosfera) | `tests/luna, nix` |
| Progressão | fundos, custo/recuperação, recompensas, desbloqueio de peças por missão, modo livre | `tests/ui/ec, lk` |
| Qualidade de vida | salvar/retomar voo, pausa, tutorial, dicas, volume, gráficos, pt/en | `tests/ui/*`, `tests/save` |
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
