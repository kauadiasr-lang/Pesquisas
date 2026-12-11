# Roteiro de teste em celular real (≈15 min)

Instale `Orbitforge-<versão>-debug.apk` (permita "fontes desconhecidas"). Anote o que falhar e mande a descrição ou uma captura.

## Abrir e sistema
- [ ] Abre em < 3 s, sem tela branca.
- [ ] Gire o aparelho (retrato ↔ paisagem) no menu, no construtor e em voo: nada se perde.
- [ ] Botão Voltar: fecha menus/telas por nível, nunca sai do jogo no meio de um voo sem aviso.
- [ ] Vá para a tela inicial e volte: o áudio para e retoma; o voo continua.
- [ ] Com notch/recorte: nenhum botão fica escondido sob ele.

## Construtor
- [ ] Arrastar, encaixar, apagar e girar peças com o dedo é preciso.
- [ ] Painel mostra empuxo, TWR e Δv coerentes; avisos aparecem quando TWR < 1.

## Voo
- [ ] Decolar, ligar/desligar motor, separar estágio, girar (SAS), acelerar o tempo.
- [ ] Chegar à órbita baixa (≈ 4500 m/s de Δv); abrir o mapa e ver a órbita.
- [ ] Pousar na Lua com paraquedas/pernas; reentrada com calor.
- [ ] Acoplagem de dois foguetes.
- [ ] Fluidez: anote se houver travadas (modelo do aparelho + quando).

## Comunicações e vários lançamentos (novo)
- [ ] Monte o exemplo "Relé / módulo de estação (antena + porta)" e leve-o à órbita baixa (incline cedo, ~20°; ao circularizar, mantenha a altitude).
- [ ] Com o voo em andamento, vá em MONTAR e toque em Lançar: deve perguntar "Lançar no mesmo mundo" ou "Novo voo". Lance uma segunda nave no mesmo mundo.
- [ ] Leve a segunda nave à Luna: atrás da Luna deve aparecer SEM SINAL (órbita/combustível/Δv somem) e voltar quando a estação der visada; o mapa desenha os elos.
- [ ] Desligue o SAS durante a viagem longa (ele gasta bateria); a bateria baixa gera um aviso.

## Som e vibração
- [ ] Motor, separação, colisão têm som; Ajuda → Vibração liga/desliga e vibra de fato.

## Progresso
- [ ] Feche o app totalmente e reabra: projetos, dinheiro e peças continuam.

Informe: modelo do celular, versão do Android e o que não pareceu bom (mesmo estética).
