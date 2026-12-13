// Blueprint: código de compartilhamento (ida e volta, texto em volta, entradas maliciosas)
const BP = require('../app/src/main/assets/www/blueprint.js'), D = require('../app/src/main/assets/www/data.js');
const ids = new Set(D.parts.map(p => p.id)); let bad = 0; const ck = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const des = D.designs[0], code = BP.encode(des), r = BP.decode('Olha meu foguete!\n' + code + '\nvaleu', ids);
ck(code.startsWith('OFBP1:') && r.ok, 'código gerado e lido de dentro de uma mensagem');
ck(r.ok && r.design.parts.length === des.parts.length && r.design.name === des.name && r.dropped === 0, 'ida e volta mantém nome e ' + des.parts.length + ' peças');
ck(r.ok && JSON.stringify(r.design.parts.map(p => [p.pid, p.x, p.y])) === JSON.stringify(des.parts.map(p => [p.pid, p.x, p.y])), 'posições idênticas');
const old = BP.decode(JSON.stringify(des), ids); ck(old.ok && old.design.parts.length === des.parts.length, 'aceita o JSON antigo (Copiar projeto)');
const unk = BP.decode(BP.encode({ name: 'x', parts: [{ pid: 'pod', x: 0, y: 0 }, { pid: 'peça_que_nao_existe', x: 1, y: 1 }] }), ids); ck(unk.ok && unk.dropped === 1 && unk.design.parts.length === 1, 'peça desconhecida é descartada e contada');
ck(!BP.decode(BP.encode({ name: 'x', parts: [{ pid: 'nada', x: 0, y: 0 }] }), ids).ok, 'só peças desconhecidas → erro claro');
ck(!BP.decode('OFBP1:@@@', ids).ok && !BP.decode('lixo qualquer', ids).ok && !BP.decode('', ids).ok && !BP.decode('{"parts":5}', ids).ok, 'entradas inválidas dão erro, sem exceção');
const evil = BP.decode(JSON.stringify({ name: '<img src=x onerror=alert(1)>\u0000', parts: [{ pid: 'pod', x: 1e12, y: -1e12, stage: 1e9, rot: 77, __proto__: { x: 1 }, constructor: 'z', paint: { hull: 'red', __proto__: 'p' } }] }), ids);
ck(evil.ok && !/[<>\u0000]/.test(evil.design.name) && evil.design.parts[0].x === 300 && evil.design.parts[0].y === -300 && evil.design.parts[0].stage === 99 && evil.design.parts[0].rot === 1 && !({}).x, 'nome sanitizado, números limitados, sem poluição de protótipo');
const big = BP.decode(JSON.stringify({ name: 'g', parts: Array.from({ length: 1000 }, (_, i) => ({ pid: 'pod', x: i, y: 0 })) }), ids); ck(big.ok && big.design.parts.length === 400, 'limite de 400 peças');
console.log(bad ? 'FAIL blueprint' : 'OK   blueprint'); process.exit(bad ? 1 : 0);
