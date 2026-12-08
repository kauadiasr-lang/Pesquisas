# SFS Power & Signal (mod de energia e sinal para Spaceflight Simulator)

Núcleo de simulação **independente do jogo** (C# `netstandard2.1`, compatível com Unity Mono/IL2CPP), com testes.
A ligação com as classes do jogo ainda **não existe**: depende do `libil2cpp.so` / dump de símbolos (ver "Pendências").

## O que o núcleo já faz (29 testes passando)
| Área | Implementado |
|---|---|
| Solar | Fluxo por lei do inverso do quadrado, sombra de planetas, ângulo do painel (fixo/rastreador), painel recolhível |
| Geradores | Solar, **RTG** (decaimento por meia-vida), **célula de combustível** (consome combustível) |
| Baterias | Capacidade, limite de taxa de carga/descarga, carga proporcional entre baterias |
| Consumo | Prioridade (0 = vital), ciclo de uso (RCS só gasta ao disparar), liga/desliga por peça |
| Brownout | Corte por prioridade quando falta energia |
| Time warp | Passos grandes são exatos: bateria esvaziando ou enchendo no meio do passo |
| Sinal | Antenas com alcance (média geométrica entre as duas), **linha de visada** bloqueada por planetas, **relés** (só relé retransmite), atraso por distância, força do link |
| Controle | Sonda sem sinal perde controle; nave tripulada sempre controla; antena sem energia cai |
| Opções | `PowerSettings`: Off / Easy / Normal / Realistic, multiplicadores, sinal opcional |

Rodar: `dotnet run --project tests/SfsPower.Tests`

## Peças afetadas (só o necessário)
- **Existentes no jogo:** Solar Panel, Battery (hoje decorativas, sem lógica).
- **Consumo opcional:** núcleo/sonda, RCS, giroscópio/SAS, luzes.
- **Novas (via Custom Parts):** antena direta, antena relé, RTG, célula de combustível.

## Pendências (precisam do jogo)
1. `config.arm64_v8a.apk` (traz `libil2cpp.so`) para gerar o dump com Il2CppDumper e ver assinaturas reais.
2. Descobrir o mecanismo de ModLoader: no APK há `ModLoader` e `Custom_Scripts_Unsupported`, o que sugere que **scripts não carregam no mobile**. Isso decide se o mod roda como plugin (desktop) ou por patch IL2CPP (mobile).
3. Adaptadores: `SolarPanelModule`, `BatteryModule`, `PowerConsumerModule`, `AntennaModule` ligando as peças às classes `Generator/Battery/Consumer/Antenna`, mais HUD, persistência no save e posições de corpos celestes por frame.
4. Calibrar `SolarReferenceDistance`, `SignalSpeed` e as potências à escala real do jogo.
