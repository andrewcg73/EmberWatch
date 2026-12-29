// Map data, renderer, sky, floating island and camera.
const COLS = 15, ROWS = 11, TILE = 2;
const cellX = c => (c - (COLS - 1) / 2) * TILE, cellZ = r => (r - (ROWS - 1) / 2) * TILE;
const WAY = [[0, 1], [4, 1], [4, 5], [1, 5], [1, 9], [7, 9], [7, 3], [11, 3], [11, 8], [13, 8]];
const STREAM = 9, key = (c, r) => c + ',' + r;
const pathCells = new Set(), blocked = new Set();
for (let i = 1; i < WAY.length; i++) {
  let [c, r] = WAY[i - 1]; const [c2, r2] = WAY[i];
  pathCells.add(key(c, r));
  while (c !== c2 || r !== r2) { c += Math.sign(c2 - c); r += Math.sign(r2 - r); pathCells.add(key(c, r)); }
}
for (let r = 0; r < ROWS; r++) if (!pathCells.has(key(STREAM, r))) blocked.add(key(STREAM, r));
const DECOR = [[2, 3, 'pine'], [6, 0, 'maple'], [13, 1, 'pine'], [14, 2, 'pine'], [14, 0, 'maple'], [0, 7, 'rock'], [5, 7, 'shrooms'], [0, 10, 'pine'], [12, 10, 'maple'], [14, 5, 'rock'], [2, 0, 'pine'], [8, 0, 'rock']];
DECOR.forEach(([c, r]) => blocked.add(key(c, r)));
[[0, 0], [0, 2], [13, 7], [13, 9], [14, 7], [14, 8], [14, 9], [12, 7], [12, 9], [8, 5]].forEach(([c, r]) => blocked.add(key(c, r)));

// Enemy route with rounded corners, sampled so distance -> position is one lookup.
const ROUTE = (() => {
  const P = WAY.map(([c, r]) => new THREE.Vector3(cellX(c), 0, cellZ(r))), pts = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i].clone().lerp(P[i - 1], .85 / P[i].distanceTo(P[i - 1])), b = P[i].clone().lerp(P[i + 1], .85 / P[i].distanceTo(P[i + 1]));
    const q = new THREE.QuadraticBezierCurve3(a, P[i], b);
    for (let k = 0; k <= 6; k++) pts.push(q.getPoint(k / 6));
  }
  pts.push(P[P.length - 1]);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const len = cum[cum.length - 1];
  return {
    len, at(d, out) {
      d = clamp(d, 0, len - .001); let i = 1; while (cum[i] < d) i++;
      const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1]), a = pts[i - 1], b = pts[i], L = cum[i] - cum[i - 1];
      out.x = mix(a.x, b.x, t); out.z = mix(a.z, b.z, t); out.dx = (b.x - a.x) / L; out.dz = (b.z - a.z) / L; return out;
    }
  };
})();

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, .5, 420);

/* ---------- Light: warm low sun, cool sky fill ---------- */
const DUSK = { sun: lin(0xffc08a), sky: lin(0x9fc4d8), gnd: lin(0x6b4a48), fog: new THREE.Color(0xe9a184) };
const ICEY = { sun: lin(0xbfe0ff), sky: lin(0xb5dcf5), gnd: lin(0x4c6a88), fog: new THREE.Color(0xa9cfe2) };
const sun = new THREE.DirectionalLight(DUSK.sun.clone(), 2.5);
sun.position.set(-26, 27, 16); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 22, bottom: -22, near: 1, far: 90 });
const hemi = new THREE.HemisphereLight(DUSK.sky.clone(), DUSK.gnd.clone(), .95);
scene.add(sun, hemi);
scene.fog = new THREE.Fog(DUSK.fog.clone(), 75, 230);

/* ---------- Sky ---------- */
const skyU = { uFrost: FROST, uTime: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform float uFrost, uTime;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.5); }
  void main(){
    vec3 n = normalize(d); float y = n.y;
    vec3 a = mix(vec3(.91,.63,.52), vec3(.40,.50,.60), smoothstep(-.02,.34,y));
    a = mix(a, vec3(.13,.27,.37), smoothstep(.25,.85,y));
    a = mix(a, vec3(.42,.36,.45), smoothstep(-.02,-.6,y));
    vec3 s = normalize(vec3(-.8,.16,.5)); float g = max(dot(n,s),0.);
    a += vec3(1.,.55,.25) * (pow(g,9.)*.38 + pow(g,420.)*1.2);
    vec3 b = mix(vec3(.66,.81,.89), vec3(.27,.46,.62), smoothstep(-.02,.4,y));
    b = mix(b, vec3(.07,.17,.3), smoothstep(.3,.95,y)); b = mix(b, vec3(.33,.48,.62), smoothstep(-.02,-.6,y));
    float w = sin(n.x*6.+uTime*.25+sin(n.z*4.)*1.5);
    b += vec3(.12,.62,.55) * smoothstep(.25,.0,abs(y-.42-w*.06)) * (.22+.18*sin(n.x*24.+uTime));
    vec3 c = mix(a,b,uFrost);
    float st = step(.9965, h(floor(n*150.))) * smoothstep(.3,.7,y); c += st*.6;
    gl_FragColor = vec4(c,1.);
  }` }));
scene.add(sky);
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
function halo(color, size, opacity = .5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: lin(color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
  s.scale.setScalar(size); return s;
}

/* ---------- Floating island ---------- */
function islandMesh(ax, az, depth, seg, grass, wob) {
  const rings = [[0, 0], [.35, 0], [.62, 0], [.84, 0], [.95, .02], [1, -.12], [1.01, -1], [.9, -.2 * depth], [.74, -.38 * depth], [.5, -.6 * depth], [.24, -.84 * depth], [.03, -depth]];
  const wobble = Array.from({ length: seg }, () => rr(-wob, wob));
  const V = rings.map(([k, y], i) => Array.from({ length: seg }, (_, j) => {
    const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a), n = 4;
    const R = 1 / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n) * (1 + wobble[j]);
    const jag = i > 5 ? rr(-.06, .06) : 0;
    return [c * ax * R * (k + jag), y + (i > 6 ? rr(-.05, .05) * depth : 0), s * az * R * (k + jag)];
  }));
  const out = {};
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = V[i][j], b = V[i][(j + 1) % seg], c = V[i + 1][j], d = V[i + 1][(j + 1) % seg];
    const col = i < 5 ? grass[(i * 7 + j * 3) % grass.length] : i < 6 ? 0x7d5a43 : [0x8d6a58, 0x7a5c55, 0x6b5358, 0x83655a][(i + j * 5) % 4];
    (out[col] || (out[col] = [])).push([a, b, c], [b, d, c]);
  }
  return part('island', Object.entries(out).map(([c, t]) => [tris(t), +c]), 'land');
}
const GRASS = [0x7fa65a, 0x86ad5e, 0x79a058, 0x8bb162];
const land = new THREE.Group(); scene.add(land);
land.add(islandMesh(18.6, 14.2, 15, 44, GRASS, .035));

const inst = (geo, material, n) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; return m; };
const paint = geo => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const dummy = new THREE.Object3D();
{ // Building plots, path slabs and cobbles
  const free = [], pc = [...pathCells].map(k => k.split(',').map(Number));
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!pathCells.has(key(c, r)) && !blocked.has(key(c, r))) free.push([c, r]);
  const plots = inst(paint(box(1.84, .08, 1.84)), MAT.land, free.length); plots.receiveShadow = true;
  free.forEach(([c, r], i) => { dummy.position.set(cellX(c), .02, cellZ(r)); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); plots.setMatrixAt(i, dummy.matrix); plots.setColorAt(i, lin((c + r) % 2 ? 0x93b866 : 0x8bb060)); });
  const slab = inst(paint(box(2.02, .07, 2.02)), MAT.land, pc.length); slab.receiveShadow = true;
  pc.forEach(([c, r], i) => { dummy.position.set(cellX(c), .015, cellZ(r)); dummy.scale.set(1, c === STREAM ? .01 : 1, 1); dummy.updateMatrix(); slab.setMatrixAt(i, dummy.matrix); slab.setColorAt(i, lin([0xcaa27a, 0xc49b73, 0xd0a981][(c * 3 + r) % 3])); });
  const cob = inst(paint(cyl(.5, .56, .14, 6)), MAT.land, pc.length * 9); cob.receiveShadow = true; let n = 0;
  pc.forEach(([c, r]) => { if (c === STREAM) return; for (let i = 0; i < 9; i++) { dummy.position.set(cellX(c) + (i % 3 - 1) * .64 + rr(-.1, .1), .035, cellZ(r) + ((i / 3 | 0) - 1) * .64 + rr(-.1, .1)); dummy.rotation.set(0, rr(0, 3), 0); const s = rr(.4, .62); dummy.scale.set(s, 1, s * rr(.8, 1.1)); dummy.updateMatrix(); cob.setMatrixAt(n, dummy.matrix); cob.setColorAt(n++, lin([0xddc09b, 0xb99a7e, 0xcfb08c, 0xa98d78][i * 7 % 4])); } });
  cob.count = n; land.add(plots, slab, cob);
  // Grass tufts and flowers
  const tuft = inst(paint(cone(.07, .3, 3)), MAT.land, 420), pal = [0x9cc56a, 0x6f9c50, 0xb4d27a, 0xf6d9a0, 0xf09a7a];
  for (let i = 0; i < 420; i++) { let x, z, c, r; do { x = rr(-16.6, 16.6); z = rr(-12.6, 12.6); c = Math.round(x / 2 + 7); r = Math.round(z / 2 + 5); } while (pathCells.has(key(c, r)) || c === STREAM || Math.pow(Math.abs(x) / 17, 4) + Math.pow(Math.abs(z) / 13, 4) > 1); dummy.position.set(x, .12, z); dummy.rotation.set(rr(-.3, .3), rr(0, 3), rr(-.3, .3)); dummy.scale.setScalar(rr(.6, 1.2)); dummy.updateMatrix(); tuft.setMatrixAt(i, dummy.matrix); tuft.setColorAt(i, lin(pal[i % 11 < 8 ? i % 3 : 3 + i % 2])); }
  land.add(tuft);
}
const place = (obj, x, z, s = 1, ry = rr(0, 6)) => { obj.position.set(x, 0, z); obj.scale.setScalar(s); obj.rotation.y = ry; land.add(obj); return obj; };
const pines = [0, 1, 2, 3].map(PROPS.pine), maples = [0, 1].map(PROPS.maple), rocks = [PROPS.rock(), PROPS.rock()];
DECOR.forEach(([c, r, k], i) => {
  const src = k === 'pine' ? pines[i % 4] : k === 'maple' ? maples[i % 2] : k === 'rock' ? rocks[i % 2] : PROPS.shrooms();
  place(src.clone(), cellX(c), cellZ(r), k === 'shrooms' ? 1.5 : rr(.95, 1.2));
});
for (let i = 0; i < 40; i++) { // tree line on the rim, thinner on the side facing the camera
  const a = i / 40 * TAU + rr(-.05, .05), c = Math.cos(a), s = Math.sin(a), R = 1 / Math.pow(c ** 4 + s ** 4, .25);
  const x = c * R * 16.9, z = s * R * 12.7;
  if (Math.abs(x - 4) < 1.6 || (x < -12 && z < -4) || (x > 10 && z > 2 && z < 10)) continue;
  const front = z > 6; place((front ? (i % 2 ? rocks[0] : maples[i % 4 >> 1]) : i % 6 === 0 ? maples[1] : pines[i % 4]).clone(), x, z, front ? rr(.55, .75) : rr(.8, 1.25));
}

/* ---------- Stream and waterfalls ---------- */
const waterU = { uTime: skyU.uTime, uFrost: FROST };
const waterMat = new THREE.ShaderMaterial({
  uniforms: waterU, side: THREE.DoubleSide, transparent: true,
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float uTime, uFrost;
  void main(){ float t = uTime*(1.-uFrost*.92);
    float w = sin(u.y*9.-t*2.4+sin(u.x*7.+t)*.9)+sin(u.y*23.-t*4.+u.x*11.)*.5;
    vec3 c = mix(vec3(.16,.43,.52), vec3(.33,.63,.68), smoothstep(-.8,1.3,w));
    c = mix(c, vec3(.98,.82,.7), smoothstep(1.16,1.4,w)*.7);
    c = mix(c, vec3(.75,.92,.98), smoothstep(.36,.5,abs(u.x-.5))*.7);
    c = mix(c, mix(vec3(.6,.82,.92),vec3(.88,.97,1.),smoothstep(-.4,1.,w)), uFrost);
    gl_FragColor = vec4(c, u.y > 13.5 ? smoothstep(20.,13.5,u.y)*.9 : .96); }` });
{
  const pos = [], uv = [], ix = [], N = 60;
  const pt = t => t < 0 ? 0 : t;
  for (let i = 0; i <= N; i++) {
    const t = i / N * 34 - 14.3; let z, y;
    if (t < 13.9) { z = t; y = .07; } else { z = 13.9 + Math.min(1, (t - 13.9) * .4); y = .07 - (t - 13.9) * 1.7; }
    const x = cellX(STREAM) + Math.sin(z * .55) * .28 * clamp((12 - Math.abs(z)) / 4, 0, 1), w = .72 + Math.sin(z * 1.1) * .08;
    pos.push(x - w, y, z, x + w, y, z); uv.push(0, (t + 14.3) / 2, 1, (t + 14.3) / 2);
    if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  land.add(new THREE.Mesh(g, waterMat));
}
at(land.add(PROPS.bridge()).children[land.children.length - 1], cellX(STREAM), 0, cellZ(3));

/* ---------- Portal, crystal shrine, lanterns ---------- */
const portal = place(PROPS.portal(), cellX(0) - .7, cellZ(1), 1, Math.PI / 2);
const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.35, 28), new THREE.ShaderMaterial({
  uniforms: waterU, transparent: true, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float uTime, uFrost; void main(){ float r = length(u), a = atan(u.y,u.x);
    float s = sin(a*3.+r*9.-uTime*3.)*.5+.5; vec3 c = mix(mix(vec3(.24,.05,.13),vec3(.95,.36,.28),s*s), mix(vec3(.05,.2,.38),vec3(.7,.95,1.),s*s), uFrost);
    c += (1.-smoothstep(0.,.5,r))*vec3(.35,.2,.15); gl_FragColor = vec4(c, smoothstep(1.,.86,r)); }` }));
swirl.position.set(0, 1.35, 0); swirl.scale.set(1, 1.15, 1); portal.add(swirl);
const HEART = new THREE.Vector3(cellX(13), 0, cellZ(8));
place(PROPS.shrine(), HEART.x, HEART.z, 1, 0);
const heart = at(PROPS.crystal(), HEART.x, 2.15, HEART.z); scene.add(heart);
const heartHalo = halo(0xff9a52, 6, .55); heart.add(heartHalo);
const heartLight = new THREE.PointLight(lin(0xff8a45), 2.2, 13, 2); heartLight.position.set(HEART.x, 2.6, HEART.z); scene.add(heartLight);
const lanternHalos = [];
[[3, 2, 0], [5, 4, Math.PI], [0, 4, 0], [2, 8, 0], [6, 8, Math.PI], [8, 4, Math.PI], [10, 2, 0], [12, 4, Math.PI], [10, 9, 0]].forEach(([c, r, ry], i) => {
  // Lanterns stand on plot corners next to the path, so the plot itself stays free.
  const x = cellX(c) + (ry ? -.86 : .86), z = cellZ(r) + (i % 2 ? -.86 : .86), L = place(PROPS.lantern(), x, z, 1, ry);
  const h = halo(0xffb050, 2.6, .5); h.position.set(.34, 1.28, 0); L.add(h);
  lanternHalos.push(h);
});

/* ---------- Distance: small islands and a cloud sea ---------- */
const drifters = [];
[[-52, -6, -58, 9], [40, 3, -72, 12], [68, -10, -20, 8], [-74, 2, -12, 10], [6, -14, -96, 15], [-38, -18, 34, 7], [54, -16, 40, 7]].forEach(([x, y, z, s], i) => {
  const g = new THREE.Group(); g.add(islandMesh(s, s * .75, s * 1.1, 16, GRASS, .08));
  for (let k = 0; k < 9; k++) { const t = pines[k % 4].clone(); t.position.set(rr(-s, s) * .65, 0, rr(-s, s) * .5); t.scale.setScalar(rr(1, 1.8)); g.add(t); }
  if (i % 2) g.add(part('ruin', [[cyl(1.2, 1.4, 5, 8), C.stone, [0, 2.5, 0]], [cone(1.8, 2.4, 8), 0xa4473f, [0, 6.2, 0]], [box(.5, .8, .1), 0xffc765, [0, 3.6, 1.28], 0, 0, 'glow']]));
  bake(g); g.traverse(o => o.castShadow = false); g.position.set(x, y, z); g.userData = { y, p: i }; drifters.push(g); scene.add(g);
});
const cloudMat = new THREE.MeshPhongMaterial({ color: lin(0xf3cdb9), shininess: 0, flatShading: true, emissive: lin(0x7d5a5c), emissiveIntensity: .55 });
const clouds = inst(ico(1, 1), cloudMat, 260);
for (let i = 0; i < 260; i++) { const cl = i / 5 | 0; if (i % 5 === 0) { const a = cl * 2.4, d = 34 + (cl * 37 % 110); clouds.userData.c = [Math.cos(a) * d, -26 + (cl * 13 % 12), Math.sin(a) * d, 4 + cl * 7 % 6]; } const [x, y, z, s] = clouds.userData.c; dummy.position.set(x + rr(-1.5, 1.5) * s, y + rr(-.15, .2) * s, z + rr(-1, 1) * s); dummy.rotation.set(0, rr(0, 3), 0); const k = s * rr(.6, 1.1); dummy.scale.set(k * 1.35, k * .55, k); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix); }
scene.add(clouds);

bake(land);

/* ---------- Weather ---------- */
let frostGoal = 0;
function updateWorld(dt, t) {
  skyU.uTime.value = t;
  FROST.value = mix(FROST.value, frostGoal, 1 - Math.exp(-dt * .9));
  const f = FROST.value;
  sun.color.copy(DUSK.sun).lerp(ICEY.sun, f); sun.intensity = mix(2.5, 1.9, f);
  hemi.color.copy(DUSK.sky).lerp(ICEY.sky, f); hemi.groundColor.copy(DUSK.gnd).lerp(ICEY.gnd, f);
  scene.fog.color.copy(DUSK.fog).lerp(ICEY.fog, f); scene.fog.near = mix(75, 48, f); scene.fog.far = mix(230, 170, f);
  cloudMat.color.setRGB(mix(.9, .55, f), mix(.6, .75, f), mix(.48, .9, f));
  heart.rotation.y = t * .5; heart.position.y = 2.2 + Math.sin(t * 1.4) * .12;
  heartHalo.material.opacity = .5 + Math.sin(t * 2.2) * .1;
  lanternHalos.forEach(h => h.material.opacity = mix(.5, .22, f));
  drifters.forEach(g => g.position.y = g.userData.y + Math.sin(t * .3 + g.userData.p) * .8);
}

/* ---------- Camera ---------- */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cam = { yaw: .22, pitch: .86, zoom: 1, tx: 0, tz: .6, cy: .22, cp: .86, cz: 1.35, cx: 0, cZ: .6, shake: 0, fit: 40, film: null };
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = 36; cam.fit = 42 * Math.max(1, 1.42 / camera.aspect); camera.updateProjectionMatrix();
}
const camLook = new THREE.Vector3(), camPos = new THREE.Vector3(), look2 = new THREE.Vector3();
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 9);
  cam.pitch = clamp(cam.pitch, .3, 1.45); cam.zoom = clamp(cam.zoom, .35, 1.4); cam.tx = clamp(cam.tx, -14, 14); cam.tz = clamp(cam.tz, -11, 11);
  cam.cy = mix(cam.cy, cam.yaw, k); cam.cp = mix(cam.cp, cam.pitch, k); cam.cz = mix(cam.cz, cam.zoom, k * .6); cam.cx = mix(cam.cx, cam.tx, k); cam.cZ = mix(cam.cZ, cam.tz, k);
  const d = cam.fit * cam.cz, cp = Math.cos(cam.cp);
  camPos.set(cam.cx + Math.sin(cam.cy) * cp * d, Math.sin(cam.cp) * d, cam.cZ + Math.cos(cam.cy) * cp * d); look2.set(cam.cx, 0, cam.cZ);
  if (cam.film) { camPos.lerp(cam.film.pos, cam.film.w); look2.lerp(cam.film.look, cam.film.w); }
  camera.position.copy(camPos);
  if (cam.shake > 0 && !reduced) { const s = cam.shake; camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s; }
  cam.shake = Math.max(0, cam.shake - dt * 1.6);
  camera.lookAt(camLook.copy(look2)); sky.position.copy(camera.position);
}
