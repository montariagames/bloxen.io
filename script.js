import * as THREE from 'three';

/* =========================================================
   BLOXEN.IO — by Montaria Games
   Optional online play: put your WebSocket server URL here
   (see server.js). Leave '' for offline / bots only.
   ========================================================= */
const MULTIPLAYER_URL = ''; // e.g. 'wss://your-server.example.com'

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const V3 = THREE.Vector3;
const show = s => $(s).classList.remove('hidden'), hide = s => $(s).classList.add('hidden');

/* ---------------- Save data ---------------- */
const SAVE_KEY = 'bloxen_save_v1';
let save = Object.assign(
  { coins: 500, owned: ['rookie'], skin: 'rookie', lang: 'en', name: 'Player' + Math.floor(Math.random() * 9000 + 1000) },
  JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')
);
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------------- Languages ---------------- */
const LANGS = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português', ar: 'العربية' };
const T = {
  en: { news: 'News', languages: 'Languages', privacy: 'Privacy Policy', contacts: 'Contacts', socials: 'Socials', about: 'About Us', play: 'Play', skins: 'Skins', resume: 'Resume', quit: 'Quit to Menu', back: 'Back to Menu', buy: 'Buy', equip: 'Equip', equipped: 'Equipped', choose: 'Choose a game mode' },
  es: { news: 'Noticias', languages: 'Idiomas', privacy: 'Política de privacidad', contacts: 'Contactos', socials: 'Redes sociales', about: 'Sobre nosotros', play: 'Jugar', skins: 'Skins', resume: 'Continuar', quit: 'Salir al menú', back: 'Volver al menú', buy: 'Comprar', equip: 'Equipar', equipped: 'Equipado', choose: 'Elige un modo de juego' },
  fr: { news: 'Actualités', languages: 'Langues', privacy: 'Politique de confidentialité', contacts: 'Contacts', socials: 'Réseaux sociaux', about: 'À propos', play: 'Jouer', skins: 'Skins', resume: 'Reprendre', quit: 'Quitter vers le menu', back: 'Retour au menu', buy: 'Acheter', equip: 'Équiper', equipped: 'Équipé', choose: 'Choisis un mode de jeu' },
  de: { news: 'Neuigkeiten', languages: 'Sprachen', privacy: 'Datenschutz', contacts: 'Kontakt', socials: 'Soziale Medien', about: 'Über uns', play: 'Spielen', skins: 'Skins', resume: 'Fortsetzen', quit: 'Zum Menü', back: 'Zurück zum Menü', buy: 'Kaufen', equip: 'Anlegen', equipped: 'Angelegt', choose: 'Wähle einen Spielmodus' },
  pt: { news: 'Notícias', languages: 'Idiomas', privacy: 'Política de Privacidade', contacts: 'Contactos', socials: 'Redes Sociais', about: 'Sobre Nós', play: 'Jogar', skins: 'Skins', resume: 'Continuar', quit: 'Sair para o menu', back: 'Voltar ao menu', buy: 'Comprar', equip: 'Equipar', equipped: 'Equipado', choose: 'Escolhe um modo de jogo' },
  ar: { news: 'الأخبار', languages: 'اللغات', privacy: 'سياسة الخصوصية', contacts: 'اتصل بنا', socials: 'التواصل الاجتماعي', about: 'من نحن', play: 'العب', skins: 'الأزياء', resume: 'متابعة', quit: 'الخروج إلى القائمة', back: 'العودة إلى القائمة', buy: 'شراء', equip: 'ارتداء', equipped: 'مرتدى', choose: 'اختر وضع اللعب' }
};
const t = k => (T[save.lang] && T[save.lang][k]) || T.en[k] || k;
function applyLang() {
  $$('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  document.documentElement.dir = save.lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = save.lang;
  if (!$('#shop').classList.contains('hidden')) renderShop();
}

/* ---------------- Game modes ---------------- */
const MODES = [
  { id: 'survival', name: 'Survival', icon: '⛏️', desc: 'Gather blocks, survive the night.' },
  { id: 'peaceful', name: 'Peaceful', icon: '🌼', desc: 'Build and explore, no monsters.' },
  { id: 'creative', name: 'Creative', icon: '🎨', desc: 'Unlimited blocks and flying.' },
  { id: 'infection', name: 'Infection', icon: '☣️', desc: 'Survive 90s against the horde.' },
  { id: 'skywars', name: 'Skywars', icon: '🏝️', desc: 'Floating islands. Last one wins.' },
  { id: 'bedwars', name: 'Bedwars', icon: '🛏️', desc: 'Guard your bed, break theirs.' }
];

/* ---------------- Blocks ---------------- */
const BLOCKS = { 1: '#5fae3b', 2: '#7a5233', 3: '#8a8a8f', 4: '#6b4a2b', 5: '#2f7d32', 6: '#e3d49a', 7: '#b88a4a', 8: '#a4472f', 9: '#eeeeee', 10: '#d63a3a', 11: '#3a63d6', 12: '#ffe27a', 13: '#2a2a2e', 20: '#e0385a', 21: '#3aa0e0' };
const COL = {}; for (const k in BLOCKS) { const c = new THREE.Color(BLOCKS[k]); COL[k] = [c.r, c.g, c.b]; }
const SLOTS = [7, 3, 2, 8, 6, 10, 11, 12, 4]; // hotbar

/* ---------------- Skins (premium, bought with BloxenCoin) ---------------- */
const SKINS = [
  { id: 'rookie', name: 'Rookie', price: 0, desc: 'Everyone starts somewhere.', head: '#c68b59', hair: '#3b2a1a', torso: '#2e9bd6', arms: '#2e9bd6', legs: '#3b3fa8', hand: '#c68b59', accent: '#fff', glow: '#fff', extras: [] },
  { id: 'ninja', name: 'Cyber Ninja', price: 300, desc: 'Stealth suit with neon circuitry, glowing visor and a flowing scarf.', head: '#15151c', torso: '#15151c', arms: '#15151c', legs: '#101015', hand: '#15151c', boots: '#222', accent: '#00e5ff', glow: '#00e5ff', extras: ['visor', 'stripes', 'scarf', 'antenna'] },
  { id: 'pumpkin', name: 'Pumpkin King', price: 450, desc: 'A haunting jack-o-lantern head, witch hat and glowing grin.', head: '#e8751a', torso: '#1a1a1a', arms: '#1a1a1a', legs: '#2b1b3a', hand: '#e8751a', accent: '#2e8b2e', glow: '#ffd23a', extras: ['jack', 'hat', 'scarf', 'stripes'] },
  { id: 'galaxy', name: 'Galaxy Knight', price: 650, desc: 'Cosmic plate armor, star-pink visor, plumed helmet and royal cape.', head: '#8c8cff', helm: '#4b2fb0', torso: '#241a5a', arms: '#241a5a', legs: '#1b1445', hand: '#cfd2ff', boots: '#4b2fb0', accent: '#6a3df0', glow: '#ff6bf5', extras: ['visor', 'helmet', 'plume', 'armor', 'cape'] },
  { id: 'frost', name: 'Frost Queen', price: 700, desc: 'Icy crown, long frozen hair, fur collar and a glittering cape.', head: '#f2d8c9', hair: '#bfe9ff', torso: '#7fd0ff', arms: '#7fd0ff', legs: '#4aa6e0', hand: '#f2d8c9', collar: '#ffffff', accent: '#e6f8ff', glow: '#9fe8ff', extras: ['crown', 'collar', 'cape', 'hairlong', 'glowEyes', 'stripes'] },
  { id: 'lava', name: 'Lava Golem', price: 800, desc: 'Cracked obsidian body, molten veins, horns and burning eyes.', head: '#2a1e1a', torso: '#3a2a24', arms: '#3a2a24', legs: '#2a1e1a', hand: '#4a2f22', accent: '#ff3d00', glow: '#ff6a00', extras: ['cracks', 'spikes', 'visor', 'horns'] },
  { id: 'unicorn', name: 'Rainbow Unicorn', price: 900, desc: 'Magical horn, rainbow mane and a shimmering rainbow tunic.', head: '#fff0f8', torso: '#ffffff', arms: '#ffd6f0', legs: '#d6f0ff', hand: '#fff0f8', accent: '#ff7bd5', glow: '#ffe14d', extras: ['unihorn', 'rainbow', 'rainbowHair'] },
  { id: 'dragon', name: 'Dragon Slayer', price: 1000, desc: 'Scaled red-gold armor, curved horns, glowing eyes and giant wings.', head: '#b02a1a', torso: '#8a1d12', arms: '#8a1d12', legs: '#5a120c', hand: '#e0a526', boots: '#e0a526', accent: '#e0a526', glow: '#ffcf3a', extras: ['horns', 'armor', 'wings', 'glowEyes'] },
  { id: 'pharaoh', name: 'Golden Pharaoh', price: 1200, desc: 'Striped royal headdress, jeweled gold collar and radiant eyes.', head: '#8a5a2b', torso: '#f0e0b0', arms: '#d4a017', legs: '#f0e0b0', hand: '#8a5a2b', boots: '#d4a017', collar: '#d4a017', accent: '#d4a017', stripe: '#1e5bd6', glow: '#38e1ff', extras: ['headdress', 'collar', 'glowEyes', 'stripes'] },
  // Hidden (not sold): mobs & teams
  { id: 'zombie', hidden: true, head: '#4f8a3a', torso: '#2b6a8a', arms: '#4f8a3a', legs: '#2a2a6a', hand: '#4f8a3a', accent: '#fff', glow: '#ff2a2a', extras: ['glowEyes'], zombie: true },
  { id: 'blue', hidden: true, head: '#e0b48c', torso: '#2a62d6', arms: '#2a62d6', legs: '#1c3d94', hand: '#e0b48c', helm: '#1c3d94', accent: '#7fb0ff', glow: '#7fb0ff', extras: ['helmet', 'armor'] }
];
const getSkin = id => SKINS.find(s => s.id === id) || SKINS[0];
const SHOP_SKINS = SKINS.filter(s => !s.hidden);

/* ---------------- Three.js setup ---------------- */
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 40, 115);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
camera.rotation.order = 'YXZ';
const ambient = new THREE.AmbientLight(0xffffff, 1); scene.add(ambient);
const sunLight = new THREE.DirectionalLight(0xffffff, 0.7); sunLight.position.set(0.5, 1, 0.3); scene.add(sunLight);
const worldMat = new THREE.MeshBasicMaterial({ vertexColors: true });
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const SKY_DAY = new THREE.Color(0x87ceeb), SKY_NIGHT = new THREE.Color(0x070b1f);
function setDaylight(b) {
  const c = SKY_NIGHT.clone().lerp(SKY_DAY, (b - 0.25) / 0.75);
  scene.background = c; scene.fog.color.copy(c);
  worldMat.color.setScalar(b); sunLight.intensity = 0.7 * b; ambient.intensity = 0.3 + 0.7 * b;
}

/* ---------------- World ---------------- */
const W = 64, D = 64, H = 40, CH = 16, NC = W / CH;
const world = new Uint8Array(W * H * D);
const idx = (x, y, z) => (y * D + z) * W + x;
const inB = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < H;
const getB = (x, y, z) => inB(x, y, z) ? world[idx(x, y, z)] : 0;
function solid(x, y, z) {
  if (x < 0 || z < 0 || x >= W || z >= D) return y >= -5;
  if (y < 0 || y >= H) return false;
  return world[idx(x, y, z)] !== 0;
}
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const heightAt = (x, z) => Math.floor(10 + Math.sin(x * .13) * 3 + Math.cos(z * .11) * 3 + Math.sin((x + z) * .06) * 3);
const surfaceY = (x, z) => { x |= 0; z |= 0; for (let y = H - 1; y >= 0; y--) if (world[idx(x, y, z)]) return y; return 0; };

function generate(mode) {
  world.fill(0);
  const r = rng(1337);
  const set = (x, y, z, b) => { if (inB(x, y, z)) world[idx(x, y, z)] = b; };
  if (mode === 'skywars') {
    const island = (cx, cy, cz, rad) => {
      for (let d = 0; d < rad; d++) {
        const rr = (rad - d) * (rad - d);
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++)
          if (dx * dx + dz * dz <= rr) set(cx + dx, cy - d, cz + dz, d === 0 ? 1 : d < 3 ? 2 : 3);
      }
    };
    island(32, 20, 32, 7);
    [[12, 12], [52, 12], [12, 52], [52, 52]].forEach(p => island(p[0], 18, p[1], 5));
    [[32, 32], [12, 12], [52, 52]].forEach(p => { const y = p[0] === 32 ? 20 : 18; for (let i = 1; i <= 4; i++) set(p[0] + 2, y + i, p[1] + 2, 4); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { set(p[0] + 2 + dx, y + 5, p[1] + 2 + dz, 5); } });
    set(32, 21, 30, 12); set(33, 21, 30, 8); set(31, 21, 30, 12); // loot-ish blocks
  } else if (mode === 'bedwars') {
    const base = (cz, wool, bed) => {
      for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) {
        const edge = Math.abs(dx) === 5 || Math.abs(dz) === 5;
        set(32 + dx, 10, cz + dz, edge ? wool : 7); set(32 + dx, 9, cz + dz, 3);
      }
      const bz = cz + (cz < 32 ? -3 : 3);
      set(32, 11, bz, bed); set(31, 11, bz, wool); set(33, 11, bz, wool); set(32, 11, bz + (cz < 32 ? -1 : 1), wool);
    };
    base(12, 10, 20); base(52, 11, 21);
    for (let z = 18; z <= 46; z++) for (let dx = -1; dx <= 1; dx++) set(32 + dx, 10, z, 6);
    for (let dx = -4; dx <= 4; dx++) for (let dz = 28; dz <= 36; dz++) set(32 + dx, 10, dz, 3);
    set(32, 11, 32, 12); // mid generator
  } else {
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const h = heightAt(x, z);
      for (let y = 0; y <= h; y++) set(x, y, z, y === 0 ? 13 : y < h - 3 ? 3 : y < h ? 2 : (h <= 9 ? 6 : 1));
    }
    for (let x = 2; x < W - 2; x++) for (let z = 2; z < D - 2; z++) {
      if (r() > 0.012 || Math.hypot(x - 32, z - 32) < 5) continue;
      const h = heightAt(x, z); if (h <= 9) continue;
      const th = 4 + Math.floor(r() * 2);
      for (let i = 1; i <= th; i++) set(x, h + i, z, 4);
      for (let dy = th - 1; dy <= th + 1; dy++) {
        const rad = dy === th + 1 ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) + Math.abs(dz) > rad + 1) continue;
          if (!getB(x + dx, h + dy, z + dz)) set(x + dx, h + dy, z + dz, 5);
        }
      }
    }
  }
}

/* ---------------- Chunk meshing ---------------- */
const FACES = [
  { d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1 },
  { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: .5 },
  { d: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: .8 },
  { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: .8 },
  { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: .65 },
  { d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: .65 }
];
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const chunkMeshes = [];
function buildChunk(cx, cz) {
  const pos = [], col = [], ind = []; let n = 0;
  for (let y = 0; y < H; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
    const b = world[idx(x, y, z)]; if (!b) continue;
    const c = COL[b], v = 0.88 + hash(x, y, z) * 0.12;
    for (const f of FACES) {
      if (getB(x + f.d[0], y + f.d[1], z + f.d[2])) continue;
      const s = b === 12 ? 1 : f.s * v;
      for (const q of f.c) { pos.push(x + q[0], y + q[1], z + q[2]); col.push(c[0] * s, c[1] * s, c[2] * s); }
      ind.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
  }
  const key = cz * NC + cx; let m = chunkMeshes[key];
  if (!m) { m = new THREE.Mesh(new THREE.BufferGeometry(), worldMat); m.frustumCulled = false; scene.add(m); chunkMeshes[key] = m; }
  m.geometry.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ind); m.geometry = g;
}
const rebuildAll = () => { for (let cx = 0; cx < NC; cx++) for (let cz = 0; cz < NC; cz++) buildChunk(cx, cz); };
const dirty = new Set();
function markDirty(x, z) {
  const cx = x >> 4, cz = z >> 4; dirty.add(cz * NC + cx);
  if (x % CH === 0 && cx > 0) dirty.add(cz * NC + cx - 1);
  if (x % CH === CH - 1 && cx < NC - 1) dirty.add(cz * NC + cx + 1);
  if (z % CH === 0 && cz > 0) dirty.add((cz - 1) * NC + cx);
  if (z % CH === CH - 1 && cz < NC - 1) dirty.add((cz + 1) * NC + cx);
}
function setBlock(x, y, z, b, remote) {
  if (!inB(x, y, z)) return;
  world[idx(x, y, z)] = b; markDirty(x, z);
  if (!remote && MP.ws && MP.ws.readyState === 1) MP.ws.send(JSON.stringify({ t: 'b', x, y, z, id: b }));
}
const flushDirty = () => { dirty.forEach(k => buildChunk(k % NC, Math.floor(k / NC))); dirty.clear(); };

/* ---------------- Raycast (voxel DDA) ---------------- */
function raycast(o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const dx = d.x ? Math.abs(1 / d.x) : Infinity, dy = d.y ? Math.abs(1 / d.y) : Infinity, dz = d.z ? Math.abs(1 / d.z) : Infinity;
  let tx = d.x ? (d.x > 0 ? (x + 1 - o.x) : (o.x - x)) * dx : Infinity;
  let ty = d.y ? (d.y > 0 ? (y + 1 - o.y) : (o.y - y)) * dy : Infinity;
  let tz = d.z ? (d.z > 0 ? (z + 1 - o.z) : (o.z - z)) * dz : Infinity;
  let t = 0, f = [0, 0, 0];
  while (t <= max) {
    if (getB(x, y, z)) return { x, y, z, nx: f[0], ny: f[1], nz: f[2], t };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += dx; f = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += dy; f = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += dz; f = [0, 0, -sz]; }
  }
  return null;
}

/* ---------------- Physics ---------------- */
function collides(px, py, pz, w, h) {
  const e = 1e-4;
  for (let y = Math.floor(py); y <= Math.floor(py + h - e); y++)
    for (let z = Math.floor(pz - w / 2); z <= Math.floor(pz + w / 2 - e); z++)
      for (let x = Math.floor(px - w / 2); x <= Math.floor(px + w / 2 - e); x++)
        if (solid(x, y, z)) return true;
  return false;
}
function moveBody(b, dt, grav = true) {
  const w = 0.6, h = 1.8;
  if (grav) { b.vel.y -= 26 * dt; if (b.vel.y < -50) b.vel.y = -50; }
  b.hitH = false;
  let nx = b.pos.x + b.vel.x * dt; if (collides(nx, b.pos.y, b.pos.z, w, h)) { b.vel.x = 0; b.hitH = true; } else b.pos.x = nx;
  let nz = b.pos.z + b.vel.z * dt; if (collides(b.pos.x, b.pos.y, nz, w, h)) { b.vel.z = 0; b.hitH = true; } else b.pos.z = nz;
  let ny = b.pos.y + b.vel.y * dt;
  if (collides(b.pos.x, ny, b.pos.z, w, h)) {
    if (b.vel.y < 0) { b.onGround = true; b.landV = b.vel.y; b.pos.y = Math.floor(ny) + 1; }
    b.vel.y = 0;
  } else { b.pos.y = ny; b.onGround = false; }
}

/* ---------------- Character builder (skins) ---------------- */
const RAINBOW = ['#ff3b3b', '#ff9a3b', '#ffe53b', '#4cdc4c', '#3b9aff', '#a34cff'];
function buildCharacter(s) {
  const g = new THREE.Group(), L = {};
  const has = k => s.extras && s.extras.includes(k);
  const mat = (c, glow) => glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c });
  const box = (w, h, d, c, x, y, z, parent = g, glow = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, glow)); m.position.set(x, y, z); parent.add(m); return m;
  };
  const rnd = rng(7);

  // ----- head (front faces -Z)
  const head = new THREE.Group(); head.position.set(0, 1.75, 0); g.add(head);
  box(.5, .5, .5, s.head, 0, 0, 0, head);
  if (has('jack')) {
    [-1, 1].forEach(sx => box(.1, .1, .02, s.glow, sx * .12, .06, -.255, head, true));
    box(.32, .07, .02, s.glow, 0, -.1, -.255, head, true); box(.06, .09, .02, s.head, 0, -.1, -.256, head);
  } else if (has('visor')) {
    box(.52, .13, .1, s.glow, 0, .04, -.2, head, true);
  } else {
    [-1, 1].forEach(sx => {
      if (has('glowEyes')) box(.1, .08, .02, s.glow, sx * .12, .04, -.255, head, true);
      else { box(.12, .08, .02, '#fff', sx * .12, .04, -.255, head); box(.06, .08, .02, '#2a3a8a', sx * .1, .04, -.262, head); }
    });
  }
  if (s.hair) { box(.54, .12, .54, s.hair, 0, .27, 0, head); box(.54, .45, .1, s.hair, 0, -.02, .22, head); box(.54, .1, .1, s.hair, 0, .2, -.22, head); }
  if (has('hairlong')) box(.54, .9, .1, s.hair, 0, -.3, .22, head);
  if (has('rainbowHair')) {
    RAINBOW.forEach((c, i) => box(.09, .8, .08, c, -.225 + i * .09, -.15, .24, head));
    RAINBOW.forEach((c, i) => box(.09, .1, .56, c, -.225 + i * .09, .27, 0, head));
  }
  if (s.helm) { box(.57, .2, .57, s.helm, 0, .2, 0, head); box(.1, .3, .59, s.helm, 0, .26, 0, head); }
  if (has('plume')) box(.08, .22, .5, s.accent, 0, .46, .05, head);
  if (has('horns')) [-1, 1].forEach(sx => {
    const h1 = box(.1, .28, .1, s.accent, sx * .2, .34, 0, head); h1.rotation.z = -sx * .35;
    const h2 = box(.08, .2, .08, s.accent, sx * .3, .52, 0, head); h2.rotation.z = -sx * .7;
  });
  if (has('crown')) for (let i = -2; i <= 2; i++) [-.2, .2].forEach(z => box(.07, i % 2 ? .12 : .22, .07, s.accent, i * .1, .31, z, head, true));
  if (has('unihorn')) { const c = new THREE.Mesh(new THREE.ConeGeometry(.07, .38, 6), mat(s.glow, true)); c.position.set(0, .42, -.18); c.rotation.x = -.4; head.add(c); }
  if (has('antenna')) { box(.04, .22, .04, s.glow, .18, .36, .1, head, true); box(.09, .09, .09, s.glow, .18, .5, .1, head, true); }
  if (has('headdress')) {
    box(.55, .1, .55, s.accent, 0, .22, 0, head, true);
    [-1, 1].forEach(sx => { box(.12, .58, .36, s.accent, sx * .31, -.08, .02, head); [.15, 0, -.15, -.3].forEach(y => box(.125, .06, .37, s.stripe, sx * .31, y, .02, head)); });
    box(.06, .16, .06, s.glow, 0, .32, -.25, head, true);
  }
  if (has('hat')) {
    box(.78, .05, .78, '#1b1b22', 0, .27, 0, head);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.26, .6, 8), mat('#1b1b22')); cone.position.y = .6; head.add(cone);
    box(.46, .09, .46, s.accent, 0, .34, 0, head);
  }

  // ----- torso
  box(.5, .75, .25, s.torso, 0, 1.125, 0);
  if (has('stripes')) { [-1, 1].forEach(sx => box(.06, .7, .02, s.glow, sx * .13, 1.125, -.135, g, true)); box(.4, .05, .02, s.glow, 0, .86, -.135, g, true); }
  if (has('armor')) { box(.56, .42, .3, s.accent, 0, 1.25, 0); box(.54, .1, .28, '#222', 0, .84, 0); box(.14, .14, .02, s.glow, 0, 1.3, -.16, g, true); }
  if (has('rainbow')) RAINBOW.forEach((c, i) => box(.52, .12, .02, c, 0, 1.45 - i * .12, -.135));
  if (has('cracks')) for (let i = 0; i < 9; i++) box(.04 + rnd() * .05, .1 + rnd() * .16, .02, s.glow, (rnd() - .5) * .4, .8 + rnd() * .6, -.135, g, true);
  if (has('collar')) box(.64, .14, .36, s.collar || s.accent, 0, 1.47, 0);
  if (has('scarf')) { box(.58, .13, .32, s.accent, 0, 1.45, 0); box(.12, .55, .04, s.accent, .15, 1.2, .18); }
  if (has('cape')) { const c = box(.52, .98, .04, s.accent, 0, 1.0, .17); c.rotation.x = .08; box(.54, .04, .05, s.glow, 0, .52, .2, g, true); }
  if (has('wings')) [-1, 1].forEach(sx => {
    const wg = new THREE.Group(); wg.position.set(sx * .2, 1.35, .17); wg.rotation.z = sx * .45; wg.rotation.y = sx * .35; g.add(wg);
    box(.95, .06, .4, s.accent, sx * .5, .1, 0, wg); box(.75, .06, .35, s.torso, sx * .42, -.08, .05, wg); box(.5, .06, .3, s.accent, sx * .32, -.24, .08, wg);
  });

  // ----- arms & legs (pivot at shoulder / hip so they can swing)
  [-1, 1].forEach(sx => {
    const arm = new THREE.Group(); arm.position.set(sx * .375, 1.5, 0); g.add(arm);
    box(.25, .75, .25, s.arms, 0, -.375, 0, arm); box(.26, .2, .26, s.hand, 0, -.66, 0, arm);
    if (has('armor') || has('spikes')) box(.34, .12, .34, s.accent, 0, -.02, 0, arm, has('spikes'));
    if (has('spikes')) box(.1, .22, .1, s.glow, 0, .12, 0, arm, true);
    if (has('stripes')) box(.26, .05, .26, s.glow, 0, -.3, 0, arm, true);
    if (has('cracks')) for (let i = 0; i < 3; i++) box(.05, .12, .02, s.glow, (rnd() - .5) * .15, -.1 - rnd() * .45, -.13, arm, true);
    L[sx < 0 ? 'armL' : 'armR'] = arm;
    const leg = new THREE.Group(); leg.position.set(sx * .125, .75, 0); g.add(leg);
    box(.25, .75, .25, s.legs, 0, -.375, 0, leg); box(.27, .2, .29, s.boots || s.legs, 0, -.65, -.01, leg);
    if (has('stripes')) box(.26, .05, .26, s.glow, 0, -.35, 0, leg, true);
    if (has('cracks')) for (let i = 0; i < 3; i++) box(.05, .12, .02, s.glow, (rnd() - .5) * .15, -.1 - rnd() * .45, -.13, leg, true);
    L[sx < 0 ? 'legL' : 'legR'] = leg;
  });
  g.scale.setScalar(0.9);
  g.userData.limbs = L;
  return g;
}
function setFlash(g, on) { g.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(on ? 0xff0000 : 0x000000); }); }
function animateLimbs(L, walk, speed, zombie) {
  const sw = Math.sin(walk) * 0.9 * Math.min(1, speed / 3);
  L.legL.rotation.x = sw; L.legR.rotation.x = -sw;
  if (zombie) { L.armL.rotation.x = L.armR.rotation.x = -1.4 + Math.sin(walk * .5) * .1; }
  else { L.armL.rotation.x = -sw; L.armR.rotation.x = sw; }
}
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 32px sans-serif'; g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 8, 256, 48); g.fillStyle = '#fff'; g.fillText(text, 128, 45);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(1.6, .4, 1); s.position.y = 2.4; return s;
}

/* ---------------- Game state ---------------- */
const G = { state: 'menu', mode: 'survival', selMode: 'survival', paused: false, locked: false, time: 0, slot: 0, third: false, earned: 0, finite: false, inv: {}, breakCd: 0, atkCd: 0, placeCd: 0, blueBed: true, redBed: true, respawn: [], spawnCd: 0, timer: 0, infTick: 0, kills: 0, label: '', won: false, respawnT: 0, spawn: new V3(), hit: null, infoT: 0 };
const P = { pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, onGround: false, hp: 20, flying: false, landV: 0, dead: false, hurtCd: 0, walk: 0 };
const keys = {}, mouse = { left: false, right: false };
const ents = [];
let playerModel = null;
const DAY_LEN = 240;

const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000 }));
selBox.visible = false; scene.add(selBox);

/* ---------------- Toast / HUD ---------------- */
let toastTimer = 0;
function toast(msg, ms = 2200) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
const hotbar = $('#hotbar');
hotbar.innerHTML = SLOTS.map((b, i) => `<div class="slot"><i style="background:${BLOCKS[b]}"></i><em>${i + 1}</em><span></span></div>`).join('');
function refreshHotbar() {
  [...hotbar.children].forEach((el, i) => { el.classList.toggle('sel', i === G.slot); el.lastChild.textContent = G.finite ? (G.inv[SLOTS[i]] || 0) : '∞'; });
}
function refreshHud() {
  const m = G.mode, alive = ents.filter(e => !e.dead);
  let txt = MODES.find(x => x.id === m).icon + ' ' + MODES.find(x => x.id === m).name;
  if (m === 'survival') txt += ` • ${G.label} • Kills ${G.kills}`;
  if (m === 'infection') txt += ` • Survive ${Math.max(0, Math.ceil(G.timer))}s • Infected ${alive.length}`;
  if (m === 'skywars') txt += ` • Opponents left: ${alive.length}`;
  if (m === 'bedwars') txt += ` • Your bed ${G.redBed ? '✅' : '❌'} • Enemy bed ${G.blueBed ? '✅' : '❌'}`;
  if (m === 'creative') txt += ' • Double-tap Space to fly';
  if (MP.ws && MP.ws.readyState === 1) txt += ` • Online: ${MP.others.size + 1}`;
  $('#info').textContent = txt;
  $('#hearts').textContent = m === 'creative' ? '' : Array.from({ length: 10 }, (_, i) => i < Math.ceil(P.hp / 2) ? '❤️' : '🖤').join('');
  $('#hudCoins').textContent = save.coins + G.earned;
}

/* ---------------- Entities (zombies & bots) ---------------- */
function spawnEnt(kind, x, y, z, skin, o = {}) {
  const g = buildCharacter(skin); g.position.set(x, y, z); scene.add(g);
  const e = Object.assign({ kind, skin, group: g, L: g.userData.limbs, pos: new V3(x, y, z), vel: new V3(), kb: new V3(), hp: 6, speed: 2.6, sight: 26, dmg: 2, cd: 1, bcd: 0, fl: 0, flashing: false, wt: 0, wx: 0, wz: 0, walk: 0, onGround: false, dead: false, bedT: 0, hitH: false }, o);
  ents.push(e); return e;
}
function spawnZombieAround(min, max, speed, hp) {
  const a = Math.random() * Math.PI * 2, d = min + Math.random() * (max - min);
  const x = Math.min(W - 3, Math.max(2, P.pos.x + Math.cos(a) * d)), z = Math.min(D - 3, Math.max(2, P.pos.z + Math.sin(a) * d));
  spawnEnt('zombie', x, surfaceY(x, z) + 1.05, z, getSkin('zombie'), { speed, hp, sight: 50, dmg: G.mode === 'infection' ? 3 : 2 });
}
function spawnBlue() { spawnEnt('bot', 32.5 + (Math.random() - .5) * 4, 11.05, 49.5 + Math.random() * 2, getSkin('blue'), { hp: 10, speed: 3, sight: 14, dmg: 3, team: 'blue' }); }
function killEnt(e, byPlayer) {
  if (e.dead) return; e.dead = true; scene.remove(e.group);
  if (byPlayer) { G.kills++; G.earned += 2; toast('+2 🪙', 900); }
  if (G.mode === 'bedwars' && e.kind === 'bot' && G.blueBed) G.respawn.push(6);
}
function hurtEnt(e, dmg) {
  e.hp -= dmg;
  const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
  e.kb.set(dx / l * 9, 0, dz / l * 9); if (e.onGround) e.vel.y = 5;
  setFlash(e.group, true); e.flashing = true; e.fl = .18;
  if (e.hp <= 0) killEnt(e, true);
}
function updateEnt(e, dt) {
  e.cd -= dt; e.bcd -= dt; e.fl -= dt;
  if (e.flashing && e.fl <= 0) { setFlash(e.group, false); e.flashing = false; }
  const pd = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z);
  let chase = false, tx = 0, tz = 0;
  if (!P.dead && pd < e.sight) { chase = true; tx = P.pos.x; tz = P.pos.z; }
  else if (G.mode === 'bedwars' && e.kind === 'bot' && G.redBed) { chase = true; tx = G.bedRed.x + .5; tz = G.bedRed.z + .5; }
  let dx = 0, dz = 0, vx = 0, vz = 0, d = 0;
  if (chase) {
    dx = tx - e.pos.x; dz = tz - e.pos.z; d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    vx = dx * e.speed; vz = dz * e.speed; if (d < 0.9) { vx = vz = 0; }
  } else {
    e.wt -= dt; if (e.wt <= 0) { e.wt = 2 + Math.random() * 3; const a = Math.random() * 6.28; e.wx = Math.random() < .4 ? 0 : Math.cos(a); e.wz = e.wx ? Math.sin(a) : 0; }
    dx = e.wx; dz = e.wz; vx = e.wx * e.speed * .35; vz = e.wz * e.speed * .35;
  }
  // bots in void modes: bridge toward target / stop at edges
  if (e.kind === 'bot' && (vx || vz) && e.onGround) {
    const ax = Math.floor(e.pos.x + dx * .8), az = Math.floor(e.pos.z + dz * .8), ay = Math.floor(e.pos.y - .5);
    if (!solid(ax, ay, az)) {
      if (chase && e.bcd <= 0 && inB(ax, ay, az)) { setBlock(ax, ay, az, 7); e.bcd = .5; }
      else { vx = vz = 0; }
    }
  }
  e.vel.x = vx + e.kb.x; e.vel.z = vz + e.kb.z; e.kb.multiplyScalar(Math.max(0, 1 - 6 * dt));
  moveBody(e, dt);
  if (e.hitH && e.onGround && (vx || vz)) e.vel.y = 8.4;
  if (vx || vz) e.group.rotation.y = Math.atan2(-vx, -vz);
  const sp = Math.hypot(vx, vz); e.walk += sp * dt * 2.2;
  animateLimbs(e.L, e.walk, sp, e.skin.zombie);
  e.group.position.copy(e.pos);
  if (chase && !P.dead && pd < 1.25 && Math.abs(P.pos.y - e.pos.y) < 1.5 && e.cd <= 0) { e.cd = 1.1; hurtPlayer(e.dmg, e.pos); }
  if (G.mode === 'bedwars' && e.kind === 'bot' && G.redBed) {
    const near = Math.hypot(G.bedRed.x + .5 - e.pos.x, G.bedRed.z + .5 - e.pos.z) < 2.6 && Math.abs(e.pos.y - G.bedRed.y) < 2.5;
    e.bedT = near ? e.bedT + dt : 0;
    if (e.bedT > 4) { setBlock(G.bedRed.x, G.bedRed.y, G.bedRed.z, 0); G.redBed = false; toast('💔 Your bed was destroyed!', 3000); }
  }
  if (e.pos.y < -15) killEnt(e, false);
}

/* ---------------- Player damage / death ---------------- */
function hurtPlayer(n, from) {
  if (P.dead || P.hurtCd > 0 || G.mode === 'creative' || G.mode === 'peaceful') return;
  P.hp -= n; P.hurtCd = .5;
  const h = $('#hurt'); h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 120);
  if (from) { const dx = P.pos.x - from.x, dz = P.pos.z - from.z, l = Math.hypot(dx, dz) || 1; P.vel.x += dx / l * 7; P.vel.z += dz / l * 7; P.vel.y = Math.max(P.vel.y, 4.5); }
  if (P.hp <= 0) playerDie();
}
function respawnPlayer() { P.pos.copy(G.spawn); P.vel.set(0, 0, 0); P.hp = 20; P.dead = false; P.hurtCd = 1; }
function playerDie() {
  if (P.dead) return; const m = G.mode;
  if (m === 'infection') return endGame(false, 'You were infected by the horde!');
  if (m === 'skywars') return endGame(false, 'You were eliminated!');
  if (m === 'bedwars' && !G.redBed) return endGame(false, 'Your bed was gone and you fell. Final defeat!');
  toast('💀 You died — respawning…', 1500); P.dead = true; G.respawnT = 1.6;
}
function voidOut() { if (G.mode === 'skywars' || G.mode === 'bedwars') { P.hp = 0; playerDie(); } else respawnPlayer(); }

/* ---------------- End game ---------------- */
function bankCoins() { save.coins += G.earned; G.earned = 0; persist(); }
function endGame(win, msg) {
  if (G.state !== 'playing') return; G.state = 'ended';
  document.exitPointerLock();
  const bonus = win ? 25 : 0, total = G.earned + bonus; G.earned = total; bankCoins();
  $('#endTitle').textContent = win ? '🏆 VICTORY!' : '☠️ GAME OVER';
  $('#endMsg').textContent = msg; $('#endCoins').textContent = `+${total} BloxenCoin`;
  hide('#hud'); show('#end');
}

/* ---------------- Player update ---------------- */
let lastSpace = 0;
function updatePlayer(dt) {
  P.hurtCd -= dt;
  const eye = new V3(P.pos.x, P.pos.y + 1.62, P.pos.z);
  if (P.dead) { G.respawnT -= dt; if (G.respawnT <= 0) respawnPlayer(); }
  else {
    const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    let wx = -sy * fwd + cy * str, wz = -cy * fwd - sy * str; const len = Math.hypot(wx, wz); if (len > 0) { wx /= len; wz /= len; }
    const sprint = keys.ShiftLeft || keys.ShiftRight;
    const sp = P.flying ? (sprint ? 16 : 10) : (sprint ? 6.4 : 4.4);
    const f = Math.min(1, (P.onGround || P.flying ? 18 : 6) * dt);
    P.vel.x += (wx * sp - P.vel.x) * f; P.vel.z += (wz * sp - P.vel.z) * f;
    if (P.flying) { P.vel.y += (((keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0)) * 9 - P.vel.y) * f; }
    else if (keys.Space && P.onGround) P.vel.y = 8.6;
    const was = P.onGround; P.landV = 0;
    moveBody(P, dt, !P.flying);
    if (!was && P.onGround && P.landV < -14 && (G.mode === 'survival' || G.mode === 'infection' || G.mode === 'skywars' || G.mode === 'bedwars') && !P.flying) hurtPlayer(Math.floor((-P.landV - 13) * 1.2));
    if (P.onGround) P.flying = P.flying && G.mode === 'creative' ? P.flying : false;
    if (P.pos.y < -15) voidOut();
    if ((G.mode === 'survival' || G.mode === 'peaceful') && P.hp < 20 && !P.dead) P.hp = Math.min(20, P.hp + dt * .25);
    const hs = Math.hypot(P.vel.x, P.vel.z); P.walk += hs * dt * 2.2;
    if (playerModel) animateLimbs(playerModel.userData.limbs, P.walk, hs, false);
  }
  camera.rotation.set(P.pitch, P.yaw, 0);
  if (G.third) { const back = new V3(0, 0, 1).applyEuler(camera.rotation); camera.position.copy(eye).addScaledVector(back, 4); }
  else camera.position.copy(eye);
  if (playerModel) { playerModel.visible = G.third; playerModel.position.copy(P.pos); playerModel.rotation.y = P.yaw; }
}

/* ---------------- Interaction ---------------- */
function lookDir() { return new V3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); }
function entInCrosshair(eye, dir, range) {
  let best = null, bt = range;
  for (const e of ents) {
    if (e.dead) continue;
    const v = new V3(e.pos.x - eye.x, e.pos.y + .9 - eye.y, e.pos.z - eye.z), tt = v.dot(dir);
    if (tt < 0 || tt > bt) continue;
    if (v.lengthSq() - tt * tt < .36) { best = e; bt = tt; }
  }
  return best;
}
function interact(dt) {
  G.breakCd -= dt; G.atkCd -= dt; G.placeCd -= dt;
  if (P.dead) { selBox.visible = false; return; }
  const eye = new V3(P.pos.x, P.pos.y + 1.62, P.pos.z), dir = lookDir();
  const hit = raycast(eye, dir, 6); G.hit = hit;
  selBox.visible = !!hit; if (hit) selBox.position.set(hit.x + .5, hit.y + .5, hit.z + .5);
  if (mouse.left && G.breakCd <= 0) {
    const e = entInCrosshair(eye, dir, 3.4);
    if (e) { if (G.atkCd <= 0) { hurtEnt(e, G.mode === 'creative' ? 20 : 4); G.atkCd = .4; G.breakCd = .4; } }
    else if (hit) breakBlock(hit);
  }
  if (mouse.right && G.placeCd <= 0 && hit) placeBlock(hit);
}
function breakBlock(h) {
  const b = getB(h.x, h.y, h.z);
  if (b === 13) return;
  if (G.mode === 'bedwars') {
    if (b === 20) { toast("That's your own bed!"); G.breakCd = .5; return; }
    if (b === 21) { G.blueBed = false; G.respawn.length = 0; G.earned += 10; toast('🛏️ Enemy bed destroyed! +10 🪙', 3000); }
  }
  setBlock(h.x, h.y, h.z, 0);
  const drop = b === 1 ? 2 : (b === 5 || b === 20 || b === 21 ? 0 : b);
  if (G.finite && drop && SLOTS.includes(drop)) { G.inv[drop] = (G.inv[drop] || 0) + 1; refreshHotbar(); }
  G.breakCd = G.mode === 'creative' ? .12 : .22;
}
function placeBlock(h) {
  const sel = SLOTS[G.slot];
  if (G.finite && !(G.inv[sel] > 0)) return;
  const x = h.x + h.nx, y = h.y + h.ny, z = h.z + h.nz;
  if (!inB(x, y, z) || getB(x, y, z)) return;
  if (P.pos.x - .3 < x + 1 && P.pos.x + .3 > x && P.pos.y < y + 1 && P.pos.y + 1.8 > y && P.pos.z - .3 < z + 1 && P.pos.z + .3 > z) return;
  setBlock(x, y, z, sel);
  if (G.finite) { G.inv[sel]--; refreshHotbar(); }
  G.placeCd = .2;
}

/* ---------------- Mode logic ---------------- */
function modeLogic(dt) {
  const m = G.mode, alive = ents.filter(e => !e.dead);
  if (m === 'survival') {
    const ph = (G.time / DAY_LEN + 0.1) % 1;
    const b = THREE.MathUtils.clamp(0.62 + Math.sin(ph * Math.PI * 2) * 0.6, 0.25, 1);
    setDaylight(b); const night = b < 0.5; G.label = night ? '🌙 Night' : '☀️ Day';
    G.spawnCd -= dt;
    if (night && alive.length < 6 && G.spawnCd <= 0) { G.spawnCd = 3; spawnZombieAround(18, 28, 2.6, 6); }
    if (b > 0.75) alive.forEach(e => { if (Math.random() < dt * .2) killEnt(e, false); });
  } else if (m === 'infection') {
    G.timer -= dt; G.infTick -= dt;
    if (G.infTick <= 0) { G.infTick = 14; if (alive.length < 14) spawnZombieAround(20, 32, 3.4, 8); }
    if (G.timer <= 0) endGame(true, 'You survived the infection!');
  } else if (m === 'skywars') {
    if (alive.length === 0 && !G.won) { G.won = true; endGame(true, 'Last one standing — Skywars won!'); }
  } else if (m === 'bedwars') {
    if (!G.blueBed) G.respawn.length = 0;
    G.respawn = G.respawn.map(x => x - dt);
    while (G.respawn.length && G.respawn[0] <= 0) { G.respawn.shift(); spawnBlue(); }
    if (!G.blueBed && alive.length === 0 && G.respawn.length === 0) endGame(true, 'Enemy bed destroyed and team eliminated!');
  }
}

/* ---------------- Multiplayer (optional) ---------------- */
const MP = { ws: null, id: null, others: new Map(), sendCd: 0 };
function mpAdd(m) {
  if (MP.others.has(m.id)) return;
  const g = buildCharacter(getSkin(m.skin)); g.add(label(m.name || 'Player')); scene.add(g);
  MP.others.set(m.id, { group: g, target: new V3(), yaw: 0, walk: 0 });
}
function mpClear() { MP.others.forEach(o => scene.remove(o.group)); MP.others.clear(); }
function mpConnect(mode) {
  if (!MULTIPLAYER_URL) return;
  try {
    const ws = MP.ws = new WebSocket(`${MULTIPLAYER_URL}?mode=${mode}`);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name: save.name, skin: save.skin }));
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.t === 'hello') MP.id = m.id;
      else if (m.t === 'join') mpAdd(m);
      else if (m.t === 'p') { const o = MP.others.get(m.id); if (o) { if (!o.group.position.lengthSq()) o.group.position.set(m.x, m.y, m.z); o.target.set(m.x, m.y, m.z); o.yaw = m.yaw; } }
      else if (m.t === 'b') setBlock(m.x, m.y, m.z, m.id, true);
      else if (m.t === 'leave') { const o = MP.others.get(m.id); if (o) { scene.remove(o.group); MP.others.delete(m.id); } }
    };
    ws.onclose = () => mpClear();
  } catch (e) { console.warn('Multiplayer unavailable', e); }
}
function mpTick(dt) {
  if (MP.ws && MP.ws.readyState === 1 && (MP.sendCd -= dt) <= 0) { MP.sendCd = .1; MP.ws.send(JSON.stringify({ t: 'p', x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw })); }
  MP.others.forEach(o => {
    const before = o.group.position.clone(); o.group.position.lerp(o.target, Math.min(1, dt * 10)); o.group.rotation.y = o.yaw;
    const sp = before.distanceTo(o.group.position) / Math.max(dt, .001); o.walk += sp * dt * 2.2; animateLimbs(o.group.userData.limbs, o.walk, sp, false);
  });
}

/* ---------------- Start / quit ---------------- */
function startGame(m) {
  clearEnts(); G.mode = m; generate(m); rebuildAll();
  Object.assign(G, { state: 'playing', paused: false, time: 0, slot: 0, third: false, earned: 0, kills: 0, blueBed: true, redBed: true, respawn: [], spawnCd: 0, timer: 90, infTick: 14, won: false, label: '' });
  setDaylight(1); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.hp = 20; P.dead = false; P.flying = false; P.hurtCd = 0;
  G.inv = {}; G.finite = m !== 'creative';
  if (G.finite) SLOTS.forEach(b => G.inv[b] = (m === 'survival' || m === 'peaceful') ? (b === 7 ? 24 : 0) : 64);
  if (m === 'skywars') {
    G.spawn.set(12.5, 19.01, 12.5);
    [[52.5, 19, 12.5], [12.5, 19, 52.5], [52.5, 19, 52.5], [32.5, 21, 32.5]].forEach(p => {
      const pool = SHOP_SKINS.slice(1); spawnEnt('bot', p[0], p[1] + .02, p[2], pool[Math.floor(Math.random() * pool.length)], { hp: 10, speed: 3.3, sight: 60, dmg: 3 });
    });
  } else if (m === 'bedwars') {
    G.spawn.set(32.5, 11.01, 13.5); G.bedRed = { x: 32, y: 11, z: 9 }; P.yaw = Math.PI; for (let i = 0; i < 3; i++) spawnBlue();
  } else {
    G.spawn.set(32.5, heightAt(32, 32) + 1.01, 32.5);
    if (m === 'infection') for (let i = 0; i < 3; i++) spawnZombieAround(14, 22, 3.4, 8);
  }
  P.pos.copy(G.spawn);
  if (playerModel) scene.remove(playerModel);
  playerModel = buildCharacter(getSkin(save.skin)); playerModel.visible = false; scene.add(playerModel);
  hide('#menu'); hide('#pause'); hide('#end'); show('#hud'); refreshHotbar(); refreshHud();
  canvas.requestPointerLock(); mpConnect(m);
  toast(`${MODES.find(x => x.id === m).icon} ${MODES.find(x => x.id === m).name}`, 1800);
}
function clearEnts() { ents.forEach(e => scene.remove(e.group)); ents.length = 0; mpClear(); if (MP.ws) { try { MP.ws.close(); } catch (e) {} MP.ws = null; } }
function quitToMenu() {
  bankCoins(); document.exitPointerLock(); clearEnts(); if (playerModel) { scene.remove(playerModel); playerModel = null; }
  G.state = 'menu'; G.paused = false; generate('survival'); rebuildAll(); setDaylight(1); selBox.visible = false;
  hide('#pause'); hide('#end'); hide('#hud'); show('#menu'); $('#coinCount').textContent = save.coins;
}

/* ---------------- Input ---------------- */
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (G.state !== 'playing' || G.paused) return;
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  if (e.code === 'Space' && !e.repeat) {
    const n = performance.now();
    if (n - lastSpace < 300 && G.mode === 'creative') { P.flying = !P.flying; P.vel.y = 0; }
    lastSpace = n;
  }
  if (e.code === 'KeyV') G.third = !G.third;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 9) { G.slot = n - 1; refreshHotbar(); } }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.left = mouse.right = false; });
addEventListener('mousemove', e => {
  if (G.state !== 'playing' || G.paused || !G.locked) return;
  P.yaw -= e.movementX * 0.0022; P.pitch = Math.max(-1.55, Math.min(1.55, P.pitch - e.movementY * 0.0022));
});
canvas.addEventListener('mousedown', e => {
  if (G.state !== 'playing' || G.paused) return;
  if (!G.locked) { canvas.requestPointerLock(); return; }
  if (e.button === 0) mouse.left = true; if (e.button === 2) mouse.right = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (G.state !== 'playing' || G.paused) return; G.slot = (G.slot + (e.deltaY > 0 ? 1 : 8)) % 9; refreshHotbar(); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  G.locked = document.pointerLockElement === canvas;
  if (!G.locked && G.state === 'playing') { G.paused = true; mouse.left = mouse.right = false; show('#pause'); }
});
$('#resumeBtn').onclick = () => { hide('#pause'); G.paused = false; canvas.requestPointerLock(); };
$('#quitBtn').onclick = quitToMenu;
$('#endBtn').onclick = quitToMenu;

/* ---------------- Menu UI ---------------- */
$('#modes').innerHTML = MODES.map(m => `<button class="mode" data-m="${m.id}"><span class="ico">${m.icon}</span><b>${m.name}</b><small>${m.desc}</small></button>`).join('');
function selectMode(id) { G.selMode = id; $$('.mode').forEach(b => b.classList.toggle('sel', b.dataset.m === id)); }
$$('.mode').forEach(b => b.onclick = () => selectMode(b.dataset.m)); selectMode('survival');
$('#playBtn').onclick = () => startGame(G.selMode);

// Settings dropdown (top right)
$('#settingsBtn').onclick = e => { e.stopPropagation(); $('#settingsMenu').classList.toggle('hidden'); };
addEventListener('click', () => $('#settingsMenu').classList.add('hidden'));
$$('#settingsMenu li').forEach(li => li.onclick = () => openModal(li.dataset.modal));
$('#modalClose').onclick = () => hide('#modal');
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') hide('#modal'); });

function openModal(key) {
  const titles = { news: 'news', languages: 'languages', privacy: 'privacy', contacts: 'contacts', socials: 'socials', about: 'about' };
  $('#modalTitle').textContent = t(titles[key]);
  const body = $('#modalBody');
  if (key === 'news') {
    body.innerHTML = `
      <div class="news-item"><b>🎉 Bloxen.io is here!</b><br><small>Dec 1, 2026</small><p>Welcome to the first public build from Montaria Games. Six game modes, premium skins and more to come.</p></div>
      <div class="news-item"><b>🧍 New Skins Shop</b><br><small>Dec 1, 2026</small><p>Spend your BloxenCoin on 8 premium skins, from Cyber Ninja to Golden Pharaoh.</p></div>
      <div class="news-item"><b>🛠️ Coming soon</b><br><small>Soon</small><p>Online servers, more maps and new game modes.</p></div>`;
  } else if (key === 'languages') {
    body.innerHTML = `<div class="lang-grid">${Object.entries(LANGS).map(([k, v]) => `<button class="btn" data-l="${k}">${k === save.lang ? '✅ ' : ''}${v}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { save.lang = b.dataset.l; persist(); applyLang(); openModal('languages'); });
  } else if (key === 'privacy') {
    body.innerHTML = `<p><i>Template only — replace with a real policy reviewed for your region (GDPR, COPPA, etc.).</i></p>
      <h4>1. What we store</h4><p>Bloxen.io saves your coins, owned skins, language and player name in your browser (localStorage). This stays on your device.</p>
      <h4>2. Online play</h4><p>If you join an online server, your player name, chosen skin, position and block edits are sent to that server so others can see you.</p>
      <h4>3. Third parties</h4><p>The game loads fonts and the 3D library from public CDNs. We do not sell personal data.</p>
      <h4>4. Contact</h4><p>Questions? See the Contacts page. — Montaria Games</p>`;
  } else if (key === 'contacts') {
    body.innerHTML = `<p>Get in touch with <b>Montaria Games</b>:</p>
      <h4>📧 General</h4><p>contact@your-domain.com <i>(replace)</i></p>
      <h4>🐞 Bug reports</h4><p>bugs@your-domain.com <i>(replace)</i></p>
      <h4>🤝 Business</h4><p>business@your-domain.com <i>(replace)</i></p>`;
  } else if (key === 'socials') {
    body.innerHTML = `<p>Follow Bloxen.io <i>(replace # with your real links)</i>:</p><div class="social-grid">
      <a class="btn" href="#" target="_blank" rel="noopener">💬 Discord</a><a class="btn" href="#" target="_blank" rel="noopener">▶️ YouTube</a>
      <a class="btn" href="#" target="_blank" rel="noopener">🐦 X / Twitter</a><a class="btn" href="#" target="_blank" rel="noopener">🎵 TikTok</a>
      <a class="btn" href="#" target="_blank" rel="noopener">📸 Instagram</a><a class="btn" href="#" target="_blank" rel="noopener">💻 GitHub</a></div>`;
  } else if (key === 'about') {
    body.innerHTML = `<h4>Bloxen.io</h4><p>A 3D block-building multiplayer game with six game modes: Survival, Peaceful, Creative, Infection, Skywars and Bedwars.</p>
      <h4>Montaria Games</h4><p>Bloxen.io is developed and published by <b>Montaria Games</b>, an independent studio that makes fast, fun browser games.</p>
      <h4>Version</h4><p>v0.1 — © 2026 Montaria Games. All rights reserved.</p>`;
  }
  show('#modal');
}

/* ---------------- Skin shop ---------------- */
let previewId = save.skin, pRenderer = null, pModel = null;
const pScene = new THREE.Scene();
pScene.add(new THREE.AmbientLight(0xffffff, .9));
const pLight = new THREE.DirectionalLight(0xffffff, .8); pLight.position.set(2, 3, 4); pScene.add(pLight);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(.8, .9, .1, 24), new THREE.MeshLambertMaterial({ color: 0x334477 })); pedestal.position.y = -.05; pScene.add(pedestal);
const pCam = new THREE.PerspectiveCamera(35, 320 / 400, .1, 50); pCam.position.set(0, 1.25, 5.4); pCam.lookAt(0, .95, 0);
function showPreview() {
  if (!pRenderer) { pRenderer = new THREE.WebGLRenderer({ canvas: $('#skinPreview'), antialias: true, alpha: true }); pRenderer.setSize(320, 400, false); }
  if (pModel) pScene.remove(pModel); pModel = buildCharacter(getSkin(previewId)); pScene.add(pModel);
}
function renderShop() {
  $('#shopCoins').textContent = save.coins;
  $('#skinGrid').innerHTML = SHOP_SKINS.map(s => `
    <div class="skin-card ${s.id === previewId ? 'sel' : ''} ${s.id === save.skin ? 'eq' : ''}" data-id="${s.id}">
      <div class="swatch"><i style="background:${s.head}"></i><i style="background:${s.torso}"></i><i style="background:${s.legs}"></i><i style="background:${s.glow}"></i></div>
      <b>${s.name}</b><small>${save.owned.includes(s.id) ? (s.id === save.skin ? '✔ ' + t('equipped') : '✔ Owned') : '🪙 ' + s.price}</small></div>`).join('');
  $$('.skin-card').forEach(c => c.onclick = () => { previewId = c.dataset.id; showPreview(); renderShop(); });
  const s = getSkin(previewId), owned = save.owned.includes(s.id), btn = $('#skinAction');
  $('#skinName').textContent = s.name; $('#skinDesc').textContent = s.desc;
  if (owned) { btn.textContent = s.id === save.skin ? '✔ ' + t('equipped') : t('equip'); btn.disabled = s.id === save.skin; }
  else { btn.textContent = `${t('buy')} — 🪙 ${s.price}`; btn.disabled = save.coins < s.price; }
}
$('#skinAction').onclick = () => {
  const s = getSkin(previewId);
  if (!save.owned.includes(s.id)) { if (save.coins < s.price) return; save.coins -= s.price; save.owned.push(s.id); }
  save.skin = s.id; persist(); renderShop(); $('#coinCount').textContent = save.coins;
};
$('#skinsBtn').onclick = () => { previewId = save.skin; show('#shop'); showPreview(); renderShop(); };
$('#shopClose').onclick = () => hide('#shop');

/* ---------------- Main loop ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'playing' && !G.paused) {
    G.time += dt;
    updatePlayer(dt); interact(dt);
    for (const e of ents) if (!e.dead) updateEnt(e, dt);
    for (let i = ents.length - 1; i >= 0; i--) if (ents[i].dead) ents.splice(i, 1);
    modeLogic(dt); mpTick(dt);
    if ((G.infoT -= dt) <= 0) { G.infoT = .25; refreshHud(); }
  } else if (G.state === 'menu') {
    const a = now * 0.00008;
    camera.position.set(32 + Math.cos(a) * 52, 30, 32 + Math.sin(a) * 52); camera.lookAt(32, 8, 32);
  }
  flushDirty();
  renderer.render(scene, camera);
  if (!$('#shop').classList.contains('hidden') && pRenderer && pModel) {
    pModel.rotation.y += dt * 0.8; const s = Math.sin(now * .003) * .15;
    const L = pModel.userData.limbs; L.armL.rotation.x = s; L.armR.rotation.x = -s;
    pRenderer.render(pScene, pCam);
  }
}

/* ---------------- Boot ---------------- */
generate('survival'); rebuildAll(); setDaylight(1);
applyLang(); $('#coinCount').textContent = save.coins;
requestAnimationFrame(frame);
