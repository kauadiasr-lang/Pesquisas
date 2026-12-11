// Acender o primeiro estágio na plataforma deve ligar a aceleração (dica do tutorial: "toque em ESTÁGIO para decolar"); fora da plataforma, aceleração 0 é respeitada.
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []), des = D.designs[0];
const w1 = S.makeWorld(cfg), v1 = S.launch(w1, des); const t0 = v1.throttle; S.stage(w1, v1);
const okPad = t0 === 0 && v1.throttle === 1;
const w2 = S.makeWorld(cfg), v2 = S.launch(w2, des); v2.landed = false; v2.throttle = 0; S.stage(w2, v2);
const okSpace = v2.throttle === 0;
console.log(okPad && okSpace ? 'OK   ignite' : 'FAIL ignite pad:' + okPad + ' espaço:' + okSpace);
process.exit(okPad && okSpace ? 0 : 1);
