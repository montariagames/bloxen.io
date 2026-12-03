/* Bloxen.io multiplayer server (v0.4) — by Montaria Games
 *
 *   npm i ws
 *   OWNER_KEY=choose-a-long-secret node server.js
 *
 * - Anyone joining with a username that starts with "Montaria Games" must send OWNER_KEY, otherwise they are denied.
 *   (A static website can't keep a secret, so this check MUST live here on the server.)
 * - The Owner can type in the in-game chat:
 *       /rank <username> <developer|admin|youtuber|verified>   give a rank (also creates that user's private rank key)
 *       /unrank <username> [rank]                               remove one rank, or all
 *       /ranks                                                  list everyone with a rank
 *       /rankkey <username>                                     show a user's rank key again
 *   Send the rank key to that person privately; they type it into the "Rank key" box on the title screen.
 *   Without the key, nobody else can join using a ranked username.
 * - Ranks are saved in ranks.json (set RANKS_FILE to change). On hosts with a temporary disk, attach persistent storage
 *   or the file will reset on each deploy.
 * - Lobby rooms ("lobby-<mode>") share one 60 second countdown so everybody starts the match together.
 */
const { WebSocketServer } = require('ws');
const fs = require('fs'), crypto = require('crypto');

const PORT = process.env.PORT || 8080, OWNER_KEY = process.env.OWNER_KEY || '', RANKS_FILE = process.env.RANKS_FILE || './ranks.json';
const GRANTABLE = ['developer', 'admin', 'youtuber', 'verified'];
if (!OWNER_KEY) console.warn('WARNING: OWNER_KEY is not set, so nobody can join as "Montaria Games…" yet.');

let table = {};
try { table = JSON.parse(fs.readFileSync(RANKS_FILE, 'utf8')); } catch (e) { table = {}; }
const saveTable = () => { try { fs.writeFileSync(RANKS_FILE, JSON.stringify(table, null, 1)); } catch (e) { console.warn('Could not save ranks:', e.message); } };

const normName = n => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
const cleanName = n => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 16);
const validName = n => /^[A-Za-z0-9_ ]{3,16}$/.test(n);
const isOwnerName = n => normName(n).startsWith('montaria games');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const wss = new WebSocketServer({ port: PORT, maxPayload: 2048 });
const rooms = {}, all = new Set(); let nextId = 1;
const send = (c, m) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(m)); };

wss.on('connection', (ws, req) => {
  const mode = (new URL(req.url, 'http://x').searchParams.get('mode') || 'creative').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'creative';
  const room = rooms[mode] ??= { clients: new Map(), edits: new Map(), deadline: 0 };
  const me = { id: nextId++, ws, room, name: '', skin: 'rookie', ranks: [], joined: false, tok: 200, lastTok: Date.now(), lastChat: 0 };
  const bcast = m => room.clients.forEach(c => c !== me && send(c, m));
  const deny = reason => { send(me, { t: 'denied', reason }); ws.close(); };
  send(me, { t: 'hello', id: me.id });

  ws.on('message', raw => {
    const now = Date.now();
    me.tok = Math.min(200, me.tok + (now - me.lastTok) * 0.12); me.lastTok = now; // ~120 msgs/sec budget
    if (--me.tok < 0) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;

    if (m.t === 'join') {
      if (me.joined) return;
      const name = cleanName(m.name), key = String(m.key || '').slice(0, 64);
      if (!validName(name)) return deny('Invalid username (3–16 letters, numbers, spaces or _).');
      let ranks = [];
      if (isOwnerName(name)) {
        if (!OWNER_KEY || !safeEq(key, OWNER_KEY)) return deny('That username is reserved for the Montaria Games owner. Enter the owner key or choose another name.');
        ranks = ['owner', 'verified'];
      } else if (table[normName(name)]) {
        if (!safeEq(key, table[normName(name)].key)) return deny('This username has a rank. Enter your rank key on the title screen, or choose another name.');
        ranks = table[normName(name)].ranks.slice();
      }
      for (const c of all) if (normName(c.name) === normName(name)) return deny('That username is already online.');
      me.name = name; me.skin = String(m.skin || 'rookie').slice(0, 20); me.ranks = ranks; me.joined = true; all.add(me);
      let left;
      if (mode.startsWith('lobby-')) { if (!room.deadline || now > room.deadline) room.deadline = now + 60000; left = Math.max(0, Math.ceil((room.deadline - now) / 1000)); }
      send(me, { t: 'you', name, ranks, left });
      room.clients.forEach(c => send(me, { t: 'join', id: c.id, name: c.name, skin: c.skin, ranks: c.ranks }));
      room.edits.forEach((id, k) => { const [x, y, z] = k.split(',').map(Number); send(me, { t: 'b', x, y, z, id }); });
      room.clients.set(me.id, me);
      bcast({ t: 'join', id: me.id, name, skin: me.skin, ranks });
      return;
    }
    if (!me.joined) return;

    if (m.t === 'p') {
      if (![m.x, m.y, m.z, m.yaw].every(Number.isFinite)) return;
      bcast({ t: 'p', id: me.id, x: m.x, y: m.y, z: m.z, yaw: m.yaw });
    } else if (m.t === 'b') {
      if (![m.x, m.y, m.z, m.id].every(Number.isInteger) || m.y < 0 || m.y >= 64 || m.id < 0 || m.id > 60 || Math.abs(m.x) > 100000 || Math.abs(m.z) > 100000) return;
      if (room.edits.size < 100000) room.edits.set(`${m.x},${m.y},${m.z}`, m.id);
      bcast({ t: 'b', x: m.x, y: m.y, z: m.z, id: m.id });
    } else if (m.t === 'chat') {
      const text = String(m.text || '').trim().slice(0, 120);
      if (!text || now - me.lastChat < 400) return; me.lastChat = now;
      if (text[0] === '/') return command(me, text);
      bcast({ t: 'chat', name: me.name, ranks: me.ranks, text });
    }
  });

  ws.on('close', () => {
    all.delete(me);
    if (me.joined) { room.clients.delete(me.id); bcast({ t: 'leave', id: me.id }); }
    if (!room.clients.size) { room.deadline = 0; room.edits.clear(); }
  });
});

function setOnlineRanks(key) {
  for (const c of all) if (normName(c.name) === key) {
    c.ranks = table[key] ? table[key].ranks.slice() : [];
    c.room.clients.forEach(o => send(o, { t: 'rank', id: c.id, ranks: c.ranks }));
  }
}
function command(me, text) {
  const reply = t => send(me, { t: 'sys', text: t });
  const parts = text.slice(1).trim().split(/\s+/), cmd = (parts.shift() || '').toLowerCase();
  if (!['rank', 'unrank', 'ranks', 'rankkey'].includes(cmd)) return reply('Unknown command. Owner commands: /rank <user> <rank>, /unrank <user> [rank], /ranks, /rankkey <user>');
  if (!me.ranks.includes('owner')) return reply('Only the Owner can use that command.');
  if (cmd === 'ranks') {
    const rows = Object.values(table).map(e => `${e.name}: ${e.ranks.join(', ')}`);
    return reply(rows.length ? 'Ranks → ' + rows.join(' | ') : 'No ranks given yet.');
  }
  if (cmd === 'rank') {
    const rank = (parts.pop() || '').toLowerCase(), name = cleanName(parts.join(' '));
    if (rank === 'owner') return reply('The Owner rank is reserved for usernames starting with "Montaria Games".');
    if (!GRANTABLE.includes(rank) || !validName(name)) return reply('Usage: /rank <username> <developer|admin|youtuber|verified>');
    if (isOwnerName(name)) return reply('That username is reserved.');
    const k = normName(name), e = table[k] ??= { name, ranks: [], key: crypto.randomBytes(4).toString('hex') };
    if (!e.ranks.includes(rank)) e.ranks.push(rank);
    saveTable(); setOnlineRanks(k);
    return reply(`${e.name} is now ${e.ranks.join(' + ')}. Rank key for ${e.name}: ${e.key} (send it to them privately; they type it in the Rank key box on the title screen).`);
  }
  if (cmd === 'unrank') {
    const last = (parts[parts.length - 1] || '').toLowerCase(), hasRank = GRANTABLE.includes(last) || last === 'all';
    const rank = hasRank ? parts.pop().toLowerCase() : 'all', name = cleanName(parts.join(' ')), k = normName(name), e = table[k];
    if (!e) return reply(`${name || 'That user'} has no rank.`);
    if (rank === 'all') delete table[k]; else { e.ranks = e.ranks.filter(r => r !== rank); if (!e.ranks.length) delete table[k]; }
    saveTable(); setOnlineRanks(k);
    return reply(`Updated ${e.name}: ${table[k] ? table[k].ranks.join(', ') : 'no ranks left'}.`);
  }
  if (cmd === 'rankkey') {
    const e = table[normName(cleanName(parts.join(' ')))];
    return reply(e ? `Rank key for ${e.name}: ${e.key}` : 'That user has no rank.');
  }
}
console.log(`Bloxen.io server listening on port ${PORT}`);
