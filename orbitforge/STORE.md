# Orbitforge — guia de publicação na Google Play

> O Orbitforge é um jogo **original** (código, arte e sons próprios). Não usa código, arte ou nome do Spaceflight Simulator.

## 1. Gerar a chave de assinatura (uma vez, guarde em local seguro — sem ela não dá para atualizar o app)
```
keytool -genkeypair -v -keystore orbitforge-upload.jks -alias orbitforge -keyalg RSA -keysize 2048 -validity 10000
```
Crie `orbitforge/keystore.properties` (NÃO commitar; já está no .gitignore):
```
storeFile=orbitforge-upload.jks
storePassword=SUA_SENHA
keyAlias=orbitforge
keyPassword=SUA_SENHA
```

## 2. Gerar o pacote para a loja (AAB)
```
cd orbitforge
export ANDROID_HOME=/caminho/do/sdk
gradle bundleRelease      # app/build/outputs/bundle/release/app-release.aab
gradle assembleRelease    # APK assinado, para testar
```
Use Play App Signing (recomendado) ao criar o app no Play Console.

## 3. Ficha da loja (rascunho)
**Nome:** Orbitforge — Construa e Voe Foguetes
**Descrição curta (80):** Monte foguetes peça a peça, entre em órbita e explore luas e planetas. Offline.
**Descrição completa:**
Orbitforge é um simulador 2D de foguetes com física realista. Projete naves no hangar, estagie motores e tanques, enfrente atmosfera, vento e gravidade, entre em órbita e viaje pelo sistema solar.

• Construtor com encaixe magnético, espelhamento e rotação de peças
• Física: gravidade, arrasto por Mach, vento, centro de massa/pressão, cardan, aletas, paraquedas
• Combustível por estágio, desacopladores radiais e boosters sólidos
• Mapa orbital com trajetória, apoastro/periastro e foco em corpos
• Clima (chuva, nuvens), ciclo dia/noite, calor de reentrada
• Acoplamento orbital com portas, propulsores RCS e piloto SAS com alvo
• 4 planetas e 10 luas além da Terra para orbitar e pousar (os 2 gigantes gasosos são só de órbita), 39 missões e modo Carreira com fundos e peças desbloqueáveis
• Loja de peças e Oficina de mods (JSON)
• 100% offline, sem anúncios, sem compras, sem coleta de dados

**Categoria:** Jogos › Simulação. **Classificação etária:** Livre (sem violência/conteúdo sensível; confirme no questionário IARC).

## 4. Declarações do Play Console
- Anúncios: **não**. Compras no app: **não**. Permissões: apenas **Vibração** (permissão normal, concedida automaticamente; sem INTERNET).
- Segurança de dados: "O app não coleta nem compartilha dados do usuário". Dados ficam só no aparelho (localStorage).
- Política de privacidade: use `PRIVACY.md` (publique numa URL — ex.: GitHub Pages).
- Público-alvo: 10+ (ou 13+ se preferir evitar políticas de crianças).
- App novo de conta pessoal: a Play exige teste fechado com 12+ testadores por 14 dias antes da produção.

## 5. Materiais gráficos
Já gerados em `orbitforge/store/` (icon-512.png, feature-1024x500.png, shot*.png — capturas do navegador 1280×720; prefira capturas reais do celular). O jogo já tem inglês (automático pelo idioma do aparelho) e a ficha em inglês está na seção 6. Também há 4 capturas em retrato 1080×1920 (`store/phone-1-build.png`, `phone-2-flight.png`, `phone-3-map.png`, `phone-4-missions.png`), geradas pelo jogo rodando em Chromium simulado (360×640 @3×, em inglês, com o aviso de missão escondido; o mapa e as missões vêm de um estado de jogo montado por script, com 6 de 19 missões concluídas, de uma versão antiga: hoje são 39, então regere antes de usar). Servem como reserva — prefira capturas reais do celular antes de publicar.

Lista de requisitos:
- Ícone 512×512 PNG (exporte `ic_bg`+`ic_fg` de `app/src/main/res/drawable`)
- Gráfico de recursos 1024×500
- ≥2 capturas de tela (retrato e/ou paisagem; o jogo funciona nos dois), recomendado 4–8 (tire no celular)

## 6. Ficha em inglês (Store listing — English)
**Title:** Orbitforge — Build & Fly Rockets
**Short description (80):** Build rockets part by part, reach orbit and explore moons and planets. Offline.
**Full description:**
Orbitforge is a 2D rocket simulator with realistic physics. Design craft in the hangar, stage engines and tanks, fight atmosphere, wind and gravity, reach orbit and travel across the solar system.

• Builder with magnetic snapping, mirroring and part rotation
• Physics: gravity, Mach-dependent drag, wind, center of mass/pressure, gimbal, fins, parachutes
• Per-stage fuel, radial decouplers and solid boosters
• Orbital map with trajectory, apoapsis/periapsis and body focus
• Weather (rain, clouds), day/night, re-entry heating
• Orbital docking with ports, RCS thrusters and a target-tracking SAS pilot
• 4 planets and 10 moons beyond Terra to orbit and land on (the 2 gas giants are orbit-only), 39 missions and a Career mode with funds and unlockable parts
• Parts shop and a Workshop for JSON mods
• 100% offline, no ads, no purchases, no data collection

## 7. Notas da versão (campo "O que há de novo", até 500 caracteres cada)

**Português (pt-BR):**
```
Primeira versão do Orbitforge: monte foguetes por encaixe, planeje órbitas e manobras, acople naves, pouse em 10 luas e 2 planetas e cumpra 39 missões na Carreira. Jogue em retrato ou paisagem, com avisos de montagem (TWR, motor sem combustível) e dicas durante o voo. Português e inglês.
```

**English (en-US):**
```
First release of Orbitforge: snap-build rockets, plan orbits and maneuvers, dock ships, land on 10 moons and 2 planets and complete 39 Career missions. Play in portrait or landscape, with build warnings (TWR, engine without fuel) and in-flight tips. Portuguese and English.
```

## Nível de API alvo
O projeto compila com `targetSdk 36` (Android 16), exigido pelo Google Play para apps novos desde 31/08/2026. Fonte: https://developer.android.com/google/play/requirements/target-sdk — confira a página antes de enviar, pois o prazo muda todo ano. Falta testar num aparelho/emulador Android 16 (comportamento de tela cheia e botão Voltar preditivo).
