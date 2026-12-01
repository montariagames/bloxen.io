import * as THREE from 'three';

/* =========================================================
   BLOXEN.IO — by Montaria Games
   Optional online play: put your WebSocket server URL here
   (server.js from the previous message still works).
   ========================================================= */
const MULTIPLAYER_URL = ''; // e.g. 'wss://your-server.example.com'
const DISCORD_URL = 'https://discord.gg/c4DssxKtH';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const V3 = THREE.Vector3;
const show = s => $(s).classList.remove('hidden'), hide = s => $(s).classList.add('hidden');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
if (IS_TOUCH) document.body.classList.add('touch');
const VIEW = IS_TOUCH ? 3 : 5; // render distance in chunks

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
  en: { news: 'News', languages: 'Languages', privacy: 'Privacy Policy', contacts: 'Contacts', socials: 'Socials', about: 'About Us', play: 'Play', skins: 'Skins', resume: 'Resume', quit: 'Quit to Menu', back: 'Back to Menu', buy: 'Buy', equip: 'Equip', equipped: 'Equipped', choose: 'Choose a game mode', inv: 'Inventory', craft: 'Crafting', discord: 'Join our Discord' },
  es: { news: 'Noticias', languages: 'Idiomas', privacy: 'Política de privacidad', contacts: 'Contactos', socials: 'Redes sociales', about: 'Sobre nosotros', play: 'Jugar', skins: 'Skins', resume: 'Continuar', quit: 'Salir al menú', back: 'Volver al menú', buy: 'Comprar', equip: 'Equipar', equipped: 'Equipado', choose: 'Elige un modo de juego', inv: 'Inventario', craft: 'Fabricación', discord: 'Únete a nuestro Discord' },
  fr: { news: 'Actualités', languages: 'Langues', privacy: 'Politique de confidentialité', contacts: 'Contacts', socials: 'Réseaux sociaux', about: 'À propos', play: 'Jouer', skins: 'Skins', resume: 'Reprendre', quit: 'Quitter vers le menu', back: 'Retour au menu', buy: 'Acheter', equip: 'Équiper', equipped: 'Équipé', choose: 'Choisis un mode de jeu', inv: 'Inventaire', craft: 'Fabrication', discord: 'Rejoins notre Discord' },
  de: { news: 'Neuigkeiten', languages: 'Sprachen', privacy: 'Datenschutz', contacts: 'Kontakt', socials: 'Soziale Medien', about: 'Über uns', play: 'Spielen', skins: 'Skins', resume: 'Fortsetzen', quit: 'Zum Menü', back: 'Zurück zum Menü', buy: 'Kaufen', equip: 'Anlegen', equipped: 'Angelegt', choose: 'Wähle einen Spielmodus', inv: 'Inventar', craft: 'Herstellen', discord: 'Tritt unserem Discord bei' },
  pt: { news: 'Notícias', languages: 'Idiomas', privacy: 'Política de Privacidade', contacts: 'Contactos', socials: 'Redes Sociais', about: 'Sobre Nós', play: 'Jogar', skins: 'Skins', resume: 'Continuar', quit: 'Sair para o menu', back: 'Voltar ao menu', buy: 'Comprar', equip: 'Equipar', equipped: 'Equipado', choose: 'Escolhe um modo de jogo', inv: 'Inventário', craft: 'Criação', discord: 'Entra no nosso Discord' },
  ar: { news: 'الأخبار', languages: 'اللغات', privacy: 'سياسة الخصوصية', contacts: 'اتصل بنا', socials: 'التواصل الاجتماعي', about: 'من نحن', play: 'العب', skins: 'الأزياء', resume: 'متابعة', quit: 'الخروج إلى القائمة', back: 'العودة إلى القائمة', buy: 'شراء', equip: 'ارتداء', equipped: 'مرتدى', choose: 'اختر وضع اللعب', inv: 'الحقيبة', craft: 'الصناعة', discord: 'انضم إلى ديسكورد' }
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
  { id: 'survival', name: 'Survival', icon: '⛏️', desc: 'Explore, eat, survive the night.' },
  { id: 'peaceful', name: 'Peaceful', icon: '🌼', desc: 'Build and explore, no monsters.' },
  { id: 'creative', name: 'Creative', icon: '🎨', desc: 'Unlimited blocks and flying.' },
  { id: 'infection', name: 'Infection', icon: '☣️', desc: 'Survive 90s against the horde.' },
  { id: 'skywars', name: 'Skywars', icon: '🏝️', desc: 'Floating islands. Last one wins.' },
  { id: 'bedwars', name: 'Bedwars', icon: '🛏️', desc: 'Guard your bed, break theirs.' }
];

/* ---------------- Blocks ---------------- */
// 1 grass 2 dirt 3 stone 4 log 5 leaves 6 sand 7 planks 8 bricks 9 snow 10/11 wool 12 glow 13 bedrock
// 14 water 15 ice 16 cactus 17 snowy grass 18 sandstone 19 spruce leaves 20/21 beds, 30-35 plants
const BLOCKS = { 1: '#5fae3b', 2: '#7a5233', 3: '#8a8a8f', 4: '#6b4a2b', 5: '#2f7d32', 6: '#e3d49a', 7: '#b88a4a', 8: '#a4472f', 9: '#f2f6ff', 10: '#d63a3a', 11: '#3a63d6', 12: '#ffe27a', 13: '#2a2a2e', 14: '#2f6fe0', 15: '#a8d8ff', 16: '#2f8a3a', 17: '#eef4fa', 18: '#d8c585', 19: '#2a5a3a', 20: '#e0385a', 21: '#3aa0e0' };
const toRGB = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const COL = {}, COLS = {};
for (const k in BLOCKS) COL[k] = toRGB(BLOCKS[k]);
COL[4] = toRGB('#a98650');
const SIDE = { 1: '#76603a', 17: '#bdb6aa', 4: '#5a3d22' };
for (const k in SIDE) COLS[k] = toRGB(SIDE[k]);
const PL = { 30: toRGB('#e0302f'), 31: toRGB('#ffd23a'), 32: toRGB('#58b030'), 33: toRGB('#8a6a3a'), 34: toRGB('#3a7be0'), 35: toRGB('#ff7bd5') };
const STEM = toRGB('#3f8a2a'), WCOL = toRGB('#3a78e8');
const isPlant = b => b >= 30 && b <= 35;
const isSolid = b => b !== 0 && b !== 14 && !(b >= 30 && b <= 35);

/* ---------------- Items: foods, materials, block names ---------------- */
const FOODS = {
  apple: { n: 'Apple', i: '🍎', f: 4 }, mango: { n: 'Mango', i: '🥭', f: 5 }, carrot: { n: 'Carrot', i: '🥕', f: 3 },
  bread: { n: 'Bread', i: '🍞', f: 5 }, cake: { n: 'Cake', i: '🍰', f: 8 }, chicken: { n: 'Chicken', i: '🍗', f: 6 },
  steak: { n: 'Steak', i: '🥩', f: 8 }, pork: { n: 'Pork Chop', i: '🥓', f: 7 }, mutton: { n: 'Mutton', i: '🍖', f: 6 },
  salmon: { n: 'Salmon', i: '🐟', f: 6 }, fish: { n: 'Fish', i: '🐠', f: 4 }
};
const MATS = { wheat: { n: 'Wheat', i: '🌾' }, egg: { n: 'Egg', i: '🥚' } };
const BNAMES = { 1: 'Grass', 2: 'Dirt', 3: 'Stone', 4: 'Log', 5: 'Leaves', 6: 'Sand', 7: 'Planks', 8: 'Bricks', 9: 'Snow', 10: 'Red Wool', 11: 'Blue Wool', 12: 'Glow Block', 15: 'Ice', 16: 'Cactus', 18: 'Sandstone', 19: 'Spruce Leaves' };
const PLACEABLE = [7, 3, 2, 1, 4, 5, 6, 18, 8, 9, 15, 10, 11, 12, 16];
const RECIPES = [
  { out: 7, n: 4, need: { 4: 1 } },
  { out: 'bread', n: 1, need: { wheat: 3 } },
  { out: 'cake', n: 1, need: { wheat: 3, egg: 2, apple: 1 } }
];
const normKey = k => /^\d+$/.test(String(k)) ? +k : k;
const itemName = k => typeof k === 'number' ? (BNAMES[k] || 'Block') : (FOODS[k] || MATS[k]).n;
const itemIcon = k => (FOODS[k] || MATS[k]).i;
const isFood = k => typeof k === 'string' && !!FOODS[k];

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
  { id: 'zombie', hidden: true, head: '#4f8a3a', torso: '#2b6a8a', arms: '#4f8a3a', legs: '#2a2a6a', hand: '#4f8a3a', accent: '#fff', glow: '#ff2a2a', extras: ['glowEyes'], zombie: true },
  { id: 'blue', hidden: true, head: '#e0b48c', torso: '#2a62d6', arms: '#2a62d6', legs: '#1c3d94', hand: '#e0b48c', helm: '#1c3d94', accent: '#7fb0ff', glow: '#7fb0ff', extras: ['helmet', 'armor'] }
];
const getSkin = id => SKINS.find(s => s.id === id) || SKINS[0];
const SHOP_SKINS = SKINS.filter(s => !s.hidden);

/* ---------------- Three.js setup ---------------- */
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_TOUCH, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 40, 115);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 260);
camera.rotation.order = 'YXZ';
const ambient = new THREE.AmbientLight(0xffffff, 1); scene.add(ambient);
const sunLight = new THREE.DirectionalLight(0xffffff, 0.7); sunLight.position.set(0.5, 1, 0.3); scene.add(sunLight);
const worldMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
const sun = new THREE.Mesh(new THREE.BoxGeometry(18, 18, 2), new THREE.MeshBasicMaterial({ color: 0xfff2a0, fog: false }));
const moon = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 2), new THREE.MeshBasicMaterial({ color: 0xdfe6f5, fog: false }));
scene.add(sun, moon);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
const clouds = [];
for (let i = 0; i < 14; i++) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(14 + Math.random() * 18, 3, 8 + Math.random() * 14), cloudMat);
  c.userData.o = [Math.random() * 220, Math.random() * 220]; scene.add(c); clouds.push(c);
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const SKY_DAY = new THREE.Color(0x87ceeb), SKY_NIGHT = new THREE.Color(0x070b1f);
function setDaylight(b) {
  const c = SKY_NIGHT.clone().lerp(SKY_DAY, (b - 0.25) / 0.75);
  scene.background = c; if (!G.under) scene.fog.color.copy(c);
  worldMat.color.setScalar(b); waterMat.color.setScalar(b); cloudMat.color.setScalar(0.35 + 0.65 * b);
  sunLight.intensity = 0.7 * b; ambient.intensity = 0.3 + 0.7 * b;
}
function applyFog() {
  if (G.under) { scene.fog.color.set(0x1d4f9a); scene.fog.near = 0.4; scene.fog.far = 24; }
  else if (G.fixed) { scene.fog.near = 60; scene.fog.far = 150; scene.fog.color.copy(scene.background); }
  else { scene.fog.near = VIEW * 16 * 0.5; scene.fog.far = VIEW * 16 * 0.93; scene.fog.color.copy(scene.background); }
}
function updateSky(now) {
  const dir = new V3(Math.cos(G.skyA), Math.sin(G.skyA), 0.35).normalize().multiplyScalar(130), cp = camera.position;
  sun.position.copy(cp).add(dir); sun.lookAt(cp); sun.visible = dir.y > -6;
  moon.position.copy(cp).sub(dir); moon.lookAt(cp); moon.visible = dir.y < 6;
  clouds.forEach(c => { const o = c.userData.o; c.position.set((((o[0] + now * 0.003 - cp.x) % 220) + 330) % 220 - 110 + cp.x, 74, (((o[1] - cp.z) % 220) + 330) % 220 - 110 + cp.z); });
}

/* =========================================================
   INFINITE WORLD (chunks of 16 x 64 x 16, generated on demand)
   ========================================================= */
const CS = 16, H = 64, SEA = 20;
const chunks = new Map(), dirty = new Set(), pending = new Map();
let _k = -1, _c;
const ckey = (cx, cz) => (cx + 8192) * 16384 + (cz + 8192);
const cidx = (lx, y, lz) => ((y * 16 + lz) << 4) + lx;
function getChunk(cx, cz) { const k = ckey(cx, cz); if (k !== _k) { _k = k; _c = chunks.get(k); } return _c; }
const addChunk = c => { chunks.set(ckey(c.cx, c.cz), c); _k = -1; };
const newChunk = (cx, cz) => ({ cx, cz, d: new Uint8Array(16 * H * 16), maxY: 0, mesh: null, wmesh: null, edited: false });
function getB(x, y, z) { if (y < 0 || y >= H) return 0; const c = getChunk(x >> 4, z >> 4); return c ? c.d[cidx(x & 15, y, z & 15)] : 0; }
function solid(x, y, z) {
  if (y >= H) return false;
  const c = getChunk(x >> 4, z >> 4);
  if (!c) return G.fixed ? y >= -5 : true;
  if (y < 0) return false;
  return isSolid(c.d[cidx(x & 15, y, z & 15)]);
}
const waterAt = (x, y, z) => getB(Math.floor(x), Math.floor(y), Math.floor(z)) === 14;
function topBlock(x, z) { for (let y = H - 1; y >= 0; y--) { const b = getB(x, y, z); if (b && b !== 14 && !isPlant(b)) return y; } return -1; }

/* ---- noise ---- */
let SEED = 1;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function hash2(x, z, s) { let h = (x * 374761393 + z * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, s, o) { let a = 1, f = 1, sum = 0, n = 0; for (let i = 0; i < o; i++) { sum += vnoise(x * f, z * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; } return sum / n; }
function terrain(x, z) {
  const c = fbm(x * 0.006, z * 0.006, SEED, 4), hills = fbm(x * 0.035, z * 0.035, SEED + 5, 3);
  let h = SEA + (c - 0.42) * 58 + (hills - 0.5) * 16; if (c > 0.6) h += (c - 0.6) * 90;
  h = clamp(Math.floor(h), 2, H - 6);
  const tmp = fbm(x * 0.0045, z * 0.0045, SEED + 100, 3), m = fbm(x * 0.005, z * 0.005, SEED + 200, 3);
  return { h, m, biome: tmp > 0.57 ? 'desert' : tmp < 0.43 ? 'snow' : 'plains' };
}
function surfaceType(T) { // [top block, sub block]
  const h = T.h;
  if (h <= SEA + 1) return [6, 6];
  if (h > SEA + 34) return [9, 3];
  if (h > SEA + 26) return [3, 3];
  if (T.biome === 'desert') return [6, 6];
  if (T.biome === 'snow') return [17, 2];
  return [1, 2];
}

function genChunk(cx, cz) {
  const ch = newChunk(cx, cz), d = ch.d, x0 = cx * 16, z0 = cz * 16;
  const setW = (x, y, z, b, airOnly) => {
    const lx = x - x0, lz = z - z0; if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y < 0 || y >= H) return;
    const i = cidx(lx, y, lz); if (airOnly) { const o = d[i]; if (o !== 0 && !isPlant(o)) return; }
    d[i] = b; if (y > ch.maxY) ch.maxY = y;
  };
  // terrain, water, plants
  for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
    const wx = x0 + lx, wz = z0 + lz, Tn = terrain(wx, wz), h = Tn.h, st = surfaceType(Tn), top = st[0], sub = st[1];
    for (let y = 0; y <= h; y++) {
      d[cidx(lx, y, lz)] = y === 0 ? 13 : y === h ? top : y >= h - 3 ? sub : (top === 6 && y >= h - 7) ? 18 : 3;
    }
    if (h > ch.maxY) ch.maxY = h;
    if (h < SEA) {
      for (let y = h + 1; y <= SEA; y++) d[cidx(lx, y, lz)] = (y === SEA && Tn.biome === 'snow') ? 15 : 14;
      if (SEA > ch.maxY) ch.maxY = SEA;
    } else if (h > SEA + 1 && h + 1 < H) {
      const r = hash2(wx, wz, SEED + 7);
      let p = 0;
      if (top === 1) { if (r < 0.07) p = 32; else if (r < 0.095) p = [30, 31, 34, 35][Math.floor(hash2(wx, wz, SEED + 8) * 4)]; }
      else if (top === 6 && Tn.biome === 'desert' && r < 0.012) p = 33;
      if (p) { d[cidx(lx, h + 1, lz)] = p; if (h + 1 > ch.maxY) ch.maxY = h + 1; }
    }
  }
  // trees & cacti (also from neighbouring columns so they cross chunk borders)
  for (let wz = z0 - 3; wz < z0 + 19; wz++) for (let wx = x0 - 3; wx < x0 + 19; wx++) {
    const r = hash2(wx, wz, SEED + 31); if (r > 0.035) continue;
    const Tn = terrain(wx, wz), base = Tn.h; if (base <= SEA + 1) continue;
    const st = surfaceType(Tn)[0], r2 = hash2(wx, wz, SEED + 32);
    if (st === 1) {
      if (r > (Tn.m > 0.54 ? 0.03 : 0.005)) continue;
      const th = 4 + Math.floor(r2 * 3);
      for (let dy = -2; dy <= 1; dy++) {
        const rad = dy <= -1 ? 2 : 1;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy >= 0 || hash2(wx + dx, wz + dz, SEED + dy) < 0.5)) continue;
          setW(wx + dx, base + th + dy, wz + dz, 5, true);
        }
      }
      for (let i = 1; i <= th; i++) setW(wx, base + i, wz, 4, false);
    } else if (st === 17) {
      if (r > 0.012) continue;
      const th = 5 + Math.floor(r2 * 3), topY = base + th + 1;
      for (let y = base + 3; y <= topY; y++) {
        const tt = topY - y, rad = tt === 0 ? 0 : (tt % 2 === 1 ? 1 : 2);
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) if (Math.abs(dx) + Math.abs(dz) <= rad + (rad > 1 ? 1 : 0)) setW(wx + dx, y, wz + dz, 19, true);
      }
      for (let i = 1; i <= th; i++) setW(wx, base + i, wz, 4, false);
    } else if (st === 6 && Tn.biome === 'desert') {
      if (r > 0.004) continue;
      const hh = 1 + Math.floor(r2 * 3); for (let i = 1; i <= hh; i++) setW(wx, base + i, wz, 16, false);
    }
  }
  const pend = pending.get(ckey(cx, cz));
  if (pend) { pend.forEach(p => { d[cidx(p[0], p[1], p[2])] = p[3]; if (p[1] > ch.maxY) ch.maxY = p[1]; }); pending.delete(ckey(cx, cz)); ch.edited = true; }
  return ch;
}

/* ---- meshing ---- */
const FACES = [
  { d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1 },
  { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: .5 },
  { d: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: .8 },
  { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: .8 },
  { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: .65 },
  { d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: .65 }
];
function pq(m, x1, z1, x2, z2, y1, y2, col, s) { // double-sided vertical quad
  m.p.push(x1, y1, z1, x2, y1, z2, x2, y2, z2, x1, y2, z1, x2, y1, z2, x1, y1, z1, x1, y2, z1, x2, y2, z2);
  for (let k = 0; k < 8; k++) m.c.push(col[0] * s, col[1] * s, col[2] * s);
  const n = m.n; m.i.push(n, n + 1, n + 2, n, n + 2, n + 3, n + 4, n + 5, n + 6, n + 4, n + 6, n + 7); m.n += 8;
}
function addPlant(m, b, x, y, z) {
  const flower = b !== 32 && b !== 33, hgt = b === 32 ? .85 : b === 33 ? .65 : .75;
  for (const [ax, az, bx, bz] of [[.12, .12, .88, .88], [.12, .88, .88, .12]]) {
    if (flower) {
      pq(m, x + ax, z + az, x + bx, z + bz, y, y + .45, STEM, 1);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, hx = (bx - ax) * .28, hz = (bz - az) * .28;
      pq(m, x + mx - hx, z + mz - hz, x + mx + hx, z + mz + hz, y + .4, y + .8, PL[b], 1);
    } else pq(m, x + ax, z + az, x + bx, z + bz, y, y + hgt, PL[b], 1);
  }
}
function buildChunk(ch) {
  dirty.delete(ch);
  const o = { p: [], c: [], i: [], n: 0 }, w = { p: [], c: [], i: [], n: 0 };
  const x0 = ch.cx * 16, z0 = ch.cz * 16, d = ch.d;
  const nb = (lx, y, lz) => { if (y < 0 || y >= H) return 0; if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16) return d[cidx(lx, y, lz)]; return getB(x0 + lx, y, z0 + lz); };
  for (let y = 0; y <= ch.maxY; y++) for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
    const b = d[cidx(lx, y, lz)]; if (!b) continue;
    const x = x0 + lx, z = z0 + lz;
    if (b >= 30 && b <= 35) { addPlant(o, b, x, y, z); continue; }
    if (b === 14) {
      const up = nb(lx, y + 1, lz) === 14 ? 1 : .88;
      for (const f of FACES) {
        const n2 = nb(lx + f.d[0], y + f.d[1], lz + f.d[2]); if (n2 !== 0 && !isPlant(n2)) continue;
        for (const q of f.c) { w.p.push(x + q[0], y + q[1] * up, z + q[2]); w.c.push(WCOL[0] * f.s, WCOL[1] * f.s, WCOL[2] * f.s); }
        w.i.push(w.n, w.n + 1, w.n + 2, w.n, w.n + 2, w.n + 3); w.n += 4;
      }
      continue;
    }
    const v = .9 + hash(x, y, z) * .1;
    for (const f of FACES) {
      const n2 = nb(lx + f.d[0], y + f.d[1], lz + f.d[2]);
      if (n2 !== 0 && n2 !== 14 && !isPlant(n2)) continue;
      const c = f.s === 1 ? COL[b] : (COLS[b] || COL[b]), s = b === 12 ? 1 : f.s * v;
      for (const q of f.c) { o.p.push(x + q[0], y + q[1], z + q[2]); o.c.push(c[0] * s, c[1] * s, c[2] * s); }
      o.i.push(o.n, o.n + 1, o.n + 2, o.n, o.n + 2, o.n + 3); o.n += 4;
    }
  }
  if (!ch.mesh) {
    ch.mesh = new THREE.Mesh(new THREE.BufferGeometry(), worldMat);
    ch.wmesh = new THREE.Mesh(new THREE.BufferGeometry(), waterMat); ch.wmesh.renderOrder = 1;
    scene.add(ch.mesh, ch.wmesh);
  }
  setGeo(ch.mesh, o); setGeo(ch.wmesh, w);
}
function setGeo(mesh, m) {
  mesh.geometry.dispose(); const g = new THREE.BufferGeometry();
  if (m.n) { g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(m.c, 3)); g.setIndex(m.i); }
  mesh.geometry = g; mesh.visible = m.n > 0;
}
function dropMesh(ch) { if (ch.mesh) { scene.remove(ch.mesh, ch.wmesh); ch.mesh.geometry.dispose(); ch.wmesh.geometry.dispose(); ch.mesh = ch.wmesh = null; } }
function resetWorld() { chunks.forEach(dropMesh); chunks.clear(); dirty.clear(); pending.clear(); _k = -1; }
const hasN = ch => getChunk(ch.cx + 1, ch.cz) && getChunk(ch.cx - 1, ch.cz) && getChunk(ch.cx, ch.cz + 1) && getChunk(ch.cx, ch.cz - 1);
function processDirty(px, pz, budget) {
  const pcx = Math.floor(px / 16), pcz = Math.floor(pz / 16);
  while (budget-- > 0 && dirty.size) {
    let best = null, bd = 1e9;
    for (const ch of dirty) {
      const dd = Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz));
      if (!G.fixed && (dd > VIEW || !hasN(ch))) continue;
      if (dd < bd) { bd = dd; best = ch; }
    }
    if (!best) break; buildChunk(best);
  }
}
function streamChunks(px, pz, genBudget) {
  const pcx = Math.floor(px / 16), pcz = Math.floor(pz / 16);
  for (let r = 0; r <= VIEW + 1; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    let ch = getChunk(pcx + dx, pcz + dz);
    if (!ch) { if (genBudget <= 0) continue; genBudget--; ch = genChunk(pcx + dx, pcz + dz); addChunk(ch); }
    if (r <= VIEW && !ch.mesh && !dirty.has(ch)) dirty.add(ch);
  }
}
function unloadFar(px, pz) {
  const pcx = Math.floor(px / 16), pcz = Math.floor(pz / 16);
  for (const [k, ch] of chunks) {
    const dd = Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz));
    if (dd > VIEW + 2) dropMesh(ch);
    if (dd > VIEW + 5 && !ch.edited) { dropMesh(ch); chunks.delete(k); dirty.delete(ch); _k = -1; }
  }
}
function loadAround(px, pz, gr, mr) {
  const pcx = Math.floor(px / 16), pcz = Math.floor(pz / 16);
  for (let dx = -gr; dx <= gr; dx++) for (let dz = -gr; dz <= gr; dz++) if (!getChunk(pcx + dx, pcz + dz)) addChunk(genChunk(pcx + dx, pcz + dz));
  for (let dx = -mr; dx <= mr; dx++) for (let dz = -mr; dz <= mr; dz++) { const ch = getChunk(pcx + dx, pcz + dz); if (ch && !ch.mesh) buildChunk(ch); }
}
function setBlock(x, y, z, b, remote) {
  if (y < 0 || y >= H) return;
  const ch = getChunk(x >> 4, z >> 4);
  if (!ch) { if (remote && !G.fixed) { const k = ckey(x >> 4, z >> 4); if (!pending.has(k)) pending.set(k, []); pending.get(k).push([x & 15, y, z & 15, b]); } return; }
  ch.d[cidx(x & 15, y, z & 15)] = b; ch.edited = true; if (y > ch.maxY) ch.maxY = y; dirty.add(ch);
  const lx = x & 15, lz = z & 15, add = (a, c) => { const n = getChunk(a, c); if (n) dirty.add(n); };
  if (lx === 0) add(ch.cx - 1, ch.cz); if (lx === 15) add(ch.cx + 1, ch.cz);
  if (lz === 0) add(ch.cx, ch.cz - 1); if (lz === 15) add(ch.cx, ch.cz + 1);
  if (!remote && MP.ws && MP.ws.readyState === 1) MP.ws.send(JSON.stringify({ t: 'b', x, y, z, id: b }));
}
function findSpawn() {
  let best = null;
  for (let r = 0; r <= 1200; r += 12) {
    const steps = Math.max(1, Math.floor(r / 6));
    for (let i = 0; i < steps; i++) {
      const a = i / steps * 6.2832, x = Math.floor(Math.cos(a) * r), z = Math.floor(Math.sin(a) * r), Tn = terrain(x, z);
      if (Tn.h >= SEA + 2 && Tn.h <= SEA + 9) { if (Tn.biome === 'plains') return { x, z }; if (!best) best = { x, z }; }
    }
    if (best && r > 200) break;
  }
  return best || { x: 0, z: 0 };
}
function pickSpawn(sx, sz) {
  for (let r = 0; r <= 10; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = sx + dx, z = sz + dz, y = topBlock(x, z), b = getB(x, y, z), a1 = getB(x, y + 1, z);
    if (y > SEA && (b === 1 || b === 17 || b === 6) && (a1 === 0 || isPlant(a1)) && getB(x, y + 2, z) === 0) return { x, y, z };
  }
  return { x: sx, y: Math.max(topBlock(sx, sz), SEA + 1), z: sz };
}

/* ---- fixed maps (Skywars / Bedwars) ---- */
function rawSet(x, y, z, b) {
  if (x < 0 || z < 0 || x >= 64 || z >= 64 || y < 0 || y >= H) return;
  const ch = getChunk(x >> 4, z >> 4); ch.d[cidx(x & 15, y, z & 15)] = b; if (y > ch.maxY) ch.maxY = y;
}
function generateFixed(mode) {
  for (let cx = 0; cx < 4; cx++) for (let cz = 0; cz < 4; cz++) addChunk(newChunk(cx, cz));
  const set = rawSet;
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
    [[32, 32], [12, 12], [52, 52]].forEach(p => { const y = p[0] === 32 ? 20 : 18; for (let i = 1; i <= 4; i++) set(p[0] + 2, y + i, p[1] + 2, 4); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) set(p[0] + 2 + dx, y + 5, p[1] + 2 + dz, 5); });
    set(32, 21, 30, 12); set(33, 21, 30, 8); set(31, 21, 30, 12);
  } else {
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
    set(32, 11, 32, 12);
  }
  chunks.forEach(c => dirty.add(c));
}

/* ---------------- Raycast (voxel DDA, skips water) ---------------- */
function raycast(o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const dx = d.x ? Math.abs(1 / d.x) : Infinity, dy = d.y ? Math.abs(1 / d.y) : Infinity, dz = d.z ? Math.abs(1 / d.z) : Infinity;
  let tx = d.x ? (d.x > 0 ? (x + 1 - o.x) : (o.x - x)) * dx : Infinity;
  let ty = d.y ? (d.y > 0 ? (y + 1 - o.y) : (o.y - y)) * dy : Infinity;
  let tz = d.z ? (d.z > 0 ? (z + 1 - o.z) : (o.z - z)) * dz : Infinity;
  let t = 0, f = [0, 0, 0];
  while (t <= max) {
    const b = getB(x, y, z); if (b && b !== 14) return { x, y, z, nx: f[0], ny: f[1], nz: f[2], t };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += dx; f = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += dy; f = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += dz; f = [0, 0, -sz]; }
  }
  return null;
}

/* ---------------- Physics (with swimming) ---------------- */
function collides(px, py, pz, w, h) {
  const e = 1e-4;
  for (let y = Math.floor(py); y <= Math.floor(py + h - e); y++)
    for (let z = Math.floor(pz - w / 2); z <= Math.floor(pz + w / 2 - e); z++)
      for (let x = Math.floor(px - w / 2); x <= Math.floor(px + w / 2 - e); x++)
        if (solid(x, y, z)) return true;
  return false;
}
function moveBody(b, dt, grav = true) {
  const w = b.w || 0.6, h = b.h || 1.8;
  b.inWater = waterAt(b.pos.x, b.pos.y + 0.4, b.pos.z);
  if (grav) {
    if (b.inWater) { b.vel.y -= 8 * dt; b.vel.y *= Math.max(0, 1 - 3 * dt); if (b.vel.y < -4) b.vel.y = -4; if (b.float && b.vel.y < 1.6) b.vel.y = 1.6; }
    else { b.vel.y -= 26 * dt; if (b.vel.y < -50) b.vel.y = -50; }
  }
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

/* ---------------- Animal & fish models ---------------- */
const MOBS = {
  cow:      { hp: 10, speed: 1.5, w: .9, h: 1.4, r: .9, cy: .7, drops: [['steak', 1, 2]] },
  pig:      { hp: 10, speed: 1.5, w: .8, h: .9, r: .7, cy: .45, drops: [['pork', 1, 2]] },
  sheep:    { hp: 8, speed: 1.5, w: .8, h: 1.2, r: .75, cy: .6, drops: [['mutton', 1, 2]] },
  chicken:  { hp: 4, speed: 1.4, w: .4, h: .8, r: .4, cy: .4, drops: [['chicken', 1, 1], ['egg', 0, 2]] },
  salmon:   { fish: 1, hp: 3, speed: 1.8, w: .4, h: .4, r: .5, cy: .2, drops: [['salmon', 1, 1]] },
  tropical: { fish: 1, hp: 3, speed: 1.6, w: .3, h: .3, r: .4, cy: .15, drops: [['fish', 1, 1]] }
};
function buildMob(type) {
  const g = new THREE.Group(), L = { legs: [] };
  const box = (w, h, d, c, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); (p || g).add(m); return m; };
  const leg = (x, y, z, w, h, c) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); box(w, h, w, c, 0, -h / 2, 0, p); L.legs.push(p); };
  if (type === 'cow') {
    box(.9, .75, 1.3, '#f2f2f2', 0, 1, .05);
    box(.03, .35, .4, '#2b2b2b', .46, 1.1, .25); box(.03, .3, .35, '#2b2b2b', -.46, 1.0, -.2); box(.5, .03, .45, '#2b2b2b', .1, 1.38, .1);
    box(.62, .55, .55, '#f2f2f2', 0, 1.25, -.88); box(.4, .25, .1, '#e7b3a3', 0, 1.12, -1.18);
    [-1, 1].forEach(s => { box(.08, .08, .04, '#111', s * .2, 1.35, -1.16); box(.08, .2, .08, '#e8e0c8', s * .3, 1.6, -.82); });
    box(.3, .12, .25, '#e7b3a3', 0, .62, .35);
    [[-.28, -.5], [.28, -.5], [-.28, .6], [.28, .6]].forEach(p => leg(p[0], .62, p[1], .24, .62, '#e6e6e6'));
  } else if (type === 'pig') {
    box(.8, .65, 1.1, '#f4a6b0', 0, .7, .05); box(.56, .5, .5, '#f4a6b0', 0, .78, -.78); box(.3, .2, .1, '#e98c98', 0, .7, -1.06);
    [-1, 1].forEach(s => { box(.08, .08, .04, '#111', s * .16, .86, -1.04); box(.14, .14, .06, '#e98c98', s * .22, 1.06, -.7); });
    [[-.22, -.38], [.22, -.38], [-.22, .48], [.22, .48]].forEach(p => leg(p[0], .4, p[1], .22, .4, '#e98c98'));
  } else if (type === 'sheep') {
    box(.95, .8, 1.1, '#f5f5f0', 0, .95, .05); box(.45, .45, .5, '#d9c9b0', 0, 1.1, -.78); box(.5, .15, .5, '#f5f5f0', 0, 1.38, -.72);
    [-1, 1].forEach(s => box(.07, .07, .04, '#111', s * .13, 1.15, -1.04));
    [[-.25, -.4], [.25, -.4], [-.25, .5], [.25, .5]].forEach(p => leg(p[0], .55, p[1], .2, .55, '#5a4a3a'));
  } else if (type === 'chicken') {
    box(.4, .4, .55, '#fafafa', 0, .55, 0); box(.22, .3, .22, '#fafafa', 0, .88, -.28); box(.12, .08, .12, '#ff9a1a', 0, .84, -.42);
    box(.06, .1, .12, '#e02a2a', 0, 1.06, -.28); box(.05, .08, .05, '#e02a2a', 0, .76, -.4);
    [-1, 1].forEach(s => { box(.04, .05, .03, '#111', s * .09, .92, -.39); box(.05, .28, .4, '#e8e8e8', s * .22, .58, 0); });
    box(.3, .25, .08, '#e0e0e0', 0, .72, .3);
    leg(-.1, .35, 0, .06, .35, '#ff9a1a'); leg(.1, .35, 0, .06, .35, '#ff9a1a');
  } else if (type === 'salmon') {
    box(.3, .34, .95, '#e8765a', 0, .17, 0); box(.28, .12, .9, '#f6b6a0', 0, .06, 0); box(.26, .3, .25, '#cf5a42', 0, .17, -.55);
    [-1, 1].forEach(s => box(.04, .06, .06, '#111', s * .14, .22, -.6)); box(.04, .14, .3, '#cf5a42', 0, .4, 0);
    const tail = new THREE.Group(); tail.position.set(0, .17, .5); g.add(tail); box(.05, .4, .3, '#cf5a42', 0, 0, .14, tail); L.tail = tail;
  } else { // tropical
    box(.22, .3, .55, '#ff8a1f', 0, .15, 0); box(.24, .3, .08, '#ffffff', 0, .15, -.08); box(.24, .3, .06, '#ffffff', 0, .15, .12);
    box(.06, .16, .2, '#ff8a1f', 0, .36, 0); [-1, 1].forEach(s => box(.03, .05, .05, '#111', s * .12, .2, -.26));
    const tail = new THREE.Group(); tail.position.set(0, .15, .28); g.add(tail); box(.04, .26, .18, '#ffb347', 0, 0, .09, tail); L.tail = tail;
  }
  g.userData.limbs = L; return g;
}

/* ---------------- Game state ---------------- */
const G = {
  state: 'menu', mode: 'survival', selMode: 'survival', fixed: false, paused: false, locked: false, invOpen: false, under: false,
  time: 0, slot: 0, third: false, earned: 0, finite: true, inv: {}, hot: Array(9).fill(null), breakCd: 0, atkCd: 0, placeCd: 0,
  blueBed: true, redBed: true, respawn: [], spawnCd: 0, spawnT: 0, timer: 0, infTick: 0, kills: 0, label: '', won: false,
  respawnT: 0, spawn: new V3(), infoT: 0, unT: 2, skyA: 1.2, dayFixed: 1, bedRed: null
};
const P = { pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, onGround: false, hp: 20, food: 20, flying: false, landV: 0, dead: false, hurtCd: 0, walk: 0, inWater: false, hitH: false };
const keys = {}, mouse = { left: false, right: false }, joy = { x: 0, y: 0, sprint: false };
const ents = [];
let playerModel = null, menuC = { x: 0, y: 30, z: 0 };
const DAY_LEN = 300;
const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000 }));
selBox.visible = false; scene.add(selBox);

/* ---------------- Toast / HUD ---------------- */
let toastTimer = 0, itT = 0;
function toast(msg, ms = 2200) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
function flashItem() { const k = G.hot[G.slot], el = $('#itemName'); el.textContent = k == null ? '' : itemName(k); el.classList.add('show'); clearTimeout(itT); itT = setTimeout(() => el.classList.remove('show'), 1200); }
const hotbar = $('#hotbar');
hotbar.addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (s && G.state === 'playing' && !G.paused) { e.preventDefault(); G.slot = +s.dataset.i; refreshHotbar(); flashItem(); } });
function refreshHotbar() {
  hotbar.innerHTML = G.hot.map((k, i) => {
    const cnt = k == null ? '' : (G.finite ? (G.inv[k] || 0) : '∞');
    const inner = k == null ? '' : typeof k === 'number' ? `<i style="background:${BLOCKS[k]}"></i>` : `<b class="emo">${itemIcon(k)}</b>`;
    return `<div class="slot ${i === G.slot ? 'sel' : ''}" data-i="${i}">${inner}<em>${i + 1}</em><span>${cnt}</span></div>`;
  }).join('');
}
const BIOME_NAMES = { plains: '🌿 Plains', desert: '🏜️ Desert', snow: '❄️ Snowy Tundra' };
function refreshHud() {
  const m = G.mode, alive = ents.filter(e => !e.dead && (e.kind === 'zombie' || e.kind === 'bot'));
  const mi = MODES.find(x => x.id === m); let txt = mi.icon + ' ' + mi.name;
  if (!G.fixed) { const Tn = terrain(Math.floor(P.pos.x), Math.floor(P.pos.z)); txt += ' • ' + (Tn.h < SEA - 1 ? '🌊 Ocean' : BIOME_NAMES[Tn.biome]); }
  if (m === 'survival') txt += ` • ${G.label} • Kills ${G.kills}`;
  if (m === 'infection') txt += ` • Survive ${Math.max(0, Math.ceil(G.timer))}s • Infected ${alive.length}`;
  if (m === 'skywars') txt += ` • Opponents left: ${alive.length}`;
  if (m === 'bedwars') txt += ` • Your bed ${G.redBed ? '✅' : '❌'} • Enemy bed ${G.blueBed ? '✅' : '❌'}`;
  if (m === 'creative' && !IS_TOUCH) txt += ' • Double-tap Space to fly';
  if (MP.ws && MP.ws.readyState === 1) txt += ` • Online: ${MP.others.size + 1}`;
  $('#info').textContent = txt;
  $('#hearts').textContent = m === 'creative' ? '' : Array.from({ length: 10 }, (_, i) => i < Math.ceil(P.hp / 2) ? '❤️' : '🖤').join('');
  $('#food').textContent = m === 'survival' ? Array.from({ length: 10 }, (_, i) => i < Math.ceil(P.food / 2) ? '🍗' : '🦴').join('') : '';
  $('#hudCoins').textContent = save.coins + G.earned;
  $('#bFly').classList.toggle('hidden', m !== 'creative');
  $('#bDown').classList.toggle('hidden', !(m === 'creative' && P.flying));
}

/* ---------------- Inventory ---------------- */
function giveItem(k, n = 1) {
  if (!G.finite || n <= 0) return;
  G.inv[k] = (G.inv[k] || 0) + n;
  if (!G.hot.includes(k)) { const i = G.hot.indexOf(null); if (i >= 0) G.hot[i] = k; }
  refreshHotbar();
}
function takeItem(k, n = 1) {
  if (!G.finite) return;
  G.inv[k] = Math.max(0, (G.inv[k] || 0) - n);
  if (!G.inv[k]) G.hot = G.hot.map(h => h === k ? null : h);
  refreshHotbar();
}
function pickup(k, n) { if (!G.finite || n <= 0) return; giveItem(k, n); toast(`+${n} ${typeof k === 'number' ? '' : itemIcon(k)} ${itemName(k)}`, 900); }
function renderInv() {
  const creative = !G.finite;
  const all = [...PLACEABLE, ...Object.keys(FOODS), ...Object.keys(MATS)];
  const list = all.filter(k => creative ? !MATS[k] : (G.inv[k] || 0) > 0);
  $('#invGrid').innerHTML = list.length ? list.map(k => `<div class="inv-item" data-k="${k}"><div class="ico">${typeof k === 'number' ? `<i style="background:${BLOCKS[k]}"></i>` : itemIcon(k)}</div><b>${itemName(k)}</b><small>${creative ? '∞' : G.inv[k]}</small></div>`).join('') : '<p class="hint">Your inventory is empty — go break some blocks and hunt animals!</p>';
  $$('.inv-item').forEach(el => el.onclick = () => { G.hot[G.slot] = normKey(el.dataset.k); refreshHotbar(); flashItem(); });
  $('#craftTitle').classList.toggle('hidden', creative);
  $('#craftList').innerHTML = creative ? '' : RECIPES.map((r, i) => {
    const need = Object.entries(r.need).map(([k, v]) => `${v}× ${itemName(normKey(k))}`).join(', ');
    const ok = Object.entries(r.need).every(([k, v]) => (G.inv[k] || 0) >= v);
    return `<div class="craft"><div class="ico" style="font-size:28px">${typeof r.out === 'number' ? '🟫' : itemIcon(r.out)}</div><div class="info"><b>${r.n}× ${itemName(r.out)}</b><br><small>${need}</small></div><button class="btn" data-r="${i}" ${ok ? '' : 'disabled'}>Craft</button></div>`;
  }).join('');
  $$('.craft .btn').forEach(b => b.onclick = () => {
    const r = RECIPES[+b.dataset.r];
    if (!Object.entries(r.need).every(([k, v]) => (G.inv[k] || 0) >= v)) return;
    Object.entries(r.need).forEach(([k, v]) => takeItem(normKey(k), v));
    giveItem(r.out, r.n); renderInv();
  });
}
function toggleInv(on) {
  if (G.state !== 'playing') return;
  const open = on === undefined ? !G.invOpen : on; if (open === G.invOpen) return;
  G.invOpen = open;
  if (open) { G.paused = true; mouse.left = mouse.right = false; if (!IS_TOUCH) document.exitPointerLock(); renderInv(); show('#inv'); }
  else { hide('#inv'); G.paused = false; if (!IS_TOUCH) canvas.requestPointerLock(); }
}
$('#invClose').onclick = () => toggleInv(false);

/* ---------------- Entities ---------------- */
function spawnEnt(kind, x, y, z, skin, o = {}) {
  const g = buildCharacter(skin); g.position.set(x, y, z); scene.add(g);
  const e = Object.assign({ kind, skin, group: g, L: g.userData.limbs, pos: new V3(x, y, z), vel: new V3(), kb: new V3(), hp: 6, speed: 2.6, sight: 26, dmg: 2, cd: 1, bcd: 0, fl: 0, flashing: false, wt: 0, wx: 0, wz: 0, walk: 0, onGround: false, dead: false, bedT: 0, hitH: false, r2: .36, cy: .9, float: true }, o);
  ents.push(e); return e;
}
function spawnMob(type, x, y, z) {
  const A = MOBS[type], g = buildMob(type); g.position.set(x, y, z); scene.add(g);
  const e = { kind: A.fish ? 'fish' : 'animal', type, group: g, L: g.userData.limbs, pos: new V3(x, y, z), vel: new V3(), kb: new V3(), hp: A.hp, speed: A.speed, w: A.w, h: A.h, r2: A.r * A.r, cy: A.cy, wt: 0, wx: 0, wz: 0, walk: 0, onGround: false, dead: false, fl: 0, flashing: false, panic: 0, ang: Math.random() * 6.28, vy: 0, t: 0, outT: 0, hitH: false, float: true };
  ents.push(e); return e;
}
function spawnZombieAround(min, max, speed, hp) {
  for (let tries = 0; tries < 8; tries++) {
    const a = Math.random() * Math.PI * 2, d = min + Math.random() * (max - min);
    const x = Math.floor(P.pos.x + Math.cos(a) * d), z = Math.floor(P.pos.z + Math.sin(a) * d);
    if (!getChunk(x >> 4, z >> 4)) continue;
    const y = topBlock(x, z), b = getB(x, y, z);
    if (y <= SEA || ![1, 2, 3, 6, 9, 17].includes(b) || getB(x, y + 1, z) > 0 && !isPlant(getB(x, y + 1, z))) continue;
    spawnEnt('zombie', x + .5, y + 1.05, z + .5, getSkin('zombie'), { speed, hp, sight: 50, dmg: G.mode === 'infection' ? 3 : 2 }); return;
  }
}
function spawnBlue() { spawnEnt('bot', 32.5 + (Math.random() - .5) * 4, 11.05, 49.5 + Math.random() * 2, getSkin('blue'), { hp: 10, speed: 3, sight: 14, dmg: 3, team: 'blue' }); }
function spawnAnimalNear(initial) {
  const a = Math.random() * 6.283, dist = initial ? (8 + Math.random() * 34) : (24 + Math.random() * 24);
  const x = Math.floor(P.pos.x + Math.cos(a) * dist), z = Math.floor(P.pos.z + Math.sin(a) * dist);
  if (!getChunk(x >> 4, z >> 4)) return;
  if (Math.random() < 0.3) { // fish
    if (getB(x, SEA, z) !== 14 || getB(x, SEA - 2, z) !== 14) return;
    let depth = 0; for (let y = SEA; y >= 1 && getB(x, y, z) === 14; y--) depth++;
    if (depth < 3) return;
    spawnMob(Math.random() < .6 ? 'salmon' : 'tropical', x + .5, SEA - 1 - Math.random() * (depth - 2), z + .5);
  } else {
    const Tn = terrain(x, z); if (Tn.h <= SEA + 1 || Tn.biome === 'desert') return;
    const y = topBlock(x, z), b = getB(x, y, z); if (b !== 1 && b !== 17) return;
    const a1 = getB(x, y + 1, z); if (!(a1 === 0 || isPlant(a1)) || getB(x, y + 2, z) !== 0) return;
    const pool = Tn.biome === 'snow' ? ['sheep', 'sheep', 'cow'] : ['cow', 'cow', 'pig', 'pig', 'sheep', 'chicken', 'chicken'];
    spawnMob(pool[Math.floor(Math.random() * pool.length)], x + .5, y + 1.01, z + .5);
  }
}
function killEnt(e, byPlayer) {
  if (e.dead) return; e.dead = true; scene.remove(e.group);
  if (byPlayer) {
    if (e.kind === 'animal' || e.kind === 'fish') {
      G.earned += 1;
      MOBS[e.type].drops.forEach(d => pickup(d[0], d[1] + Math.floor(Math.random() * (d[2] - d[1] + 1))));
    } else { G.kills++; G.earned += 2; toast('+2 🪙', 900); }
  }
  if (G.mode === 'bedwars' && e.kind === 'bot' && G.blueBed) G.respawn.push(6);
}
function hurtEnt(e, dmg) {
  e.hp -= dmg;
  const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
  e.kb.set(dx / l * 9, 0, dz / l * 9); if (e.onGround) e.vel.y = 5;
  if (e.kind === 'animal' || e.kind === 'fish') e.panic = 5;
  setFlash(e.group, true); e.flashing = true; e.fl = .18;
  if (e.hp <= 0) killEnt(e, true);
}
function updateAnimal(e, dt) {
  e.panic -= dt; e.fl -= dt; if (e.flashing && e.fl <= 0) { setFlash(e.group, false); e.flashing = false; }
  let vx = 0, vz = 0;
  if (e.panic > 0) { const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1; vx = dx / l * e.speed * 2.3; vz = dz / l * e.speed * 2.3; }
  else {
    e.wt -= dt;
    if (e.wt <= 0) { e.wt = 1.5 + Math.random() * 4; if (Math.random() < .45) { e.wx = e.wz = 0; } else { const a = Math.random() * 6.283; e.wx = Math.cos(a); e.wz = Math.sin(a); } }
    vx = e.wx * e.speed; vz = e.wz * e.speed;
  }
  if ((vx || vz) && e.onGround) {
    const l = Math.hypot(vx, vz), ax = e.pos.x + vx / l * .9, az = e.pos.z + vz / l * .9;
    if (waterAt(ax, e.pos.y + .1, az) || waterAt(ax, e.pos.y - .5, az) || waterAt(ax, e.pos.y - 1.5, az)) { vx = vz = 0; e.wx = e.wz = 0; e.wt = .4; }
  }
  e.vel.x = vx + e.kb.x; e.vel.z = vz + e.kb.z; e.kb.multiplyScalar(Math.max(0, 1 - 6 * dt));
  moveBody(e, dt, true);
  if (e.hitH && e.onGround && (vx || vz)) e.vel.y = 8;
  if (e.type === 'chicken' && !e.onGround && e.vel.y < -2) e.vel.y = -2;
  if (vx || vz) e.group.rotation.y = Math.atan2(-vx, -vz);
  const sp = Math.hypot(vx, vz); e.walk += sp * dt * 3.2;
  const sw = Math.sin(e.walk) * .7 * Math.min(1, sp / 1.5);
  e.L.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? 1 : -1) * sw);
  e.group.position.copy(e.pos);
}
function updateFish(e, dt) {
  e.panic -= dt; e.fl -= dt; e.t += dt; if (e.flashing && e.fl <= 0) { setFlash(e.group, false); e.flashing = false; }
  e.wt -= dt;
  if (e.wt <= 0) { e.wt = 1.5 + Math.random() * 3; e.ang += (Math.random() - .5) * 2.4; e.vy = (Math.random() - .5) * .8; }
  const sp = e.speed * (e.panic > 0 ? 2.4 : 1);
  let vx = -Math.sin(e.ang) * sp, vz = -Math.cos(e.ang) * sp;
  const nx = e.pos.x + vx * .4, nz = e.pos.z + vz * .4;
  if (!waterAt(nx, e.pos.y, nz) || solid(Math.floor(nx), Math.floor(e.pos.y), Math.floor(nz))) { e.ang += Math.PI * (.6 + Math.random() * .8); e.wt = 1; vx = vz = 0; }
  let vy = e.vy; if (!waterAt(e.pos.x, e.pos.y + Math.sign(vy || 1) * .3, e.pos.z)) vy = -vy;
  const inW = waterAt(e.pos.x, e.pos.y + .1, e.pos.z);
  e.vel.set(vx + e.kb.x, inW ? vy : e.vel.y, vz + e.kb.z); e.kb.multiplyScalar(Math.max(0, 1 - 6 * dt));
  moveBody(e, dt, !inW);
  e.outT = inW ? 0 : e.outT + dt; if (e.outT > 12) killEnt(e, false);
  e.group.rotation.y = e.ang; e.L.tail.rotation.y = Math.sin(e.t * (sp ? 10 : 4)) * .5;
  e.group.position.copy(e.pos);
}
function updateEnt(e, dt) {
  if (e.kind === 'animal') return updateAnimal(e, dt);
  if (e.kind === 'fish') return updateFish(e, dt);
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
  if (e.kind === 'bot' && (vx || vz) && e.onGround) {
    const ax = Math.floor(e.pos.x + dx * .8), az = Math.floor(e.pos.z + dz * .8), ay = Math.floor(e.pos.y - .5);
    if (!solid(ax, ay, az)) {
      if (chase && e.bcd <= 0 && ay >= 0 && ay < H) { setBlock(ax, ay, az, 7); e.bcd = .5; }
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
function respawnPlayer() {
  if (!G.fixed) loadAround(G.spawn.x, G.spawn.z, 2, 1);
  P.pos.copy(G.spawn); P.vel.set(0, 0, 0); P.hp = 20; P.food = 20; P.dead = false; P.hurtCd = 1;
}
function playerDie() {
  if (P.dead) return; const m = G.mode;
  if (m === 'infection') return endGame(false, 'You were infected by the horde!');
  if (m === 'skywars') return endGame(false, 'You were eliminated!');
  if (m === 'bedwars' && !G.redBed) return endGame(false, 'Your bed was gone and you fell. Final defeat!');
  toast('💀 You died — respawning…', 1500); P.dead = true; G.respawnT = 1.6;
}
function voidOut() { if (G.fixed) { P.hp = 0; playerDie(); } else respawnPlayer(); }

/* ---------------- End game ---------------- */
function bankCoins() { save.coins += G.earned; G.earned = 0; persist(); }
function endGame(win, msg) {
  if (G.state !== 'playing') return; G.state = 'ended';
  if (!IS_TOUCH) document.exitPointerLock();
  const bonus = win ? 25 : 0, total = G.earned + bonus; G.earned = total; bankCoins();
  $('#endTitle').textContent = win ? '🏆 VICTORY!' : '☠️ GAME OVER';
  $('#endMsg').textContent = msg; $('#endCoins').textContent = `+${total} BloxenCoin`;
  hide('#hud'); hide('#touch'); hide('#lookpad'); hide('#inv'); show('#end');
}

/* ---------------- Player update ---------------- */
let lastSpace = 0;
function toggleFly() { if (G.mode === 'creative') { P.flying = !P.flying; P.vel.y = 0; } }
function updatePlayer(dt) {
  P.hurtCd -= dt;
  const eye = new V3(P.pos.x, P.pos.y + 1.62, P.pos.z);
  if (P.dead) { G.respawnT -= dt; if (G.respawnT <= 0) respawnPlayer(); }
  else {
    const fwd = clamp((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy.y, -1, 1), str = clamp((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x, -1, 1);
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    let wx = -sy * fwd + cy * str, wz = -cy * fwd - sy * str; const len = Math.hypot(wx, wz); if (len > 1) { wx /= len; wz /= len; }
    const sprint = keys.ShiftLeft || keys.ShiftRight || joy.sprint;
    let sp = P.flying ? (sprint ? 16 : 10) : (sprint ? 6.4 : 4.4); if (P.inWater && !P.flying) sp *= .6;
    const f = Math.min(1, (P.onGround || P.flying || P.inWater ? 18 : 6) * dt);
    P.vel.x += (wx * sp - P.vel.x) * f; P.vel.z += (wz * sp - P.vel.z) * f;
    if (P.flying) P.vel.y += (((keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0)) * 9 - P.vel.y) * f;
    else if (P.inWater) { if (keys.Space) { P.vel.y += (4 - P.vel.y) * Math.min(1, 6 * dt); if (P.hitH) P.vel.y = Math.max(P.vel.y, 6.5); } }
    else if (keys.Space && P.onGround) P.vel.y = 8.6;
    const was = P.onGround; P.landV = 0;
    moveBody(P, dt, !P.flying);
    if (!was && P.onGround && P.landV < -14 && G.mode !== 'creative' && !P.flying) hurtPlayer(Math.floor((-P.landV - 13) * 1.2));
    if (G.mode !== 'creative') P.flying = false;
    if (P.pos.y < -15) voidOut();
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (G.mode === 'survival') {
      P.food -= dt * (sprint && hs > 1 ? .06 : .022);
      if (P.food <= 0) { P.food = 0; if (P.hp > 2) P.hp -= dt * .6; }
      else if (P.food >= 15 && P.hp < 20) P.hp = Math.min(20, P.hp + dt * .5);
    } else if (G.mode === 'peaceful' && P.hp < 20) P.hp = Math.min(20, P.hp + dt * .8);
    P.walk += hs * dt * 2.2;
    if (playerModel) animateLimbs(playerModel.userData.limbs, P.walk, hs, false);
  }
  camera.rotation.set(P.pitch, P.yaw, 0);
  if (G.third) { const back = new V3(0, 0, 1).applyEuler(camera.rotation); camera.position.copy(eye).addScaledVector(back, 4); }
  else camera.position.copy(eye);
  if (playerModel) { playerModel.visible = G.third; playerModel.position.copy(P.pos); playerModel.rotation.y = P.yaw; }
  const under = waterAt(camera.position.x, camera.position.y, camera.position.z);
  if (under !== G.under) { G.under = under; $('#underwater').classList.toggle('on', under); applyFog(); }
}

/* ---------------- Interaction ---------------- */
function lookDir() { return new V3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); }
function entInCrosshair(eye, dir, range) {
  let best = null, bt = range;
  for (const e of ents) {
    if (e.dead) continue;
    const v = new V3(e.pos.x - eye.x, e.pos.y + e.cy - eye.y, e.pos.z - eye.z), tt = v.dot(dir);
    if (tt < 0 || tt > bt) continue;
    if (v.lengthSq() - tt * tt < e.r2) { best = e; bt = tt; }
  }
  return best;
}
function interact(dt) {
  G.breakCd -= dt; G.atkCd -= dt; G.placeCd -= dt;
  if (P.dead) { selBox.visible = false; return; }
  const eye = new V3(P.pos.x, P.pos.y + 1.62, P.pos.z), dir = lookDir();
  const hit = raycast(eye, dir, 5.5);
  selBox.visible = !!hit; if (hit) selBox.position.set(hit.x + .5, hit.y + .5, hit.z + .5);
  if (mouse.left && G.breakCd <= 0) {
    const e = entInCrosshair(eye, dir, 3.6);
    if (e) { if (G.atkCd <= 0) { hurtEnt(e, G.mode === 'creative' ? 20 : 4); G.atkCd = .4; G.breakCd = .4; } }
    else if (hit) breakBlock(hit);
  }
  if (mouse.right && G.placeCd <= 0) {
    const k = G.hot[G.slot];
    if (isFood(k)) eat(k); else if (typeof k === 'number' && hit) placeBlock(hit, k);
  }
}
function eat(k) {
  const f = FOODS[k]; G.placeCd = .9;
  if (!G.finite) { toast(`😋 ${f.i} ${f.n}`, 900); return; }
  if (P.food >= 20 && P.hp >= 20) { toast('You are not hungry', 900); G.placeCd = .5; return; }
  P.food = Math.min(20, P.food + f.f); P.hp = Math.min(20, P.hp + f.f * .4); takeItem(k); toast(`😋 ${f.i} +${f.f}`, 900);
}
function breakBlock(h) {
  const b = getB(h.x, h.y, h.z);
  if (b === 13) return;
  if (G.mode === 'bedwars') {
    if (b === 20) { toast("That's your own bed!"); G.breakCd = .5; return; }
    if (b === 21) { G.blueBed = false; G.respawn.length = 0; G.earned += 10; toast('🛏️ Enemy bed destroyed! +10 🪙', 3000); }
  }
  setBlock(h.x, h.y, h.z, 0);
  let drop = null; const r = Math.random();
  if (b === 1 || b === 17) drop = 2;
  else if (b === 5 || b === 19) { if (r < .2) drop = 5; const q = Math.random(); if (q < .1) pickup('apple', 1); else if (q < .16) pickup('mango', 1); }
  else if (isPlant(b)) { if (b === 32) { if (r < .2) pickup('wheat', 1); else if (r < .27) pickup('carrot', 1); } }
  else if (PLACEABLE.includes(b)) drop = b;
  if (drop != null) giveItem(drop, 1);
  G.breakCd = G.mode === 'creative' ? .12 : .22;
}
function placeBlock(h, sel) {
  if (G.finite && !(G.inv[sel] > 0)) return;
  let x = h.x + h.nx, y = h.y + h.ny, z = h.z + h.nz;
  if (isPlant(getB(h.x, h.y, h.z))) { x = h.x; y = h.y; z = h.z; }
  if (y < 0 || y >= H || !getChunk(x >> 4, z >> 4)) return;
  const cur = getB(x, y, z); if (cur !== 0 && cur !== 14 && !isPlant(cur)) return;
  if (P.pos.x - .3 < x + 1 && P.pos.x + .3 > x && P.pos.y < y + 1 && P.pos.y + 1.8 > y && P.pos.z - .3 < z + 1 && P.pos.z + .3 > z) return;
  setBlock(x, y, z, sel); if (G.finite) takeItem(sel);
  G.placeCd = .2;
}

/* ---------------- Mode logic ---------------- */
function modeLogic(dt) {
  const m = G.mode, alive = ents.filter(e => !e.dead && (e.kind === 'zombie' || e.kind === 'bot'));
  if (m === 'survival' || m === 'peaceful' || m === 'creative') {
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = 1.2;
      let land = 0, fish = 0; ents.forEach(e => { if (!e.dead) { if (e.kind === 'animal') land++; else if (e.kind === 'fish') fish++; } });
      if (land < 14 || fish < 10) { spawnAnimalNear(false); spawnAnimalNear(false); }
      ents.forEach(e => { if (!e.dead && e.kind !== 'bot' && Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 100) killEnt(e, false); });
    }
  }
  if (m === 'survival') {
    const ph = (G.time / DAY_LEN + 0.1) % 1; G.skyA = ph * Math.PI * 2;
    const b = clamp(0.62 + Math.sin(G.skyA) * 0.6, 0.25, 1);
    setDaylight(b); const night = b < 0.5; G.label = night ? '🌙 Night' : '☀️ Day';
    G.spawnCd -= dt;
    if (night && alive.length < 7 && G.spawnCd <= 0) { G.spawnCd = 3; spawnZombieAround(18, 30, 2.6, 6); }
    if (b > 0.75) alive.forEach(e => { if (Math.random() < dt * .2) killEnt(e, false); });
  } else if (m === 'infection') {
    G.timer -= dt; G.infTick -= dt;
    if (G.infTick <= 0) { G.infTick = 12; if (alive.length < 14) spawnZombieAround(20, 32, 3.4, 8); }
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
function loadMenuWorld() {
  SEED = Math.floor(Math.random() * 1e6); G.fixed = false;
  const sp = findSpawn(); loadAround(sp.x, sp.z, 3, 2);
  menuC = { x: sp.x + .5, y: Math.max(topBlock(sp.x, sp.z), SEA), z: sp.z + .5 };
  setDaylight(1); applyFog();
}
function startGame(m) {
  clearEnts(); resetWorld();
  G.mode = m; G.fixed = (m === 'skywars' || m === 'bedwars');
  Object.assign(G, { state: 'playing', paused: false, invOpen: false, time: 0, slot: 0, third: false, earned: 0, kills: 0, blueBed: true, redBed: true, respawn: [], spawnCd: 0, spawnT: 0, timer: 90, infTick: 8, won: false, label: '', under: false, unT: 2, skyA: 1.2, dayFixed: m === 'infection' ? .45 : 1 });
  $('#underwater').classList.remove('on');
  P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.hp = 20; P.food = 20; P.dead = false; P.flying = false; P.hurtCd = 0;
  G.hot = Array(9).fill(null); G.inv = {};
  if (m === 'creative') { G.finite = false; G.hot = [7, 3, 2, 1, 4, 5, 6, 8, 12]; }
  else if (m === 'survival' || m === 'peaceful') { G.finite = true; G.inv = { 7: 24, bread: 2 }; G.hot[0] = 7; G.hot[1] = 'bread'; }
  else { G.finite = true;[7, 3, 2, 8, 6, 10, 11, 12, 4].forEach((b, i) => { G.inv[b] = 64; G.hot[i] = b; }); }
  if (G.fixed) {
    generateFixed(m); processDirty(0, 0, 99);
    if (m === 'skywars') {
      G.spawn.set(12.5, 19.01, 12.5);
      [[52.5, 19, 12.5], [12.5, 19, 52.5], [52.5, 19, 52.5], [32.5, 21, 32.5]].forEach(p => {
        const pool = SHOP_SKINS.slice(1); spawnEnt('bot', p[0], p[1] + .02, p[2], pool[Math.floor(Math.random() * pool.length)], { hp: 10, speed: 3.3, sight: 60, dmg: 3 });
      });
    } else { G.spawn.set(32.5, 11.01, 13.5); G.bedRed = { x: 32, y: 11, z: 9 }; P.yaw = Math.PI; for (let i = 0; i < 3; i++) spawnBlue(); }
    setDaylight(1);
  } else {
    SEED = MULTIPLAYER_URL ? 20261201 : Math.floor(Math.random() * 1e6);
    const sp = findSpawn(); loadAround(sp.x, sp.z, 3, 2);
    const ps = pickSpawn(sp.x, sp.z); G.spawn.set(ps.x + .5, ps.y + 1.01, ps.z + .5);
    setDaylight(G.dayFixed); G.skyA = m === 'infection' ? .25 : 1.2;
  }
  applyFog(); P.pos.copy(G.spawn);
  if (!G.fixed) {
    if (m === 'infection') for (let i = 0; i < 3; i++) spawnZombieAround(14, 22, 3.4, 8);
    else for (let i = 0; i < 40; i++) spawnAnimalNear(true);
  }
  if (playerModel) scene.remove(playerModel);
  playerModel = buildCharacter(getSkin(save.skin)); playerModel.visible = false; scene.add(playerModel);
  hide('#menu'); hide('#pause'); hide('#end'); hide('#inv'); show('#hud'); refreshHotbar(); refreshHud(); flashItem();
  if (IS_TOUCH) {
    show('#touch'); show('#lookpad'); G.locked = true;
    try { const de = document.documentElement; if (de.requestFullscreen) de.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
  } else canvas.requestPointerLock();
  mpConnect(m);
  toast(`${MODES.find(x => x.id === m).icon} ${MODES.find(x => x.id === m).name}`, 1800);
}
function clearEnts() { ents.forEach(e => scene.remove(e.group)); ents.length = 0; mpClear(); if (MP.ws) { try { MP.ws.close(); } catch (e) {} MP.ws = null; } }
function quitToMenu() {
  bankCoins(); G.state = 'menu'; if (!IS_TOUCH) document.exitPointerLock();
  clearEnts(); resetWorld(); if (playerModel) { scene.remove(playerModel); playerModel = null; }
  G.paused = false; G.invOpen = false; G.under = false; G.skyA = 1.2; $('#underwater').classList.remove('on'); selBox.visible = false;
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  loadMenuWorld();
  hide('#pause'); hide('#end'); hide('#hud'); hide('#touch'); hide('#lookpad'); hide('#inv'); show('#menu'); $('#coinCount').textContent = save.coins;
}
function pauseGame() { if (G.state !== 'playing' || G.paused) return; G.paused = true; mouse.left = mouse.right = false; show('#pause'); }

/* ---------------- Keyboard / mouse input ---------------- */
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (G.state !== 'playing') return;
  if (e.code === 'KeyE' && !e.repeat) { toggleInv(); return; }
  if (e.code === 'Escape' && G.invOpen) { toggleInv(false); return; }
  if (G.paused) return;
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  if (e.code === 'Space' && !e.repeat) { const n = performance.now(); if (n - lastSpace < 300) toggleFly(); lastSpace = n; }
  if (e.code === 'KeyV') G.third = !G.third;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 9) { G.slot = n - 1; refreshHotbar(); flashItem(); } }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.left = mouse.right = false; });
addEventListener('mousemove', e => {
  if (G.state !== 'playing' || G.paused || !G.locked || IS_TOUCH) return;
  P.yaw -= e.movementX * 0.0022; P.pitch = clamp(P.pitch - e.movementY * 0.0022, -1.55, 1.55);
});
canvas.addEventListener('mousedown', e => {
  if (IS_TOUCH || G.state !== 'playing' || G.paused) return;
  if (!G.locked) { canvas.requestPointerLock(); return; }
  if (e.button === 0) mouse.left = true; if (e.button === 2) mouse.right = true;
});
addEventListener('mouseup', e => { if (IS_TOUCH) return; if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (G.state !== 'playing' || G.paused) return; G.slot = (G.slot + (e.deltaY > 0 ? 1 : 8)) % 9; refreshHotbar(); flashItem(); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  G.locked = document.pointerLockElement === canvas;
  if (!G.locked && G.state === 'playing' && !G.invOpen && !IS_TOUCH) { G.paused = true; mouse.left = mouse.right = false; show('#pause'); }
});
$('#resumeBtn').onclick = () => { hide('#pause'); G.paused = false; if (!IS_TOUCH) canvas.requestPointerLock(); };
$('#quitBtn').onclick = quitToMenu;
$('#endBtn').onclick = quitToMenu;

/* ---------------- Touch controls ---------------- */
function bindHold(id, on, off) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} on(); });
  if (off) ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => { e.preventDefault(); off(); }));
}
bindHold('#bBreak', () => mouse.left = true, () => mouse.left = false);
bindHold('#bPlace', () => mouse.right = true, () => mouse.right = false);
bindHold('#bJump', () => keys.Space = true, () => keys.Space = false);
bindHold('#bDown', () => keys.KeyC = true, () => keys.KeyC = false);
bindHold('#bFly', toggleFly);
bindHold('#bInv', () => toggleInv());
bindHold('#bView', () => G.third = !G.third);
bindHold('#bPause', pauseGame);
const joyEl = $('#joy'), knob = $('#knob'); let joyId = null, jc = { x: 0, y: 0 };
function moveJoy(e) {
  let dx = (e.clientX - jc.x) / 50, dy = (e.clientY - jc.y) / 50; const m = Math.hypot(dx, dy);
  joy.sprint = m > 1.25; if (m > 1) { dx /= m; dy /= m; }
  joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`;
}
joyEl.addEventListener('pointerdown', e => { e.preventDefault(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (x) {} const r = joyEl.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; moveJoy(e); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; joy.x = joy.y = 0; joy.sprint = false; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
const lp = $('#lookpad'); let lookId = null, lx = 0, ly = 0;
lp.addEventListener('pointerdown', e => { if (lookId !== null) return; e.preventDefault(); lookId = e.pointerId; try { lp.setPointerCapture(e.pointerId); } catch (x) {} lx = e.clientX; ly = e.clientY; });
lp.addEventListener('pointermove', e => {
  if (e.pointerId !== lookId || G.paused) return;
  P.yaw -= (e.clientX - lx) * 0.0052; P.pitch = clamp(P.pitch - (e.clientY - ly) * 0.0052, -1.55, 1.55); lx = e.clientX; ly = e.clientY;
});
const endLook = e => { if (e.pointerId === lookId) lookId = null; };
lp.addEventListener('pointerup', endLook); lp.addEventListener('pointercancel', endLook);

/* ---------------- Menu UI ---------------- */
$('#modes').innerHTML = MODES.map(m => `<button class="mode" data-m="${m.id}"><span class="ico">${m.icon}</span><b>${m.name}</b><small>${m.desc}</small></button>`).join('');
function selectMode(id) { G.selMode = id; $$('.mode').forEach(b => b.classList.toggle('sel', b.dataset.m === id)); }
$$('.mode').forEach(b => b.onclick = () => selectMode(b.dataset.m)); selectMode('survival');
$('#playBtn').onclick = () => startGame(G.selMode);

$('#settingsBtn').onclick = e => { e.stopPropagation(); $('#settingsMenu').classList.toggle('hidden'); };
addEventListener('click', () => $('#settingsMenu').classList.add('hidden'));
$$('#settingsMenu li').forEach(li => li.onclick = () => openModal(li.dataset.modal));
$('#modalClose').onclick = () => hide('#modal');
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') hide('#modal'); });

function openModal(key) {
  $('#modalTitle').textContent = t(key);
  const body = $('#modalBody');
  if (key === 'news') {
    body.innerHTML = `
      <div class="news-item"><b>🌍 Infinite worlds!</b><br><small>Dec 1, 2026</small><p>Survival, Peaceful and Creative now generate endless terrain with oceans, lakes, forests, flowers and three biomes: Plains, Desert and Snowy Tundra.</p></div>
      <div class="news-item"><b>🐄 Animals &amp; food</b><br><small>Dec 1, 2026</small><p>Meet cows, pigs, sheep, chickens, salmon and tropical fish. Hunt them, pick apples and mangoes from trees, find carrots and wheat, and craft bread and cake.</p></div>
      <div class="news-item"><b>📱 Mobile support</b><br><small>Dec 1, 2026</small><p>Bloxen.io now plays on phones and tablets with touch controls.</p></div>
      <div class="news-item"><b>🎉 Bloxen.io is here!</b><br><small>Dec 1, 2026</small><p>Welcome to the first public build from Montaria Games. Six game modes and 8 premium skins.</p></div>`;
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
      <h4>💬 Community</h4><p><a href="${DISCORD_URL}" target="_blank" rel="noopener">${DISCORD_URL}</a></p>
      <h4>📧 General</h4><p>contact@your-domain.com <i>(replace)</i></p>
      <h4>🐞 Bug reports</h4><p>bugs@your-domain.com <i>(replace)</i></p>
      <h4>🤝 Business</h4><p>business@your-domain.com <i>(replace)</i></p>`;
  } else if (key === 'socials') {
    body.innerHTML = `<p>Follow Bloxen.io <i>(Discord is live — replace the other # links with yours)</i>:</p><div class="social-grid">
      <a class="btn discord" href="${DISCORD_URL}" target="_blank" rel="noopener">💬 Discord</a><a class="btn" href="#" target="_blank" rel="noopener">▶️ YouTube</a>
      <a class="btn" href="#" target="_blank" rel="noopener">🐦 X / Twitter</a><a class="btn" href="#" target="_blank" rel="noopener">🎵 TikTok</a>
      <a class="btn" href="#" target="_blank" rel="noopener">📸 Instagram</a><a class="btn" href="#" target="_blank" rel="noopener">💻 GitHub</a></div>`;
  } else if (key === 'about') {
    body.innerHTML = `<h4>Bloxen.io</h4><p>A 3D block-building multiplayer game with six game modes: Survival, Peaceful, Creative, Infection, Skywars and Bedwars, set in endless worlds full of biomes, animals and food.</p>
      <h4>Montaria Games</h4><p>Bloxen.io is developed and published by <b>Montaria Games</b>, an independent studio that makes fast, fun browser games.</p>
      <h4>Version</h4><p>v0.2 — © 2026 Montaria Games. All rights reserved.</p>`;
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
    if (!G.fixed) { streamChunks(P.pos.x, P.pos.z, IS_TOUCH ? 1 : 2); if ((G.unT -= dt) <= 0) { G.unT = 2; unloadFar(P.pos.x, P.pos.z); } }
    processDirty(P.pos.x, P.pos.z, IS_TOUCH ? 1 : 2);
    if ((G.infoT -= dt) <= 0) { G.infoT = .25; refreshHud(); }
  } else if (G.state === 'menu') {
    const a = now * 0.00006;
    camera.position.set(menuC.x + Math.cos(a) * 34, menuC.y + 24, menuC.z + Math.sin(a) * 34); camera.lookAt(menuC.x, menuC.y + 2, menuC.z);
    streamChunks(menuC.x, menuC.z, 2); processDirty(menuC.x, menuC.z, 2);
  }
  updateSky(now);
  renderer.render(scene, camera);
  if (!$('#shop').classList.contains('hidden') && pRenderer && pModel) {
    pModel.rotation.y += dt * 0.8; const s = Math.sin(now * .003) * .15;
    const L = pModel.userData.limbs; L.armL.rotation.x = s; L.armR.rotation.x = -s;
    pRenderer.render(pScene, pCam);
  }
}

/* ---------------- Boot ---------------- */
loadMenuWorld();
applyLang(); $('#coinCount').textContent = save.coins;
requestAnimationFrame(frame);
