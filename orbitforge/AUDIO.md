# AUDIO.md — sons do Orbitforge

Sons gravados, gratuitos para uso comercial **sem crédito obrigatório** (Mixkit Sound Effects Free License e Freesound CC0). Origem: busca com `free_sfx.mjs` (Mixkit e Freesound; Pixabay pediu verificação e foi pulado). Nenhum item é gerado por IA.

Processamento (FFmpeg): corte do silêncio inicial (< -50 dBFS), duração máxima com fade de saída, mono 44,1 kHz, normalizado por som (efeitos -1 a -5 dBFS, loops -6 a -9), MP3 64 kb/s. Os 16 arquivos ficam embutidos em `www/sfx-data.js` (base64, ~390 KB) e decodificam ao primeiro toque. Se faltarem ou falharem, o jogo usa o som procedural antigo.

Reprodução (`audio.js`): variantes sorteadas (cliques, explosões, separação), pitch com variação de ±6%, no máximo 14 vozes e 50 ms mínimos entre repetições do mesmo som, loops de motor (velocidade proporcional ao acelerador), vento (proporcional à pressão dinâmica) e RCS; áudio suspende em segundo plano.

| Chave | Uso | Site | Licença | Título | Autor | Página | Bytes (original → runtime) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `alarm` | alarme (reservado: aviso de perigo) | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Alert alarm | Mixkit | https://mixkit.co/free-sound-effects/alarm/ | 193742 → 14881 |
| `boom` | explosão (variação 1) | Freesound (CC0) | CC0 1.0 (public domain) | large explosion 1 | V-ktor | https://freesound.org/people/V-ktor/sounds/482993/ | 104379 → 26166 |
| `boom2` | explosão (variação 2) | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Explosion hit | Mixkit | https://mixkit.co/free-sound-effects/explosion/ | 256611 → 28465 |
| `clank` | separação de estágio | Freesound (CC0) | CC0 1.0 (public domain) | Metal Clank (Wobbling) | Mish7913 | https://freesound.org/people/Mish7913/sounds/741356/ | 79200 → 8612 |
| `click` | botões (variação 1) | Freesound (CC0) | CC0 1.0 (public domain) | SFX UI Button Click | suntemple | https://freesound.org/people/suntemple/sounds/253168/ | 5844 → 1924 |
| `click2` | botões (variação 2) | Freesound (CC0) | CC0 1.0 (public domain) | menu_click | jackosnb | https://freesound.org/people/jackosnb/sounds/736912/ | 4591 → 1715 |
| `coin` | compra | Freesound (CC0) | CC0 1.0 (public domain) | coin-010 | ilyaShevelev | https://freesound.org/people/ilyaShevelev/sounds/847340/ | 7776 → 1924 |
| `deny` | ação negada (sem fundos) | Freesound (CC0) | CC0 1.0 (public domain) | UI_Wrong_button3.wav | ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/343020/ | 56784 → 6104 |
| `dock` | acoplar e desacoplar | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Gear fast lock tap | Mixkit | https://mixkit.co/free-sound-effects/metal/ | 35813 → 6104 |
| `engine` | motor (loop, velocidade varia com o acelerador) | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Space rocket full power turbine | Mixkit | https://mixkit.co/free-sound-effects/rocket/ | 279589 → 48527 |
| `hiss` | RCS (loop) | Freesound (CC0) | CC0 1.0 (public domain) | Air (or steam) pressure release | brunoboselli | https://freesound.org/people/brunoboselli/sounds/457294/ | 405723 → 40586 |
| `ignite` | ignição ao acionar estágio | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Rocket engine ignition rumble | Mixkit | https://mixkit.co/free-sound-effects/discover/rocket-engine-rumble/ | 377486 → 26166 |
| `lock` | separação / acoplar (variação) | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Gear metallic lock sound | Mixkit | https://mixkit.co/free-sound-effects/metal/ | 35603 → 6940 |
| `ok` | missão / contrato cumprido | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Interface hint notification | Mixkit | https://mixkit.co/free-sound-effects/notification/ | 49848 → 8612 |
| `thud` | pouso | Freesound (CC0) | CC0 1.0 (public domain) | FX METAL CLANKING ON CONCRETE 501.wav | metrostock99 | https://freesound.org/people/metrostock99/sounds/345080/ | 69026 → 7776 |
| `wind` | vento / ar (loop, cresce com a pressão dinâmica) | Mixkit | Mixkit Sound Effects Free License (free commercial use, no attribution) | Strong wind loop | Mixkit | https://mixkit.co/free-sound-effects/discover/wind-loop/ | 430323 → 64618 |

## Pendências
- `alarm` está no pacote e na API (`OFAudio.sfx('alarm')`), mas ainda não está ligado a nenhum aviso de perigo no jogo.
- Faltam sons próprios para: itens alienígenas (bomba, raio, garra, âncora), colônia e abertura/fechamento de painéis. Hoje eles usam o clique e a compra.
- Música: não há.
- Não ouvido num aparelho real; níveis e cortes foram ajustados só por medição (picos) e podem precisar de ajuste de ouvido.
