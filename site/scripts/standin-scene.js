import * as T from 'three';
const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const pm = new T.PMREMGenerator(R);
// Softbox environment: dark room, bright strips
function env(strips, base) {
  const s = new T.Scene(); s.background = new T.Color(base);
  for (const [x, y, z, w, h, i, c = 0xffffff] of strips) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  return pm.fromScene(s, 0.02).texture;
}
const studio = env([[-6, 3, 5, 3.4, 9, 7], [-2.2, 1, 8, 1.6, 9, 2.4], [2.6, 0, 8, .8, 9, 3], [6, 1, 4, 1.4, 9, 9], [0, 8, 1, 9, 3, 3], [0, 0, 9, 5, 2, .8], [-3, -7, 2, 6, 2, 1]], 0x6b6660);
function noise(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const brushed = noise(512, 512, (g, w, h) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 90 + rnd() * 130 | 0; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.fillRect(rnd() * w, rnd() * h, 60 + rnd() * 160, 1); } });
const speck = noise(512, 512, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.28)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });
const tread = noise(512, 1024, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#000'; g.lineWidth = 5;
  for (let y = -40; y < h + 40; y += 32) for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + 16, y + 16); g.lineTo(x + 28, y + 4); g.stroke(); }
  g.fillStyle = '#fff'; for (const y of [120, 520, 880]) g.fillRect(0, y, w, 46);
});
const weave = noise(256, 256, (g, w, h) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = (x + y) % 4 < 2 ? 46 : 22; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(x * 16, y * 16, 16, 16); } }); weave.colorSpace = T.SRGBColorSpace;
const M = (o) => new T.MeshPhysicalMaterial(o);
const chrome = M({ color: 0xd6d6d8, metalness: 1, roughness: .13 });
const steel = M({ color: 0xb9b7b4, metalness: 1, roughness: .42, roughnessMap: brushed });
const satin = M({ color: 0xaaa7a3, metalness: 1, roughness: .5, bumpMap: speck, bumpScale: .25 });
const brass = M({ color: 0xc08a3a, metalness: 1, roughness: .24 });
const black = M({ color: 0x131211, roughness: .3, clearcoat: .9, clearcoatRoughness: .12 });
const rubber = M({ color: 0x242322, roughness: .78, bumpMap: tread, bumpScale: 5 });
const rubberPlain = M({ color: 0x242322, roughness: .75, bumpMap: speck, bumpScale: .6 });
const carbon = M({ map: weave, roughness: .35, clearcoat: 1, clearcoatRoughness: .08 });
const hole = M({ color: 0x050505, roughness: 1, side: T.DoubleSide });
const lathe = (pts, mat, seg = 128) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const G = (...a) => { const g = new T.Group(); a.forEach(x => g.add(x)); return g; };
// Each step gets a crisp shoulder, as on stepped steel
function stepped(len, r0, r1, steps, mat, bore = .82) {
  const p = [[r0 * bore, -len / 2]]; const l = len / steps;
  for (let i = 0; i < steps; i++) { const r = r0 + (r1 - r0) * i / (steps - 1), y = -len / 2 + i * l; p.push([r, y], [r, y + l - .035]); }
  p.push([r1 * bore, len / 2]); p.push([r1 * bore, len / 2 - .6]); return lathe(p, mat);
}
function grip(len = 6.4) {
  const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([.31 + .2 * Math.pow(t, 1.4), -len / 2 + t * len]); }
  const body = lathe(p, rubber);
  const cap = lathe([[.51, len / 2], [.56, len / 2 + .04], [.57, len / 2 + .14], [.5, len / 2 + .22], [.1, len / 2 + .24], [.08, len / 2 + .16], [0, len / 2 + .16]], rubberPlain);
  const lip = lathe([[.24, -len / 2 - .1], [.33, -len / 2 - .1], [.34, -len / 2 + .05], [.31, -len / 2 + .07]], rubberPlain);
  return G(body, cap, lip);
}
function ferrule(rings, h = 2.4, s = 1) {
  const f = t => .62 - .24 * Math.pow(t, 1.7), p = [[.3, 0]];
  for (let i = 0; i <= 50; i++) p.push([f(i / 50), i / 50 * h]); p.push([.3, h], [.29, h - .6]);
  const g = G(lathe(p, black));
  for (const [t, w, m] of rings) g.add(lathe([[f(t) - .02, t * h], [f(t) + .012, t * h + .01], [f(t + w / h) + .012, t * h + w - .01], [f(t + w / h) - .02, t * h + w]], m));
  g.children.forEach(c => c.position.y = -h / 2); g.scale.setScalar(s); return g;
}
function tape() {
  const roll = lathe([[.72, -.42], [1.28, -.42], [1.3, -.4], [1.3, .4], [1.28, .42], [.72, .42], [.72, -.42]], M({ color: 0xe9dcc0, roughness: .72 }));
  const core = lathe([[.62, -.42], [.72, -.42], [.72, .42], [.62, .42], [.62, -.42]], M({ color: 0x8f6b43, roughness: .9 })); return G(roll, core);
}
function hosel() {
  const g = G(lathe([[.34, -1.6], [.62, -1.6], [.62, .7], [.6, .74], [.4, .74], [.38, .3]], steel), lathe([[.36, .3], [.36, .32], [0, .32]], hole));
  for (let i = 0; i < 4; i++) g.add(lathe([[.615, .36 - i * .1], [.628, .37 - i * .1], [.628, .39 - i * .1], [.615, .4 - i * .1]], black)); return g;
}
const tilt = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
const items = {
  shaft: () => tilt(stepped(9.4, .22, .36, 11, chrome), .12, 0, -.16),
  'shaft-tip': () => tilt(G(lathe([[.17, -1.6], [.2, -1.6], [.2, .2], [.25, .24], [.25, 1.5], [.2, 1.5], [.2, 1]], chrome)), .5, 0, .55),
  'shaft-graphite': () => tilt(G(lathe([[.2, -1.9], [.27, -1.9], [.34, 1.9], [.27, 1.9], [.26, 1.2]], carbon), lathe([[.336, 1.1], [.345, 1.11], [.35, 1.24], [.33, 1.25]], brass)), .5, 0, -.6),
  'shaft-cutoff': () => tilt(lathe([[.33, -.6], [.42, -.6], [.42, .6], [.33, .6], [.33, -.6]], steel), .55, .2, .6),
  grip: () => tilt(grip(), .16, .4, -.14),
  'grip-cap': () => tilt(lathe([[.4, -.5], [.56, -.5], [.6, .1], [.68, .16], [.68, .36], [.58, .5], [.14, .52], [.11, .4], [0, .4]], rubberPlain), .85, 0, .35),
  'grip-tape': () => tilt(tape(), 1.05, .1, .4),
  'grip-second': () => tilt(grip(4.6), .3, .9, .75),
  ferrule: () => tilt(ferrule([]), .34, 0, -.2),
  'ferrule-brass': () => tilt(ferrule([[.14, .1, brass], [.26, .05, brass]], 2), .55, 0, .55),
  'ferrule-ring': () => tilt(lathe([[.5, -.14], [.68, -.14], [.7, -.1], [.7, .1], [.68, .14], [.5, .14], [.5, -.14]], brass), 1.05, 0, .35),
  'ferrule-hosel': () => tilt(hosel(), .75, 0, -.5),
};
function shootItem(n) {
  const s = new T.Scene(); s.environment = studio; s.add(items[n]());
  const k = new T.DirectionalLight(0xffffff, 2); k.position.set(-3, 5, 6); s.add(k);
  R.setSize(1400, 2000); R.setClearColor(0, 0); R.toneMappingExposure = 1.05;
  const c = new T.PerspectiveCamera(20, .7, .1, 100); const b = new T.Box3().setFromObject(s.children[0]), z = b.getSize(new T.Vector3()), m = b.getCenter(new T.Vector3());
  const d = Math.max(z.y, z.x / .7) / 2 / Math.tan(Math.PI / 18) * 1.12 + z.z / 2; c.position.set(m.x, m.y, m.z + d); c.lookAt(m);
  R.render(s, c); return R.domElement.toDataURL('image/png');
}
window.names = [...Object.keys(items)];
window.shoot = shootItem;
window.ready = true;
