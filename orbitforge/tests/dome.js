// cúpula de vidro da colônia (Luna): indestrutível; quem cai nela explode, destroços quicam para fora; quem está pousado fica do lado de fora;
// rover dirigindo para a cúpula para na parede, junto da eclusa
const D = require('../app/src/main/assets/www/data.js'), S = require('../app/src/main/assets/www/sim.js');
const cfg = S.buildConfig(D, []); cfg.settings.commsMode = false; let bad = 0, n = 0; const ck = (c, m) => { n++; if (!c) { bad++; console.log('FAIL dome: ' + m); } };
const ROV = { name: 'rv', parts: [{ pid: 'rover_cab', x: -1, y: 1, stage: 99 }, { pid: 'wheel_s', x: -1, y: 0, stage: 99 }, { pid: 'wheel_s', x: 0, y: 0, stage: 99 }] };
const step = (w, s, ctl) => { for (let i = 0; i < s * 20; i++) S.stepWorld(w, 0.05, Object.assign({ rot: 0, drive: 0 }, ctl)); };
const onLuna = (w, v, u) => { const L = w.bodies.luna; v.body = 'luna'; v.landed = true; v.tilt = 0; v.vx = v.vy = 0; v.surf = L.colony.surf + u / L.radius; step(w, 0.2); return L; };
const fOf = (w, L, x, y, Dm) => { const [u, h] = S.domeLocal(w, L, x, y); return (u / Dm.w) ** 2 + (Math.max(h, 0) / Dm.h) ** 2; };
{ // queda sobre a cúpula
  const w = S.makeWorld(cfg), v = S.launch(w, D.designs[0]); const L = w.bodies.luna, Dm = S.domeOf(L);
  ck(Dm && Dm.w > 20 && Dm.h > 10 && Dm.door > 0, 'Luna tem cúpula com eclusa');
  v.body = 'luna'; v.landed = false; const a = L.colony.surf + (L.omega || 0) * w.t, r = L.radius + 50; v.x = r * Math.cos(a); v.y = r * Math.sin(a); v.vx = -4 * Math.cos(a); v.vy = -4 * Math.sin(a); v.ang = a; v.holdAng = a; v.throttle = 0; v.flew = true; v.age = 60; v.charge = v.batCap;
  step(w, 15);
  ck(v.dead && /cúpula/.test(v.reason || ''), 'foguete que cai na cúpula explode (' + v.reason + ')');
  const deb = w.vessels.filter(q => q.debris && !q.dead && q.body === 'luna');
  ck(deb.length > 0 && deb.every(q => fOf(w, L, q.x, q.y, Dm) > 1), 'destroços ficam do lado de fora do vidro (' + deb.map(q => fOf(w, L, q.x, q.y, Dm).toFixed(2)).join(' ') + ')');
}
{ // pousado ao lado: nada acontece; pousado "dentro" (save antigo): vai para fora, inteiro
  const w = S.makeWorld(cfg), v = S.launch(w, D.designs[0]); const L = onLuna(w, v, 55), s0 = v.surf; step(w, 3);
  ck(!v.dead && Math.abs(v.surf - s0) * L.radius < 0.01, 'foguete pousado fora da cúpula não é afetado');
  const w2 = S.makeWorld(cfg), v2 = S.launch(w2, D.designs[0]); const L2 = onLuna(w2, v2, 5), Dm = S.domeOf(L2); step(w2, 1);
  const u2 = (v2.surf - L2.colony.surf) * L2.radius;
  ck(!v2.dead && u2 > Dm.w, 'nave pousada dentro (save antigo) vai para fora, inteira (u = ' + u2.toFixed(1) + ' m)');
}
{ // rover: para na parede, junto da eclusa, e volta a andar para longe
  const w = S.makeWorld(cfg), rv = S.launch(w, ROV); w.active = rv; rv.charge = rv.batCap; const L = onLuna(w, rv, 52), Dm = S.domeOf(L);
  step(w, 30, { drive: 1 }); // direita = ângulo menor = em direção ao centro da colônia
  const u = (rv.surf - L.colony.surf) * L.radius; let near = Infinity; for (const q of S.contactCircles(rv)) near = Math.min(near, Math.abs(S.domeLocal(w, L, q[0], q[1])[0]) - q[2]);
  step(w, 10, { drive: 1 }); const uB = (rv.surf - L.colony.surf) * L.radius;
  ck(!rv.dead && u > Dm.w && Math.abs(uB - u) < 0.2, 'rover para na parede sem quebrar e não atravessa (u = ' + u.toFixed(2) + ' → ' + uB.toFixed(2) + ' m após mais 10 s acelerando)');
  ck(near - Dm.w < Dm.door, 'rover parado na parede está na eclusa (' + (near - Dm.w).toFixed(2) + ' m da borda)');
  step(w, 5, { drive: -1 }); const u2 = (rv.surf - L.colony.surf) * L.radius; ck(u2 > u + 3, 'rover dá ré e se afasta da cúpula');
}
{ // longe da colônia: sem efeito
  const w = S.makeWorld(cfg), v = S.launch(w, D.designs[0]); const L = onLuna(w, v, 3000), s0 = v.surf; step(w, 2); ck(!v.dead && v.surf === s0, 'nave longe da colônia não é afetada');
}
console.log(bad ? 'FAIL dome (' + bad + '/' + n + ')' : 'OK dome (' + n + ' verificações)'); process.exit(bad ? 1 : 0);
