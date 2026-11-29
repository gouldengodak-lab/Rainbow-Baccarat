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

export default {
  async fetch(request, env) {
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
        dealerReady: !!(env.LEADERBOARD_KV && env.SHOE_KEY && env.TICKET_KEY),
        routesVersion: 3
      };
      try { out.progressiveMeter = await getMeter(env.LEADERBOARD_KV); } catch (e) { out.kvReadError = String(e.message || e); }
      try { await env.LEADERBOARD_KV.put("status_probe", String(Date.now())); out.kvWriteOk = true; }
      catch (e) { out.kvWriteOk = false; out.kvWriteError = String(e.message || e); }
      return new Response(JSON.stringify(out, null, 2), { status: 200, headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": "inline" } });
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
