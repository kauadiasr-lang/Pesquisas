# Relatório de validação no Android real — Orbitforge 0.32.9 + Etapa 1

**Estado: NÃO EXECUTADA — nenhum dispositivo Android esteve acessível. Nenhum resultado abaixo foi medido no aparelho.**

## 1. Dispositivo e Android
Não disponível. Verificado em 2026-12-13: sessão em nuvem sem ADB (`adb` não instalado), sem USB (`/dev/bus/usb` ausente), sem emulador (`/dev/kvm` ausente) e sem computador do usuário
anexado (`list_computer_folders` vazio). Plugins `android-cli` e `mobile-tester` estão instalados, mas dependem de um aparelho/emulador alcançável.

## 2. Versão testada
Código: branch `ccr-4e1050e7-99oca6`, commit `5682973` (Etapa 1 preservada: `timestep.js`, `ui.js` com acumulador, `sim.js` inalterado, árvore de trabalho limpa). **Nenhum APK foi gerado a partir desse commit**; o APK
entregue antes (SHA-256 `5069b262…dc02`) é anterior à Etapa 1. Assinatura: certificado `0fec8675…9ee5` (idêntico ao fixado).

## 3. Condições de execução
Nenhuma execução no aparelho. Ver `ROTEIRO-VALIDACAO-ANDROID.md` para as condições previstas.

## 4. Testes (execução no Android)
| Área | Resultado |
|---|---|
| Inicialização e carregamento | NÃO TESTADO |
| Movimento da nave / consistência física | NÃO TESTADO |
| Órbitas e trajetórias | NÃO TESTADO |
| Warp | NÃO TESTADO |
| Pausa e retomada | NÃO TESTADO |
| Separação de estágios | NÃO TESTADO |
| Troca de corpo | NÃO TESTADO |
| Reentrada | NÃO TESTADO |
| Controles por toque / multitoque | NÃO TESTADO |
| Arrasto/redimensionar painéis, CP recolhido | NÃO TESTADO |
| Mapa e interface; orientações | NÃO TESTADO |
| Botão `#bmap` (40–42 px) | NÃO TESTADO (conhecido em simulação: abaixo de 44 px) |
| Áudio e vibração | NÃO TESTADO |
| Minimizar e voltar | NÃO TESTADO |
| Desempenho (fluidez, FPS, memória, aquecimento) | NÃO TESTADO |

## 5. Problemas encontrados no aparelho
Nenhum registrado (não houve execução). Problemas **conhecidos da simulação**, ainda não confirmados nem descartados no Android:
- `#bmap` com 40–42 px de largura (Médio/Baixo, ergonomia).
- Arrasto/CP usam o tamanho de painel de projeto quando recolhido (Médio, interação).
- Interpolação: o desenho fica até 1 passo (16,7 ms) atrás do estado real; sem interpolação em warp > 5 (Baixo, visual; efeito em telas de 90/120 Hz só observável no aparelho).

## 6. Diferenças em relação à simulação
Não avaliável sem o aparelho.

## 7. Desempenho observado
Não medido no Android. Referências da simulação (Chromium sem GPU, CPU 4×, **não equivalentes**): medianas de 17–83 ms conforme a cena (reentrada e frota ~67–83 ms); estabilidade de 10 min sem erros, heap 4,2→5,8 MB.

## 8. Limitações
Sem aparelho: nada de toque real, vibração, áudio, WebView/GPU reais, taxa de atualização, ciclo de vida (pausa pelo sistema), térmica e memória do aparelho.
A simulação não prova comportamento no Android (ver limites no relatório de encerramento da Etapa 1).

## 9. Gravidade
Sem problemas validados no aparelho; ver seção 5 para suspeitos.

## 10. Recomendação
**Não pronta para distribuição.** A Etapa 1 passou em todos os critérios em simulação (65 testes de física, 37 de interface, golden 8/8, visual 21/21, resoluções 63, benchmark sem regressão,
estabilidade de 10 min), mas a aprovação em Android real é requisito e está **pendente**. Diagnóstico honesto: qualidade em simulação boa; qualidade no aparelho desconhecida.

## Como executar (o que preciso de você)
Sem PC, o caminho é pelo celular, seguindo `ROTEIRO-VALIDACAO-ANDROID.md`:
1. Autorize a geração de um APK de teste do commit `5682973` (mesma assinatura, entregue só no chat, sem commit). Hoje não existe APK com a Etapa 1.
2. Instale e execute o roteiro (≈25 min), de preferência também com o APK anterior para comparação A/B.
3. Envie o bloco "Resultado" e capturas de tela; preencho este relatório com os itens APROVADO/REPROVADO/PARCIAL, separando problemas físicos e visuais.
Alternativa com computador: ligar o celular por USB (depuração USB) a um PC com Claude Code e conectar a pasta via Remote Control; assim eu consigo rodar `adb`, capturar `logcat`, `screenrecord` e medir quadros.
