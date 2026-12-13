// Ashen Standard — an original initiative-driven tactics game.
// Five heroes carry a fallen banner across three maps. Every unit, friend or
// foe, activates in speed order; each activation grants movement points that
// may be split around one attack or signature ability. Terrain grants cover,
// high ground extends missile range, and between maps the company chooses a
// permanent boon. No assets: every tile, sprite, particle and sound is drawn
// or synthesised here, so the game plays offline from static files.

const cv = document.getElementById('board');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
const COLS = 12, ROWS = 9, TILE = 62, OX = 28, OY = 92;
const PANEL_X = 796;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

const TERRAIN = {
  '.': { name: 'Embergrass', cost: 1, cover: 0, pass: true },
  'f': { name: 'Cinderwood', cost: 2, cover: 25, pass: true },
  'h': { name: 'High ground', cost: 2, cover: 10, pass: true, high: true },
  'w': { name: 'Blackwater', cost: 99, cover: 0, pass: false },
  'r': { name: 'Old ruins', cost: 2, cover: 35, pass: true },
  'b': { name: 'Stone bridge', cost: 1, cover: 0, pass: true },
  's': { name: 'Standing stone', cost: 99, cover: 0, pass: false },
};

const CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 34, atk: 11, def: 4, move: 4, speed: 6, range: [1, 1], hit: 90,
    ability: 'Shield Slam', abilityText: 'Adjacent foe: 8 dmg, 70% stun. Gain 8 shield.',
    blurb: 'Holds the line. Armour turns aside what courage cannot.' },
  archer: { label: 'Archer', glyph: 'A', hp: 24, atk: 10, def: 1, move: 5, speed: 9, range: [2, 3], hit: 88,
    ability: 'Piercing Shot', abilityText: 'Range 2–4. Ignores cover, +3 damage.',
    blurb: 'Counts heartbeats between bowstring and target.' },
  mage: { label: 'Embermage', glyph: 'M', hp: 22, atk: 12, def: 0, move: 4, speed: 7, range: [1, 3], hit: 85,
    ability: 'Ember Nova', abilityText: 'Range 3. Blasts a tile and neighbours for 9, sets burn.',
    blurb: 'The banner burned once. She learned to answer in kind.' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 26, atk: 8, def: 2, move: 4, speed: 8, range: [1, 2], hit: 90,
    ability: 'Mend', abilityText: 'Range 3. Heal an ally for 14 and cleanse burn/stun.',
    blurb: 'Prays with one hand and bandages with the other.' },
  rogue: { label: 'Rogue', glyph: 'R', hp: 25, atk: 11, def: 1, move: 6, speed: 11, range: [1, 1], hit: 94,
    ability: 'Shadowstep', abilityText: 'Teleport up to 4 tiles, then strike for +5 if adjacent.',
    blurb: 'Was never here. The knife, however, insists otherwise.' },
  brute: { label: 'Ash Brute', glyph: 'B', hp: 32, atk: 11, def: 2, move: 4, speed: 5, range: [1, 1], hit: 85,
    ability: 'Crush', abilityText: 'Heavy adjacent blow.', blurb: '' },
  skirmisher: { label: 'Gloom Skirmisher', glyph: 'S', hp: 23, atk: 9, def: 1, move: 6, speed: 10, range: [1, 2], hit: 88,
    ability: 'Hamstring', abilityText: 'Slows its prey.', blurb: '' },
  hexer: { label: 'Cinder Hexer', glyph: 'H', hp: 21, atk: 11, def: 0, move: 4, speed: 7, range: [2, 3], hit: 84,
    ability: 'Hexfire', abilityText: 'Burning ranged curse.', blurb: '' },
  warden: { label: 'The Hollow Warden', glyph: 'W', hp: 58, atk: 14, def: 4, move: 4, speed: 8, range: [1, 2], hit: 88,
    ability: 'Bannerbreak', abilityText: 'A blow meant to end legends.', blurb: '' },
};

const MAPS = [
  {
    name: 'I · The Ember Ford', objective: 'Defeat the ash-raiders holding the ford',
    rows: [
      '....ff....h.',
      '.f....ww..f.',
      '...r..ww....',
      '..f...bb..r.',
      '......bb....',
      '.h....ww..f.',
      '....f.ww....',
      '.r....ww..h.',
      '....ff......',
    ],
    heroes: [['knight', 1, 4], ['archer', 0, 2], ['mage', 0, 6], ['cleric', 1, 6], ['rogue', 2, 3]],
    foes: [['brute', 8, 4], ['skirmisher', 9, 2], ['hexer', 10, 5], ['brute', 9, 6], ['skirmisher', 8, 1], ['hexer', 11, 3]],
  },
  {
    name: 'II · Ruins of the Ninth Bell', objective: 'Break the hexers among the ruins',
    rows: [
      '.ff..r...f..',
      '....s...r...',
      '.r.....ff.h.',
      '...ff.......',
      '.h....s..r..',
      '......ff....',
      '..r...h...f.',
      '.f....r.....',
      '....ff...h..',
    ],
    heroes: [['knight', 1, 4], ['archer', 0, 1], ['mage', 0, 7], ['cleric', 1, 6], ['rogue', 2, 2]],
    foes: [['brute', 9, 4], ['hexer', 10, 1], ['hexer', 10, 7], ['skirmisher', 8, 2], ['skirmisher', 8, 6], ['brute', 11, 4], ['skirmisher', 9, 0]],
  },
  {
    name: 'III · The Hollow Standard', objective: 'Destroy the Hollow Warden and its guard',
    rows: [
      'h...ff....h.',
      '..r......r..',
      '....s..s....',
      '.f........f.',
      '.....rr.....',
      '.f........f.',
      '....s..s....',
      '..r......r..',
      'h...ff....h.',
    ],
    heroes: [['knight', 1, 4], ['archer', 0, 2], ['mage', 0, 6], ['cleric', 1, 7], ['rogue', 2, 4]],
    foes: [['warden', 9, 4], ['brute', 8, 3], ['brute', 8, 5], ['hexer', 11, 2], ['hexer', 11, 6], ['skirmisher', 9, 1], ['skirmisher', 9, 7]],
  },
];

const BOONS = [
  { id: 'vigor', title: 'Banner of Vigour', text: 'Every hero gains +8 max HP and heals fully.', icon: '✚' },
  { id: 'edge', title: 'Whetstone Oath', text: 'Every hero gains +2 attack for the rest of the campaign.', icon: '⚔' },
  { id: 'stride', title: 'Pilgrim Stride', text: 'Every hero gains +1 movement and +1 speed.', icon: '➤' },
  { id: 'ward', title: 'Ashen Ward', text: 'Every hero gains +1 defence and starts each map with 8 shield.', icon: '⛨' },
];

const NAMES = { knight: 'Ser Brannock', archer: 'Ysolde', mage: 'Mira Ashveil', cleric: 'Brother Ansel', rogue: 'Pell' };

let seed = 1234567;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function hash(x, y, n = 0) { let h = (x * 374761393 + y * 668265263 + n * 974634211) | 0; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const key = (x, y) => x + ',' + y;
const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

const G = {
  screen: 'title', mapIndex: 0, round: 1, units: [], queue: [], active: null,
  moveLeft: 0, actionLeft: 1, mode: 'move', hover: null, cursor: { x: 1, y: 4 },
  log: [], particles: [], floaters: [], projectiles: [], buttons: [],
  busyUntil: 0, shake: 0, help: false, sound: true, boons: [], stats: { kills: 0, damage: 0, turns: 0 },
  inspect: null, message: '', messageUntil: 0, aiTimer: 0, offeredBoons: [], time: 0,
};

// ---------- audio: tiny synthesised cues, no files ----------
let audio = null;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.05, slide = 0) {
  if (!G.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* audio is decoration */ }
}
const sfx = {
  select: () => tone(620, .07, 'triangle', .035),
  move: () => tone(240, .09, 'sine', .025, 90),
  hit: () => { tone(150, .16, 'sawtooth', .055, -80); tone(880, .06, 'square', .02); },
  miss: () => tone(420, .12, 'sine', .03, -220),
  heal: () => { tone(523, .16, 'sine', .04); setTimeout(() => tone(784, .2, 'sine', .04), 90); },
  fire: () => tone(110, .35, 'sawtooth', .06, 260),
  death: () => tone(220, .4, 'triangle', .05, -150),
  turn: () => tone(392, .1, 'triangle', .03),
  win: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .28, 'triangle', .05), i * 130)),
};

// ---------- setup ----------
function makeUnit(kind, team, x, y, id) {
  const c = CLASSES[kind];
  const u = { id, kind, team, x, y, px: x, py: y, name: team === 'hero' ? NAMES[kind] : c.label,
    maxHp: c.hp, hp: c.hp, atk: c.atk, def: c.def, move: c.move, speed: c.speed,
    shield: 0, burn: 0, stun: 0, cooldown: 0, alive: true, flash: 0, bob: hash(x, y, id) * 6.28 };
  if (team === 'hero') {
    if (G.boons.includes('vigor')) { u.maxHp += 8; u.hp += 8; }
    if (G.boons.includes('edge')) u.atk += 2;
    if (G.boons.includes('stride')) { u.move += 1; u.speed += 1; }
    if (G.boons.includes('ward')) { u.def += 1; u.shield = 8; }
  }
  return u;
}

function startCampaign() {
  G.boons = []; G.stats = { kills: 0, damage: 0, turns: 0 };
  startMap(0);
}

function startMap(index) {
  G.mapIndex = index; G.round = 1; G.screen = 'battle'; G.help = false;
  const m = MAPS[index]; let id = 1;
  G.units = [
    ...m.heroes.map(([k, x, y]) => makeUnit(k, 'hero', x, y, id++)),
    ...m.foes.map(([k, x, y]) => makeUnit(k, 'foe', x, y, id++)),
  ];
  G.log = [`${m.name} — ${m.objective}.`, 'Initiative is set by speed. The fastest acts first.'];
  buildQueue();
  banner(m.name);
}

function buildQueue() {
  G.queue = G.units.filter(u => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.team === 'hero' ? -1 : 1) || a.id - b.id);
  nextActivation();
}

function banner(text) { G.message = text; G.messageUntil = G.time + 1900; }
function log(text) { G.log.unshift(text); G.log = G.log.slice(0, 6); }
function terrainAt(x, y) { return TERRAIN[MAPS[G.mapIndex].rows[y][x]]; }
function unitAt(x, y) { return G.units.find(u => u.alive && u.x === x && u.y === y); }
function heroes() { return G.units.filter(u => u.alive && u.team === 'hero'); }
function foes() { return G.units.filter(u => u.alive && u.team === 'foe'); }

function nextActivation() {
  if (checkEnd()) return;
  while (G.queue.length && !G.queue[0].alive) G.queue.shift();
  if (!G.queue.length) {
    G.round++;
    for (const u of G.units) if (u.cooldown > 0) u.cooldown--;
    log(`— Round ${G.round} —`);
    buildQueue(); return;
  }
  G.active = G.queue[0];
  G.inspect = G.active;
  G.cursor = { x: G.active.x, y: G.active.y };
  G.moveLeft = G.active.move; G.actionLeft = 1; G.mode = 'move';
  G.stats.turns++;
  if (G.active.burn > 0) {
    G.active.burn--;
    hurt(G.active, 3, null, 'burn');
    log(`${G.active.name} burns for 3.`);
    if (!G.active.alive) { endActivation(); return; }
  }
  if (G.active.stun > 0) {
    G.active.stun--;
    log(`${G.active.name} is stunned and loses the activation.`);
    floater(G.active, 'STUNNED', '#ffd166');
    G.busyUntil = G.time + 650;
    setTimeout(endActivation, 700);
    return;
  }
  sfx.turn();
  if (G.active.team === 'foe') G.aiTimer = G.time + 620;
}

function endActivation() {
  if (G.screen !== 'battle') return;
  G.queue.shift();
  G.mode = 'move';
  nextActivation();
}

function checkEnd() {
  if (G.screen !== 'battle') return true;
  if (!foes().length) {
    if (G.mapIndex >= MAPS.length - 1) { G.screen = 'victory'; sfx.win(); }
    else {
      G.offeredBoons = [...BOONS].sort(() => rnd() - .5).slice(0, 3);
      G.screen = 'upgrade'; sfx.win();
    }
    return true;
  }
  if (!heroes().length) { G.screen = 'defeat'; sfx.death(); return true; }
  return false;
}

// ---------- movement & targeting ----------
function reachable(u, budget) {
  const seen = new Map([[key(u.x, u.y), { x: u.x, y: u.y, cost: 0, prev: null }]]);
  const frontier = [{ x: u.x, y: u.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(x, y);
      if (!t.pass) continue;
      const occ = unitAt(x, y);
      if (occ && occ.team !== u.team) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const old = seen.get(key(x, y));
      if (!old || cost < old.cost) {
        seen.set(key(x, y), { x, y, cost, prev: key(cur.x, cur.y) });
        frontier.push({ x, y, cost });
      }
    }
  }
  for (const [k, v] of seen) { const occ = unitAt(v.x, v.y); if (occ && occ !== u) seen.delete(k); }
  return seen;
}

function pathTo(u, tx, ty, budget) {
  const seen = reachable(u, budget);
  let node = seen.get(key(tx, ty));
  if (!node) return null;
  const path = [];
  while (node) { path.unshift(node); node = node.prev ? seen.get(node.prev) : null; }
  return path;
}

function rangeOf(u) {
  const [lo, hi] = CLASSES[u.kind].range;
  return [lo, hi + (terrainAt(u.x, u.y).high && hi > 1 ? 1 : 0)];
}
function inRange(u, target, lo, hi) { const d = dist(u, target); return d >= lo && d <= hi; }

function forecast(att, def, bonus = 0, ignoreCover = false) {
  const cover = ignoreCover ? 0 : terrainAt(def.x, def.y).cover;
  const highBonus = terrainAt(att.x, att.y).high && !terrainAt(def.x, def.y).high ? 10 : 0;
  const hit = clamp(CLASSES[att.kind].hit + highBonus - cover, 35, 98);
  const dmg = Math.max(1, att.atk + bonus - def.def + (terrainAt(att.x, att.y).high ? 1 : 0));
  return { hit, dmg, crit: 12, cover };
}

function floater(u, text, color = '#fff') {
  G.floaters.push({ x: OX + (u.x + .5) * TILE, y: OY + u.y * TILE - 4, text, color, born: G.time });
}
function burst(x, y, color, n = 18, speed = 2.6) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, s = (0.4 + rnd()) * speed;
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1, decay: .018 + rnd() * .025, color, size: 2 + rnd() * 3.5 });
  }
}
function tileCenter(x, y) { return { x: OX + (x + .5) * TILE, y: OY + (y + .5) * TILE }; }

function hurt(target, amount, source, kind = 'hit') {
  let left = amount;
  if (target.shield > 0 && kind !== 'burn') {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed; left -= absorbed;
    if (absorbed) floater(target, `⛨ ${absorbed}`, '#9fd8ff');
  }
  target.hp -= left; target.flash = G.time + 180;
  if (source && source.team === 'hero') G.stats.damage += amount;
  const c = tileCenter(target.x, target.y);
  burst(c.x, c.y, kind === 'burn' ? '#ff9a3c' : '#e5484d', 14);
  if (target.hp <= 0 && target.alive) {
    target.alive = false; target.hp = 0;
    burst(c.x, c.y, target.team === 'hero' ? '#ffd166' : '#b8a7ff', 34, 3.6);
    floater(target, 'FALLEN', '#ffd166');
    log(`${target.name} falls.`);
    if (source && source.team === 'hero') G.stats.kills++;
    sfx.death(); G.shake = Math.max(G.shake, 5);
  }
}

function strike(att, def, opts = {}) {
  const f = forecast(att, def, opts.bonus || 0, opts.ignoreCover);
  const ranged = dist(att, def) > 1;
  if (ranged) {
    const a = tileCenter(att.x, att.y), b = tileCenter(def.x, def.y);
    G.projectiles.push({ x1: a.x, y1: a.y - 14, x2: b.x, y2: b.y - 14, born: G.time, dur: 260,
      color: att.kind === 'mage' || att.kind === 'hexer' ? '#ff9a3c' : '#ffe9b0' });
  }
  G.busyUntil = G.time + (ranged ? 330 : 220);
  if (rnd() * 100 > f.hit && !opts.sure) {
    floater(def, 'MISS', '#cfd8e3'); log(`${att.name} misses ${def.name} (${f.hit}%).`); sfx.miss();
    return false;
  }
  const crit = rnd() * 100 < f.crit;
  const dmg = Math.round(f.dmg * (crit ? 1.6 : 1));
  hurt(def, dmg, att);
  floater(def, crit ? `CRIT ${dmg}` : `-${dmg}`, crit ? '#ffd166' : '#ffffff');
  log(`${att.name} hits ${def.name} for ${dmg}${crit ? ' — critical!' : ''}.`);
  sfx.hit(); G.shake = Math.max(G.shake, crit ? 6 : 3);
  if (opts.burn && def.alive) { def.burn = Math.max(def.burn, 2); floater(def, 'BURNING', '#ff9a3c'); }
  if (opts.stun && def.alive && rnd() < .7) { def.stun = 1; floater(def, 'STUNNED', '#ffd166'); }
  return true;
}

function moveUnit(u, tx, ty) {
  const path = pathTo(u, tx, ty, G.moveLeft);
  if (!path || path.length < 2) return false;
  const cost = path[path.length - 1].cost;
  u.x = tx; u.y = ty; G.moveLeft -= cost;
  // Animate along the path by interpolating the draw position.
  u.anim = { path: path.map(p => ({ x: p.x, y: p.y })), born: G.time, dur: 110 * (path.length - 1) };
  sfx.move();
  log(`${u.name} moves to ${terrainAt(tx, ty).name.toLowerCase()} (${G.moveLeft} move left).`);
  return true;
}

// ---------- abilities ----------
function useAbility(u, tx, ty) {
  const target = unitAt(tx, ty);
  let ok = false;
  if (u.kind === 'knight' && target && target.team !== u.team && dist(u, target) === 1) {
    u.shield += 8; floater(u, '⛨ +8', '#9fd8ff');
    strike(u, target, { bonus: -3, stun: true }); ok = true;
  } else if (u.kind === 'archer' && target && target.team !== u.team && inRange(u, target, 2, 4)) {
    strike(u, target, { bonus: 3, ignoreCover: true }); ok = true;
  } else if (u.kind === 'mage' && dist(u, { x: tx, y: ty }) <= 3) {
    const c = tileCenter(tx, ty);
    burst(c.x, c.y, '#ff7a2f', 46, 4.2); burst(c.x, c.y, '#ffd166', 24, 2.6);
    G.shake = 8; sfx.fire(); G.busyUntil = G.time + 420;
    let any = false;
    for (const v of G.units.filter(v => v.alive && Math.abs(v.x - tx) + Math.abs(v.y - ty) <= 1)) {
      hurt(v, Math.max(1, 9 - v.def), u); floater(v, `-${Math.max(1, 9 - v.def)}`, '#ffb37a');
      if (v.alive && v.team !== u.team) v.burn = Math.max(v.burn, 2);
      any = true;
    }
    log(any ? `${u.name} unleashes Ember Nova.` : `${u.name} scorches empty ground.`);
    ok = true;
  } else if (u.kind === 'cleric' && target && target.team === u.team && dist(u, target) <= 3) {
    const healed = Math.min(14, target.maxHp - target.hp);
    target.hp += healed; target.burn = 0; target.stun = 0;
    const c = tileCenter(target.x, target.y); burst(c.x, c.y, '#8dffb0', 24, 2);
    floater(target, `+${healed}`, '#8dffb0'); log(`${u.name} mends ${target.name} for ${healed}.`);
    sfx.heal(); ok = true;
  } else if (u.kind === 'rogue' && !target && terrainAt(tx, ty).pass && dist(u, { x: tx, y: ty }) <= 4 && dist(u, { x: tx, y: ty }) > 0) {
    const a = tileCenter(u.x, u.y); burst(a.x, a.y, '#b8a7ff', 26, 2.4);
    u.x = tx; u.y = ty; u.px = tx; u.py = ty;
    const b = tileCenter(tx, ty); burst(b.x, b.y, '#b8a7ff', 26, 2.4);
    log(`${u.name} shadowsteps across the field.`);
    tone(880, .18, 'sine', .04, -500);
    // A free strike if the step lands beside a foe.
    const prey = foes().filter(v => dist(u, v) === 1).sort((p, q) => p.hp - q.hp)[0];
    if (prey) strike(u, prey, { bonus: 5 });
    ok = true;
  }
  if (ok) { u.cooldown = 3; G.actionLeft = 0; G.mode = 'move'; checkEnd(); }
  return ok;
}

function tryAttack(u, target) {
  const [lo, hi] = rangeOf(u);
  if (!target || target.team === u.team || !inRange(u, target, lo, hi) || G.actionLeft < 1) return false;
  strike(u, target, { burn: u.kind === 'mage' || u.kind === 'hexer' });
  G.actionLeft = 0;
  checkEnd();
  return true;
}

// ---------- enemy AI: score every reachable tile against every hero ----------
function aiActivate(u) {
  if (!u.alive || G.screen !== 'battle') { endActivation(); return; }
  // Hexers blast clustered heroes; clerics would mend, brutes simply crush.
  const spots = [...reachable(u, u.move).values()];
  let best = null;
  for (const s of spots) {
    const ghost = { ...u, x: s.x, y: s.y };
    const [lo, hi] = [CLASSES[u.kind].range[0], CLASSES[u.kind].range[1] + (terrainAt(s.x, s.y).high && CLASSES[u.kind].range[1] > 1 ? 1 : 0)];
    for (const hero of heroes()) {
      if (!inRange(ghost, hero, lo, hi)) continue;
      const f = forecast(ghost, hero);
      let score = f.dmg * f.hit / 100 + (f.dmg >= hero.hp + hero.shield ? 60 : 0) + (hero.maxHp - hero.hp) * .12;
      score += terrainAt(s.x, s.y).cover * .08 - s.cost * .4;
      // Prefer not to stand where three heroes can answer.
      score -= heroes().filter(h => dist(h, s) <= h.move + CLASSES[h.kind].range[1]).length * 2.2;
      if (!best || score > best.score) best = { s, hero, score };
    }
  }
  if (best) {
    G.moveLeft = u.move;
    if (best.s.x !== u.x || best.s.y !== u.y) moveUnit(u, best.s.x, best.s.y);
    setTimeout(() => {
      if (u.alive && best.hero.alive) {
        if (u.kind === 'hexer' && u.cooldown === 0) { strike(u, best.hero, { bonus: 2, burn: true }); u.cooldown = 3; }
        else if (u.kind === 'warden' && u.cooldown === 0) { strike(u, best.hero, { bonus: 4 }); u.cooldown = 3; }
        else tryAttack(u, best.hero);
      }
      setTimeout(endActivation, 520);
    }, 430);
    return;
  }
  // No shot: advance toward the nearest hero, favouring cover.
  const target = heroes().sort((a, b) => dist(u, a) - dist(u, b))[0];
  if (target) {
    const spot = spots.sort((a, b) =>
      (dist(a, target) - terrainAt(a.x, a.y).cover * .01) - (dist(b, target) - terrainAt(b.x, b.y).cover * .01))[0];
    G.moveLeft = u.move;
    if (spot && (spot.x !== u.x || spot.y !== u.y)) moveUnit(u, spot.x, spot.y);
  }
  setTimeout(endActivation, 560);
}

// ---------- input ----------
function canvasPos(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
function tileAt(p) {
  const x = Math.floor((p.x - OX) / TILE), y = Math.floor((p.y - OY) / TILE);
  return inBoard(x, y) ? { x, y } : null;
}

cv.addEventListener('mousemove', ev => {
  const p = canvasPos(ev);
  G.hover = tileAt(p);
  if (G.hover) G.cursor = G.hover;
});
cv.addEventListener('click', ev => {
  const p = canvasPos(ev);
  for (const b of G.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h && !b.disabled) { b.fn(); return; }
  }
  if (G.screen !== 'battle' || G.help || G.time < G.busyUntil) return;
  const t = tileAt(p);
  if (!t || !G.active || G.active.team !== 'hero') return;
  const u = G.active, occ = unitAt(t.x, t.y);
  if (occ) G.inspect = occ;
  if (G.mode === 'ability') {
    if (useAbility(u, t.x, t.y)) return;
    G.mode = 'move'; return;
  }
  if (occ && occ.team === 'foe' && tryAttack(u, occ)) return;
  if (!occ && G.moveLeft > 0) moveUnit(u, t.x, t.y);
});

window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'h') { G.help = !G.help; return; }
  if (k === 'm') { G.sound = !G.sound; return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startCampaign(); return; }
  if (G.screen !== 'battle' || !G.active || G.active.team !== 'hero') return;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) {
    ev.preventDefault();
    G.cursor = { x: clamp(G.cursor.x + dirs[k][0], 0, COLS - 1), y: clamp(G.cursor.y + dirs[k][1], 0, ROWS - 1) };
    G.hover = G.cursor;
    const occ = unitAt(G.cursor.x, G.cursor.y);
    if (occ) G.inspect = occ;
  } else if (k === 'enter') {
    const u = G.active, occ = unitAt(G.cursor.x, G.cursor.y);
    if (G.mode === 'ability') useAbility(u, G.cursor.x, G.cursor.y);
    else if (occ && occ.team === 'foe') tryAttack(u, occ);
    else if (!occ) moveUnit(u, G.cursor.x, G.cursor.y);
  } else if (k === ' ') { ev.preventDefault(); endActivation(); }
  else if (k === '1') G.mode = 'move';
  else if (k === '2' && G.active.cooldown === 0 && G.actionLeft > 0) G.mode = 'ability';
  else if (k === 'escape') { G.mode = 'move'; G.help = false; }
  else if (k === 'tab') {
    ev.preventDefault();
    const list = G.units.filter(u => u.alive);
    const i = list.indexOf(G.inspect);
    G.inspect = list[(i + 1) % list.length];
    G.cursor = { x: G.inspect.x, y: G.inspect.y };
  }
});

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size = 15, color = '#e8ddc4', align = 'left', weight = '') {
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxW, size = 14, color = '#cbbf9f', lh = 19) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { text(line, x, yy, size, color); line = ''; yy += lh; }
    line += w + ' ';
  }
  if (line) text(line.trim(), x, yy, size, color);
  return yy + lh;
}
function button(x, y, w, h, label, fn, opts = {}) {
  const disabled = !!opts.disabled;
  ctx.save();
  rr(x, y, w, h, 9);
  ctx.fillStyle = disabled ? 'rgba(70,76,92,.55)' : opts.active ? '#8a5a1d' : 'rgba(43,54,78,.95)';
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffd166' : 'rgba(216,178,106,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 15, disabled ? '#8b93a5' : '#f3e7c8', 'center', 'bold');
  ctx.restore();
  if (!disabled) G.buttons.push({ x, y, w, h, fn });
}

function drawTerrain(x, y) {
  const ch = MAPS[G.mapIndex].rows[y][x];
  const px = OX + x * TILE, py = OY + y * TILE;
  const v = hash(x, y, G.mapIndex * 7);
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  if (ch === 'w') { grad.addColorStop(0, '#1d4e6b'); grad.addColorStop(1, '#12334d'); }
  else if (ch === 'f') { grad.addColorStop(0, '#2c4a2e'); grad.addColorStop(1, '#1e3823'); }
  else if (ch === 'h') { grad.addColorStop(0, '#7a6a45'); grad.addColorStop(1, '#5c4f33'); }
  else if (ch === 'r') { grad.addColorStop(0, '#5d5a52'); grad.addColorStop(1, '#45423c'); }
  else if (ch === 'b') { grad.addColorStop(0, '#8a7a5c'); grad.addColorStop(1, '#6e6047'); }
  else { grad.addColorStop(0, v > .5 ? '#4a5d3a' : '#435636'); grad.addColorStop(1, '#35482c'); }
  ctx.fillStyle = grad; ctx.fillRect(px, py, TILE, TILE);
  // Seeded ground detail: grass flecks, stones, ripples.
  for (let i = 0; i < 7; i++) {
    const gx = px + 5 + hash(x, y, i) * (TILE - 10), gy = py + 5 + hash(y, x, i + 9) * (TILE - 10);
    if (ch === 'w') {
      ctx.strokeStyle = 'rgba(150,210,240,.35)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(gx, gy, 4 + hash(x, y, i + 3) * 5, .2, 2.4); ctx.stroke();
    } else if (ch !== 'b') {
      ctx.strokeStyle = ch === 'f' ? 'rgba(120,190,110,.4)' : 'rgba(190,210,140,.28)';
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy - 5); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 4); ctx.stroke();
    }
  }
  if (ch === 'f') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + hash(x, y, i + 20) * 34, ty = py + 16 + hash(y, x, i + 30) * 30;
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(tx - 2, ty + 6, 4, 9);
      ctx.fillStyle = i ? '#2f6b35' : '#3a7d3f';
      ctx.beginPath(); ctx.moveTo(tx, ty - 17); ctx.lineTo(tx + 12, ty + 9); ctx.lineTo(tx - 12, ty + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,90,.5)'; ctx.beginPath(); ctx.arc(tx - 4, ty - 4, 2, 0, 7); ctx.fill();
    }
  }
  if (ch === 'h') {
    ctx.fillStyle = 'rgba(240,220,170,.35)';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 48); ctx.lineTo(px + 31, py + 16); ctx.lineTo(px + 52, py + 48); ctx.closePath(); ctx.fill();
    text('▲', px + TILE - 11, py + 12, 12, 'rgba(255,225,160,.8)', 'center');
  }
  if (ch === 'r') {
    ctx.fillStyle = '#777165';
    ctx.fillRect(px + 8, py + 34, 18, 16); ctx.fillRect(px + 34, py + 12, 12, 30); ctx.fillRect(px + 30, py + 40, 24, 11);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(px + 34, py + 12, 12, 4);
  }
  if (ch === 's') {
    ctx.fillStyle = '#6d6a72';
    ctx.beginPath(); ctx.moveTo(px + 22, py + 54); ctx.lineTo(px + 27, py + 10); ctx.lineTo(px + 39, py + 8); ctx.lineTo(px + 43, py + 54); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(180,220,255,.55)'; ctx.beginPath(); ctx.moveTo(px + 33, py + 16); ctx.lineTo(px + 31, py + 44); ctx.stroke();
  }
  if (ch === 'b') {
    ctx.strokeStyle = 'rgba(60,48,30,.55)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px, py + i * TILE / 4); ctx.lineTo(px + TILE, py + i * TILE / 4); ctx.stroke(); }
    ctx.fillStyle = '#5d4f36'; ctx.fillRect(px, py + 2, TILE, 5); ctx.fillRect(px, py + TILE - 7, TILE, 5);
  }
  ctx.strokeStyle = 'rgba(10,14,10,.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
}

const TEAM_COLORS = {
  knight: '#3f6fb5', archer: '#3f8f5f', mage: '#b5542d', cleric: '#c9a83c', rogue: '#6b4fa1',
  brute: '#7a3b3b', skirmisher: '#5d5d6e', hexer: '#8a2d5a', warden: '#2b2b38',
};

function drawUnit(u) {
  // Smooth movement along the chosen path.
  let dx = u.x, dy = u.y;
  if (u.anim) {
    const t = clamp((G.time - u.anim.born) / u.anim.dur, 0, 1);
    const seg = t * (u.anim.path.length - 1), i = Math.min(u.anim.path.length - 2, Math.floor(seg)), f = seg - i;
    dx = u.anim.path[i].x + (u.anim.path[i + 1].x - u.anim.path[i].x) * f;
    dy = u.anim.path[i].y + (u.anim.path[i + 1].y - u.anim.path[i].y) * f;
    if (t >= 1) u.anim = null;
  }
  const cx = OX + (dx + .5) * TILE, cy = OY + (dy + .5) * TILE + Math.sin(G.time / 420 + u.bob) * 1.6;
  const col = TEAM_COLORS[u.kind];
  const isActive = G.active === u && G.screen === 'battle';
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 21, 17, 6, 0, 0, 7); ctx.fill();
  if (isActive) {
    ctx.strokeStyle = u.team === 'hero' ? '#ffd166' : '#ff6b6b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 20, 22 + Math.sin(G.time / 180) * 2.5, 8, 0, 0, 7); ctx.stroke();
  }
  // Cloak / body
  const bodyGrad = ctx.createLinearGradient(cx, cy - 18, cx, cy + 22);
  bodyGrad.addColorStop(0, col); bodyGrad.addColorStop(1, '#14161f');
  ctx.fillStyle = G.time < u.flash ? '#ffffff' : bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 21); ctx.quadraticCurveTo(cx - 15, cy - 8, cx - 7, cy - 14);
  ctx.lineTo(cx + 7, cy - 14); ctx.quadraticCurveTo(cx + 15, cy - 8, cx + 13, cy + 21);
  ctx.quadraticCurveTo(cx, cy + 15, cx - 13, cy + 21); ctx.fill();
  ctx.strokeStyle = u.team === 'hero' ? 'rgba(255,209,102,.85)' : 'rgba(255,107,107,.8)';
  ctx.lineWidth = 1.6; ctx.stroke();
  // Head + headgear per class
  ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(cx, cy - 19, 8, 0, 7); ctx.fill();
  ctx.fillStyle = col;
  if (u.kind === 'knight' || u.kind === 'warden' || u.kind === 'brute') {
    ctx.beginPath(); ctx.arc(cx, cy - 20, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 9, cy - 21, 18, 4);
    ctx.fillStyle = u.kind === 'warden' ? '#ff6b6b' : '#ffd166';
    ctx.beginPath(); ctx.moveTo(cx, cy - 34); ctx.lineTo(cx + 4, cy - 26); ctx.lineTo(cx - 4, cy - 26); ctx.closePath(); ctx.fill();
  } else if (u.kind === 'mage' || u.kind === 'hexer') {
    ctx.beginPath(); ctx.moveTo(cx, cy - 38); ctx.lineTo(cx + 11, cy - 18); ctx.lineTo(cx - 11, cy - 18); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx, cy - 19, 9.5, Math.PI * .95, Math.PI * 2.05); ctx.quadraticCurveTo(cx, cy - 12, cx - 9, cy - 18); ctx.fill();
  }
  // Weapon / tool, drawn on the facing side
  const dir = u.team === 'hero' ? 1 : -1;
  ctx.strokeStyle = '#d9dee8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (u.kind === 'knight' || u.kind === 'warden') {
    ctx.beginPath(); ctx.moveTo(cx + dir * 13, cy + 8); ctx.lineTo(cx + dir * 24, cy - 16); ctx.stroke();
    ctx.fillStyle = col; rr(cx - dir * 20 - 7, cy - 8, 14, 20, 4); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6; rr(cx - dir * 20 - 7, cy - 8, 14, 20, 4); ctx.stroke();
  } else if (u.kind === 'archer') {
    ctx.strokeStyle = '#8a5a2d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + dir * 15, cy - 4, 15, -1.25, 1.25, dir < 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx + dir * 20, cy - 18); ctx.lineTo(cx + dir * 20, cy + 10); ctx.stroke();
  } else if (u.kind === 'mage' || u.kind === 'hexer') {
    ctx.strokeStyle = '#6e4a26'; ctx.beginPath(); ctx.moveTo(cx + dir * 14, cy + 16); ctx.lineTo(cx + dir * 18, cy - 22); ctx.stroke();
    const glow = ctx.createRadialGradient(cx + dir * 18, cy - 25, 1, cx + dir * 18, cy - 25, 11);
    glow.addColorStop(0, '#ffe9b0'); glow.addColorStop(1, 'rgba(255,122,47,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx + dir * 18, cy - 25, 11, 0, 7); ctx.fill();
  } else if (u.kind === 'cleric') {
    ctx.strokeStyle = '#c9a83c'; ctx.beginPath(); ctx.moveTo(cx + dir * 14, cy + 14); ctx.lineTo(cx + dir * 16, cy - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + dir * 16 - 6, cy - 18); ctx.lineTo(cx + dir * 16 + 6, cy - 18); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx + dir * 12, cy + 6); ctx.lineTo(cx + dir * 23, cy - 6); ctx.stroke();
  }
  // Class glyph badge + HP bar
  ctx.fillStyle = 'rgba(10,12,18,.85)'; ctx.beginPath(); ctx.arc(cx - 17, cy - 24, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = u.team === 'hero' ? '#ffd166' : '#ff8a8a'; ctx.lineWidth = 1.2; ctx.stroke();
  text(CLASSES[u.kind].glyph, cx - 17, cy - 23, 11, '#f3e7c8', 'center', 'bold');
  const bw = 40, bx = cx - bw / 2, by = cy + 25;
  ctx.fillStyle = 'rgba(0,0,0,.65)'; rr(bx, by, bw, 6, 3); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > .45 ? '#57c46a' : u.hp / u.maxHp > .22 ? '#e8b93c' : '#e5484d';
  if (u.hp > 0) { rr(bx, by, bw * u.hp / u.maxHp, 6, 3); ctx.fill(); }
  if (u.shield > 0) { ctx.fillStyle = '#9fd8ff'; rr(bx, by - 5, Math.min(bw, u.shield * 2), 3, 2); ctx.fill(); }
  const marks = (u.burn ? '🔥' : '') + (u.stun ? '✦' : '');
  if (marks) text(marks, cx + 19, cy - 24, 12, '#ffb37a', 'center');
  ctx.restore();
}

function highlightTiles() {
  if (G.screen !== 'battle' || !G.active || G.active.team !== 'hero' || G.help) return;
  const u = G.active;
  if (G.mode === 'move' && G.moveLeft > 0) {
    for (const s of reachable(u, G.moveLeft).values()) {
      if (s.x === u.x && s.y === u.y) continue;
      ctx.fillStyle = 'rgba(84,160,255,.17)';
      ctx.fillRect(OX + s.x * TILE + 3, OY + s.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(140,200,255,.75)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(OX + s.x * TILE + 3.5, OY + s.y * TILE + 3.5, TILE - 7, TILE - 7);
    }
  }
  // Attackable foes pulse red; ability targets glow violet.
  const [lo, hi] = rangeOf(u);
  for (const v of foes()) {
    const canHit = G.actionLeft > 0 && inRange(u, v, lo, hi);
    if (canHit) {
      ctx.strokeStyle = `rgba(255,80,80,${.65 + Math.sin(G.time / 160) * .3})`; ctx.lineWidth = 3;
      rr(OX + v.x * TILE + 4, OY + v.y * TILE + 4, TILE - 8, TILE - 8, 8); ctx.stroke();
      text('⚔', OX + (v.x + 1) * TILE - 11, OY + v.y * TILE + 12, 15, '#ff8a8a', 'center');
    }
  }
  if (G.mode === 'ability') {
    const reach = u.kind === 'archer' ? 4 : u.kind === 'rogue' ? 4 : 3;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (dist(u, { x, y }) <= reach && dist(u, { x, y }) > 0) {
        ctx.fillStyle = 'rgba(167,120,255,.22)';
        ctx.fillRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
    if (u.kind === 'mage' && G.hover) {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = G.hover.x + dx, y = G.hover.y + dy;
        if (!inBoard(x, y)) continue;
        ctx.fillStyle = 'rgba(255,122,47,.45)';
        ctx.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = '#ffb37a'; ctx.lineWidth = 2;
        ctx.strokeRect(OX + x * TILE + 2.5, OY + y * TILE + 2.5, TILE - 5, TILE - 5);
      }
    }
  }
  // Path preview to the hovered tile.
  if (G.mode === 'move' && G.hover && G.moveLeft > 0 && !unitAt(G.hover.x, G.hover.y)) {
    const path = pathTo(u, G.hover.x, G.hover.y, G.moveLeft);
    if (path && path.length > 1) {
      ctx.fillStyle = '#ffe9b0';
      for (const p of path.slice(1)) { const c = tileCenter(p.x, p.y); ctx.beginPath(); ctx.arc(c.x, c.y, 4.5, 0, 7); ctx.fill(); }
      const end = tileCenter(G.hover.x, G.hover.y);
      text(`${path[path.length - 1].cost} move`, end.x, end.y - 24, 12, '#ffe9b0', 'center', 'bold');
    }
  }
  if (G.cursor) {
    ctx.strokeStyle = 'rgba(255,233,176,.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(OX + G.cursor.x * TILE + 1.5, OY + G.cursor.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
}

function drawPanel() {
  const x = PANEL_X, w = W - PANEL_X - 24;
  ctx.fillStyle = 'rgba(16,21,34,.92)'; rr(x, 92, w, 558, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(216,178,106,.5)'; ctx.lineWidth = 1.4; rr(x, 92, w, 558, 14); ctx.stroke();
  const m = MAPS[G.mapIndex];
  text(m.name, x + 18, 118, 19, '#f3e7c8', 'left', 'bold');
  text(`Round ${G.round} · Foes left ${foes().length} · Heroes ${heroes().length}/5`, x + 18, 142, 13.5, '#a99f86');
  // Initiative queue
  text('TURN ORDER', x + 18, 168, 11.5, '#8fa3c8', 'left', 'bold');
  let qx = x + 18;
  for (const u of G.queue.filter(u => u.alive).slice(0, 9)) {
    const active = u === G.active;
    ctx.fillStyle = active ? (u.team === 'hero' ? '#8a5a1d' : '#7a2d2d') : 'rgba(43,54,78,.9)';
    rr(qx, 180, 42, 44, 8); ctx.fill();
    ctx.strokeStyle = u.team === 'hero' ? '#ffd166' : '#ff8a8a'; ctx.lineWidth = active ? 2.4 : 1.1;
    rr(qx, 180, 42, 44, 8); ctx.stroke();
    text(CLASSES[u.kind].glyph, qx + 21, 196, 17, '#f3e7c8', 'center', 'bold');
    text(`${Math.max(0, u.hp)}♥`, qx + 21, 214, 11, '#cbbf9f', 'center');
    qx += 48;
  }
  // Active / inspected unit card
  const u = G.inspect && G.inspect.alive ? G.inspect : G.active;
  if (u) {
    const cy = 244;
    ctx.fillStyle = 'rgba(255,255,255,.045)'; rr(x + 14, cy, w - 28, 118, 10); ctx.fill();
    ctx.fillStyle = TEAM_COLORS[u.kind]; ctx.beginPath(); ctx.arc(x + 44, cy + 34, 20, 0, 7); ctx.fill();
    text(CLASSES[u.kind].glyph, x + 44, cy + 35, 20, '#fff', 'center', 'bold');
    text(u.name, x + 76, cy + 24, 19, '#f3e7c8', 'left', 'bold');
    text(`${CLASSES[u.kind].label} · ${u.team === 'hero' ? 'Company of the Standard' : 'Ashen foe'} · ${terrainAt(u.x, u.y).name}`, x + 76, cy + 46, 13, '#a99f86');
    const [lo, hi] = rangeOf(u);
    text(`HP ${u.hp}/${u.maxHp}${u.shield ? `  ⛨${u.shield}` : ''}   ATK ${u.atk}   DEF ${u.def}   Move ${u.move}   Range ${lo}–${hi}   Speed ${u.speed}`,
      x + 24, cy + 74, 14.5, '#e8ddc4');
    ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(x + 24, cy + 88, w - 48, 9, 4); ctx.fill();
    ctx.fillStyle = u.hp / u.maxHp > .45 ? '#57c46a' : '#e8b93c';
    rr(x + 24, cy + 88, (w - 48) * clamp(u.hp / u.maxHp, 0, 1), 9, 4); ctx.fill();
    if (u === G.active && u.team === 'hero') {
      text(`▶ Your activation — ${G.moveLeft} move · ${G.actionLeft ? '1 action' : 'action spent'}`, x + 24, cy + 110, 13.5, '#ffd166', 'left', 'bold');
    }
  }
  // Forecast when hovering a foe the active hero can strike
  let fy = 374;
  const hovered = G.hover && unitAt(G.hover.x, G.hover.y);
  if (G.active && G.active.team === 'hero' && hovered && hovered.team === 'foe' && G.actionLeft > 0) {
    const [lo, hi] = rangeOf(G.active);
    if (inRange(G.active, hovered, lo, hi) || G.mode === 'ability') {
      const f = forecast(G.active, hovered, G.mode === 'ability' && G.active.kind === 'archer' ? 3 : 0,
        G.mode === 'ability' && G.active.kind === 'archer');
      ctx.fillStyle = 'rgba(122,45,45,.35)'; rr(x + 14, fy, w - 28, 52, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,138,138,.6)'; rr(x + 14, fy, w - 28, 52, 10); ctx.stroke();
      text(`⚔ Forecast: ${f.hit}% to hit · ${f.dmg} dmg · ${f.crit}% crit${f.cover ? ` · cover −${f.cover}%` : ''}`,
        x + w / 2, fy + 18, 15, '#ffd9d9', 'center', 'bold');
      text(f.dmg >= hovered.hp + hovered.shield ? 'A killing blow, if it lands.' : `${hovered.name} would be left on ${Math.max(0, hovered.hp - f.dmg)} HP.`,
        x + w / 2, fy + 39, 13, '#e8c9c9', 'center');
      fy += 60;
    }
  }
  // Action buttons
  const a = G.active;
  const mine = a && a.team === 'hero' && G.screen === 'battle';
  const by = Math.max(fy + 6, 440);
  if (mine) {
    button(x + 14, by, 132, 44, '➤ Move [1]', () => { G.mode = 'move'; }, { active: G.mode === 'move', disabled: G.moveLeft <= 0 });
    button(x + 156, by, 196, 44, `✦ ${CLASSES[a.kind].ability} [2]`, () => { G.mode = G.mode === 'ability' ? 'move' : 'ability'; sfx.select(); },
      { active: G.mode === 'ability', disabled: a.cooldown > 0 || G.actionLeft < 1, size: 14 });
    button(x + 362, by, 84, 44, 'Wait ⏭', () => endActivation(), { size: 14 });
    text(a.cooldown > 0 ? `${CLASSES[a.kind].ability} recharges in ${a.cooldown} round(s).` : CLASSES[a.kind].abilityText,
      x + 18, by + 62, 13, '#a99f86');
  } else if (a) {
    text(`⏳ ${a.name} is acting…`, x + 18, by + 20, 15, '#ff8a8a', 'left', 'bold');
  }
  // Battle log
  const ly = 540;
  text('BATTLE LOG', x + 18, ly, 11.5, '#8fa3c8', 'left', 'bold');
  G.log.slice(0, 5).forEach((line, i) => {
    ctx.save(); ctx.globalAlpha = 1 - i * .16;
    text(line.length > 58 ? line.slice(0, 57) + '…' : line, x + 18, ly + 22 + i * 19, 13, '#cbbf9f');
    ctx.restore();
  });
}

function drawTopBar() {
  ctx.fillStyle = 'rgba(12,16,26,.94)'; rr(24, 16, W - 48, 62, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(216,178,106,.55)'; ctx.lineWidth = 1.4; rr(24, 16, W - 48, 62, 14); ctx.stroke();
  // Little banner emblem
  ctx.strokeStyle = '#d8b26a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(52, 26); ctx.lineTo(52, 68); ctx.stroke();
  ctx.fillStyle = '#b5542d';
  ctx.beginPath(); ctx.moveTo(52, 28); ctx.quadraticCurveTo(72, 33, 86, 29); ctx.quadraticCurveTo(72, 42, 52, 45); ctx.closePath(); ctx.fill();
  text('ASHEN STANDARD', 98, 40, 25, '#f3e7c8', 'left', 'bold');
  text('initiative tactics · terrain, cover & one burning banner', 99, 62, 13, '#a99f86');
  const m = MAPS[G.mapIndex];
  text(G.screen === 'battle' ? m.objective : 'Three maps. Five heroes. No second banner.',
    W - 210, 40, 15.5, '#e8ddc4', 'right', 'bold');
  text(G.boons.length ? `Boons: ${G.boons.map(id => BOONS.find(b => b.id === id).title).join(' · ')}` : `Kills ${G.stats.kills} · Damage dealt ${G.stats.damage}`,
    W - 210, 62, 13, '#a99f86', 'right');
  button(W - 184, 28, 66, 38, G.sound ? '♪ On' : '♪ Off', () => { G.sound = !G.sound; }, { size: 13 });
  button(W - 108, 28, 66, 38, '? Help', () => { G.help = !G.help; }, { size: 13 });
}

function drawBattle() {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(x, y);
  ctx.strokeStyle = 'rgba(216,178,106,.65)'; ctx.lineWidth = 2;
  ctx.strokeRect(OX - 1, OY - 1, COLS * TILE + 2, ROWS * TILE + 2);
  highlightTiles();
  for (const u of [...G.units].filter(u => u.alive).sort((a, b) => a.y - b.y)) drawUnit(u);
  // Projectiles
  for (const p of G.projectiles) {
    const t = clamp((G.time - p.born) / p.dur, 0, 1);
    const x = p.x1 + (p.x2 - p.x1) * t, y = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * 34;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,176,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - (p.x2 - p.x1) * .06, y + 5); ctx.lineTo(x, y); ctx.stroke();
  }
  G.projectiles = G.projectiles.filter(p => G.time - p.born < p.dur + 40);
  drawPanel();
}

function drawBackdrop() {
  // Faded campaign-map tiles and drifting embers fill the whole stage
  // behind title, boon and ending screens, so no corner sits empty.
  for (let y = 0; y < 11; y++) for (let x = 0; x < 21; x++) {
    const v = hash(x, y, 41);
    ctx.fillStyle = v > .82 ? 'rgba(44,74,46,.5)' : v > .68 ? 'rgba(29,78,107,.42)' : 'rgba(53,72,44,.38)';
    ctx.fillRect(x * TILE, 84 + y * TILE, TILE - 2, TILE - 2);
    if (v > .9) {
      ctx.fillStyle = 'rgba(47,107,53,.65)';
      const tx = x * TILE + 31, ty = 84 + y * TILE + 34;
      ctx.beginPath(); ctx.moveTo(tx, ty - 18); ctx.lineTo(tx + 13, ty + 12); ctx.lineTo(tx - 13, ty + 12); ctx.closePath(); ctx.fill();
    }
  }
  for (let i = 0; i < 46; i++) {
    const ex = hash(i, 7, 3) * W, ey = 100 + ((hash(i, 11, 5) * 620 + G.time * .012 * (1 + hash(i, 3, 9))) % 620);
    ctx.fillStyle = `rgba(255,${150 + Math.floor(hash(i, 5, 1) * 70)},70,${.25 + hash(i, 9, 2) * .5})`;
    ctx.beginPath(); ctx.arc(ex, ey, 1.4 + hash(i, 13, 4) * 2.2, 0, 7); ctx.fill();
  }
}

function drawTitle() {
  // A living battlefield behind the title: map one, fully dressed.
  if (!G.units.length) { const keep = G.screen; startMap(0); G.screen = keep; }
  drawBackdrop();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(x, y);
  for (const u of [...G.units].filter(u => u.alive).sort((a, b) => a.y - b.y)) drawUnit(u);
  ctx.fillStyle = 'rgba(7,9,15,.58)'; ctx.fillRect(0, 84, W, H - 84);
  const cx = W / 2;
  text('⚑', cx, 168, 44, '#ffd166', 'center');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 18;
  text('ASHEN STANDARD', cx, 232, 64, '#f3e7c8', 'center', 'bold');
  ctx.restore();
  text('Turn-based tactics of initiative, cover and one burning banner', cx, 276, 20, '#e8c9a0', 'center');
  wrap('Five heroes cross three maps in speed order — rogue first, brute last. Split your movement around a single strike, ' +
    'hide in cinderwood, shoot from high ground, blast clustered foes with Ember Nova, and choose a permanent boon after every map. ' +
    'Destroy the Hollow Warden to raise the standard again.',
    cx - 430, 322, 860, 16.5, '#ddd2b4', 24);
  // Hero roster strip
  let rx = cx - 430;
  for (const kind of ['knight', 'archer', 'mage', 'cleric', 'rogue']) {
    ctx.fillStyle = 'rgba(16,21,34,.92)'; rr(rx, 404, 164, 104, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(216,178,106,.5)'; rr(rx, 404, 164, 104, 12); ctx.stroke();
    ctx.fillStyle = TEAM_COLORS[kind]; ctx.beginPath(); ctx.arc(rx + 82, 432, 17, 0, 7); ctx.fill();
    text(CLASSES[kind].glyph, rx + 82, 433, 17, '#fff', 'center', 'bold');
    text(NAMES[kind], rx + 82, 462, 14.5, '#f3e7c8', 'center', 'bold');
    text(`${CLASSES[kind].label} · SPD ${CLASSES[kind].speed}`, rx + 82, 482, 12, '#a99f86', 'center');
    text(CLASSES[kind].ability, rx + 82, 498, 12.5, '#ffd166', 'center');
    rx += 176;
  }
  button(cx - 150, 540, 300, 58, '⚔  Raise the Standard', () => startCampaign(), { size: 20 });
  text('Mouse or WASD + Enter · Space ends an activation · H for the field manual', cx, 632, 14, '#a99f86', 'center');
}

function drawUpgrade() {
  drawBackdrop();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(x, y);
  ctx.fillStyle = 'rgba(7,9,15,.66)'; ctx.fillRect(0, 84, W, H - 84);
  const cx = W / 2;
  text('✦  MAP CLEARED  ✦', cx, 160, 20, '#ffd166', 'center', 'bold');
  text(`${MAPS[G.mapIndex].name} is yours`, cx, 202, 40, '#f3e7c8', 'center', 'bold');
  text(`Kills ${G.stats.kills} · Damage dealt ${G.stats.damage} · Activations ${G.stats.turns}`, cx, 240, 16, '#cbbf9f', 'center');
  text('Choose one boon — it lasts for the rest of the campaign. Heroes heal fully.', cx, 278, 17, '#e8ddc4', 'center');
  let bx = cx - 480;
  for (const boon of G.offeredBoons) {
    ctx.fillStyle = 'rgba(16,21,34,.96)'; rr(bx, 316, 304, 216, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 1.6; rr(bx, 316, 304, 216, 16); ctx.stroke();
    text(boon.icon, bx + 152, 366, 42, '#ffd166', 'center');
    text(boon.title, bx + 152, 414, 21, '#f3e7c8', 'center', 'bold');
    wrap(boon.text, bx + 30, 450, 244, 15.5, '#cbbf9f', 22);
    button(bx + 62, 560, 180, 46, 'Take this boon', () => {
      G.boons.push(boon.id); sfx.heal();
      startMap(G.mapIndex + 1);
    }, { size: 15 });
    bx += 328;
  }
  text(`Next: ${MAPS[G.mapIndex + 1].name} — ${MAPS[G.mapIndex + 1].objective}`, cx, 652, 15, '#a99f86', 'center');
}

function drawEnd(won) {
  drawBackdrop();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(x, y);
  for (const u of G.units.filter(u => u.alive)) drawUnit(u);
  ctx.fillStyle = 'rgba(7,9,15,.68)'; ctx.fillRect(0, 84, W, H - 84);
  const cx = W / 2;
  text(won ? '⚑' : '✝', cx, 210, 52, won ? '#ffd166' : '#ff8a8a', 'center');
  text(won ? 'THE STANDARD RISES AGAIN' : 'THE BANNER FALLS', cx, 282, 46, '#f3e7c8', 'center', 'bold');
  wrap(won
    ? 'The Hollow Warden breaks like a burnt beam. On the hill above the ford, five tired heroes raise a standard that is more patch than cloth — and every road home can see it.'
    : 'Ash settles over the field. Somewhere, a rogue is already planning the second attempt. The company will march again.',
    cx - 400, 336, 800, 17, '#ddd2b4', 25);
  text(`Maps cleared ${won ? 3 : G.mapIndex} · Kills ${G.stats.kills} · Damage dealt ${G.stats.damage} · Rounds fought ${G.round}`,
    cx, 430, 17, '#ffd166', 'center', 'bold');
  if (G.boons.length) text(`Boons carried: ${G.boons.map(id => BOONS.find(b => b.id === id).title).join(' · ')}`, cx, 462, 15, '#cbbf9f', 'center');
  button(cx - 160, 506, 320, 56, won ? '⚔  March Again' : '⚔  Try the Campaign Again', () => startCampaign(), { size: 18 });
}

function drawHelp() {
  ctx.fillStyle = 'rgba(5,7,12,.78)'; ctx.fillRect(0, 0, W, H);
  const x = 240, y = 96, w = 800, h = 540;
  ctx.fillStyle = 'rgba(16,21,34,.98)'; rr(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(216,178,106,.7)'; ctx.lineWidth = 1.6; rr(x, y, w, h, 18); ctx.stroke();
  text('FIELD MANUAL', x + w / 2, y + 42, 28, '#f3e7c8', 'center', 'bold');
  const lines = [
    ['Initiative', 'Units act in speed order (see TURN ORDER). Your rogue (11) moves before any brute (5).'],
    ['Activation', 'Movement points may be split around ONE attack or ability. Space / Wait ends the activation.'],
    ['Terrain', 'Cinderwood and ruins cost 2 move but grant 25–35% cover. High ground: +1 missile range, +10% hit, +1 dmg.'],
    ['Forecast', 'Hover a foe in range to see hit chance, damage, crit and cover before you commit.'],
    ['Abilities', 'Shield Slam stuns · Piercing Shot ignores cover · Ember Nova blasts a cross and burns · Mend heals 14 · Shadowstep teleports and strikes. 3-round recharge.'],
    ['Status', 'Burn deals 3 at activation start. Stun skips an activation. Shield absorbs damage first.'],
    ['Campaign', 'Clear a map, choose a permanent boon, heal fully, march on. Three maps; the Warden waits on the third.'],
    ['Keys', 'WASD/arrows move the cursor · Enter confirm · 1 move · 2 ability · Tab inspect · Space wait · M mute · H close.'],
  ];
  let yy = y + 92;
  for (const [head, body] of lines) {
    text(head, x + 36, yy, 16, '#ffd166', 'left', 'bold');
    yy = wrap(body, x + 170, yy, w - 206, 15, '#ddd2b4', 21) + 12;
  }
  button(x + w / 2 - 90, y + h - 62, 180, 44, 'Close [H]', () => { G.help = false; });
}

function frame(now) {
  G.time = now;
  G.buttons = [];
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((rnd() - .5) * G.shake, (rnd() - .5) * G.shake);
    G.shake *= .82; if (G.shake < .3) G.shake = 0;
  }
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1a2233'); bg.addColorStop(1, '#101623');
  ctx.fillStyle = bg; ctx.fillRect(-12, -12, W + 24, H + 24);
  drawTopBar();
  if (G.screen === 'title') drawTitle();
  else if (G.screen === 'battle') drawBattle();
  else if (G.screen === 'upgrade') drawUpgrade();
  else if (G.screen === 'victory') drawEnd(true);
  else if (G.screen === 'defeat') drawEnd(false);
  // Particles & floaters ride above every screen.
  for (const p of G.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += .045; p.life -= p.decay;
    ctx.save(); ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); ctx.restore();
  }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const f of G.floaters) {
    const t = (now - f.born) / 1100;
    ctx.save(); ctx.globalAlpha = clamp(1 - t, 0, 1);
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 5;
    text(f.text, f.x, f.y - t * 42, 17, f.color, 'center', 'bold');
    ctx.restore();
  }
  G.floaters = G.floaters.filter(f => now - f.born < 1100);
  if (G.message && now < G.messageUntil && G.screen === 'battle') {
    const a = clamp((G.messageUntil - now) / 500, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,13,20,.82)'; rr(180, 300, 440, 64, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.7)'; rr(180, 300, 440, 64, 14); ctx.stroke();
    text(G.message, 400, 333, 24, '#f3e7c8', 'center', 'bold');
    ctx.restore();
  }
  if (G.help) drawHelp();
  ctx.restore();
  // Enemy activations run on a timer so the player can read the board.
  if (G.screen === 'battle' && G.active && G.active.team === 'foe' && G.aiTimer && now >= G.aiTimer && !G.help) {
    const u = G.active; G.aiTimer = 0;
    aiActivate(u);
  }
  requestAnimationFrame(frame);
}

// ---------- screenshot staging (?shot=…) — real states of the real game ----------
function stageShot() {
  if (SHOT === 'title') { G.screen = 'title'; startMap(0); G.screen = 'title'; return; }
  if (SHOT === 'battle') {
    startMap(0);
    // Put the company mid-fight: archer active, foes advanced, forecast up.
    const archer = G.units.find(u => u.kind === 'archer');
    archer.x = 4; archer.y = 3;
    const knight = G.units.find(u => u.kind === 'knight'); knight.x = 5; knight.y = 4; knight.shield = 8;
    const rogue = G.units.find(u => u.kind === 'rogue'); rogue.x = 6; rogue.y = 2;
    const mage = G.units.find(u => u.kind === 'mage'); mage.x = 3; mage.y = 6;
    const brute = G.units.find(u => u.kind === 'brute'); brute.x = 7; brute.y = 3; brute.hp = 19;
    const skirm = G.units.filter(u => u.kind === 'skirmisher')[0]; skirm.x = 8; skirm.y = 5; skirm.hp = 14;
    G.queue = [archer, rogue, ...G.units.filter(u => u !== archer && u !== rogue && u.alive)];
    G.active = archer; G.inspect = archer; G.moveLeft = 5; G.actionLeft = 1; G.mode = 'move';
    G.hover = { x: 7, y: 3 }; G.cursor = { x: 7, y: 3 };
    G.round = 3; G.message = ''; G.log = ['Ser Brannock holds the bridge, shield raised.', 'Ysolde draws on the Ash Brute — 88% to hit.', 'Pell slips through the cinderwood.'];
    return;
  }
  if (SHOT === 'nova') {
    startMap(1);
    const mage = G.units.find(u => u.kind === 'mage'); mage.x = 5; mage.y = 4;
    const knight = G.units.find(u => u.kind === 'knight'); knight.x = 6; knight.y = 6; knight.hp = 24;
    const cleric = G.units.find(u => u.kind === 'cleric'); cleric.x = 4; cleric.y = 6;
    const foesNear = G.units.filter(u => u.team === 'foe');
    foesNear[0].x = 8; foesNear[0].y = 4; foesNear[0].hp = 21;
    foesNear[1].x = 8; foesNear[1].y = 3;
    foesNear[2].x = 9; foesNear[2].y = 4;
    foesNear[3].x = 8; foesNear[3].y = 5; foesNear[3].burn = 2;
    G.queue = [mage, ...G.units.filter(u => u !== mage && u.alive)];
    G.active = mage; G.inspect = mage; G.moveLeft = 4; G.actionLeft = 1; G.mode = 'ability';
    G.hover = { x: 8, y: 4 }; G.cursor = { x: 8, y: 4 };
    G.round = 4; G.message = '';
    G.log = ['Mira Ashveil gathers the ember-light…', 'Four foes stand inside the Nova cross.', 'Brother Ansel waits to mend the wounded.'];
    return;
  }
  if (SHOT === 'upgrade') {
    startMap(0);
    G.stats = { kills: 6, damage: 148, turns: 31 };
    G.offeredBoons = [BOONS[0], BOONS[1], BOONS[3]];
    G.screen = 'upgrade';
    return;
  }
  if (SHOT === 'boss') {
    startMap(2);
    const knight = G.units.find(u => u.kind === 'knight'); knight.x = 6; knight.y = 4; knight.shield = 8; knight.hp = 27;
    const rogue = G.units.find(u => u.kind === 'rogue'); rogue.x = 7; rogue.y = 3;
    G.boons = ['edge'];
    G.round = 5; G.message = '';
    G.log = ['The Hollow Warden raises its broken standard.', 'Ser Brannock answers, shield high.'];
    return;
  }
}

stageShot();
requestAnimationFrame(frame);
