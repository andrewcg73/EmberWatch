// Interface, input and the frame loop.
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

/* ---------- Pictures: every icon is a render of the real model ---------- */
const PIC = {};
{
  const S = new THREE.Scene(), cm = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100), k = new THREE.DirectionalLight(lin(0xffe2c0), 2.6), f = new THREE.DirectionalLight(lin(0x9fd4ff), 1);
  k.position.set(-3, 5, 5); f.position.set(4, 2, -3); S.add(k, f, new THREE.HemisphereLight(lin(0xdceaf0), lin(0x7a6058), 1.1));
  renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.setClearColor(0, 0);
  const shot = (id, o, yaw = .55, up = .42, zoom = 1) => {
    S.add(o); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = Math.max(s.y * 1.08, Math.hypot(s.x, s.z) * .82) / 2 * 1.08 / zoom;
    cm.left = cm.bottom = -r; cm.right = cm.top = r; cm.updateProjectionMatrix(); cm.position.set(c.x + Math.sin(yaw) * Math.cos(up) * 30, c.y + Math.sin(up) * 30, c.z + Math.cos(yaw) * Math.cos(up) * 30); cm.lookAt(c); renderer.render(S, cm); PIC[id] = canvas.toDataURL(); S.remove(o);
  };
  Object.keys(TOWERS).forEach(t => shot(t, makeTower(t, 2), .6, .35)); Object.keys(ENEMIES).forEach(e => shot(e, makeEnemy(e), .6, .25, e === 'dragon' ? 1.7 : 1));
  Object.keys(WEAPONS).forEach(w => shot(w, WEAPONS[w](), .35, .1)); Object.keys(WIZ).forEach(w => shot(w, makeWizard(w, 'staff'), .25, .15, 1.05)); Object.keys(SPELL_MODELS).forEach(s => shot(s, SPELL_MODELS[s](), .4, .3, s === 'phoenix' ? 1.7 : 1));
  RARITY.forEach((r, i) => shot('token' + i, tokenModel(i), .3, .15)); shot('coin', part('c', [[cyl(.6, .6, .16, 14), C.gold, 0, [Math.PI / 2, 0, 0], 0, 'metal'], [torus(.6, .08, 5, 14), 0xffe39a, 0, 0, 0, 'metal'], [octa(.26), 0xfff0b8, [0, 0, .1], 0, [1, 1.3, .5], 'glow']]), .3, .15); shot('heart', PROPS.crystal(), .4, .2, 1.1);
  $('heartIcon').src = PIC.heart; $('coinIcon').src = PIC.coin;
}
let ratio = Math.min(devicePixelRatio || 1, 1.5);
const fit = () => { renderer.setPixelRatio(ratio); resize(); FX.setHeight(innerHeight * ratio); };

/* ---------- State the interface owns ---------- */
let picking = null, aiming = null, selected = null, hover = null, speed = 1, paused = false, colOpen = false;
const running = () => !paused && !colOpen && ['build', 'wave'].includes(G.state);

const ringMesh = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const discMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .13, depthWrite: false, fog: false }));
const cellMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.86), new THREE.MeshBasicMaterial({ transparent: true, opacity: .45, depthWrite: false, fog: false }));
const rangeG = new THREE.Group(); [ringMesh, discMesh, cellMesh].forEach((m, i) => { m.rotation.x = -Math.PI / 2; m.position.y = .13 + i * .01; m.renderOrder = 5; }); rangeG.add(ringMesh, discMesh); scene.add(rangeG, cellMesh); rangeG.visible = cellMesh.visible = false;
let ghost = null;
function setGhost(k) { if (ghost) { scene.remove(ghost); ghost = null; } if (k) { ghost = makeTower(k, 1); ghost.visible = false; ghost.traverse(o => o.castShadow = false); scene.add(ghost); } }

const UI = {
  sync() {
    $('lives').textContent = G.lives; $('waveNo').textContent = G.state === 'wave' ? `Wave ${G.wave}${G.endless ? '' : ' of 20'}` : `Next: wave ${G.wave + 1}${G.endless ? '' : ' of 20'}`;
    const n = {}; waveOf(G.state === 'wave' ? Math.max(1, G.wave) : G.wave + 1).forEach(([k, c]) => n[k] = (n[k] || 0) + c);
    $('next').replaceChildren(...Object.entries(n).map(([k, c]) => { const s = el('span', '', ''), i = el('img'); i.src = PIC[k]; i.alt = ENEMIES[k].name; s.title = `${c} × ${ENEMIES[k].name}`; s.append(i, String(c)); return s; }));
    buildCards(); buildSpells(); UI.panel();
  },
  toast(t) { UI._toast(el('div', 'toast', t)); },
  _toast(n) { $('toasts').append(n); while ($('toasts').children.length > 5) $('toasts').firstChild.remove(); setTimeout(() => n.remove(), 3600); },
  tokens(list) { list.forEach((r, i) => setTimeout(() => { const n = el('div', 'toast t'), im = el('img'); im.src = PIC['token' + r]; im.alt = ''; n.style.setProperty('--c', RARITY[r].color); n.append(im, `${RARITY[r].name} token`); UI._toast(n); SFX.play(r > 2 ? 'upgrade' : 'coin'); }, 400 + i * 320)); },
  popup(x, y, z, t) { const b = $('popups'); if (b.children.length > 24 || G.state === 'title') return; const v = new THREE.Vector3(x, y, z).project(camera); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return; const n = el('b', '', t), px = (v.x + 1) / 2 * innerWidth - 12, py = (1 - v.y) / 2 * innerHeight; b.append(n); n.style.transform = `translate(${px}px,${py}px)`; if (n.animate) n.animate([{ transform: `translate(${px}px,${py}px)`, opacity: 1 }, { transform: `translate(${px}px,${py - 38}px)`, opacity: 0 }], 850); setTimeout(() => n.remove(), 830); },
  leak() { $('lives').textContent = G.lives; const v = $('vignette'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); },
  banner(a, b) { const n = $('banner'); n.children[0].textContent = a; n.children[1].textContent = b; n.classList.add('on'); clearTimeout(UI._b); UI._b = setTimeout(() => n.classList.remove('on'), 4200); },
  title(a, b) { const n = $('titleCard'); n.children[0].textContent = a; n.children[1].textContent = b; setTimeout(() => n.classList.add('on'), 1500); setTimeout(() => n.classList.remove('on'), 5600); },
  end(win) {
    choose(null); select(null); const s = $('end'), row = el('div', 'row'), haul = el('div', 'haul'), again = el('button', 'hot big', 'Play again'), col = el('button', 'big', 'Collection');
    s.replaceChildren(el('h2', '', win ? 'The dragon falls' : 'The ember goes out'), el('p', '', win ? `Dawn returns to the island. You kept ${G.lives} of 20 crystal health and beat ${G.kills} enemies.` : `You held until wave ${G.wave} and beat ${G.kills} enemies. Your tokens are safe.`));
    G.earned.forEach((n, r) => { if (!n) return; const d = el('span', '', ''), i = el('img'); i.src = PIC['token' + r]; i.alt = RARITY[r].name; d.style.color = RARITY[r].color; d.append(i, `${n} ${RARITY[r].name.toLowerCase()}`); haul.append(d); }); if (haul.children.length) s.append(haul);
    again.onclick = () => { s.hidden = true; newGame(); }; col.onclick = openCollection; if (win) { const e = el('button', 'hot big', 'Keep going'); again.className = 'big'; e.onclick = () => { s.hidden = true; goEndless(); }; row.append(e); } row.append(again, col); s.append(row); setTimeout(() => { if (['won', 'lost'].includes(G.state)) s.hidden = false; }, win ? 500 : 900);
  },
  panel() {
    const p = $('panel'), t = selected; if (!t || !G.towers.includes(t)) { selected = null; p.hidden = true; return; } const T = TOWERS[t.k]; p.hidden = false;
    const rows = [['Damage', 'dmg'], ['Burn per second', 'burn'], ['Poison per second', 'poison'], ['Shots per second', 'rate'], ['Range', 'range'], ['Splash', 'splash'], ['Jumps', 'chain'], ['Slow', 'slow'], ['Gold per wave', 'income']].filter(r => T[r[1]] && !(T.mode === 'income' && r[1] === 'range')), dl = el('dl'), fm = (k, v) => k === 'slow' ? Math.round(v * 100) + '%' : v;
    rows.forEach(([n, k]) => { const a = T[k][t.l - 1], b = t.l < 3 ? T[k][t.l] : a; dl.append(el('dt', '', n), el('dd', '', fm(k, a)), el('dd', 'up', b !== a ? fm(k, b) : '')); });
    const r1 = el('div', 'row'), r2 = el('div', 'row'), up = el('button', 'hot'), c = T.cost[t.l]; up.id = 'up'; up.textContent = t.l < 3 ? `Upgrade for ${c}` : 'Fully upgraded'; up.disabled = t.l >= 3 || G.gold < c; up.onclick = () => { if (upgrade(t)) UI.panel(); }; r1.append(up);
    if (!['pulse', 'income'].includes(T.mode)) { const a = el('button', '', { first: 'Target first', strong: 'Target strongest', close: 'Target closest' }[t.aim]); a.onclick = () => { t.aim = { first: 'strong', strong: 'close', close: 'first' }[t.aim]; UI.panel(); }; r2.append(a); }
    const s = el('button', '', `Sell for ${refund(t)}`); s.onclick = () => { sell(t); select(null); }; r2.append(s);
    p.replaceChildren(el('h3', '', `${T.name}, level ${t.l}`), el('p', '', t.ice ? 'Frozen. Click the tower to crack the ice.' : T.text), dl, r1, r2);
  }
};

const available = () => [...BASE_TOWERS, ...ITEMS.filter(i => i.kind === 'tower' && Save.owns(i.id)).map(i => i.id)];
function buildCards() {
  const list = available(), b = $('cards'); if (b.dataset.k !== list.join()) {
    b.dataset.k = list.join(); b.replaceChildren(...list.map((k, i) => { const c = el('button', 'card'), im = el('img'); im.src = PIC[k]; im.alt = ''; c.dataset.k = k; c.append(el('i', '', (i + 1) % 10), im, el('span', '', TOWERS[k].name), el('b', '', TOWERS[k].cost[0])); c.onclick = () => choose(picking === k ? null : k); c.onpointerenter = () => hint(TOWERS[k].text); c.onpointerleave = () => hint(); return c; }));
  } [...b.children].forEach(c => { c.classList.toggle('on', c.dataset.k === picking); c.classList.toggle('poor', G.gold < TOWERS[c.dataset.k].cost[0]); });
}
function buildSpells() {
  const b = $('spells'); if (b.dataset.k !== Save.d.spells.join()) {
    b.dataset.k = Save.d.spells.join(); b.replaceChildren(...Save.d.spells.map((id, i) => { const I = ITEM[id], n = el('button'), im = el('img'); n.style.setProperty('--c', RARITY[I.r].color); im.src = PIC[id]; im.alt = I.name; n.title = `${I.name} (${'ZX'[i]}). ${I.text}`; n.dataset.k = id; const cd = el('em'); cd.hidden = true; n.append(im, cd, el('i', '', 'ZX'[i])); n.onclick = () => useSpell(id); n.onpointerenter = () => hint(`${I.name}. ${I.text}`); n.onpointerleave = () => hint(); return n; }));
  } [...b.children].forEach(n => { const c = G.spells[n.dataset.k] || 0; n.children[1].hidden = c <= 0; n.children[1].textContent = Math.ceil(c); n.classList.toggle('on', aiming === n.dataset.k); });
}
const hint = t => { const v = t || (aiming ? `${ITEM[aiming].name}: click where it should land` : picking ? 'Click a grass plot to build. Hold Shift to build several.' : ''); if ($('hint').textContent !== v) $('hint').textContent = v; };
function choose(k) { picking = k; aiming = null; if (k) { selected = null; SFX.start(); } setGhost(k); UI.panel(); buildCards(); hint(); }
function select(t) { selected = t; if (t) { picking = null; aiming = null; setGhost(null); } UI.panel(); buildCards(); hint(); }
function useSpell(id) { if (!running() || !id || (G.spells[id] || 0) > 0) { SFX.play('no'); return; } if (ITEM[id].aim) { const on = aiming === id; choose(null); aiming = on ? null : id; hint(); } else cast(id); buildSpells(); }

/* ---------- Collection ---------- */
function openCollection() { colOpen = true; choose(null); drawCollection(); $('collection').hidden = false; $('collection').scrollTop = 0; }
function closeCollection() { colOpen = false; $('collection').hidden = true; if (G.state !== 'title') UI.sync(); }
function drawCollection() {
  $('tokenRow').replaceChildren(...RARITY.map((R, r) => { const d = el('div', 'tok'), im = el('img'), t = el('div'); d.style.setProperty('--c', R.color); im.src = PIC['token' + r]; im.alt = ''; t.append(el('b', '', Save.d.tokens[r]), el('span', '', R.name)); d.append(im, t); const b = el('button', '', r < 4 ? `Fuse ${FUSE}` : 'Top rarity'); b.disabled = r > 3 || Save.d.tokens[r] < FUSE; b.onclick = () => { if (Save.fuse(r)) { SFX.play('upgrade'); drawCollection(); } }; d.append(b); return d; }));
  $('shelves').replaceChildren(...[['weapon', 'Weapons for your wizard'], ['tower', 'Towers for your build bar'], ['spell', 'Magic, two spells at a time'], ['wizard', 'Wizards who fight beside your towers']].flatMap(([k, title]) => {
    const s = el('div', 'shelf'); ITEMS.filter(i => i.kind === k).forEach(i => {
      const R = RARITY[i.r], own = Save.owns(i.id), eq = own && (k === 'spell' ? Save.d.spells.includes(i.id) : k !== 'tower' && Save.d[k] === i.id), d = el('div', 'item' + (own ? '' : ' locked') + (eq ? ' eq' : '')), pic = el('div', 'pic'), im = el('img'), b = el('button'); d.style.setProperty('--c', R.color); im.src = PIC[i.id]; im.alt = ''; pic.append(im, el('small', '', R.name));
      if (!own) { b.textContent = Save.canUnlock(i) ? `Unlock for ${R.cost}` : `${Save.d.tokens[i.r]} of ${R.cost} tokens`; b.disabled = !Save.canUnlock(i); b.className = 'hot'; b.onclick = () => { if (Save.unlock(i)) { SFX.play('win'); drawCollection(); } }; }
      else if (k === 'tower') { b.textContent = 'Ready to build'; b.disabled = true; }
      else { b.textContent = eq ? 'Equipped' : 'Equip'; b.disabled = eq && (k !== 'spell' || Save.d.spells.length < 2); if (eq && !b.disabled) b.textContent = 'Unequip'; b.onclick = () => { Save.equip(i); SFX.play('build'); Hero.build(); drawCollection(); }; }
      d.append(pic, el('h4', '', i.name), el('p', '', i.text), b); s.append(d);
    }); return [el('h3', '', title), s];
  }));
}

/* ---------- Pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function aimRay(x, y) { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, camera); }
function groundAt(x, y) { aimRay(x, y); return ray.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z, c: Math.round(hit.x / TILE + (COLS - 1) / 2), r: Math.round(hit.z / TILE + (ROWS - 1) / 2) } : null; }
function towerAt(x, y) { aimRay(x, y); const h = ray.intersectObjects(G.towers.flatMap(t => t.ice ? [t.mesh, t.ice] : [t.mesh]), true)[0]; if (!h) return null; let o = h.object; while (o) { if (o.userData.tower) return o.userData.tower; const t = G.towers.find(t => t.ice === o); if (t) return t; o = o.parent; } return null; }
const ptrs = new Map(); let drag = null, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, moved: false, b: e.button }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag.moved = true; } SFX.start(); });
canvas.addEventListener('pointermove', e => {
  hover = [e.clientX, e.clientY]; const p = ptrs.get(e.pointerId); if (!p || !drag) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); cam.zoom *= pinch / d; pinch = d; return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; drag.moved = true;
  if (drag.b === 0) { cam.yaw -= dx * .005; cam.pitch += dy * .004; } else { const k = cam.fit * cam.zoom / innerHeight * .75, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.tx -= (dx * c + dy * s) * k; cam.tz -= (dy * c - dx * s) * k; }
});
const lift = e => { ptrs.delete(e.pointerId); if (e.type === 'pointerup' && drag && !drag.moved) (drag.b === 0 ? click : cancel)(e); if (!ptrs.size) drag = null; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => hover = null);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom *= Math.exp(clamp(e.deltaY, -120, 120) * .0011); }, { passive: false });
const cancel = () => { aiming = null; choose(null); select(null); };
function click(e) {
  if (G.film) { skipFilm(); return; } if (!['build', 'wave'].includes(G.state) || paused) return;
  const g = groundAt(e.clientX, e.clientY);
  if (aiming) { if (g && cast(aiming, g.x, g.z)) { aiming = null; hint(); buildSpells(); } return; }
  const t = towerAt(e.clientX, e.clientY);
  if (t && t.ice) { crackIce(t); return; }
  if (picking && g && canBuild(g.c, g.r)) { if (G.gold < TOWERS[picking].cost[0]) { SFX.play('no'); UI.toast('Not enough gold'); return; } if (build(picking, g.c, g.r) && !e.shiftKey) choose(null); else buildCards(); return; }
  if (picking && !t) { SFX.play('no'); return; } select(t === selected ? null : t);
}

/* ---------- Buttons and keys ---------- */
const setPause = p => { if (!['build', 'wave'].includes(G.state)) return; paused = p; $('paused').hidden = !p; };
const nextSpeed = () => { speed = speed % 3 + 1; $('speed').textContent = speed + 'x'; };
const mute = () => { SFX.start(); $('sound').textContent = SFX.toggle() ? 'Sound on' : 'Sound off'; };
$('go').onclick = () => { SFX.start(); startWave(); }; $('speed').onclick = nextSpeed; $('pause').onclick = () => setPause(true); $('resume').onclick = () => setPause(false); $('sound').onclick = mute;
$('restart').onclick = () => { setPause(false); cancel(); newGame(); }; $('openCol').onclick = $('startCol').onclick = openCollection; $('closeCol').onclick = closeCollection;
function begin(s) { $('start').hidden = $('end').hidden = true; document.body.classList.remove('title'); cam.yaw = .22; cam.pitch = .86; cam.zoom = 1; newGame(s); }
$('play').onclick = () => { SFX.start(); begin(); };
const held = new Set();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); held.add(k);
  if (k === 'escape') { if (colOpen) closeCollection(); else if (paused) setPause(false); else if (G.film) skipFilm(); else if (picking || aiming || selected) cancel(); else setPause(true); return; }
  if (e.repeat || colOpen || G.state === 'title') return;
  if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); G.film ? skipFilm() : running() && startWave(); }
  if (/^\d$/.test(k) && running()) { const t = available()[(+k + 9) % 10]; if (t) choose(picking === t ? null : t); }
  if (k === 'p') setPause(!paused); if (k === 'f') nextSpeed(); if (k === 'm') mute(); if (k === 'c') openCollection();
  if (k === 'z') useSpell(Save.d.spells[0]); if (k === 'x') useSpell(Save.d.spells[1]); if (k === 'u' && selected && upgrade(selected)) UI.panel(); if (k === 'delete' && selected) { sell(selected); select(null); }
});
addEventListener('keyup', e => held.delete(e.key.toLowerCase())); addEventListener('blur', () => held.clear()); addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => SFX.pause(document.hidden));

/* ---------- Frame ---------- */
renderer.shadowMap.autoUpdate = false; // shadows refresh every other frame
let odd = false, prev = performance.now(), slowF = 0, uiT = 0, shownGold = -1;
function overlay() {
  let r = 0, x = 0, z = 0, ok = true; rangeG.visible = cellMesh.visible = false; if (ghost) ghost.visible = false; if (G.film) return;
  const g = hover && groundAt(...hover);
  if (picking && g && g.c >= 0 && g.r >= 0 && g.c < COLS && g.r < ROWS) { x = cellX(g.c); z = cellZ(g.r); ok = canBuild(g.c, g.r) && G.gold >= TOWERS[picking].cost[0]; r = TOWERS[picking].range[0]; cellMesh.visible = true; cellMesh.position.x = x; cellMesh.position.z = z; cellMesh.material.color.set(ok ? 0x9dff8a : 0xff5a45); if (ghost && canBuild(g.c, g.r)) { ghost.visible = true; ghost.position.set(x, .06, z); } }
  else if (aiming && g) { x = g.x; z = g.z; r = ITEM[aiming].aim; } else if (selected) { x = selected.x; z = selected.z; r = val(selected, 'range'); }
  if (r) { rangeG.visible = true; rangeG.position.set(x, 0, z); rangeG.scale.set(r, 1, r); const c = aiming ? 0xff9450 : ok ? 0xffe2a0 : 0xff6a55; ringMesh.material.color.set(c); discMesh.material.color.set(c); }
  canvas.classList.toggle('aim', !!aiming); canvas.classList.toggle('point', !aiming && (!!picking || !!(hover && !drag && towerAt(...hover))));
}
function hud() {
  if (G.gold !== shownGold) { shownGold = G.gold; $('gold').textContent = Math.floor(G.gold); buildCards(); const u = $('up'); if (u && selected) u.disabled = selected.l >= 3 || G.gold < TOWERS[selected.k].cost[selected.l]; }
  const go = $('go'), b = G.state === 'build'; go.disabled = !b; const t = b ? (G.wave ? `Start (${Math.ceil(G.countdown)})` : 'Start wave') : `${G.enemies.length + G.queue.length} left`; if (go.textContent !== t) go.textContent = t;
  buildSpells(); const d = G.enemies.find(e => e.k === 'dragon' && !e.film); $('boss').hidden = !d; if (d) { $('bossHp').style.transform = `scaleX(${clamp(d.hp / d.max, 0, 1)})`; $('bossIce').style.transform = `scaleX(${d.shield > 0 ? d.shield / d.shieldMax : 0})`; }
  document.body.classList.toggle('cine', !!G.film && !reduced);
}
function frame(now) {
  requestAnimationFrame(frame); const real = (now - prev) / 1000, dt = Math.min(.05, real); prev = now;
  if (running()) for (let i = 0; i < speed; i++) update(dt);
  else if (G.state === 'lost') update(dt); else if (G.state === 'title') { G.time += dt; cam.yaw += reduced ? 0 : dt * .05; }
  const live = !paused && !colOpen, k = 1 - Math.exp(-dt * 3);
  if (live) {
    const r = (held.has('e') ? 1 : 0) - (held.has('q') ? 1 : 0), mx = (held.has('d') || held.has('arrowright') ? 1 : 0) - (held.has('a') || held.has('arrowleft') ? 1 : 0), mz = (held.has('s') || held.has('arrowdown') ? 1 : 0) - (held.has('w') || held.has('arrowup') ? 1 : 0);
    cam.yaw += r * dt * 1.6; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.tx += (mx * c + mz * s) * dt * 16; cam.tz += (mz * c - mx * s) * dt * 16;
    updateWorld(dt, now / 1000); FX.update(dt * (running() ? speed : 1), now / 1000);
  }
  updateCamera(dt); if (G.state !== 'title') { overlay(); if ((uiT += real) > .08) { uiT = 0; hud(); } SFX.tick(G.film || G.enemies.some(e => e.k === 'dragon')); }
  FX.bars(G.enemies); if (!colOpen) { renderer.shadowMap.needsUpdate = (odd = !odd); renderer.render(scene, camera); }
  // Step resolution down if the machine cannot keep up
  slowF = real > .024 && real < .2 ? slowF + 1 : Math.max(0, slowF - 1); if (slowF > 45 && ratio > .85) { ratio = Math.max(.85, ratio * .85); slowF = 0; fit(); }
}
function boot(d) {
  fit(); Hero.build(); $('play').disabled = $('startCol').disabled = false; $('play').textContent = 'Play'; cam.zoom = .82; cam.pitch = .5; cam.cp = .5; cam.cz = .9;
  if (d && d.game && Array.isArray(d.game.towers)) begin(d.game); requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ['build', 'wave'].includes(G.state) ? { game: G.checkpoint } : {});
if (hot && hot.ready) hot.ready(d => boot(d || {})); else boot(hot && hot.data);
