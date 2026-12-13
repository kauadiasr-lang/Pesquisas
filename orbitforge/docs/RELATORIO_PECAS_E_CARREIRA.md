# Orbitforge — Relatório de peças, carreira, menu e modo difícil

*Documento de planejamento. **Nada aqui foi implementado ainda**: espero a sua aprovação (ou cortes) antes de mexer no jogo.*

Versão do jogo no momento do relatório: 0.30.18 (build 152).

---

## PARTE 1 — O que cada peça existente faz (74 peças; as tabelas agrupam as principais e as variações de tamanho)

Legenda: **tam** = largura×altura em células · **$** = custo · "libera com" = missão que desbloqueia a peça na carreira (peças sem missão estão sempre liberadas).

### 1.1 Controle (cápsulas e núcleos)
| Peça | Tam | $ | O que faz |
|---|---|---|---|
| Cápsula (`pod`) | 2×2 | 1 500 | Comando tripulado com cone aerodinâmico, bateria 400 Wh, giro (roda de reação interna). Suporta calor até 1 700. |
| Cápsula modular (`pod_flat`) | 2×2 | 1 900 | Igual, mas de topo plano com anel de encaixe: dá para construir *por cima* (laboratório, adaptador, outra cápsula). Bateria 500 Wh. Libera com Decolagem. |
| Núcleo robótico (`probe`) | 1×1 | 700 | Controle sem tripulação: giroscópio pequeno e bateria 120 Wh. Libera com Decolagem. |
| Cabine de rover (`rover_cab`) | 2×1 | 1 500 | Controle compacto para rovers. **É a única peça que comanda rodas.** Libera com "Acima das nuvens". |
| *(Alienígena)* Núcleo Ciclope | 1×1 | 2 200 | Sonda que gira mais, gera 20 W e tem **Pouso assistido** (segura a velocidade de descida sozinha abaixo de 30 km). |

### 1.2 Propulsão
| Peça | Tam | $ | Empuxo / Isp (nível do mar → vácuo) | Notas |
|---|---|---|---|---|
| Motor Fagulha | 1×1 | 650 | 28 kN · 230 → 310 s | Ágil (gimbal 7°), para sondas e pouso. Libera com Decolagem. |
| Motor Hawk | 2×1 | 900 | 190 kN · 240 → 290 s | Uso geral, gimbal 6°. |
| Motor Vácuo | 2×1 | 1 400 | 70 kN · 120 → 380 s | Ótimo no vácuo, fraco na atmosfera. |
| Motor lateral | 1×2 | 520 | 60 kN · 235 → 295 s | Nacele fina para as laterais; gire (R) para empurrar de lado. Libera com "Acima das nuvens". |
| Motor em grupo | 4×1 | 1 700 | 380 kN · 250 → 295 s | Quatro bocais sob um tanque largo. Libera com Espaço. |
| Motor Titã | 4×2 | 3 200 | 620 kN · 270 → 312 s | Primeiro estágio pesado. Libera com Espaço. |
| Motor Colosso | 6×3 | 7 000 | 1 400 kN · 275 → 315 s | Lançador pesado (largura 6). Libera com "Altitude extrema". |
| Motor Íon | 2×1 | 2 600 | 3,5 kN · 200 → **3 200 s** | Empuxo mínimo, eficiência enorme, só no vácuo. Libera com Órbita. |
| Booster sólido (SRB) | 2×4 | 500 | 180 kN · 190 → 215 s | Não desliga; queima até acabar. |
| *(Alien.)* Motor Mastiga-Pedra | 2×2 | 4 500 | 90 kN · 180 s | Queima **pedras** como propelente (sem tanque); o funil se enche sozinho quando pousado (6 kg/s). |

### 1.3 Tanques
| Peça | Tam | $ | Combustível | Notas |
|---|---|---|---|---|
| Tanque fino | 1×3 | 180 | 520 | Sondas e estágios leves. Libera com Decolagem. |
| Tanque pequeno | 2×2 | 300 | 1 100 | |
| Tanque médio | 2×3 | 450 | 1 800 | Libera com Decolagem. |
| Tanque grande / isolado | 2×4 | 600 / 560 | 2 600 / 2 700 | O isolado é só outro visual. |
| Tanque de aço | 4×2 | 650 | 2 900 | Curto e largo. |
| Tanque largo | 4×4 | 1 100 | 6 000 | |
| Tanque gigante | 4×6 | 1 800 | 10 500 | |
| Tanque colossal | 6×6 | 2 800 | 16 000 | Largura 6. |
| Tanque de monopropelente | 1×1 | 160 | 90 | Só abastece o RCS (poupa o combustível dos motores). |
| Depósito de combustível | 2×2 | 1 600 | 6 000 | **Base fixa**: bombeia 150/s para naves pousadas a menos de 25 m que tenham Tomada de recarga (gasta 40 W). Libera com Pouso lunar. |
| *(Alien.)* Tanque-Bomba | 1×3 | 2 800 | 1 000 | Transfere combustível a outra nave a menos de 50 m (botão Bombear). |

### 1.4 Estrutura, adaptadores e aerodinâmica
| Peça | Tam | $ | Função |
|---|---|---|---|
| Ogiva / Ogiva aerodinâmica | 1×2 / 2×3 | 60 / 140 | Reduz o arrasto da ponta (cdMul 0,4 / 0,3). |
| Cone | 2×2 | 80 | Cone simples (arrasto 0,55). |
| Aleta | 1×3 | 150 | Estabiliza o voo na atmosfera (põe o centro de pressão para trás). |
| Adaptadores (2→1, 2→4, 4→2, 6→4) | vários | 60–300 | Mudam a largura entre peças. |
| Anéis de junção 2 e 4 | 2×1 / 4×1 | 30 / 50 | Acabamento estrutural leve. |
| Viga / Coluna estrutural | 4×1 / 1×4 | 40 | Estrutura leve para plataformas, rovers e espaçadores. |
| Base e Ponta de carenagem (2 e 4) | vários | 160–420 | Carenagem: cobre a carga e **se abre** ao acionar o estágio (as metades caem). |
| Escudo térmico | 2×1 | 350 | Protege 90% do calor da reentrada. Libera com "Acima das nuvens". |
| *(Alien.)* Escudo Casca-Rocha | 2×1 | 1 500 | Proteção de 95% que cai para ~60% (placas queimam); botão **Soltar escudo** leva o calor embora. |

### 1.5 Separação e acoplamento
| Peça | Tam | $ | Função |
|---|---|---|---|
| Desacoplador | 2×1 | 100 | Separa estágios (empurrão 2,5). |
| Desacoplador radial | 1×2 | 120 | Solta boosters laterais (empurrão 3,5). |
| Porta de acoplamento | 2×1 | 500 | Acopla duas naves (alinhadas e devagar) e desacopla; a **força de separação** é ajustável (0–10 m/s). Libera com Órbita. |
| *(Alien.)* Garra de Pedra | 2×2 | 3 200 | Captura qualquer nave a <30 m e <1 m/s sem precisar de porta. |

### 1.6 Pouso
| Peça | Tam | $ | Função |
|---|---|---|---|
| Perna de pouso | 1×2 | 150 | +4 m/s de tolerância de impacto por perna, alarga a base de apoio. **Limitação atual:** a perna só *gira para fora* (move-se na horizontal); ela **não estende** em comprimento. |
| Paraquedas pequeno / padrão / grande | 1×1 / 2×1 / 4×1 | 120 / 200 / 480 | Abrem sozinhos abaixo de 5 000 / 6 000 / 7 000 m; área 450 / 1 000 / 4 200. |
| *(Alien.)* Pata-Âncora | 1×2 | 1 200 | Crava garras (botão Ancorar): não escorrega nem tomba e **colhe pedras** (2 kg/s). +9 m/s de tolerância. |

### 1.7 Energia
| Peça | Tam | $ | Função |
|---|---|---|---|
| Bateria / Bateria grande | 2×1 / 2×2 | 150 / 520 | 900 / 3 600 Wh. |
| Painel pequeno / padrão / grande | 2×1 / 3×1 / 5×1 | 120 / 250 / 420 | 110 / 260 / 620 W; dobráveis (botão Abrir/Recolher painéis). |
| Gerador nuclear (RTG) | 1×1 | 1 200 | 110 W constantes, inclusive na sombra. Libera com Órbita. |
| Estação de recarga | 2×2 | 2 400 | Bateria 8 000 Wh que **recarrega a 500 W** naves pousadas a <25 m com Tomada. Libera com Órbita. |
| Tomada de recarga | 1×1 | 150 | Encaixe que permite receber energia/combustível de Estação/Depósito. |
| *(Alien.)* Painel Raio-de-Cristal | 3×1 | 2 400 | Painel que também **emite um feixe** (150 W) para outra nave a <20 km. |

### 1.8 Atitude
| Peça | Tam | $ | Função |
|---|---|---|---|
| Roda de reação | 1×1 | 600 | Giro elétrico (sem combustível). |
| RCS mini / RCS / Anel de RCS | 1×1 / 1×1 / 2×1 | 220 / 400 / 900 | Giro sem energia **e** empuxo linear (direcional ▲◀▶▼) para aproximar e alinhar naves; gastam monopropelente ou combustível. Agora podem ser ligados/desligados no voo. |

### 1.9 Rover
| Peça | Tam | $ | Função |
|---|---|---|---|
| Roda de rover | 1×1 | 380 | 4 kN, 10 m/s, 200 W cada. Só a Cabine de rover comanda; **exige sinal**. |
| Roda grande | 2×2 | 1 100 | 14 kN, 16 m/s, 500 W. |
| Esteira | 2×1 | 1 800 | 22 kN, 6 m/s: lenta e forte. |

### 1.10 Comunicação
| Peça | Alcance | $ | Notas |
|---|---|---|---|
| Antena de rádio (`ant_s`) | 2 500 km | 180 | 6 W. |
| Antena de rover (`ant_rv`) | 8 000 km | 420 | 12 W. |
| Antena parabólica (`ant_l`) | 30 000 km | 900 | 30 W; serve de relé tronco. |
| *(Alien.)* Antena Sussurro | 4 000 km | 1 800 | **Passiva**: funciona com a bateria vazia. |

**Regra do sinal (já existe e foi testada):** o alcance de um enlace é √(alcance A × alcance B). O centro de controle é uma rede global na superfície da Terra (alcance 5 000 km). Corpos no caminho bloqueiam o sinal.

---

## PARTE 2 — Ideias de peças novas (proposta, nada implementado)

Princípio: cada peça tem **um verbo próprio** (algo que nenhuma outra faz), é ligada a um corpo e **só chega ao jogador por missões/contratos daquele corpo**.

### 2.1 Conjunto TERRA — "Fundação" *(completar as 3 missões da Terra)*
1. **Perna telescópica** (3 tamanhos: curta, média, longa). Estende **em comprimento** (animação vertical real), com botão Abrir/Recolher; a altura muda a base de apoio e o limite de tombamento. *Resolve a sua observação de que a perna atual só gira.*
2. **Aleta de grade** (grid fin): superfície móvel que dá controle de atitude *dentro da atmosfera* sem gastar combustível; permite pousar um estágio de volta.
3. **Escudo inflável** (HIAD): escudo térmico leve que ocupa pouco espaço e infla antes da reentrada (proteção 80%, massa baixa).
4. **Sensor de ciência "Barômetro"**: produz dados ao ser ativado (ver 3.5, ciência depende de sinal).

### 2.2 Conjunto LUNA — "Pioneiro lunar" *(completar as missões da Luna)*
1. **Perfurador de regolito**: no solo, extrai pedras/gelo (taxa por energia) para encher um tanque de ISRU.
2. **Refinaria ISRU**: transforma o material do perfurador em combustível (gasta muita energia; combina com Estação de recarga).
3. **Guincho com cabo**: puxa um rover ou carga até 60 m e fixa em outra nave (montar base).
4. **Lançador eletromagnético** (mass driver): lança cargas leves da superfície **sem combustível** (a energia é do painel). Ideal para entregar combustível a uma órbita baixa de corpos de pouca gravidade.
5. **Antena-espelho de cratera**: antena enorme de 12 000 km que só funciona *pousada e aberta*; barata por alcance, mas imóvel.

### 2.3 Conjunto MIRA/FOBA/DIMO (corpos minúsculos) — "Salto"
1. **Arpão de ancoragem**: atira um cabo e prende em corpos de gravidade quase nula (pouso sem motor).
2. **Propulsor de gás frio**: empuxo minúsculo e preciso, sem fio terra, para manobras finas e pouso suave em corpos de gravidade < 0,1.
3. **Mola de salto**: impulsiona o rover para um salto balístico entre pontos (gravidade baixa).

### 2.4 Conjunto NIX / TITÃ (atmosfera densa) — "Voo local"
1. **Rotor**: pás que levantam a nave na atmosfera (drone); alcance limitado por bateria.
2. **Balão de gás**: flutua a uma altitude fixa e permite ficar parado sobre o terreno.
3. **Flutuador**: pouso em lagos de líquido (Titã).

### 2.5 Conjunto VULCANO / SOL — "Calor"
1. **Radiador**: dissipa calor da cápsula (permite ficar mais tempo perto da estrela).
2. **Escudo solar**: tolerância extrema, 1 uso.
3. **Vela solar**: empuxo contínuo e minúsculo sem combustível, proporcional à luz do Sol e ao tamanho; boa para viagens longas e lentas (compatível com o modo difícil).

### 2.6 Conjunto RUSTA — "Deserto"
1. **Turbina de vento**: gera energia no solo em atmosfera fina quando há vento.
2. **Roda de rover de tempestade**: rover com tração extra em terrenos íngremes.

### 2.7 Conjunto JOVO / GLACIA — "Gigantes"
1. **Coletor de gás (scoop)**: em voo baixo na atmosfera de um gigante, **coleta combustível** (reabastece no aerofreio).
2. **Reservatório criogênico**: tanque de longa duração para viagens ao sistema externo.

### 2.8 Peças utilitárias e raras
- **Módulo laboratório**: gera dados científicos que precisam ser **transmitidos** para pagar.
- **Câmera/sismógrafo/espectrômetro**: instrumentos baratos que alimentam contratos de ciência.
- **Plataforma de carga / contêiner**: carga que pode ser entregue num ponto marcado (contratos).
- **Baliza de pouso (beacon)**: marca um ponto no mapa e guia o pouso de precisão (aparece no HUD).
- **Estágio de transferência** (pré-montado, raro): motor + tanque + porta, vendido como conjunto.
- **Reabastecedor orbital** (raro): tanque com porta que reabastece naves acopladas.

> As peças alienígenas atuais (Mastiga-Pedra, Pata-Âncora, Garra de Pedra, etc.) hoje vêm do Joaquim. Se ele for removido temporariamente, elas ficam **fora do jogo** ou podem virar **recompensas raras de contrato** (recomendo a segunda opção).

---

## PARTE 3 — Carreira reformulada

### 3.1 Estrutura: **conjunto de missões por corpo**
Cada corpo tem uma lista curta. **Cada missão paga dinheiro na hora.** Ao completar **todas** as missões do corpo, você ganha o **conjunto exclusivo** (as peças da Parte 2) *e* um bônus de dinheiro.

| Corpo | Missões (pagam separado) | Recompensa do conjunto |
|---|---|---|
| **Terra** | 1) Órbita baixa  2) Órbita alta  3) Pouso/retorno seguro | Fundação (2.1) |
| **Luna** | 1) Órbita baixa  2) Órbita alta  3) Pouso de sonda  4) Dirigir o rover 3 km (com sinal)  5) Pouso tripulado (cápsula) e **retorno à Terra** | Pioneiro lunar (2.2) |
| **Mira, Nix, Eos** (luas da Terra) | órbita baixa · pouso · (rover em Nix) | Salto (2.3) / Voo local (2.4) |
| **Planetas e luas seguintes** | mesma receita: órbita baixa, órbita alta, pouso, rover, tripulada+retorno quando possível | um conjunto por corpo |
| **Rede** (global) | satélite em órbita estável com sinal · relé ligando Luna à Terra · estação com 3 relés | Antenas e módulo de ciência |

Missões **sempre exigem o que fazem sentido**: pouso com sinal confirmado (para valer a missão, os dados precisam chegar à Terra — ver 3.3).

### 3.2 Economia (equilíbrio, para não travar nem ficar fácil)
Referências de hoje: um foguete básico custa ≈ $ 5–8 mil; a carreira começa com $ 40–60 mil.
- Missão de órbita baixa da Terra: **$ 10 mil**; órbita alta: **$ 15 mil**; retorno: **$ 12 mil**. Total da Terra ≈ **$ 37 mil + bônus $ 8 mil** = o suficiente para o primeiro foguete lunar (≈ $ 25–35 mil de peças) **com margem**, sem forçar repetição.
- Cada corpo seguinte paga ≈ 1,5× o anterior (cresce com a distância), sempre cobrindo o foguete necessário **com 20–40% de folga**.
- Perder o foguete nunca zera a carreira: sempre há um contrato barato de fundo (ver 3.4) e, se o saldo cai abaixo do custo do foguete mais barato, um **"Fundo de socorro"** (já existe um mecanismo parecido; vou revisá-lo).

### 3.3 Comunicação **necessária** (proposta de regra)
- **Nave tripulada** (cápsula): sempre controlável (o piloto está a bordo), mas **sem sinal não conta missão nem ciência** (os dados não chegam).
- **Nave não tripulada** (núcleo robótico, rover, satélite): **sem enlace, não responde a comandos** (estagiar, acelerar, girar e dirigir ficam bloqueados); antes de sair do alcance o jogador pode programar o **piloto automático** que já existe (script/assist) como plano B.
- Missões de órbita/pouso/rover só são concedidas **quando o sinal confirma** (telemetria recebida).
- **Ciência** (3.5) só paga quando a transmissão termina (nave ligada, com enlace, por alguns segundos).
- Sugestão extra, opcional: **atraso do rádio** (ida e volta) proporcional à distância; ótimo para o modo difícil, mas torna a Luna mais difícil de operar. *Decisão sua.*

### 3.4 Contratos (separados das missões)
Sempre 3–5 abertos, gerados pelos corpos que você já desbloqueou. Todo contrato respeita a regra **"pagar o foguete + lucro de 20–40%"**.
| Tipo | O que pede | Como é pago |
|---|---|---|
| **Entrega de combustível** | Pousar X kg de combustível num ponto marcado no mapa (Depósito ou tanque pousado perto de uma Tomada) | custo das peças enviadas × 1,25–1,4 + bônus de precisão (<50 m) |
| **Instalar estrutura** | Pousar uma peça específica (ex.: Estação de recarga, antena, Baliza) num ponto do mapa e deixá-la ligada | custo da peça × 1,3 + frete por distância |
| **Satélite / Relé** | Colocar um satélite em órbita (periastro mínimo, sentido) ou manter um enlace entre dois corpos | valor fixo + mensalidade por tempo ligado |
| **Rover** | Dirigir até um ponto marcado e tirar uma amostra | por km |
| **Ciência** | Transmitir leitura de um instrumento em certo corpo/altitude | por tipo de dado |
| **Resgate** | Recuperar uma nave encalhada (acoplar/garra) e trazê-la | alto |
| **Raros** (≈ 5%) | Os mesmos tipos, mas com um **item exclusivo** como recompensa (peças únicas, inclusive as hoje alienígenas) | peça + dinheiro |

**Pontos no mapa**: contratos de pouso marcam um *alvo* no mapa e na tela de voo (seta + distância); a precisão do pouso é a distância ao alvo.

### 3.5 Ciência (nova camada que torna o sinal necessário)
- Instrumentos (barômetro, câmera, sismógrafo, espectrômetro) geram **pacotes de dados** por corpo/altitude.
- Para pagar, o pacote precisa ser **transmitido**: gasta energia, exige enlace e leva tempo (mais longe, mais lento).
- Cada corpo tem um valor próprio (primeiro dado é caro; repetir paga cada vez menos).

---

## PARTE 4 — Menu inicial e mundos salvos

### 4.1 Menu inicial (primeira tela do app)
1. **Continuar** (último mundo)
2. **Novo mundo** → assistente: nome, **tipo** (Sandbox / Carreira / Difícil*), opções (gravidade, custo, desastres: reaproveita as configurações que já existem), semente.
3. **Meus mundos**: lista com nome, tipo, dinheiro/missões, última jogada; renomear, duplicar, exportar, excluir (com confirmação).
4. **Blueprints** (biblioteca compartilhada entre mundos).
5. Ajuda, Ajustes, Sobre.
*Bloqueado até completar o modo normal.

### 4.2 Estrutura de dados
- Cada mundo é um *slot* independente (`orbitforge.world.<id>`), com seu próprio dinheiro, missões, naves, designs e opções.
- Migração: o save atual vira o "Mundo 1" automaticamente (sem perda).
- Backups: o mecanismo atual de cópia de segurança passa a valer por mundo.
- Blueprints ficam **fora** dos mundos (biblioteca global).

### 4.3 "Temporariamente remover a colônia do Joaquim"
- Esconder a colônia, a loja, as peças alienígenas e o texto relacionado por uma **chave** (`COLONIA_ATIVA = false`), **sem apagar o código nem os saves**, para poder voltar depois.
- As peças alienígenas ficam inacessíveis (ou entram como raros de contrato, como sugeri). O reembolso do Joaquim ("voltou à colônia") some.
- *Decisão sua:* o que fazer com as peças alienígenas nesse período?

---

## PARTE 5 — Modo Difícil

**Desbloqueio:** completar **todas as conquistas** do modo normal. Hoje são **37 missões**; contratos aleatórios não contam. Fica registrado no perfil (vale para qualquer mundo).

**O que muda:** tamanho dos planetas × **k** e distâncias entre eles × **k** (aplicando o mesmo fator às órbitas das luas dentro de cada sistema).

Contas rápidas (gravidade de superfície mantida):
| k | Velocidade orbital baixa na Terra | Δv total para órbita (hoje ≈ 4 500) | Razão de massa (Isp 300 s) | Observações |
|---|---|---|---|---|
| 1 (normal) | 2,4 km/s | ≈ 4 500 m/s | ≈ 4,6 | |
| **1,5** | 3,0 km/s | ≈ 5 400 m/s | ≈ 6,3 | foguete ~35% maior |
| **2** | 3,4 km/s | ≈ 6 300 m/s | ≈ 8,6 | exige 3 estágios bem feitos |
| 3 | 4,2 km/s | ≈ 7 800 m/s | ≈ 14 | quase no limite do que as peças permitem |

- **Recomendo k = 2** como "Difícil" (e deixar k = 1,5 como "Difícil leve"); k = 3 cairia perto do impossível, que você pediu para evitar.
- Distâncias × k: a viagem fica mais **longa** (tempo ∝ k^1,5) mas o Δv de transferência *não aumenta*; o desafio vira **tempo e energia**, o que dá valor à Vela solar, ao Íon e às peças de energia.
- **Comunicação:** como as distâncias crescem, o alcance mínimo para falar com a Terra também. A regra de √(A×B) passa a exigir relés e parabólicas, ou o modo difícil fica impossível de comunicar. Duas opções: (a) multiplicar os alcances das antenas por k (mais fácil) ou (b) manter e exigir mais relés (mais difícil, mais divertido). Recomendo (b) com um pequeno bônus de alcance.
- **Recompensas** × ~1,6, para compensar foguetes maiores (sem isso a carreira difícil trava).
- **Pontos a verificar na implementação:** altitude da atmosfera, escala visual do planeta, aquecimento/orbit warp (precisa de mais níveis de aceleração), relevo (escala).

---

## PARTE 6 — Ordem de implementação sugerida (lançamentos separados)

1. **0.31 — Menu e mundos**: menu inicial, vários saves, migração do save atual, chave para esconder o Joaquim.
2. **0.32 — Carreira nova**: missões por corpo com dinheiro separado, conjuntos desbloqueáveis (só os rótulos/estrutura), contratos com ponto no mapa, comunicação necessária, ciência (instrumentos básicos).
3. **0.33 — Conjunto Terra**: perna telescópica (3 tamanhos), aleta de grade, escudo inflável.
4. **0.34 — Conjunto Luna e Mira**: perfurador/ISRU, guincho, lançador, arpão, gás frio.
5. **0.35 — Modo Difícil** (k selecionável) com desbloqueio por conquistas.
6. **0.36+ — Demais conjuntos** (Nix/Titã, Vulcano/Sol, Rusta, Jovo/Glacia) e contratos raros.

## PARTE 7 — Decisões de que preciso de você

1. As peças alienígenas (hoje do Joaquim): **esconder** ou **virar recompensa rara de contrato**?
2. Comunicação: a regra "sem sinal não comanda nave não tripulada" (3.3) **fica assim** ou prefere uma versão mais leve (só ciência e missões dependem do sinal)? Quer o **atraso do rádio**?
3. Dificuldade: **k = 2** (e k = 1,5 como leve) está bom? Recompensas × 1,6?
4. Conquistas para liberar o difícil: **as 37 missões** (sem contratos) basta?
5. Quantos mundos salvos no máximo? (sugiro 10)
6. A economia (3.2): quer valores mais **apertados** (mais desafio) ou mais **generosos**?
7. Quer que eu comece por **0.31 (menu e mundos)** ou prefere começar pelas peças?

*Honestidade: tudo foi planejado/medido só em simulação (o jogo nunca foi testado num aparelho Android real). Os números de Δv e custos acima são estimativas do simulador atual e serão afinados com testes quando implementados.*
