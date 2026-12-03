(function(){"use strict";
/**
 * ============================================================================
 * RAINBOW BACCARAT — COMPLETE CASINO RULES ENGINE, AUDIO, FIREBASE LEADERBOARD
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. WEB AUDIO API CASINO SOUND SYNTHESIZER
// ----------------------------------------------------------------------------
class CasinoAudio {
  ctx: any;
  muted: any;
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {
      // Ignore audio context autoplay restrictions
    }
  }

  playChipClink() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [1850, 2650].forEach(function(freq, i) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.02);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.09 + i * 0.02);
        gain.gain.setValueAtTime(0.14, now + i * 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09 + i * 0.02);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.02);
        osc.stop(now + 0.1 + i * 0.02);
      }.bind(this));
    } catch (e) {}
  }

  playCardSnap() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.06;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } catch (e) {}
  }

  playSuspensePulse(pitchBoost) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const boost = pitchBoost || 0;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95 + boost * 25, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.35);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch (e) {}
  }

  /**
   * Theatrical Mini Rainbow Sweat Audio: Dual heartbeat thumps + rising spectral shimmer
   */
  playMiniRainbowSweat() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Double heartbeat pulses at 0.0s, 0.22s, 0.72s, 0.94s, 1.38s
      const beats = [0, 0.22, 0.72, 0.94, 1.38];
      beats.forEach(function(offset, i) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const startFreq = 82 + i * 11;
        osc.frequency.setValueAtTime(startFreq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.22);
        gain.gain.setValueAtTime(0.32, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      }.bind(this));

      // Rising rainbow tension shimmer sweep across 1.75 seconds
      const shimmer = this.ctx.createOscillator();
      const shimGain = this.ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(320, now);
      shimmer.frequency.exponentialRampToValueAtTime(980, now + 1.75);
      shimGain.gain.setValueAtTime(0.02, now);
      shimGain.gain.linearRampToValueAtTime(0.14, now + 1.5);
      shimGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      shimmer.connect(shimGain);
      shimGain.connect(this.ctx.destination);
      shimmer.start(now);
      shimmer.stop(now + 1.82);
    } catch (e) {}
  }

  /**
   * Theatrical Broken Rainbow Sweat Audio: Crystalline fracture chimes + deep tension pulse
   */
  playBrokenRainbowSweat() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const pulses = [0, 0.28, 0.78, 1.06, 1.48];
      pulses.forEach(function(offset, i) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(76 + i * 12, now + offset);
        osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.24);
        gain.gain.setValueAtTime(0.32, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.26);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.27);
      }.bind(this));

      // High crystalline fracture arpeggio over 1.75s
      const crystalNotes = [587.33, 783.99, 987.77, 1174.66, 1567.98];
      crystalNotes.forEach(function(freq, idx) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.32;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.28);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.31);
      }.bind(this));
    } catch (e) {}
  }

  /**
   * Escalating 4th-Card Rainbow / Double Rainbow / Pot O' Gold Sweat Audio
   * intensity: 1 = Single Hand Rainbow (10:1), 2 = Double Rainbow (100:1), 3 = Pot O' Gold Jackpot
   */
  playFourthCardRainbowSweat(intensity) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const level = intensity || 1;
    try {
      const now = this.ctx.currentTime;
      const beats = level >= 2
        ? [0, 0.20, 0.56, 0.76, 1.12, 1.32, 1.62]
        : [0, 0.24, 0.72, 0.96, 1.42];

      beats.forEach(function(offset, i) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const startFreq = (level >= 2 ? 92 : 84) + i * (level >= 2 ? 13 : 11);
        osc.frequency.setValueAtTime(startFreq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.21);
        gain.gain.setValueAtTime(level >= 2 ? 0.35 : 0.31, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.23);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      }.bind(this));

      // Rising harmonic chord shimmer over 1.85 seconds
      const startFreqs = level === 3 ? [440, 554.37, 659.25] : level === 2 ? [392, 493.88] : [330];
      startFreqs.forEach(function(baseF) {
        const shimmer = this.ctx.createOscillator();
        const shimGain = this.ctx.createGain();
        shimmer.type = 'triangle';
        shimmer.frequency.setValueAtTime(baseF, now);
        shimmer.frequency.exponentialRampToValueAtTime(baseF * 2.8, now + 1.85);
        shimGain.gain.setValueAtTime(0.015, now);
        shimGain.gain.linearRampToValueAtTime(level >= 2 ? 0.11 : 0.13, now + 1.55);
        shimGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
        shimmer.connect(shimGain);
        shimGain.connect(this.ctx.destination);
        shimmer.start(now);
        shimmer.stop(now + 1.92);
      }.bind(this));
    } catch (e) {}
  }

  playWinFanfare(big) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = big
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function(freq, idx) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = big ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.16, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.36);
      }.bind(this));
    } catch (e) {}
  }
}

const sfx = new CasinoAudio();

// ----------------------------------------------------------------------------
// 2. GAME STATE, LIVE RANKED ISOLATION & FIREBASE GLOBAL LEADERBOARD
// ----------------------------------------------------------------------------
const COLORS = ['Red', 'Blue', 'Yellow', 'Green'];
const CHIP_DENOMS = [
  { value: 1, label: '$1', bg: '#e5e7eb', ring: '#4b5563', text: '#111827', base: '#eef0f3', spot: '#8b929e', spot2: '#c9ced6', inlay: '#1e2433', ink: '#ffffff' },
  { value: 5, label: '$5', bg: '#ef4444', ring: '#991b1b', text: '#ffffff', base: '#d42a2a', spot: '#fff4e0', spot2: '#fcd34d', inlay: '#8a1414', ink: '#ffffff' },
  { value: 25, label: '$25', bg: '#16a34a', ring: '#14532d', text: '#ffffff', base: '#1f9d4c', spot: '#fb923c', spot2: '#8b5cf6', inlay: '#0f5c2b', ink: '#ffffff' },
  { value: 100, label: '$100', bg: '#18181b', ring: '#f59e0b', text: '#fbbf24', base: '#17171b', spot: '#f5c518', spot2: '#d1d5db', inlay: '#050507', ink: '#fbbf24' },
  { value: 500, label: '$500', bg: '#7e22ce', ring: '#f3e8ff', text: '#ffffff', base: '#7a24c8', spot: '#f5d0fe', spot2: '#facc15', inlay: '#3b0a6b', ink: '#ffffff' }
];
// A casino chip drawn in SVG: coloured body with edge inserts, a gold ring, and a dark inlay carrying the
// Rainbow Baccarat rainbow and the value. label '' draws a plain chip (for the lower chips in a stack).
function rbChipSvg(cs, label) {
  let v = '<circle cx="50" cy="50" r="49" fill="' + cs.base + '"/>';
  for (let i = 0; i < 8; i++) v += '<rect x="45" y="1.2" width="10" height="12" rx="1.6" fill="' + (i % 2 ? cs.spot2 : cs.spot) + '" transform="rotate(' + (i * 45 + 22.5) + ' 50 50)"/>';
  for (let i = 0; i < 24; i++) if (i % 3) v += '<rect x="49.3" y="2" width="1.4" height="5" fill="rgba(255,255,255,.28)" transform="rotate(' + (i * 15 + 22.5) + ' 50 50)"/>';
  v += '<circle cx="50" cy="50" r="40" fill="' + cs.base + '" stroke="rgba(0,0,0,.28)" stroke-width="1.2"/>' +
    '<circle cx="50" cy="50" r="38" fill="none" stroke="' + cs.spot + '" stroke-width="1" stroke-dasharray="3 3.6" opacity=".7"/>' +
    '<circle cx="50" cy="50" r="34.5" fill="none" stroke="#b8860b" stroke-width="3.6"/>' +
    '<circle cx="50" cy="50" r="34.5" fill="none" stroke="#fde68a" stroke-width="1.3"/>' +
    '<circle cx="50" cy="50" r="32.6" fill="' + cs.inlay + '"/>';
  const cy = label ? 40 : 52, rs = label ? [15, 12.6, 10.2, 7.8] : [21, 17.8, 14.6, 11.4], sw = label ? 2.1 : 2.8;
  ['#ef4444', '#facc15', '#22c55e', '#3b82f6'].forEach(function(c, i) {
    const r = rs[i]; v += '<path d="M' + (50 - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 1 ' + (50 + r) + ' ' + cy + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
  });
  if (!label) v += '<ellipse cx="50" cy="56" rx="7" ry="2.6" fill="#facc15"/><path d="M43 56 C42.5 64 57.5 64 57 56 Z" fill="#111827" stroke="#b8860b" stroke-width=".8"/>';
  else {
    // printed like a real chip: classic serif numerals, a small raised $, and a soft emboss instead of an outline
    const num = label.replace(/^\$/, ''), n = num.length + 0.55, fs = Math.min(27, 56 / (n * 0.68));
    const body = '<tspan font-size="' + (fs * 0.62).toFixed(1) + '" dy="' + (-fs * 0.3).toFixed(1) + '">$</tspan><tspan dy="' + (fs * 0.3).toFixed(1) + '">' + num + '</tspan>';
    const at = function(dx, dy, fill, extra?) {
      return '<text x="' + (50 + dx) + '" y="' + (65 + dy).toFixed(1) + '" text-anchor="middle" font-family="Cinzel,Georgia,\'Times New Roman\',serif" font-weight="900" font-size="' + fs.toFixed(1) + '" letter-spacing=".3" fill="' + fill + '"' + (extra || '') + '>' + body + '</text>';
    };
    const ink = cs.ink === '#ffffff' ? '#f6eedb' : cs.ink;
    v += at(0, 1.1, 'rgba(0,0,0,.6)') + at(0, -0.5, 'rgba(255,255,255,.22)') + at(0, 0, ink, ' opacity=".96"');
  }
  v += '<ellipse cx="40" cy="27" rx="30" ry="17" fill="#fff" opacity=".06" transform="rotate(-25 40 27)"/>' +
    '<circle cx="50" cy="50" r="48.6" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>';
  return '<svg class="rb-chip" viewBox="0 0 100 100" aria-hidden="true" style="width:100%;height:100%;display:block;overflow:visible">' + v + '</svg>';
}
function rbChipLayer(cs, label, style) {   // one chip, 28px, for stacks on the felt
  return '<div style="position:absolute;width:28px;height:28px;border-radius:50%;filter:drop-shadow(0 1.5px 1.2px rgba(0,0,0,.55));' + (style || '') + '">' + rbChipSvg(cs, label) + '</div>';
}

const HANDLE_ADJECTIVES = ['Royal', 'Golden', 'Lucky', 'Prism', 'Ace', 'Velvet', 'Neon', 'Crimson', 'Emerald', 'HighRoller'];
const HANDLE_NOUNS = ['Rainbow', 'King', 'Queen', 'Dragon', 'Viper', 'Phoenix', 'Shark', 'Baron', 'Fox', 'Legend'];

interface GameState {
  balance: number;
  progressiveMeter: number;
  selectedChip: number;
  isDealing: boolean;
  shoe: any;
  cutCardRemaining: number;
  bets: Record<string, number>;
  lastBets: Record<string, number> | null;
  playerHand: any;
  bankerHand: any;
  handHistory: any;
  auditFilter: string;
  lastSimRun: any;
  speedIndex: number;
  username: string;
  playerDocId: string;
  liveEligibleBalance: number;
  livePeakBalance: number;
  liveNetProfit: number;
  liveBestHandWin: number;
  liveHandsCount: number;
  leaderboardEntries: any;
  leaderboardSortBy: string;
  firebaseReady: boolean;
  betChips?: any;
  lastBetChips?: any;
  serverShoeLeft?: any;
}
const state: GameState = {
  balance: 1000.00,
  progressiveMeter: 5000.00,
  selectedChip: 5,
  isDealing: false,
  shoe: [],
  cutCardRemaining: 336,
  bets: {
    player: 0,
    banker: 0,
    tie: 0,
    naturalTie: 0,
    brokenRainbow: 0,
    miniRainbow: 0,
    playerRainbow: 0,
    bankerRainbow: 0,
    doubleRainbow: 0,
    progressive: 0
  },
  lastBets: null,
  playerHand: [],
  bankerHand: [],
  handHistory: [],
  auditFilter: 'ALL',
  lastSimRun: null,

  // Play Speed Control (0.5x = Slow, 1x = Normal, 1.5x = Fast, 2x = Turbo, 3x = Hyper)
  speedIndex: 1,

  // Player Profile & Strict Live-Only High Score Tracking
  username: '',
  playerDocId: '',
  liveEligibleBalance: 1000.00,
  livePeakBalance: 1000.00,
  liveNetProfit: 0.00,
  liveBestHandWin: 0.00,
  liveHandsCount: 0,
  leaderboardEntries: [],
  leaderboardSortBy: 'peakBalance',
  firebaseReady: false
};

// Multiplayer table state (see "MULTIPLAYER TABLE MODE" near the bottom of this script).
// In production set this to your table server, e.g. 'wss://tables.example.com/mp'.
// Leave '' to use  ws(s)://<same host>/mp  (or ?mp=wss://... in the page URL for testing).
const MP_SERVER_URL = '';
interface MPState {
  brailURL?: string; gl?: boolean; glOff?: boolean; floor3d?: any;
  active: boolean;
  pendingJoin: boolean;
  connected: boolean;
  left: boolean;
  ws: any;
  seat: number;
  tableId: number;
  maxSeats: number;
  players: any;
  phase: string;
  deadline: number;
  round: number;
  shoeLeft: number;
  packet: any;
  dealGo: boolean;
  pending: any;
  lastSent: any;
  betTimer: any;
  retries: number;
  connTimer: any;
  tick: any;
  bettors: any;
  seen: any;
  seenInit: boolean;
  toast: any;
  toastUntil: number;
  n: number;
  view: string;
  zoom: string;
  slots: any;
  lastSeat: number;
  ghostTpl: any;
  beadDue?: any;
  boardKey?: any;
  cam?: any;
  camWasSeated?: any;
  chat?: any;
  chatLast?: any;
  chatOn?: any;
  chatReady?: any;
  closeTimers?: any;
  closeView?: any;
  closing?: any;
  coAnims?: any;
  coTimer?: any;
  deckQ?: any;
  deckRaf?: any;
  deckShown?: any;
  emOff?: any;
  fromIntro?: any;
  fuse?: any;
  fuseOn?: any;
  fxHold?: any;
  gone?: any;
  introGoing?: any;
  introHome?: any;
  introResize?: any;
  introUsed?: any;
  introZoom?: any;
  keep?: any;
  lastWin?: any;
  muted?: any;
  oldServer?: any;
  ovLbl?: any;
  overShown?: any;
  progHome?: any;
  progShare?: any;
  railRGB?: any;
  rbarDl?: any;
  rbarF?: any;
  rbarLen?: any;
  rbarMap?: any;
  rbarOn?: any;
  rbarRaf?: any;
  rbarStart?: any;
  ready?: any;
  road?: any;
  scriptBot?: any;
  shoeId?: any;
  shoePrev?: any;
  sitPending?: any;
  snap?: any;
  stageInit?: any;
  ticket?: any;
  tiltT?: any;
  trayOver?: any;
  trayPlan?: any;
  trayQ?: any;
  traySettled?: any;
  trayTimer?: any;
  trayWait?: any;
  tubes?: any;
  tubesShown?: any;
  unread?: any;
  w10?: any;
  w5?: any;
  warnS?: any;
  wcT?: any;
  winAnims?: any;
  winTimer?: any;
}
const MP: MPState = {
  active: false, pendingJoin: false, connected: false, left: false, ws: null,
  seat: -1, tableId: 0, maxSeats: 6, players: [],
  phase: 'idle', deadline: 0, round: 0, shoeLeft: 336, packet: null,
  dealGo: false, pending: null, lastSent: null, betTimer: null, retries: 0,
  connTimer: null, tick: null,
  bettors: [], seen: {}, seenInit: false, toast: null, toastUntil: 0,
  n: 0, view: 'ov', zoom: 'near', slots: null, lastSeat: -1, ghostTpl: null
};

const PLAY_SPEEDS = [
  { label: '0.5x', mult: 0.5, title: 'Slow Motion (0.5x)' },
  { label: '1x', mult: 1.0, title: 'Normal Casino Speed (1x)' },
  { label: '1.5x', mult: 1.5, title: 'Fast Deal (1.5x)' },
  { label: '2x', mult: 2.0, title: 'Turbo Speed (2x)' },
  { label: '3x', mult: 3.0, title: 'Hyper Speed (3x)' }
];

function getSpeedMultiplier() {
  if (MP.active) return 1;   // everyone at a table deals at the same pace
  return (PLAY_SPEEDS[state.speedIndex] || PLAY_SPEEDS[1]).mult;
}

function cyclePlaySpeed() {
  state.speedIndex = (state.speedIndex + 1) % PLAY_SPEEDS.length;
  const spd = PLAY_SPEEDS[state.speedIndex];
  try {
    window.localStorage.setItem('rb_play_speed_idx', String(state.speedIndex));
  } catch (e) {}
  updateSpeedButtonUI();
  sfx.playChipClink();
  setBanner('PLAY SPEED SET TO ' + spd.label + ' (' + spd.title.toUpperCase() + ')', true);
}

function updateSpeedButtonUI() {
  const btn = document.getElementById('btn-speed');
  if (!btn) return;
  const spd = PLAY_SPEEDS[state.speedIndex] || PLAY_SPEEDS[1];
  btn.textContent = '⚡' + spd.label;
  btn.title = 'Play Speed: ' + spd.title + ' (Tap to change)';
}

let currentFirebaseUser = null;
const LEADERBOARD_ENDPOINTS = [
  '/api/leaderboard',
  'https://rainbowbaccarat.com/api/leaderboard'
];
const LOCAL_LEADERBOARD_CACHE_KEY = 'rb_global_leaderboard_cache_v3';
const PROGRESSIVE_ENDPOINTS = [
  '/api/progressive',
  'https://rainbowbaccarat.com/api/progressive'
];
const LOCAL_PROGRESSIVE_CACHE_KEY = 'rb_global_progressive_v1';
const PROGRESSIVE_BASE_SEED = 5000.00;

function generateRandomHandle() {
  const adj = HANDLE_ADJECTIVES[Math.floor(Math.random() * HANDLE_ADJECTIVES.length)];
  const noun = HANDLE_NOUNS[Math.floor(Math.random() * HANDLE_NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return (adj + noun + num).slice(0, 18);
}

function sanitizeUsername(raw) {
  if (!raw) return '';
  return String(raw).replace(/[^a-zA-Z0-9_ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
}

function getOrCreateLocalPlayerId() {
  try {
    let id = window.localStorage.getItem('rb_player_uid');
    if (!id) {
      id = 'plr_' + (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
      window.localStorage.setItem('rb_player_uid', id);
    }
    return id;
  } catch (e) {
    // Incognito strict storage fallback: keep stable ID in memory for this tab session
    if (!state.playerDocId) {
      state.playerDocId = 'plr_incog_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }
    return state.playerDocId;
  }
}

function loadSavedUsername() {
  try {
    return sanitizeUsername(window.localStorage.getItem('rb_player_username') || '');
  } catch (e) {
    return '';
  }
}

// A new player's name: where they are + an alliterative casino nickname + their device + a number, e.g.
// "Vegas Viper iPhone 7" or "Seattle Shark Pixel 42". Browsers never reveal a device's own name ("Ryan's iPhone"), so its
// type is the closest we can get; the city comes from Cloudflare (/api/place), so there is no location prompt.
// Names are capped at 18 letters, digits and spaces; players can rename from the top bar.
const RB_CITY_NICK: Record<string, string> = {
  'los angeles': 'LA', 'new york': 'NYC', 'san francisco': 'SF', 'las vegas': 'Vegas', 'philadelphia': 'Philly',
  'chicago': 'ChiTown', 'washington': 'DC', 'atlanta': 'ATL', 'houston': 'HTown', 'sacramento': 'Sactown',
  'oakland': 'Oaktown', 'new orleans': 'NOLA', 'boston': 'Beantown', 'dallas': 'Big D', 'detroit': 'Motown',
  'phoenix': 'PHX', 'san diego': 'SD', 'salt lake city': 'SLC', 'minneapolis': 'Mpls', 'atlantic city': 'AC',
  'san antonio': 'San Antone', 'saint louis': 'STL', 'st louis': 'STL', 'kansas city': 'KC', 'oklahoma city': 'OKC'
};
const RB_NICKS: Record<string, string[]> = {
  A: ['Ace', 'Ace High'], B: ['Baller', 'Big Shot', 'Boss'], C: ['Champ', 'Card Shark'], D: ['Dealer', 'Diamond'],
  E: ['Eagle'], F: ['Falcon', 'Fox'], G: ['Gambler', 'Gold'], H: ['High Roller', 'Hustler'], I: ['Icon'],
  J: ['Jackpot', 'Joker'], K: ['Kingpin'], L: ['Legend', 'Lucky'], M: ['Maverick', 'Mogul'], N: ['Natural', 'Ninja'],
  O: ['Outlaw'], P: ['Phoenix', 'Player'], Q: ['Quickdraw'], R: ['Rainbow', 'Rebel', 'Rocket'], S: ['Shark', 'Shooter'],
  T: ['Titan', 'Tycoon'], U: ['Unicorn'], V: ['Viper', 'VIP'], W: ['Whale', 'Wildcard'], X: ['X Factor'], Y: ['Yeti'],
  Z: ['Zephyr']
};
function rbPick<T>(a: T[]): T { return a[Math.floor(Math.random() * a.length)]; }
function deviceKind() {
  const ua = navigator.userAgent || '';
  let kind = '';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) kind = 'iPad';
  else if (/iPhone|iPod/.test(ua)) kind = 'iPhone';
  else if (/Android/.test(ua)) {
    const m = /Android[^;)]*;\s*([^;)]+?)\s*(?:Build|\))/.exec(ua), model = m ? m[1].trim() : '';
    if (/^Pixel/i.test(model)) kind = 'Pixel';
    else if (/^SM-/i.test(model)) kind = 'Galaxy';
    else kind = 'Android';
  }
  else if (/Macintosh/.test(ua)) kind = 'Mac';
  else if (/Windows/.test(ua)) kind = 'PC';
  else if (/CrOS/.test(ua)) kind = 'Chromebook';
  else if (/Linux/.test(ua)) kind = 'Linux';
  return sanitizeUsername(kind).slice(0, 12) || 'Player';
}
function funHandle(place?: string) {
  const dev = deviceKind(), n = String(1 + Math.floor(Math.random() * 99));
  const plain = String(place || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // São Paulo -> Sao Paulo
  const full = sanitizeUsername(plain), key = full.toLowerCase().replace(/\./g, '');
  const cities = [];   // the shortest way of saying the place comes last
  if (full) {
    if (RB_CITY_NICK[key]) cities.push(RB_CITY_NICK[key]);
    cities.push(full);
    const words = full.split(' ');
    if (words.length > 1) cities.push(words.map(function(w) { return w[0]; }).join('').toUpperCase());   // Fort Worth -> FW
  }
  const fits = function(s) { return s.length <= 18 ? s : ''; };
  // the nickname blended into the device when room is short: iPhone -> "iViper", others -> "PixelViper"
  const mash = function(k) { const w = k.replace(/ /g, ''); return dev === 'iPhone' ? 'i' + w : dev + w; };
  for (const c of cities) {
    const nicks = (RB_NICKS[c[0].toUpperCase()] || RB_NICKS.L).slice().sort(function() { return Math.random() - 0.5; });
    for (const k of nicks) { const s = fits(c + ' ' + k + ' ' + dev + ' ' + n); if (s) return s; }   // "LA Lucky iPhone 57"
    for (const k of nicks) { const s = fits(c + ' ' + mash(k) + ' ' + n); if (s) return s; }          // "Vegas iViper 7"
  }
  for (const c of cities) { const s = fits(c + ' ' + dev + ' ' + n); if (s) return s; }
  // no place (or nothing fits): the device's own alliteration, e.g. "iPhone Icon 7", "Pixel Phoenix 42"
  const k = rbPick(RB_NICKS[dev[0].toUpperCase()] || RB_NICKS.L);
  return fits(dev + ' ' + k + ' ' + n) || (dev + ' ' + n);
}
function deviceHandle() { return funHandle(''); }

let rbNewPlayer = false;   // true on a player's very first visit (they get the tutorial offer)
let rbRenaming = false;    // the name box is open to change the name, not to pick one before playing

function persistUsernameLocally(name) {
  try {
    window.localStorage.setItem('rb_player_username', name);
  } catch (e) {}
}

function loadCachedLeaderboard() {
  try {
    const raw = window.localStorage.getItem(LOCAL_LEADERBOARD_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCachedLeaderboard(entries) {
  try {
    window.localStorage.setItem(LOCAL_LEADERBOARD_CACHE_KEY, JSON.stringify(entries.slice(0, 250)));
  } catch (e) {}
}

function setDatabaseConnectionUI(isConnected, detailText) {
  const statusEl = document.getElementById('lb-sync-status');
  const dotEl = document.getElementById('lb-sync-dot');
  const liveBadge = document.getElementById('hud-live-status');

  if (isConnected) {
    state.firebaseReady = true;
    if (statusEl) {
      statusEl.textContent = detailText || '🌐 Live Global KV Database Connected';
      statusEl.className = 'text-emerald-300 font-bold';
    }
    if (dotEl) {
      dotEl.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
    }
    if (liveBadge) {
      liveBadge.className = 'flex items-center gap-1 bg-emerald-950/85 border border-emerald-400/50 rounded-full px-2 py-0.5 text-[8.5px] font-black text-emerald-300 shrink-0';
      liveBadge.innerHTML = '<span>🌐 LIVE DB</span>';
    }
  } else {
    state.firebaseReady = false;
    if (statusEl) {
      statusEl.textContent = detailText || 'Local Leaderboard Mode (Offline Sync Ready)';
      statusEl.className = 'text-amber-300 font-bold';
    }
    if (dotEl) {
      dotEl.className = 'w-2 h-2 rounded-full bg-amber-400';
    }
  }
}

async function requestLeaderboardDatabase(method, payload?) {
  const cacheBust = '?t=' + Date.now() + '&r=' + Math.random().toString(36).slice(2, 7);
  let lastError = null;

  for (let i = 0; i < LEADERBOARD_ENDPOINTS.length; i++) {
    const baseUrl = LEADERBOARD_ENDPOINTS[i];
    if (i > 0 && window.location && window.location.hostname === 'rainbowbaccarat.com') {
      continue;
    }

    try {
      const options: RequestInit = {
        method: method,
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        }
      };

      if (method === 'POST' && payload) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(payload);
      }

      const res = await fetch(baseUrl + cacheBust, options);
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Non-JSON response from ' + baseUrl);
      }

      const data = await res.json();
      const entries = Array.isArray(data) ? data : (Array.isArray(data.scores) ? data.scores : null);
      if (!entries) {
        throw new Error('Invalid leaderboard payload');
      }

      return entries;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('All leaderboard endpoints unreachable');
}

function hydrateMyStatsFromServer(entries) {
  const myId = state.playerDocId || getOrCreateLocalPlayerId();
  const existingMe = entries.find(function(e) {
    return e.id === myId || e.playerId === myId;
  });

  if (existingMe) {
    if (Number(existingMe.peakBalance || 0) > state.livePeakBalance) {
      state.livePeakBalance = Number(existingMe.peakBalance);
    }
    if (Number(existingMe.bestHandWin || 0) > state.liveBestHandWin) {
      state.liveBestHandWin = Number(existingMe.bestHandWin);
    }
    if (Number(existingMe.handsPlayed || 0) > state.liveHandsCount) {
      state.liveHandsCount = Number(existingMe.handsPlayed);
      state.liveNetProfit = Number(existingMe.netProfit || 0);
      state.liveEligibleBalance = Number(existingMe.currentBalance || 1000);
    }
  }
}

function upsertLocalLeaderboardEntry() {
  if (!state.username) return;
  const docId = (currentFirebaseUser && currentFirebaseUser.uid) || state.playerDocId || getOrCreateLocalPlayerId();
  state.playerDocId = docId;

  const entry = {
    id: docId,
    playerId: docId,
    username: state.username,
    peakBalance: Number(state.livePeakBalance.toFixed(2)),
    currentBalance: Number(state.liveEligibleBalance.toFixed(2)),
    netProfit: Number(state.liveNetProfit.toFixed(2)),
    bestHandWin: Number(state.liveBestHandWin.toFixed(2)),
    handsPlayed: state.liveHandsCount,
    updatedAt: Date.now()
  };

  const idx = state.leaderboardEntries.findIndex(function(e) {
    return e.id === docId || e.playerId === docId;
  });
  if (idx >= 0) {
    state.leaderboardEntries[idx] = Object.assign({}, state.leaderboardEntries[idx], entry);
  } else {
    state.leaderboardEntries.push(entry);
  }
  saveCachedLeaderboard(state.leaderboardEntries);
}

/**
 * Saves current player score to the Global KV Database and refreshes all rankings
 */
function syncPlayerScoreToCloud() {
  if (MP.active) return;   // multiplayer is play-money: never touches the global leaderboard
  upsertLocalLeaderboardEntry();
  updateMyLeaderboardSummaryUI();
  updateTopLeaderTicker();

  if (!state.username) return;
  const docId = state.playerDocId || getOrCreateLocalPlayerId();
  state.playerDocId = docId;

  requestLeaderboardDatabase('POST', {
    playerId: docId,
    username: state.username,
    peakBalance: Number(state.livePeakBalance.toFixed(2)),
    currentBalance: Number(state.liveEligibleBalance.toFixed(2)),
    netProfit: Number(state.liveNetProfit.toFixed(2)),
    bestHandWin: Number(state.liveBestHandWin.toFixed(2)),
    handsPlayed: state.liveHandsCount
  })
    .then(function(entries) {
      state.leaderboardEntries = entries;
      hydrateMyStatsFromServer(entries);
      saveCachedLeaderboard(state.leaderboardEntries);
      updateTopLeaderTicker();
      updateMyLeaderboardSummaryUI();
      renderLeaderboardModal();
      setDatabaseConnectionUI(true, '🌐 Live Global KV Synced • ' + entries.length + ' Players');
    })
    .catch(function(err) {
      console.warn('Global DB write retry scheduled:', err);
      setDatabaseConnectionUI(false, 'Offline / API Route Unreachable • Retrying...');
    });
}

function manualRefreshLeaderboard() {
  setDatabaseConnectionUI(false, 'Fetching Live Global Standings...');

  requestLeaderboardDatabase('GET')
    .then(function(entries) {
      state.leaderboardEntries = entries;
      hydrateMyStatsFromServer(entries);
      if (state.username && state.liveHandsCount > 0) {
        upsertLocalLeaderboardEntry();
      }
      saveCachedLeaderboard(state.leaderboardEntries);
      updateTopLeaderTicker();
      updateMyLeaderboardSummaryUI();
      renderLeaderboardModal();
      setDatabaseConnectionUI(true, '🌐 Live Global KV Synced • ' + entries.length + ' Players');
    })
    .catch(function(err) {
      console.warn('Manual refresh failed:', err);
      renderLeaderboardModal();
      setDatabaseConnectionUI(false, 'API Unreachable — Verify Worker Route /api/leaderboard');
    });
}

function initFirebaseLeaderboard() {
  state.playerDocId = getOrCreateLocalPlayerId();
  state.leaderboardEntries = loadCachedLeaderboard();
  updateTopLeaderTicker();
  updateMyLeaderboardSummaryUI();

  // Immediately pull fresh live standings from the global database on boot (including Incognito)
  requestLeaderboardDatabase('GET')
    .then(function(entries) {
      state.leaderboardEntries = entries;
      hydrateMyStatsFromServer(entries);
      saveCachedLeaderboard(state.leaderboardEntries);
      updateTopLeaderTicker();
      updateMyLeaderboardSummaryUI();
      renderLeaderboardModal();
      setDatabaseConnectionUI(true, '🌐 Live Global KV Synced • ' + entries.length + ' Players');
    })
    .catch(function(err) {
      console.warn('Initial live DB fetch failed, retrying in 2s:', err);
      setDatabaseConnectionUI(false, 'Connecting to Global Leaderboard...');
      setTimeout(manualRefreshLeaderboard, 2000);
    });

  // Live polling every 12 seconds so any device sees new scores automatically
  setInterval(function() {
    if (document.hidden) return;
    requestLeaderboardDatabase('GET')
      .then(function(entries) {
        state.leaderboardEntries = entries;
        hydrateMyStatsFromServer(entries);
        saveCachedLeaderboard(state.leaderboardEntries);
        updateTopLeaderTicker();
        updateMyLeaderboardSummaryUI();
        setDatabaseConnectionUI(true, '🌐 Live Global KV Synced • ' + entries.length + ' Players');
        const modal = document.getElementById('leaderboard-modal');
        if (modal && !modal.classList.contains('hidden')) {
          renderLeaderboardModal();
        }
      })
      .catch(function() {});
  }, 12000);
}

function loadCachedProgressiveMeter() {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROGRESSIVE_CACHE_KEY);
    if (!raw) return PROGRESSIVE_BASE_SEED;
    const val = Number(raw);
    return Number.isFinite(val) && val >= PROGRESSIVE_BASE_SEED ? Number(val.toFixed(2)) : PROGRESSIVE_BASE_SEED;
  } catch (e) {
    return PROGRESSIVE_BASE_SEED;
  }
}

function saveCachedProgressiveMeter(amount) {
  try {
    const clean = Number.isFinite(Number(amount)) && Number(amount) >= PROGRESSIVE_BASE_SEED
      ? Number(amount).toFixed(2)
      : PROGRESSIVE_BASE_SEED.toFixed(2);
    window.localStorage.setItem(LOCAL_PROGRESSIVE_CACHE_KEY, clean);
  } catch (e) {}
}

function applyProgressiveMeterValue(amount) {
  const val = Number(amount);
  if (!Number.isFinite(val) || val < PROGRESSIVE_BASE_SEED) return;
  state.progressiveMeter = Number(val.toFixed(2));
  saveCachedProgressiveMeter(state.progressiveMeter);
  const el = document.getElementById('hud-progressive');
  if (el) el.textContent = formatMoney(state.progressiveMeter);
}

async function requestProgressiveDatabase(method, payload?) {
  const cacheBust = '?t=' + Date.now() + '&r=' + Math.random().toString(36).slice(2, 7);
  let lastError = null;

  for (let i = 0; i < PROGRESSIVE_ENDPOINTS.length; i++) {
    const baseUrl = PROGRESSIVE_ENDPOINTS[i];
    if (i > 0 && window.location && window.location.hostname === 'rainbowbaccarat.com') {
      continue;
    }

    try {
      const options: RequestInit = {
        method: method,
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        }
      };

      if (method === 'POST' && payload) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(payload);
      }

      const res = await fetch(baseUrl + cacheBust, options);
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Non-JSON response from ' + baseUrl);
      }

      const data = await res.json();
      const meter = data && (data.progressiveMeter !== undefined ? data.progressiveMeter : data.amount);
      if (!Number.isFinite(Number(meter))) {
        throw new Error('Invalid progressive payload');
      }

      return Number(Number(meter).toFixed(2));
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('All progressive endpoints unreachable');
}

function syncProgressiveBetToCloud(deltaAmount) {
  // The server adds the progressive contribution itself when it deals a progressive hand (/api/deal).
  saveCachedProgressiveMeter(state.progressiveMeter);
}

function syncProgressiveHitToCloud(wonAmount, resetAmount) {
  const targetReset = Number(resetAmount || PROGRESSIVE_BASE_SEED);
  applyProgressiveMeterValue(targetReset);
  const docId = state.playerDocId || getOrCreateLocalPlayerId();
  requestProgressiveDatabase('POST', {
    action: 'hit',
    ticket: serverTicket,
    hand: { player: state.playerHand.slice(), banker: state.bankerHand.slice() },
    playerId: docId,
    username: state.username || 'GuestPlayer'
  })
    .then(function(serverMeter) {
      applyProgressiveMeterValue(serverMeter);
    })
    .catch(function(err) {
      console.warn('Global progressive reset sync deferred:', err);
    });
}


// Paste your Discord channel Webhook URL below to receive instant LTC claim alerts:
// Same-origin Worker routes /api/deal and /api/claim. The Discord webhook lives only on the server.
const GAME_API = '/api';
// Google Apps Script web app that appends each settled hand to a Google Sheet.
const HAND_SHEET_URL = '';   // off: every hand is logged by the worker instead (single-player via /api/log, multiplayer by the table server)
let serverShoeToken = null, serverPacket = null, serverTicket = null;

async function requestServerDeal() {
  serverPacket = null; serverTicket = null;
  if (MP.active) {   // the table server dealt these cards for everyone
    serverPacket = MP.packet ? MP.packet.map(function(c) { return Object.assign({}, c); }) : null;
    serverTicket = MP.ticket || null;   // only sent to you when you won (part of) the jackpot
    return;
  }
  if (location.protocol === 'file:') return;           // opened as a local file -> practice mode
  const hadShoe = !!serverShoeToken;
  const ctl = new AbortController();
  const timer = setTimeout(function() { ctl.abort(); }, 5000);
  try {
    const res = await fetch(GAME_API + '/deal', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({
        token: serverShoeToken, progressive: state.bets.progressive === 1,
        bets: Object.assign({}, state.bets),   // lets the server keep this shoe's stats
        playerId: state.playerDocId || getOrCreateLocalPlayerId(), username: state.username || 'GuestPlayer'
      })
    });
    if (res.status === 409) serverShoeToken = null;
    if (!res.ok) throw new Error('deal ' + res.status);
    const d = await res.json();
    serverShoeToken = d.token; serverPacket = d.packet; serverTicket = d.ticket;
    state.serverShoeLeft = typeof d.shoeLeft === 'number' ? d.shoeLeft : null;
    if (d.meter !== null && d.meter !== undefined) applyProgressiveMeterValue(d.meter);
    if (hadShoe && d.newShoe && d.newShoe.created) { clearTimeout(timer); await playShuffleFx(5000); }   // last shoe ran out
  } catch (e) {
    serverPacket = null; serverTicket = null;           // practice mode: local shuffle, no prize eligibility
    state.serverShoeLeft = null;
  } finally { clearTimeout(timer); }
}
// Leaving the page hands this single-player shoe back to the server's queue for the next player.
window.addEventListener('pagehide', function() {
  if (!serverShoeToken || MP.active || !navigator.sendBeacon) return;
  try { navigator.sendBeacon(GAME_API + '/deal/release', JSON.stringify({ token: serverShoeToken })); } catch (e) {}
});
const LOCAL_LTC_CLAIMS_KEY = 'rb_ltc_claims_v1';
let pendingLtcClaimContext = null;

function sha256Bytes(bytes) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const len = bytes.length;
  const bitLen = len * 8;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, H[i], false);
  return out;
}

function decodeBase58(str) {
  const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const bytes = [0];
  for (let i = 0; i < str.length; i++) {
    const val = ALPHABET.indexOf(str[i]);
    if (val < 0) return null;
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < str.length && str[i] === '1'; i++) bytes.push(0);
  return new Uint8Array(bytes.reverse());
}

function bech32Polymod(values) {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (let i = 0; i < values.length; i++) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ values[i];
    for (let j = 0; j < 5; j++) {
      if ((top >> j) & 1) chk ^= GEN[j];
    }
  }
  return chk;
}

function validateLitecoinAddress(rawInput) {
  const addr = String(rawInput || '').trim();
  if (!addr) return { valid: false, error: 'Please enter a Litecoin address.' };
  if (addr.length < 26 || addr.length > 90) {
    return { valid: false, error: 'Address length is invalid for Litecoin.' };
  }

  // Bech32 / Bech32m (ltc1...)
  const lower = addr.toLowerCase();
  if (lower.startsWith('ltc1')) {
    if (addr !== lower && addr !== addr.toUpperCase()) {
      return { valid: false, error: 'Mixed-case Bech32 addresses are invalid.' };
    }
    const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    const dataPart = lower.slice(4);
    if (dataPart.length < 7) return { valid: false, error: 'Bech32 address is too short.' };
    const data = [];
    for (let i = 0; i < dataPart.length; i++) {
      const idx = CHARSET.indexOf(dataPart[i]);
      if (idx < 0) return { valid: false, error: 'Bech32 address contains invalid characters.' };
      data.push(idx);
    }
    const hrpExpanded = [108 >> 5, 116 >> 5, 99 >> 5, 0, 108 & 31, 116 & 31, 99 & 31];
    const polymod = bech32Polymod(hrpExpanded.concat(data));
    const witnessVer = data[0];
    const expectedConst = witnessVer === 0 ? 1 : 0x2bc830a3;
    if (polymod !== expectedConst) {
      return { valid: false, error: 'Invalid Litecoin Bech32 checksum. Check for typos.' };
    }
    const progLen5Bit = data.length - 7;
    if (witnessVer === 0 && progLen5Bit !== 32 && progLen5Bit !== 52) {
      return { valid: false, error: 'Invalid SegWit v0 witness program length.' };
    }
    if (witnessVer === 1 && progLen5Bit !== 52) {
      return { valid: false, error: 'Invalid Taproot witness program length.' };
    }
    return {
      valid: true,
      address: lower,
      type: witnessVer === 0 ? 'Native SegWit (Bech32)' : 'Taproot (Bech32m)'
    };
  }

  // Legacy P2PKH (L...) or P2SH (M... / 3...)
  if (!/^[LM3][1-9A-HJ-NP-Za-km-z]+$/.test(addr)) {
    return { valid: false, error: 'Must start with ltc1 (SegWit), L (Legacy), or M / 3 (P2SH).' };
  }
  const decoded = decodeBase58(addr);
  if (!decoded || decoded.length !== 25) {
    return { valid: false, error: 'Invalid Base58Check length for Litecoin.' };
  }
  const version = decoded[0];
  if (version !== 48 && version !== 50 && version !== 5) {
    return { valid: false, error: 'Unsupported Litecoin address version.' };
  }
  const payload = decoded.slice(0, 21);
  const checksum = decoded.slice(21);
  const hash = sha256Bytes(sha256Bytes(payload));
  for (let i = 0; i < 4; i++) {
    if (checksum[i] !== hash[i]) {
      return { valid: false, error: 'Invalid Litecoin Base58Check checksum. Check for typos.' };
    }
  }
  const typeLabel = version === 48 ? 'Legacy P2PKH (L)' : 'P2SH (M/3)';
  return { valid: true, address: addr, type: typeLabel };
}

function showLtcModalStep(stepId) {
  ['ltc-step-offer', 'ltc-step-input', 'ltc-step-confirm', 'ltc-step-done'].forEach(function(id) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', id !== stepId);
  });
}

function openLtcPrizeClaimModal(outcome, ticket) {
  pendingLtcClaimContext = {
    ticket: ticket,
    jackpotAmount: Number(outcome.jackpotWonAmount || 5000),
    pScore: outcome.pScore,
    bScore: outcome.bScore,
    playerCards: state.playerHand.slice(),
    bankerCards: state.bankerHand.slice(),
    validatedAddress: '',
    addressType: ''
  };
  document.getElementById('ltc-jackpot-amount').textContent = formatMoney(pendingLtcClaimContext.jackpotAmount);
  document.getElementById('ltc-address-input').value = '';
  const msgEl = document.getElementById('ltc-validation-msg');
  msgEl.className = 'hidden rounded-xl px-3 py-2 text-[11px] font-bold';
  msgEl.textContent = '';
  showLtcModalStep('ltc-step-offer');

  const modal = document.getElementById('ltc-claim-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeLtcPrizeClaimModal() {
  const modal = document.getElementById('ltc-claim-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function submitLtcPrizeClaim() {
  if (!pendingLtcClaimContext || !pendingLtcClaimContext.validatedAddress) return;
  const confirmBtn = document.getElementById('ltc-btn-confirm');
  confirmBtn.disabled = true;
  confirmBtn.textContent = 'Submitting...';

  const payload = {
    playerId: state.playerDocId || getOrCreateLocalPlayerId(),
    username: state.username || 'GuestPlayer',
    ltcAddress: pendingLtcClaimContext.validatedAddress,
    addressType: pendingLtcClaimContext.addressType,
    jackpotAmount: pendingLtcClaimContext.jackpotAmount,
    playerCards: pendingLtcClaimContext.playerCards,
    bankerCards: pendingLtcClaimContext.bankerCards,
    claimedAt: new Date().toISOString()
  };

  try {
    const existing = JSON.parse(window.localStorage.getItem(LOCAL_LTC_CLAIMS_KEY) || '[]');
    existing.unshift(payload);
    window.localStorage.setItem(LOCAL_LTC_CLAIMS_KEY, JSON.stringify(existing.slice(0, 20)));
  } catch (e) {}

  let synced = false;
  try {
    const res = await fetch(GAME_API + '/claim', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticket: pendingLtcClaimContext.ticket,
        hand: { player: payload.playerCards, banker: payload.bankerCards },
        address: payload.ltcAddress, username: payload.username, playerId: payload.playerId
      })
    });
    synced = res.ok;
  } catch (e) {}

  confirmBtn.disabled = false;
  confirmBtn.textContent = 'Confirm & Claim';

  const statusEl = document.getElementById('ltc-done-status');
  statusEl.textContent = synced
    ? '✅ Your Litecoin prize claim has been submitted! Payout will be sent manually after verification.'
    : '⚠️ Claim could not be verified by the server (already claimed, expired, or offline). Your address was saved on this device only.';
  document.getElementById('ltc-done-address').textContent = payload.ltcAddress;
  showLtcModalStep('ltc-step-done');
}

const VISIT_ENDPOINTS = [
  '/api/visits',
  'https://rainbowbaccarat.com/api/visits'
];
const LOCAL_VISITOR_COUNT_KEY = 'rb_visitor_count_v1';

function renderVisitorCount(count) {
  const el = document.getElementById('hud-visitor-count');
  if (!el) return;
  const num = Math.max(1, Number(count) || 1);
  el.textContent = num.toLocaleString('en-US');
}

async function requestVisitsDatabase(method) {
  const cacheBust = '?t=' + Date.now() + '&r=' + Math.random().toString(36).slice(2, 7);
  for (let i = 0; i < VISIT_ENDPOINTS.length; i++) {
    const baseUrl = VISIT_ENDPOINTS[i];
    if (i > 0 && window.location && window.location.hostname === 'rainbowbaccarat.com') continue;
    try {
      const res = await fetch(baseUrl + cacheBust, {
        method: method,
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }
      });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;
      const data = await res.json();
      const count = data && (data.visits !== undefined ? data.visits : data.count);
      if (Number.isFinite(Number(count)) && Number(count) > 0) {
        return Number(count);
      }
    } catch (e) {}
  }

  throw new Error('Visits endpoint unreachable');
}

function initVisitorCounter() {
  let localCount = 1;
  try {
    const saved = parseInt(window.localStorage.getItem(LOCAL_VISITOR_COUNT_KEY) || '0', 10);
    if (Number.isFinite(saved) && saved > 0) localCount = saved;
  } catch (e) {}
  localCount += 1;
  try {
    window.localStorage.setItem(LOCAL_VISITOR_COUNT_KEY, String(localCount));
  } catch (e) {}
  renderVisitorCount(localCount);

  // Count every hit across all browsers/devices
  requestVisitsDatabase('POST')
    .then(function(serverCount) {
      renderVisitorCount(serverCount);
      try {
        window.localStorage.setItem(LOCAL_VISITOR_COUNT_KEY, String(serverCount));
      } catch (e) {}
    })
    .catch(function() {});

  // Poll every 15s so live visitors see new hits from other browsers
  setInterval(function() {
    if (document.hidden) return;
    requestVisitsDatabase('GET')
      .then(function(serverCount) {
        renderVisitorCount(serverCount);
        try {
          window.localStorage.setItem(LOCAL_VISITOR_COUNT_KEY, String(serverCount));
        } catch (e) {}
      })
      .catch(function() {});
  }, 15000);
}

function initGlobalProgressive() {
  state.progressiveMeter = loadCachedProgressiveMeter();
  const el = document.getElementById('hud-progressive');
  if (el) el.textContent = formatMoney(state.progressiveMeter);

  requestProgressiveDatabase('GET')
    .then(function(serverMeter) {
      applyProgressiveMeterValue(serverMeter);
    })
    .catch(function(err) {
      console.warn('Initial progressive fetch failed:', err);
    });

  setInterval(function() {
    if (document.hidden || state.isDealing) return;
    requestProgressiveDatabase('GET')
      .then(function(serverMeter) {
        applyProgressiveMeterValue(serverMeter);
      })
      .catch(function() {});
  }, 12000);
}

function getSortedLeaderboardEntries(sortKey) {
  const activeSort = sortKey || state.leaderboardSortBy;
  const list = state.leaderboardEntries.slice();
  const myId = (currentFirebaseUser && currentFirebaseUser.uid) || state.playerDocId;

  if (state.username && !list.some(function(e) { return e.id === myId || e.playerId === myId; })) {
    list.push({
      id: myId,
      playerId: myId,
      username: state.username,
      peakBalance: state.livePeakBalance,
      currentBalance: state.liveEligibleBalance,
      netProfit: state.liveNetProfit,
      bestHandWin: state.liveBestHandWin,
      handsPlayed: state.liveHandsCount,
      updatedAt: Date.now()
    });
  }

  list.sort(function(a, b) {
    const diff = (b[activeSort] || 0) - (a[activeSort] || 0);
    if (diff !== 0) return diff;
    return (b.handsPlayed || 0) - (a.handsPlayed || 0);
  });
  return list;
}

function updateTopLeaderTicker() {
  const nameEl = document.getElementById('hud-top-leader-name');
  const scoreEl = document.getElementById('hud-top-leader-score');
  if (!nameEl || !scoreEl) return;

  const sorted = getSortedLeaderboardEntries('peakBalance');
  if (sorted.length === 0) {
    nameEl.textContent = state.username || 'You';
    scoreEl.textContent = formatMoney(state.livePeakBalance);
    return;
  }
  const top = sorted[0];
  nameEl.textContent = top.username;
  scoreEl.textContent = formatMoney(top.peakBalance);
}

function updateMyLeaderboardSummaryUI() {
  const myId = (currentFirebaseUser && currentFirebaseUser.uid) || state.playerDocId;
  const sorted = getSortedLeaderboardEntries(state.leaderboardSortBy);
  const rankIdx = sorted.findIndex(function(e) { return e.id === myId || e.playerId === myId; });

  const nameEl = document.getElementById('lb-my-username');
  const rankEl = document.getElementById('lb-my-rank-pill');
  const peakEl = document.getElementById('lb-my-peak');
  const netEl = document.getElementById('lb-my-net');
  const bestEl = document.getElementById('lb-my-best');
  const handsEl = document.getElementById('lb-my-hands');

  if (nameEl) nameEl.textContent = state.username || 'GuestPlayer';
  if (rankEl) rankEl.textContent = rankIdx >= 0 ? 'Rank #' + (rankIdx + 1) + ' of ' + sorted.length : 'Unranked';
  if (peakEl) peakEl.textContent = formatMoney(state.livePeakBalance);
  if (netEl) {
    const sign = state.liveNetProfit >= 0 ? '+' : '-';
    netEl.textContent = sign + formatMoney(Math.abs(state.liveNetProfit));
    netEl.className = 'text-[10.5px] font-black ' + (state.liveNetProfit >= 0 ? 'text-emerald-400' : 'text-red-400');
  }
  if (bestEl) bestEl.textContent = formatMoney(state.liveBestHandWin);
  if (handsEl) handsEl.textContent = String(state.liveHandsCount);
}

function formatRelativeTime(ts) {
  if (!ts) return 'Just now';
  const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return sec + 's ago';
  const min = Math.floor(sec / 60);
  if (min < 60) return min + 'm ago';
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr + 'h ago';
  return Math.floor(hr / 24) + 'd ago';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLeaderboardModal() {
  const listEl = document.getElementById('leaderboard-list');
  const countEl = document.getElementById('lb-player-count');
  if (!listEl) return;

  updateMyLeaderboardSummaryUI();
  const sorted = getSortedLeaderboardEntries(state.leaderboardSortBy);
  if (countEl) countEl.textContent = sorted.length + ' Player' + (sorted.length === 1 ? '' : 's');

  if (sorted.length === 0) {
    listEl.innerHTML = '<div class="text-center text-xs text-zinc-400 py-8">No scores posted yet. Deal a live hand to claim #1!</div>';
    return;
  }

  const myId = (currentFirebaseUser && currentFirebaseUser.uid) || state.playerDocId;
  listEl.innerHTML = '';

  sorted.forEach(function(entry, index) {
    const rank = index + 1;
    const isMe = entry.id === myId || entry.playerId === myId;
    let medal = '<span class="text-xs font-mono font-black text-zinc-400">#' + rank + '</span>';
    let rowBorder = 'border-white/10 bg-white/5';

    if (rank === 1) {
      medal = '<span class="text-base">🥇</span>';
      rowBorder = 'border-amber-400/70 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent';
    } else if (rank === 2) {
      medal = '<span class="text-base">🥈</span>';
      rowBorder = 'border-zinc-300/45 bg-white/10';
    } else if (rank === 3) {
      medal = '<span class="text-base">🥉</span>';
      rowBorder = 'border-orange-400/45 bg-orange-500/10';
    }

    if (isMe) {
      rowBorder += ' ring-1 ring-purple-400';
    }

    let primaryMetric = formatMoney(entry.peakBalance);
    let primaryColor = 'text-amber-300';
    if (state.leaderboardSortBy === 'netProfit') {
      primaryMetric = (entry.netProfit >= 0 ? '+' : '-') + formatMoney(Math.abs(entry.netProfit));
      primaryColor = entry.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400';
    } else if (state.leaderboardSortBy === 'bestHandWin') {
      primaryMetric = '+' + formatMoney(entry.bestHandWin);
      primaryColor = 'text-sky-300';
    }

    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ' + rowBorder;
    row.innerHTML =
      '<div class="flex items-center gap-2.5 min-w-0">' +
        '<div class="w-6 text-center shrink-0">' + medal + '</div>' +
        '<div class="min-w-0">' +
          '<div class="flex items-center gap-1.5">' +
            '<span class="text-xs font-black text-white truncate">' + escapeHtml(entry.username) + '</span>' +
            (isMe ? '<span class="px-1.5 py-0.2 rounded bg-purple-500/40 border border-purple-300/50 text-[8px] font-black text-purple-100 uppercase">YOU</span>' : '') +
          '</div>' +
          '<div class="text-[9.5px] text-zinc-400 font-mono">' +
            entry.handsPlayed + ' live hand' + (entry.handsPlayed === 1 ? '' : 's') + ' • Best +' + formatMoney(entry.bestHandWin) + ' • ' + formatRelativeTime(entry.updatedAt) +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="text-right shrink-0">' +
        '<div class="font-mono font-black text-xs sm:text-sm ' + primaryColor + '">' + primaryMetric + '</div>' +
        '<div class="text-[8.5px] text-zinc-400 font-mono">' +
          'Net ' + (entry.netProfit >= 0 ? '+' : '-') + formatMoney(Math.abs(entry.netProfit)) +
        '</div>' +
      '</div>';
    listEl.appendChild(row);
  });
}

function openUsernameModal(renaming?: boolean) {
  const modal = document.getElementById('username-modal');
  const input = document.getElementById('username-input');
  const errEl = document.getElementById('username-error');

  rbRenaming = !!renaming;
  modal.classList.toggle('rb-rename', rbRenaming);
  document.getElementById('username-modal-title').textContent = rbRenaming ? 'CHANGE YOUR NAME' : 'WELCOME TO RAINBOW BACCARAT';
  document.getElementById('btn-skip-guest').textContent = rbRenaming ? 'Cancel' : 'Play as Guest';
  document.getElementById('btn-save-username').textContent = rbRenaming ? 'Save name' : 'Enter table →';
  errEl.classList.add('hidden');
  input.value = rbRenaming ? (state.username || '') : generateRandomHandle();

  modal.style.display = 'flex';
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(function() {
    try {
      input.focus();
      input.select();
    } catch (e) {}
  }, 50);
}

function closeUsernameModal() {
  const modal = document.getElementById('username-modal');
  modal.style.display = 'none';
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function completeUsernameEntry(chosenName) {
  // Username is chosen once (first run) and then locked in via localStorage.
  const finalName = sanitizeUsername(chosenName) || generateRandomHandle();
  state.username = finalName;
  persistUsernameLocally(finalName);

  const hudNameEl = document.getElementById('hud-username');
  if (hudNameEl) hudNameEl.textContent = finalName;

  closeUsernameModal();

  syncPlayerScoreToCloud();

  renderLeaderboardModal();

  if (rbRenaming) {   // a new name from the top bar: the table hears it at once; nothing else changes
    rbRenaming = false;
    mpSend({ t: 'name', name: finalName });
    return;
  }

  // Tutorial prompt appears only right after the first-run username selection.
  if (MP.pendingJoin) { mpJoin(); } else { openTutorialPromptModal(); }
}

function submitUsernameChoice() {
  const input = document.getElementById('username-input');
  const errEl = document.getElementById('username-error');
  const cleaned = sanitizeUsername(input.value);

  if (cleaned.length < 2) {
    errEl.classList.remove('hidden');
    input.focus();
    return;
  }

  errEl.classList.add('hidden');
  completeUsernameEntry(cleaned);
}

const WAGER_META = {
  player: { name: 'Player', short: 'Player', odds: 1, theoHit: 35.45, theoRtp: 99.13 },
  banker: { name: 'Banker', short: 'Banker', odds: 1, theoHit: 35.41, theoRtp: 99.05 },
  tie: { name: 'Standard Tie', short: 'Std Tie', odds: 2, theoHit: 28.48, theoRtp: 85.44 },
  naturalTie: { name: 'Natural Tie', short: 'Nat Tie', odds: 35, theoHit: 2.31, theoRtp: 83.05 },
  brokenRainbow: { name: 'Broken Rainbow', short: 'Broken Rnbw', odds: 15, theoHit: 6.15, theoRtp: 98.39 },
  miniRainbow: { name: 'Mini Rainbow', short: 'Mini Rnbw', odds: 8, theoHit: 9.49, theoRtp: 85.44 },
  playerRainbow: { name: 'Player Rainbow', short: 'Player Rnbw', odds: 10, theoHit: 8.62, theoRtp: 95.68 },
  bankerRainbow: { name: 'Banker Rainbow', short: 'Banker Rnbw', odds: 10, theoHit: 8.60, theoRtp: 95.51 },
  doubleRainbow: { name: 'Double Rainbow', short: 'Double Rnbw', odds: 100, theoHit: 0.907, theoRtp: 91.63 },
  progressive: { name: 'Pot O\' Gold ($1)', short: 'Pot O\' Gold', odds: 0, theoHit: 0.0037, theoRtp: 78.60 }
};

/**
 * Pure deterministic settlement engine for any completed Player & Banker hand.
 */
function evaluateRoundOutcome(playerCards, bankerCards, betsObj, currentProgMeter) {
  const pScore = playerCards.reduce(function(s, c) { return s + c.points; }, 0);
  const bScore = bankerCards.reduce(function(s, c) { return s + c.points; }, 0);
  const totalCards = playerCards.length + bankerCards.length;

  const pRainbow = new Set(playerCards.map(function(c) { return c.color; })).size === 4;
  const bRainbow = new Set(bankerCards.map(function(c) { return c.color; })).size === 4;
  const isMiniRainbow = new Set([
    playerCards[0].color,
    bankerCards[0].color,
    playerCards[1].color,
    bankerCards[1].color
  ]).size === 4;

  const isFourCardNoDraw = totalCards === 4;
  const isDoubleRainbowAny = pRainbow && bRainbow;
  const isPotOfGold = isDoubleRainbowAny && pScore === 4 && bScore === 4;
  const isDoubleRainbowOnly = isDoubleRainbowAny && !isPotOfGold;

  let scenarioCode = 'STANDARD_WIN';
  let scenarioLabel = '';
  let headline = '';
  let subline = '';
  let isBigCelebration = false;

  if (isPotOfGold) {
    scenarioCode = 'POT_OF_GOLD';
    scenarioLabel = "Pot O' Gold Jackpot";
    headline = "POT O' GOLD JACKPOT!";
    subline = 'DOUBLE 4-COLOR RAINBOW • TIED 4–4';
    isBigCelebration = true;
  } else if (isDoubleRainbowOnly) {
    scenarioCode = 'DOUBLE_RAINBOW';
    scenarioLabel = pScore === bScore ? 'Double Rainbow Tie' : 'Double Rainbow';
    headline = 'DOUBLE RAINBOW (100:1)!';
    subline = 'BOTH HANDS 4-COLOR RAINBOWS (' + pScore + '–' + bScore + ')';
    isBigCelebration = true;
  } else if (isFourCardNoDraw && pScore === bScore) {
    scenarioCode = 'NATURAL_TIE';
    scenarioLabel = 'Natural Tie + Broken Rnbw';
    headline = 'NATURAL TIE ' + pScore + '–' + bScore + '!';
    subline = 'BROKEN RAINBOW (15:1) + NATURAL TIE (35:1)';
    isBigCelebration = true;
  } else if (isFourCardNoDraw && pScore !== bScore) {
    scenarioCode = 'BROKEN_RAINBOW';
    scenarioLabel = 'Broken Rainbow Win';
    const side = pScore > bScore ? 'PLAYER' : 'BANKER';
    headline = side + ' WINS ' + pScore + '–' + bScore + ' • BROKEN RAINBOW!';
    subline = '4-CARD STAND • BROKEN RAINBOW PAYS 15:1';
    isBigCelebration = true;
  } else if (pScore === bScore) {
    scenarioCode = 'STANDARD_TIE';
    scenarioLabel = 'Standard Tie';
    headline = 'TIE GAME ' + pScore + '–' + bScore;
    subline = 'STANDARD TIE PAYS 2:1 • MAIN BETS PUSH';
  } else if (pScore > bScore) {
    scenarioCode = pRainbow ? 'PLAYER_RAINBOW' : 'STANDARD_WIN';
    scenarioLabel = pRainbow ? 'Player Win + P-Rainbow' : 'Player Win';
    headline = 'PLAYER WINS ' + pScore + '–' + bScore;
    subline = pRainbow ? 'PLUS PLAYER RAINBOW (10:1)!' : 'COMMISSION-FREE 1:1 PAYOUT';
    if (pRainbow) isBigCelebration = true;
  } else {
    scenarioCode = bRainbow ? 'BANKER_RAINBOW' : 'STANDARD_WIN';
    scenarioLabel = bRainbow ? 'Banker Win + B-Rainbow' : 'Banker Win';
    headline = 'BANKER WINS ' + bScore + '–' + pScore;
    subline = bRainbow ? 'PLUS BANKER RAINBOW (10:1)!' : 'COMMISSION-FREE 1:1 PAYOUT';
    if (bRainbow) isBigCelebration = true;
  }

  const naturalHits = {
    player: !isDoubleRainbowAny && pScore > bScore,
    banker: !isDoubleRainbowAny && bScore > pScore,
    tie: pScore === bScore,
    naturalTie: isFourCardNoDraw && pScore === bScore,
    brokenRainbow: isFourCardNoDraw,
    miniRainbow: isMiniRainbow,
    playerRainbow: !isDoubleRainbowAny && pRainbow,
    bankerRainbow: !isDoubleRainbowAny && bRainbow,
    doubleRainbow: isDoubleRainbowOnly,
    progressive: isPotOfGold
  };

  const results = [];
  let totalBet = 0;
  let totalReturned = 0;
  let nextProgMeter = currentProgMeter;
  let jackpotWonAmount = 0;

  Object.keys(betsObj).forEach(function(key) {
    const amt = betsObj[key];
    if (amt <= 0) return;
    totalBet += amt;

    let status = 'LOSE';
    let payoutReturn = 0;
    let reason = '';

    switch (key) {
      case 'player':
        if (isDoubleRainbowAny) {
          status = 'LOSE';
          reason = "Override: Main bets lose on Double Rainbow / Pot O' Gold";
        } else if (pScore > bScore) {
          status = 'WIN';
          payoutReturn = amt * 2;
          reason = 'Player ' + pScore + ' beats Banker ' + bScore + ' (1:1)';
        } else if (pScore === bScore) {
          status = 'PUSH';
          payoutReturn = amt;
          reason = 'Tied score ' + pScore + '–' + bScore + ' (Push)';
        } else {
          reason = 'Banker ' + bScore + ' beats Player ' + pScore;
        }
        break;

      case 'banker':
        if (isDoubleRainbowAny) {
          status = 'LOSE';
          reason = "Override: Main bets lose on Double Rainbow / Pot O' Gold";
        } else if (bScore > pScore) {
          status = 'WIN';
          payoutReturn = amt * 2;
          reason = 'Banker ' + bScore + ' beats Player ' + pScore + ' (1:1)';
        } else if (bScore === pScore) {
          status = 'PUSH';
          payoutReturn = amt;
          reason = 'Tied score ' + pScore + '–' + bScore + ' (Push)';
        } else {
          reason = 'Player ' + pScore + ' beats Banker ' + bScore;
        }
        break;

      case 'tie':
        if (pScore === bScore) {
          status = 'WIN';
          payoutReturn = amt + amt * 2;
          reason = 'Equal score ' + pScore + '–' + bScore + ' (2:1)';
        } else {
          reason = 'Unequal score ' + pScore + '–' + bScore;
        }
        break;

      case 'naturalTie':
        if (isFourCardNoDraw && pScore === bScore) {
          status = 'WIN';
          payoutReturn = amt + amt * 35;
          reason = '4-card no-draw tie ' + pScore + '–' + bScore + ' (35:1)';
        } else {
          reason = isFourCardNoDraw ? '4 cards dealt but scores differed (' + pScore + '–' + bScore + ')' : 'Extra card(s) drawn (' + totalCards + ' total cards)';
        }
        break;

      case 'brokenRainbow':
        if (isFourCardNoDraw) {
          status = 'WIN';
          payoutReturn = amt + amt * 15;
          reason = 'Both sides stood on 2 matched colors (15:1)';
        } else {
          reason = totalCards + ' cards dealt (requires 4-card stand)';
        }
        break;

      case 'miniRainbow':
        if (isMiniRainbow) {
          status = 'WIN';
          payoutReturn = amt + amt * 8;
          reason = 'Initial 4 cards (P1,B1,P2,B2) were 4 distinct colors (8:1)';
        } else {
          reason = 'Initial 4 cards repeated a color';
        }
        break;

      case 'playerRainbow':
        if (isDoubleRainbowAny) {
          status = 'PUSH';
          payoutReturn = amt;
          reason = "Pushes on Double Rainbow / Pot O' Gold";
        } else if (pRainbow) {
          status = 'WIN';
          payoutReturn = amt + amt * 10;
          reason = 'Player finished with 4 distinct colors (10:1)';
        } else {
          reason = 'Player finished with ' + playerCards.length + ' cards';
        }
        break;

      case 'bankerRainbow':
        if (isDoubleRainbowAny) {
          status = 'PUSH';
          payoutReturn = amt;
          reason = "Pushes on Double Rainbow / Pot O' Gold";
        } else if (bRainbow) {
          status = 'WIN';
          payoutReturn = amt + amt * 10;
          reason = 'Banker finished with 4 distinct colors (10:1)';
        } else {
          reason = 'Banker finished with ' + bankerCards.length + ' cards';
        }
        break;

      case 'doubleRainbow':
        if (isDoubleRainbowOnly) {
          status = 'WIN';
          payoutReturn = amt + amt * 100;
          reason = 'Both hands 4-color rainbows at ' + pScore + '–' + bScore + ' (100:1)';
        } else if (isPotOfGold) {
          reason = "Overridden by 4–4 Pot O' Gold Jackpot";
        } else {
          reason = 'Requires both hands to finish with 4 distinct colors';
        }
        break;

      case 'progressive':
        if (isPotOfGold) {
          status = 'WIN';
          payoutReturn = nextProgMeter;
          jackpotWonAmount = nextProgMeter;
          reason = "POT O' GOLD! 8 Aces across two 4-color rainbows (100% Meter)";
          nextProgMeter = 5000.00;
        } else {
          reason = 'Requires Double 4-Color Rainbow tied 4–4';
        }
        break;
    }

    totalReturned += payoutReturn;
    results.push({
      key: key,
      label: WAGER_META[key].name + (WAGER_META[key].odds > 0 ? ' (' + WAGER_META[key].odds + ':1)' : ''),
      bet: amt,
      status: status,
      returned: payoutReturn,
      net: payoutReturn - amt,
      reason: reason
    });
  });

  return {
    pScore: pScore,
    bScore: bScore,
    pRainbow: pRainbow,
    bRainbow: bRainbow,
    isMiniRainbow: isMiniRainbow,
    isFourCardNoDraw: isFourCardNoDraw,
    isDoubleRainbowOnly: isDoubleRainbowOnly,
    isPotOfGold: isPotOfGold,
    scenarioCode: scenarioCode,
    scenarioLabel: scenarioLabel,
    headline: headline,
    subline: subline,
    isBigCelebration: isBigCelebration,
    naturalHits: naturalHits,
    results: results,
    totalBet: totalBet,
    totalReturned: totalReturned,
    netHand: totalReturned - totalBet,
    nextProgMeter: nextProgMeter,
    jackpotWonAmount: jackpotWonAmount
  };
}

function recordHandToAudit(entry) {
  state.handHistory.unshift(Object.assign({
    handNumber: state.handHistory.length + 1,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    isoTime: new Date().toISOString()
  }, entry));
  const badge = document.getElementById('audit-badge');
  if (badge) {
    badge.textContent = state.handHistory.length > 999 ? '999+' : state.handHistory.length;
    badge.classList.remove('hidden');
  }
}

// ----------------------------------------------------------------------------
// 3. 8-DECK SHOE BUILDER, CUT/BURN, CHIP ANIMATIONS & CUSTOM CARD SVGS
// ----------------------------------------------------------------------------
function buildAndShuffleShoe(announce) {
  const deck = [];
  COLORS.forEach(function(color) {
    for (let i = 0; i < 6; i++) {
      deck.push({ color: color, rank: 'A', points: 1 });
    }
    ['K', 'Q', 'J'].forEach(function(rank) {
      for (let i = 0; i < 2; i++) {
        deck.push({ color: color, rank: rank, points: 0 });
      }
    });
  });

  const shoe = [];
  for (let d = 0; d < 8; d++) {
    deck.forEach(function(card) { shoe.push(Object.assign({}, card)); });
  }

  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shoe[i];
    shoe[i] = shoe[j];
    shoe[j] = tmp;
  }

  const indicator = shoe.pop();
  const burnCount = indicator.points === 1 ? 1 : 10;
  for (let b = 0; b < burnCount; b++) {
    shoe.pop();
  }

  state.shoe = shoe;
  if (announce) {
    setBanner('NEW 8-DECK SHOE • BURNED ' + burnCount + ' (' + indicator.color + ' ' + indicator.rank + ')', true);
  }
}

function getPlayableCardsLeft() {
  if (MP.active) return MP.shoeLeft;
  if (typeof state.serverShoeLeft === 'number') return state.serverShoeLeft;   // server-dealt shoe
  return Math.max(0, state.shoe.length - 48);
}

function drawFromShoe() {
  if (serverPacket) {
    if (serverPacket.length) return Object.assign({}, serverPacket.shift());
    serverPacket = null; serverTicket = null;   // ran past the dealt cards: not verifiable
  }
  if (getPlayableCardsLeft() <= 0) {
    buildAndShuffleShoe(false);
  }
  return state.shoe.pop();
}

function formatMoney(num) {
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function setBanner(text, highlight?) {
  const banner = document.getElementById('status-banner');
  if (!banner) return;
  banner.textContent = text;
  if (highlight) {
    banner.className = 'flex-1 text-center bg-amber-500/25 border border-amber-400 rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-200 truncate transition-all duration-300 shadow-[0_0_12px_rgba(255,186,11,0.4)]';
  } else {
    banner.className = 'flex-1 text-center bg-black/60 border border-white/15 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-amber-200 truncate transition-all duration-300';
  }
}

function updateLiveEligibilityBadge() {
  const badge = document.getElementById('hud-live-status');
  if (!badge) return;
  if (state.firebaseReady) {
    badge.className = 'flex items-center gap-1 bg-emerald-950/85 border border-emerald-400/50 rounded-full px-2 py-0.5 text-[8.5px] font-black text-emerald-300 shrink-0';
    badge.innerHTML = '<span>🌐 LIVE DB</span>';
  } else {
    badge.className = 'flex items-center gap-1 bg-emerald-950/80 border border-emerald-400/40 rounded-full px-2 py-0.5 text-[8.5px] font-black text-emerald-300 shrink-0';
    badge.innerHTML = '<span>LIVE RANKED</span>';
  }
}

function updateHUD() {
  document.getElementById('hud-balance').textContent = formatMoney(state.balance);
  document.getElementById('hud-progressive').textContent = formatMoney(state.progressiveMeter);
  document.getElementById('hud-shoe-count').textContent = String(getPlayableCardsLeft());
  updateLiveEligibilityBadge();

  const totalBet = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
  const dealBtn = document.getElementById('btn-deal');
  dealBtn.disabled = state.isDealing || totalBet <= 0;
  dealBtn.textContent = totalBet > 0 ? 'DEAL ($' + totalBet + ')' : 'DEAL';
  if (MP.active) mpAfterHUD(totalBet);
}

function renderChipRack() {
  const rack = document.getElementById('chip-rack');
  rack.innerHTML = '';
  CHIP_DENOMS.forEach(function(chip) {
    const isSelected = state.selectedChip === chip.value;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-chip-val', chip.value);
    btn.className = 'relative w-10 h-10 rounded-full flex items-center justify-center font-black text-[10px] transition-transform active:scale-90 ' +
      (isSelected ? 'scale-110 ring-2 ring-amber-300 shadow-[0_0_14px_rgba(255,186,11,0.85)] z-10' : 'opacity-85 hover:opacity-100');
    btn.style.background = 'none';
    btn.style.border = '0';
    btn.style.padding = '0';
    btn.style.filter = 'drop-shadow(0 3px 3px rgba(0,0,0,.55))';
    btn.innerHTML = '<span class="pointer-events-none" style="display:block;width:100%;height:100%">' + rbChipSvg(chip, chip.label) + '</span>';
    btn.addEventListener('click', function() {
      state.selectedChip = chip.value;
      sfx.playChipClink();
      renderChipRack();
    });
    rack.appendChild(btn);
  });
}

// bottom bar: the chips take whatever room the buttons leave, so READY / NEXT HAND (or DEAL $) never falls off a narrow screen
(function() {
  const grp = document.getElementById('btn-deal').parentElement, bar = grp.parentElement;
  bar.id = 'mp-ctrlbar';
  const fit = function() {
    { const bh = bar.offsetHeight + 'px'; if (document.documentElement.style.getPropertyValue('--barh') !== bh) { document.documentElement.style.setProperty('--barh', bh); try { if (MP.active && MP.cam) mpCamera(false); } catch (e) {} } }
    const d = document.getElementById('btn-deal');
    if (document.body.classList.contains('mp-mode')) {   // READY's width = its widest label, so the chips don't resize as it counts down
      const keep = d.textContent; d.style.minWidth = ''; d.textContent = 'NEXT HAND…'; const dw = d.offsetWidth; d.textContent = keep;
      if (d.style.minWidth !== dw + 'px') d.style.minWidth = dw + 'px';
    } else if (d.style.minWidth) d.style.minWidth = '';
    const room = bar.clientWidth - grp.offsetWidth - 8 - 4 * 3;
    bar.style.setProperty('--mpchip', Math.max(24, Math.min(40, Math.floor(room / 5.2))) + 'px');
  };
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(grp); ro.observe(bar); }
  window.addEventListener('resize', fit); fit();
})();

function animateChipFlight(sourceEl, targetEl, chipObj) {
  if (!sourceEl || !targetEl) return;
  const sRect = sourceEl.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();

  const fly = document.createElement('div');
  fly.className = 'flying-chip flex items-center justify-center font-black text-[9px]';
  fly.style.left = (sRect.left + sRect.width / 2 - 16) + 'px';
  fly.style.top = (sRect.top + sRect.height / 2 - 16) + 'px';
  fly.innerHTML = rbChipSvg(chipObj, chipObj.label);
  document.body.appendChild(fly);

  requestAnimationFrame(function() {
    const dx = tRect.left + tRect.width / 2 - (sRect.left + sRect.width / 2);
    const dy = tRect.top + tRect.height / 2 - (sRect.top + sRect.height / 2);
    fly.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(0.82)';
    fly.style.opacity = '0.2';
  });

  setTimeout(function() { fly.remove(); }, 380);
}

// ---- chip stacks on the felt: one chip drawn for every chip actually in the bet ----
// state.betChips[bet] = the chip values the player put there. The stack is always drawn biggest at the bottom.
// Where only a total is known (another player's bet, a total set some other way), the stack is the fewest chips
// that make it, biggest at the bottom: what a dealer would put out.
const RB_STACK_MAX = 10;   // a taller pile is coloured up, as a dealer would
function rbChipsOf(amount) {
  const out = []; let left = Math.round(Number(amount) || 0);
  for (let i = CHIP_DENOMS.length - 1; i >= 0; i--) { const v = CHIP_DENOMS[i].value; while (left >= v) { out.push(v); left -= v; } }
  return out;
}
function rbSum(list) { return (list || []).reduce(function(a, v) { return a + v; }, 0); }
function rbBetChips(betKey) {   // the chips in one of my bets (kept in step with the amount)
  const amount = state.bets[betKey] || 0;
  if (!state.betChips) state.betChips = {};
  const list = state.betChips[betKey];
  if (!(amount > 0)) { delete state.betChips[betKey]; return []; }
  if (!list || rbSum(list) !== amount) state.betChips[betKey] = rbChipsOf(amount);
  return state.betChips[betKey];
}
function rbStackHtml(chips) {
  if (!chips || !chips.length) return '';
  if (chips.length > RB_STACK_MAX) { chips = rbChipsOf(rbSum(chips)); if (chips.length > RB_STACK_MAX) chips = chips.slice(0, RB_STACK_MAX); }
  chips = chips.slice().sort(function(a, b) { return b - a; });   // biggest on the bottom, smallest on top, whatever order they went down
  let layers = '';
  chips.forEach(function(v, i) {
    const cs = CHIP_DENOMS.find(function(c) { return c.value === v; }) || CHIP_DENOMS[0];
    layers += rbChipLayer(cs, i === chips.length - 1 ? '$' + v : '', 'left:0;top:0;transform:translateY(' + (-i * 3) + 'px)');   // each chip below shows its edge
  });
  return '<div style="position:relative;width:28px;height:28px">' + layers + '</div>';
}

function renderPlacedChips() {
  Object.keys(state.bets).forEach(function(betKey) {
    const container = document.getElementById('chip-stack-' + betKey);
    if (!container) return;
    const chips = rbBetChips(betKey);
    if (!chips.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = rbStackHtml(chips);
  });
  const bp = document.getElementById('bet-progressive'); if (bp) bp.classList.toggle('on', state.bets.progressive > 0);
  if (bp && bp.parentElement) { const pot = bp.parentElement.querySelector<HTMLElement>('.mp-pot'); if (pot) pot.classList.toggle('bet', state.bets.progressive > 0); }
}

function handlePlaceBet(betKey, targetEl) {
  if (state.isDealing) return;
  if (MP.active && (MP.phase !== 'betting' || MP.seat < 0 || MP.ready)) return;
  sfx.init();

  if (betKey === 'progressive') {
    if (state.bets.progressive === 1) {
      state.balance += 1;
      state.bets.progressive = 0;
      sfx.playChipClink();
      renderPlacedChips();
      updateHUD();
      return;
    }
    if (state.balance < 1) {
      setBanner('INSUFFICIENT BALANCE FOR $1 PROGRESSIVE', true);
      return;
    }
    state.balance -= 1;
    state.bets.progressive = 1;
    const oneChipEl = document.querySelector<HTMLElement>('[data-chip-val="1"]');
    animateChipFlight(oneChipEl, targetEl, CHIP_DENOMS[0]);
    sfx.playChipClink();
    renderPlacedChips();
    updateHUD();
    return;
  }

  const wager = state.selectedChip;
  if (state.balance < wager) {
    setBanner('INSUFFICIENT BALANCE FOR SELECTED CHIP', true);
    return;
  }

  const had = rbBetChips(betKey).slice();   // the chips already there (made to match the amount first)
  state.balance -= wager;
  state.bets[betKey] += wager;
  had.push(wager); state.betChips[betKey] = had;

  const chipObj = CHIP_DENOMS.find(function(c) { return c.value === wager; }) || CHIP_DENOMS[1];
  const sourceEl = document.querySelector<HTMLElement>('[data-chip-val="' + wager + '"]');
  animateChipFlight(sourceEl, targetEl, chipObj);
  sfx.playChipClink();
  renderPlacedChips();
  updateHUD();
}

function clearBets() {
  if (state.isDealing) return;
  if (MP.active && (MP.phase !== 'betting' || MP.seat < 0 || MP.ready)) return;
  const totalBet = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
  if (totalBet <= 0) return;
  state.balance += totalBet;
  Object.keys(state.bets).forEach(function(k) { state.bets[k] = 0; });
  sfx.playChipClink();
  renderPlacedChips();
  updateHUD();
  setBanner('BETS CLEARED • PLACE YOUR WAGERS');
}

function rebetPrevious() {
  if (state.isDealing || !state.lastBets) return;
  if (MP.active && (MP.phase !== 'betting' || MP.seat < 0 || MP.ready)) return;
  clearBets();
  const needed = Object.values(state.lastBets).reduce(function(a, b) { return a + b; }, 0);
  if (needed <= 0) return;
  if (state.balance < needed) {
    setBanner('INSUFFICIENT BALANCE TO REBET', true);
    return;
  }
  state.balance -= needed;
  state.bets = Object.assign({}, state.lastBets);
  state.betChips = JSON.parse(JSON.stringify(state.lastBetChips || {}));   // the same chips as last time (checked against the amounts)
  sfx.playChipClink();
  renderPlacedChips();
  updateHUD();
  setBanner('PREVIOUS WAGERS RESTORED • TAP DEAL');
}

// ----------------------------------------------------------------------------
// 4. CUSTOM HIGH-RESOLUTION CARD ARTWORK RENDERER (ACES, COURTS & CARD BACK)
// ----------------------------------------------------------------------------
const CARD_HEX = {
  Red: '#dc2626',
  Blue: '#1d4ed8',
  Green: '#15803d',
  Yellow: '#eab308'
};

const CARD_SVG_FILES = {"A-Red": "/assets/cards/A-Red.svg", "A-Blue": "/assets/cards/A-Blue.svg", "A-Yellow": "/assets/cards/A-Yellow.svg", "A-Green": "/assets/cards/A-Green.svg", "K-Red": "/assets/cards/K-Red.svg", "K-Blue": "/assets/cards/K-Blue.svg", "K-Yellow": "/assets/cards/K-Yellow.svg", "K-Green": "/assets/cards/K-Green.svg", "Q-Red": "/assets/cards/Q-Red.svg", "Q-Blue": "/assets/cards/Q-Blue.svg", "Q-Yellow": "/assets/cards/Q-Yellow.svg", "Q-Green": "/assets/cards/Q-Green.svg", "J-Red": "/assets/cards/J-Red.svg", "J-Blue": "/assets/cards/J-Blue.svg", "J-Yellow": "/assets/cards/J-Yellow.svg", "J-Green": "/assets/cards/J-Green.svg", "BACK": "/assets/cards/BACK.svg"};
const CARD_ARTWORK_URLS: Record<string, string> = {};
let cardArtworkReadyPromise = null;

function buildFallbackCardDataUrl(assetKey) {
  if (assetKey === 'BACK') {
    const backSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">' +
      '<rect width="250" height="350" rx="18" fill="#1e1b4b" stroke="#fbbf24" stroke-width="10"/>' +
      '<rect x="18" y="18" width="214" height="314" rx="12" fill="none" stroke="#a855f7" stroke-width="4" stroke-dasharray="10 6"/>' +
      '<circle cx="125" cy="175" r="56" fill="none" stroke="#ef4444" stroke-width="8"/>' +
      '<circle cx="125" cy="175" r="46" fill="none" stroke="#facc15" stroke-width="8"/>' +
      '<circle cx="125" cy="175" r="36" fill="none" stroke="#22c55e" stroke-width="8"/>' +
      '<circle cx="125" cy="175" r="26" fill="none" stroke="#3b82f6" stroke-width="8"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(backSvg);
  }
  const parts = assetKey.split('-');
  const rank = parts[0] || 'A';
  const color = parts[1] || 'Red';
  const hex = CARD_HEX[color] || '#dc2626';
  const faceSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">' +
    '<rect width="250" height="350" rx="18" fill="#F8F4E9" stroke="' + hex + '" stroke-width="10"/>' +
    '<text x="28" y="64" font-family="Cinzel, serif" font-size="48" font-weight="900" fill="' + hex + '">' + rank + '</text>' +
    '<circle cx="125" cy="175" r="52" fill="' + hex + '" fill-opacity="0.14" stroke="' + hex + '" stroke-width="6"/>' +
    '<text x="125" y="198" text-anchor="middle" font-family="Cinzel, serif" font-size="76" font-weight="900" fill="' + hex + '">' + rank + '</text>' +
    '<text x="222" y="318" text-anchor="end" font-family="Cinzel, serif" font-size="48" font-weight="900" fill="' + hex + '">' + rank + '</text>' +
    '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(faceSvg);
}

function initCustomCardArtworks() {
  // The card pictures are files: their addresses are known at once, and a card loads when it is first shown.
  // Warming the browser's cache is done gently: one card at a time, a few seconds after the page has settled,
  // so a phone never decodes all 17 large card drawings at the same moment the table is being drawn.
  if (cardArtworkReadyPromise) return cardArtworkReadyPromise;
  Object.keys(CARD_SVG_FILES).forEach(function(key) { CARD_ARTWORK_URLS[key] = CARD_SVG_FILES[key]; });
  cardArtworkReadyPromise = Promise.resolve();
  const keys = Object.keys(CARD_SVG_FILES);
  const next = function() {
    const key = keys.shift(); if (!key) return;
    const im = new Image(); im.onload = im.onerror = function() { setTimeout(next, 250); }; im.src = CARD_SVG_FILES[key];
  };
  setTimeout(next, 4000);
  return cardArtworkReadyPromise;
}

// Kick off background decompression immediately on script parse
initCustomCardArtworks();

function buildCardArtworkImg(assetKey, altText) {
  const img = document.createElement('img');
  img.className = 'card-artwork-img';
  img.alt = altText || assetKey;
  img.draggable = false;
  if (CARD_ARTWORK_URLS[assetKey]) {
    img.src = CARD_ARTWORK_URLS[assetKey];
  } else {
    initCustomCardArtworks().then(function() {
      if (CARD_ARTWORK_URLS[assetKey]) {
        img.src = CARD_ARTWORK_URLS[assetKey];
      }
    });
  }
  return img;
}

function createFaceDownCardElement(sweating, sweatClass) {
  const el = document.createElement('div');
  el.className = 'playing-card card-face-down ' + (sweating ? (sweatClass || 'card-sweat-flip') : '');
  el.appendChild(buildCardArtworkImg('BACK', 'Rainbow Card Back'));
  return el;
}

function createCardElement(card, mini) {
  const el = document.createElement('div');
  el.className = 'playing-card card-' + card.color + ' ' + (mini ? 'mini-recap-card' : '');
  const assetKey = card.rank + '-' + card.color;
  el.appendChild(buildCardArtworkImg(assetKey, card.rank + ' of ' + card.color));
  return el;
}

function updateHandUI(side, cards, statusHint) {
  const container = document.getElementById(side + '-cards');
  const scoreBadge = document.getElementById(side + '-score-badge');
  const pipsWrap = document.getElementById(side + '-color-pips');
  const hintEl = document.getElementById(side + '-action-hint');
  const rainbowTag = document.getElementById(side + '-rainbow-tag');
  const zoneEl = document.getElementById(side + '-zone');

  const countClass = cards.length <= 2 ? 'cards-count-2' : cards.length === 3 ? 'cards-count-3' : 'cards-count-4';
  container.className = countClass + ' flex items-center justify-center gap-1.5 flex-1 my-0.5 min-h-[78px]';

  container.innerHTML = '';
  cards.forEach(function(c) {
    container.appendChild(createCardElement(c, false));
  });

  const score = cards.reduce(function(acc, c) { return acc + c.points; }, 0);
  scoreBadge.textContent = score;

  const uniqueColors = new Set(cards.map(function(c) { return c.color; }));
  const colorMap = {
    Red: '#ef4444',
    Blue: '#3b82f6',
    Yellow: '#facc15',
    Green: '#22c55e'
  };

  pipsWrap.querySelectorAll<HTMLElement>('[data-pip]').forEach(function(pip) {
    const col = pip.getAttribute('data-pip');
    if (uniqueColors.has(col)) {
      pip.style.backgroundColor = colorMap[col];
      pip.style.borderColor = '#ffffff';
      pip.style.boxShadow = '0 0 6px ' + colorMap[col];
    } else {
      pip.style.backgroundColor = 'rgba(255,255,255,0.1)';
      pip.style.borderColor = 'rgba(255,255,255,0.25)';
      pip.style.boxShadow = 'none';
    }
  });

  if (statusHint) hintEl.textContent = statusHint;

  if (cards.length === 4 && uniqueColors.size === 4) {
    rainbowTag.classList.remove('hidden');
    zoneEl.classList.add('rainbow-hit-glow');
  } else {
    rainbowTag.classList.add('hidden');
    zoneEl.classList.remove('rainbow-hit-glow');
  }
}

function clearSuspenseStyles() {
  ['player-zone', 'banker-zone'].forEach(function(id) {
    document.getElementById(id).classList.remove('hand-suspense');
  });
  document.querySelectorAll<HTMLElement>('.bet-zone, #bet-progressive').forEach(function(z) {
    z.classList.remove(
      'winner-flash',
      'mini-rainbow-sweat-zone',
      'broken-rainbow-sweat-zone',
      'double-rainbow-sweat-zone',
      'bet-zone-dimmed'
    );
  });
  const dimmer = document.getElementById('sweat-spotlight-dimmer');
  if (dimmer) dimmer.classList.add('hidden');
  const callout = document.getElementById('mini-sweat-callout');
  if (callout) callout.classList.add('hidden');
}

function wait(ms) {
  const mult = getSpeedMultiplier();
  const scaled = Math.max(45, Math.round(ms / mult));
  return new Promise<void>(function(resolve) { setTimeout(resolve, scaled); });
}

// ----------------------------------------------------------------------------
// 5. SLOW, SUSPENSEFUL DEALING SEQUENCE & UNIFIED 3-STAGE THEATRICAL SWEAT ENGINE
// ----------------------------------------------------------------------------
/**
 * Triggers a prismatic rainbow burst flash across the screen on Mini Rainbow hit
 */
function triggerRainbowBurstFlash() {
  const burst = document.getElementById('rainbow-burst-layer');
  if (!burst) return;
  burst.className = 'pointer-events-none fixed inset-0 z-[30] rainbow-burst-overlay';
  setTimeout(function() {
    burst.className = 'pointer-events-none fixed inset-0 z-[30] hidden';
  }, 980);
}

/**
 * Triggers a purple/gold lightning fracture burst flash on Broken Rainbow hit
 */
function triggerBrokenRainbowBurstFlash() {
  const burst = document.getElementById('rainbow-burst-layer');
  if (!burst) return;
  burst.className = 'pointer-events-none fixed inset-0 z-[30] broken-burst-overlay';
  setTimeout(function() {
    burst.className = 'pointer-events-none fixed inset-0 z-[30] hidden';
  }, 980);
}

/**
 * Triggers a blazing gold/prismatic burst flash on Double Rainbow / Pot O' Gold hit
 */
function triggerGoldJackpotBurstFlash() {
  const burst = document.getElementById('rainbow-burst-layer');
  if (!burst) return;
  burst.className = 'pointer-events-none fixed inset-0 z-[30] gold-jackpot-burst-overlay';
  setTimeout(function() {
    burst.className = 'pointer-events-none fixed inset-0 z-[30] hidden';
  }, 1180);
}

/**
 * Unified 3-Stage Theatrical Sweat Controller for 4-Color Hand Rainbows:
 * - Player Rainbow (10:1)
 * - Banker Rainbow (10:1)
 * - Double Rainbow (100:1) when Player already holds a 4-color rainbow
 * - Pot O' Gold Progressive Jackpot when Player has 4 Aces (4-col) & Banker has 3 Aces (3-col)
 */
async function runFourthCardRainbowSweatSequence(opts) {
  const side = opts.side; // 'player' or 'banker'
  const handArray = opts.handArray;
  const fourthCard = opts.fourthCard;
  const playerHasRainbow = Boolean(opts.playerHasRainbow);
  const playerPoints = opts.playerPoints || 0;

  const presentColors = new Set(handArray.map(function(c) { return c.color; }));
  const missingColor = COLORS.find(function(c) { return !presentColors.has(c); }) || 'Green';
  const currentSidePoints = handArray.reduce(function(s, c) { return s + c.points; }, 0);

  const isDoubleSweat = side === 'banker' && playerHasRainbow;
  const isPotOfGoldSweat = isDoubleSweat && playerPoints === 4 && currentSidePoints === 3;
  const intensity = isPotOfGoldSweat ? 3 : isDoubleSweat ? 2 : 1;

  const dimmer = document.getElementById('sweat-spotlight-dimmer');
  const activeHandZone = document.getElementById(side + '-zone');
  const activeCardsEl = document.getElementById(side + '-cards');
  const activeHintEl = document.getElementById(side + '-action-hint');

  const singleRainbowZone = document.getElementById(side === 'player' ? 'bet-playerRainbow' : 'bet-bankerRainbow');
  const doubleRainbowZone = document.getElementById('bet-doubleRainbow');
  const progressiveZone = document.getElementById('bet-progressive');

  const callout = document.getElementById('mini-sweat-callout');
  const calloutBox = document.getElementById('mini-sweat-callout-box');
  const calloutTitle = document.getElementById('mini-sweat-callout-title');
  const calloutText = document.getElementById('mini-sweat-callout-text');
  const calloutPips = document.getElementById('mini-sweat-pips');

  const colorHexMap = {
    Red: '#ef4444',
    Blue: '#3b82f6',
    Yellow: '#facc15',
    Green: '#22c55e'
  };

  // Stage 1: Spotlight Dimmer + Felt Ignition + Centered 3-of-4 Color Pips Callout
  if (dimmer) dimmer.classList.remove('hidden');

  const litZoneIds = new Set();
  if (singleRainbowZone) litZoneIds.add(singleRainbowZone.id);
  if (isDoubleSweat && doubleRainbowZone) litZoneIds.add(doubleRainbowZone.id);
  if (isPotOfGoldSweat && progressiveZone) litZoneIds.add(progressiveZone.id);

  document.querySelectorAll<HTMLElement>('.bet-zone, #bet-progressive').forEach(function(z) {
    if (!litZoneIds.has(z.id)) {
      z.classList.add('bet-zone-dimmed');
    }
  });

  if (singleRainbowZone) {
    singleRainbowZone.classList.add(isDoubleSweat ? 'double-rainbow-sweat-zone' : 'mini-rainbow-sweat-zone');
  }
  if (isDoubleSweat && doubleRainbowZone) {
    doubleRainbowZone.classList.add('double-rainbow-sweat-zone');
  }
  if (isPotOfGoldSweat && progressiveZone) {
    progressiveZone.classList.add('double-rainbow-sweat-zone');
  }
  if (activeHandZone) activeHandZone.classList.add('hand-suspense');

  const sideUpper = side.toUpperCase();
  if (callout && calloutText && calloutPips) {
    if (isPotOfGoldSweat) {
      if (calloutBox) {
        calloutBox.className = 'rounded-2xl bg-black/95 border-2 border-amber-300 px-3 py-2 text-center shadow-[0_0_38px_rgba(255,186,11,1)]';
      }
      if (calloutTitle) {
        calloutTitle.className = 'text-[9px] font-black tracking-widest uppercase text-amber-300';
        calloutTitle.textContent = "🚨 POT O' GOLD JACKPOT + DOUBLE RAINBOW (100:1) SWEAT!";
      }
      calloutText.innerHTML =
        'NEED <span style="color:' + colorHexMap[missingColor] + '; text-shadow:0 0 10px ' + colorHexMap[missingColor] + ';">' + missingColor.toUpperCase() + '</span> (ACE = JACKPOT)!';
    } else if (isDoubleSweat) {
      if (calloutBox) {
        calloutBox.className = 'rounded-2xl bg-black/95 border-2 border-yellow-300 px-3 py-2 text-center shadow-[0_0_36px_rgba(250,204,21,0.95)]';
      }
      if (calloutTitle) {
        calloutTitle.className = 'text-[9px] font-black tracking-widest uppercase text-yellow-300';
        calloutTitle.textContent = '✨ DOUBLE RAINBOW (100 TO 1) SWEAT!';
      }
      calloutText.innerHTML =
        'PLAYER RAINBOW LOCKED • NEED BANKER <span style="color:' + colorHexMap[missingColor] + '; text-shadow:0 0 10px ' + colorHexMap[missingColor] + ';">' + missingColor.toUpperCase() + '</span>!';
    } else {
      if (calloutBox) {
        calloutBox.className = 'rounded-2xl bg-black/92 border-2 border-amber-300 px-3 py-2 text-center shadow-[0_0_30px_rgba(255,186,11,0.9)]';
      }
      if (calloutTitle) {
        calloutTitle.className = 'text-[9px] font-black tracking-widest uppercase text-amber-300';
        calloutTitle.textContent = '🌈 ' + sideUpper + ' RAINBOW SWEAT (10 TO 1)';
      }
      calloutText.innerHTML =
        sideUpper + ' HAS 3 COLORS • NEED <span style="color:' + colorHexMap[missingColor] + '; text-shadow:0 0 10px ' + colorHexMap[missingColor] + ';">' + missingColor.toUpperCase() + '</span>!';
    }

    calloutPips.innerHTML = COLORS.map(function(col) {
      const hit = presentColors.has(col);
      if (hit) {
        return '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-black border border-white shadow" style="background:' + colorHexMap[col] + ';">✓ ' + col.toUpperCase() + '</span>';
      }
      return '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-white border-2 border-dashed animate-pulse" style="border-color:' + colorHexMap[col] + '; color:' + colorHexMap[col] + ';">? ' + col.toUpperCase() + '</span>';
    }).join('');

    callout.classList.remove('hidden');
  }

  if (isPotOfGoldSweat) {
    setBanner("🚨 POT O' GOLD SWEAT! NEED " + missingColor.toUpperCase() + " ACE FOR JACKPOT!", true);
  } else if (isDoubleSweat) {
    setBanner('✨ DOUBLE RAINBOW (100:1) SWEAT! BANKER NEEDS ' + missingColor.toUpperCase() + '!', true);
  } else {
    setBanner('🌈 ' + sideUpper + ' HAS 3 COLORS! SWEATING ' + missingColor.toUpperCase() + ' FOR ' + sideUpper + ' RAINBOW (10:1)!', true);
  }

  // Stage 2: Deal 4th Card Face-Down with Trembling Prismatic Glow & Escalating Heartbeat Audio
  sfx.playCardSnap();
  sfx.playFourthCardRainbowSweat(intensity);

  activeCardsEl.className = 'cards-count-4 flex items-center justify-center gap-1.5 flex-1 my-0.5 min-h-[78px]';
  activeCardsEl.innerHTML = '';
  handArray.forEach(function(c) {
    activeCardsEl.appendChild(createCardElement(c, false));
  });
  activeCardsEl.appendChild(createFaceDownCardElement(true, 'card-sweat-flip'));
  if (activeHintEl) activeHintEl.textContent = 'SWEATING ' + missingColor.toUpperCase() + '...';

  await wait(isDoubleSweat ? 1950 : 1850);

  // Stage 3: Dramatic Flip Reveal of 4th Card & Celebratory Burst
  handArray.push(fourthCard);
  sfx.playCardSnap();

  const completedColors = new Set(handArray.map(function(c) { return c.color; }));
  const isFourColorHit = completedColors.size === 4;
  const finalSidePoints = handArray.reduce(function(s, c) { return s + c.points; }, 0);
  const isPotOfGoldHit = isFourColorHit && isDoubleSweat && playerPoints === 4 && finalSidePoints === 4;

  updateHandUI(side, handArray, isFourColorHit ? '🌈 ' + sideUpper + ' RAINBOW!' : '4 Cards • Stand');
  updateHUD();

  const revealedCardEl = activeCardsEl.children[3];
  if (revealedCardEl) {
    revealedCardEl.classList.add('card-reveal-pop');
  }

  if (dimmer) dimmer.classList.add('hidden');
  if (callout) callout.classList.add('hidden');
  if (activeHandZone) activeHandZone.classList.remove('hand-suspense');
  document.querySelectorAll<HTMLElement>('.bet-zone, #bet-progressive').forEach(function(z) {
    z.classList.remove('bet-zone-dimmed', 'mini-rainbow-sweat-zone', 'double-rainbow-sweat-zone');
  });

  if (isFourColorHit) {
    if (isPotOfGoldHit) {
      triggerGoldJackpotBurstFlash();
      if (progressiveZone) progressiveZone.classList.add('winner-flash');
      if (singleRainbowZone) singleRainbowZone.classList.add('winner-flash');
      setBanner("🏆 POT O' GOLD JACKPOT! DOUBLE 4-COLOR RAINBOW TIED 4–4!", true);
      sfx.playWinFanfare(true);
      await wait(1650);
    } else if (isDoubleSweat) {
      triggerGoldJackpotBurstFlash();
      if (doubleRainbowZone) doubleRainbowZone.classList.add('winner-flash');
      if (singleRainbowZone) singleRainbowZone.classList.add('winner-flash');
      setBanner('✨ DOUBLE RAINBOW HIT! BOTH HANDS 4 COLORS (100 TO 1)!', true);
      sfx.playWinFanfare(true);
      await wait(1550);
    } else {
      triggerRainbowBurstFlash();
      if (singleRainbowZone) singleRainbowZone.classList.add('winner-flash');
      setBanner('🌈 ' + sideUpper + ' RAINBOW HIT! 4 COLORS PAYS 10 TO 1!', true);
      sfx.playWinFanfare(true);
      await wait(1400);
    }

    if (singleRainbowZone) singleRainbowZone.classList.remove('winner-flash');
    if (doubleRainbowZone) doubleRainbowZone.classList.remove('winner-flash');
    if (progressiveZone) progressiveZone.classList.remove('winner-flash');
  } else {
    setBanner(
      isDoubleSweat
        ? 'DOUBLE RAINBOW MISSED (' + fourthCard.color.toUpperCase() + ' DUPLICATED)'
        : sideUpper + ' MISSED 4TH COLOR (' + fourthCard.color.toUpperCase() + ')',
      false
    );
    await wait(900);
  }

  return isFourColorHit;
}

/**
 * Multi-Stage Theatrical Sweat Sequence when P1, B1, P2 are 3 Distinct Colors
 */
async function runMiniRainbowSweatSequence(p1, b1, p2, b2) {
  const presentColors = new Set([p1.color, b1.color, p2.color]);
  const missingColor = COLORS.find(function(c) { return !presentColors.has(c); }) || 'Green';

  const dimmer = document.getElementById('sweat-spotlight-dimmer');
  const miniZone = document.getElementById('bet-miniRainbow');
  const bankerZone = document.getElementById('banker-zone');
  const bankerCardsEl = document.getElementById('banker-cards');
  const bankerHintEl = document.getElementById('banker-action-hint');
  const callout = document.getElementById('mini-sweat-callout');
  const calloutBox = document.getElementById('mini-sweat-callout-box');
  const calloutTitle = document.getElementById('mini-sweat-callout-title');
  const calloutText = document.getElementById('mini-sweat-callout-text');
  const calloutPips = document.getElementById('mini-sweat-pips');

  // Stage A: Spotlight Dimmer + Mini Rainbow Felt Ignition + 3-of-4 Color Pips Callout
  if (dimmer) dimmer.classList.remove('hidden');
  document.querySelectorAll<HTMLElement>('.bet-zone').forEach(function(z) {
    if (z.id !== 'bet-miniRainbow') z.classList.add('bet-zone-dimmed');
  });
  if (miniZone) miniZone.classList.add('mini-rainbow-sweat-zone');
  bankerZone.classList.add('hand-suspense');

  const colorHexMap = {
    Red: '#ef4444',
    Blue: '#3b82f6',
    Yellow: '#facc15',
    Green: '#22c55e'
  };

  if (callout && calloutText && calloutPips) {
    if (calloutBox) calloutBox.className = 'rounded-2xl bg-black/92 border-2 border-amber-300 px-3 py-2 text-center shadow-[0_0_30px_rgba(255,186,11,0.9)]';
    if (calloutTitle) {
      calloutTitle.className = 'text-[9px] font-black tracking-widest uppercase text-amber-300';
      calloutTitle.textContent = '🌈 MINI RAINBOW SWEAT (8 TO 1)';
    }
    calloutText.innerHTML = 'NEED <span style="color:' + colorHexMap[missingColor] + '; text-shadow:0 0 10px ' + colorHexMap[missingColor] + ';">' + missingColor.toUpperCase() + '</span> FOR 4-COLOR MINI RAINBOW!';
    calloutPips.innerHTML = COLORS.map(function(col) {
      const hit = presentColors.has(col);
      if (hit) {
        return '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-black border border-white shadow" style="background:' + colorHexMap[col] + ';">✓ ' + col.toUpperCase() + '</span>';
      }
      return '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-white border-2 border-dashed animate-pulse" style="border-color:' + colorHexMap[col] + '; color:' + colorHexMap[col] + ';">? ' + col.toUpperCase() + '</span>';
    }).join('');
    callout.classList.remove('hidden');
  }

  setBanner('🌈 3 COLORS IN! SWEATING ' + missingColor.toUpperCase() + ' FOR MINI RAINBOW (8:1)!', true);

  // Stage B: Deal b2 Face-Down with Trembling Rainbow Glow & Dual Heartbeat Audio
  sfx.playCardSnap();
  sfx.playMiniRainbowSweat();
  bankerCardsEl.className = 'cards-count-2 flex items-center justify-center gap-1.5 flex-1 my-0.5 min-h-[78px]';
  bankerCardsEl.innerHTML = '';
  bankerCardsEl.appendChild(createCardElement(b1, false));
  bankerCardsEl.appendChild(createFaceDownCardElement(true, 'card-sweat-flip'));
  if (bankerHintEl) bankerHintEl.textContent = 'SWEATING ' + missingColor.toUpperCase() + '...';

  // Hold dramatic tension for 1.85 seconds
  await wait(1850);

  // Stage C: Dramatic Flip Reveal of b2
  state.bankerHand.push(b2);
  sfx.playCardSnap();
  updateHandUI('banker', state.bankerHand, b1.color === b2.color ? 'Matched Color • STAND' : '2 Colors • Will Draw');
  updateHUD();

  const revealedCardEl = bankerCardsEl.children[1];
  if (revealedCardEl) {
    revealedCardEl.classList.add('card-reveal-pop');
  }

  if (dimmer) dimmer.classList.add('hidden');
  if (callout) callout.classList.add('hidden');
  bankerZone.classList.remove('hand-suspense');
  document.querySelectorAll<HTMLElement>('.bet-zone').forEach(function(z) {
    z.classList.remove('bet-zone-dimmed');
  });

  const isMiniRainbow = b2.color === missingColor;
  if (isMiniRainbow) {
    triggerRainbowBurstFlash();
    if (typeof MP !== 'undefined' && MP.active) mpMiniFx();
    if (miniZone) {
      miniZone.classList.remove('mini-rainbow-sweat-zone');
      miniZone.classList.add('winner-flash');
    }
    setBanner('🌈 MINI RAINBOW HIT! 4 COLORS ON THE FLOP (8:1)!', true);
    sfx.playWinFanfare(true);
    await wait(1450);
    if (miniZone) miniZone.classList.remove('winner-flash');
  } else {
    if (miniZone) miniZone.classList.remove('mini-rainbow-sweat-zone');
    setBanner('MINI RAINBOW MISSED (' + b2.color.toUpperCase() + ' DUPLICATED)', false);
    await wait(900);
  }

  return isMiniRainbow;
}

/**
 * Multi-Stage Theatrical Sweat Sequence when Player pairs p1.color === p2.color,
 * setting up a 4-Card Broken Rainbow Stand (15:1) / Natural Tie (35:1) sweat on b2.
 */
async function runBrokenRainbowSweatSequence(p1, b1, p2, b2) {
  const targetColor = b1.color;
  const pScore = p1.points + p2.points;
  const naturalTiePossible = pScore === b1.points || pScore === b1.points + 1;

  const dimmer = document.getElementById('sweat-spotlight-dimmer');
  const brokenZone = document.getElementById('bet-brokenRainbow');
  const natTieZone = document.getElementById('bet-naturalTie');
  const playerZone = document.getElementById('player-zone');
  const bankerZone = document.getElementById('banker-zone');
  const bankerCardsEl = document.getElementById('banker-cards');
  const bankerHintEl = document.getElementById('banker-action-hint');
  const playerHintEl = document.getElementById('player-action-hint');
  const callout = document.getElementById('mini-sweat-callout');
  const calloutBox = document.getElementById('mini-sweat-callout-box');
  const calloutTitle = document.getElementById('mini-sweat-callout-title');
  const calloutText = document.getElementById('mini-sweat-callout-text');
  const calloutPips = document.getElementById('mini-sweat-pips');

  const colorHexMap = {
    Red: '#ef4444',
    Blue: '#3b82f6',
    Yellow: '#facc15',
    Green: '#22c55e'
  };

  // Stage 1: Player Pair Lock-In & Spotlight Dimmer
  if (dimmer) dimmer.classList.remove('hidden');
  document.querySelectorAll<HTMLElement>('.bet-zone').forEach(function(z) {
    const keepLit = z.id === 'bet-brokenRainbow' || (naturalTiePossible && z.id === 'bet-naturalTie');
    if (!keepLit) z.classList.add('bet-zone-dimmed');
  });
  if (brokenZone) brokenZone.classList.add('broken-rainbow-sweat-zone');
  if (naturalTiePossible && natTieZone) natTieZone.classList.add('broken-rainbow-sweat-zone');

  playerZone.classList.add('hand-suspense');
  bankerZone.classList.add('hand-suspense');
  if (playerHintEl) playerHintEl.textContent = 'PAIR LOCKED • NEED ' + targetColor.toUpperCase();

  if (callout && calloutText && calloutPips) {
    if (calloutBox) {
      calloutBox.className = 'rounded-2xl bg-black/92 border-2 border-purple-400 px-3 py-2 text-center shadow-[0_0_32px_rgba(168,85,247,0.95)]';
    }
    if (calloutTitle) {
      calloutTitle.className = 'text-[9px] font-black tracking-widest uppercase text-purple-300';
      calloutTitle.textContent = naturalTiePossible
        ? '🧩 BROKEN RAINBOW (15:1) + NATURAL TIE (35:1) SWEAT!'
        : '🧩 BROKEN RAINBOW SWEAT (15 TO 1)';
    }
    calloutText.innerHTML =
      'PLAYER PAIR LOCKED • NEED BANKER <span style="color:' + colorHexMap[targetColor] + '; text-shadow:0 0 10px ' + colorHexMap[targetColor] + ';">' + targetColor.toUpperCase() + '</span>!';

    calloutPips.innerHTML =
      '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-white border border-white/80 shadow" style="background:' + colorHexMap[p1.color] + ';">✓ P-PAIR (' + p1.color.toUpperCase() + ')</span>' +
      '<span class="px-2 py-0.5 rounded-full text-[9px] font-black text-white border-2 border-dashed animate-pulse" style="border-color:' + colorHexMap[targetColor] + '; color:' + colorHexMap[targetColor] + ';">? B-PAIR (' + targetColor.toUpperCase() + ')</span>' +
      (naturalTiePossible ? '<span class="px-1.5 py-0.5 rounded-full text-[8.5px] font-black bg-emerald-500/30 border border-emerald-300 text-emerald-200">35:1 TIE LIVE</span>' : '');

    callout.classList.remove('hidden');
  }

  setBanner(
    naturalTiePossible
      ? '🧩 PLAYER PAIR LOCKED! SWEATING ' + targetColor.toUpperCase() + ' FOR BROKEN RAINBOW + NATURAL TIE!'
      : '🧩 PLAYER PAIR LOCKED! SWEATING BANKER ' + targetColor.toUpperCase() + ' FOR BROKEN RAINBOW (15:1)!',
    true
  );

  // Stage 2: Deal b2 Face-Down with Trembling Purple/Gold Fracture Aura & Crystalline Audio
  sfx.playCardSnap();
  sfx.playBrokenRainbowSweat();
  bankerCardsEl.className = 'cards-count-2 flex items-center justify-center gap-1.5 flex-1 my-0.5 min-h-[78px]';
  bankerCardsEl.innerHTML = '';
  bankerCardsEl.appendChild(createCardElement(b1, false));
  bankerCardsEl.appendChild(createFaceDownCardElement(true, 'broken-sweat-flip'));
  if (bankerHintEl) bankerHintEl.textContent = 'SWEATING ' + targetColor.toUpperCase() + '...';

  await wait(1850);

  // Stage 3: Dramatic Flip Reveal & Shattered Fracture Burst
  state.bankerHand.push(b2);
  sfx.playCardSnap();
  updateHandUI('banker', state.bankerHand, b1.color === b2.color ? 'Matched Color • STAND' : '2 Colors • Will Draw');
  updateHUD();

  const revealedCardEl = bankerCardsEl.children[1];
  if (revealedCardEl) {
    revealedCardEl.classList.add('card-reveal-pop');
  }

  if (dimmer) dimmer.classList.add('hidden');
  if (callout) callout.classList.add('hidden');
  playerZone.classList.remove('hand-suspense');
  bankerZone.classList.remove('hand-suspense');
  document.querySelectorAll<HTMLElement>('.bet-zone').forEach(function(z) {
    z.classList.remove('bet-zone-dimmed', 'broken-rainbow-sweat-zone');
  });

  const isBrokenRainbowHit = b2.color === targetColor;
  const bScore = b1.points + b2.points;
  const isNaturalTieHit = isBrokenRainbowHit && pScore === bScore;

  if (isBrokenRainbowHit) {
    triggerBrokenRainbowBurstFlash();
    if (brokenZone) brokenZone.classList.add('winner-flash');
    if (isNaturalTieHit && natTieZone) natTieZone.classList.add('winner-flash');

    setBanner(
      isNaturalTieHit
        ? '👑 NATURAL TIE + BROKEN RAINBOW! 35:1 + 15:1!'
        : '🧩 BROKEN RAINBOW HIT! 4-CARD STAND PAYS 15 TO 1!',
      true
    );
    sfx.playWinFanfare(true);
    await wait(1450);
    if (brokenZone) brokenZone.classList.remove('winner-flash');
    if (natTieZone) natTieZone.classList.remove('winner-flash');
  } else {
    setBanner('BANKER BREAKS PAIR (' + b2.color.toUpperCase() + ') • CONTINUING DRAW', false);
    await wait(900);
  }

  return isBrokenRainbowHit;
}

async function dealRound() {
  if (state.isDealing) return;
  if (MP.active) { if (!MP.dealGo) return; MP.dealGo = false; }   // only the table server starts a hand
  const totalBet = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
  if (totalBet <= 0 && !MP.active) return;   // at a table, players without a bet still watch the hand

  sfx.init();
  state.isDealing = true;
  if (totalBet > 0) {
    state.lastBets = Object.assign({}, state.bets);
    const lc = {}; Object.keys(state.bets).forEach(function(k) { if (state.bets[k] > 0) lc[k] = rbBetChips(k).slice(); });
    state.lastBetChips = lc;
  }
  clearSuspenseStyles();
  updateHUD();

  if (state.bets.progressive === 1 && !MP.active) {   // at a table the server's meter already includes the bet
    applyProgressiveMeterValue(state.progressiveMeter + 0.60);
    syncProgressiveBetToCloud(0.60);
  }

  state.playerHand = [];
  state.bankerHand = [];
  document.getElementById('player-cards').innerHTML = '';
  document.getElementById('banker-cards').innerHTML = '';
  document.getElementById('player-score-badge').textContent = '0';
  document.getElementById('banker-score-badge').textContent = '0';
  document.getElementById('player-rainbow-tag').classList.add('hidden');
  document.getElementById('banker-rainbow-tag').classList.add('hidden');
  document.getElementById('player-zone').classList.remove('rainbow-hit-glow');
  document.getElementById('banker-zone').classList.remove('rainbow-hit-glow');

  await requestServerDeal();
  const p1 = drawFromShoe();
  const b1 = drawFromShoe();
  const p2 = drawFromShoe();
  const b2 = drawFromShoe();
  const drawNextCard = function() {
    return drawFromShoe();
  };

  setBanner('DEALING INITIAL 4 CARDS...', false);

  state.playerHand.push(p1);
  sfx.playCardSnap();
  updateHandUI('player', state.playerHand, 'Card 1');
  updateHUD();
  await wait(680);

  state.bankerHand.push(b1);
  sfx.playCardSnap();
  updateHandUI('banker', state.bankerHand, 'Card 1');
  updateHUD();
  await wait(680);

  state.playerHand.push(p2);
  sfx.playCardSnap();
  updateHandUI('player', state.playerHand, p1.color === p2.color ? 'Matched Color • STAND' : '2 Colors • Will Draw');
  updateHUD();
  await wait(680);

  // Mutually exclusive initial flop sweat triggers:
  // 1) firstThreeColors.size === 3 -> Mini Rainbow Sweat (8:1)
  // 2) p1.color === p2.color -> Broken Rainbow (15:1) / Natural Tie (35:1) Sweat
  const firstThreeColors = new Set([p1.color, b1.color, p2.color]);
  let isMiniRainbow = false;

  if (firstThreeColors.size === 3) {
    isMiniRainbow = await runMiniRainbowSweatSequence(p1, b1, p2, b2);
  } else if (p1.color === p2.color) {
    await runBrokenRainbowSweatSequence(p1, b1, p2, b2);
  } else {
    state.bankerHand.push(b2);
    sfx.playCardSnap();
    updateHandUI('banker', state.bankerHand, b1.color === b2.color ? 'Matched Color • STAND' : '2 Colors • Will Draw');
    updateHUD();
    await wait(800);
  }

  // PLAYER COLOR-UNIQUENESS HIT / STAND PHASE
  if (p1.color === p2.color) {
    setBanner('PLAYER STANDS ON MATCHED ' + p1.color.toUpperCase(), false);
    await wait(700);
  } else {
    setBanner('PLAYER DRAWS 3RD CARD...', false);
    await wait(750);

    const p3 = drawNextCard();
    state.playerHand.push(p3);
    sfx.playCardSnap();

    const pColorsAfter3 = new Set(state.playerHand.map(function(c) { return c.color; }));
    if (pColorsAfter3.size === 3) {
      updateHandUI('player', state.playerHand, '3 Colors! Drawing 4th...');
      updateHUD();
      await wait(450);

      const p4 = drawNextCard();
      await runFourthCardRainbowSweatSequence({
        side: 'player',
        handArray: state.playerHand,
        fourthCard: p4,
        playerHasRainbow: false,
        playerPoints: 0
      });
    } else {
      updateHandUI('player', state.playerHand, 'Matched Color • Stand');
      setBanner('PLAYER STANDS AT 3 CARDS (' + p3.color + ' MATCHED)', false);
      await wait(850);
    }
    updateHUD();
  }

  // BANKER COLOR-UNIQUENESS HIT / STAND PHASE
  const playerHasRainbow = new Set(state.playerHand.map(function(c) { return c.color; })).size === 4;
  const playerPoints = state.playerHand.reduce(function(s, c) { return s + c.points; }, 0);

  if (b1.color === b2.color) {
    setBanner('BANKER STANDS ON MATCHED ' + b1.color.toUpperCase(), false);
    await wait(700);
  } else {
    setBanner('BANKER DRAWS 3RD CARD...', false);
    await wait(750);

    const b3 = drawNextCard();
    state.bankerHand.push(b3);
    sfx.playCardSnap();

    const bColorsAfter3 = new Set(state.bankerHand.map(function(c) { return c.color; }));
    if (bColorsAfter3.size === 3) {
      updateHandUI('banker', state.bankerHand, '3 Colors! Drawing 4th...');
      updateHUD();
      await wait(450);

      const b4 = drawNextCard();
      await runFourthCardRainbowSweatSequence({
        side: 'banker',
        handArray: state.bankerHand,
        fourthCard: b4,
        playerHasRainbow: playerHasRainbow,
        playerPoints: playerPoints
      });
    } else {
      updateHandUI('banker', state.bankerHand, 'Matched Color • Stand');
      setBanner('BANKER STANDS AT 3 CARDS (' + b3.color + ' MATCHED)', false);
      await wait(850);
    }
    updateHUD();
  }

  settleAndShowRecap(isMiniRainbow);
}

// ----------------------------------------------------------------------------
// 7. HAND AUDIT & EXPORT RENDERER
// ----------------------------------------------------------------------------
function renderAuditModal() {
  const listEl = document.getElementById('audit-list');
  const summaryEl = document.getElementById('audit-summary-line');

  const totalHands = state.handHistory.length;
  const totalNet = state.handHistory.reduce(function(acc, h) { return acc + h.netHand; }, 0);
  summaryEl.textContent = totalHands + ' Hand' + (totalHands === 1 ? '' : 's') + ' Recorded • Net: ' + (totalNet >= 0 ? '+' : '-') + formatMoney(Math.abs(totalNet));

  const filtered = state.handHistory.filter(function(h) {
    if (state.auditFilter === 'WINS') return h.netHand > 0;
    if (state.auditFilter === 'RAINBOWS') {
      return h.isMiniRainbow || h.isFourCardNoDraw || h.pRainbow || h.bRainbow || h.isDoubleRainbowOnly || h.isPotOfGold;
    }
    if (state.auditFilter === 'LIVE') return h.source === 'LIVE';
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="text-center text-xs text-zinc-400 py-8">No hands match the current filter (' + state.auditFilter + ').</div>';
    return;
  }

  listEl.innerHTML = '';
  filtered.slice(0, 250).forEach(function(item) {
    const isWin = item.netHand > 0;
    const isPush = item.netHand === 0;
    const netColor = isWin ? 'text-emerald-400' : isPush ? 'text-amber-300' : 'text-red-400';
    const netStr = (isWin ? '+' : item.netHand < 0 ? '-' : '') + formatMoney(Math.abs(item.netHand));

    const miniCardHtml = function(cards) {
      return cards
        .map(function(c) {
          const bgMap = {
            Red: 'bg-red-600 text-white border-red-300',
            Blue: 'bg-blue-600 text-white border-blue-300',
            Yellow: 'bg-yellow-400 text-black border-yellow-100',
            Green: 'bg-emerald-600 text-white border-emerald-300'
          };
          return '<span class="inline-flex items-center justify-center w-5 h-6 rounded text-[9px] font-black border ' + bgMap[c.color] + '">' + c.rank + '</span>';
        })
        .join('');
    };

    const sourceBadgeClass =
      item.source === 'SIM'
        ? 'bg-emerald-500/20 text-emerald-300'
        : item.source === 'TEST'
        ? 'bg-pink-500/25 text-pink-200'
        : 'bg-purple-500/25 text-purple-200';

    const card = document.createElement('div');
    card.className = 'rounded-2xl bg-white/5 border border-white/10 overflow-hidden transition-colors hover:border-amber-400/40';
    card.innerHTML =
      '<div class="audit-row-header p-2.5 cursor-pointer flex items-center justify-between gap-2">' +
        '<div class="min-w-0">' +
          '<div class="flex items-center gap-1.5 flex-wrap">' +
            '<span class="text-[10px] font-mono font-black text-amber-300">#' + item.handNumber + '</span>' +
            '<span class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase ' + sourceBadgeClass + '">' + item.source + '</span>' +
            '<span class="text-[11px] font-extrabold text-white truncate">' + item.scenarioLabel + '</span>' +
            (item.isMiniRainbow ? '<span class="px-1 rounded bg-sky-500/30 text-sky-200 text-[8px] font-black">MINI 8:1</span>' : '') +
          '</div>' +
          '<div class="flex items-center gap-2 mt-1 text-[10px]">' +
            '<div class="flex items-center gap-1">' +
              '<span class="text-blue-300 font-bold">P(' + item.pScore + '):</span>' +
              '<div class="flex gap-0.5">' + miniCardHtml(item.playerCards) + '</div>' +
            '</div>' +
            '<div class="flex items-center gap-1">' +
              '<span class="text-red-300 font-bold">B(' + item.bScore + '):</span>' +
              '<div class="flex gap-0.5">' + miniCardHtml(item.bankerCards) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="text-right shrink-0">' +
          '<div class="font-mono font-black text-xs ' + netColor + '">' + netStr + '</div>' +
          '<div class="text-[9px] text-zinc-400 font-mono">Bet ' + formatMoney(item.totalBet) + '</div>' +
          '<div class="text-[8px] text-zinc-500">' + item.timestamp + ' ▾</div>' +
        '</div>' +
      '</div>' +
      '<div class="audit-row-details hidden px-2.5 pb-2.5 pt-1.5 bg-black/50 border-t border-white/10 space-y-1 text-[10px]">' +
        '<div class="flex justify-between text-zinc-400 font-mono text-[9px] pb-1 border-b border-white/5">' +
          '<span>Shoe Left: ' + item.shoeRemaining + '</span>' +
          '<span>Prog Meter: ' + formatMoney(item.progMeterAfter) + '</span>' +
        '</div>' +
        item.results
          .map(function(r) {
            return (
              '<div class="flex items-start justify-between gap-2 py-0.5">' +
                '<div>' +
                  '<span class="font-bold text-zinc-200">' + r.label + '</span>' +
                  '<span class="text-zinc-400"> ($' + r.bet + ')</span>' +
                  '<div class="text-[9px] text-zinc-400">' + r.reason + '</div>' +
                '</div>' +
                '<span class="font-mono font-black shrink-0 ' +
                  (r.status === 'WIN' ? 'text-emerald-400' : r.status === 'PUSH' ? 'text-amber-300' : 'text-red-400') +
                '">' + r.status + ' (' + (r.net >= 0 ? '+' : '-') + '$' + Math.abs(r.net).toFixed(2) + ')</span>' +
              '</div>'
            );
          })
          .join('') +
      '</div>';

    card.querySelector<HTMLElement>('.audit-row-header').addEventListener('click', function() {
      card.querySelector<HTMLElement>('.audit-row-details').classList.toggle('hidden');
    });
    listEl.appendChild(card);
  });
}

function showExportToast(msg) {
  const toast = document.getElementById('export-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(function() { toast.classList.add('hidden'); }, 2800);
}

function buildAuditCsv(records) {
  const headers = [
    'Hand_Number',
    'Timestamp',
    'Source',
    'Scenario',
    'Mini_Rainbow',
    'Player_Score',
    'Player_Cards',
    'Banker_Score',
    'Banker_Cards',
    'Total_Wagered',
    'Total_Returned',
    'Net_Profit_Loss',
    'Progressive_Meter_After',
    'Wager_Breakdown'
  ];
  const escapeCsv = function(val) { return '"' + String(val).replace(/"/g, '""') + '"'; };
  const rows = records.map(function(h) {
    const pStr = h.playerCards.map(function(c) { return c.color[0] + '-' + c.rank; }).join(' ');
    const bStr = h.bankerCards.map(function(c) { return c.color[0] + '-' + c.rank; }).join(' ');
    const breakdown = h.results.map(function(r) { return r.label + ':$' + r.bet + '->' + r.status + '(' + (r.net >= 0 ? '+' : '') + r.net.toFixed(2) + ')'; }).join(' | ');
    return [
      h.handNumber,
      h.isoTime || h.timestamp,
      h.source,
      h.scenarioLabel,
      h.isMiniRainbow ? 'YES' : 'NO',
      h.pScore,
      pStr,
      h.bScore,
      bStr,
      h.totalBet.toFixed(2),
      h.totalReturned.toFixed(2),
      h.netHand.toFixed(2),
      h.progMeterAfter.toFixed(2),
      breakdown
    ]
      .map(escapeCsv)
      .join(',');
  });
  return [headers.join(',')].concat(rows).join('\n');
}

function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function() {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 150);
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showExportToast('Copied full audit report to clipboard!');
  } catch (e) {
    showExportToast('Unable to access clipboard on this device.');
  }
  document.body.removeChild(ta);
}

// ----------------------------------------------------------------------------
// 8. 100x / 1,000x / 10,000x FAST MONTE CARLO SIMULATOR (STRICTLY UNRANKED)
// ----------------------------------------------------------------------------
function getSimWagerProfile(profileKey) {
  const base = {
    player: 0,
    banker: 0,
    tie: 0,
    naturalTie: 0,
    brokenRainbow: 0,
    miniRainbow: 0,
    playerRainbow: 0,
    bankerRainbow: 0,
    doubleRainbow: 0,
    progressive: 0
  };

  if (profileKey === 'current') {
    const activeTotal = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
    if (activeTotal > 0) return Object.assign({}, state.bets);
    if (state.lastBets && Object.values(state.lastBets).reduce(function(a, b) { return a + b; }, 0) > 0) {
      return Object.assign({}, state.lastBets);
    }
    return Object.assign({}, base, { player: 10, miniRainbow: 5, playerRainbow: 5, bankerRainbow: 5, doubleRainbow: 2, progressive: 1 });
  }
  if (profileKey === 'rainbowHunter') {
    return Object.assign({}, base, { player: 10, miniRainbow: 5, playerRainbow: 5, bankerRainbow: 5, doubleRainbow: 2, progressive: 1 });
  }
  if (profileKey === 'flatAll') {
    return {
      player: 5,
      banker: 5,
      tie: 5,
      naturalTie: 5,
      brokenRainbow: 5,
      miniRainbow: 5,
      playerRainbow: 5,
      bankerRainbow: 5,
      doubleRainbow: 5,
      progressive: 1
    };
  }
  if (profileKey === 'optimalEdge') {
    return Object.assign({}, base, { player: 25, brokenRainbow: 10 });
  }
  if (profileKey === 'sideBetsOnly') {
    return {
      player: 0,
      banker: 0,
      tie: 5,
      naturalTie: 5,
      brokenRainbow: 5,
      miniRainbow: 5,
      playerRainbow: 5,
      bankerRainbow: 5,
      doubleRainbow: 5,
      progressive: 1
    };
  }
  return Object.assign({}, base, { player: 10 });
}

function updateSimProfileCostLabel() {
  const profileKey = document.getElementById('sim-profile').value;
  const bets = getSimWagerProfile(profileKey);
  const total = Object.values(bets).reduce(function(a, b) { return a + b; }, 0);
  document.getElementById('sim-bet-per-hand').textContent = '$' + total + ' / hand';
}

function runFastSimulation(numHands) {
  const profileKey = document.getElementById('sim-profile').value;
  const simBets = getSimWagerProfile(profileKey);
  const logToAudit = document.getElementById('sim-log-to-audit').checked;

  const startBankroll = state.balance;
  let simBankroll = startBankroll;
  let simProg = state.progressiveMeter;

  let totalWagered = 0;
  let totalReturned = 0;
  let biggestWin = 0;
  const bankrollCurve = [simBankroll];

  const hitCounts = {
    player: 0,
    banker: 0,
    tie: 0,
    naturalTie: 0,
    brokenRainbow: 0,
    miniRainbow: 0,
    playerRainbow: 0,
    bankerRainbow: 0,
    doubleRainbow: 0,
    progressive: 0
  };

  const simRecords = [];

  for (let i = 0; i < numHands; i++) {
    const p1 = drawFromShoe();
    const b1 = drawFromShoe();
    const p2 = drawFromShoe();
    const b2 = drawFromShoe();
    const pCards = [p1, p2];
    const bCards = [b1, b2];

    if (pCards[0].color !== pCards[1].color) {
      const p3 = drawFromShoe();
      pCards.push(p3);
      if (new Set(pCards.map(function(c) { return c.color; })).size === 3) {
        pCards.push(drawFromShoe());
      }
    }

    if (bCards[0].color !== bCards[1].color) {
      const b3 = drawFromShoe();
      bCards.push(b3);
      if (new Set(bCards.map(function(c) { return c.color; })).size === 3) {
        bCards.push(drawFromShoe());
      }
    }

    if (simBets.progressive === 1) {
      simProg += 0.60;
    }

    const outcome = evaluateRoundOutcome(pCards, bCards, simBets, simProg);
    simProg = outcome.nextProgMeter;
    simBankroll += outcome.netHand;
    totalWagered += outcome.totalBet;
    totalReturned += outcome.totalReturned;
    if (outcome.netHand > biggestWin) biggestWin = outcome.netHand;

    Object.keys(hitCounts).forEach(function(k) {
      if (outcome.naturalHits[k]) hitCounts[k]++;
    });

    const step = Math.max(1, Math.floor(numHands / 120));
    if (i % step === 0 || i === numHands - 1) {
      bankrollCurve.push(simBankroll);
    }

    const record = Object.assign({
      source: 'SIM',
      playerCards: pCards,
      bankerCards: bCards,
      shoeRemaining: getPlayableCardsLeft(),
      progMeterAfter: simProg
    }, outcome);
    simRecords.push(record);
    if (logToAudit) {
      recordHandToAudit(record);
    }
  }

  state.balance = simBankroll;
  state.lastSimRun = simRecords;
  updateHUD();
  sfx.playWinFanfare(simBankroll > startBankroll);

  const panel = document.getElementById('sim-results-panel');
  panel.classList.remove('hidden');

  const netPnl = simBankroll - startBankroll;
  const netEl = document.getElementById('sim-net-pnl');
  netEl.textContent = (netPnl >= 0 ? '+' : '-') + formatMoney(Math.abs(netPnl));
  netEl.className = 'text-sm font-black font-mono ' + (netPnl >= 0 ? 'text-emerald-400' : 'text-red-400');

  document.getElementById('sim-bankroll-flow').textContent = formatMoney(startBankroll) + ' → ' + formatMoney(simBankroll);
  const realizedRtp = totalWagered > 0 ? (totalReturned / totalWagered) * 100 : 0;
  document.getElementById('sim-realized-rtp').textContent = realizedRtp.toFixed(2) + '%';
  document.getElementById('sim-biggest-win').textContent = 'Max Hand: +' + formatMoney(biggestWin);
  document.getElementById('sim-prog-meter-end').textContent = 'Prog Meter: ' + formatMoney(simProg);

  renderSimSparkline(bankrollCurve, startBankroll);

  const rowsEl = document.getElementById('sim-breakdown-rows');
  rowsEl.innerHTML = Object.keys(WAGER_META)
    .map(function(k) {
      const hits = hitCounts[k];
      const obsPct = ((hits / numHands) * 100).toFixed(2);
      const theoPct = WAGER_META[k].theoHit;
      return (
        '<div class="px-2.5 py-1 flex items-center justify-between">' +
          '<span class="text-zinc-200 font-sans font-bold">' + WAGER_META[k].short + '</span>' +
          '<span>' +
            '<strong class="text-white">' + hits + '</strong>' +
            '<span class="text-zinc-400"> (' + obsPct + '% vs ' + theoPct + '%)</span>' +
          '</span>' +
        '</div>'
      );
    })
    .join('');
}

function renderSimSparkline(points, baseline) {
  const svg = document.getElementById('sim-sparkline');
  if (!svg || points.length < 2) return;
  const w = 360;
  const h = 72;
  const minVal = Math.min.apply(null, points.concat([baseline]));
  const maxVal = Math.max.apply(null, points.concat([baseline]));
  const range = Math.max(1, maxVal - minVal);

  const toX = function(idx) { return (idx / (points.length - 1)) * w; };
  const toY = function(val) { return h - 6 - ((val - minVal) / range) * (h - 12); };

  const baseY = toY(baseline);
  const polyPoints = points.map(function(v, idx) { return toX(idx).toFixed(1) + ',' + toY(v).toFixed(1); }).join(' ');
  const endVal = points[points.length - 1];
  const strokeColor = endVal >= baseline ? '#34d399' : '#f87171';

  svg.innerHTML =
    '<line x1="0" y1="' + baseY.toFixed(1) + '" x2="' + w + '" y2="' + baseY.toFixed(1) + '" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4 3" stroke-width="1"/>' +
    '<polyline fill="none" stroke="' + strokeColor + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="' + polyPoints + '"/>';
}

// ----------------------------------------------------------------------------
// 9. SETTLEMENT, LIVE HIGH-SCORE LOGGING & HAND RECAP INTEGRATION
// ----------------------------------------------------------------------------
function settleAndShowRecap(isMiniRainbow) {
  if (MP.active && Object.values(state.bets).every(function(v) { return v === 0; })) {
    // Watching only: nothing to settle.
    state.isDealing = false;
    serverPacket = null; serverTicket = null;
    updateHUD();
    setBanner('HAND COMPLETE • NEXT BETTING ROUND SOON', false);
    mpRoundDone(0);
    return;
  }
  const outcome = evaluateRoundOutcome(
    state.playerHand,
    state.bankerHand,
    state.bets,
    MP.active ? Number((state.progressiveMeter * (MP.progShare || 1)).toFixed(2)) : state.progressiveMeter   // a table jackpot is shared by its winners
  );

  if (outcome.jackpotWonAmount > 0) {
    syncProgressiveHitToCloud(outcome.jackpotWonAmount, outcome.nextProgMeter);
  } else {
    state.progressiveMeter = outcome.nextProgMeter;
    saveCachedProgressiveMeter(state.progressiveMeter);
  }
  state.balance += outcome.totalReturned;

  state.liveEligibleBalance += outcome.netHand;
  state.liveNetProfit += outcome.netHand;
  state.liveHandsCount += 1;

  if (state.liveEligibleBalance > state.livePeakBalance) {
    state.livePeakBalance = state.liveEligibleBalance;
  }
  if (outcome.netHand > state.liveBestHandWin) {
    state.liveBestHandWin = outcome.netHand;
  }

  syncPlayerScoreToCloud();

  try {
    const fmtC = function(cs) { return cs.map(function(c) { return c.color + ' ' + c.rank; }).join(', '); };
    const handLog = {
      eventType: 'HAND_SETTLED',
      gameMode: MP.active ? 'Multiplayer' : 'Single-Player',
      tableId: MP.active ? (MP.tableId || '') : '',
      roundOrHandId: (MP.active ? 'MP-' : 'SP-') + state.liveHandsCount,
      playerId: state.playerDocId || getOrCreateLocalPlayerId(),
      username: state.username || 'GuestPlayer',
      playerCards: fmtC(state.playerHand),
      bankerCards: fmtC(state.bankerHand),
      playerScore: outcome.pScore,
      bankerScore: outcome.bScore,
      handOutcome: outcome.scenarioCode,
      totalWager: outcome.totalBet,
      bets: Object.assign({}, state.bets),
      netProfit: outcome.netHand,
      balanceBefore: Number((state.balance - outcome.totalReturned + outcome.totalBet).toFixed(2)),
      balanceAfter: Number(state.balance.toFixed(2)),
      progressiveMeter: state.progressiveMeter
    };
    if (!MP.active) {
      fetch('/api/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(handLog)
      }).catch(function() {});
    }
    // Every hand (single-player and multiplayer) -> Google Sheet via Apps Script.
    // text/plain + no-cors avoids the CORS preflight Apps Script can't answer.
    if (HAND_SHEET_URL) {
      fetch(HAND_SHEET_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(handLog)
      }).catch(function() {});
    }
  } catch (_) {}

  outcome.results.forEach(function(r) {
    if (r.status === 'WIN') {
      const zoneEl = document.getElementById('bet-' + r.key);
      if (zoneEl) zoneEl.classList.add('winner-flash');
    }
  });

  recordHandToAudit(Object.assign({
    source: 'LIVE',
    playerCards: state.playerHand.slice(),
    bankerCards: state.bankerHand.slice(),
    shoeRemaining: getPlayableCardsLeft(),
    progMeterAfter: state.progressiveMeter
  }, outcome));

  setBanner(outcome.headline, outcome.netHand > 0 || outcome.isBigCelebration);
  if (outcome.netHand > 0 || outcome.isBigCelebration) {
    sfx.playWinFanfare(outcome.isBigCelebration);
  }

  Object.keys(state.bets).forEach(function(k) { state.bets[k] = 0; });
  renderPlacedChips();
  state.isDealing = false;
  updateHUD();

  mpRoundDone(outcome.netHand);
  const claimTicket = serverTicket;
  serverPacket = null; serverTicket = null;
  setTimeout(function() {
    showHandRecapModal(outcome);
    if (outcome.jackpotWonAmount > 0) {
      if (claimTicket) {
        openLtcPrizeClaimModal(outcome, claimTicket);
      } else {
        setBanner('JACKPOT HIT IN PRACTICE MODE — NO PRIZE (server unavailable)', false);
      }
    }
  }, MP.active ? 1500 : 550);   // multiplayer: let the winning hand slide / TIE land before the pop-up
}

function showHandRecapModal(data) {
  document.getElementById('recap-title').textContent = data.headline;
  document.getElementById('recap-subtitle').textContent = data.subline;

  const rankBadge = document.getElementById('recap-rank-badge');
  if (rankBadge) {
    rankBadge.className = 'mt-1 inline-block text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300';
    rankBadge.textContent = MP.active ? '🎲 MULTIPLAYER TABLE • SAME CARDS FOR EVERYONE' : '🏆 LIVE HAND LOGGED • PEAK: ' + formatMoney(state.livePeakBalance);
  }

  document.getElementById('recap-player-pts').textContent = data.pScore + ' PT' + (data.pScore === 1 ? '' : 'S');
  document.getElementById('recap-banker-pts').textContent = data.bScore + ' PT' + (data.bScore === 1 ? '' : 'S');

  const pCardsMini = document.getElementById('recap-player-cards');
  const bCardsMini = document.getElementById('recap-banker-cards');
  pCardsMini.innerHTML = '';
  bCardsMini.innerHTML = '';
  state.playerHand.forEach(function(c) { pCardsMini.appendChild(createCardElement(c, true)); });
  state.bankerHand.forEach(function(c) { bCardsMini.appendChild(createCardElement(c, true)); });

  const listEl = document.getElementById('recap-wagers-list');
  listEl.innerHTML = '';
  data.results.forEach(function(item) {
    const badgeClass =
      item.status === 'WIN'
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
        : item.status === 'PUSH'
        ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
        : 'bg-red-500/15 text-red-300 border-red-400/30';

    const netText =
      item.net > 0
        ? '+' + formatMoney(item.net)
        : item.net === 0
        ? '$0.00'
        : '-' + formatMoney(Math.abs(item.net));

    const netColor = item.net > 0 ? 'text-emerald-400' : item.net === 0 ? 'text-amber-300' : 'text-red-400';

    const row = document.createElement('div');
    row.className = 'flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs';
    row.innerHTML =
      '<div class="flex flex-col">' +
        '<span class="font-bold text-white">' + item.label + '</span>' +
        '<span class="text-[10px] text-zinc-400">Wager: ' + formatMoney(item.bet) + '</span>' +
      '</div>' +
      '<div class="flex items-center gap-2">' +
        '<span class="px-2 py-0.5 rounded-md border text-[10px] font-black ' + badgeClass + '">' + item.status + '</span>' +
        '<span class="font-mono font-extrabold ' + netColor + ' min-w-[64px] text-right">' + netText + '</span>' +
      '</div>';
    listEl.appendChild(row);
  });

  document.getElementById('recap-total-bet').textContent = formatMoney(data.totalBet);
  document.getElementById('recap-total-return').textContent = formatMoney(data.totalReturned);

  const netEl = document.getElementById('recap-net-result');
  if (data.netHand > 0) {
    netEl.textContent = '+' + formatMoney(data.netHand);
    netEl.className = 'text-lg font-black font-mono text-emerald-400';
  } else if (data.netHand === 0) {
    netEl.textContent = '$0.00';
    netEl.className = 'text-lg font-black font-mono text-amber-300';
  } else {
    netEl.textContent = '-' + formatMoney(Math.abs(data.netHand));
    netEl.className = 'text-lg font-black font-mono text-red-400';
  }

  const modal = document.getElementById('recap-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function hideHandRecapModal() {
  const modal = document.getElementById('recap-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}


// ----------------------------------------------------------------------------
// 10. INTERACTIVE STEP-BY-STEP RAINBOW BACCARAT TUTORIAL ENGINE
// ----------------------------------------------------------------------------
const TUTORIAL_STEPS = [
  {
    badge: 'STEP 1 OF 9',
    pill: 'BASICS • 1:1',
    title: '1. The 4-Color Deck & Main Bets (Player, Banker, Tie)',
    desc: 'Rainbow Baccarat uses an 8-deck shoe of 4 spectral colors (Red, Blue, Yellow, Green). Only Aces (1 pt) and Face Cards K/Q/J (0 pts) are in the shoe! Highest point total (0–4) wins 1:1 on Player or Banker; Ties pay 2:1.',
    highlightIds: ['bet-player', 'bet-banker', 'bet-tie'],
    sampleBetKey: 'player',
    exampleLabel: 'SAMPLE HAND: PLAYER WINS 2–1',
    exampleResult: 'PLAYER PAYS 1:1',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Red', rank: 'A' }],
    bCards: [{ color: 'Blue', rank: 'A' }, { color: 'Blue', rank: 'K' }]
  },
  {
    badge: 'STEP 2 OF 9',
    pill: 'DRAWING RULES',
    title: '2. Color-Uniqueness Hit & Stand Rules',
    desc: 'Player acts first, then Banker. If your first 2 cards are the SAME color, you STAND immediately. If they are DIFFERENT colors, you DRAW a 3rd card—and if all 3 colors are different, you DRAW a 4th card!',
    highlightIds: ['player-zone', 'banker-zone'],
    sampleBetKey: null,
    exampleLabel: '3 DISTINCT COLORS → DRAWS 4TH CARD',
    exampleResult: '4 CARDS = RAINBOW CHANCE!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'K' }, { color: 'Yellow', rank: 'Q' }, { color: 'Green', rank: 'A' }],
    bCards: [{ color: 'Green', rank: 'K' }, { color: 'Green', rank: 'Q' }]
  },
  {
    badge: 'STEP 3 OF 9',
    pill: 'PAYS 8 TO 1',
    title: '3. Mini Rainbow Bonus (8 to 1)',
    desc: 'Judged strictly on the initial 4 cards dealt (P1, B1, P2, B2). If the first 4 cards are all 4 distinct colors (1 Red, 1 Blue, 1 Yellow, 1 Green), Mini Rainbow wins 8:1 immediately—before any draw cards!',
    highlightIds: ['bet-miniRainbow'],
    sampleBetKey: 'miniRainbow',
    exampleLabel: 'INITIAL FLOP: R + B + Y + G',
    exampleResult: 'MINI RAINBOW WINS 8:1!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Yellow', rank: 'K' }],
    bCards: [{ color: 'Blue', rank: 'Q' }, { color: 'Green', rank: 'A' }]
  },
  {
    badge: 'STEP 4 OF 9',
    pill: 'PAYS 15 TO 1',
    title: '4. Broken Rainbow Bonus (15 to 1)',
    desc: 'Triggered when BOTH Player and Banker stand immediately on their first 2 cards (4 total cards dealt, zero draws). This happens whenever Player’s 2 cards match color AND Banker’s 2 cards match color.',
    highlightIds: ['bet-brokenRainbow'],
    sampleBetKey: 'brokenRainbow',
    exampleLabel: 'BOTH SIDES STAND AT 2 CARDS',
    exampleResult: 'BROKEN RAINBOW WINS 15:1!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Red', rank: 'K' }],
    bCards: [{ color: 'Blue', rank: 'Q' }, { color: 'Blue', rank: 'J' }]
  },
  {
    badge: 'STEP 5 OF 9',
    pill: 'PAYS 35 TO 1',
    title: '5. Natural Tie Bonus (35 to 1)',
    desc: 'Triggered when a Broken Rainbow occurs (both sides stand on 2 matched-color cards) AND Player and Banker tie with the exact same score (0–0, 1–1, or 2–2). Stacks with Broken Rainbow (15:1) & Tie (2:1)!',
    highlightIds: ['bet-naturalTie', 'bet-brokenRainbow'],
    sampleBetKey: 'naturalTie',
    exampleLabel: '4-CARD STAND TIED 1–1',
    exampleResult: 'NATURAL TIE WINS 35:1!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Red', rank: 'K' }],
    bCards: [{ color: 'Blue', rank: 'A' }, { color: 'Blue', rank: 'Q' }]
  },
  {
    badge: 'STEP 6 OF 9',
    pill: 'PAYS 10 TO 1',
    title: '6. Player Rainbow Bonus (10 to 1)',
    desc: 'Triggered when the Player hand draws to 4 cards and finishes with all 4 distinct colors (Red, Blue, Yellow, Green). Pays 10:1 whether Player wins, loses, or ties (pushes only if Double Rainbow hits).',
    highlightIds: ['bet-playerRainbow'],
    sampleBetKey: 'playerRainbow',
    exampleLabel: 'PLAYER 4-COLOR RAINBOW',
    exampleResult: 'PLAYER RAINBOW WINS 10:1!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'K' }, { color: 'Yellow', rank: 'Q' }, { color: 'Green', rank: 'A' }],
    bCards: [{ color: 'Yellow', rank: 'K' }, { color: 'Yellow', rank: 'J' }]
  },
  {
    badge: 'STEP 7 OF 9',
    pill: 'PAYS 10 TO 1',
    title: '7. Banker Rainbow Bonus (10 to 1)',
    desc: 'Triggered when the Banker hand draws to 4 cards and finishes with all 4 distinct colors (Red, Blue, Yellow, Green). Pays 10:1 regardless of hand winner (pushes only on Double Rainbow / Pot O’ Gold).',
    highlightIds: ['bet-bankerRainbow'],
    sampleBetKey: 'bankerRainbow',
    exampleLabel: 'BANKER 4-COLOR RAINBOW',
    exampleResult: 'BANKER RAINBOW WINS 10:1!',
    pCards: [{ color: 'Red', rank: 'Q' }, { color: 'Red', rank: 'K' }],
    bCards: [{ color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'K' }, { color: 'Yellow', rank: 'A' }, { color: 'Green', rank: 'Q' }]
  },
  {
    badge: 'STEP 8 OF 9',
    pill: 'PAYS 100 TO 1',
    title: '8. Double Rainbow Bonus (100 to 1)',
    desc: 'The ultimate 8-card spectacle! Triggered when BOTH Player and Banker draw to 4 cards and BOTH hands finish with all 4 distinct colors (provided it is not a 4–4 Ace tie). Pays a massive 100 to 1!',
    highlightIds: ['bet-doubleRainbow'],
    sampleBetKey: 'doubleRainbow',
    exampleLabel: 'BOTH HANDS 4-COLOR RAINBOWS',
    exampleResult: 'DOUBLE RAINBOW WINS 100:1!',
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'K' }, { color: 'Yellow', rank: 'Q' }, { color: 'Green', rank: 'A' }],
    bCards: [{ color: 'Yellow', rank: 'A' }, { color: 'Green', rank: 'K' }, { color: 'Red', rank: 'J' }, { color: 'Blue', rank: 'Q' }]
  },
  {
    badge: 'STEP 9 OF 9',
    pill: '100% METER',
    title: "9. Pot O' Gold $1 Progressive Jackpot",
    desc: 'Tap the glowing red $1 PROG sensor before dealing. If BOTH Player and Banker complete a 4-color rainbow AND all 8 cards are Aces (a 4–4 Rainbow Tie), you win 100% of the live Pot O’ Gold Jackpot meter!',
    highlightIds: ['bet-progressive'],
    sampleBetKey: 'progressive',
    exampleLabel: '8 ACES • DOUBLE RAINBOW 4–4 TIE',
    exampleResult: "WINS 100% POT O' GOLD!",
    pCards: [{ color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'A' }, { color: 'Yellow', rank: 'A' }, { color: 'Green', rank: 'A' }],
    bCards: [{ color: 'Yellow', rank: 'A' }, { color: 'Green', rank: 'A' }, { color: 'Red', rank: 'A' }, { color: 'Blue', rank: 'A' }]
  }
];

let activeTutorialStep = 0;

function openTutorialPromptModal() {
  const modal = document.getElementById('tutorial-prompt-modal');
  const nameSpan = document.getElementById('tut-prompt-username');
  if (nameSpan) nameSpan.textContent = (state.username || 'PLAYER').toUpperCase();
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeTutorialPromptModal() {
  const modal = document.getElementById('tutorial-prompt-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function clearTutorialHighlights() {
  document.querySelectorAll<HTMLElement>('.bet-zone, #bet-progressive, #player-zone, #banker-zone').forEach(function(el) {
    el.classList.remove('mini-rainbow-sweat-zone', 'double-rainbow-sweat-zone', 'bet-zone-dimmed', 'hand-suspense');
  });
}

function renderTutorialMiniCard(c) {
  const borderMap = {
    Red: 'border-red-600',
    Blue: 'border-blue-700',
    Yellow: 'border-yellow-500',
    Green: 'border-emerald-700'
  };
  const assetKey = c.rank + '-' + c.color;
  const src = CARD_ARTWORK_URLS[assetKey] || '';
  return '<div class="w-8 h-11 rounded-md overflow-hidden bg-[#F8F4E9] border ' + (borderMap[c.color] || 'border-white') + ' shadow">' +
    (src ? '<img src="' + src + '" alt="' + assetKey + '" class="w-full h-full object-cover block" />' : '<span class="text-[10px] font-black text-black">' + c.rank + '</span>') +
  '</div>';
}

function renderInteractiveTutorialStep() {
  const step = TUTORIAL_STEPS[activeTutorialStep] || TUTORIAL_STEPS[0];
  document.getElementById('tut-step-badge').textContent = step.badge;
  document.getElementById('tut-payout-pill').textContent = step.pill;
  document.getElementById('tut-title').textContent = step.title;
  document.getElementById('tut-desc').textContent = step.desc;
  document.getElementById('tut-example-label').textContent = step.exampleLabel;
  document.getElementById('tut-example-result').textContent = step.exampleResult;

  const pct = Math.round(((activeTutorialStep + 1) / TUTORIAL_STEPS.length) * 100);
  document.getElementById('tut-progress-bar').style.width = pct + '%';

  const stage = document.getElementById('tut-cards-stage');
  stage.innerHTML =
    '<div class="bg-blue-950/60 border border-blue-400/35 rounded-xl p-1.5 flex flex-col items-center">' +
      '<span class="text-[8.5px] font-black text-blue-300 uppercase mb-1">Player Hand</span>' +
      '<div class="flex items-center justify-center gap-1">' + step.pCards.map(renderTutorialMiniCard).join('') + '</div>' +
    '</div>' +
    '<div class="bg-red-950/60 border border-red-400/35 rounded-xl p-1.5 flex flex-col items-center">' +
      '<span class="text-[8.5px] font-black text-red-300 uppercase mb-1">Banker Hand</span>' +
      '<div class="flex items-center justify-center gap-1">' + step.bCards.map(renderTutorialMiniCard).join('') + '</div>' +
    '</div>';

  const prevBtn = document.getElementById('btn-tut-prev');
  const nextBtn = document.getElementById('btn-tut-next');
  const tryBtn = document.getElementById('btn-tut-try-bet');

  prevBtn.disabled = activeTutorialStep === 0;
  nextBtn.textContent = activeTutorialStep === TUTORIAL_STEPS.length - 1 ? 'Finish & Play ✓' : 'Next →';

  if (step.sampleBetKey) {
    tryBtn.classList.remove('hidden');
    const meta = WAGER_META[step.sampleBetKey];
    tryBtn.textContent = step.sampleBetKey === 'progressive'
      ? '✨ Tap to Bet $1 Progressive'
      : '✨ Tap to Bet ' + (meta ? meta.short : step.sampleBetKey);
  } else {
    tryBtn.classList.add('hidden');
  }

  // Spotlight the relevant felt zone(s) on the live table below
  clearTutorialHighlights();
  if (step.highlightIds && step.highlightIds.length > 0) {
    document.querySelectorAll<HTMLElement>('.bet-zone, #bet-progressive').forEach(function(el) {
      if (step.highlightIds.indexOf(el.id) === -1) {
        el.classList.add('bet-zone-dimmed');
      } else {
        el.classList.add(activeTutorialStep >= 7 ? 'double-rainbow-sweat-zone' : 'mini-rainbow-sweat-zone');
      }
    });
    step.highlightIds.forEach(function(id) {
      if (id === 'player-zone' || id === 'banker-zone') {
        const z = document.getElementById(id);
        if (z) z.classList.add('hand-suspense');
      }
    });
  }
}

function startInteractiveTutorial(stepIndex) {
  closeUsernameModal();
  closeTutorialPromptModal();
  activeTutorialStep = typeof stepIndex === 'number' ? stepIndex : 0;
  const overlay = document.getElementById('interactive-tutorial-overlay');
  if (overlay) {
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
  }
  renderInteractiveTutorialStep();
}

function closeInteractiveTutorial() {
  const overlay = document.getElementById('interactive-tutorial-overlay');
  if (overlay) {
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
  }
  clearTutorialHighlights();
  setBanner('TUTORIAL COMPLETE • PLACE YOUR BETS & TAP DEAL', true);
}

// ----------------------------------------------------------------------------
// 6. INITIALIZATION & EVENT WIRING
// ----------------------------------------------------------------------------
function initApp() {
  try {
    const savedSpeed = parseInt(window.localStorage.getItem('rb_play_speed_idx') || '1', 10);
    if (!isNaN(savedSpeed) && savedSpeed >= 0 && savedSpeed < PLAY_SPEEDS.length) {
      state.speedIndex = savedSpeed;
    }
  } catch (e) {}

  buildAndShuffleShoe(false);
  renderChipRack();
  renderPlacedChips();
  updateSpeedButtonUI();
  updateHUD();

  // First run = no saved username. Returning players keep their saved name
  // and never see the username / tutorial prompts again.
  let savedHandle = loadSavedUsername();
  if (!savedHandle) {   // first visit: named after the device; they can change it from the top bar
    savedHandle = deviceHandle();
    persistUsernameLocally(savedHandle);
    rbNewPlayer = true;
    // then, once we know roughly where they are, work the place in too (unless they've already picked a name)
    const autoName = savedHandle;
    fetch('/api/place', { cache: 'no-store' }).then(function(r) { return r.ok ? r.json() : null; }).then(function(p) {
      const place = p && (p.city || p.region);
      if (!place || loadSavedUsername() !== autoName) return;
      const name = funHandle(place);
      state.username = name;
      persistUsernameLocally(name);
      document.getElementById('hud-username').textContent = name;
      mpSend({ t: 'name', name: name });   // (only if already at a table)
      syncPlayerScoreToCloud();
    }).catch(function() {});
  }
  state.username = savedHandle;
  const hudName = document.getElementById('hud-username');
  hudName.textContent = savedHandle;
  hudName.title = 'Tap to change your name';
  hudName.addEventListener('click', function(e) { e.stopPropagation(); openUsernameModal(true); });
  closeUsernameModal();   // a first-time player picks a handle after choosing a game (see rbIntroPick)
  initModeSelect();
  // The opening screen is the pop-up menu (the black felt, seen from a seat): SINGLE PLAYER goes straight into single
  // player, MULTIPLAYER goes to the live table to pick a seat. (rbIntroShow, the live-table menu, is no longer used.)
  let menuErr = '';
  try { menuErr = sessionStorage.getItem('rb_menu_err') || ''; if (menuErr) sessionStorage.removeItem('rb_menu_err'); } catch (e) {}
  showModeModal(menuErr);

  initFirebaseLeaderboard();
  initGlobalProgressive();
  initVisitorCounter();

  document.getElementById('btn-random-username').addEventListener('click', function() {
    document.getElementById('username-input').value = generateRandomHandle();
    document.getElementById('username-error').classList.add('hidden');
  });

  document.getElementById('username-form').addEventListener('submit', function(e) {
    e.preventDefault();
    submitUsernameChoice();
  });

  document.getElementById('btn-save-username').addEventListener('click', function(e) {
    e.preventDefault();
    submitUsernameChoice();
  });

  document.getElementById('btn-skip-guest').addEventListener('click', function() {
    if (rbRenaming) { rbRenaming = false; closeUsernameModal(); return; }   // (Cancel)
    const guestHandle = 'Guest_' + Math.floor(1000 + Math.random() * 9000);
    completeUsernameEntry(guestHandle);
  });

  const leaderboardModal = document.getElementById('leaderboard-modal');
  const openLeaderboard = function() {
    renderLeaderboardModal();
    leaderboardModal.classList.remove('hidden');
    leaderboardModal.classList.add('flex');
    manualRefreshLeaderboard();
  };
  document.getElementById('btn-leaderboard').addEventListener('click', openLeaderboard);
  document.getElementById('hud-leader-ticker').addEventListener('click', openLeaderboard);
  document.getElementById('btn-welcome-leaderboard').addEventListener('click', function() {
    if (!state.username) {
      completeUsernameEntry(document.getElementById('username-input').value || generateRandomHandle());
    } else {
      closeUsernameModal();
    }
    openLeaderboard();
  });
  document.getElementById('btn-refresh-leaderboard').addEventListener('click', manualRefreshLeaderboard);
  document.getElementById('close-leaderboard').addEventListener('click', function() {
    leaderboardModal.classList.add('hidden');
    leaderboardModal.classList.remove('flex');
  });
  document.querySelectorAll<HTMLElement>('.lb-sort-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.leaderboardSortBy = btn.getAttribute('data-lb-sort');
      document.querySelectorAll<HTMLElement>('.lb-sort-btn').forEach(function(b) {
        const active = b === btn;
        b.className = 'lb-sort-btn py-1.5 rounded-lg text-[10px] uppercase ' +
          (active ? 'bg-amber-400 text-black font-black' : 'bg-white/10 text-zinc-200 font-bold');
      });
      renderLeaderboardModal();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-bet]').forEach(function(el) {
    el.addEventListener('click', function() {
      const betKey = el.getAttribute('data-bet');
      handlePlaceBet(betKey, el);
    });
  });

  document.getElementById('btn-clear').addEventListener('click', clearBets);
  document.getElementById('btn-rebet').addEventListener('click', rebetPrevious);
  document.getElementById('btn-deal').addEventListener('click', function() { if (MP.active) mpReadyClick(); else dealRound(); });

  document.getElementById('btn-speed').addEventListener('click', cyclePlaySpeed);

  document.getElementById('btn-open-tutorial').addEventListener('click', function() {
    startInteractiveTutorial(0);
  });

  document.getElementById('btn-tutorial-accept').addEventListener('click', function() {
    closeTutorialPromptModal();
    startInteractiveTutorial(0);
  });

  document.getElementById('btn-tutorial-decline').addEventListener('click', function() {
    closeTutorialPromptModal();
    setBanner('PLACE YOUR BETS • TAP DEAL');
  });

  document.getElementById('btn-tutorial-close').addEventListener('click', closeInteractiveTutorial);

  document.getElementById('btn-tut-prev').addEventListener('click', function() {
    if (activeTutorialStep > 0) {
      activeTutorialStep -= 1;
      sfx.playChipClink();
      renderInteractiveTutorialStep();
    }
  });

  document.getElementById('btn-tut-next').addEventListener('click', function() {
    if (activeTutorialStep < TUTORIAL_STEPS.length - 1) {
      activeTutorialStep += 1;
      sfx.playChipClink();
      renderInteractiveTutorialStep();
    } else {
      sfx.playWinFanfare(false);
      closeInteractiveTutorial();
    }
  });

  document.getElementById('btn-tut-try-bet').addEventListener('click', function() {
    const step = TUTORIAL_STEPS[activeTutorialStep];
    if (!step || !step.sampleBetKey) return;
    const targetEl = document.getElementById('bet-' + step.sampleBetKey);
    if (targetEl) {
      handlePlaceBet(step.sampleBetKey, targetEl);
    }
  });

  document.getElementById('btn-sound').addEventListener('click', function() {
    sfx.muted = !sfx.muted;
    document.getElementById('icon-sound-on').classList.toggle('hidden', sfx.muted);
    document.getElementById('icon-sound-off').classList.toggle('hidden', !sfx.muted);
  });

  const auditModal = document.getElementById('audit-modal');
  document.getElementById('btn-audit').addEventListener('click', function() {
    renderAuditModal();
    auditModal.classList.remove('hidden');
    auditModal.classList.add('flex');
  });
  document.getElementById('close-audit').addEventListener('click', function() {
    auditModal.classList.add('hidden');
    auditModal.classList.remove('flex');
  });
  document.querySelectorAll<HTMLElement>('.audit-filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.auditFilter = btn.getAttribute('data-audit-filter');
      document.querySelectorAll<HTMLElement>('.audit-filter-btn').forEach(function(b) {
        const active = b === btn;
        b.className = 'audit-filter-btn px-2 py-1 rounded-lg text-[10px] shrink-0 ' +
          (active ? 'bg-amber-400 text-black font-black' : 'bg-white/10 text-zinc-200 font-bold');
      });
      renderAuditModal();
    });
  });
  document.getElementById('btn-clear-audit').addEventListener('click', function() {
    state.handHistory = [];
    const badge = document.getElementById('audit-badge');
    if (badge) badge.classList.add('hidden');
    renderAuditModal();
  });
  document.getElementById('btn-export-csv').addEventListener('click', function() {
    if (state.handHistory.length === 0) {
      showExportToast('No hands in audit log to export yet.');
      return;
    }
    const csv = buildAuditCsv(state.handHistory.slice().reverse());
    triggerFileDownload('rainbow_baccarat_audit_' + Date.now() + '.csv', csv, 'text/csv;charset=utf-8;');
    showExportToast('Exported ' + state.handHistory.length + ' hands to CSV!');
  });
  document.getElementById('btn-export-json').addEventListener('click', function() {
    if (state.handHistory.length === 0) {
      showExportToast('No hands in audit log to export yet.');
      return;
    }
    const payload = {
      game: 'Rainbow Baccarat',
      player: state.username,
      exportedAt: new Date().toISOString(),
      currentProgressiveMeter: state.progressiveMeter,
      livePeakBalance: state.livePeakBalance,
      totalHands: state.handHistory.length,
      hands: state.handHistory.slice().reverse()
    };
    triggerFileDownload('rainbow_baccarat_audit_' + Date.now() + '.json', JSON.stringify(payload, null, 2), 'application/json');
    showExportToast('Exported ' + state.handHistory.length + ' hands to JSON!');
  });
  document.getElementById('btn-copy-audit').addEventListener('click', function() {
    if (state.handHistory.length === 0) {
      showExportToast('No hands in audit log to copy yet.');
      return;
    }
    const summaryLines = [
      'RAINBOW BACCARAT — HAND AUDIT REPORT (' + state.handHistory.length + ' Hands) • Player: ' + state.username,
      'Progressive Meter: ' + formatMoney(state.progressiveMeter) + ' | Live Peak: ' + formatMoney(state.livePeakBalance),
      '------------------------------------------------------------'
    ].concat(
      state.handHistory
        .slice()
        .reverse()
        .slice(-50)
        .map(function(h) {
          const pCards = h.playerCards.map(function(c) { return c.color[0] + '-' + c.rank; }).join(',');
          const bCards = h.bankerCards.map(function(c) { return c.color[0] + '-' + c.rank; }).join(',');
          return '#' + h.handNumber + ' [' + h.source + '] ' + h.scenarioLabel + ' | P(' + h.pScore + '):[' + pCards + '] vs B(' + h.bScore + '):[' + bCards + '] | Bet $' + h.totalBet.toFixed(2) + ' | Net ' + (h.netHand >= 0 ? '+' : '') + '$' + h.netHand.toFixed(2);
        })
    ).join('\n');
    copyTextFallback(summaryLines);
  });

  const simModal = document.getElementById('sim-modal');
  document.getElementById('btn-sim').addEventListener('click', function() {
    updateSimProfileCostLabel();
    simModal.classList.remove('hidden');
    simModal.classList.add('flex');
  });
  document.getElementById('close-sim').addEventListener('click', function() {
    simModal.classList.add('hidden');
    simModal.classList.remove('flex');
  });
  document.getElementById('sim-profile').addEventListener('change', updateSimProfileCostLabel);
  document.querySelectorAll<HTMLElement>('.run-sim-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const count = parseInt(btn.getAttribute('data-sim-count'), 10) || 100;
      runFastSimulation(count);
    });
  });
  document.getElementById('btn-sim-export-csv').addEventListener('click', function() {
    if (!state.lastSimRun || state.lastSimRun.length === 0) return;
    const numbered = state.lastSimRun.map(function(r, idx) {
      return Object.assign({ handNumber: idx + 1, timestamp: new Date().toISOString() }, r);
    });
    const csv = buildAuditCsv(numbered);
    triggerFileDownload('rainbow_baccarat_sim_' + numbered.length + 'x_' + Date.now() + '.csv', csv, 'text/csv;charset=utf-8;');
  });
  document.getElementById('btn-sim-open-audit').addEventListener('click', function() {
    simModal.classList.add('hidden');
    simModal.classList.remove('flex');
    renderAuditModal();
    auditModal.classList.remove('hidden');
    auditModal.classList.add('flex');
  });

  const rulesModal = document.getElementById('rules-modal');
  document.getElementById('btn-rules').addEventListener('click', function() {
    rulesModal.classList.remove('hidden');
    rulesModal.classList.add('flex');
  });
  document.getElementById('close-rules').addEventListener('click', function() {
    rulesModal.classList.add('hidden');
    rulesModal.classList.remove('flex');
  });
  document.querySelectorAll<HTMLElement>('.rtp-tab-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const target = btn.getAttribute('data-rtp-tab');
      document.querySelectorAll<HTMLElement>('.rtp-tab-btn').forEach(function(b) {
        const active = b === btn;
        b.className = 'rtp-tab-btn py-1.5 rounded-lg text-[10px] uppercase ' +
          (active ? 'bg-amber-400 text-black font-black' : 'bg-white/10 text-zinc-200 font-bold');
      });
      ['paytable', 'bonuses', 'matrix', 'rules'].forEach(function(pane) {
        document.getElementById('rtp-pane-' + pane).classList.toggle('hidden', pane !== target);
      });
    });
  });


  document.getElementById('ltc-btn-refuse').addEventListener('click', function() {
    closeLtcPrizeClaimModal();
  });
  document.getElementById('ltc-btn-accept').addEventListener('click', function() {
    showLtcModalStep('ltc-step-input');
    document.getElementById('ltc-address-input').focus();
  });
  document.getElementById('ltc-btn-back-offer').addEventListener('click', function() {
    showLtcModalStep('ltc-step-offer');
  });
  document.getElementById('ltc-btn-review').addEventListener('click', function() {
    const raw = document.getElementById('ltc-address-input').value;
    const check = validateLitecoinAddress(raw);
    const msgEl = document.getElementById('ltc-validation-msg');
    if (!check.valid) {
      msgEl.className = 'rounded-xl px-3 py-2 text-[11px] font-bold bg-red-950/80 border border-red-400/50 text-red-200';
      msgEl.textContent = '✕ ' + check.error;
      return;
    }
    msgEl.className = 'hidden rounded-xl px-3 py-2 text-[11px] font-bold';
    pendingLtcClaimContext.validatedAddress = check.address;
    pendingLtcClaimContext.addressType = check.type;
    document.getElementById('ltc-confirm-type').textContent = check.type;
    document.getElementById('ltc-confirm-address').textContent = check.address;
    showLtcModalStep('ltc-step-confirm');
  });
  document.getElementById('ltc-btn-back-input').addEventListener('click', function() {
    showLtcModalStep('ltc-step-input');
  });
  document.getElementById('ltc-btn-confirm').addEventListener('click', function() {
    submitLtcPrizeClaim();
  });
  document.getElementById('ltc-btn-done').addEventListener('click', function() {
    closeLtcPrizeClaimModal();
  });

  document.getElementById('recap-btn-new').addEventListener('click', function() {
    hideHandRecapModal();
    setBanner('PLACE YOUR BETS • TAP DEAL');
  });

  document.getElementById('recap-btn-rebet').addEventListener('click', function() {
    hideHandRecapModal();
    rebetPrevious();
    if (Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0) > 0) {
      dealRound();
    }
  });
}

// ----------------------------------------------------------------------------
// MULTIPLAYER TABLE MODE
// The table server runs the 15s betting clock and deals one set of cards for the
// whole table. Every client feeds those cards through the normal dealing
// animation (via serverPacket) and settles its own bets with the normal payout code.
// ----------------------------------------------------------------------------
function mpServerUrl() {
  try {
    const q = new URLSearchParams(window.location.search).get('mp');
    if (q) return q;
  } catch (e) {}
  if (MP_SERVER_URL) return MP_SERVER_URL;
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    return (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host + '/mp';
  }
  return 'ws://localhost:8787/mp';
}

function showModeModal(errText?) {
  if (MP.introUsed) {   // the opening screen is the menu now: start it again, with the message
    try { if (errText) sessionStorage.setItem('rb_menu_err', errText); } catch (e) {}
    window.location.reload(); return;
  }
  const m = document.getElementById('mode-modal');
  const err = document.getElementById('mode-error');
  m.style.display = 'flex';
  if (window.rbMenuTable) window.rbMenuTable(true);
  err.textContent = errText || '';
  err.classList.toggle('show', !!errText);
}
function hideModeModal() { document.getElementById('mode-modal').style.display = 'none'; if (window.rbMenuTable) window.rbMenuTable(false); }

// Single player at the table: the multiplayer table is built in the betting area and your felt (and $1 progressive) is
// laid into one seat, exactly as at a live table; nobody else sits, and there are no seats to take. The play area above
// is single player's own. Its camera is the table's seat view, fitted to the betting area.
const SP_SEAT = 2;
function spTableInit() {
  if (document.body.classList.contains('sp-table')) return;
  document.body.classList.add('sp-table');
  if (!MP.slots) MP.slots = mpBuildScene();
  mpPlaceFelt(SP_SEAT);
  spCamera();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(spCamera);
}
function spCamera() {
  if (MP.introZoom) return;   // the opening screen's zoom is running; it places the table itself when it lands
  document.querySelectorAll<HTMLElement>('.mp-tilt').forEach(function(el) { el.style.transition = 'none'; el.style.transform = 'none'; });
  const st = document.getElementById('mp-stage'), scene = document.getElementById('mp-scene');
  const top = document.getElementById('top-arena'), bot = document.getElementById('bottom-betting-area');
  top.style.height = bot.style.height = '';   // start from the usual half-and-half split
  const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
  const g = mpSeatGeom(SP_SEAT), stTop = st.getBoundingClientRect().top;
  const Hs = H - mpBarH() * 0.5 + 6;   // the strip's bottom edge comes down to the middle of the chip row, as at the table
  const place = function(k) {
    const ty = Hs - 6 - (MP_PH / 2 + 12) * k;
    scene.style.transform = 'translate(' + (W / 2) + 'px,' + ty + 'px) scale(' + k + ') rotate(' + g.a + 'deg) translate(' + (-g.x) + 'px,' + (-g.y) + 'px)';
  };
  st.classList.add('sv'); st.classList.remove('ov', 'noseat');
  const pl = scene.querySelector<HTMLElement>('.mp-plate'); if (pl) pl.style.visibility = 'visible';
  scene.style.transition = 'none';
  // 1) as big as it can be with every spot's printing (names, odds, diamonds) on screen; the zoom is about the middle of
  //    the screen, so the printing's edges grow in a straight line with it (measured small, where all of it shows)
  const k0 = Math.max(0.05, Math.min(1.67 * W / (MP_PW * 1.5), (Hs - 12) / (MP_PH + 24)));
  const ks = k0 * 0.55; place(ks);
  const ex = spPrintExtent(); let kFit = k0;
  if (ex) { const sl = st.getBoundingClientRect().left, m = 4; kFit = ks * Math.min((W / 2 - m) / Math.max(1, W / 2 - (ex[0] - sl)), (W / 2 - m) / Math.max(1, (ex[1] - sl) - W / 2)); }
  // 2) ...and no bigger than puts the top of the Pot O' Gold just under the balance / jackpot row (where the pot lands
  //    also moves in a straight line with the zoom, so two trial placements give that zoom exactly)
  const bal = document.getElementById('hud-balance'), row = bal && bal.parentElement && bal.parentElement.parentElement;
  let kPot = kFit;
  const target = row && row.offsetHeight ? row.getBoundingClientRect().bottom + 8 : null;
  if (target !== null) { place(k0); const y0 = spPotTop(); place(k0 * 1.25); const y1 = spPotTop();
    if (isFinite(y0) && isFinite(y1) && Math.abs(y1 - y0) > 0.5) kPot = k0 + (target - y0) * (k0 * 0.25) / (y1 - y0); }
  const k = Math.max(k0 * 0.6, Math.min(kFit, kPot));
  place(k);
  // 3) if the table couldn't grow far enough, the play area comes down to meet the pot (its card areas get a bit taller)
  if (target !== null) {
    const gap = Math.floor(spPotTop() - target);
    if (gap > 2) {
      top.style.height = 'calc(50dvh + ' + gap + 'px)'; bot.style.height = 'calc(50dvh - ' + gap + 'px)';
      const H2 = st.clientHeight, Hs2 = H2 - mpBarH() * 0.5 + 6, ty = Hs2 - 6 - (MP_PH / 2 + 12) * k;   // same zoom, same spot on the screen
      scene.style.transform = 'translate(' + (W / 2) + 'px,' + ty + 'px) scale(' + k + ') rotate(' + g.a + 'deg) translate(' + (-g.x) + 'px,' + (-g.y) + 'px)';
    }
  }
  window.__spcam = { k0: k0, kFit: kFit, kPot: kPot, k: k };
  void scene.offsetWidth; scene.style.transition = '';
}
function spPotTop() {   // the top of the drawn Pot O' Gold (its picture layer is the size of a whole seat)
  const slot = MP.slots && MP.slots[SP_SEAT], pot = slot && slot.host.querySelector('.mp-pot'); let t = Infinity;
  if (pot) pot.querySelectorAll('path,circle,ellipse,image,use,polygon').forEach(function(e) {
    if (e.closest('defs')) return; const r = e.getBoundingClientRect(); if (r.height > 0) t = Math.min(t, r.top);
  });
  return t;
}
function spPrintExtent() {   // left / right edge of what's printed in your spots (their backgrounds may run off, as at the table)
  // the table draws each spot's lettering as a curved drawing as wide as the spot, so measure the letters and shapes in it
  let L = Infinity, R = -Infinity;
  document.querySelectorAll<HTMLElement>('#real-felt [id^="bet-"]').forEach(function(z) {
    const zw = z.getBoundingClientRect().width;
    z.querySelectorAll<HTMLElement>('text, polygon, path, circle, ellipse, image, use, span').forEach(function(e) {
      if (e.closest<HTMLElement>('defs') || e.closest<HTMLElement>('.placed-chip-stack') || e.closest<HTMLElement>('svg.inset-0')) return;
      if (e.tagName === 'SPAN' && (e.querySelector<HTMLElement>('*') || !e.textContent.trim())) return;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.width > zw * 0.85) return;   // (not the spot's own fill)
      L = Math.min(L, r.left); R = Math.max(R, r.right);
    });
  });
  return isFinite(L) ? [L, R] : null;
}

// ---- the opening screen: the live table in table view, full screen, with SINGLE PLAYER / MULTIPLAYER laid on the felt ----
function rbIntroShow() {
  const intro = document.getElementById('rb-intro'), st = document.getElementById('mp-stage');
  MP.introUsed = true;
  MP.introHome = { parent: st.parentNode, next: st.nextSibling };   // where the table normally lives
  intro.querySelector<HTMLElement>('.ri-slot').appendChild(st);
  document.body.classList.add('rb-intro');
  try { const e = sessionStorage.getItem('rb_menu_err'); if (e) { sessionStorage.removeItem('rb_menu_err'); const el = document.getElementById('ri-err'); el.textContent = e; el.classList.add('show'); } } catch (e) {}
  if (!MP.slots) { MP.slots = mpBuildScene(); mpPlaceFelt(-1); }
  const scene = document.getElementById('mp-scene');
  // the two choices, on the felt where PLAYER and BANKER are written
  // the boxes' tops level with the point 90% of the way down the gold centre line (boxes are 230 tall, centred on y)
  const dv = /y="([\d.]+)" width="6" height="([\d.]+)"/.exec(mpOvDivider()), y = dv ? +dv[1] + 0.9 * +dv[2] + 115 : MP_OV_TOP + 430;
  scene.insertAdjacentHTML('beforeend', '<div id="mp-picks">' +
    '<button type="button" class="sp" style="left:' + (1500 - 155 * MP_OV_S) + 'px;top:' + y + 'px" aria-label="Single player: play at your own pace, with the global leaderboard and the Pot O\' Gold progressive"><b>SINGLE<br>PLAYER</b><small>TAP TO PLAY</small></button>' +
    '<button type="button" class="mp" style="left:' + (1500 + 155 * MP_OV_S) + 'px;top:' + y + 'px" aria-label="Multiplayer: take a seat at a live table with up to 5 other players"><b>MULTI<br>PLAYER</b><small>TAP TO PLAY</small></button></div>');
  const picks = document.getElementById('mp-picks');
  if (MP_GRAIN) picks.querySelectorAll<HTMLElement>('button').forEach(function(b) { b.style.backgroundImage = 'url(' + MP_GRAIN + ')'; });   // the felt's own weave
  picks.querySelector<HTMLElement>('.sp').addEventListener('click', function(e) { e.stopPropagation(); rbIntroPick('sp'); });
  picks.querySelector<HTMLElement>('.mp').addEventListener('click', function(e) { e.stopPropagation(); rbIntroPick('mp'); });
  MP.seat = -1; MP.view = 'table';
  MP.introResize = function() { if (document.body.classList.contains('rb-intro') && !MP.introGoing) mpCamera(false); };
  window.addEventListener('resize', MP.introResize);
  mpCamera(false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(MP.introResize);
}
function rbIntroHome() {   // the table back in its usual place in the page
  const st = document.getElementById('mp-stage'), h = MP.introHome;
  if (h && st.parentNode !== h.parent) h.parent.insertBefore(st, h.next && h.next.parentNode === h.parent ? h.next : null);
}
function rbIntroPick(which) {
  if (MP.introGoing) return;
  MP.introGoing = true;
  try { sfx.init(); } catch (e) {}
  const intro = document.getElementById('rb-intro'), picks = document.getElementById('mp-picks');
  const err = document.getElementById('ri-err'); err.classList.remove('show');
  picks.classList.add('gone'); intro.classList.add('going');
  setTimeout(function() { picks.remove(); }, 450);
  if (which === 'mp') {
    // the choices go, SIT HERE comes up, and the table settles into the multiplayer screen (menu bar on top)
    MP.pendingJoin = true; MP.fromIntro = true;
    document.body.classList.remove('rb-intro');
    rbIntroHome();
    document.body.classList.add('mp-mode');
    mpInitStage();
    try { mpRender(); } catch (e) {}
    requestAnimationFrame(function() { mpCamera(true); });
    if (state.username) mpJoin(); else openUsernameModal();   // a first-time player picks a handle, then joins
    return;
  }
  // Single player: zoom straight down into your seat's betting felt, then the play area comes up above it
  MP.pendingJoin = false;
  const st = document.getElementById('mp-stage'), scene = document.getElementById('mp-scene');
  const tilts = document.querySelectorAll<HTMLElement>('.mp-tilt'), c = MP.cam;
  const t0 = scene.style.transform, tilt0 = tilts[0].style.transform;
  // 1) work out where single player puts the table (the page laid out for single player, measured, nothing drawn yet)
  const ph = document.createElement('div'); ph.style.cssText = 'flex:1 1 0;min-height:0';
  rbIntroHome();
  spTableInit();
  const t1 = scene.style.transform, r1 = st.getBoundingClientRect();
  MP.introZoom = true;   // (nothing else re-places the table until the zoom lands)
  st.parentNode.insertBefore(ph, st);   // keeps the single-player layout as it is while the table is borrowed for the zoom
  intro.querySelector<HTMLElement>('.ri-slot').appendChild(st);
  const r0 = st.getBoundingClientRect();
  const P = (MP_3D.P * (c ? c.k : 0.12)).toFixed(1);
  // 2) from table view to there: the same 2D zoom single player uses, while the tilt flattens and slides it into place
  [scene].concat([].slice.call(tilts)).forEach(function(el) { el.style.transition = 'none'; });
  scene.style.transform = t0;
  tilts.forEach(function(el) { el.style.transform = tilt0; });
  void scene.offsetWidth;
  scene.style.transition = ''; tilts.forEach(function(el) { el.style.transition = ''; });
  scene.style.transform = t1;
  tilts.forEach(function(el) { el.style.transform = 'translate(' + (r1.left - r0.left).toFixed(1) + 'px,' + (r1.top - r0.top).toFixed(1) + 'px) perspective(' + P + 'px) rotateX(0deg)'; });
  intro.classList.add('fade');   // the single-player screen shows through around the table as it comes in
  requestAnimationFrame(function() { setTimeout(function() {   // (timed from when the zoom actually starts drawing)
    // 3) hand the table back to the single-player screen, exactly where the zoom left it
    tilts.forEach(function(el) { el.style.transition = 'none'; el.style.transform = 'none'; });
    ph.remove();
    rbIntroHome();
    document.body.classList.remove('rb-intro');
    window.removeEventListener('resize', MP.introResize);
    MP.introZoom = false;
    spCamera();
    void scene.offsetWidth; tilts.forEach(function(el) { el.style.transition = ''; });
    MP.introGoing = false;
    if (!state.username) openUsernameModal();   // first time: pick a handle (then the tutorial offer)
  }, 950); });
}
function initModeSelect() {
  document.getElementById('btn-mode-single').addEventListener('click', function() {
    sfx.init();
    MP.pendingJoin = false;
    hideModeModal();
    try { spTableInit(); } catch (e) { console.error('single-player table', e); }
    if (rbNewPlayer) { rbNewPlayer = false; openTutorialPromptModal(); }   // first visit: offer the walkthrough
  });
  document.getElementById('btn-mode-multi').addEventListener('click', function() {
    sfx.init();
    MP.pendingJoin = true;
    hideModeModal();
    // straight to the seat screen: the live table in table view, with the open seats to tap
    MP.fromIntro = true;
    document.body.classList.add('mp-mode');
    mpInitStage();
    try { mpRender(); } catch (e) {}
    requestAnimationFrame(function() { mpCamera(true); });
    mpJoin();
  });
  document.getElementById('sp-exit').addEventListener('click', function() {
    if (!window.confirm('Exit to the game menu? Your current single-player bankroll will reset.')) return;
    window.location.reload();   // the menu is shown on every load
  });
  document.getElementById('mp-leave').addEventListener('click', function() {
    if (!window.confirm('Leave the table and go back to the menu? Your table bankroll will be lost.')) return;
    MP.left = true;
    try { if (MP.ws) MP.ws.close(); } catch (e) {}
    window.location.reload();
  });
}

function mpSend(obj) {
  if (MP.ws && MP.ws.readyState === 1) { try { MP.ws.send(JSON.stringify(obj)); } catch (e) {} }
}

// A cover over the single-player layout while we connect, so choosing Multiplayer goes straight to the table.
function mpCoverShow() {
  if (document.getElementById('mp-connecting')) return;
  const el = document.createElement('div');
  el.id = 'mp-connecting'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Finding your table');
  el.innerHTML = '<svg viewBox="0 0 120 64" aria-hidden="true">' + ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].map(function(c, i) {
    const r = 56 - i * 7; return '<path d="M' + (60 - r) + ' 62 A' + r + ' ' + r + ' 0 0 1 ' + (60 + r) + ' 62" fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/>';
  }).join('') + '</svg><div class="t">FINDING YOUR TABLE</div><div class="d"><i></i><i></i><i></i></div>';
  document.body.appendChild(el);
}
function mpCoverHide() {
  const el = document.getElementById('mp-connecting'); if (!el) return;
  el.classList.add('out'); setTimeout(function() { el.remove(); }, 260);
}
function mpJoin() {
  if (!MP.fromIntro) mpCoverShow();
  MP.pendingJoin = false;
  setBanner('CONNECTING TO TABLE…', true);
  mpConnect();
}

function mpConnect() {
  let ws;
  try { ws = new WebSocket(mpServerUrl()); } catch (e) { mpConnectFailed(); return; }
  MP.ws = ws;
  ws.onopen = function() { mpSend({ t: 'hello', name: state.username }); };
  ws.onmessage = function(ev) {
    let m = null;
    try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m && typeof m.t === 'string') mpHandle(m);
  };
  ws.onerror = function() {};
  ws.onclose = function() {
    if (MP.ws !== ws) return;
    MP.ws = null; MP.connected = false;
    clearTimeout(MP.connTimer);
    if (MP.left) return;
    if (MP.active) mpReconnect(); else mpConnectFailed();
  };
  clearTimeout(MP.connTimer);
  MP.connTimer = setTimeout(function() {
    if (!MP.connected) { try { ws.close(); } catch (e) {} }
  }, 8000);
}

function mpConnectFailed() {
  mpCoverHide();
  setBanner('PLACE YOUR BETS • TAP DEAL', false);
  showModeModal("Couldn't reach the multiplayer table server. Try again, or play single player.");
}

function mpReconnect() {
  MP.retries += 1;
  if (MP.retries > 6) {
    setBanner('DISCONNECTED FROM TABLE', true);
    document.getElementById('mp-info').textContent = '⚠ OFFLINE';
    MP.phase = 'idle';
    updateHUD();
    return;
  }
  MP.phase = 'idle';
  setBanner('CONNECTION LOST • RECONNECTING…', true);
  updateHUD();
  setTimeout(function() { if (!MP.left && !MP.ws) mpConnect(); }, 1200 * MP.retries);
}

// ---- table chat: panel + one message line that scrolls along the whole inner arch, on the felt ----
const MP_LED = { lift: 26, get Rb() { return MP_RX - MP_BW / 2 - 14 - this.lift; }, FS: 34, PAD: 330, SPEED: 150, GAP: 90 };
// keep the message line a fixed 5 screen px further above the betting strip, whatever the zoom
function mpLedLift(k) {
  const lift = k > 0 ? Math.max(0, MP_RBAR.TEXT / k - 5) : 0; if (Math.abs(lift - MP_LED.lift) < 0.5) return;
  MP_LED.lift = lift;
  const Rb = MP_LED.Rb, t0 = MP_B[0], t1 = MP_B[6], a = mpLedArc(Rb + 10, t0, t1, 2), b = mpLedArc(Rb - 50, t1, t0, 2);
  const cp = document.querySelector<HTMLElement>('#mpledc path'), lp = document.getElementById('mpledpath');
  if (cp) cp.setAttribute('d', a + 'L' + b.slice(1) + 'Z');
  if (lp) lp.setAttribute('d', mpLedArc(Rb, t0 - MP_LED.PAD, t1 + 6, 2));
}
const MP_REACTS = ['👏', '😬', '🌈', '🔥', '😂', '😭', '🍀', '🎉'];

// ---- countdown: a rainbow bar that grows left to right just above the betting strip; the round starts when it is full ----
const MP_PILL_DROP = 30;   // screen px: how much lower the PLAYER / BANKER score pills sit (names follow them)
const MP_RBAR = { W: 5, GAP: 3, TEXT: 14 };   // screen px: bar thickness, gap to the strip, and how far the message line sits above the strip
function mpCamPt(P) {   // scene point -> stage pixels, from the current camera
  const c = MP.cam; if (!c) return null;
  if (!c.seated) return mp3dPt(P[0], P[1], 0, c);
  const a = c.a * Math.PI / 180, dx = P[0] - c.gx, dy = P[1] - c.gy;
  return [c.tx + c.k * (dx * Math.cos(a) - dy * Math.sin(a)), c.ty + c.k * (dx * Math.sin(a) + dy * Math.cos(a))];
}
// ---- table view as a real table: the felt tilted away from you in 3D, with the rail's padded side, a trim band with
// studs, a pedestal on four claw feet and its shadow on the floor drawn around it (scene units: the felt is z = 0, up is +z) ----
const MP_3D = {
  A: 56, P: 5000,            // tilt (deg) and camera distance
  PX: 1502, PY: 1420,        // the point the table tilts about (middle of the felt)
  R: 1768, CY: 762, TOP: 294, // the rail's outer edge: a half circle (centre PX, CY) with straight sides up to TOP
  SIDE: 92, BAND: 58,        // padded rail side, then the trim band under it
  FLOOR: 1300,               // felt height above the floor
  LED: 1604                  // radius of the LED ring, along the inside of the rail
};
function mp3dPt(x, y, z, c) {   // scene point (x, y, z) -> stage pixels, table view camera
  const a = c.A * Math.PI / 180, dx = x - MP_3D.PX, dy = y - MP_3D.PY;
  const yr = dy * Math.cos(a) - z * Math.sin(a), zr = dy * Math.sin(a) + z * Math.cos(a), w = 1 - zr / MP_3D.P;
  return [c.tx + c.k * dx / w, c.ty + c.k * yr / w];
}
// the rail's outer edge, left back corner -> round the front -> right back corner, pulled in by `inset`
function mp3dRim(inset) {
  const T = MP_3D, r = T.R - inset, pts = [];
  for (let y = T.TOP + 40; y < T.CY; y += 60) pts.push([T.PX - r, y]);
  for (let i = 0; i <= 72; i++) { const t = Math.PI - i * Math.PI / 72; pts.push([T.PX + r * Math.cos(t), T.CY + r * Math.sin(t)]); }
  for (let y = T.CY - 60; y >= T.TOP + 40; y -= 60) pts.push([T.PX + r, y]);
  return pts;
}
// the rail's colour, read off the felt picture (each theme's rail differs a little)
function mp3dRailRGB(cb) {
  const im = new Image();
  im.onload = function() {
    try {
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const cx = cv.getContext('2d');
      cx.drawImage(im, 1180, 1610, 40, 40, 0, 0, 40, 40);   // a patch of the front rail
      const d = cx.getImageData(0, 0, 40, 40).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (n) cb([r / n, g / n, b / n]);
    } catch (e) {}
  };
  im.src = mpThemePlate();
}
function mp3dShade(rgb, f, a?) { return 'rgba(' + rgb.map(function(v) { return Math.round(Math.max(0, Math.min(255, v * f))); }).join(',') + ',' + (a == null ? 1 : a) + ')'; }
// LEDs set into the inside of the rail; they tilt with the felt (drawn in the scene). Gold for the gold themes, rainbow for the rainbow ones.
function mpLedRingSvg() {
  const T = MP_3D, r = T.LED, pts = [], step = 66;
  for (let y = T.TOP + 70; y < T.CY; y += step) pts.push([T.PX - r, y]);
  const n = Math.round(Math.PI * r / step);
  for (let i = 0; i <= n; i++) { const t = Math.PI - i * Math.PI / n; pts.push([T.PX + r * Math.cos(t), T.CY + r * Math.sin(t)]); }
  for (let y = T.CY - step; y >= T.TOP + 70; y -= step) pts.push([T.PX + r, y]);
  const rb = ['#ff5a5a', '#ffa53a', '#ffe14a', '#4ee07a', '#4f9bff', '#b06bff'];
  let dots = '';
  pts.forEach(function(q, i) {
    const k = Math.floor(i / pts.length * rb.length * 2) % rb.length;
    dots += '<g transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')" style="--c:' + rb[k] + '"><circle class="h" r="20"/><circle class="d" r="6.5"/></g>';
  });
  return '<svg class="mp-leds" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '" aria-hidden="true"><defs>' +
    '<radialGradient id="mpled-g"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' + dots + '</svg>';
}
// ---- behind the table: the table's own felt (theme colour + woven grain) with pots of gold scattered over it. Each pot
// fades out from one side to the other (the side it starts from is random per pot), so they sit softly in the cloth ----
const MP_CARPET = '/assets/carpet.webp';   // casino carpet, one repeat: black with a gold lattice, like the floor in the casino photo
const MP_FLOOR = { BACK: -700, FRONT: 5200, HALF: 6400, TILE: 400 };   // carpet: far edge (just behind the dealer's side), near edge, half-width, size of one repeat (table units)
// the carpet lies on the floor under the table: a flat sheet in the table's own 3D space, dropped to floor level
function mp3dFloor(c, st) {
  let fl = document.getElementById('mp-floor');
  if (!fl) {
    const sv = document.getElementById('mp-3d');
    sv.insertAdjacentHTML('beforebegin', '<div id="mp-floor" aria-hidden="true"></div>');
    fl = document.getElementById('mp-floor');
  }
  const F = MP_FLOOR, T = MP_3D;
  // The carpet runs on back under the casino photo and melts into the photo's own floor: find the floor lines that land
  // a little above and just below the photo's bottom edge, start the carpet at the first (see-through) and have it
  // solid by the second; the far part also dims into the room's warm haze, as the photo's floor does
  const fy = function(y) { return mp3dPt(T.PX, y, -T.FLOOR, c)[1]; };
  const findY = function(sy) { let a = -40000, b = T.PY; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fy(m) < sy) a = m; else b = m; } return (a + b) / 2; };
  const pb = mp3dPt(T.PX, T.TOP, 0, c)[1] + 14;   // the photo's bottom edge on screen (see mp3dRoom)
  const yFar = findY(pb - 70), yNear = findY(pb + 6);
  const back = Math.min(F.BACK, yFar), L = Math.max(10, (yNear - back) * c.k);
  MP.floor3d = { back: back, near: yNear, front: F.FRONT, half: F.HALF, tile: F.TILE, carpet: MP_CARPET };
  if (MP.gl) { fl.style.display = 'none'; return; }   // the 3D table draws the carpet itself
  fl.style.display = '';
  fl.style.backgroundImage = 'linear-gradient(180deg,rgba(16,11,6,.85) 0px,rgba(16,11,6,.55) ' + (L * 1.2).toFixed(0) + 'px,rgba(16,11,6,.15) ' + (L * 2.6).toFixed(0) + 'px,rgba(0,0,0,0) ' + (L * 4).toFixed(0) + 'px),url(' + (MP_GRAIN || '') + '),url(' + MP_CARPET + ')';
  fl.style.webkitMaskImage = fl.style.maskImage = 'linear-gradient(180deg,rgba(0,0,0,0) 0px,rgba(0,0,0,.55) ' + (L * 0.55).toFixed(0) + 'px,#000 ' + L.toFixed(0) + 'px)';
  fl.style.left = '0px'; fl.style.top = '0px';
  // sized and placed at table-view scale (a small box), so the phone draws it small; the perspective is scaled to match
  const k = c.k;
  fl.style.width = (2 * F.HALF * k).toFixed(1) + 'px'; fl.style.height = ((F.FRONT - back) * k).toFixed(1) + 'px';
  fl.style.backgroundSize = '100% 100%,' + (96 * k).toFixed(2) + 'px ' + (96 * k).toFixed(2) + 'px,' + (F.TILE * k).toFixed(2) + 'px ' + (F.TILE * k).toFixed(2) + 'px';
  fl.style.transform = 'translate(' + c.tx.toFixed(2) + 'px,' + c.ty.toFixed(2) + 'px) perspective(' + (T.P * k).toFixed(1) + 'px) rotateX(' + c.A + 'deg) translate3d(' + (-F.HALF * k).toFixed(1) + 'px,' + ((back - T.PY) * k).toFixed(1) + 'px,' + (-T.FLOOR * k).toFixed(1) + 'px)';
}
function mp3dRoom(c, st) {
  const W = c.W, H = c.H;
  let seed = 5150; const rnd = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };   // the same scatter every time
  const sides = [[0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]];   // from the left, right, top, bottom
  let o = '<defs>' + sides.map(function(d, i) {
      return '<linearGradient id="m3-pf' + i + '" x1="' + d[0] + '" y1="' + d[1] + '" x2="' + d[2] + '" y2="' + d[3] + '"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<mask id="m3-pm' + i + '" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#m3-pf' + i + ')"/></mask>';
    }).join('') +
    '<symbol id="m3-pot" viewBox="0 0 284 259"><image href="' + MP_POT_IMG + '" width="284" height="259"/></symbol>' +   // the pot picture once, reused for every pot
    (MP_GRAIN ? '<pattern id="m3-grain" patternUnits="userSpaceOnUse" width="64" height="64"><image href="' + MP_GRAIN + '" width="64" height="64"/></pattern>' : '') +
    '<radialGradient id="m3-vig" cx=".5" cy=".45" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>' +
    '<radialGradient id="m3-lit" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="' + W + '" height="' + H + '" style="fill:var(--felt,#232220)"/>' +
    (MP_GRAIN ? '<rect width="' + W + '" height="' + H + '" fill="url(#m3-grain)" opacity=".5"/>' : '');
  // the casino behind the table: the photo fills the top half, its floor running just under the table's back edge
  { const back = mp3dPt(MP_3D.PX, MP_3D.TOP, 0, c)[1], bot = back + 14;
    let ph = bot, pw = ph * 1299 / 348; if (pw < W) { pw = W; ph = pw * 348 / 1299; }
    // (a touch out of focus, as a camera focused on the table would see the room behind it)
    if (window.RB_ROOM_PHOTO) o +=
      '<image href="' + window.RB_ROOM_PHOTO + '" x="' + ((W - pw) / 2).toFixed(1) + '" y="' + (bot - ph).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="' + ph.toFixed(1) + '" preserveAspectRatio="none"/>' +
      '<defs><linearGradient id="m3-rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05040a" stop-opacity=".7"/><stop offset=".35" stop-color="#05040a" stop-opacity=".2"/><stop offset=".8" stop-color="#05040a" stop-opacity=".05"/><stop offset="1" stop-color="#05040a" stop-opacity="0"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + bot.toFixed(1) + '" fill="url(#m3-rd)"/>'; }

  o += 
    '<ellipse cx="' + (W / 2) + '" cy="' + (H * 0.55) + '" rx="' + (W * 0.8) + '" ry="' + (H * 0.45) + '" fill="url(#m3-lit)"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#m3-vig)"/>';
  return o;
}
// everything around the tilted felt, in stage pixels: floor shadow, pedestal and feet, trim band with studs, the rail's side
function mp3dDraw() {
  const st = document.getElementById('mp-stage'), c = MP.cam; if (!st || !c) return;
  let svg = document.getElementById('mp-3d');
  if (!svg) {
    st.insertAdjacentHTML('afterbegin', '<svg id="mp-room" aria-hidden="true"></svg><svg id="mp-3d" aria-hidden="true"></svg>');
    svg = document.getElementById('mp-3d');
  }
  if (c.seated) return;   // kept as drawn for table view; hidden in seat view
  document.getElementById('mp-room').innerHTML = mp3dRoom(c, st);
  // the table in real 3D (WebGL, js/table3d.js) when the phone can; otherwise the flat drawing below
  let gl = document.getElementById('mp-gl') as HTMLCanvasElement;
  if (!gl && window.RB3D && !MP.glOff) { svg.insertAdjacentHTML('afterend', '<canvas id="mp-gl" aria-hidden="true"></canvas>'); gl = document.getElementById('mp-gl') as HTMLCanvasElement; }
  MP.gl = false; mp3dFloor(c, st);
  if (gl && !MP.glOff) {
    let ok = false;
    try { ok = window.RB3D.draw({ T: MP_3D, cam: c, rail: MP.railRGB || [80, 60, 44], floor: MP.floor3d, cups: mpCupPts() }); } catch (e) { ok = false; }
    if (ok) {
      MP.gl = true; mp3dFloor(c, st);   // (hides the flat carpet)
      st.classList.add('gl');   // (the 3D table has its own raised back rail; the flat one is hidden in table view)
      // just the room in the table's shadow behind its back edge stays flat (it falls on the photo)
      const T = MP_3D, yb = mp3dPt(T.PX, T.TOP - 360, 0, c)[1], L = mp3dPt(T.PX - T.R, T.TOP, 0, c), Rr = mp3dPt(T.PX + T.R, T.TOP, 0, c), hh = Math.max(8, 26 * c.k / 0.13);
      svg.innerHTML = '<defs><linearGradient id="m3-bk" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".35" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>' +
        '<rect x="' + (L[0] - 20).toFixed(1) + '" y="' + (yb - hh).toFixed(1) + '" width="' + (Rr[0] - L[0] + 40).toFixed(1) + '" height="' + (hh + 2).toFixed(1) + '" fill="url(#m3-bk)"/>';
      return;
    }
    MP.glOff = true; gl.remove();   // no WebGL here: flat drawing from now on
  }
  const T = MP_3D, P = function(x, y, z) { return mp3dPt(x, y, z, c); }, f = function(q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); };
  const rgb = MP.railRGB || [80, 60, 44];
  const band = function(inset, z0, z1) {   // a strip of the table's side between heights z0 and z1
    const rim = mp3dRim(inset);
    return rim.map(function(q) { return f(P(q[0], q[1], z0)); }).concat(rim.slice().reverse().map(function(q) { return f(P(q[0], q[1], z1)); })).join(' ');
  };
  const y0 = (T.TOP + T.CY + T.R) / 2, zU = -(T.SIDE + T.BAND), zF = -T.FLOOR;   // pedestal stands under the middle of the table
  let o = '<defs>' +
    '<radialGradient id="m3-sh"><stop offset="0" stop-color="#000" stop-opacity=".8"/><stop offset=".6" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="m3-col" x1="0" x2="1"><stop offset="0" stop-color="#050505"/><stop offset=".3" stop-color="#2b2b2d"/><stop offset=".42" stop-color="#4a4a4e"/><stop offset=".6" stop-color="#1a1a1c"/><stop offset="1" stop-color="#030303"/></linearGradient>' +
    '<linearGradient id="m3-leg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2c"/><stop offset="1" stop-color="#070707"/></linearGradient>' +
    '<linearGradient id="m3-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b878"/><stop offset=".45" stop-color="#b7864a"/><stop offset="1" stop-color="#6f4a24"/></linearGradient>' +
    '<radialGradient id="m3-stud" cx=".35" cy=".3"><stop offset="0" stop-color="#fffbe8"/><stop offset=".35" stop-color="#d8cfb8"/><stop offset="1" stop-color="#5d574a"/></radialGradient>' +
    '</defs>';
  // floor shadow
  { const cc = P(T.PX, y0 + 120, zF), ex = P(T.PX + T.R * 1.05, y0 + 120, zF), ey = P(T.PX, y0 + 120 + T.R * 0.8, zF);
    o += '<ellipse cx="' + cc[0].toFixed(1) + '" cy="' + cc[1].toFixed(1) + '" rx="' + Math.abs(ex[0] - cc[0]).toFixed(1) + '" ry="' + Math.max(4, Math.abs(ey[1] - cc[1])).toFixed(1) + '" fill="url(#m3-sh)"/>'; }
  // claw feet: back pair first (behind the column), then the column, then the front pair
  const foot = function(sx, sy) {
    const hub = [T.PX + sx * 120, y0 + sy * 90, zF + 230], knee = [T.PX + sx * 520, y0 + sy * 330, zF + 170], toe = [T.PX + sx * 760, y0 + sy * 470, zF + 40];
    const a = P(hub[0], hub[1], hub[2]), b = P(knee[0], knee[1], knee[2]), d = P(toe[0], toe[1], toe[2]);
    const ball = P(toe[0], toe[1], zF + 40), br = Math.max(3, 62 * c.k);
    // a cabriole leg: thick at the hub, tapering to the ankle (outline built along the curve)
    const L = [], Rr = [], hl = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16, m = 1 - u;
      const x = m * m * a[0] + 2 * m * u * b[0] + u * u * d[0], y = m * m * a[1] + 2 * m * u * b[1] + u * u * d[1];
      const tx = 2 * m * (b[0] - a[0]) + 2 * u * (d[0] - b[0]), ty = 2 * m * (b[1] - a[1]) + 2 * u * (d[1] - b[1]), tl = Math.hypot(tx, ty) || 1;
      const w = Math.max(1.5, (130 - 70 * u + 25 * Math.sin(Math.PI * u)) * c.k) / 2, nx = -ty / tl, ny = tx / tl;
      L.push([x + nx * w, y + ny * w]); Rr.push([x - nx * w, y - ny * w]); hl.push([x - Math.abs(nx) * 0 + nx * w * 0.45, y - w * 0.55]);
    }
    return '<polygon points="' + L.concat(Rr.reverse()).map(f).join(' ') + '" fill="url(#m3-leg)"/>' +
      '<polyline points="' + hl.map(f).join(' ') + '" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="' + Math.max(.6, 14 * c.k).toFixed(1) + '" stroke-linecap="round"/>' +
      '<circle cx="' + ball[0].toFixed(1) + '" cy="' + ball[1].toFixed(1) + '" r="' + br.toFixed(1) + '" fill="#0b0b0c"/>' +
      '<circle cx="' + (ball[0] - br * 0.3).toFixed(1) + '" cy="' + (ball[1] - br * 0.35).toFixed(1) + '" r="' + (br * 0.35).toFixed(1) + '" fill="rgba(255,255,255,.14)"/>';
  };
  o += foot(-1, -1) + foot(1, -1);
  { // the column: a turned post, wider at the top and at the base
    const prof = [[230, zU - 10], [150, zU - 90], [120, zU - 300], [150, zF + 420], [210, zF + 300], [250, zF + 230], [170, zF + 200]];
    const L = prof.map(function(q) { return P(T.PX - q[0], y0, q[1]); }), Rt = prof.map(function(q) { return P(T.PX + q[0], y0, q[1]); }).reverse();
    o += '<polygon points="' + L.concat(Rt).map(f).join(' ') + '" fill="url(#m3-col)"/>';
  }
  o += foot(-1, 1) + foot(1, 1);
  // where the table's back edge meets the room: the room is in the table's shadow just behind it
  { const yb = P(T.PX, T.TOP - 360, 0)[1], L = P(T.PX - T.R, T.TOP, 0), Rr = P(T.PX + T.R, T.TOP, 0), hh = Math.max(8, 26 * c.k / 0.13);
    o += '<defs><linearGradient id="m3-bk" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".35" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>' +
      '<rect x="' + (L[0] - 20).toFixed(1) + '" y="' + (yb - hh).toFixed(1) + '" width="' + (Rr[0] - L[0] + 40).toFixed(1) + '" height="' + (hh + 2).toFixed(1) + '" fill="url(#m3-bk)"/>'; }
  // the table's underside apron, just under the trim band
  o += '<polygon points="' + band(70, zU, zU - 40) + '" fill="#0c0b0a"/>';
  // trim band: warm wood with a row of studs
  o += '<polygon points="' + band(14, -T.SIDE, zU) + '" fill="url(#m3-wood)"/>';
  { const rim = mp3dRim(14), zs = -T.SIDE - T.BAND * 0.5, r = Math.max(1.4, 15 * c.k);
    let studs = '';
    rim.forEach(function(q, i) { if (i % 2) return; const s = P(q[0], q[1], zs); studs += '<circle cx="' + s[0].toFixed(1) + '" cy="' + s[1].toFixed(1) + '" r="' + r.toFixed(1) + '"/>'; });
    o += '<g fill="url(#m3-stud)" stroke="rgba(0,0,0,.45)" stroke-width="' + (r * 0.25).toFixed(2) + '">' + studs + '</g>'; }
  // the padded rail's side: rounded over at the top (light), darker as it turns under
  const sl = [[0, -14, 1.05], [-14, -32, .85], [-32, -52, .62], [-52, -72, .45], [-72, -T.SIDE, .3]];
  sl.forEach(function(q) { o += '<polygon points="' + band(0, q[0], q[1]) + '" fill="' + mp3dShade(rgb, q[2]) + '" stroke="' + mp3dShade(rgb, q[2]) + '" stroke-width=".6"/>'; });
  o += '<polyline points="' + mp3dRim(0).map(function(q) { return f(P(q[0], q[1], -3)); }).join(' ') + '" fill="none" stroke="' + mp3dShade(rgb, 1.5, .55) + '" stroke-width="' + Math.max(.6, 6 * c.k).toFixed(1) + '"/>';
  svg.innerHTML = o;
}
function mpRbarLayout() {
  const st = document.getElementById('mp-stage'), c = MP.cam; if (!st || !c) return;
  let svg = document.getElementById('mp-rbar');
  if (!svg) {
    st.insertAdjacentHTML('beforeend', '<svg id="mp-rbar" aria-hidden="true"><defs><linearGradient id="mp-rbar-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">' +
      '<stop offset="0" stop-color="#ef4444"/><stop offset=".2" stop-color="#f97316"/><stop offset=".4" stop-color="#facc15"/><stop offset=".6" stop-color="#22c55e"/><stop offset=".8" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>' +
      '<path class="tr" fill="none" stroke="rgba(0,0,0,.35)" stroke-linecap="round" opacity="0"/><path class="fg" fill="none" stroke="url(#mp-rbar-g)" stroke-linecap="round" opacity="0" style="filter:drop-shadow(0 0 3px rgba(255,255,255,.45))"/></svg>');
    svg = document.getElementById('mp-rbar');
  }
  // the arc runs along the inner edge of the strip, MP_RBAR.GAP px above its gold rim; only the part on screen is drawn
  const r = MP_RX - MP_BW / 2 - 9 - (MP_RBAR.GAP + MP_RBAR.W / 2) / c.k, W = c.W, pts = [];
  // where a seat's Pot O' Gold rainbow rises above the bar's line, the bar climbs over the rainbow and follows its curve
  const clear = (MP_RBAR.GAP + MP_RBAR.W / 2) / c.k, raw = [];
  for (let d = MP_B[0]; d <= MP_B[6] + 1e-6; d += 0.25) {
    let rr = r;
    for (let s = 0; s < MP_ANG.length; s++) {
      const A = mpPotArch(s), t = (d - A.mid) * A.degPx;
      if (Math.abs(t) < A.half) rr = Math.min(rr, MP_RX + A.dBase - Math.sqrt(A.half * A.half - t * t) - clear);
    }
    raw.push([d, rr]);
  }
  const sm = raw.map(function(p, i) {   // soften the corners where the bar meets each rainbow
    let s = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(raw.length - 1, i + 3); j++) { s += raw[j][1]; n++; }
    return [p[0], Math.min(p[1], s / n)];
  });
  for (let i = 0; i < sm.length; i++) {
    const d = sm[i][0];
    const q: any = mpCamPt(mpLedPt(sm[i][1], d));
    if (q[0] >= -2 && q[0] <= W + 2 && q[1] > -10 && q[1] < (c.H || 9999) + 10) { q.deg = d; pts.push(q); }
  }
  pts.sort(function(p, q) { return p[0] - q[0]; });
  // distance along the bar -> angle on the table (used to light a seat's Pot O' Gold rainbow as the bar passes over it)
  MP.rbarMap = []; let run = 0;
  pts.forEach(function(q, i) { if (i) run += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); MP.rbarMap.push({ len: run, deg: q.deg }); });
  const d = pts.map(function(q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('');
  const g = svg.querySelector<HTMLElement>('linearGradient');
  if (pts.length) { g.setAttribute('x1', pts[0][0].toFixed(1)); g.setAttribute('x2', pts[pts.length - 1][0].toFixed(1)); }
  svg.querySelectorAll<HTMLElement>('path').forEach(function(p) { p.setAttribute('d', d); p.setAttribute('stroke-width', MP_RBAR.W); });
  MP.rbarLen = 0; try { MP.rbarLen = svg.querySelector<HTMLElement>('.fg').getTotalLength(); } catch (e) {}
  mpRbarDraw();
}
function mpRbarDraw() {
  const svg = document.getElementById('mp-rbar'); if (!svg) return;
  const fg = svg.querySelector<HTMLElement>('.fg'), tr = svg.querySelector<HTMLElement>('.tr');
  const on = MP.active && MP.phase === 'betting' && MP.deadline > 0;
  const now = Date.now();
  if (on && MP.rbarDl !== MP.deadline) {
    // a new deadline (first Ready, or everyone ready): keep the bar where it is and run on to the new deadline
    const prev = MP.rbarDl > 0 && MP.rbarStart ? Math.min(1, (now - MP.rbarStart) / (MP.rbarDl - MP.rbarStart)) : 0;
    const f = MP.rbarOn ? prev : 0, left = Math.max(1, MP.deadline - now);
    MP.rbarStart = f > 0 && f < 1 ? now - f * left / (1 - f) : now;
    MP.rbarDl = MP.deadline;
  }
  if (!on) MP.rbarDl = 0;
  MP.rbarOn = on;
  const f = on ? Math.max(0, Math.min(1, (now - MP.rbarStart) / Math.max(1, MP.rbarDl - MP.rbarStart))) : (MP.rbarF || 0);
  if (on) MP.rbarF = f;
  const L = MP.rbarLen || 0;
  fg.setAttribute('stroke-dasharray', (f * L).toFixed(1) + ' ' + (L + 10).toFixed(1));
  fg.setAttribute('opacity', on ? 1 : 0); tr.setAttribute('opacity', on ? 1 : 0);
  mpFuseTick(on, f * L);
  if (on && !MP.rbarRaf) MP.rbarRaf = requestAnimationFrame(function step() { MP.rbarRaf = 0; mpRbarDraw(); });
}
// ---- Pot O' Gold "fuse": as the countdown light passes over a seat's rainbow, if that seat has the progressive bet
// on at that moment, the rainbow lights up left to right behind the light (as if the light ran through it) and stays lit
// for the hand. No bet when the light arrives: it just passes over. Betting after it has passed changes nothing. ----
function mpSeatHasProg(s) {
  if (s === MP.seat) return state.bets.progressive > 0;
  const p = (MP.players || []).find(function(x) { return x && x.seat === s; });
  return !!(p && p.bets && p.bets.progressive > 0);
}
function mpFuseReset() {
  MP.fuse = {}; MP.fuseOn = false;
  if (MP.slots) MP.slots.forEach(function(S, s) { mpFuseSet(s, 0, false); });
}
function mpFuseTick(on, headLen) {
  if (!on) { if (MP.fuseOn && MP.phase === 'betting') mpFuseReset(); return; }   // countdown cancelled: put the fuses out
  MP.fuseOn = true; if (!MP.fuse) MP.fuse = {};
  const map = MP.rbarMap; if (!map || map.length < 2) return;
  let lo = 0, hi = map.length - 1;
  if (headLen <= map[0].len) hi = 0; else if (headLen >= map[hi].len) lo = hi;
  else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (map[m].len < headLen) lo = m; else hi = m; } }
  const A0 = map[lo], A1 = map[hi], t = A1.len > A0.len ? (headLen - A0.len) / (A1.len - A0.len) : 0;
  const head = A0.deg + (A1.deg - A0.deg) * t, first = map[0].deg;
  for (let s = 0; s < MP_ANG.length; s++) {
    const A = mpPotArch(s), ha = A.half / A.degPx, a0 = A.mid - ha, a1 = A.mid + ha;
    const F = MP.fuse[s] || (MP.fuse[s] = { st: 'wait', q: 0 });
    if (F.st === 'wait' && head >= a0) {
      // decided the moment the light reaches the rainbow; a rainbow the bar starts past (off screen) is skipped
      F.st = (a0 >= first - 1e-6 && head < a1 && mpSeatHasProg(s)) ? 'burn' : 'skip';
    }
    if (F.st === 'burn') {
      const q = Math.max(0, Math.min(1, (head - a0) / (a1 - a0)));
      if (q > F.q) { F.q = q; mpFuseSet(s, q, true); }
      if (q >= 1) { F.st = 'lit'; mpFuseSet(s, 1, true); }
    }
  }
}
function mpFuseSet(s, q, on) {
  const S = MP.slots && MP.slots[s]; if (!S) return;
  const svg = S.host.querySelector('.mp-pot'); if (!svg) return;
  const lit = svg.querySelector('.flit'), rect = svg.querySelector('.fz'), spark = svg.querySelector('.fspark');
  if (!on || q <= 0) { lit.setAttribute('opacity', '0'); spark.setAttribute('opacity', '0'); rect.setAttribute('width', '0'); svg.classList.remove('lit'); return; }
  const xc = +svg.dataset.xc, yB = +svg.dataset.yb, Rm = +svg.dataset.rm, half = +svg.dataset.half;
  const phi = Math.PI * (1 - q), sx = xc + Rm * Math.cos(phi), sy = yB - Rm * Math.sin(phi);
  // fully lit: open the clip past both feet (and the glow); mid-fuse it ends at the spark
  rect.setAttribute('width', (q >= 1 ? 2 * half + 32 : Math.max(0, sx - (xc - half - 16) + 2)).toFixed(1));
  lit.setAttribute('opacity', '1');
  spark.setAttribute('cx', sx.toFixed(1)); spark.setAttribute('cy', sy.toFixed(1)); spark.setAttribute('opacity', q < 1 ? '1' : '0');
  svg.classList.toggle('lit', q >= 1);
}
function mpLedPt(r, deg) { const a = deg * Math.PI / 180; return [MP_AX + r * Math.sin(a), MP_AY + r * Math.cos(a)]; }
function mpLedArc(r, d0, d1, step) {
  let o = ''; const n = Math.max(2, Math.ceil(Math.abs(d1 - d0) / step));
  for (let k = 0; k <= n; k++) { const q = mpLedPt(r, d0 + (d1 - d0) * k / n); o += (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
  return o;
}
function mpLedSvg() {
  const Rb = MP_LED.Rb, t0 = MP_B[0], t1 = MP_B[6];
  const a = mpLedArc(Rb + 10, t0, t1, 2), b = mpLedArc(Rb - 50, t1, t0, 2);
  return '<svg id="mp-led" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '" style="position:absolute;left:0;top:0;pointer-events:none;z-index:12"><defs>' +
    '<clipPath id="mpledc"><path d="' + a + 'L' + b.slice(1) + 'Z"/></clipPath>' +
    '<path id="mpledpath" d="' + mpLedArc(Rb, t0 - MP_LED.PAD, t1 + 6, 2) + '" fill="none"/></defs><g id="mpled-g" clip-path="url(#mpledc)"></g></svg>';
}
const MP_LEDS = { q: [], items: [], raf: 0, last: 0 };
function Rb_win() { return MP_LED.Rb * (MP_B[6] - MP_B[0]) * Math.PI / 180; }
function mpLedPush(text, color?, fast?) {
  if (fast) {   // table notices jump the queue and cross quickly; whatever is on screen speeds up so they start at once
    if (fast === true) MP_LEDS.q = MP_LEDS.q.filter(function(i) { return i.fast !== true; });
    MP_LEDS.q.unshift({ t: text, c: color, fast: fast });
    const v = (Rb_win() + 900) / 3.5; MP_LEDS.items.forEach(function(o) { o.speed = Math.max(o.speed, v); });
  }
  else MP_LEDS.q.push({ t: text, c: color }); while (MP_LEDS.q.length > 6) MP_LEDS.q.shift();
  if (!MP_LEDS.raf) { MP_LEDS.last = performance.now(); MP_LEDS.raf = requestAnimationFrame(mpLedFrame); }
}
function mpLedFrame(now) {
  const dt = Math.min(0.1, (now - MP_LEDS.last) / 1000); MP_LEDS.last = now;
  const g = document.getElementById('mpled-g');
  if (g) {
    const Rb = MP_LED.Rb, pad = Rb * MP_LED.PAD * Math.PI / 180, win = Rb * (MP_B[6] - MP_B[0]) * Math.PI / 180;
    const last = MP_LEDS.items[MP_LEDS.items.length - 1];
    if (MP_LEDS.q.length && (!last || last.off >= pad + MP_LED.GAP)) {   // start the next one once the previous has cleared the left edge
      const qi = MP_LEDS.q.shift(), txt = qi.t;
      const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      tx.setAttribute('font-size', MP_LED.FS); tx.setAttribute('font-weight', '800');
      tx.setAttribute('font-family', "'JetBrains Mono',ui-monospace,monospace");
      tx.setAttribute('fill', qi.c || '#ffd24a'); tx.setAttribute('stroke', '#1a1030'); tx.setAttribute('stroke-opacity', '.85'); tx.setAttribute('stroke-width', '6'); tx.setAttribute('stroke-linejoin', 'round'); tx.setAttribute('paint-order', 'stroke');
      const tp = document.createElementNS('http://www.w3.org/2000/svg', 'textPath');
      tp.setAttribute('href', '#mpledpath'); tp.setAttribute('startOffset', '-99999'); tp.textContent = txt;
      tx.appendChild(tp); g.appendChild(tx);
      let len = txt.length * MP_LED.FS * 0.62; try { len = tx.getComputedTextLength(); } catch (e) {}
      const it = { tx: tx, tp: tp, len: len, off: pad - len, speed: qi.fast ? (win + 900) / 3.5 : Math.max(MP_LED.SPEED, (len + win) / 14) };
      tp.setAttribute('startOffset', it.off.toFixed(1));
      MP_LEDS.items.forEach(function(o) { o.speed = Math.max(o.speed, it.speed); });   // nothing ahead may be slower than the one behind it
      MP_LEDS.items.push(it);
    }
    let ahead = null;
    for (let i = MP_LEDS.items.length - 1; i >= 0; i--) { const o = MP_LEDS.items[i]; if (o.speed > (MP_LEDS.items[i - 1] || o).speed) MP_LEDS.items[i - 1].speed = o.speed; }
    MP_LEDS.items = MP_LEDS.items.filter(function(it) {
      it.off += it.speed * dt;
      if (ahead && it.off + it.len + MP_LED.GAP > ahead.off) it.off = ahead.off - it.len - MP_LED.GAP;   // never run into the message in front
      ahead = it; it.tp.setAttribute('startOffset', it.off.toFixed(1));
      if (it.off >= pad + win + 6) { it.tx.remove(); return false; }
      return true;
    });
  }
  MP_LEDS.raf = (MP_LEDS.items.length || MP_LEDS.q.length) ? requestAnimationFrame(mpLedFrame) : 0;
}

// ---- chat panel ----
function mpMutedLoad() { try { return new Set(JSON.parse(localStorage.getItem('rb_mp_muted') || '[]')); } catch (e) { return new Set(); } }
function mpMutedSave() { try { localStorage.setItem('rb_mp_muted', JSON.stringify(Array.from(MP.muted))); } catch (e) {} }
function mpChatInit() {
  if (MP.chatReady) return; MP.chatReady = true;
  MP.chat = []; MP.muted = mpMutedLoad(); MP.unread = 0; MP.chatLast = 0;
  const css = document.createElement('style');
  css.textContent = '#mp-btn-chat{position:relative}#mp-chat-dot{position:absolute;right:-3px;top:-4px;min-width:14px;height:14px;border-radius:7px;background:#ef4444;color:#fff;font:900 9px Inter,sans-serif;display:none;align-items:center;justify-content:center;padding:0 3px}' +
    '#mp-chat{position:fixed;left:0;right:0;bottom:0;height:min(54vh,430px);z-index:90;background:#0b1020;border-top:2px solid #fbbf24;border-radius:16px 16px 0 0;display:flex;flex-direction:column;transform:translateY(105%);transition:transform .25s ease;box-shadow:0 -10px 30px rgba(0,0,0,.6)}' +
    '#mp-chat.open{transform:none}#mp-chat .ch-h{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font:900 12px Inter,sans-serif;color:#fde68a;letter-spacing:.08em}' +
    '#mp-chat .ch-h button{background:none;border:0;color:#fde68a;font:900 16px Inter,sans-serif;padding:2px 8px}' +
    '#ch-list{flex:1;overflow-y:auto;padding:0 12px 6px;-webkit-overflow-scrolling:touch}#ch-list .r{font:600 13px Inter,sans-serif;color:#e5e7eb;padding:3px 0;word-break:break-word}' +
    '#ch-list .who{font-weight:900;color:#fbbf24;margin-right:6px}#ch-list .tag{font:800 9px Inter,sans-serif;color:#0b1020;background:#67e8f9;border-radius:6px;padding:1px 5px;margin-right:5px}#ch-list .tag.s{background:#fbbf24}#ch-list .r.mine .who{color:#a78bfa}#ch-list .r.sys{color:#9ca3af;font-style:italic}' +
    '#ch-react{display:flex;gap:6px;padding:4px 10px;overflow-x:auto}#ch-react button{font-size:20px;background:rgba(255,255,255,.07);border:1px solid rgba(251,191,36,.35);border-radius:10px;padding:3px 9px}' +
    '#ch-f{display:flex;gap:6px;padding:6px 10px calc(8px + env(safe-area-inset-bottom))}#ch-in{flex:1;min-width:0;font-size:16px;background:#141a30;color:#fff;border:1px solid rgba(251,191,36,.5);border-radius:10px;padding:8px 10px}#ch-f button{font:900 12px Inter,sans-serif;color:#1a1200;background:#fbbf24;border:0;border-radius:10px;padding:0 14px}';
  document.head.appendChild(css);
  const p = document.createElement('div'); p.id = 'mp-chat';
  p.innerHTML = '<div class="ch-h"><span>💬 TABLE CHAT</span><button type="button" id="ch-x">✕</button></div><div id="ch-list"></div><div id="ch-react"></div>' +
    '<form id="ch-f" autocomplete="off"><input id="ch-in" maxlength="120" placeholder="Say something…" enterkeyhint="send"><button type="submit">SEND</button></form>';
  document.body.appendChild(p);
  const rb = p.querySelector<HTMLElement>('#ch-react');
  MP_REACTS.forEach(function(e) { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.addEventListener('click', function() { mpChatSend('react', e); }); rb.appendChild(b); });
  p.querySelector<HTMLElement>('#ch-x').addEventListener('click', mpChatClose);
  p.querySelector<HTMLElement>('#ch-f').addEventListener('submit', function(ev) { ev.preventDefault(); const i = document.getElementById('ch-in'); if (mpChatSend('text', i.value)) i.value = ''; });
  document.getElementById('ch-list').addEventListener('click', function(ev) {
    const w = (ev.target as HTMLElement).closest<HTMLElement>('.who'); if (!w) return; const n = w.getAttribute('data-n');
    if (!n || n === state.username) return;
    if (MP.muted.has(n)) { MP.muted.delete(n); mpToast('Unmuted ' + n); } else { MP.muted.add(n); mpToast('Muted ' + n + ' (tap their name again to undo)'); }
    mpMutedSave(); mpChatRebuild();
  });
  const b = document.getElementById('mp-btn-chat');
  if (b) b.addEventListener('click', function() { if (p.classList.contains('open')) mpChatClose(); else mpChatOpen(); });
  const fit = function() { const v = window.visualViewport; if (!v) return; p.style.bottom = Math.max(0, window.innerHeight - v.height - v.offsetTop) + 'px'; };
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
}
function mpChatOpen() { const p = document.getElementById('mp-chat'); if (!p) return; p.classList.add('open'); MP.unread = 0; mpChatDot(); const l = document.getElementById('ch-list'); l.scrollTop = l.scrollHeight; }
function mpChatClose() { const p = document.getElementById('mp-chat'); if (p) { p.classList.remove('open'); const i = document.getElementById('ch-in'); if (i) i.blur(); } }
function mpChatDot() { const d = document.getElementById('mp-chat-dot'); if (!d) return; d.style.display = MP.unread > 0 ? 'flex' : 'none'; d.textContent = MP.unread > 9 ? '9+' : MP.unread; }
function mpChatSend(kind, text) {
  text = String(text || '').trim(); if (!text) return false;
  const now = Date.now(); if (now - MP.chatLast < 1200) { mpToast('Slow down a little', true); return false; }
  MP.chatLast = now; mpSend({ t: 'chat', kind: kind, text: text }); return true;
}
function mpChatRow(m) {
  const d = document.createElement('div'); d.className = 'r' + (m.name === state.username ? ' mine' : '');
  const tag = document.createElement('span'); tag.className = 'tag' + (m.seat >= 0 ? ' s' : ''); tag.textContent = m.seat >= 0 ? 'SEAT ' + (m.seat + 1) : '👀';
  const w = document.createElement('span'); w.className = 'who'; w.setAttribute('data-n', m.name); w.textContent = m.name + (MP.muted.has(m.name) ? ' (muted)' : '');
  const t = document.createElement('span'); t.textContent = MP.muted.has(m.name) ? '…' : m.text;
  d.appendChild(tag); d.appendChild(w); d.appendChild(t); return d;
}
function mpChatRebuild() { const l = document.getElementById('ch-list'); if (!l) return; l.innerHTML = ''; MP.chat.forEach(function(m) { l.appendChild(mpChatRow(m)); }); l.scrollTop = l.scrollHeight; }
function mpChatWelcome(m) {
  mpChatInit();
  MP.chatOn = m.chatOn === true;
  MP.chat = (m.chat || []).slice(-60);
  const b = document.getElementById('mp-btn-chat'); if (b) b.style.display = MP.chatOn ? '' : 'none';
  mpChatRebuild();
}
function mpChatIncoming(m) {
  if (!MP.chatReady || typeof m.text !== 'string') return;
  MP.chat.push(m); if (MP.chat.length > 60) MP.chat.shift();
  const l = document.getElementById('ch-list'), atEnd = l && (l.scrollHeight - l.scrollTop - l.clientHeight < 40);
  if (l) { l.appendChild(mpChatRow(m)); if (atEnd) l.scrollTop = l.scrollHeight; }
  if (MP.muted.has(m.name)) return;
  const open = document.getElementById('mp-chat').classList.contains('open');
  if (!open && m.name !== state.username) { MP.unread++; mpChatDot(); }
  mpLedPush(m.name + ': ' + (m.kind === 'react' ? (m.text + ' ' + m.text + ' ' + m.text) : m.text));
}

function mpEnter() {
  MP.active = true;
  document.body.classList.add('mp-mode');
  state.balance = 1000;
  Object.keys(state.bets).forEach(function(k) { state.bets[k] = 0; });
  state.lastBets = null;
  renderPlacedChips();
  mpInitStage();
  if (!MP.tick) MP.tick = setInterval(mpTick, 250);
}

function mpHandle(m) {
  if (m.t === 'welcome') {
    MP.connected = true; MP.retries = 0;
    clearTimeout(MP.connTimer);
    if (m.n === undefined && m.seat >= 0) { mpToast('⚠️ Table server is out of date — upload the new worker.js', true); MP.oldServer = true; }
    MP.seat = -1; MP.tableId = m.table; MP.maxSeats = m.max || 6; MP.n = m.n || 0;   // everyone starts as a watcher and picks a seat
    MP.players = m.players || [];
    mpChatWelcome(m);
    if (Array.isArray(m.road)) mpRoadLoad(m.road, m.shoeLeft, m.shoe); else mpShoeSeen(m.shoeLeft, m.shoe);
    MP.shoeLeft = m.shoeLeft;
    mpShoeStatsRender();
    mpTraySetState(m.tray);   // the dealer's tray as the server has it (it carries on as players come and go)
    MP.seen = {}; MP.seenInit = false;   // don't toast for the people already seated
    if (!MP.active) mpEnter();
    requestAnimationFrame(function() { requestAnimationFrame(mpCoverHide); });   // the table is drawn: lift the cover
    if (m.phase === 'betting') {
      mpOnBetting({ ms: m.ms, shoeLeft: m.shoeLeft, round: m.round });
    } else {
      MP.phase = m.phase;
      setBanner('HAND IN PROGRESS • NEXT ROUND YOU CAN BET', true);
    }
    if (MP.lastSeat >= 0) mpSend({ t: 'sit', seat: MP.lastSeat });   // reconnecting: take the old seat back
    mpRender();
    mpCamera(false);
  } else if (m.t === 'countdown') {
    MP.deadline = m.ms > 0 ? Date.now() + m.ms : 0; MP.w10 = MP.w5 = false;
  } else if (m.t === 'allReady') {
    MP.deadline = Date.now() + (m.ms || 5000); MP.w10 = MP.w5 = true;
  } else if (m.t === 'readyFail') {
    MP.ready = false; mpToast('Place a bet first, then tap READY', true); updateHUD();
  } else if (m.t === 'players') {
    mpAnimateOthers(MP.players, m.players || []);
    MP.players = m.players || [];
    if (MP.phase === 'betting' && MP.seat >= 0) { const me = MP.players.find(function(x) { return x.seat === MP.seat; }); if (me) MP.ready = !!me.ready; }
    MP.n = m.n || MP.n;
    mpRender();
  } else if (m.t === 'seated') {
    if (MP.sitPending != null && MP.sitPending === m.seat && MP.seat === m.seat) { MP.sitPending = null; return; }   // already moved in
    MP.sitPending = null;
    mpSeated(m.seat);
  } else if (m.t === 'sitFail') {
    if (MP.sitPending === m.seat) { MP.sitPending = null; mpSeated(-1); }   // someone beat us to it: back to the table view
    mpToast('Seat ' + (m.seat + 1) + ' is taken', true);
  } else if (m.t === 'betting') {
    if (m.players) MP.players = m.players;
    mpOnBetting(m);
  } else if (m.t === 'deal') {
    mpOnDeal(m);
  } else if (m.t === 'shuffle') {   // the shoe ran out: new 8-deck shoe being shuffled
    mpShoeSeen(m.shoeLeft, m.shoe);
    if (typeof m.shoeLeft === 'number') MP.shoeLeft = m.shoeLeft;
    mpShoeStatsRender();
    playShuffleFx(m.ms || 5000);
  } else if (m.t === 'roadAdd') {   // a hand that finished while you were joining
    mpShoeSeen(undefined, m.shoe);
    if (m.hand) mpRoadEntry(m.hand, false);
  } else if (m.t === 'chat') {
    mpChatIncoming(m);
  } else if (m.t === 'chatSlow') {
    mpToast('Slow down a little', true);
  }
}

function mpOnBetting(m) {
  // A slow animation on this client can still be running; hold the new window until it finishes.
  if (!m._t0) m._t0 = Date.now();
  if (typeof m.meter === 'number' && !state.isDealing) applyProgressiveMeterValue(m.meter);
  mpFuseReset();
  if (state.isDealing || MP.closing) { MP.pending = m; return; }
  MP.pending = null; mpWinnerClear();
  MP.phase = 'betting';
  MP.deadline = m.ms > 0 ? m._t0 + m.ms : 0;   // no clock until somebody is ready
  MP.ready = false; MP.w10 = MP.w5 = false;
  mpShoeSeen(m.shoeLeft, m.shoe);
  if (typeof m.shoeLeft === 'number') MP.shoeLeft = m.shoeLeft;
  mpShoeStatsRender();
  hideHandRecapModal();
  clearSuspenseStyles();
  const totalBet = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
  if (state.balance < 5 && totalBet === 0) {
    state.balance = 1000;   // table rebuy so nobody gets stuck on an empty stack
  }
  setBanner(MP.seat < 0 ? 'TAP AN OPEN SEAT TO SIT DOWN' : 'PLACE YOUR BETS • THEN TAP READY', true);
  MP.lastSent = null;
  updateHUD();
  mpRender();
  mpTick();
}

function mpOnDeal(m) {
  mpClosureAbort(); mpWinnerClear();
  MP.snap = {};
  (MP.players || []).forEach(function(p) { if (p && p.seat >= 0 && p.seat !== MP.seat && p.bets) { const b = {}; Object.keys(p.bets).forEach(function(k) { if (p.bets[k] > 0) b[k] = p.bets[k]; }); if (Object.keys(b).length) MP.snap[p.seat] = b; } });
  if (MP.seat >= 0) { const b = {}; Object.keys(state.bets).forEach(function(k) { if (state.bets[k] > 0) b[k] = state.bets[k]; }); if (Object.keys(b).length) MP.snap[MP.seat] = b; }
  MP.keep = true; MP.gone = {}; MP.beadDue = true;
  MP.packet = m.packet;
  MP.bettors = m.bettors || [];
  MP.trayPlan = m.tray || null;   // how the server settled the dealer's tray this hand; played once the hand is over
  // one shared jackpot: the server sends the meter, and a ticket + share if this hand won you part of it
  if (typeof m.meter === 'number') applyProgressiveMeterValue(m.meter);
  MP.ticket = m.ticket || null; MP.progShare = m.share > 0 && m.share <= 1 ? m.share : 1;
  mpShoeSeen(m.shoeLeft, m.shoe);
  if (typeof m.shoeLeft === 'number') MP.shoeLeft = m.shoeLeft;
  mpShoeStatsRender();
  MP.phase = 'dealing';
  hideHandRecapModal();
  if (state.isDealing) { mpSend({ t: 'done', balance: state.balance, net: 0 }); return; }
  MP.dealGo = true;
  dealRound();
  // A hidden tab can't animate on time; don't make the whole table wait for it.
  if (document.hidden) mpSend({ t: 'done', balance: state.balance, net: 0 });
}

// Right after the last card: the winning hand slides half a card toward the betting arch; a tie slams the word TIE between the hands.
// ---- 'Shuffling cards' animation, shown when a shoe runs out and a new 8-deck shoe is made. Resolves when done. ----
function playShuffleFx(ms) {
  ms = Math.max(1500, ms || 5000);
  const old = document.getElementById('shuffle-fx'); if (old) old.remove();
  const root = document.createElement('div'); root.id = 'shuffle-fx'; root.setAttribute('role', 'status'); root.setAttribute('aria-label', 'Shuffling cards for a new shoe');
  const arc = '<svg viewBox="0 0 36 22" aria-hidden="true">' + ['#ef4444', '#facc15', '#22c55e', '#3b82f6'].map(function(c, i) {
    const r = 16 - i * 3.6; return '<path d="M' + (18 - r).toFixed(1) + ' 21 A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + (18 + r).toFixed(1) + ' 21" fill="none" stroke="' + c + '" stroke-width="2.6"/>';
  }).join('') + '</svg>';
  const N = 8;   // cards per half
  let cards = '';
  // our own rainbow card back, the same picture the face-down cards use
  const back = CARD_ARTWORK_URLS.BACK || '';
  for (let i = 0; i < N * 2; i++) cards += '<div class="sf-card"><img class="sf-back" alt="" draggable="false"' + (back ? ' src="' + back + '"' : '') + '></div>';
  root.innerHTML = '<div class="sf-box"><div class="sf-table">' + cards + '</div>' +
    '<div class="sf-title">SHUFFLING CARDS<b>…</b></div><div class="sf-sub">NEW 8-DECK SHOE • 384 CARDS</div><div class="sf-bar"><i></i></div></div>';
  document.body.appendChild(root);
  if (!back && typeof initCustomCardArtworks === 'function') initCustomCardArtworks().then(function() {
    if (CARD_ARTWORK_URLS.BACK) root.querySelectorAll<HTMLElement>('.sf-back').forEach(function(im) { im.src = CARD_ARTWORK_URLS.BACK; });
  });
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anims = [], A = function(el, kf, opt) { const a = el.animate(kf, Object.assign({ fill: 'both' }, opt)); anims.push(a); return a; };
  A(root, [{ opacity: 0 }, { opacity: 1, offset: 300 / ms }, { opacity: 1, offset: 1 - 350 / ms }, { opacity: 0 }], { duration: ms, easing: 'linear' });
  A(root.querySelector<HTMLElement>('.sf-bar i'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms - 450, delay: 150, easing: 'cubic-bezier(.4,.1,.6,.9)' });
  const dots = root.querySelector<HTMLElement>('.sf-title b');
  let dn = 0; const dotTimer = setInterval(function() { dn = (dn + 1) % 4; dots.textContent = '...'.slice(0, dn); }, 320);
  const els = root.querySelectorAll<HTMLElement>('.sf-card');
  if (!reduce) {
    // Riffle: the two halves fan in alternately to the centre, then cut back out. Repeats, then the deck squares up.
    const cycle = 1150, loops = Math.max(1, Math.floor((ms - 1500) / cycle)), finalAt = loops * cycle + 200;
    els.forEach(function(el, idx) {
      const side = idx % 2 ? 1 : -1, k = Math.floor(idx / 2);            // k: height within its half
      const order = idx;                                                   // drop order: L R L R ...
      const sx = side * 72, sy = -k * 1.6, srot = side * 14;
      const cy = -order * 0.9;
      const t0 = 0.06 + order * 0.034, t1 = t0 + 0.16;
      const kf = [
        { transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + srot + 'deg)', offset: 0 },
        { transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + srot + 'deg)', offset: t0 },
        { transform: 'translate(' + (sx * 0.45).toFixed(1) + 'px,' + (sy - 26).toFixed(1) + 'px) rotate(' + (srot * 0.3).toFixed(1) + 'deg)', offset: t0 + 0.07 },
        { transform: 'translate(0px,' + cy.toFixed(1) + 'px) rotate(' + (side * 1.5) + 'deg)', offset: Math.min(t1, 0.8) },
        { transform: 'translate(0px,' + cy.toFixed(1) + 'px) rotate(' + (side * 1.5) + 'deg)', offset: 0.82 },
        { transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + srot + 'deg)', offset: 0.97 },
        { transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + srot + 'deg)', offset: 1 }
      ];
      A(el, kf, { duration: cycle, iterations: loops, easing: 'ease-in-out' });
      // square the deck in the middle at the end
      A(el, [
        { transform: 'translate(' + sx + 'px,' + sy + 'px) rotate(' + srot + 'deg)' },
        { transform: 'translate(0px,' + (-idx * 0.9).toFixed(1) + 'px) rotate(0deg)' }
      ], { duration: 520, delay: finalAt + idx * 14, easing: 'cubic-bezier(.2,.85,.3,1)', fill: 'forwards' });
      el.style.zIndex = String(10 + order);
    });
    const tbl = root.querySelector<HTMLElement>('.sf-table');
    A(tbl, [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.08)', filter: 'brightness(1.35)', offset: .4 }, { transform: 'scale(1)', filter: 'brightness(1)' }],
      { duration: 600, delay: finalAt + 520, easing: 'ease-out', fill: 'none' });
    setTimeout(function() { const t = root.querySelector<HTMLElement>('.sf-title'); if (t) { clearInterval(dotTimer); t.innerHTML = 'NEW SHOE READY'; } }, finalAt + 420);
  }
  return new Promise<void>(function(resolve) {
    setTimeout(function() { clearInterval(dotTimer); anims.forEach(function(a) { try { a.cancel(); } catch (e) {} }); root.remove(); resolve(); }, ms);
  });
}

// ---- seat view: result callout (winner, then any bonuses; player bonuses fly in from the left, banker from the right) ----
const MP_RAINBOW = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'];
function mpCalloutClear() {
  (MP.coAnims || []).forEach(function(a) { try { a.cancel(); } catch (e) {} });
  MP.coAnims = []; clearTimeout(MP.coTimer);
  ['mp-callout', 'mp-fxlayer'].forEach(function(id) { const e = document.getElementById(id); if (e) e.remove(); });
}
// Mini Rainbow hit: four colour tiles slam in, a rainbow draws over them, the name and 8:1 pop, sparks fly. ~1.4s.
function mpMiniFx() {
  const old = document.getElementById('mp-minifx'); if (old) old.remove();
  if (!MP.active || MP.seat < 0 || MP.view !== 'seat') return;
  const stage = document.getElementById('mp-stage'), pc = document.getElementById('player-cards'), bc = document.getElementById('banker-cards');
  if (!stage || !pc || !bc) return;
  const sr = stage.getBoundingClientRect(), a = pc.getBoundingClientRect(), b = bc.getBoundingClientRect();
  const cols = ['#ef4444', '#3b82f6', '#facc15', '#22c55e'];
  const box = document.createElement('div'); box.id = 'mp-minifx';
  box.style.top = ((Math.min(a.top, b.top) + Math.max(a.bottom, b.bottom)) / 2 - sr.top).toFixed(1) + 'px';   // on the cards
  const arcs = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map(function(c, i) {
    const r = 100 - i * 9; return '<path d="M' + (105 - r) + ' 104 A' + r + ' ' + r + ' 0 0 1 ' + (105 + r) + ' 104" fill="none" stroke="' + c + '" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>';
  }).join('');
  let sparks = '';
  for (let i = 0; i < 18; i++) sparks += '<span class="mf-spark" style="background:' + cols[i % 4] + ';box-shadow:0 0 6px ' + cols[i % 4] + '"></span>';
  box.innerHTML = '<div class="mf-glow"></div>' + sparks + '<svg class="mf-arc" viewBox="0 0 210 105" aria-hidden="true">' + arcs + '</svg>' +
    '<div class="mf-tiles">' + cols.map(function(c) { return '<i style="background:linear-gradient(160deg,' + c + ',' + c + 'cc)"></i>'; }).join('') + '</div>' +
    '<div class="mf-name">MINI RAINBOW</div><div class="mf-pay">PAYS 8 : 1</div>';
  stage.appendChild(box);
  const nm = box.querySelector<HTMLElement>('.mf-name'), maxW = sr.width - 24;
  if (nm.scrollWidth > maxW) nm.style.fontSize = Math.floor(40 * maxW / nm.scrollWidth) + 'px';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anims = [], A = function(el, kf, opt) { const x = el.animate(kf, Object.assign({ fill: 'both' }, opt)); anims.push(x); return x; };
  const total = 1450;
  if (reduce) {
    box.querySelectorAll<HTMLElement>('.mf-arc path').forEach(function(p) { p.setAttribute('stroke-dashoffset', '0'); });
    A(box, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: total });
  } else {
    A(box.querySelector<HTMLElement>('.mf-glow'), [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
    box.querySelectorAll<HTMLElement>('.mf-tiles i').forEach(function(t, i) {
      const fx = [-160, -60, 60, 160][i], fy = i % 2 ? 90 : -90;
      A(t, [
        { transform: 'translate(' + fx + 'px,' + fy + 'px) rotate(' + (fx / 4) + 'deg) scale(.4)', opacity: 0 },
        { transform: 'translate(0,0) rotate(' + ((i - 1.5) * 8) + 'deg) scale(1.12)', opacity: 1, offset: .7 },
        { transform: 'translate(0,0) rotate(' + ((i - 1.5) * 6) + 'deg) scale(1)', opacity: 1 }
      ], { duration: 380, delay: i * 70, easing: 'cubic-bezier(.2,.85,.3,1)' });
    });
    box.querySelectorAll<HTMLElement>('.mf-arc path').forEach(function(p, i) {
      A(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, delay: 300 + i * 45, easing: 'ease-out' });
    });
    A(nm, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, delay: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
    A(nm, [{ backgroundPosition: '0% 0' }, { backgroundPosition: '200% 0' }], { duration: 1000, delay: 420, easing: 'linear' });
    A(box.querySelector<HTMLElement>('.mf-pay'), [{ transform: 'translateY(14px) scale(.5)', opacity: 0 }, { transform: 'translateY(-3px) scale(1.12)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: 640, easing: 'cubic-bezier(.2,.85,.3,1)' });
    box.querySelectorAll<HTMLElement>('.mf-spark').forEach(function(sp, i) {
      const ang = i / 18 * Math.PI * 2, d = 110 + (i % 3) * 30;
      A(sp, [{ transform: 'translate(0,0) scale(1)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'translate(' + (Math.cos(ang) * d).toFixed(0) + 'px,' + (Math.sin(ang) * d * .7).toFixed(0) + 'px) scale(.3)', opacity: 0 }],
        { duration: 800, delay: 360 + (i % 4) * 40, easing: 'cubic-bezier(.1,.7,.3,1)' });
    });
    A(box, [{ opacity: 1 }, { opacity: 1, offset: .78 }, { opacity: 0 }], { duration: total, easing: 'ease-in' });
  }
  setTimeout(function() { anims.forEach(function(x) { try { x.cancel(); } catch (e) {} }); box.remove(); }, total + 30);
}
function mpCallout() {
  mpCalloutClear(); MP.fxHold = 0;
  if (!MP.active || MP.seat < 0 || MP.view !== 'seat') return;
  const stage = document.getElementById('mp-stage'), hands = document.getElementById('mp-hands');
  if (!stage || !hands || !state.playerHand || state.playerHand.length < 2 || !state.bankerHand || state.bankerHand.length < 2) return;
  let o; try { o = evaluateRoundOutcome(state.playerHand, state.bankerHand, {}, state.progressiveMeter); } catch (e) { return; }
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anyDouble = o.pRainbow && o.bRainbow;
  const big = o.isPotOfGold ? 'pog' : o.isDoubleRainbowOnly ? 'double' : '';
  // hero line
  let cls, name, sub;
  if (o.isPotOfGold) { cls = 'G'; name = "POT O' GOLD"; sub = 'JACKPOT • ' + o.pScore + ' – ' + o.bScore; }
  else if (o.isDoubleRainbowOnly) { cls = 'R'; name = 'DOUBLE RAINBOW'; sub = o.pScore + ' – ' + o.bScore; }
  else if (o.pScore === o.bScore) { cls = 'T'; name = 'TIE'; sub = o.pScore + ' – ' + o.bScore; }
  else if (o.pScore > o.bScore) { cls = 'P'; name = 'PLAYER'; sub = 'WINS • ' + o.pScore + ' – ' + o.bScore; }
  else { cls = 'B'; name = 'BANKER'; sub = 'WINS • ' + o.bScore + ' – ' + o.pScore; }
  // bonuses, each with the side it flies in from (-1 player side, 1 banker side, 0 straight up)
  const arc = '<svg viewBox="0 0 22 13" aria-hidden="true">' + MP_RAINBOW.slice(0, 4).map(function(c, i) {
    const r = 10 - i * 2.4; return '<path d="M' + (11 - r).toFixed(1) + ' 12 A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + (11 + r).toFixed(1) + ' 12" fill="none" stroke="' + c + '" stroke-width="2"/>';
  }).join('') + '</svg>';
  const bonuses = [];
  if (o.isPotOfGold) bonuses.push({ c: 'pg', t: 'PROGRESSIVE JACKPOT HIT', side: 0 });
  if (o.isDoubleRainbowOnly) bonuses.push({ c: 'dr', t: 'DOUBLE RAINBOW BET', p: '100:1', side: 0 });
  if (!anyDouble && o.pRainbow) bonuses.push({ c: 'pl', t: 'PLAYER RAINBOW', p: '10:1', side: -1 });
  if (!anyDouble && o.bRainbow) bonuses.push({ c: 'bk', t: 'BANKER RAINBOW', p: '10:1', side: 1 });
  if (o.isFourCardNoDraw && o.pScore === o.bScore) bonuses.push({ c: 'nt', t: 'NATURAL TIE', p: '35:1', side: 0 });
  if (o.isFourCardNoDraw) bonuses.push({ c: 'br', t: 'BROKEN RAINBOW', p: '15:1', side: 0 });
  if (o.isMiniRainbow) bonuses.push({ c: 'mi', t: 'MINI RAINBOW', p: '8:1', side: 0 });

  const sr = stage.getBoundingClientRect(), hr = hands.getBoundingClientRect();
  const midY = (hr.top + hr.bottom) / 2 - sr.top + (bonuses.length ? 10 : 0);
  const box = document.createElement('div'); box.id = 'mp-callout';
  box.style.top = midY.toFixed(1) + 'px';
  box.innerHTML = '<div class="co-hero"><div class="co-rays"></div><div class="co-flash" style="--glow:' + ({ P: 'rgba(96,165,250,.6)', B: 'rgba(248,113,113,.6)', T: 'rgba(74,222,128,.6)', R: 'rgba(255,255,255,.6)', G: 'rgba(250,204,21,.7)' })[cls] + '"></div>' +
    '<div class="co-name ' + cls + '">' + name + '</div><div class="co-sub">' + sub + '</div></div>' +
    bonuses.map(function(b) { return '<div class="co-bonus ' + b.c + '">' + arc + '<span>' + b.t + '</span>' + (b.p ? '<i>' + b.p + '</i>' : '') + '</div>'; }).join('');
  stage.appendChild(box);
  // keep the long names inside the screen
  const nm = box.querySelector<HTMLElement>('.co-name'), maxW = sr.width - 18;
  if (nm.scrollWidth > maxW) nm.style.fontSize = Math.floor(parseFloat(getComputedStyle(nm).fontSize) * maxW / nm.scrollWidth) + 'px';
  // Player / Banker win: the name lands centred on the losing hand's cards (they stay put while the winner's slide down)
  if (cls === 'P' || cls === 'B') {
    const lr = document.getElementById(cls === 'P' ? 'banker-cards' : 'player-cards');
    let t = Infinity, bt = -Infinity;
    if (lr) lr.querySelectorAll<HTMLElement>('.playing-card').forEach(function(c) { const r = c.getBoundingClientRect(); t = Math.min(t, r.top); bt = Math.max(bt, r.bottom); });
    if (bt > t) {
      const nr = nm.getBoundingClientRect();
      box.style.top = (midY + (t + bt) / 2 - (nr.top + nr.bottom) / 2).toFixed(1) + 'px';
    }
  }

  const A = function(el, kf, opt) { const a = el.animate(kf, Object.assign({ fill: 'both' }, opt)); MP.coAnims.push(a); return a; };
  const hero = box.querySelector<HTMLElement>('.co-hero'), flash = box.querySelector<HTMLElement>('.co-flash'), rays = box.querySelector<HTMLElement>('.co-rays');
  const subEl = box.querySelector<HTMLElement>('.co-sub'), pills = box.querySelectorAll<HTMLElement>('.co-bonus');
  const tilt = cls === 'P' ? -1 : cls === 'B' ? 1 : 0;   // the winner's name leans in from its own side
  if (reduce) {
    A(box, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  } else {
    A(nm, [
      { transform: 'translateX(' + (tilt * 40) + 'px) scale(2.6) rotate(' + (tilt * -6) + 'deg)', opacity: 0 },
      { transform: 'translateX(0) scale(.9) rotate(0deg)', opacity: 1, offset: .55 },
      { transform: 'scale(1.06)', offset: .75 },
      { transform: 'scale(1)', opacity: 1 }
    ], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)' });
    A(subEl, [{ transform: 'translateY(10px)', opacity: 0, letterSpacing: '.6em' }, { transform: 'translateY(0)', opacity: 1, letterSpacing: '.28em' }], { duration: 360, delay: 260, easing: 'ease-out' });
    A(flash, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .35 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 700, delay: 120, easing: 'ease-out' });
    A(rays, [{ transform: 'scale(.6) rotate(0deg)', opacity: 0 }, { opacity: .9, offset: .25 }, { transform: 'scale(1.15) rotate(70deg)', opacity: 0 }], { duration: big ? 2600 : 1500, delay: 150, easing: 'ease-out' });
    pills.forEach(function(p, i) {
      const s = bonuses[i].side, d = 420 + i * 170;
      const from = s ? 'translateX(' + (s * (sr.width * 0.75)).toFixed(0) + 'px) rotate(' + (s * 8) + 'deg) scale(.9)' : 'translateY(26px) scale(.4)';
      A(p, [
        { transform: from, opacity: 0 },
        { transform: s ? 'translateX(' + (s * -10) + 'px) rotate(' + (s * -2) + 'deg) scale(1.04)' : 'translateY(-4px) scale(1.12)', opacity: 1, offset: .7 },
        { transform: 'none', opacity: 1 }
      ], { duration: 420, delay: d, easing: 'cubic-bezier(.2,.85,.3,1)' });
      A(p, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)', offset: .4 }, { filter: 'brightness(1)' }], { duration: 380, delay: d + 300 });
    });
    if (big) mpCalloutParty(stage, sr, midY, big, A);
  }
  // hold long enough to read, then clear out of the way of the chip sweep
  const holdMs = (big ? 3000 : 1500) + bonuses.length * 170;
  MP.fxHold = big ? 1600 : 0;            // the chip sweep waits a little longer after a big hit
  MP.coTimer = setTimeout(function() {
    const a = box.animate([{ opacity: 1, transform: 'translateY(-50%) scale(1)' }, { opacity: 0, transform: 'translateY(-56%) scale(.94)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = function() { box.remove(); const l = document.getElementById('mp-fxlayer'); if (l) l.remove(); };
  }, holdMs);
}
// Double Rainbow / Pot O' Gold: arcs sweep in from both sides, confetti (or gold coins) bursts out, a shine crosses the table.
function mpCalloutParty(stage, sr, midY, kind, A) {
  const layer = document.createElement('div'); layer.id = 'mp-fxlayer';
  const W = Math.min(430, sr.width), H = W * 0.5;
  const colors = kind === 'pog' ? ['#fde68a', '#facc15', '#f59e0b', '#fff7d6', '#eab308'] : MP_RAINBOW;
  let arcs = '<svg class="co-arcs" viewBox="0 0 430 215" style="top:' + (midY - H - 30).toFixed(0) + 'px;height:' + H.toFixed(0) + 'px">';
  MP_RAINBOW.forEach(function(c, i) {
    const r = 200 - i * 13;
    arcs += '<path pathLength="100" stroke="' + (kind === 'pog' ? colors[i % colors.length] : c) + '" stroke-width="11" d="M' + (215 - r) + ' 212 A' + r + ' ' + r + ' 0 0 1 ' + (215 + r) + ' 212" style="stroke-dasharray:100;stroke-dashoffset:100;filter:drop-shadow(0 0 4px ' + c + ')"/>';
  });
  arcs += '</svg>';
  layer.innerHTML = arcs + '<div class="co-shine"></div>';
  stage.appendChild(layer);
  layer.querySelectorAll<HTMLElement>('.co-arcs path').forEach(function(p, i) {
    A(p, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 760, delay: 120 + i * 70, easing: 'cubic-bezier(.3,.8,.3,1)' });
  });
  A(layer.querySelector<HTMLElement>('.co-arcs'), [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 3300 });
  A(layer.querySelector<HTMLElement>('.co-shine'), [{ opacity: 0, transform: 'translateX(-100%)' }, { opacity: 1, offset: .3 }, { opacity: 0, transform: 'translateX(100%)' }], { duration: 1100, delay: 350, easing: 'ease-in-out' });
  A(stage, [{ transform: 'translate(0,0)' }, { transform: 'translate(-3px,2px)', offset: .2 }, { transform: 'translate(3px,-2px)', offset: .4 }, { transform: 'translate(-2px,1px)', offset: .6 }, { transform: 'translate(0,0)' }], { duration: 420, delay: 140, fill: 'none' });
  const n = 70, cx = sr.width / 2, cy = midY;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('div'); b.className = 'co-bit';
    const c = colors[i % colors.length];
    if (kind === 'pog') { b.style.cssText = 'width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fffbeb,' + c + ' 45%,#92400e);box-shadow:0 0 6px rgba(250,204,21,.7)'; }
    else b.style.background = c;
    layer.appendChild(b);
    const ang = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 230;
    const dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp * 0.75 - 60, fall = 260 + Math.random() * 220, spin = (Math.random() * 2 - 1) * 900;
    A(b, [
      { transform: 'translate(' + cx + 'px,' + cy + 'px) rotate(0deg) scale(.4)', opacity: 1 },
      { transform: 'translate(' + (cx + dx).toFixed(0) + 'px,' + (cy + dy).toFixed(0) + 'px) rotate(' + (spin / 2).toFixed(0) + 'deg) scale(1)', opacity: 1, offset: .35 },
      { transform: 'translate(' + (cx + dx * 1.2).toFixed(0) + 'px,' + (cy + dy + fall).toFixed(0) + 'px) rotate(' + spin.toFixed(0) + 'deg) scale(.9)', opacity: 0 }
    ], { duration: 1700 + Math.random() * 700, delay: 180 + Math.random() * 200, easing: 'cubic-bezier(.15,.7,.4,1)' });
  }
}

function mpWinnerClear() {
  (MP.winAnims || []).forEach(function(a) { try { a.cancel(); } catch (e) {} });
  MP.winAnims = []; clearTimeout(MP.winTimer);
  const t = document.getElementById('mp-tie'); if (t) t.remove();
  mpCalloutClear();
}
function mpWinnerFx() {
  mpWinnerClear();
  if (!MP.active || MP.seat < 0 || MP.view !== 'seat') return;
  const sc = function(id) { const e = document.getElementById(id); const n = e ? parseInt(e.textContent, 10) : NaN; return isNaN(n) ? null : n; };
  const ps = sc('player-score-badge'), bs = sc('banker-score-badge');
  if (ps === null || bs === null) return;
  const hands = document.getElementById('mp-hands'); if (!hands) return;
  mpCallout();
  if (ps === bs) return;   // the callout announces the tie
  if (false) {
    const pc = document.getElementById('player-cards'); if (!pc) return;
    const hr = hands.getBoundingClientRect(), cr = pc.getBoundingClientRect();
    const t = document.createElement('div'); t.id = 'mp-tie';
    t.innerHTML = '<span>T</span><span>I</span><span>E</span>';
    t.style.cssText = 'position:absolute;left:50%;top:' + ((cr.top + cr.bottom) / 2 - hr.top - 62).toFixed(1) + 'px;width:44px;height:124px;margin-left:-22px;z-index:7;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font:900 38px/1 Inter,sans-serif;color:#fde68a;-webkit-text-stroke:1.5px #7c2d12;text-shadow:0 3px 0 #92400e,0 0 14px rgba(251,191,36,.9),0 6px 10px rgba(0,0,0,.7)';
    hands.appendChild(t);
    MP.winAnims.push(t.animate([
      { transform: 'translateY(-190px) scale(2.1)', opacity: 0 },
      { transform: 'translateY(0) scale(1)', opacity: 1, offset: .5 },
      { transform: 'translateY(7px) scale(1.14,.86)', offset: .64 },
      { transform: 'translateY(-3px) scale(.98,1.03)', offset: .8 },
      { transform: 'translateY(0) scale(1)', opacity: 1 }
    ], { duration: 560, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }));
    // read it, then it fades away so the table is clear for the chip sweep
    MP.winTimer = setTimeout(function() {
      const el = document.getElementById('mp-tie'); if (!el) return;
      const a = el.animate([{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(-14px) scale(.9)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = function() { el.remove(); };
    }, 1300);
    MP.winAnims.push(hands.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(3px)', offset: .5 }, { transform: 'translateY(-1px)', offset: .62 }, { transform: 'translateY(0)' }], { duration: 560, delay: 0 }));
    return;
  }
  const row = document.getElementById(ps > bs ? 'player-cards' : 'banker-cards'); if (!row) return;
  const card = row.querySelector<HTMLElement>('.playing-card');
  const dy = ((card && card.offsetHeight) || 80) / 2;   // half a card length, toward the betting arch
  MP.winAnims.push(row.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + dy.toFixed(1) + 'px)' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' }));
}

// ---- bead road: one bead per hand (result colour + winning score, side-bet events drawn around it) ----
const MP_BEAD_MAX = 120;   // a whole shoe
function mpBeadOf(pc, bc) {
  const sum = function(h) { return h.reduce(function(a, c) { return a + c.points; }, 0); };
  const cols = function(h) { return new Set(h.map(function(c) { return c.color; })).size; };
  const p = sum(pc), b = sum(bc), pr = cols(pc) === 4, br = cols(bc) === 4;
  return {
    r: p > b ? 'P' : b > p ? 'B' : 'T', s: Math.max(p, b), pr: pr, br: br,
    broken: pc.length + bc.length === 4, pog: pr && br && p === 4 && b === 4,
    mini: new Set([pc[0].color, bc[0].color, pc[1].color, bc[1].color]).size === 4
  };
}
function mpBeadSvg(o) {
  const pog = o.pog, pr = o.pr && !pog, br = o.br && !pog, mini = o.mini;
  const G = function(x) { return '<g fill="none" stroke-width="4.5">' + x + '</g>'; };
  let v = '';
  if (pog && !mini) v += G('<circle cx="60" cy="60" r="42" stroke="#E5484D"/><circle cx="60" cy="60" r="37" stroke="#F5B400"/><circle cx="60" cy="60" r="32" stroke="#30A46C"/><circle cx="60" cy="60" r="27" stroke="#3E63DD"/>');
  if (pog && mini) v += G('<path d="M87.0 27.83 A42 42 0 1 1 33.0 27.83" stroke="#E5484D"/><path d="M83.78 31.66 A37 37 0 1 1 36.22 31.66" stroke="#F5B400"/><path d="M80.57 35.49 A32 32 0 1 1 39.43 35.49" stroke="#30A46C"/><path d="M77.36 39.32 A27 27 0 1 1 42.64 39.32" stroke="#3E63DD"/>');
  if (o.broken && !pog) v += G('<path d="M93.1 34.14 A42 42 0 0 1 60 102" stroke="#14286E"/><path d="M89.16 37.22 A37 37 0 0 1 60 97" stroke="#2F54D6"/><path d="M85.22 40.3 A32 32 0 0 1 60 92" stroke="#6F8FF0"/><path d="M81.28 43.38 A27 27 0 0 1 60 87" stroke="#AFC3FA"/>' +
    '<path d="M60 102 A42 42 0 0 1 26.9 34.14" stroke="#7A141A"/><path d="M60 97 A37 37 0 0 1 30.84 37.22" stroke="#D1343A"/><path d="M60 92 A32 32 0 0 1 34.78 40.3" stroke="#EF8286"/><path d="M60 87 A27 27 0 0 1 38.72 43.38" stroke="#F8C2C4"/>' +
    '<g stroke="none"><rect x="33.57" y="24.57" width="8.5" height="18" rx="1.8" fill="#D1343A" transform="rotate(-40 37.82 33.57)"/><rect x="42.83" y="19.01" width="8.5" height="18" rx="1.8" fill="#D1343A" transform="rotate(-22 47.08 28.01)"/><rect x="68.67" y="19.01" width="8.5" height="18" rx="1.8" fill="#2F54D6" transform="rotate(22 72.92 28.01)"/><rect x="77.93" y="24.57" width="8.5" height="18" rx="1.8" fill="#2F54D6" transform="rotate(40 82.18 33.57)"/></g>' +
    '<path d="M61.8 17.5 L57.3 26 H60.6 L59 33.5 L63.6 24.2 H60.2 Z" fill="#FDE68A" stroke="none"/>');
  if (pr && !mini) v += G('<path d="M60 18 A42 42 0 0 1 60 102" stroke="#14286E"/><path d="M60 23 A37 37 0 0 1 60 97" stroke="#2F54D6"/><path d="M60 28 A32 32 0 0 1 60 92" stroke="#6F8FF0"/><path d="M60 33 A27 27 0 0 1 60 87" stroke="#AFC3FA"/>');
  if (pr && mini) v += G('<path d="M75.73 21.06 A42 42 0 0 1 60 102" stroke="#14286E"/><path d="M73.86 25.69 A37 37 0 0 1 60 97" stroke="#2F54D6"/><path d="M71.99 30.33 A32 32 0 0 1 60 92" stroke="#6F8FF0"/><path d="M70.11 34.97 A27 27 0 0 1 60 87" stroke="#AFC3FA"/>');
  if (br && !mini) v += G('<path d="M60 102 A42 42 0 0 1 60 18" stroke="#7A141A"/><path d="M60 97 A37 37 0 0 1 60 23" stroke="#D1343A"/><path d="M60 92 A32 32 0 0 1 60 28" stroke="#EF8286"/><path d="M60 87 A27 27 0 0 1 60 33" stroke="#F8C2C4"/>');
  if (br && mini) v += G('<path d="M60 102 A42 42 0 0 1 44.27 21.06" stroke="#7A141A"/><path d="M60 97 A37 37 0 0 1 46.14 25.69" stroke="#D1343A"/><path d="M60 92 A32 32 0 0 1 48.01 30.33" stroke="#EF8286"/><path d="M60 87 A27 27 0 0 1 49.89 34.97" stroke="#F8C2C4"/>');
  if (mini && !br) v += '<rect x="39.02" y="20.83" width="8.5" height="18" rx="1.8" fill="#E5484D" transform="rotate(-29 43.27 29.83)"/>';
  if (mini) v += '<rect x="49.76" y="17.02" width="8.5" height="18" rx="1.8" fill="#F5B400" transform="rotate(-10 54.01 26.02)"/><rect x="61.74" y="17.02" width="8.5" height="18" rx="1.8" fill="#30A46C" transform="rotate(10 65.99 26.02)"/>' +
    '<path d="M31.07 25.53 L28.82 22.85 A48.5 48.5 0 0 1 91.18 22.85 L88.93 25.53" fill="none" stroke="#FDE68A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
  if (mini && !pr) v += '<rect x="72.48" y="20.83" width="8.5" height="18" rx="1.8" fill="#3E63DD" transform="rotate(29 76.73 29.83)"/>';
  v += '<circle cx="60" cy="60" r="22" fill="' + ({ P: '#2F54D6', B: '#D1343A', T: '#1F7A4D' }[o.r] || '#2F54D6') + '"/>';
  if (!pog) v += '<text x="60" y="69" text-anchor="middle" font-family="\'Space Grotesk\', Inter, sans-serif" font-size="26" font-weight="700" fill="#FFFFFF">' + o.s + '</text>';
  else v += '<g stroke="#8A5A00"><circle cx="54" cy="51" r="3.6" fill="#FFC93D"/><circle cx="66" cy="51" r="3.6" fill="#FFC93D"/><circle cx="60" cy="48" r="4" fill="#FFC93D"/><rect x="46" y="53" width="28" height="5" rx="2.5" fill="#FFC93D"/><path d="M48.5 58 Q46.5 72 54 73 L66 73 Q73.5 72 71.5 58 Z" fill="#FFC93D"/></g>';
  return '<svg viewBox="10 10 100 100" aria-hidden="true">' + v + '</svg>';
}
function mpBeadLabel(o) {
  const ex = [];
  if (o.pog) ex.push("Pot O' Gold"); else if (o.pr && o.br) ex.push('Double Rainbow'); else { if (o.pr) ex.push('Player Rainbow'); if (o.br) ex.push('Banker Rainbow'); }
  if (o.broken) ex.push(o.r === 'T' ? 'Broken Rainbow, Natural Tie' : 'Broken Rainbow');
  if (o.mini) ex.push('Mini Rainbow');
  return { P: 'Player wins', B: 'Banker wins', T: 'Tie' }[o.r] + (o.pog ? '' : ' ' + o.s) + (ex.length ? ', ' + ex.join(', ') : '');
}
// the bead key: what each mark on a bead means
function mpKeyOpen() {
  let box = document.getElementById('mp-key');
  if (!box) {
    const B = function(o) { return mpBeadSvg(Object.assign({ r: 'P', s: 3, pr: false, br: false, broken: false, pog: false, mini: false }, o)); };
    const row = function(o, t, d) { return '<div class="r">' + B(o) + '<div><div class="t">' + t + '</div><div class="d">' + d + '</div></div></div>'; };
    box = document.createElement('div'); box.id = 'mp-key';
    box.innerHTML = '<div class="box"><div class="hd"><b>🔮 BEAD KEY</b><button type="button" aria-label="Close">✕</button></div>' +
      '<div class="sub">One bead per hand, newest on the left. The colour is who won; the white number is the winning score. Side-bet hits are drawn around it.</div>' +
      '<div class="rows">' +
      '<div class="sec">WHO WON</div>' +
      row({ r: 'P', s: 3 }, 'Player wins', 'Blue bead. Number = Player\'s score') +
      row({ r: 'B', s: 2 }, 'Banker wins', 'Red bead. Number = Banker\'s score') +
      row({ r: 'T', s: 1 }, 'Tie', 'Green bead. Number = the tied score') +
      '<div class="sec">SIDE BETS THAT HIT</div>' +
      row({ pr: true }, 'Player Rainbow', 'Blue arcs on the right — Player had all 4 colours') +
      row({ r: 'B', s: 2, br: true }, 'Banker Rainbow', 'Red arcs on the left — Banker had all 4 colours') +
      row({ pr: true, br: true }, 'Double Rainbow', 'Both halves close the ring — both hands had all 4 colours') +
      row({ r: 'T', s: 4, pr: true, br: true, pog: true }, "Pot O' Gold", 'Full rainbow ring with the pot — Double Rainbow tied 4–4') +
      row({ s: 2, broken: true }, 'Broken Rainbow', 'Lightning bolt, 2 red + 2 blue cards — only 4 cards dealt') +
      row({ r: 'T', s: 0, broken: true }, 'Natural Tie', 'Green bead with the Broken Rainbow marks — 4 cards, tied') +
      row({ mini: true }, 'Mini Rainbow', 'Four colour cards bracketed across the top — the first 4 cards were all different colours') +
      row({ pr: true, br: true, mini: true }, 'Combined', 'Marks stack: e.g. Double Rainbow + Mini Rainbow') +
      '</div></div>';
    box.addEventListener('click', function(e) { if (e.target === box || (e.target as HTMLElement).tagName === 'BUTTON') box.style.display = 'none'; });
    document.body.appendChild(box);
  }
  box.style.display = 'flex';
}
function mpHitsOf(o) {
  const h = [];
  if (o.pog) h.push("Pot O' Gold"); else if (o.pr && o.br) h.push('Double Rainbow'); else { if (o.pr) h.push('Player Rainbow'); if (o.br) h.push('Banker Rainbow'); }
  if (o.broken) h.push('Broken Rainbow');
  if (o.broken && o.r === 'T') h.push('Natural Tie');
  if (o.mini) h.push('Mini Rainbow');
  return h;
}
function mpRoundOpen(d) {
  if (!d || !d._rd) return;
  let box = document.getElementById('mp-rd');
  if (!box) {
    box = document.createElement('div'); box.id = 'mp-rd';
    box.addEventListener('click', function(e) {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (e.target === box || (b && b.classList.contains('x'))) { box.style.display = 'none'; return; }
      if (!b || !box._bead) return;
      if (b.classList.contains('older')) mpRoundOpen(box._bead.nextElementSibling);
      else if (b.classList.contains('newer')) mpRoundOpen(box._bead.previousElementSibling);
      else if (b.classList.contains('k')) { box.style.display = 'none'; mpKeyOpen(); }
    });
    document.body.appendChild(box);
  }
  box._bead = d;
  const rd = d._rd, o = rd.o, esc = function(t) { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
  const res = o.r === 'P' ? 'PLAYER WINS ' + rd.ps + '–' + rd.bs : o.r === 'B' ? 'BANKER WINS ' + rd.bs + '–' + rd.ps : 'TIE ' + rd.ps + '–' + rd.bs;
  const why = rd.p.length + rd.b.length === 4 ? 'Both hands stood on two cards' : (rd.p.length + rd.b.length) + ' cards dealt';
  const hits = mpHitsOf(o);
  let you = '';
  if (rd.mine) you = '<div class="you"><span>Your result</span><b class="' + (rd.net > 0 ? 'w' : rd.net < 0 ? 'l' : 'z') + '">' + (rd.net > 0 ? '+' : rd.net < 0 ? '−' : '±') + '$' + Math.abs(rd.net).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</b></div>';
  else you = '<div class="you"><span>Your result</span><b class="z txt">' + (rd.pre ? 'Before you joined' : 'No bet') + '</b></div>';
  box.innerHTML = '<div class="box"><div class="hd"><button type="button" class="older" aria-label="Older hand"' + (d.nextElementSibling && d.nextElementSibling._rd ? '' : ' disabled') + '>‹</button>' +
    '<b>HAND #' + rd.n + '<small>' + (rd.time ? esc(rd.time) : 'this shoe') + '</small></b>' +
    '<button type="button" class="newer" aria-label="Newer hand"' + (d.previousElementSibling && d.previousElementSibling._rd ? '' : ' disabled') + '>›</button><button type="button" class="x" aria-label="Close">✕</button></div>' +
    '<div class="top">' + mpBeadSvg(o) + '<div><div class="res ' + o.r + '">' + res + '</div><div class="why">' + why + '</div></div></div>' +
    '<div class="hands"><div class="hand' + (o.r === 'P' ? ' win' : '') + '"><div class="hh">PLAYER<span>' + rd.ps + '</span></div><div class="cards"></div></div>' +
    '<div class="hand b' + (o.r === 'B' ? ' win' : '') + '"><div class="hh">BANKER<span>' + rd.bs + '</span></div><div class="cards"></div></div></div>' +
    '<div class="hits">' + (hits.length ? hits.map(function(h) { return '<span>🌈 ' + esc(h) + '</span>'; }).join('') : '<span class="none">No side bets hit</span>') + '</div>' +
    you + '<div class="ft"><button type="button" class="k">BEAD KEY</button></div></div>';
  const cs = box.querySelectorAll<HTMLElement>('.cards');
  rd.p.forEach(function(c) { cs[0].appendChild(createCardElement(c, true)); });
  rd.b.forEach(function(c) { cs[1].appendChild(createCardElement(c, true)); });
  box.style.display = 'flex';
}
// The road belongs to the shoe: a fresh shoe (more cards left than before) starts an empty road.
const MP_SHOE_CARDS = 384;
function mpShoeSeen(left, shoeId) {
  let fresh = false;
  if (shoeId != null) {   // the server numbers its shoes
    fresh = MP.shoeId != null && shoeId !== MP.shoeId;
    MP.shoeId = shoeId;
  } else if (typeof left === 'number') {   // older server: more cards left than before means a reshuffle
    fresh = typeof MP.shoePrev === 'number' && left > MP.shoePrev;
  }
  if (typeof left === 'number') MP.shoePrev = left;
  if (typeof left === 'number') mpDeckSync(left, true);   // shoe -> discard rack, a tenth at a time; a new shoe refills it
  if (fresh) { mpRoadClear(); mpLedPush('🔀 New shoe — the bead road starts fresh', '#fde68a', true); }
}
function mpRoadClear() {
  MP.road = [];
  const box = document.getElementById('mp-beads'), tr = box && box.querySelector<HTMLElement>('.mb-track');
  if (tr) tr.innerHTML = '';
  if (box) box.classList.remove('has');
  const rdb = document.getElementById('mp-rd'); if (rdb) rdb.style.display = 'none';
  mpShoeStatsRender();
}
// Split a dealt packet into the two hands, with the table's drawing rules:
// P1 B1 P2 B2; a hand with two different colours draws a 3rd, and a 4th if it then shows three colours; Player draws before Banker.
function mpSplitPacket(pk) {
  const q = pk.slice(), take = function() { return q.shift(); };
  const p = [take(), null], b = [take(), null]; p[1] = take(); b[1] = take();
  const draw = function(h) {
    if (h[0].color === h[1].color || !q.length) return;
    h.push(take());
    if (new Set(h.map(function(c) { return c.color; })).size === 3 && q.length) h.push(take());
  };
  draw(p); draw(b);
  return { p: p, b: b };
}
// History from the table server for players who join mid-shoe: road = [packet, ...] or [{ packet, t }, ...] (oldest first)
function mpHandSig(p, b) { return p.concat(['|'], b).map(function(c) { return c === '|' ? '|' : c.rank + c.color[0]; }).join(''); }
function mpRoadEntry(e, quiet, keep?) {
  const cp = function(h) { return h.map(function(c) { return { rank: c.rank, color: c.color, points: c.points }; }); };
  const sum = function(h) { return h.reduce(function(a, c) { return a + c.points; }, 0); };
  const pk = Array.isArray(e) ? e : (e && e.packet);
  const h = (e && e.p && e.b) ? { p: e.p, b: e.b } : (pk && pk.length >= 4 ? mpSplitPacket(pk) : null);
  if (!h) return;
  const pc = cp(h.p), bc = cp(h.b), t = e && e.t ? new Date(e.t) : null;
  const old = keep && keep[mpHandSig(pc, bc)];   // a hand this client already saw keeps your own result for it
  mpBeadAdd(mpBeadOf(pc, bc), {
    n: (MP.road || []).length + 1, time: t ? t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : (old ? old.time : ''),
    p: pc, b: bc, ps: sum(pc), bs: sum(bc), mine: old ? old.mine : false, pre: !old, net: old ? old.net : 0
  }, quiet);
}
function mpRoadLoad(list, left, shoeId) {
  const keep = {};
  if (shoeId != null && shoeId === MP.shoeId) (MP.road || []).forEach(function(rd) { keep[mpHandSig(rd.p, rd.b)] = rd; });
  mpRoadClear();
  list.forEach(function(e) { try { mpRoadEntry(e, true, keep); } catch (err) {} });
  if (typeof left === 'number') MP.shoePrev = left;
  if (shoeId != null) MP.shoeId = shoeId;
}
function mpShoeTally() {
  const t = { n: 0, P: 0, B: 0, T: 0, pr: 0, br: 0, dbl: 0, pog: 0, broken: 0, nat: 0, mini: 0 };
  (MP.road || []).forEach(function(rd) {
    const o = rd.o; t.n++; t[o.r]++;
    if (o.pog) t.pog++; else if (o.pr && o.br) t.dbl++; else { if (o.pr) t.pr++; if (o.br) t.br++; }
    if (o.broken) { t.broken++; if (o.r === 'T') t.nat++; }
    if (o.mini) t.mini++;
  });
  return t;
}
// Spot 1 of the road: fanned cards showing how many hands this shoe has dealt, Player wins (blue) on the left, Banker wins (red) on the right.
function mpShoeBadgeSvg(n) {
  const card = function(rot, fill, edge) { return '<g transform="rotate(' + rot + ' 22 34)"><rect x="12" y="6" width="20" height="28" rx="3" fill="' + fill + '" stroke="' + edge + '" stroke-width="1.2"/></g>'; };
  const back = '<g transform="rotate(-18 22 34)"><rect x="12" y="6" width="20" height="28" rx="3" fill="#5b21b6" stroke="#fde68a" stroke-width="1.2"/><path d="M15 13 A7 7 0 0 1 29 13" fill="none" stroke="#ef4444" stroke-width="1.6"/><path d="M17 13 A5 5 0 0 1 27 13" fill="none" stroke="#facc15" stroke-width="1.6"/><path d="M19 13 A3 3 0 0 1 25 13" fill="none" stroke="#22c55e" stroke-width="1.6"/></g>';
  const fs = String(n).length > 2 ? 10 : 12.5;
  return '<svg viewBox="0 0 44 38" aria-hidden="true">' + back + card(18, '#1e3a8a', '#fde68a') + card(0, '#fffdf6', '#d4a537') +
    '<text x="22" y="' + (22.5 + fs * 0.08).toFixed(1) + '" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="' + fs + '" fill="#111827">' + n + '</text></svg>';
}
function mpShoeStatsRender() {
  const el = document.querySelector<HTMLElement>('#mp-beads .mb-shoe'); if (!el) return;
  const t = mpShoeTally();
  const left = typeof MP.shoeLeft === 'number' ? MP.shoeLeft : null;
  el.innerHTML = '<b class="p">' + t.P + '</b>' + mpShoeBadgeSvg(t.n) + '<b class="bk">' + t.B + '</b>' +
    (left === null ? '' : '<i class="cnt">' + left + ' CARDS LEFT</i>');
  el.setAttribute('aria-label', t.n + ' hands this shoe: Player ' + t.P + ', Banker ' + t.B + (left === null ? '' : ', ' + left + ' cards left') + '. Tap for shoe stats');
  const ss = document.getElementById('mp-ss'); if (ss && ss.style.display === 'flex') mpShoeStatsOpen();
}
function mpCardsDealt() { return (MP.road || []).reduce(function(a, rd) { return a + rd.p.length + rd.b.length; }, 0); }
function mpShoeStatsOpen() {
  let box = document.getElementById('mp-ss');
  if (!box) {
    box = document.createElement('div'); box.id = 'mp-ss';
    box.addEventListener('click', function(e) { if (e.target === box || (e.target as HTMLElement).tagName === 'BUTTON') box.style.display = 'none'; });
    document.body.appendChild(box);
  }
  const t = mpShoeTally(), n = t.n, pct = function(v) { return n ? Math.round(v * 100 / n) + '%' : '—'; };
  const left = typeof MP.shoeLeft === 'number' ? MP.shoeLeft : MP_SHOE_CARDS, used = Math.max(0, MP_SHOE_CARDS - left);
  const B = function(o) { return mpBeadSvg(Object.assign({ r: 'P', s: 3, pr: false, br: false, broken: false, pog: false, mini: false }, o)); };
  const row = function(o, name, c) { return '<div class="r' + (c ? '' : ' zero') + '">' + B(o) + '<span class="n">' + name + '</span><span class="c">' + c + '</span><span class="pc">' + pct(c) + '</span></div>'; };
  const seg = function(k, v) { return '<div class="' + k + '" style="flex-grow:' + (n ? v : 1) + '">' + (v ? k + ' ' + v : '') + '</div>'; };
  box.innerHTML = '<div class="box"><div class="hd"><b>📊 SHOE STATS</b><button type="button" aria-label="Close">✕</button></div>' +
    '<div class="meta">' + n + ' hand' + (n === 1 ? '' : 's') + ' this shoe<span>' + left + ' of ' + MP_SHOE_CARDS + ' cards left</span></div>' +
    '<div class="meta" style="padding-top:2px">' + mpCardsDealt() + ' cards dealt<span>' + (n ? (mpCardsDealt() / n).toFixed(1) + ' per hand' : '') + '</span></div>' +
    '<div class="prog"><i style="width:' + (100 * used / MP_SHOE_CARDS).toFixed(1) + '%"></i></div>' +
    '<div class="sec">RESULTS</div><div class="split">' + seg('P', t.P) + seg('B', t.B) + seg('T', t.T) + '</div>' +
    '<div class="wins"><div>Player<b>' + t.P + '</b>' + pct(t.P) + '</div><div>Banker<b>' + t.B + '</b>' + pct(t.B) + '</div><div>Tie<b>' + t.T + '</b>' + pct(t.T) + '</div></div>' +
    '<div class="sec">SIDE BETS HIT</div><div class="rows">' +
    row({ pr: true }, 'Player Rainbow', t.pr) + row({ r: 'B', s: 2, br: true }, 'Banker Rainbow', t.br) + row({ pr: true, br: true }, 'Double Rainbow', t.dbl) +
    row({ r: 'T', s: 4, pr: true, br: true, pog: true }, "Pot O' Gold", t.pog) + row({ s: 2, broken: true }, 'Broken Rainbow', t.broken) +
    row({ r: 'T', s: 0, broken: true }, 'Natural Tie', t.nat) + row({ mini: true }, 'Mini Rainbow', t.mini) +
    '</div></div>';
  box.style.display = 'flex';
}
function mpBeadAdd(o, rd, quiet?) {
  const box = document.getElementById('mp-beads'), tr = box && box.querySelector<HTMLElement>('.mb-track'); if (!tr) return;
  const d = document.createElement('div'); d.className = 'mb-bead in'; d.setAttribute('role', 'img');
  d.title = mpBeadLabel(o); d.setAttribute('aria-label', d.title);
  d.innerHTML = mpBeadSvg(o);
  if (rd) { rd.o = o; d._rd = rd; (MP.road = MP.road || []).push(rd); if (MP.road.length > 120) MP.road.shift(); }
  tr.insertBefore(d, tr.firstChild);   // newest on the left; the older beads slide right as it grows in
  box.classList.add('has');
  if (quiet) d.classList.remove('in'); else { void d.offsetWidth; d.classList.remove('in'); }
  while (tr.children.length > MP_BEAD_MAX) tr.removeChild(tr.lastChild);
  mpShoeStatsRender();
}
function mpRoundDone(net) {
  if (MP.beadDue) {
    MP.beadDue = false;
    try {
      const cp = function(h) { return h.map(function(c) { return { rank: c.rank, color: c.color, points: c.points }; }); };
      const pc = cp(state.playerHand), bc = cp(state.bankerHand), sum = function(h) { return h.reduce(function(a, c) { return a + c.points; }, 0); };
      mpBeadAdd(mpBeadOf(pc, bc), {
        n: (MP.road || []).length + 1, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        p: pc, b: bc, ps: sum(pc), bs: sum(bc), mine: !!(MP.seat >= 0 && MP.snap && MP.snap[MP.seat]), net: Math.round((+net || 0) * 100) / 100
      });
    } catch (e) {}
  }
  if (MP.trayPlan && MP.traySettled !== MP.trayPlan) {   // the dealer's tray: play the server's moves once per hand
    MP.traySettled = MP.trayPlan;
    try { mpTrayPlay(MP.trayPlan).catch(function() {}); } catch (e) {}
  }
  mpWinnerFx();
  MP.phase = 'results';
  mpSend({ t: 'done', balance: state.balance, net: net });
  mpRender();
  mpClosure();
}

// ---- round closure: losing chips sweep to the dealer's centre line, then the table is cleared ----
const MP_PILE = { x: 1500, y: 820 };
function mpDenomCol(a) { return a >= 500 ? 4 : a >= 100 ? 3 : a >= 25 ? 2 : a >= 5 ? 1 : 0; }
function mpCellCentre(seat, key) {
  if (key === 'progressive') return mpProgPoint(seat);
  const c = mpCells(seat)[key]; if (!c) return null;
  const r = mpThetaRange(seat);
  return mpBandPoint(r[0] + (r[1] - r[0]) * (c[0] + c[1]) / 2, ((c[2] + c[3]) / 2 - 0.5) * MP_BW);
}
function mpClearGlow() {
  ['player-zone', 'banker-zone'].forEach(function(id) { const z = document.getElementById(id); if (z) z.classList.remove('hand-suspense', 'rainbow-hit-glow'); });
  ['mph-player', 'mph-banker'].forEach(function(id) { const z = document.getElementById(id); if (z) z.classList.remove('hand-suspense', 'rainbow-hit-glow'); });
}
function mpRestoreView() { if (MP.closeView) { MP.closeView = false; if (MP.seat >= 0 && MP.view === 'ov') { MP.view = 'seat'; mpCamera(true); } } }
function mpClosureAbort() {
  mpClearGlow(); mpRestoreView();
  if (MP.closing) mpSend({ t: 'clear' });
  MP.closing = false; MP.keep = false; MP.gone = {};
  (MP.closeTimers || []).forEach(clearTimeout); MP.closeTimers = [];
  const fx = document.getElementById('mp-fx'); if (fx) fx.remove();
  const hd = document.getElementById('mp-hands'); if (hd) { hd.style.transition = ''; hd.style.opacity = ''; }
}
function mpClosure() {
  if (!MP.active || MP.closing) return;
  const scene = document.getElementById('mp-scene'); if (!scene || !MP.slots) { mpSend({ t: 'clear' }); return; }
  MP.closing = true; MP.closeTimers = [];
  MP.closeView = false;
  const inSeat = MP.seat >= 0 && MP.view === 'seat';   // seat view keeps its camera; the piles form just above your strip
  const later = function(fn, ms) { MP.closeTimers.push(setTimeout(function() { if (MP.active && MP.closing) fn(); }, ms)); };
  const old = document.getElementById('mp-fx'); if (old) old.remove();
  const fx = document.createElement('div'); fx.id = 'mp-fx';
  fx.style.cssText = 'position:absolute;left:0;top:0;width:' + MP_SW + 'px;height:' + MP_SH + 'px;pointer-events:none;z-index:40';
  (document.getElementById('mp-fxwrap') || scene).appendChild(fx);
  const losers = [], stay = [];
  Object.keys(MP.snap || {}).sort(function(a, b) { return +a - +b; }).forEach(function(seat) {
    const bets = MP.snap[seat]; let out;
    try { out = evaluateRoundOutcome(state.playerHand, state.bankerHand, Object.assign({}, bets), state.progressiveMeter); } catch (e) { return; }
    out.results.forEach(function(r) {
      const amt = bets[r.key]; if (!(amt > 0)) return;
      const P = mpCellCentre(+seat, r.key); if (!P) return;
      (r.status === 'LOSE' ? losers : stay).push({ seat: +seat, key: r.key, amt: amt, x: P[0], y: P[1] });
    });
  });
  const mk = function(o, scale) {
    const e = document.createElement('div');
    e.style.cssText = 'position:absolute;left:' + (o.x - 14).toFixed(1) + 'px;top:' + (o.y - 14).toFixed(1) + 'px;width:28px;height:28px;transform-origin:50% 50%;transform:scale(' + scale + ')';
    e.innerHTML = mpStackHtml(o.amt); fx.appendChild(e); return e;
  };
  const hideSrc = function(o) {   // the spot's own chips go away; the clone carries them
    MP.gone[o.seat + ':' + o.key] = true;
    if (o.seat !== MP.seat) { const st = MP.slots[o.seat] && MP.slots[o.seat].stacks[o.key]; if (st) st.innerHTML = ''; }
  };
  const stayEls = stay.map(function(o) { if (o.seat === MP.seat) return mk(o, 1.6); return null; }).filter(Boolean);
  // one pile per player, in a line from the dealer toward the players; chips go on in this order
  const ORD = ['player', 'banker', 'playerRainbow', 'bankerRainbow', 'naturalTie', 'tie', 'miniRainbow', 'doubleRainbow', 'brokenRainbow'];
  losers.sort(function(p, q) { return q.seat - p.seat || ORD.indexOf(p.key) - ORD.indexOf(q.key); });
  const stackOf = {}, layerOf = {}; let ns = 0;
  losers.forEach(function(o) { if (stackOf[o.seat] == null) { stackOf[o.seat] = ns++; layerOf[o.seat] = 0; } o.si = stackOf[o.seat]; o.li = layerOf[o.seat]++; });
  const chipHtml = function(amt) {
    const cs = CHIP_DENOMS[mpDenomCol(amt)];
    return rbChipLayer(cs, '$' + amt, 'left:0;top:0');
  };
  const n = losers.length, step = n ? Math.min(240, 3200 / n) : 0, fly = 900, lead = 450 + (MP.fxHold || 0);
  const pile = [];
  const sg = inSeat ? mpSeatGeom(MP.seat) : null, sa = sg ? sg.a * Math.PI / 180 : 0;
  const up = [-Math.sin(sa), -Math.cos(sa)];   // screen-up, expressed in scene axes
  const rot = ' rotate(' + (sg ? -sg.a : 0).toFixed(2) + 'deg)', S1 = inSeat ? 2.1 : 3.1, S0 = 1.6, SM = S1 * 1.25, lift = inSeat ? 8 : 11;
  losers.forEach(function(o, i) {
    const e = document.createElement('div');
    e.style.cssText = 'position:absolute;left:' + (o.x - 14).toFixed(1) + 'px;top:' + (o.y - 14).toFixed(1) + 'px;width:28px;height:28px;transform:scale(' + S0 + ')' + rot;
    e.innerHTML = chipHtml(o.amt); fx.appendChild(e);
    let dx, dy;
    if (inSeat) { const dist = 310 + (5 - o.si) * 60; dx = sg.x + up[0] * (dist + o.li * lift); dy = sg.y + up[1] * (dist + o.li * lift); }
    else { dx = MP_PILE.x; dy = MP_PILE.y + o.si * 125 - o.li * lift; }
    later(function() {
      hideSrc(o);
      e.style.zIndex = String(5 + i);
      e.animate([
        { transform: 'translate(0px,0px) scale(' + S0 + ')' + rot, offset: 0 },
        { transform: 'translate(' + ((dx - o.x) * 0.5).toFixed(0) + 'px,' + ((dy - o.y) * 0.5 - 70).toFixed(0) + 'px) scale(' + SM + ')' + rot, offset: 0.45 },
        { transform: 'translate(' + (dx - o.x).toFixed(0) + 'px,' + (dy - o.y).toFixed(0) + 'px) scale(' + S1 + ')' + rot, offset: 1 }
      ], { duration: fly, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      pile.push(e);
    }, lead + i * step);
  });
  const landed = lead + Math.max(0, n - 1) * step + fly;
  const hold = n ? 1500 : 1200;
  later(function() {   // everything left on the table goes, cards too
    const hd = document.getElementById('mp-hands');
    pile.concat(stayEls).forEach(function(e) {
      e.style.transition = 'opacity .7s ease, translate .7s ease'; e.style.opacity = '0'; e.style.translate = '0 -90px';
    });
    MP.keep = false; mpRender();
    if (hd) { hd.style.transition = 'opacity .7s ease'; hd.style.opacity = '0'; }
  }, landed + hold);
  later(function() {
    mpWinnerClear();
    ['player-cards', 'banker-cards'].forEach(function(id) { const e = document.getElementById(id); if (e) e.innerHTML = ''; });
    ['player-score-badge', 'banker-score-badge'].forEach(function(id) { const e = document.getElementById(id); if (e) e.textContent = '0'; });
    const hd = document.getElementById('mp-hands'); if (hd) { hd.style.transition = 'none'; hd.style.opacity = ''; void hd.offsetWidth; hd.style.transition = ''; }
    fx.remove();
    mpClearGlow();
    MP.closing = false; MP.gone = {};
    mpRestoreView();
    mpSend({ t: 'clear' });   // tells the table this screen is ready for the next bets
    const p = MP.pending; if (p) mpOnBetting(p);
    mpRender();
  }, landed + hold + 800);
}

function mpSecsLeft() { return Math.max(0, Math.ceil((MP.deadline - Date.now()) / 1000)); }

// top-left board: the three biggest bankrolls at the table, and the biggest winner of the last hand
function mpLbRender() {
  const box = document.getElementById('mp-lb'); if (!box || box.style.display !== 'flex') return;
  const ps = (MP.players || []).filter(function(p) { return p && p.seat >= 0; }).map(function(p) {
    const mine = p.seat === MP.seat;
    return { raw: p.name || '?', name: mine ? 'You' : p.name, bal: mine ? state.balance : p.balance, net: p.net, mine: mine };
  }).sort(function(a, b) { return b.bal - a.bal; });
  const rows = box.querySelector<HTMLElement>('.rows'); rows.innerHTML = '';
  if (!ps.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Nobody is seated yet.'; rows.appendChild(e); }
  ps.forEach(function(p, i) {
    const r = document.createElement('div'); r.className = 'r' + (p.mine ? ' me' : '');
    const rk = document.createElement('div'); rk.className = 'rk'; rk.textContent = ['🥇', '🥈', '🥉'][i] || String(i + 1);
    const av = document.createElement('div'); av.className = 'av'; av.textContent = p.raw.charAt(0).toUpperCase(); av.style.background = mpChipColor(p.raw);
    const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = p.name;
    const bk = document.createElement('div'); bk.className = 'bk';
    bk.appendChild(document.createTextNode('$' + Math.round(p.bal).toLocaleString('en-US')));
    const sm = document.createElement('small');
    if (typeof p.net === 'number' && p.net !== 0) { sm.className = p.net > 0 ? 'w' : 'l'; sm.textContent = (p.net > 0 ? '+' : '-') + '$' + Math.abs(Math.round(p.net)).toLocaleString('en-US') + ' last hand'; }
    else { sm.className = 'z'; sm.textContent = '—'; }
    bk.appendChild(sm);
    r.appendChild(rk); r.appendChild(av); r.appendChild(nm); r.appendChild(bk); rows.appendChild(r);
  });
  const w = Math.max(0, (MP.n || 0) - ps.length);
  box.querySelector<HTMLElement>('.sub').textContent = 'Table bankrolls, highest first' + (w ? ' • ' + w + ' watching' : '');
}
function mpLbOpen() {
  let box = document.getElementById('mp-lb');
  if (!box) {
    box = document.createElement('div'); box.id = 'mp-lb';
    box.innerHTML = '<div class="box"><div class="hd"><b>🏆 TABLE LEADERBOARD</b><button type="button" aria-label="Close">✕</button></div><div class="sub"></div><div class="rows"></div><button type="button" class="lv">LEAVE TABLE</button></div>';
    box.querySelector<HTMLElement>('.lv').addEventListener('click', function() { const l = document.getElementById('mp-leave'); if (l) l.click(); });
    box.addEventListener('click', function(e) { if (e.target === box || (e.target as HTMLElement).tagName === 'BUTTON') box.style.display = 'none'; });
    document.body.appendChild(box);
  }
  box.style.display = 'flex'; mpLbRender();
}

function mpBoard() {
  const el = document.getElementById('mp-board'); if (!el) return;
  if (!el._lb) { el._lb = true; el.addEventListener('click', mpLbOpen); }
  mpLbRender();
  const ps = (MP.players || []).filter(function(p) { return p && p.seat >= 0; }).map(function(p) {
    const mine = p.seat === MP.seat;
    return { name: mine ? 'You' : p.name, bal: mine ? state.balance : p.balance, net: p.net };
  });
  if (!MP.connected || !ps.length) { el.style.display = 'none'; return; }
  const nets = ps.filter(function(p) { return typeof p.net === 'number'; });
  if (nets.length) {
    const w = nets.reduce(function(a, b) { return b.net > a.net ? b : a; });
    MP.lastWin = w.net > 0 ? { name: w.name, net: w.net } : null;
  }
  const top = ps.slice().sort(function(a, b) { return b.bal - a.bal; }).slice(0, 3);
  const key = JSON.stringify([top.map(function(p) { return [p.name, Math.round(p.bal)]; }), MP.lastWin]);
  if (key === MP.boardKey) return;
  MP.boardKey = key;
  el.style.display = 'block';
  el.innerHTML = '';
  const r1 = document.createElement('div'); r1.className = 'top';
  top.forEach(function(p, i) {
    const sp = document.createElement('span');
    const it = document.createElement('i'); it.textContent = ['🥇', '🥈', '🥉'][i];
    const b = document.createElement('b'); b.textContent = (p.name.length > 5 ? p.name.slice(0, 5) + '…' : p.name) + ' $' + mpShortMoney(p.bal);
    sp.appendChild(it); sp.appendChild(b); sp.style.marginRight = '4px'; r1.appendChild(sp);
  });
  const r2 = document.createElement('div'); r2.className = 'win';
  if (MP.lastWin) {
    r2.appendChild(document.createTextNode('🏆 Last hand: '));
    const b = document.createElement('b'); b.textContent = MP.lastWin.name + ' +$' + mpShortMoney(MP.lastWin.net); r2.appendChild(b);
  } else r2.textContent = '🏆 Last hand: no winner';
  r2.appendChild(document.createTextNode('  ›'));
  el.appendChild(r1); el.appendChild(r2);
}

function mpTick() {
  if (!MP.active) return;
  mpBoard();
  const stg = document.getElementById('mp-stage'); if (stg) stg.classList.toggle('dealing', !!state.isDealing);
  if (MP.phase === 'betting' && MP.deadline > 0 && MP.deadline - Date.now() <= 300) {
    MP.phase = 'closing';    // stop accepting chips just before the server closes the window
    if (MP.seat >= 0) setBanner('BETS CLOSED • DEALING…', true);
  }
  mpRenderLabel();
  const timer = document.getElementById('mp-timer');
  if (MP.phase === 'betting') {
    const run = MP.deadline > 0, s = run ? mpSecsLeft() : 0;
    timer.textContent = run ? String(s) : '🎨';   // no countdown: the box is the table-theme button
    timer.classList.toggle('urgent', run && s <= 5);
    // heads-up: warnings scroll along the table's message line; a thin bar also drains along the top edge for the last 5 seconds
    mpRbarDraw();
    const bar = document.getElementById('mp-bar'), warn = run && MP.seat >= 0 && s <= 5 && s > 0;
    bar.classList.toggle('on', warn);
    bar.style.transform = 'scaleX(' + (warn ? Math.max(0, Math.min(1, (MP.deadline - Date.now()) / 5000)) : 0) + ')';
  } else {
    const bar = document.getElementById('mp-bar'); bar.classList.remove('on'); MP.warnS = null; mpRbarDraw();
    timer.textContent = MP.phase === 'idle' ? '🎨' : '🎴';
    timer.classList.remove('urgent');
  }
  mpSyncDeal();
}

// The big lower-right button is the READY button at the table.
function mpMyBetTotal() { return Object.keys(state.bets).reduce(function(a, k) { return a + (k !== 'progressive' ? state.bets[k] : 0); }, 0); }
function mpSyncDeal() {
  const btn = document.getElementById('btn-deal'); if (!btn) return;
  const can = MP.connected && MP.seat >= 0 && MP.phase === 'betting' && !MP.ready && mpMyBetTotal() > 0;
  btn.disabled = !can;
  btn.textContent = mpDealLabel();
  btn.style.background = MP.ready && MP.phase === 'betting' ? 'linear-gradient(#34d399,#059669)' : '';
  btn.style.color = MP.ready && MP.phase === 'betting' ? '#fff' : '';
  btn.style.opacity = MP.ready && MP.phase === 'betting' ? '.9' : '';
}
function mpReadyClick() {
  if (MP.phase !== 'betting' || MP.seat < 0 || MP.ready || mpMyBetTotal() <= 0) return;
  clearTimeout(MP.betTimer);
  const bets = {}; Object.keys(state.bets).forEach(function(k) { if (state.bets[k] > 0) bets[k] = state.bets[k]; });
  mpSend({ t: 'bet', bets: bets, balance: state.balance });
  MP.lastSent = JSON.stringify(state.bets) + '|' + state.balance.toFixed(2);
  mpSend({ t: 'ready' });
  MP.ready = true;
  try { sfx.playChipClink(); } catch (e) {}
  setBanner('READY ✓ • BETS LOCKED', true);
  updateHUD(); mpRender();
}

function mpDealLabel() {
  if (MP.connected && MP.seat < 0) return 'PICK A SEAT';
  if (MP.phase === 'betting') return MP.ready ? 'READY ✓' : (MP.deadline > 0 ? 'READY (' + mpSecsLeft() + ')' : 'READY');
  if (MP.phase === 'closing' || MP.phase === 'dealing') return 'DEALING…';
  if (MP.phase === 'results') return 'NEXT HAND…';
  return 'CONNECTING…';
}

function mpAfterHUD(totalBet) {
  mpSyncDeal();
  if (!MP.connected || MP.seat < 0) return;
  const key = JSON.stringify(state.bets) + '|' + state.balance.toFixed(2);
  if (key === MP.lastSent) return;
  clearTimeout(MP.betTimer);
  MP.betTimer = setTimeout(function() {
    const bets = {};
    Object.keys(state.bets).forEach(function(k) { if (state.bets[k] > 0) bets[k] = state.bets[k]; });
    mpSend({ t: 'bet', bets: bets, balance: state.balance });
    MP.lastSent = JSON.stringify(state.bets) + '|' + state.balance.toFixed(2);
  }, 150);
}

function mpShortMoney(n) {
  n = Math.round(n);
  return n >= 1000 ? (n % 1000 === 0 ? (n / 1000) + 'k' : (n / 1000).toFixed(1) + 'k') : String(n);
}
function mpHue(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}
function mpChipColor(name) { return 'linear-gradient(145deg,hsl(' + mpHue(name) + ',72%,52%),hsl(' + ((mpHue(name) + 40) % 360) + ',72%,34%))'; }

function mpRenderLabel() {
  const el = document.getElementById('mp-info'); if (!el) return;
  const seated = (MP.players || []).filter(function(p) { return p && p.seat >= 0; }).length;
  el.textContent = seated + '/' + (MP.maxSeats || 6);
}
// important notices (seat taken, clear your bets) aren't replaced by the routine "sat down / left" ones
function mpToast(text, important?) {
  mpLedPush(text, '#fde68a', 'toast');   // short notices scroll along the table's message line
}

// ---- scene geometry (all in "table units"; the camera scales/rotates the whole scene) ----
const MP_SC = 1.08;   // size of the betting arch
const MP_PW = 540 * MP_SC, MP_PH = 340 * MP_SC, MP_RAIL = 84, MP_SW = 3000, MP_SH = 2600;
const MP_RX = 870 * MP_SC, MP_RY = 870 * MP_SC, MP_AX = 1500, MP_AY = 811;   // a true semicircle, centre at the top of the felt, opening upward like an upside-down rainbow
const MP_B = [], MP_ANG = [];
(function() { for (let k = 0; k <= 6; k++) MP_B.push((k - 3) * 30); for (let k = 0; k < 6; k++) MP_ANG.push((k - 2.5) * 30); })();
const MP_ZONES = ['player', 'banker', 'tie', 'naturalTie', 'brokenRainbow', 'miniRainbow', 'playerRainbow', 'bankerRainbow', 'doubleRainbow', 'progressive'];

function mpSeatGeom(i) {
  const a = MP_ANG[i] * Math.PI / 180;
  return { x: MP_AX + MP_RX * Math.sin(a), y: MP_AY + MP_RY * Math.cos(a), a: mpNormalDeg(a) };
}
function mpNormalDeg(a) { return a * 180 / Math.PI; }


// ---- the betting layouts are warped to fill their wedge of the curved strip, like the real table ----
const MP_BW = 340 * MP_SC;   // radial width of the strip the zones fill
const MP_PV = 0.155;          // top part of every seat's strip kept for the Pot O' Gold progressive spot
const MP_PROG_D = 40;         // progressive spot diameter (a chip is 28)
const MP_IN = (MP_PV - 0.5) * MP_BW;   // inner (top) edge of the gold strip; the progressive spot sits on the felt above it
function mpV(v) { return MP_PV + v * (1 - MP_PV); }   // a zone's v (0 = top, 1 = bottom), squeezed below the progressive strip
const MP_PROG_DC = (MP_PV - 0.5) * MP_BW - 38;   // spot centre: on the felt, clear of the gold border
function mpProgPoint(seat) { const r = mpThetaRange(seat); return mpBandPoint((r[0] + r[1]) / 2, MP_PROG_DC); }
const MP_CELLS = {   // [u0, u1, v0, v1]  u: across the seat (0..1), v: inner edge (0) to outer edge (1)
  brokenRainbow: [0, 1 / 3, 0, 0.26], doubleRainbow: [1 / 3, 2 / 3, 0, 0.26], miniRainbow: [2 / 3, 1, 0, 0.26],
  tie: [0, 0.5, 0.26, 0.5], naturalTie: [0.5, 1, 0.26, 0.5],
  banker: [0, 0.75, 0.5, 0.75], bankerRainbow: [0.75, 1, 0.5, 0.75],
  player: [0, 0.75, 0.75, 1], playerRainbow: [0.75, 1, 0.75, 1]
};
// PLAYER / BANKER keep the same absolute width in every seat (3/4 of a centre seat's row); on the wider end seats the extra goes to the rainbow box
const mpUdiv = [];
function mpRowWidth(i, d) { const r = mpThetaRange(i), A = mpBandPoint(r[0], d), B = mpBandPoint(r[1], d); return Math.hypot(A[0] - B[0], A[1] - B[1]); }
function mpUd(i) {
  if (mpUdiv[i] == null) { const d = 0.25 * MP_BW, ref = 0.75 * mpRowWidth(2, d); mpUdiv[i] = Math.min(0.93, ref / mpRowWidth(i, d)); }
  return mpUdiv[i];
}
function mpCells(i) {
  const c: Record<string, number[]> = {}, u = mpUd(i); Object.keys(MP_CELLS).forEach(function(k) { c[k] = MP_CELLS[k].slice(); });
  c.banker[1] = c.player[1] = u; c.bankerRainbow[0] = c.playerRainbow[0] = u;
  Object.keys(c).forEach(function(k) { c[k][2] = mpV(c[k][2]); c[k][3] = mpV(c[k][3]); });
  return c;
}
function mpThetaRange(i) {
  return [MP_B[i], MP_B[i + 1]];
}
function mpRadial(deg) {
  const a = deg * Math.PI / 180;
  return [MP_AX + MP_RX * Math.sin(a), MP_AY + MP_RY * Math.cos(a), Math.sin(a), Math.cos(a)];
}
function mpBandPoint(deg, d) {
  const r = mpRadial(deg);
  return [r[0] + d * r[2], r[1] + d * r[3]];
}
// Polygon (in the seat's own 380x340 frame) of a cell of the warped layout.
function mpCellPoly(seat, c, gap, bw) {
  const g = mpSeatGeom(seat), r = mpThetaRange(seat), a = g.a * Math.PI / 180;
  const ex = [Math.cos(a), -Math.sin(a)], ey = [Math.sin(a), Math.cos(a)];
  const loc = function(P) { const dx = P[0] - g.x, dy = P[1] - g.y; return [dx * ex[0] + dy * ex[1] + MP_PW / 2, dx * ey[0] + dy * ey[1] + MP_PH / 2]; };
  const ov = gap === 0 ? 1.5 : 0;   // laid-out areas run 1.5px under the printed line on every side: no hairline seams where they meet
  const uIn = (gap / 2) / 390, u0 = c[0] + (c[0] > 0 ? uIn : 0) - ov / 390, u1 = c[1] - (c[1] < 1 ? uIn : 0) + ov / 390;
  const dT = (c[2] - 0.5) * bw + (c[2] > 0 ? gap / 2 : 0) - ov, dB = (c[3] - 0.5) * bw - (c[3] < 1 ? gap / 2 : 0) + ov;
  const pts = [], N = Math.max(8, Math.ceil(Math.abs(r[1] - r[0]) * (u1 - u0) / 0.25));   // follow the curve closely, so an area's edge sits on its printed line
  for (let k = 0; k <= N; k++) pts.push(loc(mpBandPoint(r[0] + (r[1] - r[0]) * (u0 + (u1 - u0) * k / N), dT)));
  for (let k = 0; k <= N; k++) pts.push(loc(mpBandPoint(r[0] + (r[1] - r[0]) * (u1 + (u0 - u1) * k / N), dB)));
  return pts;
}
function mpApplyPoly(el, pts, pad, nTop) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  pts.forEach(function(q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
  el.style.position = 'absolute'; el.style.margin = '0'; el.style.flex = 'none';
  el.style.left = (x0 - pad).toFixed(1) + 'px'; el.style.top = (y0 - pad).toFixed(1) + 'px';
  el.style.width = (x1 - x0 + 2 * pad).toFixed(1) + 'px'; el.style.height = (y1 - y0 + 2 * pad).toFixed(1) + 'px';
  if (nTop) {   // keep content clear of the curved top / bottom edges
    let ty = -1e9, by = 1e9;
    pts.forEach(function(q, i) { if (i < nTop) ty = Math.max(ty, q[1]); else by = Math.min(by, q[1]); });
    el.style.paddingTop = Math.max(0, ty - y0 + 3).toFixed(1) + 'px'; el.style.paddingBottom = Math.max(0, y1 - by + 3).toFixed(1) + 'px';
  }
  el._ox = x0 - pad; el._oy = y0 - pad;
  el.style.clipPath = 'polygon(' + pts.map(function(q) { return (q[0] - x0 + pad).toFixed(1) + 'px ' + (q[1] - y0 + pad).toFixed(1) + 'px'; }).join(',') + ')';
}
function mpLayoutFelt(root, seat, attr) {
  // every seat carries its own copy of the felt art: give the ids inside its pictures (filters, gradients) a per-seat
  // suffix, otherwise a copy can point at another seat's hidden filter and vanish (the Broken Rainbow did at seat 1)
  root.querySelectorAll('svg [id]').forEach(function(el) {
    const old = el.getAttribute('id'); if (/__s\d+$/.test(old)) return;
    const nu = old + '__s' + seat + attr.length; el.setAttribute('id', nu);
    root.querySelectorAll('svg *').forEach(function(x) {
      Array.prototype.forEach.call(x.attributes, function(at) {
        if (at.value.indexOf('#' + old) >= 0 && (at.value.indexOf('url(#' + old + ')') >= 0 || at.value === '#' + old)) x.setAttribute(at.name, at.value.split('url(#' + old + ')').join('url(#' + nu + ')').replace(new RegExp('^#' + old + '$'), '#' + nu));
      });
    });
  });
  root.style.position = 'relative'; root.style.display = 'block'; root.style.width = MP_PW + 'px'; root.style.height = MP_PH + 'px';
  root.style.flex = 'none'; root.style.padding = '0'; root.style.border = '0'; root.style.background = 'transparent';
  const CE = mpCells(seat);
  Object.keys(CE).forEach(function(k) {
    const el = root.querySelector('[' + attr + '="' + k + '"]');
    if (el) { const poly = mpCellPoly(seat, CE[k], 0, MP_BW); mpApplyPoly(el, poly, 0, poly.length / 2); }   // each area runs right up to the printed line, like a real layout
  });
  // Broken and Mini Rainbow (the side spots): their artwork sits square to the bottom edge of its own area, not to the seat
  ['brokenRainbow', 'doubleRainbow', 'miniRainbow', 'bankerRainbow', 'playerRainbow'].forEach(function(k) {
    const el = root.querySelector('[' + attr + '="' + k + '"]'); if (!el || !CE[k]) return;
    const poly = mpCellPoly(seat, CE[k], 0, MP_BW), n = poly.length / 2, p0 = poly[poly.length - 1], p1 = poly[n];   // bottom edge, end to end
    let A = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180 / Math.PI; if (A > 90) A -= 180; if (A < -90) A += 180;
    let w = el.querySelector(':scope > .mp-sq');
    if (!w) {
      w = document.createElement('div'); w.className = 'mp-sq';
      Array.prototype.slice.call(el.children).forEach(function(ch) { if (!ch.classList.contains('placed-chip-stack')) w.appendChild(ch); });
      el.insertBefore(w, el.firstChild);
    }
    // the middle of the area (half way across, half way deep), in the area's own pixels
    const g = mpSeatGeom(seat), ga = g.a * Math.PI / 180, rr = mpThetaRange(seat), c = CE[k];
    const M = mpBandPoint(rr[0] + (rr[1] - rr[0]) * (c[0] + c[1]) / 2, ((c[2] + c[3]) / 2 - 0.5) * MP_BW), dx = M[0] - g.x, dy = M[1] - g.y;
    const mx = dx * Math.cos(ga) - dy * Math.sin(ga) + MP_PW / 2 - (el._ox || 0), my = dx * Math.sin(ga) + dy * Math.cos(ga) + MP_PH / 2 - (el._oy || 0);
    const bw = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 0.86, bh = (c[3] - c[2]) * MP_BW * 0.9;
    w.style.setProperty('--sq', A.toFixed(2) + 'deg');
    w.style.setProperty('--sqx', (mx - bw / 2).toFixed(1) + 'px'); w.style.setProperty('--sqy', (my - bh / 2).toFixed(1) + 'px');
    w.style.setProperty('--sqw', bw.toFixed(1) + 'px'); w.style.setProperty('--sqh', bh.toFixed(1) + 'px');
    // Player / Banker Rainbow diamonds: half again as big as before, dead centre, points square to the area
    // the three bonus spots share one pill size and one word size (set by what fits inside the Double Rainbow's rings)
    Array.prototype.forEach.call(w.querySelectorAll('span'), function(sp) {
      if (/bg-black/.test(sp.className)) sp.classList.add('bpill'); else if (/felt-text-outline/.test(sp.className)) sp.classList.add('blbl');
    });
    if (k === 'doubleRainbow') {   // the rings: as big as the spot allows without running under the gold lines
      const depth = (c[3] - c[2]) * MP_BW, ring = depth * 0.86, h = ring * 80 / 72.5;
      w.classList.add('dbl'); w.style.setProperty('--dh', h.toFixed(1) + 'px'); w.style.setProperty('--dw', (h * 1.25).toFixed(1) + 'px');
      // slightly slimmer rings than single-player's, so the words get more room inside without the rings getting smaller
      Array.prototype.forEach.call(w.querySelectorAll('svg circle'), function(ci, j) { ci.setAttribute('r', (35.05 - j * 2.4).toFixed(2)); ci.setAttribute('stroke-width', '2.4'); });
    }
    if (k === 'bankerRainbow' || k === 'playerRainbow') { w.classList.add('dia'); w.style.setProperty('--dia', (bh * 0.92).toFixed(1) + 'px'); }
  });
  ['bankerRainbow', 'playerRainbow'].forEach(function(k) {
    const el = root.querySelector('[' + attr + '="' + k + '"]'); if (!el) return;
    const pill = el.querySelector('span.absolute');
    if (pill) { pill.style.right = '4px'; pill.style.left = 'auto'; pill.style.bottom = 'auto'; pill.style.top = (parseFloat(el.style.paddingTop || 0) + 6).toFixed(1) + 'px'; pill.style.display = 'none'; }
  });
  mpBendLabels(root, seat, attr);
}

// Zone names and payouts follow the curve of the strip instead of sitting on a straight line.
let mpBendId = 0;
const MP_BEND = {
  tie:        { u: [0, 0.5],   v: 0.38,  lines: [['TIE', 22, 900, 0.06, 2], ['PAYS 2 TO 1', 9, 800, 0.1, 14]] },
  naturalTie: { u: [0.5, 1],   v: 0.38,  lines: [['NATURAL TIE', 14, 900, 0.03, -1], ['PAYS 35 TO 1', 9, 800, 0.1, 11]], crown: true },
  banker:     { u: [0, 0.75],   v: 0.625, lines: [['BANKER', 25, 900, 0.07, 3], ['PAYS 1 TO 1', 9, 800, 0.12, 15]] },
  player:     { u: [0, 0.75],   v: 0.875, lines: [['PLAYER', 25, 900, 0.07, 3], ['PAYS 1 TO 1', 9, 800, 0.12, 15]] }
};
Object.keys(MP_BEND).forEach(function(k) { MP_BEND[k].lines.forEach(function(L) { L[1] *= MP_SC; L[4] *= MP_SC; }); });
function mpBendLabels(root, seat, attr) {
  const r = mpThetaRange(seat), g = mpSeatGeom(seat), a = g.a * Math.PI / 180;
  const ex = [Math.cos(a), -Math.sin(a)], ey = [Math.sin(a), Math.cos(a)];
  const loc = function(P) { const dx = P[0] - g.x, dy = P[1] - g.y; return [dx * ex[0] + dy * ex[1] + MP_PW / 2, dx * ey[0] + dy * ey[1] + MP_PH / 2]; };
  Object.keys(MP_BEND).forEach(function(k) {
    const el = root.querySelector('[' + attr + '="' + k + '"]'); if (!el) return;
    const spec = MP_BEND[k];
    if (k === 'banker' || k === 'player') spec.u = [0, mpUd(seat)];
    const old = el.querySelector('.mp-bend'); if (old) old.remove();
    // hide the straight text, keep the crown / chip stack
    Array.prototype.forEach.call(el.children, function(ch) {
      if (ch.tagName === 'SPAN' || (ch.tagName === 'DIV' && !ch.classList.contains('placed-chip-stack') && !ch.classList.contains('mp-bend'))) ch.style.display = 'none';
    });
    if (spec.crown) { const cr = el.querySelector('svg:not(.mp-bend)'); if (cr) cr.style.display = 'none'; }   // no crown icon on the table's Natural Tie
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mp-bend'); svg.setAttribute('width', el.style.width); svg.setAttribute('height', el.style.height);
    const ox = el._ox || 0, oy = el._oy || 0, dMid = (mpV(spec.v) - 0.5) * MP_BW;
    let html = '';
    spec.lines.forEach(function(L, j) {
      const id = 'mpb' + (++mpBendId);
      // the words bend the same way as their area's edges, a little more than the table's true curve so the bend reads at this size
      const dL = dMid + L[4], thA = r[0] + (r[1] - r[0]) * spec.u[0], thB = r[0] + (r[1] - r[0]) * spec.u[1], thM = (thA + thB) / 2;
      const Rt = MP_RX + dL, Rs = Rt * 0.45, half = (thB - thA) / 2 * Rt / Rs;   // same length, tighter radius
      const C = mpBandPoint(thM, dL), P0 = mpBandPoint(thM, dL - 10), nx = (P0[0] - C[0]) / 10, ny = (P0[1] - C[1]) / 10;   // unit step toward the table's centre
      const O = [C[0] + nx * Rs, C[1] + ny * Rs], a0 = Math.atan2(C[1] - O[1], C[0] - O[0]), dirA = (mpBandPoint(thM + 1, dL)[0] - C[0]) * -(C[1] - O[1]) + (mpBandPoint(thM + 1, dL)[1] - C[1]) * (C[0] - O[0]) > 0 ? 1 : -1;
      let d = '';
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24 - 0.5) * 2 * half * Math.PI / 180, an = a0 + dirA * t * (thB > thA ? 1 : -1);
        const q = loc([O[0] + Rs * Math.cos(an), O[1] + Rs * Math.sin(an)]);
        d += (i ? 'L' : 'M') + (q[0] - ox).toFixed(1) + ' ' + (q[1] - oy).toFixed(1);
      }
      const fill = j === 0 ? '#fff' : '#fcd34d';
      html += '<defs><path id="' + id + '" d="' + d + '"/></defs><text font-size="' + L[1] + '" font-weight="' + L[2] + '" letter-spacing="' + (L[3] * L[1]).toFixed(2) + '" stroke-width="' + (j === 0 ? 4 : 2.2) + '" style="fill:' + fill + '" text-anchor="middle"><textPath href="#' + id + '" startOffset="50%">' + L[0] + '</textPath></text>';
    });
    svg.innerHTML = html;
    el.appendChild(svg);
  });
}

// The felt's lines, printed like a real casino layout: flat gold-yellow ink sitting in the cloth (no shine, no glow).
// A faint wider pass under each line softens its edge the way ink bleeds into felt; the cloth shows through a touch.
var mpTubeBuf = null;
function mpTube(pathD, w) {
  if (mpTubeBuf) { mpTubeBuf.push([pathD, w]); return ''; }
  return mpTubeLayers([[pathD, w]]);
}
const MP_INK = '#d9bc62';   // the one gold of the printed lines
function mpInkWidth(w) { return 1.9 + w * 0.28; }   // 4 (inside a seat) -> 3.0, 7 (between seats) -> 3.9, 9 (the rims) -> 4.4
let mpInkN = 0;
function mpInkDefs(id) {
  return '<defs><pattern id="' + id + '" patternUnits="userSpaceOnUse" width="64" height="64"><rect width="64" height="64" fill="' + MP_INK + '"/>' +
    (MP_GRAIN ? '<image href="' + MP_GRAIN + '" width="64" height="64" opacity=".55"/>' : '') + '</pattern></defs>';
}
function mpTubeLayers(items) {
  const pid = 'mp-ink' + (++mpInkN);   // each picture has its own pattern (one hidden elsewhere can't take the gold with it)
  const draw = function(width, opacity) {
    return '<g fill="none" stroke="url(#' + pid + ')" opacity="' + opacity + '" stroke-linecap="butt" stroke-linejoin="round">' +
      items.map(function(it) { return '<path d="' + it[0] + '" stroke-width="' + width(it[1]).toFixed(2) + '"/>'; }).join('') + '</g>';
  };
  // one pass for the bleed, one for the ink, each as a single group so crossings don't double up
  // one solid gold, printed into the felt (same grain as the betting areas): crossings are just the same gold
  return mpInkDefs(pid) + draw(mpInkWidth, 1);
}
function mpArcPath(a0, a1, d) {   // a smooth curve: a point every quarter degree (the long rims used to be 24 straight pieces, which showed as corners)
  const n = Math.max(24, Math.ceil(Math.abs(a1 - a0) / 0.25));
  let out = '';
  for (let i = 0; i <= n; i++) { const q = mpBandPoint(a0 + (a1 - a0) * i / n, d); out += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
  return out;
}
function mpLinePath(deg, d0, d1) {
  const A = mpBandPoint(deg, d0), B = mpBandPoint(deg, d1);
  return 'M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1);
}
// ---- table view: mirror the dealt cards onto the table, in place of the PLAYER / BANKER diamonds ----
let mpOvObs = null, mpOvRaf = 0;
function mpOvCardsInit() {
  if (mpOvObs) return;
  const src = ['player-cards', 'banker-cards', 'player-score-badge', 'banker-score-badge'].map(function(id) { return document.getElementById(id); }).filter(Boolean);
  if (!src.length || typeof MutationObserver === 'undefined') return;
  mpOvObs = new MutationObserver(function() { if (!mpOvRaf) mpOvRaf = requestAnimationFrame(function() { mpOvRaf = 0; mpOvCardsSync(); }); });
  src.forEach(function(e) { mpOvObs.observe(e, { childList: true, subtree: true, attributes: true, characterData: true }); });
}
function mpOvCardsSync() {
  ['player', 'banker'].forEach(function(side) {
    const src = document.getElementById(side + '-cards'), box = document.getElementById('mp-ovc-' + side);
    if (!src || !box) return;
    const n = src.querySelectorAll<HTMLElement>('.playing-card').length, old = box.firstChild ? (box.firstChild as HTMLElement).children.length : 0;
    const row = document.createElement('div'); row.className = src.className;
    row.innerHTML = n ? src.innerHTML : '';
    if (n > old && row.lastElementChild) row.lastElementChild.classList.add('mp-ovnew');
    box.innerHTML = ''; if (n) box.appendChild(row);
    const pbi = box.parentNode as HTMLElement; pbi.classList.toggle('hascards', n > 0);
    const dec = pbi.parentNode as HTMLElement; if (dec) dec.classList.toggle('cards', !!dec.querySelector<HTMLElement>('.pbi.hascards'));
    const sb = document.getElementById(side + '-score-badge'), osc = pbi.querySelector<HTMLElement>('.osc');
    if (osc) osc.textContent = n && sb ? sb.textContent : '0';   // the score pill always shows (0 before the deal)
  });
}
// ---- SIT HERE / the player's name, on the felt just outside the strip, between the seat's two gold lines ----
const MP_LBL_D = MP_BW / 2 + 4.5 + 125;   // distance out from the middle of the strip to the text's baseline
function mpSeatLabelSvg() {
  let defs = '', body = '';
  for (let i = 0; i < MP_ANG.length; i++) {
    const r = mpThetaRange(i), m = 2.5;   // keep clear of the gold lines
    let d = ''; for (let k = 0; k <= 24; k++) { const q = mpBandPoint(r[0] + m + (r[1] - r[0] - 2 * m) * k / 24, MP_LBL_D); d += (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    defs += '<path id="mpsl-p' + i + '" d="' + d + '"/>';
    body += '<text id="mpsl-t' + i + '" class="sit" text-anchor="middle"><textPath href="#mpsl-p' + i + '" startOffset="50%">' + ((i === 2 || i === 3) ? '' : 'SIT HERE') + '</textPath></text>';
  }
  return '<svg class="mp-slbl" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '"><defs>' + defs + '</defs>' + body + '</svg>';
}
function mpSeatLabel(i, p, mine) {
  const t = document.getElementById('mpsl-t' + i); if (!t) return;
  const tp = t.firstChild, txt = p ? (p.name || 'Player') : ((i === 2 || i === 3) ? '' : 'SIT HERE'), cls = p ? ('unm' + (mine ? ' me' : '')) : 'sit';   // seats 3 & 4 sit on the felt's script: no SIT HERE there
  if (tp.textContent === txt && t.getAttribute('class') === cls) return;
  tp.textContent = txt; t.setAttribute('class', cls);
  mpSeatLabelFit(i);
}
// Long names shrink to fit between the seat's gold lines. Measured at full size; if the browser can't measure yet
// (fonts still loading, table hidden) it estimates from the letter count, and it is re-fitted whenever the table is shown.
function mpSeatLabelFit(i) {
  const t = document.getElementById('mpsl-t' + i), path = document.getElementById('mpsl-p' + i); if (!t || !path) return;
  t.style.fontSize = '';
  if (!/\bunm\b/.test(t.getAttribute('class') || '')) return;
  const FS = 76, txt = t.textContent || '';
  let room = 0, w = 0;
  try { room = path.getTotalLength() * 0.9; } catch (e) {}
  // measure on a plain straight copy: text on a path only reports the part that fits (Safari), which hides the overflow
  try {
    const svg = t.ownerSVGElement, m = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    m.setAttribute('class', t.getAttribute('class')); m.setAttribute('visibility', 'hidden'); m.textContent = txt;
    svg.appendChild(m); w = m.getComputedTextLength(); svg.removeChild(m);
  } catch (e) {}
  if (!(w > 0)) w = txt.length * FS * 0.66 + txt.length * 2;   // can't measure yet: estimate (wide bold capitals + letter spacing)
  if (room > 0 && w > room) t.style.fontSize = Math.max(30, FS * room / w).toFixed(1) + 'px';
}
function mpSeatLabelsFit() { for (let i = 0; i < 6; i++) mpSeatLabelFit(i); }
try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function() { mpSeatLabelsFit(); }); } catch (e) {}
// how far out from the middle of the strip the gold line at boundary i runs (halfway to the rail)
function mpExtOuter(i) {
  const m = MP_B[i];
  let outer = MP_BW / 2 + 4.5;
  const P = mpBandPoint(m, outer), P2 = mpBandPoint(m, outer + 50), dl = Math.hypot(P2[0] - P[0], P2[1] - P[1]), dx = (P2[0] - P[0]) / dl, dy = (P2[1] - P[1]) / dl;
  const R = { cx: 1500, cy: 761, rx: 1581, ry: 1581 }, ox = P[0] - R.cx, oy = P[1] - R.cy;
  const A = (dx / R.rx) * (dx / R.rx) + (dy / R.ry) * (dy / R.ry), B = 2 * (ox * dx / (R.rx * R.rx) + oy * dy / (R.ry * R.ry)), C = (ox / R.rx) * (ox / R.rx) + (oy / R.ry) * (oy / R.ry) - 1;
  const disc = B * B - 4 * A * C;
  if (disc > 0) { const t = (-B + Math.sqrt(disc)) / (2 * A); if (t > 0) outer += t / 2; }
  return outer;
}
// Tap targets for choosing a seat: the whole wedge of felt outside the strip, between the seat's two gold lines (where SIT HERE is)
function mpWedgeSvg() {
  let body = '';
  const d0 = MP_BW / 2 - 2, N = 24;
  for (let i = 0; i < MP_ANG.length; i++) {
    const r = mpThetaRange(i), o0 = mpExtOuter(i), o1 = mpExtOuter(i + 1), pts = [];
    for (let k = 0; k <= N; k++) pts.push(mpBandPoint(r[0] + (r[1] - r[0]) * k / N, d0));
    for (let k = N; k >= 0; k--) pts.push(mpBandPoint(r[0] + (r[1] - r[0]) * k / N, o0 + (o1 - o0) * k / N));
    body += '<polygon id="mpw' + i + '" class="mp-wedge open" data-seat="' + i + '" fill="transparent" points="' + pts.map(function(q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>';
  }
  return '<svg class="mp-wedges" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '">' + body + '</svg>';
}
function mpDividerSvg() {
  const n = MP_ANG.length, a0 = MP_B[0], a1 = MP_B[n], hb = MP_BW / 2, hi = -MP_IN;
  let out = '';
  mpTubeBuf = []; const extBuf = [];
  // lines between the betting spots inside every seat
  for (let i = 0; i < n; i++) {
    const r = mpThetaRange(i), at = function(u) { return r[0] + (r[1] - r[0]) * u; };
    [0.26, 0.5, 0.75].forEach(function(v) { out += mpTube(mpArcPath(r[0], r[1], (mpV(v) - 0.5) * MP_BW), 4); });
    [[1 / 3, 0, 0.26], [2 / 3, 0, 0.26], [0.5, 0.26, 0.5], [mpUd(i), 0.5, 0.75], [mpUd(i), 0.75, 1]].forEach(function(c) { out += mpTube(mpLinePath(at(c[0]), (mpV(c[1]) - 0.5) * MP_BW, (mpV(c[2]) - 0.5) * MP_BW), 4); });
  }
  // outer rim of the strip
  out += mpTube(mpArcPath(a0, a1, -hi), 9) + mpTube(mpArcPath(a0, a1, hb), 9);   // right on the zones' edges: no gap between a zone and its line
  // the line between seats, and the two ends
  for (let i = 0; i <= n; i++) {
    const m = MP_B[i];
    const outer = mpExtOuter(i);
    out += mpTube(mpLinePath(m, -hi, hb), (i === 0 || i === n) ? 9 : 7);
    extBuf.push([mpLinePath(m, hb, outer), 7]);
  }
  { const y0 = 761, y1 = mpBandPoint(0, -hi)[1], L = (y1 - y0) / 3;   // a third of the way between BACCARAT and the betting area
    extBuf.push(['M1505 ' + (y0 + L).toFixed(1) + 'L1505 ' + (y0 + 2 * L).toFixed(1), 7]); }
  out = mpTubeLayers(mpTubeBuf); mpTubeBuf = null;
  const wrap = function(cls, body) { return '<svg class="' + cls + '" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '">' + body + '</svg>'; };
  return wrap('mp-band mp-div', out) + wrap('mp-band mp-div mp-ext', mpTubeLayers(extBuf));
}

// One continuous curved strip behind all six layouts (like the real table), with a divider between seats.
function mpBandSvg() {
  const a0 = MP_B[0], a1 = MP_B[MP_ANG.length];
  const pt = function(deg) { return mpBandPoint(deg, (MP_IN + MP_BW / 2) / 2); };   // centre line of the gold strip
  let d = '';
  for (let i = 0; i <= 360; i++) { const q = pt(a0 + (a1 - a0) * i / 360); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
  const divs = '';
  return '<svg class="mp-band" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '">' +
    '<path d="' + d + '" fill="none" stroke="#b9860b" stroke-width="' + (MP_BW / 2 - MP_IN).toFixed(1) + '"/>' + divs + '</svg>';
}

function mpStackHtml(amount) { return rbStackHtml(rbChipsOf(amount)); }   // another player's bet: only its total is known

// A copy of the betting felt with its ids stripped, used to draw the other five seats.
function mpMakeGhostTemplate() {
  const tpl = document.getElementById('real-felt').cloneNode(true) as HTMLElement;
  tpl.removeAttribute('id'); tpl.removeAttribute('style'); tpl.classList.remove('felt-parked');
  tpl.classList.add('mp-ghost');
  tpl.querySelectorAll<HTMLElement>('[id]').forEach(function(el) {
    const id = el.id;
    if (id.indexOf('bet-') === 0) { el.setAttribute('data-zone', id.slice(4)); el.removeAttribute('id'); }
    else if (id.indexOf('chip-stack-') === 0) { el.setAttribute('data-stack', id.slice(11)); el.removeAttribute('id'); el.innerHTML = ''; }
  });
  tpl.querySelectorAll<HTMLElement>('[data-bet]').forEach(function(el) { el.removeAttribute('data-bet'); });
  return tpl;
}

function mpVd(d) { return (mpV(d / MP_BW + 0.5) - 0.5) * MP_BW; }   // an offset across the strip, moved like the zones
function mpHitSvg(seat) {   // seat number, bet total and SIT HERE, centred on the seat and bent along the strip
  const r = mpThetaRange(seat), g = mpSeatGeom(seat), a = g.a * Math.PI / 180;
  const ex = [Math.cos(a), -Math.sin(a)], ey = [Math.sin(a), Math.cos(a)];
  const loc = function(P) { const dx = P[0] - g.x, dy = P[1] - g.y; return [dx * ex[0] + dy * ex[1] + MP_PW / 2 + 70, dx * ey[0] + dy * ey[1] + MP_PH / 2 + 10]; };
  const path = function(d) { let o = ''; for (let k = 0; k <= 16; k++) { const q = loc(mpBandPoint(r[0] + (r[1] - r[0]) * (0.08 + 0.84 * k / 16), d)); o += (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } return o; };
  const id = 'mph' + seat;
  return '<svg class="hsvg" width="' + (MP_PW + 140) + '" height="' + (MP_PH + 20) + '" viewBox="0 0 ' + (MP_PW + 140) + ' ' + (MP_PH + 20) + '"><defs>' +
    '<path id="' + id + 't" d="' + path(mpVd(-112 * MP_SC)) + '"/><path id="' + id + 'n" d="' + path(mpVd(22 * MP_SC)) + '"/><path id="' + id + 's" d="' + path(mpVd(92 * MP_SC)) + '"/></defs>' +
    '<text class="htot" text-anchor="middle"><textPath class="tot" href="#' + id + 't" startOffset="50%"></textPath></text>' +
    '<text class="hnum" text-anchor="middle"><textPath href="#' + id + 'n" startOffset="50%">' + (seat + 1) + '</textPath></text>' +
    '<text class="hsit" text-anchor="middle"><textPath href="#' + id + 's" startOffset="50%">SIT HERE</textPath></text></svg>';
}
var MP_PLATE = '/assets/felt-burgundy.webp';
var MP_PLATE_RAINBOW = '/assets/felt-rainbow.webp';
var MP_PLATE_BLACK = '/assets/felt-black.webp';
var MP_PLATE_RAINBOWBLACK = '/assets/felt-rainbowblack.webp';
const MP_SCRIPT_GOLD = '/assets/felt-script-gold.webp';
function mpDecorHtml() {
  const lc = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#a855f7'];
  const bands = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
  let sp = '<defs><linearGradient id="mpspL" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="mpspR" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  let lines = '';
  const lens = [430, 360, 400, 330, 380, 300, 350, 280];
  for (let i = 0; i < 8; i++) {
    const y = 690 + i * 19, c = bands[Math.min(5, Math.floor(i * 6 / 8))];
    sp += '<linearGradient id="mpsl' + i + '" x1="1" x2="0"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient><linearGradient id="mpsr' + i + '" x1="0" x2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient>';
    lines += '<rect x="' + (990 - lens[i]) + '" y="' + y + '" width="' + lens[i] + '" height="8" rx="4" fill="url(#mpsl' + i + ')"/><rect x="2010" y="' + y + '" width="' + lens[i] + '" height="8" rx="4" fill="url(#mpsr' + i + ')"/>';
  }
  sp += '</defs>';
  // gold seat numbers outside the strip, like the real table
  let nums = '';
  for (let i = 0; i < MP_ANG.length; i++) {
    const r = mpThetaRange(i), g = mpSeatGeom(i), q = mpBandPoint((r[0] + r[1]) / 2, MP_BW / 2 + 70);
    nums += '<text transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ') rotate(' + (-g.a).toFixed(1) + ')" text-anchor="middle" dominant-baseline="middle" font-family="Cinzel,serif" font-weight="900" font-size="104" fill="#d9ab43" stroke="rgba(0,0,0,.45)" stroke-width="6" paint-order="stroke">' + (i + 1) + '</text>';
  }
  const svg = '';
  return svg;
}
// Depth where the table meets the room: the felt darkens where the dealer's shoe, discard rack and tray sit on it (soft
// contact shadows), and the table's back edge gets a rounded lip so it reads as an edge, not a cut-out (scene units)
function mpContactSvg() {
  const T = MP_3D, x0 = T.PX - T.R, x1 = T.PX + T.R;
  const blob = function(cx, cy, rx, ry, a) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#mpao-b)" opacity="' + a + '"/>'; };
  return '<svg class="mp-ao" width="' + MP_SW + '" height="' + MP_SH + '" viewBox="0 0 ' + MP_SW + ' ' + MP_SH + '" overflow="visible" aria-hidden="true"><defs>' +
    '<radialGradient id="mpao-b"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset=".55" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="mpao-e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".95"/><stop offset=".3" stop-color="#3a2c20" stop-opacity=".9"/><stop offset=".55" stop-color="#8a6a44" stop-opacity=".55"/><stop offset=".7" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="mpao-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>' +
    // the felt in the shade of the dealer's side: a little darker toward the back edge
    '<rect x="' + x0 + '" y="' + T.TOP + '" width="' + (x1 - x0) + '" height="260" fill="url(#mpao-t)" opacity=".55"/>' +
    // under the shoe, the discard rack and the tray
    blob(2440, 650, 250, 120, .85) + blob(2400, 470, 190, 190, .45) +
    blob(560, 590, 190, 95, .85) + blob(560, 430, 150, 170, .4) +
    blob(1519, 590, 470, 40, .6) +
    '<g class="mp-cups">' + mpCupsSvg() + '</g></svg>';
}
// The padded leather rail along the dealer's side. The felt is the scene's flat plane, so the rail's upright face and its
// rounded top are laid out behind the back edge at the depth they appear at from the table-view camera.
// The padded rail runs on round the back, as on a real table (the 3D table draws it in table view; this flat strip is
// for seat view and phones without WebGL), with its shadow on the felt along the back edge.
const MP_FELT_BACK = 320;   // the felt picture's own back edge (it's cut off cleanly here)
function mpBackRailSvg(x0, x1) {
  const d = 165;
  return '<div class="mp-brail" style="left:' + x0 + 'px;top:' + (MP_FELT_BACK - d) + 'px;width:' + (x1 - x0) + 'px;height:' + d + 'px"></div>' +
    '<div class="mp-ledge-sh" style="left:' + (x0 + 120) + 'px;top:' + MP_FELT_BACK + 'px;width:' + (x1 - x0 - 240) + 'px"></div>';
}
// Six brass cup holders set into the players' rail, one at each seat (to the player's right)
function mpCupPts() {   // where the six cup holders sit (table units)
  const T = MP_3D, rc = 1688, out = [];
  for (let i = 0; i < MP_ANG.length && i < 6; i++) { const a = (MP_ANG[i] - 9) * Math.PI / 180; out.push([T.PX + rc * Math.sin(a), T.CY + rc * Math.cos(a)]); }
  return out;
}
// The felt picture with its painted rail cut away (table view with the 3D table, which draws a real padded rail):
// just the felt, out to the rail's inner edge, and straight across the back
const MP_RAIL_IN = 1600;
function mpFeltClip() {
  const T = MP_3D, r = MP_RAIL_IN, o = 300, pts = [];   // (the picture sits 300px left of the scene's origin)
  pts.push([T.PX - r, MP_FELT_BACK]);
  for (let i = 0; i <= 90; i++) { const t = Math.PI - i * Math.PI / 90; pts.push([T.PX + r * Math.cos(t), T.CY + r * Math.sin(t)]); }
  pts.push([T.PX + r, MP_FELT_BACK]);
  return 'polygon(' + pts.map(function(q) { return (q[0] + o).toFixed(1) + 'px ' + q[1].toFixed(1) + 'px'; }).join(',') + ')';
}
function mpCupsSvg() {
  const T = MP_3D, rc = 1688, r = 54;
  let o = '<defs><radialGradient id="mpcup-b" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff4c8"/><stop offset=".35" stop-color="#e0b65a"/><stop offset=".75" stop-color="#9a6e22"/><stop offset="1" stop-color="#5a3f10"/></radialGradient>' +
    '<linearGradient id="mpcup-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79a45"/><stop offset=".45" stop-color="#6b4a18"/><stop offset="1" stop-color="#1a1005"/></linearGradient></defs>';
  for (let i = 0; i < MP_ANG.length && i < 6; i++) {
    const a = (MP_ANG[i] - 9) * Math.PI / 180, x = T.PX + rc * Math.sin(a), y = T.CY + rc * Math.cos(a);
    o += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' +
      '<ellipse cx="6" cy="10" rx="' + (r + 8) + '" ry="' + (r + 8) + '" fill="#000" opacity=".45"/>' +                 // shadow on the leather
      '<circle r="' + r + '" fill="url(#mpcup-b)"/>' +                                                                      // brass rim
      '<circle r="' + (r - 12) + '" fill="url(#mpcup-w)"/>' +                                                             // inside wall, lit at the far side
      '<circle cy="7" r="' + (r - 16) + '" fill="#0b0703"/>' +                                                             // the bottom, deep in shadow
      '<path d="M' + (-(r - 5)) + ' -6 A' + (r - 5) + ' ' + (r - 5) + ' 0 0 1 ' + (r - 5) + ' -6" fill="none" stroke="#fff6d8" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></g>';   // shine on the rim
  }
  return o;
}
function mpBuildScene() {
  const scene = document.getElementById('mp-scene');
  scene.innerHTML = '';
  scene.style.width = MP_SW + 'px'; scene.style.height = MP_SH + 'px';
  const letters = 'RAINBOW'.split('');
  const lc = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#a855f7'];
  scene.insertAdjacentHTML('beforeend',
    '<img class="mp-plate" alt="" style="--rclip:' + mpFeltClip() + '" src="'+mpThemePlate()+'">' + mpLedRingSvg() + mpFeltGrainSvg() + mpPotsSvg() + mpSvFeltSvg() +
    mpContactSvg() + '<div class="mp-pbdec">' + mpPayCardSvg() + mpBackRailSvg(MP_3D.PX - MP_3D.R, MP_3D.PX + MP_3D.R) + mpTrayChipsSvg() + mpShoeSvg() + mpDiscardSvg() + mpDeckFlySvg() + mpOvArchSvg() + '<div class="pbi" style="left:' + (1500 - 310 * MP_OV_S) + 'px;top:' + MP_OV_TOP + 'px"><div class="d">' + mpEmblem('player') + '</div><div class="ovc" id="mp-ovc-player"></div><div class="n">PLAYER<span class="osc"></span></div></div>' +
    '<div class="pbi b" style="left:' + (1500 + 310 * MP_OV_S) + 'px;top:' + MP_OV_TOP + 'px"><div class="d">' + mpEmblem('banker') + '</div><div class="ovc" id="mp-ovc-banker"></div><div class="n">BANKER<span class="osc"></span></div></div></div>' +
    mpBandSvg() +
    mpDecorHtml() +
    '<div class="mp-center">' +
      '<div class="mp-hand" id="mp-c-player"><div class="lbl">PLAYER<span class="sc" style="display:none"></span></div><div class="cards"></div></div>' +
      '<div class="mp-sep"></div>' +
      '<div class="mp-hand" id="mp-c-banker"><div class="lbl">BANKER<span class="sc" style="display:none"></span></div><div class="cards"></div></div>' +
    '</div>');
  const tpl = mpMakeGhostTemplate();
  const slots = [];
  for (let i = 0; i < MP_ANG.length; i++) {
    const g = mpSeatGeom(i);
    const el = document.createElement('div');
    el.className = 'mp-slot open';
    el.style.left = (g.x - MP_PW / 2) + 'px'; el.style.top = (g.y - MP_PH / 2) + 'px';
    el.style.transform = 'rotate(' + (-g.a) + 'deg)';
    const host = document.createElement('div'); host.className = 'mp-host';
    const ghost = tpl.cloneNode(true) as HTMLElement; host.appendChild(ghost);
    const rail = document.createElement('div'); rail.className = 'mp-rail';
    const hit = document.createElement('div'); hit.className = 'mp-hit'; hit.setAttribute('data-seat', String(i));
    hit.innerHTML = mpHitSvg(i);
    { const gp = mpCellPoly(i, [0, 1, MP_PV, 1], 0, MP_BW).map(function(q) { return (q[0] + 70).toFixed(1) + ',' + (q[1] + 10).toFixed(1); }).join(' ');
      const W = MP_PW + 140, H = MP_PH + 20;
      el.insertAdjacentHTML('beforeend', '<svg class="mp-glow" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
        '<defs><filter id="mpgf' + i + '" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5.5"/></filter></defs>' +
        '<polygon points="' + gp + '" stroke-width="14" stroke-opacity=".5" filter="url(#mpgf' + i + ')"/></svg>'); }   // a soft glow only: the printed rim stays the line
    el.appendChild(host); el.appendChild(rail); el.appendChild(hit);
    scene.appendChild(el);
    mpLayoutFelt(ghost, i, 'data-zone');
    const hp = mpCellPoly(i, [0, 1, MP_PV, 1], 0, MP_BW + 14).map(function(q) { return [q[0] + 70, q[1] + 10]; });
    hit.style.inset = 'auto'; hit.style.left = '-70px'; hit.style.top = '-10px'; hit.style.width = (MP_PW + 140) + 'px'; hit.style.height = (MP_PH + 20) + 'px';
    hit.style.clipPath = 'polygon(' + hp.map(function(q) { return q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px'; }).join(',') + ')';
    const stacks: Record<string, any> = {}, zones: Record<string, any> = {};
    MP_ZONES.forEach(function(k) {
      stacks[k] = ghost.querySelector<HTMLElement>('[data-stack="' + k + '"]');
      zones[k] = ghost.querySelector<HTMLElement>('[data-zone="' + k + '"]');
    });
    { // Pot O' Gold progressive spot, top centre of the seat
      const pg = document.createElement('span'); pg.className = 'mp-prog'; pg.setAttribute('data-zone', 'progressive');
      pg.innerHTML = '<i class="pl">$1</i><span class="st" data-stack="progressive"></span>';
      host.insertAdjacentHTML('beforeend', mpPotDecorSvg(i));
      mpProgPlace(pg, i); host.appendChild(pg);
      zones.progressive = pg; stacks.progressive = pg.querySelector<HTMLElement>('.st');
    }
    slots.push({ el: el, host: host, ghost: ghost, rail: rail, hit: hit, stacks: stacks, zones: zones, avatar: null });
  }
  scene.insertAdjacentHTML('beforeend', mpDividerSvg());
  scene.insertAdjacentHTML('beforeend', mpSeatLabelSvg());
  mpDeckDraw(MP.deckQ || 0);   // the shoe / rack as they stand now (no animation on a rebuild)
  mpTrayInit(); mpTrayDraw();
  scene.insertAdjacentHTML('beforeend', mpWedgeSvg());
  mpOvCardsInit(); mpOvCardsSync();
  scene.insertAdjacentHTML('beforeend', mpLedSvg());
  return slots;
}

// ---- camera: overview of the whole table, or zoomed to a seat with its neighbours peeking in ----
const MP_ROAD_H = 42;   // bead road (with the shoe badge), on the felt at the top of the table
function mpBarH() { const b = document.getElementById('mp-ctrlbar'); return b ? b.offsetHeight : 0; }
function mpCamera(animate) {
  if (document.body.classList.contains('sp-table')) { spCamera(); return; }
  const st = document.getElementById('mp-stage');
  const scene = document.getElementById('mp-scene');
  const W = st.clientWidth, H = st.clientHeight;
  if (!W || !H) return;
  const seated = MP.seat >= 0 && MP.view === 'seat';
  let t, stripTop, tilt;
  if (seated) {
    const g = mpSeatGeom(MP.seat);
    let k = MP.zoom === 'close' ? (W - 6) / MP_PW : 1.67 * W / (MP_PW * 1.5);   // 'near': your strip big, a little of each neighbour in view
    const handsTop = MP_ROAD_H + mpSeatTitleRoom(W);   // road on the felt, then the RAINBOW BACCARAT arch, then the diamonds
    document.getElementById('mp-hands').style.top = handsTop + 'px';
    let cluster = 170;   // diamond + PLAYER / BANKER name + score pill, stacked (measured when on screen)
    { const em = document.querySelector<HTMLElement>('#mph-player .emb'), wt = document.querySelector<HTMLElement>('#mph-player .wt'), sc = document.querySelector<HTMLElement>('#mph-player .sc');
      if (em && wt && sc && em.offsetHeight && wt.offsetHeight) cluster = em.offsetHeight * 0.875 + 6 + wt.offsetHeight + 6 + (sc.offsetHeight || 24); }
    const top = handsTop + cluster + MP_PILL_GAP;
    const kMin = 0.5 * 1.45 * W / (MP_PW * 1.5);   // zoomed-in / short screens: the top block can leave no room, which made k zero or negative (table flipped upside down)
    // the strip's bottom edge comes down to the middle of the chip row (the row floats over the felt)
    const Hs = H - mpBarH() * 0.5 + 6;
    k = Math.max(kMin, Math.min(k, (Hs - 12 - top) / (MP_PH + 24)));   // keep a strip at the top for the timer and camera buttons
    const ty = Hs - 6 - (MP_PH / 2 + 12) * k;
    stripTop = ty - (MP_BW / 2 + 9) * k;
    t = 'translate(' + (W / 2) + 'px,' + ty + 'px) scale(' + k + ') rotate(' + g.a + 'deg) translate(' + (-g.x) + 'px,' + (-g.y) + 'px)';
    tilt = 'translate(0px,0px) perspective(' + (MP_3D.P * 0.12).toFixed(1) + 'px) rotateX(0deg)';
    MP.cam = { seated: true, W: W, H: H, k: k, a: g.a, gx: g.x, gy: g.y, tx: W / 2, ty: ty };
  } else {
    const top = true ? MP_ROAD_H + 2 : 66 + 164 + 4, avail = H - top - mpBarH();
    const k = Math.max(0.25 * W / 3150, Math.min(W / 3150, avail / MP_SH));   // never zero or negative on a very short screen
    let kk = k, oy = top + (avail - MP_SH * kk) / 2 * 0.4;   // table sits closer to the timer row
    if (false) {   // the cards and PLAYER / BANKER names sit above the arch, never over it
      const hd = document.getElementById('mp-hands'), sr = st.getBoundingClientRect();
      hd.style.setProperty('--lbl-shift', '0px'); mpFitHands();
      let lb = 0; hd.querySelectorAll<HTMLElement>('.mph .l').forEach(function(e) { lb = Math.max(lb, e.getBoundingClientRect().bottom - sr.top); });
      const need = lb + 12, archTop = MP_AY - 14, archBot = 2540;
      kk = Math.min(kk, (H - 4 - need) / (archBot - archTop));
      oy = Math.max(oy, need - archTop * kk);
      oy = Math.min(oy, H - 4 - archBot * kk);
    }
    // a real table seen from the front: fit the whole thing (felt, rail, pedestal and feet) between the road and the chips
    const T = MP_3D, unit = { A: T.A, k: 1, tx: 0, ty: 0 };
    let x0 = Infinity, x1 = -Infinity, y0b = Infinity, y1 = -Infinity;
    const grow = function(q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0b = Math.min(y0b, q[1]); y1 = Math.max(y1, q[1]); };
    mp3dRim(0).forEach(function(q) { grow(mp3dPt(q[0], q[1], 0, unit)); grow(mp3dPt(q[0], q[1], -(T.SIDE + T.BAND), unit)); });
    const yc = (T.TOP + T.CY + T.R) / 2;
    [-1, 1].forEach(function(sx) { [-1, 1].forEach(function(sy) { grow(mp3dPt(T.PX + sx * 820, yc + sy * 520, -T.FLOOR, unit)); }); });
    const kw = 1.36 * (W - 4) / (x1 - x0), kh = Math.max(20, avail - 6) / (y1 - y0b);   // a little closer: the rail's far ends may run just off the sides
    kk = Math.max(0.2 * W / 3150, Math.min(kw, kh));
    const tx = W / 2 - kk * (x0 + x1) / 2, ty = top + (avail - kk * (y1 - y0b)) * 0.7 - kk * y0b;   // sits low, leaving the room and the dealer in view above it
    stripTop = mp3dPt(MP_AX, MP_AY + MP_RY - MP_BW / 2, 0, { A: T.A, k: kk, tx: tx, ty: ty })[1];
    // same camera as translate(tx,ty) scale(kk) perspective(P) rotateX(A) translate(-PX,-PY), split in two: the 2D shrink on
    // the table, the 3D tilt (perspective scaled down to match) on its small wrapper
    t = 'scale(' + kk + ') translate(' + (-T.PX) + 'px,' + (-T.PY) + 'px)';
    tilt = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) perspective(' + (T.P * kk).toFixed(1) + 'px) rotateX(' + T.A + 'deg)';
    MP.cam = { seated: false, W: W, H: H, k: kk, A: T.A, tx: tx, ty: ty };
    requestAnimationFrame(mpSeatLabelsFit);
    MP.ovLbl = MP.seat >= 0;
  }
  st.classList.toggle('ov', !seated);
  st.classList.toggle('sv', seated);
  st.classList.toggle('noseat', MP.seat < 0);
  // (classes first: the cards overlay is display:none in table view and can't be measured while hidden)
  { const pl = scene.querySelector<HTMLElement>('.mp-plate'); if (pl) pl.style.visibility = 'visible'; }   // the felt artwork shows in seat view too
  document.getElementById('mp-hands').style.setProperty('--lbl-shift', (!seated && MP.seat >= 0) ? '0px' : '-6px');
  document.getElementById('mp-hands').style.setProperty('--pill-shift', '0px'); document.getElementById('mp-hands').style.setProperty('--wt-shift', '0px');
  mpFitHands();
  if (seated) mpPlaceCluster(stripTop);
  { const mk = /scale\(([\d.]+)\)/.exec(t); if (mk) mpLedLift(parseFloat(mk[1])); }
  mpRbarLayout();
  mp3dDraw();
  const fxw = document.getElementById('mp-fxwrap');
  // Zooming in to a seat: let the GPU stretch the table picture it already has (drawn at the small, table-view size)
  // instead of redrawing the whole table every frame of the zoom; once the zoom ends it is redrawn sharp, once.
  // (Only on the way in: holding a layer at seat-view size would cost a phone too much memory.)
  // In table view the scene is kept as its own small GPU layer (table-view size: a few MB), ready for the zoom.
  const wc = function(v) { [scene, fxw].forEach(function(el) { if (el) el.style.willChange = v; }); };
  const zoomIn = animate && seated && !MP.camWasSeated; MP.camWasSeated = seated;
  clearTimeout(MP.wcT);
  if (zoomIn) MP.wcT = setTimeout(function() { wc(''); }, 1000);        // keep the small layer through the zoom, then redraw sharp
  else if (seated) wc('');
  else MP.wcT = setTimeout(function() { wc('transform'); }, animate ? 1000 : 0);   // back in table view: layer again once settled
  [scene, fxw].forEach(function(el) {
    if (!el) return;
    if (!animate) el.style.transition = 'none';
    el.style.transform = t;
    if (!animate) { void el.offsetWidth; el.style.transition = ''; }
  });
  // the tilt wrappers: tilted in table view; flat in seat view, and once there, no transform at all (no extra GPU layer)
  clearTimeout(MP.tiltT);
  document.querySelectorAll<HTMLElement>('.mp-tilt').forEach(function(el) {
    if (!animate) el.style.transition = 'none';
    el.style.transform = tilt;
    if (!animate) { void el.offsetWidth; el.style.transition = ''; }
  });
  if (seated) MP.tiltT = setTimeout(function() {
    document.querySelectorAll<HTMLElement>('.mp-tilt').forEach(function(el) { el.style.transition = 'none'; el.style.transform = 'none'; void el.offsetWidth; el.style.transition = ''; });
  }, animate ? 950 : 0);
  mpSyncCam();
}

function mpSyncCam() {
  const seated = MP.seat >= 0;
  const v = document.getElementById('mp-btn-view');
  v.disabled = !seated;
  v.innerHTML = (MP.view === 'seat' && seated) ? '🔭<span class="tx"> TABLE</span>' : '🎯<span class="tx"> SEAT</span>';
  const hint = document.getElementById('mp-hint');
  hint.style.display = (MP.connected && !seated) ? 'block' : 'none';
  hint.textContent = '👆 TAP AN OPEN SEAT';
}

// Your own betting felt lives in your seat; everywhere else it is parked out of sight.
// ---- Pot O' Gold felt decoration around a seat's progressive spot: the spot is the pot's mouth (the "O"),
// with the iron pot's rim showing around it, gold coins heaped above, "POT" and "GOLD" either side,
// and a rainbow landing in the pot. Drawn in the seat's own frame, 85% opaque. ----
// Seat view only: plain felt from the outer gold line of the strip outward (over the rail's neon and the grey band),
// so the felt runs on down under the chips and buttons. Table view keeps the full artwork.
const MP_FELT = '#431b29';   // Burgundy Luxe felt
// The same woven grain as the betting areas, over the whole felt (inside the rail)
function mpFeltGrainSvg() {
  if (!MP_GRAIN) return '';
  const R = 1478, X = MP_AX, Y = MP_AY;
  return '<svg class="mp-grain" width="' + MP_SW + '" height="' + MP_SH + '" aria-hidden="true"><defs><pattern id="mp-grainpat" patternUnits="userSpaceOnUse" width="64" height="64">' +
    '<image href="' + MP_GRAIN + '" width="64" height="64"/></pattern></defs>' +
    '<path d="M' + (X - R) + ' 395H' + (X + R) + 'V' + Y + 'A' + R + ' ' + R + ' 0 0 1 ' + (X - R) + ' ' + Y + 'Z" fill="url(#mp-grainpat)"/></svg>';
}
function mpSvFeltSvg() {
  // kept inside the scene's own box (an oversized painted area makes iPhone Safari run out of memory and reload)
  const ri = MP_RX + MP_BW / 2 - 1, ro = Math.min(MP_RX + MP_BW / 2 + 420, MP_SH - MP_AY - 2, MP_AX - 2), X = MP_AX, Y = MP_AY;
  const d = 'M' + (X + ro) + ' ' + Y + 'A' + ro + ' ' + ro + ' 0 0 1 ' + (X - ro) + ' ' + Y + 'L' + (X - ri).toFixed(1) + ' ' + Y + 'A' + ri.toFixed(1) + ' ' + ri.toFixed(1) + ' 0 0 0 ' + (X + ri).toFixed(1) + ' ' + Y + 'Z';
  return '<svg class="mp-svfelt" width="' + MP_SW + '" height="' + MP_SH + '" aria-hidden="true"><path d="' + d + '" style="fill:var(--felt,' + MP_FELT + ')"/>' +
    (MP_GRAIN ? '<path d="' + d + '" fill="url(#mp-grainpat)" opacity=".6"/>' : '') + '</svg>';
}
// One gold letter for the Pot O' Gold label, drawn on a canvas at high resolution (cached per letter).
const MP_GLYPHS = {};
function mpGlyph(ch, fs) {
  const key = ch + fs; if (MP_GLYPHS[key]) return MP_GLYPHS[key];
  const S = 8, pad = 3, font = '900 ' + (fs * S) + 'px Cinzel, "Trajan Pro", Georgia, serif';
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  cx.font = font; const m = cx.measureText(ch), w = Math.ceil(m.width / S + pad * 2), h = Math.ceil(fs * 1.25 + pad * 2), base = pad + fs * 0.95;
  cv.width = w * S; cv.height = h * S;
  cx.scale(S, S); cx.font = '900 ' + fs + 'px Cinzel, "Trajan Pro", Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  cx.lineJoin = 'round'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.strokeText(ch, w / 2, base);
  const g = cx.createLinearGradient(0, base - fs * 0.72, 0, base);
  g.addColorStop(0, '#fff7d6'); g.addColorStop(0.45, '#fcd34d'); g.addColorStop(1, '#b7791f');
  cx.fillStyle = g; cx.fillText(ch, w / 2, base);
  let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) {}
  return (MP_GLYPHS[key] = { url: url, w: w, h: h, base: base });
}
// once the Cinzel font has arrived, redraw the letters with it
if (document.fonts && document.fonts.load) document.fonts.load('900 20px Cinzel').then(function() {
  Object.keys(MP_GLYPHS).forEach(function(k) { delete MP_GLYPHS[k]; });
  document.querySelectorAll<HTMLElement>('.mp-pot image.pglyph').forEach(function(im) {
    const gl = mpGlyph(im.getAttribute('data-ch'), 17.5);
    im.setAttribute('href', gl.url); im.setAttribute('x', (-gl.w / 2).toFixed(2)); im.setAttribute('y', (-gl.base).toFixed(2));
    im.setAttribute('width', gl.w.toFixed(2)); im.setAttribute('height', gl.h.toFixed(2));
  });
}).catch(function() {});
// The felt grain: speckled light and dark fibres with a faint cross-weave, tiled under every betting area.
var MP_GRAIN = '';
(function mpFeltGrain() {
  try {
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const cx = cv.getContext('2d'), img = cx.createImageData(N, N), d = img.data;
    let seed = 7; const rnd = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, weave = ((x + y) % 4 === 0 ? 0.25 : 0) + ((x - y + N) % 4 === 0 ? 0.15 : 0);
      const v = rnd() - 0.5 + (rnd() - 0.5) * 0.6, light = v > 0;
      const a = Math.min(255, Math.abs(v) * 70 + weave * 18);
      d[i] = d[i + 1] = d[i + 2] = light ? 255 : 0; d[i + 3] = a;
    }
    cx.putImageData(img, 0, 0);
    // a few longer fibres lying every which way
    for (let k = 0; k < 90; k++) {
      const x = rnd() * N, y = rnd() * N, ang = rnd() * Math.PI, len = 2 + rnd() * 5;
      cx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.12)'; cx.lineWidth = 0.6;
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); cx.stroke();
    }
    MP_GRAIN = cv.toDataURL('image/png');
    document.documentElement.style.setProperty('--felt-grain', 'url(' + MP_GRAIN + ')');
  } catch (e) {}
})();
function mpPotArch(seat) {   // the pot's rainbow in strip terms: centre angle, half-width (px), the d of its feet
  const r = mpThetaRange(seat), degPx = (MP_RX + MP_PROG_DC) * Math.PI / 180;
  return { mid: (r[0] + r[1]) / 2, degPx: degPx, half: MP_PROG_D / 2 + 9 + 27, dBase: MP_PROG_DC + 9 };
}
function mpPotDecorSvg(seat) {
  const r = mpThetaRange(seat), g = mpSeatGeom(seat), a = g.a * Math.PI / 180;
  const loc = function(P) { const dx = P[0] - g.x, dy = P[1] - g.y; return [dx * Math.cos(a) - dy * Math.sin(a) + MP_PW / 2, dx * Math.sin(a) + dy * Math.cos(a) + MP_PH / 2]; };
  const mid = (r[0] + r[1]) / 2, dC = MP_PROG_DC, C = loc(mpBandPoint(mid, dC));
  const R = MP_RX + dC, degPx = R * Math.PI / 180;            // px per degree along the spot's curve
  const arcPath = function(d0deg, d1deg, d) {
    let s = ''; for (let k = 0; k <= 14; k++) { const q = loc(mpBandPoint(mid + d0deg + (d1deg - d0deg) * k / 14, d)); s += (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } return s;
  };
  const gap = (MP_PROG_D / 2 + 9) / degPx, span = 150 / degPx, base = dC + 6;   // text baseline sits a little below the spot's centre
  const id = 'mppot' + seat, cx = C[0], cy = C[1], rr = MP_PROG_D / 2;
  // coins heaped above the pot's mouth
  const coins = [[-17, -14, 5.5], [17, -15, 5.5], [-12, -19, 6.5], [12, -19, 6.5], [-4, -22, 7], [5, -22, 7], [-8, -26, 6], [9, -26, 6], [1, -28, 6.5]];
  let coinSvg = '';
  coins.forEach(function(c) {
    const x = cx + c[0], y = cy + c[1], w = c[2];
    coinSvg += '<ellipse cx="' + x.toFixed(1) + '" cy="' + (y + 1.6).toFixed(1) + '" rx="' + w + '" ry="' + (w * 0.42).toFixed(2) + '" fill="#8a5a0b"/>' +
      '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + w + '" ry="' + (w * 0.42).toFixed(2) + '" fill="url(#' + id + 'c)" stroke="#a16207" stroke-width=".7"/>' +
      '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (w * 0.55).toFixed(2) + '" ry="' + (w * 0.22).toFixed(2) + '" fill="none" stroke="#fff7d6" stroke-opacity=".55" stroke-width=".6"/>';
  });
  // rainbow: one full arch over the pot, its feet at the bottom of "POT" and "GOLD", fading toward the ground
  const foot = (MP_PROG_D / 2 + 9 + 27) / degPx;   // feet land on the "OT" of POT and the "GO" of GOLD
  const SL = loc(mpBandPoint(mid - foot, base + 3)), SR = loc(mpBandPoint(mid + foot, base + 3));
  const yB = (SL[1] + SR[1]) / 2, xc = (SL[0] + SR[0]) / 2, half = Math.abs(SR[0] - SL[0]) / 2, topY = yB - half, bw = 2.5;   // a round arch, like the Double Rainbow spot
  const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'];
  let rainbow = '';
  bands.forEach(function(c, i) {
    const rx = half - (i + 0.5) * bw, ry = yB - topY - (i + 0.5) * bw;
    rainbow += '<path d="M' + (xc - rx).toFixed(2) + ' ' + yB.toFixed(2) + ' A' + rx.toFixed(2) + ' ' + ry.toFixed(2) + ' 0 0 1 ' + (xc + rx).toFixed(2) + ' ' + yB.toFixed(2) + '" fill="none" stroke="' + c + '" stroke-width="' + (bw + 0.35) + '"/>';
  });
  const hot = ['#ff3b3b', '#ff9500', '#ffe600', '#19ff6a', '#2b8cff', '#a855ff'];   // the lit rainbow: full-strength colours
  let fuse = '';
  hot.forEach(function(c, i) {
    const rx = half - (i + 0.5) * bw, ry = yB - topY - (i + 0.5) * bw;
    fuse += '<path d="M' + (xc - rx).toFixed(2) + ' ' + yB.toFixed(2) + ' A' + rx.toFixed(2) + ' ' + ry.toFixed(2) + ' 0 0 1 ' + (xc + rx).toFixed(2) + ' ' + yB.toFixed(2) + '" fill="none" stroke="' + c + '" stroke-width="' + (bw + 0.5) + '"/>';
  });
  const fuseSvg = '<g class="flit" opacity="0" clip-path="url(#' + id + 'fc)" filter="url(#' + id + 'fg)">' + fuse + '</g>' +
    '<circle class="fspark" r="3.4" cx="' + xc.toFixed(1) + '" cy="' + topY.toFixed(1) + '" fill="#fffbe6" opacity="0" filter="url(#' + id + 'fs)"/>';
  const fuseDefs = '<clipPath id="' + id + 'fc"><rect class="fz" x="' + (xc - half - 16).toFixed(1) + '" y="' + (topY - 16).toFixed(1) + '" width="0" height="' + (yB - topY + 28).toFixed(1) + '"/></clipPath>' +
    '<filter id="' + id + 'fg" x="-25%" y="-35%" width="150%" height="170%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3" result="b"/><feComponentTransfer in="b" result="g"><feFuncA type="linear" slope="1.6"/></feComponentTransfer><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="' + id + 'fs" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  const fuseData = ' data-xc="' + xc.toFixed(2) + '" data-yb="' + yB.toFixed(2) + '" data-rm="' + (half - 3 * bw).toFixed(2) + '" data-half="' + half.toFixed(2) + '"';
  rainbow = '<g mask="url(#' + id + 'm)">' +
    '<path d="M' + (xc - half - 0.6).toFixed(2) + ' ' + yB.toFixed(2) + ' A' + (half + 0.6).toFixed(2) + ' ' + (yB - topY + 0.6).toFixed(2) + ' 0 0 1 ' + (xc + half + 0.6).toFixed(2) + ' ' + yB.toFixed(2) + '" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>' +
    rainbow + '</g>';
  const fadeDefs = '<linearGradient id="' + id + 'f" gradientUnits="userSpaceOnUse" x1="0" y1="' + (topY - 2).toFixed(1) + '" x2="0" y2="' + yB.toFixed(1) + '">' +
    '<stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="-300" y="-300" width="' + (MP_PW + 600) + '" height="' + (MP_PH + 600) + '"><rect x="-300" y="-300" width="' + (MP_PW + 600) + '" height="' + (MP_PH + 600) + '" fill="url(#' + id + 'f)"/></mask>';
  // POT / GOLD: each letter is a small picture (drawn once on a canvas: gold top to bottom, dark edge) placed and
  // turned along the curve. SVG text on iPhone Safari kept losing the gold on the last letters, so no SVG text here.
  const ADV = { P: 0.7, O: 0.82, T: 0.7, G: 0.82, L: 0.66, D: 0.82 }, FS = 17.5, Rb = (MP_RX + base) * Math.PI / 180;   // px per degree on the baseline
  const txt = function(word, edgeDeg, alignEnd) {
    const ws = word.split('').map(function(ch) { return (ADV[ch] || 0.74) * FS; }), W = ws.reduce(function(a, b) { return a + b; }, 0);
    let x = alignEnd ? edgeDeg * Rb - W : edgeDeg * Rb, o = '';
    word.split('').forEach(function(ch, i) {
      const dc = (x + ws[i] / 2) / Rb; x += ws[i];
      const P = loc(mpBandPoint(mid + dc, base)), Q = loc(mpBandPoint(mid + dc + 0.2, base));
      const ang = Math.atan2(Q[1] - P[1], Q[0] - P[0]) * 180 / Math.PI, gl = mpGlyph(ch, FS);
      o += '<image class="pglyph" data-ch="' + ch + '" href="' + gl.url + '" x="' + (-gl.w / 2).toFixed(2) + '" y="' + (-gl.base).toFixed(2) + '" width="' + gl.w.toFixed(2) + '" height="' + gl.h.toFixed(2) + '"' +
        ' transform="translate(' + P[0].toFixed(2) + ' ' + P[1].toFixed(2) + ') rotate(' + ang.toFixed(2) + ')"/>';
    });
    return o;
  };
  return '<svg class="mp-pot"' + fuseData + ' width="' + MP_PW + '" height="' + MP_PH + '" viewBox="0 0 ' + MP_PW + ' ' + MP_PH + '"><defs>' + fuseDefs +
    '<radialGradient id="' + id + 'c" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fffbeb"/><stop offset=".35" stop-color="#fde047"/><stop offset=".75" stop-color="#eab308"/><stop offset="1" stop-color="#a16207"/></radialGradient>' +
    '<linearGradient id="' + id + 't" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".45" stop-color="#fcd34d"/><stop offset="1" stop-color="#b7791f"/></linearGradient>' +
    '<radialGradient id="' + id + 'gw"><stop offset="0" stop-color="#ffd54a" stop-opacity=".75"/><stop offset=".5" stop-color="#f59e0b" stop-opacity=".3"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + id + 'ph" cx="45%" cy="25%" r="80%"><stop offset="0" stop-color="#9a8a7a" stop-opacity=".75"/><stop offset=".55" stop-color="#5a4a3e" stop-opacity=".35"/><stop offset="1" stop-color="#ffb347" stop-opacity=".45"/></radialGradient>' +
    '<radialGradient id="' + id + 'p" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#4b4b55"/><stop offset=".6" stop-color="#1c1c22"/><stop offset="1" stop-color="#050507"/></radialGradient>' +
    '<path id="' + id + 'l" d="' + arcPath(-gap - span, -gap, base) + '"/><path id="' + id + 'r" d="' + arcPath(gap, gap + span, base) + '"/>' + fadeDefs + '</defs>' +
    rainbow + fuseSvg +
    // the iron pot: a sliver of its belly, rim and handles shows around the spot
    '<circle class="plit" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (rr + 17) + '" fill="url(#' + id + 'gw)"/>' +   // warm light around the pot when it's bet on
    '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (rr + 5) + '" fill="url(#' + id + 'p)"/>' +
    '<circle class="plit" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (rr + 5) + '" fill="url(#' + id + 'ph)"/>' +
    '<path d="M' + (cx - rr - 4).toFixed(1) + ' ' + (cy - 4).toFixed(1) + 'q-7 1 -6 7" fill="none" stroke="#2a2a31" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M' + (cx + rr + 4).toFixed(1) + ' ' + (cy - 4).toFixed(1) + 'q7 1 6 7" fill="none" stroke="#2a2a31" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse class="plit" cx="' + cx.toFixed(1) + '" cy="' + (cy - 21).toFixed(1) + '" rx="30" ry="17" opacity=".55" fill="url(#' + id + 'gw)"/>' +
    '<g class="pcoins">' + coinSvg + '</g>' +
    txt('POT', -gap, true) + txt('GOLD', gap, false) +
    '</svg>';
}
// Puts a progressive spot at the top centre of a seat (coordinates are the seat's own frame).
function mpProgPlace(el, seat) {
  const g = mpSeatGeom(seat), a = g.a * Math.PI / 180, P = mpProgPoint(seat);
  const dx = P[0] - g.x, dy = P[1] - g.y;
  const x = dx * Math.cos(a) - dy * Math.sin(a) + MP_PW / 2, y = dx * Math.sin(a) + dy * Math.cos(a) + MP_PH / 2;
  el.style.left = (x - MP_PROG_D / 2).toFixed(1) + 'px'; el.style.top = (y - MP_PROG_D / 2).toFixed(1) + 'px';
}
function mpPlaceProg(seat) {   // your own $1 progressive button moves into your seat while you sit
  const bp = document.getElementById('bet-progressive'); if (!bp) return;
  if (!MP.progHome) MP.progHome = { parent: bp.parentNode, next: bp.nextSibling };
  if (seat >= 0 && MP.slots) {
    MP.slots[seat].host.appendChild(bp); bp.classList.add('mp-prog', 'mine'); mpProgPlace(bp, seat);
  } else if (bp.classList.contains('mp-prog')) {
    bp.classList.remove('mp-prog', 'mine'); bp.style.left = bp.style.top = '';
    MP.progHome.parent.insertBefore(bp, MP.progHome.next);
  }
}
function mpPlaceFelt(seat) {
  const felt = document.getElementById('real-felt');
  mpPlaceProg(seat);
  if (seat >= 0 && MP.slots) {
    MP.slots[seat].host.appendChild(felt);
    felt.classList.remove('felt-parked');
    felt.style.cssText = 'width:380px;height:340px;flex:none;';
    mpLayoutFelt(felt, seat, 'data-bet');
  } else {
    document.getElementById('bottom-betting-area').appendChild(felt);
    felt.style.cssText = '';
    felt.classList.add('felt-parked');
  }
}

function mpSit(i) {
  if (MP.seat === i) return;
  const total = Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0);
  if (MP.seat >= 0 && (total > 0 || state.isDealing)) { mpToast('Clear your bets to change seats', true); return; }
  mpSend({ t: 'sit', seat: i });
  // first seat at an open spot: move in straight away instead of waiting for the server's answer (it's undone if the seat was taken)
  if (MP.seat < 0 && !MP.players.some(function(p) { return p.seat === i; })) { MP.sitPending = i; mpSeated(i); }
}

function mpSeated(seat) {
  MP.seat = seat;
  if (seat >= 0) MP.lastSeat = seat;
  mpPlaceFelt(seat);
  MP.view = seat >= 0 ? 'seat' : 'ov';
  MP.lastSent = null;
  mpRender();
  mpCamera(true);
  if (seat >= 0) setBanner(MP.phase === 'betting' ? 'PLACE YOUR BETS • THEN TAP READY' : 'YOU’RE AT SEAT ' + (seat + 1) + ' • NEXT ROUND YOU CAN BET', true);
  updateHUD();
}

// The cards in the middle of the table mirror the dealing arena at the top of the screen.

// Everything in the card area is scaled from the 8-card draw: equal margins left of the 4 Player cards and right of them (up to the gold line).
// Seat view: put the diamonds + names block in the free felt between the button row and the strip.
const MP_PILL_GAP = 60;   // px kept clear above the betting strip for the scrolling message line
function mpPlaceCluster(stripTop) {
  const hands = document.getElementById('mp-hands'), st = document.getElementById('mp-stage');
  const em = hands.querySelector<HTMLElement>('#mph-player .emb'), lab = hands.querySelector<HTMLElement>('#mph-player .l');
  if (!em || !lab) return;
  MP.emOff = 0; mpFitHands();
  const hr = hands.getBoundingClientRect(), sr = st.getBoundingClientRect(), er = em.getBoundingClientRect(), lr = lab.getBoundingClientRect();
  const blockH = lr.bottom - er.top, free = sr.top + stripTop - hr.top - 52;   // leave room for the scrolling chat line above the strip
  if (!(free > 0) || !(blockH > 0)) return;
  const want = Math.max(2, (free - blockH) * 0.12);
  MP.emOff = Math.max(-60, Math.min(160, want - (er.top - hr.top)));
  mpFitHands();
  // Lift the diamonds + names (and the cards that sit on them) so the gap under the top bar is one pill-height;
  // the score pill itself stays exactly where it was.
  const sc = hands.querySelector<HTMLElement>('#mph-player .sc'), dl = document.getElementById('mp-dealer');
  if (!sc) return;
  hands.style.setProperty('--pill-shift', '0px');
  const p0 = sc.getBoundingClientRect().top;
  const barB = hands.getBoundingClientRect().top - (sc.offsetHeight || 24);   // diamonds start right under the road + title room
  const dy = barB + (sc.offsetHeight || 24) - em.getBoundingClientRect().top;
  MP.emOff = Math.max(-260, Math.min(160, MP.emOff + dy));
  mpFitHands();
  const p1 = sc.getBoundingClientRect().top;
  // the score pills sit right above the scrolling message line, never on it
  // the strip's top edge rises toward the sides; measure it right under the pill, and keep just the scrolling
  // message line's height (plus a hair) between them
  const k = MP.cam ? MP.cam.k : 1, Rs = (MP_RX - MP_BW / 2) * k, scr = sc.getBoundingClientRect(), dx = (scr.left + scr.width / 2) - (sr.left + sr.width / 2);
  const sag = Rs > Math.abs(dx) ? Rs - Math.sqrt(Rs * Rs - dx * dx) : 0;
  // the message line's text runs from about (9k + 14) to (34k + 14) px above the strip; leave 4px over it
  const target = sr.top + stripTop - sag - (MP_RBAR.TEXT + (9 + MP_LED.FS * 0.72) * k + 4) - (sc.offsetHeight || 24) + MP_PILL_DROP;
  hands.style.setProperty('--pill-shift', (target - p1).toFixed(1) + 'px');
  hands.setAttribute('data-p0', p0.toFixed(1));
  // names sit just above the score pill, with a slight gap
  hands.style.setProperty('--wt-shift', '0px');
  const wt = hands.querySelector<HTMLElement>('#mph-player .wt');
  if (wt) {
    const eb = em.getBoundingClientRect().bottom, pt = sc.getBoundingClientRect().top, wr = wt.getBoundingClientRect();
    hands.style.setProperty('--wt-shift', (pt - 6 - wr.bottom).toFixed(1) + 'px');
    // the gold centre line sits centred in the gap between the bottom of the title and the top of the PLAYER / BANKER names
    const line = hands.querySelector<HTMLElement>('.mp-divider'), hr2 = hands.getBoundingClientRect();
    if (line && MP.scriptBot != null) {
      const nameTop = wt.getBoundingClientRect().top - hr2.top, gap = nameTop - MP.scriptBot, m = Math.max(8, gap * 0.12);
      if (gap > 40) { line.style.top = (MP.scriptBot + m).toFixed(1) + 'px'; line.style.height = (gap - 2 * m).toFixed(1) + 'px'; }
    }
  }
}
function mpFitHands() {
  const hands = document.getElementById('mp-hands'), box = document.getElementById('mph-player');
  if (!hands || !box || !box.clientWidth) return;
  const probe = document.createElement('div');
  probe.className = 'cards-count-4'; probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0';
  probe.innerHTML = '<div class="playing-card"></div>'; hands.appendChild(probe);
  const pc = probe.firstChild as HTMLElement, pw = pc.offsetWidth, ph = pc.offsetHeight; probe.remove();
  const inner = box.clientWidth - 4, w = pw || 44, h = ph || 62;
  hands.style.setProperty('--edge', Math.max(2, (inner - 4 * w - 3 * 4) / 2).toFixed(1) + 'px');
  const wts = hands.querySelectorAll<HTMLElement>('.wt');
  if (wts.length) {
    wts.forEach(function(e) { e.style.fontSize = '40px'; });
    let wmax = 0; wts.forEach(function(e) { wmax = Math.max(wmax, e.offsetWidth); });
    if (wmax) hands.style.setProperty('--wd-size', Math.max(10, Math.floor(Math.min(32, 40 * (inner * 0.94) / wmax) / 2)) + 'px');   // names at half size
    wts.forEach(function(e) { e.style.fontSize = ''; });
  }
  const line = hands.querySelector<HTMLElement>('.mp-divider');
  const hl = h / 0.9;   // the divider keeps its original length (cards are 10% smaller now)
  if (line) { line.style.height = (2 * hl).toFixed(1) + 'px'; line.style.top = (54 - hl).toFixed(1) + 'px'; }
  hands.style.setProperty('--cards-shift', Math.max(0, hl + 1.5 - 54).toFixed(1) + 'px');
  (function() {   // card centres line up with the diamond centres (measured, so it holds on any screen)
    const em = hands.querySelector<HTMLElement>('#mph-player .emb'), cc = document.getElementById('player-cards');
    if (!em || !cc) return;
    em.style.top = (54 + hl - 3 - 99 - 2 + 100 + (MP.emOff || 0)).toFixed(1) + 'px';
    const er = em.getBoundingClientRect(), cr = cc.getBoundingClientRect();
    const cur = parseFloat(hands.style.getPropertyValue('--cards-shift')) || 0;
    const delta = (er.top + er.height / 2) - (cr.top + cr.height / 2) - 17;
    hands.style.setProperty('--cards-shift', Math.max(0, cur + delta).toFixed(1) + 'px');
  })();
  hands.style.setProperty('--mph-h', (54 + hl - 3 - 99 - 2 + 100 + (MP.emOff || 0) + 99 + 10).toFixed(1) + 'px');   // glow outline hugs the cards + diamond only, never the PLAYER / BANKER name
  hands.querySelectorAll<HTMLElement>('.emb').forEach(function(e) { e.style.top = (54 + hl - 3 - 99 - 2 + 100 + (MP.emOff || 0)).toFixed(1) + 'px'; });
  (function() {   // never let the PLAYER / BANKER names touch the diamonds, whatever the font or card size
    const em = hands.querySelector<HTMLElement>('#mph-player .emb'), lab = hands.querySelector<HTMLElement>('#mph-player .l');
    if (!em || !lab) return;
    const need = em.getBoundingClientRect().bottom + 3 - lab.getBoundingClientRect().top;
    if (Math.abs(need) > 0.5) hands.style.setProperty('--lbl-shift', ((parseFloat(hands.style.getPropertyValue('--lbl-shift')) || 0) + need).toFixed(1) + 'px');
  })();
  mpSeatArch();
}

// A rainbow that rises from the PLAYER diamond, arches over the middle and comes down on the BANKER diamond.
const MP_ARCH_COLS = ['#dc2626', '#facc15', '#16a34a', '#2563eb'];   // Banker red, Double Rainbow gold, Tie green, Player blue (the Rainbow table's betting colours)
function mpArchPaths(xL, xR, yEnd, apexY, bands, gap, sw) {   // concentric circular arcs through both end points
  const half = (xR - xL) / 2, rise = yEnd - apexY, cx = (xL + xR) / 2;
  const R = (half * half + rise * rise) / (2 * rise), cy = apexY + R, th = Math.asin(Math.min(1, half / R));
  let out = '';
  for (let i = 0; i < bands; i++) {
    const r = R - i * gap, x0 = cx - r * Math.sin(th), x1 = cx + r * Math.sin(th), y = cy - r * Math.cos(th);
    out += '<path d="M' + x0.toFixed(1) + ' ' + y.toFixed(1) + ' A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y.toFixed(1) + '" fill="none" stroke="' + MP_ARCH_COLS[i % 4] + '" stroke-width="' + sw + '" stroke-linecap="round"/>';
  }
  return { svg: out, R: R, cx: cx, cy: cy, th: th };
}
function mpSeatArch() {
  const hands = document.getElementById('mp-hands'); if (!hands) return;
  const a = hands.querySelector<HTMLElement>('#mph-player .emb'), b = hands.querySelector<HTMLElement>('#mph-banker .emb');
  if (!a || !b) return;
  const hr = hands.getBoundingClientRect(), ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
  if (!ar.width || !br.width) return;
  const xL = ar.left + ar.width / 2 - hr.left, xR = br.left + br.width / 2 - hr.left, yE = ar.top + ar.height * 0.06 - hr.top;
  const k = (xR - xL) / (MP_TITLE.xR - MP_TITLE.xL), tx = xL - MP_TITLE.xL * k, ty = yE - MP_TITLE.yE * k;
  let svg = document.getElementById('mp-arch');
  if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as unknown as HTMLElement; svg.id = 'mp-arch'; hands.insertBefore(svg, hands.firstChild.nextSibling); }
  svg.setAttribute('width', hr.width); svg.setAttribute('height', hr.height);
  const st = document.getElementById('mp-stage'), cutY = st ? st.getBoundingClientRect().top + MP_ROAD_H - hr.top : -9999;   // nothing of the title shows behind the road
  const key = [xL, xR, yE, cutY].map(function(v) { return v.toFixed(1); }).join();
  if (svg._key !== key) {
    svg._key = key;
    const W = hr.width, H = hr.height;
    svg.innerHTML = '<defs><mask id="mpsa-m" maskUnits="userSpaceOnUse" x="-50" y="-400" width="' + (W + 100) + '" height="' + (H + 800) + '"><rect x="-50" y="-400" width="' + (W + 100) + '" height="' + (H + 800) + '" fill="#fff"/>' +
      mpDiamondHole(ar.left - hr.left, ar.top - hr.top, ar.width) + mpDiamondHole(br.left - hr.left, br.top - hr.top, br.width) + '</mask><linearGradient id="mpsa-fg" gradientUnits="userSpaceOnUse" x1="0" y1="' + cutY.toFixed(1) + '" x2="0" y2="' + (cutY + 14).toFixed(1) + '"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
      '<mask id="mpsa-c" maskUnits="userSpaceOnUse" x="-50" y="-400" width="' + (W + 100) + '" height="' + (H + 800) + '"><rect x="-50" y="-400" width="' + (W + 100) + '" height="' + (H + 800) + '" fill="url(#mpsa-fg)"/></mask></defs>' +
      '<g mask="url(#mpsa-c)"><g mask="url(#mpsa-m)"><g transform="translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(4) + ')">' + mpSeatTitleSvg() + '</g></g></g>';
  }
  MP.scriptBot = ty + mpSeatScriptBottom() * k;
  const line = hands.querySelector<HTMLElement>('.mp-divider');   // the centre line starts under BACCARAT
  if (line) { const t = parseFloat(line.style.top) || 0, h = parseFloat(line.style.height) || 0, inner = ty + (mpSeatScriptBottom() + 6) * k; if (t < inner) { line.style.top = inner.toFixed(1) + 'px'; line.style.height = Math.max(0, h - (inner - t)).toFixed(1) + 'px'; } }
}
const MP_SEAT_TITLE = 0.75;
// the felt's own "Rainbow Baccarat" script, cut from the felt artwork (725 x 175)
const MP_SCRIPT_BOX = { x: 1221, y: 727.4, w: 555.7, h: 240.5, bottom: 862.4 };   // tucked under the rainbow; its ends land on the diamonds' upper inner edges
const MP_SCRIPT = '/assets/felt-script-rainbow.webp';
// ---- table themes: Burgundy Luxe (default), Rainbow (the original), Black & Gold. The player's pick is remembered on this device.
const MP_THEMES = {
  burgundy: { name: 'Burgundy Luxe', felt: '#431b29', sw: 'linear-gradient(135deg,#431b29 0 50%,#b8933a 50% 60%,#7a1626 60% 80%,#203f7a 80%)' },
  rainbow:  { name: 'Rainbow',       felt: '#1b2245', sw: 'linear-gradient(135deg,#1b2245 0 50%,#ef4444 50% 60%,#facc15 60% 70%,#22c55e 70% 80%,#3b82f6 80% 90%,#a855f7 90%)' },
  black:    { name: 'Black & Gold',  felt: '#232220', sw: 'linear-gradient(135deg,#1c1b19 0 55%,#d9bc62 55% 68%,#2b2a27 68%)' },
  rainbowblack: { name: 'Rainbow & Black', felt: '#232220', sw: 'linear-gradient(135deg,#1c1b19 0 50%,#ef4444 50% 60%,#facc15 60% 70%,#22c55e 70% 80%,#3b82f6 80% 90%,#a855f7 90%)' }
};
const MP_THEME_DEFAULT = 'black';
function mpTheme() { const t = document.body.getAttribute('data-theme'); return MP_THEMES[t] ? t : MP_THEME_DEFAULT; }
function mpThemePlate() { const t = mpTheme(); return t === 'rainbow' ? MP_PLATE_RAINBOW : t === 'black' ? MP_PLATE_BLACK : t === 'rainbowblack' ? MP_PLATE_RAINBOWBLACK : MP_PLATE; }
function mpThemeScript() { const t = mpTheme(); return t === 'rainbow' || t === 'rainbowblack' ? MP_SCRIPT : MP_SCRIPT_GOLD; }
function mpSetTheme(t, save) {
  if (!MP_THEMES[t]) t = MP_THEME_DEFAULT;
  document.body.setAttribute('data-theme', t);
  document.documentElement.style.setProperty('--felt', MP_THEMES[t].felt);
  if (save) { try { localStorage.setItem('rb_theme', t); } catch (e) {} }
  const pl = document.querySelector<HTMLElement>('#mp-scene .mp-plate'); if (pl) pl.src = mpThemePlate();
  if (typeof mp3dRailRGB === 'function') mp3dRailRGB(function(c) { MP.railRGB = c; if (MP.cam && !MP.cam.seated) mp3dDraw(); });
  document.querySelectorAll<HTMLElement>('image.mp-scr').forEach(function(im) { im.setAttribute('href', mpThemeScript()); });
  document.querySelectorAll<HTMLElement>('#mp-theme button[data-t]').forEach(function(b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
}
(function() { let t = MP_THEME_DEFAULT; try { t = localStorage.getItem('rb_theme') || MP_THEME_DEFAULT; } catch (e) {} mpSetTheme(t, false); })();
// the theme button on the table and its little picker
function mpThemeUi() {
  if (document.getElementById('mp-theme')) return;
  document.body.insertAdjacentHTML('beforeend', '<div id="mp-theme" role="dialog" aria-label="Table theme"><b>TABLE THEME</b>' +
    Object.keys(MP_THEMES).map(function(k) { return '<button type="button" data-t="' + k + '"><i style="background:' + MP_THEMES[k].sw + '"></i>' + MP_THEMES[k].name + '</button>'; }).join('') + '</div>');
  const pop = document.getElementById('mp-theme');
  const tb = document.getElementById('mp-timer');
  if (tb) { tb.title = 'Table theme'; tb.setAttribute('role', 'button'); tb.style.cursor = 'pointer';
    tb.addEventListener('click', function(e) {
      e.stopPropagation(); const open = !pop.classList.contains('open');
      if (open) { const r = tb.getBoundingClientRect(); pop.style.top = (r.bottom + 6) + 'px'; pop.style.left = Math.max(6, Math.min(innerWidth - 180, r.left + r.width / 2 - 90)) + 'px'; }
      pop.classList.toggle('open', open);
    }); }
  pop.addEventListener('click', function(e) { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-t]'); if (!b) return; e.stopPropagation(); mpSetTheme(b.getAttribute('data-t'), true); pop.classList.remove('open'); });
  document.addEventListener('click', function(e) { if (!pop.contains(e.target as Node)) pop.classList.remove('open'); });
  mpSetTheme(mpTheme(), false);
}
// The felt's printed pattern: little pots of gold, drawn as crisp vector art (sharp at any zoom) in rings that
// follow the table, plus a staggered grid in the two top corners. Colours come from the theme (CSS variables).
const MP_POT_IMG = '/assets/pot-of-gold.webp';   // the pot of gold picture for the felt's printed pattern
function mpPotsSvg() {
  const pts = [], AX = MP_AX, AY = MP_AY, rIn = MP_RX - MP_BW / 2, rOut = MP_RX + MP_BW / 2;
  const ring = function(r, step, a0, a1) {   // angles in degrees below the centre line (0 = right, 90 = straight down)
    const n = Math.max(1, Math.round((a1 - a0) * Math.PI / 180 * r / step));
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push([AX + r * Math.cos(a), AY + r * Math.sin(a)]); }
  };
  // scattered by hand-feel rather than in rows: a fixed seed, so every player sees the same felt
  let seed = 20251201; const rnd = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // only the outer band, between the betting strip and the rail: down the sides from the payout card / shoe height,
  // round the bottom, clear (with a soft fade) around the name; nothing inside the strip or up by the dealer
  const inZone = function(x, y) {
    const r = Math.hypot(x - AX, y - AY);
    if (y > AY) return r > rOut + 45 && r < rOut + 215;
    return y > 660 && ((x > AX - rOut - 215 && x < AX - rOut - 45) || (x > AX + rOut + 45 && x < AX + rOut + 215));
  };
  const fade = function(x, y) {   // clear around the play area in the middle and around the name at the bottom, with a soft edge
    const dx = x - AX, dy = y - AY, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 180 / Math.PI;
    if (dy < 0) return 1;
    if (r < rIn) return Math.max(0, Math.min(1, (r - (rIn - 260)) / 200));
    return Math.max(0, Math.min(1, (Math.abs(a - 90) - 18) / 30));
  };
  for (let tries = 0; tries < 8000 && pts.length < 40; tries++) {
    const x = 60 + rnd() * 2880, y = 420 + rnd() * 2000;
    if (!inZone(x, y) || fade(x, y) < 0.3) continue;
    if (pts.some(function(q) { return Math.hypot(q[0] - x, q[1] - y) < 150; })) continue;
    pts.push([x, y, (rnd() - 0.5) * 26, 0.85 + rnd() * 0.25]);   // a little turn and size change each
  }

  // colours as inline styles (a page's CSS can't reach inside <use> copies; the theme's CSS variables still do)
  const PB = 'fill:var(--pot-body,rgba(0,0,0,.45));stroke:var(--pot-edge,rgba(217,188,98,.55));stroke-width:1.3;stroke-linejoin:round';
  const sym = '<symbol id="mp-pot-sym" viewBox="0 0 64 60"><image href="' + MP_POT_IMG + '" x="0" y="1" width="64" height="58.4"/></symbol>';
  return '<svg class="mp-pots" width="' + MP_SW + '" height="' + MP_SH + '" aria-hidden="true"><defs>' + sym + '</defs>' +
    pts.map(function(q) {
      const o = fade(q[0], q[1]); if (o < 0.05) return '';
      // each pot stands upright for the player looking at it: its top points at the table's centre (the dealer)
      const rot = (q[1] > AY ? Math.atan2(q[1] - AY, q[0] - AX) * 180 / Math.PI - 90 : 0) + (q[2] || 0), sc = q[3] || 1;
      return '<use href="#mp-pot-sym" x="' + (q[0] - 32 * sc).toFixed(0) + '" y="' + (q[1] - 30 * sc).toFixed(0) + '" width="' + (64 * sc).toFixed(1) + '" height="' + (60 * sc).toFixed(1) + '"' +
        ' transform="rotate(' + rot.toFixed(1) + ' ' + q[0].toFixed(0) + ' ' + q[1].toFixed(0) + ')"' + (o < 1 ? ' opacity="' + o.toFixed(2) + '"' : '') + '/>';
    }).join('') + '</svg>';
}
function mpSeatTitleSvg(p?) {   // the rainbow alone, with the felt's script logo arched under it (seat view and table view)
  const f = MP_SEAT_TITLE, apex = MP_TITLE.yE - (MP_TITLE.yE - MP_TITLE.apex) * f;
  const B = MP_SCRIPT_BOX;   // the script, pre-bent to follow the rainbow's curve
  return mpArchTitle(p || 'mpsa', f, true) + '<image class="mp-scr" opacity=".62" href="' + mpThemeScript() + '" x="' + B.x + '" y="' + B.y + '" width="' + B.w + '" height="' + B.h + '" style="filter:drop-shadow(0 4px 3px rgba(0,0,0,.6))"/>';
}
function mpSeatScriptBottom() { return MP_SCRIPT_BOX.bottom; }   // seat-view title, rainbow and diamonds at 75%
// Room the seat view needs above the diamonds for the title (px), from the stage width.
function mpSeatTitleRoom(W) {
  const hands = document.getElementById('mp-hands'), a = hands && hands.querySelector<HTMLElement>('#mph-player .emb'), b = hands && hands.querySelector<HTMLElement>('#mph-banker .emb');
  let span = 0;
  if (a && b) { const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(); if (ar.width && br.width) span = (br.left + br.width / 2) - (ar.left + ar.width / 2); }
  if (!(span > 0)) span = W * 0.5 + 20;
  return Math.max(0, Math.ceil(span * (MP_TITLE.yE - MP_TITLE.apex) * MP_SEAT_TITLE / (MP_TITLE.xR - MP_TITLE.xL)) - 3);
}
// The rainbow + RAINBOW / BACCARAT title, drawn in table units between diamond tops at (1190, 862) and (1810, 862).
// The table view uses it as is; the seat view draws the same thing scaled onto its own diamonds.
const MP_TITLE = { xL: 1190, xR: 1810, yE: 862, apex: 688 };
function mpArchTitle(p, f, bare) {
  f = f || 1;
  const A = mpArchPaths(MP_TITLE.xL, MP_TITLE.xR, MP_TITLE.yE, MP_TITLE.yE - (MP_TITLE.yE - MP_TITLE.apex) * f, 4, 15 * f, 12 * f);
  const arc = function(id, r) {
    const x0 = A.cx - r * Math.sin(A.th), x1 = A.cx + r * Math.sin(A.th), y = A.cy - r * Math.cos(A.th);
    return '<path id="' + id + '" d="M' + x0.toFixed(1) + ' ' + y.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y.toFixed(1) + '"/>';
  };
  const word = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#6366f1', '#a855f7'].map(function(c, i) { return '<tspan fill="' + c + '">' + 'RAINBOW'.charAt(i) + '</tspan>'; }).join('');
  const T = 'font-family="Montserrat,Inter,Arial,sans-serif" font-weight="900" text-anchor="middle" stroke="#0b1230" stroke-width="' + (7 * f).toFixed(1) + '" stroke-linejoin="round" paint-order="stroke"';
  if (bare) return '<g opacity=".85">' + A.svg + '</g>';   // title rainbow at 15% transparency
  return '<defs>' + arc(p + '-t', A.R + 22 * f) + arc(p + '-b', A.R - (3 * 15 + 72) * f) +
    '<linearGradient id="' + p + '-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3a0"/><stop offset=".55" stop-color="#e9b955"/><stop offset="1" stop-color="#b8862e"/></linearGradient></defs>' +
    '<g>' + A.svg + '</g>' +
    '<text ' + T + ' font-size="' + (118 * f).toFixed(1) + '" letter-spacing="' + (6 * f).toFixed(1) + '"><textPath href="#' + p + '-t" startOffset="50%">' + word + '</textPath></text>' +
    '<text ' + T + ' font-size="' + (64 * f).toFixed(1) + '" letter-spacing="' + (5 * f).toFixed(1) + '" fill="url(#' + p + '-g)"><textPath href="#' + p + '-b" startOffset="50%">BACCARAT</textPath></text>';
}
// how far the title reaches above the diamond tops, as a share of the distance between them
const MP_TITLE_UP = (MP_TITLE.yE - MP_TITLE.apex + 22 + 118 * 0.78) / (MP_TITLE.xR - MP_TITLE.xL);
function mpDiamondHole(x, y, w) {   // the diamond outline inside a w x w emblem box at (x, y)
  return '<polygon fill="#000" points="' + [[40, 3], [77, 40], [40, 77], [3, 40]].map(function(q) { return (x + q[0] / 80 * w).toFixed(1) + ',' + (y + q[1] / 80 * w).toFixed(1); }).join(' ') + '"/>';
}
// Table view: the rainbow, script and diamonds scaled up, with the top of the rainbow just under the dealer's chip tray
const MP_OV_S = 1.6, MP_OV_TOP = 598 + Math.round((850 - (862 - 174 * 0.75)) * 1.6);   // rainbow top at y 598, just under the tray
function mpOvDivider() {   // gold centre line, centred between the bottom of the script and the top of PLAYER / BANKER
  const top = MP_OV_TOP + MP_OV_S * (MP_SCRIPT_BOX.bottom - 850), names = MP_OV_TOP + 234 + 20 + 83, gap = names - top, m = gap * 0.14;
  return '<rect x="1497" y="' + (top + m).toFixed(1) + '" width="6" height="' + Math.max(0, gap - 2 * m).toFixed(1) + '" rx="3" fill="url(#mpoa-dv)"/>';
}
// The dealing shoe (table view): clear acrylic body, a stack of our rainbow-back cards, black face plate with the thumb cut-out
// The dealing shoe (table view): a rendered clear-acrylic shoe full of our rainbow-back cards
const MP_SHOE_IMG = '/assets/shoe.webp';
// The shoe and the rack follow the real shoe: each time another tenth of it has been dealt, a tenth of the cards drawn in the
// shoe moves over to the discard rack (cards drop to the front of the shoe, so the back of the stack comes forward).
// A new shoe refills the shoe and empties the rack. Points are in each picture's own pixels.
const MP_SHQ = { F: [[125, 330], [390, 410], [297, 640], [45, 555]], D: [285, -285] };   // shoe: front card TL, TR, BR, BL; front -> back of a full stack
const MP_DSQ = { F: [[240, 372], [470, 382], [403, 610], [155, 605]], H: 250,      // rack: top card TL, TR, BR, BL; how far the pile rises when the whole shoe is in
  // where each corner of the top card goes when the whole shoe is in: straight up the rack's walls (the picture is taken
  // from above and in front, so in it the rack's "up" leans to the left)
  V: [[-62, -250], [-62, -250], [-62, -250], [-62, -250]] };
function mpShoeSvg() {
  const w = 400, h = Math.round(w * 760 / 720), x = 2225, y = 318;
  const F = MP_SHQ.F, D = MP_SHQ.D, P = function(q) { return q[0] + ',' + q[1]; }, add = function(q) { return [q[0] + D[0], q[1] + D[1]]; };
  const all = [F[3], F[0], add(F[0]), add(F[1]), add(F[2]), F[2]].map(P).join(' ');   // the whole card stack's outline
  return '<svg id="mp-shoe" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true"><defs><filter id="shg-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="-14" dy="18" stdDeviation="12" flood-color="#000" flood-opacity=".55"/></filter></defs>' +
    '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 720 760" overflow="visible"><defs>' +
    '<image id="shq-img" href="' + MP_SHOE_IMG + '" width="720" height="760"/>' +
    '<mask id="shq-m" maskUnits="userSpaceOnUse" x="-50" y="-50" width="820" height="860"><rect x="-50" y="-50" width="820" height="860" fill="#fff"/><polygon class="shq-out" points="' + all + '" fill="#000"/></mask>' +
    '<clipPath id="shq-c"><polygon class="shq-rem" points="' + all + '"/></clipPath>' +
    '<linearGradient id="shq-eg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#dbe6ff" stop-opacity=".2"/><stop offset="1" stop-color="#dbe6ff" stop-opacity=".07"/></linearGradient></defs>' +
    '<g filter="url(#shg-sh)"><use href="#shq-img" mask="url(#shq-m)"/><polygon class="shq-out" points="' + all + '" fill="url(#shq-eg)"/><use href="#shq-img" clip-path="url(#shq-c)"/></g></svg></svg>';
}
// The discard rack (table view): a rendered clear-acrylic rack holding used cards, rainbow backs up
const MP_DISC_IMG = '/assets/discard-rack.webp';
function mpDiscardSvg() {
  const w = 270, h = Math.round(w * 762 / 560), x = 425, y = 248, F = MP_DSQ.F, P = function(q) { return q[0] + ',' + q[1]; };
  return '<svg id="mp-disc" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true"><defs><filter id="dcg-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="12" dy="16" stdDeviation="11" flood-color="#000" flood-opacity=".5"/></filter></defs>' +
    '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 560 762" overflow="visible"><defs>' +
    '<image id="dsq-img" href="' + MP_DISC_IMG + '" width="560" height="762"/>' +
    '<clipPath id="dsq-c"><polygon points="' + F.map(P).join(' ') + '"/></clipPath>' +
    '<pattern id="dsq-st" patternUnits="userSpaceOnUse" width="12" height="3.4"><rect width="12" height="3.4" fill="#f4f2ed"/><rect y="2.5" width="12" height=".9" fill="#a9a398"/></pattern>' +
    // the right side's card edges run along the card's right edge, not across the screen
    '<pattern id="dsq-sr" patternUnits="userSpaceOnUse" width="12" height="3.4" patternTransform="rotate(' + (Math.atan2(F[1][1] - F[2][1], F[1][0] - F[2][0]) * 180 / Math.PI).toFixed(1) + ')"><rect width="12" height="3.4" fill="#f4f2ed"/><rect y="2.5" width="12" height=".9" fill="#a9a398"/></pattern></defs>' +
    '<g filter="url(#dcg-sh)"><use href="#dsq-img"/>' +
    '<g class="dsq-pile" style="display:none"><polygon class="dsq-f" fill="url(#dsq-st)"/><polygon class="dsq-r" fill="url(#dsq-sr)"/><polygon class="dsq-r" fill="rgba(40,36,30,.22)"/>' +
    '<g class="dsq-top"><use href="#dsq-img" clip-path="url(#dsq-c)"/></g></g></g></svg></svg>';
}
// a small packet of rainbow-back cards that flies between the shoe and the rack (table units)
function mpDeckFlySvg() {
  return '<svg id="mp-dfly" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true" style="position:absolute;left:0;top:0;pointer-events:none;overflow:visible"><defs>' +
    '<linearGradient id="dfly-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef4444"/><stop offset=".25" stop-color="#facc15"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>' +
    '<g class="dfly" style="display:none"><rect x="-44" y="-56" width="88" height="112" rx="9" fill="#d8d3c8" transform="translate(5 9)"/><rect x="-44" y="-56" width="88" height="112" rx="9" fill="#fbfaf6"/><rect x="-36" y="-48" width="72" height="96" rx="5" fill="url(#dfly-g)"/>' +
    '<ellipse rx="20" ry="26" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/></g></svg>';
}
// how much of the shoe has been dealt, in whole tenths (0 .. 1)
function mpDeckTarget(left) {
  if (typeof left !== 'number') return MP.deckQ || 0;
  return Math.max(0, Math.min(10, Math.floor((1 - left / MP_SHOE_CARDS) * 10 + 1e-6))) / 10;
}
function mpDeckDraw(q) {
  const shoe = document.getElementById('mp-shoe'), disc = document.getElementById('mp-disc'); if (!shoe || !disc) return;
  const F = MP_SHQ.F, D = MP_SHQ.D, k = 1 - q, P = function(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
  const add = function(p) { return [p[0] + D[0] * k, p[1] + D[1] * k]; };
  shoe.querySelector<HTMLElement>('.shq-rem').setAttribute('points', [F[3], F[0], add(F[0]), add(F[1]), add(F[2]), F[2]].map(P).join(' '));
  const G = MP_DSQ.F, V = MP_DSQ.V, hh = q * MP_DSQ.H;
  const U = G.map(function(p, i) { return [p[0] + V[i][0] * q, p[1] + V[i][1] * q]; });   // the top card's corners now
  const pile = disc.querySelector<HTMLElement>('.dsq-pile');
  pile.style.display = hh > 0.5 ? '' : 'none';
  disc.querySelector<HTMLElement>('.dsq-f').setAttribute('points', [U[3], U[2], G[2], G[3]].map(P).join(' '));
  disc.querySelectorAll<HTMLElement>('.dsq-r').forEach(function(e) { e.setAttribute('points', [U[2], U[1], G[1], G[2]].map(P).join(' ')); });
  // move the top card picture onto its new corners (an exact fit for TL, TR and BL; BR lands within a pixel or two)
  const ax = G[1][0] - G[0][0], ay = G[1][1] - G[0][1], bx = G[3][0] - G[0][0], by = G[3][1] - G[0][1];
  const ux = U[1][0] - U[0][0], uy = U[1][1] - U[0][1], vx = U[3][0] - U[0][0], vy = U[3][1] - U[0][1], det = ax * by - ay * bx;
  const ma = (ux * by - vx * ay) / det, mc = (vx * ax - ux * bx) / det, mb = (uy * by - vy * ay) / det, md = (vy * ax - uy * bx) / det;
  const me = U[0][0] - ma * G[0][0] - mc * G[0][1], mf = U[0][1] - mb * G[0][0] - md * G[0][1];
  disc.querySelector<HTMLElement>('.dsq-top').setAttribute('transform', 'matrix(' + [ma, mb, mc, md, me, mf].map(function(n) { return n.toFixed(4); }).join(' ') + ')');
}
// left: cards left in the shoe. Moves the picture on by whole tenths; animated unless told not to (joining, first draw).
function mpDeckSync(left, animate) {
  const t = mpDeckTarget(left);
  if (MP.deckQ == null || !animate || !document.getElementById('mp-shoe')) {
    if (MP.deckRaf) { cancelAnimationFrame(MP.deckRaf); MP.deckRaf = 0; }
    MP.deckQ = t; mpDeckDraw(t); return;
  }
  if (Math.abs(t - MP.deckQ) < 1e-6) return;
  const from = MP.deckShown != null ? MP.deckShown : MP.deckQ, toRack = t > from;
  MP.deckQ = t;
  if (MP.deckRaf) cancelAnimationFrame(MP.deckRaf);
  const fly = document.querySelector<HTMLElement>('#mp-dfly .dfly');
  const A = [2225 + 230 * 400 / 720, 318 + 420 * 400 / 720], B = [425 + 300 * 270 / 560, 248 + 470 * 270 / 560];   // shoe mouth, rack
  const S = toRack ? A : B, E = toRack ? B : A, T0 = performance.now(), DUR = toRack ? 1500 : 1900;
  const ease = function(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
  const step = function(now) {
    const u = Math.min(1, (now - T0) / DUR), e = ease(u);
    MP.deckShown = from + (t - from) * e; mpDeckDraw(MP.deckShown);
    if (fly) {   // the packet arcs over the dealer's tray; a refill makes three trips
      const trips = toRack ? 1 : 3, v = (u * trips) % 1, on = u < 1;
      const x = S[0] + (E[0] - S[0]) * ease(v), y = S[1] + (E[1] - S[1]) * ease(v) - Math.sin(Math.PI * v) * 260;
      const sc = 1 + 0.35 * Math.sin(Math.PI * v), rot = (toRack ? -1 : 1) * 25 * Math.sin(Math.PI * v) + (E[0] < S[0] ? -8 : 8) * v;
      fly.style.display = on ? '' : 'none';
      fly.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
    }
    MP.deckRaf = u < 1 ? requestAnimationFrame(step) : 0;
    if (u >= 1) MP.deckShown = null;
  };
  MP.deckRaf = requestAnimationFrame(step);
}
// The dealer's chip tray (table view): a rendered brushed-metal tray holding our own chips
const MP_TRAY_IMG = '/assets/tray-full.webp';
const MP_TRAY_Y = 350;   // on the felt at the back, just clear of the rail
// The dealer's chip tray is live: an empty tray with each tube's chips drawn over it from the painted full tray.
// A tube fills from the dealer's end (the back, under the tray's lip) out toward the player, so the chip you see face-on
// is always the one nearest the player: taking a chip away brings that face one chip closer to the dealer.
// Chips go in stacks of 20, and a lammer goes in once a stack is complete: a tube holds two stacks, 40 chips.
// A value fills one tube before the next one is started.
// Tubes left to right: $1 $5 $25 $100 $500 $100 $25 $5 $5 $1 (the purple sits between the blacks). The painting has a
// different line-up, so each tube borrows the painted chips of its colour (SRC) and is slid into its own trough.
const MP_TRAY_EMPTY_IMG = '/assets/tray-empty.webp';
const MP_TRQ = {
  D: [1, 5, 25, 100, 500, 100, 25, 5, 5, 1], SRC: [0, 1, 2, 3, 4, 6, 7, 8, 8, 9], STACK: 20, MAX: 40,
  // painted tubes, right-hand five ($500 .. $1): stack centre x at y 40 and y 300 (tray picture px); the left five mirror them about x 594
  R: [[641.5, 651], [731.5, 755.5], [820.5, 860.5], [912, 967], [1002, 1073.5]],
  Y1: 40, Y2: 300, HW1: 41.5, HW2: 49,   // stack half-width at y 40 / y 300
  BACK: 17, LAM: [126, 129], FRONT: 250, FRY: 41   // dealer end; the lammer between the stacks; face top of chip 40; face half-height
};
function mpTrqAxis(t, y) {
  const j = t < 5 ? 4 - t : t - 5, a = MP_TRQ.R[j], u = (y - MP_TRQ.Y1) / (MP_TRQ.Y2 - MP_TRQ.Y1), x = a[0] + (a[1] - a[0]) * u;
  return t < 5 ? 1188 - x : x;
}
function mpTrqHw(y) { return MP_TRQ.HW1 + (MP_TRQ.HW2 - MP_TRQ.HW1) * (y - MP_TRQ.Y1) / (MP_TRQ.Y2 - MP_TRQ.Y1); }
// where the face chip's top sits with n chips in a tube: 20 in the stack at the dealer's end, then the lammer, then 20 more
function mpTrqS(n) {
  const T = MP_TRQ, L = T.LAM;
  if (n <= T.STACK) return T.BACK + (n - 1) * (L[0] - T.BACK) / T.STACK;
  return L[1] + (n - T.STACK - 1) * (T.FRONT - L[1]) / (T.MAX - T.STACK - 1);
}
// slides a painted tube (src) into another trough (t): keeps the chips on that trough's centre line all the way along
function mpTrqMove(src, t) {
  if (src === t) return '';
  const c = (mpTrqAxis(t, 300) - mpTrqAxis(src, 300) - mpTrqAxis(t, 0) + mpTrqAxis(src, 0)) / 300, e = mpTrqAxis(t, 0) - mpTrqAxis(src, 0);
  return 'matrix(1 0 ' + c.toFixed(5) + ' 1 ' + e.toFixed(2) + ' 0)';
}
// a tube's band from the dealer's end (under the lip) down to y = yb, straight across
function mpTrqBand(t, y0, yb) {
  const a = mpTrqAxis(t, y0), b = mpTrqAxis(t, yb), h0 = mpTrqHw(y0) - 1, h1 = mpTrqHw(yb) - 1;   // just inside the stack's sides
  return 'M' + (a - h0).toFixed(1) + ' ' + y0.toFixed(1) + 'L' + (a + h0).toFixed(1) + ' ' + y0.toFixed(1) + 'L' + (b + h1).toFixed(1) + ' ' + yb.toFixed(1) + 'L' + (b - h1).toFixed(1) + ' ' + yb.toFixed(1) + 'Z';
}
function mpTrqEll(cx, cy, rx, ry) { return 'M' + (cx - rx).toFixed(1) + ' ' + cy.toFixed(1) + 'a' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' 0 1 0 ' + (2 * rx).toFixed(1) + ' 0a' + rx.toFixed(1) + ' ' + ry.toFixed(1) + ' 0 1 0 ' + (-2 * rx).toFixed(1) + ' 0Z'; }
function mpTrayChipsSvg() {
  // a touch shorter than the artwork's own shape (front edge pulled toward the dealer) so it stays clear of the rainbow
  const w = 820, h = Math.round(w * 426 / 1200 * 0.92), x = 1109, y = MP_TRAY_Y, T = MP_TRQ;
  let defs = '<image id="trq-full" href="' + MP_TRAY_IMG + '" width="1200" height="426"/>' +
    '<radialGradient id="trq-sh"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    // the lammer: a clear acrylic disc half a chip across, with a bright edge, so the chip behind shows through
    '<radialGradient id="trq-lf" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#e0ecff" stop-opacity=".07"/><stop offset="1" stop-color="#b9cdf0" stop-opacity=".16"/></radialGradient>' +
    '<linearGradient id="trq-le" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfe0ff"/><stop offset="1" stop-color="#8aa6d6"/></linearGradient>', tubes = '';
  for (let t = 0; t < 10; t++) {
    // everything for a tube is worked out on the painted tube it borrows (src), then slid into place
    const src = T.SRC[t], fc = T.FRONT + T.FRY, fx = mpTrqAxis(src, fc), frx = mpTrqHw(fc) - 1, mv = mpTrqMove(src, t);
    defs += '<clipPath id="trq-k' + t + '"><path/></clipPath>' +
      '<clipPath id="trq-f' + t + '"><path d="' + mpTrqEll(fx, fc, frx, T.FRY) + mpTrqEll(fx, fc + 5, frx, T.FRY) + '"/></clipPath>';
    tubes += '<g class="trq-t"' + (mv ? ' transform="' + mv + '"' : '') + '><ellipse class="trq-sh" fill="url(#trq-sh)"/>' +
      '<use href="#trq-full" clip-path="url(#trq-k' + t + ')"/>' +                                  // the stack from the dealer's end
      '<g class="trq-fg"><use href="#trq-full" clip-path="url(#trq-f' + t + ')"/></g>' +      // the face chip, at the end of the stack
      '<g class="trq-lam" style="display:none"><ellipse class="e" fill="#9fb4d8" fill-opacity=".35"/><ellipse class="f" fill="url(#trq-lf)" stroke="url(#trq-le)" stroke-width="1.6"/></g></g>';   // lammer on a full stack
  }
  return '<svg id="mp-tray" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true"><defs><filter id="tcg-sh" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#000" flood-opacity=".5"/></filter></defs>' +
    '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 1200 426" preserveAspectRatio="none" overflow="visible"><defs>' + defs + '</defs>' +
    '<image href="' + MP_TRAY_EMPTY_IMG + '" width="1200" height="426"/>' + tubes + '</svg>' +
    // the recess it sits in: part of the tray drawing, so it stays with the tray (and its chips) whatever the view does to it
    // (it follows the tray's own outline, narrower at the dealer's end, so no felt gap shows at the back corners)
    '<polygon class="trq-rec" points="' + [[121, 3], [1078, 3], [1196, 392], [3, 392]].map(function(q) { return (x + q[0] * w / 1200).toFixed(1) + ',' + (y + q[1] * h / 426).toFixed(1); }).join(' ') + '" fill="none" stroke="#050505" stroke-opacity=".92" stroke-width="14" stroke-linejoin="round"/>' +
    // inlaid: cut into the felt, so the felt's edge throws a little shadow into the recess along the front
    '<polygon points="' + [[3, 392], [1196, 392], [1180, 362], [20, 362]].map(function(q) { return (x + q[0] * w / 1200).toFixed(1) + ',' + (y + q[1] * h / 426).toFixed(1); }).join(' ') + '" fill="#000" fill-opacity=".35"/></svg>';
}
// ---- tray contents, tube by tube ----
// MP.tubes: chips in each of the 10 tubes now (what the dealer has); MP.tubesShown: what is drawn (catches up chip by chip).
// MP.trayOver: chips of a value that came in with every one of its tubes full (held aside until the credit).
// How a dealer works the tray: chips go onto an unfinished stack first, and a value fills one tube before starting the
// next; payouts come off an unfinished stack first, so full stacks of 20 stay whole. Credits and fills are whole stacks.
const MP_TRAY_OPEN = [20, 20, 20, 20, 20, 20, 20, 20, 20, 20];        // a new table: one stack of 20 in every tube
const MP_TRAY_DENOMS = [500, 100, 25, 5, 1];
function mpTubesOf(d) { const out = []; MP_TRQ.D.forEach(function(v, t) { if (v === +d) out.push(t); }); return out; }
function mpTrayInit() { if (!MP.tubes) { MP.tubes = MP_TRAY_OPEN.slice(); MP.tubesShown = MP_TRAY_OPEN.slice(); MP.trayOver = {}; } }
function mpTrayTotal(d, tubes, over) {
  tubes = tubes || MP.tubes; over = over || MP.trayOver || {};
  return mpTubesOf(d).reduce(function(a, t) { return a + tubes[t]; }, 0) + (over[d] || 0);
}
// one operation on a set of tubes: 'add' / 'take' a chip, 'in' / 'out' a stack of 20
function mpTubeOp(tubes, over, op, d) {
  const S = MP_TRQ.STACK, M = MP_TRQ.MAX, ts = mpTubesOf(d), part = function(t) { return tubes[t] % S !== 0; };
  const pick = function(list, score) { let best = -1, bs = -Infinity; list.forEach(function(t) { const v = score(t); if (v > bs) { bs = v; best = t; } }); return best; };
  if (op === 'add') {
    const room = ts.filter(function(t) { return tubes[t] < M; });
    if (!room.length) { over[d] = (over[d] || 0) + 1; return; }
    const pr = room.filter(part);   // finish an unfinished stack first, else keep filling the fullest tube that has room
    const t = pick(pr.length ? pr : room, function(t) { return tubes[t] * 100 - t; });
    tubes[t]++;
  } else if (op === 'take') {
    if (over[d] > 0) { over[d]--; return; }
    const has = ts.filter(function(t) { return tubes[t] > 0; }); if (!has.length) return;
    const pr = has.filter(part);    // pay off an unfinished stack first, else from the emptiest tube
    const t = pick(pr.length ? pr : has, function(t) { return -tubes[t] * 100 + t; });
    tubes[t]--;
  } else if (op === 'out') {
    let k = S; const ov = Math.min(over[d] || 0, k); over[d] = (over[d] || 0) - ov; k -= ov;
    while (k > 0) {   // a whole stack from the fullest tube
      const has = ts.filter(function(t) { return tubes[t] > 0; }); if (!has.length) break;
      const t = pick(has, function(t) { return tubes[t] * 100 - t; }), n = Math.min(k, tubes[t] % S || S, tubes[t]);
      tubes[t] -= n; k -= n;
    }
  } else if (op === 'in') {
    let k = S;
    while (k > 0) {   // a whole stack into the emptiest tube that has room for it
      const room = ts.filter(function(t) { return tubes[t] < M; }); if (!room.length) { over[d] = (over[d] || 0) + k; break; }
      const fit = room.filter(function(t) { return tubes[t] + k <= M; });
      const t = pick(fit.length ? fit : room, function(t) { return -tubes[t] * 100 - t; }), n = Math.min(k, M - tubes[t]);
      tubes[t] += n; k -= n;
    }
  }
}
function mpTrayDraw() {
  const svg = document.getElementById('mp-tray'); if (!svg) return;
  const n = MP.tubesShown || MP.tubes || MP_TRAY_OPEN, gs = svg.querySelectorAll<HTMLElement>('.trq-t'), T = MP_TRQ;
  for (let t = 0; t < 10; t++) {
    const g = gs[t], k = n[t], src = T.SRC[t]; if (!g) continue;
    g.style.display = k > 0 ? '' : 'none';
    if (k <= 0) continue;
    // (all in the painted tube's own place; the group slides it into this trough)
    const sY = mpTrqS(k), fc0 = T.FRONT + T.FRY, sc = mpTrqHw(sY + T.FRY) / mpTrqHw(fc0), fc = sY + T.FRY * sc, cx = mpTrqAxis(src, fc);
    svg.querySelector<HTMLElement>('#trq-k' + t + ' path').setAttribute('d', mpTrqBand(src, -40, fc));   // dealer's end down to the face chip
    g.querySelector<HTMLElement>('.trq-fg').setAttribute('transform', 'translate(' + cx.toFixed(1) + ' ' + fc.toFixed(1) + ') scale(' + sc.toFixed(4) + ') translate(' + (-mpTrqAxis(src, fc0)).toFixed(1) + ' ' + (-fc0) + ')');
    // a stack of 20 just completed (20 or 40 in the tube) gets its lammer in front of it; once the next stack starts,
    // the lammer is the divider painted between the stacks
    // the lammer is half a chip across and stands on the tray, so its bottom lines up with the bottom of the chip behind it
    const lam = k % T.STACK === 0, lg = g.querySelector<HTMLElement>('.trq-lam'), lt = 1.5 * sc, lrx = (mpTrqHw(fc) + 1.5) / 2, lry = (T.FRY * sc + 1.5) / 2;
    const lc = fc + T.FRY * sc - lry - lt - 3 * sc;   // tucked up against the chip, sitting a touch higher than its bottom edge
    lg.style.display = lam ? '' : 'none';
    if (lam) {
      const e = lg.querySelector<HTMLElement>('.e'), f = lg.querySelector<HTMLElement>('.f'), lx = mpTrqAxis(src, lc) + 7 * sc;   // and a little right of centre
      e.setAttribute('cx', lx.toFixed(1)); e.setAttribute('cy', (lc + lt).toFixed(1)); e.setAttribute('rx', lrx.toFixed(1)); e.setAttribute('ry', lry.toFixed(1));
      f.setAttribute('cx', lx.toFixed(1)); f.setAttribute('cy', lc.toFixed(1)); f.setAttribute('rx', lrx.toFixed(1)); f.setAttribute('ry', lry.toFixed(1));
    }
    const sh = g.querySelector<HTMLElement>('.trq-sh');   // the face chip's shadow on the trough, toward the player
    sh.setAttribute('cx', cx.toFixed(1)); sh.setAttribute('cy', (fc + T.FRY * sc * 0.9 + (lam ? 2 * lt : 0)).toFixed(1));
    sh.setAttribute('rx', (mpTrqHw(fc) * 1.05).toFixed(1)); sh.setAttribute('ry', (14 * sc).toFixed(1));
  }
}
// The queue of chip moves the drawing works through: one move per value at a time, every value moving at once.
// A chip takes 70 ms, a stack of 20 takes 450 ms. Resolves when the drawing has caught up.
function mpTrayQueue(ops) {
  mpTrayInit();
  ops.forEach(function(o) { mpTubeOp(MP.tubes, MP.trayOver, o.op, o.d); });   // the real tray changes at once
  MP.trayQ = (MP.trayQ || []).concat(ops);
  if (!document.getElementById('mp-tray') || document.hidden) { MP.trayQ = []; MP.tubesShown = MP.tubes.slice(); MP.overShown = Object.assign({}, MP.trayOver); mpTrayDraw(); return Promise.resolve(); }
  if (!MP.overShown) MP.overShown = {};
  return new Promise<void>(function(resolve) {
    (MP.trayWait = MP.trayWait || []).push(resolve);
    if (MP.trayTimer) return;
    const tick = function() {
      const q = MP.trayQ, seen = {}, keep = []; let dur = 0;
      q.forEach(function(o) { if (!seen[o.d]) { seen[o.d] = 1; mpTubeOp(MP.tubesShown, MP.overShown, o.op, o.d); dur = Math.max(dur, o.op === 'in' || o.op === 'out' ? 450 : 70); } else keep.push(o); });
      MP.trayQ = keep; mpTrayDraw();
      if (!keep.length) { MP.trayTimer = 0; MP.tubesShown = MP.tubes.slice(); MP.overShown = Object.assign({}, MP.trayOver); mpTrayDraw(); const w = MP.trayWait; MP.trayWait = []; w.forEach(function(f) { f(); }); return; }
      MP.trayTimer = setTimeout(tick, dur);
    };
    MP.trayTimer = setTimeout(tick, 0);
  });
}
// Add (or with a negative n, take away) chips of one value, one at a time.
function mpTrayAdd(denom, n) {
  const ops = []; for (let k = 0; k < Math.abs(n); k++) ops.push({ op: n > 0 ? 'add' : 'take', d: +denom });
  return mpTrayQueue(ops);
}
// ---- settling the tray after each round: the table server does it (worker.js traySettle) and sends the moves ----
// steps: [{ k: 'collect' | 'pay' | 'fill' | 'credit', ops: [[op, value], ...] }], op 'a' add a chip, 't' take a chip,
// 'i' a stack of 20 in, 'o' a stack of 20 out. The same rules run here (mpTubeOp), so the drawing lands where the server is.
const MP_TRAY_OPS = { a: 'add', t: 'take', i: 'in', o: 'out' };
// "TRAY CREDIT TAKING PLACE" / "TABLE FILL TAKING PLACE": a short pause over the tray (table view)
function mpTrayNotice(text, ms?) {
  const scene = document.getElementById('mp-scene'), st = document.getElementById('mp-stage');
  if (!scene || !st || st.classList.contains('sv') || document.hidden) return Promise.resolve();
  const el = document.createElement('div');
  el.className = 'mp-trayfx';
  el.innerHTML = '<div class="tx">' + text + '</div><div class="dots"><i></i><i></i><i></i></div>';
  scene.appendChild(el);
  return new Promise<void>(function(resolve) { setTimeout(function() { el.remove(); resolve(); }, ms || 2200); });
}
// The tray as the server has it (on joining): no animation.
function mpTraySetState(tr) {
  if (!tr || !Array.isArray(tr.tubes) || tr.tubes.length !== 10) { mpTrayInit(); return; }
  if (MP.trayTimer) { clearTimeout(MP.trayTimer); MP.trayTimer = 0; }
  MP.trayQ = []; const w = MP.trayWait || []; MP.trayWait = []; w.forEach(function(f) { f(); });
  MP.tubes = tr.tubes.slice(); MP.trayOver = Object.assign({}, tr.over || {});
  MP.tubesShown = MP.tubes.slice(); MP.overShown = Object.assign({}, MP.trayOver);
  mpTrayDraw();
}
async function mpTrayPlay(plan) {
  if (!plan || !plan.before || !plan.after) return;
  // start from the server's "before" (normally exactly what's drawn already)
  if (!MP.tubes || MP.tubes.join() !== plan.before.tubes.join()) mpTraySetState(plan.before);
  let lastNotice = '';
  for (const step of plan.steps || []) {
    const note = step.k === 'fill' ? 'TABLE FILL TAKING PLACE' : step.k === 'credit' ? 'TRAY CREDIT TAKING PLACE' : '';
    if (note && note !== lastNotice) await mpTrayNotice(note);
    lastNotice = note;
    await mpTrayQueue(step.ops.map(function(o) { return { op: MP_TRAY_OPS[o[0]] || o[0], d: o[1] }; }));
  }
  if (MP.tubes.join() !== plan.after.tubes.join()) mpTraySetState(plan.after);   // safety: always end where the server is
}
// Bonus payouts card (faces the dealer), 25% larger than on the felt art, halfway between the money drop and the betting rainbow's corner
const MP_PAY_IMG = '/assets/payout-card.webp';
function mpPayCardSvg() {
  const w = 412, h = Math.round(w * 200 / 542), cx = MP_PAY_AT[0], cy = MP_PAY_AT[1];
  return '<svg id="mp-pay" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true"><image href="' + MP_PAY_IMG + '" x="' + (cx - w / 2) + '" y="' + (cy - h / 2) + '" width="' + w + '" height="' + h + '"/></svg>';
}
const MP_PAY_AT = [858, 662];   // left-right: even gap between the discard rack corner and the rainbow   // left-right: even gap to the discard rack's corner and to the rainbow
function mpOvArchSvg() {
  return '<svg id="mp-ov-arch" width="3000" height="2600" viewBox="0 0 3000 2600" aria-hidden="true"><defs><mask id="mpoa-m" maskUnits="userSpaceOnUse" x="0" y="0" width="3000" height="2600"><rect width="3000" height="2600" fill="#fff"/>' +
    mpDiamondHole(1190 - 73, 850, 146) + mpDiamondHole(1810 - 73, 850, 146) + '</mask><linearGradient id="mpoa-dv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a" stop-opacity="0"/><stop offset=".15" stop-color="#fde68a"/><stop offset=".85" stop-color="#d4a537"/><stop offset="1" stop-color="#d4a537" stop-opacity="0"/></linearGradient></defs>' + mpOvDivider() + '<g transform="translate(1500 ' + MP_OV_TOP + ') scale(' + MP_OV_S + ') translate(-1500 -850)"><g mask="url(#mpoa-m)">' + mpSeatTitleSvg('mpoa') + '</g></g></svg>';
}
var MP_PILL_COL = { Red: '#ef4444', Blue: '#3b82f6', Yellow: '#facc15', Green: '#22c55e' };
function mpPillUpdate(side) {
  return;
  const sc = document.querySelector<HTMLElement>('#mph-' + side + ' .sc'), segs = sc && sc.querySelector<HTMLElement>('.segs'), row = document.getElementById(side + '-cards');
  if (!segs || !row) return;
  const cols = [], cards = row.querySelectorAll<HTMLElement>('.playing-card');
  let pending = false;
  cards.forEach(function(c) {
    if (c.classList.contains('card-face-down')) { pending = true; return; }
    const m = /card-(Red|Blue|Yellow|Green)/.exec(c.className);
    if (m) cols.push(MP_PILL_COL[m[1]]);
  });
  const base = side === 'banker' ? '#dc2626' : '#2563eb';
  const list: { c?: string; sweat?: boolean }[] = cols.map(function(c) { return { c: c }; });
  if (pending && cols.length >= 3) list.push({ sweat: true });
  else if (cols.length === 1) list.push({ c: base });
  if (!list.length) list.push({ c: base });
  const key = JSON.stringify(list), prev = segs.getAttribute('data-k') || '[]';
  if (key === prev) return;
  const pl = JSON.parse(prev);
  segs.setAttribute('data-k', key);
  while (segs.children.length > list.length) segs.removeChild(segs.lastChild);
  list.forEach(function(it, i) {
    let el = segs.children[i] as HTMLElement;
    const isNew = !el;
    if (isNew) { el = document.createElement('span'); el.className = 'seg'; segs.appendChild(el); }
    const changed = !pl[i] || JSON.stringify(pl[i]) !== JSON.stringify(it);
    el.classList.toggle('sweat', !!it.sweat);
    el.style.background = it.sweat ? '' : it.c;
    if (!isNew && changed) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  });
}
// ---- draw-phase callout above the score pills (seat view): STANDS or DRAWS ----
// Rules: two cards of one colour stand; two colours draw a 3rd; three colours draw a 4th.
function mpDrawStatus(side) {
  const wd = document.querySelector<HTMLElement>('#mph-' + side + ' .wd'), row = document.getElementById(side + '-cards');
  if (!wd || !row) return;
  const cols = [];
  row.querySelectorAll<HTMLElement>('.playing-card').forEach(function(c) {
    if (c.classList.contains('card-face-down')) return;
    const m = /card-(Red|Blue|Yellow|Green)/.exec(c.className); if (m) cols.push(m[1]);
  });
  const n = cols.length, distinct = new Set(cols).size;
  const draws = (n === 2 && distinct === 2) || (n === 3 && distinct === 3);
  const key = n >= 2 ? (draws ? 'draw' : 'stand') : '';
  if (key) mpDstPlace(side, wd, row);
  if (wd.getAttribute('data-dst') === key) return;
  wd.setAttribute('data-dst', key);
  let el = wd.querySelector<HTMLElement>('.dst');
  if (!el) { el = document.createElement('span'); el.className = 'dst'; wd.appendChild(el); }
  if (key) { el.textContent = (side === 'banker' ? 'BANKER' : 'PLAYER') + (draws ? ' DRAWS' : ' STANDS'); el.className = 'dst ' + key; }
  wd.classList.toggle('dst-on', !!key);
  if (key) mpDstPlace(side, wd, row);
}
// Centre the STANDS / DRAWS line between the top of the score pill and the bottom of the cards in their
// winning (pushed down half a card) spot. Layout offsets only, so deal and win animations don't throw it off.
function mpDstPlace(side, wd, row) {
  const box = document.getElementById('mph-' + side), dst = wd.querySelector('.dst'), pill = wd.querySelector('.sc');
  if (!box || !dst || !pill || !box.offsetHeight) return;
  let cb = 0, ch = 0;
  row.querySelectorAll('.playing-card').forEach(function(c) { cb = Math.max(cb, c.offsetTop + c.offsetHeight); ch = Math.max(ch, c.offsetHeight); });
  if (!ch) return;
  const br = box.getBoundingClientRect(), k = br.height / box.offsetHeight || 1;
  const cardsBot = (row.offsetParent === box ? row.offsetTop : (row.getBoundingClientRect().top - br.top) / k) + cb + ch / 2;
  const wdTop = (wd.getBoundingClientRect().top - br.top) / k;
  const pillTop = pill.offsetParent === wd ? wdTop + pill.offsetTop : (pill.getBoundingClientRect().top - br.top) / k;
  const rest = wdTop + dst.offsetTop - dst.offsetHeight / 2;
  wd.style.setProperty('--dst-y', ((cardsBot + pillTop) / 2 - rest).toFixed(1) + 'px');
}
function mpMirrorHands() {
  ['player', 'banker'].forEach(function(side) {
    const sb = document.getElementById(side + '-score-badge'), ovs = document.querySelector<HTMLElement>('#mph-' + side + ' .sc');
    if (ovs && sb) { const nm = ovs.querySelector<HTMLElement>('.num'); if (nm) nm.textContent = sb.textContent.trim(); }
    mpPillUpdate(side);
    mpDrawStatus(side);
    const zone = document.getElementById(side + '-zone'), box = document.getElementById('mph-' + side);
    if (zone && box) ['hand-suspense', 'rainbow-hit-glow'].forEach(function(c) { box.classList.toggle(c, zone.classList.contains(c)); });
  });
}


// HD vector emblem in the style of the Player / Banker Rainbow bonus icons on the felt.
function mpEmblem(side) {
  const red = side === 'banker';
  return '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">' +
    '<polygon points="40,3 77,40 40,77 3,40" fill="' + (red ? '#991b1b' : '#1e3a8a') + '" style="fill-opacity:var(--emb-in,.5)" stroke="' + (red ? '#f87171' : '#60a5fa') + '" stroke-width="2.6"/><g style="opacity:var(--emb-in,.5)">' +
    '<polygon points="40,8 72,40 40,72 8,40" fill="none" stroke="#fde68a" stroke-opacity=".55" stroke-width=".8"/>' +
    '<path d="M22 33 A18 18 0 0 1 58 33" fill="none" stroke="#ef4444" stroke-width="3"/><path d="M25 33 A15 15 0 0 1 55 33" fill="none" stroke="#facc15" stroke-width="3"/>' +
    '<path d="M28 33 A12 12 0 0 1 52 33" fill="none" stroke="#22c55e" stroke-width="3"/><path d="M31 33 A9 9 0 0 1 49 33" fill="none" stroke="#3b82f6" stroke-width="3"/>' +
    '<text x="40" y="47" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="900" font-family="Inter, sans-serif">' + (red ? 'BANKER' : 'PLAYER') + '</text>' +
    '<ellipse cx="40" cy="57" rx="8" ry="3" fill="#facc15"/><path d="M31 57 C30 66, 50 66, 49 57 Z" fill="#111827" stroke="#6b7280" stroke-width="1"/></g></svg>';
}

function mpCondenseHud() {   // multiplayer: everything up top folds into one menu bar
  try {
    const menu = document.getElementById('mp-menu');
    if (menu && !menu.childElementCount) {
      const $ = function(id) { return document.getElementById(id); };
      const view = $('mp-btn-view'); view.classList.add('mm-b'); view.title = 'Switch between the whole table and your seat';
      const me = document.createElement('div'); me.className = 'mm-me'; me.title = 'You and your table bankroll';
      me.appendChild($('hud-username')); me.appendChild($('hud-balance'));
      const timer = $('mp-timer'); timer.title = 'Betting time left';
      const seats = document.createElement('button'); seats.type = 'button'; seats.id = 'mm-seats'; seats.className = 'mm-b'; seats.title = 'Players seated • open the table leaderboard';
      seats.innerHTML = '<span class="ic">🏆</span><span class="tx"></span>';
      seats.querySelector<HTMLElement>('.tx').appendChild($('mp-info'));
      seats.querySelector<HTMLElement>('.tx').insertAdjacentHTML('beforeend', '<small>SEATED</small>');
      seats.addEventListener('click', mpLbOpen);
      const chat = $('mp-btn-chat'); chat.classList.add('mm-b'); chat.title = 'Table chat';
      const snd = $('btn-sound'); snd.removeAttribute('class');
      const exit = $('mp-leave'); exit.classList.add('mm-b'); exit.textContent = '⬅'; exit.title = 'Leave the table and go back to the game menu'; exit.setAttribute('aria-label', 'Back to menu');
      [exit, view, me, timer, seats, chat, snd].forEach(function(e) { menu.appendChild(e); });
      const road = $('mp-beads');
      if (road) $('mp-stage').appendChild(road);   // the road sits on the felt, under the menu bar
      if (road) road.addEventListener('click', function(e) {
        if ((e.target as HTMLElement).closest<HTMLElement>('.mb-shoe')) { mpShoeStatsOpen(); return; }
        const bd = (e.target as HTMLElement).closest<HTMLElement>('.mb-bead'); if (bd && bd._rd) mpRoundOpen(bd); else mpKeyOpen();
      });
      mpShoeStatsRender();
    }
  } catch (e) {}
  setTimeout(function() { try { mpCamera(false); } catch (e) {} }, 60);
}
function mpInitStage() {
  mpCondenseHud();
  mpThemeUi();
  if (MP.stageInit) return;
  MP.stageInit = true;
  if (!MP.slots) { MP.slots = mpBuildScene(); mpPlaceFelt(-1); }
  document.querySelectorAll<HTMLElement>('.mph .emb').forEach(function(e) { e.innerHTML = mpEmblem(e.getAttribute('data-side')); });
  // The real card rows (with all their deal / sweat / flip animations) are drawn straight onto the felt.
  document.getElementById('mph-player').appendChild(document.getElementById('player-cards'));
  document.getElementById('mph-banker').appendChild(document.getElementById('banker-cards'));
  const callout = document.getElementById('mini-sweat-callout');
  if (callout) document.getElementById('mp-stage').appendChild(callout);
  ['player-score-badge', 'banker-score-badge'].forEach(function(id) {
    new MutationObserver(mpMirrorHands).observe(document.getElementById(id), { childList: true, characterData: true, subtree: true });
  });
  ['player-zone', 'banker-zone'].forEach(function(id) {
    new MutationObserver(mpMirrorHands).observe(document.getElementById(id), { attributes: true, attributeFilter: ['class'] });
  });
  ['player-cards', 'banker-cards'].forEach(function(id) {
    new MutationObserver(mpMirrorHands).observe(document.getElementById(id), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  mpMirrorHands();
  document.getElementById('mp-stage').addEventListener('click', function(e) {
    const hit = (e.target as HTMLElement).closest<HTMLElement>('.mp-hit, .mp-wedge');
    if (!hit || !document.getElementById('mp-stage').classList.contains('ov')) return;
    const i = parseInt(hit.getAttribute('data-seat'), 10);
    if (i === MP.seat) { MP.view = 'seat'; mpCamera(true); }
    else if (!MP.players.some(function(p) { return p.seat === i; })) mpSit(i);
  });
  document.getElementById('mp-btn-view').addEventListener('click', function() {
    MP.view = MP.view === 'seat' ? 'ov' : 'seat'; mpCamera(true);
  });
  window.addEventListener('resize', function() { mpCamera(false); });
  requestAnimationFrame(function() { mpCamera(false); });
}

// A chip flies from a player's seat to the spot they just bet on.
function mpAnimateOthers(oldPlayers, newPlayers) {
  if (document.hidden || !MP.slots) return;
  let flights = 0;
  newPlayers.forEach(function(p) {
    if (p.seat === MP.seat || !p.bets || p.seat < 0) return;
    const before = oldPlayers.find(function(o) { return o.seat === p.seat && o.name === p.name; });
    const S = MP.slots[p.seat];
    Object.keys(p.bets).forEach(function(k) {
      const was = (before && before.bets && before.bets[k]) || 0;
      if (p.bets[k] <= was || flights >= 4 || !S || !S.avatar || !S.zones[k]) return;
      flights++;
      animateChipFlight(S.avatar, S.zones[k], { bg: mpChipColor(p.name), text: '#fff', ring: '#fff', label: '$' + mpShortMoney(p.bets[k] - was) });
    });
  });
}

function mpRender() {
  if (!MP.slots) return;
  const afterHand = MP.phase === 'dealing' || MP.phase === 'results';
  const roster = [];
  for (let i = 0; i < MP.slots.length; i++) {
    const S = MP.slots[i];
    const p = MP.players.find(function(x) { return x.seat === i; });
    const mine = i === MP.seat;
    const prev = MP.seen[i];
    if (MP.seenInit && p && !prev && !mine) mpToast('👋 ' + p.name + ' sat down');
    if (MP.seenInit && !p && prev) mpToast(prev + ' left the table');
    MP.seen[i] = p ? p.name : null;

    S.el.classList.toggle('open', !p);
    mpSeatLabel(i, p, mine);
    S.el.classList.toggle('mine', mine);
    { const w = document.getElementById('mpw' + i); if (w) { w.classList.toggle('open', !p); w.classList.toggle('mine', mine); } }
    S.el.classList.toggle('win', !!(p && typeof p.net === 'number' && p.net > 0 && MP.phase !== 'betting'));
    S.el.classList.toggle('watch', !!(p && afterHand && MP.bettors && MP.bettors.indexOf(i) === -1));
    S.ghost.style.display = mine ? 'none' : '';

    // other players' chips, on their own layout
    MP_ZONES.forEach(function(k) {
      const st = S.stacks[k];
      if (!st) return;
      let amt = (!mine && p && p.bets && p.bets[k] > 0) ? p.bets[k] : 0;
      if (!mine && MP.keep && MP.snap && MP.snap[i]) amt = (MP.gone && MP.gone[i + ':' + k]) ? 0 : (MP.snap[i][k] || 0);
      if (st.getAttribute('data-amt') !== String(amt)) { st.setAttribute('data-amt', String(amt)); st.innerHTML = amt ? mpStackHtml(amt) : ''; }
      if (k === 'progressive' && S.zones.progressive) { S.zones.progressive.classList.toggle('on', amt > 0); S.zones.progressive.style.display = mine ? 'none' : ''; }
      if (k === 'progressive' && !mine) { const pot = S.host.querySelector('.mp-pot'); if (pot) pot.classList.toggle('bet', amt > 0); }
    });

    // seat plate under the layout
    S.rail.innerHTML = ''; S.avatar = null;
    const tot = S.hit.querySelector('.tot');
    const myTotal = mine ? Object.values(state.bets).reduce(function(a, b) { return a + b; }, 0) : 0;
    const shownBet = mine ? myTotal : (p ? p.bet : 0);
    tot.textContent = shownBet > 0 ? '$' + mpShortMoney(shownBet) : '';
    if (p) {
      const av = document.createElement('div'); av.className = 'av';
      av.textContent = (p.name || '?').charAt(0).toUpperCase(); av.style.background = mpChipColor(p.name);
      const col = document.createElement('div');
      const n = document.createElement('div'); n.className = 'n'; n.textContent = mine ? 'You' : p.name;
      const b = document.createElement('div'); b.className = 'b';
      if (p.bet > 0) { b.textContent = '$' + mpShortMoney(p.bet) + (p.ready && MP.phase === 'betting' ? ' ✓' : ''); b.classList.add('bet'); }
      else if (typeof p.net === 'number' && p.net !== 0 && MP.phase !== 'betting') {
        b.textContent = (p.net > 0 ? '+' : '-') + '$' + mpShortMoney(Math.abs(p.net)); b.classList.add(p.net > 0 ? 'win' : 'lose');
      } else if (MP.phase === 'betting') { b.textContent = 'betting…'; b.classList.add('think'); }
      else b.textContent = '$' + mpShortMoney(p.balance);
      col.appendChild(n); col.appendChild(b);
      S.rail.appendChild(av); S.rail.appendChild(col);
      S.avatar = av;
      roster.push({ i: i, name: mine ? 'You' : p.name, raw: p.name });
    }
  }
  MP.seenInit = true;
  const rEl = document.getElementById('mp-roster');
  rEl.innerHTML = '';
  roster.forEach(function(r) {
    const sp = document.createElement('span');
    sp.style.background = mpChipColor(r.raw);
    sp.textContent = (r.i + 1) + ' · ' + r.name;
    rEl.appendChild(sp);
  });
  mpSyncCam();
  mpRenderLabel();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
})();
