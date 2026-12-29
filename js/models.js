// Every model in the game, built from primitives. All characters face +z.
const C = {
  stone: 0x8d8f96, stoneD: 0x62656f, stoneL: 0xb4b3b0, wood: 0x8a5a36, woodD: 0x5c3a25, woodL: 0xb98350,
  iron: 0x4a4f5c, steel: 0xaab4c2, gold: 0xf0b64a, copper: 0xc8713f, ember: 0xff7a3c, ice: 0x9fe6fb, iceD: 0x4fa9d8,
  bolt: 0xb7f3ff, skin: 0x7fa548, skinD: 0x5d7f35, leather: 0x6d4630, red: 0xb8393a, bone: 0xe9dfc6
};

/* ---------- Towers ---------- */
const ring = (n, r, y, fn) => Array.from({ length: n }, (_, i) => {
  const a = i / n * TAU; return fn(Math.sin(a) * r, y, Math.cos(a) * r, a);
});

function plinth(l, stone = C.stone, stoneD = C.stoneD) {
  const L = [
    [cyl(.9, .98, .22, 8), stoneD, [0, .11, 0]],
    [cyl(.8, .88, .2, 8), stone, [0, .31, 0]],
    ...ring(8, .9, .14, (x, y, z, a) => [box(.3, .2, .16), C.stoneL, [x, y, z], [0, a, 0]])
  ];
  if (l > 1) L.push([torus(.84, .045, 5, 8), C.gold, [0, .42, 0], [Math.PI / 2, 0, Math.PI / 8], 0, 'metal']);
  if (l > 2) L.push(...ring(4, .92, .38, (x, y, z, a) => [box(.2, .55, .2), C.stoneL, [x, y, z], [0, a, 0]]),
    ...ring(4, .92, .76, (x, y, z) => [octa(.13), 0xffd98a, [x, y, z], 0, [1, 1.4, 1], 'glow']));
  return L;
}

const TOWER_MODELS = {
  ballista(l) {
    const h = .85 + l * .22, top = .4 + h;
    const base = part('base', [...plinth(l),
      [cyl(.56, .7, h, 8), C.stone, [0, .4 + h / 2, 0]],
      ...ring(8, .62, .4 + h * .35, (x, y, z, a) => [box(.24, .16, .1), C.stoneL, [x, y, z], [0, a + .2, 0]]),
      [box(.26, .42, .1), C.woodD, [0, .62, .66], [-.1, 0, 0]],
      [cyl(.78, .6, .16, 8), C.woodD, [0, top + .02, 0]],
      [cyl(.82, .82, .08, 8), C.woodL, [0, top + .13, 0]],
      ...ring(l > 1 ? 8 : 4, .74, top + .28, (x, y, z, a) => [box(.14, .26, .1), C.wood, [x, y, z], [0, a, 0]]),
      ...(l > 1 ? [[box(.34, .6, .03), C.red, [.0, top - .42, -.68], [.1, 0, 0]], [box(.12, .3, .035), C.gold, [0, top - .4, -.69], [.1, 0, 0]]] : [])
    ]);
    const w = .62 + l * .1, bow = (y, k) => [
      limb([0, y, .38], [w * k, y + .03, .24], .065, .05, C.wood), limb([w * k, y + .03, .24], [w * 1.35 * k, y + .05, -.06], .05, .025, C.woodL),
      limb([0, y, .38], [-w * k, y + .03, .24], .065, .05, C.wood), limb([-w * k, y + .03, .24], [-w * 1.35 * k, y + .05, -.06], .05, .025, C.woodL),
      limb([w * 1.35 * k, y + .05, -.06], [0, y + .06, -.36], .012, .012, C.bone), limb([-w * 1.35 * k, y + .05, -.06], [0, y + .06, -.36], .012, .012, C.bone)];
    const pitch = part('pitch', [
      [box(.17, .15, 1.25), C.woodD, [0, 0, .02]], [box(.24, .09, .32), C.iron, [0, .05, .36], 0, 0, 'metal'],
      [cyl(.1, .1, .36, 8), C.iron, [0, -.02, -.46], [0, 0, Math.PI / 2], 0, 'metal'],
      ...bow(.09, 1), ...(l > 2 ? bow(.25, .8) : []),
      ...(l > 1 ? [[box(.26, .2, .1), C.gold, [0, 0, .64], 0, 0, 'metal']] : [])
    ]);
    const bolt = part('bolt', [limb([0, .15, -.36], [0, .15, .72], .03, .03, C.bone), [cone(.07, .22, 4), C.steel, [0, .15, .8], [Math.PI / 2, 0, 0], 0, 'metal']]);
    pitch.add(bolt, at(group('muzzle'), 0, .15, .8));
    const yaw = at(group('yaw', part('post', [[cyl(.12, .18, .38, 6), C.iron, [0, .12, 0], 0, 0, 'metal']]), at(pitch, 0, .36, 0)), 0, top + .16, 0);
    return group('tower', base, yaw);
  },

  cannon(l) {
    const h = .55 + l * .12, top = .4 + h, r = .74;
    const base = part('base', [...plinth(l, 0x8a7f78, 0x5f5752),
      [cyl(r, .84, h, 10), 0x9b8d83, [0, .4 + h / 2, 0]],
      [torus(r + .02, .05, 5, 10), C.iron, [0, .5, 0], [Math.PI / 2, 0, 0], 0, 'metal'],
      [cyl(r + .08, r, .12, 10), 0x7b706a, [0, top, 0]],
      ...ring(10, r, top + .16, (x, y, z, a) => [box(.24, .22, .15), 0xb0a297, [x, y, z], [0, a, 0]]),
      [ico(.13, 1), 0x2f323b, [.4, top + .12, -.42]], [ico(.13, 1), 0x2f323b, [.2, top + .12, -.52]], [ico(.13, 1), 0x2f323b, [.31, top + .3, -.47]]
    ]);
    const s = .85 + l * .13, X = [Math.PI / 2, 0, 0];
    const barrel = part('recoil', [
      [cyl(.19, .27, 1.05, 10), l > 2 ? 0x39404e : C.iron, [0, 0, .3], X, 0, 'metal'],
      [ico(.27, 1), C.iron, [0, 0, -.22], 0, 0, 'metal'], [ico(.08, 0), C.gold, [0, 0, -.52], 0, 0, 'metal'],
      [torus(.24, .05, 6, 12), l > 1 ? C.gold : C.steel, [0, 0, .05], 0, 0, 'metal'],
      [torus(.2, .06, 6, 12), l > 1 ? C.gold : C.steel, [0, 0, .82], 0, 0, 'metal'],
      [cyl(.14, .14, .03, 10), 0x0c0d10, [0, 0, .84], X],
      ...(l > 2 ? [[cone(.08, .3, 5), C.gold, [.16, .2, .6], [-.6, 0, -.3], 0, 'metal'], [cone(.08, .3, 5), C.gold, [-.16, .2, .6], [-.6, 0, .3], 0, 'metal'], [torus(.23, .04, 6, 12), C.ember, [0, 0, .42], 0, 0, 'glow']] : [])
    ]);
    barrel.add(at(group('muzzle'), 0, 0, .95));
    const pitch = group('pitch', barrel); pitch.scale.setScalar(s); pitch.rotation.x = -.35;
    const carriage = part('carriage', [
      [box(.12, .32, .7), C.wood, [.27, .1, 0]], [box(.12, .32, .7), C.wood, [-.27, .1, 0]], [box(.6, .1, .5), C.woodD, [0, 0, 0]],
      [cyl(.22, .22, .08, 10), C.woodD, [.38, .06, .1], [0, 0, Math.PI / 2]], [cyl(.22, .22, .08, 10), C.woodD, [-.38, .06, .1], [0, 0, Math.PI / 2]]
    ]);
    return group('tower', base, at(group('yaw', carriage, at(pitch, 0, .36, 0)), 0, top + .12, 0));
  },

  frost(l) {
    const n = 4 + l * 2;
    const base = part('base', [...plinth(l, 0x7f94a8, 0x566b82),
      ...ring(n, .52, .4, (x, y, z, a) => { const h = rr(.5, .8) + l * .12; return [cone(.16, h, 5), rnd() > .5 ? C.ice : C.iceD, [x, y + h / 2 - .02, z], [Math.cos(a) * .32, 0, -Math.sin(a) * .32]]; }),
      [cyl(.2, .4, .5 + l * .16, 6), 0x9db7cc, [0, .62, 0]],
      [cyl(.32, .2, .14, 6), 0xc7dcea, [0, .9 + l * .14, 0]]
    ]);
    const s = .8 + l * .16;
    const crystal = part('spin', [[octa(.34), C.ice, 0, 0, [1, 1.9, 1]], [octa(.24), 0xe9fcff, 0, [0, .7, 0], [1, 2.15, 1], 'glow']]);
    crystal.scale.setScalar(s);
    const orbit = part('orbit', ring(l * 2, .62, 0, (x, y, z, a) => [octa(.1), a % 2 > 1 ? 0xd8f7ff : C.ice, [x, Math.sin(a * 2) * .12, z], [0, a, 0], [1, 1.8, 1], 'glow']));
    crystal.add(group('muzzle'));
    return group('tower', base, at(crystal, 0, 1.7 + l * .2, 0), at(orbit, 0, 1.6 + l * .2, 0));
  },

  tesla(l) {
    const h = 1.1 + l * .25, top = .4 + h;
    const base = part('base', [...plinth(l, 0x7c7a86, 0x55535f),
      [cyl(.5, .62, .3, 8), C.iron, [0, .52, 0], 0, 0, 'metal'],
      [cyl(.14, .22, h, 8), 0x3d3f4b, [0, .4 + h / 2, 0]],
      ...Array.from({ length: 4 + l }, (_, i) => { const t = i / (3 + l); return [torus(mix(.36, .2, t), .055, 6, 14), C.copper, [0, mix(.74, top - .14, t), 0], [Math.PI / 2, 0, 0], 0, 'metal']; }),
      ...ring(l > 1 ? 4 : 2, .56, .8, (x, y, z, a) => [cyl(.05, .07, .6, 6), C.copper, [x, y, z], 0, 0, 'metal']),
      ...ring(l > 1 ? 4 : 2, .56, 1.13, (x, y, z) => [ico(.09, 1), C.bolt, [x, y, z], 0, 0, 'glow']),
      ...(l > 2 ? ring(3, .1, top - .1, (x, y, z, a) => limb([x, y, z], [x * 4.6, y + .5, z * 4.6], .05, .02, C.gold, 'metal')) : [])
    ]);
    const orb = part('orb', [[ico(.2 + l * .035, 1), 0xdffaff, 0, 0, 0, 'glow']]);
    const spin = part('spin', [[torus(.4 + l * .03, .035, 6, 18), C.gold, 0, [Math.PI / 2 + .35, 0, 0], 0, 'metal'], ...(l > 1 ? [[torus(.48 + l * .03, .03, 6, 18), C.copper, 0, [Math.PI / 2 - .5, 0, 0], 0, 'metal']] : [])]);
    orb.add(group('muzzle'));
    return group('tower', base, at(orb, 0, top + .24, 0), at(spin, 0, top + .24, 0));
  },

  ember(l) {
    const h = .8 + l * .2, top = .4 + h, robe = [0x9c3a4a, 0xb5404a, 0xd1473f][l - 1];
    const base = part('base', [...plinth(l, 0x87716b, 0x5a4844),
      [cyl(.62, .72, h, 7), 0x94807a, [0, .4 + h / 2, 0]],
      ...ring(7, .67, .4 + h * .55, (x, y, z, a) => [box(.13, .3, .06), 0xffb257, [x, y, z], [0, a, 0], 0, 'glow']),
      [cyl(.84, .64, .2, 7), 0x6a5650, [0, top + .05, 0]], [cyl(.86, .86, .07, 7), 0xb39b8c, [0, top + .18, 0]],
      ...ring(l > 1 ? 4 : 2, .7, top + .32, (x, y, z) => [cyl(.13, .07, .24, 6), C.iron, [x, y, z], 0, 0, 'metal']),
      ...ring(l > 1 ? 4 : 2, .7, top + .54, (x, y, z) => [cone(.1, .3, 5), C.ember, [x, y, z], 0, 0, 'glow'])
    ]);
    const mage = part('yaw', [
      [cone(.36, .85, 8), robe, [0, .42, 0]], [cyl(.2, .27, .22, 8), C.gold, [0, .56, 0], 0, 0, 'metal'],
      [ico(.18, 1), 0xe6b48f, [0, .9, .02]], [cone(.14, .3, 6), 0xf0ead9, [0, .76, .13], [Math.PI - .25, 0, 0]],
      [cyl(.34, .36, .05, 10), robe, [0, 1.02, 0]], [cone(.22, .5, 8), robe, [0, 1.27, -.03], [-.12, 0, 0]], [torus(.2, .03, 5, 10), C.gold, [0, 1.07, 0], [Math.PI / 2, 0, 0], 0, 'metal'],
      limb([-.2, .68, 0], [-.36, .5, .2], .09, .07, robe),
      [ico(.03, 0), 0x2a1a18, [.07, .93, .17]], [ico(.03, 0), 0x2a1a18, [-.07, .93, .17]]
    ]);
    const arm = part('arm', [limb([0, 0, 0], [.14, -.02, .32], .09, .07, robe), limb([.16, -.62, .34], [.16, .62, .34], .035, .035, C.woodD), [torus(.12, .03, 5, 8), C.gold, [.16, .72, .34], 0, 0, 'metal'], [ico(.1, 1), 0xffc46b, [.16, .72, .34], 0, 0, 'glow']]);
    arm.add(at(group('muzzle'), .16, .72, .34));
    mage.add(at(arm, .2, .7, 0));
    const yaw = at(mage, 0, top + .2, 0); yaw.scale.setScalar(1 + l * .08);
    const out = group('tower', base, yaw);
    if (l > 1) out.add(at(part('orbit', ring(l === 2 ? 2 : 4, .78, 0, (x, y, z) => [ico(.1, 1), 0xffa04a, [x, y, z], 0, 0, 'glow'])), 0, top + 1.05, 0));
    return out;
  }
};
const towerTemplates = {};
function makeTower(k, l) {
  const id = k + l;
  return (towerTemplates[id] || (towerTemplates[id] = TOWER_MODELS[k](l))).clone(true);
}

/* ---------- Enemies ---------- */
const leg = (name, x, y, z, w, h, col, foot) => at(part(name, [[box(w, h, w), col, [0, -h / 2, 0]], [box(w * 1.2, w * .6, w * 1.8), foot, [0, -h + w * .25, w * .3]]]), x, y, z);

const ENEMY_MODELS = {
  goblin() {
    const torso = part('body', [
      [cyl(.2, .27, .46, 7), C.leather, [0, .24, 0]], [cyl(.28, .24, .14, 7), 0x8b5b3c, [0, .04, 0]], [box(.44, .07, .4), 0x3d2a20, [0, .12, 0]], [box(.12, .1, .05), C.gold, [0, .12, .21], 0, 0, 'metal'],
      [box(.18, .2, .16), 0x9b6b42, [-.12, .28, -.24]]
    ]);
    const head = part('head', [
      [ico(.27, 1), C.skin, [0, .2, 0], 0, [1.1, .92, 1]], [cone(.1, .46, 4), C.skin, [.42, .24, -.04], [0, 0, -1.75]], [cone(.1, .46, 4), C.skin, [-.42, .24, -.04], [0, 0, 1.75]],
      [cone(.07, .24, 5), C.skinD, [0, .16, .33], [Math.PI / 2 + .2, 0, 0]], [ico(.062, 0), 0xffe169, [.12, .26, .22], 0, 0, 'glow'], [ico(.062, 0), 0xffe169, [-.12, .26, .22], 0, 0, 'glow'],
      [box(.24, .04, .06), 0x3a2620, [0, .06, .23]], [cone(.03, .09, 4), C.bone, [.08, .1, .25]], [cone(.03, .09, 4), C.bone, [-.08, .1, .25]],
      [cone(.24, .22, 6), 0x7a4a34, [0, .43, -.03]]
    ]);
    const armR = part('armR', [limb([0, 0, 0], [.08, -.3, .12], .075, .06, C.skin), limb([.08, -.32, .02], [.1, -.1, .52], .045, .06, C.woodD), [ico(.14, 0), C.woodL, [.11, -.04, .6]], [cone(.04, .14, 4), C.steel, [.11, .1, .62], 0, 0, 'metal']]);
    const armL = part('armL', [limb([0, 0, 0], [-.1, -.32, .08], .075, .06, C.skin)]);
    torso.add(at(head, 0, .5, .04), at(armR, .24, .4, 0), at(armL, -.24, .4, 0));
    return group('goblin', at(torso, 0, .36, 0), leg('legL', -.13, .38, 0, .13, .38, C.skinD, 0x4a3024), leg('legR', .13, .38, 0, .13, .38, C.skinD, 0x4a3024));
  },

  wolf(ice) {
    const F = ice ? 0x8fcbe6 : 0x6b6470, D = ice ? 0x4b93c0 : 0x453f4c, W = ice ? 0xe8f9ff : 0xa79c9c, E = ice ? 0xffffff : 0xffb43c;
    const body = part('body', [
      [ico(.34, 1), F, [0, 0, -.32], 0, [.8, .8, 1.3]], [ico(.4, 1), D, [0, .06, .2], 0, [.85, .95, 1]], [ico(.3, 1), W, [0, -.1, .3], 0, [.75, .8, .9]],
      ...[0, 1, 2, 3].map(i => [cone(.11, .34, 4), ice ? C.ice : D, [0, .36 - i * .05, .2 - i * .24], [-.9, 0, 0]])
    ]);
    const head = part('head', [
      [ico(.23, 1), F, [0, .05, .08], 0, [.95, .9, 1.1]], [box(.17, .14, .34), W, [0, -.02, .36]], [box(.08, .07, .06), 0x211c24, [0, .05, .54]], [box(.14, .05, .28), D, [0, -.12, .32], [.18, 0, 0]],
      [cone(.08, .24, 4), D, [.13, .3, 0], [-.15, 0, -.2]], [cone(.08, .24, 4), D, [-.13, .3, 0], [-.15, 0, .2]],
      [ico(.04, 0), E, [.12, .1, .27], 0, 0, 'glow'], [ico(.04, 0), E, [-.12, .1, .27], 0, 0, 'glow'], [cone(.025, .09, 4), C.bone, [.07, -.1, .5], [Math.PI, 0, 0]], [cone(.025, .09, 4), C.bone, [-.07, -.1, .5], [Math.PI, 0, 0]]
    ]);
    const tail = part('tail', [[cone(.13, .7, 5), F, [0, .05, -.32], [-1.75, 0, 0]], [cone(.08, .24, 5), W, [0, .1, -.6], [-1.75, 0, 0]]]);
    body.add(at(head, 0, .2, .56), at(tail, 0, .08, -.66));
    const L = (n, x, z) => leg(n, x, .5, z, .12, .5, D, W);
    return group('wolf', at(body, 0, .62, 0), L('legL', -.18, .3), L('legR', .18, .3), L('legL2', -.17, -.42), L('legR2', .17, -.42));
  },

  knight() {
    const S = 0x8b97ab, SD = 0x57617a;
    const torso = part('body', [
      [cyl(.34, .25, .52, 8), S, [0, .3, 0], 0, 0, 'metal'], [box(.3, .36, .1), 0xa9b4c6, [0, .34, .28], 0, 0, 'metal'], [box(.07, .4, .04), C.gold, [0, .34, .34], 0, 0, 'metal'],
      [cyl(.27, .36, .24, 8), SD, [0, -.04, 0], 0, 0, 'metal'], [box(.56, .75, .05), 0x7c2433, [0, .14, -.32], [.12, 0, 0]],
      [ico(.2, 1), S, [.4, .5, 0], 0, [1, .8, 1.1], 'metal'], [ico(.2, 1), S, [-.4, .5, 0], 0, [1, .8, 1.1], 'metal'], [cone(.06, .2, 5), C.gold, [.44, .7, 0], [0, 0, -.3], 0, 'metal'], [cone(.06, .2, 5), C.gold, [-.44, .7, 0], [0, 0, .3], 0, 'metal']
    ]);
    const head = part('head', [
      [cyl(.2, .22, .36, 8), S, [0, .2, 0], 0, 0, 'metal'], [cone(.21, .16, 8), SD, [0, .46, 0], 0, 0, 'metal'], [box(.32, .05, .1), 0x120d14, [0, .24, .18]], [box(.24, .03, .02), 0xff6a4d, [0, .24, .235], 0, 0, 'glow'],
      [box(.05, .34, .08), C.gold, [0, .2, .2], 0, 0, 'metal'], [cone(.1, .5, 5), C.red, [0, .68, -.12], [-.7, 0, 0]]
    ]);
    const armR = part('armR', [limb([0, 0, 0], [.06, -.4, .1], .1, .09, SD, 'metal'), [box(.07, 1.0, .16), 0xd5dde8, [.08, .06, .42], [1.0, 0, 0], 0, 'metal'], [box(.1, .07, .4), C.gold, [.08, -.24, .2], [1.0, 0, 0], 0, 'metal']]);
    const armL = part('armL', [limb([0, 0, 0], [-.06, -.34, .14], .1, .09, SD, 'metal'), [cyl(.36, .3, .08, 6), 0x7c2433, [-.1, -.22, .32], [Math.PI / 2, 0, 0], [1, 1, 1.25]], [cyl(.4, .36, .05, 6), S, [-.1, -.22, .29], [Math.PI / 2, 0, 0], [1, 1, 1.25], 'metal'], [octa(.13), C.gold, [-.1, -.22, .38], 0, 0, 'metal']]);
    torso.add(at(head, 0, .56, .02), at(armR, .42, .46, 0), at(armL, -.42, .46, 0));
    return group('knight', at(torso, 0, .56, 0), leg('legL', -.16, .54, 0, .2, .54, SD, S), leg('legR', .16, .54, 0, .2, .54, SD, S));
  },

  shaman() {
    const body = part('body', [
      [cone(.42, 1.0, 8), 0x3f6b5c, [0, .5, 0]], [cyl(.32, .42, .16, 8), 0x2c4c43, [0, .1, 0]], [torus(.27, .05, 5, 9), C.bone, [0, .62, .02], [Math.PI / 2 - .2, 0, 0]],
      ...ring(5, .3, .55, (x, y, z, a) => [cone(.05, .16, 4), C.bone, [x, y, z], [Math.PI, a, 0]]), [box(.2, .5, .04), 0xc79a4d, [0, .38, .32], [-.35, 0, 0]]
    ]);
    const head = part('head', [
      [ico(.22, 1), C.skinD, [0, .1, 0]], [ico(.21, 1), C.bone, [0, .15, .08], 0, [.95, 1.05, .8]], [box(.13, .12, .12), C.bone, [0, 0, .2]],
      [ico(.055, 0), 0x74ff9c, [.085, .16, .22], 0, 0, 'glow'], [ico(.055, 0), 0x74ff9c, [-.085, .16, .22], 0, 0, 'glow'],
      ...[1, -1].flatMap(s => [limb([.12 * s, .3, 0], [.34 * s, .56, -.05], .04, .03, C.woodL), limb([.34 * s, .56, -.05], [.3 * s, .84, 0], .03, .012, C.woodL), limb([.28 * s, .48, -.04], [.52 * s, .6, .04], .025, .01, C.woodL)])
    ]);
    const armR = part('armR', [limb([0, 0, 0], [.14, -.12, .26], .09, .07, 0x3f6b5c), limb([.16, -.66, .3], [.16, .66, .3], .035, .03, C.woodD), [torus(.13, .03, 5, 8, 4.6), C.woodL, [.16, .78, .3]], [octa(.11), 0x74ff9c, [.16, .78, .3], 0, [1, 1.4, 1], 'glow']]);
    body.add(at(head, 0, .92, .04), at(armR, .22, .68, 0), at(part('armL', [limb([0, 0, 0], [-.16, -.22, .2], .09, .06, 0x3f6b5c)]), -.22, .68, 0));
    return group('shaman', body);
  },

  bat() {
    const body = part('body', [
      [ico(.26, 1), 0x5a4468, 0, 0, [1, 1, 1.1]], [ico(.2, 1), 0x8f7498, [0, -.07, .12]], [cone(.1, .32, 4), 0x46334f, [.14, .3, .02], [0, 0, -.25]], [cone(.1, .32, 4), 0x46334f, [-.14, .3, .02], [0, 0, .25]],
      [ico(.06, 0), 0xff5a5a, [.1, .06, .25], 0, 0, 'glow'], [ico(.06, 0), 0xff5a5a, [-.1, .06, .25], 0, 0, 'glow'], [cone(.03, .1, 4), 0xffffff, [.06, -.12, .28], [Math.PI, 0, 0]], [cone(.03, .1, 4), 0xffffff, [-.06, -.12, .28], [Math.PI, 0, 0]]
    ]);
    const wing = n => part(n, [limb([0, 0, 0], [.5, .16, .06], .035, .025, 0x46334f), limb([.5, .16, .06], [1.05, 0, -.1], .025, .01, 0x46334f), limb([.5, .16, .06], [.72, -.02, -.5], .015, .008, 0x46334f),
      [tris([[[0, 0, .02], [.5, .16, .06], [.3, 0, -.4]], [[0, 0, .02], [.3, 0, -.4], [0, -.02, -.25]], [[.5, .16, .06], [.72, -.02, -.5], [.3, 0, -.4]], [[.5, .16, .06], [1.05, 0, -.1], [.72, -.02, -.5]]]), 0x8a4f78]]);
    const R = at(wing('wingR'), .16, .06, 0), L = at(wing('wingL'), .16, .06, 0), m = group('mirror', L); m.scale.x = -1;
    body.add(R, m);
    return group('bat', body);
  },

  golem() {
    const S = 0x7d7780, D = 0x575260, M = 0x6f8a52, G = 0xffa347;
    const torso = part('body', [
      [ico(.85, 1), S, [0, .75, 0], [.3, .4, 0], [1.1, .95, .85]], [ico(.5, 0), D, [0, .1, 0], 0, [1.1, .8, .9]], [ico(.42, 0), D, [.62, 1.3, -.05]], [ico(.42, 0), D, [-.62, 1.3, -.05]],
      [ico(.35, 0), M, [.6, 1.6, -.08], 0, [1.1, .45, 1]], [ico(.5, 0), M, [-.2, 1.45, -.3], 0, [1.2, .4, .9]],
      [octa(.24), 0xffd28a, [0, .85, .7], 0, [1, 1.3, .6], 'glow'], ...[[.3, .6, .66, .7], [-.32, .62, .66, -.7], [.28, 1.1, .62, -.6], [-.28, 1.1, .62, .6]].map(([x, y, z, r]) => [box(.06, .42, .06), G, [x, y, z], [0, 0, r], 0, 'glow'])
    ]);
    const head = part('head', [[ico(.34, 0), S, [0, .16, .1], 0, [1.1, .85, 1]], [box(.56, .14, .22), D, [0, .28, .3]], [box(.13, .08, .06), G, [.14, .16, .42], 0, 0, 'glow'], [box(.13, .08, .06), G, [-.14, .16, .42], 0, 0, 'glow'], [box(.4, .16, .2), D, [0, -.06, .3]]]);
    const arm = n => { const s = n === 'armR' ? 1 : -1; return part(n, [limb([0, 0, 0], [.18 * s, -.65, .05], .2, .24, D), [ico(.38, 0), S, [.22 * s, -.98, .1], [.4, .3 * s, 0], [1, 1.25, 1]], [torus(.27, .035, 5, 8), G, [.19 * s, -.62, .06], [Math.PI / 2, .2, 0], 0, 'glow']]); };
    torso.add(at(head, 0, 1.5, .32), at(arm('armR'), .92, 1.2, 0), at(arm('armL'), -.92, 1.2, 0));
    const lg = (n, x) => at(part(n, [[ico(.32, 0), D, [0, -.18, 0]], [ico(.36, 0), S, [0, -.52, .06], 0, [1, .7, 1.2]]]), x, .75, 0);
    return group('golem', at(torso, 0, .72, 0), lg('legL', -.4), lg('legR', .4));
  },

  dragon(pal = {}) {
    const { B = 0x2f78b4, BD = 0x1d4f86, BL = 0x5db4de, P = 0xd9f3fb, I = 0xa8ecff, mem = 0x6cc4e6, mem2 = 0x4c9fd0 } = pal, X = [Math.PI / 2, 0, 0];
    const spike = (x, y, z, h, tilt = -.5) => [cone(h * .24, h, 4), I, [x, y, z], [tilt, 0, 0], [.6, 1, 1.3]];
    const body = part('body', [
      [ico(.95, 2), B, [0, 0, .15], 0, [.85, .85, 1.35]], [ico(.8, 1), B, [0, -.04, -.75], 0, [.8, .8, 1.15]], [ico(.86, 2), P, [0, -.2, .25], 0, [.72, .78, 1.3]],
      ...[-.5, -.15, .2, .55, .9].map(z => [torus(.6, .06, 5, 9, Math.PI), 0xb6dfee, [0, -.22, z], [0, 0, Math.PI], [1, 1.08 - Math.abs(z - .2) * .25, 1]]),
      ...[1.05, .65, .2, -.25, -.7, -1.1].map((z, i) => spike(0, .82 - Math.abs(z) * .16, z, .62 - i * .03)),
      ...[1, -1].flatMap(s => [[ico(.4, 1), BL, [.56 * s, .34, .6], 0, [.9, .8, 1.3]], [cone(.1, .5, 4), I, [.72 * s, .55, .55], [-.6, 0, -.7 * s]], [cone(.08, .4, 4), I, [.74 * s, .3, .1], [-.7, 0, -1 * s]]]),
      [octa(.17), 0xf2feff, [0, .02, 1.36], 0, [1, 1.5, .7], 'glow']
    ]);
    // Neck: five nested joints ending in the head
    const head = part('head', [
      [ico(.36, 1), B, [0, .06, .1], 0, [1, .85, 1.15]], [box(.4, .2, .66), B, [0, .02, .58], [.07, 0, 0]], [box(.3, .1, .5), BL, [0, .13, .54], [.14, 0, 0]], [ico(.17, 0), BL, [0, .06, .9], 0, [1.15, .75, .9]],
      ...[1, -1].flatMap(s => [
        [box(.12, .1, .4), BD, [.21 * s, .23, .3], [.12, -.2 * s, .2 * s]], [ico(.075, 1), 0xf4ffff, [.27 * s, .13, .36], 0, [.6, .8, 1.3], 'glow'], [ico(.03, 0), 0x0b2a4a, [.09 * s, .12, 1.03]],
        limb([.2 * s, .24, 0], [.36 * s, .56, -.5], .1, .065, P), limb([.36 * s, .56, -.5], [.32 * s, .98, -.82], .065, .012, I),
        limb([.3 * s, .08, -.05], [.6 * s, .16, -.46], .065, .01, I), limb([.28 * s, -.08, 0], [.5 * s, -.16, -.36], .05, .01, I),
        ...[0, 1, 2].map(i => [cone(.03, .15, 4), 0xffffff, [(.17 - i * .02) * s, -.12, .84 - i * .17], [Math.PI, 0, 0]])
      ]),
      spike(0, .4, -.02, .34), spike(0, .32, .22, .22)
    ]);
    const jaw = part('jaw', [[box(.32, .09, .62), BD, [0, -.05, .3]], [box(.22, .03, .5), 0x7ed9f5, [0, .005, .28], 0, 0, 'glow'], ...[1, -1].flatMap(s => [0, 1, 2].map(i => [cone(.028, .13, 4), 0xffffff, [.12 * s, .05, .55 - i * .16]])), [cone(.07, .3, 4), I, [0, -.16, .48], [Math.PI + .4, 0, 0]]]);
    head.add(at(jaw, 0, -.12, .26), at(group('muzzle'), 0, -.05, 1.1));
    let link = at(head, 0, 0, .46);
    for (let i = 4; i >= 0; i--) {
      const r = .5 - i * .05, seg = part('neck' + i, [[cyl(r * .88, r, .56, 8), B, [0, 0, .22], X], [ico(r, 1), B, 0], [cyl(r * .68, r * .74, .54, 7), P, [0, -r * .36, .22], X], spike(0, r + .1, .16, .42)]);
      seg.add(link); link = at(seg, 0, 0, i ? .46 : 0);
    }
    body.add(at(link, 0, .2, 1.05));
    // Tail: eight nested joints ending in an ice blade
    let tl = part('blade', [[octa(.42), I, [0, 0, -.45], 0, [.22, 1, 1.5]], [octa(.24), 0xf2feff, [0, 0, -.45], 0, [.5, .9, 1.7], 'glow']]);
    tl.position.z = -.42;
    for (let i = 7; i >= 0; i--) {
      const r = .5 - i * .055, seg = part('tail' + i, [[cyl(r, r - .055, .52, 7), B, [0, 0, -.2], X], [cyl(r * .7, r * .62, .5, 6), P, [0, -r * .34, -.2], X], spike(0, r + .06, -.16, .4 - i * .025, -.8)]);
      seg.add(tl); tl = at(seg, 0, 0, i ? -.44 : 0);
    }
    body.add(at(tl, 0, .02, -1.35));
    // Wings: a shoulder and an elbow joint. The left is the right one mirrored.
    const wing = s => {
      const tip =[[2.9, .1, .3], [2.5, -.05, -1.25], [1.45, -.1, -2.05], [.35, -.1, -2.25]];
      const outer = part('elbow' + s, [
        ...tip.map(t => limb([0, 0, 0], t, .07, .015, BD)), [cone(.09, .42, 4), I, [0, .16, .22], [.9, 0, 0]],
        [tris([[[0, 0, 0], tip[0], [2.2, 0, -.5]], [[0, 0, 0], [2.2, 0, -.5], tip[1]], [[0, 0, 0], tip[2], [.8, -.05, -1.65]], [[0, 0, 0], [.8, -.05, -1.65], tip[3]]]), mem],
        [tris([[[0, 0, 0], tip[1], [1.7, -.02, -1.35]], [[0, 0, 0], [1.7, -.02, -1.35], tip[2]]]), mem2]
      ]);
      const inner = part('wing' + s, [limb([0, 0, 0], [1, .22, .22], .17, .12, B), limb([1, .22, .22], [2, .3, .1], .12, .09, BL),
        [tris([[[0, 0, 0], [1, .22, .22], [.95, -.02, -1.5]], [[0, 0, 0], [.95, -.02, -1.5], [0, -.05, -1.3]], [[2, .3, .1], [2.35, .2, -2.15], [.95, -.02, -1.5]]]), mem2],
        [tris([[[1, .22, .22], [2, .3, .1], [.95, -.02, -1.5]]]), mem]]);
      inner.add(at(outer, 2, .3, .1));
      const holder = group('side' + s, at(inner, .5, .45, .55)); if (s === 'L') holder.scale.x = -1;
      return holder;
    };
    body.add(wing('R'), wing('L'));
    const lg = (n, x, z, k) => at(part(n, [[ico(.34 * k, 1), B, [0, -.12, 0], 0, [.8, 1.3, 1.1]], limb([0, -.35, -.05], [0, -.85, .12], .17 * k, .12 * k, BL), [box(.34, .15, .46), BD, [0, -.92, .22]], ...[-.11, 0, .11].map(c => [cone(.045, .22, 4), P, [c, -.95, .52], X])]), x, -.35, z);
    body.add(lg('legL', -.58, .7, 1), lg('legR', .58, .7, 1), lg('legL2', -.52, -.75, 1.15), lg('legR2', .52, -.75, 1.15));
    return group('dragon', at(body, 0, 1.35, 0));
  }
};
ENEMY_MODELS.icewolf = () => ENEMY_MODELS.wolf(true);
const enemyTemplates = {};
const makeEnemy = k => (enemyTemplates[k] || (enemyTemplates[k] = ENEMY_MODELS[k]())).clone(true);

// Procedural animation. t is the stride clock, so slowed enemies also step slower.
function animateEnemy(e, dt) {
  const r = e.rig, w = e.stride, s = Math.sin(w), c = Math.cos(w);
  switch (e.k) {
    case 'goblin': case 'knight': {
      const a = e.k === 'goblin' ? .8 : .5;
      r.legL.rotation.x = s * a; r.legR.rotation.x = -s * a; r.armL.rotation.x = -s * a * .8; r.armR.rotation.x = s * .25 - .15;
      r.body.rotation.z = s * .06; r.body.position.y = (e.k === 'goblin' ? .36 : .56) + Math.abs(c) * .05; r.head.rotation.y = -s * .08; break;
    }
    case 'wolf': case 'icewolf':
      r.legL.rotation.x = s; r.legR.rotation.x = Math.sin(w + .5); r.legL2.rotation.x = -s; r.legR2.rotation.x = -Math.sin(w + .5);
      r.body.position.y = .62 + c * .08; r.body.rotation.x = s * .1; r.head.rotation.x = -s * .12; r.tail.rotation.y = s * .4; break;
    case 'shaman': r.body.position.y = .1 + Math.sin(w * .6) * .06; r.body.rotation.z = Math.sin(w * .5) * .07; r.armR.rotation.x = -.15 - (e.cast > 0 ? .7 : 0); r.head.rotation.z = Math.sin(w * .7) * .1; break;
    case 'bat': r.wingL.rotation.z = r.wingR.rotation.z = Math.sin(w * 1.7) * .85; r.body.position.y = -Math.sin(w * 1.7) * .1; break;
    case 'golem':
      r.legL.rotation.x = s * .45; r.legR.rotation.x = -s * .45; r.body.rotation.z = s * .08; r.body.position.y = .72 + Math.abs(c) * .07;
      r.armL.rotation.x = -s * .4 - (e.cast > 0 ? 2.3 * Math.sin(Math.min(1, e.cast) * Math.PI) : 0); r.armR.rotation.x = s * .4 - (e.cast > 0 ? 2.3 * Math.sin(Math.min(1, e.cast) * Math.PI) : 0); break;
    case 'dragon': {
      const T = e.age, air = e.air, ground = 1 - air, flap = Math.sin(T * 4.2), fold = ground * .9;
      for (const S of ['L', 'R']) {
        r['wing' + S].rotation.z = mix(.55 + Math.sin(T * 1.6) * .05, .12 + flap * .62, air);
        r['wing' + S].rotation.y = fold * .5;
        r['elbow' + S].rotation.z = mix(-.6, Math.sin(T * 4.2 - .9) * .55 - .08, air);
        r['elbow' + S].rotation.y = fold * .9;
      }
      r.body.position.y = 1.35 - Math.sin(T * 4.2 - .5) * .22 * air + ground * Math.abs(s) * .06;
      r.body.rotation.x = mix(0, -.12, air); r.body.rotation.z = Math.sin(T * 1.1) * .06 * air + e.bank;
      const br = e.breath > 0 ? 1 : 0; e.openJaw = mix(e.openJaw, br, 1 - Math.exp(-dt * 8)); e.neckYaw = mix(e.neckYaw, e.aimYaw, 1 - Math.exp(-dt * 5));
      const curve = [-.62, -.3, .12, .36, .34];
      for (let i = 0; i < 5; i++) { const n = r['neck' + i].rotation; n.x = curve[i] * (1 - e.openJaw * .35) + Math.sin(T * 1.7 - i * .5) * .05 + e.openJaw * .1; n.y = e.neckYaw / 5 + Math.sin(T * 1.2 - i * .6) * .05; }
      r.jaw.rotation.x = .08 + e.openJaw * .62; r.head.rotation.x = .12 + e.openJaw * .1;
      for (let i = 0; i < 8; i++) { const n = r['tail' + i].rotation; n.y = Math.sin(T * 1.9 - i * .55) * .17 - e.bank * .3; n.x = Math.sin(T * 1.4 - i * .5) * .08 + (i < 3 ? .07 * air - .1 * ground : -.03); }
      const tuck = .9 * air;
      r.legL.rotation.x = tuck + s * .5 * ground; r.legR.rotation.x = tuck - s * .5 * ground; r.legL2.rotation.x = tuck * 1.1 - s * .5 * ground; r.legR2.rotation.x = tuck * 1.1 + s * .5 * ground;
    }
  }
}

/* ---------- Scenery ---------- */
const PROPS = {
  pine: v => part('pine', [[cyl(.1, .16, .6, 6), C.woodD, [0, .3, 0]], ...[0, 1, 2, 3].map(i => [cone(.85 - i * .19, .95 - i * .1, 7), [0x2f6a55, 0x37775a, 0x3f8560, 0x4b9566][(i + v) % 4], [rr(-.04, .04), .85 + i * .5, rr(-.04, .04)], [rr(-.05, .05), rr(0, 3), rr(-.05, .05)]])], 'land'),
  maple: v => part('maple', [limb([0, 0, 0], [.06, .9, 0], .15, .09, C.woodD, 'land'), limb([.04, .7, 0], [.35, 1.15, .1], .07, .04, C.woodD, 'land'), [ico(.62, 1), [0xd9683c, 0xe08a3e][v % 2], [0, 1.45, 0], 0, [1.1, .85, 1]], [ico(.42, 1), 0xeaa04a, [.42, 1.3, .18]], [ico(.4, 1), 0xc4543a, [-.4, 1.28, -.12]]], 'land'),
  rock: () => part('rock', [[ico(.45, 0), 0x86848c, [0, .18, 0], [rnd(), rnd() * 3, 0], [1.2, .75, 1]], [ico(.25, 0), 0x9d9a9e, [.42, .1, .2], [rnd(), 0, 1]], [ico(.24, 0), 0x6d9155, [0, .46, 0], 0, [1.3, .35, 1.1]]], 'land'),
  shrooms: () => part('shrooms', [[0, 0, 1], [.24, .12, .7], [-.18, .2, .55]].flatMap(([x, z, s]) => [[cyl(.05 * s, .07 * s, .3 * s, 6), 0xf1e5d0, [x, .15 * s, z]], [cone(.2 * s, .18 * s, 8), 0x58d6c4, [x, .36 * s, z], 0, 0, 'glow']]), 'land'),
  lantern: () => part('lantern', [[cyl(.12, .17, .14, 6), C.stoneD, [0, .07, 0]], [cyl(.045, .06, 1.4, 6), 0x3a3230, [0, .8, 0]], limb([0, 1.46, 0], [.34, 1.52, 0], .035, .03, 0x3a3230), [box(.2, .26, .2), 0xffc765, [.34, 1.28, 0], 0, 0, 'glow'], [cone(.2, .14, 4), 0x3a3230, [.34, 1.48, 0], [0, Math.PI / 4, 0]], [box(.24, .04, .24), 0x3a3230, [.34, 1.14, 0]]]),
  portal: () => {
    const g = part('portal', [
      ...Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [box(.62, .52, .75), i % 2 ? 0x5b5564 : 0x746d7c, [Math.cos(a) * 1.45, 1.35 + Math.sin(a) * 1.45, 0], [0, 0, a]]; }),
      ...[1, -1].flatMap(s => [[box(.62, .7, .8), 0x5b5564, [1.45 * s, .98, 0]], [box(.8, .65, .95), 0x746d7c, [1.45 * s, .32, 0]], [cone(.16, .8, 4), 0x3c3645, [1.75 * s, 2.5, 0], [0, 0, -.7 * s]], [box(.12, .3, .05), 0xff6b57, [1.45 * s, .98, .42], 0, 0, 'glow']]),
      [octa(.24), 0xff6b57, [0, 2.95, .3], 0, [1, 1.4, .7], 'glow']]);
    return g;
  },
  shrine: () => part('shrine', [
    [cyl(1.5, 1.7, .24, 10), C.stoneD, [0, .12, 0]], [cyl(1.15, 1.3, .24, 10), C.stone, [0, .35, 0]], [torus(1.22, .05, 5, 20), C.gold, [0, .48, 0], [Math.PI / 2, 0, 0], 0, 'metal'], [cyl(.4, .62, .5, 8), C.stoneL, [0, .7, 0]],
    ...ring(4, 1.32, 1.0, (x, y, z, a) => [cyl(.13, .19, 1.8, 6), C.stoneL, [x, y, z]]), ...ring(4, 1.32, 1.95, (x, y, z) => [box(.42, .14, .42), C.stone, [x, y, z]]), ...ring(4, 1.32, 2.2, (x, y, z) => [cone(.13, .36, 5), 0xffa14f, [x, y, z], 0, 0, 'glow'])]),
  crystal: () => part('crystal', [[octa(.62), 0xff8a4a, 0, 0, [1, 1.85, 1]], [octa(.45), 0xffe0a6, 0, [0, .8, 0], [1, 2.1, 1], 'glow'], ...ring(5, .85, 0, (x, y, z, a) => [octa(.13), 0xffb066, [x, Math.sin(a * 2) * .3, z], [a, a, 0], [1, 1.6, 1], 'glow'])]),
  bridge: () => part('bridge', [...Array.from({ length: 9 }, (_, i) => { const t = i / 8 - .5; return [box(.27, .1, 1.7), i % 2 ? C.wood : C.woodL, [t * 2.3, .2 - t * t * .5, 0], [0, 0, -t * .45]]; }),
    ...[1, -1].flatMap(s => [limb([-1.1, .55, .82 * s], [0, .72, .82 * s], .04, .04, C.woodD), limb([0, .72, .82 * s], [1.1, .55, .82 * s], .04, .04, C.woodD), ...[-1.1, 0, 1.1].map(x => [box(.12, .75, .12), C.woodD, [x, .36, .82 * s]])])], 'land'),
  bolt: () => part('shot', [limb([0, 0, -.4], [0, 0, .4], .035, .035, C.bone), [cone(.08, .24, 4), C.steel, [0, 0, .5], [Math.PI / 2, 0, 0], 0, 'metal'], [box(.2, .015, .2), C.red, [0, 0, -.34]], [box(.015, .2, .2), C.red, [0, 0, -.34]]]),
  ball: () => part('shot', [[ico(.18, 1), 0x2c2f38, 0, 0, 0, 'metal']]),
  fire: () => part('shot', [[ico(.17, 1), 0xffe3a0, 0, 0, 0, 'glow'], [cone(.17, .55, 6), 0xff8838, [0, 0, -.25], [-Math.PI / 2, 0, 0], 0, 'glow']]),
  iceblock: () => part('ice', [[ico(1.05, 0), 0x9be4fa, [0, 1.1, 0], [.3, .5, 0], [.95, 1.35, .95]], ...ring(6, .85, .4, (x, y, z, a) => [cone(.26, 1.1, 5), 0xc9f3ff, [x, y, z], [Math.cos(a) * .4, 0, -Math.sin(a) * .4]])])
};
