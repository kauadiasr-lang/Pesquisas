---
name: 2d-art-direction
description: Direção de arte 2D para o Orbitforge: personagens fofos (astronauta "Escafandrinho"), sprites vetoriais em Canvas, expressões, poses, animação em curva, paleta curta, consistência e controle de qualidade visual. Use ao criar ou alterar qualquer personagem, mascote, retrato, ícone ilustrado ou animação 2D do jogo.
---

# Direção de arte 2D — Orbitforge

Objetivo: uma identidade própria, artesanal e simpática. Não "mais bonito": **menos genérico**.
A imagem de referência do usuário (robô-astronauta ovo, escotilha laranja deslocada, membros cinza-escuros curtos) orienta o estilo. Ela inspira; **não se copia**: proporções, escotilha, antena e expressões são redesenhadas e documentadas aqui.

## 1. Como o projeto desenha (auditoria, resumo)
- Jogo: JS + Canvas 2D em WebView Android. Sem sprites rasterizados nem SVG.
- Peças de foguete: vetoriais em `www/gfx.js` (`drawPart`, y para cima, em metros, contorno `#0e1322`, `lineJoin round`, cache em `ART`).
- UI: HTML/CSS (`style.css`, `menu.js`). Ícones inline.
- **Não existe personagem no jogo ainda.** O único é o esboço em `/tmp/orbitforge-qa/astro/` (fora do repositório).
- Limites: celular fraco, 60 fps, sem dependências novas, sem imagens pesadas. Personagem deve ser **desenhado em código** (curvas) e pré-renderizado em cache quando parado.

## 2. Forma e proporção (o "molde")
Unidade U = largura do corpo. Sempre as mesmas medidas:
- Corpo: cúpula/ovo largo (1,0 U de largura, 1,15 U de altura), base quase reta e arredondada. Nada de gota fina.
- Escotilha: círculo de 0,52 U, deslocado para a direita e para cima do corpo, anel laranja grosso.
- Pernas: 0,2 U de altura, cilindros curtos escuros com sola laranja. Braços: 0,3 U, curvos, mão laranja redonda.
- Mochila escura atrás, antena com bolinha colorida pela especialidade.
- Total: ~2 cabeças de altura (tudo "cabeça"). Silhueta reconhecível a 32 px.

## 3. Traço
- **Um único contorno** escuro `#12151f`, espessura constante = 0,045 U (mesma em tudo, em todos os quadros e tamanhos), pontas e juntas redondas.
- Sem contorno interno duplo. Detalhes internos só com a mesma espessura ou menor, nunca mais grosso.
- Imperfeição controlada: deslocar 1–2% os pontos de controle com um desvio fixo (semente por peça), igual em todos os quadros, para não tremer. O contorno não pode parecer régua.

## 4. Cor (paleta curta, chapada)
| Papel | Cor |
|---|---|
| Contorno | `#12151f` |
| Casco | `#f7eedd` (sombra `#dccfb5`, um único tom) |
| Acento | `#ec8a3a` (sombra `#c9691f`) |
| Membros/mochila | `#3c3f4c` (sombra `#2a2c36`) |
| Vidro | `#10182a`, olhos `#bfe9ff` |
| Especialidade | Piloto `#f0993f`, Engenheira `#7fd0f0`, Cientista `#b78cf0` |
- Cores chapadas. Sombra = **uma** forma plana mais escura, sem degradê.
- Especialidade muda só: bolinha da antena, bolinha do peito, brilho do vidro. Nada mais.
- Contraste mínimo 4,5:1 entre casco e fundo escuro do jogo; vidro escuro contra anel laranja.

## 5. Proibido
Aparência 3D, brilho especular, reflexo metálico, degradê desnecessário, textura, ruído, excesso de detalhes, contornos de espessuras diferentes, cara de plástico, enfeite sem função, estilos misturados entre personagens.

## 6. Rosto (expressões)
Só olhos dentro do vidro, de poucas formas, brilhando em `#bfe9ff`:
- normal: duas cápsulas verticais
- feliz: dois arcos `^ ^`
- assustado: dois círculos
- focado: `> <` / `< >`
- piscando/dormindo: dois traços
Sem boca, sem sobrancelha. Personalidade nos olhos e no corpo. Olhos deslizam dentro do vidro para onde o personagem olha.

## 7. Poses e animação (sempre em curva)
- Nada de segmentos retos: membros são curvas (Bézier quadrática), corpo amassa e estica.
- Princípios: antecipação (agachar antes do pulo), amassa e estica (volume constante: sx·sy ≈ 1), seguir o movimento com atraso (antena, mochila, braços), arco, sobreposição.
- Conjunto mínimo: parado (respira + pisca), andando (ciclo 8 quadros), pulo (agacha, sobe, flutua, aterrissa), amostra, sentado, feliz, assustado.
- Ciclos em 8–12 quadros por segundo equivalentes, mas desenhados por função do tempo (suave em qualquer taxa).
- Ancoragem: pé de apoio fixo no chão; sombra elíptica chata sob o personagem.
- Detalhe que muda de lado entre quadros é defeito (pisca na animação). Verificar todo ciclo.

## 8. Consistência (checklist por quadro)
Mesma espessura de contorno · mesmas proporções · mesma paleta · mesma posição da escotilha, mochila, antena · limbs com mesmo comprimento ± 5% (exceto estiramento intencional).

## 9. Fluxo de trabalho
1. Ler esta Skill e a referência.
2. Desenhar **um** personagem (o piloto) com a função `draw(c,x,y,s,st,t,o)`, parâmetros pela especialidade.
3. Gerar folha de quadros (PNG) e página viva; comparar lado a lado com a referência.
4. Testar legibilidade a 32, 64 e 128 px e em tons de cinza.
5. Só integrar ao jogo depois de aprovação do usuário. Não mexer em física, colisão ou controles. Rodar `tools/verify.sh`.
6. Relatar com evidências (imagens). Dizer o que foi e o que não foi testado (celular real).

## 10. Controle de qualidade (nota 0–2 em cada)
Semelhança de estilo com a referência · legibilidade pequena · consistência · harmonia de cores · qualidade do contorno · naturalidade da animação · personalidade · ausência de "cara de IA" (sem simetria perfeita demais, sem brilho, sem detalhe sem função). Abaixo de 12/16: nova iteração.
