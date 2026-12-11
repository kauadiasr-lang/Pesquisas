// Viabilidade da progressão: um foguete de 2 estágios só com peças liberadas até "Espaço" (tank_xl, eng_big...) tem Δv para pousar nas luas distantes e é válido para lançar.
const path = '../app/src/main/assets/www/';
const D = require(path + 'data.js'), S = require(path + 'sim.js');
const cfg = S.buildConfig(D, []), w = S.makeWorld(cfg);
const des = { name: 'Fe', parts: [
  { pid: 'eng_big', x: -2, y: 0, stage: 1 }, { pid: 'tank_xl', x: -2, y: 2, stage: 99 }, { pid: 'tank_xl', x: -2, y: 8, stage: 99 },
  { pid: 'dec', x: -1, y: 14, stage: 2 }, { pid: 'eng_vac', x: -1, y: 15, stage: 2 }, { pid: 'tank_l', x: -1, y: 16, stage: 99 }, { pid: 'tank_l', x: -1, y: 20, stage: 99 }, { pid: 'pod', x: -1, y: 24, stage: 99 }] };
const total = S.stageAnalysis(w, des).reduce((a, r) => a + r.dv, 0);
let launched = true; try { S.launch(S.makeWorld(cfg), des); } catch (e) { launched = false; console.log(e.message); }
// ~4000 m/s até órbita baixa + ~810 transferência + ~160 captura + ~180 pouso (medidos para Eos) + margem de 20%
const need = (4000 + 810 + 160 + 180) * 1.2;
const ok = launched && total > need;
console.log((ok ? 'OK   feasible' : 'FAIL feasible') + ' (Δv total ' + total.toFixed(0) + ' m/s, preciso > ' + need.toFixed(0) + ')');
process.exit(ok ? 0 : 1);
