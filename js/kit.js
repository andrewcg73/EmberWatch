// Modelling kit: small helpers that turn lists of primitives into one merged, vertex-coloured mesh.
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

let seedState = 20;
const rnd = () => {
  seedState = (seedState + 0x6D2B79F5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();

// 0 = warm dusk, 1 = the Frost Dragon's winter. Shared by the sky and every scenery material.
const FROST = { value: 0 };

// Lambert is lit per vertex. Facets are flat anyway, so it looks the same and runs far faster on laptops.
const MAT = {
  std: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .35, side: THREE.DoubleSide }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
  land: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
};
MAT.land.onBeforeCompile = s => {
  s.uniforms.uFrost = FROST;
  s.fragmentShader = 'uniform float uFrost;\n' + s.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.58,.72,.86), uFrost * .72);');
};

// Primitive shorthands
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, n = 8) => new THREE.CylinderGeometry(rt, rb, h, n);
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const octa = r => new THREE.OctahedronGeometry(r, 0);
const torus = (r, t, a = 6, b = 16, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const tris = pts => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(2), 3));
  return g;
};
// Tapered limb from a to b
const limb = (a, b, r1, r2, color, kind, n = 6) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = cyl(r2, r1, len, n);
  g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  return [g, color, 0, 0, 0, kind];
};

// part(name, [[geometry, colour, position, rotation, scale, material kind], ...])
function part(name, list, base = 'std') {
  const buckets = {}, g = new THREE.Group();
  g.name = name;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [geo, color, p, r, s, kind] of list) {
    const k = kind || base, B = buckets[k] || (buckets[k] = { p: [], n: [], c: [] });
    const src = geo.index ? geo.toNonIndexed() : geo, pos = src.attributes.position;
    const sc = s ? (s.length ? s : [s, s, s]) : [1, 1, 1];
    m.compose(a.set(...(p || [0, 0, 0])).clone(), q.setFromEuler(eu.set(...(r || [0, 0, 0]))), b.set(...sc).clone());
    const col = lin(color);
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i).applyMatrix4(m);
      b.fromBufferAttribute(pos, i + 1).applyMatrix4(m);
      c.fromBufferAttribute(pos, i + 2).applyMatrix4(m);
      n.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
      const j = k === 'glow' ? 1 : rr(.9, 1.1);     // hand-painted variation per facet
      for (const v of [a, b, c]) {
        B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.c.push(col.r * j, col.g * j, col.b * j);
      }
    }
  }
  for (const k in buckets) {
    const B = buckets[k], bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    const mesh = new THREE.Mesh(bg, MAT[k]);
    mesh.castShadow = k !== 'glow'; mesh.receiveShadow = k !== 'glow';
    g.add(mesh);
  }
  return g;
}
// Merge everything static under root into one mesh per material, to save draw calls.
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), m = new THREE.Matrix4();
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && Object.values(MAT).includes(o.material)) { const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } });
  for (const [mat, list] of by) {
    const P = [], N = [], K = []; let cast = false;
    for (const o of list) {
      m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m); const a = o.geometry.attributes; cast = cast || o.castShadow;
      for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); }
      o.parent.remove(o);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3));
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = cast; mesh.receiveShadow = mat !== MAT.glow; root.add(mesh);
  }
}
const at = (g, x, y, z) => (g.position.set(x, y, z), g);
const group = (name, ...kids) => { const g = new THREE.Group(); g.name = name; kids.forEach(k => g.add(k)); return g; };
const rigOf = root => { const o = {}; root.traverse(n => { if (n.name) o[n.name] = n; }); return o; };
