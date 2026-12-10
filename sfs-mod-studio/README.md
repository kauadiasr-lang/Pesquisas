# SFS Mod Studio (Android)

Aplicativo **offline** para criar mods de Spaceflight Simulator direto no celular. Sem permissão de internet.

## O que faz (v1.2.0)
- **Traduções (formato real do jogo):** carrega o `Example.txt` da pasta `Custom Translations` do próprio jogo (cerca de 996 textos em 39 seções),
  você traduz por seção ou busca, e o app grava `Custom Translations/<Nome>.txt` mudando só as linhas editadas
  (o campo `Language_Name` recebe o nome do idioma). Testado contra o arquivo real.
- **Exportar para o jogo:** grava direto na pasta `Android/media/com.StefMorojna.SpaceflightSimulator` escolhida uma vez (reconhece se é a pasta certa),
  ou salva um ZIP. Não precisa de Shizuku nem de `Android/data`.
- **Texturas (pacote de textura do jogo):** desenhe no editor de pixels (ou importe uma imagem) e o app grava
  `Mods/Custom_Assets/Texture Packs/<Projeto>/{pack_info.txt, Textures/*.png, Color Textures/*.txt}`.
  A estrutura gerada é idêntica à do pacote `Example` que o próprio jogo cria (testada contra os arquivos reais).
  Depois ative o pacote em Carregador de Mods. Pelo guia, no celular pode exigir a versão 1.6+ e as expansões.
- **Projeto:** peças e planetas continuam só no projeto (editor de sprite, ficha de peça, prévia de planeta), **não exportados**.

## Formatos reais do jogo (vistos na pasta do jogo, v1.7.00.0)
Pasta: `Android/media/com.StefMorojna.SpaceflightSimulator/`
| Item | Onde | Formato |
|---|---|---|
| Tradução | `Custom Translations/<Nome>.txt` | INI: `[Seção]` e `    Chave=Texto` |
| Sistema solar | `Custom Solar Systems/<Nome>/Planet Data/<Planeta>.txt` + `Heightmap Data`, `Texture Data`, `Import_Settings.txt`, `Space_Center_Data.txt`, `Version.txt` | JSON em `.txt` |
| Texturas | `Mods/Custom_Assets/Texture Packs/<Nome>/{Color,Shape,Shadow} Textures/*.txt` | JSON que aponta para `.png` |
| Peças | `Mods/Custom_Assets/Parts` | `.pack` feitos no Unity (PC); **não dá para gerar no celular** |

## Próximos passos possíveis
Exportar planetas (formato conhecido, mas o jogo exige o pacote de planetas) e texturas de forma (`Shape Textures`) e sombra, cujos campos não estão documentados.

## Limites
- Só mods de assets funcionam no celular; mods de código (DLL) são só para PC.
- Interface em português (BR). APK com chave de **debug** (instalação manual).
- Testado: compilação, assinatura, manifesto e a interface em navegador com ponte simulada, usando o `Example.txt` real. **Não testado em aparelho real.**

## Compilar
```
export ANDROID_HOME=/opt/android-sdk   # SDK com platform 34 e build-tools 34.0.0
gradle assembleDebug                   # saída: app/build/outputs/apk/debug/app-debug.apk
```

## 1.3.0–1.4.0 — peças reais (.pack) geradas no celular, sem Unity

O jogo carrega peças de arquivos `.pack`: um JSON `{MacBuild, WindowsBuild, AndroidBuild, IOS_Build, CodeAssembly}` cujos
campos são Unity AssetBundles em base64 (o jogo só lê o da plataforma atual). O app agora monta esse arquivo sozinho:

- `tools/make_template.py` + `tools/locate.py` (dev, Python/UnityPy): recortam de um pacote real a prefab mínima de um
  tanque (+ dependências), trocam os campos editáveis por marcadores e registram onde cada um está (`packtpl.js`).
- `app/src/main/assets/www/packgen.js` (runtime, JS no WebView): preenche os campos (nome, descrição, massa, % seca, preço,
  cores, IDs únicos), reescreve o arquivo serializado, envolve num UnityFS 6000.1 sem compressão e gera o `.pack`.
- Exporta para `Mods/Custom_Assets/Parts/<projeto>__<id>.pack`.

Verificado: o arquivo gerado reabre no UnityPy com todos os valores e sem referências quebradas. **Não verificado no jogo**
(sem acesso a um aparelho): se o jogo recusar o pacote, a mensagem aparece em Mods.

1.4.0 acrescenta o **propulsor RCS** (empuxo, ISP, massa, preço) como segunda família de peça. Gerar a família nova:
`python3 tools/make_template.py <pacote_real>/AndroidBuild.bundle <pasta> <tank|rcs>`, `python3 tools/locate.py <fam>` (na `<pasta>`)
e `python3 tools/build_assets.py <pasta>`.

### 1.5.0
Pelo log do próprio jogo (`Logs/*.txt`): ele varre `Mods/Custom_Assets` ("Loading asset packs from: …/Mods/Custom_Assets"), então os `.pack` agora
são gravados nessa pasta (opção para usar `Custom_Assets/Parts`). Nova seção **Diagnóstico do jogo** na aba Exportar: lista as pastas de mods,
mostra `ModsSettings.txt` e as linhas do último log do jogo sobre packs/erros — para descobrir, sem PC, por que um pacote não carregou.
O log também confirma que a conta tem `full_bundle` (necessário para mods).
