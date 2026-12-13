// ETERNUM · Capítulo 1 — O Despertar na Terra · módulo terra.js · versão 2.5.1
// © 2026 João Daniel F. Moura. Todos os direitos reservados.
// Módulo separado: não mexe no motor de Oryn/Thessa. Enquanto a Terra está aberta, o motor antigo fica pausado.
(() => {
'use strict';
const T3 = window.THREE;
const SAVE = 'eternum_campanha_v1';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
let R = 1; const rnd = () => { R = (R * 16807) % 2147483647; return (R - 1) / 2147483646; };

// ================= TERRENO =================
const TRILHAS = [
  [[0, 10], [10, 14], [22, 24], [30, 30], [40, 44]],
  [[0, 10], [-3, 0], [-6, -8]],
  [[-6, -10], [-18, 4], [-32, 22], [-42, 44]],
  [[-42, 44], [-14, 56], [18, 60], [42, 68], [54, 76]],
];
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const trilhaD = (x, z) => { let m = 1e9; for (const L of TRILHAS) for (let i = 0; i < L.length - 1; i++) m = Math.min(m, segD(x, z, L[i], L[i + 1])); return m; };
const LAGO = { x: -62, z: 58, r: 17 };
const PEDRA = { x: 56, z: 78 };
const hBase = (x, z) => 2.6 * Math.sin(x * .021) * Math.cos(z * .018) + 1.6 * Math.sin((x + z) * .034) + .7 * Math.sin(x * .09 + 1) * Math.sin(z * .07);
const hgt = (x, z) => {
  let h = hBase(x, z);
  const dc = Math.hypot(x, z - 2); if (dc < 34) h = lerp(0, h, ease(clamp((dc - 18) / 16, 0, 1)));
  const dp = Math.hypot(x - PEDRA.x, z - PEDRA.z); h += 7 * Math.exp(-(dp * dp) / 900);
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z); if (dl < LAGO.r + 10) h = lerp(h, -2.6, ease(clamp(1 - (dl - LAGO.r + 4) / 14, 0, 1)));
  const dt = trilhaD(x, z); if (dt < 4) h = lerp(h, h * .7, 1 - dt / 4);
  const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35;
  return h;
};

// ================= TEXTURAS (desenhadas por código) =================
const canv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
// emblema próprio do ETERNUM (ampulheta com órbita) — substitui logos de terceiros
const emblema = (g, cx, cy, s, fundo, cor) => {
  g.save(); g.translate(cx, cy);
  g.fillStyle = fundo; g.beginPath(); g.ellipse(0, 0, s, s * .62, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = s * .09;
  g.beginPath(); g.moveTo(-s * .28, -s * .42); g.lineTo(s * .28, -s * .42); g.lineTo(-s * .28, s * .42); g.lineTo(s * .28, s * .42); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-s * .12, s * .3); g.lineTo(s * .12, s * .3); g.lineTo(0, s * .1); g.fill();
  g.beginPath(); g.ellipse(0, 0, s * .62, s * .2, -.35, 0, Math.PI * 2); g.stroke();
  g.restore();
};
const texGorro = () => canv(256, 128, (g, w, h) => {
  g.fillStyle = '#8e9296'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 8) { g.fillStyle = (x / 8 + y / 6) % 2 ? '#9a9ea2' : '#82868a'; g.beginPath(); g.ellipse(x + 4, y + 3, 3.6, 2.6, .5, 0, 7); g.fill(); }
  emblema(g, w * .25, h * .58, 26, '#1c1c22', '#f2c230');
});
const texPelo = (a, b) => canv(256, 256, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = rnd() < .5 ? b : a; g.globalAlpha = .35; g.lineWidth = 1.2; const x = rnd() * w, y = rnd() * h, an = rnd() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 6, y + Math.sin(an) * 6); g.stroke(); }
});
const texMadeira = () => canv(256, 256, (g, w, h) => {
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#4a3020'); gr.addColorStop(.25, '#8a6240'); gr.addColorStop(.75, '#6e4b2f'); gr.addColorStop(1, '#3a2618'); g.fillStyle = gr; g.fillRect(0, y, w, 32); }
  g.globalAlpha = .25; for (let i = 0; i < 300; i++) { g.fillStyle = '#2a1a10'; g.fillRect(rnd() * w, rnd() * h, rnd() * 30, 1); }
});
const texPlaca = (titulo, linha) => canv(512, 256, (g, w, h) => {
  g.fillStyle = '#7a5434'; g.fillRect(0, 0, w, h); g.globalAlpha = .2; for (let i = 0; i < 200; i++) { g.fillStyle = '#3a2618'; g.fillRect(rnd() * w, rnd() * h, rnd() * 60, 2); } g.globalAlpha = 1;
  g.strokeStyle = '#3a2618'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#fff3d6'; g.textAlign = 'center'; g.font = '700 64px "Exo 2",sans-serif'; g.fillText(titulo, w / 2, 110); g.font = '600 40px "Exo 2",sans-serif'; g.fillText(linha, w / 2, 185);
});
const texCereal = () => canv(256, 320, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d3fa8'); gr.addColorStop(1, '#0d1f5c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd23f'; g.font = '900 46px "Exo 2",sans-serif'; g.textAlign = 'center'; g.fillText('FLOCOS', w / 2, 70); g.fillText('ESTELARES', w / 2, 118);
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffb347', '#ffd23f', '#f59e0b'][i % 3]; g.beginPath(); g.ellipse(50 + rnd() * 156, 170 + rnd() * 110, 12, 8, rnd() * 3, 0, 7); g.fill(); }
  g.fillStyle = '#62d8ff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = i * Math.PI / 5; g.lineTo(200 + Math.cos(a) * r, 40 + Math.sin(a) * r); } g.fill();
});
const texRuna = () => canv(256, 512, (g, w, h) => {
  g.fillStyle = '#4b4f57'; g.fillRect(0, 0, w, h); g.globalAlpha = .35;
  for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? '#2e3138' : '#6a6f78'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); } g.globalAlpha = 1;
  g.strokeStyle = '#62d8ff'; g.lineWidth = 7; g.shadowColor = '#62d8ff'; g.shadowBlur = 18;
  g.beginPath(); g.moveTo(80, 170); g.lineTo(176, 170); g.lineTo(80, 330); g.lineTo(176, 330); g.closePath(); g.stroke();
  g.beginPath(); g.ellipse(128, 250, 96, 30, -.35, 0, 7); g.stroke();
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(128, 250, 140 + i * 0, 0, 0); g.stroke(); }
});

// ================= ESTADO =================
let ativo = false, renderer, scene, cam, sol, hemi, wrap, raf = 0, ultimo = 0, tempo = 0;
let ui = {}, keys = {}, audio = null;
const J = { x: 0, z: 12, y: 0, vy: 0, face: Math.PI, chao: true, vel: 0, forma: 'A', energia: 100, anda: 0, bloq: false };
const camS = { yaw: Math.PI, pitch: .26, dist: 4.4, cine: null };
let S = null; // progresso salvo
const novoS = () => ({ v: 1, cap: 1, m: 0, passo: 0, forma: 'A', poderes: [], frag: [], pegadas: 0, faiscas: 0, pos: { x: 0, z: 12, face: Math.PI }, feito: false, k7piscou: false });
let colisores = []; // círculos {x,z,r}
let caixas = []; // {x,z,w,d,rot,alt}
const objs = {};
const anim = []; // funções por frame
let tiros = [], faiscas = [], particulas = [];

const salvar = quiet => { try { S.pos = { x: J.x, z: J.z, face: J.face }; S.forma = J.forma; localStorage.setItem(SAVE, JSON.stringify(S)); if (!quiet) aviso('Checkpoint salvo.'); return true; } catch (e) { if (!quiet) aviso('Não consegui salvar neste navegador.'); return false; } };
const lerSave = () => { try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; } };

// ================= ÁUDIO (gerado por código) =================
const som = (tipo) => {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const a = audio, t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
    const cfg = { pega: [660, 990, .18, 'triangle', .12], passo: [140, 90, .06, 'sine', .04], pulo: [300, 520, .15, 'sine', .07], tiro: [880, 220, .25, 'sawtooth', .06], ok: [523, 1046, .4, 'triangle', .12], ping: [1320, 1320, .12, 'sine', .07], trans: [110, 880, 2.2, 'sawtooth', .09], fala: [420, 380, .07, 'square', .025], bum: [180, 40, .5, 'triangle', .14] }[tipo] || [440, 440, .1, 'sine', .05];
    o.type = cfg[3]; o.frequency.setValueAtTime(cfg[0], t); o.frequency.exponentialRampToValueAtTime(Math.max(30, cfg[1]), t + cfg[2]);
    g.gain.setValueAtTime(cfg[4], t); g.gain.exponentialRampToValueAtTime(.0001, t + cfg[2] + .05); o.start(t); o.stop(t + cfg[2] + .08);
  } catch (e) {}
};

// ================= INTERFACE =================
const CSS = `
#terra{position:fixed;inset:0;z-index:60;background:#000;font:15px/1.45 "Exo 2",system-ui,sans-serif;color:#eef;user-select:none;-webkit-user-select:none;touch-action:none}
#terra canvas{display:block;width:100%;height:100%}
#terra .t-obj{position:absolute;top:14px;left:14px;max-width:min(380px,70vw);padding:10px 14px;border-radius:10px;background:linear-gradient(180deg,rgba(10,12,24,.62),rgba(10,12,24,.38));border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(6px);transition:opacity .4s}
#terra .t-obj>b{display:block;font-size:11px;letter-spacing:.14em;color:#ffb347}
#terra .t-obj span{font-weight:600}
#terra .t-int{position:absolute;left:50%;bottom:16%;transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(10,12,24,.7);border:1px solid rgba(98,216,255,.5);font-weight:700;display:none;white-space:nowrap}
#terra .t-int kbd{display:inline-block;min-width:22px;padding:0 6px;margin-right:6px;border-radius:6px;background:#62d8ff;color:#05202b;text-align:center}
#terra .t-msg{position:absolute;left:50%;bottom:28%;transform:translateX(-50%);max-width:min(620px,88vw);text-align:center;padding:10px 16px;border-radius:12px;background:rgba(8,10,20,.72);opacity:0;transition:opacity .35s;pointer-events:none}
#terra .t-dlg{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:min(680px,92vw);padding:14px 18px;border-radius:14px;background:rgba(8,10,22,.88);border:1px solid rgba(98,216,255,.35);display:none;cursor:pointer}
#terra .t-dlg b{color:#62d8ff;display:block;font-size:13px;letter-spacing:.08em}
#terra .t-dlg small{display:block;text-align:right;color:#9d97c7;margin-top:6px}
#terra .t-bar{position:absolute;bottom:16px;left:14px;width:200px;display:none}
#terra .t-bar i{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,#2b8cff,#62d8ff);box-shadow:0 0 10px #62d8ff;transition:width .15s}
#terra .t-bar span{font-size:12px;color:#bfe9ff}
#terra .t-ping{position:absolute;top:14px;right:14px;padding:8px 12px;border-radius:10px;background:rgba(10,12,24,.6);border:1px solid rgba(98,216,255,.4);display:none;font-weight:700;color:#62d8ff}
#terra .t-card{position:absolute;inset:0;display:none;place-items:center;background:radial-gradient(circle at 50% 40%,rgba(10,14,40,.55),rgba(0,0,0,.85))}
#terra .t-card>div{width:min(560px,92vw);padding:24px 26px;border-radius:16px;background:rgba(10,12,28,.92);border:1px solid rgba(98,216,255,.35);box-shadow:0 20px 60px rgba(0,0,0,.5)}
#terra .t-card h2{margin:4px 0 6px;font-family:Orbitron,"Exo 2",sans-serif;letter-spacing:.06em}
#terra .t-card .cap{color:#ffb347;font-size:12px;letter-spacing:.2em;font-weight:700}
#terra .t-card ul{list-style:none;padding:0;margin:14px 0}
#terra .t-card li{margin:8px 0;padding-left:26px;position:relative}
#terra .t-card li i{position:absolute;left:0;font-style:normal}
#terra .t-btn{display:block;width:100%;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font:800 16px "Exo 2",sans-serif;cursor:pointer;background:#62d8ff;color:#05202b}
#terra .t-btn.g{background:#1a1838;color:#e9e6ff;border:1px solid #3a3466}
#terra .t-flash{position:absolute;inset:0;background:#dff6ff;opacity:0;pointer-events:none}
#terra .t-faixa{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s;pointer-events:none}
#terra .t-titulo{position:absolute;left:0;right:0;top:38%;text-align:center;opacity:0;transition:opacity .8s;pointer-events:none;text-shadow:0 2px 20px #000}
#terra .t-titulo small{display:block;color:#ffb347;letter-spacing:.3em;font-weight:700}
#terra .t-titulo b{display:block;font-family:Orbitron,"Exo 2",sans-serif;font-size:clamp(26px,4vw,44px);letter-spacing:.05em}
#terra .t-menu{position:absolute;top:14px;right:14px;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(10,12,24,.5);color:#dde;font:700 13px "Exo 2",sans-serif;cursor:pointer}
#terra .t-touch{display:none}
#terra.toque .t-touch{display:block}
#terra .t-stick{position:absolute;left:24px;bottom:24px;width:130px;height:130px;border-radius:50%;border:2px solid rgba(255,255,255,.25);background:rgba(10,12,24,.25)}
#terra .t-stick i{position:absolute;left:41px;top:41px;width:48px;height:48px;border-radius:50%;background:rgba(98,216,255,.55)}
#terra .t-bts{position:absolute;right:18px;bottom:22px;display:grid;grid-template-columns:repeat(2,64px);gap:10px}
#terra .t-bts button{width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,255,255,.28);background:rgba(10,12,24,.45);color:#fff;font:800 12px "Exo 2",sans-serif}
#terra .t-bts button[hidden]{display:none}
#terra.limpo .t-obj{opacity:.0}
`;
const montarUI = () => {
  const st = document.createElement('style'); st.id = 'terraCss'; st.textContent = CSS; document.head.appendChild(st);
  wrap = document.createElement('div'); wrap.id = 'terra';
  wrap.innerHTML = `
  <div class="t-obj" id="tObj"><b>MISSÃO</b><span id="tObjT"></span></div>
  <div class="t-ping" id="tPing"></div>
  <div class="t-int" id="tInt"></div>
  <div class="t-msg" id="tMsg"></div>
  <div class="t-bar" id="tBar"><span>Energia de JohnJohn</span><i id="tBarI"></i></div>
  <div class="t-dlg" id="tDlg"><b id="tDlgN"></b><div id="tDlgT"></div><small>E ou clique para continuar</small></div>
  <div class="t-faixa" id="tF1" style="top:0"></div><div class="t-faixa" id="tF2" style="bottom:0"></div>
  <div class="t-titulo" id="tTit"><small id="tTitS"></small><b id="tTitB"></b></div>
  <div class="t-flash" id="tFlash"></div>
  <button class="t-menu" id="tMenuB" type="button">Menu (Esc)</button>
  <div class="t-touch"><div class="t-stick" id="tStick"><i id="tStickI"></i></div>
    <div class="t-bts"><button id="tbPoder" hidden>PODER</button><button id="tbTrans" hidden>ÓCULOS</button><button id="tbE">USAR</button><button id="tbPulo">PULAR</button><button id="tbCorre">CORRER</button></div></div>
  <div class="t-card" id="tCard"><div id="tCardC"></div></div>`;
  document.body.appendChild(wrap);
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) wrap.classList.add('toque');
  ['tObj', 'tObjT', 'tPing', 'tInt', 'tMsg', 'tBar', 'tBarI', 'tDlg', 'tDlgN', 'tDlgT', 'tF1', 'tF2', 'tTit', 'tTitS', 'tTitB', 'tFlash', 'tCard', 'tCardC', 'tMenuB'].forEach(i => ui[i] = $(i));
};
let msgT = 0;
const aviso = (html, seg = 3.5) => { ui.tMsg.innerHTML = html; ui.tMsg.style.opacity = 1; msgT = seg; };
const objetivo = txt => { ui.tObjT.innerHTML = txt; ui.tObj.style.display = txt ? '' : 'none'; };
const cartao = html => { ui.tCardC.innerHTML = html; ui.tCard.style.display = 'grid'; J.bloq = true; };
const fechaCartao = () => { ui.tCard.style.display = 'none'; J.bloq = false; };
const cinema = on => { ui.tF1.style.height = ui.tF2.style.height = on ? '9vh' : '0'; ui.tObj.style.opacity = on ? 0 : 1; };
const titulo = (s, b, seg = 3) => { ui.tTitS.textContent = s; ui.tTitB.textContent = b; ui.tTit.style.opacity = 1; setTimeout(() => ui.tTit.style.opacity = 0, seg * 1000); };

// diálogo em fila
let dlgFila = [], dlgFim = null;
const dialogo = (linhas, fim) => { dlgFila = linhas.slice(); dlgFim = fim || null; J.bloq = true; proxFala(); };
const proxFala = () => {
  if (!dlgFila.length) { ui.tDlg.style.display = 'none'; J.bloq = false; const f = dlgFim; dlgFim = null; if (f) f(); return; }
  const [n, t] = dlgFila.shift(); ui.tDlgN.textContent = n; ui.tDlgT.innerHTML = t; ui.tDlg.style.display = 'block'; som('fala');
};


// corrige as cores (sem isso tudo fica lavado/esbranquiçado)
const linearizar = raiz => raiz.traverse(o => {
  if (o.isInstancedMesh && o.instanceColor && !o.userData.lin) { o.userData.lin = 1; const a = o.instanceColor.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 2.2); o.instanceColor.needsUpdate = true; }
  if (o.geometry && o.geometry.attributes && o.geometry.attributes.color && !o.geometry.userData.lin) { o.geometry.userData.lin = 1; const a = o.geometry.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 2.2); o.geometry.attributes.color.needsUpdate = true; }
  if (o.material) [].concat(o.material).forEach(m => { if (m.userData.lin || m.isShaderMaterial) return; m.userData.lin = 1; if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); });
});
// ================= CENA =================
const mat = (color, o = {}) => new T3.MeshStandardMaterial({ color, roughness: .8, metalness: 0, ...o });
const brilho = (color, i = 1.4) => new T3.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: .4 });
const malha = (geo, m, x = 0, y = 0, z = 0, pai) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (pai) pai.add(o); return o; };

const LEVE = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && Math.min(screen.width, screen.height) < 900;
const montarCena = () => {
  renderer = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LEVE ? 1.25 : 1.5));
  renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  scene = new T3.Scene();
  scene.fog = new T3.FogExp2(new T3.Color(0xb9cfe2).convertSRGBToLinear(), .0068);
  cam = new T3.PerspectiveCamera(58, 1, .1, 900);
  // céu em degradê com brilho do sol
  const ceuMat = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false,
    uniforms: { sol: { value: new T3.Vector3(.55, .38, -.74).normalize() } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 sol;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(vec3(.80,.86,.92),vec3(.30,.52,.86),pow(h,.55));float s=max(dot(vP,sol),0.);c+=vec3(1.,.82,.55)*pow(s,40.)*.9+vec3(1.,.7,.45)*pow(s,6.)*.25;c=mix(c,vec3(.74,.82,.9),pow(1.-h,8.)*.6);gl_FragColor=vec4(c,1.);}' });
  scene.add(new T3.Mesh(new T3.SphereGeometry(700, 32, 16), ceuMat));
  hemi = new T3.HemisphereLight(0xcfe6ff, 0x3a4a22, .9); scene.add(hemi);
  sol = new T3.DirectionalLight(0xfff0d8, 2.1); sol.position.set(55, 38, -74); sol.castShadow = true;
  sol.shadow.mapSize.set(LEVE ? 1024 : 2048, LEVE ? 1024 : 2048); const sc = sol.shadow.camera; sc.left = sc.bottom = -38; sc.right = sc.top = 38; sc.near = 1; sc.far = 220; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03;
  scene.add(sol); scene.add(sol.target);

  // terreno com cores (grama, terra da trilha, areia do lago)
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  R = 7;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = hgt(x, z); pos.setY(i, h);
    const n = .5 + .5 * Math.sin(x * .3 + z * .2) * Math.sin(z * .27 - x * .11);
    c.setRGB(.24 + n * .08, .42 + n * .1, .16 + n * .04);
    const dt = trilhaD(x, z); if (dt < 2.6) c.lerp(new T3.Color(.46, .35, .22), clamp(1 - (dt - 1.2) / 1.4, 0, 1));
    const dl = Math.hypot(x - LAGO.x, z - LAGO.z); if (dl < LAGO.r + 4) c.lerp(new T3.Color(.62, .56, .42), clamp(1 - (dl - LAGO.r) / 4, 0, 1));
    if (h > 5.5) c.lerp(new T3.Color(.42, .44, .38), clamp((h - 5.5) / 3, 0, .6));
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); chao.receiveShadow = true; scene.add(chao);

  // lago
  const agua = new T3.Mesh(new T3.CircleGeometry(LAGO.r + 3, 48), new T3.MeshStandardMaterial({ color: 0x245f7e, roughness: .22, metalness: .05, transparent: true, opacity: .9 }));
  agua.rotation.x = -Math.PI / 2; agua.position.set(LAGO.x, -1.15, LAGO.z); scene.add(agua);
  anim.push(t => { agua.material.opacity = .88 + Math.sin(t * .8) * .02; });

  // árvores instanciadas (pinheiros e folhosas), longe das trilhas, cabanas e lago
  const pontos = []; R = 42;
  for (let i = 0; i < 2600 && pontos.length < 720; i++) {
    const x = (rnd() - .5) * 320, z = (rnd() - .5) * 320;
    if (Math.hypot(x, z - 2) < 22 || trilhaD(x, z) < 4.5 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 5 || Math.hypot(x - PEDRA.x, z - PEDRA.z) < 14) continue;
    if (pontos.some(p => Math.abs(p.x - x) < 3.2 && Math.abs(p.z - z) < 3.2)) continue;
    pontos.push({ x, z, s: .75 + rnd() * .7, tipo: rnd() < .6 ? 0 : 1, r: rnd() * 6.3 });
  }
  const troncoG = new T3.CylinderGeometry(.18, .32, 3, 7); troncoG.translate(0, 1.5, 0);
  const pinG = new T3.ConeGeometry(1.9, 3.4, 9); const pinG2 = new T3.ConeGeometry(1.45, 2.8, 9); const pinG3 = new T3.ConeGeometry(.95, 2.2, 9);
  const folG = new T3.IcosahedronGeometry(2.1, 1);
  const tronco = new T3.InstancedMesh(troncoG, mat(0x5a3d26), pontos.length);
  const pinheiros = pontos.filter(p => p.tipo === 0), folhosas = pontos.filter(p => p.tipo === 1);
  const pinMat = mat(0x2d5a32, { roughness: .9 }), folMat = mat(0x4f7d33, { roughness: .9, flatShading: true });
  const camadas = [[pinG, 3.6], [pinG2, 5.0], [pinG3, 6.3]].map(([g]) => new T3.InstancedMesh(g, pinMat, pinheiros.length));
  const copa = new T3.InstancedMesh(folG, folMat, folhosas.length);
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), v = new T3.Vector3(), e = new T3.Euler(), sc3 = new T3.Vector3(), cc = new T3.Color();
  pontos.forEach((p, i) => {
    const y = hgt(p.x, p.z) - .1; e.set(0, p.r, 0); q.setFromEuler(e);
    m4.compose(v.set(p.x, y, p.z), q, sc3.set(p.s, p.s * (p.tipo ? .9 : 1.15), p.s)); tronco.setMatrixAt(i, m4);
    colisores.push({ x: p.x, z: p.z, r: .45 * p.s });
  });
  pinheiros.forEach((p, i) => { const y = hgt(p.x, p.z); [3.6, 5.0, 6.3].forEach((hh, k) => { e.set(0, p.r + k, 0); q.setFromEuler(e); m4.compose(v.set(p.x, y + hh * p.s * 1.1, p.z), q, sc3.set(p.s, p.s, p.s)); camadas[k].setMatrixAt(i, m4); cc.setHSL(.33 + rnd() * .04, .4, .27 + rnd() * .08); camadas[k].setColorAt(i, cc); }); });
  folhosas.forEach((p, i) => { const y = hgt(p.x, p.z); e.set(rnd(), p.r, rnd()); q.setFromEuler(e); m4.compose(v.set(p.x, y + 4.1 * p.s, p.z), q, sc3.set(p.s * 1.1, p.s * .95, p.s * 1.1)); copa.setMatrixAt(i, m4); cc.setHSL(.24 + rnd() * .07, .48, .3 + rnd() * .08); copa.setColorAt(i, cc); });
  [tronco, ...camadas, copa].forEach(m => { m.castShadow = true; m.receiveShadow = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });

  // pedras, arbustos e tufos de grama
  R = 99;
  const pedraG = new T3.DodecahedronGeometry(1, 0), pedras = new T3.InstancedMesh(pedraG, mat(0x7c7f78, { flatShading: true }), 90);
  for (let i = 0; i < 90; i++) { let x, z; do { x = (rnd() - .5) * 300; z = (rnd() - .5) * 300; } while (trilhaD(x, z) < 3 || Math.hypot(x, z - 2) < 18 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r); const s = .35 + rnd() * 1.1; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); m4.compose(v.set(x, hgt(x, z) + s * .3, z), q, sc3.set(s * 1.3, s, s)); pedras.setMatrixAt(i, m4); if (s > .7) colisores.push({ x, z, r: s * .9 }); }
  pedras.castShadow = pedras.receiveShadow = true; scene.add(pedras);
  const tufoG = new T3.ConeGeometry(.09, .55, 3); tufoG.translate(0, .27, 0);
  const NT = LEVE ? 2200 : 5200, tufos = new T3.InstancedMesh(tufoG, mat(0x5f8a3a), NT);
  for (let i = 0; i < NT; i++) { let x, z; do { x = (rnd() - .5) * 170; z = (rnd() - .5) * 170 + 20; } while (trilhaD(x, z) < 1.6 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 1); e.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5); q.setFromEuler(e); const s = .6 + rnd() * .9; m4.compose(v.set(x, hgt(x, z), z), q, sc3.set(s, s, s)); tufos.setMatrixAt(i, m4); cc.setHSL(.25 + rnd() * .06, .5, .3 + rnd() * .12); tufos.setColorAt(i, cc); }
  tufos.instanceColor.needsUpdate = true; tufos.receiveShadow = true; scene.add(tufos);
  const florG = new T3.SphereGeometry(.1, 6, 4), flores = new T3.InstancedMesh(florG, mat(0xffffff), 700);
  for (let i = 0; i < 700; i++) { const x = (rnd() - .5) * 120, z = (rnd() - .5) * 120 + 10; m4.compose(v.set(x, hgt(x, z) + .35, z), q.identity(), sc3.set(1, 1, 1)); flores.setMatrixAt(i, m4); cc.set([0xffe066, 0xff8fab, 0xffffff, 0xb197fc][i % 4]); flores.setColorAt(i, cc); }
  flores.instanceColor.needsUpdate = true; scene.add(flores);

  montarCabanas(); montarObjetos();
};

const cabana = (x, z, rot, s = 1) => {
  const g = new T3.Group(); const madeira = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .85 });
  madeira.map.wrapS = madeira.map.wrapT = T3.RepeatWrapping; madeira.map.repeat.set(2, 1);
  malha(new T3.BoxGeometry(6, 3, 5), madeira, 0, 1.5, 0, g);
  const telhado = new T3.CylinderGeometry(.01, 4.6, 2.4, 4, 1); telhado.rotateY(Math.PI / 4); telhado.scale(1, 1, .82);
  malha(telhado, mat(0x5b2f22, { roughness: .7 }), 0, 4.15, 0, g);
  malha(new T3.BoxGeometry(1.1, 2, .12), mat(0x3b2416), 0, 1, 2.52, g);
  const jan = brilho(0xffd58a, .9); malha(new T3.BoxGeometry(1, .8, .1), jan, -1.9, 1.8, 2.52, g); malha(new T3.BoxGeometry(1, .8, .1), jan, 1.9, 1.8, 2.52, g);
  malha(new T3.BoxGeometry(.5, 1.6, .5), mat(0x6c6c6c), 1.8, 4.4, -.8, g);
  malha(new T3.BoxGeometry(7, .2, 2), madeira, 0, .1, 3.4, g);
  g.position.set(x, hgt(x, z), z); g.rotation.y = rot; g.scale.setScalar(s); scene.add(g);
  caixas.push({ x, z, w: 6.4 * s, d: 5.4 * s, rot });
  return g;
};
const montarCabanas = () => {
  cabana(-16, -4, .5); cabana(15, -12, -.4); cabana(-2, -24, .05, 1.1);
  // fogueira apagada e lenha
  const fg = new T3.Group(); for (let i = 0; i < 6; i++) { const l = malha(new T3.CylinderGeometry(.08, .1, 1, 6), mat(0x4a3020), 0, .3, 0, fg); l.rotation.z = 1.1; l.rotation.y = i; l.position.x = Math.cos(i) * .2; }
  for (let i = 0; i < 10; i++) malha(new T3.DodecahedronGeometry(.22), mat(0x777), Math.cos(i / 10 * 6.28) * .8, .1, Math.sin(i / 10 * 6.28) * .8, fg);
  fg.position.set(4, hgt(4, 2), 2); scene.add(fg); colisores.push({ x: 4, z: 2, r: 1 });
};

// ================= PERSONAGENS =================
const membro = (pai, x, y, z, comp, raio, m, pe) => {
  const piv = new T3.Group(); piv.position.set(x, y, z); pai.add(piv);
  const g = T3.CapsuleGeometry ? new T3.CapsuleGeometry(raio, comp - raio * 2, 4, 10) : new T3.CylinderGeometry(raio, raio * .9, comp, 10, 1);
  malha(g, m, 0, -comp / 2, 0, piv);
  if (pe) { const p = malha(pe.geo, pe.mat, pe.x || 0, -comp - (pe.y || 0), pe.z || 0, piv); piv.userData.ponta = p; }
  return piv;
};
// lathe: corpo arredondado
const torso = (r1, r2, h, seg = 18) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T3.Vector2(lerp(r2, r1, t) * (1 + Math.sin(t * Math.PI) * .12), t * h)); } return new T3.LatheGeometry(pts, seg); };

const k7Pelucia = (escala = 1) => {
  const g = new T3.Group();
  const pelo = new T3.MeshStandardMaterial({ map: texPelo('#8a5a34', '#6e4426'), roughness: 1 });
  const bege = new T3.MeshStandardMaterial({ map: texPelo('#e3c393', '#cfa978'), roughness: 1 });
  const olho = new T3.MeshStandardMaterial({ color: 0x0b0806, roughness: .12, metalness: .2 });
  const cab = new T3.Group(); cab.position.y = .62; g.add(cab);
  malha(new T3.SphereGeometry(.3, 24, 18), pelo, 0, 0, 0, cab).scale.set(1, .95, .92);
  malha(new T3.SphereGeometry(.2, 20, 14), bege, 0, -.05, .17, cab).scale.set(1.15, .85, .7);
  malha(new T3.SphereGeometry(.1, 16, 12), bege, 0, .1, .2, cab).scale.set(1.9, .9, .5);
  [-1, 1].forEach(s => {
    malha(new T3.SphereGeometry(.055, 16, 12), olho, s * .085, .07, .27, cab);
    malha(new T3.SphereGeometry(.015, 8, 6), brilho(0xffffff, .6), s * .085 + .015, .09, .32, cab);
    const or = malha(new T3.SphereGeometry(.11, 16, 12), pelo, s * .31, .02, 0, cab); or.scale.set(.55, 1, .9);
    malha(new T3.SphereGeometry(.07, 12, 10), bege, s * .335, .02, .03, cab).scale.set(.35, .8, .7);
  });
  const sorriso = malha(new T3.TorusGeometry(.06, .009, 6, 16, Math.PI), mat(0x3a2216), 0, -.08, .3, cab); sorriso.rotation.z = Math.PI;
  malha(new T3.SphereGeometry(.026, 10, 8), mat(0x3a2216), 0, -.01, .34, cab);
  malha(new T3.SphereGeometry(.24, 20, 16), pelo, 0, .26, 0, g).scale.set(1, 1.15, .85);
  malha(new T3.SphereGeometry(.16, 16, 12), bege, 0, .24, .1, g).scale.set(1, 1.2, .6);
  const luva = mat(0x8f9396);
  const bracos = [-1, 1].map(s => { const b = membro(g, s * .22, .4, 0, .3, .055, pelo, { geo: new T3.SphereGeometry(.07, 12, 10), mat: luva }); b.rotation.z = s * .5; return b; });
  [-1, 1].forEach(s => membro(g, s * .1, .1, .02, .16, .06, pelo, { geo: new T3.SphereGeometry(.08, 12, 10), mat: bege, z: .03 }));
  const cauda = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3([new T3.Vector3(0, .15, -.18), new T3.Vector3(.1, .05, -.38), new T3.Vector3(.25, .2, -.45), new T3.Vector3(.28, .38, -.36)]), 20, .03, 8), pelo);
  cauda.castShadow = true; g.add(cauda);
  g.scale.setScalar(escala); g.userData = { cab, bracos };
  return g;
};

const construirJohnJohn = () => {
  const g = new T3.Group(); const corpo = new T3.Group(); g.add(corpo);
  const pele = mat(0xf2c6a5, { roughness: .58 });
  const azul = mat(0x1f62cc, { roughness: .5 }), marinho = mat(0x17234d, { roughness: .6 }), cinza = mat(0x9da1a6, { roughness: .9 }), preto = mat(0x1c1e23, { roughness: .55 }), tenis = mat(0x6f747b, { roughness: .7 }), sola = mat(0xeeeeee);
  const ciano = brilho(0x4fe3ff, 1.6);
  const marrom = mat(0x8a6a48, { roughness: .8 }), marromE = mat(0x5a4330, { roughness: .8 }), cabeloM = mat(0x5a3a22, { roughness: .75 }), bota = mat(0x6b4a30, { roughness: .7 });
  const A = new T3.Group(), B = new T3.Group(); // roupas das duas formas
  corpo.add(A); corpo.add(B); B.visible = false;

  // cabeça (mesma nas duas formas: identidade preservada)
  const cab = new T3.Group(); cab.position.y = 1.2; corpo.add(cab);
  malha(new T3.SphereGeometry(.2, 28, 22), pele, 0, .02, 0, cab).scale.set(1, 1.06, 1);
  malha(new T3.SphereGeometry(.12, 16, 12), pele, 0, -.1, .06, cab).scale.set(1.25, .8, 1);
  [-1, 1].forEach(s => malha(new T3.SphereGeometry(.05, 12, 10), pele, s * .2, 0, -.01, cab).scale.set(.5, 1, .8));
  malha(new T3.SphereGeometry(.03, 10, 8), pele, 0, -.02, .2, cab);
  const sorr = malha(new T3.TorusGeometry(.065, .012, 6, 18, Math.PI), mat(0x9a3b3b), 0, -.09, .17, cab); sorr.rotation.z = Math.PI;
  malha(new T3.BoxGeometry(.1, .025, .02), sola, 0, -.083, .176, cab);
  const olhos = new T3.Group(); cab.add(olhos);
  [-1, 1].forEach(s => { malha(new T3.SphereGeometry(.032, 14, 10), mat(0xffffff, { roughness: .2 }), s * .072, .04, .168, olhos); malha(new T3.SphereGeometry(.02, 12, 8), mat(0x3b2716, { roughness: .1 }), s * .072, .04, .19, olhos); malha(new T3.BoxGeometry(.07, .012, .02), cabeloM, s * .075, .1, .18, olhos).rotation.z = -s * .12; });
  // óculos brancos (forma A)
  const oculos = new T3.Group(); cab.add(oculos);
  const armacao = mat(0xf7f7f7, { roughness: .3 }), lente = new T3.MeshStandardMaterial({ color: 0x1a1a22, roughness: .05, metalness: .4, transparent: true, opacity: .92 });
  [-1, 1].forEach(s => { malha(new T3.BoxGeometry(.13, .09, .03), armacao, s * .078, .04, .2, oculos); malha(new T3.BoxGeometry(.105, .068, .02), lente, s * .078, .04, .213, oculos); malha(new T3.BoxGeometry(.015, .02, .2), armacao, s * .145, .05, .11, oculos); });
  malha(new T3.BoxGeometry(.05, .02, .02), armacao, 0, .055, .205, oculos);
  // gorro (forma A) com emblema próprio
  const gorroM = new T3.MeshStandardMaterial({ map: texGorro(), roughness: 1 }); gorroM.map.wrapS = T3.RepeatWrapping;
  const gorro = malha(new T3.SphereGeometry(.215, 28, 16, 0, Math.PI * 2, 0, Math.PI * .58), gorroM, 0, .04, 0, A); gorro.position.y = 1.25; gorro.scale.set(1.02, 1.12, 1.04); gorro.rotation.y = -Math.PI / 2 - .25;
  malha(new T3.TorusGeometry(.2, .035, 10, 28), cinza, 0, 1.235, 0, A).rotation.x = Math.PI / 2;
  // cabelo castanho (forma B) — aparece quando tira o gorro e os óculos
  const cabelo = new T3.Group(); B.add(cabelo);
  malha(new T3.SphereGeometry(.212, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), cabeloM, 0, 1.24, -.01, cabelo).scale.set(1.04, 1.05, 1.06);
  for (let i = 0; i < 9; i++) { const m = malha(new T3.ConeGeometry(.05, .16, 6), cabeloM, Math.sin(i * .9) * .15, 1.4, .08 + Math.cos(i * .9) * .06, cabelo); m.rotation.set(1.1 + Math.sin(i) * .3, 0, Math.sin(i * 1.7) * .6); }

  // corpo forma A: macacão azul com detalhes marinho e linhas ciano
  const tA = malha(torso(.2, .17, .48), azul, 0, .6, 0, A); tA.scale.z = .8;
  malha(torso(.205, .175, .2), marinho, 0, .6, 0, A).scale.set(1.02, 1, .82);
  [-1, 1].forEach(s => { malha(new T3.BoxGeometry(.006, .16, .006), ciano, s * .09, .92, .165, A); malha(new T3.BoxGeometry(.04, .5, .02), preto, s * .1, .85, .165, A).rotation.z = s * .08; });
  malha(new T3.BoxGeometry(.01, .4, .01), mat(0x0d0f14), 0, .86, .168, A);
  malha(new T3.TorusGeometry(.19, .03, 6, 22), preto, 0, .63, 0, A).rotation.x = Math.PI / 2;
  [-1, 1].forEach(s => malha(new T3.BoxGeometry(.08, .1, .06), preto, s * .17, .6, .08, A));
  malha(new T3.BoxGeometry(.07, .05, .03), brilho(0x2ee6c8, .8), .03, .63, .17, A);
  // mochila com o K7 de pelúcia espiando
  const mochila = malha(new T3.BoxGeometry(.3, .36, .14), mat(0x4b4f55, { roughness: .85 }), 0, .88, -.2, A);
  malha(new T3.BoxGeometry(.24, .12, .06), mat(0x3a3d42), 0, .78, -.29, A);
  const k7 = k7Pelucia(.62); k7.position.set(.06, .93, -.2); k7.rotation.y = Math.PI * .85; A.add(k7);
  // corpo forma B: jaqueta marrom de explorador com costuras de energia
  const tB = malha(torso(.215, .18, .5), marrom, 0, .58, 0, B); tB.scale.z = .82;
  malha(torso(.13, .12, .46), mat(0x22283a), 0, .6, .03, B).scale.set(1, 1, 1.3);
  malha(new T3.BoxGeometry(.012, .44, .012), ciano, 0, .82, .185, B);
  [-1, 1].forEach(s => { malha(new T3.BoxGeometry(.006, .16, .006), ciano, s * .1, .9, .178, B); malha(new T3.BoxGeometry(.09, .07, .02), marromE, s * .1, .74, .18, B); });
  malha(new T3.TorusGeometry(.2, .03, 6, 22), marromE, 0, .62, 0, B).rotation.x = Math.PI / 2;
  malha(new T3.BoxGeometry(.32, .38, .15), mat(0x7a6040), 0, .88, -.2, B);
  malha(new T3.TorusGeometry(.22, .05, 8, 22, Math.PI), marromE, 0, 1.03, -.02, B).rotation.x = -Math.PI / 2;

  // braços e pernas (articulados) — cada forma tem os próprios, trocados juntos
  const mkBracos = (pai, mang, mao, bracelete) => [-1, 1].map(s => {
    const b = membro(pai, s * .25, 1.0, 0, .3, .06, mang); b.rotation.z = s * .12;
    const ante = membro(b.userData.ponta || b, 0, -.3, 0, .26, .052, mang, { geo: new T3.SphereGeometry(.058, 12, 10), mat: mao, y: .02 });
    if (bracelete && s > 0) { malha(new T3.BoxGeometry(.11, .05, .1), preto, 0, -.2, 0, ante); malha(new T3.BoxGeometry(.06, .035, .02), brilho(0x4fe3ff, 2), 0, -.2, .055, ante); }
    b.userData.ante = ante; return b;
  });
  const mkPernas = (pai, calca, pe, joelho) => [-1, 1].map(s => {
    const p = membro(pai, s * .1, .46, 0, .24, .075, calca);
    const c = membro(p, 0, -.24, 0, .22, .068, calca, { geo: new T3.BoxGeometry(.12, .08, .22), mat: pe, z: .04, y: .02 });
    malha(new T3.BoxGeometry(.13, .02, .23), sola, 0, -.27, .04, c);
    if (joelho) malha(new T3.SphereGeometry(.06, 10, 8), joelho, 0, -.02, .06, c).scale.set(1, 1.2, .6);
    p.userData.canela = c; return p;
  });
  const bA = mkBracos(A, azul, cinza, true), pA = mkPernas(A, marinho, tenis, preto);
  const bB = mkBracos(B, marrom, preto, true), pB = mkPernas(B, mat(0x6e5536, { roughness: .85 }), bota, preto);
  // aura de energia (forma B)
  const aura = new T3.Mesh(new T3.TorusGeometry(.5, .02, 8, 48), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .0 }));
  aura.rotation.x = Math.PI / 2; aura.position.y = .05; g.add(aura);
  const luz = new T3.PointLight(0x62d8ff, 0, 5); luz.position.y = 1; g.add(luz);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.userData = { corpo, A, B, cab, oculos, olhos, k7, bA, pA, bB, pB, aura, luz, gorro };
  return g;
};

const alienPip = () => {
  const g = new T3.Group();
  const pele = mat(0x5fd3a5, { roughness: .45 }), barriga = mat(0xb8f5d8, { roughness: .5 });
  malha(new T3.SphereGeometry(.28, 20, 16), pele, 0, .38, 0, g).scale.set(1, 1.1, .95);
  malha(new T3.SphereGeometry(.17, 16, 12), barriga, 0, .36, .14, g).scale.set(1, 1.2, .6);
  const cab = new T3.Group(); cab.position.y = .82; g.add(cab);
  malha(new T3.SphereGeometry(.3, 24, 18), pele, 0, 0, 0, cab).scale.set(1.15, .95, 1);
  const olho = mat(0x101018, { roughness: .1 });
  [-1, 0, 1].forEach(s => { const r = s === 0 ? .075 : .09; malha(new T3.SphereGeometry(r, 16, 12), mat(0xffffff, { roughness: .15 }), s * .14, s === 0 ? .12 : .02, .25, cab); malha(new T3.SphereGeometry(r * .55, 12, 10), olho, s * .14, s === 0 ? .12 : .02, .31, cab); });
  const ants = [-1, 1].map(s => { const a = new T3.Group(); a.position.set(s * .14, .24, 0); cab.add(a); malha(new T3.CylinderGeometry(.012, .015, .3, 6), pele, 0, .15, 0, a); malha(new T3.SphereGeometry(.045, 10, 8), brilho(0xffd23f, 2), 0, .32, 0, a); a.rotation.z = -s * .35; return a; });
  const boca = malha(new T3.TorusGeometry(.06, .012, 6, 14, Math.PI), mat(0x24443a), 0, -.1, .27, cab); boca.rotation.z = Math.PI;
  [-1, 1].forEach(s => { membro(g, s * .26, .5, 0, .2, .04, pele, { geo: new T3.SphereGeometry(.05, 10, 8), mat: pele }).rotation.z = s * .9; membro(g, s * .12, .16, 0, .14, .05, pele, { geo: new T3.SphereGeometry(.07, 10, 8), mat: pele, z: .04 }); });
  // caixa de cereal
  const caixa = malha(new T3.BoxGeometry(.2, .26, .08), [mat(0x1d3fa8), mat(0x1d3fa8), mat(0x1d3fa8), mat(0x1d3fa8), new T3.MeshStandardMaterial({ map: texCereal() }), mat(0x1d3fa8)], .1, .42, .3, g);
  caixa.rotation.y = -.3;
  g.userData = { cab, ants, caixa };
  return g;
};


// ================= MODELOS 3D REALISTAS (GLB) =================
// Se a pasta "modelos" tiver os arquivos .glb, eles substituem os bonecos feitos por código.
// Sem os arquivos, o jogo continua funcionando com os bonecos por código.
const MODELOS = {
  jjA: { arq: 'modelos/johnjohn_original', altura: 1.42 },
  jjB: { arq: 'modelos/johnjohn_guerreiro', altura: 1.45 },
  k7P: { arq: 'modelos/k7_pelucia', altura: .42 },
  // k7_real (macaco real) entra no Capítulo 2
};
const GLTF_URL = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
const existe = async url => { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-cache' }); return r.ok; } catch (e) { return false; } };
const carregaScript = src => new Promise((ok, erro) => { if (T3.GLTFLoader) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
const NOMES_ANIM = { parado: /idle|parad|stand|breath/i, andar: /walk|andar|anda/i, correr: /run|corr|sprint|jog/i, pulo: /jump|pul/i };
const classifica = (nome, padrao) => { for (const k in NOMES_ANIM) if (NOMES_ANIM[k].test(nome)) return k; return padrao; };
const carregaGLB = (loader, url, prog) => new Promise((ok, erro) => loader.load(url, ok, e => { if (prog && e.total) prog(e.loaded / e.total); }, erro));
// remove a plataforma redonda que alguns modelos do Meshy trazem embaixo dos pés
const tiraPlataforma = raiz => raiz.traverse(o => {
  if (!o.isMesh || !o.geometry.index) return;
  const g = o.geometry, p = g.attributes.position, idx = g.index.array; g.computeBoundingBox();
  const bb = g.boundingBox, h = bb.max.y - bb.min.y, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
  let rPerna = 0, rBaixo = 0, topo = -1e9;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) - bb.min.y, r = Math.hypot(p.getX(i) - cx, p.getZ(i) - cz); if (y > .12 * h && y < .3 * h) rPerna = Math.max(rPerna, r); if (y < .08 * h) rBaixo = Math.max(rBaixo, r); }
  if (rBaixo < rPerna * 1.8 || rBaixo < .25 * h) return; // não tem plataforma (botas largas não contam)
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) - bb.min.y, r = Math.hypot(p.getX(i) - cx, p.getZ(i) - cz); if (y < .1 * h && r > rPerna * 1.15) topo = Math.max(topo, p.getY(i)); }
  const novo = []; for (let t = 0; t < idx.length; t += 3) { const m = Math.max(p.getY(idx[t]), p.getY(idx[t + 1]), p.getY(idx[t + 2])); if (m > topo + .002 * h) novo.push(idx[t], idx[t + 1], idx[t + 2]); }
  g.setIndex(novo); g.computeBoundingBox(); g.computeBoundingSphere();
  // a caixa precisa ignorar os vértices da plataforma que sobraram sem uso
  let mny = 1e9; for (let t = 0; t < novo.length; t++) mny = Math.min(mny, p.getY(novo[t])); g.boundingBox.min.y = mny; g.userData.minY = mny;
});
const prepara = (gltf, altura) => {
  const raiz = gltf.scene; tiraPlataforma(raiz); raiz.updateMatrixWorld(true);
  const caixaDe = obj => { const b = new T3.Box3(); obj.traverse(o => { if (!o.isMesh) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox.clone(); if (g.userData.minY !== undefined) bb.min.y = g.userData.minY; bb.applyMatrix4(o.matrixWorld); b.union(bb); }); return b; };
  const caixa = caixaDe(raiz), tam = new T3.Vector3(); caixa.getSize(tam);
  const esc = altura / Math.max(.001, tam.y); raiz.scale.multiplyScalar(esc);
  raiz.updateMatrixWorld(true); const c2 = caixaDe(raiz), centro = new T3.Vector3(); c2.getCenter(centro);
  raiz.position.x -= centro.x; raiz.position.z -= centro.z; raiz.position.y -= c2.min.y;
  raiz.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; [].concat(o.material).forEach(m => { m.userData.lin = 1; if (m.map) m.map.anisotropy = 4; }); } });
  const g = new T3.Group(); g.add(raiz); g.userData.lin = 1; return g;
};
const achaBase = async def => { for (const b of [def.arq, def.arq.replace('modelos/', '')]) if (await existe(b + '.glb')) return b; return null; };
const carregaModelo = async (loader, def) => {
  const base = await achaBase(def);
  if (!base) return null;
  const gltf = await carregaGLB(loader, base + '.glb', def.prog);
  const g = prepara(gltf, def.altura);
  const mixer = new T3.AnimationMixer(g.children[0]); const acoes = {};
  gltf.animations.forEach((clip, i) => { const k = classifica(clip.name, i === 0 ? 'parado' : 'andar'); if (!acoes[k]) acoes[k] = mixer.clipAction(clip); });
  // animações em arquivos separados (opcional): nome_parado.glb, nome_andar.glb, nome_correr.glb, nome_pulo.glb
  for (const k of ['parado', 'andar', 'correr', 'pulo']) {
    if (acoes[k] || !(await existe(`${base}_${k}.glb`))) continue;
    try { const ex = await carregaGLB(loader, `${base}_${k}.glb`); if (ex.animations[0]) acoes[k] = mixer.clipAction(ex.animations[0]); } catch (e) {}
  }
  Object.values(acoes).forEach(a => { a.play(); a.setEffectiveWeight(0); });
  if (acoes.parado) acoes.parado.setEffectiveWeight(1);
  return { g, mixer, acoes };
};
const GLB = {};
// carrega os modelos realistas ANTES de começar (com barra de progresso); se algo falhar, mostra o motivo
const carregaModelos = async () => {
  const chaves = Object.keys(MODELOS); const prog = {}; const falhas = [];
  const tem = await Promise.all(chaves.map(k => achaBase(MODELOS[k])));
  const usar = chaves.filter((k, i) => tem[i]);
  if (!usar.length) return falhas;
  const mostra = () => { const p = usar.reduce((a, k) => a + (prog[k] || 0), 0) / usar.length; ui.tCardC.innerHTML = `<div class="cap">CAPÍTULO 1 · TERRA</div><h2>Carregando JohnJohn e K7…</h2><div style="height:12px;border-radius:6px;background:#1a1838;overflow:hidden;margin:16px 0"><i style="display:block;height:100%;width:${Math.round(p * 100)}%;background:#62d8ff"></i></div><p style="color:#bbb">${Math.round(p * 100)}% · os personagens realistas são arquivos grandes; na primeira vez pode levar até 1 minuto.</p>`; };
  ui.tCard.style.display = 'grid'; mostra();
  try { await carregaScript(GLTF_URL); } catch (e) { falhas.push('não consegui baixar o leitor de modelos 3D (internet)'); return falhas; }
  const loader = new T3.GLTFLoader();
  await Promise.all(usar.map(async k => {
    MODELOS[k].prog = f => { prog[k] = f; mostra(); };
    try { const m = await carregaModelo(loader, MODELOS[k]); prog[k] = 1; mostra(); if (m && ativo) { GLB[k] = m; encaixaModelo(k); } }
    catch (e) { falhas.push(k + ': ' + (e && e.message ? e.message : e)); }
  }));
  return falhas;
};
const encaixaModelo = k => {
  const u = jj.userData, m = GLB[k];
  if (k === 'jjA' || k === 'jjB') { jj.add(m.g); m.g.visible = (k === 'jjA') === (J.forma === 'A'); trocaVisual(); }
  if (k === 'k7P') { u.k7.visible = false; m.g.scale.multiplyScalar(1); m.g.position.set(.05, .95, -.24); m.g.rotation.y = Math.PI * .85; u.A.add(m.g); trocaVisual(); }
};
// mostra o modelo realista da forma atual (se existir) e esconde o boneco por código
const trocaVisual = () => {
  if (!jj) return; const u = jj.userData; const real = GLB[J.forma === 'A' ? 'jjA' : 'jjB'];
  if (GLB.jjA) GLB.jjA.g.visible = J.forma === 'A';
  if (GLB.jjB) GLB.jjB.g.visible = J.forma === 'B';
  const k7 = GLB.k7P ? GLB.k7P.g : u.k7;
  if (real && J.forma === 'A') { // modelo realista: só o K7 de pelúcia continua aparecendo, na mochila
    u.corpo.visible = true; u.cab.visible = false; u.A.children.forEach(c => c.visible = c === k7);
    if (!GLB.k7P) k7.scale.setScalar(.4); k7.position.set(.03, .9, -.27); k7.rotation.set(-.1, Math.PI * .9, 0);
  } else if (real) { u.corpo.visible = false; }
  else { u.corpo.visible = true; u.cab.visible = true; u.A.children.forEach(c => c.visible = c !== u.k7 || !GLB.k7P); k7.position.set(GLB.k7P ? .05 : .06, GLB.k7P ? .95 : .93, GLB.k7P ? -.24 : -.2); k7.rotation.set(0, Math.PI * .85, 0); if (!GLB.k7P) k7.scale.setScalar(.62); }
};
const animaModelos = dt => {
  const real = GLB[J.forma === 'A' ? 'jjA' : 'jjB'];
  Object.values(GLB).forEach(m => m.mixer.update(dt));
  if (!real) return;
  if (!Object.keys(real.acoes).length) { // modelo sem esqueleto: balanço suave ao andar (até chegar a versão com animações)
    const amp = clamp(J.vel / 8.2, 0, 1), m = real.g.children[0];
    m.position.y = (real.y0 === undefined ? (real.y0 = m.position.y) : real.y0) + (J.chao ? Math.abs(Math.sin(J.anda)) * .05 * amp : .04);
    m.rotation.z = Math.sin(J.anda) * .05 * amp; m.rotation.x = amp * .12 + (J.chao ? 0 : -.08);
    return;
  }
  const a = real.acoes, v = J.vel, alvo = { parado: v < .4 ? 1 : 0, andar: v >= .4 && v < 6 ? 1 : 0, correr: v >= 6 ? 1 : 0, pulo: !J.chao ? 1 : 0 };
  if (!a.correr) { alvo.andar += alvo.correr; alvo.correr = 0; }
  if (!a.pulo) alvo.pulo = 0; else if (alvo.pulo) { alvo.parado = alvo.andar = alvo.correr = 0; }
  if (!a.andar) alvo.parado = 1;
  for (const k in a) a[k].setEffectiveWeight(lerp(a[k].getEffectiveWeight(), alvo[k] || 0, clamp(dt * 8, 0, 1)));
  if (a.andar) a.andar.setEffectiveTimeScale(clamp(v / 4.3, .6, 1.6));
  if (a.correr) a.correr.setEffectiveTimeScale(clamp(v / 8.2, .7, 1.4));
};
// ================= OBJETOS DO CAPÍTULO =================
const placa = (x, z, rot, t1, t2) => {
  const g = new T3.Group(); const m = new T3.MeshStandardMaterial({ map: texPlaca(t1, t2), roughness: .8 });
  malha(new T3.CylinderGeometry(.06, .07, 1.6, 6), mat(0x5a3d26), 0, .8, 0, g);
  malha(new T3.BoxGeometry(1.3, .65, .06), [mat(0x6b4a2e), mat(0x6b4a2e), mat(0x6b4a2e), mat(0x6b4a2e), m, mat(0x6b4a2e)], 0, 1.45, 0, g);
  g.position.set(x, hgt(x, z), z); g.rotation.y = rot; scene.add(g); return g;
};
const farol = (cor = 0x62d8ff) => { // feixe de luz que marca o objetivo
  const g = new T3.Group();
  const m = new T3.MeshBasicMaterial({ color: cor, transparent: true, opacity: .22, depthWrite: false, blending: T3.AdditiveBlending });
  const f = new T3.Mesh(new T3.CylinderGeometry(.35, .6, 26, 16, 1, true), m); f.position.y = 13; g.add(f);
  const anel = new T3.Mesh(new T3.RingGeometry(.7, .9, 40), new T3.MeshBasicMaterial({ color: cor, transparent: true, opacity: .7, side: T3.DoubleSide, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.position.y = .06; g.add(anel);
  g.visible = false; scene.add(g); g.userData = { anel, f }; return g;
};
const montarObjetos = () => {
  placa(6, 12.5, -Math.PI * .2, 'Trilha da Clareira', 'W A S D para andar');
  placa(28, 27, -Math.PI * .25, 'Subida do Riacho', 'Shift para correr');
  placa(33, 33.5, -Math.PI * .25, 'Cuidado: tronco', 'Espaço para pular');
  // tronco caído atravessado na trilha
  const tr = malha(new T3.CylinderGeometry(.38, .42, 7, 12), new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .9 }), 36, hgt(36, 38.5) + .3, 38.5); tr.rotation.z = Math.PI / 2; tr.rotation.y = -Math.PI * .28;
  objs.tronco = { x: 36, z: 38.5, rot: -Math.PI * .28, comp: 7, alt: .72 };
  // mesa de piquenique com cesta vazia
  const mesa = new T3.Group(); const mm = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .85 });
  malha(new T3.BoxGeometry(2.2, .08, 1), mm, 0, .78, 0, mesa); [-1, 1].forEach(s => { malha(new T3.BoxGeometry(2.2, .06, .3), mm, 0, .45, s * .7, mesa); [-1, 1].forEach(t => malha(new T3.BoxGeometry(.08, .78, .08), mm, t * .9, .39, s * .35, mesa)); });
  const cesta = new T3.Group(); malha(new T3.CylinderGeometry(.28, .22, .25, 14, 1, true), mat(0xb98a4a, { side: T3.DoubleSide }), 0, .12, 0, cesta); malha(new T3.TorusGeometry(.26, .02, 6, 20, Math.PI), mat(0x8a6234), 0, .25, 0, cesta);
  cesta.position.set(.4, .82, 0); mesa.add(cesta);
  for (let i = 0; i < 8; i++) malha(new T3.SphereGeometry(.03, 6, 4), mat(0xffb347), -.3 + rnd() * .5, .83, -.2 + rnd() * .4, mesa);
  mesa.position.set(-6, hgt(-6, -10), -10); mesa.rotation.y = .3; scene.add(mesa); colisores.push({ x: -6, z: -10, r: 1.1 });
  objs.mesa = { x: -6, z: -10, g: mesa, cesta };
  // pegadas brilhantes (3 dedos) até a borda da floresta
  objs.pegadas = [[-10, -5], [-15, 1], [-20, 7], [-25, 13], [-30, 19], [-34, 25]].map(([x, z], i) => {
    const p = new T3.Group(); [-.12, 0, .12].forEach((dx, k) => { const d = new T3.Mesh(new T3.CircleGeometry(.07 + (k === 1 ? .02 : 0), 10), new T3.MeshBasicMaterial({ color: 0x9cff6a, transparent: true, opacity: 0 })); d.rotation.x = -Math.PI / 2; d.position.set(dx, 0, -.12 - (k === 1 ? .05 : 0)); p.add(d); });
    const s = new T3.Mesh(new T3.CircleGeometry(.14, 12), new T3.MeshBasicMaterial({ color: 0x9cff6a, transparent: true, opacity: 0 })); s.rotation.x = -Math.PI / 2; p.add(s);
    p.position.set(x + (i % 2 ? .3 : -.3), hgt(x, z) + .05, z); p.rotation.y = Math.atan2(-5, 6) + Math.PI; scene.add(p); return { x, z, g: p, vista: false };
  });
  // fragmentos misteriosos (reagem ao relógio de pulso)
  objs.frag = [[-28, 34], [-48, 22], [-36, 50]].map(([x, z]) => {
    const g = new T3.Group(); const cr = malha(new T3.OctahedronGeometry(.22, 0), brilho(0x62d8ff, .6), 0, .5, 0, g); cr.scale.y = 1.6;
    const l = new T3.PointLight(0x62d8ff, .0, 4); l.position.y = .6; g.add(l);
    g.position.set(x, hgt(x, z), z); scene.add(g); return { x, z, g, cr, l, pego: false };
  });
  // Pip, o alienígena curioso, perto do lago comendo cereal
  const pip = alienPip(); pip.position.set(-46, hgt(-46, 46), 46); pip.rotation.y = 2.4; scene.add(pip);
  objs.pip = { x: -46, z: 46, g: pip, conheceu: false }; colisores.push({ x: -46, z: 46, r: .5 });
  // pedra antiga com o símbolo da ampulheta (ligação com o monólito de Oryn)
  const pedra = new T3.Group(); const pm = new T3.MeshStandardMaterial({ map: texRuna(), roughness: .9, emissive: 0x62d8ff, emissiveMap: null, emissiveIntensity: 0 });
  const pg = new T3.CylinderGeometry(.75, .95, 3.4, 6); const pedraM = malha(pg, pm, 0, 1.7, 0, pedra);
  for (let i = 0; i < 6; i++) malha(new T3.DodecahedronGeometry(.4 + rnd() * .3), mat(0x6a6e66, { flatShading: true }), Math.cos(i) * 1.6, .2, Math.sin(i) * 1.6, pedra);
  const anelP = new T3.Mesh(new T3.TorusGeometry(1.3, .04, 8, 48), brilho(0x62d8ff, 1.2)); anelP.rotation.x = Math.PI / 2; anelP.position.y = 2.2; anelP.visible = false; pedra.add(anelP);
  const luzP = new T3.PointLight(0x62d8ff, 0, 12); luzP.position.y = 2.4; pedra.add(luzP);
  pedra.position.set(PEDRA.x, hgt(PEDRA.x, PEDRA.z), PEDRA.z); scene.add(pedra); colisores.push({ x: PEDRA.x, z: PEDRA.z, r: 1.1 });
  objs.pedra = { x: PEDRA.x, z: PEDRA.z, g: pedra, m: pedraM, anel: anelP, luz: luzP };
  objs.farol = farol();
};

// ================= MISSÕES DO CAPÍTULO 1 =================
// cada missão: texto, alvo (para o farol), e passos
const MISSOES = [
  { id: 'mover', nome: 'Aprender a se mover', passos: [
    { txt: 'Ande até a placa da trilha (<b>W A S D</b>)', alvo: [6, 12.5], raio: 2.6 },
    { txt: 'Siga a trilha correndo (<b>segure Shift</b>)', alvo: [28, 27], raio: 3 },
    { txt: 'Pule o tronco caído (<b>Espaço</b>)', alvo: [40, 43], raio: 3 },
    { txt: 'Volte para a mesa de piquenique perto das cabanas', alvo: [-6, -10], raio: 2.6, usar: true, rotulo: 'Olhar a mesa de piquenique' } ] },
  { id: 'cesta', nome: 'A cesta sumida', passos: [
    { txt: 'Siga as pegadas brilhantes na direção da floresta', alvo: [-34, 25], raio: 3 } ] },
  { id: 'pulso', nome: 'O relógio de pulso reage', passos: [
    { txt: 'Encontre os 3 fragmentos que fazem o relógio de pulso apitar', alvo: null } ] },
  { id: 'pip', nome: 'Um visitante curioso', passos: [
    { txt: 'Alguém está comendo cereal perto do lago. Vá ver quem é', alvo: [-46, 46], raio: 2.4, usar: true, rotulo: 'Falar com o visitante' } ] },
  { id: 'pedra', nome: 'A pedra que brilha', passos: [
    { txt: 'Suba o morro até a pedra antiga que brilha', alvo: [PEDRA.x, PEDRA.z], raio: 4.2, usar: true, rotulo: 'Tocar a pedra antiga' } ] },
  { id: 'poder', nome: 'O primeiro poder', passos: [
    { txt: 'Estabilize as 3 faíscas de energia com o <b>Pulso de Energia</b> (clique ou <b>F</b>)', alvo: null } ] },
];
const passoAtual = () => (MISSOES[S.m] || {}).passos ? MISSOES[S.m].passos[S.passo] : null;
const atualizaObjetivo = () => {
  if (S.feito) { objetivo('Capítulo 1 concluído · explore à vontade' + (S.poderes.includes('oculos') ? ' · <b>X</b> tira/põe os óculos' : '')); objs.farol.visible = false; return; }
  const p = passoAtual(); if (!p) return;
  let t = p.txt;
  if (MISSOES[S.m].id === 'pulso') t += ` (${S.frag.length}/3)`;
  if (MISSOES[S.m].id === 'poder') t += ` (${S.faiscas}/3)`;
  objetivo(t);
  if (p.alvo) { objs.farol.visible = true; objs.farol.position.set(p.alvo[0], hgt(p.alvo[0], p.alvo[1]), p.alvo[1]); } else objs.farol.visible = false;
};
const avanca = () => {
  const M = MISSOES[S.m]; S.passo++;
  if (S.passo >= M.passos.length) { S.m++; S.passo = 0; som('ok'); iniciaMissao(); }
  atualizaObjetivo(); salvar(true);
};
const iniciaMissao = () => {
  const M = MISSOES[S.m]; if (!M) return;
  if (M.id === 'cesta') { objs.pegadas.forEach(p => p.vista = true); }
  if (M.id === 'pulso') { ui.tPing.style.display = 'block'; aviso('O relógio de pulso do JohnJohn começou a apitar sozinho. Quanto mais perto de algo estranho, mais rápido ele apita.', 5); }
  if (M.id === 'pip') ui.tPing.style.display = 'none';
  if (M.id === 'poder') criaFaiscas();
};

const criaFaiscas = () => {
  faiscas.forEach(f => scene.remove(f.g)); faiscas = [];
  for (let i = S.faiscas; i < 3; i++) { // (cores linearizadas abaixo)
    const g = new T3.Group(); const n = malha(new T3.SphereGeometry(.28, 16, 12), new T3.MeshBasicMaterial({ color: 0xfff1a8 }), 0, 0, 0, g);
    const h = new T3.Mesh(new T3.SphereGeometry(.6, 16, 12), new T3.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .25, depthWrite: false, blending: T3.AdditiveBlending })); g.add(h);
    const l = new T3.PointLight(0xffb347, 1.4, 7); g.add(l);
    const a = i * 2.1; const x = PEDRA.x + Math.cos(a) * 8, z = PEDRA.z + Math.sin(a) * 8;
    g.position.set(x, hgt(x, z) + 2, z); scene.add(g);
    linearizar(g); faiscas.push({ g, h, base: { x, z }, fase: rnd() * 6, vida: 1 });
  }
};

// ================= TRANSFORMAÇÃO (cinemática) =================
let trans = null;
const transformar = (paraB, cinematica) => {
  if (trans) return; const u = jj.userData;
  trans = { t: 0, dur: cinematica ? 4.6 : 1.4, paraB, cine: cinematica, trocou: false };
  if (cinematica) J.face = Math.atan2(J.x - PEDRA.x, J.z - PEDRA.z) + .5;
  J.bloq = true; som('trans'); if (cinematica) { cinema(true); camS.cine = { a0: camS.yaw }; }
  u.oculos.visible = true;
};
const passoTrans = dt => {
  if (!trans) return; const u = jj.userData; trans.t += dt; const t = trans.t, D = trans.dur, k = t / D;
  const mao = u[J.forma === 'A' ? 'bA' : 'bB'][1];
  // mão até os óculos
  const sobe = clamp(t / (D * .25), 0, 1), desce = clamp((t - D * .55) / (D * .25), 0, 1);
  mao.rotation.x = -2.4 * ease(sobe) * (1 - ease(desce)); mao.rotation.z = .12 + .5 * ease(sobe) * (1 - ease(desce));
  // óculos saem (ou voltam) com a mão
  if (trans.paraB) { const s = clamp((t - D * .28) / (D * .25), 0, 1); u.oculos.position.set(.1 * s, .25 * s, .1 * s); u.oculos.scale.setScalar(1 - s * .9); u.oculos.visible = s < 1; }
  else { const s = 1 - clamp((t - D * .2) / (D * .4), 0, 1); u.oculos.position.set(.1 * s, .25 * s, .1 * s); u.oculos.scale.setScalar(1 - s * .9); u.oculos.visible = true; }
  // energia: anéis, luz, rotação
  const pico = Math.sin(clamp(k, 0, 1) * Math.PI);
  u.luz.intensity = 4 * pico; u.aura.material.opacity = .8 * pico; u.aura.scale.setScalar(1 + k * 3);
  if (trans.cine) { const r = ease(clamp((t - D * .3) / (D * .45), 0, 1)) * Math.PI * 2; u.corpo.rotation.y = r; if (GLB.jjA) GLB.jjA.g.rotation.y = r; if (GLB.jjB) GLB.jjB.g.rotation.y = r; }
  if (trans.cine && rnd() < .7) faisca(jj.position.x + (rnd() - .5) * 1.6, jj.position.y + rnd() * 1.8, jj.position.z + (rnd() - .5) * 1.6, 0x62d8ff, .9);
  if (!trans.trocou && t > D * .52) {
    trans.trocou = true; J.forma = trans.paraB ? 'B' : 'A'; u.A.visible = J.forma === 'A'; u.B.visible = J.forma === 'B'; trocaVisual();
    ui.tFlash.style.transition = 'none'; ui.tFlash.style.opacity = trans.cine ? .85 : .45; requestAnimationFrame(() => { ui.tFlash.style.transition = 'opacity .7s'; ui.tFlash.style.opacity = 0; });
    if (trans.paraB) u.oculos.visible = false;
  }
  if (t >= D) {
    u.corpo.rotation.y = 0; if (GLB.jjA) GLB.jjA.g.rotation.y = 0; if (GLB.jjB) GLB.jjB.g.rotation.y = 0; u.oculos.position.set(0, 0, 0); u.oculos.scale.setScalar(1); u.oculos.visible = J.forma === 'A';
    u.aura.material.opacity = J.forma === 'B' ? .25 : 0; u.aura.scale.setScalar(1); u.luz.intensity = J.forma === 'B' ? .6 : 0;
    const era = trans; trans = null; J.bloq = false; if (era.cine) { cinema(false); camS.cine = null; aposTransformacao(); }
    S.forma = J.forma; salvar(true);
  }
};
const aposTransformacao = () => {
  if (!S.poderes.includes('pulso')) S.poderes.push('pulso');
  ui.tBar.style.display = 'block';
  titulo('NOVA HABILIDADE', 'Pulso de Energia', 3.2);
  setTimeout(() => dialogo([
    ['JohnJohn', 'Uau… eu tirei os óculos e… isso tudo saiu de mim?!'],
    ['JohnJohn', 'K7, você viu isso? …K7? Cadê você?'],
    ['JohnJohn', 'Ah, ficou na mochila de antes. Calma, parceiro, eu volto. Primeiro: essas faíscas estão descontroladas.'],
  ], () => { S.m = MISSOES.findIndex(x => x.id === 'poder'); S.passo = 0; iniciaMissao(); atualizaObjetivo(); salvar(true); }), 600);
};

// ================= PODER: PULSO DE ENERGIA =================
const pulso = () => {
  if (J.bloq || J.forma !== 'B' || !S.poderes.includes('pulso')) return;
  if (J.energia < 18) { aviso('Energia baixa. Espere um pouco para recarregar.', 1.5); return; }
  J.energia -= 18; som('tiro');
  // mira automática: faísca mais próxima à frente
  let alvo = null, melhor = 1e9; const fx = Math.sin(J.face), fz = Math.cos(J.face);
  faiscas.forEach(f => { const dx = f.g.position.x - J.x, dz = f.g.position.z - J.z, d = Math.hypot(dx, dz); if (d < 26 && (dx * fx + dz * fz) / d > .2 && d < melhor) { melhor = d; alvo = f; } });
  const g = new T3.Group(); malha(new T3.SphereGeometry(.16, 12, 10), new T3.MeshBasicMaterial({ color: 0xbff4ff }), 0, 0, 0, g);
  g.add(new T3.Mesh(new T3.SphereGeometry(.35, 12, 10), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false })));
  const l = new T3.PointLight(0x62d8ff, 1.6, 6); g.add(l);
  g.position.set(J.x + fx * .6, J.y + 1.05, J.z + fz * .6); scene.add(g);
  linearizar(g); tiros.push({ g, vx: fx * 24, vy: 0, vz: fz * 24, vida: 1.3, alvo });
  const b = jj.userData.bB[1]; b.rotation.x = -1.6; setTimeout(() => b.rotation.x = 0, 180);
};
const faisca = (x, y, z, cor, vida = .8) => {
  const m = new T3.Mesh(new T3.SphereGeometry(.05, 6, 4), new T3.MeshBasicMaterial({ color: new T3.Color(cor).convertSRGBToLinear(), transparent: true, blending: T3.AdditiveBlending, depthWrite: false }));
  m.position.set(x, y, z); scene.add(m); particulas.push({ m, vx: (rnd() - .5) * 2, vy: rnd() * 2, vz: (rnd() - .5) * 2, vida, max: vida });
};
const explosao = (p, cor, n = 26) => { for (let i = 0; i < n; i++) faisca(p.x, p.y, p.z, cor, .6 + rnd() * .6); };

// ================= INTERAÇÃO =================
let perto = null;
const procuraInteracao = () => {
  perto = null;
  const p = passoAtual();
  if (!S.feito && p && p.usar && p.alvo && Math.hypot(J.x - p.alvo[0], J.z - p.alvo[1]) < p.raio) perto = { rotulo: p.rotulo, acao: usarPasso };
  if (!perto && S.m > MISSOES.findIndex(x => x.id === 'pip') && Math.hypot(J.x - objs.pip.x, J.z - objs.pip.z) < 2.4) perto = { rotulo: 'Falar com o Pip', acao: () => dialogo([['Pip', ['Crunch! Ainda tem um pouco de Flocos Estelares. Quer?', 'Na minha terra, ninguém sabe fazer flocos assim. Vocês são gênios!', 'A pedra do morro cantou de novo à noite. Você ouviu?'][Math.floor(rnd() * 3)]]]) };
  if (perto) { ui.tInt.innerHTML = `<kbd>E</kbd>${perto.rotulo}`; ui.tInt.style.display = 'block'; } else ui.tInt.style.display = 'none';
};
const usarPasso = () => {
  const M = MISSOES[S.m];
  if (M.id === 'mover') {
    objs.mesa.cesta.rotation.z = .5;
    dialogo([
      ['JohnJohn', 'Ué… a cesta do piquenique está vazia. Tinha uma caixa inteira de Flocos Estelares aqui!'],
      ['JohnJohn', 'Só sobraram migalhas. E olha essas marcas no chão… brilham.'],
      ['JohnJohn', 'Pegadas de três dedos? Isso não é de bicho nenhum que eu conheço. Vamos seguir, K7.'],
    ], avanca);
  } else if (M.id === 'pip') {
    objs.pip.conheceu = true;
    dialogo([
      ['???', 'Iiik! Não me machuque! Eu só… estava com fome. Crunch.'],
      ['JohnJohn', 'Calma, calma! Eu não vou te machucar. Quem é você?'],
      ['Pip', 'Sou Pip, explorador de… bem, de longe. Muito longe. Esses flocos dourados são a melhor coisa do universo!'],
      ['Pip', 'Desculpe pela cesta. Pode levar o que sobrou de volta.'],
      ['JohnJohn', 'Pode ficar. Mas… meu relógio ficou maluco perto de umas pedras azuis. Você sabe o que é isso?'],
      ['Pip', 'Fragmentos! Eles vêm da pedra antiga no alto do morro. Ela brilha quando alguém especial chega perto.'],
      ['Pip', 'E você, humano de óculos brancos… brilha um pouquinho também. Vá até lá. Eu fico aqui com os flocos.'],
    ], avanca);
  } else if (M.id === 'pedra') {
    J.bloq = true;
    const o = objs.pedra; o.anel.visible = true;
    const ini = performance.now(); som('ok');
    const sobe = () => { const k = clamp((performance.now() - ini) / 1600, 0, 1); o.luz.intensity = 3 * k; o.m.material.emissiveIntensity = .5 * k; o.anel.scale.setScalar(1 + k * .4); if (k < 1) requestAnimationFrame(sobe); };
    sobe();
    dialogo([
      ['JohnJohn', 'O símbolo… é uma ampulheta com um anel em volta. A mesma coisa que pisca no meu relógio.'],
      ['JohnJohn', 'Os fragmentos estão puxando para a pedra. E os meus óculos… estão esquentando.'],
      ['JohnJohn', 'Será que eu devo… tirar os óculos?'],
    ], () => { if (!S.poderes.includes('oculos')) S.poderes.push('oculos'); transformar(true, true); });
  }
};

// ================= CONTROLES =================
const toque = { x: 0, z: 0, ativo: false, id: null, corre: false };
let arrasta = null;
const tecla = (e, down) => {
  if (!ativo) return;
  const k = e.key.toLowerCase(); keys[k] = down;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  e.stopImmediatePropagation();
  if (!down || e.repeat) return;
  if (k === 'escape') { if (ui.tCard.style.display === 'grid' && !S.feito) return; abreMenu(); return; }
  if (ui.tDlg.style.display === 'block') { if (k === 'e' || k === ' ' || k === 'enter') proxFala(); return; }
  if (introOn) { pulaIntro(); return; }
  if (k === 'e' && perto && !J.bloq) perto.acao();
  if (k === ' ' && J.chao && !J.bloq) { J.vy = 8.4; J.chao = false; som('pulo'); }
  if (k === 'f') pulso();
  if (k === 'x') alternaOculos();
  if (k === 'h') wrap.classList.toggle('limpo');
};
const alternaOculos = () => {
  if (J.bloq || trans) return;
  if (!S.feito) { if (S.poderes.includes('oculos')) aviso('Agora não: as faíscas ainda estão soltas.', 2); return; }
  transformar(J.forma === 'A', false);
};
const onKd = e => tecla(e, true), onKu = e => tecla(e, false);
const onMd = e => { if (!ativo || e.target !== renderer.domElement) return; if (ui.tDlg.style.display === 'block') { proxFala(); return; } if (introOn) { pulaIntro(); return; } if (e.button === 0 && J.forma === 'B' && !J.bloq) pulso(); arrasta = { x: e.clientX, y: e.clientY, b: e.button }; };
const onMm = e => { if (!arrasta || toque.ativo) return; camS.yaw -= (e.clientX - arrasta.x) * .006; camS.pitch = clamp(camS.pitch + (e.clientY - arrasta.y) * .004, -.1, 1.15); arrasta.x = e.clientX; arrasta.y = e.clientY; };
const onMu = () => { arrasta = null; };
const onWheel = e => { if (!ativo) return; camS.dist = clamp(camS.dist + e.deltaY * .004, 3.2, 11); };
const montarToque = () => {
  const st = $('tStick'), bola = $('tStickI');
  const mov = t => { const r = st.getBoundingClientRect(); let dx = t.clientX - r.left - r.width / 2, dy = t.clientY - r.top - r.height / 2; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } bola.style.transform = `translate(${dx}px,${dy}px)`; toque.x = dx / m; toque.z = dy / m; };
  st.addEventListener('touchstart', e => { e.preventDefault(); toque.ativo = true; toque.id = e.changedTouches[0].identifier; mov(e.changedTouches[0]); }, { passive: false });
  st.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === toque.id) mov(t); }, { passive: false });
  const fim = e => { for (const t of e.changedTouches) if (t.identifier === toque.id) { toque.ativo = false; toque.x = toque.z = 0; bola.style.transform = ''; } };
  st.addEventListener('touchend', fim); st.addEventListener('touchcancel', fim);
  let olhar = null;
  renderer.domElement.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (ui.tDlg.style.display === 'block') { proxFala(); return; } if (introOn) { pulaIntro(); return; } olhar = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
  renderer.domElement.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (olhar && t.identifier === olhar.id) { camS.yaw -= (t.clientX - olhar.x) * .008; camS.pitch = clamp(camS.pitch + (t.clientY - olhar.y) * .005, -.1, 1.15); olhar.x = t.clientX; olhar.y = t.clientY; } }, { passive: true });
  renderer.domElement.addEventListener('touchend', () => { olhar = null; });
  const bt = (id, f) => $(id).addEventListener('touchstart', e => { e.preventDefault(); f(); }, { passive: false });
  bt('tbPulo', () => { if (J.chao && !J.bloq) { J.vy = 8.4; J.chao = false; som('pulo'); } });
  bt('tbE', () => { if (ui.tDlg.style.display === 'block') proxFala(); else if (perto && !J.bloq) perto.acao(); });
  bt('tbCorre', () => { toque.corre = !toque.corre; $('tbCorre').style.background = toque.corre ? 'rgba(98,216,255,.5)' : ''; });
  bt('tbPoder', pulso); bt('tbTrans', alternaOculos);
};

// ================= MENU =================
const abreMenu = () => {
  cartao(`<div class="cap">CAPÍTULO 1 · TERRA</div><h2>Pausa</h2>
    <p style="color:#bbb">O jogo salva sozinho em cada missão. Você também pode salvar agora.</p>
    <button class="t-btn" id="tmC">Continuar</button>
    <button class="t-btn g" id="tmS">Salvar checkpoint</button>
    <button class="t-btn g" id="tmR">Recomeçar o capítulo</button>
    <button class="t-btn g" id="tmM">Voltar ao menu principal</button>
    <p style="color:#9d97c7;font-size:13px;margin-top:12px">W A S D andar · Shift correr · Espaço pular · E usar · arrastar o mouse gira a câmera · roda do mouse aproxima${S.poderes.includes('pulso') ? ' · clique ou F: Pulso de Energia' : ''}${S.feito ? ' · X óculos' : ''} · H tela limpa</p>`);
  $('tmC').onclick = fechaCartao;
  $('tmS').onclick = () => { salvar(false); fechaCartao(); };
  let arm = false; $('tmR').onclick = () => { if (!arm) { arm = true; $('tmR').textContent = 'Tem certeza? Clique de novo'; return; } localStorage.removeItem(SAVE); sair(); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); };
  $('tmM').onclick = () => { salvar(true); sair(); };
};

// ================= INTRODUÇÃO =================
let introOn = false, introT = 0;
const intro = () => {
  introOn = true; introT = 0; cinema(true); J.bloq = true;
  titulo('CAPÍTULO 1', 'O Despertar na Terra', 4.2);
};
const pulaIntro = () => {
  if (!introOn) return; introOn = false; cinema(false); camS.cine = null; J.bloq = false;
  dialogo([
    ['JohnJohn', 'Que manhã bonita! Bora explorar a trilha, K7?'],
    ['JohnJohn', '…Ele não responde, claro. É uma pelúcia. Mas é a melhor pelúcia do mundo.'],
  ], () => { atualizaObjetivo(); });
};

// ================= SIMULAÇÃO =================
const colide = (nx, nz) => {
  for (const c of colisores) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), m = c.r + .3; if (d < m && d > 1e-4) { nx = c.x + dx / d * m; nz = c.z + dz / d * m; } }
  for (const b of caixas) { const cs = Math.cos(-b.rot), sn = Math.sin(-b.rot); let lx = (nx - b.x) * cs - (nz - b.z) * sn, lz = (nx - b.x) * sn + (nz - b.z) * cs; const hw = b.w / 2 + .3, hd = b.d / 2 + .3;
    if (Math.abs(lx) < hw && Math.abs(lz) < hd) { if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx) * hw; else lz = Math.sign(lz) * hd; const c2 = Math.cos(b.rot), s2 = Math.sin(b.rot); nx = b.x + lx * c2 - lz * s2; nz = b.z + lx * s2 + lz * c2; } }
  // tronco: só passa pulando
  const t = objs.tronco; if (t) { const cs = Math.cos(-t.rot), sn = Math.sin(-t.rot); const lx = (nx - t.x) * cs - (nz - t.z) * sn, lz = (nx - t.x) * sn + (nz - t.z) * cs;
    if (Math.abs(lx) < t.comp / 2 && Math.abs(lz) < .7 && J.y < hgt(nx, nz) + t.alt) { const lzN = Math.sign(lz || 1) * .7; const c2 = Math.cos(t.rot), s2 = Math.sin(t.rot); nx = t.x + lx * c2 - lzN * s2; nz = t.z + lx * s2 + lzN * c2; } }
  // lago fundo e borda do mundo
  const dl = Math.hypot(nx - LAGO.x, nz - LAGO.z); if (dl < LAGO.r - 2) { nx = LAGO.x + (nx - LAGO.x) / dl * (LAGO.r - 2); nz = LAGO.z + (nz - LAGO.z) / dl * (LAGO.r - 2); }
  const db = Math.hypot(nx, nz); if (db > 148) { nx *= 148 / db; nz *= 148 / db; }
  return [nx, nz];
};
let passoSom = 0, pingT = 0, k7T = 6;
const atualiza = dt => {
  tempo += dt;
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) ui.tMsg.style.opacity = 0; }
  passoTrans(dt);
  // movimento
  let mx = 0, mz = 0;
  if (!J.bloq) { if (keys.w || keys.arrowup) mz -= 1; if (keys.s || keys.arrowdown) mz += 1; if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1; if (toque.ativo) { mx += toque.x; mz += toque.z; } }
  const corre = (keys.shift || toque.corre) && !J.bloq;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const alvoV = mag * (corre ? 8.2 : 4.3) * (J.forma === 'B' ? 1.12 : 1);
  J.vel = lerp(J.vel, alvoV, clamp(dt * 10, 0, 1));
  if (mag > .05) {
    const ang = Math.atan2(mx, mz) + camS.yaw; // relativo à câmera: ↑/W frente, ↓/S trás, →/D direita, ←/A esquerda
    let df = ang - J.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; J.face += df * clamp(dt * 12, 0, 1);
  }
  if (J.vel > .01) { const [nx, nz] = colide(J.x + Math.sin(J.face) * J.vel * dt, J.z + Math.cos(J.face) * J.vel * dt); J.x = nx; J.z = nz; }
  const ch = hgt(J.x, J.z); J.vy -= 24 * dt; J.y += J.vy * dt; if (J.y <= ch) { if (!J.chao && J.vy < -6) som('passo'); J.y = ch; J.vy = 0; J.chao = true; }
  if (!J.bloq) J.energia = Math.min(100, J.energia + dt * 14);
  ui.tBarI.style.width = J.energia * 2 + 'px';
  // animação de andar
  const u = jj.userData; J.anda += dt * (J.vel * 2.1 + (J.vel > .1 ? 0 : 0));
  const amp = clamp(J.vel / 8.2, 0, 1) * .9, ar = J.chao ? Math.sin(J.anda) * amp : .5;
  const br = u[J.forma === 'A' ? 'bA' : 'bB'], pe = u[J.forma === 'A' ? 'pA' : 'pB'];
  if (!trans) { br[0].rotation.x = -ar * .9; br[1].rotation.x = ar * .9; br.forEach(b => b.userData.ante.rotation.x = -.25 - amp * .5); }
  pe[0].rotation.x = J.chao ? ar : -.6; pe[1].rotation.x = J.chao ? -ar : .3;
  pe.forEach((p, i) => p.userData.canela.rotation.x = J.chao ? Math.max(0, (i ? 1 : -1) * Math.sin(J.anda) * amp * 1.2) : .7);
  u.corpo.position.y = J.chao ? Math.abs(Math.sin(J.anda)) * .05 * amp + Math.sin(tempo * 2) * .006 : 0;
  u.corpo.rotation.x = J.vel / 8.2 * .14;
  u.cab.rotation.y = Math.sin(tempo * .6) * .1 * (1 - amp);
  if (J.vel > 3 && J.chao) { passoSom -= dt * J.vel; if (passoSom < 0) { passoSom = 1.8; som('passo'); } }
  jj.position.set(J.x, J.y, J.z); jj.rotation.y = J.face;
  animaModelos(dt);
  if (J.forma === 'B') { u.aura.rotation.z += dt * 1.5; u.aura.material.opacity = .18 + Math.sin(tempo * 3) * .07; }
  // K7 na mochila: às vezes vira a cabeça sozinho (mistério do Capítulo 2)
  const k7 = u.k7.userData; k7T -= dt;
  if (k7T < 0) { k7T = 9 + rnd() * 10; k7.olha = 1.6; }
  if (k7.olha > 0) { k7.olha -= dt; const giro = Math.sin(clamp(k7.olha / 1.6, 0, 1) * Math.PI); k7.cab.rotation.y = giro * .9; if (GLB.k7P) GLB.k7P.g.rotation.y = Math.PI * .9 + giro * .7; if (!S.k7piscou && k7.olha < .2 && S.m >= 1) { S.k7piscou = true; aviso('…Por um segundo, pareceu que o <b>K7</b> virou a cabeça sozinho.', 4); } }
  // missões por chegada
  const p = passoAtual();
  if (!J.bloq && p && p.alvo && !p.usar && Math.hypot(J.x - p.alvo[0], J.z - p.alvo[1]) < p.raio) {
    if (MISSOES[S.m].id === 'cesta') { dialogo([['JohnJohn', 'As pegadas param aqui… mas meu relógio de pulso começou a apitar. Que estranho.']], avanca); }
    else { som('pega'); avanca(); }
  }
  // pegadas aparecem aos poucos
  objs.pegadas.forEach((pg, i) => { const alvoO = pg.vista ? .85 : 0; pg.g.children.forEach(c => { c.material.opacity = lerp(c.material.opacity, alvoO * (.6 + .4 * Math.sin(tempo * 3 + i)), dt * 2); }); });
  // fragmentos + ping do relógio
  if (MISSOES[S.m] && MISSOES[S.m].id === 'pulso') {
    let md = 1e9; objs.frag.forEach((f, i) => { if (S.frag.includes(i)) return; const d = Math.hypot(J.x - f.x, J.z - f.z); md = Math.min(md, d); f.l.intensity = d < 12 ? 1.2 : 0; f.cr.material.emissiveIntensity = d < 12 ? 1.6 : .4;
      if (d < 1.6) { S.frag.push(i); f.g.visible = false; som('pega'); explosao(f.g.position.clone().setY(f.g.position.y + .5), 0x62d8ff, 18); aviso(`Fragmento ${S.frag.length}/3. Está morno e vibra na mão.`, 2.5);
        if (S.frag.length >= 3) { dialogo([['JohnJohn', 'Três fragmentos… e todos apontam para o lago. Tem alguém lá?']], avanca); } else { atualizaObjetivo(); salvar(true); } } });
    pingT -= dt; const freq = md < 30 ? clamp(md / 30, .12, 1) * 1.6 : 99;
    ui.tPing.innerHTML = md < 30 ? `⌚ Relógio: ${md < 6 ? 'MUITO PERTO!' : md < 15 ? 'perto' : 'longe'}` : '⌚ Relógio: sem sinal';
    if (pingT < 0 && freq < 50) { pingT = freq; som('ping'); }
  }
  objs.frag.forEach((f, i) => { if (!S.frag.includes(i)) { f.cr.rotation.y += dt; f.cr.position.y = .5 + Math.sin(tempo * 2 + i) * .1; } else f.g.visible = false; });
  // Pip comendo cereal
  const pu = objs.pip.g.userData; pu.cab.rotation.x = Math.sin(tempo * 4) * .08; pu.ants.forEach((a, i) => a.rotation.z = (i ? -1 : 1) * (.35 + Math.sin(tempo * 3 + i) * .15)); objs.pip.g.position.y = hgt(objs.pip.x, objs.pip.z) + Math.abs(Math.sin(tempo * 2)) * .04;
  if (Math.hypot(J.x - objs.pip.x, J.z - objs.pip.z) < 8) objs.pip.g.rotation.y = lerp(objs.pip.g.rotation.y, Math.atan2(J.x - objs.pip.x, J.z - objs.pip.z), dt * 3);
  // pedra pulsa quando perto
  const dp = Math.hypot(J.x - PEDRA.x, J.z - PEDRA.z);
  if (!S.poderes.includes('oculos')) objs.pedra.m.material.emissiveIntensity = dp < 25 ? (.08 + Math.sin(tempo * 2) * .05) : 0;
  objs.pedra.anel.rotation.z += dt * .6;
  // faíscas
  faiscas.forEach(f => { f.fase += dt; f.g.position.x = f.base.x + Math.sin(f.fase * .9) * 2.5; f.g.position.z = f.base.z + Math.cos(f.fase * .7) * 2.5; f.g.position.y = hgt(f.g.position.x, f.g.position.z) + 1.8 + Math.sin(f.fase * 2.3) * .5; f.h.scale.setScalar(1 + Math.sin(f.fase * 9) * .2); if (rnd() < .3) faisca(f.g.position.x, f.g.position.y, f.g.position.z, 0xffb347, .5); });
  // tiros
  tiros = tiros.filter(t => { t.vida -= dt;
    if (t.alvo && faiscas.includes(t.alvo)) { const a = t.alvo.g.position, dx = a.x - t.g.position.x, dy = a.y - t.g.position.y, dz = a.z - t.g.position.z, d = Math.hypot(dx, dy, dz); t.vx = lerp(t.vx, dx / d * 24, dt * 6); t.vy = lerp(t.vy, dy / d * 24, dt * 6); t.vz = lerp(t.vz, dz / d * 24, dt * 6); }
    t.g.position.x += t.vx * dt; t.g.position.y += t.vy * dt; t.g.position.z += t.vz * dt;
    if (rnd() < .8) faisca(t.g.position.x, t.g.position.y, t.g.position.z, 0x62d8ff, .3);
    const hit = faiscas.find(f => f.g.position.distanceTo(t.g.position) < .8);
    if (hit) { explosao(hit.g.position, 0xfff1a8, 34); som('bum'); scene.remove(hit.g); faiscas = faiscas.filter(f => f !== hit); S.faiscas++; atualizaObjetivo(); salvar(true); if (S.faiscas >= 3) concluiCapitulo(); }
    if (hit || t.vida <= 0) { scene.remove(t.g); return false; } return true; });
  particulas = particulas.filter(p => { p.vida -= dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.vy -= dt * 1.5; p.m.material.opacity = p.vida / p.max; if (p.vida <= 0) { scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); return false; } return true; });
  // farol
  if (objs.farol.visible) { objs.farol.userData.anel.scale.setScalar(1 + Math.sin(tempo * 3) * .12); objs.farol.userData.f.material.opacity = .14 + Math.sin(tempo * 2) * .06; }
  // botões de toque
  $('tbPoder').hidden = !(J.forma === 'B' && S.poderes.includes('pulso')); $('tbTrans').hidden = !S.feito;
  anim.forEach(f => f(tempo));
  procuraInteracao();
};

const concluiCapitulo = () => {
  S.feito = true; salvar(true); som('ok');
  setTimeout(() => {
    cartao(`<div class="cap">CAPÍTULO 1 CONCLUÍDO · CHECKPOINT SALVO</div><h2>O Despertar na Terra</h2>
    <ul>
      <li><i>🔎</i><b>Descoberto:</b> a pedra antiga reage ao JohnJohn, e o Pip não é o único visitante de outro mundo.</li>
      <li><i>⚡</i><b>Habilidade:</b> Pulso de Energia (clique ou F) e a forma de guerreiro espacial (X tira e põe os óculos).</li>
      <li><i>❓</i><b>Mistério:</b> o símbolo da pedra é igual ao do relógio de pulso. E o K7… virou a cabeça sozinho?</li>
      <li><i>➡</i><b>Próximo:</b> Capítulo 2 — O Segredo de K7 (em produção).</li>
    </ul>
    <button class="t-btn" id="tcC">Continuar explorando</button>
    <button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
    $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); };
    $('tcM').onclick = () => sair();
  }, 1200);
};

// ================= CÂMERA (híbrida) =================
const camAlvo = new T3.Vector3(), camPos = new T3.Vector3();
const atualizaCamera = dt => {
  if (introOn) { // abertura: voo do céu até o JohnJohn
    introT += dt; const k = ease(clamp(introT / 6, 0, 1));
    camPos.set(lerp(-40, J.x + 5, k), lerp(46, J.y + 2.6, k), lerp(-30, J.z + 6, k)); cam.position.copy(camPos);
    cam.lookAt(J.x, J.y + 1, J.z); if (introT > 6.4) pulaIntro(); return;
  }
  let dist = camS.dist, alt = 1.25, lado = 0;
  if (trans && trans.cine) { // câmera de frente durante a transformação
    const a = Math.atan2(J.x - PEDRA.x, J.z - PEDRA.z) + .5 + Math.sin(trans.t * .5) * .35; camPos.set(J.x + Math.sin(a) * 3.6, Math.max(J.y + 1.4, hgt(J.x + Math.sin(a) * 3.6, J.z + Math.cos(a) * 3.6) + .8), J.z + Math.cos(a) * 3.6);
    cam.position.lerp(camPos, clamp(dt * 4, 0, 1)); cam.lookAt(J.x, J.y + 1.05, J.z); return;
  }
  if (faiscas.length && J.forma === 'B') { lado = .55; dist = Math.min(dist, 5.2); } // combate: ombro
  const cy = Math.cos(camS.pitch), sy = Math.sin(camS.pitch);
  camAlvo.set(J.x + Math.cos(camS.yaw) * lado, J.y + alt, J.z - Math.sin(camS.yaw) * lado);
  camPos.set(camAlvo.x + Math.sin(camS.yaw) * cy * dist, camAlvo.y + sy * dist, camAlvo.z + Math.cos(camS.yaw) * cy * dist);
  { const dx = camPos.x - PEDRA.x, dz = camPos.z - PEDRA.z, d = Math.hypot(dx, dz); if (d < 2.2) { camPos.x = PEDRA.x + dx / d * 2.2; camPos.z = PEDRA.z + dz / d * 2.2; } }
  const ch = hgt(camPos.x, camPos.z) + .5; if (camPos.y < ch) camPos.y = ch;
  cam.position.lerp(camPos, clamp(dt * 8, 0, 1)); cam.lookAt(camAlvo);
};

// ================= LAÇO =================
let jj = null;
const laco = agora => {
  if (!ativo) return; raf = requestAnimationFrame(laco);
  const dt = Math.min(.05, (agora - ultimo) / 1000 || 0); ultimo = agora;
  try { if (ui.tCard.style.display !== 'grid') atualiza(dt); atualizaCamera(dt);
    sol.position.set(J.x + 55, J.y + 38, J.z - 74); sol.target.position.set(J.x, J.y, J.z);
    renderer.render(scene, cam);
  } catch (e) { console.error(e); aviso('Erro no jogo (mande um print): ' + e.message, 8); }
};
const tamanho = () => { if (!renderer) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };

const iniciar = () => {
  if (ativo) return;
  window.ETERNUM_PAUSA = true; ativo = true;
  colisores = []; caixas = []; tiros = []; faiscas = []; particulas = []; anim.length = 0; keys = {};
  montarUI(); montarCena();
  jj = construirJohnJohn(); scene.add(jj); linearizar(scene);
  const sv = lerSave();
  S = sv || novoS();
  J.x = S.pos.x; J.z = S.pos.z; J.face = S.pos.face; J.y = hgt(J.x, J.z); J.forma = S.forma || 'A'; J.energia = 100; J.bloq = false; J.vel = 0;
  jj.userData.A.visible = J.forma === 'A'; jj.userData.B.visible = J.forma === 'B'; jj.userData.oculos.visible = J.forma === 'A';
  camS.yaw = J.face + Math.PI;
  if (S.poderes.includes('pulso')) ui.tBar.style.display = 'block';
  if (S.m === MISSOES.findIndex(x => x.id === 'pulso')) ui.tPing.style.display = 'block';
  if (S.m >= MISSOES.findIndex(x => x.id === 'cesta')) objs.pegadas.forEach(p => p.vista = true);
  if (S.poderes.includes('oculos')) { objs.pedra.anel.visible = true; objs.pedra.luz.intensity = 3; objs.pedra.m.material.emissiveIntensity = .5; }
  if (!S.feito && MISSOES[S.m] && MISSOES[S.m].id === 'poder') criaFaiscas();
  addEventListener('keydown', onKd, true); addEventListener('keyup', onKu, true);
  addEventListener('mousedown', onMd); addEventListener('mousemove', onMm); addEventListener('mouseup', onMu); addEventListener('wheel', onWheel, { passive: true }); addEventListener('resize', tamanho);
  addEventListener('contextmenu', bloqCtx);
  ui.tMenuB.onclick = abreMenu; ui.tDlg.onclick = proxFala;
  montarToque(); tamanho();
  for (const k in GLB) delete GLB[k];
  objetivo(''); jj.visible = false; J.bloq = true;
  ultimo = performance.now(); raf = requestAnimationFrame(laco);
  carregaModelos().then(falhas => {
    if (!ativo) return;
    ui.tCard.style.display = 'none'; jj.visible = true; J.bloq = false;
    if (falhas.length) aviso('Não consegui carregar: ' + falhas.join(' · ') + '. Mande um print para o suporte.', 12);
    if (!sv) intro(); else { titulo('CAPÍTULO 1 · CHECKPOINT', 'O Despertar na Terra', 2.6); atualizaObjetivo(); }
  });
};
const bloqCtx = e => { if (ativo) e.preventDefault(); };
const sair = () => {
  ativo = false; cancelAnimationFrame(raf);
  removeEventListener('keydown', onKd, true); removeEventListener('keyup', onKu, true);
  removeEventListener('mousedown', onMd); removeEventListener('mousemove', onMm); removeEventListener('mouseup', onMu); removeEventListener('wheel', onWheel); removeEventListener('resize', tamanho); removeEventListener('contextmenu', bloqCtx);
  try { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
  wrap.remove(); const st = $('terraCss'); if (st) st.remove(); ui = {}; introOn = false; trans = null; dlgFila = []; J.bloq = false;
  const st0 = $('start'); if (st0) st0.style.display = '';
  if (window.ETERNUM_MENU) window.ETERNUM_MENU();
};

window.ETERNUM_TERRA = { iniciar, sair, get estado() { return S; }, get jogador() { return J; },
  // atalhos para testes automáticos
  _teste: { cam: () => ({ x: cam.position.x, z: cam.position.z }), glb: () => Object.keys(GLB).map(k => k + ':' + Object.keys(GLB[k].acoes).join('+')), visivel: () => ({ corpo: jj.userData.corpo.visible, A: GLB.jjA ? GLB.jjA.g.visible : null, B: GLB.jjB ? GLB.jjB.g.visible : null }), mover: (x, z) => { J.x = x; J.z = z; J.y = hgt(x, z); }, usar: () => perto && perto.acao(), fala: () => proxFala(), pulso, missao: () => MISSOES[S.m] && MISSOES[S.m].id, perto: () => perto && perto.rotulo, faiscas: () => faiscas.map(f => f.g.position.clone()), trans: () => !!trans, intro: () => introOn, pulaIntro, face: a => { J.face = a; } } };
})();
