// Pooled particles, lightning, shockwaves, health bars, snow, and all sound.
const FX = (() => {
  const N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), P = Array.from({ length: N }, () => ({ life: 0 }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 900 } },
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float uH; void main(){ c=color; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=size*uH*1.5/-m.z; }',
    fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*pow(max(0.,1.-d),1.6),1.); }'
  }));
  pts.frustumCulled = false; scene.add(pts);
  let pi = 0; const tc = new THREE.Color();
  function spark(x, y, z, o) {
    const p = P[pi]; pi = (pi + 1) % N; const s = o.spread || 0, r = () => Math.random() - .5;
    p.x = x + r() * (o.jit || 0); p.y = y + r() * (o.jit || 0); p.z = z + r() * (o.jit || 0);
    p.vx = (o.vx || 0) + r() * s; p.vy = (o.vy || 0) + r() * s; p.vz = (o.vz || 0) + r() * s;
    p.g = o.g || 0; p.max = p.life = (o.life || .5) * (.7 + Math.random() * .6); p.size = (o.size || .3) * (.7 + Math.random() * .6); p.grow = o.grow || 0; tc.set(o.color); p.r = tc.r; p.gr = tc.g; p.b = tc.b;
  }
  const burst = (x, y, z, n, o) => { for (let i = 0; i < n; i++) spark(x, y, z, o); };

  // Solid shards
  const DN = 420, shards = inst(paint(new THREE.TetrahedronGeometry(.16)), MAT.std, DN), D = Array.from({ length: DN }, () => ({ life: 0 })); shards.castShadow = true; let di = 0;
  for (let i = 0; i < DN; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix); shards.setColorAt(i, lin(0xffffff)); }
  scene.add(shards);
  function debris(x, y, z, n, colors, power = 4, size = 1) {
    for (let i = 0; i < n; i++) {
      const d = D[di], a = Math.random() * TAU, v = Math.random() * power;
      Object.assign(d, { x, y, z, vx: Math.cos(a) * v, vy: 1.5 + Math.random() * power, vz: Math.sin(a) * v, rx: Math.random() * 6, ry: Math.random() * 6, life: .7 + Math.random() * .8, s: size * (.5 + Math.random()) });
      shards.setColorAt(di, lin(colors[i % colors.length])); di = (di + 1) % DN;
    }
    shards.instanceColor.needsUpdate = true;
  }

  // Lightning segments
  const BN = 260, bolts = inst(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xc9f6ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), BN), B = Array.from({ length: BN }, () => ({ life: 0 })); let bi = 0; scene.add(bolts);
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  function lightning(a, b, w = .07) {
    const n = 7; let p = a.clone();
    for (let i = 1; i <= n; i++) {
      const q = a.clone().lerp(b, i / n); if (i < n) q.add(va.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.7));
      B[bi] = { a: p, b: q, life: .17, w }; bi = (bi + 1) % BN; p = q;
    }
  }

  // Shockwave rings
  const rings = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData = { life: 0 }; scene.add(m); return m; }); let ri = 0;
  function wave(x, y, z, r, color, life = .5) { const m = rings[ri]; ri = (ri + 1) % rings.length; m.position.set(x, y, z); m.material.color.copy(lin(color)); m.userData = { life, max: life, r }; m.visible = true; }

  // Health bars
  const bar = (c, o) => { const m = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }), 160); m.renderOrder = o; for (let i = 0; i < 160; i++) m.setColorAt(i, lin(0xffffff)); scene.add(m); return m; };
  const back = bar(lin(0x1a1416), 20), front = bar(0xffffff, 21), right = new THREE.Vector3();
  function bars(enemies) {
    let n = 0; right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    for (const e of enemies) {
      if (n >= 160 || e.hp >= e.max || e.k === 'dragon') continue;
      const w = e.k === 'golem' ? 2.2 : .95, f = clamp(e.hp / e.max, 0, 1);
      dummy.quaternion.copy(camera.quaternion); dummy.position.set(e.x, e.y + e.h, e.z); dummy.scale.set(w + .08, .17, 1); dummy.updateMatrix(); back.setMatrixAt(n, dummy.matrix);
      dummy.position.addScaledVector(right, -w * (1 - f) / 2); dummy.scale.set(w * f, .1, 1); dummy.updateMatrix(); front.setMatrixAt(n, dummy.matrix);
      front.setColorAt(n++, lin(e.slowT > 0 ? 0x7fdcff : f > .5 ? 0xa6d86a : f > .25 ? 0xffc04d : 0xff6248));
    }
    back.count = front.count = n; back.instanceMatrix.needsUpdate = front.instanceMatrix.needsUpdate = front.instanceColor.needsUpdate = true;
  }

  // Snow for the dragon's blizzard
  const SN = 1100, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp[i * 3] = rr(-30, 30); sp[i * 3 + 1] = rr(-4, 24); sp[i * 3 + 2] = rr(-25, 25); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snowM = new THREE.PointsMaterial({ map: glowTex, size: .42, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }), snow = new THREE.Points(sg, snowM); snow.frustumCulled = false; scene.add(snow);

  function update(dt, t) {
    for (let i = 0; i < N; i++) {
      const p = P[i]; if (p.life <= 0) { siz[i] = 0; continue; }
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = Math.max(0, p.life / p.max);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; col[i * 3] = p.r * f; col[i * 3 + 1] = p.gr * f; col[i * 3 + 2] = p.b * f; siz[i] = p.size * (1 + p.grow * (1 - f));
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
    for (let i = 0; i < DN; i++) {
      const d = D[i]; if (d.life <= 0 && !d.on) continue; d.on = d.life > 0; d.life -= dt; d.vy -= 13 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < .1 && Math.abs(d.x) < 18 && Math.abs(d.z) < 14) { d.y = .1; d.vy *= -.4; d.vx *= .7; d.vz *= .7; }
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx + d.life * 8, d.ry + d.life * 6, 0); dummy.scale.setScalar(d.s * clamp(d.life * 3, 0, 1)); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < BN; i++) {
      const b = B[i]; if (b.life > 0) { b.life -= dt; dummy.position.copy(b.a).add(b.b).multiplyScalar(.5); dummy.up.set(0, 1, 0); dummy.lookAt(b.b); const w = b.w * clamp(b.life / .17, 0, 1); dummy.scale.set(w, w, b.a.distanceTo(b.b) * 1.05); } else dummy.scale.setScalar(0);
      dummy.updateMatrix(); bolts.setMatrixAt(i, dummy.matrix);
    }
    bolts.instanceMatrix.needsUpdate = true;
    for (const m of rings) { const u = m.userData; if (u.life <= 0) { m.visible = false; continue; } u.life -= dt; const f = clamp(u.life / u.max, 0, 1); m.scale.setScalar(Math.max(.01, u.r * (1 - f * f))); m.material.opacity = f * .8; }
    const f = FROST.value; snow.visible = f > .02; snowM.opacity = f * .85;
    if (snow.visible) { for (let i = 0; i < SN; i++) { sp[i * 3] += (2.6 + Math.sin(t + i)) * dt; sp[i * 3 + 1] -= (3 + i % 5 * .5) * dt; if (sp[i * 3 + 1] < -4) sp[i * 3 + 1] = 24; if (sp[i * 3] > 30) sp[i * 3] = -30; } sg.attributes.position.needsUpdate = true; }
  }
  return { spark, burst, debris, lightning, wave, bars, update, setHeight: h => pts.material.uniforms.uH.value = h };
})();

const SFX = (() => {
  let ac, out, music, nb, on = true, last = {}, step = 0, next = 0;
  function start() {
    if (ac) { ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(comp); music = ac.createGain(); music.gain.value = .34; music.connect(out);
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      next = ac.currentTime + .1;
    } catch (e) { ac = null; }
  }
  function tone(f, dur, type = 'sine', v = .2, to = f, when = 0, dest = out, attack = .005) {
    if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, f, v = .2, to = f, q = 1, type = 'lowpass') {
    if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur);
  }
  const S = {
    ballista() { tone(320, .09, 'triangle', .16, 120); noise(.06, 2600, .1, 900); }, cannon() { tone(120, .3, 'sine', .4, 40); noise(.28, 900, .35, 90); }, boom() { tone(80, .35, 'sine', .3, 30); noise(.4, 600, .3, 60); },
    frost() { [1400, 1870, 2350].forEach((f, i) => tone(f, .25, 'sine', .035, f * .8, i * .03)); }, tesla() { tone(900, .12, 'sawtooth', .07, 140); noise(.12, 5200, .13, 1800, 3, 'bandpass'); }, ember() { noise(.3, 500, .2, 1700, 1.4, 'bandpass'); },
    hit() { noise(.05, 1800, .07, 500); }, die() { tone(260, .14, 'square', .035, 90); }, coin() { tone(1180, .07, 'square', .025); tone(1570, .13, 'square', .025, 1570, .06); }, build() { noise(.12, 700, .25, 180); tone(190, .14, 'triangle', .25, 120); tone(520, .2, 'triangle', .1, 520, .08); },
    upgrade() { [392, 523, 659, 784].forEach((f, i) => tone(f, .24, 'triangle', .13, f, i * .07)); }, sell() { tone(600, .16, 'triangle', .14, 280); }, no() { tone(160, .14, 'square', .06, 120); }, leak() { tone(330, .5, 'sawtooth', .13, 82); tone(247, .5, 'sawtooth', .1, 62, .05); },
    horn() { [147, 220].forEach((f, i) => { tone(f, .8, 'sawtooth', .085, f, i * .22, out, .08); tone(f * 1.005, .8, 'triangle', .13, f, i * .22, out, .08); }); }, stomp() { tone(70, .5, 'sine', .5, 28); noise(.35, 300, .35, 50); },
    roar() { tone(150, 1.7, 'sawtooth', .22, 48, 0, out, .12); tone(97, 1.8, 'square', .13, 38, 0, out, .15); noise(1.7, 1300, .34, 200, 2, 'bandpass'); }, breath() { noise(1.4, 1500, .24, 4200, .8, 'bandpass'); }, freeze() { [2100, 1600, 1250].forEach((f, i) => tone(f, .3, 'triangle', .05, f * .7, i * .04)); }, crack() { noise(.08, 5000, .2, 1500, 2, 'bandpass'); tone(1500, .08, 'triangle', .08, 700); },
    shatter() { noise(1.2, 6000, .4, 700, .7, 'bandpass'); [2400, 1900, 1500, 1100, 800].forEach((f, i) => tone(f, .6, 'triangle', .07, f * .5, i * .07)); }, win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .5, 'triangle', .16, f, i * .15)); }, lose() { [392, 349, 311, 233].forEach((f, i) => tone(f, .7, 'triangle', .16, f, i * .28)); }
  };
  function play(k) { if (!ac || !on) return; const n = performance.now(); if (n - (last[k] || 0) < 55) return; last[k] = n; S[k](); }
  // Slow arpeggio; the dragon gets a lower, faster, minor one.
  const CALM = [[220, 262, 330, 440], [175, 220, 262, 349], [196, 262, 330, 392], [196, 247, 294, 392]], DARK = [[147, 175, 220, 294], [139, 175, 208, 277], [131, 156, 196, 262], [139, 175, 220, 330]];
  function tick(boss) {
    if (!ac || !on || ac.state !== 'running') return; const gap = boss ? .2 : .36; if (next < ac.currentTime - 1) next = ac.currentTime;
    while (next < ac.currentTime + .25) {
      const w = next - ac.currentTime, ch = (boss ? DARK : CALM)[(step >> 4) % 4], i = step % 16;
      if (i === 0) ch.slice(0, 3).forEach(f => tone(f / 2, gap * 17, 'triangle', .1, f / 2, w, music, 1));
      if (boss ? i % 2 === 0 : [0, 3, 5, 6, 10, 13].includes(i)) tone(ch[(i * 3 + (step >> 5)) % 4] * (i % 4 === 3 ? 2 : 1), .8, 'sine', .15, ch[(i * 3 + (step >> 5)) % 4] * (i % 4 === 3 ? 2 : 1), w, music);
      if (boss && i % 4 === 0) tone(58, .28, 'sine', .55, 34, w, music); step++; next += gap;
    }
  }
  return { start, play, tick, toggle() { on = !on; if (out) out.gain.value = on ? .5 : 0; return on; }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
