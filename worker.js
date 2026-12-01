// Rainbow Baccarat worker: leaderboard + static assets (unchanged) + dealer, claims, visitor counter, progressive meter (new).
// Secrets: SHOE_KEY, TICKET_KEY, DISCORD_WEBHOOK, BOT_KEY (owner-only test bots at /bots?key=...). Storage: reuses LEADERBOARD_KV.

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
  const dbl = pRnbw && bRnbw;
  const facts = {
    mini: new Set([packet[0].color, packet[1].color, packet[2].color, packet[3].color]).size === 4,
    pRainbow: pRnbw, bRainbow: bRnbw, fourCard: fourCard,
    potOfGold: dbl && pScore === 4 && bScore === 4, doubleOnly: dbl && !(pScore === 4 && bScore === 4), anyDouble: dbl
  };
  return { playerCards: fmt(p), bankerCards: fmt(b), playerScore: pScore, bankerScore: bScore, outcome, facts, used: idx };
}

// ---- payouts (mirror of evaluateRoundOutcome in the game) -> amount returned per bet area ----
const MP_AREA_NAMES = {
  player: 'Player (1:1)', banker: 'Banker (1:1)', tie: 'Tie (2:1)', naturalTie: 'Natural Tie (35:1)',
  brokenRainbow: 'Broken Rainbow (15:1)', miniRainbow: 'Mini Rainbow (8:1)', playerRainbow: 'Player Rainbow (10:1)',
  bankerRainbow: 'Banker Rainbow (10:1)', doubleRainbow: 'Double Rainbow (100:1)', progressive: "Progressive (Pot O' Gold meter)"
};
function mpReturned(key, amt, ev) {
  const f = ev.facts, p = ev.playerScore, b = ev.bankerScore;
  switch (key) {
    case 'player': return f.anyDouble ? 0 : p > b ? amt * 2 : p === b ? amt : 0;
    case 'banker': return f.anyDouble ? 0 : b > p ? amt * 2 : p === b ? amt : 0;
    case 'tie': return p === b ? amt * 3 : 0;
    case 'naturalTie': return f.fourCard && p === b ? amt * 36 : 0;
    case 'brokenRainbow': return f.fourCard ? amt * 16 : 0;
    case 'miniRainbow': return f.mini ? amt * 9 : 0;
    case 'playerRainbow': return f.anyDouble ? amt : f.pRainbow ? amt * 11 : 0;
    case 'bankerRainbow': return f.anyDouble ? amt : f.bRainbow ? amt * 11 : 0;
    case 'doubleRainbow': return f.doubleOnly ? amt * 101 : 0;
    case 'progressive': return f.potOfGold ? (Number(ev.meter) || 0) : 0;
  }
  return 0;
}
// Which bonuses / results a hand produced (counted once per hand, whether or not anyone bet them).
function mpHandHits(ev) {
  const f = ev.facts, p = ev.playerScore, b = ev.bankerScore;
  return {
    playerWin: !f.anyDouble && p > b, bankerWin: !f.anyDouble && b > p, tie: p === b,
    naturalTie: f.fourCard && p === b, brokenRainbow: f.fourCard, miniRainbow: f.mini,
    playerRainbow: !f.anyDouble && f.pRainbow, bankerRainbow: !f.anyDouble && f.bRainbow,
    doubleRainbow: f.doubleOnly, potOfGold: f.potOfGold
  };
}
function mpEmptyStats() {
  const areas = {};
  MP_BET_KEYS.forEach(function (k) { areas[k] = { bets: 0, wins: 0, wagered: 0, returned: 0 }; });
  return { hands: 0, hits: {}, outcomes: {}, areas: areas, players: {}, bettorHands: 0 };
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
function buildShoeOrder(seed /* Uint8Array(16) */) {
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
  return shoe.reverse();   // top card first: [indicator, burn cards..., playable cards...]
}
function buildShoe(seed) { const s = buildShoeFull(seed); return s.cards; }   // index 0 = next card
function buildShoeFull(seed) {
  const full = buildShoeOrder(seed);
  const burn = full[0].points === 1 ? 1 : 10;
  return { full: full, burn: burn, start: 1 + burn, cards: full.slice(1 + burn) };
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
const MP_SHUFFLE_MS = 5000;         // 'shuffling cards' animation shown when a shoe is replaced
const MP_POST_ROUND_MS = 9000;      // longest wait after a hand; betting opens sooner once every player's chip-collection animation has finished

function mpRandInt(n) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % n;
  }
}

// ---------------------------------------------------------------------------
// Shoe — mirrors buildAndShuffleShoe() in the game.
// Each table keeps ONE shoe until it runs out. The whole shuffled order is saved in Durable Object
// storage (survives everyone leaving and the server restarting) and logged to the sheet when created.
// Cards are stored as 2-letter codes: colour initial + rank, e.g. 'RA' = Red A, 'GK' = Green K.
// ---------------------------------------------------------------------------
const MP_CUT = 48;                  // cards left behind the cut card
const MP_COLOR_CODE = { Red: 'R', Blue: 'B', Yellow: 'Y', Green: 'G' };
const MP_CODE_COLOR = { R: 'Red', B: 'Blue', Y: 'Yellow', G: 'Green' };
function mpCardCode(c) { return MP_COLOR_CODE[c.color] + c.rank; }
function mpCodeCard(s) { const rank = s.slice(1); return { color: MP_CODE_COLOR[s[0]], rank: rank, points: rank === 'A' ? 1 : 0 }; }

/** A freshly shuffled shoe record. order[0] is the top card (the indicator), then the burn cards, then play starts at `start`. */
function mpNewShoeRecord(tableId, no, reason) {
  const deck = [];
  COLORS.forEach(function (color) {
    for (let i = 0; i < 6; i++) deck.push({ color: color, rank: 'A', points: 1 });
    ['K', 'Q', 'J'].forEach(function (rank) {
      for (let i = 0; i < 2; i++) deck.push({ color: color, rank: rank, points: 0 });
    });
  });
  const order = [];
  for (let d = 0; d < 8; d++) deck.forEach(function (c) { order.push(mpCardCode(c)); });
  for (let i = order.length - 1; i > 0; i--) {
    const j = mpRandInt(i + 1);
    const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
  }
  const burn = mpCodeCard(order[0]).points === 1 ? 1 : 10;
  return {
    id: 'T' + tableId + '-S' + no + '-' + Date.now().toString(36).toUpperCase(),
    table: tableId, no: no, reason: reason, created: Date.now(),
    order: order, burn: burn, start: 1 + burn, pos: 1 + burn,
    stats: mpEmptyStats(), hands: []
  };
}

/**
 * Plays a whole shoe out in advance. There are no player decisions in Rainbow Baccarat, so the shuffled order
 * alone decides every hand. Rules match live play: hands are dealt while the next card is in front of the cut card;
 * the hand that reaches the cut card is finished from the cards behind it, then the shoe is done.
 * codes: the full shuffled order as 2-letter codes (index 0 = indicator). start: index of the first card in play.
 */
function planShoe(codes, start) {
  const ROLE_P = ['P1', 'P2', 'P3', 'P4'], ROLE_B = ['B1', 'B2', 'B3', 'B4'];
  const hands = [], role = {};
  let pos = start, n = 0;
  const cut = codes.length - MP_CUT;
  while (pos < cut) {
    const packet = codes.slice(pos, pos + PACKET).map(mpCodeCard);
    const ev = mpSplitPacket(packet);
    n++;
    // which card is which: P1 B1 P2 B2, then the player's extra cards, then the banker's
    const pCount = ev.playerCards.split(', ').length, bCount = ev.bankerCards.split(', ').length;
    const labels = ['P1', 'B1', 'P2', 'B2'];
    for (let i = 2; i < pCount; i++) labels.push(ROLE_P[i]);
    for (let i = 2; i < bCount; i++) labels.push(ROLE_B[i]);
    const positions = [];
    for (let i = 0; i < ev.used; i++) { positions.push(pos + i + 1); role[pos + i + 1] = 'Hand ' + n + ' · ' + labels[i]; }
    const hits = mpHandHits(ev);
    hands.push({
      n: n, positions: positions.join(' '), player: ev.playerCards, banker: ev.bankerCards,
      ps: ev.playerScore, bs: ev.bankerScore, outcome: ev.outcome,
      hits: Object.keys(hits).filter(function (k) { return hits[k]; }).join(' ')
    });
    pos += ev.used;
  }
  const outcomes = {}, hitCount = {};
  hands.forEach(function (h) {
    outcomes[h.outcome] = (outcomes[h.outcome] || 0) + 1;
    h.hits.split(' ').filter(String).forEach(function (k) { hitCount[k] = (hitCount[k] || 0) + 1; });
  });
  return { hands: hands, lastPosition: pos, roles: role, outcomes: outcomes, hits: hitCount };
}
// Compares the hands actually dealt with the plan made at the shuffle.
function planCheck(plan, played) {
  const strip = function (s) { return String(s || '').split(' ').map(function (x) { return x.replace(/^[^:]*:/, ''); }).join(' '); };
  let ok = 0; const bad = [];
  (played || []).forEach(function (h, i) {
    const p = plan.hands[i];
    if (p && strip(h.positions) === p.positions && h.player === p.player && h.banker === p.banker) ok++;
    else bad.push(i + 1);
  });
  const total = (played || []).length;
  if (!bad.length && total === plan.hands.length) return 'MATCH: all ' + total + ' hands played exactly as planned at the shuffle';
  if (!bad.length) return 'MATCH so far: ' + total + ' of ' + plan.hands.length + ' planned hands played, all as planned';
  return 'MISMATCH in hands ' + bad.slice(0, 20).join(', ') + ' (' + ok + ' of ' + total + ' matched)';
}
// Fields added to a SHOE_CREATED row: the whole planned shoe.
function planFields(codes, start) {
  const plan = planShoe(codes, start);
  const cardMap = codes.map(function (c, i) {
    const p = i + 1;
    const note = i === 0 ? 'Indicator' : i < start ? 'Burn' : plan.roles[p] || 'Not dealt (behind cut)';
    return p + '|' + c + '|' + note;
  }).join(';');
  return {
    handsPlanned: plan.hands.length, lastPlannedPosition: plan.lastPosition,
    plannedOutcomes: plan.outcomes, plannedHits: plan.hits,
    plannedHands: plan.hands, cardMap: cardMap
  };
}
/** One round's cards, in the exact order the game's dealRound() consumes them. */
function mpDealPacket(table) {
  const draw = function () {
    if (table.shoeRec.pos >= table.shoeRec.order.length) table.newShoe('Shoe ran out (cut card)');   // safety only; normally the shoe is replaced between hands
    table.dealtPositions.push(table.shoeRec.no + ':' + (table.shoeRec.pos + 1));   // 1-based position in the shuffled shoe
    return mpCodeCard(table.shoeRec.order[table.shoeRec.pos++]);
  };
  const colorsOf = function (cards) { return new Set(cards.map(function (c) { return c.color; })).size; };
  table.dealtPositions = [];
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
  constructor(id, onEmpty, hub) {
    this.id = id;
    this.onEmpty = onEmpty;
    this.hub = hub;
    this.env = hub.env;
    this.state = hub.state;
    this.seats = new Array(MP_MAX_SEATS).fill(null);   // seat index -> member
    this.members = new Set();
    this.dealtPositions = [];
    const saved = hub.savedShoes.get(id);
    if (saved && saved.order && saved.order.length - saved.pos - MP_CUT > 0) {
      // Pick up exactly where this table's shoe left off.
      this.shoeRec = saved;
      this.shoeNo = saved.no;
      const road = hub.savedRoads.get(id);
      this.road = road && road.shoeId === saved.id ? road.hands.slice() : [];
      this.logShoe('SHOE_RESUMED', 'Table reopened');
    } else {
      this.shoeRec = saved || null;   // a used-up saved shoe gets its completion report in newShoe()
      this.road = [];
      this.newShoe(saved ? 'Shoe ran out (cut card)' : 'New table');
    }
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

  // ---- persistent shoe ----
  shoeLeft() { return Math.max(0, this.shoeRec.order.length - this.shoeRec.pos - MP_CUT); }
  newShoe(reason) {
    if (this.shoeRec && !this.shoeRec.completed) this.completeShoe();
    const no = this.shoeRec ? this.shoeRec.no + 1 : ((this.hub.savedShoes.get(this.id) || { no: 0 }).no + 1);
    this.shoeRec = mpNewShoeRecord(this.id, no, reason);
    this.shoeNo = no;
    this.road = [];
    this.saveShoe(); this.saveRoad();
    this.logShoe('SHOE_CREATED', reason);
  }
  // Records one dealt hand + every bettor's wagers in the shoe's running stats (called when the cards are dealt).
  recordHand(ev, bettors, positions) {
    const s = this.shoeRec, st = s.stats || (s.stats = mpEmptyStats());
    if (!s.hands) s.hands = [];
    st.hands++;
    st.outcomes[ev.outcome] = (st.outcomes[ev.outcome] || 0) + 1;
    const hits = mpHandHits(ev);
    Object.keys(hits).forEach(function (k) { if (hits[k]) st.hits[k] = (st.hits[k] || 0) + 1; });
    let handWager = 0, handReturned = 0;
    bettors.forEach(function (p) {
      st.bettorHands++;
      st.players[p.name] = (st.players[p.name] || 0) + 1;
      Object.keys(p.bets || {}).forEach(function (k) {
        const amt = Number(p.bets[k]) || 0, a = st.areas[k];
        if (!(amt > 0) || !a) return;
        const ret = mpReturned(k, amt, ev);
        a.bets++; a.wagered += amt; a.returned += ret; if (ret > amt) a.wins++;
        handWager += amt; handReturned += ret;
      });
    });
    s.hands.push({
      n: st.hands, round: this.round, t: Date.now(), positions: positions,
      player: ev.playerCards, banker: ev.bankerCards, ps: ev.playerScore, bs: ev.bankerScore, outcome: ev.outcome,
      hits: Object.keys(hits).filter(function (k) { return hits[k]; }).join(' '),
      bettors: bettors.length, wagered: Math.round(handWager * 100) / 100, returned: Math.round(handReturned * 100) / 100
    });
  }
  completeShoe() {
    const s = this.shoeRec;
    s.completed = Date.now();
    this.saveShoe();
    const st = s.stats || mpEmptyStats();
    const pc = planCheck(planShoe(s.order, s.start), s.hands || []);
    hubEvent(this.hub, 'Table ' + this.id + ': SHOE_COMPLETED shoe #' + s.no + ' after ' + st.hands + ' hands · ' + pc);
    let wagered = 0, returned = 0;
    const areas = MP_BET_KEYS.map(function (k) {
      const a = st.areas[k] || { bets: 0, wins: 0, wagered: 0, returned: 0 };
      wagered += a.wagered; returned += a.returned;
      return {
        area: MP_AREA_NAMES[k] || k, bets: a.bets, wins: a.wins,
        wagered: Math.round(a.wagered * 100) / 100, returned: Math.round(a.returned * 100) / 100,
        playerNet: Math.round((a.returned - a.wagered) * 100) / 100,
        payPct: a.wagered ? Math.round(a.returned / a.wagered * 10000) / 100 : null,
        holdPct: a.wagered ? Math.round((a.wagered - a.returned) / a.wagered * 10000) / 100 : null
      };
    });
    logToSheet(this.env, this.state, {
      eventType: 'SHOE_COMPLETED',
      gameMode: 'Multiplayer',
      tableId: 'Table-' + this.id,
      shoeId: s.id,
      shoeNo: s.no,
      shoeCreatedAt: new Date(s.created).toISOString(),
      shoeCompletedAt: new Date(s.completed).toISOString(),
      handsDealt: st.hands,
      cardsDealt: s.pos - s.start,
      indicatorCard: '1:' + s.order[0],
      burnCards: s.burn,
      firstPlayPosition: s.start + 1,
      cutCardPosition: s.order.length - MP_CUT + 1,
      lastCardPosition: s.pos,
      bettorHands: st.bettorHands,
      uniquePlayers: Object.keys(st.players).length,
      totalWagered: Math.round(wagered * 100) / 100,
      totalReturned: Math.round(returned * 100) / 100,
      playersNet: Math.round((returned - wagered) * 100) / 100,
      payPct: wagered ? Math.round(returned / wagered * 10000) / 100 : null,
      holdPct: wagered ? Math.round((wagered - returned) / wagered * 10000) / 100 : null,
      hits: st.hits, outcomes: st.outcomes, areas: areas, players: st.players,
      handList: s.hands || [],
      planCheck: pc,
      cardOrder: s.order.map(function (c, i) { return (i + 1) + ':' + c; }).join(' ')
    });
  }
  saveShoe() {
    this.hub.savedShoes.set(this.id, this.shoeRec);
    try { this.state.storage.put('shoe:' + this.id, this.shoeRec); } catch (e) { console.error('shoe save failed', e); }
  }
  saveRoad() {
    const r = { shoeId: this.shoeRec.id, hands: this.road.slice() };
    this.hub.savedRoads.set(this.id, r);
    try { this.state.storage.put('road:' + this.id, r); } catch (e) { console.error('road save failed', e); }
  }
  logShoe(eventType, reason) {
    const s = this.shoeRec;
    const row = {
      eventType: eventType,
      gameMode: 'Multiplayer',
      tableId: 'Table-' + this.id,
      shoeId: s.id,
      shoeNo: s.no,
      reason: reason,
      shoeCreatedAt: new Date(s.created).toISOString(),
      totalCards: s.order.length,
      indicatorCard: '1:' + s.order[0],
      burnCards: s.burn,
      firstPlayPosition: s.start + 1,
      cutCardPosition: s.order.length - MP_CUT + 1,
      nextPosition: s.pos + 1,
      cardsLeftToCut: this.shoeLeft()
    };
    if (eventType === 'SHOE_CREATED') {
      row.cardOrder = s.order.map(function (c, i) { return (i + 1) + ':' + c; }).join(' ');
      Object.assign(row, planFields(s.order, s.start));
    }
    hubEvent(this.hub, 'Table ' + this.id + ': ' + eventType + ' shoe #' + s.no + ' (' + reason + ')');
    logToSheet(this.env, this.state, row);
  }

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
      ms: this.deadline ? Math.max(0, this.deadline - Date.now()) : 0, betMs: MP_BET_MS, shoeLeft: this.shoeLeft(), shoe: this.shoeNo,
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
      if (this.pendingHand) { this.road.push(this.pendingHand); if (this.road.length > 120) this.road.shift(); this.pendingHand = null; }
      this.saveShoe(); this.saveRoad();   // the shoe (and its place) waits for the next player
      this.onEmpty(this);
      return;
    }
    this.broadcastRoster();
    if (this.phase === 'dealing' && this.waiting.size === 0) this.roundFinished();
    if (this.phase === 'betting') this.checkReady();
    if (this.phase === 'results') this.checkCleared();
  }

  // A round only starts once somebody is ready. The first Ready starts the MP_BET_MS clock; if every seated player is ready
  // the table says so and deals after 2 seconds.
  startBetting() {
    clearTimeout(this.timer);
    this.phase = 'betting';
    this.round++;
    this.deadline = 0; this.allReady = false;
    this.members.forEach(function (p) { p.bet = 0; p.bets = {}; p.ready = false; });
    this.broadcast({ t: 'betting', round: this.round, ms: 0, shoeLeft: this.shoeLeft(), shoe: this.shoeNo, players: this.roster(), n: this.members.size });
  }

  // A client finished its chip-collection animation. Once everyone who played the hand has, betting opens right away.
  clearDone(p) {
    if (this.phase !== 'dealing' && this.phase !== 'results') return;
    if (!this.cleared) this.cleared = new Set();
    this.cleared.add(p);
    this.checkCleared();
  }
  // After a hand: straight to betting, or first the shuffle animation when the shoe was just replaced.
  openNext() {
    clearTimeout(this.timer);
    if (this.shufflePending) {
      this.shufflePending = false;
      this.phase = 'shuffling';
      this.broadcast({ t: 'shuffle', ms: MP_SHUFFLE_MS, shoe: this.shoeNo, shoeLeft: this.shoeLeft() });
      this.timer = setTimeout(this.startBetting.bind(this), MP_SHUFFLE_MS);
      return;
    }
    this.startBetting();
  }
  checkCleared() {
    if (this.phase !== 'results' || !this.doneSet || this.doneSet.size === 0) return;
    const self = this;
    const left = Array.from(this.doneSet).filter(function (p) { return self.members.has(p) && !self.cleared.has(p); });
    if (left.length === 0) {
      clearTimeout(this.timer);
      this.timer = setTimeout(this.openNext.bind(this), 150);
    }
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
    this.pendingHand = { packet: packet, eval: mpSplitPacket(packet), t: Date.now(), shoeId: this.shoeRec.id, shoeNo: this.shoeNo, positions: this.dealtPositions.join(' ') };
    this.recordHand(this.pendingHand.eval, bettors, this.pendingHand.positions);
    this.saveShoe();   // remember the new place in the shoe (and the stats) right away   // joins the road once the hand has played out
    this.dealtTo = new Set(this.members);
    this.waiting = new Set(this.members);
    this.doneSet = new Set(); this.cleared = new Set();   // who finished the hand / who finished clearing the table
    this.members.forEach(function (p) { p.net = null; p.settledBets = Object.assign({}, p.bets); p.settledTotalBet = p.bet; p.balanceBefore = p.balance; });
    this.broadcast({
      t: 'deal', round: this.round, packet: packet, shoeLeft: this.shoeLeft(), shoe: this.shoeNo,
      bettors: bettors.map(function (p) { return p.seat; })
    });
    this.timer = setTimeout(this.roundFinished.bind(this), MP_ROUND_TIMEOUT_MS);
  }

  playerDone(p, msg) {
    if (this.phase !== 'dealing' || !this.waiting.has(p)) return;
    this.waiting.delete(p);
    if (this.doneSet) this.doneSet.add(p);
    p.balance = mpCleanMoney(msg.balance);
    p.net = Number.isFinite(Number(msg.net)) ? Math.round(Number(msg.net) * 100) / 100 : 0;
    if (p.settledTotalBet > 0 && this.pendingHand) {
      const ev = this.pendingHand.eval;
      logToSheet(this.env, this.state, Object.assign({
        eventType: 'HAND_SETTLED',
        gameMode: 'Multiplayer',
        tableId: 'Table-' + this.id,
        shoeId: this.pendingHand.shoeId,
        shoeNo: this.pendingHand.shoeNo,
        cardPositions: this.pendingHand.positions,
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
      this.saveRoad();
      // anyone who sat down while it was being dealt never saw it: send them the bead
      const self = this;
      this.members.forEach(function (p) { if (!self.dealtTo.has(p)) self.tell(p, { t: 'roadAdd', hand: h, shoe: self.shoeNo }); });
      this.dealtTo = new Set();
    }
    if (this.shoeLeft() <= 0) { this.newShoe('Shoe ran out (cut card)'); this.shufflePending = true; }   // cut card reached: report this shoe, shuffle the next
    this.phase = 'results';
    this.timer = setTimeout(this.openNext.bind(this), MP_POST_ROUND_MS);
    this.checkCleared();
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
    // Reuse the lowest free table number so Table 1 always gets Table 1's saved shoe back.
    let id = 1;
    while (hub.tables.some(function (x) { return x.id === id; })) id++;
    table = new MPTable(id, function (t) { const i = hub.tables.indexOf(t); if (i >= 0) hub.tables.splice(i, 1); }, hub);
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
  else if (msg.t === 'clear') t.clearDone(p);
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


// =====================================================================================
// TEST BOTS (owner only). Up to BOT_MAX server-side bots that sit at the multiplayer tables and
// play every hand until stopped. They use exactly the same messages as the game (hello, sit, bet,
// ready, done, clear), so tables, shoes and sheet logging behave as they do for people.
// Control page: /bots?key=<BOT_KEY>  ·  API: /api/bots (header X-Bot-Key). Without the secret
// BOT_KEY set on the worker, both answer 404.
// Bots show in the sheet as Bot_1..Bot_5 with ipAddress 'bot'.
// =====================================================================================
const BOT_MAX = 5;
const BOT_ALARM_MS = 20000;          // keeps the table server awake while bots play
const BOT_EVENTS_KEEP = 80;

function hubEvent(hub, text) {
  if (!hub.events) hub.events = [];
  hub.events.push({ t: Date.now(), text: text });
  if (hub.events.length > BOT_EVENTS_KEEP) hub.events.shift();
}

class BotConn {
  constructor(hub, n) {
    this.hub = hub; this.n = n; this.name = 'Bot_' + n; this.ip = 'bot'; this.isBot = true;
    this.closed = false; this.quitting = false; this.player = null; this.table = null;
    this.balance = 1000; this.hands = 0; this.net = 0; this.rebuys = 0;
    this.sitPending = false; this.bets = null; this.total = 0;
  }
  // The table talks to us through send(); answer on a later tick, like a real client would.
  send(str) {
    if (this.closed) return;
    let m; try { m = JSON.parse(str); } catch (e) { return; }
    const self = this;
    setTimeout(function () { if (!self.closed) self.onMsg(m); }, 0);
  }
  act(msg) { if (!this.closed) mpHandleMessage(this.hub, this, msg); }
  later(ms, fn) { const self = this; setTimeout(function () { if (!self.closed) fn.call(self); }, ms); }
  start() { this.act({ t: 'hello', name: this.name }); }

  onMsg(m) {
    if (m.t === 'welcome') { hubEvent(this.hub, this.name + ' joined Table ' + m.table); this.trySit(m.players); }
    else if (m.t === 'seated') { this.sitPending = false; if (m.seat >= 0) this.later(300 + mpRandInt(900), this.placeBets); }
    else if (m.t === 'sitFail') { this.sitPending = false; this.later(200, function () { this.trySit(this.table ? this.table.roster() : []); }); }
    else if (m.t === 'betting') { if (this.quitting) return this.close(); this.later(500 + mpRandInt(2000), this.placeBets); }
    else if (m.t === 'deal') this.onDeal(m);
    else if (m.t === 'players') { if (this.player && this.player.seat < 0 && !this.sitPending) this.trySit(m.players); }
  }
  trySit(players) {
    if (!this.player || this.player.seat >= 0 || this.sitPending) return;
    const taken = {}; (players || []).forEach(function (p) { taken[p.seat] = true; });
    const free = []; for (let i = 0; i < MP_MAX_SEATS; i++) if (!taken[i]) free.push(i);
    if (!free.length) return;
    this.sitPending = true;
    this.act({ t: 'sit', seat: free[mpRandInt(free.length)] });
  }
  placeBets() {
    const p = this.player, t = this.table;
    if (!p || !t || p.seat < 0 || p.ready || t.phase !== 'betting' || this.quitting) return;
    if (this.balance < 150) { this.balance = 1000; this.rebuys++; hubEvent(this.hub, this.name + ' rebought ($1,000)'); }
    const pick = function (arr) { return arr[mpRandInt(arr.length)]; };
    const bets = {};
    bets[mpRandInt(2) ? 'player' : 'banker'] = pick([10, 25, 25, 50, 100]);
    if (mpRandInt(100) < 20) bets.tie = pick([5, 10]);
    ['naturalTie', 'brokenRainbow', 'miniRainbow', 'playerRainbow', 'bankerRainbow', 'doubleRainbow'].forEach(function (k) {
      if (mpRandInt(100) < 25) bets[k] = pick([5, 10]);
    });
    let total = 0; Object.keys(bets).forEach(function (k) { total += bets[k]; });
    if (total > this.balance) { this.balance = 1000; this.rebuys++; }
    this.bets = bets; this.total = total;
    this.act({ t: 'bet', bets: bets, balance: Math.round((this.balance - total) * 100) / 100 });
    this.later(150 + mpRandInt(600), function () { this.act({ t: 'ready' }); });
  }
  onDeal(m) {
    const mine = this.player && (m.bettors || []).indexOf(this.player.seat) >= 0 && this.bets;
    let net = 0;
    if (mine) {
      const ev = mpSplitPacket(m.packet);
      let ret = 0, self = this;
      Object.keys(this.bets).forEach(function (k) { ret += mpReturned(k, self.bets[k], ev); });
      net = Math.round((ret - this.total) * 100) / 100;
      this.balance = Math.round((this.balance + net) * 100) / 100;
      this.net = Math.round((this.net + net) * 100) / 100;
      this.hands++;
    }
    this.bets = null; this.total = 0;
    // a short pause like a client's card animation, then report the result and clear the chips
    this.later(700 + mpRandInt(800), function () {
      this.act({ t: 'done', balance: this.balance, net: net });
      this.later(200 + mpRandInt(300), function () {
        this.act({ t: 'clear' });
        if (this.quitting) this.later(100, this.close);
      });
    });
  }
  // Stop: leave now unless a hand is being dealt, in which case finish it first.
  quit() {
    this.quitting = true;
    const ph = this.table ? this.table.phase : 'none';
    if (ph !== 'dealing') this.close();
  }
  close() {
    if (this.closed) return;
    const tid = this.table ? this.table.id : '-';
    this.closed = true;
    if (this.table) this.table.leave(this);
    const i = this.hub.bots.indexOf(this); if (i >= 0) this.hub.bots.splice(i, 1);
    hubEvent(this.hub, this.name + ' left Table ' + tid);
  }
}

function botSetCount(hub, n) {
  n = Math.max(0, Math.min(BOT_MAX, Math.floor(Number(n) || 0)));
  if (!hub.bots) hub.bots = [];
  hub.botTarget = n;
  try { hub.state.storage.put('bots:target', n); } catch (e) {}
  const live = hub.bots.filter(function (b) { return !b.quitting; });
  if (live.length < n) {
    const used = {}; hub.bots.forEach(function (b) { used[b.n] = true; });
    for (let i = live.length; i < n; i++) {
      let k = 1; while (used[k]) k++; used[k] = true;
      const b = new BotConn(hub, k); hub.bots.push(b); b.start();
    }
  } else if (live.length > n) {
    live.sort(function (a, b) { return b.n - a.n; }).slice(0, live.length - n).forEach(function (b) { b.quit(); });
  }
  if (n > 0) { try { hub.state.storage.setAlarm(Date.now() + BOT_ALARM_MS); } catch (e) {} }
  return n;
}

function botStatus(hub) {
  const tables = hub.tables.map(function (t) {
    const s = t.shoeRec, st = s.stats || mpEmptyStats();
    return {
      id: t.id, phase: t.phase, round: t.round, members: t.members.size,
      seated: t.seats.map(function (p) { return p ? p.name : null; }),
      shoeNo: s.no, shoeId: s.id, reason: s.reason, created: s.created,
      indicator: s.order[0], burn: s.burn, nextPosition: s.pos + 1, cutPosition: s.order.length - MP_CUT + 1,
      cardsLeftToCut: t.shoeLeft(), hands: st.hands, hits: st.hits, outcomes: st.outcomes,
      planCheck: planCheck(planShoe(s.order, s.start), s.hands || []),
      recent: (s.hands || []).slice(-8).reverse()
    };
  });
  const bots = (hub.bots || []).map(function (b) {
    return { name: b.name, table: b.table ? b.table.id : null, seat: b.player ? b.player.seat : null, balance: b.balance, net: b.net, hands: b.hands, rebuys: b.rebuys, quitting: b.quitting };
  });
  return { now: Date.now(), target: hub.botTarget || 0, bots: bots, tables: tables, events: (hub.events || []).slice().reverse() };
}

const BOT_PAGE = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Bot Lab · Rainbow Baccarat</title>
<style>
:root{--bg:#06140e;--card:#0d2a1d;--line:#1f4a35;--gold:#e8c766;--txt:#f3eee0;--dim:#9fb3a6;--r:#e5383b;--b:#2f6bea;--y:#f4b400;--g:#22a85a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.4 -apple-system,system-ui,Segoe UI,Roboto,sans-serif;padding:14px;max-width:760px;margin:auto}
h1{font-size:20px;margin:4px 0 2px}h1 span{color:var(--gold)}.sub{color:var(--dim);font-size:13px;margin-bottom:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;margin-bottom:12px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:12px 0;min-width:48px;flex:1;background:#173a2a;color:var(--txt)}
button.on{background:var(--gold);color:#1a1405}button.stop{background:var(--r);color:#fff;flex:2}
.lbl{font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:14px}.kv b{color:var(--dim);font-weight:500}
.chips span{display:inline-block;background:#173a2a;border-radius:999px;padding:2px 9px;margin:2px;font-size:12px}
.ok{color:#5fd68f}.bad{color:#ff7a7a}
table{width:100%;border-collapse:collapse;font-size:12px}td,th{padding:4px 3px;border-top:1px solid var(--line);text-align:left;vertical-align:top}th{color:var(--dim);font-weight:500}
.c{display:inline-block;width:22px;text-align:center;border-radius:4px;font-weight:700;font-size:11px;margin:1px;color:#fff}
.cR{background:var(--r)}.cB{background:var(--b)}.cY{background:var(--y);color:#222}.cG{background:var(--g)}
.ev{font-size:12px;color:var(--dim);max-height:220px;overflow:auto}.ev div{padding:2px 0;border-top:1px solid var(--line)}
.err{color:#ff7a7a;font-weight:700}
</style></head><body>
<h1>Bot Lab <span>· Rainbow Baccarat</span></h1>
<div class="sub">Bots play the live multiplayer tables until you stop them. Private: needs your key.</div>
<div class="card"><div class="lbl">Bots at the tables</div>
<div class="row" id="btns"></div>
<div class="row" style="margin-top:8px"><button class="stop" onclick="setN(0)">STOP ALL BOTS</button></div>
<div id="msg" class="sub" style="margin:8px 0 0"></div></div>
<div id="tables"></div>
<div class="card"><div class="lbl">Bots</div><div id="bots" class="sub" style="margin:0">—</div></div>
<div class="card"><div class="lbl">Events</div><div id="events" class="ev"></div></div>
<script>
const KEY = new URLSearchParams(location.search).get('key') || '';
history.replaceState(null, '', location.pathname + '?key=' + encodeURIComponent(KEY));
let target = 0;
function el(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function cards(str){return String(str||'').split(', ').filter(Boolean).map(function(c){const p=c.split(' ');const k=p[0][0];return '<span class="c c'+k+'">'+esc(p[1]||'')+'</span>'}).join('')}
function money(n){return (n<0?'-$':'$')+Math.abs(n).toLocaleString(undefined,{maximumFractionDigits:2})}
function drawBtns(){let h='';for(let i=1;i<=5;i++)h+='<button class="'+(i===target?'on':'')+'" onclick="setN('+i+')">'+i+'</button>';el('btns').innerHTML=h}
async function api(body){
  const r = await fetch('/api/bots',{method:body?'POST':'GET',headers:{'X-Bot-Key':KEY,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(!r.ok) throw new Error(r.status===404?'Wrong key (or BOT_KEY not set on the worker)':'HTTP '+r.status);
  return r.json();
}
async function setN(n){ el('msg').textContent='Setting '+n+' bot'+(n===1?'':'s')+'…'; try{ render(await api({action:'set',count:n})); el('msg').textContent=n?n+' bot'+(n===1?'':'s')+' playing. They keep going until you stop them.':'Bots stopping (any bot in a hand finishes it first).'; }catch(e){ el('msg').innerHTML='<span class="err">'+esc(e.message)+'</span>'; } }
function render(s){
  target=s.target; drawBtns();
  el('tables').innerHTML = s.tables.length ? s.tables.map(function(t){
    const hits=Object.keys(t.hits||{}).map(k=>'<span>'+esc(k)+' '+t.hits[k]+'</span>').join('')||'<span>none yet</span>';
    const okc=/^MATCH/.test(t.planCheck)?'ok':'bad';
    const rows=(t.recent||[]).map(h=>'<tr><td>'+h.n+'</td><td>'+cards(h.player)+'<br>'+cards(h.banker)+'</td><td>'+h.ps+'–'+h.bs+'<br>'+esc(h.outcome)+'</td><td>'+esc(h.hits)+'<br><span style="color:#9fb3a6">'+esc(h.positions)+'</span></td></tr>').join('');
    return '<div class="card"><div class="lbl">Table '+t.id+' · '+esc(t.phase)+' · round '+t.round+'</div>'+
      '<div class="kv"><b>Shoe</b><span>#'+t.shoeNo+' · '+esc(t.shoeId)+'</span><b>Started because</b><span>'+esc(t.reason)+'</span>'+
      '<b>Indicator / burn</b><span>'+esc(t.indicator)+' · '+t.burn+' burned</span><b>Next card</b><span>position '+t.nextPosition+' of 384 · '+t.cardsLeftToCut+' left before cut ('+t.cutPosition+')</span>'+
      '<b>Hands this shoe</b><span>'+t.hands+'</span><b>Plan check</b><span class="'+okc+'">'+esc(t.planCheck)+'</span>'+
      '<b>Seats</b><span>'+t.seated.map((n,i)=>n?(i+':'+esc(n)):null).filter(Boolean).join(' · ')+' ('+t.members+' connected)</span></div>'+
      '<div class="chips" style="margin:8px 0">'+hits+'</div>'+
      (rows?'<table><tr><th>#</th><th>Player / Banker</th><th>Score</th><th>Hits · positions</th></tr>'+rows+'</table>':'')+'</div>';
  }).join('') : '<div class="card sub" style="margin-bottom:12px">No tables open right now.</div>';
  el('bots').innerHTML = s.bots.length ? s.bots.map(b=>esc(b.name)+' · T'+(b.table||'-')+' seat '+(b.seat==null||b.seat<0?'-':b.seat)+' · '+b.hands+' hands · '+money(b.balance)+' (net '+money(b.net)+(b.rebuys?', '+b.rebuys+' rebuys':'')+')'+(b.quitting?' · leaving':'')).join('<br>') : 'No bots running.';
  el('events').innerHTML = s.events.map(e=>'<div>'+new Date(e.t).toLocaleTimeString()+' · '+esc(e.text)+'</div>').join('') || '<div>Nothing yet.</div>';
}
async function poll(){ try{ render(await api()); }catch(e){ el('msg').innerHTML='<span class="err">'+esc(e.message)+'</span>'; } setTimeout(poll, 3000); }
drawBtns(); poll();
</script></body></html>`;

async function botKeyOk(env, given) {
  const want = String(env.BOT_KEY || '');
  given = String(given || '');
  if (!want || given.length !== want.length) return false;
  const a = enc.encode(given), b = enc.encode(want);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a, b);
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0;
}

// Durable Object: holds every table (one instance is plenty for this game)
export class TableHub {
  constructor(state, env) {
    this.hub = { tables: [], env: env, state: state, savedShoes: new Map(), savedRoads: new Map(), bots: [], events: [], botTarget: 0 };
    const hub = this.hub;
    state.blockConcurrencyWhile(async function () {
      const shoes = await state.storage.list({ prefix: 'shoe:' });
      shoes.forEach(function (v, k) { hub.savedShoes.set(Number(k.slice(5)), v); });
      const roads = await state.storage.list({ prefix: 'road:' });
      roads.forEach(function (v, k) { hub.savedRoads.set(Number(k.slice(5)), v); });
      // test bots that were running before a restart come back on their own
      hub.botTarget = Number(await state.storage.get('bots:target')) || 0;
      if (hub.botTarget > 0) setTimeout(function () { botSetCount(hub, hub.botTarget); }, 50);
    });
    // Single-player shoe pool (used by the 'sp-shoes' instance of this object).
    this.spShoes = new Map(); this.spCount = 0;
    const self = this;
    state.blockConcurrencyWhile(async function () {
      const sp = await state.storage.list({ prefix: 'sp:' });
      sp.forEach(function (v, k) { self.spShoes.set(k.slice(3), v); });
      self.spCount = Number(await state.storage.get('spcount')) || 0;
    });
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/deal' && request.method === 'POST') return this.spDeal(request);
    if (url.pathname === '/api/deal/release' && request.method === 'POST') return this.spRelease(request);
    if (url.pathname === '/api/bots') {   // the worker only forwards this after checking BOT_KEY
      if (request.method === 'POST') {
        const body = await request.json().catch(function () { return {}; });
        if (body && body.action === 'set') botSetCount(this.hub, body.count);
      }
      return new Response(JSON.stringify(botStatus(this.hub)), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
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

  // Wakes the table server while bots play; brings them back if it restarted.
  async alarm() {
    const hub = this.hub;
    if (!(hub.botTarget > 0)) return;
    const live = (hub.bots || []).filter(function (b) { return !b.quitting; }).length;
    if (live < hub.botTarget) botSetCount(hub, hub.botTarget);
    else await hub.state.storage.setAlarm(Date.now() + BOT_ALARM_MS);
  }

  // ---------------------------------------------------------------------------------
  // SINGLE-PLAYER SHOE POOL
  //  - each single-player gets their own shoe; nobody shares a shoe at the same time
  //  - when a player leaves (page closed, or SP_LEASE_MS with no hand) the shoe and its place
  //    are saved and it joins a queue; the next single-player to load gets the oldest queued shoe
  //  - a brand-new shoe is shuffled only when every unfinished shoe is in use
  //  - a shoe leaves the pool only when it reaches the cut card (then its report is logged)
  // ---------------------------------------------------------------------------------
  spJson(obj, status) {
    return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  }
  spSave(s) { this.spShoes.set(s.sid, s); this.hub.state.storage.put('sp:' + s.sid, s); }
  spEvent(eventType, s, reason) {
    const main = buildShoeFull(unb64(s.seed));
    const queued = Array.from(this.spShoes.values()).filter(function (x) { return x.status === 'queue'; }).length;
    logToSheet(this.hub.env, this.hub.state, {
      eventType: eventType, gameMode: 'Single-Player', tableId: 'SP', shoeId: s.sid, reason: reason,
      playerId: s.playerId || '', username: s.username || '',
      handsDealt: (s.stats && s.stats.hands) || 0, nextPosition: main.start + s.pos + 1,
      cardsLeftToCut: Math.max(0, main.cards.length - RESERVE - s.pos), shoesInQueue: queued
    });
  }
  // Same rule as the tables: keep dealing while the next card is in front of the cut card.
  spRoom(s) {
    if (!s.cardsLen) s.cardsLen = buildShoeFull(unb64(s.seed)).cards.length;
    return s.pos < s.cardsLen - RESERVE;
  }
  async spNewShoe(who) {
    this.spCount++;
    this.hub.state.storage.put('spcount', this.spCount);
    const seedB64 = b64(crypto.getRandomValues(new Uint8Array(16)));
    const s = {
      sid: 'SP-' + String(this.spCount).padStart(5, '0'), seed: seedB64, pos: 0, created: Date.now(),
      playerId: who.playerId, username: who.username, status: 'play'
    };
    spStats(s);
    this.spSave(s);
    logToSheet(this.hub.env, this.hub.state, await spShoeRow('SHOE_CREATED', s, {
      reason: 'All shoes in use: new shoe', nextPosition: buildShoeFull(unb64(seedB64)).start + 1
    }));
    return s;
  }
  // Shoes whose player went quiet go back in the queue.
  spExpire(now) {
    const self = this;
    this.spShoes.forEach(function (s) {
      if (s.status === 'play' && s.leaseUntil < now) {
        s.status = 'queue'; s.queuedAt = s.leaseUntil; self.spSave(s);
        self.spEvent('SHOE_QUEUED', s, 'Player inactive ' + Math.round(SP_LEASE_MS / 60000) + ' min');
      }
    });
  }
  async spDeal(request) {
    const env = this.hub.env, kv = env.LEADERBOARD_KV;
    if (!kv || !env.TICKET_KEY) return this.spJson({ error: 'dealer not configured' }, 500);
    const body = await request.json().catch(function () { return null; });
    if (!body) return this.spJson({ error: 'bad json' }, 400);
    const prog = !!body.progressive;
    const who = { playerId: String(body.playerId || '').slice(0, 64), username: String(body.username || 'GuestPlayer').replace(/[^a-zA-Z0-9_ ]/g, '').slice(0, 18) || 'GuestPlayer' };
    const now = Date.now();

    // 1. This player's own shoe, if they still hold it (or it is queued and nobody has taken it yet).
    let s = null;
    const tok = String(body.token || ''), dot = tok.lastIndexOf('.');
    if (dot > 0) {
      const c = this.spShoes.get(tok.slice(0, dot));
      if (c && c.lease && c.lease === tok.slice(dot + 1)) {
        if (c.status === 'queue') this.spEvent('SHOE_RESUMED', c, 'Same player came back');
        s = c;
      }
    }
    // 2. Otherwise: the oldest queued shoe, or a new one if every shoe is in play.
    let newShoe = null, created = false;
    for (let guard = 0; guard < 50; guard++) {
      if (!s) {
        this.spExpire(now);
        const queued = Array.from(this.spShoes.values()).filter(function (x) { return x.status === 'queue'; })
          .sort(function (a, b) { return (a.queuedAt || 0) - (b.queuedAt || 0); });
        if (queued.length) {
          s = queued[0];
          s.playerId = who.playerId; s.username = who.username;
          this.spEvent('SHOE_RESUMED', s, 'Served from queue to next player');
        } else {
          s = await this.spNewShoe(who); created = true;
        }
        newShoe = s.sid;
      }
      if (this.spRoom(s)) break;
      await this.spFinish(s);       // an old shoe with no room left: report it and pick again
      s = null;
    }
    // Every hand gets a fresh lease so an old copy of the page can't keep dealing from this shoe.
    s.status = 'play';
    s.lease = hex(crypto.getRandomValues(new Uint8Array(12)));
    s.leaseUntil = now + SP_LEASE_MS;
    s.playerId = who.playerId || s.playerId; s.username = who.username || s.username;

    const seed = unb64(s.seed);
    const shoe = buildShoeFull(seed);   // every hand, Progressive or not, comes off the one logged order
    const packet = shoe.cards.slice(s.pos, s.pos + PACKET);
    const ev = mpSplitPacket(packet);
    const positions = [];
    for (let i = 0; i < ev.used; i++) positions.push(shoe.start + s.pos + i + 1);
    s.pos += ev.used;                                // only the cards the hand used leave the shoe
    this.spSave(s);                                  // saved before any other request can run

    const hid = hex(crypto.getRandomValues(new Uint8Array(12)));
    const ticket = await signTicket(env, { hid, packet, prog, iat: Date.now() });
    let meter = null, meterError = null;
    try {
      meter = await getMeter(kv);
      if (prog) { meter = Number((meter + BET_ADD).toFixed(2)); await setMeter(kv, meter); }
    } catch (e) { meter = null; meterError = String(e.message || e); }
    ev.meter = meter;
    const bets = spCleanBets(body.bets);
    if (prog && !bets.progressive) bets.progressive = 1;
    spRecordHand(s, ev, bets, positions.join(' '), s.username || 'GuestPlayer');
    this.spSave(s);

    const main = buildShoeFull(seed);
    const out = {
      packet: packet, ticket: ticket, meter: meter, meterError: meterError,
      token: s.sid + '.' + s.lease, shoeId: s.sid,
      shoeLeft: Math.max(0, main.cards.length - RESERVE - s.pos),
      newShoe: newShoe ? { id: s.sid, indicator: main.full[0].color + ' ' + main.full[0].rank, burn: main.burn, resumedAt: main.start + s.pos - ev.used + 1, created: created } : null
    };
    if (!this.spRoom(s)) await this.spFinish(s);   // cut card reached: report now; the next hand gets another shoe
    return this.spJson(out);
  }
  async spFinish(s) {
    this.spShoes.delete(s.sid);
    this.hub.state.storage.delete('sp:' + s.sid);
    logToSheet(this.hub.env, this.hub.state, await spCompletedRow(s));
  }
  async spRelease(request) {
    let body = null;
    try { body = JSON.parse(await request.text()); } catch (e) { body = null; }
    const tok = String((body && body.token) || ''), dot = tok.lastIndexOf('.');
    const s = dot > 0 ? this.spShoes.get(tok.slice(0, dot)) : null;
    if (s && s.lease === tok.slice(dot + 1) && s.status === 'play') {
      s.status = 'queue'; s.queuedAt = Date.now(); this.spSave(s);
      this.spEvent('SHOE_QUEUED', s, 'Player left the game');
    }
    return this.spJson({ ok: true });
  }
}

// =====================================================================================
// SINGLE-PLAYER SHOE TRACKING. The shoe's stats ride inside the encrypted shoe token, so they
// survive between hands without any storage writes and the player can't read or change them.
// =====================================================================================
const SP_BET_KEYS = MP_BET_KEYS.concat(['progressive']);
const SP_MAX_HANDS = 90;
const SP_LEASE_MS = 10 * 60 * 1000;   // a shoe with no hand for this long goes back in the queue
function spCode(c) { return MP_COLOR_CODE[c.color] + c.rank; }
function spCleanBets(src) {
  const out = {};
  if (!src || typeof src !== 'object') return out;
  SP_BET_KEYS.forEach(function (k) { const v = mpCleanMoney(src[k]); if (v > 0) out[k] = v; });
  return out;
}
async function spShoeId(seedB64) { return 'SP-' + hex(await sha16(unb64(seedB64), 'shoe-id')).slice(0, 10).toUpperCase(); }
function spStats(st) {
  if (!st.stats) { st.stats = mpEmptyStats(); }
  if (!st.stats.areas.progressive) st.stats.areas.progressive = { bets: 0, wins: 0, wagered: 0, returned: 0 };
  if (!st.hands) st.hands = [];
  return st.stats;
}
function spRecordHand(st, ev, bets, positions, who) {
  const s = spStats(st);
  s.hands++;
  s.outcomes[ev.outcome] = (s.outcomes[ev.outcome] || 0) + 1;
  const hits = mpHandHits(ev);
  Object.keys(hits).forEach(function (k) { if (hits[k]) s.hits[k] = (s.hits[k] || 0) + 1; });
  let w = 0, r = 0;
  Object.keys(bets).forEach(function (k) {
    const a = s.areas[k], amt = bets[k]; if (!a) return;
    const ret = mpReturned(k, amt, ev);
    a.bets++; a.wagered += amt; a.returned += ret; if (ret > amt) a.wins++;
    w += amt; r += ret;
  });
  if (w > 0) { s.bettorHands++; s.players[who] = (s.players[who] || 0) + 1; }
  if (st.hands.length < SP_MAX_HANDS) st.hands.push({
    n: s.hands, round: s.hands, t: Date.now(), positions: positions,
    player: ev.playerCards, banker: ev.bankerCards, ps: ev.playerScore, bs: ev.bankerScore, outcome: ev.outcome,
    hits: Object.keys(hits).filter(function (k) { return hits[k]; }).join(' '),
    bettors: w > 0 ? 1 : 0, wagered: Math.round(w * 100) / 100, returned: Math.round(r * 100) / 100
  });
}
async function spShoeRow(eventType, st, extra) {
  const seed = unb64(st.seed);
  const main = buildShoeFull(seed);
  const codes = main.full.map(spCode);
  const row = Object.assign({
    eventType: eventType, gameMode: 'Single-Player', tableId: 'SP',
    shoeId: st.sid || await spShoeId(st.seed), shoeNo: '',
    playerId: st.playerId || '', username: st.username || '',
    shoeCreatedAt: st.created ? new Date(st.created).toISOString() : '',
    totalCards: main.full.length, indicatorCard: '1:' + spCode(main.full[0]), burnCards: main.burn,
    firstPlayPosition: main.start + 1, cutCardPosition: main.full.length - RESERVE + 1,
    cardOrder: codes.map(function (c, i) { return (i + 1) + ':' + c; }).join(' ')
  }, extra || {});
  if (eventType === 'SHOE_CREATED') Object.assign(row, planFields(codes, main.start));
  if (eventType === 'SHOE_COMPLETED') row.planCheck = planCheck(planShoe(codes, main.start), st.hands || []);
  return row;
}
async function spCompletedRow(st) {
  const s = spStats(st);
  let wagered = 0, returned = 0;
  const areas = SP_BET_KEYS.map(function (k) {
    const a = s.areas[k] || { bets: 0, wins: 0, wagered: 0, returned: 0 };
    wagered += a.wagered; returned += a.returned;
    return {
      area: MP_AREA_NAMES[k] || k, bets: a.bets, wins: a.wins,
      wagered: Math.round(a.wagered * 100) / 100, returned: Math.round(a.returned * 100) / 100,
      playerNet: Math.round((a.returned - a.wagered) * 100) / 100,
      payPct: a.wagered ? Math.round(a.returned / a.wagered * 10000) / 100 : null,
      holdPct: a.wagered ? Math.round((a.wagered - a.returned) / a.wagered * 10000) / 100 : null
    };
  });
  const main = buildShoeFull(unb64(st.seed));
  return spShoeRow('SHOE_COMPLETED', st, {
    shoeCompletedAt: new Date().toISOString(),
    handsDealt: s.hands, cardsDealt: st.pos, lastCardPosition: main.start + st.pos,
    bettorHands: s.bettorHands, uniquePlayers: Object.keys(s.players).length,
    totalWagered: Math.round(wagered * 100) / 100, totalReturned: Math.round(returned * 100) / 100,
    playersNet: Math.round((returned - wagered) * 100) / 100,
    payPct: wagered ? Math.round(returned / wagered * 10000) / 100 : null,
    holdPct: wagered ? Math.round((wagered - returned) / wagered * 10000) / 100 : null,
    hits: s.hits, outcomes: s.outcomes, areas: areas, players: s.players, handList: st.hands
  });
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

    // ---- Owner-only test bots: 404 for everyone without the BOT_KEY secret ----
    if (url.pathname === "/bots" || url.pathname === "/api/bots") {
      const key = url.pathname === "/bots" ? url.searchParams.get("key") : request.headers.get("X-Bot-Key");
      if (!env.TABLES || !(await botKeyOk(env, key))) return new Response("Not Found", { status: 404 });
      if (url.pathname === "/bots") {
        return new Response(BOT_PAGE, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" } });
      }
      return env.TABLES.get(env.TABLES.idFromName("hub")).fetch(request);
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

    // ---- Single-player shoes: dealt from the shared shoe pool (one Durable Object keeps the queue consistent) ----
    if ((url.pathname === "/api/deal" || url.pathname === "/api/deal/release") && request.method === "POST" && env.TABLES) {
      return env.TABLES.get(env.TABLES.idFromName("sp-shoes")).fetch(request);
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
        const who = { playerId: String(body.playerId || "").slice(0, 64), username: String(body.username || "GuestPlayer").replace(/[^a-zA-Z0-9_ ]/g, "").slice(0, 18) };
        let st = body.token ? await openToken(env, body.token) : null;
        let shoe = null, finished = null, fresh = false;
        for (let attempt = 0; attempt < 2; attempt++) {
          if (st) {
            // A progressive hand draws from a separate secret shoe, so peeking at a non-progressive deal of the
            // same position reveals nothing about what the progressive deal would have been.
            const seed = unb64(st.seed);
            shoe = buildShoeFull(seed);
            if (st.pos < shoe.cards.length - RESERVE) break;
            if (attempt === 0) finished = st;            // reached the cut card: report this shoe below
          }
          const seedB64 = b64(crypto.getRandomValues(new Uint8Array(16)));
          st = { seed: seedB64, pos: 0, sid: await spShoeId(seedB64), created: Date.now(), playerId: who.playerId, username: who.username };
          fresh = true;
        }
        if (!st.sid) st.sid = await spShoeId(st.seed);
        if (!st.created) st.created = Date.now();
        st.playerId = who.playerId || st.playerId; st.username = who.username || st.username;

        const packet = shoe.cards.slice(st.pos, st.pos + PACKET);
        const ev = mpSplitPacket(packet);                 // the hand these cards make (same rules as the game)
        const positions = [];
        for (let i = 0; i < ev.used; i++) positions.push(shoe.start + st.pos + i + 1);
        const hid = hex(crypto.getRandomValues(new Uint8Array(12)));
        const ticket = await signTicket(env, { hid, packet, prog, iat: Date.now() });
        let meter = null, meterError = null;
        try {
          meter = await getMeter(kv);
          if (prog) { meter = Number((meter + BET_ADD).toFixed(2)); await setMeter(kv, meter); }
        } catch (e) { meter = null; meterError = String(e.message || e); }

        ev.meter = meter;
        const bets = spCleanBets(body.bets);
        if (prog && !bets.progressive) bets.progressive = 1;
        spRecordHand(st, ev, bets, positions.join(" "), st.username || "GuestPlayer");
        st.pos += ev.used;                                  // only the cards the hand actually used leave the shoe

        if (finished && finished.seed) logToSheet(env, ctx, await spCompletedRow(finished));
        if (fresh) logToSheet(env, ctx, await spShoeRow("SHOE_CREATED", st, { reason: finished ? "Shoe ran out (cut card)" : "New single-player shoe", nextPosition: buildShoeFull(unb64(st.seed)).start + 1 }));

        const token = await sealToken(env, st);
        const main = buildShoeFull(unb64(st.seed));
        const newShoe = fresh ? { id: st.sid, indicator: main.full[0].color + " " + main.full[0].rank, burn: main.burn } : null;
        return json({ packet, token, ticket, meter, meterError, shoeId: st.sid, shoeLeft: Math.max(0, main.cards.length - RESERVE - st.pos), newShoe });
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