# AV Tanjou (PC Engine CD) — análise para tradução

Estado: **análise estática concluída até onde dá sem emulador. Tradução NÃO feita.**

## Disco
- `AV Tanjou (Japan) (Unl) (Alt 1).chd`, 157 MB, SHA-256 `7059b309aea7b53b2f57793b817bc60247f8fc053d6908806ad1ba1105e14ff4`.
- É PC Engine CD (código HuC6280 em `BOOT.BIN`, `MAIN.BIN` etc.), não Sega Saturn.
- Track 1 em ISO9660 com 33 arquivos; faixas 2–70 são áudio.
- Varredura por assinaturas de vírus não foi possível (servidor do ClamAV bloqueado). Checagem estrutural não achou nada suspeito.

## O que as imagens mostram (`imagens/`)
- `KI01..04.BIN`: gráficos de tiles 4bpp (planar PCE) sem compressão: dígitos, kanji de menu, faixas de texto em kana, arte de personagens. (`ki_a.png`, `ti_sheet.png`)
- `OPEN.BIN`: contém uma fonte kanji/kana em tiles. (`ev_sheet.png`, quarta coluna)
- `EV*`, `VI*`, `SPED`: cenários/fundos; parte em layout ainda não decodificado.
- Não há texto Shift-JIS legível em nenhum arquivo; os diálogos provavelmente são códigos que apontam para a fonte.

## Falta
1. Firmware `gecard.pce` (e `syscard3.pce`) para rodar no Mednafen e capturar telas.
2. Achar a tabela de texto/ponteiros dos diálogos (precisa depurador).
3. Redesenhar tiles em português e gerar patch (xdelta/BPS).

## Ferramentas (`tools/`)
- `extract.py`: extrai os arquivos do .bin/.cue (rodar a partir da pasta com `ext/game.bin`).
- `tiles.py`, `sheet.py`: renderizam um arquivo como tiles 4bpp em PNG.
