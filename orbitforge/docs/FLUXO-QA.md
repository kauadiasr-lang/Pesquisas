# Fluxo de desenvolvimento e QA (100% na nuvem)

Tudo roda no ambiente remoto (Claude Code pelo navegador do celular). Não há computador, USB nem ADB.

## O que existe
| Ferramenta | Para quê | Tempo |
|---|---|---|
| `bash tools/verify.sh` | Sintaxe, versões coerentes, 64 testes de física, 37 de interface, trajetórias de referência (golden), build do APK, assinatura, permissões e relatório | ~2 min |
| `bash tools/verify.sh --all` | Tudo acima + regressão visual, resoluções/controles, benchmark e 10 min de estabilidade | ~30 min |
| `node tools/golden.js [--update]` | 8 cenários de física comparados com a referência (erro máx. 2 mm; hoje é bit a bit idêntico) | 3 s |
| `bash tools/visual-versoes.sh [REV]` | Compara a versão atual com uma revisão git (padrão `24528d0`, 0.32.9) **no mesmo instante simulado** (modo sync; não usa nem altera as referências oficiais) | 40 s |
| `node tools/visual.js [--update]` | 21 capturas (7 telas × 3 viewports) no modo sync (aleatório por quadro, 1/60 s, mesmo instante simulado), limite 0,05% de pixels; refs em `tools/baselines/visual` (originais arquivados em `visual-pre-etapa1`) | 15 s |
| `node tools/resolucoes.js` | 11 resoluções × 5 telas, controles essenciais visíveis/livres, multitoque real, latência do toque | ~1 min |
| `node tools/bench.js [--update-baseline]` | Tempo de quadro por cena/viewport com CPU 4× mais lento e chamadas do canvas | ~10 min |
| `node tools/estabilidade.js --min 10` | Voo contínuo alternando cenários; erros, heap após GC, DOM, ouvintes | 10 min |
| `bash tools/bump.sh X.Y.Z "nota"` | Sobe a versão no gradle, no jogo e no README | 1 s |
| `bash tools/release.sh [--all]` | Verifica, valida o APK e prepara instruções e SHA-256 da entrega | 2–30 min |

Relatórios, APKs e logs ficam **fora do projeto**, em `/tmp/orbitforge-qa/<versão>/` (`relatorio.md`, `relatorio.json`, `logs/`). Referências (golden, visual, benchmark, problemas conhecidos) ficam em `tools/baselines/`.

## Ciclo de uma mudança
1. Você pede a mudança pelo celular.
2. Eu implemento e rodo `tools/verify.sh` (e `--all` antes de entregas grandes).
3. Se algo mudar de propósito (física, visual), atualizo a referência com `--update` e explico **o que mudou e por quê**. Nunca atualizo para "fazer passar".
4. `tools/release.sh` valida o APK. A entrega é **pelo chat** (APKs não vão para o git).
5. Você instala, faz `docs/QA-CELULAR.md` e devolve o bloco de resultado.
6. Os números do seu aparelho viram a meta real; o benchmark da nuvem serve só para detectar regressões relativas.

## Regras de aprovação
- Física: erro de posição ≤ 2 mm e de velocidade ≤ 0,02 mm/s contra a referência (ou mudança justificada e testada).
- Visual: ≤ 0,05% de pixels diferentes por cena.
- Benchmark: tempo médio de quadro não pode piorar mais de 30% (+2 ms) sobre a linha de base.
- Estabilidade: 0 erros; heap < +15 MB e < +60% após GC; nós de DOM < +50%; sem vazamento de ouvintes.
- Resoluções: nenhuma rolagem horizontal; controles de voo visíveis, livres e sem piorar o tamanho conhecido; multitoque correto; toque→imagem: melhor de 7 toques ≤ 35 ms e mediana ≤ 150 ms (o renderizador por software gera quadros lentos isolados de ~120 ms).
- APK: assinatura igual à fixada em `tools/signing-cert.sha256`, só a permissão VIBRATE, versão igual ao gradle/ui/README.

## Limites (honestos)
- Chromium sem GPU: os milissegundos são **relativos**. O benchmark varia ±30% entre execuções; só detecta regressões grandes.
- Sem emulador (não há KVM) nem ADB: nada aqui prova que o APK abre num Android real. O teste no seu celular é o único que cobre WebView, GPU, memória nativa, toque físico e calor.
- A regressão visual e a de física usam referências gravadas por mim; elas provam "não mudou", não "está certo".

## Problema conhecido já registrado (não corrigido nesta etapa)
- O botão de mapa (`#bmap`) tem 40–42 px de largura nas telas de celular (abaixo dos 44 px recomendados). Está em `tools/baselines/resolucoes-conhecidos.json`; qualquer controle novo abaixo de 44 px reprova.
