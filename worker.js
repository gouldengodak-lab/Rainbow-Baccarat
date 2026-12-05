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
async function getMeterKV(kv) { const v = Number(await kv.get(METER_KEY)); return Number.isFinite(v) && v >= METER_SEED ? Number(v.toFixed(2)) : METER_SEED; }
async function setMeterKV(kv, v) { await kv.put(METER_KEY, Number(v).toFixed(2)); }

// ---- THE jackpot meter. One Pot O' Gold jackpot for single-player and every table. It lives in one Durable Object
// ("meter"), which handles requests one at a time, so two bets at the same moment can never overwrite each other.
// op: 'get' -> { meter } | 'add' { amount } -> { meter } | 'hit' { hid } -> { amount, meter } (pays once per hid, then resets)
async function meterOp(env, op, body) {
  if (env && env.TABLES) {
    const r = await env.TABLES.get(env.TABLES.idFromName('meter')).fetch('https://meter/meter/' + op, { method: 'POST', body: JSON.stringify(body || {}) });
    return r.json();
  }
  const kv = env.LEADERBOARD_KV;               // fallback when the Durable Object isn't bound
  if (!kv) return { meter: METER_SEED, amount: 0 };
  if (op === 'add') { const m = Number(((await getMeterKV(kv)) + (Number(body.amount) || 0)).toFixed(2)); await setMeterKV(kv, m); return { meter: m }; }
  if (op === 'hit') {
    const prev = await kv.get('hit:' + body.hid);
    if (prev !== null) return { amount: Number(prev), meter: await getMeterKV(kv) };
    const amt = await getMeterKV(kv);
    await kv.put('hit:' + body.hid, String(amt), { expirationTtl: 60 * 60 * 24 * 90 });
    await setMeterKV(kv, METER_SEED);
    return { amount: amt, meter: METER_SEED };
  }
  return { meter: await getMeterKV(kv) };
}
async function getMeter(env) { return (await meterOp(env, 'get')).meter; }
async function registerHit(env, hid) { return (await meterOp(env, 'hit', { hid: hid, shares: 1, mode: 'Single-Player' })).amount; }   // a table's hit is registered at the table first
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
const MP_SHOE_HIST_MAX = 100;   // finished shoes kept per table for the Shoe Stats panel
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
const MP_BET_KEYS = ['player', 'banker', 'tie', 'naturalTie', 'brokenRainbow', 'miniRainbow', 'playerRainbow', 'bankerRainbow', 'doubleRainbow', 'progressive'];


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

// ---- THE DEALER'S CHIP TRAY (one per table, kept by the server) ----------------------------------
// 10 tubes, left to right: $1 $5 $25 $100 $500 $100 $25 $5 $5 $1. Chips go in stacks of 20 (lammer after each), 40 a tube.
// A table opens with one stack of 20 in every tube. The tray lives in Durable Object storage, so it carries on through
// players coming and going, the table emptying and the server restarting. Every hand the server settles it:
//   1. losing bets go in (as chips, largest first)    2. winners are paid out (largest first; smaller chips if a value is short;
//      a TABLE FILL first if the tray can't make it)   3. CREDIT when every tube of a value is full; FILL when a value runs out.
// Credits and fills are whole stacks of 20, bringing each value as close to its opening level as possible.
// The same rules run in the game (mpTubeOp in index.html); the server sends the moves so every screen animates the same tray.
const TRAY_D = [1, 5, 25, 100, 500, 100, 25, 5, 5, 1];
const TRAY_DENOMS = [500, 100, 25, 5, 1];
const TRAY_STACK = 20, TRAY_MAX = 40;
const TRAY_OPEN = TRAY_D.map(function () { return TRAY_STACK; });
function trayTubesOf(d) { const out = []; TRAY_D.forEach(function (v, t) { if (v === +d) out.push(t); }); return out; }
function trayCap(d) { return trayTubesOf(d).length * TRAY_MAX; }
function trayStart(d) { return trayTubesOf(d).reduce(function (a, t) { return a + TRAY_OPEN[t]; }, 0); }
function trayTotal(tr, d) { return trayTubesOf(d).reduce(function (a, t) { return a + tr.tubes[t]; }, 0) + ((tr.over || {})[d] || 0); }
function trayValue(tr) { return TRAY_DENOMS.reduce(function (a, d) { return a + d * trayTotal(tr, d); }, 0); }
function trayChips(tr) { const o = {}; TRAY_DENOMS.forEach(function (d) { o[d] = trayTotal(tr, d); }); return o; }
function trayNew() {
  return { tubes: TRAY_OPEN.slice(), over: {}, opened: Date.now(), hands: 0, collected: 0, paid: 0,
    fills: 0, fillStacks: 0, fillValue: 0, credits: 0, creditStacks: 0, creditValue: 0 };
}
// one move: 'a' add a chip, 't' take a chip, 'i' a stack of 20 in, 'o' a stack of 20 out  (same as mpTubeOp in the game)
function trayOp(tubes, over, op, d) {
  const S = TRAY_STACK, M = TRAY_MAX, ts = trayTubesOf(d), part = function (t) { return tubes[t] % S !== 0; };
  const pick = function (list, score) { let best = -1, bs = -Infinity; list.forEach(function (t) { const v = score(t); if (v > bs) { bs = v; best = t; } }); return best; };
  if (op === 'a') {
    const room = ts.filter(function (t) { return tubes[t] < M; });
    if (!room.length) { over[d] = (over[d] || 0) + 1; return; }
    const pr = room.filter(part);
    tubes[pick(pr.length ? pr : room, function (t) { return tubes[t] * 100 - t; })]++;
  } else if (op === 't') {
    if (over[d] > 0) { over[d]--; return; }
    const has = ts.filter(function (t) { return tubes[t] > 0; }); if (!has.length) return;
    const pr = has.filter(part);
    tubes[pick(pr.length ? pr : has, function (t) { return -tubes[t] * 100 + t; })]--;
  } else if (op === 'o') {
    let k = S; const ov = Math.min(over[d] || 0, k); over[d] = (over[d] || 0) - ov; k -= ov;
    while (k > 0) {
      const has = ts.filter(function (t) { return tubes[t] > 0; }); if (!has.length) break;
      const t = pick(has, function (t) { return tubes[t] * 100 - t; }), n = Math.min(k, tubes[t] % S || S, tubes[t]);
      tubes[t] -= n; k -= n;
    }
  } else if (op === 'i') {
    let k = S;
    while (k > 0) {
      const room = ts.filter(function (t) { return tubes[t] < M; }); if (!room.length) { over[d] = (over[d] || 0) + k; break; }
      const fit = room.filter(function (t) { return tubes[t] + k <= M; });
      const t = pick(fit.length ? fit : room, function (t) { return -tubes[t] * 100 - t; }), n = Math.min(k, M - tubes[t]);
      tubes[t] += n; k -= n;
    }
  }
}
function trayChipsOf(amount) { const out = {}; let left = Math.round(amount); TRAY_DENOMS.forEach(function (d) { out[d] = Math.floor(left / d); left -= out[d] * d; }); return out; }
function trayPayChips(tr, amount) {
  const out = {}; let left = Math.round(amount);
  TRAY_DENOMS.forEach(function (d) { const n = Math.min(trayTotal(tr, d), Math.floor(left / d)); out[d] = n; left -= n * d; });
  return left > 0 ? null : out;
}
function trayStacksToward(n, base, sign) {
  let best = 0, gap = Infinity;
  for (let k = 0; k <= 50; k++) { const v = n + sign * 20 * k; if (v < 0) break; const g = Math.abs(v - base); if (g < gap) { gap = g; best = k; } }
  return best;
}
/** Settles one hand. collect / pay: dollars the tray takes in / pays out. Changes tr; returns the plan the game animates. */
function traySettle(tr, collect, pay) {
  const before = { tubes: tr.tubes.slice(), over: Object.assign({}, tr.over) }, steps = [];
  const run = function (kind, ops) { if (!ops.length) return; ops.forEach(function (o) { trayOp(tr.tubes, tr.over, o[0], o[1]); }); steps.push({ k: kind, ops: ops }); };
  const rep = function (n, op, d) { const a = []; for (let i = 0; i < n; i++) a.push([op, d]); return a; };
  const fill = { stacks: 0, value: 0, chips: {} }, credit = { stacks: 0, value: 0, chips: {} };
  let unpaid = 0;
  const noteStacks = function (rec, ops) { ops.forEach(function (o) { rec.stacks++; rec.value += 20 * o[1]; rec.chips[o[1]] = (rec.chips[o[1]] || 0) + 20; }); };
  // 1) losing bets in
  const cc = trayChipsOf(collect); let ops = [];
  TRAY_DENOMS.forEach(function (d) { ops = ops.concat(rep(cc[d], 'a', d)); });
  run('collect', ops);
  // 2) winners out (a fill first if the tray can't make it)
  if (pay > 0) {
    let chips = trayPayChips(tr, pay), fills = 0;
    for (let guard = 0; guard < 20 && !chips; guard++) {
      let f = [];
      TRAY_DENOMS.forEach(function (d) { f = f.concat(rep(trayStacksToward(trayTotal(tr, d), trayStart(d), 1), 'i', d)); });
      if (!f.length) f = [['i', TRAY_DENOMS.find(function (v) { return v <= pay; }) || 1]];
      run('fill', f); noteStacks(fill, f); fills++;
      chips = trayPayChips(tr, pay);
    }
    if (fills) tr.fills++;
    if (chips) { ops = []; TRAY_DENOMS.forEach(function (d) { ops = ops.concat(rep(chips[d], 't', d)); }); run('pay', ops); }
    else unpaid = Math.round(pay);   // the tray could not make the payout even after fills (should never happen; logged)
  }
  // 3) balance: credit a value whose tubes are all full (above its opening level), fill a value that ran out
  const isOver = function (d) { const n = trayTotal(tr, d); return n >= trayCap(d) && n > trayStart(d); };
  if (TRAY_DENOMS.some(isOver)) {
    ops = [];
    TRAY_DENOMS.forEach(function (d) { let k = trayStacksToward(trayTotal(tr, d), trayStart(d), -1); if (isOver(d)) k = Math.max(1, k); ops = ops.concat(rep(k, 'o', d)); });
    run('credit', ops); noteStacks(credit, ops); tr.credits++;
  }
  const out = TRAY_DENOMS.filter(function (d) { return trayTotal(tr, d) <= 0; });
  if (out.length) {
    ops = [];
    out.forEach(function (d) { ops = ops.concat(rep(Math.max(1, trayStacksToward(0, trayStart(d), 1)), 'i', d)); });
    run('fill', ops); noteStacks(fill, ops); tr.fills++;
  }
  tr.hands++; tr.collected += Math.round(collect); tr.paid += Math.round(pay);
  tr.fillStacks += fill.stacks; tr.fillValue += fill.value; tr.creditStacks += credit.stacks; tr.creditValue += credit.value;
  return { before: before, steps: steps, after: { tubes: tr.tubes.slice(), over: Object.assign({}, tr.over) }, fill: fill, credit: credit, unpaid: unpaid };
}
// ---- THE CAGE (the casino's chip bank; one for all tables, kept in the hub's storage) ----------------------------
// Fills and credits are transfers between the cage and a tray. They are never profit or loss:
//   FILL   : cage -X, tray +X       CREDIT : tray -X, cage +X       (house bankroll = cage + every tray: unchanged)
// Opening a table is a fill of its opening bank (one stack in every tube). Only hands change the house bankroll:
//   table win (any hand / any period) = (tray after - tray before) + credits - fills  =  losing bets collected - payouts
//   single-player hands have no tray: what the player loses goes straight into the cage, what they win comes out of it
//   progressive bets: at a table the dealer drops the $1 into the tray (it reaches the cage with the next credit);
//   in single-player (no tray) it goes straight into the cage. A Pot O' Gold is always paid straight out of the cage.
//   house win since the cage opened   = (cage + every tray) - cage start
//                                     = table wins (incl. table progressive wagers) + single-player wins
//                                       + single-player progressive wagers - jackpots paid
// The progressive fund (the meter) is booked here too, by the meter itself: every contribution, every jackpot and how
// many ways it was split. Fund check: meter now = meter when booking began + contributions + reseeds - jackpots paid.
// One cage for every table, every player and both game modes; it lives in the "hub" object's storage, so it carries on
// through players coming and going, page refreshes and server restarts. Single-player sends its moves here (/hub/cage).
// Start figure: the CAGE_START variable if set, else CAGE_START_DEFAULT.
const CAGE_START_DEFAULT = 1000000;
const TRAY_OPEN_VALUE = trayValue({ tubes: TRAY_OPEN, over: {} });
function hubTrayTotal(hub) { let v = 0; hub.savedTrays.forEach(function (tr) { v += trayValue(tr); }); return v; }
const CAGE_NUM = ['opens', 'openValue', 'fills', 'fillValue', 'credits', 'creditValue', 'hands', 'tableWin', 'mismatches', 'carriedTrays',
  'spHands', 'spWin', 'progBets', 'progWagers', 'progIn', 'progOut', 'jackpots', 'jackpotShares', 'fundIn'];
function cageFields(c) { CAGE_NUM.forEach(function (k) { if (!Number.isFinite(c[k])) c[k] = 0; }); return c; }
const cents = function (v) { return Math.round(v * 100) / 100; };
function hubSaveCage(hub) { try { hub.state.storage.put('cage', hub.cage); } catch (e) { console.error('cage save failed', e); } }
/** The cage, created on first use. Trays that already exist are booked as if the cage had been there from the start:
 *  their opening banks and every past fill come out of it, every past credit goes back into it. */
function hubCage(hub) {
  if (hub.cage) return cageFields(hub.cage);
  const start = Number(hub.env && hub.env.CAGE_START) > 0 ? Number(hub.env.CAGE_START) : CAGE_START_DEFAULT;
  const c = cageFields({ start: start, balance: start, created: Date.now(), opens: 0, openValue: 0, fills: 0, fillValue: 0,
    credits: 0, creditValue: 0, hands: 0, tableWin: 0, mismatches: 0, carriedTrays: 0 });
  hub.savedTrays.forEach(function (tr) {
    c.opens++; c.openValue += TRAY_OPEN_VALUE;
    c.fills += tr.fills || 0; c.fillValue += tr.fillValue || 0;
    c.credits += tr.credits || 0; c.creditValue += tr.creditValue || 0;
    c.balance += -TRAY_OPEN_VALUE - (tr.fillValue || 0) + (tr.creditValue || 0);
    c.hands += tr.hands || 0; c.tableWin += (tr.collected || 0) - (tr.paid || 0);
    c.carriedTrays++;
  });
  hub.cage = c; hubSaveCage(hub);
  return c;
}
/** Where the house stands: cage, chips out on tables, bankroll, win since the cage opened, and whether it all ties out. */
function hubHouse(hub) {
  const c = hubCage(hub), trays = hubTrayTotal(hub), bankroll = cents(c.balance + trays), win = cents(bankroll - c.start);
  const expected = cents(c.tableWin + c.spWin + c.progIn - c.progOut);
  return { cageStart: c.start, cageBalance: cents(c.balance), traysTotal: trays, houseBankroll: bankroll, houseWin: win,
    tableWinTotal: cents(c.tableWin), spWinTotal: cents(c.spWin), progInTotal: cents(c.progIn), progOutTotal: cents(c.progOut),
    reconciled: Math.abs(win - expected) < 0.01, drift: cents(win - expected) };
}
/** Moves into / out of the cage that don't go through a tray, and the progressive fund.
 *  b: { sp: true for a single-player hand, spWin: house win on its non-progressive bets,
 *       progIn: a single-player progressive wager (straight into the cage),
 *       progOut: a jackpot (straight out of the cage), shares: how many ways it was split,
 *       fundIn / progBets / progWagers: what the meter took in, meterBefore: the meter before this move } */
function hubCageBook(hub, b) {
  const c = hubCage(hub), sp = Number(b.spWin) || 0, pin = Number(b.progIn) || 0, pout = Math.max(0, Number(b.progOut) || 0);
  if (b.sp) { c.spHands++; c.spWin = cents(c.spWin + sp); }
  if (!Number.isFinite(c.fundStart) && Number.isFinite(Number(b.meterBefore))) c.fundStart = Number(b.meterBefore);   // the meter when booking began
  c.progBets += Number(b.progBets) || 0; c.progWagers = cents(c.progWagers + (Number(b.progWagers) || 0)); c.fundIn = cents(c.fundIn + (Number(b.fundIn) || 0));
  c.progIn = cents(c.progIn + pin); c.progOut = cents(c.progOut + pout);
  if (pout > 0) { c.jackpots++; c.jackpotShares += Math.max(1, Number(b.shares) || 1); }
  c.balance = cents(c.balance + (b.sp ? sp : 0) + pin - pout);
  hubSaveCage(hub);
  return c;
}
/** From anywhere else (the single-player dealer runs in another object): send the move to the one cage. */
function cageBook(env, body) {
  if (!env || !env.TABLES) return Promise.resolve(null);
  try {
    return env.TABLES.get(env.TABLES.idFromName('hub')).fetch('https://hub/hub/cage', { method: 'POST', body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).catch(function (e) { console.error('cage book', e); return null; });
  } catch (e) { console.error('cage book', e); return Promise.resolve(null); }
}

// What the tray takes in and pays out for one hand. The progressive $1 always goes into the tray (the dealer drops it in
// as the round starts, win or lose); a Pot O' Gold is paid from the cage, never the tray.
function trayMoney(bettors, ev) {
  let collect = 0, pay = 0;
  bettors.forEach(function (p) {
    const b = p.settledBets || {};
    Object.keys(b).forEach(function (k) {
      const amt = Number(b[k]) || 0; if (!(amt > 0)) return;
      if (k === 'progressive') { collect += amt; return; }
      const ret = mpReturned(k, amt, ev);
      if (ret < amt) collect += amt - ret; else if (ret > amt) pay += ret - amt;
    });
  });
  return { collect: Math.round(collect), pay: Math.round(pay) };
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
    // the dealer's tray: picks up exactly as it was left (or opens fresh: one stack in every tube)
    hubCage(hub);   // the cage first, so trays that already exist are booked into it before anything moves
    this.tray = hub.savedTrays.get(id) || null;
    if (!this.tray) {
      this.tray = trayNew(); this.saveTray();
      const c = hub.cage; c.opens++; c.openValue += TRAY_OPEN_VALUE; c.balance -= TRAY_OPEN_VALUE; hubSaveCage(hub);
      this.logTray('TRAY_OPENED', { trayOpenValue: TRAY_OPEN_VALUE, cageMove: -TRAY_OPEN_VALUE }, 'New table tray: one stack of 20 in every tube, issued from the cage');
    }
    this.refreshMeter();
    this.startBetting();
  }
  get full() { return this.members.size >= MP_MAX_SEATS; }

  refreshMeter() {
    const self = this;
    if (this.env) getMeter(this.env).then(function (v) { self.meter = v; }).catch(function () {});
  }
  // ---- persistent shoe ----
  shoeLeft() { return Math.max(0, this.shoeRec.order.length - this.shoeRec.pos - MP_CUT); }
  // A finished shoe's hands are kept (compactly: two characters a card) so players can look back at past shoes.
  archiveShoe() {
    if (!this.shoeRec || !this.road || !this.road.length) return;
    const hands = this.road.map(function (h) { return (h.packet || []).map(mpCardCode).join(''); }).filter(Boolean);
    if (!hands.length) return;
    if (!this.hub.shoeHist) this.hub.shoeHist = new Map();
    const list = (this.hub.shoeHist.get(this.id) || []).filter(function (s) { return s.id !== this.shoeRec.id; }, this);
    list.push({ no: this.shoeNo, id: this.shoeRec.id, done: Date.now(), hands: hands });
    while (list.length > MP_SHOE_HIST_MAX) list.shift();
    this.hub.shoeHist.set(this.id, list);
    try { this.state.storage.put('shist:' + this.id, list); } catch (e) { console.error('shoe history save failed', e); }
  }
  newShoe(reason) {
    this.archiveShoe();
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
      planCheck: planCheck(planShoe(s.order, s.start), s.hands || []),
      cardOrder: s.order.map(function (c, i) { return (i + 1) + ':' + c; }).join(' ')
    });
    statsRecord(this.env, { kind: 'shoe', mode: 'MP', table: this.id, shoeId: s.id, hands: st.hands, wagered: wagered, returned: returned, players: Object.keys(st.players).length, created: s.created, completed: s.completed });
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
  saveTray() {
    this.hub.savedTrays.set(this.id, this.tray);
    try { this.state.storage.put('tray:' + this.id, this.tray); } catch (e) { console.error('tray save failed', e); }
  }
  // A row on the sheet for the tray: TRAY_OPENED, TRAY_SETTLED (every hand), TRAY_FILL, TRAY_CREDIT.
  logTray(eventType, extra, note) {
    const tr = this.tray, chips = trayChips(tr);
    logToSheet(this.env, this.state, Object.assign({
      eventType: eventType, gameMode: 'Multiplayer', tableId: 'Table-' + this.id, shoeId: this.shoeRec ? this.shoeRec.id : '', shoeNo: this.shoeNo, roundOrHandId: this.round,
      trayBalance: trayValue(tr), trayChips: TRAY_DENOMS.map(function (d) { return '$' + d + 'x' + chips[d]; }).join(' '),
      trayTubes: tr.tubes.join(' '), trayHands: tr.hands, trayCollectedTotal: tr.collected, trayPaidTotal: tr.paid,
      trayFillsTotal: tr.fills, trayFillStacksTotal: tr.fillStacks, trayFillValueTotal: tr.fillValue,
      trayCreditsTotal: tr.credits, trayCreditStacksTotal: tr.creditStacks, trayCreditValueTotal: tr.creditValue,
      notesMetadata: note || ''
    }, hubHouse(this.hub), extra || {}));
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
      tray: { tubes: this.tray.tubes.slice(), over: Object.assign({}, this.tray.over) },   // the dealer's tray as it stands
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
    this.broadcast({ t: 'betting', round: this.round, ms: 0, shoeLeft: this.shoeLeft(), shoe: this.shoeNo, meter: this.meter, players: this.roster(), n: this.members.size });
    this.refreshMeter();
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
    this.saveShoe();   // remember the new place in the shoe right away
    this.dealtTo = new Set(this.members);
    this.waiting = new Set(this.members);
    this.doneSet = new Set(); this.cleared = new Set();   // who finished the hand / who finished clearing the table
    this.members.forEach(function (p) { p.net = null; p.settledBets = Object.assign({}, p.bets); p.settledTotalBet = p.bet; p.balanceBefore = p.balance; });
    this.finishDeal(bettors, packet, this.round);
  }
  // The shared jackpot: every progressive bet here adds to the same meter as single-player. If the hand is a Pot O' Gold,
  // the jackpot is won (and reset) right now and split evenly between this hand's progressive bettors, each of whom
  // gets a signed ticket to claim their share, exactly like a single-player win.
  async finishDeal(bettors, packet, round) {
    const ev = this.pendingHand.eval, h = this.pendingHand;
    const progs = bettors.filter(function (p) { return p.settledBets && p.settledBets.progressive > 0; });
    let meter = this.meter || METER_SEED, jackpot = 0, hid = null;
    try {
      meter = (await meterOp(this.env, progs.length ? 'add' : 'get', { amount: BET_ADD * progs.length, bets: progs.length,
        wager: progs.reduce(function (a, p) { return a + (Number(p.settledBets.progressive) || 0); }, 0) })).meter;
      if (progs.length && ev.facts.potOfGold) {
        hid = hex(crypto.getRandomValues(new Uint8Array(12)));
        jackpot = (await meterOp(this.env, 'hit', { hid: hid, shares: progs.length, mode: 'Multiplayer', table: this.id })).amount;
      }
    } catch (e) { console.error('meter', e); }
    this.meter = meter;
    if (this.round !== round || this.phase !== 'dealing' || this.pendingHand !== h) return;   // table moved on meanwhile
    const share = progs.length ? 1 / progs.length : 1;
    ev.meter = jackpot ? jackpot * share : meter;              // what one progressive bettor is paid (for the stats)
    this.recordHand(ev, bettors, h.positions);
    this.saveShoe();
    // the dealer's tray: take the losers, pay the winners, then credit / fill as needed
    const money = trayMoney(bettors, ev), before = trayValue(this.tray);
    const plan = traySettle(this.tray, money.collect, money.pay);
    this.saveTray();
    const after = trayValue(this.tray), cage = hubCage(this.hub), cageBefore = cage.balance;
    const tableWin = after - before + plan.credit.value - plan.fill.value;   // fills/credits are transfers, not win/loss
    const expected = money.collect - money.pay, balanced = Math.abs(tableWin - expected) < 0.005 && !plan.unpaid;
    cage.balance += plan.credit.value - plan.fill.value;
    if (plan.fill.stacks) { cage.fills++; cage.fillValue += plan.fill.value; }
    if (plan.credit.stacks) { cage.credits++; cage.creditValue += plan.credit.value; }
    cage.hands++; cage.tableWin += tableWin; if (!balanced) cage.mismatches++;
    hubSaveCage(this.hub);
    if (!balanced) this.logTray('TRAY_MISMATCH', { handOutcome: ev.outcome, tableWin: tableWin, trayCollected: money.collect, trayPaid: money.pay, trayUnpaid: plan.unpaid || 0 },
      'Tray moves do not match bets: table win ' + tableWin + ' vs collected - paid ' + expected + (plan.unpaid ? ' (payout of ' + plan.unpaid + ' could not be made)' : ''));
    const fmtChips = function (c) { return TRAY_DENOMS.filter(function (d) { return c[d]; }).map(function (d) { return '$' + d + 'x' + c[d]; }).join(' '); };
    if (plan.fill.stacks) this.logTray('TRAY_FILL', { trayFillStacks: plan.fill.stacks, trayFillValue: plan.fill.value, trayFillChips: fmtChips(plan.fill.chips), cageMove: -plan.fill.value, cageBefore: cageBefore }, 'Table fill: ' + plan.fill.stacks + ' stack(s) of 20 from the cage');
    if (plan.credit.stacks) this.logTray('TRAY_CREDIT', { trayCreditStacks: plan.credit.stacks, trayCreditValue: plan.credit.value, trayCreditChips: fmtChips(plan.credit.chips), cageMove: plan.credit.value, cageBefore: cageBefore }, 'Tray credit: ' + plan.credit.stacks + ' stack(s) of 20');
    this.logTray('TRAY_SETTLED', {
      handOutcome: ev.outcome, trayBalanceBefore: before, trayCollected: money.collect, trayPaid: money.pay,
      trayFillValue: plan.fill.value, trayCreditValue: plan.credit.value, dealerNet: money.collect - money.pay,
      trayBalanceAfter: after, tableWin: tableWin, cageBefore: cageBefore, cageMove: plan.credit.value - plan.fill.value, balanced: balanced ? 'YES' : 'NO'
    });
    statsRecord(this.env, {
      kind: 'hand', mode: 'MP', table: this.id, outcome: ev.outcome, hits: mpHandHits(ev),
      bettors: bettors.map(function (p) { return statsBettor(p.name, '', p.settledBets, ev); }),
      tray: { table: this.id, value: trayValue(this.tray), chips: trayChips(this.tray), fill: plan.fill, credit: plan.credit, collected: money.collect, paid: money.pay }
    });
    const tickets = new Map();
    if (hid && this.env && this.env.TICKET_KEY) {
      for (const p of progs) {
        tickets.set(p, await signTicket(this.env, { hid: hid, packet: packet, prog: true, iat: Date.now(), share: share, table: this.id, w: hex(crypto.getRandomValues(new Uint8Array(6))) }));
      }
      logToSheet(this.env, this.state, Object.assign({}, hubHouse(this.hub), { eventType: 'JACKPOT_HIT', gameMode: 'Multiplayer', tableId: 'Table-' + this.id, shoeId: h.shoeId, roundOrHandId: round,
        progressiveMeter: jackpot, jackpotShares: progs.length, jackpotShare: Math.round(jackpot * share * 100) / 100, cageMove: -jackpot, notesMetadata: 'Pot O\' Gold at the table: $' + jackpot.toFixed(2) + ' split ' + progs.length + ' way(s): ' + progs.map(function (p) { return p.name; }).join(', ') + ' (paid from the cage)' }));
    }
    if (this.round !== round || this.phase !== 'dealing') return;
    const base = { t: 'deal', round: round, packet: packet, shoeLeft: this.shoeLeft(), shoe: this.shoeNo, meter: jackpot || meter, bettors: bettors.map(function (p) { return p.seat; }),
      tray: { before: plan.before, steps: plan.steps, after: plan.after } };   // the game plays these moves on the tray after the hand
    const self = this;
    this.members.forEach(function (p) {
      const tk = tickets.get(p);
      self.tell(p, tk ? Object.assign({}, base, { ticket: tk, share: share }) : base);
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
    MP_BET_KEYS.forEach(function (k) { let v = mpCleanMoney(src[k]); if (k === 'progressive') v = v > 0 ? 1 : 0; if (v > 0) { bets[k] = v; total += v; } });
    p.bets = bets; p.bet = Math.round(total * 100) / 100;
    if (!msg.bets && mpCleanMoney(msg.bet) > 0) p.bet = mpCleanMoney(msg.bet);   // older game versions send only a total
    p.balance = mpCleanMoney(msg.balance);
    this.broadcastRoster();
  }
}

// ---------------------------------------------------------------------------
// Past-shoe backfill. Every table shoe's full card order is in the sheet's "Shoes" tab (SHOE_CREATED rows), and
// "Shoe Summary" says which shoes finished and how many hands each dealt. There are no player decisions, so replaying
// the order through the drawing rules (planShoe) gives back every hand exactly as it was dealt. The replayed shoes
// go into the same history the Shoe Stats panel reads. Needs 'Shoes' in the Apps Script's EXPORT_TABS.
// ---------------------------------------------------------------------------
async function sheetExportAll(env, tab, limit) {
  const base = env.GSHEET_WEBHOOK_URL + (env.GSHEET_WEBHOOK_URL.indexOf('?') < 0 ? '?' : '&') + 'action=export&key=' + encodeURIComponent(env.STATS_KEY) + '&tab=' + encodeURIComponent(tab);
  const out = []; let headers = null, offset = 0;
  for (let guard = 0; guard < 400; guard++) {
    const page = await fetch(base + '&offset=' + offset + '&limit=' + limit, { redirect: 'follow' }).then(function (r) { return r.json(); });
    if (!page || page.ok === false) throw new Error((page && page.error) || ('could not read the ' + tab + ' tab'));
    if (!headers) headers = page.headers || [];
    const rows = page.rows || [];
    rows.forEach(function (r) { const o = {}; headers.forEach(function (h, i) { o[h] = r[i]; }); out.push(o); });
    offset += rows.length;
    if (!rows.length || offset >= (page.total || 0)) break;
  }
  return out;
}
function shoeReplayHands(cardOrder, firstPlay, handsDealt) {
  const codes = [];
  String(cardOrder || '').split(' ').forEach(function (s) {
    const i = s.indexOf(':'); if (i < 0) return;
    const pos = Number(s.slice(0, i)), code = s.slice(i + 1);
    if (pos > 0 && /^[RBYG][A2-9TJQK]$/.test(code)) codes[pos - 1] = code;
  });
  if (codes.length < 100 || codes.some(function (c) { return !c; })) return null;
  const start = Number(firstPlay) > 1 ? Number(firstPlay) - 1 : 1 + (mpCodeCard(codes[0]).points === 1 ? 1 : 10);
  let hands = planShoe(codes, start).hands.map(function (h) {
    return h.positions.split(' ').map(function (p) { return codes[Number(p) - 1]; }).join('');
  });
  if (handsDealt != null && handsDealt !== '' && Number.isFinite(Number(handsDealt))) hands = hands.slice(0, Number(handsDealt));
  return hands;
}
function shoeCardCode(v) {
  const s = String(v == null ? '' : v).trim();
  if (/^[RBYG][AKQJ]$/i.test(s)) return s.toUpperCase();
  const m = s.match(/(red|blue|yellow|green)\W*(a|ace|k|king|q|queen|j|jack)\b/i) || s.match(/\b(a|ace|k|king|q|queen|j|jack)\W*(?:of\W*)?(red|blue|yellow|green)/i);
  if (!m) return null;
  const col = /^(red|blue|yellow|green)$/i.test(m[1]) ? m[1] : m[2], rk = col === m[1] ? m[2] : m[1];
  return col[0].toUpperCase() + rk[0].toUpperCase();
}
// Reads the EVERY CARD block from each per-shoe tab (needs the small 'ShoeCards' export added to the Apps Script).
async function sheetShoeCards(env) {
  const base = env.GSHEET_WEBHOOK_URL + (env.GSHEET_WEBHOOK_URL.indexOf('?') < 0 ? '?' : '&') + 'action=export&key=' + encodeURIComponent(env.STATS_KEY) + '&tab=ShoeCards';
  const out = []; let offset = 0;
  for (let guard = 0; guard < 100; guard++) {
    const page = await fetch(base + '&offset=' + offset + '&limit=20', { redirect: 'follow' }).then(function (r) { return r.json(); });
    if (!page || page.ok === false) throw new Error((page && page.error) || 'could not read the shoe tabs');
    (page.shoes || []).forEach(function (s) { out.push(s); });
    offset += page.count || 0;
    if (!page.count || offset >= (page.total || 0)) break;
  }
  return out;
}
async function shoeBackfill(hub, force) {
  const env = hub.env, store = hub.state.storage;
  if (hub.backfillRunning) return hub.backfillStatus || { running: true };
  const prev = await store.get('backfill:shoes');
  if (prev && prev.done && !force) return prev;
  if (!env.GSHEET_WEBHOOK_URL || !env.STATS_KEY) return { done: false, error: 'needs GSHEET_WEBHOOK_URL and STATS_KEY (same as EXPORT_KEY in the Apps Script)' };
  hub.backfillRunning = true;
  const status = { done: false, started: Date.now() };
  hub.backfillStatus = status;
  try {
    const summary = await sheetExportAll(env, 'Shoe Summary', 1500);
    const finished = {};
    summary.forEach(function (r) {
      if (!r.shoeId) return;
      if (r.eventType && String(r.eventType) !== 'SHOE_COMPLETED') return;
      finished[String(r.shoeId)] = { hands: r.handsDealt, done: Date.parse(r.shoeCompletedAt) || 0 };
    });
    const tableOf = function (r) { const m = String(r.shoeId || '').match(/^T(\d+)-S\d+-/) || String(r.tableId || '').match(/^Table-(\d+)$/); return m ? Number(m[1]) : null; };
    let shoeRows = [];
    try { shoeRows = await sheetExportAll(env, 'Shoes', 150); } catch (e) { status.shoesTabError = String(e.message || e); }
    status.shoesTabRows = shoeRows.length;
    status.shoesTabColumns = shoeRows.length ? Object.keys(shoeRows[0]).slice(0, 40) : [];
    let created = shoeRows.filter(function (r) { return (!r.eventType || String(r.eventType) === 'SHOE_CREATED') && tableOf(r) != null && r.cardOrder; });
    // the per-shoe tabs (named by shoe ID) each list every card; use them for any shoe the Shoes tab has no card order for
    const haveOrder = new Set(created.map(function (r) { return String(r.shoeId); }));
    let tabs = [];
    try { tabs = await sheetShoeCards(env); } catch (e) { status.shoeTabsError = String(e.message || e); }
    status.shoeTabsRead = tabs.length;
    tabs.forEach(function (s) {
      const id = String(s.id || '');
      if (haveOrder.has(id) || tableOf({ shoeId: id }) == null) return;
      const codes = (s.cards || []).map(shoeCardCode);
      if (!codes.length || codes.some(function (c) { return !c; })) { status.badTabs = (status.badTabs || []).concat(id).slice(0, 10); if (!status.cardSample) status.cardSample = (s.cards || []).slice(0, 3); return; }
      const meta = shoeRows.find(function (r) { return String(r.shoeId) === id; }) || {};
      created.push({ shoeId: id, tableId: 'Table-' + tableOf({ shoeId: id }), shoeNo: s.no || meta.shoeNo || Number((id.match(/-S(\d+)-/) || [])[1]) || 0,
        shoeCreatedAt: s.created || meta.shoeCreatedAt || '', reason: meta.reason || '', firstPlayPosition: s.firstPlay || meta.firstPlayPosition || '',
        cardOrder: codes.map(function (c, i) { return (i + 1) + ':' + c; }).join(' ') });
      haveOrder.add(id);
    });
    // a shoe with no summary row still counts as finished when the next shoe at its table was opened because it hit the cut card
    const byTable = {};
    created.forEach(function (r) { const id = tableOf(r); (byTable[id] = byTable[id] || []).push(r); });
    const live = new Set();
    hub.savedShoes.forEach(function (s) { if (s && s.id) live.add(s.id); });
    hub.tables.forEach(function (t) { if (t.shoeRec) live.add(t.shoeRec.id); });
    let added = 0, skipped = 0, bad = 0;
    for (const id of Object.keys(byTable)) {
      const rows = byTable[id].sort(function (a, b) { return (Date.parse(a.shoeCreatedAt) || 0) - (Date.parse(b.shoeCreatedAt) || 0) || (Number(a.shoeNo) || 0) - (Number(b.shoeNo) || 0); });
      const tid = Number(id);
      const list = (hub.shoeHist.get(tid) || []).slice();
      const have = new Set(list.map(function (s) { return s.id; }));
      rows.forEach(function (r, i) {
        const sid = String(r.shoeId);
        if (have.has(sid) || live.has(sid)) { skipped++; return; }
        let fin = finished[sid];
        const next = rows[i + 1];
        if (!fin && next && /cut/i.test(String(next.reason || ''))) fin = { hands: null, done: Date.parse(next.shoeCreatedAt) || 0 };
        if (!fin) { skipped++; return; }
        const hands = shoeReplayHands(r.cardOrder, r.firstPlayPosition, fin.hands);
        if (!hands) { bad++; return; }
        if (!hands.length) { skipped++; return; }
        list.push({ no: Number(r.shoeNo) || 0, id: sid, done: fin.done || Date.parse(r.shoeCreatedAt) || 0, hands: hands, replayed: true });
        have.add(sid); added++;
      });
      list.sort(function (a, b) { return (a.done || 0) - (b.done || 0); });
      while (list.length > MP_SHOE_HIST_MAX) list.shift();
      hub.shoeHist.set(tid, list);
      await store.put('shist:' + tid, list);
    }
    status.summaryShoeIds = Object.keys(finished).slice(0, 12);
    Object.assign(status, { done: created.length > 0, finished: Date.now(), shoesInSheet: created.length, completedInSummary: Object.keys(finished).length, added: added, skipped: skipped, unreadable: bad });
    await store.put('backfill:shoes', status);
    hub.tables.forEach(function (t) { t.broadcast({ t: 'shoes', table: t.id, list: hub.shoeHist.get(t.id) || [] }); });
  } catch (e) {
    status.error = String(e && e.message || e);
    await store.put('backfill:shoes', status);
  } finally { hub.backfillRunning = false; }
  return status;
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
  if (msg.t === 'shoes') {
    if (!(Date.now() - (hub.backfillTried || 0) < 10 * 60 * 1000)) { hub.backfillTried = Date.now(); shoeBackfill(hub, false).catch(function () {}); }   // once done it's a no-op
    t.tell(p, { t: 'shoes', table: t.id, list: (hub.shoeHist && hub.shoeHist.get(t.id)) || [] }); return; }
  if (msg.t === 'sit') t.sit(p, msg.seat);
  else if (msg.t === 'stand') t.stand(p);
  else if (msg.t === 'name') { p.name = mpCleanName(msg.name); t.broadcastRoster(); }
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
// STATS: every hand (tables and single-player), every player, every shoe and the dealer's trays, added up as they happen
// in one Durable Object ("stats"), which handles one update at a time. Read by /api/stats and shown at /stats.
// Counting starts the day this version goes live; older hands are only in the sheet.
// =====================================================================================
function statsRecord(env, payload) {
  if (!env || !env.TABLES) return;
  try {
    env.TABLES.get(env.TABLES.idFromName('stats')).fetch('https://stats/stats/record', { method: 'POST', body: JSON.stringify(payload) })
      .catch(function (e) { console.error('stats record', e); });
  } catch (e) { console.error('stats record', e); }
}
/** One bettor's hand for the stats: what went on each area and what came back. */
function statsBettor(name, id, bets, ev) {
  const b = {}, r = {};
  Object.keys(bets || {}).forEach(function (k) { const amt = Number(bets[k]) || 0; if (amt > 0 && MP_BET_KEYS.indexOf(k) >= 0) { b[k] = amt; r[k] = mpReturned(k, amt, ev); } });
  return { name: String(name || 'Guest').slice(0, 18), id: String(id || '').slice(0, 64), bets: b, ret: r };
}
const STATS_TZ = 'America/Los_Angeles';
function statsDay(t) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: STATS_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); }
  catch (e) { return new Date(t).toISOString().slice(0, 10); }
}
function statsBlock() {
  const areas = {}; MP_BET_KEYS.forEach(function (k) { areas[k] = { bets: 0, wins: 0, pushes: 0, wagered: 0, returned: 0, biggest: 0 }; });
  return { hands: 0, bettorHands: 0, wagered: 0, returned: 0, outcomes: {}, hits: {}, areas: areas, best: null };
}
const r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
// ---- reading a Continuous_Log row back (the column order the Apps Script writes) ----
const LOG_COL = { ts: 1, type: 2, mode: 3, table: 4, shoeNo: 5, round: 6, playerId: 7, user: 8, pcards: 11, bcards: 12, outcome: 15, wager: 16, bet0: 17, net: 27, shoeId: 34 };
function statsParseCards(s) {
  return String(s || '').split(',').map(function (x) { const m = x.trim().match(/^(Red|Blue|Yellow|Green)\s+(A|K|Q|J)$/i); if (!m) return null; const color = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), rank = m[2].toUpperCase(); return { color: color, rank: rank, points: rank === 'A' ? 1 : 0 }; });
}
/** The hand a pair of hands makes (same rules as mpSplitPacket). */
function mpEvalHands(p, b) {
  const pScore = score(p), bScore = score(b), pRnbw = rainbow(p), bRnbw = rainbow(b), fourCard = p.length + b.length === 4, dbl = pRnbw && bRnbw;
  let outcome;
  if (dbl && pScore === 4 && bScore === 4) outcome = 'POT_OF_GOLD';
  else if (dbl) outcome = 'DOUBLE_RAINBOW';
  else if (fourCard && pScore === bScore) outcome = 'NATURAL_TIE';
  else if (fourCard) outcome = 'BROKEN_RAINBOW';
  else if (pScore === bScore) outcome = 'STANDARD_TIE';
  else if (pScore > bScore) outcome = pRnbw ? 'PLAYER_RAINBOW' : 'PLAYER_WIN';
  else outcome = bRnbw ? 'BANKER_RAINBOW' : 'BANKER_WIN';
  return { playerScore: pScore, bankerScore: bScore, outcome: outcome, meter: 0,
    facts: { mini: new Set([p[0].color, b[0].color, p[1].color, b[1].color]).size === 4, pRainbow: pRnbw, bRainbow: bRnbw, fourCard: fourCard,
      potOfGold: dbl && pScore === 4 && bScore === 4, doubleOnly: dbl && !(pScore === 4 && bScore === 4), anyDouble: dbl } };
}
/** One HAND_SETTLED row from the sheet -> { key, mode, table, t, outcome, hits, bettor } (null if it isn't a usable hand). */
function statsHandFromRow(r) {
  if (!Array.isArray(r) || String(r[LOG_COL.type]) !== 'HAND_SETTLED') return null;
  const t = Date.parse(r[LOG_COL.ts]); if (!Number.isFinite(t)) return null;
  const p = statsParseCards(r[LOG_COL.pcards]), b = statsParseCards(r[LOG_COL.bcards]);
  if (p.length < 2 || b.length < 2 || p.some(function (c) { return !c; }) || b.some(function (c) { return !c; })) return null;
  const ev = mpEvalHands(p, b), mp = String(r[LOG_COL.mode] || '').indexOf('Multi') === 0;
  const table = mp ? (Number(String(r[LOG_COL.table] || '').replace(/\D/g, '')) || String(r[LOG_COL.table])) : 'SP';
  const bets = {}, ret = {}; let total = 0, other = 0;
  MP_BET_KEYS.forEach(function (k, i) { const v = Number(r[LOG_COL.bet0 + i]) || 0; if (v > 0) { bets[k] = v; total += v; } });
  Object.keys(bets).forEach(function (k) { if (k !== 'progressive') { ret[k] = mpReturned(k, bets[k], ev); other += ret[k]; } });
  const net = Number(r[LOG_COL.net]) || 0;
  // the progressive pays the meter, which the row doesn't hold: whatever the hand paid beyond the other bets
  if (bets.progressive) ret.progressive = ev.facts.potOfGold ? Math.max(0, r2(net + total - other)) : 0;
  const name = String(r[LOG_COL.user] || 'Guest').slice(0, 18) || 'Guest';
  const key = mp ? [table, r[LOG_COL.shoeId] || r[LOG_COL.shoeNo], r[LOG_COL.round], r[LOG_COL.pcards], r[LOG_COL.bcards]].join('|') : 'sp' + t + name;
  return { key: key, mode: mp ? 'MP' : 'SP', table: table, t: t, outcome: ev.outcome, hits: mpHandHits(ev),
    bettor: { name: name, id: String(r[LOG_COL.playerId] || '').slice(0, 64), bets: bets, ret: ret, wager: Number(r[LOG_COL.wager]) || 0, net: net } };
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
    this.hub = { tables: [], env: env, state: state, savedShoes: new Map(), savedRoads: new Map(), savedTrays: new Map(), shoeHist: new Map(), bots: [], events: [], botTarget: 0 };
    const hub = this.hub;
    state.blockConcurrencyWhile(async function () {
      const shoes = await state.storage.list({ prefix: 'shoe:' });
      shoes.forEach(function (v, k) { hub.savedShoes.set(Number(k.slice(5)), v); });
      const roads = await state.storage.list({ prefix: 'road:' });
      roads.forEach(function (v, k) { hub.savedRoads.set(Number(k.slice(5)), v); });
      const hist = await state.storage.list({ prefix: 'shist:' });
      hist.forEach(function (v, k) { hub.shoeHist.set(Number(k.slice(6)), v); });
      const trays = await state.storage.list({ prefix: 'tray:' });
      trays.forEach(function (v, k) { hub.savedTrays.set(Number(k.slice(5)), v); });
      hub.cage = (await state.storage.get('cage')) || null;   // the cage carries on exactly as it was left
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
  async meterHandle(op, body) {
    const st = this.hub.state, env = this.hub.env;
    if (this.meterVal === undefined) {
      if (!this.meterInit) this.meterInit = (async () => {
        const saved = await st.storage.get('meter');
        let v = Number(saved);
        if (!Number.isFinite(v)) { v = env.LEADERBOARD_KV ? await getMeterKV(env.LEADERBOARD_KV) : METER_SEED; await st.storage.put('meter', v); }   // first run: carry over the old meter
        this.meterVal = v;
      })();
      await this.meterInit;
    }
    const mirror = (now) => {   // keep the old KV copy roughly in step (used by older pages); at most every 15s
      if (!env.LEADERBOARD_KV) return;
      if (now) { this.meterMirrorAt = Date.now(); env.LEADERBOARD_KV.put(METER_KEY, this.meterVal.toFixed(2)).catch(function () {}); return; }
      if (this.meterMirrorTimer) return;
      this.meterMirrorTimer = setTimeout(() => { this.meterMirrorTimer = null; mirror(true); }, 15000);
    };
    if (op === 'add') {
      const a = Math.max(0, Math.min(1000, Number(body.amount) || 0)), before = this.meterVal;
      this.meterVal = Number((this.meterVal + a).toFixed(2));
      st.storage.put('meter', this.meterVal); mirror(false);
      if (a > 0) await cageBook(env, { fundIn: a, progBets: Number(body.bets) || 0, progWagers: Number(body.wager) || 0, meterBefore: before });
      return { meter: this.meterVal };
    }
    if (op === 'hit') {
      const key = 'hit:' + String(body.hid || '').slice(0, 64);
      const prev = await st.storage.get(key);
      if (prev !== undefined) return { amount: Number(prev), meter: this.meterVal };
      const amt = Math.max(METER_SEED, this.meterVal), before = this.meterVal;
      st.storage.put(key, amt);
      this.meterVal = METER_SEED; st.storage.put('meter', this.meterVal); mirror(true);
      // paid once per jackpot, straight out of the cage (a split table jackpot is still one payment of the whole meter)
      await cageBook(env, { progOut: amt, shares: Number(body.shares) || 1, mode: String(body.mode || ''), table: body.table, meterBefore: before });
      return { amount: amt, meter: this.meterVal };
    }
    return { meter: this.meterVal };
  }
  // ---- stats instance ----
  async statsLoad() {
    if (this.st) return this.st;
    const st = await this.hub.state.storage.get('stats:main');
    this.st = st || { since: Date.now(), updated: Date.now(), modes: { all: statsBlock(), MP: statsBlock(), SP: statsBlock() },
      tray: { fills: 0, fillStacks: 0, fillValue: 0, credits: 0, creditStacks: 0, creditValue: 0, collected: 0, paid: 0, tables: {} }, shoes: [] };
    if (!this.st.tables) this.st.tables = {};   // per live table: same numbers as a mode
    return this.st;
  }
  // A batch of updates: days and players are loaded once, changed in memory, then written back together.
  statsBatch(st) {
    const store = this.hub.state.storage, days = new Map(), players = new Map();
    return {
      st: st,
      async day(key) { if (!days.has(key)) days.set(key, (await store.get('stats:d:' + key)) || { day: key, hands: 0, bettorHands: 0, wagered: 0, returned: 0, mp: 0, sp: 0, players: {}, t: {} }); const d = days.get(key); if (!d.t) d.t = {}; return d; },
      async player(name) { const k = name.toLowerCase(); if (!players.has(k)) players.set(k, (await store.get('stats:p:' + k)) || null); return players.get(k); },
      setPlayer(name, p) { players.set(name.toLowerCase(), p); },
      async flush() {
        const puts = { 'stats:main': st };
        days.forEach(function (d, k) { puts['stats:d:' + k] = d; });
        players.forEach(function (p, k) { if (p) puts['stats:p:' + k] = p; });
        const keys = Object.keys(puts);
        for (let i = 0; i < keys.length; i += 120) { const part = {}; keys.slice(i, i + 120).forEach(function (k) { part[k] = puts[k]; }); await store.put(part); }
      }
    };
  }
  /** One hand into the totals. body: { mode, table, outcome, hits, bettors: [{ name, id, bets, ret, net? }], t } */
  async statsApplyHand(B, body) {
    const st = B.st, now = body.t || Date.now(), mode = body.mode === 'SP' ? 'SP' : 'MP', day = statsDay(now);
    const blocks = [st.modes.all, st.modes[mode]];
    if (mode === 'MP' && body.table != null) blocks.push(st.tables[body.table] || (st.tables[body.table] = statsBlock()));
    const d = await B.day(day), dt = mode === 'MP' && body.table != null ? (d.t[body.table] || (d.t[body.table] = { hands: 0, bettorHands: 0, wagered: 0, returned: 0, players: {} })) : null;
    if (!body.bettorOnly) blocks.forEach(function (m) {
      m.hands++;
      if (body.outcome) m.outcomes[body.outcome] = (m.outcomes[body.outcome] || 0) + 1;
      Object.keys(body.hits || {}).forEach(function (k) { if (body.hits[k]) m.hits[k] = (m.hits[k] || 0) + 1; });
    });
    if (!body.bettorOnly) { d.hands++; d[mode === 'SP' ? 'sp' : 'mp']++; if (dt) dt.hands++; }
    for (const b of body.bettors || []) {
      let w = 0, r = 0;
      Object.keys(b.bets || {}).forEach(function (k) {
        const amt = b.bets[k], ret = (b.ret || {})[k] || 0; w += amt; r += ret;
        blocks.forEach(function (m) {
          const a = m.areas[k] || (m.areas[k] = { bets: 0, wins: 0, pushes: 0, wagered: 0, returned: 0, biggest: 0 });
          a.bets++; a.wagered += amt; a.returned += ret;
          if (ret > amt) { a.wins++; a.biggest = Math.max(a.biggest, ret - amt); } else if (ret === amt) a.pushes++;
        });
      });
      if (b.wager > 0 && !(w > 0)) { w = b.wager; r = b.wager + (b.net || 0); }   // old rows with only a total: counted, but not per bet
      if (!(w > 0)) continue;
      const net = r - w;
      blocks.forEach(function (m) {
        m.bettorHands++; m.wagered += w; m.returned += r;
        if (!m.best || net > m.best.net) m.best = { net: r2(net), name: b.name, t: now, outcome: body.outcome, mode: mode, table: body.table };
      });
      d.bettorHands++; d.wagered += w; d.returned += r; d.players[b.name] = 1;
      if (dt) { dt.bettorHands++; dt.wagered += w; dt.returned += r; dt.players[b.name] = 1; }
      let p = await B.player(b.name);
      if (!p) p = { name: b.name, id: b.id, first: now, hands: 0, wins: 0, losses: 0, wagered: 0, returned: 0, best: 0, worst: 0, mp: 0, sp: 0, areas: {}, tables: {} };
      if (!p.tables) p.tables = {};
      if (!p.last || now >= p.last) { p.name = b.name; p.last = now; }
      if (b.id) p.id = b.id; p.first = Math.min(p.first || now, now);
      p.hands++; p[mode === 'SP' ? 'sp' : 'mp']++; p.wagered += w; p.returned += r;
      if (net > 0) p.wins++; else if (net < 0) p.losses++;
      p.best = Math.max(p.best, net); p.worst = Math.min(p.worst, net);
      Object.keys(b.bets || {}).forEach(function (k) { p.areas[k] = (p.areas[k] || 0) + b.bets[k]; });
      if (dt) { const pt = p.tables[body.table] || (p.tables[body.table] = { hands: 0, wagered: 0, returned: 0 }); pt.hands++; pt.wagered += w; pt.returned += r; }
      B.setPlayer(b.name, p);
    }
  }
  statsApplyShoe(st, body) {
    if (st.shoes.some(function (x) { return x.shoeId === body.shoeId; })) return;
    st.shoes.push({ mode: body.mode, table: body.table, shoeId: body.shoeId, hands: body.hands, wagered: r2(body.wagered), returned: r2(body.returned), players: body.players, created: body.created, completed: body.completed });
    st.shoes.sort(function (a, b) { return (b.completed || 0) - (a.completed || 0); });
    if (st.shoes.length > 300) st.shoes.length = 300;
  }
  async statsRecord(body) {
    const st = await this.statsLoad(), now = Date.now(), B = this.statsBatch(st);
    st.updated = now;
    if (body.kind === 'hand') {
      await this.statsApplyHand(B, Object.assign({ t: now }, body));
      if (body.tray) {
        const t = body.tray, T = st.tray;
        T.collected += t.collected || 0; T.paid += t.paid || 0;
        if (t.fill && t.fill.stacks) { T.fills++; T.fillStacks += t.fill.stacks; T.fillValue += t.fill.value; }
        if (t.credit && t.credit.stacks) { T.credits++; T.creditStacks += t.credit.stacks; T.creditValue += t.credit.value; }
        const tb = T.tables[t.table] || (T.tables[t.table] = { fills: 0, fillValue: 0, credits: 0, creditValue: 0, hands: 0 });
        tb.value = t.value; tb.chips = t.chips; tb.updated = now; tb.hands++;
        if (t.fill && t.fill.stacks) { tb.fills++; tb.fillValue += t.fill.value; }
        if (t.credit && t.credit.stacks) { tb.credits++; tb.creditValue += t.credit.value; }
      }
    } else if (body.kind === 'shoe') {
      this.statsApplyShoe(st, body);
    }
    await B.flush();
    return { ok: true };
  }
  // ---- importing the sheet's history (hands logged before these stats started counting) ----
  async statsImportState() {
    const st = await this.statsLoad();
    const imp = (await this.hub.state.storage.get('stats:import')) || { cutoff: st.since, tab: 'Continuous_Log', offset: 0, done: false, rows: 0, hands: 0, bettorRows: 0, shoes: 0, seen: {} };
    return imp;
  }
  async statsImport(body) {
    const st = await this.statsLoad(), store = this.hub.state.storage, imp = await this.statsImportState();
    if (imp.done) return imp;
    if (body.tab !== imp.tab || body.offset !== imp.offset) return Object.assign({}, imp, { seen: undefined, error: 'out of step' });
    const rows = Array.isArray(body.rows) ? body.rows : [], B = this.statsBatch(st);
    if (imp.tab === 'Continuous_Log') {
      // group the rows of a hand (one per seated player at a table) so the hand itself is counted once
      const hands = new Map();
      rows.forEach(function (r) {
        const h = statsHandFromRow(r);
        if (!h || !(h.t < imp.cutoff)) return;
        const key = h.key;
        if (h.mode === 'MP' && (imp.seen[key] || hands.has(key))) {
          if (hands.has(key)) hands.get(key).bettors.push(h.bettor);
          else hands.set(key + '#' + Math.random(), { bettorOnly: true, mode: h.mode, table: h.table, outcome: h.outcome, t: h.t, bettors: [h.bettor] });   // the rest of a hand counted in the last batch
          return;
        }
        hands.set(key, { mode: h.mode, table: h.table, outcome: h.outcome, hits: h.hits, t: h.t, bettors: [h.bettor] });
      });
      for (const [key, h] of hands) {
        await this.statsApplyHand(B, h);
        if (!h.bettorOnly) imp.hands++; imp.bettorRows += h.bettors.length;
        if (h.mode === 'MP') imp.seen[key] = 1;
      }
      // keep only recent hand keys (a hand's rows are logged together)
      const ks = Object.keys(imp.seen); if (ks.length > 3000) ks.slice(0, ks.length - 1500).forEach(function (k) { delete imp.seen[k]; });
    } else if (imp.tab === 'Shoe Summary') {
      const head = body.headers || [];
      rows.forEach(function (row) {
        const o = {}; head.forEach(function (h, i) { o[h] = row[i]; });
        const done = Date.parse(o.shoeCompletedAt || o.loggedAt);
        if (!o.shoeId || !(done < imp.cutoff)) return;
        const mp = String(o.gameMode || '').indexOf('Multi') === 0;
        imp.shoes++;
        this.statsApplyShoe(st, { mode: mp ? 'MP' : 'SP', table: mp ? Number(String(o.tableId || '').replace(/\D/g, '')) || o.tableId : 'SP', shoeId: String(o.shoeId),
          hands: Number(o.handsDealt) || 0, wagered: Number(o.totalWagered) || 0, returned: Number(o.totalReturned) || 0, players: Number(o.uniquePlayers) || 0,
          created: Date.parse(o.shoeCreatedAt) || null, completed: done });
      }, this);
    }
    imp.rows += rows.length;
    imp.offset += rows.length;
    if (body.end) {
      if (imp.tab === 'Continuous_Log') { imp.tab = 'Shoe Summary'; imp.offset = 0; }
      else { imp.done = true; imp.finished = Date.now(); imp.seen = {}; }
    }
    st.updated = Date.now();
    await B.flush();
    await store.put('stats:import', imp);
    return Object.assign({}, imp, { seen: undefined });
  }
  async statsGet() {
    const st = await this.statsLoad(), store = this.hub.state.storage;
    const players = [], days = [];
    (await store.list({ prefix: 'stats:p:' })).forEach(function (p) {
      const tables = {}; Object.keys(p.tables || {}).forEach(function (k) { const t = p.tables[k]; tables[k] = { hands: t.hands, wagered: r2(t.wagered), net: r2(t.returned - t.wagered) }; });
      players.push({ name: p.name, hands: p.hands, wins: p.wins, losses: p.losses, wagered: r2(p.wagered), returned: r2(p.returned), net: r2(p.returned - p.wagered),
        best: r2(p.best), worst: r2(p.worst), mp: p.mp, sp: p.sp, first: p.first, last: p.last, tables: tables,
        fav: Object.keys(p.areas || {}).sort(function (a, b) { return p.areas[b] - p.areas[a]; })[0] || '' });
    });
    players.sort(function (a, b) { return b.wagered - a.wagered; });
    (await store.list({ prefix: 'stats:d:', reverse: true, limit: 120 })).forEach(function (d) {
      const t = {}; Object.keys(d.t || {}).forEach(function (k) { const x = d.t[k]; t[k] = { hands: x.hands, bettorHands: x.bettorHands, wagered: r2(x.wagered), returned: r2(x.returned), players: Object.keys(x.players || {}).length }; });
      days.push({ day: d.day, hands: d.hands, bettorHands: d.bettorHands, wagered: r2(d.wagered), returned: r2(d.returned), mp: d.mp, sp: d.sp, players: Object.keys(d.players || {}).length, t: t });
    });
    const imp = await this.statsImportState();
    return { since: st.since, updated: st.updated, modes: st.modes, tables: st.tables, tray: st.tray, shoes: st.shoes, players: players.slice(0, 1500), playerCount: players.length, days: days.reverse(),
      import: { done: imp.done, tab: imp.tab, rows: imp.rows, hands: imp.hands, shoes: imp.shoes, cutoff: imp.cutoff, finished: imp.finished || null } };
  }
  // Wakes the table server while bots play; brings them back if it restarted.
  async alarm() {
    const hub = this.hub;
    if (!(hub.botTarget > 0)) return;
    const live = (hub.bots || []).filter(function (b) { return !b.quitting; }).length;
    if (live < hub.botTarget) botSetCount(hub, hub.botTarget);
    else await hub.state.storage.setAlarm(Date.now() + BOT_ALARM_MS);
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/stats/record') return new Response(JSON.stringify(await this.statsRecord(await request.json().catch(function () { return {}; }))), { headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/stats/import') return new Response(JSON.stringify(await this.statsImport(await request.json().catch(function () { return {}; }))), { headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/stats/importstate') { const st = await this.statsImportState(); return new Response(JSON.stringify(Object.assign({}, st, { seen: undefined })), { headers: { 'Content-Type': 'application/json' } }); }
    if (url.pathname === '/stats/get') return new Response(JSON.stringify(await this.statsGet()), { headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/hub/cage' && request.method === 'POST') {   // single-player results / progressive, booked in the one cage
      const b = await request.json().catch(function () { return {}; });
      hubCageBook(this.hub, b);
      const house = hubHouse(this.hub);
      if (b.progOut > 0) logToSheet(this.hub.env, this.hub.state, Object.assign({}, house, { eventType: 'JACKPOT_PAID', gameMode: b.mode || '', tableId: b.table != null ? 'Table-' + b.table : 'SP',
        progressiveMeter: b.progOut, jackpotShares: Number(b.shares) || 1, cageMove: -b.progOut, notesMetadata: 'Pot O\' Gold paid from the cage' + ((Number(b.shares) || 1) > 1 ? ', split ' + b.shares + ' ways' : '') }));
      return new Response(JSON.stringify(house), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/hub/live') {   // live tables + their trays, for the stats page
      const tables = this.hub.tables.map(function (t) {
        return { id: t.id, members: t.members.size, seated: t.seats.filter(Boolean).length, phase: t.phase, shoe: t.shoeNo, shoeLeft: t.shoeLeft(), round: t.round,
          tray: { value: trayValue(t.tray), chips: trayChips(t.tray), tubes: t.tray.tubes, hands: t.tray.hands, fills: t.tray.fills, credits: t.tray.credits, fillValue: t.tray.fillValue, creditValue: t.tray.creditValue, collected: t.tray.collected, paid: t.tray.paid } };
      });
      const saved = [];
      this.hub.savedTrays.forEach(function (tr, id) { if (!tables.some(function (t) { return t.id === id; })) saved.push({ id: id, members: 0, tray: { value: trayValue(tr), chips: trayChips(tr), tubes: tr.tubes, hands: tr.hands, fills: tr.fills, credits: tr.credits, fillValue: tr.fillValue, creditValue: tr.creditValue, collected: tr.collected, paid: tr.paid } }); });
      const c = hubCage(this.hub);
      const cage = Object.assign(hubHouse(this.hub), { opens: c.opens, openValue: c.openValue, fills: c.fills, fillValue: c.fillValue, credits: c.credits, creditValue: c.creditValue, hands: c.hands, mismatches: c.mismatches, created: c.created,
        spHands: c.spHands, progBets: c.progBets, progWagersTotal: c.progWagers, jackpots: c.jackpots, jackpotShares: c.jackpotShares,
        fundIn: c.fundIn, fundStart: Number.isFinite(c.fundStart) ? c.fundStart : null, meterSeed: METER_SEED });
      return new Response(JSON.stringify({ tables: tables.concat(saved), cage: cage }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname.indexOf('/meter/') === 0) {
      const body = await request.json().catch(function () { return {}; });
      return new Response(JSON.stringify(await this.meterHandle(url.pathname.slice(7), body)), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/api/deal' && request.method === 'POST') return this.spDeal(request);
    if (url.pathname === '/api/deal/release' && request.method === 'POST') return this.spRelease(request);
    if (url.pathname === '/api/bots') {   // the worker only forwards this after checking BOT_KEY
      if (request.method === 'POST') {
        const body = await request.json().catch(function () { return {}; });
        if (body && body.action === 'set') botSetCount(this.hub, body.count);
      }
      return new Response(JSON.stringify(botStatus(this.hub)), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
    if (url.pathname === '/hub/backfill') {   // the worker only forwards a rerun after checking the key
      const force = url.searchParams.get('run') === '1';
      const st = force ? await shoeBackfill(this.hub, true) : ((await this.hub.state.storage.get('backfill:shoes')) || { done: false, note: 'not run yet' });
      const per = {}; this.hub.shoeHist.forEach(function (l, id) { per['Table-' + id] = l.length; });
      return new Response(JSON.stringify(Object.assign({}, st, { history: per }), null, 1), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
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
    try { meter = (await meterOp(env, prog ? 'add' : 'get', { amount: BET_ADD, bets: 1, wager: 1 })).meter; }
    catch (e) { meter = null; meterError = String(e.message || e); }
    ev.meter = meter;
    const bets = spCleanBets(body.bets);
    if (prog && !bets.progressive) bets.progressive = 1;
    spRecordHand(s, ev, bets, positions.join(' '), s.username || 'GuestPlayer');
    this.spSave(s);
    // the cage: what the player loses on the main bets comes in, what they win goes out; the progressive is its own line
    let spWin = 0;
    Object.keys(bets).forEach(function (k) { if (k !== 'progressive') spWin += (Number(bets[k]) || 0) - mpReturned(k, Number(bets[k]) || 0, ev); });
    await cageBook(env, { sp: true, spWin: cents(spWin), progIn: prog ? (Number(bets.progressive) || 1) : 0 });   // no tray: the $1 goes straight in
    if (Object.keys(bets).length) statsRecord(env, { kind: 'hand', mode: 'SP', table: 'SP', outcome: ev.outcome, hits: mpHandHits(ev), bettors: [statsBettor(s.username || 'GuestPlayer', s.playerId || '', bets, ev)] });
    else statsRecord(env, { kind: 'hand', mode: 'SP', table: 'SP', outcome: ev.outcome, hits: mpHandHits(ev), bettors: [] });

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
    const row = await spCompletedRow(s);
    logToSheet(this.hub.env, this.hub.state, row);
    statsRecord(this.hub.env, { kind: 'shoe', mode: 'SP', table: 'SP', shoeId: s.sid, hands: row.handsDealt, wagered: row.totalWagered, returned: row.totalReturned, players: row.uniquePlayers, created: s.created, completed: Date.now() });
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
const SP_BET_KEYS = MP_BET_KEYS.slice();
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

// ---- /stats page (served by the worker; the data comes from /api/stats) ----
const STATS_PAGE_HTML = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex\">\n<title>Rainbow Baccarat \u00b7 Casino Stats</title>\n<style>\n  :root{--bg:#0d1022;--card:#161a33;--card2:#1d2242;--line:#2a3060;--text:#efefef;--muted:#9ca0b8;--gold:#fbbf24;--gold2:#fde68a;--pos:#338ced;--neg:#eb6263;--good:#4ade80}\n  *{box-sizing:border-box}\n  html,body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 -apple-system,BlinkMacSystemFont,\"Segoe UI\",Inter,Roboto,sans-serif;-webkit-text-size-adjust:100%}\n  header{position:sticky;top:0;z-index:5;background:rgba(13,16,34,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:12px 16px calc(10px) 16px}\n  .top{display:flex;align-items:center;gap:10px;justify-content:space-between;max-width:1100px;margin:0 auto}\n  h1{margin:0;font-size:17px;letter-spacing:.02em}\n  h1 .rb{background:linear-gradient(90deg,#ef4444,#f59e0b,#facc15,#22c55e,#3b82f6,#a855f7);-webkit-background-clip:text;background-clip:text;color:transparent}\n  .sub{color:var(--muted);font-size:12px}\n  .tabs{display:flex;gap:6px;max-width:1100px;margin:10px auto 0}\n  .tabs button{flex:1;background:var(--card);color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:7px 10px;font:600 13px inherit;cursor:pointer}\n  .tabs button.on{background:var(--gold);color:#1a1300;border-color:var(--gold)}\n  .tabs2{display:flex;gap:6px;max-width:1100px;margin:8px auto 0;overflow-x:auto;-webkit-overflow-scrolling:touch}\n  .tabs2:empty{display:none}\n  .tabs2 button{flex:0 0 auto;background:transparent;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:5px 11px;font:600 12px inherit;cursor:pointer}\n  .tabs2 button.on{color:var(--gold2);border-color:var(--gold)}\n  .imp{display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n  .imp button{background:var(--gold);color:#1a1300;border:0;border-radius:999px;padding:8px 14px;font:700 13px inherit;cursor:pointer}\n  .imp button[disabled]{opacity:.5}\n  main{max-width:1100px;margin:0 auto;padding:14px 14px 60px}\n  section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;margin:0 0 14px}\n  h2{margin:0 0 10px;font-size:15px;display:flex;align-items:baseline;justify-content:space-between;gap:8px}\n  h2 small{color:var(--muted);font-weight:500;font-size:12px}\n  .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}\n  .kpi{background:var(--card2);border-radius:12px;padding:10px 12px}\n  .kpi .l{color:var(--muted);font-size:12px}\n  .kpi .v{font-size:21px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}\n  .kpi .n{color:var(--muted);font-size:11.5px;margin-top:2px}\n  .tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -4px}\n  table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:13px}\n  th,td{padding:7px 8px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line)}\n  th:first-child,td:first-child{text-align:left;position:sticky;left:0;background:var(--card)}\n  th{color:var(--muted);font-weight:600;font-size:12px;cursor:default}\n  th.s{cursor:pointer}\n  th.s:after{content:\" \u2195\";opacity:.35}\n  tbody tr:last-child td{border-bottom:0}\n  tfoot td{font-weight:700;border-top:2px solid var(--line);border-bottom:0}\n  .muted{color:var(--muted)}\n  .up{color:var(--good)} .dn{color:var(--neg)}\n  .bar{position:relative;height:6px;border-radius:3px;background:var(--card2);margin-top:4px;min-width:70px}\n  .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--pos)}\n  .bar b{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--gold2)}\n  .chart{position:relative}\n  .chart svg{display:block;width:100%;height:210px}\n  .tip{position:absolute;pointer-events:none;background:#0a0d1c;border:1px solid var(--line);border-radius:8px;padding:6px 9px;font-size:12px;white-space:nowrap;opacity:0;transition:opacity .1s;z-index:3}\n  .legend{display:flex;gap:14px;color:var(--muted);font-size:12px;margin-top:6px}\n  .legend span:before{content:\"\";display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--c)}\n  input[type=search]{width:100%;background:var(--card2);border:1px solid var(--line);color:var(--text);border-radius:10px;padding:8px 10px;font:inherit;margin-bottom:8px}\n  .trays{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}\n  .tray{background:var(--card2);border-radius:12px;padding:10px 12px}\n  .tray h3{margin:0 0 6px;font-size:14px;display:flex;justify-content:space-between}\n  .chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}\n  .chip{display:flex;align-items:center;gap:5px;font-size:12px;background:#0f1328;border-radius:999px;padding:3px 8px 3px 4px}\n  .chip i{width:16px;height:16px;border-radius:50%;border:3px dashed rgba(255,255,255,.75);background:var(--c)}\n  .warn{background:#3a2a06;border:1px solid #7a5a10;color:var(--gold2);border-radius:10px;padding:8px 10px;font-size:12.5px;margin-bottom:14px}\n  details summary{cursor:pointer;color:var(--muted);font-size:12.5px;margin-top:8px}\n  .err{color:var(--neg);padding:30px;text-align:center}\n  button.rf{background:transparent;color:var(--gold);border:1px solid var(--gold);border-radius:999px;padding:5px 11px;font:600 12px inherit;cursor:pointer}\n</style>\n</head>\n<body>\n<header>\n  <div class=\"top\">\n    <div><h1><span class=\"rb\">Rainbow Baccarat</span> \u00b7 Casino Stats</h1><div class=\"sub\" id=\"sub\">Loading\u2026</div></div>\n    <button class=\"rf\" id=\"rf\">Refresh</button>\n  </div>\n  <div class=\"tabs\" id=\"tabs\"><button data-m=\"all\" class=\"on\">All games</button><button data-m=\"MP\">Live tables</button><button data-m=\"SP\">Single-player</button><button data-m=\"B44\">Base44 app</button></div>\n  <div class=\"tabs2\" id=\"tabs2\"></div>\n</header>\n<main id=\"main\"><div class=\"muted\" style=\"padding:30px;text-align:center\">Loading stats\u2026</div></main>\n<script>\n(function () {\n  var LOCKED = '__LOCKED__' === '1';\n  var KEY = new URLSearchParams(location.search).get('key') || '';\n  var AREAS = [\n    ['player', 'Player', 'playerWin', 1, 35.45, 99.13], ['banker', 'Banker', 'bankerWin', 1, 35.41, 99.05],\n    ['tie', 'Standard Tie', 'tie', 2, 28.48, 85.44], ['naturalTie', 'Natural Tie', 'naturalTie', 35, 2.31, 83.05],\n    ['brokenRainbow', 'Broken Rainbow', 'brokenRainbow', 15, 6.15, 98.39], ['miniRainbow', 'Mini Rainbow', 'miniRainbow', 8, 9.49, 85.44],\n    ['playerRainbow', 'Player Rainbow', 'playerRainbow', 10, 8.62, 95.68], ['bankerRainbow', 'Banker Rainbow', 'bankerRainbow', 10, 8.60, 95.51],\n    ['doubleRainbow', 'Double Rainbow', 'doubleRainbow', 100, 0.907, 91.63], ['progressive', \"Pot O' Gold ($1)\", 'potOfGold', 0, 0.0037, 78.60]\n  ];\n  var OUTCOMES = { PLAYER_WIN: 'Player win', BANKER_WIN: 'Banker win', PLAYER_RAINBOW: 'Player Rainbow win', BANKER_RAINBOW: 'Banker Rainbow win',\n    STANDARD_TIE: 'Standard tie', NATURAL_TIE: 'Natural tie', BROKEN_RAINBOW: 'Broken Rainbow (4-card)', DOUBLE_RAINBOW: 'Double Rainbow', POT_OF_GOLD: \"Pot O' Gold\", STANDARD_WIN: 'Other' };\n  var CHIPC = { 1: '#e5e7eb', 5: '#dc2626', 25: '#16a34a', 100: '#111827', 500: '#7c3aed' };\n  var data = null, mode = 'all';\n  var $ = function (id) { return document.getElementById(id); };\n  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };\n  var money = function (v, signed) { v = Number(v) || 0; var s = '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: Math.abs(v) < 1000 && v % 1 ? 2 : 0, maximumFractionDigits: 2 }); return v < 0 ? '\u2212' + s : (signed && v > 0 ? '+' + s : s); };\n  var num = function (v) { return (Number(v) || 0).toLocaleString('en-US'); };\n  var pct = function (a, b, d) { return b ? (a / b * 100).toFixed(d == null ? 2 : d) + '%' : '\u2014'; };\n  var cls = function (v) { return v > 0 ? 'up' : v < 0 ? 'dn' : ''; };\n  var when = function (t) { if (!t) return '\u2014'; var d = new Date(t); return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };\n\n  function load() {\n    var rb = $('rf'); rb.disabled = true; rb.textContent = 'Refreshing\u2026';\n    $('sub').textContent = 'Refreshing\u2026';\n    fetch('/api/stats?' + (KEY ? 'key=' + encodeURIComponent(KEY) + '&' : '') + 't=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {\n      if (j.error) throw new Error(j.error);\n      data = j; render();\n    }).catch(function (e) { $('main').innerHTML = '<div class=\"err\">Couldn\\'t load the stats: ' + esc(e.message) + '</div>'; $('sub').textContent = ''; }).then(function () { rb.disabled = false; rb.textContent = 'Refresh'; });\n  }\n  $('rf').onclick = load;\n  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) {\n    b.onclick = function () { mode = b.getAttribute('data-m'); render(); };\n  });\n  // second row: one button per live table (shown on the Live tables tab)\n  function tableTabs() {\n    var ids = Object.keys(data.tables || {}).sort(function (a, b) { return a - b; }), el = $('tabs2');\n    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (x) { var m = x.getAttribute('data-m'); x.classList.toggle('on', m === mode || (m === 'MP' && mode.indexOf('T:') === 0)); });\n    if (!(mode === 'MP' || mode.indexOf('T:') === 0) || !ids.length) { el.innerHTML = ''; return; }\n    el.innerHTML = '<button data-m=\"MP\"' + (mode === 'MP' ? ' class=\"on\"' : '') + '>All tables</button>' + ids.map(function (id) { return '<button data-m=\"T:' + id + '\"' + (mode === 'T:' + id ? ' class=\"on\"' : '') + '>Table ' + esc(id) + '</button>'; }).join('');\n    Array.prototype.forEach.call(el.querySelectorAll('button'), function (b) { b.onclick = function () { mode = b.getAttribute('data-m'); render(); }; });\n  }\n\n  function render() {\n    tableTabs();\n    if (mode === 'B44') { loadFeed(); return; }\n    var tid = mode.indexOf('T:') === 0 ? mode.slice(2) : null;\n    var m = (tid ? data.tables[tid] : data.modes[mode]) || data.modes.all, house = m.wagered - m.returned;\n    var days = data.days.map(function (d) { if (!tid) return d; var x = (d.t || {})[tid] || { hands: 0, bettorHands: 0, wagered: 0, returned: 0, players: 0 }; return { day: d.day, hands: x.hands, bettorHands: x.bettorHands, wagered: x.wagered, returned: x.returned, players: x.players }; });\n    if (mode === 'MP' || mode === 'SP') days = data.days.map(function (d) {\n      var s = { day: d.day, hands: 0, bettorHands: 0, wagered: 0, returned: 0, players: 0 };\n      Object.keys(d.t || {}).forEach(function (k) { var x = d.t[k]; s.hands += x.hands; s.bettorHands += x.bettorHands; s.wagered += x.wagered; s.returned += x.returned; s.players += x.players; });\n      return mode === 'MP' ? s : { day: d.day, hands: d.hands - s.hands, bettorHands: d.bettorHands - s.bettorHands, wagered: d.wagered - s.wagered, returned: d.returned - s.returned, players: Math.max(0, d.players - s.players) };\n    });\n    if (mode !== 'all') days = days.filter(function (d) { return d.hands > 0; });\n    var AH = (data.modes.all || {}).hands || 0, SH = (data.modes.SP || {}).hands || 0, MH = (data.modes.MP || {}).hands || 0;\n    $('sub').textContent = num(AH) + ' hands dealt in total (' + num(SH) + ' single-player \u00b7 ' + num(MH) + ' at live tables) \u00b7 updated ' + when(data.updated);\n    var h = '';\n    var I = data.import || {};\n    if (!I.done) h += '<section><h2>History from the sheet</h2><div class=\"imp\"><div class=\"muted\" style=\"flex:1;min-width:220px\">These stats count from ' + when(data.since) + '. Bring in every hand logged on the sheet before then (one time).' +\n      (LOCKED ? '' : ' <b>Needs the STATS_KEY secret first.</b>') + '</div><button id=\"impb\"' + (LOCKED ? '' : ' disabled') + '>Import history</button></div><div class=\"muted\" id=\"impm\" style=\"font-size:12.5px;margin-top:8px\">' + (I.rows ? 'Started: ' + num(I.rows) + ' rows read, ' + num(I.hands) + ' hands added so far.' : '') + '</div></section>';\n    if (!LOCKED) h += '<div class=\"warn\">This page is open to anyone with the link. Add a <b>STATS_KEY</b> secret to the worker to lock it, then open /stats?key=YOUR_KEY.</div>';\n\n    // ---- headline numbers ----\n    var players = data.players.filter(function (p) { return tid ? (p.tables || {})[tid] : mode === 'all' || (mode === 'MP' ? p.mp : p.sp) > 0; });\n    if (tid) players = players.map(function (p) { var t = p.tables[tid]; return Object.assign({}, p, { hands: t.hands, wagered: t.wagered, net: t.net, wins: null, best: null, worst: null, fav: '' }); });\n    var trayNet = data.tray.creditValue - data.tray.fillValue;\n    h += '<section><h2>Casino results</h2><div class=\"kpis\">' +\n      kpi('Casino win', '<span class=\"' + cls(house) + '\">' + money(house, true) + '</span>', 'wagered minus paid back') +\n      kpi('Hold', pct(house, m.wagered), 'RTP ' + pct(m.returned, m.wagered)) +\n      kpi('Total wagered', money(m.wagered), num(m.bettorHands) + ' player-hands') +\n      kpi('Hands dealt', num(m.hands), m.hands ? 'avg bet/hand ' + money(m.bettorHands ? m.wagered / m.bettorHands : 0) : '') +\n      kpi('Players', num(players.length), 'with at least one bet') +\n      kpi(\"Pot O' Gold meter\", data.meter != null ? money(data.meter) : '\u2014', 'shared jackpot now') +\n      (tid && data.tray.tables[tid] ? kpi('Net chips to cage', money(data.tray.tables[tid].creditValue - data.tray.tables[tid].fillValue, true), 'credits minus fills \u00b7 a transfer, not a win') : '') +\n      (mode !== 'SP' && !tid ? kpi('Net chips to cage', money(trayNet, true), 'credits minus fills \u00b7 a transfer, not a win') : '') +\n      (m.best ? kpi('Biggest player win', money(m.best.net), esc(m.best.name) + ' \u00b7 ' + esc(OUTCOMES[m.best.outcome] || m.best.outcome)) : '') +\n      '</div></section>';\n\n    // ---- daily casino win ----\n    h += '<section><h2>Casino win by day <small>last ' + Math.min(30, days.length) + ' days \u00b7 ' + (tid ? 'Table ' + esc(tid) : mode === 'MP' ? 'all tables' : mode === 'SP' ? 'single-player' : 'all games') + '</small></h2><div class=\"chart\" id=\"chart\"></div>' +\n      '<div class=\"legend\"><span style=\"--c:var(--pos)\">Casino won</span><span style=\"--c:var(--neg)\">Casino lost</span></div>' +\n      '<details><summary>Show as a table</summary><div class=\"tw\"><table><thead><tr><th>Day</th><th>Hands</th><th>Player-hands</th><th>Players</th><th>Wagered</th><th>Paid back</th><th>Casino win</th><th>Hold</th></tr></thead><tbody>' +\n      days.slice().reverse().map(function (d) { var w = d.wagered - d.returned; return '<tr><td>' + esc(d.day) + '</td><td>' + num(d.hands) + '</td><td>' + num(d.bettorHands) + '</td><td>' + num(d.players) + '</td><td>' + money(d.wagered) + '</td><td>' + money(d.returned) + '</td><td class=\"' + cls(w) + '\">' + money(w, true) + '</td><td>' + pct(w, d.wagered) + '</td></tr>'; }).join('') +\n      '</tbody></table></div></details></section>';\n\n    // ---- bets ----\n    var tw = 0, tr = 0, tb = 0;\n    h += '<section><h2>Bets <small>RTP: actual vs theoretical (gold mark)</small></h2><div class=\"tw\"><table><thead><tr><th>Bet</th><th>Bets</th><th>Wins</th><th>Win %</th><th>Wagered</th><th>Avg bet</th><th>Paid back</th><th>RTP</th><th>Theo RTP</th><th>Casino win</th><th>Biggest win</th></tr></thead><tbody>' +\n      AREAS.map(function (A) {\n        var a = m.areas[A[0]] || { bets: 0, wins: 0, wagered: 0, returned: 0, biggest: 0 }, w = a.wagered - a.returned, rtp = a.wagered ? a.returned / a.wagered * 100 : null;\n        tw += a.wagered; tr += a.returned; tb += a.bets;\n        return '<tr><td>' + esc(A[1]) + (A[3] ? ' <span class=\"muted\">' + A[3] + ':1</span>' : '') + '</td><td>' + num(a.bets) + '</td><td>' + num(a.wins) + '</td><td>' + pct(a.wins, a.bets, 1) + '</td><td>' + money(a.wagered) + '</td><td>' + money(a.bets ? a.wagered / a.bets : 0) + '</td><td>' + money(a.returned) + '</td>' +\n          '<td>' + (rtp == null ? '\u2014' : rtp.toFixed(2) + '%<div class=\"bar\"><i style=\"width:' + Math.min(100, rtp / 1.5) + '%\"></i><b style=\"left:' + Math.min(100, A[5] / 1.5) + '%\"></b></div>') + '</td>' +\n          '<td>' + A[5].toFixed(2) + '%</td><td class=\"' + cls(w) + '\">' + money(w, true) + '</td><td>' + (a.biggest ? money(a.biggest) : '\u2014') + '</td></tr>';\n      }).join('') +\n      '</tbody><tfoot><tr><td>All bets</td><td>' + num(tb) + '</td><td></td><td></td><td>' + money(tw) + '</td><td>' + money(tb ? tw / tb : 0) + '</td><td>' + money(tr) + '</td><td>' + pct(tr, tw) + '</td><td></td><td class=\"' + cls(tw - tr) + '\">' + money(tw - tr, true) + '</td><td></td></tr></tfoot></table></div>' +\n      '<div class=\"muted\" style=\"font-size:12px;margin-top:6px\">RTP bars run 0\u2013150%. Bonus RTPs swing a lot until each bet has thousands of hands behind it.</div></section>';\n\n    // ---- hits ----\n    h += '<section><h2>How often each result hits <small>per hand dealt, bet on or not</small></h2><div class=\"tw\"><table><thead><tr><th>Result</th><th>Hits</th><th>Hit rate</th><th>Theoretical</th><th>Hands per hit</th></tr></thead><tbody>' +\n      AREAS.map(function (A) {\n        var n = m.hits[A[2]] || 0;\n        return '<tr><td>' + esc(A[1].replace(' ($1)', '')) + '</td><td>' + num(n) + '</td><td>' + pct(n, m.hands) + '</td><td>' + A[4] + '%</td><td>' + (n ? num(Math.round(m.hands / n)) : '\u2014') + '</td></tr>';\n      }).join('') + '</tbody></table></div>' +\n      '<details><summary>Hand results</summary><div class=\"tw\"><table><thead><tr><th>Result</th><th>Hands</th><th>Share</th></tr></thead><tbody>' +\n      Object.keys(m.outcomes).sort(function (a, b) { return m.outcomes[b] - m.outcomes[a]; }).map(function (k) { return '<tr><td>' + esc(OUTCOMES[k] || k) + '</td><td>' + num(m.outcomes[k]) + '</td><td>' + pct(m.outcomes[k], m.hands) + '</td></tr>'; }).join('') +\n      '</tbody></table></div></details></section>';\n\n    // ---- dealer trays ----\n    if (mode !== 'SP') {\n      var T = tid ? Object.assign({ collected: 0, paid: 0, fillStacks: 0, creditStacks: 0 }, data.tray.tables[tid] || {}) : data.tray;\n      h += '<section><h2>Dealer trays <small>live tables</small></h2><div class=\"kpis\" style=\"margin-bottom:10px\">' +\n        kpi('Collected into trays', money(T.collected), 'losing bets') + kpi('Paid from trays', money(T.paid), 'player winnings') +\n        kpi('Fills', num(T.fills), num(T.fillStacks) + ' stacks \u00b7 ' + money(T.fillValue)) + kpi('Credits', num(T.credits), num(T.creditStacks) + ' stacks \u00b7 ' + money(T.creditValue)) + '</div>' +\n        (!tid && data.cage ? '<div class=\"kpis\" style=\"margin-bottom:10px\">' +\n          kpi('Cage', money(data.cage.cageBalance), 'started at ' + money(data.cage.cageStart) + ' \u00b7 every table and single-player') +\n          kpi('Chips on tables', money(data.cage.traysTotal), 'every dealer tray') +\n          kpi('House bankroll', money(data.cage.houseBankroll), 'cage + trays') +\n          kpi('House win', '<span class=\"' + cls(data.cage.houseWin) + '\">' + money(data.cage.houseWin, true) + '</span>', 'bankroll minus cage start') +\n          kpi('Where it came from', money(data.cage.tableWinTotal - (data.cage.progWagersTotal - data.cage.progInTotal), true) + ' tables', money(data.cage.spWinTotal, true) + ' single-player \u00b7 ' + money(data.cage.progWagersTotal - data.cage.progOutTotal, true) + ' progressive') +\n          (function () { var c = data.cage, ok = c.fundStart == null || data.meter == null ? null : Math.abs(c.fundStart + c.fundIn + c.meterSeed * c.jackpots - c.progOutTotal - data.meter) < 0.05;\n            return kpi('Progressive fund', data.meter != null ? money(data.meter) : '\u2014', money(c.fundIn) + ' in from ' + num(c.progBets) + ' bets \u00b7 ' + money(c.progOutTotal) + ' paid in ' + c.jackpots + ' jackpot' + (c.jackpots === 1 ? '' : 's') + ' (' + c.jackpotShares + ' share' + (c.jackpotShares === 1 ? '' : 's') + ')' + (ok === null ? '' : ok ? ' \u00b7 fund checks out' : ' \u00b7 <span class=\"dn\">fund off</span>')); })() +\n          kpi('Books', data.cage.reconciled && !data.cage.mismatches ? '<span class=\"up\">Balanced</span>' : '<span class=\"dn\">Off ' + money(data.cage.drift, true) + '</span>', data.cage.mismatches ? data.cage.mismatches + ' hand(s) flagged' : 'cage + trays = start + every hand') + '</div>' : '') +\n        '<div class=\"trays\">' + (data.live || []).filter(function (t) { return !tid || String(t.id) === String(tid); }).sort(function (a, b) { return a.id - b.id; }).map(function (t) {\n          var tr = t.tray;\n          return '<div class=\"tray\"><h3><span>Table ' + t.id + '</span><span>' + money(tr.value) + '</span></h3>' +\n            '<div class=\"muted\" style=\"font-size:12px\">' + (t.members ? t.members + ' here \u00b7 ' + (t.seated || 0) + ' seated' : 'empty (tray saved)') + (t.shoe ? ' \u00b7 shoe ' + t.shoe + ', ' + t.shoeLeft + ' cards left' : '') + '</div>' +\n            '<div class=\"chips\">' + [1, 5, 25, 100, 500].map(function (d) { return '<span class=\"chip\"><i style=\"--c:' + CHIPC[d] + '\"></i>$' + d + ' \u00d7 ' + num(tr.chips[d]) + '</span>'; }).join('') + '</div>' +\n            '<div class=\"muted\" style=\"font-size:12px\">' + num(tr.hands) + ' hands \u00b7 in ' + money(tr.collected) + ' \u00b7 out ' + money(tr.paid) + '<br>' + tr.fills + ' fills (' + money(tr.fillValue) + ') \u00b7 ' + tr.credits + ' credits (' + money(tr.creditValue) + ')</div></div>';\n        }).join('') + '</div>' + (!(data.live || []).length ? '<div class=\"muted\">No table has dealt a hand since this version went live.</div>' : '') + '</section>';\n    }\n\n    // ---- players ----\n    h += '<section><h2>Players <small>' + num(players.length) + ' with bets</small></h2><input type=\"search\" id=\"q\" placeholder=\"Search a name\"><div class=\"tw\"><table id=\"pt\"><thead><tr>' +\n      [['name', 'Player'], ['hands', 'Hands'], ['wagered', 'Wagered'], ['net', 'Player net'], ['winp', 'Hands won'], ['best', 'Best hand'], ['worst', 'Worst hand'], ['fav', 'Favourite bet'], ['last', 'Last played']].map(function (c) { return '<th class=\"s\" data-k=\"' + c[0] + '\">' + c[1] + '</th>'; }).join('') +\n      '</tr></thead><tbody></tbody></table></div></section>';\n\n    // ---- shoes ----\n    var shoes = data.shoes.filter(function (s) { return tid ? s.mode === 'MP' && String(s.table) === String(tid) : mode === 'all' || s.mode === mode; });\n    h += '<section><h2>Finished shoes <small>' + num(shoes.length) + ' recent</small></h2><div class=\"tw\"><table><thead><tr><th>Shoe</th><th>Where</th><th>Hands</th><th>Players</th><th>Wagered</th><th>Casino win</th><th>Hold</th><th>Finished</th></tr></thead><tbody>' +\n      (shoes.length ? shoes.slice(0, 60).map(function (s) { var w = s.wagered - s.returned; return '<tr><td>' + esc(s.shoeId) + '</td><td>' + (s.mode === 'SP' ? 'Single-player' : 'Table ' + esc(s.table)) + '</td><td>' + num(s.hands) + '</td><td>' + num(s.players) + '</td><td>' + money(s.wagered) + '</td><td class=\"' + cls(w) + '\">' + money(w, true) + '</td><td>' + pct(w, s.wagered) + '</td><td>' + when(s.completed) + '</td></tr>'; }).join('')\n        : '<tr><td colspan=\"8\" class=\"muted\">No shoe has finished since this version went live.</td></tr>') +\n      '</tbody></table></div></section>';\n\n    $('main').innerHTML = h;\n    drawChart(days.slice(-30));\n    var ib = $('impb'); if (ib) ib.onclick = runImport;\n    playersTable(players);\n  }\n  function runImport() {\n    var b = $('impb'), msg = $('impm'); b.disabled = true;\n    var step = function () {\n      fetch('/api/stats/import?key=' + encodeURIComponent(KEY), { method: 'POST' }).then(function (r) { return r.json(); }).then(function (j) {\n        if (j.error) { msg.textContent = j.error; b.disabled = false; return; }\n        msg.textContent = (j.done ? 'Done: ' : 'Working\u2026 ') + num(j.rows) + ' rows read \u00b7 ' + num(j.hands) + ' hands and ' + num(j.shoes) + ' shoes added' + (j.tab && !j.done ? ' (' + j.tab + (j.total ? ', ' + num(j.offset) + ' of ' + num(j.total) : '') + ')' : '');\n        if (j.done) setTimeout(load, 800); else setTimeout(step, 300);\n      }).catch(function (e) { msg.textContent = 'Stopped: ' + e.message + ' \u2014 press Import again to carry on.'; b.disabled = false; });\n    };\n    step();\n  }\n\n  // ---- Base44 app: its casino books, read through this worker's /api/stats-feed (the feed key stays on the server) ----\n  var feed = null;\n  function loadFeed() {\n    $('sub').textContent = 'Base44 app \u00b7 loading\u2026';\n    if (feed) drawFeed();\n    fetch('/api/stats-feed?' + (KEY ? 'key=' + encodeURIComponent(KEY) + '&' : '') + 't=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {\n      if (j.error) throw new Error(j.error);\n      feed = j; if (mode === 'B44') drawFeed();\n    }).catch(function (e) {\n      if (mode !== 'B44') return;\n      $('main').innerHTML = '<div class=\"err\">Couldn\\'t load the Base44 app\\'s stats: ' + esc(e.message) + '</div>'; $('sub').textContent = '';\n    });\n  }\n  // ratios come as fractions (0.0123); anything over 1.5 is taken as already a percent\n  var fp = function (v, d) { if (v == null || v === '' || isNaN(v)) return '\u2014'; v = Number(v); return (Math.abs(v) <= 1.5 ? v * 100 : v).toFixed(d == null ? 2 : d) + '%'; };\n  // a list that may arrive as an array of rows or as an object keyed by name\n  var rowsOf = function (x, nameKeys) {\n    if (!x) return [];\n    if (Array.isArray(x)) return x.map(function (r) { var n = ''; (nameKeys || []).some(function (k) { if (r[k] != null && r[k] !== '') { n = r[k]; return true; } return false; }); return [String(n), r]; });\n    return Object.keys(x).map(function (k) { var r = x[k]; return [k, typeof r === 'object' && r ? r : { count: r }]; });\n  };\n  var nice = function (s) { return String(s || '').replace(/_/g, ' ').replace(/\\b\\w/g, function (c) { return c.toUpperCase(); }); };\n  function tableOf(head, rows, foot) {\n    return '<div class=\"tw\"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +\n      (rows.length ? rows.join('') : '<tr><td colspan=\"' + head.length + '\" class=\"muted\">Nothing recorded yet.</td></tr>') + '</tbody>' + (foot || '') + '</table></div>';\n  }\n  function drawFeed() {\n    if (mode !== 'B44' || !feed) return;\n    var F = feed, k = F.kpis || {}, T = F.trays || {}, h = '';\n    $('sub').textContent = 'Base44 app \u00b7 ' + num(k.hands) + ' hands \u00b7 ' + num(k.players) + ' players \u00b7 snapshot ' + when(F.generated_at);\n\n    var big = k.biggest, bigV = big && typeof big === 'object' ? (big.net != null ? big.net : big.amount != null ? big.amount : big.win != null ? big.win : big.payout) : big;\n    var bigN = big && typeof big === 'object' ? esc(big.name || big.player || big.player_name || '') : '';\n    h += '<section><h2>Casino results <small>Base44 app</small></h2><div class=\"kpis\">' +\n      kpi('Casino win', '<span class=\"' + cls(k.win) + '\">' + money(k.win, true) + '</span>', 'wagered minus paid back') +\n      kpi('Hold', fp(k.hold), 'RTP ' + fp(k.rtp)) +\n      kpi('Total wagered', money(k.wagered), money(k.paid) + ' paid back') +\n      kpi('Hands dealt', num(k.hands), 'avg bet/hand ' + money(k.avg_bet)) +\n      kpi('Players', num(k.players), 'with at least one bet') +\n      kpi(\"Pot O' Gold meter\", k.meter != null ? money(k.meter) : '\u2014', 'shared jackpot now') +\n      kpi('Net chips to cage', money(k.net_to_cage, true), 'credits minus fills \u00b7 a transfer, not a win') +\n      (bigV ? kpi('Biggest player win', money(bigV), bigN) : '') +\n      '</div></section>';\n\n    var days = (F.daily || []).map(function (d) { return { day: String(d.day || ''), hands: d.hands || 0, wagered: d.wagered || 0, returned: d.paid || 0, players: d.players || 0 }; });\n    h += '<section><h2>Casino win by day <small>last ' + days.length + ' days \u00b7 Base44 app</small></h2><div class=\"chart\" id=\"chart\"></div>' +\n      '<div class=\"legend\"><span style=\"--c:var(--pos)\">Casino won</span><span style=\"--c:var(--neg)\">Casino lost</span></div>' +\n      '<details><summary>Show as a table</summary>' + tableOf(['Day', 'Hands', 'Wagered', 'Paid back', 'Casino win', 'Hold'], (F.daily || []).slice().reverse().map(function (d) {\n        var w = d.win != null ? d.win : (d.wagered || 0) - (d.paid || 0);\n        return '<tr><td>' + esc(d.day) + '</td><td>' + num(d.hands) + '</td><td>' + money(d.wagered) + '</td><td>' + money(d.paid) + '</td><td class=\"' + cls(w) + '\">' + money(w, true) + '</td><td>' + fp(d.hold) + '</td></tr>';\n      })) + '</details></section>';\n\n    var BT = F.bets_total || {};\n    h += '<section><h2>Bets <small>RTP: actual vs theoretical</small></h2>' + tableOf(['Bet', 'Bets', 'Wagered', 'Avg bet', 'Paid back', 'RTP', 'Theo RTP', 'Casino win'],\n      rowsOf(F.bets, ['label', 'key']).map(function (e) { var b = e[1], w = b.win != null ? b.win : (b.wagered || 0) - (b.paid || 0);\n        return '<tr><td>' + esc(b.label || nice(e[0])) + '</td><td>' + num(b.bets) + '</td><td>' + money(b.wagered) + '</td><td>' + money(b.bets ? b.wagered / b.bets : 0) + '</td><td>' + money(b.paid) + '</td><td>' + fp(b.rtp) + '</td><td>' + fp(b.theo_rtp) + '</td><td class=\"' + cls(w) + '\">' + money(w, true) + '</td></tr>'; }),\n      '<tfoot><tr><td>All bets</td><td>' + num(BT.bets) + '</td><td>' + money(BT.wagered) + '</td><td>' + money(BT.avg_bet) + '</td><td>' + money(BT.paid) + '</td><td>' + fp(BT.rtp) + '</td><td></td><td class=\"' + cls(BT.win_amount) + '\">' + money(BT.win_amount, true) + '</td></tr></tfoot>') + '</section>';\n\n    h += '<section><h2>How often each result hits <small>per player-hand</small></h2>' + tableOf(['Result', 'Hands', 'Hits', 'Hit rate', 'Theoretical', 'Hands per hit'],\n      rowsOf(F.hand_results, ['label', 'key', 'result', 'outcome']).map(function (e) { var r = e[1];\n        return '<tr><td>' + esc(r.label || nice(e[0])) + '</td><td>' + num(r.hands) + '</td><td>' + num(r.hits) + '</td><td>' + fp(r.hit_rate) + '</td><td>' + fp(r.theo_hit) + '</td><td>' + (r.per_hit ? num(Math.round(r.per_hit)) : '\u2014') + '</td></tr>'; })) +\n      '<details><summary>Hand results</summary>' + tableOf(['Result', 'Hands', 'Share'], rowsOf(F.results, ['label', 'key', 'result', 'outcome']).map(function (e) { var r = e[1];\n        return '<tr><td>' + esc(r.label || nice(e[0])) + '</td><td>' + num(r.count) + '</td><td>' + fp(r.share) + '</td></tr>'; })) + '</details></section>';\n\n    h += '<section><h2>Single-player vs live tables</h2>' + tableOf(['Mode', 'Hands', 'Wagered', 'Paid back', 'Casino win', 'Hold'],\n      rowsOf(F.modes, ['mode', 'label']).map(function (e) { var m = e[1];\n        return '<tr><td>' + esc(nice(e[0])) + '</td><td>' + num(m.hands) + '</td><td>' + money(m.wagered) + '</td><td>' + money(m.paid) + '</td><td class=\"' + cls(m.win) + '\">' + money(m.win, true) + '</td><td>' + fp(m.hold) + '</td></tr>'; })) + '</section>';\n\n    var S = T.sources || {};\n    h += '<section><h2>Cage and dealer trays <small>Base44 app</small></h2><div class=\"kpis\" style=\"margin-bottom:10px\">' +\n      kpi('Cage', money(T.cage), 'started at ' + money(T.cage_start)) +\n      kpi('Chips on tables', money(T.chips_on_tables), 'every dealer tray') +\n      kpi('House bankroll', money(T.bankroll), 'cage start + house win') +\n      kpi('House win', '<span class=\"' + cls(T.house_win) + '\">' + money(T.house_win, true) + '</span>', money(S.tables, true) + ' tables \u00b7 ' + money(S.single, true) + ' single-player \u00b7 ' + money(S.progressive, true) + ' progressive') +\n      kpi('Fills', money(T.fills), num(T.fill_count) + ' fills from the cage') +\n      kpi('Credits', money(T.credits), num(T.credit_count) + ' credits to the cage') +\n      kpi('Jackpots paid', money(T.jackpots_paid), num(T.jackpot_count) + \" Pot O' Gold hits, from the cage\") +\n      kpi('Books', T.balanced ? '<span class=\"up\">Balanced</span>' : '<span class=\"dn\">Off ' + money(T.drift, true) + '</span>', 'each tray = float + fills \u2212 credits + table win') +\n      '</div>' + tableOf(['Table', 'Mode', 'Status', 'Seats', 'Shoe', 'Opening', 'Tray', 'Fills', 'Credits', 'Wagered', 'Paid', 'Casino win', 'Hands'],\n      (F.tables || []).map(function (t) {\n        return '<tr><td>' + esc(t.name) + '</td><td>' + esc(nice(t.mode)) + '</td><td>' + esc(nice(t.status)) + '</td><td>' + num(t.seats) + '</td><td>' + num(t.shoe_no) + '</td><td>' + money(t.opening) + '</td><td>' + money(t.tray) + '</td><td>' + money(t.fills) + '</td><td>' + money(t.credits) + '</td><td>' + money(t.wagered) + '</td><td>' + money(t.paid) + '</td><td class=\"' + cls(t.profit) + '\">' + money(t.profit, true) + '</td><td>' + num(t.hands) + '</td></tr>'; })) + '</section>';\n\n    var P = F.progressive;\n    if (P) h += '<section><h2>' + esc(P.name || \"Pot O' Gold\") + ' fund</h2><div class=\"kpis\" style=\"margin-bottom:10px\">' +\n      kpi('Fund now', money(P.balance), 'resets to ' + money(P.seed) + ' after a hit') + kpi('Paid out', money(P.total_paid), num(P.hits) + ' hits, all from the cage') + '</div>' +\n      tableOf(['Split', 'Amount', 'Share'], (P.splits || []).map(function (s) { return '<tr><td>' + esc(s.label || s.name) + '</td><td>' + money(s.amount) + '</td><td>' + fp(s.share_pct != null ? s.share_pct / 100 : s.share) + '</td></tr>'; })) + '</section>';\n\n    var players = (F.players || []).slice().sort(function (a, b) { return (b.wagered || 0) - (a.wagered || 0); });\n    h += '<section><h2>Players <small>' + num(players.length) + ' with bets</small></h2>' + tableOf(['Player', 'Hands', 'Bets', 'Wagered', 'Paid back', 'Player net', 'Biggest win'],\n      players.slice(0, 300).map(function (p) {\n        return '<tr><td>' + esc(p.name) + '</td><td>' + num(p.hands) + '</td><td>' + num(p.bets) + '</td><td>' + money(p.wagered) + '</td><td>' + money(p.paid) + '</td><td class=\"' + cls(p.net) + '\">' + money(p.net, true) + '</td><td>' + (p.biggest_win ? money(p.biggest_win) : '\u2014') + '</td></tr>'; })) + '</section>';\n\n    h += '<section><h2>Shoes <small>' + num((F.shoes || []).length) + ' logged</small></h2>' + tableOf(['Table', 'Shoe', 'Hands', 'Players', 'Cards', 'Wagered', 'Paid', 'Casino win', 'Hold', 'Jackpots', 'Fills', 'Credits', 'Opened', 'Closed'],\n      (F.shoes || []).slice(0, 100).map(function (s) {\n        return '<tr><td>' + esc(s.table) + '</td><td>' + num(s.shoe_no) + '</td><td>' + num(s.hands) + '</td><td>' + num(s.players) + '</td><td>' + num(s.cards) + '</td><td>' + money(s.wagered) + '</td><td>' + money(s.paid) + '</td><td class=\"' + cls(s.profit) + '\">' + money(s.profit, true) + '</td><td>' + pct(s.profit, s.wagered) + '</td><td>' + num(s.jackpots) + '</td><td>' + money(s.fills) + '</td><td>' + money(s.credits) + '</td><td>' + when(s.opened_at) + '</td><td>' + (s.closed_at ? when(s.closed_at) : esc(nice(s.status || 'open'))) + '</td></tr>'; })) + '</section>';\n\n    $('main').innerHTML = h;\n    drawChart(days);\n  }\n  function kpi(l, v, n) { return '<div class=\"kpi\"><div class=\"l\">' + l + '</div><div class=\"v\">' + v + '</div>' + (n ? '<div class=\"n\">' + n + '</div>' : '') + '</div>'; }\n\n  var sortK = 'wagered', sortDir = -1, lastQ = '';\n  function playersTable(list) {\n    var draw = function () {\n      var q = ($('q').value || '').toLowerCase();\n      var rows = list.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) >= 0; }).map(function (p) { return Object.assign({ winp: p.hands ? p.wins / p.hands : 0 }, p); });\n      rows.sort(function (a, b) { var x = a[sortK], y = b[sortK]; if (typeof x === 'string') return sortDir * x.localeCompare(y); return sortDir * ((x || 0) - (y || 0)); });\n      var name = {}; AREAS.forEach(function (A) { name[A[0]] = A[1]; });\n      document.querySelector('#pt tbody').innerHTML = rows.slice(0, 300).map(function (p) {\n        var dash = function (v, f) { return v == null ? '\u2014' : f(v); };\n        return '<tr><td>' + esc(p.name) + '</td><td>' + num(p.hands) + '</td><td>' + money(p.wagered) + '</td><td class=\"' + cls(p.net) + '\">' + money(p.net, true) + '</td><td>' + dash(p.wins, function (v) { return pct(v, p.hands, 0); }) + '</td><td>' + dash(p.best, money) + '</td><td>' + dash(p.worst, money) + '</td><td>' + esc(name[p.fav] || '\u2014') + '</td><td>' + when(p.last) + '</td></tr>';\n      }).join('') || '<tr><td colspan=\"9\" class=\"muted\">No players yet.</td></tr>';\n    };\n    $('q').value = lastQ; $('q').oninput = function () { lastQ = $('q').value; draw(); };\n    Array.prototype.forEach.call(document.querySelectorAll('#pt th.s'), function (th) {\n      th.onclick = function () { var k = th.getAttribute('data-k'); if (sortK === k) sortDir = -sortDir; else { sortK = k; sortDir = k === 'name' || k === 'fav' ? 1 : -1; } draw(); };\n    });\n    draw();\n  }\n\n  // single series, polarity: bars up (casino won) in blue, down (casino lost) in red, from a zero line\n  function drawChart(days) {\n    var el = $('chart'); if (!el) return;\n    if (!days.length) { el.innerHTML = '<div class=\"muted\" style=\"padding:20px 0\">No hands yet.</div>'; return; }\n    var W = Math.max(300, Math.round(el.clientWidth || 700)), H = 210, L = 54, R = 8, Tp = 10, B = 26, vals = days.map(function (d) { return d.wagered - d.returned; });\n    var mx = Math.max(1, Math.max.apply(null, vals)), mn = Math.min(0, Math.min.apply(null, vals));\n    var nice = function (v) { var p = Math.pow(10, Math.floor(Math.log10(Math.max(1, Math.abs(v))))); return Math.ceil(Math.abs(v) / p) * p * (v < 0 ? -1 : 1); };\n    mx = nice(mx); mn = mn < 0 ? nice(mn) : 0;\n    var y = function (v) { return Tp + (mx - v) / (mx - mn) * (H - Tp - B); }, bw = (W - L - R) / days.length, s = '';\n    [mx, mx / 2, 0, mn / 2, mn].filter(function (v, i, a) { return a.indexOf(v) === i && v >= mn; }).forEach(function (v) {\n      s += '<line x1=\"' + L + '\" x2=\"' + (W - R) + '\" y1=\"' + y(v) + '\" y2=\"' + y(v) + '\" stroke=\"' + (v === 0 ? '#5a6090' : '#262b52') + '\" stroke-width=\"1\"/>' +\n        '<text x=\"' + (L - 6) + '\" y=\"' + (y(v) + 4) + '\" text-anchor=\"end\" fill=\"#9ca0b8\" font-size=\"11\">' + money(v) + '</text>';\n    });\n    days.forEach(function (d, i) {\n      var v = vals[i], x = L + i * bw + Math.max(1, bw * 0.15), w = Math.max(2, bw * 0.7), y0 = y(0), y1 = y(v), top = Math.min(y0, y1), hh = Math.max(1, Math.abs(y1 - y0)), r = Math.min(4, w / 2, hh);\n      var path = v >= 0\n        ? 'M' + x + ' ' + y0 + 'V' + (top + r) + 'Q' + x + ' ' + top + ' ' + (x + r) + ' ' + top + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + top + ' ' + (x + w) + ' ' + (top + r) + 'V' + y0 + 'Z'\n        : 'M' + x + ' ' + y0 + 'V' + (y1 - r) + 'Q' + x + ' ' + y1 + ' ' + (x + r) + ' ' + y1 + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y1 + ' ' + (x + w) + ' ' + (y1 - r) + 'V' + y0 + 'Z';\n      s += '<path d=\"' + path + '\" fill=\"' + (v >= 0 ? '#338ced' : '#eb6263') + '\"/>' +\n        '<rect class=\"hit\" data-i=\"' + i + '\" x=\"' + (L + i * bw) + '\" y=\"' + Tp + '\" width=\"' + bw + '\" height=\"' + (H - Tp - B) + '\" fill=\"transparent\"/>';\n      var every = Math.ceil(days.length / 8);\n      if (days.length <= 10 || i % every === 0 || (i === days.length - 1 && i % every >= every / 2)) s += '<text x=\"' + (L + i * bw + bw / 2) + '\" y=\"' + (H - 8) + '\" text-anchor=\"middle\" fill=\"#9ca0b8\" font-size=\"11\">' + d.day.slice(5).replace('-', '/') + '</text>';\n    });\n    el.innerHTML = '<svg viewBox=\"0 0 ' + W + ' ' + H + '\" role=\"img\" aria-label=\"Casino win by day\">' + s + '</svg><div class=\"tip\" id=\"tip\"></div>';\n    var tip = $('tip');\n    var show = function (e) {\n      var t = e.target; if (!t.classList || !t.classList.contains('hit')) { tip.style.opacity = 0; return; }\n      var d = days[+t.getAttribute('data-i')], v = d.wagered - d.returned, box = el.getBoundingClientRect(), rb = t.getBoundingClientRect();\n      tip.innerHTML = '<b>' + esc(d.day) + '</b><br>Casino win <b class=\"' + cls(v) + '\">' + money(v, true) + '</b><br>Wagered ' + money(d.wagered) + ' \u00b7 ' + num(d.hands) + ' hands \u00b7 ' + num(d.players) + ' players';\n      tip.style.opacity = 1;\n      var lx = rb.left - box.left + rb.width / 2 - tip.offsetWidth / 2; tip.style.left = Math.max(0, Math.min(box.width - tip.offsetWidth, lx)) + 'px'; tip.style.top = '-6px';\n    };\n    el.addEventListener('mousemove', show); el.addEventListener('click', show); el.addEventListener('mouseleave', function () { tip.style.opacity = 0; });\n  }\n  load();\n  setInterval(function () { if (!document.hidden) load(); }, 60000);\n})();\n</script>\n</body>\n</html>\n";
const STATS_LOCKED_HTML = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><title>Stats</title></head><body style=\"margin:0;background:#0d1022;color:#efefef;font:15px -apple-system,Segoe UI,sans-serif;display:grid;place-items:center;min-height:100vh\"><form style=\"text-align:center\"><p>Rainbow Baccarat casino stats</p><input name=\"key\" type=\"password\" placeholder=\"Stats key\" style=\"padding:9px 12px;border-radius:10px;border:1px solid #2a3060;background:#161a33;color:#efefef;font:inherit\"> <button style=\"padding:9px 14px;border-radius:10px;border:0;background:#fbbf24;font:600 14px inherit\">Open</button></form></body></html>";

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

    // ---- Importing the sheet's history into the stats: the /stats page calls this over and over until it says done.
    // Needs the STATS_KEY secret, and the same key set as EXPORT_KEY in the Apps Script (it reads the sheet back to us).
    // ---- Owner-only: check the stats against the sheet. Reads the whole Continuous_Log back and counts every hand in it,
    // why any HAND_SETTLED row can't be read by the importer, and how that compares with what the stats hold. Read-only.
    // Owner-only: replay every past table shoe from its saved card order into the Shoe Stats history.
    // /api/shoes/backfill?key=STATS_KEY (or BOT_KEY) shows the last run; add &run=1 to run it again.
    if (url.pathname === "/api/shoes/backfill" && request.method === "GET") {
      const key = url.searchParams.get("key") || "";
      const ok = (env.STATS_KEY && key === env.STATS_KEY) || (await botKeyOk(env, key));
      if (!ok || !env.TABLES) return new Response("Not Found", { status: 404 });
      const r = await env.TABLES.get(env.TABLES.idFromName("hub")).fetch("https://hub/hub/backfill" + (url.searchParams.get("run") === "1" ? "?run=1" : ""));
      return new Response(await r.text(), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/stats/audit" && request.method === "GET") {
      const json = (obj, status = 200) => new Response(JSON.stringify(obj, null, 1), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      if (!env.STATS_KEY || (url.searchParams.get("key") || "") !== env.STATS_KEY) return json({ error: "key required" }, 401);
      if (!env.TABLES || !env.GSHEET_WEBHOOK_URL) return json({ error: "needs the TABLES binding and GSHEET_WEBHOOK_URL" }, 500);
      const statsObj = env.TABLES.get(env.TABLES.idFromName("stats"));
      const imp = await statsObj.fetch("https://stats/stats/importstate").then((r) => r.json());
      const stats = await statsObj.fetch("https://stats/stats/get").then((r) => r.json()).catch(() => null);
      const cutoff = imp.cutoff;
      const LIMIT = 3000;
      const out = { cutoff: new Date(cutoff).toISOString(), import: { done: imp.done, rows: imp.rows, hands: imp.hands, shoes: imp.shoes },
        sheet: { rowsRead: 0, total: null, byType: {}, handRows: 0, readable: 0, unreadable: 0, reasons: {}, samples: {}, firstHand: null, lastHand: null,
          hands: { SP: { before: 0, after: 0 }, MP: { before: 0, after: 0 } }, byDay: {}, columnsSeen: {} },
        stats: stats && stats.modes ? { all: stats.modes.all.hands, MP: (stats.modes.MP || {}).hands, SP: (stats.modes.SP || {}).hands, since: stats.since } : null };
      const S = out.sheet, seen = new Set();
      const why = (r) => {
        if (!Number.isFinite(Date.parse(r[LOG_COL.ts]))) return "timestamp not readable (col B)";
        const pc = String(r[LOG_COL.pcards] || ""), bc = String(r[LOG_COL.bcards] || "");
        if (!pc || !bc) return "no cards in cols L/M";
        const p = statsParseCards(pc), b = statsParseCards(bc);
        if (p.length < 2 || b.length < 2) return "fewer than 2 cards a side";
        if (p.some((c) => !c) || b.some((c) => !c)) return "card names not like \"Red A, Blue K\"";
        return "other";
      };
      for (let offset = 0, pages = 0; pages < 40; pages++) {
        const src = env.GSHEET_WEBHOOK_URL + (env.GSHEET_WEBHOOK_URL.indexOf("?") < 0 ? "?" : "&") + "action=export&key=" + encodeURIComponent(env.STATS_KEY) + "&tab=Continuous_Log&offset=" + offset + "&limit=" + LIMIT;
        let page;
        try { page = await fetch(src, { redirect: "follow" }).then((r) => r.json()); }
        catch (e) { out.error = "Couldn't read the sheet: " + String(e.message || e); break; }
        if (!page || page.ok === false) { out.error = "The sheet said: " + ((page && page.error) || "no data"); break; }
        const rows = Array.isArray(page.rows) ? page.rows : [];
        if (page.total != null) S.total = page.total;
        rows.forEach(function (r) {
          S.rowsRead++;
          const type = String((r || [])[LOG_COL.type] || "(blank)");
          S.byType[type] = (S.byType[type] || 0) + 1;
          S.columnsSeen[(r || []).length] = (S.columnsSeen[(r || []).length] || 0) + 1;
          if (type !== "HAND_SETTLED") return;
          S.handRows++;
          const h = statsHandFromRow(r);
          if (!h) {
            S.unreadable++; const k = why(r); S.reasons[k] = (S.reasons[k] || 0) + 1;
            if (!S.samples[k]) S.samples[k] = { row: offset + S.rowsRead, ts: r[LOG_COL.ts], mode: r[LOG_COL.mode], playerCards: r[LOG_COL.pcards], bankerCards: r[LOG_COL.bcards], cols: r.length };
            return;
          }
          S.readable++;
          if (h.mode === "MP") { if (seen.has(h.key)) return; seen.add(h.key); }   // one row per seated player: count the hand once
          const when = h.t < cutoff ? "before" : "after";
          S.hands[h.mode][when]++;
          const day = new Date(h.t).toISOString().slice(0, 10);
          S.byDay[day] = S.byDay[day] || { SP: 0, MP: 0 }; S.byDay[day][h.mode]++;
          if (!S.firstHand || h.t < Date.parse(S.firstHand)) S.firstHand = new Date(h.t).toISOString();
          if (!S.lastHand || h.t > Date.parse(S.lastHand)) S.lastHand = new Date(h.t).toISOString();
        });
        if (rows.length < LIMIT) break;
        offset += rows.length;
      }
      S.handsTotal = S.hands.SP.before + S.hands.SP.after + S.hands.MP.before + S.hands.MP.after;
      S.handsBeforeCutoff = S.hands.SP.before + S.hands.MP.before;
      return json(out);
    }

    if (url.pathname === "/api/stats/import" && request.method === "POST") {
      const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (!env.STATS_KEY) return json({ error: "Set a STATS_KEY secret on the worker first (and the same value as EXPORT_KEY in the Apps Script)." }, 400);
      if ((url.searchParams.get("key") || "") !== env.STATS_KEY) return json({ error: "key required" }, 401);
      if (!env.TABLES || !env.GSHEET_WEBHOOK_URL) return json({ error: "needs the TABLES binding and GSHEET_WEBHOOK_URL" }, 500);
      const statsObj = env.TABLES.get(env.TABLES.idFromName("stats"));
      const imp = await statsObj.fetch("https://stats/stats/importstate").then((r) => r.json());
      if (imp.done) return json(imp);
      const LIMIT = 1500;
      const src = env.GSHEET_WEBHOOK_URL + (env.GSHEET_WEBHOOK_URL.indexOf("?") < 0 ? "?" : "&") +
        "action=export&key=" + encodeURIComponent(env.STATS_KEY) + "&tab=" + encodeURIComponent(imp.tab) + "&offset=" + imp.offset + "&limit=" + LIMIT;
      let page;
      try { page = await fetch(src, { redirect: "follow" }).then((r) => r.json()); }
      catch (e) { return json({ error: "Couldn't read the sheet (is the new Apps Script deployed?): " + String(e.message || e) }, 502); }
      if (!page || page.ok === false) return json({ error: "The sheet said: " + ((page && page.error) || "no data") }, 502);
      const rows = Array.isArray(page.rows) ? page.rows : [];
      const out = await statsObj.fetch("https://stats/stats/import", { method: "POST", body: JSON.stringify({ tab: imp.tab, offset: imp.offset, rows: rows, headers: page.headers || [], end: rows.length < LIMIT }) }).then((r) => r.json());
      out.total = page.total;
      return json(out);
    }

    // ---- Base44 app's casino books: /api/stats-feed. Same STATS_KEY lock as /api/stats; the Base44 feed key
    //      (secret BASE44_FEED_KEY = the STATS_FEED_KEY set in the Base44 app) never leaves this worker.
    //      Cached for 60 seconds so the page can refresh freely without hammering Base44. ----
    if (url.pathname === "/api/stats-feed") {
      const feedHeaders = { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
      const feedJson = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: feedHeaders });
      if (env.STATS_KEY && (url.searchParams.get("key") || "") !== env.STATS_KEY) return feedJson({ error: "key required" }, 401);
      if (!env.BASE44_FEED_KEY) return feedJson({ error: "add the BASE44_FEED_KEY secret to the worker (the STATS_FEED_KEY set in the Base44 app)" }, 500);
      const cacheKey = new Request("https://stats-feed.cache/base44");
      const cached = await caches.default.match(cacheKey);
      if (cached) return new Response(await cached.text(), { headers: feedHeaders });
      const feedUrl = (env.BASE44_FEED_URL || "https://vivid-baccarat-play.base44.app/api/stats-feed") + "?key=" + encodeURIComponent(env.BASE44_FEED_KEY);
      let res, text;
      try { res = await fetch(feedUrl, { headers: { Accept: "application/json" } }); text = await res.text(); }
      catch (e) { return feedJson({ error: "couldn't reach the Base44 app" }, 502); }
      let body = null; try { body = JSON.parse(text); } catch (e) {}
      if (!res.ok || !body || typeof body !== "object") return feedJson({ error: !res.ok ? "the Base44 feed answered " + res.status + (res.status === 401 || res.status === 403 ? " (check BASE44_FEED_KEY)" : "") : "the Base44 feed didn't send data yet — is the Base44 app published?" }, 502);
      ctx.waitUntil(caches.default.put(cacheKey, new Response(text, { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=60" } })));
      return new Response(text, { headers: feedHeaders });
    }

    // ---- Casino stats: /stats (page) and /api/stats (its data). Locked with ?key=... when a STATS_KEY secret is set. ----
    if (url.pathname === "/stats" || url.pathname === "/stats/" || url.pathname === "/api/stats") {
      const locked = !!env.STATS_KEY, given = url.searchParams.get("key") || "";
      if (locked && given !== env.STATS_KEY) {
        if (url.pathname === "/api/stats") return new Response(JSON.stringify({ error: "key required" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        return new Response(STATS_LOCKED_HTML, { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
      }
      if (url.pathname !== "/api/stats") return new Response(STATS_PAGE_HTML.replace("__LOCKED__", locked ? "1" : "0"), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
      if (!env.TABLES) return new Response(JSON.stringify({ error: "stats need the TABLES Durable Object binding" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const [stats, live] = await Promise.all([
        env.TABLES.get(env.TABLES.idFromName("stats")).fetch("https://stats/stats/get").then((r) => r.json()),
        env.TABLES.get(env.TABLES.idFromName("hub")).fetch("https://hub/hub/live").then((r) => r.json()).catch(() => ({ tables: [] }))
      ]);
      let meter = null; try { meter = await getMeter(env); } catch (e) {}
      return new Response(JSON.stringify({ ...stats, live: live.tables, cage: live.cage || null, meter: meter, now: Date.now() }), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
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

    // ---- Where the visitor is, roughly (Cloudflare's own lookup; no browser prompt): used only to make a new player's name ----
    if (url.pathname === "/api/place" && request.method === "GET") {
      const cf = request.cf || {};
      return new Response(JSON.stringify({ city: cf.city || "", region: cf.region || "", country: cf.country || "" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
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
      try { out.progressiveMeter = await getMeter(env); } catch (e) { out.kvReadError = String(e.message || e); }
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
            if (v.error) return json({ error: v.error, progressiveMeter: await getMeter(env) }, 400);
            await registerHit(env, v.t.hid);
          }
        }
        return json({ progressiveMeter: await getMeter(env) });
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
        try { meter = (await meterOp(env, prog ? 'add' : 'get', { amount: BET_ADD })).meter; }
        catch (e) { meter = null; meterError = String(e.message || e); }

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
      const claimKey = "claim:" + t.hid + (t.w ? ":" + t.w : "");
      if (await kv.get(claimKey)) return json({ error: "already claimed" }, 409);
      const share = t.share > 0 && t.share <= 1 ? t.share : 1;
      const amount = Number(((await registerHit(env, t.hid)) * share).toFixed(2));
      await kv.put(claimKey, addr, { expirationTtl: 60 * 60 * 24 * 90 });

      const clean = (s, n) => String(s || "").replace(/[`@*_~|>\\]/g, "").slice(0, n);
      const fmt = (cs) => cs.map((c) => `${c.color} ${c.rank}`).join(", ");
      const content =
        "🏆 **POT O' GOLD LTC CLAIM (server-verified)**" + (t.table ? " — Table " + t.table + (share < 1 ? " (split " + Math.round(1 / share) + " ways)" : "") : "") + "\n" +
        `• **Player:** ${clean(body.username, 24)} (\`${clean(body.playerId, 40)}\`)\n` +
        `• **Jackpot:** $${amount.toFixed(2)}\n` +
        `• **LTC Address:** \`${addr}\`\n` +
        `• **Player Hand:** ${fmt(player)}\n• **Banker Hand:** ${fmt(banker)}\n• **Hand ID:** \`${t.hid}\``;
      const r = await fetch(env.DISCORD_WEBHOOK, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, allowed_mentions: { parse: [] } })
      });
      if (!r.ok) { await kv.delete(claimKey); return json({ error: "notify failed" }, 502); }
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