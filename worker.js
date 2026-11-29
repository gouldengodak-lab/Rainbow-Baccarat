// Rainbow Baccarat worker: leaderboard + static assets (unchanged) + server-side dealer/claims (new).
// New bindings: secrets SHOE_KEY, TICKET_KEY, DISCORD_WEBHOOK. Reuses LEADERBOARD_KV for replay protection.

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
export async function signTicket(env, body) {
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

    // ---- Server-side dealer + prize claim verification (new) ----
    if ((url.pathname === "/api/deal" || url.pathname === "/api/claim") && request.method === "POST") {
      const json = (obj, status = 200) =>
        new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const kv = env.LEADERBOARD_KV;
      if (!kv || !env.SHOE_KEY || !env.TICKET_KEY) return json({ error: "dealer not configured" }, 500);
      const body = await request.json().catch(() => null);
      if (!body) return json({ error: "bad json" }, 400);

      if (url.pathname === "/api/deal") {
        let st = body.token ? await openToken(env, body.token) : null;
        if (!st || st.pos + PACKET > st.len - RESERVE) {
          const seed = crypto.getRandomValues(new Uint8Array(16));
          st = { seed: b64(seed), sid: hex(crypto.getRandomValues(new Uint8Array(8))), pos: 0, len: buildShoe(seed).length };
        }
        // one deal per (shoe, position): stops "peek at the cards, then re-send with a progressive bet"
        const slot = `deal:${st.sid}:${st.pos}`;
        if (await kv.get(slot)) return json({ error: "replay" }, 409);
        await kv.put(slot, body.progressive ? "1" : "0", { expirationTtl: 86400 });
        const packet = buildShoe(unb64(st.seed)).slice(st.pos, st.pos + PACKET);
        const hid = hex(crypto.getRandomValues(new Uint8Array(12)));
        const ticket = await signTicket(env, { hid, packet, prog: !!body.progressive, iat: Date.now() });
        const token = await sealToken(env, { ...st, pos: st.pos + PACKET });
        return json({ packet, token, ticket });
      }

      const t = await readTicket(env, body.ticket);
      if (!t) return json({ error: "bad ticket" }, 400);
      if (Date.now() - t.iat > TICKET_TTL_MS) return json({ error: "expired" }, 400);
      if (!t.prog) return json({ error: "no progressive bet" }, 400);
      const { player, banker } = body.hand || {};
      if (!matchesPacket(t.packet, player, banker)) return json({ error: "hand mismatch" }, 400);
      if (!isPotOfGold(player, banker)) return json({ error: "not a jackpot" }, 400);
      const addr = String(body.address || "");
      if (!/^(ltc1[a-z0-9]{20,90}|[LM3][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(addr)) return json({ error: "address" }, 400);
      if (!env.DISCORD_WEBHOOK) return json({ error: "notifier not configured" }, 500);
      if (await kv.get("claim:" + t.hid)) return json({ error: "already claimed" }, 409);
      await kv.put("claim:" + t.hid, addr, { expirationTtl: 60 * 60 * 24 * 90 });

      const clean = (s, n) => String(s || "").replace(/[`@*_~|>\\]/g, "").slice(0, n);
      const fmt = (cs) => cs.map((c) => `${c.color} ${c.rank}`).join(", ");
      const content =
        "🏆 **POT O' GOLD LTC CLAIM (server-verified)**\n" +
        `• **Player:** ${clean(body.username, 24)} (\`${clean(body.playerId, 40)}\`)\n` +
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