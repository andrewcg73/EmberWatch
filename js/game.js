// Rules and simulation. update(dt) never touches the DOM except through UI.*, so it can be run fast for balancing.
const TOWERS = {
  ballista: { name: 'Ballista', mode: 'bolt', text: 'Fast and accurate against one enemy. Weak against armor.', cost: [70, 75, 160], dmg: [14, 30, 64], rate: [1.1, 1.3, 1.6], range: [6.5, 7.3, 8.2] },
  cannon: { name: 'Cannon', mode: 'lob', text: 'Heavy splash damage. Cannot hit flyers.', cost: [110, 110, 230], dmg: [26, 56, 125], rate: [.55, .6, .7], range: [5.8, 6.3, 7], splash: [1.8, 2.1, 2.5], ground: 1 },
  frost: { name: 'Frost Spire', mode: 'pulse', text: 'Slows everything around it. The Frost Dragon ignores the chill.', cost: [90, 90, 180], dmg: [5, 12, 28], rate: [.9, 1, 1.1], range: [4.2, 4.7, 5.3], slow: [.32, .42, .52] },
  tesla: { name: 'Tesla Coil', mode: 'chain', text: 'Lightning that jumps from enemy to enemy.', cost: [140, 140, 270], dmg: [18, 38, 82], rate: [.9, 1, 1.15], range: [5.2, 5.7, 6.2], chain: [3, 4, 6] },
  ember: { name: 'Ember Mage', mode: 'fire', text: 'Sets enemies alight. Ignores armor and melts ice.', cost: [130, 130, 260], dmg: [12, 26, 55], rate: [.8, .9, 1.05], range: [6, 6.5, 7.2], burn: [13, 28, 62] },
  thorn: { name: 'Thorn Totem', mode: 'pulse', text: ITEM.thorn.text, cost: [60, 65, 140], dmg: [11, 25, 58], rate: [1.1, 1.2, 1.4], range: [2.9, 3.1, 3.4], slow: [.1, .14, .18], ground: 1 },
  obelisk: { name: 'Gilded Obelisk', mode: 'income', text: ITEM.obelisk.text, cost: [120, 110, 190], income: [22, 45, 85], range: [1.4, 1.4, 1.4], max: 3 },
  venom: { name: 'Venom Still', mode: 'lob', text: ITEM.venom.text, cost: [120, 125, 250], dmg: [8, 16, 34], rate: [.6, .65, .75], range: [6, 6.5, 7], splash: [1.7, 2, 2.3], poison: [15, 33, 74] },
  prism: { name: 'Sun Prism', mode: 'beam', text: ITEM.prism.text, cost: [170, 170, 320], dmg: [17, 38, 88], range: [6, 6.6, 7.3] },
  roost: { name: 'Dragon Roost', mode: 'fire', text: ITEM.roost.text, cost: [220, 220, 420], dmg: [36, 78, 170], rate: [.8, .85, .95], range: [6.8, 7.4, 8.2], burn: [12, 26, 58], splash: [1.5, 1.7, 2] }
};
const BASE_TOWERS = ['ballista', 'cannon', 'frost', 'tesla', 'ember'];
const ENEMIES = {
  goblin: { name: 'Goblin', hp: 42, speed: 2.1, gold: 6, h: 1.5, stride: 5 },
  wolf: { name: 'Wolf', hp: 34, speed: 3.6, gold: 6, h: 1.5, stride: 3.6 },
  knight: { name: 'Armored Knight', hp: 125, speed: 1.35, gold: 12, h: 2, armor: .5, stride: 4.5 },
  shaman: { name: 'Shaman', hp: 95, speed: 1.75, gold: 14, h: 2.2, stride: 3 },
  bat: { name: 'Bat', hp: 44, speed: 2.7, gold: 7, h: .8, fly: 2.3, stride: 5 },
  golem: { name: 'Golem', hp: 780, speed: .85, gold: 130, h: 3.4, armor: .3, lives: 8, boss: 1, stride: 2.6 },
  icewolf: { name: 'Ice Wolf', hp: 48, speed: 3.3, gold: 5, h: 1.5, stride: 3.6 },
  dragon: { name: 'The Frost Dragon', hp: 1650, speed: .72, gold: 500, h: 4, armor: .2, lives: 99, boss: 1, stride: 2.6 }
};
// [enemy, count, seconds between, seconds before this group]
const WAVES = [
  [['goblin', 8, 1.2, 0]], [['goblin', 13, .9, 0]], [['wolf', 7, .8, 0], ['goblin', 6, .9, 2]], [['bat', 9, .9, 0]], [['goblin', 10, .7, 0], ['knight', 4, 1.6, 1]],
  [['wolf', 16, .5, 0]], [['shaman', 2, 2, 0], ['goblin', 16, .5, 0], ['knight', 3, 1.4, 1]], [['bat', 14, .6, 0], ['wolf', 9, .5, 1]], [['knight', 10, 1, 0], ['shaman', 3, 1.5, 0]], [['goblin', 10, .5, 0], ['golem', 1, 1, 2]],
  [['wolf', 26, .35, 0]], [['bat', 18, .45, 0], ['knight', 7, .9, 1]], [['knight', 13, .8, 0], ['shaman', 4, 1.2, 0]], [['goblin', 42, .28, 0]], [['golem', 2, 5, 0], ['shaman', 4, 1, 0], ['wolf', 10, .4, 0]],
  [['bat', 30, .32, 0], ['wolf', 16, .35, 0]], [['knight', 22, .6, 0], ['shaman', 5, 1, 0]], [['golem', 2, 4, 0], ['bat', 22, .4, 0]], [['goblin', 24, .25, 0], ['wolf', 16, .3, 0], ['knight', 14, .6, 0], ['bat', 16, .4, 0], ['shaman', 5, .8, 0]], [['dragon', 1, 1, 0], ['icewolf', 10, 1.4, 6]]
];
function waveOf(n) {
  if (n <= 20) return WAVES[n - 1];
  if (n % 20 === 0) return WAVES[19]; if (n % 10 === 0) return [['golem', 2 + (n / 10 | 0), 3, 0], ['shaman', 6, 1, 0]];
  return WAVES[8 + (n * 7) % 11].map(([k, c, i, d]) => [k, Math.round(c * (1 + (n - 20) * .03)), i * .85, d]);
}
const hpMul = w => Math.pow(1.172, Math.min(w, 20) - 1) * Math.pow(1.12, Math.max(0, w - 20));

const G = { gold: 0, lives: 20, wave: 0, state: 'title', towers: [], enemies: [], shots: [], dying: [], queue: [], countdown: 0, kills: 0, film: null, spells: {}, phoenix: null, earned: [0, 0, 0, 0, 0], time: 0, endless: false, checkpoint: null };
const pt = {}, V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const val = (t, k) => { const a = TOWERS[t.k][k]; return a ? a[t.l - 1] : 0; };
const alive = e => !e.dead && !e.film;

function newGame(s) {
  G.towers.forEach(clearTower); G.enemies.forEach(dropEnemy); G.shots.forEach(o => scene.remove(o.mesh)); G.dying.forEach(dropEnemy);
  if (G.phoenix) scene.remove(G.phoenix.mesh);
  Object.assign(G, { gold: 240 + (Save.perk('gold') || 0), lives: 20, wave: 0, state: 'build', towers: [], enemies: [], shots: [], dying: [], queue: [], countdown: 0, kills: 0, film: null, spells: {}, phoenix: null, earned: [0, 0, 0, 0, 0], endless: false });
  frostGoal = 0; cam.film = null; Hero.build();
  if (s) { G.gold = s.gold; G.lives = s.lives; G.wave = s.wave; G.kills = s.kills | 0; G.endless = !!s.endless; s.towers.forEach(t => addTower(t.k, t.c, t.r, t.l, t.spent, t.aim)); }
  checkpoint(); UI.sync();
}
function checkpoint() { G.checkpoint = { gold: G.gold, lives: G.lives, wave: G.wave, kills: G.kills, endless: G.endless, towers: G.towers.map(({ k, c, r, l, spent, aim }) => ({ k, c, r, l, spent, aim })) }; }

/* ---------- Towers ---------- */
const canBuild = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && !pathCells.has(key(c, r)) && !blocked.has(key(c, r)) && !G.towers.some(t => t.c === c && t.r === r);
function addTower(k, c, r, l = 1, spent = TOWERS[k].cost[0], aim = 'first') {
  const t = { k, c, r, l, x: cellX(c), z: cellZ(r), y: 0, cd: 0, yaw: .6, spent, aim, off: 0, resist: 0, recoil: 0, kills: 0, heat: 0, pop: 1 };
  setMesh(t); G.towers.push(t); return t;
}
function clearTower(t) { scene.remove(t.mesh); if (t.ice) scene.remove(t.ice); if (t.beam) scene.remove(t.beam); }
function setMesh(t) {
  if (t.mesh) scene.remove(t.mesh); t.mesh = makeTower(t.k, t.l); t.mesh.position.set(t.x, .06, t.z); t.mesh.userData.tower = t; t.rig = rigOf(t.mesh); t.pop = 1; scene.add(t.mesh);
  if (t.k === 'roost') t.pet = { k: 'dragon', rig: t.rig, stride: 0, age: Math.random() * 9, air: .55, bank: 0, breath: 0, openJaw: 0, neckYaw: 0, aimYaw: 0 };
}
function build(k, c, r) {
  const T = TOWERS[k]; if (!canBuild(c, r) || G.gold < T.cost[0]) return null;
  if (T.max && G.towers.filter(t => t.k === k).length >= T.max) { UI.toast(`Only ${T.max} ${T.name}s at a time`); return null; }
  G.gold -= T.cost[0]; const t = addTower(k, c, r); SFX.play('build'); FX.debris(t.x, .3, t.z, 10, [0xcdbb95, 0x8bb060], 3); FX.wave(t.x, .15, t.z, 1.6, 0xffd08a); return t;
}
function upgrade(t) {
  const c = TOWERS[t.k].cost[t.l]; if (t.l >= 3 || G.gold < c) return false;
  G.gold -= c; t.spent += c; t.l++; setMesh(t); SFX.play('upgrade'); FX.wave(t.x, .2, t.z, 2.2, 0xffc45a, .7); FX.burst(t.x, 1.2, t.z, 26, { color: 0xffc45a, spread: 4, vy: 2, life: .8, size: .4, g: -2 }); return true;
}
const refund = t => Math.round(t.spent * .7);
function sell(t) { G.gold += refund(t); clearTower(t); G.towers.splice(G.towers.indexOf(t), 1); SFX.play('sell'); FX.debris(t.x, .8, t.z, 14, [0xb4b3b0, 0x8a5a36], 3); }

const iceTemplate = PROPS.iceblock();
const iceMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .74, side: THREE.DoubleSide, depthWrite: false });
iceTemplate.traverse(o => { if (o.isMesh) { o.material = iceMat; o.castShadow = false; } });
function disable(t, sec, ice) {
  if (t.resist > 0) return; t.off = Math.max(t.off, sec);
  if (ice && !t.ice) { t.ice = iceTemplate.clone(true); t.ice.position.set(t.x, 0, t.z); t.ice.rotation.y = Math.random() * 6; scene.add(t.ice); SFX.play('freeze'); FX.burst(t.x, 1, t.z, 14, { color: 0xaeeaff, spread: 4, life: .7, size: .5 }); }
}
function crackIce(t) { if (!t.ice) return false; t.off -= 1.3; SFX.play('crack'); FX.debris(t.x, 1.4, t.z, 7, [0xc9f3ff, 0x9be4fa], 4); return true; }

function pickTarget(t, range) {
  let best = null, score = -1e9; const T = TOWERS[t.k] || {};
  for (const e of G.enemies) {
    if (!alive(e) || (T.ground && e.y > .8)) continue; const d = Math.sqrt(dist2(t, e)) - (e.k === 'dragon' ? 1.2 : .2); if (d > range) continue;
    const s = t.aim === 'strong' ? e.hp : t.aim === 'close' ? -d : e.d; if (s > score) { score = s; best = e; }
  } return best;
}
const muzzle = t => (t.rig.muzzle || t.mesh).getWorldPosition(new THREE.Vector3());
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };

function updateTower(t, dt) {
  const T = TOWERS[t.k], g = t.rig;
  t.pop = Math.max(0, t.pop - dt * 3.5); const sq = Math.sin(t.pop * Math.PI) * .18; t.mesh.scale.set(1 + sq, 1 - sq + (1 - t.pop) * 0, 1 + sq);
  t.recoil = Math.max(0, t.recoil - dt * 4); t.resist = Math.max(0, t.resist - dt);
  if (t.off > 0) {
    t.heat = 0; t.lock = null; if (t.beam) t.beam.visible = false;
    t.off -= dt * (t.ice ? Save.perk('thaw') || 1 : 1);
    if (t.off <= 0) { t.off = 0; t.resist = 3; if (t.ice) { scene.remove(t.ice); t.ice = null; FX.debris(t.x, 1.2, t.z, 14, [0xc9f3ff, 0x9be4fa], 5); SFX.play('crack'); } }
    return;
  }
  if (g.spin) { g.spin.rotation.y += dt * (T.mode === 'beam' && t.heat ? 5 : 1.1); if (t.k === 'frost') g.spin.position.y = 1.7 + t.l * .2 + Math.sin(G.time * 2 + t.x) * .08; if (t.k === 'thorn') g.spin.scale.setScalar(1 + t.recoil * .45); }
  if (g.orbit) g.orbit.rotation.y -= dt * 1.4;
  if (t.pet) { t.pet.age += dt; t.pet.breath -= dt; animateEnemy(t.pet, dt); }
  if (T.mode === 'income') return;
  const range = val(t, 'range') * (G.blizzard && t.k !== 'frost' ? .85 : 1);
  t.cd -= dt;
  if (T.mode === 'pulse') {
    if (t.cd <= 0 && pickTarget(t, range)) {
      t.cd = 1 / val(t, 'rate'); t.recoil = 1; const m = t.k === 'frost'; SFX.play(m ? 'frost' : 'hit'); FX.wave(t.x, m ? .4 : .2, t.z, range, m ? 0x9fe6fb : 0xa5d86a, .55);
      for (const e of [...G.enemies]) if (alive(e) && !(T.ground && e.y > .8) && dist2(t, e) < (range + .3) ** 2) { slow(e, val(t, 'slow') + (Save.perk('slow') || 0), 1.7); hurt(e, val(t, 'dmg'), t.k, t); }
    } return;
  }
  const e = pickTarget(t, range);
  if (e && g.yaw) { t.yaw = turn(t.yaw, Math.atan2(e.x - t.x, e.z - t.z), 1 - Math.exp(-dt * 12)); g.yaw.rotation.y = t.yaw; if (t.k === 'ballista') { const h = Math.hypot(e.x - t.x, e.z - t.z); g.pitch.rotation.x = clamp(-Math.atan2(e.y + .5 - 2.1, h), -.7, .6); } }
  if (g.recoil) g.recoil.position.z = -t.recoil * .3; if (g.bolt) g.bolt.visible = t.cd < .25; if (g.arm) g.arm.rotation.x = -t.recoil * .8; if (g.orb) g.orb.scale.setScalar(1 + t.recoil * .5 + Math.sin(G.time * 9 + t.x) * .06);
  if (T.mode === 'beam') {
    if (!e) { t.heat = 0; t.lock = null; if (t.beam) t.beam.visible = false; return; }
    if (t.lock !== e) { t.lock = e; t.heat = 0; } t.heat = Math.min(3.5, t.heat + dt); const p = 1 + t.heat * .7; hurt(e, val(t, 'dmg') * p * dt, t.k, t, true);
    if (!t.beam) { t.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2a8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); scene.add(t.beam); }
    const a = muzzle(t), b = V1.set(e.x, e.y + .7, e.z); t.beam.visible = true; t.beam.position.copy(a).add(b).multiplyScalar(.5); t.beam.lookAt(b); const w = .03 + t.heat * .025; t.beam.scale.set(w, w, a.distanceTo(b)); if (Math.random() < .4) FX.spark(e.x, e.y + .7, e.z, { color: 0xffc46a, spread: 3, size: .35, life: .3 }); return;
  }
  if (!e || t.cd > 0) return;
  t.cd = 1 / val(t, 'rate'); t.recoil = 1; const from = muzzle(t);
  if (T.mode === 'bolt') { shoot('bolt', from, e, 30, { dmg: val(t, 'dmg'), src: t }); SFX.play('ballista'); }
  else if (T.mode === 'fire') { shoot('fire', from, e, 17, { dmg: val(t, 'dmg'), burn: val(t, 'burn'), splash: val(t, 'splash'), src: t }); SFX.play('ember'); if (t.pet) t.pet.breath = .4; }
  else if (T.mode === 'chain') { zap(from, e, val(t, 'chain'), val(t, 'dmg'), t, 'tesla'); }
  else if (T.mode === 'lob') {
    const time = .62; ROUTE.at(e.d + e.speed * (1 - e.slow) * (e.hold > 0 ? 0 : 1) * time, pt); const m = shotMesh(t.k === 'venom' ? 'venom' : 'ball');
    m.position.copy(from); scene.add(m); G.shots.push({ lob: true, mesh: m, a: from, b: new THREE.Vector3(pt.x, .2 + e.y, pt.z), t: 0, time, dmg: val(t, 'dmg'), splash: val(t, 'splash'), poison: val(t, 'poison'), src: t, k: t.k });
    SFX.play(t.k === 'venom' ? 'ember' : 'cannon'); if (t.k === 'cannon') FX.burst(from.x, from.y, from.z, 12, { color: 0xffa65a, spread: 3, life: .35, size: .7, grow: 1 });
  }
}
function zap(from, e, chain, dmg, src, kind) {
  let p = from, cur = e; const seen = new Set(); SFX.play('tesla');
  for (let i = 0; i < chain && cur; i++) {
    const q = new THREE.Vector3(cur.x, cur.y + .7, cur.z); FX.lightning(p, q, .09 - i * .008); FX.burst(q.x, q.y, q.z, 4, { color: 0x9fe8ff, spread: 5, life: .25, size: .4 }); seen.add(cur); const last = cur; hurt(cur, dmg * Math.pow(.85, i), kind, src); p = q; cur = null; let bd = 3.4 ** 2;
    for (const o of G.enemies) if (alive(o) && !seen.has(o)) { const d = dist2(o, last); if (d < bd) { bd = d; cur = o; } }
  }
}
const shotT = { bolt: PROPS.bolt(), ball: PROPS.ball(), fire: PROPS.fire(), venom: part('shot', [[ico(.19, 1), 0xa9f055, 0, 0, 0, 'glow'], [cyl(.06, .08, .16, 6), C.bone, [0, .2, 0]]]), spark: part('shot', [[ico(.15, 1), 0x9ff5d3, 0, 0, 0, 'glow']]), arc: part('shot', [[torus(.45, .07, 4, 10, 2.4), 0xffd070, [0, 0, 0], [Math.PI / 2, 0, .37], 0, 'glow']]), reap: part('shot', [[torus(.7, .1, 4, 12, 2.6), 0xaef0ff, [0, 0, 0], [Math.PI / 2, 0, .27], 0, 'glow']]) };
const shotMesh = k => shotT[k].clone(true);
function shoot(k, from, e, speed, o) { const m = shotMesh(k); m.position.copy(from); scene.add(m); G.shots.push(Object.assign({ k, mesh: m, e, speed, life: 3, to: new THREE.Vector3(e.x, e.y + .6, e.z) }, o)); }
function splash(x, z, y, r, fn) { for (const e of [...G.enemies]) if (alive(e) && dist2(e, { x, z }) < (r + (e.k === 'dragon' ? 1.2 : .3)) ** 2 && Math.abs(e.y - y) < 2.6) fn(e); }

function updateShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i], m = s.mesh; let done = false;
    if (s.lob) {
      s.t += dt / s.time; const t = Math.min(1, s.t); m.position.lerpVectors(s.a, s.b, t); m.position.y += Math.sin(t * Math.PI) * 2.1; m.rotation.x += dt * 9;
      if (t >= 1 && s.land) { done = true; s.land(); }
      else if (t >= 1) { done = true; const { x, y, z } = s.b, v = s.k === 'venom'; FX.wave(x, .2 + y, z, s.splash, v ? 0x9be84a : 0xffa050, .4); FX.burst(x, .4 + y, z, 18, { color: v ? 0x8fe03c : 0xff9a45, spread: 6, vy: 2, life: .5, size: .8, grow: 1 }); if (!v) { FX.debris(x, .3, z, 6, [0x8a6a52, 0xcaa27a], 4); SFX.play('boom'); }
        splash(x, z, y, s.splash, e => { hurt(e, s.dmg, s.k, s.src); if (s.poison) dot(e, 'poison', s.poison, 4); }); }
    } else {
      s.life -= dt; const e = s.e; if (!e.gone) V1.set(e.x, e.y + (e.k === 'dragon' ? 1.4 : .6), e.z), s.to = (s.to || new THREE.Vector3()).copy(V1);
      const d = V2.copy(s.to).sub(m.position), L = d.length(), st = s.speed * dt; m.lookAt(s.to);
      if (s.k === 'fire') FX.spark(m.position.x, m.position.y, m.position.z, { color: 0xff8030, jit: .15, size: .55, life: .3 }); if (s.k === 'spark') FX.spark(m.position.x, m.position.y, m.position.z, { color: 0x6fe8b8, size: .4, life: .25 });
      if (L <= st + .15 || s.life < 0) {
        done = true; const { x, y, z } = s.to, one = q => { hurt(q, s.dmg * (s.bossX && ENEMIES[q.k].boss ? s.bossX : 1), s.src.k, s.src); if (s.burn) dot(q, 'burn', s.burn, 3); };
        if (s.splash) { FX.wave(x, y, z, s.splash, s.k === 'reap' ? 0xaef0ff : 0xffa050, .35); splash(x, z, e.y, s.splash, one); } else if (alive(e)) one(e);
        FX.burst(x, y, z, 5, { color: s.burn ? 0xff9a45 : s.k === 'spark' ? 0x8ff0c8 : 0xffe9c0, spread: 4, life: .3, size: .4 }); SFX.play('hit');
      } else m.position.addScaledVector(d, st / L);
    }
    if (done) { scene.remove(m); G.shots.splice(i, 1); }
  }
}

/* ---------- Enemies ---------- */
function spawn(k, d = 0) {
  const E = ENEMIES[k], hp = E.hp * hpMul(G.wave), mesh = makeEnemy(k), mats = { std: MAT.std.clone(), metal: MAT.metal.clone() };
  mesh.traverse(o => { if (o.isMesh) { if (o.material === MAT.std) o.material = mats.std; else if (o.material === MAT.metal) o.material = mats.metal; } });
  const e = { k, hp, max: hp, speed: E.speed, armor: E.armor || 0, h: E.h, d, lane: E.boss ? 0 : (Math.random() - .5) * .8, x: 0, y: E.fly || 0, z: 0, yaw: Math.PI / 2, mesh, mats, rig: rigOf(mesh), stride: Math.random() * 6, age: Math.random() * 6, slow: 0, slowT: 0, hold: 0, flash: 0, cast: 0, timer: 3 + Math.random() * 2, grow: 0 };
  if (k === 'dragon') Object.assign(e, { phase: 1, air: 1, y: 3.4, shield: 0, bank: 0, breath: 0, openJaw: 0, neckYaw: 0, aimYaw: 0, timer: 6 });
  mesh.scale.setScalar(.01); scene.add(mesh); G.enemies.push(e); moveEnemy(e, 0); return e;
}
function moveEnemy(e, dt) { ROUTE.at(e.d, pt); e.x = pt.x - pt.dz * e.lane; e.z = pt.z + pt.dx * e.lane; e.want = Math.atan2(pt.dx, pt.dz); }
function slow(e, f, t) { if (e.k === 'dragon') return; if (ENEMIES[e.k].boss) f *= .5; if (f >= e.slow || e.slowT <= 0) e.slow = Math.min(.75, f); e.slowT = Math.max(e.slowT, t); }
function dot(e, k, dps, t) { const c = e[k]; if (!c || c.t <= 0 || dps >= c.dps) e[k] = { dps, t }; else c.t = t; }
function hurt(e, d, kind, src, quiet) {
  if (!alive(e)) return; let m = Save.perk('dmg') && TOWERS[kind] ? Save.perk('dmg') : 1;
  if (kind === 'ballista') m *= 1 - e.armor; else if (['cannon', 'tesla', 'thorn', 'prism', 'hero'].includes(kind)) m *= 1 - e.armor * .5;
  const fire = kind === 'ember' || kind === 'roost' || kind === 'burn' || kind === 'magic';
  if (e.k === 'dragon' || e.k === 'icewolf') m *= fire ? 1.5 : kind === 'frost' ? .3 : 1;
  d *= m; if (!quiet) e.flash = 1;
  if (e.shield > 0) { e.shield -= d * (fire ? 1.6 : 1); if (e.shield <= 0) breakShield(e); return; }
  e.hp -= d; if (e.hp <= 0) kill(e, src);
}
function kill(e, src) {
  e.dead = true; e.gone = true; e.fade = 1; const E = ENEMIES[e.k]; G.enemies.splice(G.enemies.indexOf(e), 1); G.dying.push(e); G.kills++; if (src && src.kills !== undefined) src.kills++;
  const gold = E.gold; G.gold += gold; UI.popup(e.x, e.y + e.h, e.z, '+' + gold); SFX.play('die'); setTimeout(() => SFX.play('coin'), 60);
  const col = { goblin: [0x7fa548, 0x6d4630], wolf: [0x6b6470, 0xa79c9c], knight: [0x8b97ab, 0x7c2433], shaman: [0x3f6b5c, 0xe9dfc6], bat: [0x5a4468, 0x8a4f78], golem: [0x7d7780, 0xffa347], icewolf: [0x8fcbe6, 0xe8f9ff], dragon: [0xa8ecff, 0x2f78b4] }[e.k];
  FX.debris(e.x, e.y + .6, e.z, E.boss ? 50 : 8, col, E.boss ? 7 : 3.5, E.boss ? 2 : 1); FX.burst(e.x, e.y + .7, e.z, 9, { color: 0xffc878, spread: 4, life: .5, size: .5 });
  if (e.k === 'golem') { cam.shake = .5; SFX.play('stomp'); }
  if (e.k === 'dragon') { e.fade = 3.4; frostGoal = 0; G.blizzard = false; G.film = { t: 0, dur: 3.6, kind: 'death', e }; SFX.play('roar'); G.towers.forEach(t => { if (t.ice) t.off = .05; }); }
}
function dropEnemy(e) { scene.remove(e.mesh); e.mats.std.dispose(); e.mats.metal.dispose(); }

function updateEnemy(e, dt) {
  const E = ENEMIES[e.k]; e.grow = Math.min(1, e.grow + dt * 3); e.age += dt;
  if (e.slowT > 0 && (e.slowT -= dt) <= 0) e.slow = 0; e.hold = Math.max(0, e.hold - dt);
  for (const k of ['burn', 'poison']) { const c = e[k]; if (c && c.t > 0) { c.t -= dt; if (Math.random() < dt * 14) FX.spark(e.x, e.y + .7, e.z, { color: k === 'burn' ? 0xff8a35 : 0x93e03f, jit: .6, vy: 1.6, size: .5, life: .4 }); hurt(e, c.dps * (Save.perk('burn') || 1) * dt, k, null, true); if (e.dead) return; } }
  if (e.k === 'dragon') { if (!dragonBrain(e, dt)) return; }
  else if (e.k === 'shaman') { e.cast -= dt; if ((e.timer -= dt) <= 0) { e.timer = 4; e.cast = .7; FX.wave(e.x, .3, e.z, 3.4, 0x74ff9c, .7); for (const o of G.enemies) if (o !== e && alive(o) && !ENEMIES[o.k].boss && dist2(o, e) < 11.5 && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + o.max * .16); FX.burst(o.x, o.y + 1, o.z, 5, { color: 0x74ff9c, spread: 2, vy: 1.5, life: .6, size: .4 }); } } }
  else if (e.k === 'golem') { if (e.cast > 0) { const was = e.cast; e.cast -= dt; if (was > .4 && e.cast <= .4) { SFX.play('stomp'); cam.shake = .45; FX.wave(e.x, .2, e.z, 4.4, 0xffa347, .6); FX.debris(e.x, .2, e.z, 16, [0x8a6a52, 0x7d7780], 5); G.towers.forEach(t => { if (dist2(t, e) < 4.4 ** 2) disable(t, 2.2, false); }); } } else if ((e.timer -= dt) <= 0) { e.timer = 7; e.cast = 1; } }
  const v = e.hold > 0 || (e.k === 'golem' && e.cast > 0) ? 0 : e.speed * (1 - e.slow);
  e.d += v * dt; e.stride += v * dt * E.stride; if (e.hold <= 0 && e.k === 'bat') e.stride += dt * 4; moveEnemy(e, dt);
  if (e.d >= ROUTE.len - .3) {
    e.dead = e.gone = true; e.fade = .3; G.enemies.splice(G.enemies.indexOf(e), 1); G.dying.push(e); G.lives = Math.max(0, G.lives - (E.lives || 1)); SFX.play('leak'); cam.shake = .5; FX.burst(HEART.x, 2.2, HEART.z, 24, { color: 0xff5540, spread: 8, life: .7, size: .7 }); UI.leak();
    if (G.lives <= 0 && G.state !== 'lost') lose();
  }
}
/* ---------- The Frost Dragon ----------
   Phase 1 flies and freezes towers. Phase 2 lands behind ice armor and calls wolves.
   Phase 3 takes off again, faster, in a blizzard that shortens tower range. */
function dragonBrain(e, dt) {
  const f = e.hp / e.max;
  if (e.phase === 1 && f < .66) { e.phase = 2; e.shield = e.shieldMax = e.max * .12; e.timer = 5; SFX.play('roar'); cam.shake = .6; UI.banner('Ice armor!', 'It has landed. Cannons can reach it now, and fire melts the ice.'); for (let i = 0; i < 6; i++) G.queue.push({ k: 'icewolf', t: .6 + i * .7, d: Math.max(0, e.d - 4) }); }
  if (e.phase === 2 && f < .33 && e.shield <= 0) { e.phase = 3; e.speed *= 1.3; e.timer = 2.5; G.blizzard = true; SFX.play('roar'); cam.shake = .9; UI.banner('Blizzard', 'The dragon is enraged. Towers see less far through the snow.'); }
  const wasAir = e.air; e.air = clamp(e.air + dt * (e.phase === 2 ? -.8 : .8), 0, 1); e.y = 3.4 * e.air * e.air * (3 - 2 * e.air);
  if (wasAir > 0 && e.air === 0) { SFX.play('stomp'); cam.shake = .9; FX.wave(e.x, .2, e.z, 5, 0xbfefff, .8); FX.debris(e.x, .2, e.z, 24, [0xc9f3ff, 0x8a6a52], 6); }
  e.bank = mix(e.bank, e.air * clamp(((e.want - e.yaw + Math.PI * 3) % TAU) - Math.PI, -1, 1) * -.6, dt * 3);
  if (Math.random() < dt * 20) FX.spark(e.x, e.y + 1.2, e.z, { color: 0x9fdcff, jit: 3, vy: -.6, size: .5, life: .9 });
  if (e.breath > 0) {
    const t = e.breath; e.breath -= dt; const T = e.prey, m = e.rig.muzzle.getWorldPosition(V1);
    e.aimYaw = clamp(((Math.atan2(T.x - e.x, T.z - e.z) - e.yaw + Math.PI * 3) % TAU) - Math.PI, -1.9, 1.9);
    if (t < 1.4) { V2.set(T.x - m.x, 1 - m.y, T.z - m.z).multiplyScalar(1.9); const n = Math.random() < dt * 60 - 1 ? 4 : 2; for (let i = 0; i < n; i++) FX.spark(m.x, m.y, m.z, { color: 0x8fdcff, vx: V2.x, vy: V2.y, vz: V2.z, spread: 3.5, size: .8, grow: 1.8, life: .52 }); }
    if (t >= .8 && e.breath < .8) G.towers.filter(o => dist2(o, T) < 3.2 ** 2).sort((a, b) => dist2(a, T) - dist2(b, T)).slice(0, e.phase === 3 ? 4 : 3).forEach(o => disable(o, 4.5, true));
  } else {
    e.aimYaw = 0; if ((e.timer -= dt) <= 0) { const near = G.towers.filter(t => t.off <= 0 && t.resist <= 0 && dist2(t, e) < 81); e.timer = e.phase === 3 ? 5 : 7.5; if (near.length) { e.prey = near.reduce((a, b) => b.spent > a.spent ? b : a); e.breath = 1.9; SFX.play('breath'); } }
  } return true;
}
function breakShield(e) { e.shield = 0; SFX.play('shatter'); cam.shake = .8; FX.debris(e.x, 1.6, e.z, 50, [0xc9f3ff, 0x9be4fa, 0xffffff], 8, 1.8); FX.wave(e.x, 1, e.z, 5, 0xdff8ff, .7); UI.banner('Armor shattered', 'Hit it with everything.'); }

function poseEnemy(e, dt) {
  e.yaw = turn(e.yaw, e.want, 1 - Math.exp(-dt * (e.k === 'dragon' ? 2.5 : 9))); e.flash = Math.max(0, e.flash - dt * 7);
  const m = e.mesh; m.position.set(e.x, e.y + .07, e.z); m.rotation.set(0, e.yaw, 0); m.scale.setScalar(e.grow * (e.k === 'dragon' ? 1.05 : 1.08)); animateEnemy(e, dt);
  const chill = e.shield > 0 ? .8 : e.hold > 0 ? .5 : e.slowT > 0 ? .3 : 0, k = e.flash * .5; for (const n in e.mats) e.mats[n].emissive.setRGB(k + chill * .12, k * .85 + chill * .4, k * .7 + chill * .6);
}

/* ---------- The player's wizard ---------- */
const HERO_W = {
  staff: { dmg: 15, rate: 1.3, range: 7.5, shot: 'spark', speed: 20 }, bow: { dmg: 16, rate: 2.2, range: 10, shot: 'bolt', speed: 34 }, hammer: { dmg: 26, rate: 1, range: 7.5, chain: 4 },
  blade: { dmg: 34, rate: 1.1, range: 7.5, shot: 'arc', speed: 17, splash: 1.9, burn: 14 }, scythe: { dmg: 70, rate: 1, range: 8.5, shot: 'reap', speed: 18, splash: 2.3, bossX: 3 }
};
const Hero = {
  k: 'hero', x: cellX(8), z: cellZ(5), aim: 'first', yaw: 2, cd: 0, swing: 0, kills: 0,
  build() {
    if (this.mesh) scene.remove(this.mesh); if (!this.dais) { this.dais = part('dais', [[cyl(.86, .96, .3, 8), 0x6e6a78, [0, .15, 0]], [cyl(.74, .8, .16, 8), 0x9a94a0, [0, .36, 0]], [torus(.68, .035, 5, 8), 0x8ff0c8, [0, .45, 0], [Math.PI / 2, 0, Math.PI / 8], 0, 'glow']]); this.dais.position.set(this.x, 0, this.z); scene.add(this.dais); }
    this.mesh = makeWizard(Save.d.wizard, Save.d.weapon); this.mesh.position.set(this.x, .44, this.z); this.mesh.scale.setScalar(1.12); this.rig = rigOf(this.mesh); scene.add(this.mesh);
  },
  update(dt) {
    const W = HERO_W[Save.d.weapon], g = this.rig; this.swing = Math.max(0, this.swing - dt * 3.5); g.arm.rotation.x = -Math.sin(this.swing * Math.PI) * 1.2; g.body.position.y = Math.sin(G.time * 2.2) * .02; if (g.orbit) g.orbit.rotation.y += dt * 1.6;
    this.cd -= dt; const e = pickTarget(this, W.range); if (!e) return; this.yaw = turn(this.yaw, Math.atan2(e.x - this.x, e.z - this.z), 1 - Math.exp(-dt * 9)); this.mesh.rotation.y = this.yaw;
    if (this.cd > 0) return; this.cd = 1 / W.rate; this.swing = 1; const p = Math.pow(1.13, Math.min(G.wave, 40) - 1), from = g.muzzle.getWorldPosition(new THREE.Vector3());
    if (W.chain) zap(from, e, W.chain, W.dmg * p, this, 'hero'); else { shoot(W.shot, from, e, W.speed, { dmg: W.dmg * p, splash: W.splash, burn: W.burn && W.burn * p, bossX: W.bossX, src: this }); SFX.play(W.burn ? 'ember' : 'ballista'); }
  }
};

/* ---------- Spells ---------- */
const spellPower = () => Math.pow(1.15, Math.min(G.wave, 40) - 1);
function cast(id, x, z) {
  const I = ITEM[id]; if ((G.spells[id] || 0) > 0 || !['build', 'wave'].includes(G.state) || G.film) return false; const p = spellPower();
  if (id === 'firebolt' || id === 'meteor') { const M = id === 'meteor', m = SPELL_MODELS[id](); m.scale.setScalar(M ? 1.5 : .6); scene.add(m); G.shots.push({ lob: true, mesh: m, a: new THREE.Vector3(x + (M ? 9 : 4), M ? 17 : 10, z - 6), b: new THREE.Vector3(x, .3, z), t: 0, time: M ? .85 : .45, dmg: 0, splash: 0, src: Hero, k: id, land() {
    SFX.play('boom'); cam.shake = M ? .9 : .25; FX.wave(x, .2, z, I.aim, 0xff9040, .6); FX.burst(x, .6, z, M ? 60 : 24, { color: 0xff8a38, spread: M ? 12 : 7, vy: 3, life: .8, size: 1, grow: 1 }); FX.debris(x, .3, z, M ? 30 : 8, [0x6b5350, 0xcaa27a], 7, M ? 1.6 : 1);
    for (const e of [...G.enemies]) if (alive(e) && dist2(e, { x, z }) < (I.aim + .4) ** 2) { hurt(e, (M ? 190 : 60) * p, 'magic', Hero); dot(e, 'burn', (M ? 25 : 8) * p, 3); } } }); }
  if (id === 'gale') { SFX.play('breath'); for (const e of G.enemies) if (alive(e)) { e.d = Math.max(0, e.d - (ENEMIES[e.k].boss ? 2 : 8)); slow(e, .3, 2); FX.burst(e.x, e.y + .6, e.z, 6, { color: 0xc8efe8, spread: 5, life: .5, size: .7 }); } }
  if (id === 'timestop') { SFX.play('freeze'); FX.wave(0, .4, 0, 20, 0xd9b8f5, 1); for (const e of G.enemies) if (alive(e)) e.hold = ENEMIES[e.k].boss ? 2 : 4; }
  if (id === 'phoenix') { SFX.play('roar'); const m = phoenixModel(); m.scale.setScalar(.75); scene.add(m); G.phoenix = { mesh: m, d: ROUTE.len, hit: new Set(), p, pet: { k: 'dragon', rig: rigOf(m), stride: 0, age: 0, air: 1, bank: 0, breath: 1, openJaw: 1, neckYaw: 0, aimYaw: 0 } }; }
  G.spells[id] = I.cd * (Save.perk('cd') || 1); return true;
}
function updatePhoenix(dt) {
  const P = G.phoenix; if (!P) return; P.d -= dt * 17; ROUTE.at(P.d, pt); P.mesh.position.set(pt.x, 1.4, pt.z); P.mesh.rotation.y = turn(P.mesh.rotation.y, Math.atan2(-pt.dx, -pt.dz), Math.min(1, dt * 9)); P.pet.age += dt * 1.6; animateEnemy(P.pet, dt);
  for (let i = 0; i < 4; i++) FX.spark(pt.x, 1.6, pt.z, { color: 0xffa030, jit: 1.6, spread: 2, size: 1.1, life: .7, grow: .6 });
  for (const e of [...G.enemies]) if (alive(e) && !P.hit.has(e) && dist2(e, P.mesh.position) < 6) { P.hit.add(e); hurt(e, 170 * P.p, 'magic', Hero); dot(e, 'burn', 45 * P.p, 4); }
  if (P.d <= 0) { scene.remove(P.mesh); G.phoenix = null; }
}

/* ---------- Waves ---------- */
function startWave() {
  if (G.state !== 'build') return; const early = G.wave > 0 ? Math.round(G.countdown) : 0; if (early > 1) { G.gold += early; UI.toast(`Early start: +${early} gold`); }
  checkpoint(); G.wave++; G.state = 'wave'; G.queue = []; let t = .5; for (const [k, n, gap, wait] of waveOf(G.wave)) { t += wait; for (let i = 0; i < n; i++) { G.queue.push({ k, t, d: 0 }); t += gap; } }
  if (G.wave % 20 === 0) { frostGoal = 1; G.queue.shift(); const e = spawn('dragon'); e.film = true; e.grow = 1; G.film = { t: 0, dur: 7, kind: 'intro', e }; SFX.play('roar'); UI.title('The Frost Dragon', 'Wave ' + G.wave); }
  else SFX.play('horn'); UI.sync();
}
const swoop = new THREE.CatmullRomCurve3([[-80, 34, -70], [-20, 19, -34], [20, 12, -20], [25, 8, 8], [6, 6.5, 14], [-16, 9, 12], [-25, 8, -2], [cellX(0) - 2, 4.4, cellZ(1)], [cellX(0), 3.4, cellZ(1)]].map(p => new THREE.Vector3(...p)));
function updateFilm(dt) {
  const F = G.film; if (!F) return false; F.t += dt; const e = F.e, k = clamp(F.t / F.dur, 0, 1);
  if (!reduced) { cam.film = cam.film || { pos: new THREE.Vector3(), look: new THREE.Vector3(), w: 0 }; const w = Math.min(1, F.t * 1.2, (F.dur - F.t) * 1.4); cam.film.w = Math.max(0, w * w * (3 - 2 * w)); }
  if (F.kind === 'intro') {
    const u = 1 - Math.pow(1 - k, 1.5), p = swoop.getPoint(u), q = swoop.getPoint(Math.min(1, u + .01)); e.x = p.x; e.y = p.y; e.z = p.z; if (u < .985) e.want = Math.atan2(q.x - p.x, q.z - p.z); else e.want = Math.PI / 2;
    e.yaw = turn(e.yaw, e.want, 1 - Math.exp(-dt * 7)); e.age += dt; if (k > .5 && !F.r) { F.r = 1; e.breath = 1; SFX.play('roar'); cam.shake = .5; } if (k > .8) e.breath = 0; poseEnemy(e, dt);
    if (cam.film) { cam.film.pos.set(2, 6.5, 30); cam.film.look.lerp(V1.set(e.x, e.y + 1, e.z), F.t < .1 ? 1 : 1 - Math.exp(-dt * 11)); }
    if (k >= 1) { e.film = false; e.breath = 0; cam.film = null; G.film = null; }
  } else {
    if (cam.film) { cam.film.look.set(e.x, 1.5, e.z); cam.film.pos.set(e.x + Math.sin(F.t * .3 + .4) * 13, 7, e.z + Math.cos(F.t * .3 + .4) * 13); }
    if (k >= 1) { cam.film = null; G.film = null; }
  } return F.kind === 'intro' && G.film;
}
function skipFilm() { if (G.film) G.film.t = Math.max(G.film.t, G.film.dur - .05); }
function tokens(list) { list.forEach(r => G.earned[r]++); Save.award(list); UI.tokens(list); }
function clearWave() {
  const inc = G.towers.reduce((s, t) => s + val(t, 'income'), 0), bonus = Math.round((22 + G.wave * 6) * (Save.perk('bonus') || 1)) + inc; G.gold += bonus; UI.toast(`Wave ${G.wave} cleared: +${bonus} gold`); tokens(waveTokens(G.wave));
  Save.d.best = Math.max(Save.d.best, G.wave); Save.store(); G.blizzard = false; G.state = 'build'; G.countdown = 30; checkpoint();
  if (G.wave === 20 && !G.endless) { G.state = 'won'; SFX.play('win'); UI.end(true); } UI.sync();
}
function lose() { G.state = 'lost'; SFX.play('lose'); cam.film = null; G.film = null; UI.end(false); }
function goEndless() { G.endless = true; G.state = 'build'; G.countdown = 30; checkpoint(); UI.sync(); }

function update(dt) {
  G.time += dt; for (const k in G.spells) G.spells[k] = Math.max(0, G.spells[k] - dt);
  const hold = updateFilm(dt);
  if (!hold && G.state === 'wave') {
    for (let i = G.queue.length - 1; i >= 0; i--) if ((G.queue[i].t -= dt) <= 0) { const q = G.queue.splice(i, 1)[0]; spawn(q.k, q.d); }
    if (!G.queue.length && !G.enemies.length && !G.film) clearWave();
  } else if (G.state === 'build' && G.wave > 0 && (G.countdown -= dt) <= 0) { G.countdown = 0; startWave(); }
  if (G.state === 'lost') { for (const e of G.enemies) poseEnemy(e, dt * .2); return; }
  for (const e of [...G.enemies]) if (!e.film) { updateEnemy(e, dt); if (!e.dead) poseEnemy(e, dt); }
  for (const t of G.towers) updateTower(t, dt); Hero.update(dt); updateShots(dt); updatePhoenix(dt);
  for (let i = G.dying.length - 1; i >= 0; i--) {
    const e = G.dying[i]; e.fade -= dt;
    if (e.k === 'dragon' && e.fade > .1) { e.age += dt * .5; e.air = Math.max(0, e.air - dt * .7); e.y = Math.max(0, e.y - dt * 3); e.mesh.position.y = e.y; e.mesh.rotation.z = Math.min(.5, e.mesh.rotation.z + dt * .3); e.breath = 1; animateEnemy(e, dt); const k = 1 - e.fade / 3.4; e.mats.std.emissive.setRGB(k * .5, k * .75, k); if (Math.random() < dt * 30) FX.debris(e.x + (Math.random() - .5) * 3, e.y + 1.5, e.z + (Math.random() - .5) * 3, 1, [0xc9f3ff], 3, 1.4); }
    else e.mesh.scale.multiplyScalar(Math.exp(-dt * 12));
    if (e.fade <= 0) { if (e.k === 'dragon' && G.lives > 0) { SFX.play('shatter'); cam.shake = 1.2; FX.debris(e.x, 1.6, e.z, 160, [0xc9f3ff, 0x5db4de, 0xffffff], 12, 2.4); FX.wave(e.x, .4, e.z, 14, 0xdff8ff, 1.2); FX.burst(e.x, 1.6, e.z, 90, { color: 0xbfefff, spread: 16, life: 1.3, size: 1.2 }); } dropEnemy(e); G.dying.splice(i, 1); }
  }
}
