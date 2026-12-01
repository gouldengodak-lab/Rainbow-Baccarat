// Rainbow Baccarat worker: leaderboard + static assets (unchanged) + dealer, claims, visitor counter, progressive meter (new).
// Secrets: SHOE_KEY, TICKET_KEY, DISCORD_WEBHOOK. Storage: reuses LEADERBOARD_KV.

const COLORS = ['Red', 'Blue', 'Yellow', 'Green'];
const PACKET = 8;            // max cards one hand can use (4+2+2)
const RESERVE = 48;          // cut card, same as the client
const TICKET_TTL_MS = 60 * 60 * 1000;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (u8) => [...u8].map((x) => x.toString(16).padStart(2, '0')).join('');

// ---- Google Sheets Continuous Database Logging (via GSHEET_WEBHOOK_URL) ----
function getClientIp(request) {
  if (!request || !request.headers) return 'unknown';
  return request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'unknown';
}

async function postSheetRows(webhookUrl, rows) {
  if (!webhookUrl || !Array.isArray(rows) || rows.length === 0) return { ok: false, error: 'missing webhookUrl or rows' };
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows })
    });
    const text = await res.text();
    if (!res.ok) console.error('GSheet webhook HTTP error:', res.status, text.slice(0, 300));
    return { ok: res.ok, status: res.status, body: text.slice(0, 500) };
  } catch (err) {
    console.error('GSheet webhook fetch error:', err);
    return { ok: false, error: String(err && err.message || err) };
  }
}

function logToSheet(env, ctx, rows) {
  if (!env || !env.GSHEET_WEBHOOK_URL) return;
  const arr = Array.isArray(rows) ? rows : [rows];
  const p = postSheetRows(env.GSHEET_WEBHOOK_URL, arr);
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
}

function mpSplitPacket(packet) {
  // Packet draw order from mpDealPacket: p1, b1, p2, b2, [p3], [p4], [b3], [b4]
  const p = [packet[0], packet[2]];
  const b = [packet[1], packet[3]];
  let idx = 4;
  if (packet[0].color !== packet[2].color) {
    p.push(packet[idx++]);
    if (new Set(p.map((c) => c.color)).size === 3) p.push(packet[idx++]);
  }
  if (packet[1].color !== packet[3].color) {
    b.push(packet[idx++]);
    if (new Set(b.map((c) => c.color)).size === 3) b.push(packet[idx++]);
  }
  const pScore = score(p), bScore = score(b);
  const pRnbw = rainbow(p), bRnbw = rainbow(b);
  const fourCard = (p.length + b.length) === 4;
  let outcome = 'STANDARD_WIN';
  if (pRnbw && bRnbw && pScore === 4 && bScore === 4) outcome = 'POT_OF_GOLD';
  else if (pRnbw && bRnbw) outcome = 'DOUBLE_RAINBOW';
  else if (fourCard && pScore === bScore) outcome = 'NATURAL_TIE';
  else if (fourCard) outcome = 'BROKEN_RAINBOW';
  else if (pScore === bScore) outcome = 'STANDARD_TIE';
  else if (pScore > bScore) outcome = pRnbw ? 'PLAYER_RAINBOW' : 'PLAYER_WIN';
  else outcome = bRnbw ? 'BANKER_RAINBOW' : 'BANKER_WIN';
  const fmt = (cs) => cs.map((c) => c.color + ' ' + c.rank).join(', ');
  return { playerCards: fmt(p), bankerCards: fmt(b), playerScore: pScore, bankerScore: bScore, outcome };
}

function buildBetFields(betsObj) {
  const b = betsObj || {};
  return {
    betPlayer: Number(b.player || 0),
    betBanker: Number(b.banker || 0),
    betTie: Number(b.tie || 0),
    betNaturalTie: Number(b.naturalTie || 0),
    betBrokenRainbow: Number(b.brokenRainbow || 0),
    betMiniRainbow: Number(b.miniRainbow || 0),
    betPlayerRainbow: Number(b.playerRainbow || 0),
    betBankerRainbow: Number(b.bankerRainbow || 0),
    betDoubleRainbow: Number(b.doubleRainbow || 0),
    betProgressive: Number(b.progressive || 0)
  };
}


// ---- deterministic shuffle from a secret seed (sfc32) ----
function sfc32(a, b, c, d) {
  return () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
function buildShoe(seed /* Uint8Array(16) */) {
  const v = new DataView(seed.buffer, seed.byteOffset, 16);
  const rnd = sfc32(v.getUint32(0), v.getUint32(4), v.getUint32(8), v.getUint32(12));
  for (let i = 0; i < 20; i++) rnd();
  const deck = [];
  for (const color of COLORS) {
    for (let i = 0; i < 6; i++) deck.push({ color, rank: 'A', points: 1 });
    for (const rank of ['K', 'Q', 'J']) for (let i = 0; i < 2; i++) deck.push({ color, rank, points: 0 });
  }
  const shoe = [];
  for (let d = 0; d < 8; d++) for (const c of deck) shoe.push({ ...c });
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  const indicator = shoe.pop();
  const burn = indicator.points === 1 ? 1 : 10;
  for (let b = 0; b < burn; b++) shoe.pop();
  return shoe.reverse(); // index 0 = next card
}

// ---- crypto helpers ----
async function aesKey(env) { return crypto.subtle.importKey('raw', unb64(env.SHOE_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function hmacKey(env) { return crypto.subtle.importKey('raw', unb64(env.TICKET_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function sealToken(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(JSON.stringify(obj))));
  return b64(iv) + '.' + b64(ct);
}
async function openToken(env, token) {
  try {
    const [iv, ct] = token.split('.');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(env), unb64(ct));
    return JSON.parse(dec.decode(pt));
  } catch { return null; }
}
async function signTicket(env, body) {
  const s = b64(enc.encode(JSON.stringify(body)));
  const sig = b64(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(s))));
  return { body: s, sig };
}
async function readTicket(env, t) {
  try {
    if (!t || typeof t.body !== 'string' || typeof t.sig !== 'string') return null;
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(t.sig), enc.encode(t.body));
    return ok ? JSON.parse(dec.decode(unb64(t.body))) : null;
  } catch { return null; }
}

// ---- game rules (mirror of evaluateRoundOutcome) ----
const score = (cards) => cards.reduce((s, c) => s + c.points, 0);
const rainbow = (cards) => new Set(cards.map((c) => c.color)).size === 4;
function isPotOfGold(player, banker) {
  return rainbow(player) && rainbow(banker) && score(player) === 4 && score(banker) === 4;
}
// Draw order used by the client: P1 B1 P2 B2, then all further player cards, then all further banker cards.
function matchesPacket(packet, player, banker) {
  if (!Array.isArray(player) || !Array.isArray(banker)) return false;
  if (player.length < 2 || player.length > 4 || banker.length < 2 || banker.length > 4) return false;
  const seq = [player[0], banker[0], player[1], banker[1], ...player.slice(2), ...banker.slice(2)];
  return seq.every((c, i) => c && packet[i] && c.color === packet[i].color && c.rank === packet[i].rank && c.points === packet[i].points);
}


// ---- shared state helpers (KV) ----
const METER_KEY = 'progressive_meter_v1', METER_SEED = 5000, BET_ADD = 0.60, VISITS_KEY = 'site_visit_count_v1';
async function getMeter(kv) { const v = Number(await kv.get(METER_KEY)); return Number.isFinite(v) && v >= METER_SEED ? Number(v.toFixed(2)) : METER_SEED; }
async function setMeter(kv, v) { await kv.put(METER_KEY, Number(v).toFixed(2)); }
// Idempotent per hand: first call pays out the current meter and resets it; repeats return the same amount.
async function registerHit(kv, hid) {
  const prev = await kv.get('hit:' + hid);
  if (prev !== null) return Number(prev);
  const amt = await getMeter(kv);
  await kv.put('hit:' + hid, String(amt), { expirationTtl: 60 * 60 * 24 * 90 });
  await setMeter(kv, METER_SEED);
  return amt;
}
async function sha16(bytes, label) {
  const d = await crypto.subtle.digest('SHA-256', new Uint8Array([...bytes, ...enc.encode(label)]));
  return new Uint8Array(d).slice(0, 16);
}
// Validates a signed ticket + the hand the client claims it was shown. Returns { error } or { t, player, banker }.
async function verifyJackpot(env, body) {
  const t = await readTicket(env, body.ticket);
  if (!t) return { error: 'bad ticket' };
  if (Date.now() - t.iat > TICKET_TTL_MS) return { error: 'expired' };
  if (!t.prog) return { error: 'no progressive bet' };
  const { player, banker } = body.hand || {};
  if (!matchesPacket(t.packet, player, banker)) return { error: 'hand mismatch' };
  if (!isPotOfGold(player, banker)) return { error: 'not a jackpot' };
  return { t, player, banker };
}

// =====================================================================================
// MULTIPLAYER TABLES (new): play-money live tables, 6 seats, 15s betting window.
// Served over WebSocket at /mp by the TableHub Durable Object below. Independent of the
// dealer / progressive / leaderboard code above: it never touches KV or any prize logic.
// Optional variable ALLOWED_ORIGINS (comma separated) restricts which sites may connect.
// =====================================================================================
const MP_MAX_SEATS = 6;
const MP_BET_MS = 15000;            // betting window
const MP_ROUND_TIMEOUT_MS = 45000;  // max wait for clients to finish their animation
const MP_POST_ROUND_MS = 9000;      // time to look at results before the next window

function mpRandInt(n) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % n;
  }
}

// ---------------------------------------------------------------------------
// Shoe — mirrors buildAndShuffleShoe() in the game
// ---------------------------------------------------------------------------
function mpBuildShoe() {
  const deck = [];
  COLORS.forEach(function (color) {
    for (let i = 0; i < 6; i++) deck.push({ color: color, rank: 'A', points: 1 });
    ['K', 'Q', 'J'].forEach(function (rank) {
      for (let i = 0; i < 2; i++) deck.push({ color: color, rank: rank, points: 0 });
    });
  });
  const shoe = [];
  for (let d = 0; d < 8; d++) deck.forEach(function (c) { shoe.push({ color: c.color, rank: c.rank, points: c.points }); });
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = mpRandInt(i + 1);
    const t = shoe[i]; shoe[i] = shoe[j]; shoe[j] = t;
  }
  const indicator = shoe.pop();
  const burn = indicator.points === 1 ? 1 : 10;
  for (let b = 0; b < burn; b++) shoe.pop();
  return shoe;
}
const mpPlayableLeft = function (shoe) { return Math.max(0, shoe.length - 48); };

/** One round's cards, in the exact order the game's dealRound() consumes them. */
function mpDealPacket(table) {
  const draw = function () {
    if (mpPlayableLeft(table.shoe) <= 0) { table.shoe = mpBuildShoe(); table.shoeNo++; table.road = []; }   // new shoe: the bead road starts fresh
    return table.shoe.pop();
  };
  const colorsOf = function (cards) { return new Set(cards.map(function (c) { return c.color; })).size; };
  const p1 = draw(), b1 = draw(), p2 = draw(), b2 = draw();
  const packet = [p1, b1, p2, b2];
  const p = [p1, p2];
  if (p1.color !== p2.color) {
    const p3 = draw(); p.push(p3); packet.push(p3);
    if (colorsOf(p) === 3) packet.push(draw());
  }
  const b = [b1, b2];
  if (b1.color !== b2.color) {
    const b3 = draw(); b.push(b3); packet.push(b3);
    if (colorsOf(b) === 3) packet.push(draw());
  }
  return packet;
}

// ---------------------------------------------------------------------------
// Tables. Everyone connected to a table is a "member"; members choose a seat (0-5) to play.
// Members without a seat just watch. A table holds at most MP_MAX_SEATS members, so anyone
// who joins can always find a seat.
// ---------------------------------------------------------------------------
function mpCleanName(raw) {
  const s = String(raw || '').replace(/[^a-zA-Z0-9_ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
  return s.length >= 2 ? s : 'Guest_' + (1000 + mpRandInt(9000));
}
function mpCleanMoney(v) {
  v = Number(v);
  return Number.isFinite(v) ? Math.max(0, Math.min(1e9, Math.round(v * 100) / 100)) : 0;
}
const MP_BET_KEYS = ['player', 'banker', 'tie', 'naturalTie', 'brokenRainbow', 'miniRainbow', 'playerRainbow', 'bankerRainbow', 'doubleRainbow'];


// ---- table chat (watchers and seated players) --------------------------------------------
const MP_CHAT_ENABLED = true;        // set false to switch chat off for everyone
const MP_CHAT_MAX_LEN = 120;         // characters per message
const MP_CHAT_GAP_MS = 1200;         // minimum time between one player's messages
const MP_CHAT_KEEP = 30;             // recent messages a newcomer receives
const MP_REACTS = ['👏', '😬', '🌈', '🔥', '😂', '😭', '🍀', '🎉'];
const MP_CHAT_BLOCK = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'rape', 'whore', 'slut', 'dick'];   // add words here
function mpCleanChat(s) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MP_CHAT_MAX_LEN);
  MP_CHAT_BLOCK.forEach(function (w) { s = s.replace(new RegExp(w, 'gi'), function (m) { return '*'.repeat(m.length); }); });
  return s;
}

class MPTable {
  constructor(id, onEmpty, env, state) {
    this.id = id;
    this.onEmpty = onEmpty;
    this.env = env;
    this.state = state;
    this.seats = new Array(MP_MAX_SEATS).fill(null);   // seat index -> member
    this.members = new Set();
    this.shoe = mpBuildShoe();
    this.shoeNo = 1;               // which shoe this is (changes on every reshuffle)
    this.road = [];                // every hand dealt from the current shoe, oldest first: { packet, t }
    this.dealtTo = new Set();      // members who were sent the current hand
    this.phase = 'betting';        // 'betting' | 'dealing' | 'results'
    this.round = 0;
    this.deadline = 0;
    this.timer = null;
    this.waiting = new Set();      // members whose client hasn't reported "done" yet
    this.chatLog = []; this.chatId = 0;
    this.startBetting();
  }
  get full() { return this.members.size >= MP_MAX_SEATS; }

  broadcast(msg) { const s = JSON.stringify(msg); this.members.forEach(function (p) { p.conn.send(s); }); }
  tell(p, msg) { p.conn.send(JSON.stringify(msg)); }
  roster() {
    return this.seats.filter(Boolean).map(function (p) {
      return { seat: p.seat, name: p.name, bet: p.bet, bets: p.bets, balance: p.balance, net: p.net, ready: !!p.ready };
    });
  }
  broadcastRoster() { this.broadcast({ t: 'players', players: this.roster(), n: this.members.size }); }


  chat(p, msg) {
    if (!MP_CHAT_ENABLED) return;
    const now = Date.now();
    if (now - (p.lastChat || 0) < MP_CHAT_GAP_MS) return this.tell(p, { t: 'chatSlow' });
    let text, kind = 'text';
    if (msg.kind === 'react') { if (MP_REACTS.indexOf(String(msg.text)) < 0) return; text = String(msg.text); kind = 'react'; }
    else { text = mpCleanChat(msg.text); if (!text) return; }
    p.lastChat = now;
    const m = { t: 'chat', id: ++this.chatId, seat: p.seat, name: p.name, text: text, kind: kind };
    this.chatLog.push(m); if (this.chatLog.length > MP_CHAT_KEEP) this.chatLog.shift();
    this.broadcast(m);
    logToSheet(this.env, this.state, {
      eventType: 'CHAT_MESSAGE',
      gameMode: 'Multiplayer',
      tableId: 'Table-' + this.id,
      shoeNo: this.shoeNo,
      roundOrHandId: this.round,
      playerId: p.seat >= 0 ? 'seat_' + p.seat : 'watcher',
      username: p.name,
      seatNo: p.seat,
      ipAddress: p.conn ? p.conn.ip : 'unknown',
      chatKind: kind,
      chatMessage: text
    });
  }

  join(conn, name) {
    const p = { conn: conn, seat: -1, name: name, bet: 0, bets: {}, balance: 1000, net: null };
    this.members.add(p);
    conn.player = p; conn.table = this;
    this.tell(p, {
      t: 'welcome', table: this.id, seat: -1, max: MP_MAX_SEATS, phase: this.phase, round: this.round,
      ms: this.deadline ? Math.max(0, this.deadline - Date.now()) : 0, betMs: MP_BET_MS, shoeLeft: mpPlayableLeft(this.shoe), shoe: this.shoeNo,
      road: this.road.slice(),   // the bead road so far, for players who join mid-shoe (excludes a hand still being dealt)
      players: this.roster(), n: this.members.size, chatOn: MP_CHAT_ENABLED, chat: MP_CHAT_ENABLED ? this.chatLog.slice() : []
    });
    this.broadcastRoster();
  }

  sit(p, seat) {
    seat = Number(seat);
    if (!Number.isInteger(seat) || seat < 0 || seat >= MP_MAX_SEATS || this.seats[seat] === p) return;
    // can't take an occupied seat, and can't change seats with chips down or while cards are being dealt
    if (this.seats[seat] || (p.seat >= 0 && (p.bet > 0 || this.phase === 'dealing'))) return this.tell(p, { t: 'sitFail', seat: seat });
    if (p.seat >= 0) this.seats[p.seat] = null;
    this.seats[seat] = p; p.seat = seat;
    this.tell(p, { t: 'seated', seat: seat });
    this.broadcastRoster();
  }

  stand(p) {
    if (p.seat < 0 || p.bet > 0) return;
    this.seats[p.seat] = null; p.seat = -1;
    this.tell(p, { t: 'seated', seat: -1 });
    this.broadcastRoster();
  }

  leave(conn) {
    const p = conn.player;
    if (!p) return;
    this.members.delete(p);
    if (p.seat >= 0) this.seats[p.seat] = null;
    conn.player = null; conn.table = null;
    this.waiting.delete(p);
    if (this.members.size === 0) {
      clearTimeout(this.timer);
      this.onEmpty(this);
      return;
    }
    this.broadcastRoster();
    if (this.phase === 'dealing' && this.waiting.size === 0) this.roundFinished();
    if (this.phase === 'betting') this.checkReady();
  }

  // A round only starts once somebody is ready. The first Ready starts the MP_BET_MS clock; if every seated player is ready
  // the table says so and deals after 2 seconds.
  startBetting() {
    clearTimeout(this.timer);
    this.phase = 'betting';
    this.round++;
    this.deadline = 0; this.allReady = false;
    this.members.forEach(function (p) { p.bet = 0; p.bets = {}; p.ready = false; });
    this.broadcast({ t: 'betting', round: this.round, ms: 0, shoeLeft: mpPlayableLeft(this.shoe), shoe: this.shoeNo, players: this.roster(), n: this.members.size });
  }

  ready(p) {
    if (this.phase !== 'betting' || p.seat < 0 || p.ready || !(p.bet > 0)) return this.tell(p, { t: 'readyFail' });
    p.ready = true;
    if (!this.deadline) {
      this.deadline = Date.now() + MP_BET_MS;
      this.timer = setTimeout(this.closeBets.bind(this), MP_BET_MS);
      this.broadcast({ t: 'countdown', ms: MP_BET_MS, name: p.name, round: this.round });
    }
    this.broadcastRoster();
    this.checkReady();
  }

  checkReady() {
    if (this.phase !== 'betting') return;
    const seated = this.seats.filter(Boolean);
    const ready = seated.filter(function (p) { return p.ready; });
    if (!ready.length) {                       // the last ready player left: back to waiting
      if (this.deadline) { clearTimeout(this.timer); this.deadline = 0; this.allReady = false; this.broadcast({ t: 'countdown', ms: 0, round: this.round }); }
      return;
    }
    if (ready.length === seated.length && !this.allReady) {
      this.allReady = true;
      clearTimeout(this.timer);
      this.deadline = Date.now() + 5000;   // long enough for the 'all ready' notice to cross the table's message line
      this.timer = setTimeout(this.closeBets.bind(this), 5000);
      this.broadcast({ t: 'allReady', ms: 5000, round: this.round });
    }
  }

  closeBets() {
    const bettors = this.seats.filter(function (p) { return p && p.bet > 0; });
    if (bettors.length === 0) return this.startBetting();       // nobody wagered: open a fresh window
    this.phase = 'dealing';
    const packet = mpDealPacket(this);
    this.pendingHand = { packet: packet, eval: mpSplitPacket(packet), t: Date.now() };   // joins the road once the hand has played out
    this.dealtTo = new Set(this.members);
    this.waiting = new Set(this.members);
    this.members.forEach(function (p) { p.net = null; p.settledBets = Object.assign({}, p.bets); p.settledTotalBet = p.bet; p.balanceBefore = p.balance; });
    this.broadcast({
      t: 'deal', round: this.round, packet: packet, shoeLeft: mpPlayableLeft(this.shoe), shoe: this.shoeNo,
      bettors: bettors.map(function (p) { return p.seat; })
    });
    this.timer = setTimeout(this.roundFinished.bind(this), MP_ROUND_TIMEOUT_MS);
  }

  playerDone(p, msg) {
    if (this.phase !== 'dealing' || !this.waiting.has(p)) return;
    this.waiting.delete(p);
    p.balance = mpCleanMoney(msg.balance);
    p.net = Number.isFinite(Number(msg.net)) ? Math.round(Number(msg.net) * 100) / 100 : 0;
    if (p.settledTotalBet > 0 && this.pendingHand) {
      const ev = this.pendingHand.eval;
      logToSheet(this.env, this.state, Object.assign({
        eventType: 'HAND_SETTLED',
        gameMode: 'Multiplayer',
        tableId: 'Table-' + this.id,
        shoeNo: this.shoeNo,
        roundOrHandId: this.round,
        playerId: 'seat_' + p.seat,
        username: p.name,
        seatNo: p.seat,
        ipAddress: p.conn ? p.conn.ip : 'unknown',
        playerCards: ev.playerCards,
        bankerCards: ev.bankerCards,
        playerScore: ev.playerScore,
        bankerScore: ev.bankerScore,
        handOutcome: ev.outcome,
        totalWager: p.settledTotalBet,
        netProfit: p.net,
        balanceBefore: p.balanceBefore,
        balanceAfter: p.balance
      }, buildBetFields(p.settledBets)));
    }
    p.bet = 0; p.bets = {}; p.settledBets = null; p.settledTotalBet = 0;
    this.broadcastRoster();
    if (this.waiting.size === 0) this.roundFinished();
  }

  roundFinished() {
    clearTimeout(this.timer);
    this.waiting.clear();
    if (this.pendingHand) {
      const h = this.pendingHand; this.pendingHand = null;
      this.road.push(h); if (this.road.length > 120) this.road.shift();
      // anyone who sat down while it was being dealt never saw it: send them the bead
      const self = this;
      this.members.forEach(function (p) { if (!self.dealtTo.has(p)) self.tell(p, { t: 'roadAdd', hand: h, shoe: self.shoeNo }); });
      this.dealtTo = new Set();
    }
    this.phase = 'results';
    this.timer = setTimeout(this.startBetting.bind(this), MP_POST_ROUND_MS);
  }

  setBet(p, msg) {
    if (this.phase !== 'betting' || p.seat < 0 || p.ready) return;   // bets are locked once you are ready
    // per-area bets (whitelisted); the total is always computed here, never trusted from the client
    const src = msg.bets && typeof msg.bets === 'object' ? msg.bets : {};
    const bets = {}; let total = 0;
    MP_BET_KEYS.forEach(function (k) { const v = mpCleanMoney(src[k]); if (v > 0) { bets[k] = v; total += v; } });
    p.bets = bets; p.bet = Math.round(total * 100) / 100;
    if (!msg.bets && mpCleanMoney(msg.bet) > 0) p.bet = mpCleanMoney(msg.bet);   // older game versions send only a total
    p.balance = mpCleanMoney(msg.balance);
    this.broadcastRoster();
  }
}

/** Puts a new connection at the first table that has room (a new table when all are full). */
function mpJoinTable(hub, conn, name) {
  let table = hub.tables.find(function (t) { return !t.full; });
  if (!table) {
    table = new MPTable(hub.nextTableId++, function (t) { hub.tables.splice(hub.tables.indexOf(t), 1); }, hub.env, hub.state);
    hub.tables.push(table);
  }
  table.join(conn, name);
}

/** One parsed client message. */
function mpHandleMessage(hub, conn, msg) {
  if (!msg || typeof msg.t !== 'string') return;
  if (msg.t === 'hello') { if (!conn.player) mpJoinTable(hub, conn, mpCleanName(msg.name)); return; }
  const p = conn.player, t = conn.table;
  if (!p) return;
  if (msg.t === 'sit') t.sit(p, msg.seat);
  else if (msg.t === 'stand') t.stand(p);
  else if (msg.t === 'bet') t.setBet(p, msg);
  else if (msg.t === 'ready') t.ready(p);
  else if (msg.t === 'done') t.playerDone(p, msg);
  else if (msg.t === 'chat') t.chat(p, msg);
}

// One WebSocket connection
class MPConn {
  constructor(socket, hub, ip) {
    this.socket = socket; this.hub = hub; this.ip = ip || 'unknown'; this.closed = false;
    this.player = null; this.table = null;
    this.msgBudget = 30; this.lastRefill = Date.now();
    socket.addEventListener('message', (ev) => this.onMessage(ev.data));
    socket.addEventListener('close', () => this.onClose());
    socket.addEventListener('error', () => this.onClose());
  }
  send(str) { if (!this.closed) { try { this.socket.send(str); } catch (e) { this.onClose(); } } }
  onMessage(data) {
    if (typeof data !== 'string' || data.length > 4096) return;
    const now = Date.now();
    this.msgBudget = Math.min(30, this.msgBudget + (now - this.lastRefill) / 100); this.lastRefill = now;
    if (--this.msgBudget < 0) { try { this.socket.close(1008, 'rate limit'); } catch (e) {} return this.onClose(); }
    let msg; try { msg = JSON.parse(data); } catch (e) { return; }
    mpHandleMessage(this.hub, this, msg);
  }
  onClose() {
    if (this.closed) return;
    this.closed = true;
    if (this.table) this.table.leave(this);
  }
}

// Durable Object: holds every table (one instance is plenty for this game)
export class TableHub {
  constructor(state, env) { this.hub = { tables: [], nextTableId: 1, env: env, state: state }; }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      const players = this.hub.tables.reduce(function (n, t) { return n + t.members.size; }, 0);
      return new Response(JSON.stringify({ ok: true, tables: this.hub.tables.length, players: players }), { headers: { 'Content-Type': 'application/json' } });
    }
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.accept();
    const ip = getClientIp(request);
    new MPConn(server, this.hub, ip);
    return new Response(null, { status: 101, webSocket: client });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Cache-Control, Pragma",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "CDN-Cache-Control": "no-store",
      "Cloudflare-CDN-Cache-Control": "no-store",
      "Pragma": "no-cache",
      "Expires": "0"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // ---- Multiplayer tables: WebSocket upgrade handed to the TableHub Durable Object ----
    if (url.pathname === "/mp") {
      if (!env.TABLES) return new Response("multiplayer not configured", { status: 500 });
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket connection", { status: 426 });
      const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
      const origin = request.headers.get("Origin");
      if (allowed.length && origin && allowed.indexOf(origin) === -1) return new Response("Forbidden", { status: 403 });
      return env.TABLES.get(env.TABLES.idFromName("hub")).fetch(request);
    }

    // Global High Score Database Endpoint
    if (url.pathname === "/api/leaderboard") {
      try {
        if (!env.LEADERBOARD_KV) {
          return new Response(
            JSON.stringify({ error: "LEADERBOARD_KV binding missing" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const DB_KEY = "global_high_scores_v1";
        const raw = await env.LEADERBOARD_KV.get(DB_KEY);
        let entries = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(entries)) entries = [];

        if (request.method === "GET") {
          return new Response(JSON.stringify(entries), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }

        if (request.method === "POST") {
          const body = await request.json();
          const playerId = String(body.playerId || "").trim().slice(0, 64);
          const username = String(body.username || "").trim().slice(0, 18);

          if (!playerId || !username) {
            return new Response(
              JSON.stringify({ error: "playerId and username required" }),
              { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }

          const incomingPeak = Number(body.peakBalance) || 1000;
          const incomingCurrent = Number(body.currentBalance) || 1000;
          const incomingNet = Number(body.netProfit) || 0;
          const incomingBest = Number(body.bestHandWin) || 0;
          const incomingHands = Math.max(0, Math.floor(Number(body.handsPlayed) || 0));

          const idx = entries.findIndex(
            (e) => e.id === playerId || e.playerId === playerId
          );

          if (idx >= 0) {
            const prev = entries[idx];
            // Never allow a lower/stale session to overwrite a higher all-time peak or hand count
            entries[idx] = {
              id: playerId,
              playerId: playerId,
              username: username,
              peakBalance: Math.max(Number(prev.peakBalance || 1000), incomingPeak),
              currentBalance: incomingHands >= (prev.handsPlayed || 0) ? incomingCurrent : prev.currentBalance,
              netProfit: incomingHands >= (prev.handsPlayed || 0) ? incomingNet : prev.netProfit,
              bestHandWin: Math.max(Number(prev.bestHandWin || 0), incomingBest),
              handsPlayed: Math.max(Number(prev.handsPlayed || 0), incomingHands),
              updatedAt: Date.now()
            };
          } else {
            entries.push({
              id: playerId,
              playerId: playerId,
              username: username,
              peakBalance: incomingPeak,
              currentBalance: incomingCurrent,
              netProfit: incomingNet,
              bestHandWin: incomingBest,
              handsPlayed: incomingHands,
              updatedAt: Date.now()
            });
          }

          // Keep top 250 players sorted by Peak Bankroll
          entries.sort((a, b) => (b.peakBalance || 0) - (a.peakBalance || 0));
          entries = entries.slice(0, 250);

          await env.LEADERBOARD_KV.put(DB_KEY, JSON.stringify(entries));

          return new Response(JSON.stringify(entries), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || "KV Database Error" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // ---- Diagnostics: open /api/status in a browser. Shows only yes/no flags and public counters, never secrets. ----
    if (url.pathname === "/api/status" && request.method === "GET") {
      const out = {
        kvBound: !!env.LEADERBOARD_KV,
        shoeKeySet: !!env.SHOE_KEY,
        ticketKeySet: !!env.TICKET_KEY,
        discordWebhookSet: !!env.DISCORD_WEBHOOK,
        gsheetWebhookSet: !!env.GSHEET_WEBHOOK_URL,
        dealerReady: !!(env.LEADERBOARD_KV && env.SHOE_KEY && env.TICKET_KEY),
        multiplayerReady: !!env.TABLES,
        routesVersion: 3
      };
      try { out.progressiveMeter = await getMeter(env.LEADERBOARD_KV); } catch (e) { out.kvReadError = String(e.message || e); }
      try { await env.LEADERBOARD_KV.put("status_probe", String(Date.now())); out.kvWriteOk = true; }
      catch (e) { out.kvWriteOk = false; out.kvWriteError = String(e.message || e); }
      return new Response(JSON.stringify(out, null, 2), { status: 200, headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": "inline" } });
    }

    
    // ---- Browser-friendly test endpoint: open /api/log-test on your phone to test the Google Sheet webhook ----
    if (url.pathname === "/api/log-test" && request.method === "GET") {
      const workerInfo = {
        workerName: env.WORKER_NAME || "rainbow-baccarat-worker (add WORKER_NAME var to label each Worker)",
        host: url.host,
        versionMetadata: env.CF_VERSION_METADATA || null,
        envKeysPresent: Object.keys(env || {}).sort()
      };
      if (!env.GSHEET_WEBHOOK_URL) {
        return new Response(JSON.stringify({ ok: false, error: "GSHEET_WEBHOOK_URL secret is not set on this Worker", worker: workerInfo }, null, 2), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": "inline" }
        });
      }
      const result = await postSheetRows(env.GSHEET_WEBHOOK_URL, [{
        eventType: "TEST",
        gameMode: "Diagnostic",
        tableId: "TEST",
        username: "PhoneTest",
        ipAddress: getClientIp(request),
        chatMessage: "Browser test from /api/log-test",
        notesMetadata: "Triggered via /api/log-test on " + url.host
      }]);
      return new Response(JSON.stringify({ ...result, worker: workerInfo }, null, 2), {
        status: result.ok ? 200 : 502, headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": "inline" }
      });
    }

    // ---- Shared visitor counter + progressive meter (new; stored in LEADERBOARD_KV) ----
    if (url.pathname === "/api/visits" || url.pathname === "/api/progressive") {
      const json = (obj, status = 200) =>
        new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const kv = env.LEADERBOARD_KV;
      if (!kv) return json({ error: "LEADERBOARD_KV binding missing" }, 500);
      try {
        if (url.pathname === "/api/visits") {
          let n = Math.max(0, Math.floor(Number(await kv.get(VISITS_KEY)) || 0));
          if (request.method === "POST") { n += 1; await kv.put(VISITS_KEY, String(n)); }
          return json({ visits: Math.max(1, n) });
        }
        // /api/progressive: the meter only grows inside /api/deal and only resets on a verified Pot O' Gold ticket.
        if (request.method === "POST") {
          const body = await request.json().catch(() => ({}));
          if (body && body.action === "hit") {
            if (!env.TICKET_KEY) return json({ error: "dealer not configured" }, 500);
            const v = await verifyJackpot(env, body);
            if (v.error) return json({ error: v.error, progressiveMeter: await getMeter(kv) }, 400);
            await registerHit(kv, v.t.hid);
          }
        }
        return json({ progressiveMeter: await getMeter(kv) });
      } catch (err) {
        return json({ error: err.message || "KV Database Error" }, 500);
      }
    }

    
    // ---- Continuous Database Log endpoint for Single-Player hands & events ----
    if (url.pathname === "/api/log" && request.method === "POST") {
      const json = (obj, status = 200) =>
        new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const body = await request.json().catch(() => null);
      if (!body) return json({ error: "bad json" }, 400);
      const ip = getClientIp(request);
      logToSheet(env, ctx, Object.assign({
        eventType: body.eventType || "HAND_SETTLED",
        gameMode: body.gameMode || "Single-Player",
        tableId: "SP",
        roundOrHandId: body.roundOrHandId || "",
        playerId: String(body.playerId || "").slice(0, 64),
        username: String(body.username || "GuestPlayer").slice(0, 18),
        seatNo: "SP",
        ipAddress: ip,
        playerCards: body.playerCards || "",
        bankerCards: body.bankerCards || "",
        playerScore: body.playerScore,
        bankerScore: body.bankerScore,
        handOutcome: body.handOutcome || "",
        totalWager: body.totalWager || 0,
        netProfit: body.netProfit || 0,
        balanceBefore: body.balanceBefore,
        balanceAfter: body.balanceAfter,
        progressiveMeter: body.progressiveMeter,
        notesMetadata: body.notesMetadata || ""
      }, buildBetFields(body.bets)));
      return json({ ok: true });
    }

    // ---- Server-side dealer + prize claim verification (new) ----
    if ((url.pathname === "/api/deal" || url.pathname === "/api/claim") && request.method === "POST") {
      const json = (obj, status = 200) =>
        new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const kv = env.LEADERBOARD_KV;
      if (!kv || !env.SHOE_KEY || !env.TICKET_KEY) return json({ error: "dealer not configured" }, 500);
      const body = await request.json().catch(() => null);
      if (!body) return json({ error: "bad json" }, 400);

      if (url.pathname === "/api/deal") {
        const prog = !!body.progressive;
        let st = body.token ? await openToken(env, body.token) : null;
        let shoe = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          if (st) {
            // A progressive hand draws from a separate secret shoe, so peeking at a non-progressive deal of the
            // same position reveals nothing about what the progressive deal would have been.
            const seed = unb64(st.seed);
            shoe = buildShoe(prog ? await sha16(seed, "prog") : seed);
            if (st.pos + PACKET <= shoe.length - RESERVE) break;
          }
          st = { seed: b64(crypto.getRandomValues(new Uint8Array(16))), pos: 0 };
        }
        const packet = shoe.slice(st.pos, st.pos + PACKET);
        const hid = hex(crypto.getRandomValues(new Uint8Array(12)));
        const ticket = await signTicket(env, { hid, packet, prog, iat: Date.now() });
        const token = await sealToken(env, { seed: st.seed, pos: st.pos + PACKET });
        let meter = null, meterError = null;
        try {
          meter = await getMeter(kv);
          if (prog) { meter = Number((meter + BET_ADD).toFixed(2)); await setMeter(kv, meter); }
        } catch (e) { meter = null; meterError = String(e.message || e); }
        return json({ packet, token, ticket, meter, meterError });
      }

      const v = await verifyJackpot(env, body);
      if (v.error) return json({ error: v.error }, 400);
      const { t, player, banker } = v;
      const addr = String(body.address || "");
      if (!/^(ltc1[a-z0-9]{20,90}|[LM3][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(addr)) return json({ error: "address" }, 400);
      if (!env.DISCORD_WEBHOOK) return json({ error: "notifier not configured" }, 500);
      if (await kv.get("claim:" + t.hid)) return json({ error: "already claimed" }, 409);
      const amount = await registerHit(kv, t.hid);
      await kv.put("claim:" + t.hid, addr, { expirationTtl: 60 * 60 * 24 * 90 });

      const clean = (s, n) => String(s || "").replace(/[`@*_~|>\\]/g, "").slice(0, n);
      const fmt = (cs) => cs.map((c) => `${c.color} ${c.rank}`).join(", ");
      const content =
        "🏆 **POT O' GOLD LTC CLAIM (server-verified)**\n" +
        `• **Player:** ${clean(body.username, 24)} (\`${clean(body.playerId, 40)}\`)\n` +
        `• **Jackpot:** $${amount.toFixed(2)}\n` +
        `• **LTC Address:** \`${addr}\`\n` +
        `• **Player Hand:** ${fmt(player)}\n• **Banker Hand:** ${fmt(banker)}\n• **Hand ID:** \`${t.hid}\``;
      const r = await fetch(env.DISCORD_WEBHOOK, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, allowed_mentions: { parse: [] } })
      });
      if (!r.ok) { await kv.delete("claim:" + t.hid); return json({ error: "notify failed" }, 502); }
      logToSheet(env, ctx, {
        eventType: "JACKPOT_CLAIM",
        gameMode: "Single-Player",
        tableId: "SP",
        roundOrHandId: t.hid,
        playerId: clean(body.playerId, 64),
        username: clean(body.username, 24),
        seatNo: "SP",
        ipAddress: getClientIp(request),
        playerCards: fmt(player),
        bankerCards: fmt(banker),
        playerScore: score(player),
        bankerScore: score(banker),
        handOutcome: "POT_OF_GOLD",
        betProgressive: 1,
        totalWager: 1,
        netProfit: amount,
        progressiveMeter: amount,
        notesMetadata: "LTC Claim: " + addr
      });
      return json({ ok: true });
    }

    // Serve static assets (index.html, etc.) with no-cache on HTML so updates load immediately
    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (url.pathname === "/" || url.pathname.endsWith(".html")) {
        const freshHeaders = new Headers(assetResponse.headers);
        freshHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate");
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers: freshHeaders
        });
      }
      return assetResponse;
    }

    return new Response("Not Found", { status: 404 });
  }
};