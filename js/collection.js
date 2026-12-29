// Tokens, unlockable items and their models. Tokens only ever come from playing.
const RARITY = [
  { id: 'common', name: 'Common', color: '#b9c0b4', cost: 4 },
  { id: 'uncommon', name: 'Uncommon', color: '#7ecb6b', cost: 4 },
  { id: 'rare', name: 'Rare', color: '#5cb8ee', cost: 3 },
  { id: 'epic', name: 'Epic', color: '#d583e6', cost: 2 },
  { id: 'legendary', name: 'Legendary', color: '#ffb43d', cost: 2 }
];
const FUSE = 4; // this many tokens of one rarity become one of the next

// r = rarity index. free = owned from the start.
const ITEMS = [
  { id: 'staff', kind: 'weapon', r: 0, free: 1, name: 'Oak Staff', text: 'Quick sparks at a single enemy.' },
  { id: 'bow', kind: 'weapon', r: 1, name: "Hunter's Bow", text: 'Rapid arrows with the longest reach.' },
  { id: 'hammer', kind: 'weapon', r: 2, name: 'Storm Hammer', text: 'Lightning that jumps between four enemies.' },
  { id: 'blade', kind: 'weapon', r: 3, name: 'Sunblade', text: 'Burning arcs that set groups alight.' },
  { id: 'scythe', kind: 'weapon', r: 4, name: 'Dragonbone Scythe', text: 'Huge cleaves. Triple damage to bosses.' },
  { id: 'thorn', kind: 'tower', r: 0, name: 'Thorn Totem', text: 'Cheap. Rakes every ground enemy beside it.' },
  { id: 'obelisk', kind: 'tower', r: 1, name: 'Gilded Obelisk', text: 'Pays gold after each wave. Three at most.' },
  { id: 'venom', kind: 'tower', r: 2, name: 'Venom Still', text: 'Lobs flasks that poison groups through armor.' },
  { id: 'prism', kind: 'tower', r: 3, name: 'Sun Prism', text: 'A beam that grows hotter the longer it holds.' },
  { id: 'roost', kind: 'tower', r: 4, name: 'Dragon Roost', text: 'A fire whelp whose breath scorches groups.' },
  { id: 'firebolt', kind: 'spell', r: 0, free: 1, name: 'Firebolt', text: 'Aim it. Blasts a small area.', cd: 16, aim: 2.2 },
  { id: 'gale', kind: 'spell', r: 1, name: 'Gale', text: 'Blows every enemy back along the path.', cd: 32 },
  { id: 'meteor', kind: 'spell', r: 2, name: 'Meteor', text: 'Aim it. A heavy strike over a wide area.', cd: 40, aim: 3.6 },
  { id: 'timestop', kind: 'spell', r: 3, name: 'Time Stop', text: 'Holds every enemy still for four seconds.', cd: 50 },
  { id: 'phoenix', kind: 'spell', r: 4, name: 'Phoenix', text: 'Flies the whole path and burns all it passes.', cd: 60 },
  { id: 'pip', kind: 'wizard', r: 0, free: 1, name: 'Pip the Apprentice', text: 'Wave bonuses pay 10% more gold.', perk: { bonus: 1.1 } },
  { id: 'maren', kind: 'wizard', r: 1, name: 'Maren of the Hedge', text: 'Start each game with 80 extra gold.', perk: { gold: 80 } },
  { id: 'isolde', kind: 'wizard', r: 2, name: 'Isolde Frostcaller', text: 'Towers thaw twice as fast. Slows are stronger.', perk: { thaw: 2, slow: .12 } },
  { id: 'kael', kind: 'wizard', r: 3, name: 'Kael the Pyromancer', text: 'Burning and poison deal 40% more.', perk: { burn: 1.4 } },
  { id: 'orin', kind: 'wizard', r: 4, name: 'Archmage Orin', text: 'Towers deal 15% more. Spells recharge 30% faster.', perk: { dmg: 1.15, cd: .7 } }
];
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));

const Save = (() => {
  const KEY = 'emberwatch-collection', d = { tokens: [0, 0, 0, 0, 0], own: ITEMS.filter(i => i.free).map(i => i.id), weapon: 'staff', wizard: 'pip', spells: ['firebolt'], best: 0 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (Array.isArray(s.tokens)) d.tokens = d.tokens.map((_, i) => Math.max(0, s.tokens[i] | 0));
    if (Array.isArray(s.own)) d.own = [...new Set([...d.own, ...s.own.filter(i => ITEM[i])])];
    const ok = (id, k) => ITEM[id] && ITEM[id].kind === k && d.own.includes(id);
    if (ok(s.weapon, 'weapon')) d.weapon = s.weapon; if (ok(s.wizard, 'wizard')) d.wizard = s.wizard;
    if (Array.isArray(s.spells)) { const v = s.spells.filter(i => ok(i, 'spell')).slice(0, 2); if (v.length) d.spells = v; }
    d.best = s.best | 0;
  } catch (e) { /* storage unavailable: the collection lasts for this visit */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* ignore */ } };
  return {
    d, store, owns: id => d.own.includes(id), perk: k => ITEM[d.wizard].perk[k],
    canUnlock: i => !d.own.includes(i.id) && d.tokens[i.r] >= RARITY[i.r].cost,
    unlock(i) { if (!this.canUnlock(i)) return false; d.tokens[i.r] -= RARITY[i.r].cost; d.own.push(i.id); if (i.kind === 'spell' && d.spells.length < 2) d.spells.push(i.id); store(); return true; },
    fuse(r) { if (r > 3 || d.tokens[r] < FUSE) return false; d.tokens[r] -= FUSE; d.tokens[r + 1]++; store(); return true; },
    equip(i) {
      if (i.kind === 'weapon' || i.kind === 'wizard') d[i.kind] = i.id;
      else if (i.kind === 'spell') { if (d.spells.includes(i.id)) { if (d.spells.length > 1) d.spells = d.spells.filter(s => s !== i.id); } else d.spells = [...d.spells, i.id].slice(-2); }
      store();
    },
    award(list) { list.forEach(r => d.tokens[r]++); store(); }
  };
})();

// Drops for clearing a wave. Later waves lean rarer; bosses add guaranteed tokens.
function waveTokens(w) {
  const out = [], pick = () => { const x = Math.random() * 100, k = Math.min(w, 30); return x < k * .12 ? 4 : x < k * .75 ? 3 : x < 5 + k * 2 ? 2 : x < 24 + k * 2.6 ? 1 : 0; };
  const n = w < 4 ? 1 : 2; for (let i = 0; i < n; i++) out.push(pick());
  if (w % 5 === 0) out.push(w >= 15 ? 2 : 1);
  if (w % 20 === 10) out.push(2, 3);
  if (w % 20 === 0) out.push(3, 3, 4);
  return out;
}

/* ---------- Unlockable towers ---------- */
Object.assign(TOWER_MODELS, {
  thorn(l) {
    const V = 0x4f7f46, base = part('base', [...plinth(l, 0x8a8070, 0x5d5648),
      [cyl(.3, .42, 1.1 + l * .15, 7), C.wood, [0, .95, 0]], [box(.5, .34, .1), C.woodL, [0, 1.15, .32]], [ico(.06, 0), 0xffe169, [.12, 1.2, .38], 0, 0, 'glow'], [ico(.06, 0), 0xffe169, [-.12, 1.2, .38], 0, 0, 'glow'], [box(.26, .06, .05), 0x2a1a14, [0, 1.05, .38]],
      ...[1, -1].map(s => [cone(.12, .6, 4), C.woodL, [.42 * s, 1.5 + l * .1, 0], [0, 0, -.7 * s]])]);
    const spin = part('spin', ring(6 + l * 2, .62, 0, (x, y, z, a) => [cone(.1, .62 + l * .1, 5), rnd() > .4 ? V : 0x7da457, [x * 1.1, .1, z * 1.1], [Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15]]));
    spin.add(at(group('muzzle'), 0, .3, 0)); return group('tower', base, at(spin, 0, .55, 0));
  },
  obelisk(l) {
    const h = 1.3 + l * .3, base = part('base', [...plinth(l, 0xa89c86, 0x776c5a), [cyl(.26, .48, h, 4), 0xc9b894, [0, .4 + h / 2, 0], [0, Math.PI / 4, 0]], [cyl(.38, .43, .12, 4), C.gold, [0, .9, 0], [0, Math.PI / 4, 0], 0, 'metal'], [cyl(.32, .36, .1, 4), C.gold, [0, .4 + h * .7, 0], [0, Math.PI / 4, 0], 0, 'metal'], [cone(.38, .5, 4), C.gold, [0, .62 + h, 0], [0, Math.PI / 4, 0], 0, 'metal'],
      ...Array.from({ length: 5 + l * 3 }, () => { const a = rnd() * TAU, r = rr(.55, .78); return [cyl(.11, .11, .05, 8), C.gold, [Math.cos(a) * r, .45 + rnd() * .1, Math.sin(a) * r], [rr(-.3, .3), 0, rr(-.3, .3)], 0, 'metal']; })]);
    const orbit = part('orbit', ring(l + 1, .6, 0, (x, y, z, a) => [cyl(.14, .14, .04, 10), 0xffd873, [x, 0, z], [Math.PI / 2, 0, a], 0, 'glow'])); orbit.add(group('muzzle'));
    return group('tower', base, at(orbit, 0, 1 + l * .35, 0));
  },
  venom(l) {
    const G = 0x9be84a, base = part('base', [...plinth(l, 0x747a6c, 0x4c5248), [cyl(.5, .6, .4, 8), 0x5a5f55, [0, .6, 0]], [cyl(.2, .3, .12, 8), C.iron, [0, .84, 0], 0, 0, 'metal'], limb([.4, .7, -.3], [.5, 1.7, -.4], .07, .06, C.copper, 'metal'), limb([.5, 1.7, -.4], [.1, 1.8, -.1], .06, .05, C.copper, 'metal'),
      ...ring(l + 1, .72, .56, (x, y, z) => [ico(.13, 1), G, [x, y, z], 0, 0, 'glow'])]);
    const pot = part('yaw', [[ico(.5, 1), 0x3e4a44, [0, .3, 0], 0, [1, .85, 1], 'metal'], [cyl(.42, .36, .12, 10), C.iron, [0, .66, 0], 0, 0, 'metal'], [cyl(.36, .36, .04, 10), G, [0, .71, 0], 0, 0, 'glow'], [ico(.11, 1), 0xc9ff7d, [.12, .76, .1], 0, 0, 'glow'], [ico(.08, 1), 0xc9ff7d, [-.14, .75, -.06], 0, 0, 'glow'], [cyl(.1, .16, .4, 7), C.copper, [0, .46, .5], [.9, 0, 0], 0, 'metal'],
      ...(l > 2 ? [[cone(.09, .3, 4), C.gold, [.45, .5, 0], [0, 0, -.6], 0, 'metal'], [cone(.09, .3, 4), C.gold, [-.45, .5, 0], [0, 0, .6], 0, 'metal']] : [])]);
    pot.add(at(group('muzzle'), 0, .65, .6)); pot.scale.setScalar(.85 + l * .08); return group('tower', base, at(pot, 0, .84, 0));
  },
  prism(l) {
    const h = .9 + l * .2, base = part('base', [...plinth(l, 0xb9ac9a, 0x82776a), [cyl(.3, .5, h, 6), 0xd6c8b0, [0, .4 + h / 2, 0]], [cyl(.5, .3, .16, 6), C.gold, [0, .45 + h, 0], 0, 0, 'metal'], ...ring(3, .42, .8 + h, (x, y, z, a) => [cone(.07, .8, 4), C.gold, [x, y, z], [-Math.cos(a) * .25, 0, Math.sin(a) * .25], 0, 'metal'])]);
    const spin = part('spin', [[octa(.34), 0xffd6ea, 0, 0, [1, 1.5, 1]], [octa(.25), 0xfff4d2, 0, 0, [1.25, 1.75, 1.25], 'glow']]); spin.add(group('muzzle')); spin.scale.setScalar(.85 + l * .15);
    const orbit = part('orbit', ring(l + 2, .62, 0, (x, y, z, a) => [octa(.09), [0xff8f7a, 0xffd76a, 0x8fe8ff][(a * 3 | 0) % 3], [x, 0, z], 0, [1, 1.6, 1], 'glow']));
    return group('tower', base, at(spin, 0, 1.05 + h, 0), at(orbit, 0, 1.05 + h, 0));
  },
  roost(l) {
    const h = .5 + l * .15, base = part('base', [...plinth(l, 0x7d625a, 0x51403c), [ico(.7, 1), 0x6b5550, [0, .5 + h * .4, 0], 0, [1, .4 + h, 1]], ...ring(14, .66, .5 + h, (x, y, z, a) => limb([x, y, z], [x * .5 + z * .75, y + rr(-.05, .14), z * .5 - x * .75], .07, .05, rnd() > .5 ? C.wood : C.woodD)), [ico(.14, 1), 0xffd7a0, [.35, .62 + h, .25], 0, [1, 1.3, 1]], [ico(.13, 1), 0xff9b63, [-.34, .6 + h, .24], 0, [1, 1.3, 1]]]);
    const d = ENEMY_MODELS.dragon({ B: 0xc8482f, BD: 0x7e2626, BL: 0xec7a3c, P: 0xffd9a0, I: 0xffc04a, mem: 0xf08a3c, mem2: 0xd45a30 }); d.scale.setScalar(.33 + l * .05);
    return group('tower', base, at(group('yaw', d), 0, .5 + h, -.05));
  }
});

/* ---------- Wizards and the weapons they carry ---------- */
const WEAPONS = {
  staff: () => part('weapon', [limb([0, -.7, 0], [0, .75, 0], .045, .035, C.wood), [torus(.13, .035, 5, 8, 4.8), C.woodL, [0, .88, 0]], [ico(.1, 1), 0x8ff0c8, [0, .88, 0], 0, 0, 'glow']]),
  bow: () => part('weapon', [[torus(.62, .04, 5, 12, 2.5), C.woodL, [-.35, .1, 0], [0, 0, -1.25]], limb([.08, .68, 0], [.08, -.48, 0], .01, .01, C.bone), limb([-.3, .1, 0], [.5, .1, 0], .02, .02, C.bone), [cone(.06, .16, 4), 0x9dff9a, [.54, .1, 0], [0, 0, -Math.PI / 2], 0, 'glow']]),
  hammer: () => part('weapon', [limb([0, -.6, 0], [0, .6, 0], .05, .05, C.woodD), [box(.62, .34, .34), C.steel, [0, .75, 0], 0, 0, 'metal'], [box(.1, .4, .4), C.gold, [.2, .75, 0], 0, 0, 'metal'], [box(.1, .4, .4), C.gold, [-.2, .75, 0], 0, 0, 'metal'], [octa(.12), C.bolt, [0, .75, .18], 0, 0, 'glow']]),
  blade: () => part('weapon', [limb([0, -.4, 0], [0, -.05, 0], .05, .05, C.leather), [box(.44, .08, .12), C.gold, [0, 0, 0], 0, 0, 'metal'], [box(.17, .95, .04), 0xffe09a, [0, .5, 0], 0, 0, 'glow'], [cone(.085, .24, 4), 0xffe09a, [0, 1.09, 0], 0, [1, 1, .4], 'glow'], [octa(.1), 0xff7040, [0, 0, .07], 0, 0, 'glow']]),
  scythe: () => part('weapon', [limb([0, -.8, 0], [0, .9, 0], .045, .05, C.bone), ...[0, 1, 2, 3].map(i => limb([-.02 + i * .23, .95 - i * i * .035, 0], [.21 + i * .23, .95 - (i + 1) ** 2 * .035, 0], .1 - i * .022, .078 - i * .022, 0xaef0ff, 'glow', 4)), [ico(.14, 0), C.bone, [0, .92, 0]], [octa(.1), C.ember, [0, .72, .06], 0, 0, 'glow']])
};
const WIZ = {
  pip: { robe: 0x6f7f4c, trim: 0xc9a96a, hair: 0x9a5a30 }, maren: { robe: 0x3f7a5c, trim: 0xe08a4a, hair: 0x3a2a26, wide: 1 }, isolde: { robe: 0x4d8fc0, trim: 0xe4f6ff, hair: 0xe8f4fa, crown: 0xa8ecff },
  kael: { robe: 0xa8322e, trim: 0xffb347, hair: 0xff8a3a, crown: 0xffa040, beard: 1 }, orin: { robe: 0x2f3e72, trim: 0xf0c25a, hair: 0xf4f1ea, beard: 1, tall: 1, orbs: 1 }
};
function makeWizard(id, weapon) {
  const w = WIZ[id], body = part('body', [
    [cone(.42, 1.05, 9), w.robe, [0, .52, 0]], [cyl(.4, .45, .1, 9), w.trim, [0, .08, 0]], [box(.12, .85, .05), w.trim, [0, .45, .3], [-.36, 0, 0]], [cyl(.23, .31, .2, 9), w.trim, [0, .74, 0]],
    [ico(.21, 1), 0xe9b993, [0, 1.06, .02]], [ico(.22, 1), w.hair, [0, 1.09, -.05], 0, [1.05, 1.05, .95]], [ico(.032, 0), 0x2a1a18, [.08, 1.08, .21]], [ico(.032, 0), 0x2a1a18, [-.08, 1.08, .21]], [ico(.04, 0), 0xdda07c, [0, 1.03, .24]],
    limb([-.24, .82, 0], [-.42, .56, .22], .1, .08, w.robe), [ico(.07, 0), 0xe9b993, [-.44, .53, .25]],
    ...(w.beard ? [[cone(.17, .52, 7), w.hair, [0, .82, .17], [Math.PI - .22, 0, 0]]] : []),
    ...(w.crown ? ring(7, .2, 1.26, (x, y, z, a) => [cone(.05, .24, 4), w.crown, [x, y, z], [Math.cos(a) * .2, 0, -Math.sin(a) * .2], 0, 'glow'])
      : [[cyl(w.wide ? .5 : .36, w.wide ? .52 : .38, .05, 10), w.robe, [0, 1.2, 0]], [torus(.22, .035, 5, 10), w.trim, [0, 1.25, 0], [Math.PI / 2, 0, 0]], [cone(.24, w.tall ? .85 : .6, 8), w.robe, [0, w.tall ? 1.64 : 1.52, -.04], [-.13, 0, 0]], ...(w.tall ? [[octa(.07), 0xffe27a, [0, 1.5, .18], 0, 0, 'glow'], [octa(.05), 0xffe27a, [.08, 1.72, .08], 0, 0, 'glow']] : [])])
  ]);
  const arm = part('arm', [limb([0, 0, 0], [.14, -.06, .3], .1, .08, w.robe), [ico(.075, 0), 0xe9b993, [.16, -.07, .34]]]);
  const wp = at(WEAPONS[weapon](), .17, .02, .37); arm.add(wp, at(group('muzzle'), .17, .85, .4)); body.add(at(arm, .24, .84, 0));
  const out = group('wizard', body);
  if (w.orbs) out.add(at(part('orbit', ring(3, .7, 0, (x, y, z, a) => [ico(.08, 1), [0xffb43d, 0x8fe8ff, 0xd583e6][Math.round(a / TAU * 3) % 3], [x, y, z], 0, 0, 'glow'])), 0, 1.1, 0));
  return out;
}
const phoenixModel = () => ENEMY_MODELS.dragon({ B: 0xffa030, BD: 0xe0561e, BL: 0xffc850, P: 0xfff0b0, I: 0xffe070, mem: 0xffb040, mem2: 0xff7a28 });
const SPELL_MODELS = {
  firebolt: () => part('s', [[ico(.5, 1), 0xffdf90, 0, 0, 0, 'glow'], ...[0, 1, 2].map(i => [cone(.42 - i * .08, 1.3, 7), [0xff8a38, 0xf2602c, 0xffb347][i], [(i - 1) * .22, .75, -.1 * i], [0, 0, (1 - i) * .25]])]),
  gale: () => part('s', [0, 1, 2, 3].map(i => [torus(.28 + i * .2, .09, 5, 16, 5), [0xdff6f0, 0xaee0d6, 0x86c9c2, 0xc8efe8][i], [Math.sin(i) * .1, i * .36 - .3, 0], [Math.PI / 2 + .2, 0, i * 1.4]])),
  meteor: () => part('s', [[ico(.6, 0), 0x6b5350, 0], [ico(.52, 0), 0xff8a3a, 0, [.5, .4, 0], 1.13, 'glow'], [cone(.5, 1.6, 7), 0xffa644, [.55, .85, -.3], [0, 0, -.6], 0, 'glow'], [ico(.66, 0), 0x7d625c, [-.08, -.06, .12]]]),
  timestop: () => part('s', [[cone(.45, .7, 8), 0xe8d4ff, [0, .36, 0], [Math.PI, 0, 0]], [cone(.45, .7, 8), 0xd9b8f5, [0, -.36, 0]], [cyl(.58, .58, .13, 10), C.gold, [0, .78, 0], 0, 0, 'metal'], [cyl(.58, .58, .13, 10), C.gold, [0, -.78, 0], 0, 0, 'metal'], ...ring(3, .5, 0, (x, y, z) => [cyl(.05, .05, 1.5, 6), C.gold, [x, y, z], 0, 0, 'metal'])]),
  phoenix: phoenixModel
};
const tokenModel = r => part('t', [[cyl(.62, .62, .16, 6 + r * 2), RARITY[r].color, 0, [Math.PI / 2, 0, 0], 0, 'metal'], [torus(.62, .08, 5, 6 + r * 2), 0xfff1cf, 0, 0, 0, 'metal'], [octa(.3), RARITY[r].color, [0, 0, .1], 0, [1, 1.35, .6], 'glow']]);
