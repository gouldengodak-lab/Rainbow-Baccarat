// The table in real 3D (three.js / WebGL): the padded rail's side, the wood trim band with its studs, the apron, the
// turned pedestal on four claw feet, and the carpet and shadow on the floor. The felt on top (with everything you play
// on) stays as page elements drawn over this canvas; both use the same camera, so they line up exactly.
// Scene units are the game's table units: x right, y towards you across the felt, z up; the felt is z = 0.
// Built by tools/build.mjs into js/table3d.js, which sets window.RB3D (game.ts falls back to its flat drawing without it).
import {
  WebGLRenderer, Scene, Camera, Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute, LatheGeometry,
  TubeGeometry, SphereGeometry, TorusGeometry, CylinderGeometry, CircleGeometry, PMREMGenerator, QuadraticBezierCurve3, Vector2, Vector3, Matrix4, CanvasTexture,
  TextureLoader, Texture, RepeatWrapping, SRGBColorSpace, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight,
  DirectionalLight, PointLight, ACESFilmicToneMapping, Shape, ShapeGeometry, DoubleSide
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type T3 = { A: number; P: number; PX: number; PY: number; R: number; CY: number; TOP: number; SIDE: number; BAND: number; FLOOR: number };
type Cam = { A: number; k: number; tx: number; ty: number; W: number; H: number };
type Floor = { back: number; near: number; front: number; half: number; tile: number; carpet: string };
type Opts = { T: T3; cam: Cam; rail: number[]; floor: Floor; cups?: number[][] };

let renderer: WebGLRenderer = null, scene: Scene, camera: Camera, root: Group, built = '', failed = false;
let railMat: MeshStandardMaterial, carpetTex: Texture = null, carpetUrl = '', last: Opts = null;
const floorMats: { carpet: MeshBasicMaterial; haze: MeshBasicMaterial } = { carpet: null, haze: null };

// The rail's outer edge, pulled in by `inset`: a closed D, as a real table is built. The front is the half circle and
// straight sides (as mp3dRim in game.ts); the rail then turns round two rounded back corners and runs straight along
// the dealer's side, behind the felt's back edge. Starts and ends in the middle of the back.
const FELT_BACK = 320, RAIL_W = 168, CORNER = 240;   // felt's back edge (the rail's inner edge there); rail width; outer corner radius
function rim(T: T3, inset: number): number[][] {
  const r = T.R - inset, yb = FELT_BACK - RAIL_W + inset, rc = CORNER - inset, pts: number[][] = [];
  const xl = T.PX - r, xr = T.PX + r, step = 60;
  for (let x = T.PX; x > xl + rc; x -= step) pts.push([x, yb]);
  for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 - i * Math.PI / 2 / 10; pts.push([xl + rc + rc * Math.cos(t), yb + rc + rc * Math.sin(t)]); }
  for (let y = yb + rc + step; y < T.CY; y += step) pts.push([xl, y]);
  for (let i = 0; i <= 72; i++) { const t = Math.PI - i * Math.PI / 72; pts.push([T.PX + r * Math.cos(t), T.CY + r * Math.sin(t)]); }
  for (let y = T.CY - step; y > yb + rc; y -= step) pts.push([xr, y]);
  for (let i = 0; i <= 10; i++) { const t = 0 - i * Math.PI / 2 / 10; pts.push([xr - rc + rc * Math.cos(t), yb + rc + rc * Math.sin(t)]); }
  for (let x = xr - rc - step; x > T.PX; x -= step) pts.push([x, yb]);
  pts.push([T.PX, yb]);
  return pts;
}
// a skin round the table's edge: one ring of the rim per [inset, z] step of `prof`, stitched together
function edgeSkin(T: T3, prof: number[][], vs?: number[], tile?: number): BufferGeometry {
  const rings = prof.map(function(p) { return rim(T, p[0]).map(function(q) { return [q[0], q[1], p[1]]; }); });
  const n = rings[0].length, pos: number[] = [], idx: number[] = [];
  if (vs) {   // u: distance round the middle of the rail top, in tiles
    const mid = rim(T, RAIL_W / 2), uv: number[] = [], us = [0];
    for (let i = 1; i < n; i++) us.push(us[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
    rings.forEach(function(r, j) { for (let i = 0; i < n; i++) uv.push(us[i] / tile, vs[j]); });
    (rings as any).uv = uv;
  }
  rings.forEach(function(r) { r.forEach(function(q) { pos.push(q[0], q[1], q[2]); }); });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if ((rings as any).uv) g.setAttribute('uv', new Float32BufferAttribute((rings as any).uv, 2));
  return g;
}
function gradTex(stops: number[][], rows: number, alphaOnly: boolean): CanvasTexture {   // stops: [v 0..1, value 0..1]
  const cv = document.createElement('canvas'); cv.width = 1; cv.height = rows;
  const cx = cv.getContext('2d'), im = cx.createImageData(1, rows);
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1); let a = stops[stops.length - 1][1];
    for (let s = 1; s < stops.length; s++) if (v <= stops[s][0]) { const p = stops[s - 1], q = stops[s], t = (v - p[0]) / Math.max(1e-6, q[0] - p[0]); a = p[1] + (q[1] - p[1]) * t; break; }
    const c = Math.round(Math.max(0, Math.min(1, a)) * 255);
    if (alphaOnly) { im.data[r * 4] = im.data[r * 4 + 1] = im.data[r * 4 + 2] = c; im.data[r * 4 + 3] = 255; }
    else { im.data[r * 4] = 16; im.data[r * 4 + 1] = 11; im.data[r * 4 + 2] = 6; im.data[r * 4 + 3] = c; }   // warm dark haze
  }
  cx.putImageData(im, 0, 0);
  const t = new CanvasTexture(cv); t.flipY = false; return t;   // row 0 = v 0 (the floor's far edge)
}
function radialTex(): CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d');
  const g = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(.6, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g; cx.fillRect(0, 0, 128, 128); return new CanvasTexture(cv);
}
function woodTex(): CanvasTexture {   // warm wood, light at the top of the band, dark underneath, with a faint grain
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const cx = cv.getContext('2d');
  const g = cx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#e0b878'); g.addColorStop(.45, '#b7864a'); g.addColorStop(1, '#6f4a24');
  cx.fillStyle = g; cx.fillRect(0, 0, 256, 64);
  let s = 77; const rnd = function() { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 40; i++) { cx.strokeStyle = 'rgba(60,30,10,' + (0.05 + rnd() * 0.08).toFixed(3) + ')'; cx.lineWidth = 1 + rnd() * 2; const y = rnd() * 64; cx.beginPath(); cx.moveTo(0, y); cx.bezierCurveTo(80, y + rnd() * 6 - 3, 170, y + rnd() * 6 - 3, 256, y); cx.stroke(); }
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; return t;
}
// band UVs: u runs round the table (repeating), v down the band
function bandUV(g: BufferGeometry, rings: number, n: number, rep: number) {
  const uv: number[] = [];
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) uv.push(i / (n - 1) * rep, j / (rings - 1));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

function build(T: T3, cups: number[][]) {
  if (root) { scene.remove(root); root.traverse(function(o: any) { if (o.geometry) o.geometry.dispose(); }); }
  root = new Group(); root.matrixAutoUpdate = false; scene.add(root);
  const zU = -(T.SIDE + T.BAND), zF = -T.FLOOR, y0 = (T.TOP + T.CY + T.R) / 2;
  // the padded rail, all the way round, in slate-grey leather: from the felt's edge it swells up into a padded crown,
  // rolls over the outside and tucks back under to the trim
  railMat = new MeshStandardMaterial({ map: leatherTex(false), normalMap: leatherTex(true), normalScale: new Vector2(0.55, 0.55), roughness: 0.5, metalness: 0.0, side: DoubleSide });
  { const prof = [[RAIL_W, 0], [RAIL_W - 6, 9], [RAIL_W - 20, 21], [RAIL_W - 42, 31], [RAIL_W - 70, 36], [RAIL_W - 100, 35], [RAIL_W - 128, 28], [RAIL_W - 150, 16], [RAIL_W - 162, 2], [2, -12], [-3, -28], [-5, -46], [-3, -64], [4, -80], [12, -T.SIDE]];
    const vs: number[] = [0]; for (let j = 1; j < prof.length; j++) vs.push(vs[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]) / 300);
    root.add(new Mesh(edgeSkin(T, prof, vs, 300), railMat)); }
  // brass cup holders set into the crown of the rail
  if (cups) { const brass = new MeshStandardMaterial({ color: 0xd9ab45, roughness: 0.25, metalness: 1.0 }), hole = new MeshBasicMaterial({ color: 0x060504 });
    cups.forEach(function(q) {
      const rimM = new Mesh(new TorusGeometry(48, 9, 10, 32), brass); rimM.position.set(q[0], q[1], 34); root.add(rimM);
      const cupM = new Mesh(new CylinderGeometry(44, 40, 60, 28, 1, true), brass); cupM.rotation.x = Math.PI / 2; cupM.position.set(q[0], q[1], 6); root.add(cupM);
      const bot = new Mesh(new CircleGeometry(42, 28), hole); bot.position.set(q[0], q[1], 37); root.add(bot);   // the cup's dark inside, seen from above
    }); }
  // trim band (wood) with a row of studs
  { const prof = [[12, -T.SIDE], [14, -T.SIDE - 6], [14, zU + 6], [18, zU]], g = edgeSkin(T, prof);
    bandUV(g, prof.length, rim(T, 0).length, 18);
    root.add(new Mesh(g, new MeshStandardMaterial({ map: woodTex(), roughness: 0.38, metalness: 0.08, side: DoubleSide })));
    const pts = rim(T, 12).filter(function(q, i) { return i % 2 === 0; });
    const studs = new InstancedMesh(new SphereGeometry(15, 12, 8), new MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.25, metalness: 0.85 }), pts.length);
    const m = new Matrix4(), zs = -T.SIDE - T.BAND * 0.5;
    pts.forEach(function(q, i) { m.makeScale(1, 1, 1).setPosition(q[0], q[1], zs); studs.setMatrixAt(i, m); });
    root.add(studs); }
  // apron under the trim, and the underside closing it off
  const dark = new MeshStandardMaterial({ color: 0x0e0d0c, roughness: 0.8, side: DoubleSide });
  root.add(new Mesh(edgeSkin(T, [[18, zU], [70, zU], [70, zU - 40]]), dark));
  { const r = rim(T, 70), sh = new Shape(r.map(function(q) { return new Vector2(q[0], q[1]); }));
    const g = new ShapeGeometry(sh); g.translate(0, 0, zU - 40); root.add(new Mesh(g, dark)); }
  // the column: a turned post, wider at the top and at the base (lathe round the vertical axis)
  const black = new MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.32, metalness: 0.55, side: DoubleSide });
  { const prof = [[0, zU - 10], [230, zU - 10], [150, zU - 90], [120, zU - 300], [150, zF + 420], [210, zF + 300], [250, zF + 230], [170, zF + 200], [0, zF + 200]];
    const g = new LatheGeometry(prof.map(function(q) { return new Vector2(q[0], q[1]); }).reverse(), 40);
    g.rotateX(Math.PI / 2); g.translate(T.PX, y0, 0); root.add(new Mesh(g, black)); }
  // four cabriole legs: thick at the hub, tapering to the ankle, each ending in a ball foot
  [-1, 1].forEach(function(sx) { [-1, 1].forEach(function(sy) {
    const hub = new Vector3(T.PX + sx * 120, y0 + sy * 90, zF + 230), knee = new Vector3(T.PX + sx * 520, y0 + sy * 330, zF + 170), toe = new Vector3(T.PX + sx * 760, y0 + sy * 470, zF + 40);
    const curve = new QuadraticBezierCurve3(hub, knee, toe), S = 24, RS = 14;
    const g = new TubeGeometry(curve, S, 1, RS, false), p = g.getAttribute('position');
    for (let i = 0; i <= S; i++) {
      const u = i / S, c = curve.getPointAt(u), w = (130 - 70 * u + 25 * Math.sin(Math.PI * u)) / 2;
      for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * w, c.y + (p.getY(k) - c.y) * w, c.z + (p.getZ(k) - c.z) * w); }
    }
    g.computeVertexNormals(); root.add(new Mesh(g, black));
    const ball = new Mesh(new SphereGeometry(62, 20, 14), black); ball.position.set(toe.x, toe.y, zF + 62); root.add(ball);
  }); });
  // the kick rail: a brass foot ring round the base at ankle height, held off the column on four brass arms
  { const brass = new MeshStandardMaterial({ color: 0xd9ab45, roughness: 0.22, metalness: 1.0 });
    const RR = 1000, zk = zF + 300, cyk = y0;
    const ring = new Mesh(new TorusGeometry(RR, 24, 14, 120), brass); ring.position.set(T.PX, cyk, zk); root.add(ring);
    [0, 1, 2, 3].forEach(function(i) {
      const a = Math.PI / 4 + i * Math.PI / 2, r0 = 200, ca = Math.cos(a), sa = Math.sin(a);
      const arm = new Mesh(new CylinderGeometry(16, 16, RR - r0, 12), brass);
      arm.position.set(T.PX + ca * (RR + r0) / 2, cyk + sa * (RR + r0) / 2, zk);
      arm.rotation.z = a - Math.PI / 2; root.add(arm);
      const col = new Mesh(new CylinderGeometry(30, 30, 16, 16), brass); col.position.set(T.PX + ca * RR, cyk + sa * RR, zk); col.rotation.z = a - Math.PI / 2; root.add(col);
    }); }
  // shadow pooled on the floor under the table
  { const g = new BufferGeometry(), cx = T.PX, cy = y0 + 120, rx = T.R * 1.05, ry = T.R * 0.8, z = zF + 2;
    g.setAttribute('position', new Float32BufferAttribute([cx - rx, cy - ry, z, cx + rx, cy - ry, z, cx - rx, cy + ry, z, cx + rx, cy + ry, z], 3));
    g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    const m = new Mesh(g, new MeshBasicMaterial({ map: radialTex(), transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide }));
    m.renderOrder = 2; root.add(m); }
}
function buildFloor(T: T3, F: Floor) {
  const old = root.getObjectByName('floor'); if (old) { root.remove(old); old.traverse(function(o: any) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.alphaMap) o.material.alphaMap.dispose(); if (o.material && o.material.map && o.material.map !== carpetTex) o.material.map.dispose(); }); }
  const grp = new Group(); grp.name = 'floor'; root.add(grp);
  const z = -T.FLOOR, x0 = T.PX - F.half, x1 = T.PX + F.half, len = F.front - F.back;
  const quad = function(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([x0, F.back, z, x1, F.back, z, x0, F.front, z, x1, F.front, z], 3));
    g.setAttribute('uv', new Float32BufferAttribute([0, 0, 2 * F.half / F.tile, 0, 0, len / F.tile, 2 * F.half / F.tile, len / F.tile], 2));
    g.setAttribute('uv1', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]); return g;
  };
  // the carpet fades in from nothing where it runs under the casino photo, solid by the photo's floor line
  const L = Math.max(1, F.near - F.back) / len;
  const alpha = gradTex([[0, 0], [L * 0.55, 0.55], [L, 1], [1, 1]], 512, true); alpha.channel = 1;
  if (carpetUrl !== F.carpet) { carpetUrl = F.carpet; carpetTex = new TextureLoader().load(F.carpet, function() { if (last) draw(last); }); carpetTex.colorSpace = SRGBColorSpace; carpetTex.wrapS = carpetTex.wrapT = RepeatWrapping; carpetTex.anisotropy = 4; }
  floorMats.carpet = new MeshBasicMaterial({ map: carpetTex, alphaMap: alpha, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide });
  const c = new Mesh(quad(), floorMats.carpet); c.renderOrder = 0; grp.add(c);
  // the far part dims into the room's warm haze, as the photo's floor does
  const haze = gradTex([[0, .85], [L * 1.2, .55], [L * 2.6, .15], [Math.min(1, L * 4), 0], [1, 0]], 512, false); haze.channel = 1;
  floorMats.haze = new MeshBasicMaterial({ map: haze, alphaMap: alpha, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide });   // (and fades in with the carpet)
  const hm = new Mesh(quad(), floorMats.haze); hm.renderOrder = 1; grp.add(hm);
}

// Leather: slate grey with a fine pebbled grain (and the grain's bumps as a normal map, so the light picks it out)
let leatherH: HTMLCanvasElement = null;
function leatherTex(normal: boolean): CanvasTexture {
  const N = 256;
  if (!leatherH) {   // height map: soft pebbles, tiling
    leatherH = document.createElement('canvas'); leatherH.width = leatherH.height = N; const cx = leatherH.getContext('2d');
    cx.fillStyle = '#808080'; cx.fillRect(0, 0, N, N);
    let s = 9001; const rnd = function() { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * N, y = rnd() * N, r = 1.5 + rnd() * 3.2, v = Math.round(110 + rnd() * 90);
      [-N, 0, N].forEach(function(ox) { [-N, 0, N].forEach(function(oy) {
        const g = cx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',.9)'); g.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(x + ox, y + oy, r, 0, 7); cx.fill();
      }); });
    }
  }
  const src = leatherH.getContext('2d').getImageData(0, 0, N, N).data, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d'), im = cx.createImageData(N, N), h = function(x, y) { return src[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4;
    if (normal) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * 2.2, dy = (h(x, y + 1) - h(x, y - 1)) * 2.2, l = Math.hypot(dx, dy, 1);
      im.data[k] = Math.round((-dx / l * 0.5 + 0.5) * 255); im.data[k + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255); im.data[k + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
    } else {
      const v = h(x, y) - 0.5;   // slate grey, the pebbles a touch lighter, the creases between them darker
      im.data[k] = Math.round(50 + v * 26); im.data[k + 1] = Math.round(58 + v * 28); im.data[k + 2] = Math.round(66 + v * 30);
    }
    im.data[k + 3] = 255;
  }
  cx.putImageData(im, 0, 0);
  const t = new CanvasTexture(cv); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; t.repeat.set(2, 2);
  if (!normal) t.colorSpace = SRGBColorSpace;
  return t;
}

function init(canvas: HTMLCanvasElement): boolean {
  if (renderer) return true;
  if (failed) return false;
  try {
    renderer = new WebGLRenderer({ canvas: canvas, antialias: (window.devicePixelRatio || 1) < 2,   // (sharp screens don't need it, and it costs phone memory)
      alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  } catch (e) { failed = true; return false; }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new Scene(); camera = new Camera();
  try { const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose(); } catch (e) {}   // reflections for the brass and the studs
  scene.add(new HemisphereLight(0xfff1dc, 0x1a1208, 1.1));
  const key = new DirectionalLight(0xffe6c0, 2.2); key.position.set(0.2, 0.9, 1.4); scene.add(key);   // (in camera space: above and in front)
  const fill = new DirectionalLight(0xb8c8ff, 0.5); fill.position.set(-1, 0.2, 0.6); scene.add(fill);
  const over = new PointLight(0xfff0d0, 1.4, 0, 0); over.position.set(0, 600, -3500); scene.add(over);   // the light hanging over the table
  canvas.addEventListener('webglcontextlost', function(e) { e.preventDefault(); }, false);
  canvas.addEventListener('webglcontextrestored', function() { built = ''; if (last) draw(last); }, false);
  return true;
}

// draw the table for this camera (the same camera as mp3dPt in game.ts)
function draw(o: Opts): boolean {
  const canvas = document.getElementById('mp-gl') as HTMLCanvasElement;
  if (!canvas || !init(canvas)) return false;
  last = o;
  const T = o.T, c = o.cam, W = Math.max(1, Math.round(c.W)), H = Math.max(1, Math.round(c.H));
  const key = JSON.stringify(T) + JSON.stringify(o.cups || []);
  if (built !== key) { build(T, o.cups); built = key; buildFloor(T, o.floor); (root as any)._f = JSON.stringify(o.floor); }
  else if ((root as any)._f !== JSON.stringify(o.floor)) { buildFloor(T, o.floor); (root as any)._f = JSON.stringify(o.floor); }
  // table -> camera space: about the pivot, tilt by A, the eye P in front. Screen x = tx + k*P*X/(-Z), y = ty - k*P*Y/(-Z).
  const a = T.A * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  root.matrix.set(
    1, 0, 0, -T.PX,
    0, -ca, sa, T.PY * ca,
    0, sa, ca, -T.PY * sa - T.P,
    0, 0, 0, 1);
  root.matrixWorldNeedsUpdate = true;
  const f = c.k * T.P, n = 200, fr = 60000;
  camera.projectionMatrix.set(
    2 * f / W, 0, 1 - 2 * c.tx / W, 0,
    0, 2 * f / H, 2 * c.ty / H - 1, 0,
    0, 0, -(fr + n) / (fr - n), -2 * fr * n / (fr - n),
    0, 0, -1, 0);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
  if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) renderer.setSize(W, H, false);   // (resizing reallocates the canvas)
  renderer.render(scene, camera);
  return true;
}
(window as any).RB3D = { draw: draw };
