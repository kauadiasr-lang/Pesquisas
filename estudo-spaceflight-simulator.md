# Estudo técnico: Spaceflight Simulator (Android) — v1.7.00.0

Base: análise estática do APK base enviado (sem `libil2cpp.so`) + pesquisa web sobre reclamações e pedidos da comunidade.
Legenda: **[Fato]** observado no APK · **[Inferência]** dedução minha, a validar · **[Web]** vem de reviews/changelogs de loja (anedótico).

## 1. Identificação
| Item | Valor |
|---|---|
| Pacote | `com.StefMorojna.SpaceflightSimulator` |
| Versão | 1.7.00.0 (versionCode 1141) |
| Android | minSdk 23 (6.0), targetSdk 36 |
| Engine | Unity, backend **IL2CPP**, UI com UGUI/TextMeshPro |
| Tamanho dos dados | ~204 MB em `assets/bin/Data` (muitos `.split`) |
| Tipo | Jogo offline/single-player, com contas e serviços online opcionais |

## 2. Como o jogo é organizado [Fato]
Namespaces C# encontrados (nomes preservados em parte):
- **`SFS.Parts` / `SFS.Parts.Modules`** (104 classes). Cada peça é um GameObject com módulos: `EngineModule`, `BoosterModule`, `FuelPipeModule`, `ResourceModule`, `MassModule`, `HeatModule`, `RcsModule`, `ParachuteModule`, `DockingPortModule`, `WheelModule`, `SeparatorBase`, `DetachModule`, `SplitModule`, `MagnetModule`, `LES_Module`, `InteriorModule`, `SkinModule`, `ColorModule`.
- **`SFS.World`**: `Orbit`, `Trajectory`, `PartJoint`, `JointGroup`, `RocketSave`, `WorldSave`, `Stationary`, `TerrainSampler`, `Atmosphere_Physics`, `AeroFormula`.
- **`SFS.World.PlanetModules`**: `Atmosphere_Physics`, `TerrainModule`, `WaterModule`, `FrontCloudsModule`, `RingsModule`, `OrbitModule`, `PostProcessingModule`.
- **`SFS.WorldBase`**: `PlanetData` (formato `Planet_Data_v2.1`), `SolarSystemReference`, `WorldMode`, `Difficulty`.
- **Outros:** `SFS.Translations` (sistema de tradução), `SFS.Tutorials`, `SFS.Sharing`, `SFS.Variables`, `Kepler`, `Double2/Double3`.
- **Ofuscação:** dezenas de classes têm nomes aleatórios de 16 letras (por exemplo em `SFS.World` e `SFS.UI`). Em IL2CPP isso dificulta engenharia reversa e patches.

## 3. Sistemas de jogo [Fato, via strings/localização]
- **Modos:** Sandbox, Career, Challenge (desafios Easy/Medium/Hard/Extreme).
- **Dificuldade:** Normal, Hard, Realistic. Afeta massa seca, massa de motor, ISP e escala dos planetas.
- **Física:** órbitas keplerianas, trajetória, atmosfera e arrasto (`AeroFormula`), calor de reentrada (`HeatModule`, escudo térmico), terreno por chunks.
- **Peças por categoria:** Aero, Boosters, Control, Docking, Electricity, Fairings, Fuel, Ground/Lander/Vacuum Engines, Heat Protection, Landing, Mounts, Parachutes, Staging, Structural, Utility, Wheels.
- **Blueprints:** compartilhamento de foguetes por URL/arquivo (`Blueprint.txt`).
- **Conquistas e missões:** "Planted a flag", "space walk em órbita X", "pousar em Vênus" etc.
- **Conteúdo pago:** Parts Expansion (motores, tanques, vácuo), Planet Packs (Júpiter, Saturno, luas de Saturno, Urano, Netuno, Plutão), skins/cores, sandbox.
- **Mod Loader nativo:** existe `ModLoader` e botão "Mod Loader". Há pastas **Custom Assets, Custom Parts, Custom Skins, Custom Colors, Custom Solar Systems, Custom Translations**. Existe a mensagem `Custom_Scripts_Unsupported`.

### Implicação para o mod [Inferência]
O jogo já suporta **conteúdo customizado por pastas de dados** (peças, skins, cores, traduções, sistemas solares). Esse é o caminho **mais seguro e estável** para o mod: não exige editar código nem reassinar o APK. Scripts customizados aparentam **não ser suportados no mobile**. Custom Solar Systems exigem o Planet Pack comprado ("Planet pack purchase is required to load custom solar systems"); não vou ajudar a contornar isso.

## 4. Stack técnica e privacidade [Fato]
- **SDKs:** Firebase (Analytics, Auth), **Adjust** (atribuição de anúncios), Unity Ads, Unity IAP + Google Play Billing, Google Play Games, login Facebook, Unity Authentication/Player Accounts.
- **Permissões:** INTERNET, BILLING, AD_ID, ACCESS_ADSERVICES_*, POST_NOTIFICATIONS, USE_BIOMETRIC, WAKE_LOCK, RECEIVE_BOOT_COMPLETED.
- **Armazenamento:** código próprio de SAF (`SafFile`/`SafFolder`/`AndroidSAF`) e `AndroidMigration`, ligado ao Scoped Storage do Android 11+.

## 5. Pontos de melhoria

### Tabela de prioridade
| # | Melhoria | Origem | Viabilidade como mod (mobile) | Impacto |
|---|---|---|---|---|
| 1 | Novas peças (motores, tanques, estruturas, solar/baterias) | [Web] pedem mais variedade e peças elétricas | **Alta** via Custom Parts | Alto |
| 2 | Skins/cores adicionais e pacotes de texturas | [Web] cosmética limitada | **Alta** via Custom Skins/Colors | Médio |
| 3 | Tradução nova/revisada (PT-BR etc.) | [Fato] sistema `SFS.Translations` | **Alta** via Custom Translations | Médio |
| 4 | Balanceamento: motores mais fortes, ISP, tanques maiores | [Web] pedem motores mais fortes | **Média**: pelos dados da peça (JSON/assets) | Alto |
| 5 | Novos planetas/luas e ajustes de atmosfera | [Web] pedem mais planetas | **Média**: exige Planet Pack | Alto |
| 6 | Efeitos visuais de reentrada, partículas e escudo | [Web] pedem re-entry effects | **Baixa/Média**: parte em assets, parte em código | Médio |
| 7 | Desafios/missões novas e eventos (chuva de meteoros) | [Web] | **Baixa**: lógica em código IL2CPP | Médio |
| 8 | Estabilidade: crashes, perda de missões ao dar zoom | [Web] queixas recorrentes | **Não é mod**: depende do desenvolvedor | Alto |
| 9 | Melhor descoberta do editor de planetas e UI | [Web] | **Baixa**: UI em código | Baixo/Médio |
| 10 | Multiplayer / cooperação | [Web] | **Inviável** como mod | Alto |
| 11 | Menos anúncios e paywalls | [Web] reclamações de preço | **Fora do escopo**: não ajudo a burlar compras ou anúncios | n/a |

### Detalhes dos principais
1. **Peças novas.** O jogo já tem a arquitetura de módulos (Engine/Fuel/Mass/Heat/Rcs…). Criar uma peça é montar sprite, polígono, módulos e massa. Falta confirmar o formato exato do pacote Custom Parts, que depende de ler os arquivos de exemplo (`READ_ME.txt`, `Example.txt` aparecem nas strings) ou o `Custom_Assets` do jogo instalado.
2. **Balanceamento.** `Difficulty` já expõe multiplicadores (massa seca, massa de motor, ISP, escala). Um mod pode oferecer "perfis" de dificuldade personalizados, ou peças com valores ajustados.
3. **Tradução.** É a tarefa mais simples e entrega rápido. Posso gerar um pacote PT-BR completo assim que tivermos o formato.
4. **Física/visual.** Reentrada, calor e atmosfera estão em módulos de código. Mexer neles exige patch nativo (Il2CppDumper e Frida/Ghidra) e o `libil2cpp.so`, que falta aqui.

## 6. Riscos e limites
- Editar o APK (reassinar) quebra: login Google/Play Games, compras, atualizações da loja e, possivelmente, verificações de integridade.
- Código ofuscado + IL2CPP: patch de lógica é caro e quebra a cada versão.
- Conteúdo de terceiros: respeitar a licença do jogo. Mod só para uso pessoal/offline; sem redistribuir assets do jogo.
- Esta análise é **estática e parcial**: não vi o jogo rodando nem a biblioteca nativa. Os pontos de "melhoria" vindos da web são anedóticos (reviews de loja).

## 7. O que falta para o próximo passo
1. O split `config.arm64_v8a.apk` (traz `libil2cpp.so`) ou o XAPK completo.
2. A pasta de dados do jogo no celular (`Android/data/com.StefMorojna.SpaceflightSimulator/files/`): contém Custom_Assets, saves e exemplos reais de peças.
3. Decidir o tipo de mod (sugiro começar por **peças novas + balanceamento + tradução**, tudo via Custom Assets).

## Fontes
- Páginas da App Store e changelogs do jogo (resultados de busca; cobrem features, queixas e pedidos).
- APK enviado (`AndroidManifest.xml`, `global-metadata.dat`, `globalgamemanagers`, `level*`, `sharedassets*`).
