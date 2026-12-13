# QA visual determinístico entre versões (modo `sync`)

## Problema
A comparação visual de 21 cenas reprovava 6 cenas (reentrada ×3: 9–11%; mapa ×3: 0,06–0,09%) após a Etapa 1 (passo fixo), embora a física estivesse idêntica
(golden 8/8). Investigação (reentrada, 390×844, mesmo tempo simulado):

| Hipótese | Resultado |
|---|---|
| Atraso de tempo simulado (12,7 ms = 94 m a 7,4 km/s) | Real, mas pequeno: antigo livre × antigo no mesmo `t` = 0,376% |
| Interpolação visual | ~0,1% na reentrada; ~0,04% no mapa (nave desenhada até 1 passo atrás do estado real — comportamento desejado) |
| **Sequência de `Math.random`** | **Causa dominante.** Antigo com semente A × antigo com semente B = 12,8% (≈ a diferença novo × antigo, 12,8%). Com `Math.random` constante a diferença cai para 0,25% |

Origem da diferença de sorteios (186 no antigo × 182 no novo): `gfx.js:729` sorteia 2 números **por quadro em que a tela treme** (`shk > 0.05`), e a quantidade de
quadros com tremor depende do estado (diferente por 1 passo). Esse deslocamento no fluxo único de `Math.random` muda o desenho de todas as partículas, estrelas e
o deslocamento do tremor. `Math.random` só é usado em `gfx.js` (10 pontos); `sim.js` e `ui.js` não o usam — logo a física nunca é afetada.

## Solução (somente no capturador, o jogo não muda)
`node tools/visual.js --modo sync` instrumenta a página de teste:
1. **Aleatório por quadro:** `Math.random` é re-semeado no início de cada quadro. Sorteios a mais/menos em um quadro não afetam os seguintes.
2. **Relógio alinhado ao passo físico:** o `requestAnimationFrame` recebe carimbos de exatamente 1/60 s (o relógio falso tem quadros de 16 ms, que não casam com 1/60).
   Versão antiga (dt por quadro) e nova (passo fixo) executam a mesma sequência de passos.
3. **Captura no mesmo instante simulado:** após exatamente 90 quadros o laço é parado; o capturador confere `w.t = 90/60 s` (senão a cena falha como "fora de sincronia")
   e confere que rodaram 90 quadros.

Descoberta adicional corrigida no jogo: `timestep.js` perdia um passo quando o dt do quadro diferia de 1/60 s só por ruído de ponto flutuante, e o primeiro quadro do
voo não gerava passo. Agora há tolerância de 1 ns (`EPS`) e o dt do primeiro quadro vem de `F.last`.

## Uso
- **Padrão:** `node tools/visual.js` (modo sync) compara com `tools/baselines/visual/` — referências regravadas (autorizado) a partir do código ORIGINAL da 0.32.9
  (revisão `24528d0`, sem a Etapa 1) com o capturador sync. Origem e condições: `tools/baselines/visual/ORIGEM.md`; hashes em `SHA256SUMS`.
- **Originais preservados:** os 21 PNGs da captura legada estão byte a byte em `tools/baselines/visual-pre-etapa1/` (`SHA256SUMS`, `ORIGEM.md`).
  `--modo legado` ainda os compara (só histórico; reprova após a Etapa 1 por desenho). `--update` no modo legado é recusado.
- Entre versões sem tocar nas referências oficiais: `bash tools/visual-versoes.sh [REV]` / `bash tools/verify.sh --visual-sync[=REV]` (incluído em `--all`).
- Regravar as referências no futuro exige autorização e o mesmo procedimento: extrair o `www` da revisão de origem, `OF_WWW=<pasta> node tools/visual.js --update`, atualizar `ORIGEM.md` e `SHA256SUMS`.

## Garantias verificadas
- Repetir a captura da mesma versão: 21/21, pior 0,000–0,019%.
- Referências novas (0.32.9 original, sync) × originais legadas: 18 cenas idênticas (0,000%); reentrada ×3 diferem 7,8–9,2% (aleatório cosmético e cadência de quadros do capturador legado).
- Mutação: densidade atmosférica +10% → reentrada 6,5–6,9% (reprovada); calor +2% → 0,56–1,06% (reprovada). Diferenças físicas reais continuam detectáveis.
- Limite mantido em 0,05%; nenhum pixel ou região é excluído.
