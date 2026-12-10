# SFS Mod Studio (Android)

Aplicativo **offline** para criar mods de Spaceflight Simulator direto no celular. Sem permissão de internet.

## O que faz
- **Projetos** com várias peças, planetas, cores e idiomas; salvamento automático; backup/importação.
- **Peças:** modelos prontos (motor, tanque, paraquedas, escudo, painel solar, bateria, antena, RTG), 18 categorias do jogo,
  módulos (motor, tanque, RCS, paraquedas, calor, acoplamento, separador, roda), editor de sprite em pixel art
  (lápis, borracha, balde, conta-gotas, espelho, desfazer, importar imagem) e ficha com empuxo/peso e Δv estimado.
- **Extensões de energia e sinal** (solar, bateria, gerador, consumo, antena): gravadas como dados no pacote.
- **Planetas:** modelos (rochoso, árido, gigante gasoso, lua), atmosfera, oceanos, nuvens, anéis, órbita, prévia ao vivo.
- **Cores** (paleta, gerar tons) e **Textos** (vários idiomas, chaves automáticas, itens sem tradução).
- **Exportar:** verificação de erros, gravação direta na pasta escolhida (permissão guardada, depois é um toque),
  ou ZIP; atalho para abrir o jogo; **Analisar pacote existente** (relatório de estrutura de um mod que funciona).

## Limites importantes
- **O formato de pacote é experimental.** Ainda não foi confirmado com arquivos reais do jogo. Use "Analisar pacote existente"
  em um mod que já funcione e ajuste o exportador (`buildPack` em `app.js`).
- **Exportação automática** depende do Android: no Android 11+ o sistema pode impedir escolher `Android/data`.
  Nesse caso use "Salvar ZIP" e extraia na pasta do jogo.
- As **extensões de energia/sinal** só têm efeito se o jogo ou outro mod implementar esses sistemas.
- Interface apenas em português (BR). APK assinado com chave de **debug** (instalação manual, fontes desconhecidas).
- Testado: compilação, assinatura, manifesto e a interface em navegador com ponte simulada. **Não testado em aparelho real.**

## Compilar
```
export ANDROID_HOME=/opt/android-sdk   # SDK com platform 34 e build-tools 34.0.0
gradle assembleDebug                   # saída: app/build/outputs/apk/debug/app-debug.apk
```
