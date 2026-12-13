// Gera $OUT/relatorio.md (e relatorio.json) a partir de steps.tsv e dos JSONs de benchmark/estabilidade, se existirem.
const fs = require('fs'), path = require('path'); const [out, ver, code, secs] = process.argv.slice(2);
const rd = f => { try { return fs.readFileSync(path.join(out, f), 'utf8'); } catch (e) { return null; } };
const steps = (rd('steps.tsv') || '').trim().split('\n').filter(Boolean).map(l => { const [n, s, t, d] = l.split('\t'); return { name: n, status: s, secs: +t, detail: d }; });
const J = f => { try { return JSON.parse(rd(f)); } catch (e) { return null; } };
const ok = steps.every(s => s.status === 'PASS'); const L = [];
L.push(`# Orbitforge ${ver} (build ${code}) — relatório de QA`, '', `Resultado: **${ok ? 'APROVADO' : 'REPROVADO'}** · gerado em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · duração ${secs}s`, '',
  '> Ambiente: Chromium sem GPU (renderização por software). Números de desempenho são relativos; o FPS real só vale no celular.', '',
  '## Verificações', '', '| Etapa | Resultado | Tempo | Detalhe |', '|---|---|---|---|');
for (const s of steps) L.push(`| ${s.name} | ${s.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} | ${s.secs}s | ${s.detail} |`);
const b = J('bench.json'); if (b) { L.push('', '## Desempenho (CPU 4× mais lento, DPR 3)', '', '| Cena | Viewport | Mediana | p95 | Pior | fps aprox. | Chamadas canvas/quadro |', '|---|---|---|---|---|---|---|'); for (const r of b.rows) L.push(`| ${r.scene} | ${r.viewport} | ${r.med.toFixed(1)} ms | ${r.p95.toFixed(1)} ms | ${r.max.toFixed(1)} ms | ${r.fps.toFixed(0)} | ${r.calls == null ? '—' : r.calls} |`); }
const st = J('estabilidade.json'); if (st) L.push('', '## Estabilidade', '', `- ${st.summary}`);
const g = J('golden.json'); if (g) L.push('', '## Regressão de física', '', `- ${g.summary}`);
const v = J('visual.json'); if (v) L.push('', '## Regressão visual', '', `- ${v.summary}`);
const r = J('resolucoes.json'); if (r) L.push('', '## Resoluções e controles', '', `- ${r.summary}`);
fs.writeFileSync(path.join(out, 'relatorio.md'), L.join('\n') + '\n'); fs.writeFileSync(path.join(out, 'relatorio.json'), JSON.stringify({ ver, code, ok, steps }, null, 1));
