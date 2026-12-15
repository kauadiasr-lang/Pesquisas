// Entradas malformadas (projeto colado/importado, save corrompido): erro claro, nunca TypeError nem estado NaN
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg); let ok = true; const check = (c, m) => { if (!c) ok = false; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const tryIt = f => { try { return { v: f() }; } catch (e) { return { e }; } };
const bad = [['sem parts', { name: 'x' }], ['parts null', { name: 'x', parts: null }], ['parts objeto', { name: 'x', parts: {} }], ['peça null', { name: 'x', parts: [null] }],
  ['peça sem pid', { name: 'x', parts: [{ x: 0, y: 0 }] }], ['x NaN', { name: 'x', parts: [{ pid: 'pod', x: NaN, y: 0 }] }], ['sem x/y', { name: 'x', parts: [{ pid: 'pod' }] }],
  ['y null', { name: 'x', parts: [{ pid: 'pod', x: 0, y: null }] }], ['projeto null', null]];
for (const [n, d] of bad) {
  const r = tryIt(() => S.validateDesign(w, d));
  check(!r.e && Array.isArray(r.v) && r.v.length === 1 && /Projeto inválido/.test(r.v[0]), 'validateDesign(' + n + '): erro claro (' + (r.e ? r.e.message : r.v && r.v[0]) + ')');
  const l = tryIt(() => S.launch(S.makeWorld(cfg), d));
  check(l.e && /Projeto inválido/.test(l.e.message), 'launch(' + n + '): recusa com mensagem clara');
  check(tryIt(() => S.analyze(w, d)).v === null, 'analyze(' + n + '): null');
  const a = tryIt(() => S.autoStage(w, d)); check(!a.e, 'autoStage(' + n + '): sem exceção');
  const dw = tryIt(() => S.designWarnings(w, d)); check(!dw.e && Array.isArray(dw.v), 'designWarnings(' + n + '): lista');
}
// coordenadas numéricas em texto continuam aceitas (compatibilidade)
check(S.validateDesign(w, { name: 'x', parts: [{ pid: 'pod', x: '-1', y: '0' }] }).length === 0, 'coordenadas "-1"/"0" em texto ainda aceitas');
// projeto válido segue igual
const good = { name: 'ok', parts: [{ pid: 'eng_hawk', x: -1, y: 0, stage: 1 }, { pid: 'tank_l', x: -1, y: 1, stage: 99 }, { pid: 'pod', x: -1, y: 5, stage: 99 }] };
check(S.validateDesign(w, good).length === 0 && S.analyze(w, good) && S.launch(S.makeWorld(cfg), good), 'projeto válido: valida, analisa e lança');
// save corrompido
for (const [n, j] of [['null', 'null'], ['número', '5'], ['sem vessels', '{}'], ['vessel null', '{"vessels":[null]}'], ['parts null', '{"vessels":[{"parts":null}]}'], ['peça null', '{"vessels":[{"parts":[null]}]}']]) {
  const r = tryIt(() => S.restore(cfg, j)); check(r.e && /Save inválido/.test(r.e.message), 'restore(' + n + '): "Save inválido" (' + (r.e ? r.e.message : 'sem erro') + ')');
}
{ const w2 = S.makeWorld(cfg); S.launch(w2, good); const r = tryIt(() => S.restore(cfg, S.snapshot ? S.snapshot(w2) : S.serialize(w2))); check(!r.e && r.v.vessels.length === 1, 'save válido: restaura'); }
process.exit(ok ? 0 : 1);
