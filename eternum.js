// ETERNUM · motor de Oryn e Thessa (Capítulos 5 e 6) · versão 2.1.0
// © 2026 João Daniel F. Moura. Todos os direitos reservados.

{
const $ = id => document.getElementById(id);
if (!window.THREE) { document.getElementById('splashMsg').textContent = 'Não foi possível carregar o 3D. Verifique a internet e aperte F5.'; $('go').textContent = 'Não foi possível carregar o 3D'; $('loadNote').textContent = 'Verifique a internet e recarregue a página.'; throw new Error('three.js não carregou'); }
// ---------- verificação do 3D (WebGL) ----------
{ let ok = false; try { const t = document.createElement('canvas'); ok = !!(window.WebGLRenderingContext && (t.getContext('webgl2') || t.getContext('webgl'))); } catch (_) {}
  if (!ok) { document.getElementById('splashMsg').textContent = 'Este aparelho ou navegador não liberou o 3D (WebGL). Use o Chrome, Edge ou Safari atualizados e ative a aceleração de hardware.'; const g = document.getElementById('go'); if (g) g.textContent = 'O 3D não está disponível'; throw new Error('WebGL indisponível'); } }
// ---------- cópia de segurança do checkpoint (antes de qualquer atualização) ----------
try { const sv = localStorage.getItem('eternum_save_v1'); if (sv && !localStorage.getItem('eternum_save_backup_v1')) localStorage.setItem('eternum_save_backup_v1', sv); } catch (_) {}


// ---------- utilidades ----------
const rng = (s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(20261206);
const R = (a, b) => a + rng() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// ---------- mundo (unidades = metros) ----------
const WORLD = 320, SHIP = { x: 150, z: 165 }, MONO = { x: 242, z: 76 }, HOME = { x: 215, z: 195 };
const SEQ = [2, 0, 3, 1], NOTES = [392, 494, 587, 659];
const DAY = 1200, MOONP = 100, ALIGN_AT = 95; // um dia inteiro dura 20 minutos reais
const lakes = [{ x: 115, z: 115, rx: 21, rz: 13 }, { x: 205, z: 235, rx: 26, rz: 15 }, { x: 70, z: 220, rx: 16, rz: 22 }, { x: 270, z: 150, rx: 15, rz: 11 }];
const lakeK = p => Math.min(...lakes.map(l => ((p.x - l.x) / l.rx) ** 2 + ((p.z - l.z) / l.rz) ** 2));
const inLake = p => lakeK(p) < 1;
const hgt = (x, z) => {
  let h = 1.4 * Math.sin(x * .05) * Math.cos(z * .045) + .9 * Math.sin((x + z) * .023) + .35 * Math.sin(x * .17 + z * .11);
  const k = lakeK({ x, z }); if (k < 1.6) h = lerp(-2.2, h, clamp((k - .55) / 1.05, 0, 1));
  const edge = Math.min(x, z, WORLD - x, WORLD - z); if (edge < 14) h += (14 - edge) * .9;
  return h;
};
const clearings = [{ ...SHIP, r: 22 }, { ...MONO, r: 22 }, { ...HOME, r: 30 }];
const trees = [];
for (let i = 0; i < 1200 && trees.length < 230; i++) {
  const t = { x: R(8, WORLD - 8), z: R(8, WORLD - 8), r: R(3.4, 6.5), h: R(0, TAU), s: R(.85, 1.25) };
  if (lakeK(t) < 1.3 || clearings.some(c => d2(c, t) < c.r) || trees.some(o => d2(o, t) < o.r + t.r * .6)) continue;
  trees.push(t);
}
const freeSpot = p => !inLake(p) && !trees.some(t => d2(t, p) < 4);
const items = [];
for (let i = 0, n = 0; n < 16 && i < 3000; i++) { const p = { x: R(30, WORLD - 30), z: R(30, WORLD - 30) }; if (!freeSpot(p) || d2(p, SHIP) < 16) continue; items.push({ ...p, k: 'f', got: false }); n++; }
items.push({ x: SHIP.x - 15, z: SHIP.z + 9, k: 'f', got: false }, { x: SHIP.x + 17, z: SHIP.z - 6, k: 'f', got: false });
for (let i = 0, n = 0; n < 9 && i < 3000; i++) { const a = R(0, TAU), d = R(6, 30), p = { x: HOME.x + Math.cos(a) * d, z: HOME.z + Math.sin(a) * d }; if (!freeSpot(p)) continue; items.push({ ...p, k: 'c', got: false }); n++; }
const pillars = [0, 1, 2, 3].map(i => ({ x: MONO.x + Math.cos(i * TAU / 4 + TAU / 8) * 11, z: MONO.z + Math.sin(i * TAU / 4 + TAU / 8) * 11, i, lit: 0 }));
const herd = Array.from({ length: 9 }, () => ({ x: HOME.x + R(-18, 18), z: HOME.z + R(-18, 18), vx: 0, vz: 0, a: R(0, TAU), w: R(0, 10), ph: R(0, TAU) }));
const stalk = Array.from({ length: 5 }, (_, i) => { const a = i * TAU / 5 + .3; const x = SHIP.x + Math.cos(a) * 85, z = SHIP.z + Math.sin(a) * 85; return { x, z, hx: x, hz: z, vx: 0, vz: 0, flee: 0, cd: 0, hp: 3, dead: 0, hit: 0 }; });

// ---------- estado ----------
const P = { x: SHIP.x + 7, z: SHIP.z + 9, y: 0, vy: 0, face: 0, energy: 100, batt: 100, lamp: false, f: 0, c: 0, walk: 0, moving: 0 };
let gt = 1000, real = 0, stage = 0, scanner = false, input = [], awake = false, done = false, paused = true, muted = false;
let camYaw = Math.PI * .85, camDist = 10, camPitch = .32;
const keys = {};
const opts = (() => { try { return Object.assign({ bright: 1.25, hq: true }, JSON.parse(localStorage.getItem('eternum_opts') || '{}')); } catch (e) { return { bright: 1.25, hq: true }; } })();
const saveOpts = () => { try { localStorage.setItem('eternum_opts', JSON.stringify(opts)); } catch (e) {} };
const disc = [
  { id: 'nave', t: 'A Lumen caiu em Oryn', d: 'O casco aguenta, mas o scanner queimou. Precisamos de ferrita (rochas cinzentas) e cristais de ressonância (azuis) para consertá-lo.' },
  { id: 'lumi', t: 'Lumivagos seguem a luz', d: 'Herbívoros gentis que comem esporos luminosos. Andam em bando perto de onde crescem os cristais e se aproximam da lanterna.' },
  { id: 'espi', t: 'Espinheiros temem a luz', d: 'Predadores pequenos que só caçam no escuro. A lanterna forte os espanta.' },
  { id: 'luas', t: 'Ari e Teo se alinham', d: 'As duas luas de Oryn se encontram no céu de tempos em tempos. Segurar Z faz o tempo passar mais rápido.' },
  { id: 'canto', t: 'Os cristais cantam no alinhamento', d: 'Quando as luas se alinham, os quatro cristais em volta do monólito tocam suas notas numa ordem fixa.' },
  { id: 'reg', t: 'O monólito registrou a Lumen', d: 'A pedra guarda uma imagem da nossa nave pousando aqui. ECO calcula que a gravação tem cerca de 12.000 anos.' }
];
const known = new Set();

// ---------- moeda TEMPO: 86.400 segundos por dia ----------
const DAYSEC = 86400, TSCALE = DAYSEC / DAY; // cada segundo real = 576 segundos de Oryn
const secOfDay = () => ((((gt % DAY) + DAY) % DAY) / DAY * DAYSEC + 43200) % DAYSEC;
const fmtT = v => Math.round(v).toLocaleString('pt-BR');
const fmtClock = x => String(Math.floor(x / 3600)).padStart(2, '0') + ':' + String(Math.floor(x % 3600 / 60)).padStart(2, '0');
const fmtH = v => v >= 3600 ? (Math.round(v / 360) / 10).toLocaleString('pt-BR') + ' h' : Math.round(v / 60) + ' min';
const CHALL = [{ id: 'fe', t: 'Colete 4 ferritas', n: 4 }, { id: 'cr', t: 'Colete 3 cristais', n: 3 }, { id: 'es', t: 'Disperse 2 Espinheiros', n: 2 }, { id: 'di', t: 'Faça 1 descoberta', n: 1 }, { id: 'mi', t: 'Conclua 1 etapa da missão', n: 1 }, { id: 'za', t: 'Negocie com Zarik', n: 1 }, { id: 'cf', t: 'Destrua 3 Devoradores de Tempo', n: 3 }];
const T = { ch: null, day: 1, start: 0, bal: 0, inv: 0, gain: 0, lost: 0, waste: 0, lastSec: 0, lastStage: 0, freeze: 0, tired: false };
T.start = T.bal = DAYSEC - secOfDay(); T.lastSec = secOfDay();
const tstore = (() => { try { const v = JSON.parse(localStorage.getItem('eternum_time_v1') || 'null'); if (v && Array.isArray(v.hist)) return v; } catch (e) {} return { ess: 0, best: null, hist: [] }; })();
const saveT = () => { try { localStorage.setItem('eternum_time_v1', JSON.stringify(tstore)); } catch (e) {} };
const newChallenge = () => { let c = CHALL[(T.day - 1) % CHALL.length]; if ((c.id === 'cr' && items.filter(i => i.k === 'c' && !i.got).length < c.n) || (c.id === 'fe' && items.filter(i => i.k === 'f' && !i.got).length < c.n) || (c.id === 'di' && known.size >= 6)) c = CHALL[2]; T.ch = { ...c, have: 0, done: false }; };
const chProg = id => { const c = T.ch; if (!c || c.done || c.id !== id) return; c.have++; if (c.have >= c.n) { c.done = true; tGain(21600, 'Desafio do dia completo!'); say('<b>Desafio do dia completo!</b> +6 horas. E o tempo que sobrar hoje fica guardado para amanhã.', 8); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .2, .5, 'triangle'), i * 110)); } };
const tpop = (txt, col) => { const d = document.createElement('div'); d.className = 'tp'; d.style.color = col; d.textContent = txt; const box = document.getElementById('tpops'); box.prepend(d); while (box.children.length > 4) box.lastChild.remove(); setTimeout(() => d.classList.add('out'), 2200); setTimeout(() => d.remove(), 3100); };
const tSpend = (v, why, waste) => { v = Math.min(v, T.bal); if (v <= 0) return 0; T.bal -= v; if (waste) T.waste += v; else T.inv += v; if (why) tpop('−' + fmtT(v) + ' s · ' + why, '#ffc26b'); return v; };
const tGain = (v, why) => { T.bal += v; T.gain += v; tpop('+' + fmtT(v) + ' s · ' + why, '#7dffb0'); };
const tLose = (v, why) => { v = Math.min(v, T.bal); T.bal -= v; T.lost += v; tpop('−' + fmtT(v) + ' s · ' + why, '#ff7a8a'); };
const GRADES = [[.8, 'S', '#ffc35a'], [.6, 'A', '#7dffb0'], [.4, 'B', '#62d8ff'], [.2, 'C', '#c8c4e8'], [0, 'D', '#ff7a8a']];
const ECO_TIME = ['O tempo não volta. Mas pode ser bem usado.', 'Todo dia tem 86.400 segundos para todo mundo. O que muda é o que fazemos com eles.', 'Os Vahl mediam o tempo. Os Ondari sonham com ele. Nós só podemos usá-lo.', 'Segundos parados também são segundos gastos.', 'Quem entende o tempo não corre contra ele.'];
let repT = 0;
const showReport = (r, ess, g, best) => {
  const el = document.getElementById('report');
  el.innerHTML = `<span class="gr" style="color:${g[2]}">${g[1]}</span><h3>Fim do Dia ${r.day}</h3><div class="small">Aproveitamento do tempo: <b>${r.score}%</b>${best ? ' · <b style="color:#ffc35a">Novo recorde!</b>' : ''}</div>
  <table><tr><td style="color:#ffc26b">Bem usado</td><td>${fmtT(r.inv)} s</td></tr><tr><td style="color:#7dffb0">Ganho</td><td>+${fmtT(r.gain)} s</td></tr><tr><td style="color:#ff7a8a">Perdido</td><td>−${fmtT(r.lost)} s</td></tr><tr><td style="color:#9d97c7">Desperdiçado</td><td>${fmtT(r.waste)} s</td></tr></table>
  <div><b style="color:#c08bff">+${ess} Essências do Tempo</b> <span class="small">(total ${tstore.ess})</span></div><div class="small" style="margin-top:6px">${r.chDone ? `Desafio "${r.chT}" completo ✔ · <b style="color:#7dffb0">${fmtT(r.carry)} s guardados para amanhã</b>` : `Desafio "${r.chT}" não completado: o tempo que sobrou foi perdido.`}</div><q>ECO: ${ECO_TIME[(r.day - 1) % ECO_TIME.length]}</q><div class="small" style="margin-top:6px">O tempo de hoje zerou. Novo dia: 86.400 segundos.</div>`;
  el.classList.add('on'); document.getElementById('keys').style.opacity = 0; clearTimeout(repT); repT = setTimeout(() => { el.classList.remove('on'); document.getElementById('keys').style.opacity = 1; }, 11000);
  [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, .14, .5, 'sine'), i * 120));
};
const endDay = () => {
  const carry = T.ch && T.ch.done ? Math.min(T.bal, 43200) : 0; T.waste += T.bal - carry; const chDone = !!(T.ch && T.ch.done), chT = T.ch ? T.ch.t : '';
  const score = clamp((T.inv + T.gain - T.lost) / Math.max(1, T.start + T.gain), 0, 1), g = GRADES.find(x => score >= x[0]);
  const ess = Math.round(score * 10) + (g[1] === 'S' ? 5 : 0); tstore.ess += ess;
  const rec = { carry: Math.round(carry), chDone, chT, day: T.day, score: Math.round(score * 100), grade: g[1], inv: Math.round(T.inv), gain: Math.round(T.gain), lost: Math.round(T.lost), waste: Math.round(T.waste) };
  tstore.hist.unshift(rec); tstore.hist = tstore.hist.slice(0, 20); const best = !tstore.best || rec.score > tstore.best.score; if (best) tstore.best = rec; saveT();
  showReport(rec, ess, g, best); if (tstore.ess >= 25) setTimeout(() => unlockSkin('mestre', 'Mestre do Tempo desbloqueado'), 3000);
  T.day++; T.start = T.bal = DAYSEC + carry; T.inv = T.gain = T.lost = T.waste = 0; T.tired = false; newChallenge();
};
const pauseTime = () => {
  if (T.freeze > 0 || (world !== 'oryn' && world !== 'thessa')) return;
  if (T.bal < 3600) { say('A <b>Pausa Temporal</b> custa 1 hora (3.600 s) do seu dia. Você não tem tempo suficiente hoje.', 5); return; }
  tSpend(3600, 'Pausa Temporal'); T.freeze = 6; [880, 660, 440].forEach((f, i) => setTimeout(() => tone(f, .18, .5, 'sine'), i * 90));
  say('<b>Pausa Temporal!</b> O mundo congelou por alguns segundos. Os Espinheiros não se mexem.', 4);
};

// ---------- cena 3D ----------
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x8a7fc0, 30, 220);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 600);
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// tons do cel-shading: 3 faixas de luz, como desenho animado
const grad = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.generateMipmaps = false; grad.needsUpdate = true;
const toon = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: 0, ...extra });
const metalM = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .32, metalness: .8, ...extra });
const glowMat = color => new THREE.MeshBasicMaterial({ color });
const inkMat = new THREE.MeshBasicMaterial({ color: 0x120c22, side: THREE.BackSide });
const outline = mesh => mesh; // visual realista: sem contorno de desenho

const hemi = new THREE.HemisphereLight(0xcfc4ff, 0x2a2238, .35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); scene.add(sun); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
// céu realista: degradê, brilho do sol e estrelas
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x3c3a8a) }, hor: { value: new THREE.Color(0xc9b6ff) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(0xfff0d0) }, night: { value: 0 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float night; varying vec3 vDir; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); } void main(){ float y = max(vDir.y, -0.1); vec3 c = mix(hor, top, pow(clamp(y, 0.0, 1.0), 0.55)); float sd = max(dot(normalize(vDir), normalize(sunDir)), 0.0); c += sunCol * (pow(sd, 900.0) * 6.0 + pow(sd, 12.0) * 0.35) * (1.0 - night); vec3 q = floor(vDir * 260.0); float st = step(0.9975, h(q)) * night * smoothstep(0.0, 0.25, y); c += vec3(st); gl_FragColor = vec4(c, 1.0); }' });
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), skyMat); skyDome.renderOrder = -1; scene.add(skyDome);
// luz ambiente vinda do céu (reflexos realistas)
const pmrem = new THREE.PMREMGenerator(renderer); const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
let envRT = null, envT = 99;
const updateEnv = () => { const old = envRT; envRT = pmrem.fromScene(envScene, .04); scene.environment = envRT.texture; if (old) old.dispose(); };
// texturas geradas (sem baixar nada)
const noiseTex = (w, base, spread, blobs, cb) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), d = g.createImageData(w, w);
  for (let i = 0; i < w * w; i++) { const k = base + (Math.random() - .5) * spread; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = k; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0);
  for (let i = 0; i < blobs; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .08})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * w, 4 + Math.random() * w * .08, 0, TAU); g.fill(); }
  if (cb) cb(g, w); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
const groundTex = noiseTex(256, 205, 70, 260); groundTex.repeat.set(70, 70);
const barkTex = noiseTex(128, 190, 50, 0, (g, w) => { for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * .35})`; g.fillRect(x, 0, 1 + Math.random() * 2, w); } }); barkTex.repeat.set(2, 3);
const rockTex = noiseTex(128, 180, 90, 120);
const moonLight = new THREE.DirectionalLight(0x9fc4ff, 0); moonLight.position.set(-80, 120, -40); scene.add(moonLight);

// terreno
const tg = new THREE.PlaneGeometry(WORLD, WORLD, 220, 220); tg.rotateX(-Math.PI / 2); tg.translate(WORLD / 2, 0, WORLD / 2);
const pos = tg.attributes.position, cols = [];
const cA = new THREE.Color(0x3d4a5e), cB = new THREE.Color(0x2f5a4e), cC = new THREE.Color(0x5a4f78), cS = new THREE.Color(0x6e6a64), tmp = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i), h = hgt(x, z); pos.setY(i, h);
  const n = .5 + .5 * Math.sin(x * .09 + Math.sin(z * .07) * 2);
  tmp.copy(cA).lerp(cB, n * .7).lerp(cC, clamp(h / 3, 0, 1) * .4);
  if (h < -.4) tmp.lerp(cS, clamp((-h - .4) / 1.2, 0, 1));
  cols.push(tmp.r, tmp.g, tmp.b);
}
tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: groundTex, roughness: .95, metalness: 0 })); terrain.receiveShadow = true; scene.add(terrain);
// água
const waterMat = new THREE.MeshStandardMaterial({ color: 0x14384a, roughness: .06, metalness: .55, transparent: true, opacity: .88 });
lakes.forEach(l => { const w = new THREE.Mesh(new THREE.CircleGeometry(1, 48), waterMat); w.receiveShadow = true; w.rotation.x = -Math.PI / 2; w.scale.set(l.rx * 1.05, l.rz * 1.05, 1); w.position.set(l.x, -.45, l.z); scene.add(w); });

// grama: milhares de folhas instanciadas
const grassG = new THREE.ConeGeometry(.07, .7, 3); grassG.translate(0, .35, 0);
const grassN = 26000, grass = new THREE.InstancedMesh(grassG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), grassN);
{ const gc = new THREE.Color(), m = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), vv = new THREE.Vector3(), ss = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < grassN * 3 && n < grassN; i++) { const x = R(8, WORLD - 8), z = R(8, WORLD - 8); if (lakeK({ x, z }) < 1.25) continue;
    const k = R(.6, 1.5); m.compose(vv.set(x, hgt(x, z) - .05, z), qq.setFromEuler(e.set(R(-.25, .25), R(0, TAU), R(-.25, .25))), ss.set(k, k * R(.7, 1.6), k)); grass.setMatrixAt(n, m);
    gc.setHSL(R(.42, .5), R(.25, .45), R(.16, .3)); grass.setColorAt(n, gc); n++; }
  grass.count = n; }
grass.receiveShadow = true; scene.add(grass);
// árvores (instanciadas: leves para o computador)
const trunkG = new THREE.CylinderGeometry(.35, .7, 1, 10), crownG = new THREE.IcosahedronGeometry(1, 2), fruitG = new THREE.SphereGeometry(.28, 8, 6);
{ const pa = crownG.attributes.position, vv = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i); const k = 1 + (Math.sin(vv.x * 7.1) * Math.cos(vv.y * 5.3) * Math.sin(vv.z * 6.7)) * .18; pa.setXYZ(i, vv.x * k, vv.y * k, vv.z * k); } crownG.computeVertexNormals(); }
const trunkM = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x5a4a5e, map: barkTex, roughness: .95 }), trees.length);
const crownM = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0x4a3f86, roughness: .85, emissive: 0x1a4a66, emissiveIntensity: .45 }), trees.length * 3);
const fruitMat = glowMat(0x62d8ff), fruitM = new THREE.InstancedMesh(fruitG, fruitMat, trees.length * 5);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), eu = new THREE.Euler();
trees.forEach((t, i) => {
  const y = hgt(t.x, t.z), th = 5 * t.s;
  m4.compose(v.set(t.x, y + th / 2, t.z), q.identity(), sc.set(t.s, th, t.s)); trunkM.setMatrixAt(i, m4);
  q.setFromEuler(eu.set(R(0, 1), t.h, R(0, 1)));
  for (let k = 0; k < 3; k++) { const a = t.h + k * 2.1, off = k ? t.r * .45 : 0; m4.compose(v.set(t.x + Math.cos(a) * off, y + th + t.r * (k ? .35 : .6), t.z + Math.sin(a) * off), q, sc.set(t.r * (k ? .7 : 1), t.r * (k ? .6 : .8), t.r * (k ? .7 : 1))); crownM.setMatrixAt(i * 3 + k, m4); }
  for (let k = 0; k < 5; k++) { const a = t.h + k * TAU / 5; m4.compose(v.set(t.x + Math.cos(a) * t.r * .8, y + th + t.r * (.15 + .3 * (k % 2)), t.z + Math.sin(a) * t.r * .8), q.identity(), sc.set(1, 1, 1)); fruitM.setMatrixAt(i * 5 + k, m4); }
});
trunkM.castShadow = crownM.castShadow = true; trunkM.receiveShadow = crownM.receiveShadow = true;
scene.add(trunkM, crownM, fruitM);
const crownMat = crownM.material;

// itens
const ferG = (() => { const g = new THREE.DodecahedronGeometry(.7, 1), pa = g.attributes.position, vv = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i); const k = 1 + Math.sin(vv.x * 9 + vv.z * 4) * .12; pa.setXYZ(i, vv.x * k, vv.y * k * .8, vv.z * k); } g.computeVertexNormals(); return g; })(), cryG = new THREE.OctahedronGeometry(.6, 0);
const ferMat = new THREE.MeshStandardMaterial({ color: 0x8e8c9c, map: rockTex, roughness: .55, metalness: .55 }), cryMat = new THREE.MeshStandardMaterial({ color: 0x7fe3ff, emissive: 0x2aa8d8, emissiveIntensity: .6 });
items.forEach(it => { const m = new THREE.Mesh(it.k === 'f' ? ferG : cryG, it.k === 'f' ? ferMat : cryMat); outline(m, 1.12); it.y = hgt(it.x, it.z) + (it.k === 'f' ? .4 : 1.1); m.position.set(it.x, it.y, it.z); if (it.k === 'c') m.scale.set(1, 1.7, 1); it.m = m; scene.add(m); });

// nave Lumen
const ship = new THREE.Group();
const hull = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 24), metalM(0xe4def5, { roughness: .28, metalness: .7 })); hull.rotation.x = Math.PI / 2; ship.add(hull);
const wing = new THREE.Mesh(new THREE.BoxGeometry(10, .35, 3), metalM(0xc9c2e0, { roughness: .35, metalness: .75 })); wing.position.set(0, -.6, 1.8); ship.add(wing);
const stripe = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, 4), toon(0xff9f2e)); stripe.position.set(0, 1.3, .8); ship.add(stripe);
const sigCv = document.createElement('canvas'); sigCv.width = 512; sigCv.height = 160; const sigTex = new THREE.CanvasTexture(sigCv);
const paintSig = () => { const g = sigCv.getContext('2d'); g.clearRect(0, 0, 512, 160); g.fillStyle = '#1a1630'; g.font = '64px "Great Vibes", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('João Daniel F. Moura', 256, 84); sigTex.needsUpdate = true; };
paintSig(); if (document.fonts) document.fonts.ready.then(paintSig);
const sigPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.06), new THREE.MeshBasicMaterial({ map: sigTex, transparent: true, depthWrite: false })); sigPlane.rotation.x = -Math.PI / 2; sigPlane.rotation.z = Math.PI; sigPlane.position.set(-3.6, -.41, 2.2); sigPlane.scale.setScalar(.55); ship.add(sigPlane);
const lampMat = glowMat(0xff5d5d), shipLamp = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8), lampMat); shipLamp.position.set(0, 1.6, -1.5); ship.add(shipLamp);
ship.position.set(SHIP.x, hgt(SHIP.x, SHIP.z) + 1.4, SHIP.z); ship.rotation.set(.12, -.7, .18); scene.add(ship);
const smoke = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8d4ea, transparent: true, opacity: .4, depthWrite: false })); m.userData.k = i / 8; scene.add(m); return m; });
const shipLight = new THREE.PointLight(0xffc98a, 0, 26); shipLight.position.set(SHIP.x, hgt(SHIP.x, SHIP.z) + 5, SHIP.z); scene.add(shipLight);

// monólito e cristais cantores
const monoY = hgt(MONO.x, MONO.z);
const monoMat = toon(0x2a2548), mono = outline(new THREE.Mesh(new THREE.BoxGeometry(3.2, 8, 1.4), monoMat), 1.04); mono.position.set(MONO.x, monoY + 4, MONO.z); mono.rotation.y = .5; scene.add(mono);
const glyphMats = [0, 1, 2, 3].map(() => glowMat(0x3c3760));
const glyphGs = [new THREE.TorusGeometry(.35, .08, 6, 20), new THREE.ConeGeometry(.4, .7, 3), new THREE.BoxGeometry(.8, .15, .1), new THREE.BoxGeometry(.6, .6, .1)];
glyphGs.forEach((g, i) => { const m = new THREE.Mesh(g, glyphMats[i]); m.position.set(i % 2 ? .7 : -.7, 1.2 - Math.floor(i / 2) * 1.6, .75); if (i === 1) m.rotation.x = Math.PI / 2; mono.add(m); });
const logoMat = new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('logo_sym.jpg'), transparent: true, opacity: 0 }); const logoFace = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), logoMat); logoFace.position.set(0, .4, .72); mono.add(logoFace);
const glyphMeshes = mono.children.slice();
const ring = new THREE.Mesh(new THREE.RingGeometry(14.5, 15, 64), new THREE.MeshBasicMaterial({ color: 0xa096ff, transparent: true, opacity: .35, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(MONO.x, monoY + .15, MONO.z); scene.add(ring);
const pillarG = new THREE.OctahedronGeometry(1, 0);
pillars.forEach(p => { p.mat = new THREE.MeshStandardMaterial({ color: 0x4fa6c8, emissive: 0x2aa8d8, emissiveIntensity: .2 }); p.m = outline(new THREE.Mesh(pillarG, p.mat), 1.08); p.m.scale.set(1.1, 2.6, 1.1); p.m.position.set(p.x, hgt(p.x, p.z) + 2.6, p.z); scene.add(p.m); });
const monoLight = new THREE.PointLight(0x62d8ff, 0, 40); monoLight.position.set(MONO.x, monoY + 6, MONO.z); scene.add(monoLight);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 160, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.set(MONO.x, monoY + 80, MONO.z); scene.add(beam);

// lumivagos
const lumG = new THREE.SphereGeometry(1, 14, 10), lumBody = toon(0xbff5dc), lumHead = toon(0x5fd3a6), lumGlow = glowMat(0xb4ffe0);
herd.forEach(h => { const g = new THREE.Group(); const b = outline(new THREE.Mesh(lumG, lumBody), 1.06); b.scale.set(.9, .65, 1.3); g.add(b); const hd = outline(new THREE.Mesh(lumG, lumHead), 1.08); hd.scale.setScalar(.5); hd.position.set(0, .35, 1.2); g.add(hd); const tail = new THREE.Mesh(lumG, lumGlow); tail.scale.setScalar(.35); tail.position.set(0, .5, -1.1); g.add(tail); h.g = g; scene.add(g); });

// espinheiros
const spikeG = new THREE.ConeGeometry(.22, 1, 5), eyeMat = glowMat(0xff4d6d), stalkMat = toon(0x150b1d);
stalk.forEach(s => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 0), stalkMat)); for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(spikeG, stalkMat); const a = k * TAU / 10, b = (k % 2 ? .4 : -.2); sp.position.set(Math.cos(a) * .8, .3 + b, Math.sin(a) * .8); sp.lookAt(Math.cos(a) * 3, b * 3 + 1, Math.sin(a) * 3); sp.rotateX(Math.PI / 2); g.add(sp); } [-.25, .25].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), eyeMat); e.position.set(x, .35, .7); g.add(e); }); s.g = g; scene.add(g); });

// ---------- personagens (cada edição pode trazer um novo) ----------
const hero = new THREE.Group(); scene.add(hero);
const mkLimb = (parent, rTop, rBot, len, mat, x, y, endMat, endScale, band) => {
  const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
  const m = outline(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), mat), 1.12); m.position.y = -len / 2; pivot.add(m);
  if (band) { const b = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 1.08, rTop * 1.08, len * .16, 10), band); b.position.y = -len * .35; pivot.add(b); }
  const end = outline(new THREE.Mesh(new THREE.SphereGeometry(rBot * 1.2, 12, 8), endMat), 1.1); end.scale.set(...endScale); end.position.set(0, -len, endScale[2] > 1.2 ? rBot * .6 : 0); pivot.add(end);
  parent.add(pivot); return pivot;
};
// materiais das skins: brilho (glow) e holograma (holo)
const sTrim = (c, sk) => sk.glow ? new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .85 }) : toon(c);
const sSuit = (c, sk) => sk.holo ? new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, transparent: true, opacity: .62 }) : toon(c);
// acessórios 3D das skins
const addAcc = (g, head, sk, d) => {
  const list = sk.acc || [], col = sk.accCol || 0x62d8ff, parts = {};
  const glowC = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9 });
  const add = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  if (list.includes('visor')) { const band = new THREE.Mesh(new THREE.CylinderGeometry(d.headR * 1.03, d.headR * 1.03, .13, 24, 1, true), toon(0x241f36, { side: THREE.DoubleSide })); band.position.y = d.eyeY; head.add(band); [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.CircleGeometry(.11, 16), glowC); l.position.set(s * .17, d.eyeY, d.headR * 1.04); head.add(l); }); }
  if (list.includes('antenas')) { parts.ant = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * d.headR * .45, d.headR * .8, 0); const st = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, .5, 5), toon(0x2a2440)); st.position.y = .25; a.add(st); const tp = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), glowC); tp.position.y = .52; a.add(tp); a.rotation.z = -s * .35; head.add(a); return a; }); }
  if (list.includes('coroa')) { const halo = new THREE.Mesh(new THREE.TorusGeometry(d.headR * .72, .045, 8, 32), glowC); halo.rotation.x = Math.PI / 2; halo.position.y = d.headR + .28; head.add(halo); parts.halo = halo; }
  if (list.includes('ombreiras')) [-1, 1].forEach(s => { const sh = outline(new THREE.Mesh(new THREE.BoxGeometry(.34, .14, .38), sTrim(sk.trim || col, sk)), 1.1); sh.position.set(s * d.shX, d.shY, 0); sh.rotation.z = s * -.35; g.add(sh); });
  if (list.includes('capa')) { const cape = new THREE.Group(); cape.position.set(0, d.shY + .02, d.backZ); const cm = new THREE.Mesh(new THREE.PlaneGeometry(d.shX * 1.7, d.capeH), toon(col, { side: THREE.DoubleSide })); cm.position.y = -d.capeH / 2; cape.add(cm); g.add(cape); parts.cape = cape; }
  if (list.includes('asas')) parts.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .18, d.shY - .05, d.backZ - .05); const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.quadraticCurveTo(.5, .55, 1.15, .45); shp.quadraticCurveTo(.8, .05, 1.0, -.35); shp.quadraticCurveTo(.5, -.2, 0, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(shp), add); m.scale.x = s; w.add(m); w.rotation.y = s * -.5; g.add(w); return w; });
  if (list.includes('aura')) { const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 40), add); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring); parts.aura = ring; }
  return (ts, mv) => {
    if (parts.ant) parts.ant.forEach((a, i) => a.rotation.x = Math.sin(ts * 3 + i) * .15 + (mv ? -.3 : 0));
    if (parts.halo) { parts.halo.rotation.z = ts; parts.halo.position.y = d.headR + .28 + Math.sin(ts * 2) * .04; }
    if (parts.cape) parts.cape.rotation.x = .12 + (mv ? .55 : .05) + Math.sin(ts * 5) * .08;
    if (parts.wings) parts.wings.forEach((w, i) => w.rotation.y = (i ? 1 : -1) * (-.5 - Math.sin(ts * 3) * .25));
    if (parts.aura) { parts.aura.rotation.z = ts * .8; const k = 1 + Math.sin(ts * 3) * .08; parts.aura.scale.set(k, k, 1); }
  };
};
const buildK7 = (sk = {}) => {
  const g = new THREE.Group();
  const fur = toon(sk.fur || 0x8b5a36), furL = toon(sk.furL || 0xd9ae84), red = sSuit(sk.suit || 0xb8452a, sk), gold = sTrim(sk.trim || 0xe8a83a, sk), metal = metalM(sk.metal || 0xbab5cc), ink = toon(0x1a0f0a);
  const torso = outline(new THREE.Mesh(new THREE.CylinderGeometry(.4, .46, .72, 14), red), 1.07); torso.position.y = .98; g.add(torso);
  [-.17, .17].forEach(x => { const s = new THREE.Mesh(new THREE.BoxGeometry(.07, .62, .06), gold); s.position.set(x, .98, .42); s.rotation.x = -.05; g.add(s); });
  const zip = new THREE.Mesh(new THREE.BoxGeometry(.03, .6, .05), metal); zip.position.set(0, .98, .44); g.add(zip);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(.085, 16), toon(0xf2ece0)); patch.position.set(.28, 1.15, .36); patch.rotation.y = .5; g.add(patch);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.33, .07, 8, 20), metal); collar.rotation.x = Math.PI / 2; collar.position.y = 1.36; g.add(collar);
  const head = new THREE.Group(); head.position.y = 1.86; g.add(head);
  head.add(outline(new THREE.Mesh(new THREE.SphereGeometry(.56, 20, 16), fur), 1.05));
  const face = new THREE.Mesh(new THREE.SphereGeometry(.4, 18, 12), furL); face.scale.set(1.15, .85, .55); face.position.set(0, .06, .33); head.add(face);
  const muzzle = outline(new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 12), furL), 1.05); muzzle.scale.set(1.15, .8, .75); muzzle.position.set(0, -.17, .4); head.add(muzzle);
  [-.15, .15].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 8), ink); e.position.set(x, .1, .6); head.add(e); const sh = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 4), glowMat(0xffffff)); sh.position.set(x + .025, .13, .67); head.add(sh); const br = new THREE.Mesh(new THREE.BoxGeometry(.16, .035, .04), toon(0x5a3820)); br.position.set(x, .22, .58); br.rotation.z = x > 0 ? -.15 : .15; head.add(br); });
  [-.05, .05].forEach(x => { const n = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), ink); n.position.set(x, -.08, .66); head.add(n); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.12, .018, 6, 14, Math.PI), ink); smile.rotation.z = Math.PI; smile.position.set(0, -.2, .63); head.add(smile);
  [-1, 1].forEach(s => { const ear = outline(new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .09, 18), fur), 1.08); ear.rotation.z = Math.PI / 2; ear.position.set(s * .56, .02, 0); head.add(ear); const inner = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .05, 16), furL); inner.rotation.z = Math.PI / 2; inner.position.set(s * .61, .02, .02); head.add(inner); });
  const tail = new THREE.Group(); tail.position.set(0, .72, -.42); const tm = outline(new THREE.Mesh(new THREE.TorusGeometry(.32, .065, 8, 18, Math.PI * 1.35), fur), 1.1); tm.rotation.y = Math.PI / 2; tm.position.set(0, .3, -.15); tail.add(tm); g.add(tail);
  const legL = mkLimb(g, .16, .15, .42, red, -.2, .62, fur, [1.1, .75, 1.55], gold), legR = mkLimb(g, .16, .15, .42, red, .2, .62, fur, [1.1, .75, 1.55], gold);
  const armL = mkLimb(g, .12, .1, .58, red, -.52, 1.26, fur, [1, 1, 1], gold), armR = mkLimb(g, .12, .1, .58, red, .52, 1.26, fur, [1, 1, 1], gold);
  const acc = addAcc(g, head, sk, { headR: .56, eyeY: .1, shX: .5, shY: 1.3, backZ: -.46, capeH: 1.05 });
  return { model: g, legL, legR, armL, armR, torso, torsoY: .98, head, anim: (ts, mv) => { tail.rotation.z = Math.sin(ts * (mv ? 8 : 2)) * .35; tail.rotation.x = mv ? -.3 : 0; acc(ts, mv); } };
};
const buildExp = (sk = {}) => {
  const g = new THREE.Group();
  const suit = sSuit(sk.suit || 0xff9f2e, sk), white = toon(sk.helmet || 0xf4f1ff), dark = toon(sk.metal ? 0x2a2440 : 0x3a3352), trim = sTrim(sk.trim || 0x3a3352, sk);
  const vc = sk.visor || 0x62d8ff, visorM = new THREE.MeshStandardMaterial({ color: vc, emissive: vc, emissiveIntensity: .45 }), scarfM = toon(sk.scarf || 0x2fc6c0, { side: THREE.DoubleSide });
  const torso = outline(new THREE.Mesh(new THREE.CylinderGeometry(.36, .42, .85, 10), suit), 1.08); torso.position.y = 1.15; g.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .12, 10), trim); belt.position.y = .78; g.add(belt);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(.08, .7, .05), trim); stripe.position.set(0, 1.18, .4); g.add(stripe);
  const head = new THREE.Group(); head.position.y = 1.92; g.add(head);
  head.add(outline(new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 12), white), 1.07));
  const visor = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 10, Math.PI * .1, Math.PI * .8, Math.PI * .3, Math.PI * .38), visorM); visor.position.set(0, 0, .1); head.add(visor);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .45, 4), dark); antenna.position.set(.25, .43, -.1); head.add(antenna);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), glowMat(sk.accCol || 0xffb347)); tip.position.set(.25, .68, -.1); head.add(tip);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.6, .7, .32), metalM(sk.metal || 0x8a84a8, { roughness: .5, metalness: .5 })); pack.position.set(0, 1.2, -.42); g.add(pack);
  const scarf = new THREE.Group(); scarf.position.set(0, 1.6, -.3); const sm = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1.1), scarfM); sm.position.y = -.55; scarf.add(sm); g.add(scarf); scarf.visible = !(sk.acc || []).includes('capa');
  const legL = mkLimb(g, .14, .12, .78, suit, -.18, .78, dark, [1, 1, 1]), legR = mkLimb(g, .14, .12, .78, suit, .18, .78, dark, [1, 1, 1]);
  const armL = mkLimb(g, .11, .09, .66, suit, -.48, 1.48, white, [1, 1, 1]), armR = mkLimb(g, .11, .09, .66, suit, .48, 1.48, white, [1, 1, 1]);
  const acc = addAcc(g, head, sk, { headR: .42, eyeY: .02, shX: .46, shY: 1.5, backZ: -.6, capeH: 1.3 });
  return { model: g, legL, legR, armL, armR, torso, torsoY: 1.15, head, anim: (ts, mv) => { scarf.rotation.x = .25 + (mv ? .6 : .1) + Math.sin(ts * 6) * .12; acc(ts, mv); } };
};
// ---------- Gaia: guerreira do futuro (esqueleto articulado) ----------
const fmtHMS = v => { v = Math.max(0, Math.floor(v)); return String(Math.floor(v / 3600)).padStart(2, '0') + ':' + String(Math.floor(v % 3600 / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
// rosto da Gaia tirado da foto oficial
const GAIA_FACE_SRC = 'data:image/jpeg;base64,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';
let GAIA_FACE = null;
try { const cv = document.createElement('canvas'); cv.width = 224; cv.height = 280; GAIA_FACE = new THREE.CanvasTexture(cv); GAIA_FACE.encoding = THREE.sRGBEncoding; GAIA_FACE.anisotropy = 4;
  const img = new Image(); img.onload = () => { const g = cv.getContext('2d'); g.drawImage(img, 0, 0, 224, 280); g.globalCompositeOperation = 'destination-in';
    const rg = g.createRadialGradient(112, 150, 40, 112, 150, 118); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.72, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(112, 150); g.scale(.82, 1.12); g.translate(-112, -150); g.fillStyle = rg; g.fillRect(-60, -60, 344, 400); g.restore(); GAIA_FACE.needsUpdate = true; };
  img.src = GAIA_FACE_SRC; } catch (e) { GAIA_FACE = null; }
// membro arredondado (sem cara de robô): perfil girado em volta do eixo, pontas redondas
const limbGeo = (r0, r1, len, bulge = 0, at = .5) => { const pts = [], n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n, y = -t * len; let r = r0 + (r1 - r0) * t + bulge * Math.exp(-Math.pow((t - at) / .22, 2)); if (t < .08) r *= Math.sin((t / .08) * Math.PI / 2) * .5 + .5; if (t > .92) r *= Math.sin(((1 - t) / .08) * Math.PI / 2) * .5 + .5; pts.push(new THREE.Vector2(Math.max(.002, r), y)); }
  pts.unshift(new THREE.Vector2(0, 0)); pts.push(new THREE.Vector2(0, -len)); return new THREE.LatheGeometry(pts, 18); };
const buildGaia = (sk = {}) => {
  const g = new THREE.Group();
  const cA = sk.trim || 0x37d6ff, cB = sk.accCol || 0xff8a2a;
  const armor = new THREE.MeshStandardMaterial({ color: sk.suit || 0x17171f, metalness: .25, roughness: .45 });
  const armor2 = new THREE.MeshStandardMaterial({ color: new THREE.Color(sk.suit || 0x17171f).offsetHSL(0, 0, .07), metalness: .5, roughness: .42 });
  const gA = new THREE.MeshStandardMaterial({ color: cA, emissive: cA, emissiveIntensity: 1.6 }), gB = new THREE.MeshStandardMaterial({ color: cB, emissive: cB, emissiveIntensity: 1.4 });
  const skinM = new THREE.MeshStandardMaterial({ color: 0xdcae9c, roughness: .6 }), hairM = new THREE.MeshStandardMaterial({ color: sk.hair || 0xe6c27e, roughness: .5, metalness: .05 }), dark = new THREE.MeshStandardMaterial({ color: 0x0b0b10, metalness: .4, roughness: .5 });
  const M = (geo, mat, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (par || g).add(m); return m; };
  // tela do tempo no peito (atualiza sozinha)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const cx2 = cv.getContext('2d'); const scr = new THREE.CanvasTexture(cv); scr.encoding = THREE.sRGBEncoding;
  const hex = '#' + new THREE.Color(cA).getHexString();
  const paint = () => { cx2.fillStyle = '#05070c'; cx2.fillRect(0, 0, 256, 128); cx2.strokeStyle = hex; cx2.lineWidth = 4; cx2.strokeRect(6, 6, 244, 116); cx2.fillStyle = hex; cx2.textAlign = 'center';
    cx2.font = '600 20px "Orbitron", monospace'; cx2.fillText('TEMPO', 128, 34); cx2.font = '700 46px "Orbitron", monospace'; cx2.fillText(fmtT(T.bal), 128, 82); cx2.font = '600 20px "Orbitron", monospace'; cx2.fillText(fmtHMS(T.bal), 128, 110); scr.needsUpdate = true; };
  paint(); let pt = 0;
  const scrM = new THREE.MeshBasicMaterial({ map: scr, toneMapped: false });
  // quadril e cinto
  M(new THREE.SphereGeometry(.18, 24, 18), armor, 0, .99, 0).scale.set(1.02, .72, .72);
  M(new THREE.TorusGeometry(.165, .02, 10, 32), dark, 0, 1.05, 0).scale.set(1, .72, 1);
  [-.16, .16].forEach(x => { const pch = M(new THREE.SphereGeometry(.045, 12, 10), armor2, x, 1.0, .07); pch.scale.set(1, 1.2, .7); });
  M(new THREE.TorusGeometry(.166, .006, 6, 32, Math.PI * .5), gB, 0, 1.05, 0).rotation.set(Math.PI / 2, 0, Math.PI * .75);
  // tronco
  const torso = new THREE.Group(); torso.position.y = 1.06; g.add(torso);
  { const pts = [[0, -.02], [.15, -.02], [.125, .1], [.118, .2], [.15, .32], [.175, .42], [.16, .52], [.09, .6], [0, .62]].map(([r, y]) => new THREE.Vector2(r, y));
    const tb = M(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 28), armor, 0, 0, 0, torso); tb.scale.set(1.05, 1, .72); }
  [-1, 1].forEach(sx => { const b = M(new THREE.SphereGeometry(.075, 16, 12), armor, sx * .07, .38, .07, torso); b.scale.set(1, .9, .8); });
  const chest = M(new THREE.SphereGeometry(.2, 20, 16), armor, 0, .4, -.02, torso); chest.scale.set(.95, .8, .62);
  M(new THREE.PlaneGeometry(.16, .08), scrM, 0, .27, .1, torso).rotation.x = -.12;

  [-1, 1].forEach(sx => { const ln = M(new THREE.CylinderGeometry(.005, .005, .3, 6), gA, sx * .135, .22, .085, torso); ln.rotation.z = sx * .18; });
  M(new THREE.TorusGeometry(.065, .014, 8, 24), armor2, 0, .6, 0, torso).rotation.x = Math.PI / 2;
  M(new THREE.CylinderGeometry(.042, .05, .12, 14), skinM, 0, .64, 0, torso);
  // cabeça, rosto e cabelo
  const head = new THREE.Group(); head.position.set(0, .76, 0); torso.add(head);
  const face = M(new THREE.SphereGeometry(.11, 22, 18), skinM, 0, 0, 0, head); face.scale.set(.9, 1.1, .98);
  if (GAIA_FACE) { const cap = new THREE.Mesh(new THREE.SphereGeometry(.1115, 36, 28, Math.PI / 2 - .95, 1.9, .7, 1.9), new THREE.MeshStandardMaterial({ map: GAIA_FACE, transparent: true, roughness: .55, alphaTest: .02 })); face.add(cap); }
  M(new THREE.SphereGeometry(.03, 10, 8), skinM, 0, -.01, .1, head).scale.set(.6, 1, .6);
  [-1, 1].forEach(sx => {
    const ear = M(new THREE.CylinderGeometry(.022, .022, .018, 14), armor2, sx * .1, .0, -.01, head); ear.rotation.z = Math.PI / 2; M(new THREE.SphereGeometry(.009, 8, 6), gA, sx * .111, .0, -.01, head); });
  // cabelo aberto na frente (deixa o rosto à mostra) + franja só no alto da testa
  { const back = M(new THREE.SphereGeometry(.126, 26, 18, Math.PI / 2 + .85, TAU - 1.7, 0, Math.PI * .62), hairM, 0, .01, -.006, head); back.scale.set(.95, 1.08, 1);
    const top = M(new THREE.SphereGeometry(.127, 26, 10, 0, TAU, 0, Math.PI * .2), hairM, 0, .012, 0, head); top.scale.set(.95, 1.1, 1);
    [-1, 1].forEach(sx => { const f = M(new THREE.SphereGeometry(.05, 12, 10), hairM, sx * .055, .085, .075, head); f.scale.set(1.2, .55, .6); f.rotation.z = sx * .5; }); }
  const chain = [], locks = [];
  { let par = head, py = .0, pz = -.085; for (let i = 0; i < 5; i++) { const j = new THREE.Group(); j.position.set(0, i ? -.12 : py, i ? 0 : pz); par.add(j); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), hairM); m.scale.set(.12 - i * .012, .08, .05); m.position.y = -.06; j.add(m); chain.push(j); par = j; } }
  [-1, 1].forEach(sx => { let par = head; for (let i = 0; i < 3; i++) { const j = new THREE.Group(); j.position.set(i ? 0 : sx * .095, i ? -.1 : .0, i ? 0 : .02); par.add(j); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), hairM); m.scale.set(.035, .07, .04); m.position.y = -.05; j.add(m); locks.push(j); par = j; } });
  // braços (ombro + cotovelo)
  const mkArm = sx => { const sh = new THREE.Group(); sh.position.set(sx * .24, .48, 0); torso.add(sh);
    M(new THREE.SphereGeometry(.062, 16, 12), armor2, 0, .005, 0, sh).scale.set(1.15, .85, 1.05);
    M(limbGeo(.05, .04, .29, .006, .3), armor, 0, 0, 0, sh); M(new THREE.CylinderGeometry(.004, .004, .2, 6), gA, sx * .044, -.14, .015, sh);
    const el = new THREE.Group(); el.position.y = -.28; sh.add(el);
    M(limbGeo(.042, .03, .26, .008, .25), armor, 0, 0, 0, el); M(new THREE.CylinderGeometry(.044, .038, .07, 14), armor2, 0, -.19, 0, el);
    const hand = M(new THREE.SphereGeometry(.036, 14, 10), dark, 0, -.29, .008, el); hand.scale.set(.85, 1.25, .62);
    M(new THREE.SphereGeometry(.014, 8, 6), dark, sx * -.026, -.275, .02, el).scale.set(1, 1.6, 1);
    if (sx < 0) { const w = M(new THREE.PlaneGeometry(.07, .035), scrM, 0, -.14, .052, el); w.rotation.x = -.1; }
    return { sh, el }; };
  const L = mkArm(-1), Rr = mkArm(1);
  // arma desintegradora na mão direita
  const gun = new THREE.Group(); gun.position.set(0, -.29, .02); gun.rotation.x = -Math.PI / 2; Rr.el.add(gun);
  const gunM = new THREE.MeshStandardMaterial({ color: 0x2a2c34, metalness: .8, roughness: .3 });
  M(new THREE.BoxGeometry(.07, .1, .42), gunM, 0, .03, .1, gun); M(new THREE.CylinderGeometry(.028, .028, .34, 12), gunM, 0, .05, .45, gun).rotation.x = Math.PI / 2;
  [0, 1, 2].forEach(k => M(new THREE.TorusGeometry(.045, .012, 8, 18), k % 2 ? gA : gB, 0, .05, .34 + k * .07, gun));
  M(new THREE.BoxGeometry(.05, .12, .14), gunM, 0, -.05, -.16, gun); M(new THREE.CylinderGeometry(.02, .02, .14, 10), dark, 0, .12, .08, gun).rotation.x = Math.PI / 2;
  const muzzle = M(new THREE.SphereGeometry(.03, 10, 8), gA, 0, .05, .63, gun);
  // pernas (quadril + joelho)
  const mkLeg = sx => { const hp = new THREE.Group(); hp.position.set(sx * .1, .95, 0); g.add(hp);
    M(limbGeo(.088, .056, .46, .012, .25), armor, 0, .01, 0, hp); M(new THREE.CylinderGeometry(.004, .004, .3, 6), gB, sx * .072, -.2, .02, hp);
    const kn = new THREE.Group(); kn.position.y = -.44; hp.add(kn);
    M(new THREE.SphereGeometry(.05, 14, 10), armor2, 0, 0, .025, kn).scale.set(1, 1, .8);
    M(limbGeo(.056, .04, .42, .014, .3), armor, 0, .01, 0, kn); M(new THREE.CylinderGeometry(.004, .004, .2, 6), gA, 0, -.2, .05, kn);
    M(limbGeo(.05, .056, .16, 0), dark, 0, -.3, 0, kn);
    const boot = M(new THREE.SphereGeometry(.07, 16, 12), dark, 0, -.47, .05, kn); boot.scale.set(.75, .55, 1.55);
    M(new THREE.TorusGeometry(.052, .005, 6, 24), gA, 0, -.44, .01, kn).rotation.x = Math.PI / 2;
    return { hp, kn }; };
  const LL = mkLeg(-1), RL = mkLeg(1);
  const acc = addAcc(g, head, sk, { headR: .13, eyeY: .015, shX: .27, shY: 1.56, backZ: -.2, capeH: 1.05 });
  const lerpR = (o, k, v, t) => { o.rotation[k] += (v - o.rotation[k]) * t; };
  return { model: g, legL: LL.hp, legR: RL.hp, armL: L.sh, armR: Rr.sh, torso, torsoY: 1.06, head, gun, muzzle, ranged: true,
    anim: (ts, mv) => { pt += 1 / 60; if (pt > .25) { pt = 0; paint(); } acc(ts, mv); },
    pose: st => { const { ph, mv, run, air, aim, idle, ts } = st, k = .35;
      const amp = mv ? (run ? .95 : .6) : 0, s1 = Math.sin(ph), s2 = Math.sin(ph + Math.PI);
      lerpR(LL.hp, 'x', air ? -.7 : -s1 * amp + (mv ? 0 : .02), k); lerpR(RL.hp, 'x', air ? -.15 : -s2 * amp - (mv ? 0 : .04), k);
      lerpR(LL.kn, 'x', air ? 1.2 : mv ? Math.max(0, Math.sin(ph + .9)) * (run ? 1.5 : 1.0) + .08 : .1, k); lerpR(RL.kn, 'x', air ? .5 : mv ? Math.max(0, Math.sin(ph + .9 + Math.PI)) * (run ? 1.5 : 1.0) + .08 : .14, k);
      lerpR(torso, 'x', run ? .2 : mv ? .07 : Math.sin(ts * 1.6) * .015, .15); torso.rotation.z = mv ? Math.sin(ph) * .04 : 0; torso.rotation.y = mv ? Math.sin(ph) * .14 : torso.rotation.y;
      torso.position.y = 1.06 + (mv ? Math.abs(Math.cos(ph)) * (run ? .05 : .03) - .015 : Math.sin(ts * 1.6) * .006);
      const look = idle > 5 && Math.sin(ts * .4) > .3;
      if (aim) { lerpR(Rr.sh, 'x', -1.5, .5); lerpR(Rr.sh, 'z', 0, .5); lerpR(Rr.el, 'x', -.1, .5); lerpR(L.sh, 'x', -1.3, .5); lerpR(L.sh, 'z', .55, .5); lerpR(L.el, 'x', -.55, .5); }
      else if (look) { lerpR(L.sh, 'x', -1.1, .1); lerpR(L.sh, 'z', .25, .1); lerpR(L.el, 'x', -1.7, .1); lerpR(Rr.sh, 'x', -.3, .1); lerpR(Rr.el, 'x', -1.0, .1); head.rotation.x = .4; head.rotation.y = .35; }
      else { const sw = mv ? Math.sin(ph) * (run ? .25 : .15) : 0; lerpR(Rr.sh, 'x', -.38 + sw, .2); lerpR(Rr.sh, 'z', 0, .2); lerpR(Rr.el, 'x', -1.05, .2); lerpR(L.sh, 'x', -.6 - sw, .2); lerpR(L.sh, 'z', .38, .2); lerpR(L.el, 'x', -1.25, .2); }
      if (!look) head.rotation.x = -torso.rotation.x * .6;
      const flow = (mv ? (run ? .9 : .45) : .05) + (air ? -.4 : 0);
      chain.forEach((j, i) => { j.rotation.x = (i ? .12 : .35) + flow * (i ? .18 : .5) + Math.sin(ts * 2.2 - i * .7) * (.05 + flow * .06); j.rotation.z = Math.sin(ts * 1.3 - i) * .05; });
      locks.forEach((j, i) => { j.rotation.x = .1 + flow * .3 + Math.sin(ts * 2 - i) * .05; });
    } };
};
const expSvg = 'data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#2a2450'/><circle cx='50' cy='108' r='40' fill='#ff9f2e' stroke='#120c22' stroke-width='3'/><circle cx='50' cy='46' r='27' fill='#f4f1ff' stroke='#120c22' stroke-width='3'/><path d='M30 44 q20 -14 40 0 q-2 14 -20 15 q-18 -1 -20 -15z' fill='#62d8ff'/><line x1='66' y1='24' x2='72' y2='8' stroke='#3a3352' stroke-width='2'/><circle cx='72' cy='8' r='4' fill='#ffb347'/><path d='M38 72 l-10 22 l10 -4z' fill='#2fc6c0'/></svg>");
const CHARS = [
  { id: 'k7', name: 'K7', tag: 'Macaco astronauta', img: 'k7.jpg', build: buildK7, jump: 11.5, drain: 9, desc: 'K7, o macaco de pelúcia mais corajoso da galáxia. Habilidades: pulo de macaco (pula bem mais alto) e bomba (tecla B) que explode nos inimigos.' },
  { id: 'gaia', name: 'Gaia', tag: 'Guerreira do futuro', img: 'gaia.jpg', build: buildGaia, jump: 10.5, drain: 7, desc: 'Gaia, guerreira do tempo. Habilidade: arma desintegradora (tiro com o botão esquerdo). A armadura mostra o tempo dela.' },
  { id: 'exp', name: 'Zzeru', tag: 'Exploradora da Horizonte', img: expSvg, build: buildExp, jump: 9, drain: 6, desc: 'Zzeru, a cartógrafa, mapeia mundos desconhecidos. Habilidade: lanterna econômica (a bateria dura 50% mais).' },
  { id: 'next', name: '???', tag: 'Chega na próxima edição', locked: true }
];

// ---------- skins (só visuais: nenhuma dá vantagem) ----------
const RAR = [{ n: 'Comum', c: '#b8b4d8' }, { n: 'Rara', c: '#62d8ff' }, { n: 'Épica', c: '#c08bff' }, { n: 'Lendária', c: '#ffc35a' }];
const SKINS = [
  { id: 'padrao', name: 'Padrão', rar: 0, kind: 'base', how: 'Disponível desde o início.', lore: 'O traje original da missão.', sk: {} },
  { id: 'rosa', name: 'Gaia Neon Rosa', rar: 2, kind: 'base', only: 'gaia', how: 'Já vem com a Gaia.', lore: 'A mesma armadura de batalha, com energia rosa e cabelo neon.', sk: { suit: 0x2a1222, trim: 0xff4fb8, accCol: 0xff9ad5, hair: 0xf2a2c9, metal: 0xffd6ea } },
  { id: 'oryn', name: 'Explorador de Oryn', rar: 0, kind: 'conquista', how: 'Conserte o scanner da Lumen.', lore: 'Óculos de campo para ler sinais na floresta.', sk: { suit: 0x6d5bb0, trim: 0x62d8ff, metal: 0xd8d4ea, scarf: 0x62d8ff, acc: ['visor'], accCol: 0x62d8ff } },
  { id: 'biolum', name: 'Bioluminescente', rar: 1, kind: 'conquista', how: 'Faça 4 descobertas no Diário.', lore: 'Tecido tingido com esporos de Oryn: brilha no escuro.', sk: { suit: 0x1b2a4a, trim: 0x5ff2d0, glow: true, metal: 0x3a4a6a, fur: 0x3d4f6b, furL: 0x9fe8ff, helmet: 0xdff7ff, scarf: 0x5ff2d0, acc: ['antenas', 'aura'], accCol: 0x5ff2d0 } },
  { id: 'cacador', name: 'Caçador da Noite', rar: 1, kind: 'conquista', how: 'Disperse 3 Espinheiros.', lore: 'Para quem não tem medo do escuro.', sk: { suit: 0x1a1622, trim: 0xff4d6d, glow: true, metal: 0x3a3352, fur: 0x3b2a25, helmet: 0x2a2438, visor: 0xff4d6d, scarf: 0xff4d6d, acc: ['ombreiras', 'visor'], accCol: 0xff4d6d } },
  { id: 'harmonia', name: 'Harmonia dos Cristais', rar: 2, kind: 'conquista', how: 'Resolva o enigma do monólito.', lore: 'Os cristais cantam quando você passa.', sk: { suit: 0xe6f7ff, trim: 0x62d8ff, glow: true, metal: 0xffffff, furL: 0xf0e0d0, helmet: 0xffffff, scarf: 0x9feaff, acc: ['coroa', 'aura'], accCol: 0x9feaff } },
  { id: 'piloto', name: 'Piloto Estelar', rar: 2, kind: 'conquista', how: 'Pouse em Thessa.', lore: 'Traje de voo de quem cruzou o Sistema Véu.', sk: { suit: 0xf2f0f7, trim: 0xff7a2e, metal: 0x8a84a8, helmet: 0xf2f0f7, scarf: 0xff7a2e, acc: ['capa', 'ombreiras'], accCol: 0xff7a2e } },
  { id: 'vahl', name: 'Guardião Vahl', rar: 3, kind: 'conquista', how: 'Conclua a Edição 1 no observatório.', lore: 'A armadura cerimonial dos astrônomos de Thessa.', sk: { suit: 0xc8962e, trim: 0x6b3f1d, metal: 0xffe08a, fur: 0xa06a3a, helmet: 0xf5d58a, visor: 0xffb347, scarf: 0xffc35a, acc: ['coroa', 'capa', 'asas'], accCol: 0xffc35a } },
  { id: 'coral', name: 'Coral Ondari', rar: 1, kind: 'troca', cost: { f: 4, c: 2 }, tcost: 28800, how: 'Negocie com Zarik: 4 ferritas e 2 cristais.', lore: 'Tecida pelos Ondari com fios de recife.', sk: { suit: 0x2fc6c0, trim: 0xff8fb8, metal: 0xffd6e6, helmet: 0xe8fffb, scarf: 0xff8fb8, acc: ['capa'], accCol: 0xff8fb8 } },
  { id: 'nyx', name: 'Sombra de Nyx', rar: 2, kind: 'troca', cost: { f: 8, c: 4 }, tcost: 43200, how: 'Negocie com Zarik: 8 ferritas e 4 cristais.', lore: 'Ninguém sabe de onde Zarik tirou isto.', sk: { suit: 0x0e0c18, trim: 0xa070ff, glow: true, metal: 0x2a2440, fur: 0x2a2530, furL: 0x6a6078, helmet: 0x1a1628, visor: 0xa070ff, scarf: 0xa070ff, acc: ['asas', 'aura'], accCol: 0xa070ff } },
  { id: 'mestre', name: 'Mestre do Tempo', rar: 3, kind: 'conquista', how: 'Junte 25 Essências do Tempo usando bem os seus dias.', lore: 'Só quem sabe usar o próprio tempo veste o relógio do universo.', sk: { suit: 0x101a2e, trim: 0xffd27a, glow: true, metal: 0xffe9b0, fur: 0x5a4636, helmet: 0x1a2440, visor: 0xffd27a, scarf: 0xffd27a, acc: ['coroa', 'capa', 'aura'], accCol: 0xffd27a } },
  { id: 'farol', name: 'Portador da Luz', rar: 2, kind: 'conquista', how: 'Acenda as 5 Torres de Luz de Oryn.', lore: 'Quem acende a noite nunca anda no escuro.', sk: { suit: 0xf4efe2, trim: 0xffd27a, glow: true, metal: 0xc9a24a, helmet: 0xfff6dc, visor: 0xffd27a, scarf: 0xffd27a, hair: 0xfff1c9, acc: ['antenas', 'aura'], accCol: 0xffe27a } },
  { id: 'eco', name: 'Eco do Tempo', rar: 3, kind: 'troca', cost: { skins: ['coral', 'nyx'] }, how: 'Negocie com Zarik: entregue Coral Ondari e Sombra de Nyx.', lore: 'Um traje que existe em todas as épocas ao mesmo tempo.', sk: { suit: 0x7fe3ff, trim: 0xffffff, glow: true, holo: true, metal: 0xffffff, fur: 0x7fb8d8, furL: 0xdff7ff, helmet: 0xdff7ff, visor: 0xffffff, scarf: 0xffffff, acc: ['coroa', 'asas', 'aura'], accCol: 0xbff6ff } }
];
const SAVE_KEY = 'eternum_skins_v1';
const store = (() => { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (v && Array.isArray(v.owned)) return v; } catch (e) {} return { owned: ['padrao'], equipped: 'padrao', redeemed: [] }; })();
const saveStore = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (e) {} };
const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];
if (!store.owned.includes('rosa')) store.owned.push('rosa');
const owns = id => store.owned.includes(id);
let CH = CHARS[0], rig = null, allyHook = null;
const shadowAll = o => o.traverse(m => { if (m.isMesh && !(m.material && m.material.blending === THREE.AdditiveBlending)) { m.castShadow = true; m.receiveShadow = true; } });
const useChar = c => { if (rig) hero.remove(rig.model); CH = c; rig = c.build(skinById(store.equipped).only && skinById(store.equipped).only !== c.id ? {} : skinById(store.equipped).sk); shadowAll(rig.model); hero.add(rig.model); if (allyHook) allyHook(); const gg = c.id === 'gaia'; document.body.classList.toggle('isGaia', gg); document.body.classList.toggle('isK7', c.id === 'k7'); const st = document.getElementById('start'); if (st) st.classList.toggle('gaia', gg); };
useChar(CHARS[0]);
const lantern = new THREE.SpotLight(0xfff0c8, 0, 110, .95, .35, 1); lantern.position.set(0, 1.7, .3); hero.add(lantern); hero.add(lantern.target); lantern.target.position.set(0, .2, 14);
const lampBeam = new THREE.Mesh(new THREE.ConeGeometry(5, 18, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); lampBeam.rotation.x = -Math.PI / 2 - .08; lampBeam.position.set(0, 1.5, 9.3); hero.add(lampBeam);
let duskTip = false;
const lampFill = new THREE.PointLight(0xfff0c8, 0, 30, 1); lampFill.position.set(0, 2.2, 3); hero.add(lampFill);
const suitLight = new THREE.PointLight(0xffd9a8, 0, 22); suitLight.position.set(0, 2.2, .5); hero.add(suitLight);

// céu: luas
const moonA = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, fog: false }));
const moonB = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd2f0, fog: false }));
scene.add(moonA, moonB);

// ---------- áudio ----------
let ac = null, master = null, amb = null;
const audioInit = () => {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (ac) { unlockAudio(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
    amb = ac.createGain(); amb.gain.value = .05; amb.connect(master);
    [110, 164.8, 220.5].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ac.createGain(); g.gain.value = .35 / (i + 1); o.connect(g); g.connect(amb); o.start(); });
  } catch (e) { ac = null; }
  unlockAudio();
};
// iPhone/Android: o som só libera depois de um toque e, no iPhone, a chave de silencioso bloqueia o som da página.
// Tocamos um áudio mudo em loop para o celular tratar o jogo como "mídia" e liberar o som.
let unlocked = false, silentEl = null;
const silentWav = () => { const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
const unlockAudio = () => {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!silentEl) { try { silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.volume = .01; } catch (e) {} }
  if (silentEl && silentEl.paused) { const pr = silentEl.play(); if (pr && pr.catch) pr.catch(() => {}); }
  if (!ac) return;
  if (ac.state !== 'running') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
  if (!unlocked) { try { const bf = ac.createBuffer(1, 1, 22050), sc = ac.createBufferSource(); sc.buffer = bf; sc.connect(ac.destination); sc.start(0); unlocked = true; } catch (e) {} }
};
['touchend', 'click', 'keydown', 'pointerup'].forEach(ev => addEventListener(ev, unlockAudio, { passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); });
const tone = (f, vol = .4, dur = 1.1, type = 'triangle') => {
  if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
};
const blip = () => tone(880, .12, .2, 'sine');
// ---------- efeitos sonoros (gerados na hora, sem baixar arquivos) ----------
let noiseBuf = null;
const getNoise = () => { if (!noiseBuf && ac) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; };
const sfx = (freq, q, dur, vol, type = 'bandpass', slide = 0) => { if (!ac || muted) return; const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = getNoise(); src.playbackRate.value = .6 + Math.random() * .8; f.type = type; f.frequency.setValueAtTime(freq, t); if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur); f.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur); src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random()); src.stop(t + dur + .05); };
const chirp = (f0, f1, dur, vol) => { if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02); };
const SND = {
  step: water => water ? sfx(700, 1.2, .16, .16, 'bandpass', .5) : sfx(380 + Math.random() * 120, 1.5, .09, .13, 'bandpass'),
  jump: () => { sfx(900, 1, .18, .12, 'bandpass', 2); chirp(300, 520, .12, .05); },
  land: () => sfx(180, 1, .2, .22, 'lowpass'),
  swing: () => sfx(1400, .8, .2, .14, 'bandpass', .35),
  pick: () => { chirp(880, 1320, .12, .08); setTimeout(() => chirp(1320, 1760, .1, .06), 70); },
  hurt: () => { sfx(240, 2, .3, .3, 'lowpass'); chirp(320, 140, .3, .1); },
  click: () => chirp(1500, 1100, .04, .05),
  bubble: () => chirp(160 + Math.random() * 120, 420 + Math.random() * 200, .12, .06),
  rustle: () => sfx(2500, .7, .25, .1, 'highpass'),
  bird: () => { const b = 2200 + Math.random() * 1500; chirp(b, b * 1.35, .07, .025); setTimeout(() => chirp(b * 1.1, b * .9, .09, .02), 110); },
  cricket: () => { const c = 4200 + Math.random() * 600; [0, 45, 90].forEach(d => setTimeout(() => chirp(c, c * 1.02, .03, .012), d)); },
  laser: () => { sfx(5000, .5, .12, .35, 'highpass'); chirp(2600, 180, .28, .22); sfx(900, 1, .35, .25, 'bandpass', .3); setTimeout(() => sfx(200, .8, .3, .2, 'lowpass'), 60); },
  lampOn: () => { chirp(1200, 1800, .05, .1); sfx(3000, 2, .05, .12); },
  build: () => { [0, 120, 240].forEach(d => setTimeout(() => sfx(600, 3, .08, .2), d)); },
  explode: () => { sfx(120, .8, .6, .35, 'lowpass', .5); sfx(3000, .6, .35, .1, 'highpass'); }
};
let wind = null, engine = null, hum = null;
const startLoops = () => { if (!ac || wind) return; const mk = (type, freq, q) => { const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = getNoise(); src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start(); return { f, g }; };
  wind = mk('bandpass', 500, .4); engine = mk('lowpass', 160, 1);
  const o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 55; lfo.frequency.value = 3; lg.gain.value = 12; lfo.connect(lg); lg.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(master); o.start(); lfo.start(); hum = { g }; };
let stepPh = 0, wasAir = false, ambT = 0, bubT = 0;
const audioTick = (dt, dk) => {
  if (!ac) return; startLoops(); const t = ac.currentTime, on = !muted && !paused;
  const air = P.y > Math.max(hgt(P.x, P.z), -.9) + .15, ground = world === 'oryn' || world === 'thessa';
  if (ground && on && P.moving && !air && (P.rooted || 0) <= 0) { const ph = Math.floor(P.walk / Math.PI); if (ph !== stepPh) { stepPh = ph; SND.step(world === 'oryn' && inLake(P)); } }
  if (ground && wasAir && !air) SND.land(); wasAir = air;
  const speed = ground && P.moving ? (keys['shift'] ? 1 : .5) : 0;
  wind.g.gain.setTargetAtTime(on ? (world === 'thessa' ? .05 : .025) + speed * .03 : 0, t, .3); wind.f.frequency.setTargetAtTime(400 + speed * 500, t, .3);
  const eng = world === 'takeoff' ? Math.min(.35, tk * .1) : world === 'space' || world === 'landing' ? .12 + sSpeed / 900 : 0;
  engine.g.gain.setTargetAtTime(on ? eng : 0, t, .2); engine.f.frequency.setTargetAtTime(world === 'space' ? 120 + sSpeed : 200, t, .2);
  let nd = 99; DEVS.forEach(dv => { if (dv.w === world && dv.dead <= 0) nd = Math.min(nd, d2(dv, P)); });
  hum.g.gain.setTargetAtTime(on && ground && nd < 16 ? (1 - nd / 16) * .06 : 0, t, .2);
  if (!on || !ground) return;
  ambT -= dt; if (ambT <= 0) { ambT = .4 + Math.random() * 1.2; if (world === 'oryn') { if (dk < .3 && Math.random() < .5) SND.bird(); else if (dk > .5) SND.cricket(); } }
  if (P.inPoca) { bubT -= dt; if (bubT <= 0) { bubT = .15 + Math.random() * .25; SND.bubble(); } }
};

// ---------- interface ----------
let msgT = 0;
const say = (html, sec = 6) => { const m = $('msg'); m.innerHTML = '<b>ECO:</b> ' + html; m.style.opacity = 1; msgT = sec; };
const learn = id => {
  if (known.has(id)) return; known.add(id); blip(); if (id !== 'nave') { tGain(7200, 'Descoberta'); chProg('di'); } if (known.size >= 4) setTimeout(() => unlockSkin('biolum'), 2500);
  const d = disc.find(x => x.id === id); say('Nova descoberta no diário: <b>' + d.t + '</b>. (J para ler)', 5);
  $('ivD').textContent = known.size + '/6';
};
const OBJ = [
  () => `Colete ferrita (${P.f}/4) e cristais (${P.c}/3) e volte à nave`,
  () => `Siga o feixe de luz azul até a origem do sinal (${Math.round(d2(P, MONO))} m)`,
  () => 'Descubra a ordem em que os cristais cantam',
  () => 'Leia o registro do monólito',
  () => `Volte à nave e conserte o motor: Núcleo de Ressonância ✔ · ferrita ${Math.min(P.f, 2)}/2`,
  () => 'Entre na Lumen (E perto da nave) e decole',
  () => `Pilote até Thessa, o planeta laranja (${spaceKm()} km)`,
  () => `Explore Thessa: encontre o observatório Vahl (${Math.round(d2(P, OBS))} m)`,
  () => 'Edição 1 concluída! Continue explorando Thessa'
];
const hud = () => {
  $('objText').textContent = OBJ[stage]();
  $('enV').textContent = Math.round(P.energy); $('enB').style.width = P.energy + '%';
  $('btV').textContent = Math.round(P.batt); $('btB').style.width = P.batt + '%';
  $('ivF').textContent = P.f; $('ivC').textContent = P.c;
  $('wait').style.display = keys['z'] && !paused ? 'block' : 'none';
  if (!T.ch) newChallenge(); $('chal').innerHTML = T.ch.done ? `<b>Desafio do dia ✔</b> ${T.ch.t} · o tempo que sobrar fica para amanhã` : `Desafio do dia: ${T.ch.t} (${T.ch.have}/${T.ch.n}) · vale +6 h`;
  $('digiT').textContent = fmtHMS(T.bal); $('digiT').className = T.bal < 3600 ? 'low' : ''; $('digi').style.display = world === 'space' || world === 'landing' ? 'none' : 'block';
  $('allyBox').style.display = A.rig && (world === 'oryn' || world === 'thessa') ? 'block' : 'none'; $('allyT').textContent = A.frozen ? 'CONGELADO' : fmtH(A.tempo); $('allyB').style.width = clamp(A.tempo / A.max * 100, 0, 100) + '%'; $('allyB').style.background = A.frozen ? '#62d8ff' : A.tempo < 3600 ? '#ff7a8a' : '#7dffb0'; $('allyHint').textContent = d2(P, A) < 6 ? 'Aperte T para doar 1 h' : 'Chegue perto e aperte T para doar 1 h';
  $('tBal').textContent = fmtT(T.bal); $('tBal').style.color = T.bal < 3600 ? '#ff7a8a' : ''; $('tBar').style.width = clamp(T.bal / Math.max(1, T.start + T.gain) * 100, 0, 100) + '%';
  $('tClock').textContent = `Dia ${T.day} · ${fmtClock(secOfDay())}`; $('tInv').textContent = fmtH(T.inv); $('tEss').textContent = tstore.ess;
  $('freezeFx').style.opacity = T.freeze > 0 ? 1 : 0; $('timeBox').style.display = world === 'space' || world === 'landing' ? 'none' : 'block';
};
const renderJournal = () => {
  $('jList').innerHTML = disc.map(d => known.has(d.id)
    ? `<div class="entry"><b>${d.t}</b><br>${d.d}</div>`
    : `<div class="entry off"><b>???</b><br>Ainda não descoberto.</div>`).join('')
    + `<h2 style="margin-top:18px">Uso do tempo</h2><p class="small">Todo dia começa com 86.400 segundos e zera à meia-noite. Ganha quem usa melhor o seu tempo.</p>`
    + `<div class="entry"><b>Essências do Tempo:</b> ${tstore.ess}${tstore.best ? ` · <b>Recorde:</b> Dia ${tstore.best.day}, nota ${tstore.best.grade} (${tstore.best.score}%)` : ''}</div>`
    + (tstore.hist.length ? tstore.hist.slice(0, 6).map(r => `<div class="entry">Dia ${r.day} · nota <b>${r.grade}</b> · ${r.score}% bem aproveitado · desperdiçou ${fmtT(r.waste)} s</div>`).join('') : '<div class="entry off">Nenhum dia terminado ainda. O relatório aparece à meia-noite.</div>');
};
const toggleJournal = () => { const j = $('journal'); const open = j.style.display === 'none'; if (open) renderJournal(); j.style.display = open ? 'flex' : 'none'; paused = open || overlaysOpen(); };

// ---------- tempo e céu ----------
const rawLight = () => .5 + .5 * Math.cos(TAU * (gt % DAY) / DAY);
const lightLevel = () => clamp((rawLight() - .08) / .5, 0, 1); // dia claro por mais tempo
const darkness = () => clamp((.3 - rawLight()) / .22, 0, 1); // só escurece depois das ~19h30
const moonDiff = () => { let d = ((gt - ALIGN_AT) * TAU / MOONP) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const aligned = () => Math.abs(moonDiff()) < .4;
const skyc = $('skyc'), sx = skyc.getContext('2d');
const drawSky = () => {
  const s = 220, c = s / 2, L = lightLevel();
  sx.clearRect(0, 0, s, s);
  const g = sx.createRadialGradient(c, c, 10, c, c, c);
  g.addColorStop(0, `hsl(${255 - L * 40},55%,${10 + L * 35}%)`); g.addColorStop(1, `hsl(265,50%,${5 + L * 18}%)`);
  sx.fillStyle = g; sx.beginPath(); sx.arc(c, c, c - 4, 0, TAU); sx.fill();
  const a1 = gt * TAU / 40, a2 = a1 - moonDiff(), al = aligned();
  sx.strokeStyle = 'rgba(255,255,255,.12)'; sx.beginPath(); sx.arc(c, c, 70, 0, TAU); sx.stroke();
  [[a1, '#cfe9ff', 13, 'Ari'], [a2, '#ffd2f0', 10, 'Teo']].forEach(([a, col, r, nm]) => { const mx = c + Math.cos(a) * 70, my = c + Math.sin(a) * 70; sx.fillStyle = col; sx.shadowColor = al ? '#62d8ff' : col; sx.shadowBlur = al ? 28 : 8; sx.beginPath(); sx.arc(mx, my, r, 0, TAU); sx.fill(); sx.shadowBlur = 0; sx.font = 'bold 15px system-ui'; sx.textAlign = 'center'; sx.fillStyle = '#fff'; sx.fillText(nm, c + Math.cos(a) * 45, c + Math.sin(a) * 45 + 5); });
  sx.shadowBlur = 0; sx.fillStyle = 'rgba(255,220,150,' + (.3 + L * .7) + ')'; sx.beginPath(); sx.arc(c, c, 6 + L * 6, 0, TAU); sx.fill();
  const falta = Math.ceil(((ALIGN_AT - gt) % MOONP + MOONP) % MOONP);
  $('skyT').textContent = al ? 'Ari e Teo ALINHADAS! Vá ao monólito' : (darkness() > .5 ? 'Noite' : 'Dia') + ' · luas alinham em ~' + falta + 's (Z acelera)';
};

// ---------- interação ----------
let near = null;
const findNear = () => {
  let best = null, bd = 3.2;
  const test = (o, label, kind, bonus = 0) => { const d = d2(P, o) - bonus; if (d < bd) { bd = d; best = { o, label, kind }; } };
  if (world === 'oryn') BEAC.forEach(b => test(b, b.on ? 'Torre de Luz (acesa · zona segura)' : 'Acender a Torre de Luz (1 cristal ou 30 min)', 'beacon', 1.8));
  if (world === 'oryn' || world === 'thessa') LAMPS.forEach(l => l.w === world && test(l, 'Recolher a lâmpada', 'lamp', .3));
  if (world === 'oryn' || world === 'thessa') test(ZK, 'Negociar com Zarik, o mercador', 'zarik', 1.5);
  if (world === 'thessa') { test(SHIP, 'Nave Lumen', 'ship', 5); test(OBS, 'Examinar o observatório Vahl', 'obs', 5); items.forEach(it => it.w === 'thessa' && !it.got && test(it, 'Coletar ferrita', 'item', .5)); }
  else if (world === 'oryn') {
  items.forEach(it => !it.w && !it.got && test(it, it.k === 'f' ? 'Coletar ferrita' : 'Coletar cristal de ressonância', 'item', .5));
  test(SHIP, stage === 4 ? 'Consertar o motor da Lumen' : stage === 5 ? 'Entrar na Lumen e decolar' : scanner ? 'Nave Lumen (scanner funcionando)' : 'Consertar o scanner da nave', 'ship', 5);
  pillars.forEach(p => test(p, 'Tocar o cristal', 'pillar', 1));
  test(MONO, awake ? (stage >= 4 ? 'Monólito (o símbolo brilha)' : 'Ler o registro do monólito') : 'Examinar o monólito', 'mono', 1.6);
  herd.forEach(h => !known.has('lumi') && test(h, 'Escanear o Lumivago', 'lumi', .5)); }
  near = best;
  const pr = $('prompt');
  if (best && !paused) { pr.innerHTML = '<kbd>E</kbd>' + best.label; pr.style.display = 'block'; } else pr.style.display = 'none';
};
const interact = () => {
  if (!near) return; const { o, kind } = near;
  if (kind === 'item') {
    o.got = true; o.m.visible = false; if (o.k === 'f') P.f++; else P.c++; tGain(o.k === 'f' ? 450 : 900, o.k === 'f' ? 'Ferrita' : 'Cristal'); chProg(o.k === 'f' ? 'fe' : 'cr'); SND.pick();
    if (stage === 0 && P.f >= 4 && P.c >= 3) say('Temos material suficiente. Volte à nave e pressione E para consertar o scanner.');
  } else if (kind === 'beacon') { lightBeacon(o);
  } else if (kind === 'lamp') { lampsG.remove(o.g); LAMPS.splice(LAMPS.indexOf(o), 1); tone(440, .1, .2, 'sine'); say('Lâmpada recolhida. Aperte <b>L</b> para instalar de novo.', 3);
  } else if (kind === 'zarik') {
    if (!zMet) { zMet = true; say('Zarik: "Saudações! Sou Zarik, mercador entre mundos. Troco trajes raros por ferrita, cristais… ou por outros trajes."', 7); }
    openWard('shop');
  } else if (kind === 'obs') {
    if (stage === 7) { stage = 8; unlockSkin('vahl'); tone(392, .3, 1.5); tone(587, .25, 1.8);
      showCard('Thessa guarda o segredo dos Vahl', '<p>No centro do observatório, anéis de escrita Vahl giram sozinhos. O anel mais novo mostra um símbolo que você já conhece: a ampulheta com o infinito do monólito de Oryn.</p><p>Os Vahl estudavam a Fenda. E, de algum jeito, também sabiam de você.</p><p class="small"><b>Fim da Edição 1.</b> Na Edição 2: as cidades enterradas de Thessa, a Baleia-de-areia e o segredo dos Vahl.</p>', 'Continuar explorando Thessa', true); }
    else say('Os anéis do observatório giram devagar, como engrenagens de um relógio gigante.');
  } else if (kind === 'ship') {
    if (world === 'thessa') { say('A Lumen está pronta. Na próxima edição, ela nos leva mais longe.'); return; }
    if (stage === 4) {
      if (P.f >= 2) { P.f -= 2; tSpend(10800, 'Conserto do motor'); stage = 5; [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .3, .7), i * 150)); say('Motor consertado com o Núcleo de Ressonância! Pressione <b>E</b> perto da nave para entrar e decolar.', 8); }
      else say(`O Núcleo está instalado, mas o casco do motor precisa de <b>2 ferritas</b> (rochas cinzentas). Temos ${P.f}.`, 7);
      return;
    }
    if (stage === 5) { takeoff(); return; }
    if (scanner) { say('O sinal vem do feixe de luz azul no horizonte. Siga-o.'); return; }
    if (P.f >= 4 && P.c >= 3) {
      P.f -= 4; P.c -= 3; tSpend(7200, 'Conserto do scanner'); scanner = true; stage = 1; setTimeout(() => unlockSkin('oryn'), 1500); [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .25, .6), i * 140));
      say('Scanner consertado! Marquei a origem do sinal com um <b>feixe de luz azul</b>. Siga-o até lá.', 8);
    } else say(`Ainda falta material: ferrita ${P.f}/4, cristais ${P.c}/3. Os cristais brilham azuis, ${known.has('lumi') ? 'perto do bando de Lumivagos, a sudeste.' : 'e costumam crescer onde há vida luminosa.'}`, 7);
  } else if (kind === 'pillar') {
    tone(NOTES[o.i], .45, 1.2); o.lit = 1;
    if (awake) return;
    input.push(o.i); const ok = input.every((v, i) => v === SEQ[i]);
    if (!ok) { input = []; tone(140, .25, .5, 'sawtooth'); say(known.has('canto') ? 'A pedra não respondeu. Repita a ordem em que os cristais cantaram.' : 'Nada acontece. Talvez a pedra espere por alguma coisa no céu…'); }
    else if (input.length === 4) {
      awake = true; if (scanner) stage = 3; setTimeout(() => unlockSkin('harmonia'), 1800); [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, .35, 1.4), i * 200));
      say(scanner ? 'O monólito despertou! Há algo gravado no centro. Examine-o com E.' : 'O monólito despertou, mas sem o scanner não consigo ler o que ele guarda. Conserte o scanner na nave.', 7);
    }
  } else if (kind === 'mono') {
    if (!awake) { say('Quatro símbolos apagados na pedra e quatro cristais em volta. Os cristais tocam notas quando você os toca. Observe o céu.', 7); if (scanner && stage === 1) stage = 2; return; }
    if (!scanner) { say('Preciso do scanner consertado para ler a gravação.'); return; }
    if (stage >= 4) { say('O símbolo do ETERNUM continua brilhando na pedra.'); return; }
    learn('reg'); finish();
  } else if (kind === 'lumi') learn('lumi');
};
let cardFinal = false;
const showCard = (title, body, btn, final) => {
  paused = true; cardFinal = final; $('endTitle').textContent = title; $('endBody').innerHTML = body; $('cont').textContent = btn; $('endArt').style.display = final ? 'none' : 'block';
  const m = Math.floor(real / 60), sec = Math.floor(real % 60);
  $('endStats').textContent = `Tempo de exploração: ${m}min ${sec}s · Descobertas: ${known.size} de 6` + (P.kills ? ` · Espinheiros dispersados: ${P.kills}` : '');
  setTimeout(() => { $('end').style.display = 'flex'; }, 600);
};
const finish = () => {
  if (done) return; done = true; stage = 4;
  showCard('O monólito registrou a sua chegada', '<p>A imagem gravada na pedra mostra a <b>Lumen</b> pousando exatamente aqui. ECO data a gravação: cerca de <b>12.000 anos</b> atrás.</p><p>Alguém sabia que você viria. Ou, para alguém, você já tinha vindo.</p><p>Da base da pedra sai um cristal quente e pulsante: um <b>Núcleo de Ressonância</b>. É exatamente o que o motor da Lumen precisa.</p>', 'Pegar o Núcleo e voltar à nave', false);
};

// ---------- ataque ----------
const slashMat = new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
const slash = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.1, 24, 1, -Math.PI * .35, Math.PI * .7), slashMat); slash.rotation.x = -Math.PI / 2; slash.rotation.z = Math.PI / 2; slash.position.set(0, 1.1, .6); hero.add(slash);
const puffMat = new THREE.MeshBasicMaterial({ color: 0x8a5cff, transparent: true, opacity: 0, depthWrite: false });
const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), puffMat); m.visible = false; scene.add(m); return { m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; });
let puffT = 0;
const burst = (x, y, z) => { puffT = 1; puffs.forEach(p => { p.x = x; p.y = y; p.z = z; const a = R(0, TAU); p.vx = Math.cos(a) * R(2, 5); p.vz = Math.sin(a) * R(2, 5); p.vy = R(2, 6); p.m.visible = true; }); };
const attack = () => {
  if (rig.ranged) { shoot(); return; }
  if (paused || P.atk > 0) return;
  P.atk = .4; P.idle = 0; SND.swing();
  const fx = Math.sin(P.face), fz = Math.cos(P.face); let hit = false;
  stalk.forEach(s => {
    if (s.dead > 0) return;
    const dx = s.x - P.x, dz = s.z - P.z, d = Math.hypot(dx, dz);
    if (d > 3.6 || (dx * fx + dz * fz) / (d || 1) < .35) return;
    hit = true; s.hp--; s.hit = .25; s.flee = 1.2; s.vx = dx / d * 22; s.vz = dz / d * 22;
    if (s.hp <= 0) { s.dead = 45; burst(s.x, hgt(s.x, s.z) + 1, s.z); tone(520, .25, .5, 'sine'); tone(780, .2, .6, 'sine'); P.kills = (P.kills || 0) + 1; tGain(1800, 'Espinheiro dispersado'); chProg('es'); if (P.kills >= 3) unlockSkin('cacador');
      say(P.kills === 1 ? 'Espinheiro dispersado! Ele vira névoa e só volta daqui a um tempo.' : `Espinheiros dispersados: ${P.kills}.`, 5); }
    else tone(140, .3, .2, 'square');
  });
  DEVS.forEach(dv => { if (dv.dead > 0 || dv.w !== world) return; const dx = dv.x - P.x, dz = dv.z - P.z, d = Math.hypot(dx, dz); if (d > 3.8 || (dx * fx + dz * fz) / (d || 1) < .3) return; hitDev(dv, 1); });
};

// ---------- desintegração: partículas e raio ----------
const pGeo = new THREE.BoxGeometry(.09, .09, .09), pMats = {};
const pMat = c => pMats[c] || (pMats[c] = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
const parts = Array.from({ length: 220 }, () => { const m = new THREE.Mesh(pGeo, pMat(0xffffff)); m.visible = false; scene.add(m); return { m, life: 0, vx: 0, vy: 0, vz: 0 }; });
let pIdx = 0;
const disintegrate = (x, y, z, cols, n = 70, spread = .7) => { for (let i = 0; i < n; i++) { const p = parts[pIdx++ % parts.length]; p.m.material = pMat(cols[i % cols.length]); p.m.position.set(x + R(-spread, spread), y + R(-spread, spread), z + R(-spread, spread)); const a = R(0, TAU); p.vx = Math.cos(a) * R(.5, 3); p.vz = Math.sin(a) * R(.5, 3); p.vy = R(.5, 4.5); p.life = R(.8, 1.5); p.m.visible = true; p.m.scale.setScalar(R(.6, 1.6)); p.m.rotation.set(R(0, 3), R(0, 3), 0); } };
const ringMat = new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const shock = new THREE.Mesh(new THREE.RingGeometry(.2, .35, 32), ringMat); shock.rotation.x = -Math.PI / 2; scene.add(shock); let shockT = 0;
const beamMat = new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8, 1, true), beamMat); scene.add(beam2); let beamT = 0;
const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true), beamMat); beam2.add(beamCore);
const UP = new THREE.Vector3(0, 1, 0), vA = new THREE.Vector3(), vB = new THREE.Vector3();
const updParts = dt => {
  parts.forEach(p => { if (p.life <= 0) return; p.life -= dt; p.vy -= 3 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.rotation.x += dt * 4; p.m.scale.multiplyScalar(1 - dt * .9); if (p.life <= 0) p.m.visible = false; });
  if (beamT > 0) { beamT -= dt; beamMat.opacity = Math.max(0, beamT / .18); } else beamMat.opacity = 0;
  if (shockT > 0) { shockT -= dt; const k = 1 - shockT / .6; shock.scale.setScalar(1 + k * 8); ringMat.opacity = (1 - k) * .8; } else ringMat.opacity = 0;
};
let shotMsg = false;
// ---------- mira, aliados e etiquetas ----------
const mkTag = (txt, bg, fg) => { const c = document.createElement('canvas'); c.width = 320; c.height = 72; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(4, 10, 312, 52, 14); else g.rect(4, 10, 312, 52); g.fill(); g.fillStyle = fg; g.font = 'bold 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 160, 37);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); sp.scale.set(2.6, .58, 1); sp.renderOrder = 9; return sp; };
let allyTag = null, allyTagName = '', heroTag = null, heroTagName = '', heroTagT = 0;
const aimRing = new THREE.Mesh(new THREE.RingGeometry(.9, 1.2, 40), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })); aimRing.rotation.x = -Math.PI / 2; aimRing.visible = false; scene.add(aimRing);
const aimCross = new THREE.Mesh(new THREE.RingGeometry(.18, .3, 16), aimRing.material); aimCross.rotation.x = -Math.PI / 2; aimRing.add(aimCross);
let enemyTag = null, warnTag = null, aimT = null;
const blastRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 64), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide })); blastRing.rotation.x = -Math.PI / 2; blastRing.visible = false; scene.add(blastRing);
// escolhe o inimigo mais perto do centro da mira (nunca o aliado nem os amigos)
const enemyList = () => { const L = [], dk = darkness();
  if (world === 'oryn' && dk > .3) stalk.forEach(z => z.dead <= 0 && L.push({ o: z, kind: 'stalk', x: z.x, z: z.z }));
  DEVS.forEach(dv => dv.dead <= 0 && dv.w === world && L.push({ o: dv, kind: 'dev', x: dv.x, z: dv.z }));
  if (world === 'oryn') LOGS.forEach(lg => lg.alive && L.push({ o: lg, kind: 'log', x: lg.cx, z: lg.cz }));
  return L; };
// mira da bomba: no computador segue o mouse; no celular, arraste o botão 💣
let mouseNdc = null, touchAimD = 16; const rc = new THREE.Raycaster();
view.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = view.getBoundingClientRect(); mouseNdc = { x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }; });
view.addEventListener('pointerleave', () => { mouseNdc = null; });
const BOMB_MAX = 45;
let autoAim = (() => { try { return localStorage.getItem('eternum_autoaim') !== '0'; } catch (e) { return true; } })();
const toggleAutoAim = () => { autoAim = !autoAim; try { localStorage.setItem('eternum_autoaim', autoAim ? '1' : '0'); } catch (e) {} say(autoAim ? 'Mira automática <b>LIGADA</b>: a arma trava sozinha no inimigo mais perto da mira.' : 'Mira automática <b>desligada</b>: você escolhe onde mirar (mouse ou arrastando o botão 💣).', 4); };
const bombPoint = () => { let x = NaN, z = NaN;
  if (mouseNdc && !isTouch) { try { rc.setFromCamera(mouseNdc, camera); const o = rc.ray.origin, d = rc.ray.direction;
    for (let t = 1; t < 120; t += .5) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; if (!isFinite(px + py + pz)) break; if (py <= Math.max(hgt(px, pz), -.8)) { x = px; z = pz; break; } } } catch (e) {} }
  if (!isFinite(x) || !isFinite(z)) { const a = camYaw + Math.PI; x = P.x + Math.sin(a) * touchAimD; z = P.z + Math.cos(a) * touchAimD; }
  if (autoAim) { const at = aimTarget(BOMB_MAX); if (at) { x = at.x; z = at.z; } }
  let dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || .01;
  if (d > BOMB_MAX) { x = P.x + dx / d * BOMB_MAX; z = P.z + dz / d * BOMB_MAX; d = BOMB_MAX; }
  if (d < 4) { const a = camYaw + Math.PI; x = P.x + Math.sin(a) * 4; z = P.z + Math.cos(a) * 4; d = 4; }
  let lock = null, ld = autoAim ? 4.5 : 3.2; enemyList().forEach(en => { const q = Math.hypot(en.x - x, en.z - z); if (q < ld) { ld = q; lock = en; } });
  if (lock) { x = lock.x; z = lock.z; d = Math.hypot(x - P.x, z - P.z); }
  const allyIn = !!(A.rig && !A.frozen && Math.hypot(A.x - x, A.z - z) < BOMB_R - 1.5);
  return { x, z, d, lock, allyIn }; };
const aimTarget = (range = 32) => { const fx = Math.sin(camYaw + Math.PI), fz = Math.cos(camYaw + Math.PI), dk = darkness(); let best = null, bs = -1;
  const c = (o, kind, x, z) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > range || d < 1) return; const dot = (dx * fx + dz * fz) / d; if (dot < .86) return; const sc = dot - d / range * .08; if (sc > bs) { bs = sc; best = { o, kind, x, z, d }; } };
  if (world === 'oryn' && dk > .3) stalk.forEach(z => z.dead <= 0 && c(z, 'stalk', z.x, z.z));
  DEVS.forEach(dv => dv.dead <= 0 && dv.w === world && c(dv, 'dev', dv.x, dv.z));
  if (world === 'oryn') LOGS.forEach(lg => lg.alive && c(lg, 'log', lg.cx, lg.cz));
  return best; };
const hurtAlly = (amount, why) => { if (!A.rig || A.frozen) return;
  A.tempo = Math.max(0, A.tempo - amount); tLose(amount, why); SND.hurt();
  if (A.tempo <= 0) { A.frozen = true; tLose(10800, 'Aliado derrubado'); say(`<b>Você derrubou ${A.ch.name}, seu ALIADO!</b> Perdeu tempo. Chegue perto e aperte <b>T</b> para doar 1 hora e reanimar.`, 8); }
  else say(`<b>Cuidado! ${A.ch.name} é seu ALIADO</b> (etiqueta verde). Atingir o aliado custa tempo.`, 5); };
const HT_ON = 4, HT_OFF = 15; // nome aparece 4 s, some 15 s, volta
const updAim = (now, dt = 1 / 60) => {
  if (CH && (world === 'oryn' || world === 'thessa') && started) {
    if (!heroTag || heroTagName !== CH.name) { if (heroTag) scene.remove(heroTag); heroTag = mkTag(CH.name, 'rgba(10,40,70,.85)', '#bff0ff'); heroTagName = CH.name; heroTag.scale.set(2.1, .47, 1); scene.add(heroTag); heroTagT = 0; }
    heroTagT = (heroTagT + Math.min(dt, .1)) % (HT_ON + HT_OFF); const t = heroTagT;
    const a = t < .4 ? t / .4 : t < HT_ON - .6 ? 1 : t < HT_ON ? (HT_ON - t) / .6 : 0;
    heroTag.visible = a > 0 && !paused; heroTag.material.opacity = a; heroTag.position.set(P.x, P.y + (CH.id === 'k7' ? 2.7 : 3.1), P.z);
  } else if (heroTag) heroTag.visible = false;
  if (A.rig && (world === 'oryn' || world === 'thessa')) { const nm = 'ALIADO · ' + A.ch.name; if (!allyTag || allyTagName !== nm) { if (allyTag) scene.remove(allyTag); allyTag = mkTag(nm, 'rgba(20,90,50,.85)', '#b9ffd2'); allyTagName = nm; scene.add(allyTag); }
    allyTag.visible = true; allyTag.position.set(A.x, A.y + 3.2, A.z); } else if (allyTag) allyTag.visible = false;
  const ground = started && !paused && CH && (world === 'oryn' || world === 'thessa');
  if (!enemyTag) { enemyTag = mkTag('ALVO · INIMIGO', 'rgba(120,20,20,.88)', '#ffd0c8'); scene.add(enemyTag); warnTag = mkTag('⚠ ALIADO NA ÁREA', 'rgba(130,100,0,.9)', '#fff3b0'); scene.add(warnTag); }
  if (ground && CH.id === 'k7') { aimT = null; const bp = bombPoint(), y = Math.max(hgt(bp.x, bp.z), -.8);
    aimRing.visible = blastRing.visible = true; aimRing.position.set(bp.x, y + .12, bp.z); aimRing.scale.setScalar(1 + .1 * Math.sin(now / 120)); blastRing.position.set(bp.x, y + .1, bp.z); blastRing.scale.setScalar(BOMB_R);
    const col = bp.allyIn ? 0xffd23a : bp.lock ? 0xff3a2a : 0xffa23a; aimRing.material.color.setHex(col); blastRing.material.color.setHex(col);
    enemyTag.visible = !!bp.lock && !bp.allyIn; warnTag.visible = bp.allyIn; const tgY = y + (bp.lock && bp.lock.kind === 'dev' ? 4 : 3.2); enemyTag.position.set(bp.x, tgY, bp.z); warnTag.position.set(bp.x, tgY, bp.z); return; }
  blastRing.visible = false; warnTag.visible = false; aimRing.material.color.setHex(0xff4a3a);
  aimT = ground && rig && rig.ranged && autoAim ? aimTarget(34) : null;
  aimRing.visible = enemyTag.visible = !!aimT;
  if (aimT) { const y = Math.max(hgt(aimT.x, aimT.z), -.8); aimRing.position.set(aimT.x, y + .12, aimT.z); aimRing.scale.setScalar(1 + .12 * Math.sin(now / 120)); enemyTag.position.set(aimT.x, y + (aimT.kind === 'dev' ? 4 : 3.2), aimT.z); }
};
// ---------- bomba do K7 ----------
const BOMB_R = 9, bombs = [];
const bombGeo = new THREE.SphereGeometry(.32, 16, 12), bombMat = new THREE.MeshStandardMaterial({ color: 0x23262e, metalness: .6, roughness: .35 }), fuseMat = new THREE.MeshBasicMaterial({ color: 0xffa23a });
let bombCd = 0;
const throwBomb = () => {
  if (paused || !CH || CH.id !== 'k7' || (world !== 'oryn' && world !== 'thessa')) return;
  if (bombCd > 0) return;
  if (T.bal < 600) { say('Sem tempo para bombas. Cada bomba custa 10 minutos (600 s).', 4); return; }
  bombCd = 1.2; tSpend(600, null); P.atk = .35; P.idle = 0; { const q = bombPoint(); P.face = Math.atan2(q.x - P.x, q.z - P.z); }
  const m = new THREE.Mesh(bombGeo, bombMat), f = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), fuseMat); f.position.y = .34; m.add(f); m.castShadow = true;
  const fx = Math.sin(P.face), fz = Math.cos(P.face); m.position.x = P.x + fx * .8; m.position.y = P.y + 1.6; m.position.z = P.z + fz * .8; scene.add(m);
  const bp = bombPoint(), tg = bp.lock, T0 = clamp(bp.d / 26, .5, 1.5);
  const ty = Math.max(hgt(bp.x, bp.z), -.8) + .5; let vx = (bp.x - m.position.x) / T0, vz = (bp.z - m.position.z) / T0, vy = (ty - m.position.y + 11 * T0 * T0) / T0;
  if (bp.allyIn) say('⚠ Seu <b>ALIADO</b> está na área da explosão!', 3);
  bombs.push({ m, f, vx, vy, vz, t: 0, landed: 0, tg, T0 });
  sfx(700, 1, .2, .18, 'bandpass', .5); chirp(500, 300, .15, .06);
};
const explodeBomb = b => {
  const x = b.m.position.x, z = b.m.position.z, y = Math.max(hgt(x, z), -.8);
  scene.remove(b.m);
  disintegrate(x, y + .6, z, [0xffa23a, 0xffe08a, 0xff4a2a, 0x333333, 0xffffff], 200, 2.4); boomLight.position.set(x, y + 3, z); boomT = .5; burst(x, y + .5, z);
  shock.position.set(x, y + .15, z); shockT = .6;
  SND.explode(); sfx(80, .7, .9, .45, 'lowpass', .4); sfx(50, .5, 1.4, .5, 'lowpass', .6);
  let hit = 0;
  stalk.forEach(st => { if (st.dead > 0 || Math.hypot(st.x - x, st.z - z) > BOMB_R || world !== 'oryn') return; hit++; st.dead = 45; st.hp = 3; P.kills = (P.kills || 0) + 1; tGain(1800, 'Espinheiro explodido'); chProg('es'); if (P.kills >= 3) unlockSkin('cacador'); });
  DEVS.forEach(dv => { if (dv.dead > 0 || dv.w !== world || Math.hypot(dv.x - x, dv.z - z) > BOMB_R) return; hit++; hitDev(dv, 6); });
  LOGS.forEach(lg => { if (lg.alive && world === 'oryn' && Math.hypot(lg.cx - x, lg.cz - z) < BOMB_R) { hit++; breakLog(lg); } });
  if (rootV && Math.hypot(rootV.x - x, rootV.z - z) < BOMB_R + 1) freeVines(true);
  if (A.rig && !A.frozen && Math.hypot(A.x - x, A.z - z) < BOMB_R - 1.5) hurtAlly(3600, 'Bomba no aliado');
  const dp = Math.hypot(P.x - x, P.z - z); if (dp < 2.5) { P.energy = Math.max(0, P.energy - 10); P.vy = 5; say('Cuidado: a bomba te atingiu! Jogue mais longe.', 3); }
  else if (hit) say('<b>BUM!</b> ' + hit + (hit > 1 ? ' alvos atingidos.' : ' alvo atingido.'), 2);
};
const boomLight = new THREE.PointLight(0xffa23a, 0, 40, 1.5); scene.add(boomLight); let boomT = 0;
const updBombs = dt => {
  bombCd = Math.max(0, bombCd - dt); if (boomT > 0) { boomT -= dt; boomLight.intensity = Math.max(0, boomT / .5) * 14; } else boomLight.intensity = 0;
  if (shockT > 0 && boomT > 0) shock.scale.multiplyScalar(1.6);
  for (let i = bombs.length - 1; i >= 0; i--) { const b = bombs[i]; b.t += dt;
    if (!b.landed && b.tg && b.t < b.T0 - .05) { const o = b.tg.o, tx = b.tg.kind === 'log' ? o.cx : o.x, tz = b.tg.kind === 'log' ? o.cz : o.z, left = Math.max(.08, b.T0 - b.t); b.vx += ((tx - b.m.position.x) / left - b.vx) * Math.min(1, dt * 6); b.vz += ((tz - b.m.position.z) / left - b.vz) * Math.min(1, dt * 6); }
    if (!b.landed) { b.vy -= 22 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 8;
      const g = Math.max(hgt(b.m.position.x, b.m.position.z), -.8) + .32; if (b.m.position.y <= g) { b.m.position.y = g; b.landed = b.t; sfx(200, 1, .12, .15, 'lowpass'); }
      const bx = b.m.position.x, bz = b.m.position.z, near = DEVS.some(dv => dv.dead <= 0 && dv.w === world && Math.hypot(dv.x - bx, dv.z - bz) < 1.8) || (world === 'oryn' && stalk.some(st => st.dead <= 0 && Math.hypot(st.x - bx, st.z - bz) < 1.8)); if (near) b.landed = b.t - .6; }
    b.f.visible = Math.floor(b.t * 12) % 2 === 0;
    if ((b.landed && b.t - b.landed > .45) || b.t > 5) { explodeBomb(b); bombs.splice(i, 1); } }
};
const shoot = () => {
  if (paused || P.atk > 0 || (world !== 'oryn' && world !== 'thessa')) return;
  if (T.bal < 300) { say('Sem tempo para a arma desintegradora. Cada tiro custa 5 minutos (300 s).', 4); return; }
  P.atk = .32; P.aimT = 1.4; P.idle = 0; P.face = camYaw + Math.PI; tSpend(300, null);
  const fx = Math.sin(P.face), fz = Math.cos(P.face), dk = darkness(); let best = null, bd = 34;
  const consider = (o, kind) => { const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > bd || d < .5) return; if ((dx * fx + dz * fz) / d < .955) return; bd = d; best = { o, kind }; };
  if (dk > .3) stalk.forEach(z => z.dead <= 0 && consider(z, 'stalk'));
  DEVS.forEach(dv => dv.dead <= 0 && dv.w === world && consider(dv, 'dev'));
  LOGS.forEach(lg => lg.alive && world === 'oryn' && consider({ x: lg.cx, z: lg.cz }, 'log') );
  if (P.rooted > 0) { freeVines(true); }
  items.forEach(it => !it.got && (world === 'thessa' ? it.w === 'thessa' : !it.w) && consider(it, 'item'));
  if (aimT && !best) best = { o: aimT.kind === 'log' ? { x: aimT.x, z: aimT.z } : aimT.o, kind: aimT.kind === 'stalk' ? 'stalk' : aimT.kind };
  if (A.rig && !A.frozen) { const dx = A.x - P.x, dz = A.z - P.z, d = Math.hypot(dx, dz); if (d < (best ? Math.hypot(best.o.x - P.x, best.o.z - P.z) : 34) && d > .5 && (dx * fx + dz * fz) / d > .97) { best = null; hurtAlly(1800, 'Tiro no aliado'); } }
  rig.muzzle.getWorldPosition(vA);
  if (best) vB.set(best.o.x, (best.kind === 'item' ? best.o.y : best.kind === 'dev' ? best.o.y : hgt(best.o.x, best.o.z) + .9), best.o.z); else vB.set(P.x + fx * 30, vA.y, P.z + fz * 30);
  const len = vA.distanceTo(vB); beam2.position.copy(vA).lerp(vB, .5); beam2.quaternion.setFromUnitVectors(UP, vB.clone().sub(vA).normalize()); beam2.scale.set(1, len, 1); beamT = .18;
  SND.laser();
  const cA = (skinById(store.equipped).only === 'gaia' ? skinById(store.equipped).sk.trim : 0) || 0x37d6ff;
  if (!best) { disintegrate(vB.x, vB.y, vB.z, [cA, 0xffffff], 12, .2); return; }
  shock.position.set(vB.x, hgt(vB.x, vB.z) + .15, vB.z); shockT = .6;
  if (best.kind === 'dev') { hitDev(best.o, 2); return; }
  if (best.kind === 'log') { const lg = LOGS.find(q => q.cx === best.o.x && q.cz === best.o.z); if (lg) breakLog(lg); return; }
  if (best.kind === 'stalk') { SND.explode(); const z = best.o; z.dead = 45; z.hp = 3; disintegrate(vB.x, vB.y, vB.z, [cA, 0xff8a2a, 0x2a1838, 0xffffff], 90, .8); tone(90, .3, .6, 'sawtooth');
    P.kills = (P.kills || 0) + 1; tGain(1800, 'Espinheiro desintegrado'); chProg('es'); if (P.kills >= 3) unlockSkin('cacador'); }
  else { const o = best.o; o.got = true; o.m.visible = false; if (o.k === 'f') P.f++; else P.c++; disintegrate(vB.x, vB.y, vB.z, o.k === 'f' ? [0x9a98b0, cA, 0xffffff] : [0x7fe3ff, 0xffffff], 50, .4);
    tGain(o.k === 'f' ? 450 : 900, o.k === 'f' ? 'Ferrita' : 'Cristal'); chProg(o.k === 'f' ? 'fe' : 'cr');
    if (!shotMsg) { shotMsg = true; say('A arma desintegradora quebra o material em partículas e o traje absorve tudo. Coleta à distância!', 6); } }
};

// ---------- aliado: um amigo que batalha junto ----------
const A = { x: SHIP.x + 4, z: SHIP.z + 12, y: 0, face: 0, walk: 0, mv: 0, run: false, tempo: 21600, max: 21600, frozen: false, cd: 0, rig: null, ch: null, warned: false };
const allyG = new THREE.Group(); scene.add(allyG);
const iceM = new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending });
const ice = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 2.2, 16, 1, true), iceM); ice.position.y = 1.1; ice.visible = false; allyG.add(ice);
const MP_OK = !!(window.claude && typeof window.claude.use === 'function'); // modo com amigos só existe dentro do Claude
let MODES = (() => { try { return Object.assign({ ally: true, online: true }, JSON.parse(localStorage.getItem('eternum_modes') || '{}')); } catch (e) { return { ally: true, online: true }; } })();
const setAlly = () => { if (!MODES.ally) { if (A.rig) allyG.remove(A.rig.model); A.rig = null; if (allyTag) allyTag.visible = false; return; } const ch = CH.id === 'gaia' ? CHARS[0] : CHARS.find(c => c.id === 'gaia'); if (A.rig) allyG.remove(A.rig.model); A.ch = ch; A.rig = ch.build({}); shadowAll(A.rig.model); allyG.add(A.rig.model); $('allyName').textContent = 'ALIADO · ' + ch.name.toUpperCase(); };
allyHook = setAlly; setAlly();
const donate = () => {
  if (!A.rig) { say('Você está jogando <b>sem aliado</b>. Ative o aliado no Menu (Esc) se quiser doar tempo.', 4); return; }
  if (d2(P, A) > 6) { say(`Chegue mais perto de ${A.ch.name} para doar tempo.`, 3); return; }
  if (T.bal < 3600) { say('Você precisa de pelo menos 1 hora (3.600 s) para doar.', 4); return; }
  tSpend(3600, 'Doado a ' + A.ch.name); A.tempo = Math.min(A.max + 21600, A.tempo + 3600); if (A.frozen) { A.frozen = false; say(`${A.ch.name} voltou a se mexer! Obrigado pelo tempo.`, 4); }
  rig.muzzle ? rig.muzzle.getWorldPosition(vA) : vA.set(P.x, P.y + 1.4, P.z);
  for (let i = 0; i < 24; i++) { const p = parts[pIdx++ % parts.length], k = i / 24; p.m.material = pMat(0x7dffb0); p.m.position.set(lerp(P.x, A.x, k), lerp(P.y + 1.3, A.y + 1.3, k) + Math.sin(k * Math.PI) * .8, lerp(P.z, A.z, k)); p.vx = p.vz = 0; p.vy = 1; p.life = .6 + k * .5; p.m.scale.setScalar(1); p.m.visible = true; }
  [659, 880].forEach((f, i) => setTimeout(() => tone(f, .15, .4, 'sine'), i * 100));
};
const updAlly = (dt, gs, dk) => {
  if (!A.rig) return;
  if (!A.frozen) { A.tempo -= gs * .2; if (A.tempo <= 0) { A.tempo = 0; A.frozen = true; say(`<b>${A.ch.name} ficou sem tempo e congelou!</b> Chegue perto e aperte <b>T</b> para doar 1 hora.`, 8); } }
  A.mv = 0; A.run = false;
  if (!A.frozen && T.freeze <= 0) {
    let tgt = null, td = 10; stalk.forEach(z => { if (z.dead > 0 || dk < .55) return; const d = d2(z, A); if (d < td) { td = d; tgt = z; } });
    DEVS.forEach(dv => { if (dv.dead > 0 || dv.w !== world) return; const d = d2(dv, A); if (d < td) { td = d; tgt = dv; } });
    let gx, gz, spd = 7;
    if (tgt) { gx = tgt.x; gz = tgt.z; spd = 9; A.cd = Math.max(0, A.cd - dt);
      if (td < 2 && A.cd === 0 && tgt.isDev) { A.cd = 1; hitDev(tgt, 1, true); }
      else if (td < 2 && A.cd === 0) { A.cd = 1; tgt.hp--; tgt.hit = .25; tgt.flee = .6; tone(300, .08, .1, 'triangle');
        if (tgt.hp <= 0) { tgt.dead = 45; tgt.hp = 3; disintegrate(tgt.x, hgt(tgt.x, tgt.z) + .9, tgt.z, [0x7dffb0, 0xffffff, 0x2a1838], 60, .6); tGain(900, A.ch.name + ' venceu um Espinheiro'); chProg('es'); } } }
    else { gx = P.x - Math.sin(P.face) * 2.6 - Math.cos(P.face) * 1.6; gz = P.z - Math.cos(P.face) * 2.6 + Math.sin(P.face) * 1.6; }
    const dx = gx - A.x, dz = gz - A.z, d = Math.hypot(dx, dz);
    if (d > 12 && !tgt) { A.x = gx; A.z = gz; } else if (d > (tgt ? 1.6 : 1.4)) { spd = d > 6 ? 13 : spd; A.run = spd > 8; A.mv = 1; A.x += dx / d * spd * dt; A.z += dz / d * spd * dt; let df = Math.atan2(dx, dz) - A.face; df = Math.atan2(Math.sin(df), Math.cos(df)); A.face += df * Math.min(1, dt * 10); A.walk += dt * (A.run ? 13 : 9); solid(A, .5); }
    else if (tgt) { let df = Math.atan2(dx, dz) - A.face; df = Math.atan2(Math.sin(df), Math.cos(df)); A.face += df * Math.min(1, dt * 10); }
  }
  A.y = hgt(A.x, A.z);
};
const drawAlly = ts => {
  const show = !!A.rig && (world === 'oryn' || world === 'thessa'); allyG.visible = show; if (!show) return;
  allyG.position.set(A.x, A.y, A.z); allyG.rotation.y = A.face; ice.visible = A.frozen; iceM.opacity = .25 + Math.sin(ts * 3) * .08;
  const r = A.rig; if (A.frozen) return;
  const sw = A.mv ? Math.sin(A.walk) : 0; r.legL.rotation.x = sw * .8; r.legR.rotation.x = -sw * .8; r.armL.rotation.x = -sw * .7; r.armR.rotation.x = A.cd > .6 ? -2.4 : sw * .7;
  if (r.pose) r.pose({ ph: A.walk, mv: A.mv, run: A.run, air: false, aim: A.cd > .5, idle: A.mv ? 0 : 3, ts }); r.anim(ts, A.mv);
};

// ---------- noite estratégica: Torres de Luz, lâmpadas e vaga-lumes ----------
const findFree = (x, z) => { for (let r = 0; r < 40; r += 2) for (let a = 0; a < TAU; a += .6) { const q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; if (!inLake(q) && !trees.some(t => d2(t, q) < 6)) return q; } return { x, z }; };
const BEAC = [[196, 120], [120, 200], [230, 235], [70, 90], [265, 60]].map(([x, z], i) => ({ ...findFree(x, z), on: false, i }));
const beacG = new THREE.Group(); scene.add(beacG);
const stoneM = new THREE.MeshStandardMaterial({ color: 0x5c566a, roughness: .85, map: rockTex });
BEAC.forEach(b => { const y = hgt(b.x, b.z), g = new THREE.Group(); g.position.set(b.x, y, b.z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.3, 1, 8), stoneM); base.position.y = .5; g.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.45, .65, 4.2, 8), stoneM); col.position.y = 3.1; g.add(col);
  [-1, 1].forEach(sx => { const fin = new THREE.Mesh(new THREE.BoxGeometry(.15, 2.2, .6), stoneM); fin.position.set(sx * .55, 3.6, 0); fin.rotation.z = sx * -.12; g.add(fin); });
  b.mat = new THREE.MeshStandardMaterial({ color: 0x8aa0b8, emissive: 0xffd27a, emissiveIntensity: .05, roughness: .2, metalness: .1 });
  b.cry = new THREE.Mesh(new THREE.OctahedronGeometry(.6, 0), b.mat); b.cry.position.y = 5.9; b.cry.scale.y = 1.6; g.add(b.cry);
  b.ring = new THREE.Mesh(new THREE.RingGeometry(11.6, 12, 64), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); b.ring.rotation.x = -Math.PI / 2; b.ring.position.y = .2; g.add(b.ring);
  b.g = g; beacG.add(g); });
shadowAll(beacG);
const LAMPS = [], LAMP_MAX = 4;
const lampsG = new THREE.Group(); scene.add(lampsG);
const lampBodyM = new THREE.MeshStandardMaterial({ color: 0x3a3a46, metalness: .7, roughness: .35 }), bulbM = new THREE.MeshStandardMaterial({ color: 0xffe6b0, emissive: 0xffc870, emissiveIntensity: 0 });
const placeLamp = () => {
  if (world !== 'oryn' && world !== 'thessa') return;
  if (LAMPS.filter(l => l.w === world).length >= LAMP_MAX) { say(`Você já instalou as ${LAMP_MAX} lâmpadas do kit. Chegue perto de uma e aperte <b>E</b> para recolher.`, 5); return; }
  if (T.bal < 600) { say('Instalar uma lâmpada leva 10 minutos (600 s) do seu tempo, e você não tem tempo suficiente.', 5); return; }
  tSpend(600, 'Lâmpada instalada');
  buildLamp(P.x + Math.sin(P.face) * 1.6, P.z + Math.cos(P.face) * 1.6, world);
  SND.build(); [523, 784].forEach((f, i) => setTimeout(() => tone(f, .14, .25, 'triangle'), i * 80));
  if (LAMPS.length === 1) say('Lâmpada instalada! À noite ela cria uma <b>zona segura</b>: Espinheiros não entram na luz, e os Lumivagos adoram vir até ela.', 7);
};
const buildLamp = (x, z, w) => { const y = hgt(x, z), g = new THREE.Group(); g.position.set(x, y, z);
  [0, 1, 2].forEach(i => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 6), lampBodyM); const a = i * TAU / 3; leg.position.set(Math.cos(a) * .22, .45, Math.sin(a) * .22); leg.rotation.set(Math.sin(a) * .45, 0, -Math.cos(a) * .45); g.add(leg); });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.3, 8), lampBodyM); pole.position.y = 1.4; g.add(pole);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(.22, .18, 16, 1, true), lampBodyM); hood.position.y = 2.12; g.add(hood);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), bulbM); bulb.position.y = 1.98; g.add(bulb);
  shadowAll(g); lampsG.add(g); LAMPS.push({ x, z, w, g }); };
const lightSources = () => { const out = [{ x: SHIP.x, z: SHIP.z, r: 15, y: 5, k: 'ship' }]; if (world === 'oryn') BEAC.forEach(b => b.on && out.push({ x: b.x, z: b.z, r: 12, y: 6, k: 'beac' })); LAMPS.forEach(l => l.w === world && out.push({ x: l.x, z: l.z, r: 8, y: 2, k: 'lamp' })); return out; };
const litAt = (x, z) => { const q = { x, z }; return lightSources().find(src => d2(src, q) < src.r) || null; };
const lightBeacon = b => {
  if (b.on) { say('Esta Torre de Luz já está acesa. Dentro do anel dourado você está seguro à noite e o traje se recupera.', 5); return; }
  if (P.c >= 1) { P.c--; tpop('−1 cristal · Torre de Luz', '#ffd27a'); } else if (T.bal >= 1800) tSpend(1800, 'Torre de Luz'); else { say('Para acender a torre você precisa de 1 cristal ou 30 minutos (1.800 s) de tempo.', 5); return; }
  b.on = true; [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .16, .7, 'sine'), i * 120)); disintegrate(b.x, hgt(b.x, b.z) + 5.9, b.z, [0xffd27a, 0xffffff], 40, .4);
  const n = BEAC.filter(q => q.on).length;
  if (n === BEAC.length) { tGain(21600, 'Todas as Torres de Luz acesas!'); unlockSkin('farol', 'Recompensa: Portador da Luz'); say('<b>As 5 Torres de Luz estão acesas!</b> Oryn ficou mais segura à noite. +6 horas de tempo.', 9); }
  else say(`Torre de Luz acesa (${n} de ${BEAC.length}). Ela é um <b>ponto estratégico</b>: zona segura, recupera energia e, se você desmaiar, o traje te leva para a torre acesa mais próxima.`, 8);
};
// luzes de verdade: um grupo fixo de luzes vai para as fontes mais próximas (o jogo não fica lento)
const lightPool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffcf8a, 0, 26, 2); scene.add(l); return l; });
let lpT = 0;
const updLights = (dt, dk) => { lpT -= dt; if (lpT > 0) return; lpT = .25;
  const src = (world === 'oryn' || world === 'thessa') ? lightSources().filter(q => q.k !== 'ship').sort((a, b) => d2(a, P) - d2(b, P)) : [];
  lightPool.forEach((l, i) => { const q = src[i]; if (q && dk > .15) { l.position.set(q.x, hgt(q.x, q.z) + q.y, q.z); l.intensity = dk * (q.k === 'beac' ? 3.2 : 2.2); l.distance = q.k === 'beac' ? 30 : 18; } else l.intensity = 0; }); };
// vaga-lumes (só aparecem à noite)
const FF = 420, ffPos = new Float32Array(FF * 3), ffBase = [];
for (let i = 0; i < FF; i++) { const t = trees[i % trees.length], a = R(0, TAU), r = R(2, 9), x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; ffBase.push([x, hgt(x, z) + R(.6, 3.2), z, R(0, TAU)]); }
const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({ color: 0xd8ff7a, size: .22, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.frustumCulled = false; scene.add(fireflies);
const updNight = (ts, dk) => {
  ffMat.opacity = world === 'oryn' ? clamp((dk - .25) * 2, 0, 1) : 0;
  if (ffMat.opacity > 0) { for (let i = 0; i < FF; i++) { const b = ffBase[i]; ffPos[i * 3] = b[0] + Math.sin(ts * .7 + b[3]) * .8; ffPos[i * 3 + 1] = b[1] + Math.sin(ts * 1.3 + b[3] * 2) * .35; ffPos[i * 3 + 2] = b[2] + Math.cos(ts * .6 + b[3]) * .8; } ffGeo.attributes.position.needsUpdate = true; }
  bulbM.emissiveIntensity = dk > .15 ? 2.2 + Math.sin(ts * 13) * .08 : .2;
  LAMPS.forEach(l => l.g.visible = l.w === world);
  BEAC.forEach(b => { b.mat.emissiveIntensity = b.on ? (dk > .15 ? 3 : 1) + Math.sin(ts * 2 + b.i) * .3 : .05; b.cry.rotation.y = ts * (b.on ? .8 : .1); b.ring.material.opacity = b.on ? (.12 + dk * .35) : 0; });
};

// ---------- obstáculos que fazem perder tempo ----------
const swirlTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(190,120,255,.95)'); gr.addColorStop(.6, 'rgba(90,40,170,.75)'); gr.addColorStop(1, 'rgba(40,10,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(230,200,255,.55)'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); for (let a = 0; a < 9; a += .08) { const r = a * 13; g.lineTo(128 + Math.cos(a + k * 1.57) * r, 128 + Math.sin(a + k * 1.57) * r); } g.stroke(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
const obstG = new THREE.Group(); scene.add(obstG);
const lerpP = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
const routes = [[SHIP, HOME], [SHIP, MONO], [HOME, MONO]];
const POCAS = [], VINES = [], LOGS = [];
routes.forEach(([a, b], i) => { [.32, .7].forEach((t, k) => { const q = lerpP(a, b, t), off = (k ? 1 : -1) * 3; const nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz); const pt = findFree(q.x + nx / nl * off, q.z + nz / nl * off); (k ? VINES : POCAS).push({ ...pt, r: k ? 1.7 : 4.2 }); });
  const m = lerpP(a, b, .5), dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz), px = -dz / dl, pz = dx / dl; LOGS.push({ x1: m.x - px * 5, z1: m.z - pz * 5, x2: m.x + px * 5, z2: m.z + pz * 5, cx: m.x, cz: m.z, alive: true }); });
for (let i = 0; i < 7; i++) POCAS.push({ ...findFree(R(30, WORLD - 30), R(30, WORLD - 30)), r: R(3.2, 4.8) });
for (let i = 0; i < 8; i++) VINES.push({ ...findFree(R(30, WORLD - 30), R(30, WORLD - 30)), r: 1.7 });
const pocaM = new THREE.MeshBasicMaterial({ map: swirlTex, transparent: true, depthWrite: false, toneMapped: false });
POCAS.forEach(q => { if (d2(q, SHIP) < 18) q.dead = true; const m = new THREE.Mesh(new THREE.CircleGeometry(q.r, 40), pocaM); m.rotation.x = -Math.PI / 2; m.position.set(q.x, hgt(q.x, q.z) + .08, q.z); q.m = m; m.visible = !q.dead; obstG.add(m); });
const vineM = new THREE.MeshStandardMaterial({ color: 0x2d1f3a, emissive: 0x7a2a8a, emissiveIntensity: .35, roughness: .7 });
VINES.forEach(v => { if (d2(v, SHIP) < 18) v.dead = true; const g = new THREE.Group(); g.position.set(v.x, hgt(v.x, v.z), v.z); v.parts = [];
  for (let k = 0; k < 9; k++) { const a = k * TAU / 9, c = new THREE.Mesh(new THREE.ConeGeometry(.08, 1.4, 5), vineM); c.position.set(Math.cos(a) * .9, .1, Math.sin(a) * .9); c.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); c.scale.y = .15; g.add(c); v.parts.push(c); }
  v.g = g; v.armed = true; v.cd = 0; g.visible = !v.dead; obstG.add(g); });
const logM = new THREE.MeshStandardMaterial({ color: 0x4a3a40, map: barkTex, roughness: .9 }), spikeM = new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x3a8ab8, emissiveIntensity: .6, roughness: .15, metalness: .2 });
LOGS.forEach(lg => { const g = new THREE.Group(), len = Math.hypot(lg.x2 - lg.x1, lg.z2 - lg.z1); g.position.set(lg.cx, hgt(lg.cx, lg.cz) + .45, lg.cz); g.rotation.y = Math.atan2(lg.x2 - lg.x1, lg.z2 - lg.z1);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, len, 12), logM); trunk.rotation.x = Math.PI / 2; g.add(trunk);
  for (let k = 0; k < 9; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.16, R(.9, 1.4), 5), spikeM); sp.position.set(R(-.15, .15), .55 + .4, -len / 2 + .6 + k * (len - 1.2) / 8); sp.rotation.set(R(-.3, .3), 0, R(-.3, .3)); g.add(sp); }
  lg.g = g; obstG.add(g); });
shadowAll(obstG);
const LOG_H = 1.9;
const segDist = (o, lg) => { const ax = lg.x1, az = lg.z1, bx = lg.x2 - ax, bz = lg.z2 - az, t = clamp(((o.x - ax) * bx + (o.z - az) * bz) / (bx * bx + bz * bz), 0, 1); const cx = ax + bx * t, cz = az + bz * t; return { d: Math.hypot(o.x - cx, o.z - cz), cx, cz }; };
const breakLog = lg => { lg.alive = false; lg.g.visible = false; const len = Math.hypot(lg.x2 - lg.x1, lg.z2 - lg.z1); for (let k = 0; k <= 4; k++) { const q = lerpP({ x: lg.x1, z: lg.z1 }, { x: lg.x2, z: lg.z2 }, k / 4); disintegrate(q.x, hgt(q.x, q.z) + .8, q.z, [0x9fdcff, 0x4a3a40, 0xffffff], 24, .6); } tone(110, .3, .5, 'sawtooth'); say('Barreira desintegrada! Caminho livre, sem precisar dar a volta.', 4); };
let rootV = null, pocaMsg = false;
const freeVines = shot => { if (!rootV) return; P.rooted = 0; rootV.armed = false; rootV.cd = 30; disintegrate(rootV.x, hgt(rootV.x, rootV.z) + .6, rootV.z, [0x7a2a8a, 0x2d1f3a], shot ? 40 : 16, .8); rootV = null; tone(660, .12, .2, 'sine'); };
const updObstacles = (dt, gs) => {
  if (world !== 'oryn') { P.inPoca = false; return; }
  const ground = P.y <= hgt(P.x, P.z) + .12;
  P.inPoca = ground && POCAS.some(q => !q.dead && d2(q, P) < q.r);
  if (P.inPoca && T.freeze <= 0) { tLose(dt * 900, null); if (!pocaMsg) { pocaMsg = true; say('<b>Poça Temporal!</b> Ela te prende e devora seu tempo. Dica: <b>pule (Espaço)</b> para sair rápido, ou use a Pausa Temporal (Q).', 8); } }
  VINES.forEach(v => { if (v.dead) return; if (!v.armed) { v.cd -= dt; if (v.cd <= 0) v.armed = true; }
    if (v.armed && !rootV && ground && d2(v, P) < v.r && T.freeze <= 0) { rootV = v; P.rooted = 4; tone(150, .25, .4, 'sawtooth'); SND.rustle(); say('<b>Preso nas vinhas!</b> Aperte <b>Espaço</b> várias vezes para se soltar' + (rig.ranged ? ', ou atire (botão esquerdo).' : '.'), 6); } });
  if (P.rooted > 0) { if (T.freeze > 0) freeVines(false); else { P.rooted -= dt; tLose(dt * 1200, null); if (P.rooted <= 0) freeVines(false); } }
};
const animObstacles = ts => { if (world !== 'oryn') return; POCAS.forEach((q, i) => { if (q.m) q.m.rotation.z = ts * .6 + i; });
  VINES.forEach(v => { const up = rootV === v ? 1 : v.armed ? .15 : .05; v.parts.forEach((c, k) => { c.scale.y += (up - c.scale.y) * .15; c.position.y = .1 + c.scale.y * .6; if (rootV === v) c.rotation.y = ts * 2 + k; }); }); };

// ---------- Devoradores de Tempo: monstros que roubam o seu tempo ----------
const devBellM = new THREE.MeshStandardMaterial({ color: 0x6a2bd8, emissive: 0x4a12a8, emissiveIntensity: .9, transparent: true, opacity: .72, roughness: .2 });
const devCoreM = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb347, emissiveIntensity: 2.2 });
const devG = new THREE.Group(); scene.add(devG);
const mkDev = (x, z, w) => { const g = new THREE.Group();
  const bell = new THREE.Mesh(new THREE.SphereGeometry(.85, 22, 14, 0, TAU, 0, Math.PI * .58), devBellM); g.add(bell);
  const core = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10), devCoreM); core.position.y = .1; g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .04, 8, 36), devCoreM); ring.rotation.x = Math.PI / 2; ring.position.y = .05; g.add(ring);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(.04, .5, .02), devCoreM); hand.position.y = .3; core.add(hand);
  const tent = Array.from({ length: 7 }, (_, k) => { const a = k * TAU / 7, t = new THREE.Group(); t.position.set(Math.cos(a) * .55, 0, Math.sin(a) * .55); const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .015, 1.3, 6), devBellM); m.position.y = -.65; t.add(m); g.add(t); return t; });
  devG.add(g); return { x, z, hx: x, hz: z, y: hgt(x, z) + 1.6, w, hp: 2, dead: 0, vx: 0, vz: 0, g, core, hand, tent, stolen: 0, popT: 0, isDev: true, ph: R(0, TAU) }; };
const DEVS = [[HOME.x + 10, HOME.z - 14], [MONO.x - 16, MONO.z + 12], [MONO.x + 14, MONO.z + 6], [(SHIP.x + MONO.x) / 2 + 8, (SHIP.z + MONO.z) / 2], [BEAC[1].x + 10, BEAC[1].z], [80, 160]].map(([x, z]) => { const q = findFree(x, z); return mkDev(q.x, q.z, 'oryn'); });
const hitDev = (dv, dmg, byAlly) => { dv.hp -= dmg; tone(330, .15, .15, 'square'); SND.land(); dv.vx += (dv.x - P.x) * 2; dv.vz += (dv.z - P.z) * 2;
  if (dv.hp > 0) return;
  dv.dead = 90; dv.g.visible = false; SND.explode(); disintegrate(dv.x, dv.y, dv.z, [0x8a4bff, 0xffd27a, 0xffffff], 90, .9); tone(880, .2, .5, 'sine'); tone(1320, .15, .6, 'sine');
  const back = Math.round(dv.stolen) + 1200; dv.stolen = 0; tGain(back, byAlly ? A.ch.name + ' destruiu um Devorador' : 'Tempo recuperado do Devorador'); chProg('cf');
  P.devK = (P.devK || 0) + 1; if (P.devK === 1) say('Devorador de Tempo destruído! Todo o tempo que ele roubou <b>voltou para você</b>, com bônus.', 6); };
const updDevs = (dt, gs) => {
  DEVS.forEach(dv => { if (dv.w !== world) return;
    if (dv.dead > 0) { dv.dead -= dt; if (dv.dead <= 0) { dv.hp = 2; dv.x = dv.hx; dv.z = dv.hz; dv.g.visible = true; } return; }
    if (T.freeze > 0) return;
    const tg = A.rig && !A.frozen && d2(dv, A) < d2(dv, P) ? A : P, d = d2(dv, tg) || .01; let tx = 0, tz = 0, sp = 0;
    const home = d2(dv, { x: dv.hx, z: dv.hz });
    if (d < 18 && d2(tg, SHIP) > 15 && home < 45) { tx = (tg.x - dv.x) / d; tz = (tg.z - dv.z) / d; sp = 7.6; }
    else if (home > 3) { tx = (dv.hx - dv.x) / home; tz = (dv.hz - dv.z) / home; sp = 5; } else { tx = Math.cos(dv.ph + real * .5); tz = Math.sin(dv.ph + real * .5); sp = 1.5; }
    dv.vx += (tx * sp - dv.vx) * dt * 2.5; dv.vz += (tz * sp - dv.vz) * dt * 2.5; dv.x += dv.vx * dt; dv.z += dv.vz * dt; solid(dv, .9);
    dv.y = hgt(dv.x, dv.z) + 1.6;
    if (d < 1.7) { const steal = dt * 1500; if (tg === P) { const v = Math.min(steal, T.bal); tLose(v, null); dv.stolen += v; } else { A.tempo = Math.max(0, A.tempo - steal); dv.stolen += steal; }
      dv.popT -= dt; if (dv.popT <= 0) { dv.popT = 1; tpop('−1.500 s · Devorador de Tempo', '#c08bff'); if (!P.devMsg) { P.devMsg = true; say('<b>Um Devorador de Tempo está sugando o seu tempo!</b> Fuja correndo ou destrua ele para recuperar tudo o que ele roubou.', 7); } } }
  }); };
const animDevs = ts => { DEVS.forEach(dv => { if (dv.w !== world || dv.dead > 0) { dv.g.visible = false; return; } dv.g.visible = true; const k = 1 + Math.min(dv.stolen / 20000, .6);
  dv.g.position.set(dv.x, dv.y + Math.sin(ts * 2 + dv.ph) * .25, dv.z); dv.g.scale.setScalar(k); dv.hand.rotation.z = -ts * 3; dv.tent.forEach((t, i) => { t.rotation.x = Math.sin(ts * 3 + i) * .35; t.rotation.z = Math.cos(ts * 2.5 + i) * .3; }); }); };

// ---------- controles ----------
addEventListener('keydown', e => {
  if (splashOn) { e.preventDefault(); closeSplash(); return; }
  if (window.ETERNUM_PAUSA) return;
  const k = e.key.toLowerCase(); keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === 'escape' && $('pause').style.display !== 'none') { closePause(); return; }
  if (k === 'escape' && started && !overlaysOpen()) { openPause(); return; }
  if ($('pause').style.display !== 'none') return;
  if (k === 'o' || (k === 'escape' && $('opts').style.display !== 'none')) { if (!wardOpen) $('opts').style.display === 'none' ? openOpts() : closeOpts(); return; }
  if ($('opts').style.display !== 'none') return;
  if (k === 'k' || (k === 'escape' && wardOpen)) { if ($('end').style.display === 'none' && $('journal').style.display === 'none') wardOpen ? closeWard() : openWard('col'); return; }
  if (wardOpen) return;
  if (k === 'j' || (k === 'escape' && $('journal').style.display !== 'none')) { if ($('start').style.display === 'none' && $('end').style.display === 'none') toggleJournal(); return; }
  if (paused) return;
  if (k === 'e') interact();
  if (k === 'q') pauseTime();
  if (k === 't') donate();
  if (k === 'l') placeLamp();
  if (k === 'b') { if (CH.id === 'k7') throwBomb(); else say('A bomba é a arma do <b>K7</b>. Troque de personagem no Menu.', 3); }
  if (k === 'n') toggleAutoAim();
  if (k === 'v') toggleFaceCam();
  if (k === 'g') { guideOn = !guideOn; try { localStorage.setItem('eternum_guia', guideOn ? '1' : '0'); } catch (e) {} say(guideOn ? 'Trilha-guia <b>ligada</b>: siga os pontos azuis.' : 'Trilha-guia desligada (G liga).', 2.5); }
  if (k === ' ' && P.rooted > 0) { P.rooted -= .7; tone(300 + Math.random() * 200, .08, .08, 'square'); if (P.rooted <= 0) freeVines(false); }
  else if (k === ' ' && P.y <= Math.max(hgt(P.x, P.z), -.9) + .05) { P.vy = CH.jump * (P.inPoca ? 1.15 : 1); P.idle = 0; SND.jump(); }
  if (k === 'f') { if (P.batt > 5 || P.lamp || true) { P.lamp = !P.lamp; SND.lampOn(); say(P.lamp ? 'Lanterna <b>ligada</b> (F apaga).' : 'Lanterna <b>apagada</b>.', 1.5); } }
  if (k === 'm') { muted = !muted; if (amb) amb.gain.value = muted ? 0 : .05; if (master) master.gain.value = muted ? 0 : .9; say(muted ? 'Som desligado (M para ligar).' : 'Som ligado.', 2); }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let drag = null;
view.addEventListener('pointerdown', e => { if (e.button === 0 && e.pointerType === 'mouse') { attack(); return; } drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; view.style.cursor = 'grabbing'; });
view.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const ts = e.pointerType === 'touch' ? 1.5 : 1; camYaw -= (e.clientX - drag.x) * .006 * ts; camPitch = clamp(camPitch + (e.clientY - drag.y) * .004 * ts, .08, 1.1); drag.x = e.clientX; drag.y = e.clientY; });
addEventListener('pointerup', e => { if (drag && e.pointerId !== drag.id) return; drag = null; view.style.cursor = 'grab'; });
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) drag = null; });

// ---------- celular: controles de toque ----------
const joy = { x: 0, y: 0 };
const isTouch = (() => { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } })();
if (isTouch) document.body.classList.add('touch');
const keyEv = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k }));
const tap = k => { keyEv('keydown', k); keyEv('keyup', k); };
(() => {
  const J = $('joy'), K = $('joyK'); let jid = null, R = 50;
  const setJ = e => { const r = J.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; K.style.transform = `translate(${dx}px,${dy}px)`; };
  J.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; try { J.setPointerCapture(e.pointerId); } catch (_) {} setJ(e); });
  J.addEventListener('pointermove', e => { if (e.pointerId === jid) setJ(e); });
  const endJ = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; K.style.transform = ''; };
  J.addEventListener('pointerup', endJ); J.addEventListener('pointercancel', endJ);
  const btn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (ac && ac.state === 'suspended') ac.resume(); fn(); });
  btn('tAtk', () => { if (!paused) attack(); });
  btn('tJump', () => tap(' '));
  (() => { const B = $('tBomb'); let bid = null, sx = 0, sy = 0, sd = 16, moved = false;
    B.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bid = e.pointerId; try { B.setPointerCapture(bid); } catch (_) {} sx = e.clientX; sy = e.clientY; sd = touchAimD; moved = false; B.classList.add('on'); if (ac && ac.state === 'suspended') ac.resume(); say('Arraste: <b>para cima</b> = mais longe, <b>para os lados</b> = mirar. Solte para lançar.', 3); });
    B.addEventListener('pointermove', e => { if (e.pointerId !== bid) return; const dx = e.clientX - sx, dy = sy - e.clientY; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; touchAimD = clamp(sd + dy * .18, 4, BOMB_MAX); camYaw -= (e.clientX - (B._lx ?? sx)) * .008; B._lx = e.clientX; });
    const up = e => { if (e.pointerId !== bid) return; bid = null; B._lx = undefined; B.classList.remove('on'); if (e.type === 'pointerup') tap('b'); };
    B.addEventListener('pointerup', up); B.addEventListener('pointercancel', up); })();
  btn('tUse', () => tap('e'));
  let runOn = false; btn('tRun', () => { runOn = !runOn; $('tRun').classList.toggle('on', runOn); keys['shift'] = runOn; say(runOn ? 'Correndo (gasta tempo). Toque de novo para andar.' : 'Andando.', 1.5); });
  setInterval(() => { if (runOn) keys['shift'] = true; }, 300);
  document.querySelectorAll('#touch .tSm').forEach(b => {
    const k = b.dataset.k;
    if (k === 'z') { b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} keyEv('keydown', 'z'); b.classList.add('on'); }); const up = () => { keyEv('keyup', 'z'); b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
    else b.addEventListener('pointerdown', e => { e.preventDefault(); tap(k); });
  });
  document.querySelectorAll('#tTops button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); const a = b.dataset.a;
    if (a === 'menu') tap('Escape'); else if (a === 'skins') tap('k'); else if (a === 'diario') tap('j'); else if (a === 'som') tap('m');
    else if (a === 'clean') toggleClean(); else if (a === 'fs') toggleFS(); else if (a === 'auto') toggleAutoAim(); else if (a === 'face') toggleFaceCam(); }));
  if (isTouch) { const lbl = () => { $('tAtkL').textContent = rig && rig.ranged ? 'ATIRAR' : 'ATACAR'; }; setInterval(lbl, 800); }
})();
const toggleFS = () => { const d = document, el = d.documentElement, on = d.fullscreenElement || d.webkitFullscreenElement;
  try { if (on) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const fn = el.requestFullscreen || el.webkitRequestFullscreen; if (!fn) throw 0; const r = fn.call(el); if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) {} }).catch(() => fsFail()); } catch (e) { fsFail(); } };
const fsFail = () => say(isTouch ? 'Este celular não deixa a página ocupar a tela toda aqui. Use a versão <b>aplicativo</b> (Adicionar à Tela de Início) e toque em 👁 para esconder as informações.' : 'Aperte <b>F11</b> no teclado para tela cheia.', 7);
addEventListener('keydown', e => { if (e.key === 'F11' || e.key.toLowerCase() === 'p' && !e.repeat && started) { if (e.key !== 'F11') toggleFS(); } });
// câmera de rosto: mostra o personagem de frente e de perto
let faceCam = null;
const toggleFaceCam = () => { if (faceCam) { camYaw = faceCam.y; camDist = faceCam.d; camPitch = faceCam.p; faceCam = null; say('Câmera normal.', 1.5); return; }
  faceCam = { y: camYaw, d: camDist, p: camPitch }; camYaw = P.face; camDist = 2.8; camPitch = .08; say('📸 Câmera de rosto (V ou 📸 para voltar).', 3); };
const toggleClean = () => { const on = document.body.classList.toggle('clean'); say(on ? 'Tela limpa: só o jogo. Toque em 👁 (ou H) para ver as informações.' : 'Informações visíveis.', 2.5); };
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && started && !e.repeat) toggleClean(); });
let portraitTip = false;
const saveModes = () => { try { localStorage.setItem('eternum_modes', JSON.stringify(MODES)); } catch (e) {} };
const renderModes = () => document.querySelectorAll('[data-modes]').forEach(el => {
  const seg = (key, a, b) => `<div class="seg" role="group"><button type="button" data-m="${key}" data-v="1" aria-pressed="${!!MODES[key]}">${a}</button><button type="button" data-m="${key}" data-v="0" aria-pressed="${!MODES[key]}">${b}</button></div>`;
  el.innerHTML = `<div class="mrow"><span class="mlbl">Aliado</span>${seg('ally', '🤝 Com aliado', '🚶 Sem aliado')}</div>
  ${MP_OK ? `<div class="mrow"><span class="mlbl">Modo</span>${seg('online', '👥 Com amigos', '🎧 Sozinho')}</div>` : ''}
  <div class="mrow"><span class="mnote">${MODES.ally ? 'Um aliado te acompanha e ajuda contra monstros (você pode doar tempo a ele).' : 'Só você no planeta: mais difícil e sem doar tempo.'} ${!MP_OK ? '' : MODES.online ? 'Quem abrir o jogo pelo link compartilhado aparece no seu mapa.' : 'Ninguém te vê e você não vê ninguém.'}</span></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('[data-modes] button[data-m]'); if (!b) return;
  const k = b.dataset.m, v = b.dataset.v === '1'; if (MODES[k] === v) return; MODES[k] = v; saveModes(); renderModes();
  if (k === 'ally') { setAlly(); if (v && A.rig) { A.x = P.x - 2; A.z = P.z - 2; A.frozen = false; } }
  if (k === 'online' && !v && room) { try { room.presence({ g: null }); } catch (_) {} }
  say(k === 'ally' ? (v ? 'Aliado <b>ativado</b>.' : 'Jogando <b>sem aliado</b>.') : (v ? 'Modo <b>com amigos</b>.' : 'Modo <b>sozinho</b>.'), 2.5); });
renderModes();
$('goFS').onclick = toggleFS; $('pFS').onclick = toggleFS;
// mostra se cada liga/desliga está LIGADO ou desligado (teclado e botões de toque)
const syncStates = () => { const st = { f: !!P.lamp, m: !muted, g: guideOn, r: !!keys['shift'], n: autoAim };
  document.querySelectorAll('#states span').forEach(e => e.classList.toggle('on', st[e.dataset.s]));
  const q = sel => document.querySelector(sel);
  q('#touch .tSm[data-k=f]').classList.toggle('on', st.f); q('#touch .tSm[data-k=g]').classList.toggle('on', st.g);
  const sb = q('#tTops [data-a=som]'); sb.classList.toggle('on', st.m); sb.querySelector('i').textContent = st.m ? '🔊' : '🔇'; sb.querySelector('small').textContent = st.m ? 'Som ligado' : 'Som desl.';
  q('#tTops [data-a=clean]').classList.toggle('on', document.body.classList.contains('clean')); q('#tTops [data-a=auto]').classList.toggle('on', autoAim); };
setInterval(() => { try { syncStates(); } catch (e) {} }, 200);
view.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .01, 2.6, 22); e.preventDefault(); }, { passive: false });
$('go').disabled = false; $('go').textContent = 'Começar a explorar';
$('splashMsg').textContent = isTouch ? 'Toque na tela para começar' : 'Clique ou aperte qualquer tecla para começar';
let splashOn = true;
const closeSplash = () => { if (!splashOn) return; splashOn = false; $('splash').style.transition = 'opacity .6s'; $('splash').style.opacity = 0; setTimeout(() => $('splash').style.display = 'none', 600); tone(392, .12, .6, 'sine'); };
$('splash').addEventListener('click', closeSplash);
const pick = $('pick');
const drawPick = () => {
  pick.innerHTML = CHARS.map(c => c.locked
    ? `<div class="who lock" aria-disabled="true"><span class="pic">?</span><b>${c.name}</b><small>${c.tag}</small></div>`
    : `<button class="who" data-id="${c.id}" aria-pressed="${c === CH}"><img class="pic" src="${c.img}" alt=""><b>${c.name}</b><small>${c.tag}</small></button>`).join('');
  $('whoDesc').textContent = CH.desc;
};
pick.addEventListener('click', e => { const b = e.target.closest('button.who'); if (!b) return; useChar(CHARS.find(c => c.id === b.dataset.id)); drawPick(); tone(660, .1, .15, 'sine'); });
drawPick();
let started = false;
['keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { if (ac && ac.state === 'suspended') ac.resume(); }));
document.addEventListener('click', e => { if (e.target.closest('button')) SND.click(); });
$('go').onclick = () => { $('start').style.display = 'none'; if (started) { paused = overlaysOpen(); say('De volta ao jogo' + (CH ? ` com ${CH.name}` : '') + '!', 3); return; } started = true; $('go').textContent = 'Continuar'; paused = false; audioInit(); learn('nave'); setTimeout(() => say((CH.id === 'k7' ? 'Bem-vindo a Oryn, K7! ' : 'Bem-vinda a Oryn, Zzeru! ') + 'Sistemas danificados. Colete <b>4 ferritas</b> (rochas cinzentas) e <b>3 cristais</b> (azuis) e volte aqui. Cuidado quando escurecer.', 9), 2600); };
$('jClose').onclick = toggleJournal;
$('cont').onclick = () => { $('end').style.display = 'none'; paused = overlaysOpen(); if (!cardFinal && stage === 4) say('Núcleo de Ressonância guardado! Volte à nave (siga o feixe azul). O motor também precisa de <b>2 ferritas</b>.', 9); };

// ---------- simulação ----------
let world = 'oryn', obstacles = trees, fixedSolids = [{ x: SHIP.x, z: SHIP.z, r: 4.6 }, { x: MONO.x, z: MONO.z, r: 2.2 }, ...BEAC.map(b => ({ x: b.x, z: b.z, r: 1.3 }))];
const solid = (o, r) => {
  for (const t of obstacles) { const d = d2(o, t), m = .9 * t.s + r; if (d < m && d > 0) { o.x = t.x + (o.x - t.x) / d * m; o.z = t.z + (o.z - t.z) / d * m; } }
  if (world === 'oryn') for (const lg of LOGS) { if (!lg.alive || (o === P && P.y - hgt(P.x, P.z) > LOG_H - .2)) continue; const sd = segDist(o, lg), m = .6 + r; if (sd.d < m && sd.d > 0) { o.x = sd.cx + (o.x - sd.cx) / sd.d * m; o.z = sd.cz + (o.z - sd.cz) / sd.d * m; } }
  for (const s of fixedSolids) { const d = d2(o, s), m = s.r + r; if (d < m && d > 0) { o.x = s.x + (o.x - s.x) / d * m; o.z = s.z + (o.z - s.z) / d * m; } }
  o.x = clamp(o.x, 6, WORLD - 6); o.z = clamp(o.z, 6, WORLD - 6);
};
let lastNote = -1, wasAligned = false, heard = false;
const update = dt => {
  real += dt;
  const wait = keys['z'] && T.freeze <= 0; T.freeze = Math.max(0, T.freeze - dt); if (T.freeze <= 0) gt += dt * (wait ? 20 : 1);
  const dk = darkness(), al = aligned();
  // a moeda TEMPO
  const gs = T.freeze > 0 ? 0 : dt * (wait ? 20 : 1) * TSCALE;
  if (wait) tSpend(gs, null, true);
  if (P.lamp && !wait) tSpend(gs * .5, null, dk < .3); // lanterna acesa de dia = tempo desperdiçado
  if (P.moving && keys['shift'] && !wait) tSpend(gs * .3, null);
  if (T.bal <= 0 && !T.tired) { T.tired = true; P.lamp = false; say('Seu tempo de hoje acabou! Sem tempo, não dá para correr nem usar a lanterna. À meia-noite o dia recomeça com 86.400 segundos.', 9); }
  if (T.bal <= 0) P.lamp = false;
  { const sd = secOfDay(); if (sd < T.lastSec - 1000) endDay(); T.lastSec = sd; }
  if (world === 'oryn' || world === 'thessa') { updAlly(dt, gs, dk); updObstacles(dt, gs); updDevs(dt, gs); }
  P.aimT = Math.max(0, (P.aimT || 0) - dt);
  if (stage > T.lastStage) { tGain(10800, 'Missão concluída'); T.lastStage = stage; chProg('mi'); setTimeout(() => saveGame(true), 1500); }
  const oryn = world === 'oryn';
  if (oryn && al && !wasAligned) learn('luas');
  wasAligned = al;
  // câmera pelas setas
  if (keys['arrowleft']) camYaw += dt * 2; if (keys['arrowright']) camYaw -= dt * 2;
  // jogadora: movimento relativo à câmera
  let fw = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0), st = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0);
  if (Math.hypot(joy.x, joy.y) > .18) { fw = -joy.y; st = joy.x; }
  if (wait) fw = st = 0;
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  let mx = -sy * fw + cy * st, mz = -cy * fw - sy * st;
  const ml = Math.hypot(mx, mz); P.moving = ml > 0 ? 1 : 0; P.idle = ml || wait ? 0 : (P.idle || 0) + dt;
  if (ml) {
    const sp = (keys['shift'] && T.bal > 0 ? 13 : 7) * (oryn && inLake(P) ? .55 : 1) * (P.inPoca ? .3 : 1) * (P.rooted > 0 ? 0 : 1);
    P.x += mx / ml * sp * dt; P.z += mz / ml * sp * dt;
    const want = Math.atan2(mx, mz); let df = want - P.face; df = Math.atan2(Math.sin(df), Math.cos(df)); P.face += df * Math.min(1, dt * 12);
    P.walk += dt * (keys['shift'] ? 13 : 9);
  }
  solid(P, .5);
  const ground = Math.max(hgt(P.x, P.z), oryn && inLake(P) ? -.9 : -99);
  P.vy -= 25 * dt; P.y += P.vy * dt; if (P.y < ground) { P.y = ground; P.vy = 0; }
  P.atk = Math.max(0, (P.atk || 0) - dt);
  if (P.lamp) { const was = P.batt; P.batt = Math.max(0, P.batt - CH.drain * .08 * dt); if (was > 0 && P.batt <= 0) say('Bateria da lanterna no fim: ela <b>continua acesa</b>, mas mais fraca. Desligue (F) um pouco para recarregar.', 6); }
  else P.batt = Math.min(100, P.batt + 6 * dt);
  if (dk < .3 || litAt(P.x, P.z)) P.energy = Math.min(100, P.energy + 4 * dt);
  if (oryn) {
  // lumivagos
  herd.forEach(h => {
    if (T.freeze > 0) return; h.w -= dt; if (h.w < 0) { h.a = R(0, TAU); h.w = R(2, 5); }
    let tx = Math.cos(h.a) * 2.5, tz = Math.sin(h.a) * 2.5;
    let home = HOME; if (dk > .4) { const ls = lightSources().filter(q => q.k !== 'ship' && d2(q, h) < 45).sort((a, b) => d2(a, h) - d2(b, h))[0]; if (ls) home = ls; }
    const dh = d2(h, home); if (dh > (home === HOME ? 38 : 7)) { tx += (home.x - h.x) / dh * 5; tz += (home.z - h.z) / dh * 5; }
    const dp = d2(h, P);
    if (P.lamp && dp < 34 && dp > 6) { tx += (P.x - h.x) / dp * 7; tz += (P.z - h.z) / dp * 7; if (dh > 60) { tx *= .2; tz *= .2; } }
    herd.forEach(o => { if (o !== h) { const d = d2(o, h); if (d < 4 && d > 0) { tx += (h.x - o.x) / d * 4; tz += (h.z - o.z) / d * 4; } } });
    h.vx += (tx - h.vx) * dt * 2; h.vz += (tz - h.vz) * dt * 2; h.x += h.vx * dt; h.z += h.vz * dt; solid(h, 1.4);
  });
  // espinheiros
  stalk.forEach(s => {
    s.hit = Math.max(0, s.hit - dt); if (T.freeze > 0) return;
    if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) { s.hp = 3; s.x = s.hx; s.z = s.hz; s.vx = s.vz = 0; } return; }
    s.cd = Math.max(0, s.cd - dt); s.flee = Math.max(0, s.flee - dt);
    const dP = d2(s, P) || .01, tg = A.rig && !A.frozen && oryn && d2(s, A) < dP ? A : P, dp = d2(s, tg) || .01; let tx = 0, tz = 0, sp = 0;
    if (P.lamp && dP < 28) { s.flee = 2.2; if (dk > .35 && dP < 26) learn('espi'); }
    const lz = dk > .2 ? litAt(s.x, s.z) : null;
    if (lz) { const dl = d2(s, lz) || .01; tx = (s.x - lz.x) / dl; tz = (s.z - lz.z) / dl; sp = 16; }
    else if (s.flee > 0) { tx = (s.x - P.x) / dP; tz = (s.z - P.z) / dP; sp = 23; }
    else if (dk > .55 && dp < 42 && !litAt(tg.x, tg.z)) { tx = (tg.x - s.x) / dp; tz = (tg.z - s.z) / dp; sp = 12.5; }
    else { const dh = Math.hypot(s.hx - s.x, s.hz - s.z); if (dh > 3) { tx = (s.hx - s.x) / dh; tz = (s.hz - s.z) / dh; sp = 7; } }
    s.vx += (tx * sp - s.vx) * dt * 3; s.vz += (tz * sp - s.vz) * dt * 3; s.x += s.vx * dt; s.z += s.vz * dt; solid(s, 1);
    if (tg === A && dp < 2.4 && s.cd === 0 && dk > .55 && s.flee === 0) { s.cd = 2; s.flee = 1.5; A.tempo = Math.max(0, A.tempo - 5400); tpop('−5.400 s · ' + A.ch.name + ' ferido', '#ff7a8a'); tone(160, .2, .25, 'sawtooth'); }
    else if (dp < 2.4 && s.cd === 0 && dk > .55 && s.flee === 0) {
      s.cd = 2; P.energy -= 22; tLose(5400, 'Ferimento'); SND.hurt(); tone(120, .3, .3, 'sawtooth'); s.flee = 1.5; P.vy = 6;
      say(known.has('espi') ? 'Fomos atacados! Revide com o <b>botão esquerdo do mouse</b> ou espante com a lanterna (F).' : 'Algo nos atacou no escuro! Revide com o <b>botão esquerdo do mouse</b> ou tente a lanterna forte (F).', 6);
      if (P.energy <= 0) { tLose(21600, 'Desmaio'); P.energy = 60; { const bs = BEAC.filter(b => b.on && world === 'oryn').sort((a, b) => d2(a, P) - d2(b, P))[0]; if (bs) { P.x = bs.x + 3; P.z = bs.z + 3; say('O traje desligou e o sistema de emergência nos levou para a <b>Torre de Luz</b> acesa mais próxima.', 7); } else { P.x = SHIP.x + 7; P.z = SHIP.z + 9; say('O traje desligou e o sistema de emergência nos trouxe de volta à nave. Dica: acenda Torres de Luz para ter outros pontos seguros.', 7); } } }
    }
  });
  // cristais cantores
  pillars.forEach(p => p.lit = Math.max(0, p.lit - dt * 1.2));
  if (al) {
    const at = ((gt - ALIGN_AT) % MOONP + MOONP) % MOONP, idx = Math.floor(((at + 5) % MOONP) * 1.4) % 6;
    if (idx !== lastNote) { lastNote = idx; if (idx < 4) { const p = pillars[SEQ[idx]]; p.lit = 1; const d = d2(P, MONO); if (d < 90) { tone(NOTES[SEQ[idx]], .45 * clamp(1 - d / 90, .08, 1), 1.2); if (d < 45 && !heard) { heard = true; learn('canto'); if (stage < 2 && scanner) stage = 2; } } } }
  } else lastNote = -1;
  }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; }
  if (stage === 1 && d2(P, MONO) < 26) { stage = 2; say('Chegamos à origem do sinal: um monólito com quatro símbolos e quatro cristais em volta. Toque nos cristais (E) e observe o céu.', 9); }
};

let guideOn = (() => { try { return localStorage.getItem('eternum_guia') !== '0'; } catch (e) { return true; } })();
const nearestItem = k => { let b = null, bd = 1e9; items.forEach(it => { if (it.got || it.w || (k && it.k !== k)) return; const d = d2(it, P); if (d < bd) { bd = d; b = it; } }); return b; };
const guideTarget = () => { if (world === 'oryn') { if (stage === 0) return (P.f >= 4 && P.c >= 3) ? SHIP : nearestItem(P.f < 4 ? (P.c < 3 && d2(nearestItem('c') || P, P) < d2(nearestItem('f') || P, P) ? 'c' : 'f') : 'c'); if (stage === 4 && P.f < 2) return nearestItem('f') || SHIP; } return objTarget(); };
const GN = 40, guideMat = new THREE.MeshBasicMaterial({ color: 0x6ff0ff, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
const guideDots = new THREE.InstancedMesh(new THREE.CircleGeometry(.32, 14).rotateX(-Math.PI / 2), guideMat, GN); guideDots.frustumCulled = false; scene.add(guideDots);
const guidePillar = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x6ff0ff, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); scene.add(guidePillar);
const gM = new THREE.Matrix4();
const updGuide = now => {
  const tg = guideOn && started && (world === 'oryn' || world === 'thessa') ? guideTarget() : null;
  guidePillar.visible = !!tg; if (!tg) { guideDots.count = 0; return; }
  const dx = tg.x - P.x, dz = tg.z - P.z, D = Math.hypot(dx, dz), step = 2.2, n = Math.min(GN, Math.floor(D / step)), off = (now / 400) % 1;
  for (let i = 0; i < n; i++) { const f = ((i + 1 + off) * step) / D; if (f >= 1) { guideDots.count = i; break; } const x = P.x + dx * f, z = P.z + dz * f; gM.makeScale(1, 1, 1); gM.setPosition(x, Math.max(hgt(x, z), -.8) + .08, z); guideDots.setMatrixAt(i, gM); guideDots.count = i + 1; }
  guideDots.instanceMatrix.needsUpdate = true; guideMat.opacity = .55 + darkness() * .4;
  guidePillar.position.set(tg.x, hgt(tg.x, tg.z) + 20, tg.z); guidePillar.material.opacity = .12 + .08 * Math.sin(now / 300);
};
const objTarget = () => world === 'thessa' ? (stage === 7 ? OBS : null) : world === 'oryn' ? (stage >= 1 && stage <= 3 ? MONO : stage === 4 || stage === 5 ? SHIP : null) : null;
const cmp = $('cmpC'), cgx = cmp.getContext('2d'), DIRS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
const drawCompass = () => {
  const show = (world === 'oryn' || world === 'thessa'); $('compass').style.display = show ? 'block' : 'none'; if (!show) return;
  const Wc = cmp.width, Hc = cmp.height, FOV = 2.3, head = -camYaw, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), xOf = a => Wc / 2 + wrap(a - head) / FOV * Wc;
  cgx.clearRect(0, 0, Wc, Hc); cgx.textAlign = 'center'; cgx.font = '600 26px "Exo 2", sans-serif';
  for (let d = 0; d < 360; d += 15) { const a = d * Math.PI / 180; if (Math.abs(wrap(a - head)) > FOV / 2) continue; const x = xOf(a), major = d % 45 === 0;
    cgx.fillStyle = major ? (d === 0 ? '#ff8a6a' : '#f2efff') : 'rgba(242,239,255,.45)'; if (major) cgx.fillText(DIRS[d / 45], x, 36); else cgx.fillRect(x - 1, 14, 2, 14); }
  const marks = [[objTarget(), '#62d8ff'], [SHIP, '#ffb347'], [ZK, '#c08bff'], ...(world === 'oryn' ? BEAC.map(b => [b, b.on ? '#ffe27a' : 'rgba(200,200,220,.45)']) : []), ...DEVS.filter(dv => dv.w === world && dv.dead <= 0 && d2(dv, P) < 40).map(dv => [dv, '#ff5a7a'])];
  marks.forEach(([o, col], i) => { if (!o || (i === 1 && objTarget() === SHIP)) return; const dx = o.x - P.x, dz = o.z - P.z, a = Math.atan2(dx, -dz), r = wrap(a - head), x = Wc / 2 + clamp(r / FOV, -.5, .5) * Wc;
    cgx.fillStyle = col; cgx.beginPath(); cgx.moveTo(x, 46); cgx.lineTo(x + 9, 56); cgx.lineTo(x, 66); cgx.lineTo(x - 9, 56); cgx.fill();
    if (i === 0) { cgx.font = '600 18px "Exo 2", sans-serif'; cgx.fillText(Math.round(Math.hypot(dx, dz)) + ' m', x, 82); cgx.font = '600 26px "Exo 2", sans-serif'; } });
  cgx.fillStyle = '#ffb347'; cgx.fillRect(Wc / 2 - 1, 0, 2, 10);
};
// ---------- desenho ----------
const skyDay = new THREE.Color(0xa99be6), skyNight = new THREE.Color(0x1c1a40), skyCol = new THREE.Color();
const draw = t => {
  const dk = darkness(), L = lightLevel(), ts = t / 1000;
  skyCol.copy(skyNight).lerp(skyDay, clamp(L * 1.4 - .15, 0, 1)); renderer.setClearColor(skyCol); scene.fog.color.copy(skyCol);
  scene.fog.far = lerp(230, 110, dk);
  skyMat.uniforms.hor.value.copy(skyCol); skyMat.uniforms.top.value.copy(skyCol).multiplyScalar(.45 + .1 * L); skyMat.uniforms.night.value = dk; skyDome.position.copy(camera.position);
  envT += 1 / 60; if (envT > 3) { envT = 0; updateEnv(); }
  const sa = TAU * (gt % DAY) / DAY; sun.position.set(P.x + Math.sin(sa) * 80, 40 + Math.cos(sa) * 90, P.z + 40); sun.target.position.set(P.x, 0, P.z);
  sun.intensity = clamp(L * 1.3 - .2, 0, 1) * 2.4; hemi.intensity = .55 + L * .25 + dk * .35; moonLight.intensity = dk * 1.1; sun.color.setHSL(.09, .6 - L * .35, .62 + L * .3);
  skyMat.uniforms.sunDir.value.copy(sun.position).sub(sun.target.position).normalize(); renderer.toneMappingExposure = (1.05 + dk * .9) * opts.bright;
  fruitMat.color.setHSL(.53, 1, .35 + dk * .4);
  cryMat.emissiveIntensity = .4 + dk * 1.2 + .2 * Math.sin(ts * 3);
  // jogadora
  hero.position.set(P.x, P.y, P.z); hero.rotation.y = P.face;
  const sw = P.moving ? Math.sin(P.walk) : 0, air = P.y > hgt(P.x, P.z) + .2;
  const wave = P.idle > 4 && !P.lamp && !air;
  if (!rig.pose) { rig.legL.rotation.x = air ? -.5 : sw * .8; rig.legR.rotation.x = air ? .3 : -sw * .8; rig.armL.rotation.x = air ? -2.6 : -sw * .7; }
  const ak = P.atk > 0 ? 1 - P.atk / .4 : -1;
  if (!rig.pose) { rig.armR.rotation.x = ak >= 0 ? -2.8 + ak * 3.4 : air ? -2.6 : wave ? 0 : sw * .7 + (P.lamp ? -1.1 : 0); rig.armR.rotation.z = ak < 0 && wave ? 2.5 + Math.sin(ts * 9) * .35 : 0; }
  if (!rig.pose) rig.torso.rotation.y = ak >= 0 ? Math.sin(ak * Math.PI) * -.5 : 0; slashMat.opacity = !rig.pose && ak >= 0 ? Math.sin(ak * Math.PI) * .8 : 0; slash.rotation.z = Math.PI / 2 + (ak >= 0 ? (ak - .5) * 1.2 : 0);
  if (puffT > 0) { puffT = Math.max(0, puffT - .016); puffMat.opacity = puffT * .8; puffs.forEach(p => { p.x += p.vx * .016; p.y += p.vy * .016; p.z += p.vz * .016; p.vy -= .1; p.m.position.set(p.x, p.y, p.z); p.m.scale.setScalar(1 + (1 - puffT) * 1.5); p.m.visible = puffT > 0; }); }
  if (!rig.pose) { rig.torso.position.y = rig.torsoY + Math.abs(sw) * .05; rig.head.rotation.x = air ? -.2 : 0; } rig.head.rotation.y = P.idle > 2 ? Math.sin(ts * .9) * .55 : 0;
  if (rig.pose) rig.pose({ ph: P.walk, mv: P.moving, run: keys['shift'] && T.bal > 0, air, aim: (P.aimT || 0) > 0, idle: P.idle || 0, ts });
  rig.anim(ts, P.moving); drawAlly(ts); updParts(1 / 60); updLights(1 / 60, dk); updNight(ts, dk); animObstacles(ts); animDevs(ts);
  const lb = P.batt > 0 ? 1 : .6; lantern.intensity = P.lamp ? 16 * lb : 0; lampFill.intensity = P.lamp ? 2.2 * lb : 0; lampBeam.material.opacity = P.lamp ? .05 + dk * .05 : 0; suitLight.intensity = dk * 1.8;
  if (!duskTip && dk > .15 && started && !paused && (world === 'oryn' || world === 'thessa')) { duskTip = true; say('Está escurecendo! Aperte <b>F</b> para ligar a <b>lanterna</b>. Use também as Torres de Luz (E) e as lâmpadas (L).', 8); }
  if (world === 'oryn') {
  // nave
  lampMat.color.set(scanner ? 0x62d8ff : (Math.sin(ts * 4) > 0 ? 0xff5d5d : 0x5a1e2a)); shipLight.intensity = dk * 1.2;
  smoke.forEach(m => { m.visible = !scanner; const k = (m.userData.k + ts * .15) % 1; m.position.set(SHIP.x + 1 + k * 3, hgt(SHIP.x, SHIP.z) + 3 + k * 10, SHIP.z - 1); m.scale.setScalar(.6 + k * 2); m.material.opacity = .45 * (1 - k); });
  items.forEach(it => { if (!it.got && it.k === 'c') { it.m.rotation.y = ts * 1.5 + it.x; it.m.position.y = it.y + Math.sin(ts * 2 + it.z) * .15; } });
  // monólito
  const lit = awake ? 4 : input.length;
  glyphMats.forEach((m, i) => m.color.set(i < lit ? 0x62d8ff : 0x3c3760)); logoMat.opacity = lerp(logoMat.opacity, awake ? 1 : 0, .03); glyphMeshes.forEach(m => { if (m.geometry && glyphGs.includes(m.geometry)) m.visible = logoMat.opacity < .5; });
  monoMat.color.set(awake ? 0x3a3270 : 0x2a2548); monoLight.intensity = awake ? 2 : 0;
  pillars.forEach(p => { p.mat.emissiveIntensity = .2 + dk * .3 + p.lit * 2.2; p.m.rotation.y = ts * .3 + p.i; });
  }
  const bt = objTarget();
  beam.material.opacity = bt && world !== 'takeoff' ? .18 + .06 * Math.sin(ts * 2) : 0; if (bt) beam.position.set(bt.x, hgt(bt.x, bt.z) + 80, bt.z);
  if (world === 'oryn') {
  // criaturas
  herd.forEach(h => { const y = hgt(h.x, h.z); h.g.position.set(h.x, y + 1 + Math.abs(Math.sin(ts * 4 + h.ph)) * .25, h.z); if (Math.hypot(h.vx, h.vz) > .3) h.g.rotation.y = Math.atan2(h.vx, h.vz); });
  stalk.forEach(s => { s.g.visible = dk > .3 && s.dead <= 0; s.g.position.set(s.x, hgt(s.x, s.z) + .9, s.z); s.g.rotation.y = Math.atan2(s.vx, s.vz); s.g.scale.setScalar(clamp((dk - .3) * 3, .01, 1) * (s.hit > 0 ? 1.25 : 1)); s.g.rotation.z = s.hit > 0 ? Math.sin(ts * 60) * .4 : 0; });
  }
  // luas
  moonA.visible = moonB.visible = world === 'oryn';
  const a1 = gt * TAU / 40, a2 = a1 - moonDiff();
  moonA.position.set(P.x + Math.cos(a1) * 260, 75, P.z + Math.sin(a1) * 260);
  moonB.position.set(P.x + Math.cos(a2) * 270, 88, P.z + Math.sin(a2) * 270);
  // câmera em terceira pessoa
  const cxp = P.x + Math.sin(camYaw) * camDist * Math.cos(camPitch), czp = P.z + Math.cos(camYaw) * camDist * Math.cos(camPitch);
  const lkY = faceCam ? (CH.id === 'k7' ? 1.35 : 1.78) : 1.6;
  let cyp = P.y + lkY + Math.sin(camPitch) * camDist; cyp = Math.max(cyp, hgt(cxp, czp) + .8);
  camera.position.set(cxp, cyp, czp); camera.lookAt(P.x, P.y + lkY, P.z);
  if ($('start').style.display !== 'none') { const a = ts * .06; camera.position.set(SHIP.x + Math.cos(a) * 20, hgt(SHIP.x, SHIP.z) + 6.5, SHIP.z + Math.sin(a) * 20); camera.lookAt(SHIP.x + 4, hgt(SHIP.x, SHIP.z) + 2.2, SHIP.z + 4); }
  if (world === 'takeoff') { camera.position.set(SHIP.x + 22, hgt(SHIP.x, SHIP.z) + 5, SHIP.z + 22); camera.lookAt(ship.position); }
  renderer.render(scene, camera);
};

// ---------- decolagem ----------
let tk = 0;
const flame = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6, 12), new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
flame.rotation.x = -Math.PI / 2; flame.position.set(0, 0, -6.5); ship.add(flame);
const takeoff = () => {
  world = 'takeoff'; tk = 0; hero.visible = false; P.lamp = false; say('Todos a bordo! Decolando…', 4);
  [196, 262, 330].forEach((f, i) => setTimeout(() => tone(f, .25, 2.5, 'sawtooth'), i * 300));
};
const shipBase = hgt(SHIP.x, SHIP.z) + 1.4;
const updTake = dt => {
  tk += dt; const e = Math.max(0, tk - 1.2);
  ship.position.set(SHIP.x, shipBase + e * e * 7, SHIP.z - e * e * 2); ship.rotation.set(.12 - Math.min(e, 1.5) * .7, -.7, .18 * Math.max(0, 1 - e));
  flame.material.opacity = Math.min(1, tk) * (.6 + .3 * Math.sin(tk * 40)); flame.scale.set(1, 1 + Math.sin(tk * 30) * .2, 1);
  if (tk > 4.2) $('fade').style.opacity = 1;
  if (tk > 5.4) enterSpace();
};

// ---------- espaço ----------
let space = null, sYaw = 0, sPitch = 0, sRoll = 0, sSpeed = 70, sPos = new THREE.Vector3(), shake = 0;
const TH = { pos: new THREE.Vector3(0, 60, -1600), r: 160 };
const spaceKm = () => space ? Math.max(0, Math.round((sPos.distanceTo(TH.pos) - TH.r) / 10)) : 0;
const buildSpace = () => {
  const sc2 = new THREE.Scene();
  sc2.add(new THREE.HemisphereLight(0xd8d0ff, 0x302040, .6)); const sl = new THREE.DirectionalLight(0xfff0d8, 1.1); sl.position.set(300, 200, 100); sc2.add(sl);
  const n = 2500, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = R(-1, 1), a = R(0, TAU), r = R(2400, 3200), k = Math.sqrt(1 - u * u); arr[i * 3] = Math.cos(a) * k * r; arr[i * 3 + 1] = u * r; arr[i * 3 + 2] = Math.sin(a) * k * r - 800; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  sc2.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false })));
  const orynP = new THREE.Mesh(new THREE.SphereGeometry(140, 40, 30), toon(0x6d5bb0)); orynP.position.set(-60, -150, 260); sc2.add(orynP);
  const thP = new THREE.Mesh(new THREE.SphereGeometry(TH.r, 48, 36), toon(0xc9a06a)); thP.position.copy(TH.pos); sc2.add(thP);
  const band = new THREE.Mesh(new THREE.TorusGeometry(TH.r * 1.5, 6, 6, 80), new THREE.MeshBasicMaterial({ color: 0xe8c48c, transparent: true, opacity: .55 })); band.position.copy(TH.pos); band.rotation.x = 1.25; sc2.add(band);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(TH.r * 1.08, 40, 30), new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: .15, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })); atm.position.copy(TH.pos); sc2.add(atm);
  const rocks = Array.from({ length: 70 }, () => { const sz = R(3, 14), m = outline(new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), toon(0x7d7590)), 1.05); m.position.set(R(-220, 220), R(-120, 160), R(-150, -1350)); sc2.add(m); return { m, sz, spin: R(-.6, .6) }; });
  const holder = new THREE.Group(); holder.rotation.order = 'YXZ'; const sShip = ship.clone(); sShip.position.set(0, 0, 0); sShip.rotation.set(0, Math.PI, 0); holder.add(sShip); sc2.add(holder);
  return { sc: sc2, holder, sShip, rocks, thP, band };
};
const enterSpace = () => {
  if (!space) space = buildSpace();
  world = 'space'; stage = 6; sPos.set(0, 0, 0); sYaw = 0; sPitch = .03; sRoll = 0; ship.visible = false;
  camera.far = 4500; camera.updateProjectionMatrix(); $('sky').style.display = 'none';
  setTimeout(() => { $('fade').style.opacity = 0; say('Estamos no espaço! <b>A/D</b> viram, <b>W/S</b> sobem e descem, <b>Shift</b> acelera. Thessa é o planeta laranja à frente.', 10); }, 300);
};
const fwd = new THREE.Vector3(), tmpV = new THREE.Vector3();
const updSpace = dt => {
  real += dt;
  const turn = (keys['a'] || keys['arrowleft'] ? 1 : 0) - (keys['d'] || keys['arrowright'] ? 1 : 0), pit = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
  sYaw += turn * dt * 1.1; sPitch = clamp(sPitch + pit * dt * .9, -1.1, 1.1); sRoll = lerp(sRoll, turn * .55, dt * 4);
  sSpeed = lerp(sSpeed, keys['shift'] ? 170 : 75, dt * 2);
  fwd.set(-Math.sin(sYaw) * Math.cos(sPitch), Math.sin(sPitch), -Math.cos(sYaw) * Math.cos(sPitch));
  sPos.addScaledVector(fwd, sSpeed * dt); shake = Math.max(0, shake - dt * 2);
  space.rocks.forEach(r => { r.m.rotation.x += r.spin * dt; r.m.rotation.y += r.spin * dt * .7; const d = r.m.position.distanceTo(sPos);
    if (d < r.sz + 3.5) { tmpV.copy(sPos).sub(r.m.position).normalize(); sPos.addScaledVector(tmpV, r.sz + 3.6 - d); sSpeed *= .4; if (shake <= 0) { tone(90, .35, .4, 'sawtooth'); say('Cuidado com os asteroides!', 3); } shake = 1; } });
  if (sPos.length() > 2600) { tmpV.copy(sPos).multiplyScalar(-1).normalize(); sPos.addScaledVector(tmpV, 2); }
  // ajuda de navegação
  tmpV.copy(TH.pos).sub(sPos); const want = Math.atan2(-tmpV.x, -tmpV.z); let dy = want - sYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const wantP = Math.asin(clamp(tmpV.y / tmpV.length(), -1, 1)), dp = wantP - sPitch;
  $('nav').style.display = 'block';
  $('nav').textContent = Math.abs(dy) > .25 ? (dy > 0 ? '← Thessa está à esquerda: segure A' : 'Thessa está à direita: segure D →') : Math.abs(dp) > .2 ? (dp > 0 ? '↑ Thessa está acima: segure W' : '↓ Thessa está abaixo: segure S') : 'Thessa à frente! Segure Shift para acelerar';
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; }
  if (sPos.distanceTo(TH.pos) < TH.r + 70 && world === 'space') { world = 'landing'; $('fade').style.opacity = 1; tone(262, .3, 2); setTimeout(enterThessa, 1300); }
};
const drawSpace = t => {
  const ts = t / 1000;
  renderer.setClearColor(0x05040c);
  space.holder.position.copy(sPos); space.holder.rotation.set(sPitch, sYaw, 0); space.sShip.rotation.z = -sRoll;
  space.thP.rotation.y = ts * .02; space.band.rotation.z = ts * .03;
  const fl = space.sShip.children.find(c => c.geometry === flame.geometry); if (fl) { fl.material.opacity = .7 + .3 * Math.sin(ts * 40); fl.scale.set(1, sSpeed / 90, 1); }
  tmpV.copy(fwd).multiplyScalar(-24); camera.position.copy(sPos).add(tmpV); camera.position.y += 7;
  if (shake > 0) { camera.position.x += R(-1, 1) * shake; camera.position.y += R(-1, 1) * shake; }
  tmpV.copy(fwd).multiplyScalar(40).add(sPos); camera.lookAt(tmpV);
  renderer.render(space.sc, camera);
};

// ---------- Thessa ----------
const OBS = { x: 62, z: 70 };
let thessa = null;
const enterThessa = () => {
  world = 'thessa'; stage = 7; setTimeout(() => unlockSkin('piloto'), 2500); $('nav').style.display = 'none'; camera.far = 600; camera.updateProjectionMatrix();
  const keep = new Set([terrain, hemi, sun, sun.target, moonLight, hero, ship, shipLight, beam, zarik, allyG, beam2, shock, lampsG, devG, ghostG, ...lightPool, ...parts.map(q => q.m)]);
  scene.children.forEach(c => { if (!keep.has(c)) c.visible = false; });
  // dunas cinzas e âmbar
  const col = terrain.geometry.attributes.color, tp = terrain.geometry.attributes.position, a = new THREE.Color(0xc4a57a), b = new THREE.Color(0x8e8780), c3 = new THREE.Color(0x6b5f55);
  for (let i = 0; i < col.count; i++) { const x = tp.getX(i), z = tp.getZ(i), h = tp.getY(i), n = .5 + .5 * Math.sin(x * .11 + Math.sin(z * .05) * 3); tmp.copy(a).lerp(b, n * .6); if (h < -.5) tmp.lerp(c3, clamp((-h - .5) / 1.5, 0, 1)); col.setXYZ(i, tmp.r, tmp.g, tmp.b); }
  col.needsUpdate = true;
  skyDay.set(0xe2c08e); skyNight.set(0x1c140e);
  thessa = new THREE.Group(); scene.add(thessa);
  const stone = toon(0x9a8f86), stoneD = toon(0x6f655d), glow = glowMat(0xffb347);
  const towers = [];
  for (let i = 0, n = 0; n < 34 && i < 800; i++) {
    const t = { x: R(20, WORLD - 20), z: R(20, WORLD - 20), s: R(1.4, 2.6) }; if (d2(t, SHIP) < 22 || d2(t, OBS) < 26 || towers.some(o => d2(o, t) < 12)) continue;
    const h = R(5, 18), g = new THREE.Group(), m = outline(new THREE.Mesh(new THREE.CylinderGeometry(t.s * .8, t.s, h, 7), rng() < .5 ? stone : stoneD), 1.05); m.position.y = h / 2 - 2; g.add(m);
    const cap = outline(new THREE.Mesh(new THREE.BoxGeometry(t.s * 2.4, .8, t.s * 2.4), stoneD), 1.05); cap.position.y = h - 2; cap.rotation.y = R(0, 1); g.add(cap);
    if (rng() < .3) { const w = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .1), glow); w.position.set(0, h * .6, t.s * .82); g.add(w); }
    g.position.set(t.x, hgt(t.x, t.z), t.z); g.rotation.set(R(-.25, .25), R(0, TAU), R(-.25, .25)); thessa.add(g); towers.push(t); n++;
  }
  for (let i = 0, n = 0; n < 10 && i < 600; i++) { const q = { x: R(40, WORLD - 40), z: R(40, WORLD - 40) }; if (d2(q, SHIP) < 14 || towers.some(o => d2(o, q) < 5)) continue; const m = outline(new THREE.Mesh(ferG, ferMat), 1.12); const y = hgt(q.x, q.z) + .4; m.position.set(q.x, y, q.z); thessa.add(m); items.push({ ...q, y, k: 'f', got: false, w: 'thessa', m }); n++; }
  shadowAll(thessa);
  [[OBS.x + 14, OBS.z + 10], [OBS.x - 12, OBS.z + 14], [OBS.x + 4, OBS.z - 16], [110, 120]].forEach(([x, z]) => DEVS.push(mkDev(x, z, 'thessa')));
  // observatório Vahl: torre central, anéis e domo
  const og = new THREE.Group(); og.position.set(OBS.x, hgt(OBS.x, OBS.z), OBS.z); thessa.add(og);
  const core = outline(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 16, 10), stone), 1.04); core.position.y = 8; og.add(core);
  const dome = outline(new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12, 0, TAU, 0, Math.PI / 2), toon(0x5a8fa8)), 1.04); dome.position.y = 16; og.add(dome);
  const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(6 + i * 2.2, .35, 8, 48), i === 1 ? toon(0xe8b86a) : stoneD); r.position.y = 9 + i * 1.5; r.rotation.x = Math.PI / 2 + (i - 1) * .35; og.add(r); return r; });
  const script = new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 64), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: .6, side: THREE.DoubleSide })); script.rotation.x = -Math.PI / 2; script.position.y = .2; og.add(script);
  const sym = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: logoMat.map, transparent: true, opacity: .9 })); sym.position.set(0, 6, 3.3); og.add(sym);
  // a Baleia-de-areia, ao longe
  const whale = new THREE.Group(); const fin = outline(new THREE.Mesh(new THREE.ConeGeometry(2.2, 7, 6), stoneD), 1.05); fin.position.y = 2; fin.rotation.z = -.4; whale.add(fin);
  const back = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 8, 0, TAU, 0, Math.PI / 2), toon(0x7a6c5e)); back.scale.set(1, .35, 3); whale.add(back); thessa.add(whale);
  thessa.userData = { rings, whale, script }; shadowAll(og); shadowAll(whale);
  obstacles = towers.map(t => ({ x: t.x, z: t.z, s: t.s * 1.1 })); fixedSolids = [{ x: SHIP.x, z: SHIP.z, r: 4.6 }, { x: OBS.x, z: OBS.z, r: 3.6 }];
  ship.visible = true; ship.position.set(SHIP.x, shipBase, SHIP.z); ship.rotation.set(0, -.7, 0); flame.material.opacity = 0;
  A.x = SHIP.x + 4; A.z = SHIP.z + 12; P.x = SHIP.x + 7; P.z = SHIP.z + 9; P.y = hgt(P.x, P.z); P.vy = 0; hero.visible = true; gt = 1000; camYaw = Math.atan2(SHIP.x + 7 - OBS.x, SHIP.z + 9 - OBS.z);
  setTimeout(() => { $('fade').style.opacity = 0; say('Pousamos em <b>Thessa</b>. Ruínas por todo lado… O feixe de luz marca um observatório dos Vahl. Vamos até lá!', 10); }, 400);
};
const animThessa = ts => {
  if (!thessa) return; const u = thessa.userData;
  u.rings.forEach((r, i) => r.rotation.z = ts * (.15 + i * .08) * (i % 2 ? -1 : 1));
  const a = ts * .08; u.whale.position.set(160 + Math.cos(a) * 110, hgt(160 + Math.cos(a) * 110, 160 + Math.sin(a) * 110) - 1.2, 160 + Math.sin(a) * 110); u.whale.rotation.y = -a;
  u.script.material.opacity = .4 + .3 * Math.sin(ts * 2);
};

// ---------- mercador Zarik ----------
const ZK = { x: SHIP.x - 12, z: SHIP.z + 8 };
const zarik = new THREE.Group();
const robe = outline(new THREE.Mesh(new THREE.ConeGeometry(.85, 2, 10), toon(0x5a3f9a)), 1.05); robe.position.y = 1; zarik.add(robe);
const sash = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 8, 20), toon(0xffb347)); sash.rotation.x = Math.PI / 2; sash.position.y = 1.25; zarik.add(sash);
const zHead = outline(new THREE.Mesh(new THREE.SphereGeometry(.46, 18, 14), toon(0x3fb6a8)), 1.06); zHead.position.y = 2.25; zarik.add(zHead);
[-.17, 0, .17].forEach((x, i) => { const e = new THREE.Mesh(new THREE.SphereGeometry(i === 1 ? .09 : .07, 10, 8), glowMat(0xffe27a)); e.position.set(x, 2.3 + (i === 1 ? .12 : 0), .4); zarik.add(e); });
const hood = new THREE.Mesh(new THREE.ConeGeometry(.55, .6, 10), toon(0x3a2a6a)); hood.position.y = 2.72; zarik.add(hood);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.2, 6), toon(0x3b2a55)); pole.position.set(.75, 1.4, .2); zarik.add(pole);
const zLamp = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), glowMat(0xffb347)); zLamp.position.set(.75, 2.55, .2); zarik.add(zLamp);
[[-.35, 1.6, -.55, .5], [.1, 1.9, -.6, .4], [-.05, 1.35, -.7, .45]].forEach(([x, y, z, k], i) => { const b = outline(new THREE.Mesh(new THREE.BoxGeometry(k, k * .8, k), toon([0xc9a06a, 0x2fc6c0, 0xa070ff][i])), 1.08); b.position.set(x, y, z); b.rotation.y = i; zarik.add(b); });
const zLight = new THREE.PointLight(0xffb347, .8, 10); zLight.position.set(.75, 2.6, .4); zarik.add(zLight);
scene.add(zarik);
[ship, mono, zarik, ...herd.map(h => h.g), ...stalk.map(z => z.g), ...pillars.map(q => q.m), ...items.map(i => i.m)].forEach(shadowAll);
let zMet = false;
const nearZarik = () => (world === 'oryn' || world === 'thessa') && d2(P, ZK) < 6;
const animZarik = ts => { zarik.position.set(ZK.x, hgt(ZK.x, ZK.z) + .35 + Math.sin(ts * 1.6) * .15, ZK.z); zarik.rotation.y = Math.atan2(P.x - ZK.x, P.z - ZK.z); zLamp.scale.setScalar(1 + Math.sin(ts * 5) * .12); };

// ---------- guarda-roupa: prévia 3D e miniaturas ----------
const pvCv = $('pv');
const pr = new THREE.WebGLRenderer({ canvas: pvCv, antialias: true, alpha: true, preserveDrawingBuffer: true }); pr.setPixelRatio(1); pr.outputEncoding = THREE.sRGBEncoding; pr.toneMapping = THREE.ACESFilmicToneMapping; pr.shadowMap.enabled = true;
const prScene = new THREE.Scene();
prScene.add(new THREE.HemisphereLight(0xe0d8ff, 0x302050, 1.1));
const prSun = new THREE.DirectionalLight(0xfff1d6, 2.2); prSun.position.set(3, 5, 4); prScene.add(prSun);
const prRim = new THREE.DirectionalLight(0x62d8ff, .7); prRim.position.set(-4, 3, -4); prScene.add(prRim);
const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, .18, 40), toon(0x2a2450)); ped.position.y = -.09; prScene.add(ped);
const pedRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, .03, 6, 60), glowMat(0x62d8ff)); pedRing.rotation.x = Math.PI / 2; prScene.add(pedRing);
const prCam = new THREE.PerspectiveCamera(32, 340 / 400, .1, 50);
const camFor = (w, h, thumb) => { pr.setSize(w, h, false); prCam.aspect = w / h; prCam.position.set(0, thumb ? 1.4 : 1.45, thumb ? 4.8 : 5.9); prCam.lookAt(0, 1.12, 0); prCam.updateProjectionMatrix(); };
camFor(340, 400, false);
let pvModel = null, pvSkin = 'padrao', pvYaw = .5, pvDrag = null, wardOpen = false, wTab = 'col', lastCode = '';
const thumbs = {};
const thumbOne = id => {
  const key = CH.id; thumbs[key] = thumbs[key] || {}; if (thumbs[key][id]) return thumbs[key][id];
  if (pvModel) pvModel.model.visible = false; camFor(180, 180, true);
  const r = CH.build(skinById(id).sk); r.model.rotation.y = .55; r.anim(1.2, 0); prScene.add(r.model); pr.render(prScene, prCam);
  thumbs[key][id] = pvCv.toDataURL('image/png'); prScene.remove(r.model);
  camFor(340, 400, false); if (pvModel) pvModel.model.visible = true; return thumbs[key][id];
};
const setPv = id => { pvSkin = id; if (pvModel) prScene.remove(pvModel.model); pvModel = CH.build(skinById(id).sk); prScene.add(pvModel.model); renderPvInfo(); };
pvCv.addEventListener('pointerdown', e => { pvDrag = e.clientX; pvCv.setPointerCapture(e.pointerId); });
pvCv.addEventListener('pointermove', e => { if (pvDrag === null) return; pvYaw += (e.clientX - pvDrag) * .012; pvDrag = e.clientX; });
pvCv.addEventListener('pointerup', () => { pvDrag = null; });
const animPreview = ts => {
  if (!wardOpen || !pvModel) return;
  if (pvDrag === null) pvYaw += .006;
  pvModel.model.rotation.y = pvYaw; pvModel.anim(ts, 0); pvModel.head.rotation.y = Math.sin(ts * .9) * .3;
  pvModel.armR.rotation.z = Math.sin(ts * 1.3) > .6 ? 2.4 + Math.sin(ts * 9) * .3 : 0;
  pedRing.material.color.set(RAR[skinById(pvSkin).rar].c); pr.render(prScene, prCam);
};

// ---------- guarda-roupa: lógica ----------
const kindTxt = { base: 'Básica', conquista: 'Conquista · ganha jogando', troca: 'Negociável · pode ser trocada' };
const discount = () => known.size >= 3 ? 1 : 0;
const costOf = sk => sk.cost.skins ? sk.cost : { f: Math.max(0, sk.cost.f - discount()), c: sk.cost.c };
const canBuyT = sk => !!sk.tcost && !owns(sk.id) && nearZarik() && T.bal >= sk.tcost;
const buyT = id => { const sk = skinById(id); if (!canBuyT(sk)) return; tSpend(sk.tcost, 'Troca com Zarik'); unlockSkin(id, 'Comprada com tempo'); chProg('za'); say(`Zarik: "Tempo é a moeda mais valiosa do universo. Aceito!"`, 6); setPv(id); renderPane(); };
const canBuy = sk => { if (owns(sk.id) || !nearZarik()) return false; const c = costOf(sk); return c.skins ? c.skins.every(owns) : P.f >= c.f && P.c >= c.c; };
const costTxt = sk => { const c = costOf(sk); return c.skins ? 'Entregue: ' + c.skins.map(i => skinById(i).name).join(' + ') : `${c.f} ferritas + ${c.c} cristais` + (discount() ? ' (com desconto)' : ''); };
const renderPvInfo = () => {
  const sk = skinById(pvSkin), r = RAR[sk.rar], has = owns(sk.id), eq = store.equipped === sk.id;
  $('pvName').textContent = sk.name; $('pvRar').textContent = r.n; $('pvRar').style.color = r.c; $('pvKind').textContent = kindTxt[sk.kind];
  $('pvLore').textContent = sk.lore; $('pvHow').textContent = has ? 'Você tem esta skin.' : 'Como conseguir: ' + sk.how;
  const b = $('pvAct'); b.disabled = false;
  if (has) { b.textContent = eq ? 'Equipada ✔' : 'Equipar'; b.disabled = eq; b.onclick = () => equip(sk.id); }
  else if (sk.kind === 'troca') { b.textContent = canBuy(sk) ? 'Negociar com Zarik' : 'Ver no Mercador'; b.onclick = () => canBuy(sk) ? buy(sk.id) : setTab('shop'); }
  else { b.textContent = 'Bloqueada'; b.disabled = true; }
  $('wCount').textContent = `${store.owned.length} de ${SKINS.length} skins · personagem: ${CH.name}`;
};
const tileHtml = (sk, extra = '') => { const has = owns(sk.id), eq = store.equipped === sk.id, r = RAR[sk.rar];
  return `<button class="tile${has ? '' : ' lock'}${pvSkin === sk.id ? ' on' : ''}" data-id="${sk.id}" style="border-color:${has ? r.c : 'var(--line)'}"><img src="${thumbOne(sk.id)}" alt="">${eq ? '<span class="eq">EM USO</span>' : ''}${has ? '' : '<span class="lk">🔒</span>'}<b>${sk.name}</b><small style="color:${r.c}">${r.n}</small>${extra}</button>`; };
const renderPane = () => {
  const pane = $('wPane');
  if (wTab === 'col') pane.innerHTML = `<div class="tiles">${SKINS.filter(sk => !sk.only || sk.only === CH.id).map(sk => tileHtml(sk)).join('')}</div><p class="note">Clique numa skin que você tem para vestir na hora. Clique numa bloqueada para ver como ela é e como conseguir.</p>`;
  else if (wTab === 'shop') {
    const here = nearZarik(), goods = SKINS.filter(s => s.kind === 'troca');
    pane.innerHTML = `<p class="note">${here ? '<b>Zarik:</b> "Viajante! Tenho trajes de muitos mundos. Troco por materiais… ou por outros trajes."' : 'Zarik, o mercador, espera perto da nave. Chegue perto dele e aperte <b>E</b> para negociar.'}</p>
      <p class="note">Seus materiais: <b>${P.f}</b> ferritas · <b>${P.c}</b> cristais${discount() ? ' · Desconto de explorador ativo (3+ descobertas)' : ' · Com 3 descobertas no Diário, Zarik dá desconto'}</p>
      <div class="tiles">${goods.map(sk => tileHtml(sk, `<small class="note">${costTxt(sk)}</small>`)).join('')}</div>
      <div class="row" style="margin-top:10px">${goods.map(sk => `<button data-buy="${sk.id}" ${canBuy(sk) ? '' : 'disabled'}>${owns(sk.id) ? sk.name + ' ✔' : 'Negociar ' + sk.name}</button>`).join('')}</div>
      <p class="note" style="margin-top:12px"><b>Ou pague com TEMPO</b> (sai do seu tempo de hoje: ${fmtT(T.bal)} s):</p>
      <div class="row">${goods.filter(g => g.tcost).map(sk => `<button class="ghost" data-buyt="${sk.id}" style="margin:0" ${canBuyT(sk) ? '' : 'disabled'}>${sk.name}: ${fmtH(sk.tcost)} (${fmtT(sk.tcost)} s)</button>`).join('')}</div>`;
  } else {
    const mine = SKINS.filter(s => s.kind === 'troca' && owns(s.id));
    pane.innerHTML = `<p class="note">Skins negociáveis podem ir para um amigo: gere um código, mande para ele e a skin sai do seu guarda-roupa. Skins de conquista são só suas.</p>
      <div class="trade"><b>Enviar uma skin</b>${mine.length ? `<div class="row" style="margin-top:8px">${mine.map(sk => `<button class="ghost" data-gift="${sk.id}" style="margin:0">Gerar código: ${sk.name}</button>`).join('')}</div>` : '<p class="note">Você ainda não tem skins negociáveis. Consiga uma com Zarik.</p>'}
      ${lastCode ? `<code class="cd" id="theCode"></code><div class="row"><button id="copyCode">Copiar código</button><span class="note" id="copyNote"></span></div>` : ''}</div>
      <div class="trade"><b>Doar tempo a um amigo</b><p class="note">O tempo sai do seu dia e vira um código para o seu amigo resgatar.</p><div class="row">${[1800, 3600, 10800].map(v => `<button class="ghost" data-tgift="${v}" style="margin:0" ${T.bal >= v ? '' : 'disabled'}>Doar ${fmtH(v)}</button>`).join('')}</div></div>
      <div class="trade"><b>Receber uma skin ou tempo</b><div class="row" style="margin-top:8px"><input id="codeIn" placeholder="ETR-… ou ETT-…" maxlength="24" aria-label="Código de troca" style="flex:1 1 200px"><button id="redeem">Resgatar</button></div><p class="note" id="redeemNote"></p></div>
      <p class="note">Protótipo: os códigos funcionam entre computadores, mas ainda sem servidor. Na versão online, as trocas passam a ser verificadas.</p>`;
    if (lastCode) $('theCode').textContent = lastCode;
  }
};
const setTab = t => { wTab = t; document.querySelectorAll('#ward .tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); renderPane(); };
document.querySelectorAll('#ward .tabs button').forEach(b => b.onclick = () => setTab(b.dataset.t));
$('wPane').addEventListener('click', e => {
  const t = e.target.closest('.tile'); if (t) { setPv(t.dataset.id); if (owns(t.dataset.id)) equip(t.dataset.id); else { tone(330, .08, .12, 'sine'); renderPane(); } return; }
  const bt2 = e.target.closest('[data-buyt]'); if (bt2) { buyT(bt2.dataset.buyt); return; }
  const b = e.target.closest('[data-buy]'); if (b) { buy(b.dataset.buy); return; }
  const g = e.target.closest('[data-gift]'); if (g) { gift(g.dataset.gift); return; }
  if (e.target.id === 'copyCode') { try { navigator.clipboard.writeText(lastCode).then(() => $('copyNote').textContent = 'Copiado!', () => $('copyNote').textContent = 'Selecione o código e copie com Ctrl + C.'); } catch (err) { $('copyNote').textContent = 'Selecione o código e copie com Ctrl + C.'; } }
  const tg2 = e.target.closest('[data-tgift]'); if (tg2) { const v = +tg2.dataset.tgift; if (T.bal < v) return; const nonce = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X'); lastCode = `ETT-${v.toString(36).toUpperCase()}-${nonce}${hashC('tempo:' + v + ':' + nonce)}`; store.redeemed.push(lastCode); saveStore(); tSpend(v, 'Doado a um amigo'); renderPane(); return; }
  if (e.target.id === 'redeem') redeem($('codeIn').value);
});
const equip = id => { if (!owns(id)) return; store.equipped = id; saveStore(); useChar(CH); [523, 784].forEach((f, i) => setTimeout(() => tone(f, .15, .3, 'sine'), i * 90)); setPv(id); renderPane(); };
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .2, .5, 'triangle'), i * 110));
let toastT = 0;
const showToast = (id, top) => { const sk = skinById(id), r = RAR[sk.rar]; $('toastImg').src = thumbOne(id); $('toastTop').textContent = top; $('toastName').textContent = sk.name; $('toastRar').textContent = r.n + ' · aperte K para vestir'; $('toastRar').style.color = r.c; $('toast').style.borderColor = r.c; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 5000); };
const unlockSkin = (id, top = 'Nova skin desbloqueada') => { if (owns(id)) return; store.owned.push(id); saveStore(); fanfare(); showToast(id, top); if (wardOpen) { renderPane(); renderPvInfo(); } };
const dropSkin = id => { store.owned = store.owned.filter(x => x !== id); if (store.equipped === id) { store.equipped = 'padrao'; useChar(CH); } saveStore(); };
const buy = id => { const sk = skinById(id); if (!canBuy(sk)) return; const c = costOf(sk);
  if (c.skins) c.skins.forEach(dropSkin); else { P.f -= c.f; P.c -= c.c; }
  unlockSkin(id, 'Negociada com Zarik'); chProg('za'); say(`Zarik: "Bom negócio, viajante! O traje <b>${sk.name}</b> é seu."`, 6); setPv(id); renderPane(); };
const hashC = str => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 46656; return h.toString(36).toUpperCase().padStart(3, '0'); };
const gift = id => { const sk = skinById(id); if (sk.kind !== 'troca' || !owns(id)) return;
  const nonce = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X'); lastCode = `ETR-${id.toUpperCase()}-${nonce}${hashC('eternum:' + id + ':' + nonce)}`;
  store.redeemed.push(lastCode); dropSkin(id); tone(440, .15, .3, 'sine'); setPv(store.equipped); renderPane(); };
const redeem = raw => { { const v0 = String(raw || '').trim().toUpperCase(), mt = v0.match(/^ETT-([A-Z0-9]+)-([A-Z0-9]{4})([A-Z0-9]{3})$/); if (mt) { const nt = $('redeemNote') || {}, secs = parseInt(mt[1], 36); if (!(secs > 0 && secs <= 10800) || hashC('tempo:' + secs + ':' + mt[2]) !== mt[3]) { nt.textContent = 'Código de tempo inválido.'; return; } if (store.redeemed.includes(v0)) { nt.textContent = 'Este código já foi usado neste computador.'; return; } store.redeemed.push(v0); saveStore(); tGain(secs, 'Presente de um amigo'); nt.textContent = `Você recebeu ${fmtH(secs)} de tempo!`; return; } }
  const v = String(raw || '').trim().toUpperCase(), m = v.match(/^ETR-([A-Z]+)-([A-Z0-9]{4})([A-Z0-9]{3})$/), note = $('redeemNote') || {};
  if (!m) { note.textContent = 'Código inválido. Confira se copiou tudo, com os traços.'; return; }
  const id = m[1].toLowerCase(), sk = SKINS.find(s => s.id === id);
  if (!sk || sk.kind !== 'troca' || hashC('eternum:' + id + ':' + m[2]) !== m[3]) { note.textContent = 'Este código não é válido.'; return; }
  if (store.redeemed.includes(v)) { note.textContent = 'Este código já foi usado neste computador.'; return; }
  if (owns(id)) { note.textContent = 'Você já tem esta skin. Guarde o código para outra pessoa.'; return; }
  store.redeemed.push(v); unlockSkin(id, 'Presente recebido'); setPv(id); renderPane(); };
const overlaysOpen = () => ['start', 'end', 'journal', 'ward', 'opts', 'pause'].some(i => $(i).style.display !== 'none');
const openWard = tab => { wardOpen = true; $('ward').style.display = 'flex'; paused = true; setPv(store.equipped); setTab(tab || 'col'); };
const closeWard = () => { wardOpen = false; $('ward').style.display = 'none'; paused = overlaysOpen(); };
const applyOpts = () => { $('brV').textContent = Math.round(opts.bright * 100) + '%'; $('brR').value = opts.bright; $('hqC').checked = opts.hq; renderer.shadowMap.enabled = opts.hq; sun.castShadow = opts.hq; grass.visible = opts.hq && world === 'oryn'; scene.traverse(m => { if (m.material) m.material.needsUpdate = true; }); };
const openOpts = () => { $('opts').style.display = 'flex'; paused = true; applyOpts(); };
const closeOpts = () => { $('opts').style.display = 'none'; paused = overlaysOpen(); };
$('brR').oninput = () => { opts.bright = +$('brR').value; $('brV').textContent = Math.round(opts.bright * 100) + '%'; saveOpts(); };
$('hqC').onchange = () => { opts.hq = $('hqC').checked; saveOpts(); applyOpts(); };
$('optClose').onclick = closeOpts; $('optBtn').onclick = () => $('opts').style.display === 'none' ? openOpts() : closeOpts(); $('goOpts').onclick = openOpts;
applyOpts();
$('wClose').onclick = closeWard; $('skinBtn').onclick = () => wardOpen ? closeWard() : openWard('col'); $('goSkins').onclick = () => openWard('col');

// ---------- checkpoint (fica salvo neste computador) ----------
const SAVE_GAME = 'eternum_save_v1';
let lastSave = 0, autoT = 0;
const saveGame = quiet => {
  if (!started || (world !== 'oryn' && world !== 'thessa')) { if (!quiet) say('Só dá para salvar com os pés no chão de um planeta (não durante o voo).', 4); return false; }
  const d = { v: 1, at: Date.now(), ch: CH.id, world, stage, scanner, awake, done, zMet, heard, gt, real,
    P: { x: P.x, z: P.z, f: P.f, c: P.c, energy: P.energy, batt: P.batt, kills: P.kills || 0, devK: P.devK || 0 },
    known: [...known], got: items.map((it, i) => (!it.w && it.got) ? i : -1).filter(i => i >= 0),
    T: { day: T.day, start: T.start, bal: T.bal, inv: T.inv, gain: T.gain, lost: T.lost, waste: T.waste, ch: T.ch },
    beac: BEAC.map(b => b.on), lamps: LAMPS.map(l => ({ x: l.x, z: l.z, w: l.w })), logs: LOGS.map(l => l.alive), ally: { tempo: A.tempo, frozen: A.frozen } };
  try { localStorage.setItem(SAVE_GAME, JSON.stringify(d)); } catch (e) { if (!quiet) say('Não consegui salvar neste navegador.', 4); return false; }
  lastSave = Date.now(); tpop('Checkpoint salvo', '#9feaff'); return true;
};
const readSave = () => { try { const d = JSON.parse(localStorage.getItem(SAVE_GAME) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; } };
const STAGE_TXT = ['Consertando a nave', 'Seguindo o sinal', 'Enigma dos cristais', 'Lendo o monólito', 'Consertando o motor', 'Pronto para decolar', 'No espaço', 'Explorando Thessa', 'Edição 1 concluída'];
const applySave = d => {
  const c = CHARS.find(x => x.id === d.ch && !x.locked); if (c) useChar(c);
  if (d.world === 'thessa' || d.stage >= 6) { world = 'oryn'; enterThessa(); $('fade').style.opacity = 0; }
  stage = Math.max(d.stage, d.world === 'thessa' ? 7 : 0); if (d.stage === 6) stage = 7; scanner = d.scanner; awake = d.awake; done = d.done; zMet = d.zMet; heard = d.heard; gt = d.gt; real = d.real || 0;
  Object.assign(P, d.P); P.y = hgt(P.x, P.z); P.vy = 0;
  d.known.forEach(k => known.add(k)); $('ivD').textContent = known.size + '/6';
  d.got.forEach(i => { const it = items[i]; if (it && !it.w) { it.got = true; it.m.visible = false; } });
  Object.assign(T, d.T); T.lastStage = stage; T.lastSec = secOfDay(); T.tired = T.bal <= 0;
  d.beac.forEach((on, i) => { if (BEAC[i]) BEAC[i].on = on; }); (d.lamps || []).forEach(l => buildLamp(l.x, l.z, l.w));
  d.logs.forEach((alive, i) => { if (LOGS[i] && !alive) { LOGS[i].alive = false; LOGS[i].g.visible = false; } });
  A.tempo = d.ally.tempo; A.frozen = d.ally.frozen; A.x = P.x - 3; A.z = P.z - 3; lastSave = d.at;
};
const fmtAgo = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'agora mesmo' : m < 60 ? `há ${m} min` : `há ${Math.round(m / 60)} h`; };
const showContinue = () => { const d = readSave(), b = $('goLoad'); if (!d || started) { b.style.display = 'none'; return; } b.style.display = ''; b.textContent = `Continuar checkpoint · Dia ${d.T.day} · ${STAGE_TXT[d.stage] || ''}`; };
$('goLoad').onclick = () => { const d = readSave(); if (!d) return; started = true; applySave(d); $('go').textContent = 'Continuar'; $('start').style.display = 'none'; paused = false; audioInit(); $('goLoad').style.display = 'none'; say(`Checkpoint carregado! Dia ${T.day}, ${STAGE_TXT[stage] || ''}.`, 5); };
showContinue();
// ---------- menu de pausa ----------
let newArm = false;
const openPause = () => { $('pause').style.display = 'flex'; paused = true; newArm = false; $('pNew').textContent = 'Novo jogo (apaga o checkpoint)'; $('saveInfo').textContent = lastSave ? `Último checkpoint: ${fmtAgo(lastSave)}. O jogo também salva sozinho a cada minuto e em cada missão.` : 'Você ainda não salvou nenhum checkpoint.'; renderMp(); };
const closePause = () => { $('pause').style.display = 'none'; paused = overlaysOpen(); };
$('pResume').onclick = closePause; $('menuBtn').onclick = () => $('pause').style.display === 'none' ? openPause() : closePause();
$('pSave').onclick = () => { if (saveGame(false)) $('saveInfo').textContent = 'Checkpoint salvo agora mesmo.'; };
$('pMenu').onclick = () => { saveGame(true); $('pause').style.display = 'none'; $('start').style.display = 'flex'; paused = true; drawPick(); };
$('pOpts').onclick = () => { $('pause').style.display = 'none'; openOpts(); };
$('pNew').onclick = () => { if (!newArm) { newArm = true; $('pNew').textContent = 'Tem certeza? Clique de novo para apagar e recomeçar'; return; } try { localStorage.removeItem(SAVE_GAME); } catch (e) {} location.reload(); };
// ---------- jogar com amigos (quem está com o jogo aberto agora) ----------
let room = null, mpPeers = 0;
const ghosts = new Map();
const ghostG = new THREE.Group(); scene.add(ghostG);
const nameTag = txt => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(8,8,16,.7)'; g.fillRect(0, 8, 256, 48); g.fillStyle = '#9feaff'; g.font = '600 30px "Exo 2", sans-serif'; g.textAlign = 'center'; g.fillText(txt, 128, 43); const t = new THREE.CanvasTexture(c); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.set(2, .5, 1); return sp; };
const renderMp = () => { const el = $('mpInfo'); if (!el) return;
  el.textContent = room ? (mpPeers > 0 ? `${mpPeers} amigo(s) jogando com você agora! Vocês se veem no mesmo planeta.` : 'Ninguém mais está com o jogo aberto agora. Compartilhe o jogo e peça para os amigos abrirem o link ao mesmo tempo que você.') : 'O modo com amigos funciona quando o jogo está aberto pelo link do Claude e compartilhado com eles. Pelo arquivo baixado, ele fica desligado.'; };
const syncGhosts = list => { const seen = new Set(); let n = 0;
  list.forEach(pe => { if (pe.isMe || pe.kind !== 'viewer') return; const g = pe.presence && pe.presence.g; if (!g || typeof g.x !== 'number') return; n++; seen.add(pe.peer);
    let gh = ghosts.get(pe.peer); const ch = CHARS.find(c => c.id === g.ch && !c.locked) || CHARS[0], sk = SKINS.find(k => k.id === g.sk);
    if (!gh || gh.ch !== ch.id || gh.sk !== g.sk) { if (gh) ghostG.remove(gh.grp); const grp = new THREE.Group(), r = ch.build(sk && (!sk.only || sk.only === ch.id) ? sk.sk : {}); shadowAll(r.model); grp.add(r.model); const tag = nameTag('Amigo ' + (ghosts.size + 1)); tag.position.y = 2.6; grp.add(tag); ghostG.add(grp); gh = { grp, r, ch: ch.id, sk: g.sk, x: g.x, z: g.z, y: g.y, f: g.f, walk: 0 }; ghosts.set(pe.peer, gh); }
    gh.t = g; });
  [...ghosts.keys()].forEach(k => { if (!seen.has(k)) { ghostG.remove(ghosts.get(k).grp); ghosts.delete(k); } });
  mpPeers = n; renderMp(); };
const animGhosts = (ts, dt) => { ghostG.visible = MODES.online; if (!MODES.online) return; ghosts.forEach(gh => { const g = gh.t; if (!g) return; const vis = g.w === world && (world === 'oryn' || world === 'thessa'); gh.grp.visible = vis; if (!vis) return;
  gh.x += (g.x - gh.x) * .2; gh.z += (g.z - gh.z) * .2; gh.y += (g.y - gh.y) * .3; let df = g.f - gh.f; df = Math.atan2(Math.sin(df), Math.cos(df)); gh.f += df * .25;
  gh.grp.position.set(gh.x, gh.y, gh.z); gh.grp.rotation.y = gh.f; if (g.mv) gh.walk += dt * (g.run ? 13 : 9); const r = gh.r, sw = g.mv ? Math.sin(gh.walk) : 0;
  if (r.pose) r.pose({ ph: gh.walk, mv: g.mv, run: g.run, air: false, aim: !!g.aim, idle: g.mv ? 0 : 3, ts }); else { r.legL.rotation.x = sw * .8; r.legR.rotation.x = -sw * .8; r.armL.rotation.x = -sw * .7; r.armR.rotation.x = sw * .7; } r.anim(ts, g.mv); }); };
let mpT = 0;
const sendPresence = dt => { if (!room) return; mpT -= dt; if (mpT > 0) return; mpT = .1;
  const show = MODES.online && started && (world === 'oryn' || world === 'thessa') && $('start').style.display === 'none';
  room.presence({ g: show ? { x: Math.round(P.x * 100) / 100, z: Math.round(P.z * 100) / 100, y: Math.round(P.y * 100) / 100, f: Math.round(P.face * 100) / 100, ch: CH.id, sk: store.equipped, mv: P.moving ? 1 : 0, run: keys['shift'] ? 1 : 0, aim: (P.aimT || 0) > 0 ? 1 : 0, w: world } : null }).catch(() => {}); };
if (window.claude && typeof window.claude.use === 'function') window.claude.use('room').then(r => { if (!r) { renderMp(); return; } room = r; r.onPeers(ch => syncGhosts(ch.peers), () => { room = null; renderMp(); }); renderMp(); }).catch(() => renderMp());

// ---------- laço ----------
let last = performance.now();
let errShown = 0;
const showErr = e => { if (errShown > 2) return; errShown++; const b = $('errBox'); b.style.display = 'block'; b.textContent = 'Erro no jogo (mande um print para o Claude): ' + (e && e.message ? e.message : e); };
addEventListener('error', ev => showErr(ev.error || ev.message));
const loop = now => {
  requestAnimationFrame(loop);
  if (window.ETERNUM_PAUSA) return; // a campanha começa na Terra: o motor de Oryn (Capítulo 5) fica guardado e parado
  try { frame(now); } catch (e) { showErr(e); }
};
const frame = now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  autoT += dt; if (autoT > 60 && !paused) { autoT = 0; saveGame(true); }
  sendPresence(dt); animGhosts(now / 1000, dt); try { audioTick(dt, darkness()); } catch (e) {} updGuide(now); updBombs(dt); updAim(now, dt);
  if (isTouch && started && !portraitTip && innerHeight > innerWidth) { portraitTip = true; say('📱 Dica: <b>deite o celular</b> (horizontal) para ver muito mais do jogo.', 6); }
  if (!paused) { if (world === 'oryn' || world === 'thessa') update(dt); else if (world === 'takeoff') { update(dt); updTake(dt); } else if (world === 'space') updSpace(dt); }
  if (world === 'space' || world === 'landing') drawSpace(now); else { draw(now); animThessa(now / 1000); }
  if (world === 'oryn') drawSky(); findNear(); hud(); drawCompass(); document.body.classList.toggle('menu', $('start').style.display !== 'none'); animZarik(now / 1000); animPreview(now / 1000);
};
window.__eternum = { P, bombs, bombPoint, explodeBomb, get autoAim() { return autoAim; }, darkness, aimTarget, get camYaw() { return camYaw; }, get stage() { return stage; }, set gt(v) { gt = v; }, get gt() { return gt; }, interact, findNear: () => near, MONO, SHIP, pillars, SEQ, items, aligned, get scanner() { return scanner; }, get awake() { return awake; }, known, hgt, stalk, get world() { return world; }, get sPos() { return sPos; }, TH, OBS, enterThessa, saveGame, readSave, openPause, DEVS, POCAS, VINES, LOGS, hitDev, BEAC, LAMPS, placeLamp, lightBeacon, litAt, get P2() { return P; }, store, ZK, unlockSkin, T, tstore, A, shoot, donate, get CHid() { return CH.id; }, endDay, pauseTime, redeem, gift, get lastCode() { return lastCode; }, openWard, equip };
requestAnimationFrame(loop);
}
