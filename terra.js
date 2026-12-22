// ETERNUM · Capítulos 1 a 15 · módulo terra.js · versão 3.8.0 (ampulheta entre as fases e planetas reais)
// © 2026 João Daniel F. Moura. Todos os direitos reservados.
// Módulo separado: não mexe no motor de Oryn/Thessa. Enquanto a Terra está aberta, o motor antigo fica pausado.
(() => {
'use strict';
const T3 = window.THREE;
const SAVE = 'eternum_campanha_v1';
let MUNDO = 'terra'; // 'terra', 'oryn', 'vectra', 'umbra', 'aurelia', 'cronos', 'limite', 'quietus', 'colosso', 'nihil', 'forja' ou 'trono'
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// luzes pontuais custam caro (o jogo inteiro recompila e desenha mais devagar): o brilho vem dos materiais
const luzPonto = (cor, i = 1, d = 0) => { const o = new T3.Object3D(); o.isLuzFalsa = true; o.color = new T3.Color(cor); o.intensity = i; o.distance = d; return o; };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
let R = 1; const rnd = () => { R = (R * 16807) % 2147483647; return (R - 1) / 2147483646; };

// ================= TERRENO =================
const TRILHAS = [
  [[0, 10], [10, 14], [22, 24], [30, 30], [40, 44]],
  [[0, 10], [-3, 0], [-6, -8]],
  [[-6, -10], [-18, 4], [-32, 22], [-42, 44]],
  [[-42, 44], [-14, 56], [18, 60], [42, 68], [54, 76]],
  [[-6, -10], [-11, -32], [-22, -50], [-34, -60]], // trilha velha para o norte (Capítulo 3)
];
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const trilhaD = (x, z) => { let m = 1e9; for (const L of TRILHAS) for (let i = 0; i < L.length - 1; i++) m = Math.min(m, segD(x, z, L[i], L[i + 1])); return m; };
const LAGO = { x: -62, z: 58, r: 17 };
const PEDRA = { x: 56, z: 78 };
const RUI = { x: -34, z: -64 }, PAR = { x: -50, z: -76, w: 10, d: 8, h: 8 }, CAV = { x: -28, z: -88, r: 6.5 }, ZONA = { x: -38, z: -76, r: 24 }; // região do Capítulo 3
const NAVE = { x: 40, z: 76 }, HIDE = { x: -41, z: -59 }; // estaleiro e módulo enterrado (Capítulo 4)
const hBase = (x, z) => 2.6 * Math.sin(x * .021) * Math.cos(z * .018) + 1.6 * Math.sin((x + z) * .034) + .7 * Math.sin(x * .09 + 1) * Math.sin(z * .07);
ZONA.h = hBase(ZONA.x, ZONA.z) * .8;
NAVE.h = hBase(NAVE.x, NAVE.z) + 7 * Math.exp(-(Math.pow(NAVE.x - PEDRA.x, 2) + Math.pow(NAVE.z - PEDRA.z, 2)) / 900);
const hgt0 = (x, z) => {
  let h = hBase(x, z);
  const dc = Math.hypot(x, z - 2); if (dc < 34) h = lerp(0, h, ease(clamp((dc - 18) / 16, 0, 1)));
  const dp = Math.hypot(x - PEDRA.x, z - PEDRA.z); h += 7 * Math.exp(-(dp * dp) / 900);
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z); if (dl < LAGO.r + 10) h = lerp(h, -2.6, ease(clamp(1 - (dl - LAGO.r + 4) / 14, 0, 1)));
  const dt = trilhaD(x, z); if (dt < 4) h = lerp(h, h * .7, 1 - dt / 4);
  const dn = Math.hypot(x - NAVE.x, z - NAVE.z); if (dn < 16) h = lerp(NAVE.h, h, ease(clamp((dn - 8) / 8, 0, 1)));
  const dz3 = Math.hypot(x - ZONA.x, z - ZONA.z); if (dz3 < ZONA.r + 12) h = lerp(ZONA.h, h, ease(clamp((dz3 - ZONA.r) / 12, 0, 1)));
  const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35;
  return h;
};

const CABH = [[-16, -4], [15, -12], [-2, -24]].map(([x, z]) => [x, z, hgt0(x, z)]);
const hgt = (x, z) => MUNDO === 'nihil' ? hNihil(x, z) : MUNDO === 'forja' ? hForja(x, z) : MUNDO === 'trono' ? hTrono(x, z) : MUNDO === 'oryn' ? hOryn(x, z) : MUNDO === 'vectra' ? hVectra(x, z) : MUNDO === 'umbra' ? hUmbra(x, z) : MUNDO === 'aurelia' ? hAurelia(x, z) : MUNDO === 'cronos' ? hCronos(x, z) : MUNDO === 'limite' ? hLimite(x, z) : MUNDO === 'quietus' ? hQuietus(x, z) : MUNDO === 'colosso' ? hColosso(x, z) : hgtTerra(x, z);
const hgtTerra = (x, z) => { let h = hgt0(x, z); for (const [cx, cz, ch] of CABH) { const d = Math.hypot(x - cx, z - cz); if (d < 7.5) h = lerp(ch, h, ease(clamp((d - 4.6) / 2.9, 0, 1))); } return h; };
const pertoCabana = (x, z, r) => CABH.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < r);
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
const resol = { pr: 1, max: 1, acc: 0, n: 0 };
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

const salvar = quiet => { try { const P = { x: J.x, z: J.z, face: J.face }; if (MUNDO === 'oryn') S.posO = P; else if (MUNDO === 'vectra') S.posV = P; else if (MUNDO === 'umbra') S.posU = P; else if (MUNDO === 'aurelia') S.posA = P; else if (MUNDO === 'cronos') S.posC = P; else if (MUNDO === 'limite') S.posL = P; else if (MUNDO === 'quietus') S.posQ = P; else if (MUNDO === 'colosso') S.posG = P; else if (MUNDO === 'nihil') S.posN = P; else if (MUNDO === 'forja') S.posF = P; else if (MUNDO === 'trono') S.posT = P; else { S.pos = P; if (S.c2) S.c2.K = { x: K.x, z: K.z, face: K.face }; } S.local = MUNDO; S.forma = J.forma; localStorage.setItem(SAVE, JSON.stringify(S)); if (!quiet) aviso('Checkpoint salvo.'); return true; } catch (e) { if (!quiet) aviso('Não consegui salvar neste navegador.'); return false; } };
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
#terra .t-obj{position:absolute;top:14px;left:14px;max-width:min(380px,70vw);padding:10px 14px;border-radius:10px;background:linear-gradient(180deg,rgba(10,12,24,.62),rgba(10,12,24,.38));border:1px solid rgba(255,255,255,.1);transition:opacity .4s}
#terra .t-obj>b{display:block;font-size:11px;letter-spacing:.14em;color:#ffb347}
#terra .t-obj span{font-weight:600}
#terra .t-int{position:absolute;left:50%;top:60%;transform:translate(-50%,-100%);padding:12px 20px 12px 12px;min-height:52px;box-sizing:border-box;display:none;align-items:center;gap:10px;white-space:nowrap;cursor:pointer;pointer-events:auto;border-radius:18px;font:800 16px "Exo 2",sans-serif;color:#04202b;background:linear-gradient(180deg,#b9f3ff 0%,#62d8ff 45%,#2aa6d6 100%);border:2px solid #e9fbff;border-bottom:6px solid #136f93;box-shadow:0 10px 24px rgba(0,0,0,.45),0 0 22px rgba(98,216,255,.65),inset 0 2px 0 rgba(255,255,255,.7);text-shadow:0 1px 0 rgba(255,255,255,.5);animation:tIntP 1.6s ease-in-out infinite;touch-action:manipulation;-webkit-tap-highlight-color:transparent;z-index:5}
#terra .t-int:active{transform:translate(-50%,-96%);border-bottom-width:3px}
#terra .t-int::after{content:'';position:absolute;left:50%;bottom:-16px;transform:translateX(-50%);border:9px solid transparent;border-top-color:#136f93}
@keyframes tIntP{0%,100%{box-shadow:0 10px 24px rgba(0,0,0,.45),0 0 14px rgba(98,216,255,.5),inset 0 2px 0 rgba(255,255,255,.7)}50%{box-shadow:0 14px 28px rgba(0,0,0,.5),0 0 30px rgba(98,216,255,.95),inset 0 2px 0 rgba(255,255,255,.7)}}
#terra.toque .t-int{font-size:18px;min-height:60px;padding:14px 22px 14px 14px}
#terra.toque .t-int.fixo::after{display:none}
#terra.toque .t-k7{bottom:166px;left:14px;font-size:12px}
#terra.toque .t-bar{bottom:196px;left:14px}
#terra.toque.falando .t-touch,#terra.falando .t-int{display:none!important}
#terra .t-int kbd{display:inline-grid;place-items:center;min-width:32px;height:32px;padding:0 6px;border-radius:9px;background:linear-gradient(180deg,#fff,#d6f6ff);color:#0b4a63;font:900 16px "Exo 2",sans-serif;border-bottom:3px solid #7cc9e3;box-shadow:0 2px 4px rgba(0,0,0,.25)}
#terra.toque .t-int kbd{font-size:13px;min-width:44px;height:36px}
#terra .t-msg{position:absolute;left:50%;bottom:28%;transform:translateX(-50%);max-width:min(620px,88vw);text-align:center;padding:10px 16px;border-radius:12px;background:rgba(8,10,20,.72);opacity:0;transition:opacity .35s;pointer-events:none}
#terra .t-dlg{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:min(680px,92vw);padding:14px 18px;border-radius:14px;background:rgba(8,10,22,.88);border:1px solid rgba(98,216,255,.35);display:none;cursor:pointer}
#terra .t-dlg b{color:#62d8ff;display:block;font-size:13px;letter-spacing:.08em}
#terra .t-dlg small{display:block;text-align:right;color:#9d97c7;margin-top:6px}
#terra .t-bar{position:absolute;bottom:16px;left:14px;width:200px;display:none}
#terra .t-bar i{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,#2b8cff,#62d8ff);box-shadow:0 0 10px #62d8ff;transition:width .15s}
#terra .t-bar span{font-size:12px;color:#bfe9ff}
#terra .t-ping{position:absolute;top:14px;right:14px;padding:8px 12px;border-radius:10px;background:rgba(10,12,24,.6);border:1px solid rgba(98,216,255,.4);display:none;font-weight:700;color:#62d8ff}
#terra .t-card{position:absolute;inset:0;z-index:20;display:none;place-items:center;background:radial-gradient(circle at 50% 40%,rgba(10,14,40,.55),rgba(0,0,0,.85))}
#terra .t-card>div{width:min(560px,92vw);padding:24px 26px;border-radius:16px;background:rgba(10,12,28,.92);border:1px solid rgba(98,216,255,.35);box-shadow:0 20px 60px rgba(0,0,0,.5)}
#terra .t-card h2{margin:4px 0 6px;font-family:Orbitron,"Exo 2",sans-serif;letter-spacing:.06em}
#terra .t-card .cap{color:#ffb347;font-size:12px;letter-spacing:.2em;font-weight:700}
#terra .t-card ul{list-style:none;padding:0;margin:14px 0}
#terra .t-card li{margin:8px 0;padding-left:26px;position:relative}
#terra .t-card li i{position:absolute;left:0;font-style:normal}
#terra .t-btn{display:block;width:100%;margin:8px 0 0;padding:12px;border:0;border-radius:10px;font:800 16px "Exo 2",sans-serif;cursor:pointer;background:#62d8ff;color:#05202b}
#terra .t-btn.g{background:#1a1838;color:#e9e6ff;border:1px solid #3a3466}
#terra .t-card>div{max-height:88vh;overflow:auto;box-sizing:border-box}
#terra .t-inv{position:absolute;top:12px;right:118px;padding:8px 14px;border-radius:12px;border:2px solid #ffe08a;border-bottom:5px solid #a8741a;background:linear-gradient(180deg,#ffe9a8,#ffb347);color:#2a1600;font:900 14px "Exo 2",sans-serif;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.4);touch-action:manipulation}
#terra .t-inv:active{transform:translateY(2px);border-bottom-width:3px}
#terra.toque .t-inv{font-size:20px;padding:4px 12px}#terra.toque .t-inv span{display:none}
#terra .t-abas{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
#terra .t-aba{flex:1;min-width:110px;padding:9px 6px;border-radius:10px;border:1px solid #3a3466;border-bottom:4px solid #24204a;background:#1a1838;color:#dde;font:800 13px "Exo 2",sans-serif;cursor:pointer}
#terra .t-aba.on{background:linear-gradient(180deg,#b9f3ff,#62d8ff);color:#04202b;border-color:#e9fbff;border-bottom-color:#136f93}
#terra .t-lista{display:grid;gap:8px;margin:8px 0}
#terra .t-it{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border:1px solid rgba(98,216,255,.25)}
#terra .t-it .ic{font-size:30px;width:46px;height:46px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.25),rgba(98,216,255,.12));flex:none}
#terra .t-it small{display:block;color:#aab;font-size:12.5px;line-height:1.35}
#terra .t-it .eq{display:inline-block;margin-top:4px;font-style:normal;font-size:12px;font-weight:800;color:#7be36a}
#terra .t-eq{margin-top:6px;padding:6px 14px;border-radius:9px;border:0;border-bottom:3px solid #136f93;background:#62d8ff;color:#04202b;font:800 13px "Exo 2",sans-serif;cursor:pointer}
#terra .t-vazio{color:#9d97c7;text-align:center;padding:10px}
#terra .t-dz{display:flex;justify-content:center;gap:14px;margin:16px 0}
#terra .t-sim{width:78px;height:78px;border-radius:16px;border:2px solid #ffe08a;border-bottom:6px solid #a8741a;background:linear-gradient(180deg,#2a2650,#14122c);color:#ffd23f;font-size:40px;cursor:pointer}
#terra .t-msgp{min-height:1.3em;color:#ff8a8a;text-align:center;font-weight:700}
#terra .t-luzes{display:grid;grid-template-columns:repeat(3,64px);gap:10px;justify-content:center;margin:14px 0}
#terra .t-luz{width:64px;height:64px;border-radius:50%;border:2px solid #556;border-bottom:5px solid #223;background:#1b1f2e;cursor:pointer}
#terra .t-luz.on{background:radial-gradient(circle at 35% 30%,#fff,#62d8ff 50%,#1d86ad);box-shadow:0 0 18px #62d8ff;border-color:#e9fbff}
#terra .t-visor{margin:10px auto;width:160px;padding:8px;border-radius:10px;background:#04121a;border:2px solid #62d8ff;color:#9cff6a;font:900 30px monospace;text-align:center}
#terra .t-tec{display:grid;grid-template-columns:repeat(3,70px);gap:8px;justify-content:center}
#terra .t-tec button{height:52px;border-radius:12px;border:1px solid #556;border-bottom:5px solid #223;background:linear-gradient(180deg,#3a3f55,#1f2233);color:#fff;font:900 20px "Exo 2",sans-serif;cursor:pointer}
#terra .t-simon{display:grid;grid-template-columns:repeat(2,96px);gap:12px;justify-content:center;margin:14px 0}
#terra .t-simon button{height:96px;border-radius:20px;border:3px solid rgba(255,255,255,.6);border-bottom:8px solid rgba(0,0,0,.35);cursor:pointer;transition:opacity .15s,transform .15s}
#terra.pausa canvas{filter:saturate(.35) hue-rotate(170deg) brightness(1.08)}
#terra .t-obj.curto{opacity:.72;max-width:min(300px,60vw)}#terra .t-obj.curto span{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
#terra .t-obj{cursor:pointer}
#terra .t-bts button{display:flex!important;flex-direction:column;align-items:center;justify-content:center;padding:0!important;letter-spacing:0!important;text-align:center;line-height:1}
#terra .t-bts button[hidden]{display:none!important}
#terra .t-bts button span{margin:0 0 2px!important}
#terra.toque .t-obj{top:8px;left:8px;padding:7px 10px;font-size:13px;max-width:min(300px,52vw)}#terra.toque .t-obj>b{font-size:10px}
#terra.toque .t-inv,#terra.toque .t-menu{top:8px}
#terra .t-bts{grid-template-columns:repeat(2,64px)!important;gap:10px!important;right:14px!important;bottom:14px!important}
#terra .t-bts button{width:64px!important;height:64px!important}
#terra .t-mais{display:none}
#terra.toque .t-mais{display:flex;position:absolute;right:14px;bottom:166px;flex-direction:column;gap:8px;align-items:flex-end}
#terra .t-mais>button{width:46px;height:46px;border-radius:50%;border:2px solid rgba(255,255,255,.55);border-bottom:4px solid rgba(0,0,0,.4);background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.5),rgba(60,70,110,.9) 50%,rgba(14,16,34,.95));color:#fff;font:900 20px "Exo 2",sans-serif;display:grid;place-items:center;padding:0}
#terra .t-mais .t-extra{display:none;flex-direction:column;gap:8px}#terra .t-mais.aberto .t-extra{display:flex}
#terra .t-mais .t-extra button{width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.55);border-bottom:5px solid rgba(0,0,0,.4);color:#fff;font:900 10px "Exo 2",sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.5),rgba(60,70,110,.9) 50%,rgba(14,16,34,.95))}
#terra .t-mais .t-extra button span{font-size:20px;margin-bottom:1px}#terra .t-mais .t-extra button[hidden]{display:none}
#terra .t-canos{display:grid;grid-template-columns:28px repeat(4,62px) 28px;gap:6px;justify-content:center;align-items:center;margin:12px 0}
#terra .t-cano{width:62px;height:62px;padding:0;border:2px solid #2a3150;border-radius:10px;background:none;cursor:pointer}
#terra .t-lado{font-size:24px;text-align:center}
#terra.nevoa canvas{filter:sepia(.5) hue-rotate(40deg) saturate(1.6)}
#terra .t-bts #tbEscudo{background:radial-gradient(circle at 35% 28%,#e8fbff,#7ff0ff 45%,#2fa0b0);color:#04202b;text-shadow:none}
#terra .t-bts #tbFerr{background:radial-gradient(circle at 35% 28%,#fff6cf,#ffd23f 45%,#b8900f);color:#2a1f00;text-shadow:none}
#terra .t-bts #tbTempo{background:radial-gradient(circle at 35% 28%,#f0e6ff,#b48cff 45%,#6b3fc7);color:#1a0a33;text-shadow:none}
#terra .t-flash{position:absolute;inset:0;background:#dff6ff;opacity:0;pointer-events:none}
#terra .t-faixa{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s;pointer-events:none;z-index:2}
#terra .t-dlg{z-index:6}
#terra.cinema .t-dlg{bottom:calc(9vh + 14px)}
#terra .t-titulo{position:absolute;left:0;right:0;top:38%;text-align:center;opacity:0;transition:opacity .8s;pointer-events:none;text-shadow:0 2px 20px #000}
#terra .t-titulo small{display:block;color:#ffb347;letter-spacing:.3em;font-weight:700}
#terra .t-titulo b{display:block;font-family:Orbitron,"Exo 2",sans-serif;font-size:clamp(26px,4vw,44px);letter-spacing:.05em}
#terra .t-menu{position:absolute;top:14px;right:14px;padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(10,12,24,.5);color:#dde;font:700 13px "Exo 2",sans-serif;cursor:pointer}
#terra .t-k7{position:absolute;bottom:44px;left:14px;padding:6px 10px;border-radius:8px;background:rgba(10,12,24,.55);border:1px solid rgba(255,200,60,.35);font-size:13px;display:none}
#terra .t-cap2{position:absolute;top:14px;left:50%;transform:translateX(-50%);padding:12px 22px;border:0;border-radius:12px;background:#ffb347;color:#2a1600;font:800 16px "Exo 2",sans-serif;cursor:pointer;display:none;box-shadow:0 6px 24px rgba(255,179,71,.45);animation:pulsa 1.6s infinite}
@keyframes pulsa{50%{box-shadow:0 0 34px rgba(255,179,71,.9)}}
#terra .t-touch{display:none}
#terra.toque .t-touch{display:block}
#terra .t-stick{position:absolute;left:24px;bottom:24px;width:130px;height:130px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:radial-gradient(circle at 50% 40%,rgba(98,216,255,.18),rgba(10,12,24,.45));box-shadow:0 8px 20px rgba(0,0,0,.4),inset 0 0 18px rgba(98,216,255,.25);touch-action:none}
#terra .t-stick i{position:absolute;left:37px;top:37px;width:56px;height:56px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e8fbff,#62d8ff 45%,#1d86ad);border-bottom:4px solid #0f5a78;box-shadow:0 6px 12px rgba(0,0,0,.45)}
#terra .t-bts{position:absolute;right:16px;bottom:20px;display:grid;grid-template-columns:repeat(2,70px);gap:12px;touch-action:none}
#terra .t-bts button{width:70px;height:70px;border-radius:50%;border:2px solid rgba(255,255,255,.55);border-bottom:6px solid rgba(0,0,0,.45);background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.55),rgba(60,70,110,.85) 45%,rgba(14,16,34,.92));color:#fff;font:900 11px "Exo 2",sans-serif;letter-spacing:.04em;box-shadow:0 8px 18px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.35);text-shadow:0 1px 2px #000;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#terra .t-bts button:active{transform:translateY(3px);border-bottom-width:3px}
#terra .t-bts #tbE{background:radial-gradient(circle at 35% 28%,#e8fbff,#62d8ff 45%,#1d86ad);color:#04202b;text-shadow:none}
#terra .t-bts #tbE.ativo{animation:tIntP 1.2s ease-in-out infinite;transform:scale(1.08)}
#terra .t-bts #tbPoder{background:radial-gradient(circle at 35% 28%,#fff3d6,#ffb347 45%,#c76a10);color:#2a1600;text-shadow:none}
#terra .t-bts #tbPulo{background:radial-gradient(circle at 35% 28%,#e9ffe0,#7be36a 45%,#2f8f25);color:#0c2a06;text-shadow:none}
#terra .t-bts button[hidden]{display:none}
#terra .t-bts button span{display:block;font-size:22px;line-height:1.1;margin-bottom:1px}
#terra.limpo .t-obj{opacity:.0}
`;
const montarUI = () => {
  const st = document.createElement('style'); st.id = 'terraCss'; st.textContent = CSS; document.head.appendChild(st);
  wrap = document.createElement('div'); wrap.id = 'terra';
  wrap.innerHTML = `
  <div class="t-obj" id="tObj"><b>MISSÃO</b><span id="tObjT"></span></div>
  <div class="t-ping" id="tPing"></div>
  <div class="t-k7" id="tK7"></div>
  <div class="t-int" id="tInt"></div>
  <div class="t-msg" id="tMsg"></div>
  <div class="t-bar" id="tBar"><span>Energia de JohnJohn</span><i id="tBarI"></i></div>
  <div class="t-dlg" id="tDlg"><b id="tDlgN"></b><div id="tDlgT"></div><small>E, clique ou toque para continuar</small></div>
  <div class="t-faixa" id="tF1" style="top:0"></div><div class="t-faixa" id="tF2" style="bottom:0"></div>
  <div class="t-titulo" id="tTit"><small id="tTitS"></small><b id="tTitB"></b></div>
  <div class="t-flash" id="tFlash"></div>
  <button class="t-menu" id="tMenuB" type="button">Menu (Esc)</button>
  <button class="t-inv" id="tInvB" type="button">🎒 <span>Inventário (I)</span></button>
  <button class="t-cap2" id="tCap2" type="button">▶ Começar o Capítulo 2</button>
  <div class="t-touch"><div class="t-stick" id="tStick"><i id="tStickI"></i></div>
    <div class="t-mais" id="tMais"><div class="t-extra"><button id="tbTrans" hidden><span>🕶️</span>ÓCULOS</button><button id="tbFerr" hidden><span>📡</span>SCAN</button><button id="tbTempo" hidden><span>⏳</span>PAUSA</button><button id="tbEscudo" hidden><span>🛡️</span>ESCUDO</button><button id="tbCereal" hidden><span>🥣</span>FLOCOS</button><button id="tbCura" hidden><span>🌿</span>CURA</button><button id="tbRetro" hidden><span>⏪</span>VOLTAR</button><button id="tbTremor" hidden><span>👊</span>TREMOR</button></div><button id="tbMais" hidden>＋</button></div><div class="t-bts"><button id="tbTroca" hidden><span>🔄</span>TROCA</button><button id="tbPoder" hidden><span>⚡</span>PODER</button><button id="tbE" hidden><span>✋</span>USAR</button><button id="tbPulo"><span>⬆️</span>PULAR</button><button id="tbCorre" hidden><span>🏃</span>CORRER</button></div></div>
  <div class="t-card" id="tCard"><div id="tCardC"></div></div>`;
  document.body.appendChild(wrap);
  if ((window.matchMedia && matchMedia('(pointer: coarse)').matches) || (('ontouchstart' in window) && !(window.matchMedia && matchMedia('(pointer: fine)').matches))) wrap.classList.add('toque');
  ['tObj', 'tObjT', 'tPing', 'tInt', 'tMsg', 'tBar', 'tBarI', 'tDlg', 'tDlgN', 'tDlgT', 'tF1', 'tF2', 'tTit', 'tTitS', 'tTitB', 'tFlash', 'tCard', 'tCardC', 'tMenuB'].forEach(i => ui[i] = $(i));
};
let msgT = 0;
const aviso = (html, seg = 3.5) => { ui.tMsg.innerHTML = html; ui.tMsg.style.opacity = 1; msgT = seg; };
const objetivo = txt => { if (ui.tObjT.innerHTML !== txt) { ui.tObjT.innerHTML = txt; ui.tObj.classList.remove('curto'); clearTimeout(objetivo.t); objetivo.t = setTimeout(() => ui.tObj && ui.tObj.classList.add('curto'), 9000); } ui.tObj.style.display = txt ? '' : 'none'; };
const cartao = html => { ui.tCardC.innerHTML = html; ui.tCard.style.display = 'grid'; J.bloq = true; ui.tInt.style.display = 'none'; if (objs.marcador) objs.marcador.visible = false; };
const fechaCartao = () => { ui.tCard.style.display = 'none'; J.bloq = false; };
const cinema = on => { wrap.classList.toggle('cinema', !!on); ui.tF1.style.height = ui.tF2.style.height = on ? '9vh' : '0'; ui.tObj.style.opacity = on ? 0 : 1; };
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
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1)); resol.pr = Math.min(devicePixelRatio || 1, 1); resol.max = Math.min(devicePixelRatio || 1, LEVE ? 1 : 1.25);
  renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  scene = new T3.Scene();
  const OR = MUNDO === 'oryn', VE = MUNDO === 'vectra', UM = MUNDO === 'umbra', AU = MUNDO === 'aurelia', CR = MUNDO === 'cronos', LI = MUNDO === 'limite', QU = MUNDO === 'quietus', CO = MUNDO === 'colosso', NI = MUNDO === 'nihil', FO = MUNDO === 'forja', TN = MUNDO === 'trono';
  scene.fog = new T3.FogExp2(new T3.Color(NI ? 0x120a1c : FO ? 0x3a1a10 : TN ? 0x1a0a2a : OR ? 0xd9a690 : VE ? 0x8f9cc8 : UM ? 0x140f22 : AU ? 0xe0b890 : CR ? 0xe6d6b0 : LI ? 0x2a1820 : QU ? 0xb8cfe6 : CO ? 0xc8d8a0 : 0xb9cfe2).convertSRGBToLinear(), NI ? .011 : FO ? .0055 : TN ? .0035 : OR ? .0075 : VE ? .006 : UM ? .014 : AU ? .0055 : CR ? .0026 : LI ? .0032 : QU ? .0028 : CO ? .0045 : .0068);
  cam = new T3.PerspectiveCamera(58, 1, .1, 900);
  // céu em degradê com brilho do sol
  const ceuMat = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false,
    uniforms: { sol: { value: new T3.Vector3(.55, .38, -.74).normalize() } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 sol;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(' + (NI ? 'vec3(.16,.06,.18),vec3(.02,.0,.05)' : FO ? 'vec3(.55,.18,.06),vec3(.08,.02,.02)' : TN ? 'vec3(.35,.12,.45),vec3(.03,.0,.08)' : OR ? 'vec3(.96,.68,.55),vec3(.40,.24,.52)' : VE ? 'vec3(.62,.68,.92),vec3(.06,.08,.24)' : UM ? 'vec3(.10,.07,.16),vec3(.02,.01,.05)' : AU ? 'vec3(.98,.78,.55),vec3(.22,.20,.48)' : CR ? 'vec3(.98,.88,.66),vec3(.26,.38,.74)' : LI ? 'vec3(.30,.12,.08),vec3(.02,.01,.05)' : QU ? 'vec3(.80,.88,.98),vec3(.36,.50,.80)' : CO ? 'vec3(.92,.9,.7),vec3(.38,.62,.92)' : 'vec3(.80,.86,.92),vec3(.30,.52,.86)') + ',pow(h,.55));float s=max(dot(vP,sol),0.);c+=vec3(1.,.82,.55)*pow(s,40.)*.9+vec3(1.,.7,.45)*pow(s,6.)*.25;c=mix(c,' + (NI ? 'vec3(.22,.08,.2)' : FO ? 'vec3(.6,.25,.1)' : TN ? 'vec3(.4,.15,.5)' : OR ? 'vec3(.92,.64,.52)' : VE ? 'vec3(.55,.62,.85)' : UM ? 'vec3(.08,.06,.13)' : AU ? 'vec3(.95,.72,.52)' : CR ? 'vec3(.9,.82,.6)' : LI ? 'vec3(.25,.1,.08)' : QU ? 'vec3(.88,.94,1.0)' : CO ? 'vec3(.85,.88,.68)' : 'vec3(.74,.82,.9)') + ',pow(1.-h,8.)*.6);gl_FragColor=vec4(c,1.);}' });
  scene.add(new T3.Mesh(new T3.SphereGeometry(700, 32, 16), ceuMat));
  hemi = new T3.HemisphereLight(NI ? 0x6a4a9a : FO ? 0xffa070 : TN ? 0xb48cff : OR ? 0xffd2c0 : VE ? 0xcfd8ff : UM ? 0x6a6aa8 : AU ? 0xffe0c0 : CR ? 0xfff0d0 : LI ? 0xffb0a0 : QU ? 0xe8f4ff : CO ? 0xfff0c0 : 0xcfe6ff, NI ? 0x0a0812 : FO ? 0x2a1008 : TN ? 0x100818 : OR ? 0x3a2050 : VE ? 0x202838 : UM ? 0x0a0812 : 0x3a4a22, (UM || NI) ? .5 : .9); scene.add(hemi);
  sol = new T3.DirectionalLight(NI ? 0xb08aff : FO ? 0xff9a5a : TN ? 0xd0a0ff : OR ? 0xffc9a0 : VE ? 0xe0e8ff : UM ? 0x9fb0ff : AU ? 0xffd0a0 : CR ? 0xfff0d8 : LI ? 0xff9060 : QU ? 0xffffff : CO ? 0xfff0c8 : 0xfff0d8, (UM || NI) ? .7 : TN ? 1.3 : 2.1); sol.position.set(55, 38, -74); sol.castShadow = true;
  sol.shadow.mapSize.set(LEVE ? 512 : 1024, LEVE ? 512 : 1024); const sc = sol.shadow.camera; sc.left = sc.bottom = -38; sc.right = sc.top = 38; sc.near = 1; sc.far = 220; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03;
  scene.add(sol); scene.add(sol.target);

  if (OR) { montarOryn(); return; }
  if (VE) { montarVectra(); return; }
  if (UM) { montarUmbra(); return; }
  if (AU) { montarAurelia(); return; }
  if (CR) { montarCronos(); return; }
  if (LI) { montarLimite(); return; }
  if (QU) { montarQuietus(); return; }
  if (CO) { montarColosso(); return; }
  if (NI) { montarNihil(); return; }
  if (FO) { montarForja(); return; }
  if (TN) { montarTrono(); return; }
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
    if (Math.hypot(x, z - 2) < 22 || trilhaD(x, z) < 4.5 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 5 || Math.hypot(x - PEDRA.x, z - PEDRA.z) < 14 || Math.hypot(x - ZONA.x, z - ZONA.z) < ZONA.r + 6 || Math.hypot(x - NAVE.x, z - NAVE.z) < 11 || pertoCabana(x, z, 7)) continue;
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
  for (let i = 0; i < 90; i++) { let x, z; do { x = (rnd() - .5) * 300; z = (rnd() - .5) * 300; } while (trilhaD(x, z) < 3 || Math.hypot(x, z - 2) < 18 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r || Math.hypot(x - ZONA.x, z - ZONA.z) < ZONA.r || Math.hypot(x - NAVE.x, z - NAVE.z) < 9 || pertoCabana(x, z, 6)); const s = .35 + rnd() * 1.1; e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); m4.compose(v.set(x, hgt(x, z) + s * .3, z), q, sc3.set(s * 1.3, s, s)); pedras.setMatrixAt(i, m4); if (s > .7) colisores.push({ x, z, r: s * .9 }); }
  pedras.castShadow = pedras.receiveShadow = true; scene.add(pedras);
  const tufoG = new T3.ConeGeometry(.08, .34, 3); tufoG.translate(0, .17, 0);
  const NT = LEVE ? 2200 : 5200, tufos = new T3.InstancedMesh(tufoG, mat(0x5f8a3a), NT);
  for (let i = 0; i < NT; i++) { let x, z; do { x = (rnd() - .5) * 170; z = (rnd() - .5) * 170 + 20; } while (trilhaD(x, z) < 1.6 || Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 1 || Math.hypot(x - CAV.x, z - CAV.z) < CAV.r + 1 || Math.hypot(x - NAVE.x, z - NAVE.z) < 5.6 || pertoCabana(x, z, 4.8) || Math.abs(x - PAR.x) < PAR.w / 2 + .5 && Math.abs(z - PAR.z) < PAR.d / 2 + .5); e.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5); q.setFromEuler(e); const s = .6 + rnd() * .9; m4.compose(v.set(x, hgt(x, z), z), q, sc3.set(s, s, s)); tufos.setMatrixAt(i, m4); cc.setHSL(.25 + rnd() * .06, .5, .3 + rnd() * .12); tufos.setColorAt(i, cc); }
  tufos.instanceColor.needsUpdate = true; tufos.receiveShadow = true; scene.add(tufos);
  const florG = new T3.SphereGeometry(.1, 6, 4), flores = new T3.InstancedMesh(florG, mat(0xffffff), 700);
  for (let i = 0; i < 700; i++) { const x = (rnd() - .5) * 120, z = (rnd() - .5) * 120 + 10, fs = pertoCabana(x, z, 4.8) ? 0 : 1; m4.compose(v.set(x, hgt(x, z) + .35, z), q.identity(), sc3.set(fs, fs, fs)); flores.setMatrixAt(i, m4); cc.set([0xffe066, 0xff8fab, 0xffffff, 0xb197fc][i % 4]); flores.setColorAt(i, cc); }
  flores.instanceColor.needsUpdate = true; scene.add(flores);

  montarCabanas(); montarObjetos(); montarRegiao3(); montarExtras();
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
  const luz = luzPonto(0x62d8ff, 0, 5); luz.position.y = 1; g.add(luz);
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


// ===== gestos (atirar, arremessar, pegar) por cima da caminhada =====
const acao = (E, tipo, dur) => { E.acao = { tipo, t: 0, dur }; };
const poseAcao = (r, E, dt) => {
  const a = E.acao; if (!a || !r) return; a.t += dt; const k = Math.sin(Math.min(1, a.t / a.dur) * Math.PI);
  if (a.tipo === 'tiro') { r.ombro[0].rotation.x = -1.45 * Math.min(1, a.t / (a.dur * .3)) * (a.t > a.dur * .7 ? k * 1.6 : 1); r.ombro[0].rotation.z = .1; r.antebraco[0].rotation.x = -.05; r.tronco.rotation.y = -.18 * k; }
  if (a.tipo === 'arremesso') { const f = a.t / a.dur; r.ombro[0].rotation.x = f < .35 ? .9 * (f / .35) : lerp(.9, -1.7, Math.min(1, (f - .35) / .3)) * (f > .8 ? (1 - f) / .2 : 1); r.antebraco[0].rotation.x = -.4; r.tronco.rotation.y = (f < .35 ? .3 : -.35) * k; }
  if (a.tipo === 'pegar') { r.tronco.rotation.x = .55 * k; r.ombro[0].rotation.x = r.ombro[1].rotation.x = -1.0 * k; r.antebraco[0].rotation.x = r.antebraco[1].rotation.x = -.3 * k; r.coxa[0].rotation.x = r.coxa[1].rotation.x = -.45 * k; r.canela[0].rotation.x = r.canela[1].rotation.x = .8 * k; }
  if (a.t >= a.dur) E.acao = null;
};
// ===== esqueleto automático para modelos sem esqueleto (Meshy "texture") =====
// Detecta quadril, joelhos, ombros e cotovelos pela forma do corpo e cria um esqueleto simples.
const autoEsqueleto = (T3x, mesh) => { const T3 = T3x;
  const g = mesh.geometry, P = g.attributes.position, n = P.count;
  const idx = g.index ? g.index.array : null;
  // vértices realmente usados (ignora restos de plataforma)
  const usado = new Uint8Array(n); if (idx) for (let i = 0; i < idx.length; i++) usado[idx[i]] = 1; else usado.fill(1);
  let mnY = 1e9, mxY = -1e9, mnX = 1e9, mxX = -1e9, mnZ = 1e9, mxZ = -1e9;
  for (let i = 0; i < n; i++) if (usado[i]) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y < mnY) mnY = y; if (y > mxY) mxY = y; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (z < mnZ) mnZ = z; if (z > mxZ) mxZ = z; }
  const h = mxY - mnY, cx = (mnX + mxX) / 2, cz = (mnZ + mxZ) / 2;
  const Y = i => (P.getY(i) - mnY) / h, X = i => (P.getX(i) - cx) / h, Z = i => (P.getZ(i) - cz) / h;
  // fatias horizontais
  const fat = []; for (let k = 0; k < 50; k++) fat.push([]);
  for (let i = 0; i < n; i++) if (usado[i]) { const k = Math.min(49, Math.floor(Y(i) * 50)); fat[k].push(i); }
  const grupos = (lista, gap) => { const xs = lista.map(X).sort((a, b) => a - b); const r = []; if (!xs.length) return r; let s = xs[0], p = xs[0]; for (let i = 1; i < xs.length; i++) { if (xs[i] - p > gap) { r.push([s, p]); s = xs[i]; } p = xs[i]; } r.push([s, p]); return r; };
  // virilha: fatia mais alta abaixo de 50% onde as pernas ainda estão separadas no meio
  let virilha = .35;
  for (let k = 5; k < 25; k++) { const gs = grupos(fat[k].filter(i => Z(i) > -.06), .008); if (gs.some(([a, b]) => a < -.004 && b > .004)) { virilha = k / 50; break; } }
  // largura das pernas
  let pernaX = .07; { const ls = fat[Math.round(virilha * 50 * .5)].filter(i => Z(i) > -.06); let sl = 0, sr = 0, cl = 0, cr = 0; ls.forEach(i => { const x = X(i); if (x < 0) { sl += x; cl++; } else { sr += x; cr++; } }); if (cl && cr) pernaX = (Math.abs(sl / cl) + sr / cr) / 2; }
  // braços: grupos de fora do corpo entre a virilha e 70% da altura
  let bracoX = .12, maoY = .45, achou = 0;
  const lim = [];
  for (let k = Math.round(virilha * 50); k < 35; k++) { const gs = grupos(fat[k].filter(i => Z(i) > -.08), .01); if (gs.length >= 3) { lim.push(Math.min(-gs[0][1], gs[gs.length - 1][0])); if (!achou) { maoY = k / 50; achou = 1; } } }
  if (lim.length) { lim.sort((a, b) => a - b); bracoX = lim[Math.floor(lim.length / 2)] - .006; }
  const ombroY = Math.min(.8, Math.max(.6, virilha + (1 - virilha) * .55)), cotoveloY = (ombroY + maoY) / 2 + .02, joelhoY = virilha * .5;
  // ossos (coordenadas do próprio modelo)
  const V = (x, y, z) => new T3.Vector3(cx + x * h, mnY + y * h, cz + z * h);
  const B = nome => { const b = new T3.Bone(); b.name = nome; return b; };
  const raiz = B('quadril'), tronco = B('tronco');
  const coxa = [B('coxaE'), B('coxaD')], canela = [B('canelaE'), B('canelaD')], ombro = [B('ombroE'), B('ombroD')], antebraco = [B('antebracoE'), B('antebracoD')];
  const pRaiz = V(0, virilha + .03, 0); raiz.position.copy(pRaiz);
  const rel = (b, pai, w) => { b.position.copy(w).sub(pai.userData.w); b.userData.w = w; pai.add(b); };
  raiz.userData.w = pRaiz;
  rel(tronco, raiz, V(0, ombroY - .1, 0));
  [-1, 1].forEach((s, i) => {
    rel(coxa[i], raiz, V(s * pernaX, virilha, 0)); rel(canela[i], coxa[i], V(s * pernaX, joelhoY, 0));
    rel(ombro[i], tronco, V(s * (bracoX + .025), ombroY, 0)); rel(antebraco[i], ombro[i], V(s * (bracoX + .03), cotoveloY, 0));
  });
  const ossos = [raiz, tronco, ...coxa, ...canela, ...ombro, ...antebraco];
  const id = o => ossos.indexOf(o);
  const sIdx = new Float32Array(n * 4), sW = new Float32Array(n * 4);
  const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // 1) soldar vértices na mesma posição (costuras de textura)
  const solda = new Int32Array(n), mapa = new Map(); let nw = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4); let v = mapa.get(k); if (v === undefined) { v = nw++; mapa.set(k, v); } solda[i] = v; }
  // 2) vizinhança pela malha
  const viz = Array.from({ length: nw }, () => []);
  if (idx) for (let t = 0; t < idx.length; t += 3) { const a1 = solda[idx[t]], b1 = solda[idx[t + 1]], c1 = solda[idx[t + 2]]; viz[a1].push(b1, c1); viz[b1].push(a1, c1); viz[c1].push(a1, b1); }
  // 3) sementes: partes claramente separadas (0 corpo, 1 braçoE, 2 braçoD, 3 pernaE, 4 pernaD)
  const C = 5, Wt = new Float32Array(nw * C), fixo = new Uint8Array(nw), ref = new Int32Array(nw).fill(-1);
  for (let i = 0; i < n; i++) if (usado[i]) ref[solda[i]] = i;
  const semear = (v, c) => { if (fixo[v]) return; fixo[v] = 1; Wt[v * C + c] = 1; };
  for (let k = 0; k < 50; k++) {
    const lista = fat[k]; if (!lista.length) continue; const y0 = k / 50;
    const xsOrd = lista.map(i => [X(i), i]).sort((p, q) => p[0] - q[0]);
    const gs = []; let cur = [xsOrd[0]]; for (let j = 1; j < xsOrd.length; j++) { if (xsOrd[j][0] - xsOrd[j - 1][0] > .01) { gs.push(cur); cur = []; } cur.push(xsOrd[j]); } gs.push(cur);
    if (y0 > virilha + .02 && y0 < ombroY - .04 && gs.length >= 3) { // braços separados do corpo
      gs.forEach((gr, gi) => { const c = gi === 0 ? 1 : gi === gs.length - 1 ? 2 : 0; gr.forEach(([, i]) => { if (c === 0 || Z(i) > -.1) semear(solda[i], c); }); });
    } else if (y0 < virilha - .03) { lista.forEach(i => { if (Z(i) > -.1 && Math.abs(X(i)) < pernaX * 2.2) semear(solda[i], X(i) < 0 ? 3 : 4); }); }
    else if (y0 > ombroY + .05) lista.forEach(i => semear(solda[i], 0));
    else if (y0 > virilha + .04 && y0 < ombroY - .06) lista.forEach(i => { if (Math.abs(X(i)) < bracoX - .035) semear(solda[i], 0); });
  }
  // mãos encostadas na perna: a parte mais de fora, na altura da mão, é braço
  for (let i = 0; i < n; i++) if (usado[i]) { const y = Y(i), ax = Math.abs(X(i)); if (y > maoY - .1 && y < maoY + .02 && ax > bracoX + .018 && Z(i) > -.06 && !fixo[solda[i]]) { const v = solda[i]; fixo[v] = 1; Wt.fill(0, v * C, v * C + C); Wt[v * C + (X(i) < 0 ? 1 : 2)] = 1; } }
  // 4) espalhar os pesos pela superfície (sem atravessar espaços vazios)
  for (let v = 0; v < nw; v++) if (!fixo[v]) Wt[v * C] = .2;
  const tmp = new Float32Array(C);
  for (let it = 0; it < 60; it++) for (let v = 0; v < nw; v++) {
    if (fixo[v]) continue; const L = viz[v]; if (!L.length) continue; tmp.fill(0);
    for (let j = 0; j < L.length; j++) { const u = L[j] * C; for (let c = 0; c < C; c++) tmp[c] += Wt[u + c]; }
    let sm = 0; for (let c = 0; c < C; c++) sm += tmp[c]; if (sm > 0) for (let c = 0; c < C; c++) Wt[v * C + c] = tmp[c] / sm;
  }
  // 5) canais → ossos (divisão suave em cotovelo/joelho)
  for (let i = 0; i < n; i++) {
    const v = solda[i], y = Y(i), W = [], O = [];
    const wc = Wt[v * C], wbE = Wt[v * C + 1], wbD = Wt[v * C + 2], wpE = Wt[v * C + 3], wpD = Wt[v * C + 4];
    const fCot = suave(cotoveloY - .04, cotoveloY + .04, y), fJ = suave(joelhoY - .05, joelhoY + .05, y), fT = suave(ombroY - .2, ombroY - .05, y);
    [[wbE, 0], [wbD, 1]].forEach(([w, l]) => { if (w > .001) { W.push(w * fCot, w * (1 - fCot)); O.push(ombro[l], antebraco[l]); } });
    [[wpE, 0], [wpD, 1]].forEach(([w, l]) => { if (w > .001) { W.push(w * fJ, w * (1 - fJ)); O.push(coxa[l], canela[l]); } });
    W.push(wc * fT, wc * (1 - fT)); O.push(tronco, raiz);
    const ord = W.map((w, k) => [w, k]).sort((p, q) => q[0] - p[0]).slice(0, 4); const soma = ord.reduce((p, e) => p + e[0], 0) || 1;
    for (let k = 0; k < 4; k++) { const e = ord[k]; sIdx[i * 4 + k] = e && e[0] > 0 ? id(O[e[1]]) : 0; sW[i * 4 + k] = e && e[0] > 0 ? e[0] / soma : 0; }
    if (soma === 1 && !ord.length) { sIdx[i * 4] = id(raiz); sW[i * 4] = 1; }
  }
  // 6) mãos soltas da roupa: abaixo do cotovelo cada vértice é 100% braço ou 100% corpo/perna,
  //    e os triângulos que ligavam a mão à calça (o "elástico") são cortados.
  const idB = [id(ombro[0]), id(antebraco[0]), id(ombro[1]), id(antebraco[1])], braco = new Uint8Array(n), yLim = ombroY - .04;
  for (let i = 0; i < n; i++) { if (!usado[i]) continue; const y = Y(i); if (y >= yLim) continue;
    const ax = Math.abs(X(i)), lado = X(i) < 0 ? 0 : 1;
    const ehBraco = y >= virilha - .02 && (y >= maoY + .06 ? ax > bracoX - .01 && Z(i) > -.14 : y >= maoY - .015 ? ax > bracoX + .008 && Z(i) > -.1 : ax > bracoX + .018 && Z(i) > -.06);
    if (ehBraco) { braco[i] = 1; const f = suave(cotoveloY - .04, cotoveloY + .04, y); sIdx[i * 4] = id(ombro[lado]); sW[i * 4] = f; sIdx[i * 4 + 1] = id(antebraco[lado]); sW[i * 4 + 1] = 1 - f; sIdx[i * 4 + 2] = sIdx[i * 4 + 3] = 0; sW[i * 4 + 2] = sW[i * 4 + 3] = 0; }
    else { let soma = 0; for (let k = 0; k < 4; k++) { if (idB.includes(sIdx[i * 4 + k])) sW[i * 4 + k] = 0; soma += sW[i * 4 + k]; }
      if (soma > .001) for (let k = 0; k < 4; k++) sW[i * 4 + k] /= soma; else { sIdx[i * 4] = id(y < virilha ? coxa[lado] : y < ombroY - .15 ? raiz : tronco); sW[i * 4] = 1; for (let k = 1; k < 4; k++) sW[i * 4 + k] = 0; } } }
  if (idx) { const novo = []; let cortados = 0; for (let t = 0; t < idx.length; t += 3) { const a1 = idx[t], b1 = idx[t + 1], c1 = idx[t + 2];
      const lc = cotoveloY + .02, baixo = Y(a1) < lc && Y(b1) < lc && Y(c1) < lc, misto = braco[a1] + braco[b1] + braco[c1];
      if (baixo && misto > 0 && misto < 3) { cortados++; continue; } novo.push(a1, b1, c1); }
    g.setIndex(novo); g.userData.cortados = cortados; [].concat(mesh.material).forEach(m => { m.side = T3.DoubleSide; }); }
  g.setAttribute('skinIndex', new T3.BufferAttribute(sIdx, 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(sW, 4));
  const mats = [].concat(mesh.material); mats.forEach(m => { m.skinning = true; m.needsUpdate = true; });
  const sk = new T3.SkinnedMesh(g, mesh.material); sk.name = mesh.name; sk.castShadow = true; sk.receiveShadow = true; sk.frustumCulled = false;
  sk.position.copy(mesh.position); sk.quaternion.copy(mesh.quaternion); sk.scale.copy(mesh.scale);
  sk.add(raiz); sk.updateMatrixWorld(true); sk.bind(new T3.Skeleton(ossos));
  mesh.parent.add(sk); mesh.parent.remove(mesh);
  return { sk, raiz, tronco, coxa, canela, ombro, antebraco, info: { virilha, joelhoY, ombroY, cotoveloY, maoY, bracoX, pernaX } };
};
// pose de caminhada: fase em radianos, amp 0..1 (parado..correndo), noAr = pulando
const poseAndar = (r, fase, amp, noAr) => {
  const s = Math.sin(fase), c = Math.cos(fase);
  if (noAr) { r.coxa[0].rotation.x = -.6; r.coxa[1].rotation.x = .25; r.canela[0].rotation.x = .9; r.canela[1].rotation.x = .5; r.ombro[0].rotation.x = -.9; r.ombro[1].rotation.x = -.5; r.ombro[0].rotation.z = -.45; r.ombro[1].rotation.z = .45; r.antebraco[0].rotation.x = r.antebraco[1].rotation.x = -.5; return; }
  const a = .55 * amp;
  r.coxa[0].rotation.x = -s * a; r.coxa[1].rotation.x = s * a;
  r.canela[0].rotation.x = Math.max(0, c) * a * 1.4; r.canela[1].rotation.x = Math.max(0, -c) * a * 1.4;
  r.ombro[0].rotation.x = s * a * 1.25; r.ombro[1].rotation.x = -s * a * 1.25; // braço oposto à perna
  r.ombro[0].rotation.z = -.2 - .1 * amp; r.ombro[1].rotation.z = .2 + .1 * amp; // mãos longe da calça
  r.antebraco[0].rotation.x = -.18 - amp * .55 - Math.max(0, -s) * a * .5; r.antebraco[1].rotation.x = -.18 - amp * .55 - Math.max(0, s) * a * .5;
  r.tronco.rotation.y = s * .08 * amp; r.tronco.rotation.x = .08 * amp;
};

// ================= MODELOS 3D REALISTAS (GLB) =================
// Se a pasta "modelos" tiver os arquivos .glb, eles substituem os bonecos feitos por código.
// Sem os arquivos, o jogo continua funcionando com os bonecos por código.
const MODELOS = {
  jjA: { arq: 'modelos/johnjohn_original', altura: 1.42, rig: true },
  jjB: { arq: 'modelos/johnjohn_guerreiro', altura: 1.45, rig: true },
  k7P: { arq: 'modelos/k7_pelucia', altura: .42 },
  k7R: { arq: 'modelos/k7_real', altura: 2.9, rig: true }, // o K7 de verdade é um gigante: duas vezes a altura do JohnJohn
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
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) - bb.min.y, r = Math.hypot(p.getX(i) - cx, p.getZ(i) - cz); if (y < .1 * h && r > Math.max(rPerna * 1.15, rBaixo * .62)) topo = Math.max(topo, p.getY(i)); } // só a borda larga da plataforma (o bico do tênis não conta)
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
  // sem animações no arquivo: esqueleto automático para mexer braços e pernas
  let rig = null;
  if (!Object.keys(acoes).length && def.rig) { try { let me = null; g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && (!me || o.geometry.attributes.position.count > me.geometry.attributes.position.count)) me = o; }); if (me) rig = autoEsqueleto(T3, me); } catch (e) { console.warn('esqueleto', e); } }
  return { g, mixer, acoes, rig };
};
const GLB = {};
// carrega os modelos realistas ANTES de começar (com barra de progresso); se algo falhar, mostra o motivo
const carregaModelos = async () => {
  const chaves = Object.keys(MODELOS); const prog = {}; const falhas = [];
  const tem = await Promise.all(chaves.map(k => achaBase(MODELOS[k])));
  const usar = chaves.filter((k, i) => tem[i]);
  if (!usar.length) return falhas;
  const mostra = () => { const p = usar.reduce((a, k) => a + (prog[k] || 0), 0) / usar.length; ui.tCardC.innerHTML = `<div class="cap">CAPÍTULO ${S ? S.cap : 1} · TERRA</div><h2>Carregando JohnJohn e K7…</h2><div style="height:12px;border-radius:6px;background:#1a1838;overflow:hidden;margin:16px 0"><i style="display:block;height:100%;width:${Math.round(p * 100)}%;background:#62d8ff"></i></div><p style="color:#bbb">${Math.round(p * 100)}% · os personagens realistas são arquivos grandes; na primeira vez pode levar até 1 minuto.</p>`; };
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
  if (k === 'k7R') { k7Mundo.real.add(m.g); m.g.rotation.y = 0; if (k7Mundo.realProc) k7Mundo.realProc.visible = false; return; }
  if (k === 'k7P') { u.k7.visible = false; m.g.scale.multiplyScalar(1); m.g.position.set(.05, .95, -.24); m.g.rotation.y = Math.PI * .85; u.A.add(m.g); trocaVisual(); }
};
// mostra o modelo realista da forma atual (se existir) e esconde o boneco por código
const trocaVisual = () => {
  if (!jj) return; const u = jj.userData; const real = GLB[J.forma === 'A' ? 'jjA' : 'jjB'];
  if (GLB.jjA) GLB.jjA.g.visible = J.forma === 'A';
  if (GLB.jjB) GLB.jjB.g.visible = J.forma === 'B';
  const k7 = GLB.k7P ? GLB.k7P.g : u.k7; const naMochila = k7.parent === u.A;
  if (!naMochila) { if (real) { u.corpo.visible = J.forma === 'A'; u.cab.visible = false; u.A.children.forEach(c => c.visible = false); if (J.forma === 'B') u.corpo.visible = false; } else { u.corpo.visible = true; u.cab.visible = true; u.A.children.forEach(c => c.visible = c !== u.k7); } return; }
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
  if (real.rig) { poseAndar(real.rig, J.anda, clamp(J.vel / 8.2, 0, 1), !J.chao); poseAcao(real.rig, J, dt); if (window.__poseBraco !== undefined) { real.rig.ombro[0].rotation.x = window.__poseBraco; real.rig.ombro[1].rotation.x = -window.__poseBraco; } const m = real.g.children[0]; if (real.y0 === undefined) real.y0 = m.position.y; m.position.y = real.y0 + (J.chao ? Math.abs(Math.sin(J.anda)) * .03 * clamp(J.vel / 8.2, 0, 1) : 0); return; }
  if (!Object.keys(real.acoes).length) { // modelo sem esqueleto: balanço suave ao andar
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
    const l = luzPonto(0x62d8ff, .0, 4); l.position.y = .6; g.add(l);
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
  const luzP = luzPonto(0x62d8ff, 0, 12); luzP.position.y = 2.4; pedra.add(luzP);
  pedra.position.set(PEDRA.x, hgt(PEDRA.x, PEDRA.z), PEDRA.z); scene.add(pedra); colisores.push({ x: PEDRA.x, z: PEDRA.z, r: 1.1 });
  objs.pedra = { x: PEDRA.x, z: PEDRA.z, g: pedra, m: pedraM, anel: anelP, luz: luzP };
  objs.farol = farol();
  // marcador 3D de interação (diamante dourado com anel)
  const mk = new T3.Group(); mk.add(new T3.Mesh(new T3.OctahedronGeometry(.26, 0), new T3.MeshBasicMaterial({ color: 0xffd23f }))); const an = new T3.Mesh(new T3.TorusGeometry(.42, .035, 8, 32), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .85 })); an.rotation.x = Math.PI / 2; mk.add(an); mk.visible = false; scene.add(mk); objs.marcador = mk;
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
const passoAtual = () => (LISTA()[S.m] || {}).passos ? LISTA()[S.m].passos[S.passo] : null;
const atualizaObjetivo = () => {
  if (S.cap >= 2) {
    const c2 = C2();
    if (c2.falha) { objetivo('Recuperação: leve o K7 até a <b>pedra antiga</b> para recarregar as luvas'); objs.farol.visible = true; objs.farol.position.set(PEDRA.x, hgt(PEDRA.x, PEDRA.z), PEDRA.z); return; }
    if (S.cap >= 13) { const o = objFixo13(); if (o) { objetivo(o); objs.farol.visible = false; return; } }
    if (S.cap === 2 && c2.feito) { objetivo('Capítulo 2 concluído · clique em <b>Começar o Capítulo 3</b> (no alto da tela) · <b>C</b> troca de personagem'); objs.farol.visible = false; return; }
    if (S.cap === 3 && C3().feito) { objetivo('Capítulo 3 concluído · clique em <b>Começar o Capítulo 4</b> (no alto da tela) · <b>C</b> troca de personagem'); objs.farol.visible = false; return; }
    if (S.cap === 4 && C4().feito) { objetivo('Capítulo 4 concluído · clique em <b>Começar o Capítulo 5</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 5 && C5().feito) { objetivo(MUNDO === 'oryn' ? 'Capítulo 5 concluído · explore Oryn · o painel da nave leva de volta à Terra' : 'Capítulo 5 concluído · você está na Terra · o painel da nave leva a Oryn'); objs.farol.visible = false; return; }
    if (S.cap === 12 && C12().feito) { objetivo(MUNDO === 'colosso' ? 'Capítulo 12 concluído · clique em <b>Começar o Capítulo 13</b> (no alto da tela) ou use o painel da nave' : 'Capítulo 12 concluído · use o painel da nave para ir a <b>Nihil</b>'); objs.farol.visible = false; return; }
    if (S.cap === 12 && MUNDO !== 'colosso') { objetivo('Capítulo 12: use o <b>painel de navegação</b> da nave para ir ao <b>Universo Colossal</b>'); objs.farol.visible = false; return; }
    if (S.cap === 11 && C11().feito && MUNDO === 'quietus') { objetivo('Capítulo 11 concluído · clique em <b>Começar o Capítulo 12</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 11 && MUNDO !== 'quietus') { objetivo(C11().feito ? 'Capítulo 11 concluído · use o painel da nave para viajar' : 'Capítulo 11: use o <b>painel de navegação</b> da nave para atravessar o rasgo até o <b>Universo Quietus</b>'); objs.farol.visible = false; return; }
    if (S.cap === 10 && C10().feito && MUNDO === 'limite') { objetivo('Fim da primeira saga · clique em <b>Começar o Capítulo 11</b> (no alto da tela) para seguir o Overlord'); objs.farol.visible = false; return; }
    if (S.cap === 10 && C10().feito) { objetivo('Fim da primeira saga · explore à vontade · o painel da nave leva a todos os mundos'); objs.farol.visible = false; return; }
    if (S.cap === 10 && MUNDO !== 'limite') { objetivo('Capítulo 10: use o <b>painel de navegação</b> da nave para ir aos <b>Limites do Universo</b>'); objs.farol.visible = false; return; }
    if (S.cap === 9 && C9().feito && MUNDO === 'cronos') { objetivo('Capítulo 9 concluído · clique em <b>Começar o Capítulo 10</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 9 && MUNDO !== 'cronos') { objetivo(C9().feito ? 'Capítulo 9 concluído · use o painel da nave para viajar' : 'Capítulo 9: use o <b>painel de navegação</b> da nave para ir ao <b>Santuário de Cronos</b>'); objs.farol.visible = false; return; }
    if (S.cap === 8 && C8().feito && MUNDO === 'aurelia') { objetivo('Capítulo 8 concluído · clique em <b>Começar o Capítulo 9</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 8 && C8().feito) { objetivo(MUNDO === 'aurelia' ? 'Capítulo 8 concluído · explore Aurélia · o painel da nave leva a outros mundos' : 'Capítulo 8 concluído · use o painel da nave para viajar'); objs.farol.visible = false; return; }
    if (S.cap === 8 && MUNDO !== 'aurelia') { objetivo('Capítulo 8: use o <b>painel de navegação</b> da nave para ir a <b>Aurélia</b>'); const NP = MUNDO === 'oryn' ? POUSO : MUNDO === 'vectra' ? PV : MUNDO === 'umbra' ? PU : NAVE; objs.farol.visible = true; objs.farol.position.set(NP.x, hgt(NP.x, NP.z), NP.z); return; }
    if (S.cap === 7 && C7().feito && MUNDO === 'umbra') { objetivo('Capítulo 7 concluído · clique em <b>Começar o Capítulo 8</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 7 && C7().feito) { objetivo(MUNDO === 'umbra' ? 'Capítulo 7 concluído · explore as sombras · o painel da nave leva a outros mundos' : 'Capítulo 7 concluído · use o painel da nave para viajar'); objs.farol.visible = false; return; }
    if (S.cap === 7 && MUNDO !== 'umbra') { objetivo('Capítulo 7: use o <b>painel de navegação</b> da nave para ir ao <b>Planeta das Sombras</b>'); const NP = MUNDO === 'oryn' ? POUSO : MUNDO === 'vectra' ? PV : NAVE; objs.farol.visible = true; objs.farol.position.set(NP.x, hgt(NP.x, NP.z), NP.z); return; }
    if (S.cap === 6 && C6().feito && MUNDO === 'vectra') { objetivo('Capítulo 6 concluído · clique em <b>Começar o Capítulo 7</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 6 && C6().feito) { objetivo(MUNDO === 'vectra' ? 'Capítulo 6 concluído · explore Vectra · o painel da nave leva a outros mundos' : 'Capítulo 6 concluído · use o painel da nave para viajar'); objs.farol.visible = false; return; }
    if (S.cap === 6 && MUNDO !== 'vectra') { objetivo('Capítulo 6: use o <b>painel de navegação</b> da nave para ir a <b>Vectra</b>'); const NP = MUNDO === 'oryn' ? POUSO : NAVE; objs.farol.visible = true; objs.farol.position.set(NP.x, hgt(NP.x, NP.z), NP.z); return; }
    if (S.cap === 5 && C5().feito && MUNDO === 'oryn') { objetivo('Capítulo 5 concluído · clique em <b>Começar o Capítulo 6</b> (no alto da tela) ou use o painel da nave'); objs.farol.visible = false; return; }
    if (S.cap === 5 && MUNDO !== 'oryn') { objetivo('Capítulo 5: use o <b>painel de navegação</b> da nave para voltar a Oryn'); objs.farol.visible = true; objs.farol.position.set(NAVE.x, hgt(NAVE.x, NAVE.z), NAVE.z); return; }
  } else if (S.feito) { objetivo('Capítulo 1 concluído · clique em <b>Começar o Capítulo 2</b> (no alto da tela) ou explore' + (S.poderes.includes('oculos') ? ' · <b>X</b> tira/põe os óculos' : '')); objs.farol.visible = false; return; }
  const p = passoAtual(); if (!p) return;
  let t = p.txt; const id = LISTA()[S.m].id;
  if (S.cap >= 13) t = txtObj13(id, t);
  if (S.cap === 9 && id === 'ecos') t += ` (${C9().ecos.filter(Boolean).length}/3)`;
  if (S.cap === 10 && id === 'farois') t += ` (${C10().farois.filter(Boolean).length}/3)`;
  if (S.cap === 11 && id === 'notas') t += ` (${C11().notas.filter(Boolean).length}/4)`;
  if (S.cap === 12 && id === 'coletores') t += ` (${C12().coletores.length}/5)`;
  if (S.cap === 10 && id === 'devorador') t += ` (${C10().sifoes.filter(Boolean).length}/4)`;
  if (S.cap === 8 && id === 'tarefa') t = textoTarefa() + ` (${C8().tarefa.length}/${totalTarefa()})`;
  if (id === 'pulso') t += ` (${S.frag.length}/3)`;
  if (id === 'poder') t += ` (${S.faiscas}/3)`;
  if (id === 'drones') t += ` (${C2().cestas}/2)`;
  if (id === 'mae' && mae) t += ` (escudo ${3 - mae.hp}/3)`;
  if (id === 'sentinelas') t += ` (${C3().sent.filter(Boolean).length}/3)`;
  if (id === 'tempo' && S.passo === 0) t += ` (${C4().moedas.length - C4().gastas}/3)`;
  if (id === 'motores') t += ` (${condutores.filter(c => c.aceso).length}/3)`;
  if (id === 'craxos') t += ` (${C5().craxos.filter(Boolean).length}/5)`;
  if (id === 'oficina') t += ` (você tem ${cristaisDisp()} 🔷)`;
  if (id === 'sabotagem') t += ` (${C6().drones.filter(Boolean).length}/4)`;
  if (S.cap === 7 && ['phantom', 'vortex', 'darkon', 'portal2'].includes(id)) t += ` · selos ${C7().selos.filter(Boolean).length}/3`;
  objetivo(t);
  let alvo = p.alvo; if (id === 'drones') { const d = drones.find(x => !x.caindo); alvo = d ? [d.cx, d.cz] : null; }
  if (id === 'sentinelas') { const d = sentinelas.find(x => !x.caindo); alvo = d ? [d.cx, d.cz] : null; }
  if (id === 'craxos') { const d = craxos.find(x => !x.caindo); alvo = d ? [d.g.position.x, d.g.position.z] : null; }
  if (id === 'sabotagem') { const d = dronesO.find(x => !x.caindo); alvo = d ? [d.g.position.x, d.g.position.z] : null; }
  if (id === 'vortex') alvo = [COVIL.x, COVIL.z];
  if (S.cap === 10 && id === 'farois') { const i = C10().farois.findIndex(f => !f); alvo = i >= 0 ? [FAROIS[i].x, FAROIS[i].z] : null; }
  if (S.cap === 9 && id === 'ecos') alvo = [0, -36];
  if (S.cap === 11 && id === 'notas') { const i = C11().notas.findIndex(f => !f); alvo = i >= 0 ? [NOTAS[i].x, NOTAS[i].z] : null; }
  if (S.cap === 12 && id === 'coletores') alvo = [FLOR.x, FLOR.z + 16];
  if (S.cap >= 13) { const a = alvo13(id); if (a !== undefined) alvo = a; }
  if (S.cap === 8 && id === 'tarefa') { const d = inimU.find(x => !x.caindo && (x.tipoIni === 'dronT' || x.tipoIni === 'casulo')); alvo = d ? [d.g.position.x, d.g.position.z] : null; }
  if (alvo) { objs.farol.visible = true; objs.farol.position.set(alvo[0], chaoEm(alvo[0], alvo[1], 99), alvo[1]); } else objs.farol.visible = false;
};
const avanca = () => {
  const M = LISTA()[S.m]; S.passo++;
  if (S.passo >= M.passos.length) { S.m++; S.passo = 0; som('ok'); iniciaMissao(); }
  atualizaObjetivo(); salvar(true);
};
const iniciaMissao = () => {
  const M = LISTA()[S.m]; if (!M) return;
  if (S.cap >= 13) return iniciaMissao13(M);
  if (S.cap === 11) { if (MUNDO === 'quietus' && M.id === 'notas') criaEstaticos(); return; }
  if (S.cap === 12) { if (MUNDO === 'colosso' && M.id === 'coletores') criaColetores(); return; }
  if (S.cap === 10) { if (MUNDO === 'limite') { if (M.id === 'farois') criaGuardas(); if (M.id === 'devorador') criaSifoes(); } return; }
  if (S.cap === 9) { if (MUNDO === 'cronos' && M.id === 'ecos') criaEcos(); return; }
  if (S.cap === 8) { if (MUNDO === 'aurelia') { if (M.id === 'tarefa') criaTarefa(); if (M.id === 'titan' && !C8().titan) criaTitan(); } return; }
  if (S.cap === 7) { if (MUNDO === 'umbra') iniciaMissao7(M); return; }
  if (S.cap === 6) { if (M.id === 'sabotagem' && MUNDO === 'vectra') criaDronesO(); return; }
  if (S.cap === 5) { if (M.id === 'craxos' && MUNDO === 'oryn') criaCraxos(); return; }
  if (S.cap === 4) return;
  if (S.cap === 3) { if (M.id === 'sentinelas') criaSentinelas(); return; }
  if (S.cap === 2) { if (M.id === 'drones') criaDrones(); if (M.id === 'mae') { criaMae(); if (!C2().cereal) aviso('Procure os <b>Flocos Estelares</b>: sem eles o escudo não quebra.', 4); } return; }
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
    const l = luzPonto(0xffb347, 1.4, 7); g.add(l);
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
  if (INV().arma === 'onda') return ondaChoque();
  if (J.energia < 18) { aviso('Energia baixa. Espere um pouco para recarregar.', 1.5); return; }
  J.energia -= S.poderes.includes('pulsoSolar') ? 10 : 18; som('tiro'); acao(J, 'tiro', .5);
  // mira automática: faísca mais próxima à frente
  let alvo = null, melhor = 1e9; const fx = Math.sin(J.face), fz = Math.cos(J.face);
  faiscas.concat(sentinelas.filter(s => !s.caindo), condutores.filter(c => !c.aceso && S.cap === 4 && LISTA()[S.m] && LISTA()[S.m].id === 'motores'), alvosVivos()).forEach(f => { const dx = f.g.position.x - J.x, dz = f.g.position.z - J.z, d = Math.hypot(dx, dz); if (d < 26 && (dx * fx + dz * fz) / d > .2 && d < melhor) { melhor = d; alvo = f; } });
  const g = new T3.Group(); malha(new T3.SphereGeometry(.16, 12, 10), new T3.MeshBasicMaterial({ color: 0xbff4ff }), 0, 0, 0, g);
  g.add(new T3.Mesh(new T3.SphereGeometry(.35, 12, 10), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false })));
  const l = luzPonto(0x62d8ff, 1.6, 6); g.add(l);
  g.position.set(J.x + fx * .6, J.y + 1.05, J.z + fz * .6); scene.add(g);
  linearizar(g); tiros.push({ g, vx: fx * 24, vy: 0, vz: fz * 24, vida: 1.3, alvo });
  const b = jj.userData.bB[1]; b.rotation.x = -1.6; setTimeout(() => b.rotation.x = 0, 180);
};
const FG = new T3.SphereGeometry(.05, 5, 3), FM = {};
const faisca = (x, y, z, cor, vida = .8) => {
  if (particulas.length > 180) return; let mt = FM[cor]; if (!mt) mt = FM[cor] = new T3.MeshBasicMaterial({ color: new T3.Color(cor).convertSRGBToLinear(), transparent: true, blending: T3.AdditiveBlending, depthWrite: false });
  const m = new T3.Mesh(FG, mt); m.position.set(x, y, z); scene.add(m); particulas.push({ m, vx: (rnd() - .5) * 2, vy: rnd() * 2, vz: (rnd() - .5) * 2, vida, max: vida, comp: true });
};
const explosao = (p, cor, n = 26) => { n = Math.min(n, LEVE ? 14 : 24); for (let i = 0; i < n; i++) faisca(p.x, p.y, p.z, cor, .6 + rnd() * .6); };

// ================= INTERAÇÃO =================
let perto = null;
const procuraInteracao = () => {
  perto = null; const E = ctrlEnt();
  const p = passoAtual(); const fimCap = S.cap === 1 ? S.feito : S.cap === 2 ? C2().feito : S.cap === 3 ? C3().feito : S.cap === 4 ? C4().feito : S.cap === 5 ? (C5().feito || MUNDO !== 'oryn') : S.cap === 6 ? (C6().feito || MUNDO !== 'vectra') : S.cap === 7 ? (C7().feito || MUNDO !== 'umbra') : S.cap === 8 ? (C8().feito || MUNDO !== 'aurelia') : S.cap === 9 ? (C9().feito || MUNDO !== 'cronos') : S.cap === 10 ? (C10().feito || MUNDO !== 'limite') : S.cap === 11 ? (C11().feito || MUNDO !== 'quietus') : S.cap === 12 ? (C12().feito || MUNDO !== 'colosso') : fimCap13();
  if (S.cap >= 2 && C2().falha) { if (Math.hypot(J.x - PEDRA.x, J.z - PEDRA.z) < 4.2) perto = { rotulo: 'Recarregar as luvas do K7', acao: recarregaLuvas, pos: [PEDRA.x, PEDRA.z] }; }
  else if (!fimCap && p && p.usar && p.alvo && Math.hypot(E.x - p.alvo[0], E.z - p.alvo[1]) < p.raio) perto = { rotulo: p.rotulo, acao: usarPasso, pos: p.alvo };
  if (!perto && S.cap === 1 && S.m > MISSOES.findIndex(x => x.id === 'pip') && Math.hypot(J.x - objs.pip.x, J.z - objs.pip.z) < 2.4) perto = { rotulo: 'Falar com o Pip', acao: () => dialogo([['Pip', ['Crunch! Ainda tem um pouco de Flocos Estelares. Quer?', 'Na minha terra, ninguém sabe fazer flocos assim. Vocês são gênios!', 'A pedra do morro cantou de novo à noite. Você ouviu?'][Math.floor(rnd() * 3)]]]), pos: [objs.pip.x, objs.pip.z] };
  if (!perto && S.cap === 4 && C4().pip && !voo && C2().cereal === 0 && Math.hypot(J.x - objs.pip.x, J.z - objs.pip.z) < 2.6) perto = { rotulo: 'Pedir Flocos Estelares ao Pip', acao: () => dialogo([['Pip', 'Mais flocos? Tá bom, tá bom… só uma caixa. Crunch.']], () => { C2().cereal += 1; aviso('Você ganhou <b>1 Flocos Estelares</b>.', 2.5); salvar(true); }), pos: [objs.pip.x, objs.pip.z] };
  if (!perto) perto = procuraExtras(E);
  const tq = wrap.classList.contains('toque'); const fala = ui.tDlg.style.display === 'block'; wrap.classList.toggle('falando', fala); if (fala || J.bloq) perto = null;
  if (perto) { const h = `<kbd>${tq ? 'TOQUE' : 'E'}</kbd>${perto.rotulo}`; if (ui.tInt.innerHTML !== h) ui.tInt.innerHTML = h; ui.tInt.style.display = 'flex'; } else ui.tInt.style.display = 'none';
  const bE = $('tbE'); if (bE) { bE.classList.toggle('ativo', !!perto); bE.hidden = !perto; }
  // marcador 3D sobre o objeto + botão preso a ele na tela
  const mk = objs.marcador; if (!mk) return; mk.visible = !!perto && !J.bloq;
  if (perto && perto.pos) { const [x, z] = perto.pos, y = chaoEm(x, z, Math.max(E.y, hgt(x, z)) + 2) + 2.3; mk.position.set(x, y + Math.sin(tempo * 3) * .12, z); mk.rotation.y += .04;
    const v = mk.position.clone(); v.y += .5; v.project(cam); const w = wrap.clientWidth, hh = wrap.clientHeight;
    if (tq) { ui.tInt.classList.add('fixo'); ui.tInt.style.left = '50%'; ui.tInt.style.top = (hh - 24) + 'px'; }
    else if (v.z < 1) { ui.tInt.style.left = clamp((v.x + 1) / 2 * w, 130, w - 130) + 'px'; ui.tInt.style.top = clamp((1 - v.y) / 2 * hh, 90, hh - (tq ? 200 : 90)) + 'px'; } else { ui.tInt.style.left = '50%'; ui.tInt.style.top = '72%'; } }
  else if (perto) { ui.tInt.style.left = '50%'; ui.tInt.style.top = tq ? (wrap.clientHeight - 24) + 'px' : '72%'; }
};
const usarInteracao = () => { if (ui.tDlg.style.display === 'block') { proxFala(); return; } if (perto && !J.bloq) { acao(ctrlEnt(), 'pegar', .8); perto.acao(); } };
const usarPasso = () => {
  const M = LISTA()[S.m];
  if (S.cap === 9) return usarPasso9(M);
  if (S.cap === 10) return;
  if (S.cap === 11) return usarPasso11(M);
  if (S.cap === 12) return usarPasso12(M);
  if (S.cap >= 13) return usarPasso13(M);
  if (S.cap === 8) return usarPasso8(M);
  if (S.cap === 7) return usarPasso7(M);
  if (S.cap === 6) return usarPasso6(M);
  if (S.cap === 5) return usarPasso5(M);
  if (S.cap === 4) return usarPasso4(M);
  if (S.cap === 3) return usarPasso3(M);
  if (S.cap === 2) {
    if (M.id === 'luvas') return cenaLuvas();
    if (M.id === 'pip2') return dialogo([
      ['Pip', 'Minhas cestas! Quer dizer… as cestas de vocês. Crunch.'],
      ['JohnJohn', 'Pip, uns drones estavam roubando as cestas. São do seu povo?'],
      ['Pip', 'Não, não! Esses drones são de quem procura a energia da pedra antiga. Gente ruim. Muito ruim.'],
      ['Pip', 'Tem um drone GRANDE no morro leste, com escudo. Sozinho vocês não quebram.'],
      ['Pip', 'Mas o seu macaco… com Flocos Estelares ele fica forte. Muito forte! Tome duas caixas.'],
    ], () => { C2().cereal += 2; aviso('Você ganhou <b>2 Flocos Estelares</b>. Com o K7, aperte <b>R</b> para comer.', 4); avanca(); });
    return;
  }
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

// ================= CAPÍTULO 2 — O SEGREDO DE K7 =================
// K7: personagem jogável (pelúcia → macaco real com as luvas), super salto, bananas tecnológicas, Flocos Estelares.
const K = { x: 0, z: 10, y: 0, vy: 0, face: Math.PI, chao: true, vel: 0, anda: 0, vida: 100, energia: 100, forca: 0, bloq: false, tonto: 0, cd: 0 };
let controle = 'J'; // 'J' JohnJohn · 'K' K7
let k7Mundo = null; // grupo do K7 fora da mochila
const novoC2 = () => ({ k7real: false, telhado: false, cestas: 0, drones: [0, 0], cereal: 0, mae: 3, maeFeito: false, falha: false, ctrl: 'J', armadilhas: [0, 0, 0], K: null, feito: false, missaoAntes: -1 });
const C2 = () => S.c2 || (S.c2 = novoC2());
const ctrlEnt = () => (S && S.cap >= 2 && C2().k7real && !C2().falha && controle === 'K') ? K : J;
const LISTA = () => (S.cap === 15 ? MISSOES15 : S.cap === 14 ? MISSOES14 : S.cap === 13 ? MISSOES13 : S.cap === 12 ? MISSOES12 : S.cap === 11 ? MISSOES11 : S.cap === 10 ? MISSOES10 : S.cap === 9 ? MISSOES9 : S.cap === 8 ? MISSOES8 : S.cap === 7 ? MISSOES7 : S.cap === 6 ? MISSOES6 : S.cap === 5 ? MISSOES5 : S.cap === 4 ? MISSOES4 : S.cap === 3 ? MISSOES3 : S.cap === 2 ? MISSOES2 : MISSOES);
const CAB2 = { x: -2, z: -24 }, BAU = { x: 1.6, z: -19.4 }, TELHADO = { x: 15, z: -12 }, MAE = { x: 34, z: 52 };
const ARMADILHAS = [[-14, 23], [25, 58], [30, 46]];

const MISSOES2 = [
  { id: 'luvas', nome: 'O baú da cabana grande', passos: [{ txt: 'Algo brilha perto da cabana grande. Vá ver o que é', alvo: [BAU.x, BAU.z], raio: 2.6, usar: true, rotulo: 'Abrir o baú antigo' }] },
  { id: 'telhado', nome: 'O super salto', passos: [{ txt: 'Troque para o K7 (<b>C</b>) e use o <b>super salto</b> (Espaço) para pegar a cesta no telhado', alvo: [TELHADO.x, TELHADO.z] }] },
  { id: 'drones', nome: 'Os drones coletores', passos: [{ txt: 'Dois drones levaram cestas! Com o K7, derrube-os com as <b>bananas</b> (clique ou <b>F</b>) e pegue as cestas', alvo: null }] },
  { id: 'pip2', nome: 'Conselho do Pip', passos: [{ txt: 'Leve as cestas para o Pip, no lago', alvo: [-46, 46], raio: 2.6, usar: true, rotulo: 'Falar com o Pip' }] },
  { id: 'mae', nome: 'O Coletor-Mãe', passos: [{ txt: 'O drone grande está no morro leste. Coma os <b>Flocos Estelares</b> (<b>R</b>) e quebre o escudo dele com as bananas', alvo: [MAE.x, MAE.z] }] },
];

// ---------- modelos do capítulo ----------
const texPeloEsc = () => texPelo('#3b2a1f', '#241811');
const k7RealProcedural = () => { // reserva, caso o arquivo k7_real não exista
  const g = k7Pelucia(4.4); g.traverse(o => { if (o.isMesh && o.material && o.material.map) { o.material = o.material.clone(); o.material.map = texPeloEsc(); } });
  return g;
};
const luvasMalha = () => {
  const g = new T3.Group();
  [-1, 1].forEach(s => { const l = new T3.Group(); malha(new T3.BoxGeometry(.16, .12, .2), mat(0xd9a520, { metalness: .8, roughness: .3 }), 0, 0, 0, l); malha(new T3.SphereGeometry(.04, 10, 8), brilho(0x62d8ff, 2), 0, .07, .04, l); l.position.x = s * .14; g.add(l); });
  return g;
};
const montarK7Mundo = () => {
  const g = new T3.Group(); g.visible = false; scene.add(g);
  const pel = new T3.Group(); g.add(pel); // pelúcia fora da mochila
  const real = new T3.Group(); real.visible = false; g.add(real);
  const realProc = k7RealProcedural(); real.add(realProc);
  const aura = new T3.Mesh(new T3.TorusGeometry(1.3, .05, 8, 48), new T3.MeshBasicMaterial({ color: 0xffc83c, transparent: true, opacity: 0, depthWrite: false })); aura.rotation.x = Math.PI / 2; aura.position.y = .05; g.add(aura);
  const luz = luzPonto(0xffc83c, 0, 8); luz.position.y = 2; g.add(luz);
  k7Mundo = { g, pel, real, realProc, aura, luz };
};
// onde está o K7: 'mochila' · 'chao' (pelúcia no chão) · 'real'
const k7Lugar = onde => {
  const u = jj.userData, plush = GLB.k7P ? GLB.k7P.g : u.k7;
  if (onde === 'mochila') { k7Mundo.g.visible = false; if (plush.parent !== u.A) u.A.add(plush); plush.visible = true; trocaVisual(); return; }
  k7Mundo.g.visible = true;
  if (onde === 'chao') { k7Mundo.pel.add(plush); plush.visible = true; plush.position.set(0, 0, 0); plush.rotation.set(0, 0, 0); plush.scale.setScalar(GLB.k7P ? 1 : .62); k7Mundo.pel.visible = true; k7Mundo.real.visible = false; }
  if (onde === 'real') { k7Mundo.pel.visible = false; k7Mundo.real.visible = true; }
  trocaVisual();
};

// ---------- telhados (dá para subir com o super salto) ----------
const telhadoY = (b, x, z) => { const cs = Math.cos(-b.rot), sn = Math.sin(-b.rot); const lx = (x - b.x) * cs - (z - b.z) * sn, lz = (x - b.x) * sn + (z - b.z) * cs; const ex = 3.25 * b.s, ez = 2.67 * b.s; const f = Math.max(Math.abs(lx) / ex, Math.abs(lz) / ez); if (f > 1) return null; return b.base + b.s * (2.95 + 2.4 * (1 - f)); };
const chaoEm = (x, z, y) => { let h = hgt(x, z); for (const b of caixas) { if (b.parede) continue; if (b.topo !== undefined) { if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2 && y >= b.topo - .45 && b.topo > h) h = b.topo; continue; } if (b.base === undefined) continue; const ty = telhadoY(b, x, z); if (ty !== null && y >= ty - .45 && ty > h) h = ty; } return h; };

// ---------- movimento genérico (JohnJohn ou K7) ----------
const moveEnt = (E, ang, alvoV, dt) => {
  E.vel = lerp(E.vel, alvoV, clamp(dt * 10, 0, 1));
  if (ang !== null) { let df = ang - E.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; E.face += df * clamp(dt * (E === K ? 7 : 12), 0, 1); }
  if (E.vel > .01) { const [nx, nz] = colide(E.x + Math.sin(E.face) * E.vel * dt, E.z + Math.cos(E.face) * E.vel * dt, E.y);
    if (E === K && k7Gigante() && cabinas.some(cb => { const [lx, lz] = mundo2loc(cb, nx, nz); return Math.abs(lx) < 3.6 && Math.abs(lz) < 3.1; })) { E.vel = 0; if (E === ctrlEnt() && msgT <= 0) aviso('O K7 é grande demais para entrar na cabana. Troque para o <b>JohnJohn</b> (C).', 2.5); }
    else { E.x = nx; E.z = nz; } }
  const ch = chaoEm(E.x, E.z, E.y); E.vy -= (MUNDO === 'limite' ? 11 : 24) * dt; E.y += E.vy * dt; if (E.y <= ch) { if (!E.chao && E.vy < -6) som('passo'); E.y = ch; E.vy = 0; E.chao = true; } else if (E.y > ch + .05) E.chao = false;
};
// o K7 de verdade é um gigante (duas vezes o JohnJohn): não cabe nas cabanas
const k7Gigante = () => !!(k7Mundo && k7Mundo.real && k7Mundo.real.visible);
// quem não está sendo controlado segue o outro
const segue = (E, alvo, dt) => {
  if (E === K && dentroCab && k7Gigante()) { const [px, pz] = loc2mundo(dentroCab, 0, 5.2); const d0 = Math.hypot(px - E.x, pz - E.z); if (d0 > 1.3) moveEnt(E, Math.atan2(px - E.x, pz - E.z), clamp(d0 * 1.6, 1.5, 6), dt); else moveEnt(E, null, 0, dt); return; } // espera na porta
  const tras = 3, ladoS = E === K ? 2.2 : -2.2, bx = alvo.x - Math.sin(alvo.face) * tras + Math.cos(alvo.face) * ladoS, bz = alvo.z - Math.cos(alvo.face) * tras - Math.sin(alvo.face) * ladoS;
  const d = Math.hypot(bx - E.x, bz - E.z);
  if (d > 35) { E.x = bx; E.z = bz; E.y = chaoEm(bx, bz, 99); }
  if (d > 1.3) moveEnt(E, Math.atan2(bx - E.x, bz - E.z), d > 6 ? 8 : clamp(d * 1.6, 1.5, 4.6), dt);
  else { moveEnt(E, null, 0, dt); let df = alvo.face - E.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; E.face += df * dt * 2; }
  if (E === K && alvo.y > E.y + 1.2 && E.chao && d < 4) { E.vy = 16; E.chao = false; } // o K7 pula atrás
};
const trocar = () => {
  if (!(S.cap >= 2 && C2().k7real && !C2().falha)) { if (S.cap >= 2 && C2().falha) aviso('As luvas do K7 estão sem energia. Leve-o até a pedra antiga.', 3); return; }
  if (J.bloq || trans) return;
  controle = controle === 'J' ? 'K' : 'J'; C2().ctrl = controle; const E = ctrlEnt(); camS.yaw = E.face + Math.PI;
  aviso(controle === 'K' ? 'Agora você controla o <b>K7</b>. Espaço = super salto · clique/F = banana · R = Flocos Estelares' : 'Agora você controla o <b>JohnJohn</b>.', 3.5);
};

// ---------- cesta do telhado, drones, coletor-mãe, armadilhas, cereal ----------
const cestaMalha = () => { const c = new T3.Group(); malha(new T3.CylinderGeometry(.32, .25, .3, 14, 1, true), mat(0xb98a4a, { side: T3.DoubleSide }), 0, .15, 0, c); malha(new T3.CircleGeometry(.25, 14), mat(0x8a6234), 0, .01, 0, c).rotation.x = -Math.PI / 2; malha(new T3.TorusGeometry(.3, .025, 6, 20, Math.PI), mat(0x8a6234), 0, .3, 0, c); return c; };
const droneMalha = (esc = 1, cor = 0x2b2f3a) => {
  const g = new T3.Group();
  malha(new T3.CylinderGeometry(.55, .65, .22, 20), mat(cor, { metalness: .7, roughness: .35 }), 0, 0, 0, g);
  malha(new T3.SphereGeometry(.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1a1d24, { metalness: .8, roughness: .2 }), 0, .1, 0, g);
  const olho = malha(new T3.SphereGeometry(.1, 12, 8), brilho(0xff3b3b, 2.4), 0, -.02, .6, g);
  const rot = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const b = malha(new T3.BoxGeometry(.7, .05, .07), mat(0x444a56, { metalness: .6 }), Math.cos(a) * .7, .05, Math.sin(a) * .7, g); b.rotation.y = -a; const r = malha(new T3.CylinderGeometry(.28, .28, .02, 16), new T3.MeshStandardMaterial({ color: 0x9aa3b5, transparent: true, opacity: .35 }), Math.cos(a) * 1.05, .1, Math.sin(a) * 1.05, g); rot.push(r); }
  const luz = luzPonto(0xff3b3b, .8, 6); luz.position.set(0, -.2, .5); g.add(luz);
  g.scale.setScalar(esc); g.userData = { olho, rot };
  return g;
};
let drones = [], mae = null, bananas = [], orbes = [], coletaveis = [], cereais = [], armadilhas = [];
const criaCap2 = () => {
  const c2 = C2();
  // baú e luvas
  const bau = new T3.Group(); const mm = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .8 });
  malha(new T3.BoxGeometry(1.1, .55, .7), mm, 0, .28, 0, bau); const tampa = new T3.Group(); tampa.position.set(0, .56, -.35); bau.add(tampa); malha(new T3.BoxGeometry(1.12, .14, .72), mm, 0, .07, .36, tampa);
  [-.45, .45].forEach(x => malha(new T3.BoxGeometry(.06, .58, .74), mat(0xb08d3c, { metalness: .7 }), x, .29, 0, bau));
  const luvas = luvasMalha(); luvas.position.set(0, .62, 0); bau.add(luvas); const lb = luzPonto(0x62d8ff, 1.2, 5); lb.position.y = 1; bau.add(lb);
  bau.position.set(BAU.x, hgt(BAU.x, BAU.z), BAU.z); bau.rotation.y = .1; scene.add(bau); colisores.push({ x: BAU.x, z: BAU.z, r: .6 });
  objs.bau = { g: bau, tampa, luvas, luz: lb };
  if (c2.k7real) { luvas.visible = false; lb.intensity = 0; tampa.rotation.x = -1.6; }
  // cesta no telhado
  const b = caixas.find(c => c.teto && Math.hypot(c.x - TELHADO.x, c.z - TELHADO.z) < 1); const cy = telhadoY(b, TELHADO.x, TELHADO.z);
  const ct = cestaMalha(); ct.position.set(TELHADO.x, cy - .05, TELHADO.z); scene.add(ct); objs.cestaTelhado = ct; ct.visible = !c2.telhado;
  // armadilhas de banana natural (sem brilho)
  armadilhas = ARMADILHAS.map(([x, z], i) => { const g = new T3.Group(); for (let k = 0; k < 4; k++) { const ban = malha(new T3.TorusGeometry(.16, .045, 6, 12, Math.PI * .8), mat(0xf2d64b, { roughness: .6 }), Math.cos(k * 1.6) * .18, .06, Math.sin(k * 1.6) * .18, g); ban.rotation.set(Math.PI / 2, 0, k); } g.position.set(x, hgt(x, z), z); scene.add(g); g.visible = !c2.armadilhas[i]; return { x, z, g, i }; });
  // cereais espalhados
  cereais = [[-30, 10], [10, 40], [40, 60]].map(([x, z]) => { const g = new T3.Group(); malha(new T3.BoxGeometry(.3, .4, .12), [mat(0x1d3fa8), mat(0x1d3fa8), mat(0x1d3fa8), mat(0x1d3fa8), new T3.MeshStandardMaterial({ map: texCereal() }), mat(0x1d3fa8)], 0, .35, 0, g); const l = luzPonto(0xffd23f, .7, 3); l.position.y = .6; g.add(l); g.position.set(x, hgt(x, z), z); scene.add(g); return { x, z, g, pego: false }; });
  if (c2.cerealPegos) c2.cerealPegos.forEach(i => { cereais[i].pego = true; cereais[i].g.visible = false; });
  linearizar(scene);
};
const criaDrones = () => {
  drones.forEach(d => scene.remove(d.g)); drones = [];
  [[-22, 30, 7], [-34, 38, 6]].forEach(([x, z, r], i) => {
    if (C2().drones[i]) return;
    const g = droneMalha(1); const cesta = cestaMalha(); cesta.position.y = -.75; cesta.scale.setScalar(.8); g.add(cesta);
    const cabo = malha(new T3.CylinderGeometry(.01, .01, .5, 4), mat(0x222222), 0, -.35, 0, g);
    g.position.set(x, hgt(x, z) + 4, z); scene.add(g); linearizar(g);
    drones.push({ g, i, cx: x, cz: z, r, fase: i * 2, caindo: false, vy: 0 });
  });
};
const criaMae = () => {
  if (mae) scene.remove(mae.g); if (C2().maeFeito) { mae = null; return; }
  const g = droneMalha(2.4, 0x3a1f24);
  const esc = new T3.Mesh(new T3.SphereGeometry(2.4, 32, 20), new T3.MeshStandardMaterial({ color: 0x62a8ff, transparent: true, opacity: .18, emissive: 0x2a6cff, emissiveIntensity: .5, depthWrite: false, side: T3.DoubleSide }));
  g.add(esc); for (let k = 0; k < 5; k++) { const c = cestaMalha(); c.position.set(Math.cos(k * 1.25) * .6, -.9, Math.sin(k * 1.25) * .6); c.scale.setScalar(.7); g.add(c); }
  g.position.set(MAE.x, hgt(MAE.x, MAE.z) + 5, MAE.z); scene.add(g); linearizar(g);
  mae = { g, esc, hp: C2().mae, tiroT: 2, flash: 0 };
};
const comeCereal = () => {
  const c2 = C2(); if (ctrlEnt() !== K) { aviso('Os Flocos Estelares são para o K7. Troque com <b>C</b>.', 2.5); return; }
  if (c2.cereal <= 0) { aviso('Sem Flocos Estelares. Procure caixas azuis brilhando ou peça ao Pip.', 3); return; }
  c2.cereal--; acao(K, 'pegar', .7); K.forca = 20; K.vida = 100; K.energia = 100; som('ok'); explosao(new T3.Vector3(K.x, K.y + 1, K.z), 0xffd23f, 30);
  aviso('<b>Crunch!</b> Força ×3, salto maior e energia cheia por 20 segundos.', 3); salvar(true);
};
const lancaBanana = () => {
  if (ctrlEnt() !== K || K.bloq || J.bloq) return;
  if (K.cd > 0) return; if (K.energia < 10) { aviso('O K7 está sem energia. Espere um pouco ou coma Flocos Estelares (R).', 2); return; }
  K.cd = .8; K.energia -= 10; som('tiro'); acao(K, 'arremesso', .55);
  let alvo = null, melhor = 1e9; const fx = Math.sin(K.face), fz = Math.cos(K.face);
  const cand = drones.filter(d => !d.caindo).map(d => ({ obj: d, p: d.g.position })); if (mae) cand.push({ obj: mae, p: mae.g.position }); sentinelas.filter(s => !s.caindo).forEach(s => cand.push({ obj: s, p: s.g.position })); alvosVivos().forEach(c => cand.push({ obj: c, p: c.g.position }));
  cand.forEach(c => { const dx = c.p.x - K.x, dz = c.p.z - K.z, d = Math.hypot(dx, dz); if (d < 34 && (dx * fx + dz * fz) / d > -.2 && d < melhor) { melhor = d; alvo = c.obj; } });
  const g = new T3.Group(); const b = malha(new T3.TorusGeometry(.17, .055, 8, 16, Math.PI * .85), new T3.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb400, emissiveIntensity: 1.2, roughness: .4 }), 0, 0, 0, g); b.rotation.x = Math.PI / 2;
  const l = luzPonto(0xffc83c, 1.4, 5); g.add(l); g.position.set(K.x + fx * 1.2, K.y + 2.4, K.z + fz * 1.2); scene.add(g); linearizar(g);
  bananas.push({ g, b, vx: fx * 18, vy: 6, vz: fz * 18, vida: 2.2, alvo, forte: K.forca > 0 });
};
const onda = (p, cor) => { const r = new T3.Mesh(new T3.RingGeometry(.2, .45, 40), new T3.MeshBasicMaterial({ color: cor, transparent: true, opacity: .9, side: T3.DoubleSide, depthWrite: false, blending: T3.AdditiveBlending })); r.position.copy(p); r.lookAt(cam.position); scene.add(r); particulas.push({ m: r, vx: 0, vy: 0, vz: 0, vida: .55, max: .55, cresce: 9 }); const l = luzPonto(cor, 4, 12); l.position.copy(p); scene.add(l); setTimeout(() => scene.remove(l), 160); };
const explodeBanana = (bn, p) => {
  explosao(p, 0xffd84a, 36); onda(p, 0xffc83c); som('bum');
  drones.forEach(d => { if (!d.caindo && d.g.position.distanceTo(p) < 3.2) { d.caindo = true; d.vy = 2; aviso('Drone derrubado!', 1.6); } });
  sentinelas.forEach(s => { if (s.g.position.distanceTo(p) < 3.2) derrubaSentinela(s); });
  alvosVivos().forEach(c => { if (c.g.position.distanceTo(p) < 3.4) derruba(c); });
  if (mae && mae.g.position.distanceTo(p) < 4.2) {
    if (!bn.forte) { mae.flash = .4; aviso('O <b>escudo</b> bloqueou! Coma os <b>Flocos Estelares</b> (R) para ficar forte.', 3); }
    else { mae.hp--; C2().mae = mae.hp; mae.flash = .6; explosao(mae.g.position, 0x62a8ff, 50); aviso(mae.hp > 0 ? `Escudo rachando! (${3 - mae.hp}/3)` : 'O Coletor-Mãe caiu!', 2.2); if (mae.hp <= 0) derrubaMae(); salvar(true); }
  }
};
const derrubaMae = () => {
  const p = mae.g.position.clone(); explosao(p, 0xff7a3c, 80); onda(p, 0xff7a3c); som('bum'); scene.remove(mae.g); mae = null; C2().maeFeito = true;
  // emblema misterioso no chão
  const em = new T3.Group(); malha(new T3.CylinderGeometry(.35, .35, .05, 24), mat(0x16161c, { metalness: .8 }), 0, .03, 0, em); malha(new T3.TorusGeometry(.22, .03, 6, 3), brilho(0xff3b3b, 2), 0, .07, 0, em).rotation.x = Math.PI / 2;
  em.position.set(p.x, hgt(p.x, p.z), p.z); scene.add(em); linearizar(em);
  setTimeout(() => dialogo([
    ['JohnJohn', 'Ele caiu! E soltou… um símbolo. Um triângulo vermelho dentro de um círculo.'],
    ['K7', 'Uuh… uuh! (o K7 cheira o emblema e faz cara feia)'],
    ['JohnJohn', 'Isso não é do Pip. Alguém está mandando esses drones atrás de alguma coisa aqui na Terra.'],
    ['JohnJohn', 'Pelo menos as cestas voltaram. Mas eu quero saber quem está por trás disso, K7.'],
  ], concluiCap2), 1200);
};
const concluiCap2 = () => {
  C2().feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 2 CONCLUÍDO · CHECKPOINT SALVO</div><h2>O Segredo de K7</h2>
    <ul>
      <li><i>🔎</i><b>Descoberto:</b> o K7 é muito mais que uma pelúcia: as luvas antigas o transformam num macaco de verdade.</li>
      <li><i>⚡</i><b>Habilidades:</b> super salto, bananas tecnológicas, Flocos Estelares (força ×3) e troca de personagem (C).</li>
      <li><i>❓</i><b>Mistério:</b> quem envia os drones com o emblema do triângulo vermelho?</li>
      <li><i>➡</i><b>Próximo:</b> Capítulo 3 — Os Segredos Escondidos da Terra.</li>
    </ul>
    <button class="t-btn" id="tc3">Começar o Capítulo 3</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button>
    <button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc3').onclick = iniciaCap3;
  $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); };
  $('tcM').onclick = () => sair();
};
const iniciaCap2 = () => {
  ampInicio('terra', 2, 3);
  S.cap = 2; S.m = 0; S.passo = 0; S.c2 = novoC2(); controle = 'J';
  fechaCartao(); criaCap2(); salvar(true);
  titulo('CAPÍTULO 2', 'O Segredo de K7', 3.4);
  setTimeout(() => dialogo([
    ['JohnJohn', 'Desde a pedra, o K7 está… diferente. Juro que ele mexeu a orelha.'],
    ['JohnJohn', 'E tem um brilho azul vindo da cabana grande. Vamos ver, parceiro.'],
  ], () => { atualizaObjetivo(); iniciaMissao(); }), 900);
};
// cena das luvas: pelúcia sai da mochila, veste as luvas e vira macaco real
let cena = null;
const cenaLuvas = () => {
  J.bloq = true; cinema(true); objs.bau.tampa.rotation.x = -1.6; som('ok');
  dialogo([['JohnJohn', 'Um baú antigo… e tem duas luvas douradas brilhando aqui dentro!']], () => {
    J.bloq = true; k7Lugar('chao');
    const ini = { x: J.x - Math.sin(J.face) * .4, z: J.z - Math.cos(J.face) * .4, y: J.y + 1 };
    K.x = ini.x; K.z = ini.z; K.face = Math.atan2(BAU.x - ini.x, BAU.z - ini.z);
    cena = { t: 0, ini, fim: { x: BAU.x, z: BAU.z, y: hgt(BAU.x, BAU.z) + .62 }, fase: 'pulo', trocou: false };
  });
};
const passoCena = dt => {
  if (!cena) return; cena.t += dt; const c = cena;
  if (c.fase === 'pulo') { const k = clamp(c.t / 1.3, 0, 1); K.x = lerp(c.ini.x, c.fim.x, k); K.z = lerp(c.ini.z, c.fim.z, k); K.y = lerp(c.ini.y, c.fim.y, k) + Math.sin(k * Math.PI) * 1.2; K.face = Math.atan2(c.fim.x - c.ini.x, c.fim.z - c.ini.z);
    if (k >= 1) { c.fase = 'fala'; dialogo([['JohnJohn', 'K7?! Você… pulou da mochila sozinho?!'], ['K7', '(o macaquinho de pelúcia encosta nas luvas… e elas grudam nas mãos dele)']], () => { c.fase = 'trans'; c.t = 0; som('trans'); }); } }
  if (c.fase === 'trans') { const k = c.t / 3; objs.bau.luvas.visible = false; objs.bau.luz.intensity = 0;
    k7Mundo.luz.intensity = 4 * Math.sin(clamp(k, 0, 1) * Math.PI); k7Mundo.aura.material.opacity = .8 * Math.sin(clamp(k, 0, 1) * Math.PI); k7Mundo.aura.scale.setScalar(1 + k * 3);
    if (rnd() < .8) faisca(K.x + (rnd() - .5) * 1.2, K.y + rnd() * 1.4, K.z + (rnd() - .5) * 1.2, 0xffc83c, .9);
    k7Mundo.g.rotation.y = K.face + ease(clamp(c.t / 2.2, 0, 1)) * Math.PI * 2;
    if (c.trocou) k7Mundo.real.scale.setScalar(lerp(.3, 1, ease(clamp((k - .55) / .4, 0, 1)))); // cresce até virar um gigante
    if (!c.trocou && k > .55) { c.trocou = true; k7Lugar('real'); K.x = BAU.x + 2.4; K.z = BAU.z + 2.4; K.y = hgt(K.x, K.z); ui.tFlash.style.transition = 'none'; ui.tFlash.style.opacity = .85; requestAnimationFrame(() => { ui.tFlash.style.transition = 'opacity .7s'; ui.tFlash.style.opacity = 0; }); }
    if (k >= 1) { cena = null; k7Mundo.real.scale.setScalar(1); k7Mundo.luz.intensity = 0; k7Mundo.aura.material.opacity = 0; k7Mundo.g.rotation.y = 0; cinema(false); K.face = Math.atan2(J.x - K.x, J.z - K.z);
      C2().k7real = true; ['troca', 'salto', 'banana'].forEach(p => { if (!S.poderes.includes(p)) S.poderes.push(p); });
      titulo('K7 DESPERTOU', 'Um macaco gigante de verdade', 3);
      dialogo([['K7', 'UUH-UUH-AAH! (o K7 bate no peito e mostra as luvas brilhando)'], ['JohnJohn', 'Você é DE VERDADE! E… GIGANTE! Você ficou duas vezes maior que eu!'], ['JohnJohn', 'E essas luvas brilham igual à pedra do morro…'], ['JohnJohn', 'Olha: tem uma cesta de piquenique lá no telhado. Aposto que você alcança!']], () => { J.bloq = false; avanca(); }); } }
};
// armadilha: K7 escorrega numa banana natural e volta a ser pelúcia
const caiArmadilha = a => {
  const c2 = C2(); c2.armadilhas[a.i] = 1; a.g.visible = false; c2.falha = true; c2.missaoAntes = S.m; som('bum');
  explosao(new T3.Vector3(K.x, K.y + .6, K.z), 0x9a9a9a, 24); controle = 'J'; c2.ctrl = 'J';
  k7Lugar('mochila'); camS.yaw = J.face + Math.PI;
  dialogo([['K7', 'Uuh?! (o K7 pisa numa banana comum, escorrega… e as luvas apagam)'], ['JohnJohn', 'K7! Você voltou a ser pelúcia! As luvas ficaram sem energia…'], ['JohnJohn', 'A pedra antiga recarregou a minha energia. Vou te levar até lá!']], () => { atualizaObjetivo(); salvar(true); });
};
const recarregaLuvas = () => {
  J.bloq = true; som('trans'); const o = objs.pedra; o.luz.intensity = 6; setTimeout(() => o.luz.intensity = 3, 900);
  k7Lugar('real'); K.x = J.x + 1.4; K.z = J.z + 1.4; K.y = hgt(K.x, K.z); K.vida = 100; K.energia = 100;
  explosao(new T3.Vector3(K.x, K.y + .8, K.z), 0xffc83c, 40); onda(new T3.Vector3(K.x, K.y + .8, K.z), 0xffc83c);
  C2().falha = false; dialogo([['K7', 'UUH-AAH! (as luvas acendem de novo)'], ['JohnJohn', 'Agora cuidado: banana sem brilho é armadilha!']], () => { J.bloq = false; atualizaObjetivo(); salvar(true); });
};
// atualização do capítulo 2 (chamada todo quadro)
const atualizaCap2 = dt => {
  if (S.cap < 2) return; const c2 = C2(), E = ctrlEnt();
  passoCena(dt);
  K.cd = Math.max(0, K.cd - dt); if (K.forca > 0) K.forca -= dt; if (!K.bloq) K.energia = Math.min(100, K.energia + dt * 9);
  // K7 no mundo
  if (k7Mundo.g.visible) {
    k7Mundo.g.position.set(K.x, K.y, K.z); if (!cena || cena.fase !== 'trans') k7Mundo.g.rotation.y = K.face;
    K.anda += dt * K.vel * 1.05; const amp = clamp(K.vel / 8, 0, 1); // passos largos e pesados de gigante
    const r = GLB.k7R && GLB.k7R.rig; if (k7Mundo.real.visible && r) { poseAndar(r, K.anda, amp, !K.chao); poseAcao(r, K, dt); }
    else if (k7Mundo.real.visible) k7Mundo.real.position.y = Math.abs(Math.sin(K.anda)) * .06 * amp;
    if (K.forca > 0) { k7Mundo.aura.material.opacity = .35 + Math.sin(tempo * 8) * .15; k7Mundo.aura.rotation.z += dt * 3; k7Mundo.luz.intensity = 1.6; }
    else if (!cena) { k7Mundo.aura.material.opacity = 0; k7Mundo.luz.intensity = 0; }
  }
  // cesta do telhado
  if (!c2.telhado && objs.cestaTelhado && E === K && objs.cestaTelhado.position.distanceTo(new T3.Vector3(K.x, K.y + .5, K.z)) < 1.6) {
    c2.telhado = true; objs.cestaTelhado.visible = false; som('pega'); explosao(objs.cestaTelhado.position, 0xffd84a, 20);
    dialogo([['JohnJohn', 'Isso, K7! Que salto!'], ['JohnJohn', 'Ei… olha lá perto do lago. Dois drones carregando cestas! Não são do Pip.'], ['JohnJohn', 'Joga uma banana neles!']], () => { avanca(); });
  }
  // drones
  drones.forEach(d => { const dt = dtE; const g = d.g; d.g.userData.rot.forEach(r => r.rotation.y += dt * 30);
    if (!d.caindo) { d.fase += dt * .5; g.position.x = d.cx + Math.cos(d.fase) * d.r; g.position.z = d.cz + Math.sin(d.fase) * d.r; g.position.y = hgt(g.position.x, g.position.z) + 4 + Math.sin(d.fase * 3) * .4; g.rotation.y = -d.fase; }
    else { d.vy -= 12 * dt; g.position.y += d.vy * dt; g.rotation.z += dt * 5; const ch = hgt(g.position.x, g.position.z);
      if (g.position.y < ch + .3) { explosao(g.position, 0xff7a3c, 30); onda(g.position, 0xff7a3c); som('bum'); scene.remove(g); c2.drones[d.i] = 1;
        const ct = cestaMalha(); ct.position.set(g.position.x, ch, g.position.z); scene.add(ct); linearizar(ct); coletaveis.push({ g: ct, tipo: 'cesta' }); d.morto = true; salvar(true); } } });
  drones = drones.filter(d => !d.morto);
  coletaveis = coletaveis.filter(c => { c.g.rotation.y += dt; const pe = [J, K].some(e => Math.hypot(e.x - c.g.position.x, e.z - c.g.position.z) < (e === K && k7Gigante() ? 2.4 : 1.4) && (e === J || k7Mundo.g.visible));
    if (pe) { scene.remove(c.g); c2.cestas++; som('pega'); acao(ctrlEnt(), 'pegar', .8); aviso(`Cesta recuperada! (${c2.cestas}/2)`, 2); atualizaObjetivo(); if (c2.cestas >= 2 && LISTA()[S.m] && LISTA()[S.m].id === 'drones') dialogo([['JohnJohn', 'As duas cestas! Vamos levar pro Pip. Ele deve saber de onde vêm esses drones.']], avanca); salvar(true); return false; } return true; });
  // cereais
  cereais.forEach((c, i) => { if (c.pego) return; c.g.rotation.y += dt; if ([J, K].some(e => Math.hypot(e.x - c.x, e.z - c.z) < 1.3 && (e === J || k7Mundo.g.visible))) { c.pego = true; c.g.visible = false; c2.cereal++; acao(ctrlEnt(), 'pegar', .8); (c2.cerealPegos = c2.cerealPegos || []).push(i); som('pega'); aviso(`Flocos Estelares! (você tem ${c2.cereal}) · K7 come com <b>R</b>`, 3); salvar(true); } });
  // armadilhas
  if (E === K && !c2.falha) armadilhas.forEach(a => { if (!c2.armadilhas[a.i] && Math.hypot(K.x - a.x, K.z - a.z) < .95 && K.chao) caiArmadilha(a); });
  // coletor-mãe
  if (mae) { const dt = dtE; const g = mae.g; g.userData.rot.forEach(r => r.rotation.y += dt * 25); g.position.y = hgt(MAE.x, MAE.z) + 5 + Math.sin(tempo) * .5; g.rotation.y += dt * .3;
    mae.esc.material.opacity = .18 + (mae.flash > 0 ? .5 : 0) - (3 - mae.hp) * .04; mae.flash = Math.max(0, mae.flash - dt);
    const d = Math.hypot(E.x - g.position.x, E.z - g.position.z);
    if (d < 28 && !J.bloq) { mae.tiroT -= dt; if (mae.tiroT < 0) { mae.tiroT = 2.6; const o = new T3.Mesh(new T3.SphereGeometry(.25, 10, 8), new T3.MeshBasicMaterial({ color: 0xff3b3b })); o.position.copy(g.position).setY(g.position.y - .6); scene.add(o); const ad = new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(9); orbes.push({ m: o, v: ad, vida: 4 }); } } }
  orbes = orbes.filter(o => { const dt = dtE; o.vida -= dt; o.m.position.addScaledVector(o.v, dt); if (rnd() < .5) faisca(o.m.position.x, o.m.position.y, o.m.position.z, 0xff3b3b, .3);
    const hit = [J, K].find(e => (e === J || k7Mundo.g.visible) && o.m.position.distanceTo(new T3.Vector3(e.x, e.y + 1, e.z)) < .8);
    if (hit && DIFICIL()) danoD(hit, 22, hit === J ? 'JohnJohn foi atingido!' : 'O K7 foi atingido!');
    else if (hit) { if (hit === K) { K.vida -= 15; aviso('O K7 foi atingido!', 1.2); if (K.vida <= 0) { K.vida = 100; K.x -= Math.sin(K.face) * 8; K.z -= Math.cos(K.face) * 8; aviso('O K7 ficou tonto e recuou. Coma os Flocos (R) antes de voltar!', 3); } } else if (escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); } else { J.energia = Math.max(0, J.energia - 20); aviso('JohnJohn foi atingido!', 1.2); } som('bum'); }
    if (hit || o.vida <= 0 || o.m.position.y < hgt(o.m.position.x, o.m.position.z)) { scene.remove(o.m); return false; } return true; });
  // bananas
  bananas = bananas.filter(bn => { bn.vida -= dt; bn.b.rotation.z += dt * 14;
    const alvoP = bn.alvo && (bn.alvo.g ? (bn.alvo.hy !== undefined ? bn.alvo.g.position.clone().setY(bn.alvo.g.position.y + bn.alvo.hy) : bn.alvo.g.position) : null); const vivo = bn.alvo && (bn.alvo === mae ? !!mae : !bn.alvo.caindo);
    if (alvoP && vivo) { const dx = alvoP.x - bn.g.position.x, dy = alvoP.y - bn.g.position.y, dz = alvoP.z - bn.g.position.z, d = Math.hypot(dx, dy, dz); bn.vx = lerp(bn.vx, dx / d * 22, dt * 5); bn.vy = lerp(bn.vy, dy / d * 22, dt * 5); bn.vz = lerp(bn.vz, dz / d * 22, dt * 5); if (d < (bn.alvo === mae ? 2.6 : .9)) { explodeBanana(bn, bn.g.position.clone()); scene.remove(bn.g); return false; } }
    else bn.vy -= 14 * dt;
    bn.g.position.x += bn.vx * dt; bn.g.position.y += bn.vy * dt; bn.g.position.z += bn.vz * dt; if (rnd() < .6) faisca(bn.g.position.x, bn.g.position.y, bn.g.position.z, 0xffd84a, .3);
    if (bn.vida <= 0 || bn.g.position.y < hgt(bn.g.position.x, bn.g.position.z)) { explodeBanana(bn, bn.g.position.clone()); scene.remove(bn.g); return false; } return true; });
  // missão de recuperação: objetivo especial
  // HUD do K7
  const hk = $('tK7'); if (hk) { const mostra = c2.k7real; hk.style.display = mostra ? 'block' : 'none'; if (mostra) hk.innerHTML = c2.falha ? '🧸 K7 (pelúcia) · luvas sem energia' : `🐒 K7 ${controle === 'K' ? '<b>(você)</b>' : ''} · ❤ ${Math.round(K.vida)} · ⚡ ${Math.round(K.energia)} · 🥣 ${c2.cereal}${K.forca > 0 ? ` · <b style="color:#ffd84a">FORÇA ${Math.ceil(K.forca)}s</b>` : ''}${S.cap >= 4 ? ` · ⏳ ${C4().moedas.length - C4().gastas}` : ''}`; }
};

// ================= CAPÍTULO 3 — OS SEGREDOS ESCONDIDOS DA TERRA =================
// Ruínas tecnológicas ao norte, paredão que só o K7 escala, laboratório abandonado na caverna,
// primeiros sinais da organização do triângulo vermelho e a descoberta de que a Terra guarda peças de uma nave.
const C3 = () => S.c3 || (S.c3 = novoC3());
const novoC3 = () => ({ ruinas: false, topo: false, porta: false, nucleo: false, terminal: false, sent: [0, 0, 0], celula: false, feito: false });
const MISSOES3 = [
  { id: 'sinal', nome: 'O sinal do norte', passos: [{ txt: 'O relógio captou um sinal ao norte. Siga a nova trilha depois da cabana grande até as <b>ruínas</b>', alvo: [RUI.x, RUI.z], raio: 5.5, usar: true, rotulo: 'Examinar as ruínas' }] },
  { id: 'escalada', nome: 'O paredão', passos: [
    { txt: 'Troque para o K7 (<b>C</b>) e <b>escale</b> o paredão de cipós: ande contra a parede', alvo: [PAR.x, PAR.z + PAR.d / 2 + .8] },
    { txt: 'No alto do paredão: com o K7, pegue o núcleo e <b>puxe a alavanca</b>', alvo: [PAR.x - 2.4, PAR.z - 1.5], raio: 1.8, usar: true, rotulo: 'Puxar a alavanca antiga', soK7: true }] },
  { id: 'caverna', nome: 'O laboratório escondido', passos: [{ txt: 'A pedra da caverna abriu! Com o <b>JohnJohn</b>, entre e ligue o terminal antigo', alvo: [CAV.x, CAV.z - 3], raio: 2.4, usar: true, rotulo: 'Ligar o terminal antigo', soJ: true }] },
  { id: 'sentinelas', nome: 'Os sentinelas', passos: [{ txt: 'Alarme! Derrube os <b>sentinelas</b> do triângulo vermelho: Pulso de Energia (JohnJohn guerreiro) ou bananas (K7)', alvo: null }] },
  { id: 'pip3', nome: 'O que é tudo isso?', passos: [{ txt: 'Leve as descobertas para o Pip, no lago', alvo: [-46, 46], raio: 2.6, usar: true, rotulo: 'Mostrar as descobertas ao Pip' }] },
];
let sentinelas = [], escala = false, porta3 = null;
const texCipo = () => canv(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 14 + i * 28 + (i % 2) * 6; g.strokeStyle = i % 3 ? '#2f6b2a' : '#3f8a34'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * .07 + i) * 7, y); g.stroke(); for (let y = 10; y < h; y += 22) { g.fillStyle = '#4e9a3c'; g.beginPath(); g.ellipse(x + 7 * Math.sin(y + i), y, 7, 4, .6, 0, 6.3); g.fill(); } } });
const texTela = linhas => canv(512, 320, (g, w, h) => { g.fillStyle = '#04121a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#62d8ff'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#62d8ff'; g.font = '700 30px monospace'; linhas.forEach((l, i) => g.fillText(l, 28, 58 + i * 46)); });
const texTriangulo = () => canv(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ff3b3b'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 110, 0, 6.3); g.stroke(); g.beginPath(); g.moveTo(128, 40); g.lineTo(212, 180); g.lineTo(44, 180); g.closePath(); g.stroke(); });
const montarRegiao3 = () => {
  const metal = mat(0x8a9098, { metalness: .35, roughness: .4 }), metalE = mat(0x555b63, { metalness: .35, roughness: .5 }), rocha = mat(0x6e6a62, { flatShading: true, roughness: .95 });
  const azul = brilho(0x62d8ff, 1.3);
  // --- ruínas tecnológicas ---
  const ru = new T3.Group(); ru.position.set(RUI.x, hgt(RUI.x, RUI.z), RUI.z); scene.add(ru);
  const arco = malha(new T3.TorusGeometry(4.2, .38, 10, 40, Math.PI * 1.25), metal, 0, -.6, 0, ru); arco.rotation.z = -.25;
  malha(new T3.TorusGeometry(4.2, .05, 6, 40, Math.PI * 1.25), azul, 0, -.6, .4, ru).rotation.z = -.25;
  [[-5.5, 2, 3.2], [5.2, -1.8, 1.8], [-3.6, -4.2, 2.4], [3.8, 3.6, 1.1]].forEach(([x, z, a]) => { const p = new T3.Group(); malha(new T3.CylinderGeometry(.45, .55, a, 8), metalE, 0, a / 2, 0, p); malha(new T3.CylinderGeometry(.47, .47, .12, 8), azul, 0, a * .7, 0, p); p.position.set(x, 0, z); p.rotation.z = (x > 0 ? 1 : -1) * .08; ru.add(p); colisores.push({ x: RUI.x + x, z: RUI.z + z, r: .6 }); });
  for (let i = 0; i < 7; i++) { const pl = malha(new T3.BoxGeometry(1.4 + rnd(), .12, .9 + rnd() * .6), metalE, Math.cos(i * 1.7) * 3, .1, Math.sin(i * 1.7) * 3, ru); pl.rotation.set(rnd() * .4, rnd() * 3, rnd() * .4); }
  // símbolo da ampulheta gravado (o mesmo da pedra antiga)
  const placaA = malha(new T3.BoxGeometry(1.6, 1.6, .15), new T3.MeshStandardMaterial({ map: texRuna(), roughness: .7, metalness: .4 }), 0, .9, -1.2, ru); placaA.rotation.x = -.35;
  // farolete da organização (triângulo vermelho)
  const bc = new T3.Group(); [0, 2.1, 4.2].forEach(a => { const p = malha(new T3.CylinderGeometry(.03, .03, 1.4, 5), metalE, Math.sin(a) * .35, .6, Math.cos(a) * .35, bc); p.rotation.x = Math.cos(a) * .25; p.rotation.z = -Math.sin(a) * .25; });
  const bl = malha(new T3.SphereGeometry(.14, 12, 8), brilho(0xff3b3b, 2.6), 0, 1.35, 0, bc);
  const holo = new T3.Mesh(new T3.PlaneGeometry(1.3, 1.3), new T3.MeshBasicMaterial({ map: texTriangulo(), transparent: true, opacity: .0, side: T3.DoubleSide, depthWrite: false, blending: T3.AdditiveBlending })); holo.position.y = 2.3; bc.add(holo);
  bc.position.set(RUI.x + 2.4, hgt(RUI.x + 2.4, RUI.z + 1.2), RUI.z + 1.2); scene.add(bc); colisores.push({ x: RUI.x + 2.4, z: RUI.z + 1.2, r: .5 });
  placa(RUI.x + 4, RUI.z + 9, Math.PI * .85, 'Área Restrita', 'Projeto Ampulheta');
  // --- paredão (só o K7 escala) ---
  const pa = new T3.Group(); const base = hgt(PAR.x, PAR.z); pa.position.set(PAR.x, base, PAR.z); scene.add(pa);
  malha(new T3.BoxGeometry(PAR.w, PAR.h, PAR.d), rocha, 0, PAR.h / 2, 0, pa);
  for (let i = 0; i < 16; i++) { const s = .8 + rnd() * 1.3; malha(new T3.DodecahedronGeometry(s, 0), rocha, (rnd() - .5) * PAR.w, rnd() * PAR.h, (rnd() < .5 ? -1 : 1) * (PAR.d / 2 - .1) * (i < 4 ? -1 : 1), pa); }
  const cip = new T3.Mesh(new T3.PlaneGeometry(PAR.w * .55, PAR.h), new T3.MeshStandardMaterial({ map: texCipo(), transparent: true, alphaTest: .3, side: T3.DoubleSide, roughness: .9 })); cip.position.set(0, PAR.h / 2, PAR.d / 2 + .06); pa.add(cip);
  const alv = new T3.Group(); malha(new T3.BoxGeometry(.5, .3, .5), metalE, 0, .15, 0, alv); const cabo = new T3.Group(); cabo.position.y = .3; alv.add(cabo); malha(new T3.CylinderGeometry(.05, .05, 1, 6), metal, 0, .5, 0, cabo); malha(new T3.SphereGeometry(.1, 10, 8), brilho(0xffb347, 1.6), 0, 1, 0, cabo); cabo.rotation.x = -.6;
  alv.position.set(-2.4, PAR.h, -1.5); pa.add(alv);
  const nuc = new T3.Group(); malha(new T3.BoxGeometry(.4, .4, .4), brilho(0x62d8ff, 2.2), 0, 0, 0, nuc); nuc.add(luzPonto(0x62d8ff, 1.2, 5)); nuc.position.set(2, PAR.h + .8, -2); pa.add(nuc);
  caixas.push({ x: PAR.x, z: PAR.z, w: PAR.w, d: PAR.d, rot: 0, topo: base + PAR.h });
  // --- caverna com laboratório abandonado ---
  const cb = hgt(CAV.x, CAV.z), cv = new T3.Group(); cv.position.set(CAV.x, cb, CAV.z); scene.add(cv);
  const fenda = .9; // abertura virada para +z
  const th1 = Math.acos(3.6 / CAV.r), rochaD = new T3.MeshStandardMaterial({ color: 0x5f5b53, roughness: 1, flatShading: true, side: T3.DoubleSide });
  [new T3.SphereGeometry(CAV.r, 28, 8, 0, Math.PI * 2, 0, th1), new T3.SphereGeometry(CAV.r, 28, 5, Math.PI / 2 + fenda / 2, Math.PI * 2 - fenda, th1, Math.PI / 2 - th1)].forEach(gm => { const d = new T3.Mesh(gm, rochaD); d.castShadow = true; d.receiveShadow = true; cv.add(d); }); // cúpula fechada; a entrada é só a porta de baixo
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .5) continue; malha(new T3.DodecahedronGeometry(1 + rnd() * .8, 0), rocha, Math.sin(a) * (CAV.r + .3), .3, Math.cos(a) * (CAV.r + .3), cv); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const off = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(off) < fenda * .62) continue; colisores.push({ x: CAV.x + Math.sin(a) * CAV.r, z: CAV.z + Math.cos(a) * CAV.r, r: .55 }); }
  const pt = malha(new T3.BoxGeometry(CAV.r * fenda * 1.1, 4, .7), rocha, 0, 2, CAV.r - .2, cv); const pcol = { x: CAV.x, z: CAV.z + CAV.r - .2, r: 2.6 }; colisores.push(pcol);
  porta3 = { m: pt, col: pcol, t: 0, abre: false };
  // interior: terminal, mesas, cápsulas quebradas, luzes
  const term = new T3.Group(); malha(new T3.BoxGeometry(1.6, 1.1, .6), metalE, 0, .55, 0, term); const tela = malha(new T3.PlaneGeometry(1.4, .85), new T3.MeshBasicMaterial({ map: texTela(['SISTEMA DESLIGADO', '', '> sem energia_']) }), 0, 1.55, .12, term); malha(new T3.BoxGeometry(1.5, .95, .1), metalE, 0, 1.55, .05, term); tela.rotation.x = -.1;
  term.position.set(0, 0, -3.6); cv.add(term); colisores.push({ x: CAV.x, z: CAV.z - 3.6, r: .9 });
  [[-3, -1.2], [3, -1.2]].forEach(([x, z]) => { malha(new T3.BoxGeometry(1.8, .08, .9), metal, x, .85, z, cv); [-1, 1].forEach(s => malha(new T3.BoxGeometry(.08, .85, .8), metalE, x + s * .8, .42, z, cv)); colisores.push({ x: CAV.x + x, z: CAV.z + z, r: 1 }); });
  [[-3.6, -3], [3.6, -3]].forEach(([x, z], i) => { malha(new T3.CylinderGeometry(.6, .6, .2, 16), metalE, x, .1, z, cv); const vid = malha(new T3.CylinderGeometry(.55, .55, i ? 1.1 : 2.2, 16, 1, true), new T3.MeshStandardMaterial({ color: 0x9fdcff, transparent: true, opacity: .25, roughness: .1, side: T3.DoubleSide }), x, i ? .65 : 1.2, z, cv); colisores.push({ x: CAV.x + x, z: CAV.z + z, r: .7 }); });
  const l1 = luzPonto(0x9fdcff, 1.6, 11); l1.position.set(0, 4, -1); cv.add(l1);
  objs.c3 = { ru, holo, bl, alv, cabo, nuc, term, tela, cv, l1, base };
};
const telaTerminal = linhas => { objs.c3.tela.material.map = texTela(linhas); objs.c3.tela.material.needsUpdate = true; };
const criaCap3 = () => {
  const c3 = C3(); objs.c3.nuc.visible = !c3.nucleo; if (c3.porta) { porta3.m.position.y = -2.2; porta3.col.r = 0; objs.c3.cabo.rotation.x = .6; }
  if (c3.terminal) telaTerminal(['PROJETO AMPULHETA', 'PEÇAS: NAVE ANTIGA', 'COORD: ▒▒.4 / 7▒.1']);
  objs.c3.holo.material.opacity = c3.ruinas ? .8 : 0;
};
const criaSentinelas = () => {
  sentinelas.forEach(s => scene.remove(s.g)); sentinelas = [];
  [[-30, -74, 5], [-40, -70, 6], [-24, -68, 4.5]].forEach(([x, z, r], i) => {
    if (C3().sent[i]) return; const g = droneMalha(.9, 0x1b1b22);
    const tri = new T3.Mesh(new T3.PlaneGeometry(.7, .7), new T3.MeshBasicMaterial({ map: texTriangulo(), transparent: true, depthWrite: false, side: T3.DoubleSide })); tri.position.set(0, .45, 0); tri.rotation.x = -Math.PI / 2; g.add(tri);
    g.position.set(x, hgt(x, z) + 4, z); scene.add(g); linearizar(g);
    sentinelas.push({ g, i, cx: x, cz: z, r, fase: i * 2.1, tiroT: 1.5 + i, caindo: false, vy: 0 });
  });
};
const derrubaSentinela = s => { if (s.caindo) return; s.caindo = true; s.vy = 2; aviso('Sentinela derrubado!', 1.4); };
const usarPasso3 = M => {
  const c3 = C3();
  if (M.id === 'sinal') {
    c3.ruinas = true; som('ok');
    return dialogo([
      ['JohnJohn', 'Ruínas… de metal. E olha esse símbolo: a mesma ampulheta da pedra antiga e do meu relógio!'],
      ['K7', 'Uuh? (o K7 aponta para um tripé com uma luz vermelha piscando)'],
      ['JohnJohn', 'O triângulo vermelho de novo. Esse aparelho está… gravando uma mensagem.'],
      ['Mensagem', '“Setor Terra-3. Peças da Ampulheta confirmadas sob a montanha. Recolham tudo antes que alguém as ative.” — O.'],
      ['JohnJohn', '“O”? Quem assina só com uma letra? E “sob a montanha”… aquela pedra grande ali tem uma porta!'],
      ['JohnJohn', 'A porta não abre por baixo. Mas lá no alto do paredão tem uma alavanca. Só alguém que escala muito bem chega lá…'],
    ], () => { objs.c3.holo.material.opacity = .8; if (!S.poderes.includes('escalada')) S.poderes.push('escalada'); aviso('Nova habilidade do K7: <b>escalada</b>. Com o K7, ande contra a parede de cipós.', 4.5); avanca(); });
  }
  if (M.id === 'escalada') {
    if (ctrlEnt() !== K) { aviso('Só o <b>K7</b> alcança a alavanca. Troque com <b>C</b>.', 2.5); return; }
    c3.nucleo = true; c3.porta = true; objs.c3.nuc.visible = false; porta3.abre = true; som('ok'); acao(K, 'pegar', .8);
    explosao(new T3.Vector3(PAR.x + 2, objs.c3.base + PAR.h + .8, PAR.z - 2), 0x62d8ff, 30);
    return dialogo([
      ['K7', 'UUH-AAH! (o K7 agarra o cubo brilhante e puxa a alavanca com toda a força)'],
      ['JohnJohn', 'Ouviu isso? A pedra da caverna está descendo! E você achou um… núcleo de energia?'],
      ['JohnJohn', 'Desce daí, parceiro. Agora é a minha vez de entrar.'],
    ], avanca);
  }
  if (M.id === 'caverna') {
    if (ctrlEnt() !== J) { aviso('Troque para o <b>JohnJohn</b> (<b>C</b>): só ele entende o terminal.', 2.5); return; }
    if (J.forma !== 'B') { aviso('O terminal está sem energia. Tire os óculos (<b>X</b>): a energia do guerreiro pode ligá-lo.', 3.5); return; }
    c3.terminal = true; som('trans'); acao(J, 'tiro', .8); telaTerminal(['PROJETO AMPULHETA', 'PEÇAS: NAVE ANTIGA', 'COORD: ▒▒.4 / 7▒.1']);
    explosao(new T3.Vector3(CAV.x, objs.c3.base + 1.5, CAV.z - 3.4), 0x62d8ff, 30);
    return dialogo([
      ['JohnJohn', 'Ligou! “Projeto Ampulheta”… isto era um laboratório de pesquisa. Abandonado faz muito tempo.'],
      ['Registro', '“As pedras e os arcos de metal não são naturais. São peças de uma NAVE. Muito antiga. A pedra do morro é o coração dela.”'],
      ['Registro', '“Faltam partes. Escondemos o que achamos e apagamos as coordenadas. Eles não podem encontrar.”'],
      ['JohnJohn', 'Uma nave… espalhada pela Terra. E tem coordenadas pela metade aqui. Vou guardar tudo no relógio.'],
      ['JohnJohn', 'Também tem uma peça de estrutura nesta mesa. Isso vem comigo.'],
      ['Alarme', '⚠ ACESSO DETECTADO. SENTINELAS ATIVADOS. ⚠'],
      ['JohnJohn', 'Ih… K7, lá fora! Eles estavam vigiando!'],
    ], avanca);
  }
  if (M.id === 'pip3') {
    return dialogo([
      ['Pip', 'Crunch… vocês estão com cara de quem viu um fantasma. Ou uma nave!'],
      ['JohnJohn', 'Uma nave antiga, Pip. Espalhada em pedaços pela Terra. E tem gente com um triângulo vermelho caçando essas peças.'],
      ['Pip', 'Eu sabia que a pedra do morro cantava por um motivo. Ela é o coração da nave… e reage a você, JohnJohn.'],
      ['Pip', 'Para voar, uma nave precisa de cinco coisas: energia, estrutura, núcleo, navegação e coordenadas.'],
      ['JohnJohn', 'Temos o núcleo do paredão, a peça de estrutura do laboratório e a célula de energia do sentinela.'],
      ['Pip', 'E metade das coordenadas! Falta o sistema de navegação. Quem chegar primeiro… vai para as estrelas.'],
      ['JohnJohn', 'Então vamos construir essa nave antes deles. Né, K7?'],
      ['K7', 'UUH-UUH-AAH!'],
    ], concluiCap3);
  }
};
const concluiCap3 = () => {
  C3().feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 3 CONCLUÍDO · CHECKPOINT SALVO</div><h2>Os Segredos Escondidos da Terra</h2>
    <ul>
      <li><i>🔎</i><b>Descoberto:</b> as ruínas e a pedra antiga são peças de uma nave muito antiga, escondida na Terra.</li>
      <li><i>⚡</i><b>Habilidade:</b> o K7 agora escala paredes de cipós.</li>
      <li><i>🛠</i><b>Peças da nave:</b> ✔ núcleo · ✔ estrutura · ✔ energia · ◐ coordenadas (metade) · ✖ navegação.</li>
      <li><i>❓</i><b>Mistério:</b> quem é “O”, que assina as mensagens do triângulo vermelho?</li>
      <li><i>➡</i><b>Próximo:</b> Capítulo 4 — A Construção da Primeira Nave.</li>
    </ul>
    <button class="t-btn" id="tc4">Começar o Capítulo 4</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button>
    <button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc4').onclick = iniciaCap4;
  $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); };
  $('tcM').onclick = () => sair();
};
const iniciaCap3 = () => {
  ampInicio('terra', 3, 3);
  S.cap = 3; S.m = 0; S.passo = 0; S.c3 = novoC3(); fechaCartao(); criaCap3(); salvar(true);
  titulo('CAPÍTULO 3', 'Os Segredos Escondidos da Terra', 3.6);
  setTimeout(() => dialogo([
    ['JohnJohn', 'Aquele emblema do Coletor-Mãe… desde que eu peguei, o relógio não para de apitar.'],
    ['JohnJohn', 'O sinal vem do norte, depois da cabana grande. Tem uma trilha velha ali que eu nunca segui.'],
    ['K7', 'Uuh! (o K7 já sai correndo na frente)'],
  ], () => { atualizaObjetivo(); iniciaMissao(); }), 900);
};
// atualização do capítulo 3 (todo quadro)
const atualizaCap3 = dt => {
  if (porta3 && porta3.abre && porta3.t < 1) { porta3.t = Math.min(1, porta3.t + dt / 2.2); porta3.m.position.y = 2 - porta3.t * 4.2; objs.c3.cabo.rotation.x = -.6 + porta3.t * 1.2; if (porta3.t >= 1) porta3.col.r = 0; if (rnd() < .5) faisca(CAV.x + (rnd() - .5) * 4, objs.c3.base + .3, CAV.z + CAV.r, 0x8a8478, .7); }
  if (objs.c3) { objs.c3.nuc.rotation.y += dt * 1.5; objs.c3.nuc.position.y = PAR.h + .8 + Math.sin(tempo * 2) * .1; objs.c3.bl.material.emissiveIntensity = Math.sin(tempo * 6) > 0 ? 2.6 : .3; objs.c3.holo.rotation.y += dt; }
  if (S.cap < 3 || MUNDO !== 'terra') return; const c3 = C3(), E = ctrlEnt();
  // escalada do K7: andando contra a face de cipós do paredão
  escala = false;
  if (E === K) { const lx = K.x - PAR.x, lz = K.z - (PAR.z + PAR.d / 2); const topo = objs.c3.base + PAR.h;
    const empurra = (keys.w || keys.arrowup || keys.s || keys.arrowdown || keys.a || keys.arrowleft || keys.d || keys.arrowright || toque.ativo) && Math.cos(K.face - Math.PI) > .4;
    if (Math.abs(lx) < PAR.w * .3 && lz > -.2 && lz < 1.1 && K.y < topo + .05 && empurra) { escala = true; K.vy = 0; K.y = Math.min(topo + .1, Math.max(K.y, hgt(K.x, K.z)) + 3.4 * dt); K.chao = false; K.anda += dt * 6;
      if (K.y >= topo) { K.y = topo; K.z = PAR.z + PAR.d / 2 - 1.2; K.chao = true; if (!c3.topo) { c3.topo = true; som('ok'); aviso('O K7 chegou ao topo do paredão!', 2); const M = LISTA()[S.m]; if (M && M.id === 'escalada' && S.passo === 0) avanca(); } } } }
  // sentinelas
  sentinelas.forEach(s => { const dt = dtE; const g = s.g; g.userData.rot.forEach(r => r.rotation.y += dt * 30);
    if (!s.caindo) { s.fase += dt * .6; g.position.set(s.cx + Math.cos(s.fase) * s.r, 0, s.cz + Math.sin(s.fase) * s.r); g.position.y = hgt(g.position.x, g.position.z) + 3.6 + Math.sin(s.fase * 3) * .3; g.rotation.y = Math.atan2(E.x - g.position.x, E.z - g.position.z);
      const d = Math.hypot(E.x - g.position.x, E.z - g.position.z);
      if (d < 24 && !J.bloq) { s.tiroT -= dt; if (s.tiroT < 0) { s.tiroT = 3.2; const o = new T3.Mesh(new T3.SphereGeometry(.2, 10, 8), new T3.MeshBasicMaterial({ color: 0xff3b3b })); o.position.copy(g.position).setY(g.position.y - .4); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } }
    else { s.vy -= 12 * dt; g.position.y += s.vy * dt; g.rotation.z += dt * 5; const ch = hgt(g.position.x, g.position.z);
      if (g.position.y < ch + .3) { explosao(g.position, 0xff7a3c, 30); onda(g.position, 0xff7a3c); som('bum'); scene.remove(g); c3.sent[s.i] = 1; s.morto = true;
        if (c3.sent.every(Boolean)) { c3.celula = true; const cel = new T3.Vector3(g.position.x, ch + .6, g.position.z); explosao(cel, 0x9cff6a, 30); setTimeout(() => dialogo([['JohnJohn', 'Pronto, todos no chão! E esse último soltou uma célula de energia… ainda quente.'], ['JohnJohn', 'O Pip precisa ver isso. Ele sabe mais do que conta.']], avanca), 700); }
        atualizaObjetivo(); salvar(true); } } });
  sentinelas = sentinelas.filter(s => !s.morto);
};

// ================= CAPÍTULO 4 — A CONSTRUÇÃO DA PRIMEIRA NAVE =================
// A nave é montada ao lado da pedra antiga (o coração dela) e evolui a cada peça conquistada.
// Introduz a Moeda do Tempo: energia do tempo condensada, que some quando é usada.
const C4 = () => S.c4 || (S.c4 = novoC4());
const novoC4 = () => ({ etapa: 0, pip: false, revelado: false, modulo: false, moedas: [], gastas: 0, condutores: [0, 0, 0], voou: false, feito: false });
const MOEDAS = [[-58, 10], [20, -40], [72, 30], [-22, 84], [8, 104]];
const MISSOES4 = [
  { id: 'estaleiro', nome: 'O coração da nave', passos: [{ txt: 'Leve as peças até o lado da <b>pedra antiga</b>, no morro leste: ela é o coração da nave', alvo: [NAVE.x, NAVE.z], raio: 4.5, usar: true, rotulo: 'Montar as peças da nave' }] },
  { id: 'pip4', nome: 'Um engenheiro de outro mundo', passos: [{ txt: 'Recrute o <b>Pip</b>, no lago: ele entende de naves', alvo: [-46, 46], raio: 2.6, usar: true, rotulo: 'Chamar o Pip para a equipe' }] },
  { id: 'navegacao', nome: 'O módulo enterrado', passos: [
    { txt: 'Nas <b>ruínas</b>, com o K7, coma os Flocos Estelares (<b>R</b>): a percepção dele revela o que está escondido', alvo: [RUI.x, RUI.z] },
    { txt: 'Com o K7, desenterre o <b>módulo de navegação</b> que brilhou', alvo: [HIDE.x, HIDE.z], raio: 2, usar: true, rotulo: 'Desenterrar o módulo', soK7: true },
    { txt: 'Leve o módulo para a nave e instale', alvo: [NAVE.x, NAVE.z], raio: 4.5, usar: true, rotulo: 'Instalar a navegação' }] },
  { id: 'tempo', nome: 'A Moeda do Tempo', passos: [
    { txt: 'Encontre <b>3 Moedas do Tempo</b> (ampulhetas douradas). O relógio apita perto delas', alvo: null },
    { txt: 'Volte à nave e use as 3 moedas para completar as coordenadas', alvo: [NAVE.x, NAVE.z], raio: 4.5, usar: true, rotulo: 'Restaurar as coordenadas' }] },
  { id: 'motores', nome: 'Teste dos motores', passos: [{ txt: 'Carregue os 3 condutores dos motores com o <b>Pulso de Energia</b> (JohnJohn guerreiro: <b>X</b>, depois clique ou <b>F</b>)', alvo: [NAVE.x, NAVE.z] }] },
  { id: 'voo', nome: 'O primeiro voo', passos: [{ txt: 'Tudo pronto. Embarque na nave com o K7', alvo: [NAVE.x, NAVE.z], raio: 4.5, usar: true, rotulo: 'Embarcar e decolar' }] },
];
let nave = null, moedasM = [], condutores = [], voo = null, espaco = null, moduloM = null;
const naveMalha = () => {
  const g = new T3.Group(), branco = mat(0xd9dde3, { metalness: .3, roughness: .35 }), cinza = mat(0x5d636c, { metalness: .4, roughness: .5 }), ouro = mat(0xc9a227, { metalness: .6, roughness: .35 });
  const p = { e1: new T3.Group(), e2: new T3.Group(), e3: new T3.Group(), e4: new T3.Group(), e5: new T3.Group() }; Object.values(p).forEach(x => g.add(x));
  // 1: esqueleto (costelas, quilha, pernas)
  for (let i = 0; i < 5; i++) { const r = malha(new T3.TorusGeometry(1.35 - Math.abs(i - 1.6) * .16, .07, 6, 24), cinza, 0, 1.7, -2.6 + i * 1.3, p.e1); }
  malha(new T3.BoxGeometry(.25, .2, 6.8), cinza, 0, .55, 0, p.e1);
  [[-1.4, 1.6], [1.4, 1.6], [0, -2.4]].forEach(([x, z]) => { const l = malha(new T3.CylinderGeometry(.08, .1, 1.3, 6), cinza, x, .55, z, p.e1); l.rotation.z = x * .15; malha(new T3.CylinderGeometry(.3, .35, .08, 10), cinza, x * 1.1, .04, z, p.e1); });
  // 2: casco + núcleo
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T3.Vector2(Math.max(.02, Math.sin(Math.pow(t, .8) * Math.PI) * 1.35 * (t < .5 ? 1 : 1 - (t - .5) * .55)), -3.6 + t * 7.2)); }
  const casco = malha(new T3.LatheGeometry(pts, 28), branco, 0, 1.7, 0, p.e2); casco.rotation.x = Math.PI / 2;
  malha(new T3.TorusGeometry(1.32, .06, 8, 32), brilho(0x62d8ff, 1.6), 0, 1.7, -.4, p.e2);
  // 3: cabine e navegação
  const cab = malha(new T3.SphereGeometry(.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T3.MeshStandardMaterial({ color: 0x7fc8ff, transparent: true, opacity: .55, roughness: .05, metalness: .2 }), 0, 2.55, 1.6, p.e3); cab.scale.set(1, .7, 1.4);
  const ant = new T3.Group(); malha(new T3.CylinderGeometry(.03, .03, .8, 6), cinza, 0, .4, 0, ant); const disco = malha(new T3.SphereGeometry(.35, 14, 6, 0, Math.PI * 2, 0, .9), cinza, 0, .8, 0, ant); disco.rotation.x = Math.PI; ant.position.set(0, 2.9, -1.4); p.e3.add(ant);
  // 4: painel de coordenadas (ampulheta dourada)
  [-1, 1].forEach(s => { const pn = malha(new T3.BoxGeometry(.06, .8, 1.2), ouro, s * 1.33, 1.75, .3, p.e4); const amp = malha(new T3.PlaneGeometry(.7, .7), new T3.MeshBasicMaterial({ map: texRuna(), transparent: true, side: T3.DoubleSide }), s * 1.37, 1.75, .3, p.e4); amp.rotation.y = s * Math.PI / 2; });
  // 5: asas, motores e chamas
  [-1, 1].forEach(s => { const asa = malha(new T3.BoxGeometry(2.4, .12, 1.8), branco, s * 2.2, 1.35, -1.5, p.e5); asa.rotation.z = s * -.12; asa.rotation.y = s * .2;
    malha(new T3.CylinderGeometry(.42, .5, 2.2, 16), cinza, s * 3, 1.25, -2, p.e5).rotation.x = Math.PI / 2; malha(new T3.TorusGeometry(.44, .05, 8, 20), brilho(0xffb347, 1.4), s * 3, 1.25, -3.1, p.e5); });
  const chamas = [-1, 1, 0].map(s => { const c = new T3.Mesh(new T3.ConeGeometry(s ? .4 : .6, s ? 2.2 : 3, 16, 1, true), new T3.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false })); c.rotation.x = -Math.PI / 2; c.position.set(s * 3, s ? 1.25 : 1.7, s ? -4.2 : -5); c.visible = false; g.add(c); return c; });
  const luz = luzPonto(0xffa040, 0, 14); luz.position.set(0, 1.5, -5); g.add(luz);
  g.userData = { p, chamas, luz }; return g;
};
const etapaNave = () => { if (!nave) return; const e = C4().etapa, p = nave.g.userData.p; p.e1.visible = e >= 1; p.e2.visible = e >= 2; p.e3.visible = e >= 3; p.e4.visible = e >= 4; p.e5.visible = e >= 5; };
const chamasNave = (on, k = 1) => { const u = nave.g.userData; u.chamas.forEach((c, i) => { c.visible = on; c.scale.set(1, (.8 + Math.random() * .4) * k, 1); }); u.luz.intensity = on ? 4 * k : 0; };
const criaCap4 = () => {
  const c4 = C4();
  if (!nave) { // plataforma e andaimes do estaleiro + a nave
    const base = hgt(NAVE.x, NAVE.z), g = new T3.Group(); g.position.set(NAVE.x, base, NAVE.z); g.rotation.y = -.6; scene.add(g);
    const pad = new T3.Group(); pad.position.set(NAVE.x, base, NAVE.z); scene.add(pad);
    malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad); malha(new T3.TorusGeometry(4.6, .05, 6, 48), brilho(0x62d8ff, .9), 0, .05, 0, pad).rotation.x = Math.PI / 2;
    [[-4, -3], [4, -3], [-4, 3], [4, 3]].forEach(([x, z]) => { malha(new T3.BoxGeometry(.15, 5, .15), mat(0x8a6a3a), x, 2.5, z, pad); malha(new T3.BoxGeometry(.12, .12, 6), mat(0x8a6a3a), x, 4.8, 0, pad); });
    const ng = naveMalha(); g.add(ng); nave = { g: ng, raiz: g, base, voando: false };
    colisores.push({ x: NAVE.x, z: NAVE.z, r: 2.2 });
    // condutores dos motores
    condutores = [0, 1, 2].map(i => { const a = i * 2.1 + .5, x = NAVE.x + Math.cos(a) * 5.8, z = NAVE.z + Math.sin(a) * 5.8, h0 = hgt(x, z); scene.add(malha(new T3.CylinderGeometry(.12, .2, 2.2, 8), mat(0x5d636c, { metalness: .4 }), x, h0 + 1.1, z)); const bola = malha(new T3.SphereGeometry(.32, 16, 12), brilho(0x445566, .2), x, h0 + 2.5, z); scene.add(bola); const l = luzPonto(0x62d8ff, 0, 6); bola.add(l); colisores.push({ x, z, r: .4 }); return { g: bola, bola, l, i, h0, aceso: !!c4.condutores[i] }; });
    // módulo de navegação enterrado (escondido)
    const mg = new T3.Group(); malha(new T3.BoxGeometry(.7, .45, .5), mat(0x5d636c, { metalness: .5 }), 0, .1, 0, mg); malha(new T3.BoxGeometry(.5, .08, .3), brilho(0x62d8ff, 2), 0, .36, 0, mg); const ml = luzPonto(0x62d8ff, 1.4, 5); ml.position.y = .8; mg.add(ml); mg.position.set(HIDE.x, hgt(HIDE.x, HIDE.z), HIDE.z); mg.rotation.set(.3, .7, .2); scene.add(mg); moduloM = mg;
    // Moedas do Tempo
    moedasM = MOEDAS.map(([x, z], i) => { const mm = new T3.Group(), o = brilho(0xffc83c, 1.4); const a = malha(new T3.ConeGeometry(.22, .3, 16), o, 0, .17, 0, mm); a.rotation.x = Math.PI; malha(new T3.ConeGeometry(.22, .3, 16), o, 0, -.17, 0, mm); malha(new T3.TorusGeometry(.32, .03, 8, 28), brilho(0x62d8ff, 1.6), 0, 0, 0, mm); const l = luzPonto(0xffc83c, .9, 5); mm.add(l); mm.position.set(x, hgt(x, z) + 1, z); scene.add(mm); return { g: mm, x, z, i }; });
    linearizar(scene);
  }
  etapaNave(); condutores.forEach(c => acendeCondutor(c, c.aceso, true)); moduloM.visible = c4.revelado && !c4.modulo;
  moedasM.forEach(m => { m.g.visible = !c4.moedas.includes(m.i); });
  if (c4.pip) pipNoEstaleiro();
};
const pipNoEstaleiro = () => { const x = NAVE.x + 6, z = NAVE.z - 4; const col = colisores.find(c => c.x === objs.pip.x && c.z === objs.pip.z); objs.pip.x = x; objs.pip.z = z; if (col) { col.x = x; col.z = z; } objs.pip.g.position.set(x, hgt(x, z), z); };
const acendeCondutor = (c, on, quieto) => { c.aceso = on; C4().condutores[c.i] = on ? 1 : 0; c.bola.material.emissive.set(on ? 0x62d8ff : 0x445566).convertSRGBToLinear(); c.bola.material.emissiveIntensity = on ? 2.4 : .2; c.l.intensity = on ? 1.6 : 0; if (on && !quieto) { explosao(c.bola.getWorldPosition(new T3.Vector3()), 0x62d8ff, 26); som('ok'); } };
const usarPasso4 = M => {
  const c4 = C4();
  if (M.id === 'estaleiro') { c4.etapa = 2; etapaNave(); som('trans'); objs.pedra.luz.intensity = 7; setTimeout(() => objs.pedra.luz.intensity = 3, 1200); explosao(new T3.Vector3(NAVE.x, nave.base + 2, NAVE.z), 0x62d8ff, 60); onda(new T3.Vector3(NAVE.x, nave.base + 2, NAVE.z), 0x62d8ff);
    return dialogo([
      ['JohnJohn', 'Núcleo, estrutura, célula de energia… olha a pedra antiga brilhando! As peças estão se encaixando sozinhas!'],
      ['K7', 'UUH! (o K7 pula em volta do casco recém-formado)'],
      ['JohnJohn', 'É uma nave de verdade, K7. Mas sem navegação ela não sai do chão. Precisamos de alguém que entenda disso.'],
      ['JohnJohn', 'O Pip! Ele disse que é “de longe”. Bem longe.'],
    ], avanca); }
  if (M.id === 'pip4') { c4.pip = true; C2().cereal += 2;
    return dialogo([
      ['JohnJohn', 'Pip, a gente montou o esqueleto de uma nave. Você entende disso?'],
      ['Pip', 'Se eu entendo? Minha nave caiu… quer dizer, POUSOU aqui perto faz anos. Eu sou engenheiro! Crunch.'],
      ['Pip', 'Falta a navegação. Os cientistas enterraram o módulo nas ruínas. Só um nariz muito bom acha.'],
      ['Pip', 'O K7 com Flocos Estelares fica com a percepção afiadíssima. Tome mais duas caixas.'],
      ['Pip', 'E a outra metade das coordenadas virou <b>Moeda do Tempo</b>: ampulhetas douradas espalhadas pela Terra. Seu relógio apita perto delas.'],
      ['JohnJohn', 'Moeda do Tempo?'],
      ['Pip', 'Energia do tempo condensada. Onde a Energia Eternum foi usada, o tempo “sobra” e vira moeda. Use com sabedoria: o que se gasta não volta.'],
      ['Pip', 'Vou esperar vocês no estaleiro. Corram!'],
    ], () => { pipNoEstaleiro(); aviso('O <b>Pip</b> entrou para a equipe! Você ganhou <b>2 Flocos Estelares</b>.', 4); avanca(); }); }
  if (M.id === 'navegacao' && S.passo === 1) { if (ctrlEnt() !== K) { aviso('Só o <b>K7</b> sente onde cavar. Troque com <b>C</b>.', 2.5); return; }
    c4.modulo = true; moduloM.visible = false; acao(K, 'pegar', .9); som('pega'); explosao(moduloM.position.clone().setY(moduloM.position.y + .5), 0x62d8ff, 26);
    return dialogo([['K7', 'Uuh-uuh! (o K7 cava rapidinho e levanta uma caixa de metal brilhando)'], ['JohnJohn', 'O módulo de navegação! Vamos levar para a nave.']], avanca); }
  if (M.id === 'navegacao' && S.passo === 2) { c4.etapa = 3; etapaNave(); som('ok'); explosao(new T3.Vector3(NAVE.x, nave.base + 2.8, NAVE.z), 0x7fc8ff, 40);
    return dialogo([['Pip', 'Módulo de navegação! Encaixa aqui… isso! Agora ela sabe ONDE está.'], ['Pip', 'Mas ainda não sabe PARA ONDE ir. Faltam as coordenadas: tragam 3 Moedas do Tempo.']], () => { avanca(); }); }
  if (M.id === 'tempo') { if (c4.moedas.length - c4.gastas < 3) { aviso('Você precisa de <b>3 Moedas do Tempo</b>.', 2.5); return; }
    c4.gastas += 3; c4.etapa = 4; etapaNave(); som('trans'); explosao(new T3.Vector3(NAVE.x, nave.base + 1.8, NAVE.z), 0xffc83c, 60); onda(new T3.Vector3(NAVE.x, nave.base + 1.8, NAVE.z), 0xffc83c);
    return dialogo([
      ['JohnJohn', 'As três moedas… estão derretendo dentro do painel dourado!'],
      ['Pip', 'Coordenadas completas! Um planeta aqui perto… com sinais de vida.'],
      ['Pip', 'Guarde as outras Moedas do Tempo. Um dia vão fazer muita falta.'],
      ['JohnJohn', 'Agora só faltam os motores.'],
    ], () => { c4.etapa = 5; etapaNave(); avanca(); }); }
  if (M.id === 'voo') return decola();
};
// atualização do capítulo 4 (todo quadro)
const atualizaCap4 = dt => {
  if (S.cap < 4 || MUNDO !== 'terra') return; const c4 = C4(), E = ctrlEnt(), M = LISTA()[S.m];
  passoVoo(dt); if (voo) return;
  // moedas: giram e são pegas por quem encostar
  let md = 1e9; moedasM.forEach(m => { if (!m.g.visible) return; m.g.rotation.y += dt * 2; m.g.position.y = hgt(m.x, m.z) + 1 + Math.sin(tempo * 2 + m.i) * .15; const d = Math.hypot(J.x - m.x, J.z - m.z); md = Math.min(md, d);
    if ([J, K].some(e => Math.hypot(e.x - m.x, e.z - m.z) < 1.4 && (e === J || k7Mundo.g.visible))) { m.g.visible = false; c4.moedas.push(m.i); som('pega'); acao(ctrlEnt(), 'pegar', .8); explosao(m.g.position, 0xffc83c, 26); aviso(`<b>Moeda do Tempo!</b> (você tem ${c4.moedas.length - c4.gastas})`, 2.5); atualizaObjetivo(); salvar(true); } });
  if (M && M.id === 'tempo' && S.passo === 0 && c4.moedas.length - c4.gastas >= 3 && !J.bloq) dialogo([['JohnJohn', 'Três Moedas do Tempo! Elas pesam… mas parece que pesam no tempo, não na mão.'], ['JohnJohn', 'Vamos voltar para a nave.']], avanca);
  if (M && M.id === 'tempo' && S.passo === 0 && c4.moedas.length - c4.gastas < 3) { ui.tPing.style.display = 'block'; ui.tPing.innerHTML = md < 40 ? `⏳ Relógio: ${md < 8 ? 'MUITO PERTO!' : md < 20 ? 'perto' : 'longe'}` : '⏳ Relógio: procure mais longe'; pingT -= dt; if (pingT < 0 && md < 40) { pingT = clamp(md / 40, .12, 1) * 1.6; som('ping'); } }
  else if (S.cap === 4 && ui.tPing.style.display === 'block') ui.tPing.style.display = 'none';
  // percepção do K7 revela o módulo enterrado
  if (M && M.id === 'navegacao' && S.passo === 0 && E === K && K.forca > 0 && Math.hypot(K.x - HIDE.x, K.z - HIDE.z) < 16 && !c4.revelado) {
    c4.revelado = true; moduloM.visible = true; som('ok'); explosao(moduloM.position.clone().setY(moduloM.position.y + 1), 0x62d8ff, 30);
    dialogo([['K7', 'Uuh?! (as orelhas do K7 se mexem e ele aponta para um brilho fraco debaixo da terra)'], ['JohnJohn', 'Você achou! Tem alguma coisa enterrada ali.']], avanca); }
  if (M && M.id === 'navegacao' && S.passo === 0 && E === K && K.forca <= 0 && Math.hypot(K.x - RUI.x, K.z - RUI.z) < 10 && C2().cereal === 0 && msgT <= 0) aviso('Sem Flocos Estelares. Peça mais ao <b>Pip</b>, no estaleiro.', 3);
  // condutores: acendem com o Pulso de Energia
  if (M && M.id === 'motores' && condutores.every(c => c.aceso) && !J.bloq) { J.bloq = true; chamasNave(true, .7); nave.teste = 2.6; som('trans');
    setTimeout(() => dialogo([['Pip', 'Motores: OK! Escudo: OK! Biscoitos de bordo: OK! Crunch.'], ['JohnJohn', 'Ela está tremendo… está viva!'], ['JohnJohn', 'K7… é agora. Vamos ver a Terra lá de cima.']], () => { chamasNave(false); J.bloq = false; avanca(); }), 1500); }
  if (nave && nave.teste > 0) { nave.teste -= dt; chamasNave(true, .7); nave.g.position.x = (Math.random() - .5) * .06; if (nave.teste <= 0) { nave.g.position.x = 0; chamasNave(false); } }
  condutores.forEach(c => { c.bola.position.y = c.h0 + 2.5 + Math.sin(tempo * 2 + c.i) * .08; });
  if (moduloM && moduloM.visible) moduloM.children[2].intensity = 1 + Math.sin(tempo * 4) * .5;
};
// ----- decolagem e a Terra vista do espaço -----
const texTerra = () => canv(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b4f8a'); gr.addColorStop(.5, '#1f64a8'); gr.addColorStop(1, '#1b4f8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  R = 314; const cont = [[180, 170, 90], [250, 300, 70], [520, 160, 110], [560, 300, 80], [760, 200, 120], [840, 340, 60], [400, 380, 50]];
  cont.forEach(([cx, cy, r]) => { for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), .6) * r; const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * .8, rr = 10 + rnd() * 26; g.fillStyle = rnd() < .7 ? '#3f7a3a' : (rnd() < .5 ? '#8a7a4a' : '#2f6330'); g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); } });
  g.fillStyle = '#eef4f8'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 22, w, 22);
});
const texNuvens = () => canv(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); R = 77; for (let i = 0; i < 260; i++) { const x = rnd() * w, y = 40 + rnd() * (h - 80), r = 8 + rnd() * 30; g.fillStyle = `rgba(255,255,255,${.25 + rnd() * .45})`; g.beginPath(); g.ellipse(x, y, r * 2, r * .7, 0, 0, 6.3); g.fill(); } });
const montarEspaco = () => {
  if (espaco) return; const sc = new T3.Scene(), cm = new T3.PerspectiveCamera(50, cam.aspect, .1, 3000);
  const terra = new T3.Mesh(new T3.SphereGeometry(60, 64, 40), new T3.MeshStandardMaterial({ map: texTerra(), roughness: .8 })); sc.add(terra);
  const nuv = new T3.Mesh(new T3.SphereGeometry(60.8, 64, 40), new T3.MeshStandardMaterial({ map: texNuvens(), transparent: true, depthWrite: false })); sc.add(nuv);
  sc.add(new T3.Mesh(new T3.SphereGeometry(64, 48, 32), new T3.MeshBasicMaterial({ color: 0x6fb6ff, transparent: true, opacity: .16, side: T3.BackSide, blending: T3.AdditiveBlending, depthWrite: false })));
  const n = 1800, pos = new Float32Array(n * 3); R = 5; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, b = Math.acos(rnd() * 2 - 1), r = 1200; pos[i * 3] = Math.sin(b) * Math.cos(a) * r; pos[i * 3 + 1] = Math.cos(b) * r; pos[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r; }
  const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(pos, 3)); sc.add(new T3.Points(sg, new T3.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
  const sl = new T3.DirectionalLight(0xfff2dd, 2.4); sl.position.set(-120, 40, 80); sc.add(sl); sc.add(new T3.AmbientLight(0x223344, .5));
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(5, -4, 112); nv.rotation.y = Math.PI * .92; sc.add(nv);
  linearizar(sc); espaco = { scene: sc, cam: cm, terra, nuv, nave: nv, on: false };
};
const decola = () => {
  J.bloq = true; cinema(true); controle = 'J'; montarEspaco(); som('trans');
  voo = { t: 0, fase: 'chao', falou: false };
  dialogo([['JohnJohn', 'Cinto, K7. Segura firme!'], ['K7', 'UUH-UUH! (o K7 aperta as luvas no painel)']], () => { J.bloq = true; jj.visible = false; k7Mundo.g.visible = false; voo.fase = 'sobe'; voo.t = 0; });
};
const passoVoo = dt => {
  if (!voo) return; const v = voo; if (v.fase === 'chao') return; v.t += dt;
  if (v.fase === 'sobe') { const k = Math.max(0, v.t - 1.4); nave.g.position.y = k * k * 1.8; nave.g.position.x = v.t < 1.6 ? (Math.random() - .5) * .08 : 0; nave.g.rotation.x = -clamp(k * .08, 0, .35); chamasNave(true, 1 + k * .2);
    if (rnd() < .9) faisca(NAVE.x + (rnd() - .5) * 4, nave.base + .3, NAVE.z + (rnd() - .5) * 4, 0xcfc6b8, 1);
    if (v.t > 6.2 && v.t - dt <= 6.2) { ui.tFlash.style.transition = 'opacity 1s'; ui.tFlash.style.opacity = 1; }
    if (v.t > 7.4) { v.fase = 'espaco'; v.t = 0; espaco.on = true; ui.tFlash.style.opacity = 0; titulo('CHECKPOINT ESPECIAL', 'A Terra vista do espaço', 5); } }
  if (v.fase === 'espaco') { espaco.terra.rotation.y += dt * .02; espaco.nuv.rotation.y += dt * .028; espaco.nave.position.y = -4 + Math.sin(v.t * .8) * .15;
    if (v.t > 4.5 && !v.falou) { v.falou = true; dialogo([
      ['JohnJohn', 'K7… olha. É a Terra. A nossa casa.'],
      ['K7', '(o K7 encosta a mão na janela, em silêncio)'],
      ['JohnJohn', 'Tudo começou com uma cesta de piquenique vazia. E agora… a gente está no espaço.'],
      ['JohnJohn', 'As coordenadas apontam para um planeta aqui perto. Seja quem for o “O”, a gente chega primeiro.'],
      ['K7', 'UUH-UUH-AAH!'],
    ], concluiCap4); } }
};
const camVoo = dt => {
  if (!voo || voo.fase === 'chao') return false;
  if (voo.fase === 'sobe') { const alvo = new T3.Vector3(NAVE.x, nave.base + 1.6 + nave.g.position.y * .85, NAVE.z); camPos.set(NAVE.x + 13, nave.base + 3 + nave.g.position.y * .45, NAVE.z + 11); cam.position.lerp(camPos, clamp(dt * 3, 0, 1)); cam.lookAt(alvo); return true; }
  const t = voo.t, a = .15 + t * .025; espaco.cam.position.set(18 + Math.sin(a) * 8, -1 + Math.sin(t * .2) * 1.5, 128 - t * .6); espaco.cam.lookAt(0, 0, 0); return true;
};
const voltaTerra = () => {
  voo = null; if (espaco) espaco.on = false; cinema(false); chamasNave(false); nave.g.position.set(0, 0, 0); nave.g.rotation.x = 0;
  J.x = NAVE.x + 4; J.z = NAVE.z + 4; J.y = hgt(J.x, J.z); J.face = Math.atan2(NAVE.x - J.x, NAVE.z - J.z); jj.visible = true; camS.yaw = J.face + Math.PI;
  if (C2().k7real && !C2().falha) { k7Lugar('real'); K.x = J.x + 1.5; K.z = J.z + 1; K.y = hgt(K.x, K.z); }
  J.bloq = false; fechaCartao(); atualizaObjetivo(); salvar(true);
};
const concluiCap4 = () => {
  const c4 = C4(); c4.voou = true; c4.feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 4 CONCLUÍDO · CHECKPOINT ESPECIAL</div><h2>A Construção da Primeira Nave</h2>
    <ul>
      <li><i>🚀</i><b>Conquista:</b> JohnJohn e K7 construíram a primeira nave e viram a Terra do espaço.</li>
      <li><i>🤝</i><b>Equipe:</b> o Pip, engenheiro de outro mundo, agora faz parte da missão.</li>
      <li><i>⏳</i><b>Moeda do Tempo:</b> energia do tempo condensada. Você guardou ${Math.max(0, c4.moedas.length - c4.gastas)} — o que se gasta não volta.</li>
      <li><i>❓</i><b>Mistério:</b> um planeta próximo com sinais de vida… e “O” também está procurando.</li>
      <li><i>➡</i><b>Próximo:</b> Capítulo 5 — Primeiro Contato, no planeta Oryn.</li>
    </ul>
    <button class="t-btn" id="tc5">🚀 Viajar para Oryn (Capítulo 5)</button>
    <button class="t-btn g" id="tcT">Voltar para a Terra e explorar</button>
    <button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc5').onclick = () => { fechaCartao(); voo = null; partir('oryn'); };
  $('tcT').onclick = voltaTerra;
  $('tcM').onclick = () => { voltaTerra(); sair(); };
};
const iniciaCap4 = () => {
  ampInicio('terra', 4, 3);
  S.cap = 4; S.m = 0; S.passo = 0; S.c4 = novoC4(); fechaCartao(); criaCap4(); salvar(true);
  titulo('CAPÍTULO 4', 'A Construção da Primeira Nave', 3.6);
  setTimeout(() => dialogo([
    ['JohnJohn', 'Núcleo, estrutura, energia… e o Pip disse que a pedra antiga é o coração da nave.'],
    ['JohnJohn', 'Então é lá, no morro leste, que a gente vai construir. Bora, K7!'],
  ], () => { atualizaObjetivo(); iniciaMissao(); }), 900);
};

// ================= INVENTÁRIO, CABANAS POR DENTRO, DESAFIOS E PODERES NOVOS =================
const INV = () => S.inv || (S.inv = { armas: [], arma: 'pulso', ferr: [], ferrAtiva: null, bilhete: false, baus: {}, reparo: false, dica: false });
const ITENS = {
  pulso: { ic: '⚡', n: 'Pulso de Energia', d: 'Tiro teleguiado do JohnJohn guerreiro. Gasta pouca energia.' },
  onda: { ic: '💥', n: 'Onda de Choque', d: 'Explosão de energia em volta do JohnJohn guerreiro. Derruba tudo num raio de 8 metros. Gasta muita energia.' },
  banana: { ic: '🍌', n: 'Bananas Tecnológicas', d: 'Arma do K7. Teleguiadas e explosivas. Com Flocos Estelares ficam fortes.' },
  chave: { ic: '🔧', n: 'Chave Multiuso', d: 'Abre painéis parafusados e mecanismos antigos.' },
  soldador: { ic: '🔥', n: 'Soldador de Plasma', d: 'Conserta metal e peças da nave.' },
  scanner: { ic: '📡', n: 'Scanner Ampulheta', d: 'Aperte Q (ou o botão SCAN) para achar o segredo mais perto: baús, moedas e desafios.' },
};
const PODERES_INFO = {
  pulso: ['⚡', 'Pulso de Energia', 'Clique ou F (JohnJohn guerreiro).'], oculos: ['🕶️', 'Forma guerreiro', 'X tira e põe os óculos.'], troca: ['🔄', 'Troca de herói', 'C alterna JohnJohn e K7.'],
  salto: ['⬆️', 'Super salto (K7)', 'Espaço com o K7.'], banana: ['🍌', 'Bananas (K7)', 'Clique ou F com o K7.'], escalada: ['🧗', 'Escalada (K7)', 'Ande contra paredes de cipós.'],
  quietude: ['🧘', 'Quietude', 'Automático: quando você fica parado, os inimigos ficam mais lentos.'],
  luzAstra: ['✨', 'Luz de Astra', 'Automático: seus golpes às vezes causam dano dobrado nas criaturas do Overlord.'], forja: ['❤️‍🔥', 'Coração da Forja', 'Automático: você recebe 30% menos dano.'],
  tremor: ['👊', 'Tremor Colossal', 'Z: bate no chão e derruba inimigos em volta (recarrega em 12 s).'],
  retro: ['⏪', 'Retrocesso', 'B: volta 4 segundos no tempo (recarrega em 10 s). Ótimo contra quedas e golpes.'],
  pulsoSolar: ['☀️', 'Pulso Solar', 'O Pulso de Energia gasta quase metade da energia (presente do Império Solariano).'],
  cura: ['🌿', 'Cura Verde', 'V: recupera toda a energia e a vida (recarrega em 30 s). Presente da Confederação Verdan.'],
  escudo: ['🛡️', 'Escudo de Cristal', 'G: bolha de cristal que bloqueia mordidas e tiros por 6 segundos.'],
  gancho: ['🧲', 'Gancho magnético (K7)', 'Perto de uma âncora azul, aperte E com o K7.'],
  jato: ['🚀', 'Propulsor a Jato', 'Espaço no ar: segundo impulso do JohnJohn.'],
  pausa: ['⏳', 'Pausa do Tempo', 'T: gasta 1 Moeda do Tempo e deixa inimigos e tiros quase parados por 8 segundos.'],
};
const moedasDisp = () => S.c4 ? S.c4.moedas.length - S.c4.gastas : 0;
let pausaT = 0, dtE = 0, scanT = 0, scanCd = 0, dentroCab = null, cabinas = [], extras = [];
const ganha = (tipo, id, extra) => {
  const iv = INV(), it = ITENS[id] || { ic: PODERES_INFO[id][0], n: PODERES_INFO[id][1], d: PODERES_INFO[id][2] };
  if (tipo === 'arma' && !iv.armas.includes(id)) iv.armas.push(id);
  if (tipo === 'ferr' && !iv.ferr.includes(id)) { iv.ferr.push(id); if (id === 'scanner') iv.ferrAtiva = 'scanner'; }
  if (tipo === 'poder' && !S.poderes.includes(id)) S.poderes.push(id);
  som('ok'); setTimeout(() => som('pega'), 250); titulo(tipo === 'poder' ? 'NOVO PODER!' : tipo === 'arma' ? 'NOVA ARMA!' : 'NOVA FERRAMENTA!', it.ic + ' ' + it.n, 3.4);
  aviso(`${it.ic} <b>${it.n}</b> — ${it.d}${extra || ''} <br>Veja no <b>🎒 Inventário</b> (tecla <b>I</b>).`, 6); salvar(true);
};
// ---------- inventário ----------
let abaInv = 'armas';
const abreInv = (aba) => {
  if (J.bloq && ui.tCard.style.display !== 'grid') return; abaInv = aba || abaInv; const iv = INV(), c2 = S.c2, c3 = S.c3, c4 = S.c4;
  const card = (ic, n, d, extra = '') => `<div class="t-it"><b class="ic">${ic}</b><div><b>${n}</b><small>${d}</small>${extra}</div></div>`;
  let h = '';
  if (abaInv === 'armas') {
    const armasJ = (S.poderes.includes('pulso') ? ['pulso'] : []).concat(iv.armas);
    armasJ.forEach(a => h += card(ITENS[a].ic, ITENS[a].n, ITENS[a].d, iv.arma === a ? '<em class="eq">✔ EQUIPADA (JohnJohn)</em>' : `<button class="t-eq" data-arma="${a}">Equipar</button>`));
    if (S.poderes.includes('banana')) h += card('🍌', ITENS.banana.n, ITENS.banana.d, '<em class="eq">✔ do K7</em>');
    if (!armasJ.length && !S.poderes.includes('banana')) h += '<p class="t-vazio">Nenhuma arma ainda. Termine o Capítulo 1 e explore as cabanas.</p>';
  }
  if (abaInv === 'ferr') {
    iv.ferr.forEach(f => h += card(ITENS[f].ic, ITENS[f].n, ITENS[f].d, f === 'scanner' ? (iv.ferrAtiva === 'scanner' ? '<em class="eq">✔ NA MÃO (Q)</em>' : '<button class="t-eq" data-ferr="scanner">Segurar</button>') : '<em class="eq">✔ uso automático</em>'));
    if (!iv.ferr.length) h += '<p class="t-vazio">Nenhuma ferramenta ainda. Entre nas cabanas e resolva os desafios dos baús.</p>';
  }
  if (abaInv === 'itens') {
    const L = [];
    if (c2 && c2.cereal) L.push(['🥣', `Flocos Estelares × ${c2.cereal}`, 'O K7 come com R: força, salto e percepção.']);
    if (c4 && moedasDisp() > 0) L.push(['⏳', `Moedas do Tempo × ${moedasDisp()}`, 'Energia do tempo condensada. O que se gasta não volta.']);
    if (S.frag && S.frag.length && S.cap === 1 && !S.poderes.includes('oculos')) L.push(['🔷', `Fragmentos × ${S.frag.length}`, 'Pedaços azuis que reagem ao relógio.']);
    if (iv.bilhete) L.push(['📜', 'Bilhete antigo', '“Primeiro a Lua acorda, depois a Estrela brilha, e por fim o Tempo escorre.”']);
    if (c2 && c2.maeFeito) L.push(['🔺', 'Emblema do triângulo vermelho', 'Caiu do Coletor-Mãe. De quem será?']);
    if (c3 && c3.nucleo && !(c4 && c4.etapa >= 2)) L.push(['🧊', 'Núcleo tecnológico', 'Peça da nave.']);
    if (c3 && c3.terminal && !(c4 && c4.etapa >= 2)) L.push(['🔩', 'Peça de estrutura', 'Peça da nave.']);
    if (c3 && c3.celula && !(c4 && c4.etapa >= 2)) L.push(['🔋', 'Célula de energia', 'Peça da nave.']);
    if (c4 && c4.modulo && c4.etapa < 3) L.push(['🧭', 'Módulo de navegação', 'Leve para a nave.']);
    if (S.c6 && cristaisDisp() > 0) L.push(['🔷', `Cristais Vectra × ${cristaisDisp()}`, 'Usados na Oficina dos Engenheiros.']);
    if (S.c6 && S.c6.liga) L.push(['🧱', 'Liga Vectra', 'Metal levíssimo dos Engenheiros.']);
    if (c4 && c4.etapa >= 2) L.push(['🚀', `Nave: etapa ${c4.etapa}/5${iv.reparo ? ' · casco reforçado' : ''}`, 'No estaleiro, ao lado da pedra antiga.']);
    L.forEach(x => h += card(...x)); if (!L.length) h += '<p class="t-vazio">Mochila vazia por enquanto.</p>';
  }
  if (abaInv === 'poderes') {
    S.poderes.forEach(p => { const P = PODERES_INFO[p]; if (P) h += card(P[0], P[1], P[2], p === 'pausa' ? `<button class="t-eq" data-pausa="1">Usar agora (${moedasDisp()} ⏳)</button>` : ''); });
    if (!S.poderes.length) h += '<p class="t-vazio">Os poderes aparecem conforme a história avança.</p>';
  }
  const ab = [['armas', '⚔️ Armas'], ['ferr', '🛠️ Ferramentas'], ['itens', '🎒 Itens'], ['poderes', '✨ Poderes']].map(([k, n]) => `<button class="t-aba${k === abaInv ? ' on' : ''}" data-aba="${k}">${n}</button>`).join('');
  cartao(`<div class="cap">INVENTÁRIO · TECLA I</div><h2>🎒 Mochila do JohnJohn</h2><div class="t-abas">${ab}</div><div class="t-lista">${h}</div><button class="t-btn" id="tiF">Fechar e voltar ao jogo</button>`);
  ui.tCardC.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => abreInv(b.dataset.aba));
  ui.tCardC.querySelectorAll('[data-arma]').forEach(b => b.onclick = () => { INV().arma = b.dataset.arma; som('pega'); salvar(true); abreInv(); });
  ui.tCardC.querySelectorAll('[data-ferr]').forEach(b => b.onclick = () => { INV().ferrAtiva = b.dataset.ferr; som('pega'); salvar(true); abreInv(); });
  ui.tCardC.querySelectorAll('[data-pausa]').forEach(b => b.onclick = () => { fechaCartao(); pausaTempo(); });
  $('tiF').onclick = fechaCartao;
};
// ---------- armas, ferramenta e Pausa do Tempo ----------
const ondaChoque = () => {
  if (J.energia < 35) { aviso('Energia baixa para a Onda de Choque (precisa de 35).', 1.8); return; }
  J.energia -= 35; acao(J, 'tiro', .6); som('bum'); const p = new T3.Vector3(J.x, J.y + 1, J.z); explosao(p, 0x62d8ff, 60);
  for (let i = 0; i < 3; i++) setTimeout(() => onda(new T3.Vector3(J.x, J.y + .6 + i * .5, J.z), 0x9ff0ff), i * 90);
  const R8 = (q) => Math.hypot(q.x - J.x, q.z - J.z) < 8.5;
  if (phan && !phan.caindo && R8(phan.g.position)) phan.vis = Math.max(phan.vis, 4);
  faiscas.slice().forEach(f => { if (R8(f.g.position)) { explosao(f.g.position, 0xfff1a8, 34); scene.remove(f.g); faiscas = faiscas.filter(x => x !== f); S.faiscas++; atualizaObjetivo(); salvar(true); if (S.faiscas >= 3) concluiCapitulo(); } });
  sentinelas.forEach(s => { if (!s.caindo && R8(s.g.position)) derrubaSentinela(s); });
  alvosVivos().forEach(c => { if (R8(c.g.position)) derruba(c); });
  drones.forEach(d => { if (!d.caindo && R8(d.g.position)) { d.caindo = true; d.vy = 2; aviso('Drone derrubado!', 1.6); } });
  if (S.cap === 4 && LISTA()[S.m] && LISTA()[S.m].id === 'motores') condutores.forEach(c => { if (!c.aceso && R8(c.bola.position)) { acendeCondutor(c, true); atualizaObjetivo(); salvar(true); } });
  if (mae && R8(mae.g.position)) { mae.flash = .4; aviso('O escudo do Coletor-Mãe aguenta a onda. Só o K7 forte quebra.', 2.5); }
};
const pausaTempo = () => {
  if (!S.poderes.includes('pausa')) return; if (pausaT > 0) return;
  if (moedasDisp() < 1) { aviso('Sem <b>Moedas do Tempo</b> para gastar.', 2.5); return; }
  S.c4.gastas++; pausaT = 8; wrap.classList.add('pausa'); som('trans'); titulo('PAUSA DO TEMPO', '8 segundos', 1.6); salvar(true);
};
const usaFerramenta = () => {
  const iv = INV(); if (iv.ferrAtiva !== 'scanner') { if (iv.ferr.length) abreInv('ferr'); else aviso('Você ainda não tem ferramenta para usar (Q).', 2); return; }
  if (scanCd > 0) { aviso(`Scanner recarregando… ${Math.ceil(scanCd)}s`, 1.2); return; }
  if (MUNDO === 'umbra' && phan && !phan.caindo && Math.hypot(phan.g.position.x - J.x, phan.g.position.z - J.z) < 30) { phan.vis = 6; scanCd = 8; som('ping'); aviso('📡 O Scanner revelou o <b>Phantom</b>! Ataque agora!', 3); return; }
  const E = ctrlEnt(); const alvos = [];
  extras.forEach(x => { if (!x.semScan && x.cond() && !x.feito()) alvos.push([x.nomeScan, x.pos()]); });
  moedasM.forEach(m => { if (m.g.visible) alvos.push(['Moeda do Tempo', [m.x, m.z]]); });
  cereais.forEach(c => { if (!c.pego) alvos.push(['Flocos Estelares', [c.x, c.z]]); });
  if (!alvos.length) { aviso('📡 Scanner: nenhum segredo por perto. Você achou tudo!', 3); scanCd = 3; return; }
  alvos.sort((a, b) => Math.hypot(a[1][0] - E.x, a[1][1] - E.z) - Math.hypot(b[1][0] - E.x, b[1][1] - E.z)); const [n, p] = alvos[0];
  scanT = 7; scanCd = 12; som('ping'); objs.scanF.visible = true; objs.scanF.position.set(p[0], chaoEm(p[0], p[1], 99), p[1]);
  aviso(`📡 Scanner: <b>${n}</b> a ${Math.round(Math.hypot(p[0] - E.x, p[1] - E.z))} m (siga o feixe dourado).`, 5);
};
// ---------- cabanas com interior ----------
const CABS = [{ id: 'A', x: -16, z: -4, rot: .5, s: 1 }, { id: 'B', x: 15, z: -12, rot: -.4, s: 1 }, { id: 'C', x: -2, z: -24, rot: .05, s: 1.1 }];
const loc2mundo = (cb, lx, lz) => [cb.x + cb.s * (lx * Math.cos(cb.rot) + lz * Math.sin(cb.rot)), cb.z + cb.s * (-lx * Math.sin(cb.rot) + lz * Math.cos(cb.rot))];
const mundo2loc = (cb, x, z) => { const dx = (x - cb.x) / cb.s, dz = (z - cb.z) / cb.s; return [dx * Math.cos(cb.rot) - dz * Math.sin(cb.rot), dx * Math.sin(cb.rot) + dz * Math.cos(cb.rot)]; };
const bauMalha = () => { const b = new T3.Group(), mm = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .8 }); malha(new T3.BoxGeometry(.9, .48, .58), mm, 0, .24, 0, b); const tampa = new T3.Group(); tampa.position.set(0, .48, -.29); b.add(tampa); malha(new T3.BoxGeometry(.92, .12, .6), mm, 0, .06, .3, tampa); [-.36, .36].forEach(x => malha(new T3.BoxGeometry(.05, .5, .6), mat(0xb08d3c, { metalness: .6 }), x, .25, 0, b)); malha(new T3.BoxGeometry(.14, .14, .04), mat(0xd9b84a, { metalness: .7 }), 0, .42, .3, b); const l = luzPonto(0xffd58a, .6, 3); l.position.set(0, .8, .3); b.add(l); b.userData = { tampa, l }; return b; };
const texLousa = (linhas) => canv(512, 320, (g, w, h) => { g.fillStyle = '#1f3a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a34'; g.lineWidth = 18; g.strokeRect(0, 0, w, h); g.fillStyle = '#eef5e8'; g.font = '700 54px "Exo 2",sans-serif'; g.textAlign = 'center'; linhas.forEach((l, i) => g.fillText(l, w / 2, 110 + i * 90)); });
const cabana = (x, z, rot, s = 1) => {
  const cb = CABS.find(c => c.x === x && c.z === z) || { id: '?', x, z, rot, s }; const base = hgt(x, z); cb.base = base;
  const g = new T3.Group(); const madeira = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .85, transparent: true });
  madeira.map.wrapS = madeira.map.wrapT = T3.RepeatWrapping; madeira.map.repeat.set(2, 1);
  const paredes = new T3.Group(); g.add(paredes);
  const P = [[0, -2.44, 5.9, .12], [-2.94, 0, .12, 5], [2.94, 0, .12, 5], [-1.85, 2.44, 2.2, .12], [1.85, 2.44, 2.2, .12]];
  P.forEach(([lx, lz, w, d]) => { malha(new T3.BoxGeometry(w, 3, d), madeira, lx, 1.5, lz, paredes); const [wx, wz] = loc2mundo(cb, lx, lz); caixas.push({ x: wx, z: wz, w: w * s, d: d * s, rot: -rot, base, s, parede: true }); });
  malha(new T3.BoxGeometry(1.5, .75, .12), madeira, 0, 2.62, 2.44, paredes); // verga da porta
  malha(new T3.BoxGeometry(5.8, .08, 4.8), mat(0x7a5634, { roughness: .9 }), 0, .04, 0, g); // piso
  const telhado = new T3.CylinderGeometry(.01, 4.6, 2.4, 4, 1); telhado.rotateY(Math.PI / 4); telhado.scale(1, 1, .82);
  const teto = malha(telhado, mat(0x5b2f22, { roughness: .7, transparent: true }), 0, 4.15, 0, g);
  const porta = malha(new T3.BoxGeometry(1.1, 2, .08), mat(0x3b2416), -.95, 1, 2.0, g); porta.rotation.y = -1.3; // porta aberta
  const jan = brilho(0xffd58a, .9); const janelas = [malha(new T3.BoxGeometry(1, .8, .1), jan, -1.9, 1.8, 2.52, paredes), malha(new T3.BoxGeometry(1, .8, .1), jan, 1.9, 1.8, 2.52, paredes)];
  const chamine = malha(new T3.BoxGeometry(.5, 1.6, .5), mat(0x6c6c6c), 1.8, 4.4, -.8, g);
  malha(new T3.BoxGeometry(7, .2, 2), madeira, 0, .1, 3.4, g);
  const lampada = luzPonto(0xffd9a0, 1.1, 8); lampada.position.set(0, 2.6, 0); g.add(lampada);
  g.position.set(x, base, z); g.rotation.y = rot; g.scale.setScalar(s); scene.add(g);
  caixas.push({ x, z, w: 6.4 * s, d: 5.4 * s, rot: -rot, base, s, teto: true });
  cb.g = g; cb.janelas = janelas; cb.teto = teto; cb.chamine = chamine; cb.mats = [madeira, teto.material]; cb.dentro = false;
  // móveis e desafios
  const mov = (obj, lx, lz, r = .6, ry = 0) => { obj.position.set(lx, .08, lz); obj.rotation.y = ry; g.add(obj); const [wx, wz] = loc2mundo(cb, lx, lz); colisores.push({ x: wx, z: wz, r: r * s }); };
  const mesa = () => { const m = new T3.Group(), mm = new T3.MeshStandardMaterial({ map: texMadeira(), roughness: .85 }); malha(new T3.BoxGeometry(1.4, .07, .8), mm, 0, .75, 0, m); [[-.6, -.32], [.6, -.32], [-.6, .32], [.6, .32]].forEach(([a, b]) => malha(new T3.BoxGeometry(.07, .75, .07), mm, a, .37, b, m)); return m; };
  const bau = bauMalha(); mov(bau, -1.9, -1.8, .55); cb.bau = bau; if (cb.id === 'A') {
    const cama = new T3.Group(); malha(new T3.BoxGeometry(1, .4, 2), mat(0x6b4a2e), 0, .2, 0, cama); malha(new T3.BoxGeometry(.95, .15, 1.9), mat(0x3d5a8a), 0, .47, 0, cama); malha(new T3.BoxGeometry(.6, .12, .35), mat(0xeeeeee), 0, .6, -.7, cama); mov(cama, 2.2, -1.2, .8);
    const m = mesa(); const bil = malha(new T3.PlaneGeometry(.3, .4), new T3.MeshBasicMaterial({ color: 0xf3e6c4 }), .2, .79, 0, m); bil.rotation.x = -Math.PI / 2; bil.rotation.z = .3; mov(m, .4, -1.6, .7);
    malha(new T3.PlaneGeometry(1.3, .8), new T3.MeshBasicMaterial({ map: texLousa(['☀ ☾ ★ ⌛', 'qual a ordem?']) }), 1.2, 1.8, -2.37, g);
  } else if (cb.id === 'B') {
    const ban = mesa(); ban.scale.set(1.6, 1, 1); mov(ban, 1.4, -1.8, .8);
    const painel = new T3.Group(); malha(new T3.BoxGeometry(1.2, 1, .12), mat(0x3c4148, { metalness: .5 }), 0, 0, 0, painel); for (let i = 0; i < 9; i++) malha(new T3.SphereGeometry(.07, 10, 8), brilho(i % 2 ? 0x62d8ff : 0x334455, 1.2), -.3 + (i % 3) * .3, -.3 + Math.floor(i / 3) * .3, .08, painel); [-.5, .5].forEach(a => [-.4, .4].forEach(b => malha(new T3.CylinderGeometry(.04, .04, .05, 8), mat(0xaaaaaa, { metalness: .8 }), a, b, .08, painel).rotation.x = Math.PI / 2)); painel.position.set(0, 1.6, -2.36); g.add(painel);
    const est = new T3.Group(); malha(new T3.BoxGeometry(.3, 2, 1.4), mat(0x6b4a2e), 0, 1, 0, est); mov(est, 2.7, .6, .5);
  } else if (cb.id === 'C') {
    const m = mesa(); mov(m, 1.5, -1.6, .7); malha(new T3.PlaneGeometry(1.6, 1), new T3.MeshBasicMaterial({ map: texLousa(['2 · 4 · 8 · 16 · ?']) }), .9, 1.8, -2.37, g);
    const kp = new T3.Group(); malha(new T3.BoxGeometry(.3, .4, .06), mat(0x2b2f3a, { metalness: .5 }), 0, 0, 0, kp); malha(new T3.PlaneGeometry(.22, .1), brilho(0x9cff6a, 1.4), 0, .1, .035, kp); kp.position.set(0, .62, .3); bau.add(kp);
  }
  linearizar(g); cabinas.push(cb); return g;
};
// ---------- desafios (cartões interativos) ----------
const premioBau = (cb, fn) => { const iv = INV(); iv.baus[cb.id] = 1; cb.bau.userData.tampa.rotation.x = -1.7; cb.bau.userData.l.intensity = 2.5; explosao(cb.bau.getWorldPosition(new T3.Vector3()).setY(cb.base + 1), 0xffd84a, 40); fechaCartao(); fn(); };
const puzzleSimbolos = cb => {
  const S3 = ['☀', '☾', '★', '⌛'], v = [0, 0, 0];
  const desenha = (msg = '') => { cartao(`<div class="cap">DESAFIO · COFRE DE SÍMBOLOS</div><h2>🔒 Baú trancado</h2><p style="color:#bbb">Toque nos símbolos para trocar. Ache a ordem certa.${INV().bilhete ? ' <br><i>Bilhete: “Primeiro a Lua acorda, depois a Estrela brilha, e por fim o Tempo escorre.”</i>' : ' <br><i>Dica: tem um bilhete na mesa e um quadro na parede.</i>'}</p>
    <div class="t-dz">${v.map((k, i) => `<button class="t-sim" data-i="${i}">${S3[k]}</button>`).join('')}</div><p class="t-msgp">${msg}</p><button class="t-btn" id="tpOk">Abrir o baú</button><button class="t-btn g" id="tpX">Sair</button>`);
    ui.tCardC.querySelectorAll('.t-sim').forEach(b => b.onclick = () => { v[+b.dataset.i] = (v[+b.dataset.i] + 1) % 4; som('fala'); desenha(); });
    $('tpX').onclick = fechaCartao; $('tpOk').onclick = () => { if (v.join('') === '123') premioBau(cb, () => { ganha('ferr', 'chave'); }); else { som('bum'); desenha('❌ Não abriu. Tente outra ordem.'); } }; };
  desenha();
};
const puzzleLuzes = cb => {
  if (!INV().ferr.includes('chave')) { aviso('O painel está <b>parafusado</b>. Você precisa da <b>🔧 Chave Multiuso</b> (procure no baú da cabana do oeste).', 4); return; }
  let L = Array(9).fill(1); const vira = i => { [i, i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].forEach(k => { if (k >= 0 && k < 9) L[k] ^= 1; }); };
  [0, 4, 8, 2].forEach(i => vira(i)); if (L.every(Boolean)) vira(1);
  const desenha = () => { cartao(`<div class="cap">DESAFIO · PAINEL DE ENERGIA</div><h2>⚡ Acenda todas as luzes</h2><p style="color:#bbb">Cada botão troca ele mesmo e os vizinhos (cima, baixo, lados). Deixe os 9 acesos.</p>
    <div class="t-luzes">${L.map((k, i) => `<button class="t-luz${k ? ' on' : ''}" data-i="${i}"></button>`).join('')}</div><button class="t-btn g" id="tpR">Recomeçar</button><button class="t-btn g" id="tpX">Sair</button>`);
    ui.tCardC.querySelectorAll('.t-luz').forEach(b => b.onclick = () => { vira(+b.dataset.i); som('fala'); if (L.every(Boolean)) premioBau(cb, () => ganha('arma', 'onda', ' Equipe no inventário (aba Armas).')); else desenha(); });
    $('tpX').onclick = fechaCartao; $('tpR').onclick = () => puzzleLuzes(cb); };
  desenha();
};
const puzzleNumero = cb => {
  let d = '';
  const desenha = (msg = '') => { cartao(`<div class="cap">DESAFIO · SEQUÊNCIA</div><h2>🔢 Qual é o próximo número?</h2><p style="font-size:24px;text-align:center;letter-spacing:.1em"><b>2 · 4 · 8 · 16 · ?</b></p>
    <div class="t-visor">${d || '_'}</div><div class="t-tec">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div><p class="t-msgp">${msg}</p><button class="t-btn g" id="tpX">Sair</button>`);
    ui.tCardC.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; som('fala');
      if (k === '⌫') d = d.slice(0, -1); else if (k === 'OK') { if (d === '32') return premioBau(cb, () => { ganha('ferr', 'soldador'); setTimeout(() => ganha('ferr', 'scanner', ' Ele já está na sua mão.'), 3600); }); som('bum'); d = ''; return desenha('❌ Errado. Cada número é o dobro do anterior…'); } else if (d.length < 3) d += k; desenha(); });
    $('tpX').onclick = fechaCartao; };
  desenha();
};
const puzzleMemoria = () => {
  const cores = ['#ff5a5a', '#62d8ff', '#ffd23f', '#7be36a'], seq = []; for (let i = 0; i < 5; i++) seq.push(Math.floor(Math.random() * 4)); let pos = 0, mostrando = true; window.__eternumSeq = seq;
  const desenha = (msg, aceso = -1) => { cartao(`<div class="cap">DESAFIO · COFRE TEMPORAL</div><h2>⏳ Repita a sequência</h2><p style="color:#bbb">${msg}</p>
    <div class="t-simon">${cores.map((c, i) => `<button data-c="${i}" style="background:${c};opacity:${i === aceso ? 1 : .45};transform:scale(${i === aceso ? 1.08 : 1})"></button>`).join('')}</div><button class="t-btn g" id="tpX">Sair</button>`);
    $('tpX').onclick = () => { mostrando = false; fechaCartao(); };
    ui.tCardC.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (mostrando) return; const c = +b.dataset.c; som('ping');
      if (c !== seq[pos]) { som('bum'); pos = 0; mostra('❌ Errou! Olhe de novo…'); return; } pos++;
      if (pos >= seq.length) { INV().baus.D = 1; fechaCartao(); explosao(new T3.Vector3(CAV.x - 2.4, objs.c3.base + 1.2, CAV.z - 3.2), 0xffc83c, 50); ganha('poder', 'pausa', ' Use com <b>T</b>. Precisa de Moedas do Tempo.'); return; }
      desenha(`Certo! ${pos}/${seq.length}`, c); }); };
  const mostra = (txt) => { mostrando = true; pos = 0; let i = 0; desenha(txt || 'Memorize as cores…'); const passo = () => { if (!mostrando || !ui.tCard || ui.tCard.style.display !== 'grid') return; if (i >= seq.length) { mostrando = false; desenha('Sua vez! Toque as cores na mesma ordem.'); return; } desenha('Memorize as cores…', seq[i]); som('ping'); setTimeout(() => { desenha('Memorize as cores…'); i++; setTimeout(passo, 260); }, 520); }; setTimeout(passo, 700); };
  mostra();
};
// pontos de interação extras (baús, bilhete, cofre temporal, conserto da nave)
const montarExtras = () => {
  extras = [];
  CABS.forEach(cb => {
    const lx = -1.6, lz = -1.0; extras.push({ nomeScan: `Baú da cabana ${cb.id === 'A' ? 'do oeste' : cb.id === 'B' ? 'do leste' : 'grande'}`, pos: () => loc2mundo(cb, lx, lz), raio: 1.5, cond: () => true, feito: () => !!INV().baus[cb.id],
      rotulo: () => cb.id === 'B' ? 'Abrir o painel de energia' : 'Abrir o baú', acao: () => (cb.id === 'A' ? puzzleSimbolos : cb.id === 'B' ? puzzleLuzes : puzzleNumero)(cb) });
    if (cb.id === 'B') extras[extras.length - 1].pos = () => loc2mundo(cb, 0, -1.5);
  });
  const A = CABS[0]; extras.push({ nomeScan: 'Bilhete', pos: () => loc2mundo(A, .4, -.9), raio: 1.3, cond: () => true, feito: () => INV().bilhete, rotulo: () => 'Ler o bilhete', acao: () => { INV().bilhete = true; salvar(true); dialogo([['Bilhete', '“Para o meu baú: primeiro a Lua acorda, depois a Estrela brilha, e por fim o Tempo escorre.”'], ['JohnJohn', 'Lua, Estrela, Tempo… parecem os símbolos do cofre!']]); } });
  extras.push({ nomeScan: 'Cofre temporal (laboratório)', pos: () => [CAV.x - 2.4, CAV.z - 2.6], raio: 1.6, cond: () => !!(S.c3 && S.c3.porta), feito: () => !!INV().baus.D, rotulo: () => 'Abrir o cofre temporal', acao: puzzleMemoria });
  extras.push({ nomeScan: 'Dano no casco da nave', pos: () => [NAVE.x - 2.6, NAVE.z + 1.6], raio: 2.2, cond: () => !!(S.c4 && S.c4.voou), feito: () => INV().reparo, rotulo: () => 'Consertar o casco da nave', acao: () => {
    if (!INV().ferr.includes('soldador')) { aviso('O casco rachou na volta do espaço. Você precisa do <b>🔥 Soldador de Plasma</b> (baú da cabana grande).', 4); return; }
    acao(J, 'pegar', 1.2); som('trans'); for (let i = 0; i < 6; i++) setTimeout(() => explosao(new T3.Vector3(NAVE.x - 2, nave.base + 1.6, NAVE.z + 1.2), 0x9ff0ff, 14), i * 160);
    dialogo([['JohnJohn', 'Solda aqui… solda ali… pronto! O casco está mais forte do que antes.'], ['Pip', 'Uau! Com esse reforço a nave aguenta tempestades de meteoros. E olha: caiu uma Moeda do Tempo da rachadura!']], () => { INV().reparo = true; S.c4.moedas.push(100); aviso('Casco reforçado! <b>+1 Moeda do Tempo</b>.', 3.5); salvar(true); }); } });
  extras.push({ nomeScan: 'Painel de navegação', semScan: true, pos: () => [NAVE.x + 3, NAVE.z - 1.5], raio: 2, cond: () => !!(S.c4 && S.c4.feito) && !voo, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav });
  // marcador do scanner (feixe dourado)
  objs.scanF = farol(0xffd23f);
};
const procuraExtras = E => { for (const x of extras) { if (!x.cond() || x.feito()) continue; const p = x.pos(); if (Math.hypot(E.x - p[0], E.z - p[1]) < x.raio) return { rotulo: x.rotulo(), acao: x.acao, pos: p }; } return null; };
// atualização: cabanas (vê por dentro), pausa do tempo, scanner, faíscas do casco
const atualizaExtras = dt => {
  const E = ctrlEnt(); dentroCab = null;
  cabinas.forEach(cb => { const [lx, lz] = mundo2loc(cb, E.x, E.z); const d = Math.abs(lx) < 2.95 && Math.abs(lz) < 2.5 && E.y < cb.base + 2.6 * cb.s; if (d) dentroCab = cb;
    if (d !== cb.dentro) { cb.dentro = d; cb.teto.visible = !d; cb.chamine.visible = !d; cb.janelas.forEach(j => j.visible = !d); cb.mats.forEach(m => { m.opacity = d ? .22 : 1; m.depthWrite = !d; }); } });
  if (pausaT > 0) { pausaT -= dt; if (Math.floor(pausaT * 2) !== Math.floor((pausaT + dt) * 2)) som('passo'); if (pausaT <= 0) { wrap.classList.remove('pausa'); aviso('O tempo voltou ao normal.', 1.5); } }
  if (scanCd > 0) scanCd -= dt; if (scanT > 0) { scanT -= dt; objs.scanF.userData.anel.scale.setScalar(1 + Math.sin(tempo * 5) * .2); if (scanT <= 0) objs.scanF.visible = false; }
  if (S.c4 && S.c4.voou && !INV().reparo && nave && rnd() < .25) faisca(NAVE.x - 2.2 + rnd() * .4, nave.base + 1.6 + rnd() * .3, NAVE.z + 1.2, 0x9ff0ff, .5);
  cabinas.forEach(cb => { if (!INV().baus[cb.id]) cb.bau.userData.l.intensity = .5 + Math.sin(tempo * 3) * .3; });
  const bar = ui.tBar && ui.tBar.firstElementChild; if (bar) { const a = INV().arma === 'onda' ? '💥 Onda de Choque' : '⚡ Pulso'; const t = `Energia de JohnJohn · ${a}`; if (bar.textContent !== t) bar.textContent = t; }
  if (!INV().dica && !J.bloq && msgT <= 0 && tempo > 8) { INV().dica = true; aviso('Novidade: aperte <b>I</b> ou toque em <b>🎒</b> para abrir o <b>inventário</b>. As cabanas agora têm porta: entre e procure os baús!', 7); }
};

// ================= CAPÍTULO 5 — PRIMEIRO CONTATO (planeta Oryn) =================
// Primeiro planeta fora da Terra: ecossistema próprio, cogumelos gigantes, cristais, criaturas (Lumis e Craxos),
// o mesmo monólito da ampulheta, a civilização Tholi, o vale da névoa ácida com gêiseres e o painel de destinos da nave.
const POUSO = { x: 0, z: 62 }, ALDEIA = { x: -46, z: 20 }, MONO = { x: 14, z: -16 }, FAZ = { x: -20, z: -4 }, NEV = { x: 48, z: -46, r: 17 };
const THESSA = { x: ALDEIA.x + 15, z: ALDEIA.z + 2 };
const ORY_TRILHAS = [[[POUSO.x, POUSO.z], [-2, 40], [-20, 26], [ALDEIA.x + 12, ALDEIA.z]], [[-2, 40], [8, 12], [MONO.x, MONO.z]], [[-20, 26], [FAZ.x, FAZ.z]], [[MONO.x, MONO.z], [28, -28], [NEV.x - 20, NEV.z + 14]]];
const trilhaO = (x, z) => { let m = 1e9; for (const L of ORY_TRILHAS) for (let i = 0; i < L.length - 1; i++) m = Math.min(m, segD(x, z, L[i], L[i + 1])); return m; };
const hOryn0 = (x, z) => 3.2 * Math.sin(x * .028) * Math.cos(z * .024) + 1.8 * Math.sin((x - z) * .045) + .8 * Math.sin(x * .11 + 2) * Math.sin(z * .09);
const PLANOS = [[POUSO, 12], [ALDEIA, 22], [MONO, 10], [FAZ, 10]].map(([c, r]) => [c.x, c.z, r, hOryn0(c.x, c.z) * .5]);
const hOryn = (x, z) => {
  let h = hOryn0(x, z);
  for (const [cx, cz, r, a] of PLANOS) { const d = Math.hypot(x - cx, z - cz); if (d < r + 9) h = lerp(a, h, ease(clamp((d - r) / 9, 0, 1))); }
  const dn = Math.hypot(x - NEV.x, z - NEV.z); if (dn < NEV.r + 16) h = lerp(h, -3.4, ease(clamp(1 - (dn - NEV.r + 2) / 16, 0, 1)));
  const dt = trilhaO(x, z); if (dt < 4) h = lerp(h, h * .75, 1 - dt / 4);
  const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35;
  return h;
};
const C5 = () => S.c5 || (S.c5 = novoC5());
const novoC5 = () => ({ pousou: false, mono: false, thessa: false, craxos: [0, 0, 0, 0, 0], cristal: false, purificou: false, anciao: false, feito: false });
const MISSOES5 = [
  { id: 'monolito', nome: 'Não estamos sozinhos', passos: [{ txt: 'O relógio apita para o <b>monólito</b> ao norte do pouso. Vá ver', alvo: [MONO.x, MONO.z + 2.2], raio: 3, usar: true, rotulo: 'Tocar o monólito' }] },
  { id: 'thessa', nome: 'Primeiro contato', passos: [{ txt: 'Alguém observa vocês da colina oeste. Vá até a <b>aldeia</b> com calma', alvo: [THESSA.x, THESSA.z], raio: 3, usar: true, rotulo: 'Falar com a estranha' }] },
  { id: 'craxos', nome: 'A fazenda de cristais', passos: [{ txt: 'Proteja a fazenda de cristais dos <b>Craxos</b>: Pulso, Onda de Choque ou bananas do K7', alvo: null }] },
  { id: 'nevoa', nome: 'O vale da névoa ácida', passos: [
    { txt: 'Atravesse o vale da <b>névoa ácida</b> (pise nos <b>gêiseres</b>!) e pegue o cristal de purificação', alvo: [NEV.x, NEV.z], raio: 2.4, usar: true, rotulo: 'Pegar o cristal de purificação' },
    { txt: 'Leve o cristal para a <b>fazenda de cristais</b>', alvo: [FAZ.x, FAZ.z], raio: 3, usar: true, rotulo: 'Purificar a fazenda' }] },
  { id: 'anciao', nome: 'O conselho dos Tholi', passos: [{ txt: 'O <b>Ancião</b> quer falar com vocês no centro da aldeia', alvo: [ALDEIA.x + 2.4, ALDEIA.z], raio: 2.8, usar: true, rotulo: 'Falar com o Ancião' }] },
];
let craxos = [], lumis = [], geiseres = [], nevoaS = [], npcs = [], escudoT = 0, escudoCd = 0, escudoM = null, viagem = null, pousoCena = null, naveO = null, cristalM = null, fazCristais = [], impulso = new Map();
const texNevoa = () => canv(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(190,255,120,.75)'); gr.addColorStop(1, 'rgba(190,255,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const tholi = (pele, manto, alt = 1, idoso = false) => {
  const g = new T3.Group(), pm = mat(pele, { roughness: .55 }), mm = mat(manto, { roughness: .8 });
  const rob = malha(new T3.CylinderGeometry(.22, .5, 1.3, 14), mm, 0, .65, 0, g);
  malha(new T3.CylinderGeometry(.2, .24, .55, 12), mm, 0, 1.55, 0, g);
  malha(new T3.CylinderGeometry(.06, .08, .35, 8), pm, 0, 1.95, 0, g);
  const cab = new T3.Group(); cab.position.y = 2.2; g.add(cab);
  const cr = malha(new T3.SphereGeometry(.24, 16, 12), pm, 0, .08, 0, cab); cr.scale.set(1, 1.35, 1.05);
  [-1, 1].forEach(s => { const o = malha(new T3.SphereGeometry(.075, 10, 8), mat(0x0a0a12, { roughness: .1, metalness: .3 }), s * .1, .1, .19, cab); o.scale.set(1, 1.4, .6); malha(new T3.SphereGeometry(.02, 6, 4), new T3.MeshBasicMaterial({ color: 0xffffff }), s * .085, .15, .235, cab);
    const an = malha(new T3.ConeGeometry(.04, .38, 8), pm, s * .15, .38, -.04, cab); an.rotation.z = -s * .45; malha(new T3.SphereGeometry(.035, 8, 6), brilho(0x7ff0ff, 2), s * .3, .55, -.04, cab); });
  const bracos = [-1, 1].map(s => { const b = new T3.Group(); b.position.set(s * .27, 1.75, 0); g.add(b); malha(new T3.CylinderGeometry(.05, .045, .75, 8), mm, 0, -.37, 0, b); malha(new T3.SphereGeometry(.06, 8, 6), pm, 0, -.78, 0, b); b.rotation.z = s * .12; return b; });
  if (idoso) { const cj = malha(new T3.CylinderGeometry(.03, .035, 2.2, 6), mat(0x6b4a2e), .45, 1.1, .1, g); malha(new T3.OctahedronGeometry(.12, 0), brilho(0x7ff0ff, 2.2), .45, 2.28, .1, g); bracos[1].rotation.z = .35; }
  malha(new T3.TorusGeometry(.23, .03, 6, 20), brilho(0xffc83c, 1.1), 0, 1.3, 0, g).rotation.x = Math.PI / 2;
  g.scale.setScalar(alt); g.userData = { cab, bracos }; return g;
};
const craxoMalha = () => {
  const g = new T3.Group(), cor = mat(0x2a1430, { roughness: .35, metalness: .2 });
  const corpo = malha(new T3.SphereGeometry(.5, 16, 12), cor, 0, .42, 0, g); corpo.scale.set(1, .5, 1.35);
  for (let i = 0; i < 5; i++) { const e = malha(new T3.ConeGeometry(.07, .35, 6), mat(0x8a2be2, { emissive: 0x5a1aa0, emissiveIntensity: .8 }), 0, .62, -.45 + i * .22, g); e.rotation.x = -.3; }
  [-1, 1].forEach(s => malha(new T3.SphereGeometry(.06, 8, 6), brilho(0xff3b3b, 2.6), s * .14, .5, .62, g));
  const pernas = []; for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3; const p = new T3.Group(); p.position.set(s * .38, .38, -.35 + k * .35); g.add(p); const l = malha(new T3.CylinderGeometry(.03, .02, .6, 5), cor, s * .22, -.18, 0, p); l.rotation.z = s * 1.0; pernas.push(p); }
  g.userData = { pernas }; return g;
};
const montarOryn = () => {
  // terreno (violeta e azul-petróleo, trilhas de areia rosada, vale da névoa amarelado)
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = hOryn(x, z); pos.setY(i, h);
    const n = .5 + .5 * Math.sin(x * .21 + z * .13) * Math.sin(z * .19 - x * .07), m = .5 + .5 * Math.sin(x * .05 - 1) * Math.cos(z * .06);
    c.setRGB(.10 + n * .06, .20 + n * .07, .26 + n * .06); c.lerp(new T3.Color(.30, .13, .38), clamp(m - .3, 0, .75));
    const dt = trilhaO(x, z); if (dt < 2.6) c.lerp(new T3.Color(.66, .5, .44), clamp(1 - (dt - 1.2) / 1.4, 0, 1));
    const dn = Math.hypot(x - NEV.x, z - NEV.z); if (dn < NEV.r + 8) c.lerp(new T3.Color(.5, .52, .2), clamp(1 - (dn - NEV.r) / 8, 0, .85));
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .92 })); chao.receiveShadow = true; scene.add(chao);
  // céu: planeta com anéis e duas luas
  const pl = new T3.Group(); const gp = new T3.Mesh(new T3.SphereGeometry(70, 40, 24), new T3.MeshBasicMaterial({ color: 0xd98a5a, fog: false })); pl.add(gp);
  const an = new T3.Mesh(new T3.RingGeometry(92, 130, 64), new T3.MeshBasicMaterial({ color: 0xf2c9a0, transparent: true, opacity: .55, side: T3.DoubleSide, fog: false })); an.rotation.x = 1.25; pl.add(an);
  pl.position.set(-260, 230, -480); scene.add(pl);
  [[220, 260, -420, 18, 0xe9e2ff], [330, 160, -380, 9, 0x9fd4ff]].forEach(([x, y, z, r, k]) => { const l = new T3.Mesh(new T3.SphereGeometry(r, 24, 16), new T3.MeshBasicMaterial({ color: k, fog: false })); l.position.set(x, y, z); scene.add(l); });
  // fora das áreas especiais
  const livre = (x, z, m = 0) => trilhaO(x, z) > 4.5 + m && Math.hypot(x - POUSO.x, z - POUSO.z) > 15 && Math.hypot(x - ALDEIA.x, z - ALDEIA.z) > 25 && Math.hypot(x - MONO.x, z - MONO.z) > 12 && Math.hypot(x - FAZ.x, z - FAZ.z) > 12 && Math.hypot(x - NEV.x, z - NEV.z) > NEV.r + 7;
  // cogumelos gigantes (tronco claro, chapéu colorido e lamelas que brilham)
  const pts = []; R = 51; for (let i = 0; i < 2400 && pts.length < 300; i++) { const x = (rnd() - .5) * 310, z = (rnd() - .5) * 310; if (!livre(x, z) || pts.some(p => Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4)) continue; pts.push({ x, z, s: .7 + rnd() * .9, r: rnd() * 6 }); }
  const tg = new T3.CylinderGeometry(.22, .38, 4, 8); tg.translate(0, 2, 0); const capG = new T3.SphereGeometry(2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); const lamG = new T3.CircleGeometry(1.95, 20); lamG.rotateX(Math.PI / 2);
  const tron = new T3.InstancedMesh(tg, mat(0xd9cbb5, { roughness: .7 }), pts.length), caps = new T3.InstancedMesh(capG, mat(0xffffff, { roughness: .55 }), pts.length), lam = new T3.InstancedMesh(lamG, new T3.MeshBasicMaterial({ color: 0xffffff }), pts.length);
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), v = new T3.Vector3(), e = new T3.Euler(), sc = new T3.Vector3(), cc = new T3.Color(), PAL = [0x3fd0c9, 0xb04fd8, 0xff7a59, 0x5a8cff, 0xf2d24b];
  pts.forEach((p, i) => { const y = hOryn(p.x, p.z) - .1, hh = 4 * p.s * 1.1; e.set(0, p.r, 0); q.setFromEuler(e); m4.compose(v.set(p.x, y, p.z), q, sc.set(p.s, p.s * 1.1, p.s)); tron.setMatrixAt(i, m4);
    m4.compose(v.set(p.x, y + hh - .2, p.z), q, sc.set(p.s, p.s * .55, p.s)); caps.setMatrixAt(i, m4); m4.compose(v.set(p.x, y + hh - .22, p.z), q, sc.set(p.s, 1, p.s)); lam.setMatrixAt(i, m4);
    const k = PAL[i % PAL.length]; cc.set(k); caps.setColorAt(i, cc); cc.set(k).lerp(new T3.Color(0xffffff), .45); lam.setColorAt(i, cc); colisores.push({ x: p.x, z: p.z, r: .35 * p.s }); });
  [tron, caps, lam].forEach(m => { m.castShadow = m !== lam; m.receiveShadow = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  // cristais violetas
  const cp = []; for (let i = 0; i < 900 && cp.length < 110; i++) { const x = (rnd() - .5) * 300, z = (rnd() - .5) * 300; if (livre(x, z, 1)) cp.push({ x, z, s: .5 + rnd() * 1.2 }); }
  const crG = new T3.OctahedronGeometry(.5, 0); const cris = new T3.InstancedMesh(crG, mat(0x9b6cff, { roughness: .12, metalness: .1, emissive: 0x4a1aa0, emissiveIntensity: .7 }), cp.length * 3);
  let ci = 0; cp.forEach(p => { for (let k = 0; k < 3; k++) { e.set((rnd() - .5) * .6, rnd() * 3, (rnd() - .5) * .6); q.setFromEuler(e); m4.compose(v.set(p.x + (rnd() - .5) * 1.2, hOryn(p.x, p.z) + .6 * p.s, p.z + (rnd() - .5) * 1.2), q, sc.set(p.s * .7, p.s * 2.6, p.s * .7)); cris.setMatrixAt(ci++, m4); } colisores.push({ x: p.x, z: p.z, r: .6 * p.s }); });
  cris.castShadow = true; scene.add(cris);
  // vegetação baixa alienígena
  const NT = LEVE ? 1800 : 4200, tG = new T3.ConeGeometry(.07, .5, 4); tG.translate(0, .25, 0); const tuf = new T3.InstancedMesh(tG, mat(0xffffff, { roughness: .8 }), NT);
  for (let i = 0; i < NT; i++) { let x, z; do { x = (rnd() - .5) * 200; z = (rnd() - .5) * 200 + 10; } while (trilhaO(x, z) < 1.8 || Math.hypot(x - NEV.x, z - NEV.z) < NEV.r || Math.hypot(x - POUSO.x, z - POUSO.z) < 6); e.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5); q.setFromEuler(e); const s = .5 + rnd() * .7; m4.compose(v.set(x, hOryn(x, z), z), q, sc.set(s, s * (.8 + rnd() * .6), s)); tuf.setMatrixAt(i, m4); cc.setHSL(rnd() < .5 ? .5 + rnd() * .05 : .78 + rnd() * .06, .55, .38 + rnd() * .12); tuf.setColorAt(i, cc); }
  tuf.instanceColor.needsUpdate = true; tuf.receiveShadow = true; scene.add(tuf);
  // monólito com a mesma ampulheta da Terra + arcos de metal
  const mo = new T3.Group(); mo.position.set(MONO.x, hOryn(MONO.x, MONO.z), MONO.z); scene.add(mo);
  const mm = new T3.MeshStandardMaterial({ map: texRuna(), roughness: .6, metalness: .3, emissive: 0x62d8ff, emissiveIntensity: 0 });
  const mon = malha(new T3.BoxGeometry(1.5, 6, .7), mm, 0, 3, 0, mo); colisores.push({ x: MONO.x, z: MONO.z, r: 1.1 });
  const met = mat(0x8a9098, { metalness: .35, roughness: .4 }); [-1, 1].forEach(s => { const a = malha(new T3.TorusGeometry(3.4, .3, 8, 30, Math.PI * .9), met, s * 4.2, -.4, -1.5, mo); a.rotation.set(0, s * .6, s * .3); malha(new T3.TorusGeometry(3.4, .05, 6, 30, Math.PI * .9), brilho(0x62d8ff, 1.3), s * 4.2, -.4, -1.1, mo).rotation.set(0, s * .6, s * .3); });
  const ml = luzPonto(0x62d8ff, 0, 14); ml.position.y = 4; mo.add(ml); objs.mono = { m: mon, l: ml };
  // aldeia Tholi: domos, totem de cristal e moradores
  const aldY = hOryn(ALDEIA.x, ALDEIA.z), domo = mat(0xd9a37a, { roughness: .85 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, r = 13, x = ALDEIA.x + Math.cos(a) * r, z = ALDEIA.z + Math.sin(a) * r; const d = new T3.Group(); d.position.set(x, hOryn(x, z), z); d.rotation.y = -a - Math.PI / 2; scene.add(d);
    malha(new T3.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domo, 0, 0, 0, d); malha(new T3.BoxGeometry(1.1, 1.7, .3), mat(0x2a1a14), 0, .85, 2.45, d); malha(new T3.TorusGeometry(2.62, .08, 6, 40), brilho(0x7ff0ff, 1.2), 0, .9, 0, d).rotation.x = Math.PI / 2; malha(new T3.ConeGeometry(.15, 1.2, 6), mat(0xd9a37a), 0, 3, 0, d);
    colisores.push({ x, z, r: 2.7 }); }
  const tot = new T3.Group(); tot.position.set(ALDEIA.x, aldY, ALDEIA.z); scene.add(tot); malha(new T3.CylinderGeometry(1.2, 1.5, .5, 10), mat(0x6e5a6a, { flatShading: true }), 0, .25, 0, tot);
  const tc = malha(new T3.OctahedronGeometry(.9, 0), brilho(0x7ff0ff, 1.8), 0, 2.2, 0, tot); tc.scale.y = 1.6; const tl = luzPonto(0x7ff0ff, 2, 18); tl.position.y = 2.4; tot.add(tl); colisores.push({ x: ALDEIA.x, z: ALDEIA.z, r: 1.6 }); objs.totem = tc;
  npcs = [];
  const npc = (g, x, z, face, nome) => { g.position.set(x, hOryn(x, z), z); g.rotation.y = face; scene.add(g); colisores.push({ x, z, r: .5 }); const o = { g, x, z, nome, fase: rnd() * 6 }; npcs.push(o); return o; };
  objs.thessa = npc(tholi(0x6fa8dc, 0x2f7f8f, 1.0), THESSA.x, THESSA.z, Math.PI / 2, 'Thessa');
  objs.anciao = npc(tholi(0x8fb3d9, 0x6b3fa0, 1.08, true), ALDEIA.x + 2.6, ALDEIA.z - 1.6, Math.PI / 2, 'Ancião');
  [[-6, 7], [5, -8], [-9, -5]].forEach(([dx, dz], i) => npc(tholi([0x7fb0e0, 0x6a9ad0, 0x88c0e8][i], [0xa05a3a, 0x3a6a3a, 0x5a4a8a][i], .92 + i * .05), ALDEIA.x + dx, ALDEIA.z + dz, rnd() * 6, 'Tholi'));
  // fazenda de cristais (doentes até a purificação)
  fazCristais = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 3 + (i % 3) * 1.6, x = FAZ.x + Math.cos(a) * r, z = FAZ.z + Math.sin(a) * r; const k = malha(new T3.OctahedronGeometry(.45, 0), mat(0x6a5a6e, { roughness: .4, emissive: 0x2a2030, emissiveIntensity: .3 }), x, hOryn(x, z) + .7, z); k.scale.set(.8, 2.2, .8); k.rotation.y = a; scene.add(k); fazCristais.push(k); }
  placaO(FAZ.x + 7, FAZ.z + 7, 'Fazenda de Cristais', 'Tholi');
  // vale da névoa ácida: névoa, gêiseres e o cristal de purificação
  const tn = texNevoa(); nevoaS = []; for (let i = 0; i < (LEVE ? 26 : 46); i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (NEV.r + 3), x = NEV.x + Math.cos(a) * r, z = NEV.z + Math.sin(a) * r; const sp = new T3.Sprite(new T3.SpriteMaterial({ map: tn, transparent: true, opacity: .32, depthWrite: false })); const s = 7 + rnd() * 6; sp.scale.set(s, s * .55, 1); sp.position.set(x, hOryn(x, z) + .8 + rnd() * 2, z); scene.add(sp); nevoaS.push({ sp, x, z, f: rnd() * 6, y0: sp.position.y }); }
  const dir = new T3.Vector2(NEV.x - MONO.x, NEV.z - MONO.z).normalize();
  geiseres = [24, 15, 7].map((d, i) => { const x = NEV.x - dir.x * d, z = NEV.z - dir.y * d, y = hOryn(x, z); const gg = new T3.Group(); gg.position.set(x, y, z); scene.add(gg);
    malha(new T3.CylinderGeometry(.75, .95, .3, 16), mat(0x5a4a3a, { flatShading: true }), 0, .1, 0, gg); malha(new T3.TorusGeometry(.7, .08, 8, 24), brilho(0x9cff6a, 1.4), 0, .26, 0, gg).rotation.x = Math.PI / 2;
    const jato = new T3.Mesh(new T3.CylinderGeometry(.3, .55, 4, 14, 1, true), new T3.MeshBasicMaterial({ color: 0xd8ffc8, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false })); jato.position.y = 2.2; gg.add(jato);
    return { x, z, y, jato, f: i * 1.3, alvo: [NEV.x - dir.x * Math.max(0, d - 9), NEV.z - dir.y * Math.max(0, d - 9)] }; });
  const ped = new T3.Group(); ped.position.set(NEV.x, hOryn(NEV.x, NEV.z), NEV.z); scene.add(ped); malha(new T3.CylinderGeometry(.6, .8, 1, 8), mat(0x6e6a62, { flatShading: true }), 0, .5, 0, ped);
  const cri = malha(new T3.OctahedronGeometry(.4, 0), brilho(0xe8fbff, 2.4), 0, 1.6, 0, ped); cri.scale.y = 1.5; const crl = luzPonto(0xe8fbff, 2, 9); crl.position.y = 1.6; ped.add(crl); cristalM = { g: cri, l: crl }; colisores.push({ x: NEV.x, z: NEV.z, r: .8 });
  placaO(NEV.x - dir.x * 30, NEV.z - dir.y * 30, 'Perigo: névoa ácida', 'Use os gêiseres');
  // Lumis (águas-vivas flutuantes)
  lumis = []; for (let i = 0; i < 16; i++) { const g = new T3.Group(); const b = malha(new T3.SphereGeometry(.4, 16, 10, 0, Math.PI * 2, 0, Math.PI * .6), new T3.MeshStandardMaterial({ color: 0x7ff0ff, transparent: true, opacity: .55, emissive: 0x2fb0c0, emissiveIntensity: 1.1, roughness: .2, side: T3.DoubleSide }), 0, 0, 0, g);
    for (let k = 0; k < 5; k++) { const t = malha(new T3.CylinderGeometry(.015, .005, .9, 4), brilho(0xb0ffff, 1.2), Math.cos(k * 1.26) * .2, -.45, Math.sin(k * 1.26) * .2, g); }
    let x, z; do { x = (rnd() - .5) * 180; z = (rnd() - .5) * 180 + 10; } while (Math.hypot(x - NEV.x, z - NEV.z) < NEV.r + 4); g.position.set(x, hOryn(x, z) + 3, z); scene.add(g); lumis.push({ g, cx: x, cz: z, f: rnd() * 6, r: 3 + rnd() * 5 }); }
  // plataforma de pouso e a nave
  const pad = new T3.Group(); pad.position.set(POUSO.x, hOryn(POUSO.x, POUSO.z), POUSO.z); scene.add(pad); malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad); malha(new T3.TorusGeometry(4.6, .05, 6, 48), brilho(0x62d8ff, .9), 0, .05, 0, pad).rotation.x = Math.PI / 2;
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(POUSO.x, hOryn(POUSO.x, POUSO.z), POUSO.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: POUSO.x, z: POUSO.z, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [POUSO.x + 3.2, POUSO.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }];
};
const placaO = (x, z, t1, t2) => { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ map: texPlaca(t1, t2), roughness: .8 }); malha(new T3.CylinderGeometry(.06, .07, 1.6, 6), mat(0x6a5a7a), 0, .8, 0, g); malha(new T3.BoxGeometry(1.3, .65, .06), [mat(0x4a3a5a), mat(0x4a3a5a), mat(0x4a3a5a), mat(0x4a3a5a), m, mat(0x4a3a5a)], 0, 1.45, 0, g); g.position.set(x, hgt(x, z), z); g.lookAt(POUSO.x, g.position.y, POUSO.z); scene.add(g); };
const montarComuns = () => {
  objs.farol = farol();
  const mk = new T3.Group(); mk.add(new T3.Mesh(new T3.OctahedronGeometry(.26, 0), new T3.MeshBasicMaterial({ color: 0xffd23f }))); const an = new T3.Mesh(new T3.TorusGeometry(.42, .035, 8, 32), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .85 })); an.rotation.x = Math.PI / 2; mk.add(an); mk.visible = false; scene.add(mk); objs.marcador = mk;
  objs.scanF = farol(0xffd23f);
};
// escolha diplomática
const escolha = (titulo2, pergunta, ops, ok) => {
  const ordem = ops.map((o, i) => i).sort(() => Math.random() - .5);
  cartao(`<div class="cap">DIPLOMACIA · ESCOLHA COM CUIDADO</div><h2>${titulo2}</h2><p style="color:#ddd">${pergunta}</p>${ordem.map(i => `<button class="t-btn g" data-o="${i}" style="text-align:left">💬 ${ops[i].t}</button>`).join('')}`);
  ui.tCardC.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = ops[+b.dataset.o]; fechaCartao(); som(o.ok ? 'ok' : 'bum'); if (o.ok) dialogo(o.r, ok); else dialogo(o.r, () => escolha(titulo2, pergunta, ops, ok)); });
};
const criaOryn = () => {
  const c5 = C5(); if (c5.mono) { objs.mono.m.material.emissiveIntensity = .5; objs.mono.l.intensity = 2; }
  if (c5.cristal) { cristalM.g.visible = false; cristalM.l.intensity = 0; }
  if (c5.purificou) fazCristais.forEach(k => { k.material.color.set(0x7ff0ff).convertSRGBToLinear(); k.material.emissive.set(0x2fb0c0).convertSRGBToLinear(); k.material.emissiveIntensity = 1.4; });
};
const criaCraxos = () => { craxos.forEach(c => scene.remove(c.g)); craxos = [];
  for (let i = 0; i < 5; i++) { if (C5().craxos[i]) continue; const a = i / 5 * Math.PI * 2, x = FAZ.x + Math.cos(a) * 9, z = FAZ.z + Math.sin(a) * 9; const g = craxoMalha(); g.position.set(x, hOryn(x, z), z); scene.add(g); linearizar(g); craxos.push({ g, i, x, z, face: 0, cd: 0, caindo: false, f: rnd() * 6, tipoIni: 'craxo' }); } };
const derrubaCraxo = c => { if (c.caindo) return; c.caindo = true; explosao(c.g.position.clone().setY(c.g.position.y + .4), 0xb04fd8, 34); onda(c.g.position.clone().setY(c.g.position.y + .4), 0xb04fd8); som('bum'); scene.remove(c.g); C5().craxos[c.i] = 1; aviso('Craxo derrotado!', 1.3);
  atualizaObjetivo(); salvar(true); if (C5().craxos.every(Boolean)) setTimeout(() => dialogo([['Thessa', 'Vocês conseguiram! A fazenda está salva… por enquanto.'], ['Thessa', 'Mas olhe os cristais: estão cinzentos. A névoa do vale está envenenando tudo desde que o Sem-Rosto furou o chão de lá.'], ['Thessa', 'No fundo do vale existe um cristal de purificação. Tome isto: é o <b>Escudo de Cristal</b> do meu povo. Vai precisar.'], ['JohnJohn', 'Valeu, Thessa. A gente traz o cristal.']], () => { ganha('poder', 'escudo', ' Use com <b>G</b>.'); avanca(); }), 900); };
const usarPasso5 = M => {
  const c5 = C5();
  if (M.id === 'monolito') { c5.mono = true; objs.mono.m.material.emissiveIntensity = .5; objs.mono.l.intensity = 3; som('trans'); explosao(new T3.Vector3(MONO.x, hOryn(MONO.x, MONO.z) + 3, MONO.z), 0x62d8ff, 50);
    return dialogo([['JohnJohn', 'É a mesma ampulheta da pedra antiga! Aqui, num planeta a anos-luz da Terra…'], ['K7', 'Uuh? (o K7 encosta a luva no monólito e ela brilha junto)'], ['JohnJohn', 'Então a tecnologia da nave não é só da Terra. Alguém espalhou essas peças por vários mundos.'], ['JohnJohn', 'E olha ali na colina… tem alguém nos olhando.']], avanca); }
  if (M.id === 'thessa') return escolha('Primeiro contato', '<b>Thessa:</b> “Parem! Vocês desceram do céu numa nave… igual à do Sem-Rosto. Quem são vocês?”', [
    { t: 'Viemos em paz. Somos da Terra e estamos seguindo um sinal.', ok: true, r: [['Thessa', 'Da Terra? O planeta da ampulheta adormecida… Os anciãos falam dele.'], ['Thessa', 'Eu sou Thessa. Desculpem a desconfiança: o Sem-Rosto também chegou numa nave, e trouxe os Craxos.'], ['Thessa', 'Eles estão atacando a nossa fazenda de cristais agora mesmo! Vocês podem ajudar?'], ['JohnJohn', 'Claro! Bora, K7!']] },
    { t: 'Somos os mais fortes daqui. Abram caminho!', ok: false, r: [['Thessa', '…Foi exatamente o que o Sem-Rosto disse antes de destruir o nosso vale.'], ['JohnJohn', '(Hmm. Talvez seja melhor tentar de outro jeito.)']] },
    { t: '(Deixar o K7 falar)', ok: false, r: [['K7', 'UUH-UUH-AAH!'], ['Thessa', 'Seu… companheiro peludo é engraçado. Mas eu ainda não sei quem vocês são.']] },
  ], () => { c5.thessa = true; avanca(); });
  if (M.id === 'nevoa' && S.passo === 0) { c5.cristal = true; cristalM.g.visible = false; cristalM.l.intensity = 0; acao(ctrlEnt(), 'pegar', .9); som('pega'); explosao(new T3.Vector3(NEV.x, hOryn(NEV.x, NEV.z) + 1.6, NEV.z), 0xe8fbff, 40);
    return dialogo([['JohnJohn', 'Peguei o cristal! Ele está frio… e a névoa se afasta dele.'], ['JohnJohn', 'Agora, para a fazenda — e rápido, antes que a névoa nos pegue!']], avanca); }
  if (M.id === 'nevoa' && S.passo === 1) { c5.purificou = true; criaOryn(); som('trans'); fazCristais.forEach((k, i) => setTimeout(() => explosao(k.position, 0x7ff0ff, 14), i * 120));
    return dialogo([['Thessa', 'Olhem! Os cristais voltaram a cantar!'], ['Thessa', 'O Ancião viu tudo. Ele quer falar com vocês no centro da aldeia.']], avanca); }
  if (M.id === 'anciao') return escolha('O conselho dos Tholi', '<b>Ancião:</b> “Estrangeiros… por que o povo Tholi deveria confiar em vocês?”', [
    { t: 'Porque devolvemos o que era de vocês e queremos proteger os mundos, não dominá-los.', ok: true, r: [['Ancião', 'Palavras e atos iguais. Isso é raro.'], ['Ancião', 'Há muito tempo, os <b>Construtores</b> espalharam pedaços da sua sabedoria por vários mundos: a Terra, Oryn… e outros.'], ['Ancião', 'O Sem-Rosto, que vocês chamam de “O”, caça esses pedaços. Com todos, ele poderia dobrar o próprio tempo.'], ['Ancião', 'Levem estas duas Moedas do Tempo e as coordenadas do <b>Planeta dos Engenheiros</b>. Lá vocês vão aprender a melhorar a nave.'], ['Thessa', 'E quando precisarem de mim… é só pousar em Oryn. Agora somos aliados!'], ['JohnJohn', 'Obrigado, Ancião. Obrigado, Thessa. A gente não vai deixar o “O” chegar primeiro.']] },
    { t: 'Porque temos armas melhores que as do Sem-Rosto.', ok: false, r: [['Ancião', 'Armas não constroem confiança, jovem. Só medo.']] },
    { t: 'Porque o Pip disse que vocês eram legais.', ok: false, r: [['Ancião', 'Não conheço esse Pip… mas gosto do nome. Ainda assim, quero ouvir VOCÊ.']] },
  ], () => { c5.anciao = true; if (S.c4) S.c4.moedas.push(101, 102); concluiCap5(); });
};
const concluiCap5 = () => { const c5 = C5(); c5.feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 5 CONCLUÍDO · CHECKPOINT SALVO</div><h2>Primeiro Contato</h2><ul>
    <li><i>🪐</i><b>Descoberto:</b> a tecnologia da ampulheta não é só da Terra. Os Construtores espalharam pedaços por vários mundos.</li>
    <li><i>🤝</i><b>Aliados:</b> Thessa e o povo Tholi de Oryn.</li>
    <li><i>🛡️</i><b>Novo poder:</b> Escudo de Cristal (G). <b>+2 Moedas do Tempo.</b></li>
    <li><i>❓</i><b>Mistério:</b> o Sem-Rosto (“O”) quer reunir os pedaços para dobrar o tempo.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 6 — O Planeta dos Engenheiros.</li></ul>
    <button class="t-btn" id="tc6">🚀 Viajar para Vectra (Capítulo 6)</button>
    <button class="t-btn g" id="tcC">Continuar explorando Oryn</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc6').onclick = iniciaCap6; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
// viagem entre mundos pelo painel da nave
const painelNav = () => {
  const oryOk = S.cap >= 5 || (S.c4 && S.c4.feito), vecOk = S.cap >= 6 || (S.c5 && S.c5.feito), somOk = S.nave && S.nave.nav && S.c6 && S.c6.feito;
  const linha = (id, ic, nome, txtOk, txtNo, ok) => `<div class="t-it"><b class="ic">${ic}</b><div><b>${nome}</b><small>${MUNDO === id ? 'Você está aqui.' : ok ? txtOk : txtNo}</small>${MUNDO === id ? '<em class="eq">✔ AQUI</em>' : ok ? `<button class="t-eq" data-d="${id}">Viajar</button>` : '<em class="eq" style="color:#ff8a8a">🔒 bloqueado</em>'}</div></div>`;
  cartao(`<div class="cap">NAVE · PAINEL DE NAVEGAÇÃO${S.nave && S.nave.motor ? ' · MOTOR DE DOBRA' : ''}</div><h2>🧭 Escolha o destino</h2><div class="t-lista">
    ${linha('terra', '🌍', 'Terra', 'Casa. Cabanas, ruínas e o estaleiro.', '', true)}
    ${linha('oryn', '🪐', 'Oryn', 'Planeta dos Tholi, cogumelos gigantes e a Thessa.', 'Coordenadas incompletas.', oryOk)}
    ${linha('vectra', '⚙️', 'Vectra — Planeta dos Engenheiros', 'Cidade de metal e luz dos Vectri.', 'Coordenadas com o Ancião de Oryn.', vecOk)}
    ${linha('umbra', '🌑', 'Planeta das Sombras', 'Mundo escuro de ruínas e tempestades de energia.', 'Coordenadas escondidas pelo “O”.', somOk || S.cap >= 7)}
    ${linha('aurelia', '🌌', 'Aurélia — outra galáxia', 'Império Solariano e Confederação Verdan em guerra pelo Poço de Eternum.', 'Fora do alcance (o portal das Sombras mostra o caminho).', !!(S.c7 && S.c7.feito) || S.cap >= 8)}
    ${linha('cronos', '⏳', 'Santuário de Cronos', 'Ilhas fora do tempo, onde a Energia Eternum nasceu.', 'O Poço de Eternum ainda não mostrou o caminho.', !!(S.c8 && S.c8.feito) || S.cap >= 9)}
    ${linha('limite', '💫', 'Os Limites do Universo', 'O Anel dos Primeiros, em volta de uma estrela moribunda.', 'Ainda além do seu alcance.', !!(S.c9 && S.c9.feito) || S.cap >= 10)}
    ${linha('quietus', '🌀', 'Universo Quietus', 'Outro universo: o tempo só anda quando você anda.', 'O Overlord ainda não abriu o caminho.', !!(S.c10 && S.c10.feito) || S.cap >= 11)}
    ${linha('colosso', '🌾', 'Universo Colossal', 'Outro universo: tudo é gigante.', 'Precisa do Motor de Fenda dos Lumens.', !!(S.c11 && S.c11.feito) || S.cap >= 12)}
    ${linha('nihil', '👁️', 'Nihil — o universo do Overlord', 'Escuridão viva que drena a vida. Ande de luz em luz.', 'O Overlord ainda não mostrou o caminho.', !!(S.c12 && S.c12.feito) || S.cap >= 13)}
    ${linha('forja', '🌋', 'A Forja de Titan', 'Rios de lava e o exército de ferro.', 'Liberte a prisioneira de Nihil primeiro.', !!(S.c13 && S.c13.feito) || S.cap >= 14)}
    ${linha('trono', '👑', 'O Trono do Overlord', 'O centro do universo dele, sobre o nada.', 'Só o Titan sabe onde fica.', !!(S.c14 && S.c14.feito) || S.cap >= 15)}
    <div class="t-it"><b class="ic">⏳</b><div><b>Capítulo 16</b><small>${S.c15 && S.c15.feito ? 'O Primeiro Relojoeiro está acordando. Em produção.' : 'Desconhecido.'}</small><em class="eq" style="color:#ff8a8a">🔒 em breve</em></div></div>
  </div><button class="t-btn g" id="tpX">Fechar</button>`);
  $('tpX').onclick = fechaCartao; ui.tCardC.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { fechaCartao(); partir(b.dataset.d); });
};
const NOMES_D = { terra: 'Terra', oryn: 'Oryn', vectra: 'Vectra', umbra: 'Planeta das Sombras', aurelia: 'Aurélia', cronos: 'Santuário de Cronos', limite: 'Os Limites do Universo', quietus: 'Universo Quietus', colosso: 'Universo Colossal', nihil: 'Nihil', forja: 'A Forja de Titan', trono: 'O Trono do Overlord' };
const partir = dest => {
  const novoCap = (dest === 'oryn' && S.cap === 4) || (dest === 'vectra' && S.cap === 5) || (dest === 'umbra' && S.cap === 6) || (dest === 'aurelia' && S.cap === 7) || (dest === 'cronos' && S.cap === 8) || (dest === 'limite' && S.cap === 9) || (dest === 'quietus' && S.cap === 10) || (dest === 'colosso' && S.cap === 11) || (dest === 'nihil' && S.cap === 12) || (dest === 'forja' && S.cap === 13) || (dest === 'trono' && S.cap === 14); ampInicio(dest, novoCap ? CAP_MUNDO[dest] : 0, 4.5); J.bloq = true; cinema(true); jj.visible = false; if (k7Mundo) k7Mundo.g.visible = false; montarEspaco(); som('trans');
  espaco.on = true; viagem = { t: 0, dest, novoCap, v: S.nave && S.nave.motor ? .55 : 1 }; titulo(viagem.v < 1 ? 'SALTO DE DOBRA' : 'SALTO ESPACIAL', 'Destino: ' + NOMES_D[dest], 3);
};
const atualizaViagem = dt => {
  if (!viagem) return; viagem.t += dt; espaco.terra.rotation.y += dt * .03; espaco.nave.position.z = 112 - Math.pow(viagem.t / viagem.v, 2) * 6;
  if (viagem.t > 3 * viagem.v && viagem.t - dt <= 3 * viagem.v) { ui.tFlash.style.transition = 'opacity .8s'; ui.tFlash.style.opacity = 1; }
  if (viagem.t > 4 * viagem.v) { const { dest, novoCap } = viagem; viagem = null;
    S.local = dest; if (novoCap) { if (dest === 'oryn') { S.cap = 5; S.c5 = novoC5(); } else if (dest === 'vectra') { S.cap = 6; S.c6 = novoC6(); } else if (dest === 'umbra') { S.cap = 7; S.c7 = novoC7(); } else if (dest === 'aurelia') { S.cap = 8; S.c8 = novoC8(); } else if (dest === 'cronos') { S.cap = 9; S.c9 = novoC9(); } else if (dest === 'limite') { S.cap = 10; S.c10 = novoC10(); } else if (dest === 'quietus') { S.cap = 11; S.c11 = novoC11(); } else if (dest === 'nihil') { S.cap = 13; S.c13 = novoC13(); S.cp13 = null; } else if (dest === 'forja') { S.cap = 14; S.c14 = novoC14(); S.cp13 = null; } else if (dest === 'trono') { S.cap = 15; S.c15 = novoC15(); S.cp13 = null; } else { S.cap = 12; S.c12 = novoC12(); } S.m = 0; S.passo = 0; }
    const L = { x: 4.5, z: 4.5, face: Math.PI * .75 }; if (dest === 'oryn') S.posO = { ...L, x: POUSO.x + 4.5, z: POUSO.z + 4.5 }; else if (dest === 'vectra') S.posV = { ...L, x: PV.x + 4.5, z: PV.z + 4.5 }; else if (dest === 'umbra') S.posU = { ...L, x: PU.x + 4.5, z: PU.z + 4.5 }; else if (dest === 'aurelia') S.posA = { ...L, x: PA.x + 4.5, z: PA.z + 4.5 }; else if (dest === 'cronos') S.posC = { ...L, x: PC.x + 3, z: PC.z - 3 }; else if (dest === 'limite') S.posL = { ...L, x: PL.x + 4.5, z: PL.z + 4.5 }; else if (dest === 'quietus') S.posQ = { ...L, x: PQ.x + 4.5, z: PQ.z - 4.5 }; else if (dest === 'colosso') S.posG = { ...L, x: PG.x + 4.5, z: PG.z - 4.5 }; else if (dest === 'nihil') S.posN = { ...L, x: PN.x + 4.5, z: PN.z - 4.5 }; else if (dest === 'forja') S.posF = { ...L, x: PF.x + 4.5, z: PF.z - 4.5 }; else if (dest === 'trono') S.posT = { ...L, x: PT.x + 4.5, z: PT.z - 4.5 }; else S.pos = { ...L, x: NAVE.x + 4.5, z: NAVE.z + 4.5 };
    if (S.c2) S.c2.K = null; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {}
    setTimeout(() => { sair(true); setTimeout(() => { window.ETERNUM_TERRA.iniciar(); }, 80); }, 0); }
};
const camViagem = () => { if (!viagem) return false; const t = viagem.t / viagem.v; espaco.cam.position.set(14 - t * 2, 1 + t, 132 - t * 3); espaco.cam.lookAt(espaco.nave.position); return true; };
const iniciaCap5 = () => { fechaCartao(); partir('oryn'); };
// pouso em Oryn (primeira chegada)
const comecaPouso = () => { const VE = MUNDO === 'vectra'; pousoCena = { t: 0, P: MUNDO === 'nihil' ? PN : MUNDO === 'forja' ? PF : MUNDO === 'trono' ? PT : MUNDO === 'quietus' ? PQ : MUNDO === 'colosso' ? PG : MUNDO === 'limite' ? PL : MUNDO === 'cronos' ? { x: PC.x - 6, z: PC.z + 2 } : MUNDO === 'aurelia' ? PA : MUNDO === 'umbra' ? PU : VE ? PV : POUSO }; J.bloq = true; cinema(true); jj.visible = false; if (k7Mundo) k7Mundo.g.visible = false; naveO.g.position.y = naveO.base + 40; };
const passoPouso = dt => {
  if (!pousoCena) return; const p = pousoCena, P = p.P; p.t += dt; const k = ease(clamp(p.t / 5, 0, 1)); naveO.g.position.y = naveO.base + 40 * (1 - k); naveO.g.rotation.x = -.25 * (1 - k);
  const u = naveO.g.userData; u.chamas.forEach(c => { c.visible = k < 1; c.scale.set(1, .8 + Math.random() * .4, 1); }); u.luz.intensity = k < 1 ? 4 : 0; if (k > .85 && rnd() < .9) faisca(P.x + (rnd() - .5) * 5, naveO.base + .3, P.z + (rnd() - .5) * 5, 0xd9b8c8, 1);
  if (p.t > 5.4 && !p.fim) { p.fim = true; naveO.g.rotation.x = 0; jj.visible = true; if (C2().k7real && !C2().falha) { k7Lugar('real'); K.x = J.x + 1.4; K.z = J.z + 1; K.y = hgt(K.x, K.z); } cinema(false); pousoCena = null;
    if (novoMundo()) pousou13();
    else if (MUNDO === 'quietus') { C11().pousou = true; salvar(true); titulo('CAPÍTULO 11', 'Outros Universos · Quietus', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Atravessamos o rasgo… K7, estamos em OUTRO universo.'], ['JohnJohn', 'Olha a chuva: as gotas estão paradas no ar. E aquelas pessoas de cristal… nenhuma se mexe.'], ['K7', '(o K7 dá um passo, e a poeira em volta dele começa a cair; ele para, e a poeira para junto)'], ['JohnJohn', 'Espera… o tempo aqui só anda quando a gente anda!']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'colosso') { C12().pousou = true; salvar(true); titulo('CAPÍTULO 12', 'Outros Universos · Colossal', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Que floresta é essa? As árvores são… verdes e finas… K7, isso é GRAMA!'], ['JohnJohn', 'Não é o mundo que é grande. Neste universo, a gente é que é pequeno. Do tamanho de formigas!'], ['K7', '(o chão inteiro treme: ao longe, pernas do tamanho de torres passam devagar)']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'cronos') { C9().pousou = true; salvar(true); titulo('CAPÍTULO 9', 'A Origem da Energia Eternum', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Ilhas… flutuando no nada. Não tem chão lá embaixo, K7. Cuidado!'], ['K7', '(o K7 olha para baixo e se agarra na perna do JohnJohn)'], ['JohnJohn', 'O relógio parou. Literalmente. Aqui o tempo não anda. Acho que chegamos ao lugar de onde tudo veio.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'limite') { C10().pousou = true; salvar(true); titulo('CAPÍTULO 10', 'Os Limites do Universo', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Estamos… em cima de um anel gigante em volta de uma estrela. Ele sobe até o céu!'], ['JohnJohn', 'E a gravidade é bem mais fraca. Dá para pular muito alto.'], ['K7', '(o K7 dá um pulo e demora para voltar ao chão)'], ['JohnJohn', 'A estrela está piscando… como se estivesse doente. Tem algo errado aqui.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'aurelia') { C8().pousou = true; salvar(true); titulo('CAPÍTULO 8', 'A Guerra das Galáxias', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'O Hiperpropulsor funcionou! Estamos em outra galáxia, K7.'], ['K7', '(o K7 aponta para o céu: dezenas de naves em formação)'], ['JohnJohn', 'Uma frota inteira… e duas bandeiras diferentes. Parece que chegamos no meio de uma guerra.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'umbra') { C7().pousou = true; salvar(true); titulo('CAPÍTULO 7', 'O Planeta das Sombras', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Que escuro… só a lanterna do meu traje ilumina alguma coisa.'], ['K7', '(o K7 se encolhe perto do JohnJohn e as luvas brilham fraquinho)'], ['JohnJohn', 'Ruínas dos Construtores, raios no horizonte… e uma luz azul no chão, como uma trilha. Vamos seguir.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else if (MUNDO === 'vectra') { C6().pousou = true; salvar(true); titulo('CAPÍTULO 6', 'O Planeta dos Engenheiros', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Uau… uma cidade inteira de metal e luz! Torres, anéis girando…'], ['K7', '(o K7 aponta para um robô gigante perto do portão)'], ['JohnJohn', 'O Planeta dos Engenheiros. Vamos com calma: a gente precisa da confiança deles.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); }
    else { C5().pousou = true; salvar(true); titulo('CAPÍTULO 5', 'Primeiro Contato', 3.6);
      setTimeout(() => dialogo([['JohnJohn', 'Pousamos… em outro planeta. K7, olha esse céu: tem um planeta com anéis!'], ['K7', '(o K7 cheira um cogumelo gigante e espirra)'], ['JohnJohn', 'Cogumelos do tamanho de árvores, cristais roxos… e o relógio está apitando de novo.']], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); } }
};
const camPouso = dt => { if (!pousoCena) return false; const P = pousoCena.P; camPos.set(P.x + 14, naveO.base + 6, P.z + 12); cam.position.lerp(camPos, clamp(dt * 3, 0, 1)); cam.lookAt(P.x, naveO.g.position.y + 1.5, P.z); return true; };
// escudo de cristal
const usaEscudo = () => { if (!S.poderes.includes('escudo')) return; if (escudoCd > 0) { aviso(`Escudo recarregando… ${Math.ceil(escudoCd)}s`, 1.2); return; } escudoT = 6; escudoCd = 16; som('trans');
  if (!escudoM) { escudoM = new T3.Mesh(new T3.SphereGeometry(1.15, 24, 16), new T3.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: .25, blending: T3.AdditiveBlending, depthWrite: false })); scene.add(escudoM); } escudoM.visible = true; };
// atualização do capítulo 5 / planeta Oryn (todo quadro)
const atualizaOryn = dt => {
  if (escudoCd > 0) escudoCd -= dt; if (escudoT > 0) { escudoT -= dt; const E0 = ctrlEnt(); escudoM.position.set(J.x, J.y + 1, J.z); escudoM.material.opacity = .18 + Math.sin(tempo * 8) * .07; escudoM.rotation.y += dt; if (escudoT <= 0) escudoM.visible = false; }
  if (MUNDO !== 'oryn') return; const E = ctrlEnt(), M = S.cap === 5 ? LISTA()[S.m] : null;
  passoPouso(dt);
  objs.totem.rotation.y += dt * .5; objs.mono.m.material.emissiveIntensity = C5().mono ? .45 + Math.sin(tempo * 2) * .15 : 0;
  lumis.forEach(l => { l.f += dt * .3; l.g.position.set(l.cx + Math.cos(l.f) * l.r, hOryn(l.cx, l.cz) + 3 + Math.sin(l.f * 2.3) * .6, l.cz + Math.sin(l.f) * l.r); l.g.rotation.y += dt * .4; l.g.children[0].scale.y = 1 + Math.sin(tempo * 3 + l.f) * .12; });
  npcs.forEach(n => { n.fase += dt; n.g.userData.cab.rotation.y = Math.sin(n.fase * .5) * .3; n.g.userData.bracos[0].rotation.x = Math.sin(n.fase) * .1; if (Math.hypot(J.x - n.x, J.z - n.z) < 7) n.g.rotation.y = lerp(n.g.rotation.y, Math.atan2(J.x - n.x, J.z - n.z), dt * 3); });
  nevoaS.forEach(n => { n.f += dt * .3; n.sp.position.x = n.x + Math.sin(n.f) * 1.5; n.sp.position.y = n.y0 + Math.sin(n.f * 1.7) * .3; });
  if (cristalM.g.visible) { cristalM.g.rotation.y += dt * 1.5; }
  // gêiseres lançam quem pisa
  geiseres.forEach(g => { g.f += dt; g.jato.scale.set(1, .6 + Math.abs(Math.sin(g.f * 2)) * .8, 1); g.jato.material.opacity = .25 + Math.abs(Math.sin(g.f * 2)) * .2; if (rnd() < .3) faisca(g.x + (rnd() - .5) * .6, g.y + .5 + rnd() * 3, g.z + (rnd() - .5) * .6, 0xd8ffc8, .5);
    [J, K].forEach(e => { if ((e === J || k7Mundo.g.visible) && e.chao && Math.hypot(e.x - g.x, e.z - g.z) < 1.1) { e.vy = 14; e.chao = false; const dx = g.alvo[0] - e.x, dz = g.alvo[1] - e.z, d = Math.hypot(dx, dz) || 1; impulso.set(e, { vx: dx / d * 9 / 1.15, vz: dz / d * 9 / 1.15 }); e.face = Math.atan2(dx, dz); som('pulo'); explosao(new T3.Vector3(g.x, g.y + .5, g.z), 0xd8ffc8, 18); } }); });
  impulso.forEach((v, e) => { if (e.chao) { impulso.delete(e); return; } e.x += v.vx * dt; e.z += v.vz * dt; });
  // névoa ácida
  const dn = Math.hypot(E.x - NEV.x, E.z - NEV.z), naNevoa = dn < NEV.r && E.y < hOryn(E.x, E.z) + 2.4; wrap.classList.toggle('nevoa', naNevoa);
  if (naNevoa) { if (E === J) { J.energia -= 22 * dt; } else { K.vida -= 12 * dt; } if (msgT <= 0) aviso('☠️ Névoa ácida! Saia rápido ou use os gêiseres.', 1.5);
    if ((E === J && J.energia <= 0) || (E === K && K.vida <= 0)) { const dx = E.x - NEV.x, dz = E.z - NEV.z, d = Math.hypot(dx, dz) || 1; E.x = NEV.x + dx / d * (NEV.r + 3); E.z = NEV.z + dz / d * (NEV.r + 3); E.y = hgt(E.x, E.z); J.energia = Math.max(J.energia, 30); K.vida = Math.max(K.vida, 40); aviso('Cof, cof… a névoa empurrou vocês para fora. Tente pelos gêiseres!', 3); } }
  // Craxos
  craxos.forEach(c => { if (c.caindo) return; const dtc = dtE; c.cd = Math.max(0, c.cd - dtc); c.f += dtc * 10;
    const alvos = [J].concat(k7Mundo.g.visible ? [K] : []); let alvo = null, md = 26; alvos.forEach(a => { const d = Math.hypot(a.x - c.g.position.x, a.z - c.g.position.z); if (d < md) { md = d; alvo = a; } });
    let tx, tz; if (alvo) { tx = alvo.x; tz = alvo.z; } else { tx = c.x + Math.cos(c.f * .05) * 4; tz = c.z + Math.sin(c.f * .05) * 4; }
    const dx = tx - c.g.position.x, dz = tz - c.g.position.z, d = Math.hypot(dx, dz) || 1; if (d > .9) { const vel = alvo ? 3.4 : 1.2; const [nx, nz] = colide(c.g.position.x + dx / d * vel * dtc, c.g.position.z + dz / d * vel * dtc, 0); c.g.position.x = nx; c.g.position.z = nz; }
    c.g.position.y = hOryn(c.g.position.x, c.g.position.z); c.g.rotation.y = Math.atan2(dx, dz); c.g.userData.pernas.forEach((p, i) => p.rotation.x = Math.sin(c.f + i * 1.7) * .45);
    if (alvo && md < 1.2 && c.cd <= 0) { c.cd = 1.3; som('bum'); if (alvo === J) { if (escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); explosao(new T3.Vector3(J.x, J.y + 1, J.z), 0x7ff0ff, 14); } else { J.energia = Math.max(0, J.energia - 18); aviso('Um Craxo mordeu o JohnJohn!', 1.2); J.x -= dx / d * 1.6; J.z -= dz / d * 1.6; } } else { K.vida -= 15; aviso('Um Craxo atacou o K7!', 1.2); K.x -= dx / d * 1.6; K.z -= dz / d * 1.6; if (K.vida <= 0) K.vida = 60; } } });
  craxos = craxos.filter(c => !c.caindo);
};

// ================= CAPÍTULO 6 — O PLANETA DOS ENGENHEIROS (Vectra) =================
// Civilização muito avançada (os Vectri). Provas de confiança: energia (canos), matéria (gancho magnético do K7)
// e construção (oficina da nave). Sabotagem dos drones do “O” e o conselho final. JohnJohn ganha o Propulsor a Jato.
const PV = { x: 0, z: 72 }, CID = { x: 0, z: -20, r: 40 }, OMEGA = { x: 5, z: 27 }, TERM = { x: -5, z: 25.5 }, NEXA = { x: 4.5, z: -13 }, PLAT = { x: -22, z: -30, w: 7, d: 7, h: 9 }, OFI = { x: 15, z: 64 };
const ANCORA = { x: PLAT.x + PLAT.w / 2 + 2.2, z: PLAT.z + PLAT.d / 2 + 2.2 };
const CRISTV = [[-12, -6], [18, -30], [10, 0], [-30, -10], [30, 44], [-34, 52], [-18, 10]];
const MOEDA_V = [24, -4];
const hV0 = (x, z) => 1.6 * Math.sin(x * .02) * Math.cos(z * .025) + 1.1 * Math.sin((x + z) * .04);
const PLANOSV = [[CID, CID.r + 6], [PV, 12], [OFI, 9]].map(([c, r]) => [c.x, c.z, r, hV0(c.x, c.z) * .3]);
const hVectra = (x, z) => { let h = hV0(x, z); for (const [cx, cz, r, a] of PLANOSV) { const d = Math.hypot(x - cx, z - cz); if (d < r + 10) h = lerp(a, h, ease(clamp((d - r) / 10, 0, 1))); } const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35; return h; };
const C6 = () => S.c6 || (S.c6 = novoC6());
const novoC6 = () => ({ pousou: false, omega: false, portao: false, nexa: false, topo: false, liga: false, cristais: [], gastos: 0, moeda: false, drones: [0, 0, 0, 0], feito: false });
const NAVEUP = () => S.nave || (S.nave = { motor: false, escudo: false, nav: false });
const cristaisDisp = () => C6().cristais.length - C6().gastos;
const MISSOES6 = [
  { id: 'portao', nome: 'O guardião', passos: [{ txt: 'Fale com o guardião <b>Ômega-7</b>, no portão da cidade', alvo: [OMEGA.x, OMEGA.z], raio: 3, usar: true, rotulo: 'Falar com o guardião' }] },
  { id: 'energia', nome: 'Prova da Energia', passos: [{ txt: 'Prova da Energia: no terminal ao lado do portão, ligue os canos de energia', alvo: [TERM.x, TERM.z], raio: 2.4, usar: true, rotulo: 'Abrir o terminal do portão' }] },
  { id: 'nexa', nome: 'A arquiteta', passos: [{ txt: 'Entre na cidade e fale com a arquiteta <b>Nexa</b>, na Torre do Conselho', alvo: [NEXA.x, NEXA.z + 1.8], raio: 2.6, usar: true, rotulo: 'Falar com a Nexa' }] },
  { id: 'materia', nome: 'Prova da Matéria', passos: [
    { txt: 'Prova da Matéria: com o <b>K7</b>, use o <b>gancho magnético</b> para subir na plataforma alta', alvo: [ANCORA.x, ANCORA.z], raio: 2.2, usar: true, rotulo: 'Lançar o gancho magnético', soK7: true },
    { txt: 'No alto da plataforma, pegue a <b>liga Vectra</b>', alvo: [PLAT.x - 1.5, PLAT.z - 1.5], raio: 1.8, usar: true, rotulo: 'Pegar a liga Vectra', soK7: true }] },
  { id: 'oficina', nome: 'Prova da Construção', passos: [{ txt: 'Prova da Construção: junte <b>cristais Vectra</b> (cubos azuis) e melhore a nave na <b>Oficina</b>: motor, escudo e navegação', alvo: [OFI.x - 3.4, OFI.z], raio: 2.4, usar: true, rotulo: 'Abrir a oficina da nave' }] },
  { id: 'sabotagem', nome: 'Sabotagem', passos: [{ txt: 'Os drones do “O” estão atacando a nave! Derrube todos', alvo: null }] },
  { id: 'conselho', nome: 'O veredito', passos: [{ txt: 'Volte à <b>Nexa</b> para ouvir o veredito do Conselho', alvo: [NEXA.x, NEXA.z + 1.8], raio: 2.6, usar: true, rotulo: 'Falar com a Nexa' }] },
];
let dronesO = [], cristaisM = [], moedaVM = null, portaoV = null, zip = null, corda = null, ligaM = null, vectris = [];
const vectri = (cor, alt = 1, guarda = false) => {
  const g = new T3.Group(), casco = mat(0xe8ecf2, { metalness: .55, roughness: .25 }), esc = mat(0x2b2f3a, { metalness: .6, roughness: .3 });
  const corpo = malha(new T3.CylinderGeometry(.34, .22, 1.2, 16), casco, 0, 1.2, 0, g);
  malha(new T3.SphereGeometry(.14, 14, 10), brilho(cor, 2.2), 0, 1.35, .3, g);
  const cab = new T3.Group(); cab.position.y = 2.05; g.add(cab); const cr = malha(new T3.SphereGeometry(.28, 18, 12), casco, 0, 0, 0, cab); cr.scale.set(1, .85, 1);
  const visor = malha(new T3.BoxGeometry(.42, .1, .1), brilho(cor, 2), 0, 0, .23, cab);
  [-1, 1].forEach(s => { const o = malha(new T3.SphereGeometry(guarda ? .2 : .13, 12, 8), esc, s * (guarda ? .5 : .42), 1.65, 0, g); const b = malha(new T3.CylinderGeometry(guarda ? .1 : .06, .05, .75, 8), casco, s * (guarda ? .55 : .45), 1.2, 0, g); b.rotation.z = s * .15; });
  const anel = malha(new T3.TorusGeometry(.4, .04, 8, 28), brilho(cor, 1.6), 0, .45, 0, g); anel.rotation.x = Math.PI / 2;
  if (guarda) { corpo.scale.set(1.5, 1.1, 1.4); malha(new T3.BoxGeometry(.9, .5, .5), esc, 0, 1.6, -.1, g); }
  g.scale.setScalar(alt); g.userData = { cab, visor, anel }; return g;
};
const montarVectra = () => {
  // chão metálico com linhas de luz
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = hVectra(x, z); pos.setY(i, h);
    const n = .5 + .5 * Math.sin(x * .17 + z * .11) * Math.sin(z * .13 - x * .05); c.setRGB(.16 + n * .05, .18 + n * .05, .22 + n * .06);
    const gx = Math.abs(((x % 10) + 10) % 10 - 5), gz = Math.abs(((z % 10) + 10) % 10 - 5); if (Math.hypot(x - CID.x, z - CID.z) < CID.r + 4 && (gx > 4.6 || gz > 4.6)) c.lerp(new T3.Color(.2, .55, .7), .6);
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 })); chao.receiveShadow = true; scene.add(chao);
  // céu: estrela azul e lua cortada por um anel artificial
  const lua = new T3.Mesh(new T3.SphereGeometry(40, 32, 20), new T3.MeshBasicMaterial({ color: 0xb8c4e8, fog: false })); lua.position.set(240, 190, -460); scene.add(lua);
  const ar = new T3.Mesh(new T3.TorusGeometry(58, 1.6, 8, 80), new T3.MeshBasicMaterial({ color: 0x62d8ff, fog: false })); ar.position.copy(lua.position); ar.rotation.set(1.1, .3, 0); scene.add(ar);
  // muralha circular com portão (energia) ao sul
  const mur = mat(0x9aa3b5, { metalness: .5, roughness: .35 }), luzM = brilho(0x62d8ff, 1.5);
  const SEG = 48; for (let i = 0; i < SEG; i++) { const a0 = i / SEG * Math.PI * 2, a1 = (i + 1) / SEG * Math.PI * 2, am = (a0 + a1) / 2; const off = Math.atan2(Math.sin(am), Math.cos(am)); if (Math.abs(off) < .13) continue;
    const x = CID.x + Math.sin(am) * CID.r, z = CID.z + Math.cos(am) * CID.r, y = hVectra(x, z), len = CID.r * (a1 - a0) + .3; const w = malha(new T3.BoxGeometry(len, 5, 1.2), mur, x, y + 2.5, z); w.rotation.y = am + Math.PI / 2; scene.add(w);
    const f = malha(new T3.BoxGeometry(len, .15, 1.25), luzM, x, y + 4.2, z); f.rotation.y = am + Math.PI / 2; scene.add(f); colisores.push({ x, z, r: 2.6 }); }
  [-1, 1].forEach(s => { const x = CID.x + s * 5.6, z = CID.z + CID.r; scene.add(malha(new T3.BoxGeometry(1.6, 8, 1.6), mur, x, hVectra(x, z) + 4, z)); scene.add(malha(new T3.SphereGeometry(.4, 12, 8), luzM, x, hVectra(x, z) + 8.4, z)); colisores.push({ x, z, r: 1.2 }); });
  const bar = new T3.Mesh(new T3.PlaneGeometry(10, 6), new T3.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: .45, side: T3.DoubleSide, blending: T3.AdditiveBlending, depthWrite: false })); bar.position.set(CID.x, hVectra(CID.x, CID.z + CID.r) + 3, CID.z + CID.r); scene.add(bar);
  const tm = new T3.Group(); tm.position.set(TERM.x, hVectra(TERM.x, TERM.z), TERM.z); scene.add(tm); malha(new T3.BoxGeometry(1, 1.2, .6), mat(0x2b2f3a, { metalness: .5 }), 0, .6, 0, tm); const tela = malha(new T3.PlaneGeometry(1.1, .7), new T3.MeshBasicMaterial({ map: texTela(['PROVA DA', 'ENERGIA', '> toque']) }), 0, 1.6, .05, tm); tela.rotation.x = -.25; tm.rotation.y = Math.PI; colisores.push({ x: TERM.x, z: TERM.z, r: .6 });
  const cols = [-3.2, 0, 3.2].map(dx => { const o = { x: CID.x + dx, z: CID.z + CID.r, r: 1.9 }; colisores.push(o); return o; }); portaoV = { bar, cols };
  // torres da cidade e torres distantes
  const tPts = []; R = 61; for (let i = 0; i < 900 && tPts.length < 46; i++) { const a = rnd() * Math.PI * 2, r = 12 + rnd() * (CID.r - 16), x = CID.x + Math.sin(a) * r, z = CID.z + Math.cos(a) * r;
    const longe = [[NEXA.x, NEXA.z, 9], [PLAT.x, PLAT.z, 9], [CID.x, CID.z + CID.r, 10], [MOEDA_V[0], MOEDA_V[1], 4]].concat(CRISTV.map(p => [p[0], p[1], 4])); if (longe.some(([px, pz, rr]) => Math.hypot(x - px, z - pz) < rr) || Math.abs(x - CID.x) < 5 && z > CID.z) continue;
    if (tPts.some(p => Math.hypot(p.x - x, p.z - z) < 7)) continue; tPts.push({ x, z, h: 10 + rnd() * 26, w: 3 + rnd() * 3, r: rnd() < .5 }); }
  for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 60, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - PV.x, z - PV.z) < 20 || Math.hypot(x - OFI.x, z - OFI.z) < 14) continue; tPts.push({ x, z, h: 14 + rnd() * 40, w: 4 + rnd() * 5, r: rnd() < .5, longe: true }); }
  const cas = mat(0xdde3ec, { metalness: .45, roughness: .3 });
  tPts.forEach(p => { const y = hVectra(p.x, p.z), g = new T3.Group(); g.position.set(p.x, y, p.z); scene.add(g);
    if (p.r) malha(new T3.CylinderGeometry(p.w * .45, p.w * .55, p.h, 16), cas, 0, p.h / 2, 0, g); else malha(new T3.BoxGeometry(p.w, p.h, p.w), cas, 0, p.h / 2, 0, g);
    for (let k = 1; k < p.h / 4; k++) malha(p.r ? new T3.CylinderGeometry(p.w * .47 + .02, p.w * .47 + .02, .25, 16, 1, true) : new T3.BoxGeometry(p.w + .05, .25, p.w + .05), brilho(k % 3 ? 0x62d8ff : 0xffc83c, 1.2), 0, k * 4, 0, g);
    malha(new T3.SphereGeometry(.35, 10, 8), brilho(0xff5a5a, 2), 0, p.h + .4, 0, g); if (!p.longe) colisores.push({ x: p.x, z: p.z, r: p.w * .6 }); });
  // Torre do Conselho
  const tc = new T3.Group(); tc.position.set(CID.x, hVectra(CID.x, CID.z), CID.z); scene.add(tc); malha(new T3.CylinderGeometry(3, 4.5, 40, 24), cas, 0, 20, 0, tc);
  for (let k = 0; k < 4; k++) { const an = malha(new T3.TorusGeometry(6 + k, .25, 8, 48), brilho(0x62d8ff, 1.6), 0, 12 + k * 7, 0, tc); an.rotation.x = Math.PI / 2; anim.push(t => { an.rotation.z = t * (.2 + k * .1) * (k % 2 ? -1 : 1); }); }
  malha(new T3.OctahedronGeometry(2, 0), brilho(0xffc83c, 1.8), 0, 43, 0, tc); colisores.push({ x: CID.x, z: CID.z, r: 4.6 });
  // plataforma alta (Prova da Matéria) com âncora magnética
  const py = hVectra(PLAT.x, PLAT.z); const pl = new T3.Group(); pl.position.set(PLAT.x, py, PLAT.z); scene.add(pl);
  malha(new T3.CylinderGeometry(1.4, 2, PLAT.h, 12), cas, 0, PLAT.h / 2, 0, pl); malha(new T3.BoxGeometry(PLAT.w, .5, PLAT.d), cas, 0, PLAT.h - .25, 0, pl); malha(new T3.BoxGeometry(PLAT.w + .1, .1, PLAT.d + .1), brilho(0x62d8ff, 1.4), 0, PLAT.h - .45, 0, pl);
  const anc = malha(new T3.TorusGeometry(.5, .1, 10, 28), brilho(0x7f9cff, 2.2), PLAT.w / 2 - .6, PLAT.h + .9, PLAT.d / 2 - .6, pl); objs.ancora = anc; anim.push(t => { anc.rotation.y = t * 2; });
  caixas.push({ x: PLAT.x, z: PLAT.z, w: PLAT.w, d: PLAT.d, rot: 0, topo: py + PLAT.h });
  const ma = new T3.Group(); ma.position.set(ANCORA.x, hVectra(ANCORA.x, ANCORA.z), ANCORA.z); scene.add(ma); malha(new T3.CylinderGeometry(.6, .7, .15, 20), mat(0x2b2f3a, { metalness: .5 }), 0, .07, 0, ma); malha(new T3.TorusGeometry(.55, .05, 8, 28), brilho(0x7f9cff, 2), 0, .16, 0, ma).rotation.x = Math.PI / 2;
  const lg = new T3.Group(); malha(new T3.BoxGeometry(.5, .25, .3), mat(0xc0d8ff, { metalness: .9, roughness: .15 }), 0, 0, 0, lg); lg.add(luzPonto(0x9fd4ff, 1.2, 5)); lg.position.set(PLAT.x - 1.5, py + PLAT.h + .4, PLAT.z - 1.5); scene.add(lg); ligaM = lg;
  // oficina perto do pouso
  const of = new T3.Group(); of.position.set(OFI.x, hVectra(OFI.x, OFI.z), OFI.z); of.rotation.y = -Math.PI / 2; scene.add(of);
  malha(new T3.BoxGeometry(8, 5, 6), cas, 0, 2.5, 0, of); malha(new T3.BoxGeometry(4, 3.4, .2), brilho(0xffc83c, .8), 0, 1.7, 3.05, of); malha(new T3.BoxGeometry(8.2, .3, 6.2), brilho(0x62d8ff, 1.2), 0, 5, 0, of);
  const bra = new T3.Group(); bra.position.set(2.6, 5.2, 2); of.add(bra); malha(new T3.BoxGeometry(.3, .3, 3), mat(0xffb347, { metalness: .4 }), 0, 0, 1.5, bra); objs.braco = bra;
  colisores.push({ x: OFI.x, z: OFI.z - 1.6, r: 3.2 }, { x: OFI.x, z: OFI.z + 1.6, r: 3.2 });
  // cristais Vectra e uma Moeda do Tempo escondida
  cristaisM = CRISTV.map(([x, z], i) => { const g = new T3.Group(); malha(new T3.BoxGeometry(.45, .45, .45), brilho(0x62d8ff, 2), 0, 0, 0, g); g.add(luzPonto(0x62d8ff, .8, 4)); g.position.set(x, hVectra(x, z) + 1, z); g.rotation.set(.6, 0, .6); scene.add(g); return { g, x, z, i }; });
  { const g = new T3.Group(), o = brilho(0xffc83c, 1.4); const a = malha(new T3.ConeGeometry(.22, .3, 16), o, 0, .17, 0, g); a.rotation.x = Math.PI; malha(new T3.ConeGeometry(.22, .3, 16), o, 0, -.17, 0, g); malha(new T3.TorusGeometry(.32, .03, 8, 28), brilho(0x62d8ff, 1.6), 0, 0, 0, g); g.add(luzPonto(0xffc83c, .9, 5)); g.position.set(MOEDA_V[0], hVectra(MOEDA_V[0], MOEDA_V[1]) + 1, MOEDA_V[1]); scene.add(g); moedaVM = g; }
  // moradores (Vectri)
  vectris = [];
  const vt = (g, x, z, face, nome) => { g.position.set(x, hVectra(x, z) + .1, z); g.rotation.y = face; scene.add(g); colisores.push({ x, z, r: .6 }); const o = { g, x, z, nome, f: rnd() * 6 }; vectris.push(o); return o; };
  objs.omega = vt(vectri(0xff3b3b, 1.25, true), OMEGA.x, OMEGA.z, Math.PI, 'Ômega-7'); objs.nexa = vt(vectri(0xffc83c, 1.12), NEXA.x, NEXA.z, 0, 'Nexa');
  [[-10, -4], [14, -16], [-6, -30], [20, 4]].forEach(([dx, dz]) => vt(vectri(0x62d8ff, .95), CID.x + dx, CID.z + dz, rnd() * 6, 'Vectri'));
  // plataforma de pouso e a nave
  const pad = new T3.Group(); pad.position.set(PV.x, hVectra(PV.x, PV.z), PV.z); scene.add(pad); malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad); malha(new T3.TorusGeometry(4.6, .05, 6, 48), brilho(0x62d8ff, .9), 0, .05, 0, pad).rotation.x = Math.PI / 2;
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PV.x, hVectra(PV.x, PV.z), PV.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PV.x, z: PV.z, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PV.x + 3.2, PV.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav },
    { nomeScan: 'Oficina da nave', semScan: true, pos: () => [OFI.x - 3.4, OFI.z], raio: 2.4, cond: () => C6().nexa && !(S.cap === 6 && LISTA()[S.m] && LISTA()[S.m].id === 'oficina'), feito: () => false, rotulo: () => 'Abrir a oficina da nave', acao: oficina }];
};
const criaVectra = () => {
  const c6 = C6(); cristaisM.forEach(m => m.g.visible = !c6.cristais.includes(m.i)); moedaVM.visible = !c6.moeda; ligaM.visible = !c6.liga;
  if (c6.portao) abrePortao(true); if (c6.omega || c6.portao) objs.omega.g.userData.visor.material.color.set(0x7be36a).convertSRGBToLinear(), objs.omega.g.userData.visor.material.emissive.set(0x7be36a).convertSRGBToLinear();
};
const abrePortao = quieto => { portaoV.cols.forEach(c => c.r = 0); portaoV.aberto = true; if (quieto) portaoV.bar.visible = false; else { portaoV.abrindo = 1; som('trans'); } };
const criaDronesO = () => { dronesO.forEach(d => scene.remove(d.g)); dronesO = [];
  for (let i = 0; i < 4; i++) { if (C6().drones[i]) continue; const g = droneMalha(.9, 0x1b1b22); const tri = new T3.Mesh(new T3.PlaneGeometry(.7, .7), new T3.MeshBasicMaterial({ map: texTriangulo(), transparent: true, depthWrite: false, side: T3.DoubleSide })); tri.position.y = .45; tri.rotation.x = -Math.PI / 2; g.add(tri);
    g.position.set(PV.x + Math.cos(i * 1.57) * 10, naveO.base + 5, PV.z + Math.sin(i * 1.57) * 10); scene.add(g); linearizar(g); dronesO.push({ g, i, fase: i * 1.57, tiroT: 1.5 + i * .6, caindo: false, tipoIni: 'drone' }); } };
const derrubaDroneO = d => { if (d.caindo) return; d.caindo = true; explosao(d.g.position, 0xff7a3c, 40); onda(d.g.position, 0xff7a3c); som('bum'); scene.remove(d.g); C6().drones[d.i] = 1; aviso('Drone do “O” derrubado!', 1.4); atualizaObjetivo(); salvar(true);
  if (C6().drones.every(Boolean)) setTimeout(() => dialogo([['Nexa', '(pelo comunicador) Impressionante. Vocês protegeram a nave e a nossa oficina.'], ['JohnJohn', 'Eles tinham o triângulo vermelho. O “O” sabe que a gente está aqui.'], ['Nexa', 'Então não há tempo a perder. Venham à Torre do Conselho: o veredito está pronto.']], avanca), 900); };
const alvosVivos = () => craxos.concat(dronesO).filter(c => !c.caindo).concat(alvosU());
const derruba = c => c.tipoIni === 'drone' ? derrubaDroneO(c) : c.tipoIni === 'craxo' ? derrubaCraxo(c) : golpe(c);
// ---------- Prova da Energia: canos ----------
const rotM = (m, k) => ((m << k) | (m >> (4 - k))) & 15;
const puzzleCanos = () => {
  const base = [[5, 3, 5, 3], [5, 3, 5, 3], [3, 3, 5, 5], [3, 5, 3, 5]], pedido = { '1,0': [10], '1,1': [12], '2,1': [3], '2,2': [10], '2,3': [10] };
  const rot = base.map(l => l.map(() => Math.floor(Math.random() * 4))); if (rot[1][0] % 2 === 1) rot[1][0] = 0; window.__eternumCanos = rot;
  const m = (r, c) => rotM(base[r][c], rot[r][c]);
  const energia = () => { const on = new Set(), fila = []; if (m(1, 0) & 8) { on.add('1,0'); fila.push([1, 0]); } const D = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];
    while (fila.length) { const [r, c] = fila.shift(); for (const [b, dr, dc, op] of D) { if (!(m(r, c) & b)) continue; const r2 = r + dr, c2 = c + dc; if (r2 < 0 || r2 > 3 || c2 < 0 || c2 > 3) continue; const k = r2 + ',' + c2; if (!on.has(k) && (m(r2, c2) & op)) { on.add(k); fila.push([r2, c2]); } } }
    return on; };
  const svg = (mm, on) => `<svg viewBox="0 0 40 40" width="100%" height="100%"><rect width="40" height="40" rx="6" fill="#0d1226"/>${[[1, '20,20 20,0'], [2, '20,20 40,20'], [4, '20,20 20,40'], [8, '20,20 0,20']].filter(([b]) => mm & b).map(([b, p]) => `<polyline points="${p}" stroke="${on ? '#62d8ff' : '#5b6380'}" stroke-width="7" stroke-linecap="round"/>`).join('')}<circle cx="20" cy="20" r="5" fill="${on ? '#62d8ff' : '#5b6380'}"/></svg>`;
  const desenha = () => { const on = energia(), ok = on.has('2,3') && (m(2, 3) & 2);
    cartao(`<div class="cap">PROVA DA ENERGIA · TERMINAL DO PORTÃO</div><h2>⚡ Ligue a fonte ao portão</h2><p style="color:#bbb">Toque nos canos para girar. A energia entra pela <b style="color:#ffd23f">esquerda</b> e precisa chegar ao <b style="color:#7be36a">portão</b>, à direita.</p>
      <div class="t-canos">${[0, 1, 2, 3].map(r => `<span class="t-lado">${r === 1 ? '⚡' : ''}</span>` + [0, 1, 2, 3].map(c => `<button class="t-cano" data-r="${r}" data-c="${c}">${svg(m(r, c), on.has(r + ',' + c))}</button>`).join('') + `<span class="t-lado">${r === 2 ? '🚪' : ''}</span>`).join('')}</div>
      <p class="t-msgp" style="color:${ok ? '#7be36a' : '#ff8a8a'}">${ok ? '✔ Energia no portão!' : ''}</p><button class="t-btn g" id="tpX">Sair</button>`);
    ui.tCardC.querySelectorAll('.t-cano').forEach(b => b.onclick = () => { const r = +b.dataset.r, c = +b.dataset.c; rot[r][c] = (rot[r][c] + 1) % 4; som('fala'); desenha(); });
    $('tpX').onclick = fechaCartao;
    if (ok) setTimeout(() => { if (ui.tCard.style.display !== 'grid') return; fechaCartao(); C6().portao = true; abrePortao(false); objs.omega.g.userData.visor.material.color.set(0x7be36a).convertSRGBToLinear(); objs.omega.g.userData.visor.material.emissive.set(0x7be36a).convertSRGBToLinear();
      dialogo([['Ômega-7', 'ENERGIA… CORRETA. Prova aceita. O portão de Vectra está aberto para vocês.'], ['Ômega-7', 'A arquiteta Nexa os espera na Torre do Conselho, no centro da cidade.'], ['JohnJohn', 'Valeu, grandão!']], avanca); }, 900); };
  desenha();
};
// ---------- Prova da Construção: oficina ----------
const UPS = [['motor', '🚀', 'Motor de Dobra', 'Viagens entre planetas muito mais rápidas.', 2, 0], ['escudo', '🛡️', 'Escudo Espacial', 'Protege a nave de meteoros e de ataques no espaço.', 2, 0], ['nav', '🧭', 'Navegação Avançada', 'Lê coordenadas antigas dos Construtores e abre novas rotas.', 2, 1]];
const oficina = () => {
  const nv = NAVEUP(); const cards = UPS.map(([k, ic, n, d, cc, mt]) => `<div class="t-it"><b class="ic">${ic}</b><div><b>${n}</b><small>${d}<br>Custo: ${cc} 🔷${mt ? ` + ${mt} ⏳` : ''}</small>${nv[k] ? '<em class="eq">✔ INSTALADO</em>' : `<button class="t-eq" data-up="${k}">Instalar</button>`}</div></div>`).join('');
  cartao(`<div class="cap">OFICINA DOS ENGENHEIROS</div><h2>🛠️ Melhorias da nave</h2><p style="color:#bbb">Você tem <b>${cristaisDisp()} 🔷 cristais Vectra</b> e <b>${moedasDisp()} ⏳ Moedas do Tempo</b>. Os cubos azuis estão espalhados pela cidade e em volta dela (o 📡 Scanner ajuda).</p><div class="t-lista">${cards}</div><p class="t-msgp" id="tOfMsg"></p><button class="t-btn g" id="tpX">Fechar</button>`);
  $('tpX').onclick = () => { fechaCartao(); confereOficina(); };
  ui.tCardC.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const u = UPS.find(x => x[0] === b.dataset.up);
    if (cristaisDisp() < u[4]) { $('tOfMsg').textContent = `Faltam ${u[4] - cristaisDisp()} cristais Vectra.`; som('bum'); return; } if (moedasDisp() < u[5]) { $('tOfMsg').textContent = 'Falta 1 Moeda do Tempo (procure uma ampulheta dourada na cidade).'; som('bum'); return; }
    C6().gastos += u[4]; if (u[5]) S.c4.gastas += u[5]; nv[u[0]] = true; som('ok'); explosao(new T3.Vector3(PV.x, naveO.base + 2, PV.z), 0x62d8ff, 40); salvar(true); oficina(); });
};
const confereOficina = () => { const nv = NAVEUP(), M = LISTA()[S.m]; if (S.cap === 6 && M && M.id === 'oficina' && nv.motor && nv.escudo && nv.nav) dialogo([['Nexa', '(pelo comunicador) Motor, escudo e navegação. A sua nave agora é digna de Vectra.'], ['Nexa', 'Espere… sensores captaram drones com um triângulo vermelho. Estão indo para a sua nave!']], () => { avanca(); }); };
// ---------- gancho magnético do K7 ----------
const lancaGancho = () => { const topo = hVectra(PLAT.x, PLAT.z) + PLAT.h; zip = { t: 0, de: { x: K.x, y: K.y + 1, z: K.z }, ate: { x: PLAT.x + PLAT.w / 2 - 1.2, y: topo, z: PLAT.z + PLAT.d / 2 - 1.2 } }; K.bloq = true; acao(K, 'arremesso', .6); som('tiro');
  if (!corda) { corda = new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(), new T3.Vector3()]), new T3.LineBasicMaterial({ color: 0x9fb4ff })); scene.add(corda); } corda.visible = true; };
const passoZip = dt => { if (!zip) return; zip.t += dt; const k = ease(clamp((zip.t - .25) / 1.1, 0, 1)), a = zip.de, b = zip.ate;
  K.x = lerp(a.x, b.x, k); K.z = lerp(a.z, b.z, k); K.y = lerp(a.y - 1, b.y, k) + Math.sin(k * Math.PI) * 1.5; K.vy = 0; K.face = Math.atan2(b.x - a.x, b.z - a.z);
  const p = corda.geometry.attributes.position; p.setXYZ(0, K.x, K.y + 1, K.z); p.setXYZ(1, b.x + 1, b.y + .9, b.z + 1); p.needsUpdate = true;
  if (zip.t > 1.5) { zip = null; corda.visible = false; K.bloq = false; K.chao = true; C6().topo = true; som('ok'); aviso('O K7 chegou ao alto da plataforma!', 2); const M = LISTA()[S.m]; if (M && M.id === 'materia' && S.passo === 0) avanca(); } };
// ---------- passos das missões ----------
const usarPasso6 = M => {
  const c6 = C6();
  if (M.id === 'portao') { c6.omega = true; return dialogo([['Ômega-7', 'ALTO. Visitantes não autorizados. A cidade de Vectra só se abre para quem prova o seu valor.'], ['JohnJohn', 'A gente veio em paz! O Ancião de Oryn mandou a gente aqui.'], ['Ômega-7', 'Oryn… Os Tholi são amigos. Então façam as três provas: Energia, Matéria e Construção.'], ['Ômega-7', 'Primeira: a Prova da Energia. O terminal ao lado do portão está desligado. Liguem a energia.']], avanca); }
  if (M.id === 'energia') return puzzleCanos();
  if (M.id === 'nexa') { c6.nexa = true; return dialogo([['Nexa', 'Humanos da Terra! E um primata com luvas dos Construtores… fascinante.'], ['Nexa', 'Essas luvas ainda dormem. Deixe-me acordar uma função antiga delas.'], ['K7', '(as luvas do K7 zumbem e soltam faíscas azuis)'], ['Nexa', 'Pronto: <b>gancho magnético</b>. Ele puxa o K7 até qualquer âncora azul.'], ['Nexa', 'Segunda prova, a da Matéria: tragam a liga Vectra do alto daquela plataforma.']], () => { ganha('poder', 'gancho', ' Só o K7. Procure as âncoras azuis.'); avanca(); }); }
  if (M.id === 'materia' && S.passo === 0) { if (ctrlEnt() !== K) { aviso('Só o <b>K7</b> tem o gancho magnético. Troque com <b>C</b>.', 2.5); return; } return lancaGancho(); }
  if (M.id === 'materia' && S.passo === 1) { if (ctrlEnt() !== K) return; c6.liga = true; ligaM.visible = false; acao(K, 'pegar', .8); som('pega'); explosao(ligaM.position, 0x9fd4ff, 30);
    return dialogo([['K7', 'UUH! (o K7 levanta a barra de metal azul, que é levíssima)'], ['JohnJohn', 'A liga Vectra! Agora a última prova: a da Construção. A oficina fica perto da nossa nave.']], avanca); }
  if (M.id === 'oficina') return oficina();
  if (M.id === 'conselho') return escolha('O veredito do Conselho', '<b>Nexa:</b> “Vocês passaram nas três provas. Agora o Conselho quer saber: o que farão com tudo o que aprenderam?”', [
    { t: 'Vamos usar para proteger os mundos e devolver a cada povo o que é dele.', ok: true, r: [['Nexa', 'Essa é a resposta dos Construtores. O Conselho concede a vocês a confiança de Vectra.'], ['Nexa', 'JohnJohn: este <b>Propulsor a Jato</b> é para você. Aperte Espaço no ar para um segundo impulso.'], ['Nexa', 'E a navegação nova já lê as coordenadas que o “O” tenta esconder: um planeta sem luz. O <b>Planeta das Sombras</b>.'], ['JohnJohn', 'É para lá que ele vai. Obrigado, Nexa. Bora, K7!']] },
    { t: 'Vamos construir a nave mais poderosa do universo.', ok: false, r: [['Nexa', 'Poder sem propósito… é exatamente o caminho do Sem-Rosto.']] },
    { t: 'Vamos vender essa tecnologia na Terra e ficar ricos.', ok: false, r: [['Nexa', '…Os Construtores não deixaram presentes para serem vendidos.'], ['JohnJohn', '(É… essa não pegou bem.)']] },
  ], () => { ganha('poder', 'jato', ' Espaço no ar (JohnJohn).'); setTimeout(concluiCap6, 3800); });
};
const concluiCap6 = () => { const c6 = C6(); c6.feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 6 CONCLUÍDO · CHECKPOINT SALVO</div><h2>O Planeta dos Engenheiros</h2><ul>
    <li><i>🏙️</i><b>Conquista:</b> vocês passaram nas provas de Energia, Matéria e Construção e ganharam a confiança de Vectra.</li>
    <li><i>🚀</i><b>Nave melhorada:</b> Motor de Dobra, Escudo Espacial e Navegação Avançada.</li>
    <li><i>⚡</i><b>Novos poderes:</b> gancho magnético do K7 e Propulsor a Jato do JohnJohn.</li>
    <li><i>❓</i><b>Mistério:</b> o “O” esconde as coordenadas de um planeta sem luz.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 7 — O Planeta das Sombras.</li></ul>
    <button class="t-btn" id="tc7">🌑 Viajar para o Planeta das Sombras (Capítulo 7)</button>
    <button class="t-btn g" id="tcC">Continuar explorando Vectra</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc7').onclick = iniciaCap7; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap6 = () => { fechaCartao(); partir('vectra'); };
// ---------- atualização (todo quadro) ----------
const atualizaVectra = dt => {
  if (MUNDO !== 'vectra') return; const c6 = C6(), E = ctrlEnt(), M = S.cap === 6 ? LISTA()[S.m] : null;
  passoPouso(dt); passoZip(dt);
  if (portaoV.abrindo > 0) { portaoV.abrindo -= dt / 1.5; portaoV.bar.material.opacity = .45 * portaoV.abrindo; portaoV.bar.scale.y = Math.max(.01, portaoV.abrindo); if (portaoV.abrindo <= 0) portaoV.bar.visible = false; } else if (!portaoV.aberto) portaoV.bar.material.opacity = .35 + Math.sin(tempo * 4) * .1;
  vectris.forEach(v => { v.f += dt; v.g.position.y = hVectra(v.x, v.z) + .1 + Math.sin(v.f * 1.6) * .08; v.g.userData.anel.rotation.z += dt * 2; if (Math.hypot(J.x - v.x, J.z - v.z) < 8) v.g.rotation.y = lerp(v.g.rotation.y, Math.atan2(J.x - v.x, J.z - v.z), dt * 3); });
  if (objs.braco) objs.braco.rotation.y = Math.sin(tempo * .8) * .6;
  cristaisM.forEach(m => { if (!m.g.visible) return; m.g.rotation.y += dt * 1.6; m.g.position.y = hVectra(m.x, m.z) + 1 + Math.sin(tempo * 2 + m.i) * .15;
    if ([J, K].some(e => (e === J || k7Mundo.g.visible) && Math.hypot(e.x - m.x, e.z - m.z) < 1.4)) { m.g.visible = false; c6.cristais.push(m.i); som('pega'); acao(ctrlEnt(), 'pegar', .7); explosao(m.g.position, 0x62d8ff, 22); aviso(`🔷 Cristal Vectra! (você tem ${cristaisDisp()})`, 2.2); atualizaObjetivo(); salvar(true); } });
  if (moedaVM.visible) { moedaVM.rotation.y += dt * 2; if ([J, K].some(e => (e === J || k7Mundo.g.visible) && Math.hypot(e.x - MOEDA_V[0], e.z - MOEDA_V[1]) < 1.4)) { moedaVM.visible = false; c6.moeda = true; if (S.c4) S.c4.moedas.push(103); som('pega'); explosao(moedaVM.position, 0xffc83c, 26); aviso('<b>Moeda do Tempo!</b>', 2.2); salvar(true); } }
  dronesO.forEach(d => { if (d.caindo) return; const dt2 = dtE; d.fase += dt2 * .5; d.g.position.set(PV.x + Math.cos(d.fase) * 10, naveO.base + 5 + Math.sin(d.fase * 3) * .4, PV.z + Math.sin(d.fase) * 10); d.g.userData.rot.forEach(r => r.rotation.y += dt2 * 30); d.g.rotation.y = Math.atan2(E.x - d.g.position.x, E.z - d.g.position.z);
    if (Math.hypot(E.x - d.g.position.x, E.z - d.g.position.z) < 26 && !J.bloq) { d.tiroT -= dt2; if (d.tiroT < 0) { d.tiroT = 2.8; const o = new T3.Mesh(new T3.SphereGeometry(.2, 10, 8), new T3.MeshBasicMaterial({ color: 0xff3b3b })); o.position.copy(d.g.position).setY(d.g.position.y - .4); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } });
  dronesO = dronesO.filter(d => !d.caindo);
};

// ================= CAPÍTULO 7 — O PLANETA DAS SOMBRAS (Umbra) =================
// Mundo escuro, ruínas dos Construtores, tempestades de energia. Três ameaças apresentadas uma de cada vez:
// Phantom (ocultação e ataques surpresa), Vortex (biomecânico veloz) e Darkon (general do “O”, escudos que protegem os aliados).
const PU = { x: 0, z: 64 }, PORTAL = { x: 0, z: -58 }, CAMPO = { x: 30, z: -40, r: 16 }, COVIL = { x: 62, z: -34, r: 13 }, ANF = { x: -48, z: -34, r: 14 };
const hU0 = (x, z) => 2.4 * Math.sin(x * .05) * Math.cos(z * .043) + 1.3 * Math.sin((x - z) * .08) + .9 * Math.abs(Math.sin(x * .13) * Math.cos(z * .11));
const PLANOSU = [[PU, 11], [PORTAL, 14], [COVIL, COVIL.r + 2], [ANF, ANF.r + 2]].map(([c, r]) => [c.x, c.z, r, hU0(c.x, c.z) * .3]);
const hUmbra = (x, z) => { let h = hU0(x, z); for (const [cx, cz, r, a] of PLANOSU) { const d = Math.hypot(x - cx, z - cz); if (d < r + 9) h = lerp(a, h, ease(clamp((d - r) / 9, 0, 1))); } const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35; return h; };
const C7 = () => S.c7 || (S.c7 = novoC7());
const novoC7 = () => ({ pousou: false, portal: false, selos: [0, 0, 0], phantom: false, campo: false, vortex: false, darkon: false, feito: false });
const MISSOES7 = [
  { id: 'portal1', nome: 'O Portal da Ampulheta', passos: [{ txt: 'O relógio aponta para um <b>portal</b> gigante ao norte. Siga as luzes', alvo: [PORTAL.x, PORTAL.z + 7], raio: 3.5, usar: true, rotulo: 'Examinar o portal' }] },
  { id: 'phantom', nome: 'Phantom', passos: [{ txt: 'Algo invisível segue vocês. Revele o <b>Phantom</b> com o Scanner (<b>Q</b>), a Onda de Choque ou esperando o ataque — e acerte-o', alvo: null }] },
  { id: 'campo', nome: 'O campo das tempestades', passos: [{ txt: 'Atravesse o <b>campo das tempestades</b> até o covil a leste. Fuja dos círculos de raio!', alvo: [COVIL.x - COVIL.r - 3, COVIL.z + 6], raio: 4, usar: true, rotulo: 'Entrar no covil' }] },
  { id: 'vortex', nome: 'Vortex', passos: [{ txt: 'O <b>Vortex</b> ataca em linha reta. Desvie da linha vermelha e acerte quando ele ficar tonto', alvo: null }] },
  { id: 'darkon', nome: 'Darkon', passos: [{ txt: 'No anfiteatro a oeste: destrua os <b>geradores de escudo</b>, depois os drones e, por fim, enfrente <b>Darkon</b>', alvo: [ANF.x, ANF.z] }] },
  { id: 'portal2', nome: 'Os três selos', passos: [{ txt: 'Com os 3 selos, volte ao <b>Portal da Ampulheta</b>', alvo: [PORTAL.x, PORTAL.z + 7], raio: 3.5, usar: true, rotulo: 'Encaixar os 3 selos' }] },
];
let lanterna = null, inimU = [], raiosU = [], orbesU = [], seloM = [], portalM = null, vort = null, dark = null, phan = null;
const mDark = (c, o = {}) => mat(c, { metalness: .6, roughness: .35, ...o });
const phantomMalha = () => { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: 0x2a2f45, transparent: true, opacity: .9, roughness: .6, emissive: 0x101830, emissiveIntensity: .6, side: T3.DoubleSide });
  malha(new T3.ConeGeometry(.55, 1.9, 16, 1, true), m, 0, 1.1, 0, g); const cab = malha(new T3.SphereGeometry(.28, 14, 10), m, 0, 2.15, 0, g); cab.scale.set(1, 1.15, 1);
  const capuz = malha(new T3.ConeGeometry(.36, .7, 14, 1, true), m, 0, 2.35, -.04, g); capuz.rotation.x = -.25;
  const olhos = [-1, 1].map(s => malha(new T3.SphereGeometry(.05, 8, 6), new T3.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true }), s * .1, 2.17, .25, g));
  for (let i = 0; i < 6; i++) { const f = malha(new T3.ConeGeometry(.08, .7, 5), m, Math.cos(i) * .4, .35, Math.sin(i) * .4, g); f.rotation.x = Math.PI; }
  g.userData = { m, olhos }; return g; };
const vortexMalha = () => { const g = new T3.Group(), car = mDark(0x2b2a34), pl = mDark(0x6a6f7e), nucleo = brilho(0xff7a1a, 2.4);
  const c = malha(new T3.SphereGeometry(.7, 16, 12), car, 0, 1, 0, g); c.scale.set(.9, .7, 1.8);
  for (let i = 0; i < 6; i++) { const p = malha(new T3.BoxGeometry(.6, .12, .35), pl, 0, 1.45 - Math.abs(i - 2.5) * .05, -.9 + i * .38, g); p.rotation.x = -.25; }
  malha(new T3.SphereGeometry(.22, 12, 8), nucleo, 0, 1.05, .9, g); const cab = malha(new T3.ConeGeometry(.35, 1, 10), car, 0, 1.05, 1.6, g); cab.rotation.x = Math.PI / 2;
  [-1, 1].forEach(s => malha(new T3.SphereGeometry(.07, 8, 6), brilho(0xff3b3b, 3), s * .16, 1.15, 1.75, g));
  const pernas = []; [[-.55, .6], [.55, .6], [-.55, -.7], [.55, -.7]].forEach(([x, z]) => { const p = new T3.Group(); p.position.set(x, .9, z); g.add(p); const l = malha(new T3.CylinderGeometry(.08, .05, 1, 6), pl, 0, -.45, 0, p); pernas.push(p); });
  const cauda = malha(new T3.ConeGeometry(.18, 1.6, 8), car, 0, 1, -2.1, g); cauda.rotation.x = -Math.PI / 2 - .2;
  g.userData = { pernas, nucleo }; return g; };
const darkonMalha = () => { const g = new T3.Group(), ar = mDark(0x14141a, { metalness: .8, roughness: .25 }), ver = brilho(0xff2020, 2.8);
  malha(new T3.BoxGeometry(.9, 1.1, .55), ar, 0, 2.1, 0, g); malha(new T3.BoxGeometry(.7, .5, .45), ar, 0, 1.4, 0, g);
  const cab = new T3.Group(); cab.position.y = 2.95; g.add(cab); malha(new T3.BoxGeometry(.45, .5, .45), ar, 0, 0, 0, cab); malha(new T3.BoxGeometry(.36, .07, .05), ver, 0, .04, .24, cab); [-1, 1].forEach(s => { const ch = malha(new T3.ConeGeometry(.07, .45, 6), ar, s * .2, .35, -.05, cab); ch.rotation.z = -s * .4; });
  [-1, 1].forEach(s => { malha(new T3.SphereGeometry(.32, 12, 8), ar, s * .62, 2.55, 0, g); const es = malha(new T3.ConeGeometry(.1, .5, 6), ar, s * .75, 2.9, 0, g); es.rotation.z = -s * .5; malha(new T3.BoxGeometry(.25, 1, .25), ar, s * .65, 1.95, 0, g); malha(new T3.BoxGeometry(.3, .25, .3), ver, s * .65, 1.4, 0, g); malha(new T3.BoxGeometry(.3, 1.3, .3), ar, s * .22, .65, 0, g); });
  const capa = malha(new T3.PlaneGeometry(1.2, 2.2), new T3.MeshStandardMaterial({ color: 0x3a0a10, side: T3.DoubleSide, roughness: .8 }), 0, 1.6, -.32, g); capa.rotation.x = .08;
  malha(new T3.TorusGeometry(.35, .05, 8, 24), ver, 0, 2.15, .29, g);
  g.scale.setScalar(1.15); g.userData = { cab, capa }; return g; };
const montarUmbra = () => {
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = hUmbra(x, z); pos.setY(i, h);
    const n = .5 + .5 * Math.sin(x * .23 + z * .17) * Math.sin(z * .21 - x * .09); c.setRGB(.08 + n * .05, .07 + n * .04, .11 + n * .06);
    const veia = Math.abs(Math.sin(x * .09 + Math.sin(z * .07) * 2) * Math.cos(z * .05)); if (veia < .035) c.lerp(new T3.Color(.45, .2, .9), .8); else if (veia < .06) c.lerp(new T3.Color(.2, .7, .9), .4);
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85, emissive: 0x0a0618, emissiveIntensity: .4 })); chao.receiveShadow = true; scene.add(chao);
  // nebulosa no céu
  const neb = new T3.Mesh(new T3.SphereGeometry(500, 24, 12), new T3.MeshBasicMaterial({ map: canv(512, 256, (g, w, h) => { g.fillStyle = '#05030c'; g.fillRect(0, 0, w, h); R = 9; for (let i = 0; i < 60; i++) { const gr = g.createRadialGradient(rnd() * w, rnd() * h * .6, 2, rnd() * w, rnd() * h * .6, 40 + rnd() * 70); gr.addColorStop(0, `rgba(${rnd() < .5 ? '120,60,200' : '40,120,200'},.25)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${rnd()})`; g.fillRect(rnd() * w, rnd() * h * .7, 1, 1); } }), side: T3.BackSide, fog: false, depthWrite: false })); scene.add(neb);
  // lanterna do JohnJohn (a única luz que acompanha o herói)
  lanterna = new T3.PointLight(0xbfd8ff, 1.8, 20, 1.6); scene.add(lanterna);
  const livre = (x, z) => Math.hypot(x - PU.x, z - PU.z) > 13 && Math.hypot(x - PORTAL.x, z - PORTAL.z) > 16 && Math.hypot(x - COVIL.x, z - COVIL.z) > COVIL.r + 4 && Math.hypot(x - ANF.x, z - ANF.z) > ANF.r + 4 && Math.hypot(x - CAMPO.x, z - CAMPO.z) > CAMPO.r - 4;
  // árvores mortas
  const pts = []; R = 71; for (let i = 0; i < 2000 && pts.length < 220; i++) { const x = (rnd() - .5) * 300, z = (rnd() - .5) * 300; if (livre(x, z) && !pts.some(p => Math.hypot(p.x - x, p.z - z) < 5)) pts.push({ x, z, s: .7 + rnd() * .8, r: rnd() * 6 }); }
  const tg = new T3.CylinderGeometry(.12, .3, 5, 6); tg.translate(0, 2.5, 0); const gg = new T3.ConeGeometry(.08, 2.4, 4); gg.translate(0, 1.2, 0);
  const tr = new T3.InstancedMesh(tg, mat(0x1c1820, { roughness: .9 }), pts.length), ga = new T3.InstancedMesh(gg, mat(0x1c1820, { roughness: .9 }), pts.length * 3);
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), v = new T3.Vector3(), e = new T3.Euler(), sc = new T3.Vector3(); let gi = 0;
  pts.forEach((p, i) => { const y = hUmbra(p.x, p.z) - .1; e.set(0, p.r, rnd() * .15); q.setFromEuler(e); m4.compose(v.set(p.x, y, p.z), q, sc.set(p.s, p.s, p.s)); tr.setMatrixAt(i, m4);
    for (let k = 0; k < 3; k++) { e.set(.9 + rnd() * .5, p.r + k * 2.1, 0); q.setFromEuler(e); m4.compose(v.set(p.x, y + (2.6 + k * .8) * p.s, p.z), q, sc.set(p.s, p.s, p.s)); ga.setMatrixAt(gi++, m4); } colisores.push({ x: p.x, z: p.z, r: .35 * p.s }); });
  [tr, ga].forEach(m => { m.castShadow = true; scene.add(m); });
  // cogumelos e cristais luminosos
  const cg = new T3.SphereGeometry(.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cog = new T3.InstancedMesh(cg, new T3.MeshBasicMaterial({ color: 0xffffff }), 500), cc = new T3.Color();
  for (let i = 0; i < 500; i++) { let x, z; do { x = (rnd() - .5) * 220; z = (rnd() - .5) * 220; } while (!livre(x, z)); m4.compose(v.set(x, hUmbra(x, z), z), q.identity(), sc.setScalar(.4 + rnd())); cog.setMatrixAt(i, m4); cc.set([0x7ff0ff, 0xb48cff, 0x9cff6a][i % 3]); cog.setColorAt(i, cc); }
  cog.instanceColor.needsUpdate = true; scene.add(cog);
  // ruínas dos Construtores
  const pedra = mat(0x2a2830, { roughness: .9, flatShading: true }), runa = brilho(0x9b6cff, 1.4);
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 20 + rnd() * 70, x = Math.sin(a) * r, z = Math.cos(a) * r - 10; if (!livre(x, z)) continue; const hh = 2 + rnd() * 6; scene.add(malha(new T3.BoxGeometry(1.2, hh, 1.2), pedra, x, hUmbra(x, z) + hh / 2, z)); scene.add(malha(new T3.BoxGeometry(1.25, .15, 1.25), runa, x, hUmbra(x, z) + hh * .6, z)); colisores.push({ x, z, r: 1 }); }
  // Portal da Ampulheta com 3 encaixes de selo
  const pg = new T3.Group(), py = hUmbra(PORTAL.x, PORTAL.z); pg.position.set(PORTAL.x, py, PORTAL.z); scene.add(pg);
  malha(new T3.TorusGeometry(6, .7, 12, 48), mDark(0x3a3646), 0, 6.6, 0, pg); const aro = malha(new T3.TorusGeometry(5.3, .12, 8, 48), brilho(0x7ff0ff, .6), 0, 6.6, .3, pg);
  const vort6 = malha(new T3.CircleGeometry(5.2, 48), new T3.MeshBasicMaterial({ map: texRuna(), transparent: true, opacity: .35, side: T3.DoubleSide, depthWrite: false }), 0, 6.6, 0, pg);
  seloM = [-1, 0, 1].map((s, i) => malha(new T3.OctahedronGeometry(.45, 0), mat(0x3a3a44, { emissive: 0x220000, emissiveIntensity: .6 }), s * 3.4, 1.4 + (i === 1 ? .6 : 0), 1, pg));
  [-1, 1].forEach(s => { malha(new T3.BoxGeometry(1.6, 1.2, 1.6), mDark(0x2a2830), s * 6, .6, 0, pg); colisores.push({ x: PORTAL.x + s * 6, z: PORTAL.z, r: 1.4 }); });
  portalM = { pg, aro, vort6 };
  // campo das tempestades: pedras-para-raios
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = CAMPO.x + Math.cos(a) * (CAMPO.r - 3), z = CAMPO.z + Math.sin(a) * (CAMPO.r - 3); scene.add(malha(new T3.ConeGeometry(.6, 4, 6), mDark(0x2a2830), x, hUmbra(x, z) + 2, z)); scene.add(malha(new T3.SphereGeometry(.25, 8, 6), brilho(0x7ff0ff, 2.4), x, hUmbra(x, z) + 4.2, z)); colisores.push({ x, z, r: .7 }); }
  // covil do Vortex: 4 pilares de cristal
  const cy = hUmbra(COVIL.x, COVIL.z); COVIL.pil = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + .7, x = COVIL.x + Math.cos(a) * 7, z = COVIL.z + Math.sin(a) * 7; const m = malha(new T3.OctahedronGeometry(1, 0), mat(0x9b6cff, { emissive: 0x4a1aa0, emissiveIntensity: .9, roughness: .15 }), x, cy + 1.8, z); m.scale.set(.9, 2.4, .9); scene.add(m); colisores.push({ x, z, r: 1.1 }); return { x, z, m }; });
  { const an = malha(new T3.TorusGeometry(COVIL.r, .2, 6, 64), brilho(0xff7a1a, .9), COVIL.x, cy + .1, COVIL.z); an.rotation.x = Math.PI / 2; scene.add(an); }
  // anfiteatro de Darkon
  const ay = hUmbra(ANF.x, ANF.z); for (let k = 0; k < 3; k++) { const d = malha(new T3.CylinderGeometry(ANF.r - k * 3.5, ANF.r - k * 3.5 + .3, .6, 40, 1, true), pedra, ANF.x, ay + .3 + k * .6, ANF.z); d.material = pedra; scene.add(d); }
  scene.add(malha(new T3.CylinderGeometry(3, 3.2, .4, 24), mDark(0x2a2830), ANF.x, ay + .2, ANF.z));
  // nave pousada
  const pad = new T3.Group(); pad.position.set(PU.x, hUmbra(PU.x, PU.z), PU.z); scene.add(pad); malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad); malha(new T3.TorusGeometry(4.6, .05, 6, 48), brilho(0x62d8ff, .9), 0, .05, 0, pad).rotation.x = Math.PI / 2;
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PU.x, hUmbra(PU.x, PU.z), PU.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PU.x, z: PU.z, r: 2.2 });
  // trilha de luzes (pouso → portal)
  for (let i = 1; i < 12; i++) { const k = i / 12, x = lerp(PU.x, PORTAL.x, k) + Math.sin(i) * 3, z = lerp(PU.z, PORTAL.z + 10, k); scene.add(malha(new T3.CylinderGeometry(.12, .16, 1, 6), brilho(0x7ff0ff, 1.6), x, hUmbra(x, z) + .5, z)); }
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PU.x + 3.2, PU.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }];
};
const criaUmbra = () => { const c7 = C7(); c7.selos.forEach((s, i) => { if (s) { seloM[i].material.color.set(0xff3030).convertSRGBToLinear(); seloM[i].material.emissive.set(0xff2020).convertSRGBToLinear(); seloM[i].material.emissiveIntensity = 2; } }); };
const ganhaSelo = i => { C7().selos[i] = 1; criaUmbra(); titulo('SELO RECUPERADO', `${C7().selos.filter(Boolean).length} de 3`, 2.4); som('ok'); salvar(true); };
// ----- inimigos -----
const criaPhantom = () => { const g = phantomMalha(); g.position.set(J.x + 10, hUmbra(J.x + 10, J.z), J.z + 4); scene.add(g); linearizar(g); phan = { g, tipoIni: 'phantom', caindo: false, hp: 3, vis: 0, a: 0, ataque: 4, estado: 'ronda', cd: 0, hy: 1.4, hr: 1.4 }; inimU.push(phan); };
const criaVortex = () => { const g = vortexMalha(), y = hUmbra(COVIL.x, COVIL.z); g.position.set(COVIL.x + 3, y, COVIL.z - 3); scene.add(g); linearizar(g); vort = { g, tipoIni: 'vortex', caindo: false, hp: 4, estado: 'mira', t: 0, dir: new T3.Vector3(), cd: 0, hy: 1, hr: 1.7 };
  const linha = new T3.Mesh(new T3.PlaneGeometry(1.2, 1), new T3.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: .5, side: T3.DoubleSide, depthWrite: false })); linha.rotation.x = -Math.PI / 2; linha.visible = false; scene.add(linha); vort.linha = linha; inimU.push(vort); };
const criaDarkon = () => { const y = hUmbra(ANF.x, ANF.z); const g = darkonMalha(); g.position.set(ANF.x, y + .4, ANF.z); scene.add(g); linearizar(g);
  const esc = new T3.Mesh(new T3.SphereGeometry(2.3, 24, 16), new T3.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: .18, blending: T3.AdditiveBlending, depthWrite: false })); esc.position.y = 1.8; g.add(esc);
  dark = { g, tipoIni: 'darkon', caindo: false, hp: 3, esc, tiroT: 2, cd: 0, hy: 2, hr: 1.8, fase: 'geradores' }; inimU.push(dark);
  [0, 1, 2].forEach(i => { const a = i / 3 * Math.PI * 2 + .5, x = ANF.x + Math.cos(a) * 10, z = ANF.z + Math.sin(a) * 10; const pg = new T3.Group(); pg.position.set(x, hUmbra(x, z), z); scene.add(pg); malha(new T3.CylinderGeometry(.5, .7, 2.6, 8), mDark(0x1a1a22), 0, 1.3, 0, pg); const nuc = malha(new T3.OctahedronGeometry(.45, 0), brilho(0xff2020, 2.6), 0, 3, 0, pg); colisores.push({ x, z, r: .7 }); inimU.push({ g: pg, nuc, tipoIni: 'pilone', caindo: false, hp: 1, hy: 3, hr: 1.2, cd: 0 }); });
  [0, 1, 2].forEach(i => { const g2 = droneMalha(.8, 0x1b1b22); const s2 = new T3.Mesh(new T3.SphereGeometry(1.1, 16, 12), new T3.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: .22, blending: T3.AdditiveBlending, depthWrite: false })); g2.add(s2); g2.position.set(ANF.x, y + 5, ANF.z); scene.add(g2); linearizar(g2); inimU.push({ g: g2, esc: s2, tipoIni: 'dronD', caindo: false, hp: 1, fase: i * 2.1, tiroT: 2 + i, hy: 0, hr: 1.3, cd: 0 }); }); };
const vivosDe = t => inimU.filter(c => c.tipoIni === t && !c.caindo);
const alvosU = () => inimU.filter(c => { if (c.caindo) return false; if (c.invul) return false; if (c.tipoIni === 'phantom') return c.vis > 0; if (c.tipoIni === 'vortex') return c.estado === 'tonto'; if (c.tipoIni === 'dronD') return !vivosDe('pilone').length; if (c.tipoIni === 'darkon') return !vivosDe('pilone').length && !vivosDe('dronD').length; if (c.tipoIni === 'titan') return c.estado === 'cansado'; return true; });
const golpe = c => {
  if (c.caindo || c.cd > 0) return; c.cd = .35; c.hp--; if (ctrlEnt() === K && c.hp > 1) c.hp--; // o K7 gigante bate com o dobro de força
  if (INIM13.includes(c.tipoIni) && S.poderes.includes('luzAstra') && c.hp > 0 && rnd() < .35) c.hp--; // Luz de Astra: às vezes dano dobrado
  som('bum'); explosao(c.g.position.clone().setY(c.g.position.y + (c.hy || 1)), c.tipoIni === 'vortex' ? 0xff7a1a : c.tipoIni === 'phantom' ? 0x7ff0ff : 0xff3030, 26);
  if (c.hp > 0 && INIM13.includes(c.tipoIni)) return golpeVivo13(c);
  if (c.hp > 0 && c.tipoIni === 'arauto') { aviso(`Arauto atingido! (${6 - c.hp}/6)`, 1.5); return; }
  if (c.hp > 0 && c.tipoIni === 'eco') { aviso('Eco de Darkon atingido!', 1.2); return; }
  if (c.hp > 0 && c.tipoIni === 'titan') { aviso(`Titan atingido! (${5 - c.hp}/5)`, 1.5); return; }
  if (c.hp > 0) { aviso(c.tipoIni === 'phantom' ? `Phantom atingido! (${3 - c.hp}/3)` : c.tipoIni === 'vortex' ? `Vortex atingido! (${4 - c.hp}/4)` : `Darkon atingido! (${3 - c.hp}/3)`, 1.5); if (c.tipoIni === 'phantom') { c.vis = 0; c.estado = 'some'; c.t = 0; } return; }
  c.caindo = true;
  if (INIM13.includes(c.tipoIni)) return golpe13(c);
  if (['titan', 'dronT', 'casulo'].includes(c.tipoIni)) return golpe8(c);
  if (c.tipoIni === 'eco') return golpe9(c);
  if (['dronL', 'sifao'].includes(c.tipoIni)) return golpe10(c);
  if (['estat', 'arauto'].includes(c.tipoIni)) return golpe11(c);
  if (c.tipoIni === 'coletor') return golpe12(c);
  if (c.tipoIni === 'pilone') { scene.remove(c.g); aviso(`Gerador de escudo destruído! (${3 - vivosDe('pilone').length}/3)`, 1.8); if (!vivosDe('pilone').length) { inimU.filter(d => d.tipoIni === 'dronD').forEach(d => d.esc.visible = false); aviso('Os drones perderam o escudo! Derrube-os.', 3); } atualizaObjetivo(); return; }
  if (c.tipoIni === 'dronD') { scene.remove(c.g); explosao(c.g.position, 0xff7a3c, 30); if (!vivosDe('dronD').length) { dark.esc.visible = false; dialogo([['Darkon', 'Vocês destruíram a minha guarda. Interessante.'], ['Darkon', 'Venham, então. Mostrem ao general do Sem-Rosto o que os Construtores viram em vocês.']]); } atualizaObjetivo(); return; }
  if (c.tipoIni === 'phantom') { C7().phantom = true; c.g.userData.m.opacity = .9; dialogo([
    ['Phantom', '…Chega. Vocês me veem. Ninguém me via havia anos.'], ['JohnJohn', 'Quem é você? Por que segue a gente?'],
    ['Phantom', 'Eu fui um explorador, como vocês. O Sem-Rosto me prometeu poder… e levou o meu rosto. Agora eu sou só sombra.'],
    ['Phantom', 'Tomem o primeiro selo. E fujam do campo das tempestades… o Vortex caça por lá.'], ['JohnJohn', 'A gente vai encontrar um jeito de devolver o que ele tirou de você.']], () => { scene.remove(c.g); ganhaSelo(0); avanca(); }); return; }
  if (c.tipoIni === 'vortex') { C7().vortex = true; c.linha.visible = false; dialogo([
    ['K7', 'UUH… (o K7 encosta a luva no núcleo do Vortex, que para de girar)'], ['JohnJohn', 'Ele não é mau, K7. É uma criatura deste planeta… com peças do Sem-Rosto presas nela.'],
    ['JohnJohn', 'As suas luvas desligaram o controle! Olha: ele está calmo.'], ['Vortex', '(o Vortex baixa a cabeça, solta um selo vermelho e corre para as sombras, livre)']], () => { scene.remove(c.g); ganhaSelo(1); avanca(); }); return; }
  if (c.tipoIni === 'darkon') { C7().darkon = true; dialogo([
    ['Darkon', 'Hmph. Força, coragem… e um primata com as luvas dos Construtores.'], ['Darkon', 'Eu sou Darkon, general do Sem-Rosto. Ele vai reunir as peças da Ampulheta e dobrar o tempo de todos os mundos.'],
    ['Darkon', 'Fiquem com o selo. Abram o portal. Vocês só vão ver mais rápido o que ele já começou.'], ['JohnJohn', 'Ele fugiu… mas deixou o terceiro selo!']], () => { explosao(c.g.position.clone().setY(c.g.position.y + 2), 0xff3030, 60); scene.remove(c.g); ganhaSelo(2); avanca(); }); }
};
const iniciaMissao7 = M => { if (M.id === 'phantom' && !C7().phantom) criaPhantom(); if (M.id === 'vortex' && !C7().vortex) { criaVortex(); titulo('VORTEX', 'Caçador biomecânico', 2.4); } if (M.id === 'darkon' && !C7().darkon) criaDarkon(); };
const usarPasso7 = M => {
  if (M.id === 'portal1') { C7().portal = true; som('trans'); return dialogo([
    ['JohnJohn', 'Um portal… com a ampulheta no centro. Muito maior que a pedra da Terra.'], ['JohnJohn', 'Tem três buracos aqui embaixo. Encaixes para selos.'],
    ['K7', '(o K7 rosna para o nada, atrás deles)'], ['JohnJohn', 'K7? O que foi? Não tem ninguém ali… tem?']], avanca); }
  if (M.id === 'campo') return dialogo([['JohnJohn', 'Ufa, passamos! Este círculo de pedras… e esses arranhões no chão. Algo muito rápido mora aqui.']], avanca);
  if (M.id === 'portal2') { if (C7().selos.some(x => !x)) { aviso('Faltam selos.', 2); return; } som('trans'); portalM.vort6.material.opacity = .9; portalM.aro.material.emissiveIntensity = 3; explosao(new T3.Vector3(PORTAL.x, hUmbra(PORTAL.x, PORTAL.z) + 6.6, PORTAL.z), 0xff3030, 80); ui.tFlash.style.opacity = .7; setTimeout(() => { ui.tFlash.style.transition = 'opacity 1.2s'; ui.tFlash.style.opacity = 0; }, 120);
    return dialogo([['JohnJohn', 'Os selos encaixaram! O portal está abrindo… e mostra uma imagem.'], ['Visão', '(galáxias inteiras em guerra, naves de muitos povos, e uma sombra gigantesca sobre todas: o OVERLORD)'], ['JohnJohn', 'Não é só o “O”. Tem alguém muito maior por trás disso tudo.'], ['JohnJohn', 'K7… a próxima viagem vai ser para longe. Bem longe.']], concluiCap7); }
};
const concluiCap7 = () => { C7().feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 7 CONCLUÍDO · CHECKPOINT SALVO</div><h2>O Planeta das Sombras</h2><ul>
    <li><i>👤</i><b>Phantom:</b> um explorador que perdeu o rosto para o Sem-Rosto. Agora vocês sabem do que ele é capaz.</li>
    <li><i>🌀</i><b>Vortex:</b> não era um monstro. As luvas do K7 libertaram a criatura.</li>
    <li><i>🛡️</i><b>Darkon:</b> o general do Sem-Rosto fugiu, mas os três selos são de vocês.</li>
    <li><i>❓</i><b>Revelação:</b> acima do “O” existe uma ameaça maior: o <b>Overlord</b>.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 8 — A Guerra das Galáxias.</li></ul>
    <button class="t-btn" id="tc8">🌌 Viajar para outra galáxia (Capítulo 8)</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc8').onclick = iniciaCap8; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap7 = () => { fechaCartao(); partir('umbra'); };
// ----- atualização (todo quadro) -----
const atualizaUmbra = dt => {
  if (MUNDO !== 'umbra') return; const E = ctrlEnt(), M = S.cap === 7 ? LISTA()[S.m] : null, dE = dtE;
  passoPouso(dt); lanterna.position.set(J.x, J.y + 2.2, J.z);
  if (portalM) { portalM.vort6.rotation.z += dt * .2; }
  const dano = (alvo, q, msg) => { if (alvo === J && escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); return; } if (alvo === J) J.energia = Math.max(0, J.energia - q); else K.vida = Math.max(1, K.vida - q); aviso(msg, 1.3); som('bum'); };
  inimU.forEach(c => { c.cd = Math.max(0, (c.cd || 0) - dt); });
  // Phantom: invisível, circula e ataca de surpresa
  if (phan && !phan.caindo) { const g = phan.g; phan.a += dE * .7; phan.vis = Math.max(0, phan.vis - dt); const um = g.userData;
    if (phan.estado === 'ronda') { const tx = E.x + Math.cos(phan.a) * 8, tz = E.z + Math.sin(phan.a) * 8; g.position.x = lerp(g.position.x, tx, dE * 1.5); g.position.z = lerp(g.position.z, tz, dE * 1.5); phan.ataque -= dE; if (phan.ataque < 0) { phan.estado = 'ataque'; phan.t = 0; } }
    else if (phan.estado === 'ataque') { phan.vis = Math.max(phan.vis, 1.6); const dx = E.x - g.position.x, dz = E.z - g.position.z, d = Math.hypot(dx, dz) || 1; g.position.x += dx / d * 14 * dE; g.position.z += dz / d * 14 * dE; if (d < 1.4) { dano(E, 20, 'O Phantom atacou das sombras!'); phan.estado = 'some'; phan.t = 0; } phan.t += dE; if (phan.t > 2) { phan.estado = 'some'; phan.t = 0; } }
    else { phan.t += dE; if (phan.t > .6) { phan.estado = 'ronda'; phan.ataque = 3 + rnd() * 2; phan.a = rnd() * 6.28; } }
    g.position.y = hUmbra(g.position.x, g.position.z) + .2 + Math.sin(tempo * 2) * .1; g.rotation.y = Math.atan2(E.x - g.position.x, E.z - g.position.z);
    const op = phan.vis > 0 ? .85 : .05 + Math.abs(Math.sin(tempo * 7)) * .05; um.m.opacity = op; um.olhos.forEach(o => o.material.opacity = phan.vis > 0 ? 1 : .35); }
  if (phan && !phan.caindo && scanT > 6.9 && Math.hypot(phan.g.position.x - J.x, phan.g.position.z - J.z) < 30) { phan.vis = 6; aviso('📡 O Scanner revelou o <b>Phantom</b>! Ataque agora!', 3); }
  // campo das tempestades: raios com aviso no chão
  if (Math.hypot(E.x - CAMPO.x, E.z - CAMPO.z) < CAMPO.r + 2 && !J.bloq) { raiosU.t = (raiosU.t || 0) - dE; if (raiosU.t < 0) { raiosU.t = .9; const x = E.x + (rnd() - .5) * 8, z = E.z + (rnd() - .5) * 8, y = hUmbra(x, z); const anel = new T3.Mesh(new T3.RingGeometry(1.6, 2.1, 32), new T3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .8, side: T3.DoubleSide, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.position.set(x, y + .06, z); scene.add(anel); raiosU.push({ x, z, y, anel, t: 1.1 }); } }
  for (let i = raiosU.length - 1; i >= 0; i--) { const r = raiosU[i]; r.t -= dE; r.anel.material.opacity = .4 + Math.abs(Math.sin(tempo * 14)) * .5;
    if (r.t <= 0 && !r.caiu) { r.caiu = true; scene.remove(r.anel); const raio = new T3.Mesh(new T3.CylinderGeometry(.25, .5, 40, 8, 1, true), new T3.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false })); raio.position.set(r.x, r.y + 20, r.z); scene.add(raio); r.raio = raio; explosao(new T3.Vector3(r.x, r.y + .5, r.z), 0xe8f4ff, 18); som('bum');
      [J, K].forEach(a => { if ((a === J || k7Mundo.g.visible) && Math.hypot(a.x - r.x, a.z - r.z) < 2.1) dano(a, 22, '⚡ Atingido por um raio!'); }); }
    if (r.caiu) { r.t -= dt; r.raio.material.opacity = Math.max(0, .9 + r.t * 4); if (r.t < -.25) { scene.remove(r.raio); raiosU.splice(i, 1); } } }
  // Vortex: mira, investida em linha reta e fica tonto
  if (vort && !vort.caindo) { const g = vort.g, y0 = hUmbra(g.position.x, g.position.z); vort.t += dE;
    if (vort.estado === 'mira') { vort.dir.set(E.x - g.position.x, 0, E.z - g.position.z).normalize(); g.rotation.y = Math.atan2(vort.dir.x, vort.dir.z); const L = 16; vort.linha.visible = true; vort.linha.scale.set(1, L, 1); vort.linha.position.set(g.position.x + vort.dir.x * L / 2, y0 + .08, g.position.z + vort.dir.z * L / 2); vort.linha.rotation.z = Math.atan2(vort.dir.x, vort.dir.z) + Math.PI; vort.linha.material.opacity = .25 + Math.abs(Math.sin(tempo * 12)) * .4; if (vort.t > 1.3) { vort.estado = 'corre'; vort.t = 0; vort.linha.visible = false; som('tiro'); } }
    else if (vort.estado === 'corre') { g.position.x += vort.dir.x * 22 * dE; g.position.z += vort.dir.z * 22 * dE; if (rnd() < .8) faisca(g.position.x, y0 + .4, g.position.z, 0xff7a1a, .5);
      [J, K].forEach(a => { if ((a === J || k7Mundo.g.visible) && Math.hypot(a.x - g.position.x, a.z - g.position.z) < 1.7 && !vort.bateu) { vort.bateu = true; dano(a, 25, 'O Vortex acertou em cheio!'); a.x += vort.dir.x * 3; a.z += vort.dir.z * 3; } });
      const pil = COVIL.pil.find(p => Math.hypot(p.x - g.position.x, p.z - g.position.z) < 2.2), fora = Math.hypot(g.position.x - COVIL.x, g.position.z - COVIL.z) > COVIL.r - 1;
      if (pil || fora || vort.t > 1.3) { if (fora) { const d = Math.hypot(g.position.x - COVIL.x, g.position.z - COVIL.z); g.position.x = COVIL.x + (g.position.x - COVIL.x) / d * (COVIL.r - 1.2); g.position.z = COVIL.z + (g.position.z - COVIL.z) / d * (COVIL.r - 1.2); }
        vort.estado = 'tonto'; vort.t = pil ? -2.5 : 0; vort.bateu = false; if (pil) { explosao(new T3.Vector3(pil.x, y0 + 2, pil.z), 0x9b6cff, 40); aviso('O Vortex bateu no cristal e ficou <b>tonto</b>! Ataque!', 2.5); } else aviso('O Vortex ficou tonto! Ataque!', 1.6); } }
    else if (vort.estado === 'tonto') { g.rotation.y += dE * 4; if (rnd() < .3) faisca(g.position.x, y0 + 2.2, g.position.z, 0xffe066, .5); if (vort.t > 2.5) { vort.estado = 'mira'; vort.t = 0; } }
    g.position.y = y0; g.userData.pernas.forEach((p, i) => p.rotation.x = vort.estado === 'corre' ? Math.sin(tempo * 30 + i * 1.6) * .8 : Math.sin(tempo * 3 + i) * .1); g.userData.nucleo.emissiveIntensity = vort.estado === 'tonto' ? 4 : 2.4; }
  // Darkon, geradores e drones protegidos
  if (dark && !dark.caindo) { const g = dark.g; g.rotation.y = Math.atan2(E.x - g.position.x, E.z - g.position.z); g.userData.capa.rotation.x = .08 + Math.sin(tempo * 2) * .05; dark.esc.material.opacity = .14 + Math.sin(tempo * 3) * .05;
    const dE2 = Math.hypot(E.x - g.position.x, E.z - g.position.z); if (dE2 < 30 && !J.bloq) { dark.tiroT -= dE; if (dark.tiroT < 0) { dark.tiroT = 2.6; const o = new T3.Mesh(new T3.SphereGeometry(.28, 10, 8), new T3.MeshBasicMaterial({ color: 0xff2020 })); o.position.copy(g.position).setY(g.position.y + 2.6); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(9), vida: 4 }); } }
    if (!dark.anunciou && dE2 < 26) { dark.anunciou = true; titulo('DARKON', 'General do Sem-Rosto', 2.6); dialogo([['Darkon', 'Então são estes os heróis que derrubaram os meus coletores na Terra.'], ['Darkon', 'Os meus geradores protegem a minha guarda. Tentem quebrar a minha defesa, crianças.']]); } }
  inimU.forEach(c => { if (c.tipoIni === 'pilone' && !c.caindo) { c.nuc.rotation.y += dt * 2; } if (c.tipoIni === 'dronD' && !c.caindo) { c.fase += dE * .6; c.g.position.set(ANF.x + Math.cos(c.fase) * 6, hUmbra(ANF.x, ANF.z) + 4.5 + Math.sin(c.fase * 3) * .4, ANF.z + Math.sin(c.fase) * 6); c.g.userData.rot.forEach(r => r.rotation.y += dE * 30);
      if (Math.hypot(E.x - c.g.position.x, E.z - c.g.position.z) < 24 && !J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = 3.4; const o = new T3.Mesh(new T3.SphereGeometry(.2, 10, 8), new T3.MeshBasicMaterial({ color: 0xff3b3b })); o.position.copy(c.g.position); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } } });
  inimU = inimU.filter(c => !c.caindo || c === phan || c === vort || c === dark);
};

// ================= CAPÍTULO 8 — A GUERRA DAS GALÁXIAS (Aurélia) =================
// Galáxia distante. Duas civilizações disputam o Poço de Eternum: o Império Solariano (monarquia militar, armaduras douradas)
// e a Confederação Verdan (comunidades livres, biotecnologia). A escolha de aliança muda tarefas, recompensas e o futuro.
// Primeira aparição do TITAN, o executor do Overlord.
const PA = { x: 0, z: 66 }, CAMPA = { x: 6, z: 50 }, FORTE = { x: 72, z: 0 }, BOSQUE = { x: -72, z: 0 }, POCO = { x: 0, z: -40, r: 16 };
const AUREON = { x: FORTE.x - 14, z: FORTE.z + 2 }, LYRA = { x: BOSQUE.x + 14, z: BOSQUE.z + 2 };
const hA0 = (x, z) => 2.2 * Math.sin(x * .022) * Math.cos(z * .02) + 1.2 * Math.sin((x + z) * .05) + (x > 30 ? Math.max(0, Math.sin(x * .08) * Math.cos(z * .07)) * 3 * clamp((x - 30) / 20, 0, 1) : 0);
const PLANOSA = [[PA, 11], [CAMPA, 9], [FORTE, 22], [BOSQUE, 20], [POCO, POCO.r + 4]].map(([c, r]) => [c.x, c.z, r, hA0(c.x, c.z) * .3]);
const hAurelia = (x, z) => { let h = hA0(x, z); for (const [cx, cz, r, a] of PLANOSA) { const d = Math.hypot(x - cx, z - cz); if (d < r + 10) h = lerp(a, h, ease(clamp((d - r) / 10, 0, 1))); } const dp = Math.hypot(x - POCO.x, z - POCO.z); if (dp < POCO.r - 4) h -= 1.5 * (1 - dp / (POCO.r - 4)); const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35; return h; };
const C8 = () => S.c8 || (S.c8 = novoC8());
const novoC8 = () => ({ pousou: false, campo: false, aureon: false, lyra: false, alianca: null, tarefa: [], titan: false, feito: false });
const MISSOES8 = [
  { id: 'tregua', nome: 'O acampamento da trégua', passos: [{ txt: 'Vá ao <b>acampamento da trégua</b>, perto do pouso. Duas civilizações estão em guerra aqui', alvo: [CAMPA.x, CAMPA.z], raio: 3.5, usar: true, rotulo: 'Falar com os emissários' }] },
  { id: 'emissarios', nome: 'Dois povos, dois lados', passos: [
    { txt: 'Visite o <b>Império Solariano</b> (leste, o forte dourado) e fale com o Comandante <b>Aureon</b>', alvo: [AUREON.x, AUREON.z], raio: 3, usar: true, rotulo: 'Falar com o Comandante Aureon' },
    { txt: 'Visite a <b>Confederação Verdan</b> (oeste, o bosque azul) e fale com a Anciã <b>Lyra</b>', alvo: [LYRA.x, LYRA.z], raio: 3, usar: true, rotulo: 'Falar com a Anciã Lyra' }] },
  { id: 'escolha', nome: 'A escolha', passos: [{ txt: 'Volte ao <b>acampamento da trégua</b> e decida o que fazer', alvo: [CAMPA.x, CAMPA.z], raio: 3.5, usar: true, rotulo: 'Tomar a decisão' }] },
  { id: 'tarefa', nome: 'Cumprir a palavra', passos: [{ txt: '', alvo: null }] },
  { id: 'titan', nome: 'Titan', passos: [{ txt: 'O <b>Titan</b> tomou o Poço de Eternum! <b>Pule</b> as ondas de choque e ataque quando ele ajoelhar cansado', alvo: [POCO.x, POCO.z] }] },
];
let titan = null, ondasT = [], npcsA = [];
const titanMalha = () => { const g = new T3.Group(), pedra = mat(0x4a4038, { roughness: .9, flatShading: true }), placa = mat(0x2a2a30, { metalness: .6, roughness: .35 }), lava = brilho(0xff6a1a, 2.2);
  malha(new T3.BoxGeometry(1.8, 1.8, 1.2), pedra, 0, 3.2, 0, g); malha(new T3.BoxGeometry(1.5, .9, 1), placa, 0, 2.2, 0, g); const nuc = malha(new T3.SphereGeometry(.38, 14, 10), lava, 0, 3.3, .58, g);
  const cab = new T3.Group(); cab.position.y = 4.4; g.add(cab); malha(new T3.BoxGeometry(.8, .7, .8), pedra, 0, 0, 0, cab); malha(new T3.BoxGeometry(.55, .09, .05), lava, 0, .05, .41, cab);
  const bracos = [-1, 1].map(s => { const b = new T3.Group(); b.position.set(s * 1.2, 3.9, 0); g.add(b); malha(new T3.SphereGeometry(.55, 10, 8), placa, 0, 0, 0, b); malha(new T3.BoxGeometry(.6, 1.7, .6), pedra, 0, -1, 0, b); malha(new T3.BoxGeometry(.85, .75, .85), placa, 0, -2.1, 0, b); return b; });
  const pernas = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * .55, 1.8, 0); g.add(p); malha(new T3.BoxGeometry(.7, 1.8, .7), pedra, 0, -.9, 0, p); return p; });
  for (let i = 0; i < 6; i++) malha(new T3.BoxGeometry(.06, .6 + Math.random() * .6, .02), lava, (Math.random() - .5) * 1.4, 2.6 + Math.random() * 1.2, .61, g);
  g.scale.setScalar(1.05); g.userData = { nuc, bracos, pernas, cab }; return g; };
const montarAurelia = () => {
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = hAurelia(x, z); pos.setY(i, h);
    const n = .5 + .5 * Math.sin(x * .19 + z * .13) * Math.sin(z * .17 - x * .06), t = clamp((x + 30) / 60, 0, 1);
    c.setRGB(lerp(.12, .62, t) + n * .05, lerp(.32, .48, t) + n * .05, lerp(.34, .26, t) + n * .04);
    const dp = Math.hypot(x - POCO.x, z - POCO.z); if (dp < POCO.r) c.lerp(new T3.Color(.35, .25, .5), clamp(1 - dp / POCO.r, 0, .8));
    cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); chao.receiveShadow = true; scene.add(chao);
  // céu: duas galáxias e uma frota distante
  [[-300, 220, -420, 90, 0xd9a0ff], [280, 160, -460, 60, 0x9fd4ff]].forEach(([x, y, z, r, k]) => { const gx = new T3.Mesh(new T3.CircleGeometry(r, 40), new T3.MeshBasicMaterial({ map: canv(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.25, 'rgba(255,220,255,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), color: k, transparent: true, fog: false, depthWrite: false, blending: T3.AdditiveBlending })); gx.position.set(x, y, z); gx.lookAt(0, 0, 0); gx.rotation.z = .5; scene.add(gx); });
  for (let i = 0; i < 9; i++) { const n2 = naveMalha(); Object.values(n2.userData.p).forEach(p => p.visible = true); n2.scale.setScalar(1.6); n2.position.set(-120 + i * 30, 70 + (i % 3) * 12, -220 - (i % 2) * 40); n2.rotation.y = Math.PI / 2; scene.add(n2); }
  // vegetação: leste dourado (pedras e arbustos secos), oeste azul (árvores bioluminescentes)
  R = 88; const pts = []; for (let i = 0; i < 2500 && pts.length < 260; i++) { const x = (rnd() - .5) * 300, z = (rnd() - .5) * 300; if ([PA, CAMPA, FORTE, BOSQUE].some(p => Math.hypot(x - p.x, z - p.z) < 18) || Math.hypot(x - POCO.x, z - POCO.z) < POCO.r + 8 || pts.some(p => Math.hypot(p.x - x, p.z - z) < 4.5)) continue; pts.push({ x, z, s: .7 + rnd() * .8 }); }
  const oeste = pts.filter(p => p.x < 0), leste = pts.filter(p => p.x >= 0);
  const tg = new T3.CylinderGeometry(.18, .32, 4, 7); tg.translate(0, 2, 0); const copaG = new T3.IcosahedronGeometry(1.8, 1);
  const tr = new T3.InstancedMesh(tg, mat(0x2a3a4a), oeste.length), cp = new T3.InstancedMesh(copaG, mat(0x2f9fb0, { emissive: 0x0f5060, emissiveIntensity: .5, flatShading: true }), oeste.length);
  const rk = new T3.InstancedMesh(new T3.DodecahedronGeometry(1.2, 0), mat(0xb08a5a, { flatShading: true }), leste.length);
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), v = new T3.Vector3(), e = new T3.Euler(), sc = new T3.Vector3();
  oeste.forEach((p, i) => { const y = hAurelia(p.x, p.z) - .1; m4.compose(v.set(p.x, y, p.z), q.identity(), sc.setScalar(p.s)); tr.setMatrixAt(i, m4); m4.compose(v.set(p.x, y + 4.6 * p.s, p.z), q.identity(), sc.set(p.s, p.s * 1.25, p.s)); cp.setMatrixAt(i, m4); colisores.push({ x: p.x, z: p.z, r: .4 * p.s }); });
  leste.forEach((p, i) => { e.set(rnd(), rnd() * 6, rnd()); q.setFromEuler(e); m4.compose(v.set(p.x, hAurelia(p.x, p.z) + .5 * p.s, p.z), q, sc.set(p.s * 1.4, p.s, p.s * 1.2)); rk.setMatrixAt(i, m4); colisores.push({ x: p.x, z: p.z, r: 1.2 * p.s }); });
  [tr, cp, rk].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
  // Forte Solariano (muralha dourada, torres e estandartes)
  const ouro = mat(0xd9b04a, { metalness: .6, roughness: .3 }), pedraC = mat(0xcbb48a, { roughness: .8 });
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI * 1.5), Math.cos(a - Math.PI * 1.5))) < .2) continue; const x = FORTE.x + Math.sin(a) * 18, z = FORTE.z + Math.cos(a) * 18, y = hAurelia(x, z); const w = malha(new T3.BoxGeometry(4, 5, 1.4), pedraC, x, y + 2.5, z); w.rotation.y = a + Math.PI / 2; scene.add(w); colisores.push({ x, z, r: 2.1 }); }
  [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + .4, x = FORTE.x + Math.sin(a) * 18, z = FORTE.z + Math.cos(a) * 18, y = hAurelia(x, z); scene.add(malha(new T3.CylinderGeometry(2, 2.3, 10, 12), pedraC, x, y + 5, z)); scene.add(malha(new T3.ConeGeometry(2.6, 3, 12), ouro, x, y + 11.5, z)); const b = malha(new T3.PlaneGeometry(1.4, 2.4), new T3.MeshStandardMaterial({ color: 0xd94a2a, side: T3.DoubleSide }), x, y + 8, z + 2.1); scene.add(b); });
  scene.add(malha(new T3.CylinderGeometry(3, 3.2, 14, 16), ouro, FORTE.x, hAurelia(FORTE.x, FORTE.z) + 7, FORTE.z)); colisores.push({ x: FORTE.x, z: FORTE.z, r: 3.4 });
  // Bosque Verdan (árvore-mãe gigante e casulos de luz)
  const by = hAurelia(BOSQUE.x, BOSQUE.z); scene.add(malha(new T3.CylinderGeometry(1.6, 3, 16, 12), mat(0x2a3a4a), BOSQUE.x, by + 8, BOSQUE.z)); scene.add(malha(new T3.IcosahedronGeometry(8, 1), mat(0x3fb8c8, { emissive: 0x1a6070, emissiveIntensity: .7, flatShading: true }), BOSQUE.x, by + 18, BOSQUE.z)); colisores.push({ x: BOSQUE.x, z: BOSQUE.z, r: 3.2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = BOSQUE.x + Math.cos(a) * 11, z = BOSQUE.z + Math.sin(a) * 11; scene.add(malha(new T3.SphereGeometry(.5, 12, 8), brilho(0x9cff6a, 1.6), x, hAurelia(x, z) + 1.2 + (i % 3) * .5, z)); }
  // Poço de Eternum (cratera com coluna de energia)
  const py = hAurelia(POCO.x, POCO.z); const col = new T3.Mesh(new T3.CylinderGeometry(2.2, 3, 60, 24, 1, true), new T3.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide })); col.position.set(POCO.x, py + 28, POCO.z); scene.add(col); objs.colunaA = col;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = POCO.x + Math.cos(a) * (POCO.r + 2), z = POCO.z + Math.sin(a) * (POCO.r + 2); const m = malha(new T3.OctahedronGeometry(.9, 0), mat(0xb48cff, { emissive: 0x5a2aa0, emissiveIntensity: .9, roughness: .15 }), x, hAurelia(x, z) + 1.5, z); m.scale.y = 2.2; scene.add(m); colisores.push({ x, z, r: .9 }); }
  // acampamento da trégua: tendas dos dois povos
  [[-1, 0xd94a2a], [1, 0x2f9fb0]].forEach(([s, k]) => { const x = CAMPA.x + s * 5, z = CAMPA.z - 2, y = hAurelia(x, z); scene.add(malha(new T3.ConeGeometry(2.4, 3, 6), mat(k, { roughness: .8 }), x, y + 1.5, z)); colisores.push({ x, z, r: 2.2 }); });
  scene.add(malha(new T3.CylinderGeometry(.06, .06, 4, 6), mat(0xffffff), CAMPA.x, hAurelia(CAMPA.x, CAMPA.z) + 2, CAMPA.z - 4)); scene.add(malha(new T3.PlaneGeometry(1.2, .8), new T3.MeshBasicMaterial({ color: 0xffffff, side: T3.DoubleSide }), CAMPA.x + .6, hAurelia(CAMPA.x, CAMPA.z) + 3.6, CAMPA.z - 4));
  // personagens
  npcsA = [];
  const np = (g, x, z, face) => { g.position.set(x, hAurelia(x, z) + .1, z); g.rotation.y = face; scene.add(g); colisores.push({ x, z, r: .6 }); npcsA.push({ g, x, z, f: rnd() * 6 }); return g; };
  objs.aureon = np(vectri(0xffc83c, 1.3, true), AUREON.x, AUREON.z, -Math.PI / 2); objs.lyra = np(tholi(0x7fd4a0, 0x2f7f5f, 1.05, true), LYRA.x, LYRA.z, Math.PI / 2);
  np(vectri(0xffc83c, 1), CAMPA.x - 3, CAMPA.z + 1, Math.PI); np(tholi(0x7fd4a0, 0x2f7f5f, .95), CAMPA.x + 3, CAMPA.z + 1, Math.PI);
  [[-6, 6], [6, 6], [0, -8]].forEach(([dx, dz]) => np(vectri(0xffc83c, 1), FORTE.x + dx, FORTE.z + dz, rnd() * 6)); [[6, -6], [-5, 7], [4, 8]].forEach(([dx, dz]) => np(tholi(0x7fd4a0, 0x3f8f6f, .95), BOSQUE.x + dx, BOSQUE.z + dz, rnd() * 6));
  // nave
  const pad = new T3.Group(); pad.position.set(PA.x, hAurelia(PA.x, PA.z), PA.z); scene.add(pad); malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad); malha(new T3.TorusGeometry(4.6, .05, 6, 48), brilho(0x62d8ff, .9), 0, .05, 0, pad).rotation.x = Math.PI / 2;
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PA.x, hAurelia(PA.x, PA.z), PA.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PA.x, z: PA.z, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PA.x + 3.2, PA.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }];
};
// ----- inimigos do capítulo 8 -----
const criaTarefa = () => { const c8 = C8(), al = c8.alianca;
  const nD = al === 'sol' ? 4 : al === 'tregua' ? 2 : 0, nC = al === 'verdan' ? 4 : al === 'tregua' ? 2 : 0;
  for (let i = 0; i < nD; i++) { if (c8.tarefa.includes('d' + i)) continue; const g = droneMalha(.95, 0x3a1f24); g.position.set(FORTE.x - 20, hAurelia(FORTE.x - 20, FORTE.z) + 5, FORTE.z); scene.add(g); linearizar(g); inimU.push({ g, tipoIni: 'dronT', id: 'd' + i, caindo: false, hp: 1, fase: i * 1.57, tiroT: 2 + i, hy: 0, hr: 1.3, cd: 0 }); }
  for (let i = 0; i < nC; i++) { if (c8.tarefa.includes('c' + i)) continue; const a = i / 4 * Math.PI * 2 + .3, x = BOSQUE.x + Math.cos(a) * 8, z = BOSQUE.z + Math.sin(a) * 8; const g = new T3.Group(); const m = malha(new T3.SphereGeometry(.9, 14, 10), mat(0x3a1040, { emissive: 0x8a1aa0, emissiveIntensity: .9, roughness: .4 }), 0, 1, 0, g); m.scale.y = 1.3;
    for (let k = 0; k < 5; k++) { const sp = malha(new T3.ConeGeometry(.12, .8, 5), mat(0x2a0a30), Math.cos(k * 1.26) * .8, .5, Math.sin(k * 1.26) * .8, g); sp.rotation.z = Math.cos(k * 1.26) * .8; sp.rotation.x = -Math.sin(k * 1.26) * .8; }
    g.position.set(x, hAurelia(x, z), z); scene.add(g); linearizar(g); colisores.push({ x, z, r: 1 }); inimU.push({ g, m, tipoIni: 'casulo', id: 'c' + i, caindo: false, hp: 1, hy: 1, hr: 1.4, cd: 0 }); } };
const criaTitan = () => { const g = titanMalha(), y = hAurelia(POCO.x, POCO.z); g.position.set(POCO.x, y, POCO.z); scene.add(g); linearizar(g); titan = { g, tipoIni: 'titan', caindo: false, hp: 5, estado: 'anda', t: 0, pisadas: 0, hy: 3.3, hr: 2.2, cd: 0 }; inimU.push(titan); };
const textoTarefa = () => { const al = C8().alianca; return al === 'sol' ? 'Defenda o <b>Forte Solariano</b> dos drones de saque do Titan' : al === 'verdan' ? 'Destrua os <b>casulos corrompidos</b> que envenenam o Bosque Verdan' : 'Pela trégua: derrube <b>2 drones</b> no forte e destrua <b>2 casulos</b> no bosque'; };
const totalTarefa = () => { const al = C8().alianca; return al === 'tregua' ? 4 : 4; };
const golpe8 = c => {
  if (c.tipoIni === 'titan') { C8().titan = true; ondasT.forEach(o => scene.remove(o.m)); ondasT = []; dialogo([
    ['Titan', '…Força… inesperada. O Overlord… vai saber… disso.'], ['JohnJohn', 'Quem é o Overlord? Por que vocês querem o Poço?'],
    ['Titan', 'O Poço… é uma das veias do tempo. Quem tiver todas… escreve o futuro das galáxias.'], ['Titan', '(o Titan se desfaz em areia e lava, e a coluna do Poço volta a ficar azul e calma)']], () => { scene.remove(c.g); concluiCap8(); }); return; }
  scene.remove(c.g); explosao(c.g.position.clone().setY(c.g.position.y + (c.hy || 1)), c.tipoIni === 'casulo' ? 0x9cff6a : 0xff7a3c, 30); C8().tarefa.push(c.id); salvar(true);
  const feitos = C8().tarefa.length; aviso(`${c.tipoIni === 'casulo' ? 'Casulo destruído' : 'Drone de saque derrubado'}! (${feitos}/${totalTarefa()})`, 1.8); atualizaObjetivo();
  if (feitos >= totalTarefa()) setTimeout(() => dialogo(fimTarefa(), avanca), 700);
};
const fimTarefa = () => { const al = C8().alianca;
  if (al === 'sol') return [['Aureon', 'O forte está salvo! O Império honra quem luta ao seu lado. A partir de hoje, vocês são Cavaleiros de Sol.'], ['Aureon', 'Mas o saque veio do Poço. O Titan, o executor do Overlord, ocupou o centro do vale.']];
  if (al === 'verdan') return [['Lyra', 'O bosque respira de novo. A Confederação não esquece quem cura a terra.'], ['Lyra', 'A corrupção veio do Poço. O Titan, o executor do Overlord, está lá agora.']];
  return [['Aureon', 'Os Verdan… lutaram pelo meu forte.'], ['Lyra', 'E os Solarianos protegeram o nosso bosque. Talvez a trégua seja possível, afinal.'], ['JohnJohn', 'O inimigo de vocês não é um ao outro. É quem está no Poço: o Titan.']]; };
const usarPasso8 = M => { const c8 = C8();
  if (M.id === 'tregua') { c8.campo = true; return dialogo([
    ['Emissário Solariano', 'Forasteiros! Esta é uma zona de trégua. Nada de armas apontadas.'], ['Emissária Verdan', 'Há gerações o Império Solariano e a Confederação Verdan brigam pelo Poço de Eternum, no centro do vale.'],
    ['Emissário Solariano', 'O Império é governado pela Rainha-Sol e defendido por legiões. Ordem, disciplina, escudos dourados.'], ['Emissária Verdan', 'A Confederação não tem reis: cada bosque decide em conselho. Nossa tecnologia cresce, não é fabricada.'],
    ['JohnJohn', 'E a gente veio atrás das peças da Ampulheta… que parecem estar justamente nesse Poço.'], ['Emissário Solariano', 'Então falem com o Comandante Aureon, no forte a leste. E com a Anciã Lyra, no bosque a oeste. Depois decidam de que lado estão.']], avanca); }
  if (M.id === 'emissarios' && S.passo === 0) { c8.aureon = true; return dialogo([['Aureon', 'Humanos da Terra! A Rainha-Sol ouviu falar de vocês e do “Sem-Rosto” que vocês enfrentaram.'], ['Aureon', 'O Poço gera energia para todo o Império. Sem ele, nossas cidades apagam. Os Verdan querem fechá-lo.'], ['Aureon', 'Ajudem o Império e eu dou a vocês a tecnologia do <b>Pulso Solar</b>.']], avanca); }
  if (M.id === 'emissarios' && S.passo === 1) { c8.lyra = true; return dialogo([['Lyra', 'Pequeno guerreiro… e um macaco com as luvas dos Construtores. As árvores me contaram que vocês viriam.'], ['Lyra', 'O Império tira energia demais do Poço. O vale está secando, e a corrupção se espalha pelo bosque.'], ['Lyra', 'Ajudem a Confederação e eu ensino a vocês a <b>Cura Verde</b>.']], avanca); }
  if (M.id === 'escolha') { cartao(`<div class="cap">ESCOLHA · ISSO MUDA O FUTURO</div><h2>De que lado vocês estão?</h2><p style="color:#bbb">Cada escolha muda a missão, a recompensa e como os povos vão tratar vocês nos próximos capítulos.</p>
      <button class="t-btn g" data-al="sol" style="text-align:left">⚔️ <b>Aliar-se ao Império Solariano</b><br><small>Defender o forte. Recompensa: Pulso Solar (tiro mais forte). Os Verdan ficam desconfiados.</small></button>
      <button class="t-btn g" data-al="verdan" style="text-align:left">🌿 <b>Aliar-se à Confederação Verdan</b><br><small>Curar o bosque. Recompensa: Cura Verde (recupera energia). O Império fica desconfiado.</small></button>
      <button class="t-btn g" data-al="tregua" style="text-align:left">🤝 <b>Propor uma trégua e ajudar os dois</b><br><small>Mais difícil: tarefas nos dois lados. Recompensa: os dois povos viram aliados, mas sem poder novo agora.</small></button>`);
    ui.tCardC.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { c8.alianca = b.dataset.al; fechaCartao(); salvar(true); som('ok');
      dialogo(c8.alianca === 'sol' ? [['Aureon', 'Sabia que vocês eram gente de honra! Os drones do Titan estão saqueando o forte. Derrubem-nos!']] : c8.alianca === 'verdan' ? [['Lyra', 'Obrigada. Casulos corrompidos estão envenenando o bosque. Destruam-nos, mas não as árvores.']] : [['JohnJohn', 'Nenhum lado. Os dois. Se a gente ajudar cada povo, talvez eles parem de brigar.'], ['Aureon', '…Uma criança propondo paz. Vamos ver se cumpre.'], ['Lyra', 'Que assim seja.']], () => { avanca(); }); }); return; }
};
const concluiCap8 = () => { const c8 = C8(); c8.feito = true; const al = c8.alianca;
  if (al === 'sol' && !S.poderes.includes('pulsoSolar')) S.poderes.push('pulsoSolar'); if (al === 'verdan' && !S.poderes.includes('cura')) S.poderes.push('cura'); salvar(true); som('ok');
  const txt = al === 'sol' ? 'Aliados do <b>Império Solariano</b>. Ganhou o <b>Pulso Solar</b> (Pulso mais forte). A Confederação Verdan está desconfiada.' : al === 'verdan' ? 'Aliados da <b>Confederação Verdan</b>. Ganhou a <b>Cura Verde</b> (tecla V recupera energia). O Império está desconfiado.' : 'A <b>trégua</b> funcionou: Solarianos e Verdan agora são aliados de vocês e um do outro.';
  cartao(`<div class="cap">CAPÍTULO 8 CONCLUÍDO · CHECKPOINT SALVO</div><h2>A Guerra das Galáxias</h2><ul>
    <li><i>🌌</i><b>Descoberto:</b> o Poço de Eternum é uma das “veias do tempo”. Quem controla todas escreve o futuro.</li>
    <li><i>🤝</i><b>Sua escolha:</b> ${txt}</li>
    <li><i>🪨</i><b>Titan:</b> o executor do Overlord foi derrotado… por enquanto.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 9 — A Origem da Energia Eternum.</li></ul>
    <button class="t-btn" id="tc9">⏳ Viajar para o Santuário de Cronos (Capítulo 9)</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc9').onclick = iniciaCap9; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap8 = () => { fechaCartao(); partir('aurelia'); };
let curaCd = 0;
const curaVerde = () => { if (!S.poderes.includes('cura')) return; if (curaCd > 0) { aviso(`Cura Verde recarregando… ${Math.ceil(curaCd)}s`, 1.2); return; } curaCd = 30; J.energia = 100; K.vida = 100; if (DIFICIL()) { VID.j = Math.min(100, VID.j + 50); VID.k = Math.min(100, VID.k + 50); } explosao(new T3.Vector3(J.x, J.y + 1, J.z), 0x9cff6a, 30); som('ok'); aviso('🌿 Cura Verde: energia e vida recuperadas!', 2); };
// ----- atualização -----
const atualizaAurelia = dt => {
  if (curaCd > 0) curaCd -= dt;
  if (MUNDO !== 'aurelia') return; const E = ctrlEnt(), dE = dtE; passoPouso(dt);
  if (objs.colunaA) { objs.colunaA.rotation.y += dt * .3; objs.colunaA.material.opacity = (C8().titan ? .25 : .35 + Math.sin(tempo * 3) * .1); objs.colunaA.material.color.set(C8().titan ? 0x7ff0ff : 0xb48cff); }
  npcsA.forEach(n => { n.f += dt; if (Math.hypot(J.x - n.x, J.z - n.z) < 8) n.g.rotation.y = lerp(n.g.rotation.y, Math.atan2(J.x - n.x, J.z - n.z), dt * 3); });
  const dano = (a, q, msg) => { if (a === J && escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); return; } if (a === J) J.energia = Math.max(0, J.energia - q); else K.vida = Math.max(1, K.vida - q); aviso(msg, 1.3); som('bum'); };
  inimU.forEach(c => { c.cd = Math.max(0, (c.cd || 0) - dt);
    if (c.tipoIni === 'dronT' && !c.caindo) { c.fase += dE * .55; c.g.position.set(FORTE.x - 24 + Math.cos(c.fase) * 7, hAurelia(FORTE.x - 24, FORTE.z) + 5 + Math.sin(c.fase * 3) * .4, FORTE.z + Math.sin(c.fase) * 7); c.g.userData.rot.forEach(r => r.rotation.y += dE * 30);
      if (Math.hypot(E.x - c.g.position.x, E.z - c.g.position.z) < 24 && !J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = 3.2; const o = new T3.Mesh(new T3.SphereGeometry(.2, 10, 8), new T3.MeshBasicMaterial({ color: 0xff7a3c })); o.position.copy(c.g.position); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } }
    if (c.tipoIni === 'casulo' && !c.caindo) { c.m.scale.set(1 + Math.sin(tempo * 3) * .06, 1.3 + Math.sin(tempo * 3) * .08, 1 + Math.sin(tempo * 3) * .06); } });
  // Titan: anda, pisa (onda de choque) e ajoelha cansado
  if (titan && !titan.caindo) { const g = titan.g, u = g.userData, y0 = hAurelia(g.position.x, g.position.z); titan.t += dE; g.rotation.y = lerp(g.rotation.y, Math.atan2(E.x - g.position.x, E.z - g.position.z), dE * 2);
    if (!titan.anunciou && Math.hypot(E.x - g.position.x, E.z - g.position.z) < 28) { titan.anunciou = true; titulo('TITAN', 'Executor do Overlord', 2.6); dialogo([['Titan', 'PEQUENOS… O Poço… é do Overlord.'], ['JohnJohn', 'Ele é gigante! K7, quando ele bater o pé no chão… PULA!']]); }
    if (titan.estado === 'anda') { const dx = E.x - g.position.x, dz = E.z - g.position.z, d = Math.hypot(dx, dz) || 1; if (d > 5) { g.position.x += dx / d * 2.2 * dE; g.position.z += dz / d * 2.2 * dE; } u.pernas.forEach((p, i) => p.rotation.x = Math.sin(tempo * 4 + i * Math.PI) * .35); if (titan.t > 2.6) { titan.estado = 'pisa'; titan.t = 0; } }
    else if (titan.estado === 'pisa') { const k = titan.t / .9; u.pernas[0].rotation.x = -Math.min(1, k) * .9; u.bracos.forEach(b => b.rotation.x = -Math.min(1, k) * 1.2);
      if (titan.t > .9) { u.pernas[0].rotation.x = 0; u.bracos.forEach(b => b.rotation.x = 0); som('bum'); explosao(new T3.Vector3(g.position.x, y0 + .3, g.position.z), 0xff6a1a, 30); const m = new T3.Mesh(new T3.RingGeometry(.9, 1.6, 48), new T3.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: .85, side: T3.DoubleSide, depthWrite: false, blending: T3.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(g.position.x, y0 + .12, g.position.z); scene.add(m); ondasT.push({ m, r: 1.2, x: g.position.x, z: g.position.z, atingiu: new Set() });
        titan.pisadas++; titan.t = 0; titan.estado = titan.pisadas % 3 === 0 ? 'cansado' : 'anda'; if (titan.estado === 'cansado') aviso('O Titan ajoelhou, cansado! <b>Ataque o núcleo</b>!', 2.5); } }
    else if (titan.estado === 'cansado') { g.position.y = y0 - .6; u.nuc.emissiveIntensity = 4 + Math.sin(tempo * 10) * 1.5; if (titan.t > 3.8) { titan.estado = 'anda'; titan.t = 0; g.position.y = y0; u.nuc.emissiveIntensity = 2.2; } }
    if (titan.estado !== 'cansado') g.position.y = y0; }
  ondasT = ondasT.filter(o => { o.r += 9 * dE; o.m.scale.setScalar(o.r / 1.2); o.m.material.opacity = Math.max(0, .85 - o.r / 24);
    [J, K].forEach(a => { if ((a === J || k7Mundo.g.visible) && !o.atingiu.has(a)) { const d = Math.hypot(a.x - o.x, a.z - o.z); if (Math.abs(d - o.r) < .9 && a.y - hgt(a.x, a.z) < .45) { o.atingiu.add(a); dano(a, 20, 'A onda de choque derrubou vocês! Pule na hora certa.'); } } });
    if (o.r > 22) { scene.remove(o.m); return false; } return true; });
};

// ================= CAPÍTULO 9 — A ORIGEM DA ENERGIA ETERNUM (Santuário de Cronos) =================
// Ilhas flutuando fora do tempo. Revela a origem da energia (a Ampulheta Primordial), a Moeda do Tempo ganha papel central
// (gastar, preservar ou recuperar), pontes restauradas por moedas ou por ressonância, ecos temporais de Darkon e o poder Retrocesso.
const ILHAS = [{ x: 0, z: 70, r: 14, h: 0 }, { x: 0, z: 30, r: 12, h: 2 }, { x: -36, z: 2, r: 10, h: 5 }, { x: 36, z: -4, r: 10, h: 3 }, { x: 0, z: -42, r: 16, h: 6 }];
const PONTES = [{ a: 0, b: 1, sempre: true }, { a: 1, b: 2, id: 'p1' }, { a: 1, b: 3, id: 'p2' }, { a: 2, b: 4, sempre: true }, { a: 3, b: 4, sempre: true }, { a: 1, b: 4, id: 'p3' }];
const PC = { x: 0, z: 70 }, GUARD = { x: 0, z: -34 }, ORBES9 = [[-5, 30], [0, 25], [5, 30]], ENGR = [[-38, -1], [38, -7]];
const C9 = () => S.c9 || (S.c9 = novoC9());
const novoC9 = () => ({ pousou: false, mem: [0, 0, 0], p1: false, p2: false, p3: false, eng: [0, 0], gastas: 0, ecos: [0, 0, 0], escolha: null, feito: false });
const ponteOk = p => p.sempre || (S.c9 && S.c9[p.id]);
const pontaP = p => { const A = ILHAS[p.a], B = ILHAS[p.b], L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L; return [{ x: A.x + ux * (A.r - 1.2), z: A.z + uz * (A.r - 1.2), h: A.h }, { x: B.x - ux * (B.r - 1.2), z: B.z - uz * (B.r - 1.2), h: B.h }]; };
const hCronos = (x, z) => { let h = -60;
  for (const I of ILHAS) { const d = Math.hypot(x - I.x, z - I.z); if (d < I.r) h = Math.max(h, I.h + .25 * Math.sin(x * .3) * Math.cos(z * .25) * (1 - d / I.r)); }
  for (const p of PONTES) { if (!ponteOk(p)) continue; const [A, B] = pontaP(p), d = segD(x, z, [A.x, A.z], [B.x, B.z]); if (d < 1.6) { const vx = B.x - A.x, vz = B.z - A.z, t = clamp(((x - A.x) * vx + (z - A.z) * vz) / (vx * vx + vz * vz), 0, 1); h = Math.max(h, lerp(A.h, B.h, t) + .1); } }
  return h; };
const MISSOES9 = [
  { id: 'memorias', nome: 'As memórias do Santuário', passos: [0, 1, 2].map(i => ({ txt: `Toque as <b>esferas de memória</b> no Arquivo, na ilha à frente (${i}/3)`, alvo: ORBES9[i], raio: 2, usar: true, rotulo: 'Tocar a esfera de memória' })) },
  { id: 'pontes', nome: 'As pontes do tempo', passos: [
    { txt: 'A ponte para a ilha oeste está quebrada no tempo. Restaure-a', alvo: [-8, 26], raio: 3, usar: true, rotulo: 'Restaurar a ponte do oeste' },
    { txt: 'Pegue a <b>engrenagem do tempo</b> na ilha oeste', alvo: ENGR[0], raio: 2, usar: true, rotulo: 'Pegar a engrenagem' },
    { txt: 'Agora restaure a ponte para a ilha leste', alvo: [8, 26], raio: 3, usar: true, rotulo: 'Restaurar a ponte do leste' },
    { txt: 'Pegue a segunda <b>engrenagem do tempo</b> na ilha leste', alvo: ENGR[1], raio: 2, usar: true, rotulo: 'Pegar a engrenagem' }] },
  { id: 'ecos', nome: 'Ecos do passado', passos: [{ txt: 'A ponte do Núcleo se abriu… mas <b>ecos temporais de Darkon</b> guardam o caminho. Derrube os 3', alvo: null }] },
  { id: 'guardiao', nome: 'O Guardião do Tempo', passos: [{ txt: 'Fale com o <b>Guardião do Tempo</b>, no Núcleo', alvo: [GUARD.x, GUARD.z + 2.4], raio: 2.6, usar: true, rotulo: 'Falar com o Guardião do Tempo' }] },
];
let ecos9 = [], ponteM = {}, histJ = [], retroCd = 0, ultimoSeguro = null, engM = [], orbesM = [], guardM = null;
const montarCronos = () => {
  // céu dourado e azul, sem chão: só as ilhas
  const pedra = mat(0x5a5468, { flatShading: true, roughness: .85 }), grama = mat(0x6fb8a8, { roughness: .9 }), ouro = brilho(0xffc83c, 1.4);
  ILHAS.forEach((I, k) => { const g = new T3.Group(); g.position.set(I.x, I.h, I.z); scene.add(g);
    const topo = new T3.Mesh(new T3.CylinderGeometry(I.r, I.r * .96, .6, 40), grama); topo.position.y = -.3; topo.receiveShadow = true; g.add(topo);
    const base = new T3.Mesh(new T3.ConeGeometry(I.r * .98, I.r * 1.6, 12), pedra); base.rotation.x = Math.PI; base.position.y = -.6 - I.r * .8; base.castShadow = true; g.add(base);
    malha(new T3.TorusGeometry(I.r + .1, .08, 6, 60), ouro, 0, .02, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + k, rr = I.r * .7; const cr = malha(new T3.OctahedronGeometry(.4, 0), brilho(0x9fd4ff, 1.6), Math.cos(a) * rr, .7, Math.sin(a) * rr, g); cr.scale.y = 2; } });
  PONTES.forEach((p, i) => { const [A, B] = pontaP(p), len = Math.hypot(B.x - A.x, B.z - A.z), g = new T3.Group(); g.position.set((A.x + B.x) / 2, (A.h + B.h) / 2, (A.z + B.z) / 2); g.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); g.rotation.x = -Math.atan2(B.h - A.h, len); scene.add(g);
    const tabuas = []; for (let k = 0; k < len / 1.2; k++) { const t = malha(new T3.BoxGeometry(2.8, .2, 1), mat(0xc9a86a, { roughness: .8 }), 0, 0, -len / 2 + k * 1.2 + .6, g); tabuas.push({ t, base: t.position.clone(), rx: (rnd() - .5) * 2, ry: (rnd() - .5) * 3 - 2, rz: (rnd() - .5) * 2 }); }
    [-1, 1].forEach(s => malha(new T3.BoxGeometry(.08, .08, len), ouro, s * 1.4, .7, 0, g)); if (p.id) ponteM[p.id] = { g, tabuas, t: ponteOk(p) ? 1 : 0 }; });
  // Arquivo: esferas de memória
  orbesM = ORBES9.map(([x, z]) => { const y = hCronos(x, z); const o = malha(new T3.SphereGeometry(.55, 20, 14), new T3.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x62d8ff, emissiveIntensity: 1.4, transparent: true, opacity: .85, roughness: .05 }), x, y + 1.6, z); scene.add(o); scene.add(malha(new T3.CylinderGeometry(.4, .55, .9, 12), mat(0x8a8298), x, y + .45, z)); colisores.push({ x, z, r: .6 }); return o; });
  // engrenagens do tempo
  engM = ENGR.map(([x, z]) => { const g = malha(new T3.TorusGeometry(.5, .14, 8, 12), ouro, x, hCronos(x, z) + 1.2, z); scene.add(g); return g; });
  // Núcleo do Tempo (ampulheta gigante quebrada) e o Guardião
  const ny = ILHAS[4].h, nc = new T3.Group(); nc.position.set(0, ny, -50); scene.add(nc);
  const vidro = new T3.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: .25, roughness: .05, side: T3.DoubleSide });
  malha(new T3.ConeGeometry(3, 5, 24, 1, true), vidro, 0, 7.5, 0, nc).rotation.x = Math.PI; malha(new T3.ConeGeometry(3, 5, 24, 1, true), vidro, 0, 2.5, 0, nc);
  const areia = malha(new T3.CylinderGeometry(.12, .12, 10, 8), brilho(0xffc83c, 2.2), 0, 5, 0, nc); [0, 10].forEach(y => malha(new T3.CylinderGeometry(3.4, 3.4, .4, 24), mat(0x8a6a3a, { metalness: .5 }), 0, y, 0, nc)); colisores.push({ x: 0, z: -50, r: 3.6 }); objs.areia = areia;
  guardM = new T3.Group(); const gm = new T3.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe6a0, emissiveIntensity: 1.2, transparent: true, opacity: .8 }); malha(new T3.ConeGeometry(.7, 2.6, 16, 1, true), gm, 0, 1.3, 0, guardM); malha(new T3.SphereGeometry(.38, 16, 12), gm, 0, 2.9, 0, guardM); const halo = malha(new T3.TorusGeometry(.6, .04, 8, 32), brilho(0xffc83c, 2), 0, 3.5, 0, guardM); halo.rotation.x = Math.PI / 2;
  guardM.position.set(GUARD.x, hCronos(GUARD.x, GUARD.z), GUARD.z); scene.add(guardM); colisores.push({ x: GUARD.x, z: GUARD.z, r: .7 });
  // fragmentos de tempo flutuando no vazio
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = 30 + rnd() * 110, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -20 + rnd() * 50; if (ILHAS.some(I => Math.hypot(x - I.x, z - I.z) < I.r + 6)) continue; const k = malha(new T3.OctahedronGeometry(.6 + rnd() * 1.5, 0), mat(0x8a82b0, { flatShading: true, emissive: 0x30285a, emissiveIntensity: .5 }), x, y, z); k.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); scene.add(k); }
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PC.x - 6, 0, PC.z + 2); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: 0 }; colisores.push({ x: PC.x - 6, z: PC.z + 2, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PC.x - 3, PC.z + 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }];
};
const criaCronos = () => { const c9 = C9(); c9.mem.forEach((m, i) => { if (m) orbesM[i].material.emissiveIntensity = .3; }); c9.eng.forEach((e, i) => engM[i].visible = !e); ['p1', 'p2', 'p3'].forEach(id => { if (c9[id]) ponteM[id].t = 1; }); };
const restaura = id => { C9()[id] = true; ponteM[id].anim = true; som('trans'); salvar(true); };
const escolhaPonte = (id, depois) => {
  cartao(`<div class="cap">MOEDA DO TEMPO · ESCOLHA</div><h2>⏳ Restaurar a ponte</h2><p style="color:#bbb">As tábuas estão presas num instante quebrado do tempo. Você tem <b>${moedasDisp()} Moedas do Tempo</b>.</p>
    <button class="t-btn" id="tpM">⏳ Gastar 1 Moeda do Tempo (restaura na hora)</button><button class="t-btn g" id="tpR">🎵 Resolver a ressonância (grátis, mais difícil)</button><button class="t-btn g" id="tpX">Agora não</button>`);
  $('tpX').onclick = fechaCartao;
  $('tpM').onclick = () => { if (moedasDisp() < 1) { aviso('Você não tem Moedas do Tempo. Use a ressonância.', 2.5); return; } S.c4.gastas++; C9().gastas++; fechaCartao(); restaura(id); depois(); };
  $('tpR').onclick = () => ressonancia(() => { restaura(id); depois(); });
};
const ressonancia = ok => {
  const cores = ['#62d8ff', '#ffd23f', '#b48cff', '#7be36a'], seq = []; for (let i = 0; i < 4; i++) seq.push(Math.floor(Math.random() * 4)); window.__eternumSeq = seq; let pos = 0, mostrando = true;
  const desenha = (msg, aceso = -1) => { cartao(`<div class="cap">RESSONÂNCIA TEMPORAL</div><h2>🎵 Repita o eco dos cristais</h2><p style="color:#bbb">${msg}</p><div class="t-simon">${cores.map((c, i) => `<button data-c="${i}" style="background:${c};opacity:${i === aceso ? 1 : .45};transform:scale(${i === aceso ? 1.08 : 1})"></button>`).join('')}</div><button class="t-btn g" id="tpX">Sair</button>`);
    $('tpX').onclick = () => { mostrando = false; fechaCartao(); };
    ui.tCardC.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (mostrando) return; const c = +b.dataset.c; som('ping'); if (c !== seq[pos]) { som('bum'); mostra('❌ O eco desafinou. Ouça de novo…'); return; } pos++; if (pos >= seq.length) { fechaCartao(); ok(); return; } desenha(`Certo! ${pos}/${seq.length}`, c); }); };
  const mostra = txt => { mostrando = true; pos = 0; let i = 0; desenha(txt || 'Ouça os cristais…'); const passo = () => { if (!mostrando || !ui.tCard || ui.tCard.style.display !== 'grid') return; if (i >= seq.length) { mostrando = false; desenha('Sua vez! Repita na mesma ordem.'); return; } desenha('Ouça os cristais…', seq[i]); som('ping'); setTimeout(() => { desenha('Ouça os cristais…'); i++; setTimeout(passo, 260); }, 520); }; setTimeout(passo, 700); };
  mostra();
};
const usarPasso9 = M => { const c9 = C9();
  if (M.id === 'memorias') { const i = S.passo; c9.mem[i] = 1; orbesM[i].material.emissiveIntensity = .3; som('trans'); explosao(orbesM[i].position, 0x9fd4ff, 30);
    const L = [
      [['Memória', '(uma voz antiga) “No começo, havia uma estrela sozinha. Os Construtores ouviram o seu coração bater… e era o próprio Tempo.”'], ['Memória', '“Eles condensaram esse pulsar numa energia: a Energia Eternum.”']],
      [['Memória', '“Para guardar o Tempo, os Construtores criaram a Ampulheta Primordial. Mas ela era poderosa demais para ficar inteira.”'], ['Memória', '“Então a quebraram em pedaços e esconderam cada pedaço num mundo diferente.”'], ['JohnJohn', 'A pedra antiga da Terra… é um desses pedaços. O coração da Ampulheta!']],
      [['Memória', '“Onde a Energia Eternum é usada, o tempo sobra. As sobras viram Moedas do Tempo.”'], ['Memória', '“Cada moeda gasta é um pedaço de tempo que não volta. Cada moeda guardada mantém o universo inteiro.”'], ['JohnJohn', 'Então o Overlord quer juntar todos os pedaços… para reescrever o tempo de todo mundo.']]][i];
    return dialogo(L, avanca); }
  if (M.id === 'pontes') {
    if (S.passo === 0) return escolhaPonte('p1', avanca);
    if (S.passo === 2) return escolhaPonte('p2', avanca);
    const k = S.passo === 1 ? 0 : 1; c9.eng[k] = 1; engM[k].visible = false; som('pega'); acao(ctrlEnt(), 'pegar', .8); explosao(engM[k].position, 0xffc83c, 26); salvar(true);
    if (k === 1) return dialogo([['JohnJohn', 'As duas engrenagens! Olha: elas giram sozinhas na minha mão… apontando para o Núcleo.'], ['JohnJohn', 'A ponte do meio está se montando!']], () => { restaura('p3'); avanca(); });
    return dialogo([['JohnJohn', 'Uma engrenagem do tempo. Falta a outra, na ilha leste.']], avanca); }
  if (M.id === 'guardiao') return dialogo([
    ['Guardião', 'Filho da Terra. Filho das luvas. Eu guardo o Núcleo desde antes das estrelas terem nome.'], ['Guardião', 'O Núcleo está rachado. Toda Moeda do Tempo gasta no universo sai daqui.'],
    ['Guardião', `Vocês gastaram ${c9.gastas} ${c9.gastas === 1 ? 'moeda' : 'moedas'} neste santuário. Agora eu pergunto…`]], () => cartao(`<div class="cap">MOEDA DO TEMPO · A GRANDE ESCOLHA</div><h2>O que fazer com o tempo?</h2><p style="color:#bbb">Você tem <b>${moedasDisp()}</b> Moedas do Tempo. Esta escolha fica salva e muda o próximo capítulo.</p>
      <button class="t-btn g" data-e="preservar" style="text-align:left">🕊️ <b>Preservar:</b> devolver 2 moedas ao Núcleo para fechar a rachadura.<br><small>Vocês ficam com menos moedas, mas o Overlord perde força no Capítulo 10.</small></button>
      <button class="t-btn g" data-e="guardar" style="text-align:left">💰 <b>Guardar:</b> ficar com as moedas para usar na jornada.<br><small>Mais recursos agora, mas o Núcleo continua rachado e o Overlord fica mais forte.</small></button>
      <button class="t-btn g" data-e="recuperar" style="text-align:left">♻️ <b>Recuperar:</b> pedir ao Guardião as moedas gastas aqui de volta.<br><small>Ele devolve as que você gastou nas pontes, mas não ensina o segundo segredo do tempo.</small></button>`) || ui.tCardC.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
      const e = b.dataset.e; if (e === 'preservar' && moedasDisp() < 2) { aviso('Você precisa de 2 Moedas do Tempo para preservar.', 2.5); return; }
      c9.escolha = e; fechaCartao(); if (e === 'preservar') S.c4.gastas += 2; if (e === 'recuperar') S.c4.gastas = Math.max(0, S.c4.gastas - c9.gastas); salvar(true);
      dialogo(e === 'preservar' ? [['Guardião', 'Generoso. A rachadura fecha… e o Núcleo agradece.'], ['Guardião', 'Recebam os dois segredos do tempo: o <b>Retrocesso</b> e a visão das bordas do universo.']] : e === 'guardar' ? [['Guardião', 'Prudente… ou ambicioso. O tempo dirá qual.'], ['Guardião', 'Recebam o <b>Retrocesso</b>. As bordas do universo esperam por vocês.']] : [['Guardião', 'O que foi dado, eu devolvo. Mas o tempo lembra.'], ['Guardião', 'Recebam o <b>Retrocesso</b>, e só ele.']], () => { ganha('poder', 'retro', ' Tecla <b>B</b>: volta 4 segundos no tempo.'); setTimeout(concluiCap9, 3600); }); }));
};
const concluiCap9 = () => { const c9 = C9(); c9.feito = true; salvar(true); som('ok'); const e = c9.escolha;
  cartao(`<div class="cap">CAPÍTULO 9 CONCLUÍDO · CHECKPOINT SALVO</div><h2>A Origem da Energia Eternum</h2><ul>
    <li><i>⏳</i><b>Revelado:</b> a Energia Eternum é o pulsar do Tempo de uma estrela antiga. A Ampulheta Primordial foi quebrada e escondida em vários mundos — inclusive a Terra.</li>
    <li><i>🪙</i><b>Moeda do Tempo:</b> cada moeda gasta é tempo que não volta. Sua escolha: <b>${e === 'preservar' ? 'preservar o Núcleo' : e === 'guardar' ? 'guardar as moedas' : 'recuperar as moedas'}</b>.</li>
    <li><i>⏪</i><b>Novo poder:</b> Retrocesso (B) — volta 4 segundos no tempo.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 10 — Os Limites do Universo.</li></ul>
    <button class="t-btn" id="tc10">🚀 Viajar para os Limites do Universo (Capítulo 10)</button><button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc10').onclick = iniciaCap10; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap9 = () => { fechaCartao(); partir('cronos'); };
const criaEcos = () => { for (let i = 0; i < 3; i++) { if (C9().ecos[i]) continue; const g = darkonMalha(); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.material.emissive = new T3.Color(0x801010); o.material.emissiveIntensity = .8; } }); g.scale.setScalar(.85);
  const a = i / 3 * 6.28, x = Math.cos(a) * 8, z = -42 + Math.sin(a) * 8; g.position.set(x, hCronos(x, z), z); scene.add(g); inimU.push({ g, tipoIni: 'eco', id: i, caindo: false, hp: 2, fase: a, tiroT: 2 + i, hy: 1.8, hr: 1.6, cd: 0 }); } };
const golpe9 = c => { scene.remove(c.g); explosao(c.g.position.clone().setY(c.g.position.y + 1.6), 0xff3030, 40); C9().ecos[c.id] = 1; salvar(true); aviso(`Eco de Darkon desfeito! (${C9().ecos.filter(Boolean).length}/3)`, 1.8); atualizaObjetivo();
  if (C9().ecos.every(Boolean)) setTimeout(() => dialogo([['JohnJohn', 'Eram só ecos… cópias de Darkon presas no tempo.'], ['K7', '(o K7 aponta para uma figura de luz ao lado da ampulheta gigante)']], avanca), 700); };
// retrocesso: volta 4 segundos
const retrocesso = () => { if (!S.poderes.includes('retro') || J.bloq) return; if (retroCd > 0) { aviso(`Retrocesso recarregando… ${Math.ceil(retroCd)}s`, 1.2); return; } const p = histJ[0]; if (!p) return;
  for (let i = 0; i < 16; i++) faisca(J.x + (rnd() - .5), J.y + rnd() * 2, J.z + (rnd() - .5), 0xffc83c, .6); J.x = p.x; J.y = p.y; J.z = p.z; J.vy = 0; J.energia = Math.max(J.energia, p.e); retroCd = 10; histJ = []; som('trans'); titulo('', '⏪ RETROCESSO', 1); };
const atualizaCronos = dt => {
  if (retroCd > 0) retroCd -= dt; histJ.t = (histJ.t || 0) + dt; if (histJ.t > .1) { histJ.t = 0; histJ.push({ x: J.x, y: J.y, z: J.z, e: J.energia }); if (histJ.length > 40) histJ.shift(); }
  if (MUNDO !== 'cronos') return; const E = ctrlEnt(), dE = dtE; passoPouso(dt);
  objs.areia.material.emissiveIntensity = 1.8 + Math.sin(tempo * 4) * .5; guardM.rotation.y += dt * .3; guardM.position.y = hCronos(GUARD.x, GUARD.z) + Math.sin(tempo * 1.5) * .15;
  orbesM.forEach((o, i) => o.position.y = hCronos(ORBES9[i][0], ORBES9[i][1]) + 1.6 + Math.sin(tempo * 2 + i) * .12); engM.forEach(g => g.rotation.y += dt * 2);
  Object.values(ponteM).forEach(pm => { if (pm.anim && pm.t < 1) pm.t = Math.min(1, pm.t + dt / 1.6); const k = ease(pm.t); pm.tabuas.forEach(tb => { tb.t.position.set(tb.base.x + tb.rx * (1 - k) * 3, tb.base.y + tb.ry * (1 - k) * 3, tb.base.z + tb.rz * (1 - k) * 3); tb.t.rotation.set(tb.rx * (1 - k), tb.ry * (1 - k), tb.rz * (1 - k)); }); });
  // queda no vazio: volta para o último chão seguro
  [J, K].forEach(e => { if (e.chao && e.y > -1 && hCronos(e.x, e.z) > -10) { if (e === J) ultimoSeguro = { x: e.x, z: e.z }; } if (e.y < -14) { const s0 = ultimoSeguro || { x: PC.x, z: PC.z - 4 }; e.x = s0.x; e.z = s0.z; e.y = hCronos(s0.x, s0.z) + .5; e.vy = 0; if (e === J) { J.energia = Math.max(0, J.energia - 10); aviso('Você caiu no vazio do tempo… e voltou para o último chão firme.', 2.5); } } });
  inimU.forEach(c => { c.cd = Math.max(0, (c.cd || 0) - dt); if (c.tipoIni === 'eco' && !c.caindo) { c.fase += dE * .5; const x = Math.cos(c.fase) * 8, z = -42 + Math.sin(c.fase) * 8; c.g.position.set(x, hCronos(x, z) + Math.sin(tempo * 2 + c.id) * .2, z); c.g.rotation.y = Math.atan2(E.x - x, E.z - z);
    if (Math.hypot(E.x - x, E.z - z) < 22 && !J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = 3; const o = new T3.Mesh(new T3.SphereGeometry(.24, 10, 8), new T3.MeshBasicMaterial({ color: 0xff3030 })); o.position.copy(c.g.position).setY(c.g.position.y + 2.3); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } } });
};

// ================= CAPÍTULO 10 — OS LIMITES DO UNIVERSO (o Anel dos Primeiros) =================
// Viagem entre galáxias e nova escala: um anel gigantesco em volta de uma estrela que está morrendo, construído pelos Primeiros.
// Gravidade baixa, faróis antigos, o Devorador de Estrelas e o Overlord em pessoa (como projeção colossal).
const PL = { x: 0, z: 92 }, FAROIS = [{ x: -92, z: 12 }, { x: 92, z: 12 }, { x: 0, z: -92 }], DEVOR = { x: 0, z: -30, r: 14 };
const hLimite = (x, z) => { let h = .25 * Math.sin(x * .08) * Math.cos(z * .07); const gx = Math.abs(((x % 12) + 12) % 12 - 6), gz = Math.abs(((z % 12) + 12) % 12 - 6); if (gx > 5.85 || gz > 5.85) h -= .06; const db = Math.hypot(x, z); if (db > 150) h += (db - 150) * .35; return h; };
const C10 = () => S.c10 || (S.c10 = novoC10());
const novoC10 = () => ({ pousou: false, farois: [0, 0, 0], guardas: [], sifoes: [0, 0, 0, 0], overlord: false, feito: false });
const MISSOES10 = [
  { id: 'farois', nome: 'Os faróis dos Primeiros', passos: [{ txt: 'Acenda os <b>3 faróis dos Primeiros</b> no anel (oeste, leste e norte). A gravidade aqui é baixa: os pulos vão longe!', alvo: null }] },
  { id: 'devorador', nome: 'O Devorador de Estrelas', passos: [{ txt: 'O <b>Devorador de Estrelas</b> está sugando o sol! Destrua os <b>4 sifões</b> em volta dele, fugindo dos meteoros', alvo: [DEVOR.x, DEVOR.z] }] },
];
let estrelaM = null, overM = null, guardasL = [], meteoros = [];
const overlordMalha = () => { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: 0x2a1040, emissive: 0x6a1aa0, emissiveIntensity: .9, transparent: true, opacity: .55, side: T3.DoubleSide, depthWrite: false });
  malha(new T3.ConeGeometry(2.6, 7, 20, 1, true), m, 0, 3.5, 0, g); malha(new T3.BoxGeometry(3.4, 1.6, 1.6), m, 0, 6.6, 0, g); const cab = malha(new T3.SphereGeometry(.95, 18, 12), m, 0, 8.2, 0, g); cab.scale.y = 1.2;
  for (let i = 0; i < 7; i++) { const c = malha(new T3.ConeGeometry(.18, 1.4, 6), m, Math.cos(i * .9 - 2.7) * .8, 9.4, Math.sin(i * .9 - 2.7) * .25 - .2, g); c.rotation.z = -Math.cos(i * .9 - 2.7) * .4; }
  [-1, 1].forEach(s => malha(new T3.SphereGeometry(.16, 10, 8), brilho(0xff2fd0, 3), s * .32, 8.3, .82, g)); [-1, 1].forEach(s => { const b = malha(new T3.BoxGeometry(.7, 4, .7), m, s * 2.1, 5, 0, g); b.rotation.z = s * .3; });
  return g; };
const montarLimite = () => {
  const N = 200, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cor = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, hLimite(x, z)); const gx = Math.abs(((x % 12) + 12) % 12 - 6), gz = Math.abs(((z % 12) + 12) % 12 - 6), n = .5 + .5 * Math.sin(x * .3) * Math.cos(z * .27);
    c.setRGB(.30 + n * .04, .30 + n * .04, .34 + n * .05); if (gx > 5.7 || gz > 5.7) c.setRGB(.9, .55, .25); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cor, 3)); geo.computeVertexNormals();
  const chao = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5 })); chao.receiveShadow = true; scene.add(chao);
  // o anel subindo no horizonte e a estrela moribunda
  const anel = new T3.Mesh(new T3.TorusGeometry(900, 60, 8, 120), mat(0x5a5a66, { metalness: .6, roughness: .4, fog: false })); anel.rotation.x = Math.PI / 2 - .32; anel.position.set(0, -260, -380); scene.add(anel);
  estrelaM = new T3.Mesh(new T3.SphereGeometry(70, 32, 20), new T3.MeshBasicMaterial({ color: 0xff5a2a, fog: false })); estrelaM.position.set(0, 230, -480); scene.add(estrelaM);
  const coroa = new T3.Mesh(new T3.SphereGeometry(95, 32, 20), new T3.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: .12, blending: T3.AdditiveBlending, fog: false, depthWrite: false })); coroa.position.copy(estrelaM.position); scene.add(coroa); objs.coroa = coroa;
  // estátuas dos Primeiros
  const pedra = mat(0x6a6460, { roughness: .9, flatShading: true });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .2, r = 120, x = Math.sin(a) * r, z = Math.cos(a) * r; const g = new T3.Group(); g.position.set(x, hLimite(x, z), z); g.rotation.y = a + Math.PI; scene.add(g);
    malha(new T3.BoxGeometry(5, 14, 3), pedra, 0, 7, 0, g); malha(new T3.SphereGeometry(2.2, 12, 10), pedra, 0, 16, 0, g); [-1, 1].forEach(s => malha(new T3.BoxGeometry(1.6, 12, 1.6), pedra, s * 3.4, 7, 0, g)); malha(new T3.BoxGeometry(1.8, .3, .2), brilho(0x7ff0ff, 1.5), 0, 16.2, 2.1, g); colisores.push({ x, z, r: 3.5 }); }
  // faróis dos Primeiros
  objs.farois = FAROIS.map((F, i) => { const g = new T3.Group(); g.position.set(F.x, hLimite(F.x, F.z), F.z); scene.add(g); malha(new T3.CylinderGeometry(1.4, 2.2, 9, 8), pedra, 0, 4.5, 0, g);
    const luz = malha(new T3.OctahedronGeometry(1.2, 0), mat(0x404050, { emissive: 0x000000 }), 0, 10.5, 0, g); const raio = new T3.Mesh(new T3.CylinderGeometry(.5, .5, 200, 10, 1, true), new T3.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: .35, blending: T3.AdditiveBlending, depthWrite: false })); raio.position.y = 110; raio.visible = false; g.add(raio);
    colisores.push({ x: F.x, z: F.z, r: 2.2 }); return { g, luz, raio }; });
  // o Devorador de Estrelas
  const dv = new T3.Group(); dv.position.set(DEVOR.x, 0, DEVOR.z); scene.add(dv); malha(new T3.CylinderGeometry(4, 6, 10, 10), mat(0x1a1a22, { metalness: .8, roughness: .3 }), 0, 5, 0, dv); malha(new T3.TorusGeometry(7, .6, 10, 40), mat(0x2a0a30, { metalness: .7, emissive: 0x6a1aa0, emissiveIntensity: .8 }), 0, 11, 0, dv).rotation.x = Math.PI / 2;
  const feixe = new T3.Mesh(new T3.CylinderGeometry(1.2, 3, 1, 12, 1, true), new T3.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: .45, blending: T3.AdditiveBlending, depthWrite: false })); scene.add(feixe); objs.feixe = feixe; objs.devor = dv; colisores.push({ x: DEVOR.x, z: DEVOR.z, r: 6.2 });
  // nave
  const pad = new T3.Group(); pad.position.set(PL.x, hLimite(PL.x, PL.z), PL.z); scene.add(pad); malha(new T3.CylinderGeometry(5.2, 5.4, .2, 40), mat(0x4a4f57, { metalness: .3 }), 0, -.06, 0, pad);
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PL.x, hLimite(PL.x, PL.z), PL.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PL.x, z: PL.z, r: 2.2 });
  overM = overlordMalha(); overM.scale.setScalar(2.2); overM.position.set(DEVOR.x, 14, DEVOR.z - 14); overM.visible = false; scene.add(overM);
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PL.x + 3.2, PL.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }]
    .concat(FAROIS.map((F, i) => ({ nomeScan: 'Farol dos Primeiros', pos: () => [F.x, F.z + 3.2], raio: 2.4, cond: () => S.cap === 10 && LISTA()[S.m] && LISTA()[S.m].id === 'farois', feito: () => !!C10().farois[i], rotulo: () => guardasL.some(g => g.f === i && !g.caindo) ? 'Os guardas protegem o farol' : 'Acender o farol dos Primeiros', acao: () => acendeFarol(i) })));
};
const criaLimite = () => { const c10 = C10(); c10.farois.forEach((f, i) => { if (f) ligaFarol(i, true); }); if (c10.overlord) objs.feixe.visible = false; overM.visible = !c10.overlord && c10.sifoes.filter(Boolean).length >= 2; };
const ligaFarol = (i, quieto) => { const F = objs.farois[i]; F.luz.material.color.set(0x7ff0ff).convertSRGBToLinear(); F.luz.material.emissive.set(0x7ff0ff).convertSRGBToLinear(); F.luz.material.emissiveIntensity = 2; F.raio.visible = true; if (!quieto) { som('trans'); explosao(F.luz.getWorldPosition(new T3.Vector3()), 0x7ff0ff, 50); } };
const criaGuardas = () => { guardasL = []; FAROIS.forEach((F, f) => { if (C10().farois[f]) return; for (let k = 0; k < 2; k++) { const id = f * 2 + k; if (C10().guardas.includes(id)) continue; const g = droneMalha(1, 0x22222c); g.position.set(F.x, 6, F.z); scene.add(g); linearizar(g); const o = { g, tipoIni: 'dronL', id, f, caindo: false, hp: 1, fase: k * 3.14, tiroT: 2 + k, hy: 0, hr: 1.4, cd: 0 }; guardasL.push(o); inimU.push(o); } }); };
const acendeFarol = i => { if (guardasL.some(g => g.f === i && !g.caindo)) { aviso('Derrube os <b>guardas</b> deste farol primeiro.', 2.2); return; } C10().farois[i] = 1; ligaFarol(i); salvar(true); atualizaObjetivo();
  const n = C10().farois.filter(Boolean).length, falas = [
    [['JohnJohn', 'O primeiro farol acendeu! E tem uma mensagem nas pedras…'], ['Primeiros', '“Nós medimos o universo até a borda. Do outro lado, há outros.”']],
    [['JohnJohn', 'Mais um! Olha as estátuas: elas viraram a cabeça para o sol.'], ['Primeiros', '“Uma sombra veio de fora e quis apagar as estrelas para acender só a sua.”']],
    [['JohnJohn', 'O último farol! Os três raios estão apontando para aquela máquina no centro.'], ['Primeiros', '“Se o Devorador acordar, esta estrela morre… e todos os mundos que dependem dela.”'], ['JohnJohn', 'K7, aquela máquina está sugando o sol. A gente tem que parar isso!']]][n - 1];
  dialogo(falas, () => { if (n >= 3) avanca(); }); };
const criaSifoes = () => { [0, 1, 2, 3].forEach(i => { if (C10().sifoes[i]) return; const a = i / 4 * 6.28 + .4, x = DEVOR.x + Math.cos(a) * (DEVOR.r + 4), z = DEVOR.z + Math.sin(a) * (DEVOR.r + 4); const pg = new T3.Group(); pg.position.set(x, hLimite(x, z), z); scene.add(pg); malha(new T3.CylinderGeometry(.6, .9, 4, 8), mat(0x1a1a22, { metalness: .7 }), 0, 2, 0, pg); const nuc = malha(new T3.OctahedronGeometry(.6, 0), brilho(0xff7a3a, 2.6), 0, 4.6, 0, pg); colisores.push({ x, z, r: .9 }); inimU.push({ g: pg, nuc, tipoIni: 'sifao', id: i, caindo: false, hp: 1, hy: 4.6, hr: 1.4, cd: 0 }); }); };
const golpe10 = c => { scene.remove(c.g); explosao(c.g.position.clone().setY(c.g.position.y + (c.hy || 1)), 0xff7a3a, 40); som('bum');
  if (c.tipoIni === 'dronL') { C10().guardas.push(c.id); aviso('Guarda derrubado!', 1.4); salvar(true); return; }
  C10().sifoes[c.id] = 1; salvar(true); const n = C10().sifoes.filter(Boolean).length; aviso(`Sifão destruído! (${n}/4)`, 1.8); atualizaObjetivo();
  if (n === 2) { overM.visible = true; titulo('OVERLORD', 'O Soberano das Sombras', 3); dialogo([['Overlord', 'Então são vocês. O menino da Terra e o macaco das luvas.'], ['Overlord', 'Darkon falhou. Titan falhou. Mas uma estrela a menos não é nada para quem vai reescrever o tempo.'], ['JohnJohn', 'Você não vai apagar nenhuma estrela!']]); }
  if (n >= 4) setTimeout(() => { C10().overlord = true; objs.feixe.visible = false; meteoros.forEach(m => { scene.remove(m.anel); if (m.raio) scene.remove(m.raio); }); meteoros = [];
    dialogo([['Overlord', '…Impressionante. A estrela está salva. Por enquanto.'], ['Overlord', 'Mas este universo é pequeno demais para mim. Existem outros, com outras leis, outros tempos.'],
      ['Overlord', 'Quando eu tiver a Ampulheta de TODOS eles… nem a sua Terra vai lembrar que existiu.'], ['JohnJohn', 'Ele abriu… um rasgo no espaço. E entrou nele!'], ['K7', '(o K7 segura a mão do JohnJohn, olhando o rasgo se fechar)'],
      ['JohnJohn', 'Outros universos, K7. Se ele foi para lá… a gente vai também.']], concluiCap10); }, 900); };
const concluiCap10 = () => { const c10 = C10(); c10.feito = true; salvar(true); som('ok'); const e = S.c9 && S.c9.escolha;
  cartao(`<div class="cap">CAPÍTULO 10 CONCLUÍDO · FIM DA PRIMEIRA SAGA</div><h2>Os Limites do Universo</h2><ul>
    <li><i>🌌</i><b>Nova escala:</b> vocês viajaram até a borda do universo e acenderam os faróis dos Primeiros.</li>
    <li><i>☀️</i><b>Estrela salva:</b> o Devorador de Estrelas foi destruído.</li>
    <li><i>👑</i><b>Overlord:</b> ele se revelou e fugiu para <b>outro universo</b>.${e === 'preservar' ? ' Graças ao Núcleo preservado, ele estava mais fraco.' : e ? ' Com o Núcleo rachado, ele saiu mais forte.' : ''}</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 11 — Outros Universos.</li></ul>
    <button class="t-btn" id="tc11">🌀 Seguir o Overlord pelo rasgo (Capítulo 11)</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc11').onclick = iniciaCap11; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap10 = () => { fechaCartao(); partir('limite'); };
const atualizaLimite = dt => {
  if (MUNDO !== 'limite') return; const E = ctrlEnt(), dE = dtE; passoPouso(dt); const c10 = C10();
  objs.coroa.scale.setScalar(1 + Math.sin(tempo * (c10.overlord ? 1 : 6)) * (c10.overlord ? .02 : .06)); estrelaM.material.color.set(c10.overlord ? 0xffb05a : 0xff5a2a);
  if (objs.feixe.visible) { const a = new T3.Vector3(DEVOR.x, 11, DEVOR.z), b = estrelaM.position, m = a.clone().add(b).multiplyScalar(.5), L = a.distanceTo(b); objs.feixe.position.copy(m); objs.feixe.scale.set(1, L, 1); objs.feixe.lookAt(b); objs.feixe.rotateX(Math.PI / 2); objs.feixe.material.opacity = .35 + Math.sin(tempo * 8) * .12; }
  objs.devor.children[1].rotation.z += dt * .8;
  if (overM) { overM.position.y = 14 + Math.sin(tempo) * .5; overM.rotation.y = Math.atan2(E.x - overM.position.x, E.z - overM.position.z); }
  const dano = (a, q, msg) => { if (a === J && escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); return; } if (a === J) J.energia = Math.max(0, J.energia - q); else K.vida = Math.max(1, K.vida - q); aviso(msg, 1.3); som('bum'); };
  inimU.forEach(c => { c.cd = Math.max(0, (c.cd || 0) - dt); if (c.tipoIni === 'dronL' && !c.caindo) { const F = FAROIS[c.f]; c.fase += dE * .6; c.g.position.set(F.x + Math.cos(c.fase) * 7, 6 + Math.sin(c.fase * 3) * .5, F.z + Math.sin(c.fase) * 7); c.g.userData.rot.forEach(r => r.rotation.y += dE * 30);
      if (Math.hypot(E.x - c.g.position.x, E.z - c.g.position.z) < 24 && !J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = 3.2; const o = new T3.Mesh(new T3.SphereGeometry(.2, 10, 8), new T3.MeshBasicMaterial({ color: 0xff2fd0 })); o.position.copy(c.g.position); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize().multiplyScalar(8), vida: 4 }); } } }
    if (c.tipoIni === 'sifao' && !c.caindo) c.nuc.rotation.y += dt * 3; });
  // chuva de meteoros perto do Devorador
  const M = S.cap === 10 ? LISTA()[S.m] : null;
  if (M && M.id === 'devorador' && !c10.overlord && Math.hypot(E.x - DEVOR.x, E.z - DEVOR.z) < 40 && !J.bloq) { meteoros.t = (meteoros.t || 0) - dE; if (meteoros.t < 0) { meteoros.t = 1.1; const x = E.x + (rnd() - .5) * 9, z = E.z + (rnd() - .5) * 9, y = hLimite(x, z); const anel = new T3.Mesh(new T3.RingGeometry(1.7, 2.2, 32), new T3.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: .8, side: T3.DoubleSide, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.position.set(x, y + .06, z); scene.add(anel); meteoros.push({ x, z, y, anel, t: 1.3 }); } }
  for (let i = meteoros.length - 1; i >= 0; i--) { const m = meteoros[i]; m.t -= dE; m.anel.material.opacity = .4 + Math.abs(Math.sin(tempo * 12)) * .5;
    if (m.t <= 0 && !m.caiu) { m.caiu = true; scene.remove(m.anel); explosao(new T3.Vector3(m.x, m.y + .5, m.z), 0xff7a3a, 26); onda(new T3.Vector3(m.x, m.y + .3, m.z), 0xff7a3a); som('bum'); [J, K].forEach(a => { if ((a === J || k7Mundo.g.visible) && Math.hypot(a.x - m.x, a.z - m.z) < 2.2) dano(a, 18, '☄️ Atingido por um meteoro!'); }); meteoros.splice(i, 1); } }
};

// ================= CAPÍTULO 11 — OUTROS UNIVERSOS: O UNIVERSO QUIETUS =================
// Primeiro universo fora do nosso. Lei física diferente: aqui o tempo só anda quando você se move.
// Parado, tudo congela (inimigos, tiros, poeira). Os Lumens, seres de cristal, vivem presos num instante desde que o Overlord passou.
const chaoMundo = (H, cor, op = {}) => { const N = 180, TAM = 340, geo = new T3.PlaneGeometry(TAM, TAM, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cc = new Float32Array(pos.count * 3), c = new T3.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, H(x, z)); cor(x, z, c); cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T3.BufferAttribute(cc, 3)); geo.computeVertexNormals();
  const m = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: op.r ?? .8, metalness: op.m ?? 0 })); m.receiveShadow = true; scene.add(m); return m; };
const PQ = { x: 0, z: 92 }, VAEL = { x: 0, z: 62 }, NOTAS = [{ x: -62, z: 24 }, { x: 62, z: 24 }, { x: -44, z: -52 }, { x: 44, z: -52 }], RELOGIO = { x: 0, z: -18 };
const hQuietus = (x, z) => { let h = 1.2 * Math.sin(x * .035) * Math.cos(z * .03) + .4 * Math.sin(x * .11 + z * .07); const dr = Math.hypot(x - RELOGIO.x, z - RELOGIO.z); if (dr < 26) h = lerp(h, 0, clamp(1 - (dr - 18) / 8, 0, 1)); const db = Math.hypot(x, z); if (db > 145) h += (db - 145) * .4; return h; };
const C11 = () => S.c11 || (S.c11 = novoC11());
const novoC11 = () => ({ pousou: false, vael: false, notas: [0, 0, 0, 0], guardas: [], relogio: false, arauto: false, feito: false });
const MISSOES11 = [
  { id: 'vael', nome: 'O universo parado', passos: [{ txt: 'Tudo está congelado… Fale com o <b>ser de cristal</b> à frente', alvo: [VAEL.x, VAEL.z + 2.4], raio: 2.6, usar: true, rotulo: 'Falar com Vael, o Lumen' }] },
  { id: 'notas', nome: 'As notas do tempo', passos: [{ txt: 'Recupere as <b>4 notas do tempo</b>. <b>Dica:</b> parado, os tiros congelam — ande só para desviar!', alvo: null }] },
  { id: 'relogio', nome: 'O Relógio Lumen', passos: [{ txt: 'Leve as notas ao <b>Relógio Lumen</b>, no centro, e alinhe os anéis', alvo: [RELOGIO.x, RELOGIO.z + 6], raio: 3, usar: true, rotulo: 'Consertar o Relógio Lumen' }] },
  { id: 'arauto', nome: 'O Arauto do Overlord', passos: [{ txt: 'O <b>Arauto do Overlord</b> quer quebrar o relógio! Derrube-o (ele também só se mexe quando você se mexe)', alvo: [RELOGIO.x, RELOGIO.z] }] },
];
let fluxoQ = 1, poeiraQ = null, notasM = [], guardasQ = [], arauto = null, aneisQ = null, vaelM = null, lumensQ = [];
const lumenMalha = (cor = 0x9fe8ff, esc = 1) => { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: .35, transparent: true, opacity: .8, roughness: .05, metalness: .1, flatShading: true });
  const corpo = malha(new T3.OctahedronGeometry(.55, 0), m, 0, 1.3, 0, g); corpo.scale.set(1, 1.9, .7); malha(new T3.IcosahedronGeometry(.32, 0), m, 0, 2.55, 0, g);
  [-1, 1].forEach(s => { const b = malha(new T3.OctahedronGeometry(.2, 0), m, s * .55, 1.5, 0, g); b.scale.set(.7, 2.4, .7); b.rotation.z = s * .35; });
  [-.15, .15].forEach(s => malha(new T3.SphereGeometry(.05, 8, 6), brilho(0xffffff, 3), s, 2.6, .28, g)); g.scale.setScalar(esc); return g; };
const montarQuietus = () => {
  chaoMundo(hQuietus, (x, z, c) => { const n = .5 + .5 * Math.sin(x * .21) * Math.cos(z * .19); c.setRGB(.56 + n * .1, .68 + n * .08, .82 + n * .06); if (Math.hypot(x - RELOGIO.x, z - RELOGIO.z) < 18) c.setRGB(.46, .52, .66); }, { r: .25, m: .15 });
  // sol congelado com raios parados e gotas de chuva suspensas no ar
  const sol = new T3.Mesh(new T3.SphereGeometry(40, 24, 16), new T3.MeshBasicMaterial({ color: 0xffffff, fog: false })); sol.position.set(-160, 190, -420); scene.add(sol);
  for (let i = 0; i < 10; i++) { const r = new T3.Mesh(new T3.BoxGeometry(4, 260, 1), new T3.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: .18, fog: false, depthWrite: false })); r.position.copy(sol.position); r.rotation.z = i / 10 * Math.PI; scene.add(r); }
  const gota = new T3.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: .55, roughness: 0, metalness: .2 }), gG = new T3.SphereGeometry(.09, 6, 4);
  const gi = new T3.InstancedMesh(gG, gota, 500), d = new T3.Object3D(); for (let i = 0; i < 500; i++) { const x = (rnd() - .5) * 220, z = (rnd() - .5) * 220; d.position.set(x, hQuietus(x, z) + 1 + rnd() * 9, z); d.scale.set(1, 2.2, 1); d.updateMatrix(); gi.setMatrixAt(i, d.matrix); } scene.add(gi);
  // poeira de tempo: ela é o "relógio" visível — anda só quando você anda
  const pg = new T3.BufferGeometry(), pp = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) { pp[i * 3] = (rnd() - .5) * 80; pp[i * 3 + 1] = rnd() * 12; pp[i * 3 + 2] = (rnd() - .5) * 80; } pg.setAttribute('position', new T3.BufferAttribute(pp, 3));
  poeiraQ = new T3.Points(pg, new T3.PointsMaterial({ color: 0xbfe8ff, size: .12, transparent: true, opacity: .8, depthWrite: false })); scene.add(poeiraQ);
  // cachoeira congelada e cristais enormes
  const cach = malha(new T3.BoxGeometry(18, 40, 3), new T3.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: .55, roughness: .05, emissive: 0x3a7aa0, emissiveIntensity: .25 }), 70, 18, -110); scene.add(cach);
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 40 + rnd() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - PQ.x, z - PQ.z) < 14 || NOTAS.some(n => Math.hypot(x - n.x, z - n.z) < 12) || Math.hypot(x - RELOGIO.x, z - RELOGIO.z) < 24) continue;
    const k = malha(new T3.OctahedronGeometry(1.5 + rnd() * 3, 0), new T3.MeshStandardMaterial({ color: 0xa8d8ff, transparent: true, opacity: .7, roughness: .05, flatShading: true, emissive: 0x2a5a8a, emissiveIntensity: .3 }), x, hQuietus(x, z) + 2, z); k.scale.y = 2.4; k.rotation.set(rnd() * .3, rnd() * 3, rnd() * .3); scene.add(k); colisores.push({ x, z, r: 2 }); }
  // Lumens congelados no meio de um gesto (a civilização parada)
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = 30 + (i % 3) * 12, x = Math.cos(a) * r, z = 20 + Math.sin(a) * r * .8; if (Math.hypot(x - VAEL.x, z - VAEL.z) < 6 || Math.hypot(x - PQ.x, z - PQ.z) < 10) continue; const l = lumenMalha(0x9fe8ff, .9 + rnd() * .3); l.position.set(x, hQuietus(x, z), z); l.rotation.y = rnd() * 6; l.children[2].rotation.z = 1.2; scene.add(l); lumensQ.push(l); colisores.push({ x, z, r: .6 }); }
  vaelM = lumenMalha(0xffe6a0, 1.25); vaelM.position.set(VAEL.x, hQuietus(VAEL.x, VAEL.z), VAEL.z); scene.add(vaelM); colisores.push({ x: VAEL.x, z: VAEL.z, r: .8 });
  // notas do tempo (cristais que cantam)
  notasM = NOTAS.map((n, i) => { const g = new T3.Group(); g.position.set(n.x, hQuietus(n.x, n.z), n.z); scene.add(g); malha(new T3.CylinderGeometry(.9, 1.1, .8, 8), mat(0x8a96aa, { flatShading: true }), 0, .4, 0, g);
    const c = malha(new T3.OctahedronGeometry(.5, 0), brilho([0x62d8ff, 0xffd23f, 0xb48cff, 0x7be36a][i], 2.2), 0, 1.6, 0, g); colisores.push({ x: n.x, z: n.z, r: 1.1 }); return { g, c }; });
  // Relógio Lumen: torre com três anéis
  const R = new T3.Group(); R.position.set(RELOGIO.x, 0, RELOGIO.z); scene.add(R); malha(new T3.CylinderGeometry(2.4, 3.2, 14, 8), mat(0x6a7488, { flatShading: true, metalness: .3 }), 0, 7, 0, R);
  aneisQ = [5.5, 4.4, 3.3].map((r, i) => { const a = malha(new T3.TorusGeometry(r, .22, 8, 48), mat(0xd8c890, { metalness: .7, roughness: .3, emissive: 0x3a2a00 }), 0, 16, 0, R); a.rotation.x = .25 * (i - 1); a.rotation.y = i * 1.1; return a; });
  objs.nucleoQ = malha(new T3.IcosahedronGeometry(1.4, 1), brilho(0x7ff0ff, .4), 0, 16, 0, R); colisores.push({ x: RELOGIO.x, z: RELOGIO.z, r: 3.4 });
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PQ.x, hQuietus(PQ.x, PQ.z), PQ.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PQ.x, z: PQ.z, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PQ.x + 3.2, PQ.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }]
    .concat(NOTAS.map((n, i) => ({ nomeScan: 'Nota do tempo', pos: () => [n.x, n.z + 2], raio: 2.4, cond: () => S.cap === 11 && LISTA()[S.m] && LISTA()[S.m].id === 'notas', feito: () => !!C11().notas[i], rotulo: () => guardasQ.some(g => g.f === i && !g.caindo) ? 'Os Estáticos protegem a nota' : 'Pegar a nota do tempo', acao: () => pegaNota(i) })));
};
const criaQuietus = () => { const c = C11(); c.notas.forEach((n, i) => { if (n) notasM[i].c.visible = false; }); if (c.relogio) { objs.nucleoQ.material.emissiveIntensity = 2.6; aneisQ.forEach(a => a.rotation.set(Math.PI / 2, 0, 0)); } if (c.feito) lumensQ.forEach(l => l.userData.vivo = true); };
const criaEstaticos = () => { guardasQ = []; NOTAS.forEach((n, f) => { if (C11().notas[f]) return; for (let k = 0; k < 2; k++) { const id = f * 2 + k; if (C11().guardas.includes(id)) continue; const g = lumenMalha(0xff6a8a, 1.1); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.opacity = .9; } });
  const a = k * Math.PI + f, x = n.x + Math.cos(a) * 5, z = n.z + Math.sin(a) * 5; g.position.set(x, hQuietus(x, z), z); scene.add(g); const o = { g, tipoIni: 'estat', id, f, caindo: false, hp: 1, fase: a, tiroT: 1.5 + k, hy: 1.4, hr: 1.3, cd: 0 }; guardasQ.push(o); inimU.push(o); } }); };
const pegaNota = i => { if (guardasQ.some(g => g.f === i && !g.caindo)) { aviso('Derrube os <b>Estáticos</b> que guardam esta nota.', 2.2); return; } C11().notas[i] = 1; notasM[i].c.visible = false; som('pega'); acao(ctrlEnt(), 'pegar', .8); explosao(notasM[i].c.getWorldPosition(new T3.Vector3()), 0x9fe8ff, 30); salvar(true); atualizaObjetivo();
  const n = C11().notas.filter(Boolean).length; aviso(`🎵 Nota do tempo recuperada! (${n}/4)`, 2);
  if (n >= 4) dialogo([['JohnJohn', 'As quatro notas! Elas estão vibrando juntas… parece uma música.'], ['Vael', '(a voz de Vael ecoa de longe) Levem-nas ao Relógio. Ele toca a canção que faz o tempo andar.']], avanca); };
const aneisPuzzle = ok => { const pos = [2, 5, 3], cores = ['#62d8ff', '#ffd23f', '#b48cff'];
  const des = () => { cartao(`<div class="cap">O RELÓGIO LUMEN</div><h2>🎵 Alinhe os três anéis</h2><p style="color:#bbb">Gire cada anel até a marca ficar <b>no alto</b> (posição 0). Cada giro de um anel também move o anel de dentro.</p>
    <div style="display:grid;gap:10px;margin:12px 0">${pos.map((p, i) => `<div style="display:flex;align-items:center;gap:10px;justify-content:center"><span style="width:110px;text-align:right;color:${cores[i]}"><b>Anel ${i + 1}</b></span><span style="font:700 22px monospace;width:90px;text-align:center">${'○○○○○○'.split('').map((c, k) => k === p ? '●' : c).join('')}</span><button class="t-btn g" data-g="${i}" style="width:auto;padding:8px 16px;margin:0">↻ Girar</button></div>`).join('')}</div><button class="t-btn g" id="tpX">Sair</button>`);
    $('tpX').onclick = fechaCartao; ui.tCardC.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const i = +b.dataset.g; pos[i] = (pos[i] + 1) % 6; if (i < 2) pos[i + 1] = (pos[i + 1] + 1) % 6; som('ping'); if (pos.every(p => p === 0)) { fechaCartao(); ok(); } else des(); }); };
  window.__eternumAneis = pos; des(); };
const usarPasso11 = M => { const c = C11();
  if (M.id === 'vael') { c.vael = true; return dialogo([
    ['Vael', '…Vocês… se movem. Faz tanto tempo que ninguém se move aqui.'], ['Vael', 'Eu sou Vael, dos Lumens. Neste universo, o tempo não corre sozinho: ele só anda quando alguém anda.'],
    ['JohnJohn', 'Então quando eu paro… tudo para?'], ['Vael', 'Tudo. Mas nós, Lumens, também deixamos de nos mover. Um ser de capuz e coroa passou por aqui e roubou as notas do nosso Relógio.'],
    ['Vael', 'Sem a canção, ficamos presos num único instante. Só vocês, que vêm de fora, conseguem andar.'], ['JohnJohn', 'O Overlord. Ele está atrás da Ampulheta deste universo também.'],
    ['Vael', 'Ele deixou guardas: os <b>Estáticos</b>. Lembre-se: quando você para, os tiros deles param no ar. Use isso.']], () => { avanca(); }); }
  if (M.id === 'relogio') return aneisPuzzle(() => { c.relogio = true; salvar(true); som('trans'); objs.nucleoQ.material.emissiveIntensity = 2.6; explosao(objs.nucleoQ.getWorldPosition(new T3.Vector3()), 0x7ff0ff, 60);
    dialogo([['JohnJohn', 'Os anéis se alinharam! O relógio está tocando!'], ['K7', '(o K7 aponta para cima: uma figura gigante de cristal escuro desce do céu)'], ['Arauto', 'O SOBERANO MANDOU CALAR ESTE UNIVERSO. E ELE FICARÁ CALADO.']], avanca); });
};
const criaArauto = () => { if (arauto || C11().arauto) return; const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: 0x1a1030, emissive: 0x6a1aa0, emissiveIntensity: .7, roughness: .1, metalness: .4, flatShading: true });
  const corpo = malha(new T3.OctahedronGeometry(1.6, 0), m, 0, 3.2, 0, g); corpo.scale.set(1, 1.8, .8); malha(new T3.IcosahedronGeometry(.8, 0), m, 0, 6.2, 0, g);
  for (let i = 0; i < 5; i++) { const c = malha(new T3.ConeGeometry(.16, 1.1, 5), m, Math.cos(i * .7 - 1.4) * .6, 7.1, 0, g); c.rotation.z = -Math.cos(i * .7 - 1.4) * .5; }
  [-1, 1].forEach(s => { const b = malha(new T3.OctahedronGeometry(.5, 0), m, s * 1.8, 3.6, 0, g); b.scale.set(.6, 2.8, .6); b.rotation.z = s * .4; }); [-.3, .3].forEach(s => malha(new T3.SphereGeometry(.12, 8, 6), brilho(0xff2fd0, 3), s, 6.3, .7, g));
  const x = RELOGIO.x + 12, z = RELOGIO.z + 4; g.position.set(x, hQuietus(x, z), z); scene.add(g); arauto = { g, tipoIni: 'arauto', caindo: false, hp: 6, hy: 3.4, hr: 2.4, cd: 0, tiroT: 2.5, fase: 0 }; inimU.push(arauto); titulo('ARAUTO DO OVERLORD', 'Ele só se move quando você se move', 3); };
const golpe11 = c => {
  if (c.tipoIni === 'estat') { scene.remove(c.g); explosao(c.g.position.clone().setY(c.g.position.y + 1.4), 0xff6a8a, 34); som('bum'); C11().guardas.push(c.id); salvar(true); aviso('Estático quebrado!', 1.4); return; }
  scene.remove(c.g); explosao(c.g.position.clone().setY(c.g.position.y + 3), 0xb48cff, 80); som('bum'); C11().arauto = true; arauto = null; salvar(true);
  setTimeout(() => dialogo([['Arauto', '(o cristal escuro racha) O SOBERANO… JÁ TEM… O QUE VEIO BUSCAR…'], ['JohnJohn', 'Como assim? Vael, a Ampulheta deste universo!'],
    ['Vael', 'O pedaço da nossa Ampulheta… sumiu. Ele levou enquanto o relógio estava parado.'], ['Vael', 'Mas vocês devolveram o tempo ao meu povo. Olhem: os Lumens estão acordando.'],
    ['Vael', 'Recebam o dom dos Lumens: a <b>Quietude</b>. Em qualquer universo, quando vocês ficarem parados, os inimigos ficarão mais lentos.'],
    ['Vael', 'E levem isto para a nave: um <b>Motor de Fenda</b>. A trilha do Overlord segue para um universo onde tudo é gigante.']], () => { lumensQ.forEach(l => l.userData.vivo = true); S.nave = S.nave || {}; S.nave.fenda = true; ganha('poder', 'quietude', ' É automático: fique parado e os inimigos ficam mais lentos.'); setTimeout(concluiCap11, 3600); }), 900); };
const concluiCap11 = () => { C11().feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 11 CONCLUÍDO · OUTROS UNIVERSOS</div><h2>O Universo Quietus</h2><ul>
    <li><i>🌀</i><b>Novo universo:</b> aqui o tempo só anda quando alguém anda. Vocês devolveram a canção do Relógio Lumen.</li>
    <li><i>💎</i><b>Os Lumens:</b> uma civilização de cristal, presa num instante, voltou a viver.</li>
    <li><i>👑</i><b>Overlord:</b> levou o pedaço da Ampulheta deste universo. Ele está juntando todos.</li>
    <li><i>🧘</i><b>Novo poder:</b> Quietude (automático). <b>Nave:</b> Motor de Fenda.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 12 — O Universo Colossal.</li></ul>
    <button class="t-btn" id="tc12">🌀 Atravessar a fenda (Capítulo 12)</button><button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc12').onclick = iniciaCap12; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap11 = () => { fechaCartao(); partir('quietus'); };
// fator do tempo do universo (aplicado no laço principal ao tempo dos inimigos)
const fatorTempo = () => { const E = ctrlEnt(), anda = (E.vel || 0) > .4 || !E.chao || J.bloq;
  if (MUNDO === 'quietus') return fluxoQ; if (S.poderes && S.poderes.includes('quietude') && !anda) return .5; return 1; };
const atualizaQuietus = dt => {
  if (MUNDO !== 'quietus') return; const E = ctrlEnt(), anda = (E.vel || 0) > .4 || !E.chao || J.bloq || !!pousoCena || !ui.tCard || ui.tCard.style.display === 'grid';
  fluxoQ += ((anda ? 1 : .04) - fluxoQ) * Math.min(1, dt * 8); passoPouso(dt); const dE = dtE;
  const p = poeiraQ.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dE * 1.2; if (y < 0) y += 12; p.setY(i, y); } p.needsUpdate = true; poeiraQ.position.set(E.x, hQuietus(E.x, E.z), E.z);
  poeiraQ.material.color.setHSL(anda ? .55 : .62, .8, anda ? .85 : .7);
  vaelM.rotation.y = Math.atan2(E.x - VAEL.x, E.z - VAEL.z); vaelM.children[0].rotation.y += dE;
  aneisQ.forEach((a, i) => { if (!C11().relogio) a.rotation.y += dE * (.2 + i * .1); else a.rotation.z += dE * (.6 - i * .15); });
  lumensQ.forEach((l, i) => { if (l.userData.vivo) { l.rotation.y += dt * .4; l.position.y = hQuietus(l.position.x, l.position.z) + Math.abs(Math.sin(tempo * 2 + i)) * .2; } });
  notasM.forEach(n => n.c.rotation.y += dE * 2);
  const M = S.cap === 11 ? LISTA()[S.m] : null; if (M && M.id === 'arauto' && !C11().arauto) criaArauto();
  inimU.forEach(c => { c.cd = Math.max(0, (c.cd || 0) - dt); if (c.caindo) return;
    const tiro = (cor, n, ab) => { for (let k = 0; k < n; k++) { const o = new T3.Mesh(new T3.SphereGeometry(.22, 10, 8), new T3.MeshBasicMaterial({ color: cor })); o.position.copy(c.g.position).setY(c.g.position.y + c.hy); scene.add(o); const v = new T3.Vector3(E.x, E.y + 1, E.z).sub(o.position).normalize(); v.applyAxisAngle(new T3.Vector3(0, 1, 0), (k - (n - 1) / 2) * ab); orbes.push({ m: o, v: v.multiplyScalar(9), vida: 5 }); } };
    if (c.tipoIni === 'estat') { const n = NOTAS[c.f]; c.fase += dE * .35; const x = n.x + Math.cos(c.fase) * 5, z = n.z + Math.sin(c.fase) * 5; c.g.position.set(x, hQuietus(x, z), z); c.g.rotation.y = Math.atan2(E.x - x, E.z - z);
      if (Math.hypot(E.x - x, E.z - z) < 22 && !J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = 2.4; tiro(0xff6a8a, 1, 0); } } }
    if (c.tipoIni === 'arauto') { const g = c.g, dx = E.x - g.position.x, dz = E.z - g.position.z, d = Math.hypot(dx, dz) || 1; g.rotation.y = Math.atan2(dx, dz); if (d > 7) { const nx = g.position.x + dx / d * 2.2 * dE, nz = g.position.z + dz / d * 2.2 * dE; g.position.set(nx, hQuietus(nx, nz), nz); }
      g.children[0].rotation.y += dE; if (!J.bloq) { c.tiroT -= dE; if (c.tiroT < 0) { c.tiroT = c.hp > 3 ? 2.6 : 1.8; tiro(0xb48cff, c.hp > 3 ? 3 : 5, .22); som('tiro'); } } } });
};

// ================= CAPÍTULO 12 — OUTROS UNIVERSOS: O UNIVERSO COLOSSAL =================
// Segundo universo. Lei diferente: a escala. Tudo aqui é gigante — grama do tamanho de prédios, gotas de orvalho como casas —
// e JohnJohn e K7 são do tamanho de formigas. Os Colossos são gentis, mas cada passo deles é um terremoto.
const PG = { x: 0, z: 95 }, BRU = { x: -58, z: 52 }, FLOR = { x: 0, z: -58 }, CAMPOP = { z1: 40, z2: -24 };
const hColosso = (x, z) => { let h = .8 * Math.sin(x * .05) * Math.cos(z * .045) + .3 * Math.sin(x * .17 + z * .13); const df = Math.hypot(x - FLOR.x, z - FLOR.z); if (df < 22) h = lerp(h, 1.5, clamp(1 - (df - 14) / 8, 0, 1)); const db = Math.hypot(x, z); if (db > 145) h += (db - 145) * .5; return h; };
const C12 = () => S.c12 || (S.c12 = novoC12());
const novoC12 = () => ({ pousou: false, bru: false, campo: false, coletores: [], semente: false, feito: false });
const MISSOES12 = [
  { id: 'bru', nome: 'Pequenos demais', passos: [{ txt: 'Vocês ficaram do tamanho de formigas! Fale com o <b>gigante</b> sentado à esquerda', alvo: [BRU.x + 9, BRU.z], raio: 4, usar: true, rotulo: 'Falar com Bru, o Colosso' }] },
  { id: 'campo', nome: 'O Campo das Pisadas', passos: [{ txt: 'Atravesse o <b>Campo das Pisadas</b> até a Flor-Relógio. Fuja dos <b>círculos</b>: é onde os pés dos Colossos vão cair!', alvo: [FLOR.x, FLOR.z + 26] }] },
  { id: 'coletores', nome: 'Os Coletores', passos: [{ txt: 'Os <b>Coletores</b> do Overlord estão sugando a Flor-Relógio. Derrube os 5', alvo: null }] },
  { id: 'semente', nome: 'A Semente do Tempo', passos: [{ txt: 'Chegue à <b>base da Flor-Relógio</b> e proteja a <b>Semente do Tempo</b>', alvo: [FLOR.x, FLOR.z + 8], raio: 3.2, usar: true, rotulo: 'Proteger a Semente do Tempo' }] },
];
let pisadas = [], coletoresL = [], bruM = null, pernas = [], florM = null, tremorCd = 0;
const colossoMalha = (cor) => { const g = new T3.Group(), pele = mat(cor, { roughness: .85 }), roupa = mat(0x6a5a8a, { roughness: .9 });
  const corpo = malha(new T3.CylinderGeometry(9, 11, 26, 16), roupa, 0, 13, 0, g);
  const cab = malha(new T3.SphereGeometry(8, 24, 18), pele, 0, 34, 0, g); [-1, 1].forEach(s => { malha(new T3.SphereGeometry(1.6, 12, 10), mat(0xffffff), s * 3, 35, 7, g); malha(new T3.SphereGeometry(.9, 10, 8), mat(0x2a3a5a), s * 3, 35, 8.3, g); });
  malha(new T3.TorusGeometry(2.2, .5, 8, 20, Math.PI), mat(0x8a4a4a), 0, 31, 7.2, g).rotation.z = Math.PI; [-1, 1].forEach(s => { const b = malha(new T3.CylinderGeometry(3, 2.6, 22, 12), pele, s * 12, 14, 4, g); b.rotation.x = -.6; b.rotation.z = s * .15; }); return g; };
const montarColosso = () => {
  chaoMundo(hColosso, (x, z, c) => { const n = .5 + .5 * Math.sin(x * .13) * Math.cos(z * .11); c.setRGB(.42 + n * .08, .36 + n * .06, .22 + n * .04); }, { r: .95 });
  // grama do tamanho de prédios (instanciada para ficar leve)
  const gm = new T3.MeshStandardMaterial({ color: 0x5aa04a, roughness: .7, flatShading: true }), gg = new T3.ConeGeometry(.9, 22, 4, 1); gg.translate(0, 11, 0);
  const N = 420, gi = new T3.InstancedMesh(gg, gm, N), d = new T3.Object3D(); let n = 0;
  for (let i = 0; i < N * 3 && n < N; i++) { const x = (rnd() - .5) * 280, z = (rnd() - .5) * 280; if (Math.hypot(x - PG.x, z - PG.z) < 16 || Math.hypot(x - FLOR.x, z - FLOR.z) < 22 || Math.hypot(x - BRU.x, z - BRU.z) < 22 || (Math.abs(x) < 30 && z < CAMPOP.z1 + 6 && z > CAMPOP.z2 - 6)) continue;
    d.position.set(x, hColosso(x, z) - .5, z); d.rotation.set((rnd() - .5) * .35, rnd() * 6, (rnd() - .5) * .35); const s = .6 + rnd() * .8; d.scale.set(s, s * (.8 + rnd() * .6), s); d.updateMatrix(); gi.setMatrixAt(n++, d.matrix); if (rnd() < .3) colisores.push({ x, z, r: .9 * s }); }
  gi.count = n; gi.castShadow = true; scene.add(gi);
  // gotas de orvalho gigantes, pedrinhas que viram rochas, uma moeda esquecida do tamanho de um palco
  for (let i = 0; i < 14; i++) { const x = (rnd() - .5) * 220, z = (rnd() - .5) * 220; if (Math.abs(x) < 30 && z < 46 && z > -30) continue; if (Math.hypot(x - PG.x, z - PG.z) < 18) continue; const r = 2 + rnd() * 3;
    const go = malha(new T3.SphereGeometry(r, 24, 16), new T3.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: .45, roughness: 0, metalness: .3 }), x, hColosso(x, z) + r * .8, z); go.scale.y = .85; scene.add(go); colisores.push({ x, z, r: r * .9 }); }
  for (let i = 0; i < 10; i++) { const x = (rnd() - .5) * 240, z = (rnd() - .5) * 240; if (Math.abs(x) < 30 && z < 46 && z > -30) continue; if (Math.hypot(x - PG.x, z - PG.z) < 18) continue; const r = 3 + rnd() * 4; const p = malha(new T3.DodecahedronGeometry(r, 0), mat(0x8a8478, { flatShading: true }), x, hColosso(x, z) + r * .4, z); p.scale.y = .6; scene.add(p); colisores.push({ x, z, r: r * .95 }); }
  const moeda = malha(new T3.CylinderGeometry(9, 9, 1, 40), mat(0xc9a040, { metalness: .9, roughness: .3 }), 55, .3, -10); moeda.rotation.z = .08; scene.add(moeda);
  // Bru, o Colosso criança, sentado; ao longe, pernas de adultos caminhando
  bruM = colossoMalha(0xd8a888); bruM.position.set(BRU.x - 6, -4, BRU.z); bruM.rotation.y = Math.PI / 2; scene.add(bruM); colisores.push({ x: BRU.x - 6, z: BRU.z, r: 11 });
  for (let i = 0; i < 3; i++) { const g = new T3.Group(); [-1, 1].forEach(s => { const p = malha(new T3.CylinderGeometry(6, 7, 120, 12), mat(0x5a4a6a, { roughness: .9 }), s * 9, 60, 0, g); p.castShadow = true; }); const a = i * 2.1 + .6; g.position.set(Math.cos(a) * 240, 0, Math.sin(a) * 240 - 40); scene.add(g); pernas.push({ g, a, r: 240 }); }
  // Flor-Relógio: o pedaço da Ampulheta deste universo vive dentro dela
  florM = new T3.Group(); florM.position.set(FLOR.x, hColosso(FLOR.x, FLOR.z), FLOR.z); scene.add(florM);
  malha(new T3.CylinderGeometry(1.6, 2.4, 30, 12), mat(0x4a8a3a), 0, 15, 0, florM);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, p = malha(new T3.SphereGeometry(7, 16, 10), mat(i % 2 ? 0xf06a9a : 0xff8ab8, { roughness: .6, side: T3.DoubleSide }), Math.cos(a) * 8, 30, Math.sin(a) * 8, florM); p.scale.set(1, .18, .55); p.rotation.y = -a; p.rotation.z = .25; }
  objs.semente = malha(new T3.IcosahedronGeometry(1.8, 1), brilho(0xffd23f, 2.4), 0, 32, 0, florM);
  // rampa de folha para subir até a semente
  const folha = malha(new T3.BoxGeometry(5, .5, 34), mat(0x5aa04a, { roughness: .7 }), -9, 13, 9, florM); folha.rotation.set(.7, -.8, 0); colisores.push({ x: FLOR.x, z: FLOR.z, r: 2.6 });
  const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(PG.x, hColosso(PG.x, PG.z), PG.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: PG.x, z: PG.z, r: 2.2 });
  montarComuns();
  extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [PG.x + 3.2, PG.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }];
};
const criaColosso = () => { if (C12().semente) objs.semente.visible = false; };
const criaColetores = () => { coletoresL = []; for (let i = 0; i < 5; i++) { if (C12().coletores.includes(i)) continue; const g = droneMalha(1.4, 0x2a1a3a); const a = i / 5 * 6.28; g.position.set(FLOR.x + Math.cos(a) * 14, 8, FLOR.z + Math.sin(a) * 14); scene.add(g); linearizar(g);
  const raio = new T3.Mesh(new T3.CylinderGeometry(.08, .08, 1, 6), new T3.MeshBasicMaterial({ color: 0xff2fd0, transparent: true, opacity: .7 })); scene.add(raio); const o = { g, raio, tipoIni: 'coletor', id: i, caindo: false, hp: 1, fase: a, tiroT: 2 + i * .6, hy: 0, hr: 1.6, cd: 0 }; coletoresL.push(o); inimU.push(o); } };
const golpe12 = c => { scene.remove(c.g); if (c.raio) scene.remove(c.raio); explosao(c.g.position.clone(), 0xff2fd0, 36); som('bum'); C12().coletores.push(c.id); salvar(true); const n = C12().coletores.length; aviso(`Coletor derrubado! (${n}/5)`, 1.6); atualizaObjetivo();
  if (n >= 5) setTimeout(() => dialogo([['JohnJohn', 'Pronto! Nenhum coletor sugando a flor.'], ['Bru', '(a voz de Bru faz o chão tremer) A SEMENTE ESTÁ LÁ EM CIMA! CORRAM ATÉ A FLOR, PEQUENINOS!']], avanca), 700); };
const usarPasso12 = M => { const c = C12();
  if (M.id === 'bru') { c.bru = true; return dialogo([
    ['Bru', '(um olho do tamanho de uma piscina chega perto) OOOH! GENTE PEQUENINHA! VOCÊS SÃO DE VERDADE?'], ['JohnJohn', 'Somos! Mas… acho que o universo é que é grande demais.'],
    ['Bru', 'EU SOU BRU. SOU CRIANÇA AINDA, SÓ TENHO TRINTA METROS.'], ['Bru', 'UM HOMEM DE COROA MANDOU MÁQUINAS PARA A FLOR-RELÓGIO. ELA GUARDA A SEMENTE DO TEMPO DO MEU POVO.'],
    ['JohnJohn', 'É o pedaço da Ampulheta deste universo! A gente precisa chegar lá primeiro.'], ['Bru', 'CUIDADO NO CAMINHO: OS ADULTOS ESTÃO ANDANDO. ONDE APARECER UM CÍRCULO, UM PÉ VAI CAIR!']], () => { avanca(); }); }
  if (M.id === 'semente') { const e = S.c9 && S.c9.escolha; titulo('OVERLORD', 'O Soberano das Sombras', 3); overColosso(true);
    return dialogo([['Overlord', 'Chegaram tarde de novo. Mas desta vez… chegaram a tempo de ver.'], ['JohnJohn', 'Larga a semente!'],
      ['K7', '(as luvas do K7 brilham como nunca e ele segura a Semente com as duas mãos)'], ['Overlord', 'As luvas dos Construtores… então elas ainda obedecem a vocês.'],
      e === 'preservar' ? ['Overlord', 'O Núcleo que vocês fecharam me deixou fraco demais para tomar isso à força. Hoje.'] : ['Overlord', 'Tenho o pedaço dos Lumens. Este eu deixo… por enquanto. Prefiro tirá-lo de vocês quando estiverem longe de casa.'],
      ['Overlord', 'Aproveitem o universo grande. O próximo é o meu.'], ['Bru', '(Bru sopra a projeção do Overlord como quem apaga uma vela) VAI EMBORA!'],
      ['Bru', 'VOCÊS SALVARAM A SEMENTE! LEVEM A FORÇA DO MEU POVO: QUANDO PRECISAREM, BATAM NO CHÃO COMO UM COLOSSO.']], () => { overColosso(false); c.semente = true; objs.semente.visible = false; salvar(true); ganha('poder', 'tremor', ' Tecla <b>Z</b>: K7 ou JohnJohn batem no chão e derrubam inimigos em volta.'); setTimeout(concluiCap12, 3600); }); }
};
const overColosso = on => { if (on) { const o = overlordMalha(); o.scale.setScalar(2.6); o.position.set(FLOR.x + 10, hColosso(FLOR.x + 10, FLOR.z + 4), FLOR.z + 4); scene.add(o); objs.overC = o; } else if (objs.overC) { scene.remove(objs.overC); objs.overC = null; } };
const concluiCap12 = () => { C12().feito = true; salvar(true); som('ok');
  cartao(`<div class="cap">CAPÍTULO 12 CONCLUÍDO · OUTROS UNIVERSOS</div><h2>O Universo Colossal</h2><ul>
    <li><i>🌾</i><b>Novo universo:</b> tudo aqui é gigante. Vocês atravessaram o Campo das Pisadas do tamanho de formigas.</li>
    <li><i>🌸</i><b>A Semente do Tempo</b> dos Colossos foi salva — as luvas do K7 obedecem a vocês, e não ao Overlord.</li>
    <li><i>👑</i><b>Overlord:</b> já tem o pedaço dos Lumens e prometeu que o próximo universo é dele.</li>
    <li><i>👊</i><b>Novo poder:</b> Tremor Colossal (Z).</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 13 — Nihil, o universo do Overlord (agora mais difícil!).</li></ul>
    <button class="t-btn" id="tc13">👁️ Seguir o Overlord até o universo dele (Capítulo 13)</button><button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
  $('tc13').onclick = iniciaCap13; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); };
const iniciaCap12 = () => { fechaCartao(); partir('colosso'); };
// Tremor Colossal: derruba quem estiver perto
const tremor = () => { if (!S.poderes.includes('tremor') || J.bloq) return; if (tremorCd > 0) { aviso(`Tremor recarregando… ${Math.ceil(tremorCd)}s`, 1.2); return; } const E = ctrlEnt(); tremorCd = 12;
  acao(E, 'pegar', .6); onda(new T3.Vector3(E.x, E.y + .2, E.z), 0xffd23f); explosao(new T3.Vector3(E.x, E.y + .3, E.z), 0xc9a040, 40); som('bum'); titulo('', '👊 TREMOR', 1);
  let n = 0; alvosVivos().slice().forEach(c => { if (c.caindo) return; const p = c.g.position, dy = Math.abs((p.y + (c.hy || 0)) - E.y); if (Math.hypot(p.x - E.x, p.z - E.z) < 8 && dy < 9) { c.cd = 0; derruba(c); n++; } }); if (n) aviso(`👊 O tremor atingiu ${n} ${n === 1 ? 'inimigo' : 'inimigos'}!`, 1.6); };
const atualizaColosso = dt => { if (tremorCd > 0) tremorCd -= dt;
  if (MUNDO !== 'colosso') return; const E = ctrlEnt(), dE = dtE; passoPouso(dt); const c = C12();
  bruM.children[1].rotation.y = Math.sin(tempo * .5) * .2; objs.semente.rotation.y += dt; pernas.forEach((p, i) => { p.a += dt * .02; p.g.position.set(Math.cos(p.a) * p.r, Math.abs(Math.sin(tempo * .8 + i)) * 4, Math.sin(p.a) * p.r - 40); p.g.children[i % 2].position.y = 60 + Math.max(0, Math.sin(tempo * 1.6 + i)) * 10; });
  const M = S.cap === 12 ? LISTA()[S.m] : null;
  const noCampo = Math.abs(E.x) < 34 && E.z < CAMPOP.z1 && E.z > CAMPOP.z2 && !J.bloq && !c.semente;
  if (M && M.id === 'campo' && Math.hypot(E.x - FLOR.x, E.z - (FLOR.z + 26)) < 6 && !c.campo) { c.campo = true; salvar(true); dialogo([['JohnJohn', 'Ufa… atravessamos! Olha o tamanho dessa flor!'], ['K7', '(o K7 aponta para máquinas voando em volta, com raios rosados sugando as pétalas)']], avanca); }
  if (noCampo || (M && M.id === 'coletores')) { pisadas.t = (pisadas.t || 0) - dE; if (pisadas.t < 0) { pisadas.t = noCampo ? .9 : 2.6; const x = E.x + (rnd() - .5) * 10 + (E.vel > 1 ? Math.sin(E.face) * 4 : 0), z = E.z + (rnd() - .5) * 10 + (E.vel > 1 ? Math.cos(E.face) * 4 : 0), y = hColosso(x, z);
    const anel = new T3.Mesh(new T3.RingGeometry(3.2, 3.8, 40), new T3.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .8, side: T3.DoubleSide, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.position.set(x, y + .08, z); scene.add(anel);
    const pe = malha(new T3.CylinderGeometry(3.6, 3.9, 30, 16), mat(0x5a4a6a, { roughness: .9 }), x, y + 60, z); scene.add(pe); pisadas.push({ x, z, y, anel, pe, t: 1.5 }); } }
  for (let i = pisadas.length - 1; i >= 0; i--) { const p = pisadas[i]; p.t -= dE; p.anel.material.opacity = .4 + Math.abs(Math.sin(tempo * 10)) * .5; p.pe.position.y = p.y + 15 + Math.max(0, p.t) / 1.5 * 45;
    if (p.t <= 0 && !p.caiu) { p.caiu = true; onda(new T3.Vector3(p.x, p.y + .3, p.z), 0xc9a040); explosao(new T3.Vector3(p.x, p.y + .5, p.z), 0x8a7a5a, 26); som('bum'); [J, K].forEach(a => { if ((a === J || k7Mundo.g.visible) && Math.hypot(a.x - p.x, a.z - p.z) < 3.8) { if (a === J && escudoT > 0) { aviso('🛡️ O escudo segurou a pisada!', 1); return; } if (a === J) J.energia = Math.max(0, J.energia - 20); else K.vida = Math.max(1, K.vida - 20); a.vy = 9; aviso('👣 Uma pisada gigante!', 1.3); } }); }
    if (p.t < -.6) { scene.remove(p.anel); scene.remove(p.pe); pisadas.splice(i, 1); } }
  inimU.forEach(o => { o.cd = Math.max(0, (o.cd || 0) - dt); if (o.tipoIni !== 'coletor' || o.caindo) return; o.fase += dE * .3; o.g.position.set(FLOR.x + Math.cos(o.fase) * 14, 8 + Math.sin(tempo * 2 + o.id) * .6, FLOR.z + Math.sin(o.fase) * 14); o.g.userData.rot.forEach(r => r.rotation.y += dE * 30);
    const a = o.g.position, b = new T3.Vector3(FLOR.x, florM.position.y + 30, FLOR.z), m = a.clone().add(b).multiplyScalar(.5); o.raio.position.copy(m); o.raio.scale.set(1, a.distanceTo(b), 1); o.raio.lookAt(b); o.raio.rotateX(Math.PI / 2);
    if (Math.hypot(E.x - a.x, E.z - a.z) < 24 && !J.bloq) { o.tiroT -= dE; if (o.tiroT < 0) { o.tiroT = 3; const s = new T3.Mesh(new T3.SphereGeometry(.22, 10, 8), new T3.MeshBasicMaterial({ color: 0xff2fd0 })); s.position.copy(a); scene.add(s); orbes.push({ m: s, v: new T3.Vector3(E.x, E.y + 1, E.z).sub(a).normalize().multiplyScalar(8), vida: 4 }); } } });
};


// ================= CAPÍTULOS 13 A 15 — A SEGUNDA SAGA: O UNIVERSO DO OVERLORD =================
// Daqui em diante o jogo fica MAIS DIFÍCIL: barra de vida própria, inimigos mais fortes e mais rápidos,
// missões com tempo e, se a vida acabar, você volta ao começo da missão (checkpoint).
const NOVOS = ['nihil', 'forja', 'trono'];
const novoMundo = () => NOVOS.includes(MUNDO);
const CAP_DE = { nihil: 13, forja: 14, trono: 15 }, POSK = { nihil: 'posN', forja: 'posF', trono: 'posT' }, CHAVE = { nihil: 'c13', forja: 'c14', trono: 'c15' };
const DIFICIL = () => !!S && S.cap >= 13 && novoMundo();
const PN = { x: 0, z: 92 }, PF = { x: 0, z: 95 }, PT = { x: 0, z: 96 };
const C13 = () => S.c13 || (S.c13 = novoC13());
const novoC13 = () => ({ pousou: false, pilares: [0, 0, 0], sent: [], prisao: false, astra: false, feito: false });
const C14 = () => S.c14 || (S.c14 = novoC14());
const novoC14 = () => ({ pousou: false, portao: false, fornalhas: [0, 0, 0, 0], ferr: [], titan: false, feito: false });
const C15 = () => S.c15 || (S.c15 = novoC15());
const novoC15 = () => ({ pousou: false, chegou: false, ancoras: [0, 0, 0, 0], overlord: false, feito: false });
const CN = () => MUNDO === 'nihil' ? C13() : MUNDO === 'forja' ? C14() : C15();
const fimCap13 = () => S.cap === 13 ? (C13().feito || MUNDO !== 'nihil') : S.cap === 14 ? (C14().feito || MUNDO !== 'forja') : (C15().feito || MUNDO !== 'trono');
const INIM13 = ['sentU', 'ferreiro', 'fornalha', 'titanF', 'sombraT', 'ancora', 'overT'];

// ----- vida, quedas, checkpoint e tempo -----
const VID = { j: 100, k: 100, calma: 0, quedaT: 0, timer: 0, timerOn: false, hud: null, escuro: null, avisoT: 0 };
const hudVida = () => { if (!VID.hud || !VID.hud.isConnected) { const d = document.createElement('div'); d.id = 'tVidaD'; d.style.cssText = 'position:absolute;right:12px;top:56px;z-index:6;display:none;gap:8px;align-items:center;padding:6px 14px;border-radius:999px;background:rgba(10,6,20,.75);border:1px solid rgba(255,80,120,.55);color:#fff;font:700 13px system-ui,sans-serif;pointer-events:none;white-space:nowrap'; wrap.appendChild(d); VID.hud = d;
  const e = document.createElement('div'); e.id = 'tEscuro'; e.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 35%,rgba(60,0,70,.75) 100%)'; wrap.appendChild(e); VID.escuro = e; } return VID.hud; };
const barra = (v, cor) => `<span style="display:inline-block;width:74px;height:9px;border-radius:5px;background:rgba(255,255,255,.15);overflow:hidden;vertical-align:middle"><span style="display:block;height:100%;width:${Math.max(0, Math.round(v))}%;background:${cor}"></span></span>`;
const desenhaHud = () => { const h = hudVida(); if (!DIFICIL()) { h.style.display = 'none'; VID.escuro.style.opacity = 0; return; } h.style.display = 'flex';
  const k7 = C2().k7real && !C2().falha && k7Mundo && k7Mundo.g.visible, tm = Math.max(0, VID.timer);
  const t = VID.timerOn ? `<span style="color:${tm < 15 ? '#ff6a6a' : '#ffd23f'}">⏱ ${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}</span>` : '';
  const html = `❤️ ${barra(VID.j, VID.j < 30 ? '#ff3a3a' : '#ff6a8a')}${k7 ? ` 🐒 ${barra(VID.k, '#ffc83c')}` : ''}${t}<span style="color:#c9b8ff;font-weight:600">DIFÍCIL · quedas ${S.quedas || 0}</span>`; if (h.innerHTML !== html) h.innerHTML = html; };
const danoD = (a, q, msg) => { if (!DIFICIL() || VID.quedaT > 0 || J.bloq) return; if (a === J && escudoT > 0) { aviso('🛡️ O escudo bloqueou!', 1); return; } if (S.poderes.includes('forja')) q = Math.round(q * .7);
  if (a === J) VID.j = Math.max(0, VID.j - q); else VID.k = Math.max(0, VID.k - q); VID.calma = 0; if (msg) aviso(msg, 1.2); som('bum');
  if (a === J && VID.j <= 0) nocaute('JohnJohn ficou sem vida.'); else if (a === K && VID.k <= 0) nocaute('O K7 ficou sem vida.'); };
const nocaute = msg => { if (VID.quedaT > 0 || !ativo) return; VID.quedaT = 99; VID.timerOn = false; S.quedas = (S.quedas || 0) + 1; J.bloq = true; som('bum'); const E = ctrlEnt(); explosao(new T3.Vector3(E.x, E.y + 1, E.z), 0xff3a6a, 40);
  titulo('VOCÊ CAIU', msg + ' Voltando ao começo da missão…', 2.3); setTimeout(voltaCheckpoint, 2700); };
const voltaCheckpoint = () => { if (!ativo) return; const cp = S.cp13; if (cp && cp.chave === CHAVE[MUNDO]) { S.m = cp.m; S.passo = cp.passo; S[cp.chave] = JSON.parse(cp.estado); S[cp.posK] = cp.pos; } S.local = MUNDO;
  try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 60); };
const marcaCheckpoint = () => { if (!DIFICIL() || CAP_DE[MUNDO] !== S.cap) return; let p = { x: J.x, z: J.z, face: J.face }; if (MUNDO === 'forja' && naLava(p.x, p.z)) p = { x: PF.x + 4.5, z: PF.z - 4.5, face: Math.PI };
  S.cp13 = { m: S.m, passo: S.passo, chave: CHAVE[MUNDO], estado: JSON.stringify(CN()), posK: POSK[MUNDO], pos: p }; };

// ----- peças comuns -----
let olhos13 = [], astraM = null, astraSeg = null, astraTiro = 0, cinzas = null, ondaP = 0;
const tiro13 = (de, alvo, cor, n, ab, vel = 11) => { for (let k = 0; k < n; k++) { const o = new T3.Mesh(new T3.SphereGeometry(.24, 10, 8), new T3.MeshBasicMaterial({ color: cor })); o.position.copy(de); scene.add(o); const v = alvo.clone().sub(de).normalize(); v.applyAxisAngle(new T3.Vector3(0, 1, 0), (k - (n - 1) / 2) * ab); orbes.push({ m: o, v: v.multiplyScalar(vel), vida: 5 }); } };
const anel13 = (de, cor, n, vel, desloc) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + desloc, o = new T3.Mesh(new T3.SphereGeometry(.26, 10, 8), new T3.MeshBasicMaterial({ color: cor })); o.position.copy(de); scene.add(o); orbes.push({ m: o, v: new T3.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(vel), vida: 6 }); } };
const peito = E => new T3.Vector3(E.x, E.y + 1, E.z);
// círculo de aviso no chão e, depois, o golpe (olho do Overlord, gêiser de fogo…)
const perigo13 = (x, z, t = 1.1, cor = 0xff2a4a, dano = 30, msg = '🔴 O Olho do Overlord te atingiu!') => { const y = hgt(x, z); const anel = new T3.Mesh(new T3.RingGeometry(2.1, 2.7, 36), new T3.MeshBasicMaterial({ color: cor, transparent: true, opacity: .8, side: T3.DoubleSide, depthWrite: false })); anel.rotation.x = -Math.PI / 2; anel.position.set(x, y + .1, z); scene.add(anel); olhos13.push({ x, z, y, anel, t, cor, dano, msg }); };
const atualizaPerigos = dE => { for (let i = olhos13.length - 1; i >= 0; i--) { const o = olhos13[i]; o.t -= dE; if (o.anel) o.anel.material.opacity = .35 + Math.abs(Math.sin(tempo * 12)) * .55;
  if (o.t <= 0 && !o.caiu) { o.caiu = true; scene.remove(o.anel); o.anel = null; o.raio = new T3.Mesh(new T3.CylinderGeometry(.9, 1.2, 60, 10, 1, true), new T3.MeshBasicMaterial({ color: o.cor, transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false })); o.raio.position.set(o.x, o.y + 30, o.z); scene.add(o.raio); explosao(new T3.Vector3(o.x, o.y + .4, o.z), o.cor, 22); onda(new T3.Vector3(o.x, o.y + .3, o.z), o.cor); som('bum');
    const E = ctrlEnt(); if (Math.hypot(E.x - o.x, E.z - o.z) < 2.7 && E.y < o.y + 3) { danoD(E, o.dano, o.msg); E.vy = 8; } }
  if (o.raio) o.raio.material.opacity = Math.max(0, .85 + o.t * 1.6); if (o.t < -.5) { if (o.raio) scene.remove(o.raio); if (o.anel) scene.remove(o.anel); olhos13.splice(i, 1); } } };
const astraMalha = () => { const g = new T3.Group(), arm = mat(0xdfe6f2, { metalness: .7, roughness: .3 }), esc = mat(0x2a3550, { metalness: .5, roughness: .4 }), pele = mat(0xe0b49a, { roughness: .6 }), luz = brilho(0x62d8ff, 2.2);
  const pe = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * .14, .9, 0); g.add(p); malha(new T3.CylinderGeometry(.11, .09, .9, 8), esc, 0, -.45, 0, p); malha(new T3.BoxGeometry(.16, .1, .28), arm, 0, -.86, .05, p); return p; });
  malha(new T3.CylinderGeometry(.2, .16, .62, 10), arm, 0, 1.22, 0, g); malha(new T3.BoxGeometry(.3, .05, .05), luz, 0, 1.32, .18, g); malha(new T3.BoxGeometry(.56, .12, .24), arm, 0, 1.52, 0, g);
  const br = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * .33, 1.5, 0); g.add(p); malha(new T3.CylinderGeometry(.06, .05, .62, 8), esc, 0, -.3, 0, p); return p; });
  const cab0 = malha(new T3.SphereGeometry(.12, 16, 14), pele, 0, 1.75, 0, g); cab0.scale.set(1, 1.15, 1); const ca = mat(0xe8ecff, { roughness: .45, metalness: .2 }); malha(new T3.SphereGeometry(.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), ca, 0, 1.77, -.01, g); const tr = malha(new T3.BoxGeometry(.2, .42, .06), ca, 0, 1.55, -.12, g); tr.rotation.x = .12; malha(new T3.BoxGeometry(.22, .035, .04), luz, 0, 1.79, .11, g);
  const esp = malha(new T3.CylinderGeometry(.035, .035, 1.15, 6), brilho(0x7ff0ff, 3), 0, -.75, .3, br[1]); esp.rotation.x = 1.25; g.userData = { pe, br, esp }; return g; };
const criaAstraSegue = () => { if (!astraM) { astraM = astraMalha(); scene.add(astraM); } const E = ctrlEnt(); astraSeg = { x: E.x - 2, z: E.z + 1.5, face: E.face }; astraM.position.set(astraSeg.x, hgt(astraSeg.x, astraSeg.z), astraSeg.z); };
const atualizaAstra = (dt, dE) => { if (!astraSeg || !astraM) return; const E = ctrlEnt(), a = E.face + .7, tx = E.x + Math.sin(a) * 3.2, tz = E.z + Math.cos(a) * 3.2, dx = tx - astraSeg.x, dz = tz - astraSeg.z, d = Math.hypot(dx, dz);
  let vel = 0; if (d > 30) { astraSeg.x = tx; astraSeg.z = tz; } else if (d > .6) { vel = Math.min(9.5, d * 2.2); astraSeg.x += dx / d * vel * dt; astraSeg.z += dz / d * vel * dt; astraSeg.face = Math.atan2(dx, dz); } else astraSeg.face = lerp(astraSeg.face, E.face, dt * 3);
  astraM.position.set(astraSeg.x, chaoEm(astraSeg.x, astraSeg.z, astraM.position.y + 1), astraSeg.z); astraM.rotation.y = astraSeg.face; const u = astraM.userData, f = vel > .5 ? Math.sin(tempo * 11) * .7 : 0; u.pe[0].rotation.x = f; u.pe[1].rotation.x = -f; u.br[0].rotation.x = -f * .6;
  // a Astra ajuda: um raio de luz a cada poucos segundos (fraco: o trabalho pesado é seu)
  astraTiro -= dE; if (astraTiro < 0 && !J.bloq) { astraTiro = 4.2; const alvo = alvosVivos().filter(c => !c.caindo && INIM13.includes(c.tipoIni) && Math.hypot(c.g.position.x - astraSeg.x, c.g.position.z - astraSeg.z) < 16).sort((p, q) => p.g.position.distanceToSquared(astraM.position) - q.g.position.distanceToSquared(astraM.position))[0];
    if (alvo) { const de = astraM.position.clone().setY(astraM.position.y + 1.3), para = alvo.g.position.clone().setY(alvo.g.position.y + (alvo.hy || 1)); const r = new T3.Mesh(new T3.CylinderGeometry(.07, .07, de.distanceTo(para), 6), new T3.MeshBasicMaterial({ color: 0x9ff4ff, transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false })); r.position.copy(de).add(para).multiplyScalar(.5); r.lookAt(para); r.rotateX(Math.PI / 2); scene.add(r); setTimeout(() => scene.remove(r), 180); u.br[1].rotation.x = -1.4; setTimeout(() => { if (u.br[1]) u.br[1].rotation.x = 0; }, 300); som('tiro'); alvo.cd = 0; derruba(alvo); } } };
const ninhoNave = (P, hf) => { const nv = naveMalha(); Object.values(nv.userData.p).forEach(x => x.visible = true); nv.position.set(P.x, hf(P.x, P.z), P.z); nv.rotation.y = -.6; scene.add(nv); naveO = { g: nv, base: nv.position.y }; colisores.push({ x: P.x, z: P.z, r: 2.2 });
  montarComuns(); extras = [{ nomeScan: 'Painel de navegação', semScan: true, pos: () => [P.x + 3.2, P.z - 1], raio: 2, cond: () => !pousoCena, feito: () => false, rotulo: () => 'Painel de navegação (viajar)', acao: painelNav }]; };

// ================= CAPÍTULO 13 — NIHIL, O UNIVERSO DO OVERLORD =================
// Aqui a escuridão é viva: fora da luz, ela drena a vida. Os Pilares de Luz e as chamas azuis são os únicos lugares seguros.
const PIL13 = [{ x: -58, z: 34 }, { x: 58, z: 26 }, { x: 0, z: -24 }], PRIS = { x: 0, z: -78 };
const BRASAS = [[0, 72], [-18, 60], [-36, 48], [18, 58], [36, 44], [-34, 14], [32, 8], [0, 22], [0, 2], [-8, -44], [8, -56], [0, -64]];
const FUGA13 = [[-6, -40], [9, -8], [-9, 30], [7, 62]];
const hNihil = (x, z) => { let h = 1.6 * Math.sin(x * .03) * Math.cos(z * .027) + .6 * Math.sin(x * .09 + z * .05) + .25 * Math.sin(x * .31) * Math.cos(z * .27); const dp = Math.hypot(x - PRIS.x, z - PRIS.z); if (dp < 30) h = lerp(h, -.4, clamp(1 - (dp - 20) / 10, 0, 1)); const db = Math.hypot(x, z); if (db > 140) h += (db - 140) * .5; return h; };
const MISSOES13 = [
  { id: 'pilares', nome: 'Os Pilares de Luz', passos: [{ txt: 'A escuridão <b>drena sua vida</b>: ande de luz em luz e acenda os <b>3 Pilares de Luz</b>. Cada um tem 3 Sentinelas', alvo: null }] },
  { id: 'prisao', nome: 'A Prisão das Sombras', passos: [{ txt: 'A luz dos pilares mostrou uma prisão ao norte. Abra o <b>portão</b> (decore as runas!)', alvo: [PRIS.x, PRIS.z + 10], raio: 3.2, usar: true, rotulo: 'Abrir o portão (runas)' }] },
  { id: 'astra', nome: 'A prisioneira', passos: [{ txt: 'Tem alguém presa lá dentro. Fale com ela', alvo: [PRIS.x, PRIS.z + 1.6], raio: 3, usar: true, rotulo: 'Falar com a prisioneira' }] },
  { id: 'fuga', nome: 'Fuga do Olho', tempo: 45, passos: [{ txt: 'A prisão está desabando! Volte para a <b>nave</b> com a Astra antes do tempo acabar. Fuja dos <b>círculos vermelhos</b>', alvo: [PN.x, PN.z] }] },
];
let sent13 = [], pilM = [], portaM = null, portaCol = [];
const sentUMalha = () => { const g = new T3.Group(), m = mDark(0x1a1424, { metalness: .7, roughness: .25 }); const c = malha(new T3.OctahedronGeometry(.9, 0), m, 0, 2.2, 0, g); c.scale.set(.7, 1.8, .7);
  const an = malha(new T3.TorusGeometry(1.05, .07, 6, 24), brilho(0x8a2aff, 1.6), 0, 2.2, 0, g); an.rotation.x = Math.PI / 2; malha(new T3.SphereGeometry(.22, 12, 10), brilho(0xff2a4a, 3), 0, 2.7, .5, g); g.userData.an = an; return g; };
const montarNihil = () => {
  chaoMundo(hNihil, (x, z, c) => { const n = .5 + .5 * Math.sin(x * .17) * Math.cos(z * .15); c.setRGB(.15 + n * .05, .12 + n * .04, .19 + n * .06); }, { r: .95 });
  const em = mDark(0x17121f, { roughness: .5 }), eg = new T3.ConeGeometry(1.4, 14, 5, 1); eg.translate(0, 7, 0);
  const N = 170, ei = new T3.InstancedMesh(eg, em, N), d = new T3.Object3D(); let n = 0;
  for (let i = 0; i < N * 5 && n < N; i++) { const x = (rnd() - .5) * 280, z = (rnd() - .5) * 280; if (Math.hypot(x - PN.x, z - PN.z) < 18 || Math.hypot(x - PRIS.x, z - PRIS.z) < 26 || PIL13.some(p => Math.hypot(x - p.x, z - p.z) < 14) || BRASAS.some(b => Math.hypot(x - b[0], z - b[1]) < 8) || Math.abs(x) < 10) continue;
    d.position.set(x, hNihil(x, z) - .5, z); d.rotation.set((rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .3); const s = .5 + rnd() * 1.1; d.scale.set(s, s * (.6 + rnd()), s); d.updateMatrix(); ei.setMatrixAt(n++, d.matrix); colisores.push({ x, z, r: 1.2 * s }); }
  ei.count = n; ei.castShadow = true; scene.add(ei);
  const pg = new T3.BufferGeometry(), pa = new Float32Array(1400 * 3); for (let i = 0; i < 1400; i++) { pa[i * 3] = (rnd() - .5) * 260; pa[i * 3 + 1] = rnd() * 26; pa[i * 3 + 2] = (rnd() - .5) * 260; } pg.setAttribute('position', new T3.BufferAttribute(pa, 3));
  cinzas = new T3.Points(pg, new T3.PointsMaterial({ color: 0xb48cff, size: .22, transparent: true, opacity: .55, depthWrite: false })); scene.add(cinzas);
  // o Olho do Overlord no céu
  const olho = new T3.Group(); olho.position.set(0, 150, -330); scene.add(olho); malha(new T3.SphereGeometry(40, 32, 20), new T3.MeshBasicMaterial({ color: 0x2a0010, fog: false }), 0, 0, 0, olho); malha(new T3.SphereGeometry(22, 32, 20), new T3.MeshBasicMaterial({ color: 0xff2a4a, fog: false }), 0, 0, 24, olho); malha(new T3.SphereGeometry(9, 24, 16), new T3.MeshBasicMaterial({ color: 0x080006, fog: false }), 0, 0, 40, olho); objs.olhoN = olho;
  // chamas azuis: os únicos lugares seguros no caminho
  BRASAS.forEach(([x, z]) => { const y = hNihil(x, z), g = new T3.Group(); g.position.set(x, y, z); scene.add(g); malha(new T3.CylinderGeometry(.25, .4, 1.4, 8), mDark(0x2a2433), 0, .7, 0, g); const f = malha(new T3.IcosahedronGeometry(.42, 0), brilho(0x62d8ff, 3), 0, 1.75, 0, g); g.userData.f = f; anim.push(t => { f.scale.setScalar(1 + Math.sin(t * 7 + x) * .15); f.rotation.y = t * 2; });
    const chao = new T3.Mesh(new T3.CircleGeometry(7, 40), new T3.MeshBasicMaterial({ color: 0x2a6a9a, transparent: true, opacity: .22, blending: T3.AdditiveBlending, depthWrite: false })); chao.rotation.x = -Math.PI / 2; chao.position.set(x, y + .12, z); scene.add(chao); colisores.push({ x, z, r: .5 }); });
  // os três Pilares de Luz
  pilM = PIL13.map(p => { const y = hNihil(p.x, p.z), g = new T3.Group(); g.position.set(p.x, y, p.z); scene.add(g); malha(new T3.CylinderGeometry(1.8, 2.2, 1.2, 10), mDark(0x221c2c), 0, .6, 0, g); malha(new T3.CylinderGeometry(.7, .9, 9, 8), mDark(0x2c2638), 0, 5.5, 0, g);
    const cr = malha(new T3.OctahedronGeometry(1.2, 0), new T3.MeshStandardMaterial({ color: 0x444455, emissive: 0x223344, emissiveIntensity: .3, roughness: .2, flatShading: true }), 0, 11.2, 0, g);
    const luz = new T3.Mesh(new T3.CircleGeometry(16, 48), new T3.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .2, blending: T3.AdditiveBlending, depthWrite: false })); luz.rotation.x = -Math.PI / 2; luz.position.set(p.x, y + .14, p.z); luz.visible = false; scene.add(luz); colisores.push({ x: p.x, z: p.z, r: 2.2 }); return { g, cr, luz }; });
  // a Prisão das Sombras: grades em círculo e um portão
  const yp = hNihil(PRIS.x, PRIS.z), gm = mDark(0x120e18, { metalness: .8 }), gb = new T3.CylinderGeometry(.18, .18, 9, 6);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < .38) continue; const x = PRIS.x + Math.cos(a) * 7, z = PRIS.z + Math.sin(a) * 7; malha(gb, gm, x, yp + 4.5, z, scene); colisores.push({ x, z, r: .8 }); }
  const teto = malha(new T3.TorusGeometry(7, .4, 8, 48), brilho(0x8a2aff, 1.2), PRIS.x, yp + 9, PRIS.z, scene); teto.rotation.x = Math.PI / 2;
  malha(new T3.CylinderGeometry(4, 4.5, .4, 24), brilho(0x6a1aa0, .8), PRIS.x, yp + .2, PRIS.z, scene);
  portaM = malha(new T3.BoxGeometry(5.6, 8, .4), new T3.MeshStandardMaterial({ color: 0x2a0a3a, emissive: 0x8a2aff, emissiveIntensity: .8, transparent: true, opacity: .75 }), PRIS.x, yp + 4, PRIS.z + 7, scene);
  portaCol = [-1.8, 0, 1.8].map(dx => ({ x: PRIS.x + dx, z: PRIS.z + 7, r: 1 })); portaCol.forEach(c => colisores.push(c));
  astraM = astraMalha(); astraM.position.set(PRIS.x, yp + .4, PRIS.z - 1); scene.add(astraM);
  ninhoNave(PN, hNihil);
  extras = extras.concat(PIL13.map((p, i) => ({ nomeScan: 'Pilar de Luz', pos: () => [p.x, p.z + 3.4], raio: 3, cond: () => S.cap === 13 && MUNDO === 'nihil' && LISTA()[S.m] && LISTA()[S.m].id === 'pilares', feito: () => !!C13().pilares[i],
    rotulo: () => sent13.some(s => s.f === i && !s.caindo) ? 'As Sentinelas protegem o pilar' : 'Acender o Pilar de Luz', acao: () => acendePilar(i) })));
};
const acendeVisual = i => { const p = pilM[i]; p.cr.material.color.set(0xffe6a0).convertSRGBToLinear(); p.cr.material.emissive.set(0xffc850).convertSRGBToLinear(); p.cr.material.emissiveIntensity = 2.6; p.luz.visible = true; };
const acendePilar = i => { if (sent13.some(s => s.f === i && !s.caindo)) { aviso('Derrube as <b>3 Sentinelas</b> que guardam este pilar.', 2.2); return; } C13().pilares[i] = 1; acendeVisual(i); som('trans'); explosao(pilM[i].cr.getWorldPosition(new T3.Vector3()), 0xffe6a0, 50); salvar(true); atualizaObjetivo();
  const n = C13().pilares.filter(Boolean).length; titulo('PILAR ACESO', `${n} de 3`, 2.2);
  if (n >= 3) dialogo([['JohnJohn', 'Os três pilares estão acesos! Olha: os raios de luz apontam todos para o mesmo lugar.'], ['K7', '(o K7 aponta para o norte: uma gaiola de sombras gigante, com alguém lá dentro)'], ['JohnJohn', 'Uma prisão… e tem uma pessoa presa! Vamos tirar ela de lá.']], avanca); };
const criaSent13 = () => { sent13 = []; PIL13.forEach((p, f) => { if (C13().pilares[f]) return; for (let k = 0; k < 3; k++) { const id = f * 3 + k; if (C13().sent.includes(id)) continue; const g = sentUMalha(), a = k / 3 * Math.PI * 2;
  g.position.set(p.x + Math.cos(a) * 7, hNihil(p.x, p.z), p.z + Math.sin(a) * 7); scene.add(g); linearizar(g); const o = { g, tipoIni: 'sentU', id, f, ax: p.x, az: p.z, r: 7, caindo: false, hp: 3, fase: a, tiroT: 1 + k * .5, hy: 2.2, hr: 1.4, cd: 0 }; sent13.push(o); inimU.push(o); } }); };
const criaFuga13 = () => { FUGA13.forEach(([x, z], i) => { const g = sentUMalha(); g.position.set(x, hNihil(x, z), z); scene.add(g); linearizar(g); const o = { g, tipoIni: 'sentU', id: 100 + i, f: -1, ax: x, az: z, r: 2.5, caindo: false, hp: 3, fase: i, tiroT: 1 + i * .3, hy: 2.2, hr: 1.4, cd: 0 }; sent13.push(o); inimU.push(o); }); };
// tranca de runas: decorar a sequência (fica mais longa se você errar)
const RUNAS = ['☽', '✦', '⟁', '◈', '☉', '⚚'];
let runasTok = null;
const runasPuzzle = ok => { let seq = [], pos = 0, tam = 5;
  const nova = () => { seq = Array.from({ length: tam }, () => Math.floor(rnd() * 6)); pos = 0; window.__eternumRunas = seq.slice(); mostra(); };
  const mostra = () => { const tok = runasTok = {}; cartao(`<div class="cap">PRISÃO DAS SOMBRAS · TRANCA</div><h2>🔮 Decore as runas</h2><p style="color:#bbb">Elas somem em 3 segundos. Depois, toque nelas na mesma ordem.</p><div style="font:700 46px serif;letter-spacing:16px;margin:20px 0;color:#c9b8ff">${seq.map(i => RUNAS[i]).join('')}</div><button class="t-btn g" id="tpX">Sair</button>`); $('tpX').onclick = () => { runasTok = null; fechaCartao(); }; setTimeout(() => { if (runasTok === tok && ativo) pede(); }, 3000); };
  const pede = () => { cartao(`<div class="cap">PRISÃO DAS SOMBRAS · TRANCA</div><h2>🔮 Qual era a ordem?</h2><p style="color:#bbb">${'●'.repeat(pos)}${'○'.repeat(seq.length - pos)}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0">${RUNAS.map((r, i) => `<button class="t-btn g" data-r="${i}" style="font:700 32px serif;margin:0;padding:10px">${r}</button>`).join('')}</div><button class="t-btn g" id="tpX">Sair</button>`);
    $('tpX').onclick = () => { runasTok = null; fechaCartao(); }; ui.tCardC.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = +b.dataset.r; if (r === seq[pos]) { pos++; som('ping'); if (pos >= seq.length) { runasTok = null; fechaCartao(); ok(); } else pede(); } else { som('bum'); VID.j = Math.max(1, VID.j - 15); tam = Math.min(7, tam + 1); aviso(`⚡ Runa errada! A tranca deu um choque (−15 ❤️) e a sequência ficou com ${tam} runas.`, 3); nova(); } }); };
  nova(); };
const abrePrisao = () => { C13().prisao = true; if (portaM) { scene.remove(portaM); portaM = null; } colisores = colisores.filter(c => !portaCol.includes(c)); };
const usarPasso13 = M => { const c13 = S.cap === 13 ? C13() : null, c14 = S.cap === 14 ? C14() : null;
  if (c13 && M.id === 'prisao') return runasPuzzle(() => { abrePrisao(); salvar(true); som('trans'); explosao(new T3.Vector3(PRIS.x, hNihil(PRIS.x, PRIS.z) + 3, PRIS.z + 7), 0x8a2aff, 60); dialogo([['JohnJohn', 'O portão abriu!'], ['???', '(uma voz lá de dentro) …Quem está aí? Se forem mais sombras, podem ir embora.']], avanca); });
  if (c13 && M.id === 'astra') return dialogo([
    ['???', '…Vocês não são sombras. Têm cheiro de terra e de cereal.'], ['JohnJohn', 'Eu sou JohnJohn. E esse grandão é o K7. Viemos atrás do Overlord.'],
    ['Astra', 'Eu sou Astra. Guerreira de um tempo que ainda não aconteceu.'], ['Astra', 'No meu futuro, o Overlord já juntou a Ampulheta inteira. Eu voltei para impedir… e ele me prendeu aqui, no universo dele.'],
    ['K7', '(o K7 segura as correntes de sombra com as luvas e elas se desfazem como fumaça)'], ['Astra', 'Que força! Ninguém nunca conseguiu quebrar essas correntes.'],
    ['Astra', 'Escutem: quando as correntes quebram, o Olho percebe. Esta prisão vai desabar e ele vai mandar raios em tudo que se mexe.'], ['JohnJohn', 'Então corre com a gente! A nave está lá no sul. Fica perto de mim que a sua luz ajuda no escuro.']],
    () => { c13.astra = true; salvar(true); criaAstraSegue(); titulo('ASTRA', 'A guerreira do futuro entrou para o time', 3); avanca(); });
};
const concluiCap13 = () => { const c = C13(); VID.timerOn = false; c.feito = true; olhos13.forEach(o => { if (o.anel) scene.remove(o.anel); if (o.raio) scene.remove(o.raio); }); olhos13 = []; salvar(true);
  dialogo([['Astra', '(Astra respira fundo encostada na nave) Vocês… voltaram para me buscar. No meu futuro, ninguém voltava.'], ['JohnJohn', 'Aqui ninguém fica para trás. Nem pelúcia, nem guerreira do futuro.'],
    ['Astra', 'Então fiquem com isto: a Luz de Astra. Ela entra nos tiros de vocês e racha a armadura das criaturas do Overlord.'], ['Astra', 'O exército dele nasce numa forja de lava. E quem toma conta dela… vocês já conhecem.'], ['JohnJohn', 'O Titan.']],
    () => { ganha('poder', 'luzAstra', ' Automático: seus golpes às vezes causam dano dobrado nas criaturas do Overlord.'); setTimeout(() => { som('ok'); cartao(`<div class="cap">CAPÍTULO 13 CONCLUÍDO · A SEGUNDA SAGA</div><h2>Nihil — o Universo do Overlord</h2><ul>
    <li><i>👁️</i><b>Novo universo:</b> uma escuridão viva que drena a vida. Vocês andaram de luz em luz.</li>
    <li><i>⚔️</i><b>Astra</b>, a guerreira do futuro, foi libertada e agora luta ao lado de vocês.</li>
    <li><i>✨</i><b>Novo poder:</b> Luz de Astra (automático).</li>
    <li><i>💀</i><b>Quedas neste capítulo:</b> ${S.quedas || 0}. A partir daqui o jogo é mais difícil.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 14 — A Forja de Titan.</li></ul>
    <button class="t-btn" id="tc14">🌋 Ir para a Forja de Titan (Capítulo 14)</button><button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
      $('tc14').onclick = iniciaCap14; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); }, 3800); }); };
const atualizaNihil = (dt, dE) => { const E = ctrlEnt(), c = C13(); if (cinzas) { cinzas.rotation.y += dt * .01; cinzas.position.y = Math.sin(tempo * .3) * 1.5; } if (objs.olhoN) objs.olhoN.lookAt(E.x, E.y, E.z);
  pilM.forEach((p, i) => { p.cr.rotation.y += dt * (c.pilares[i] ? 1.2 : .2); });
  if (astraM && !astraSeg) { astraM.rotation.y = Math.sin(tempo * .5) * .3; }
  const M = S.cap === 13 ? LISTA()[S.m] : null;
  // escuridão viva: fora da luz, a vida cai
  const luz = Math.hypot(E.x - PN.x, E.z - PN.z) < 15 || c.pilares.some((a, i) => a && Math.hypot(E.x - PIL13[i].x, E.z - PIL13[i].z) < 16) || BRASAS.some(b => Math.hypot(E.x - b[0], E.z - b[1]) < 7) || (astraSeg && Math.hypot(E.x - astraSeg.x, E.z - astraSeg.z) < 10) || Math.hypot(E.x - PRIS.x, E.z - PRIS.z) < 8;
  const drena = S.cap === 13 && !c.feito && !luz && !J.bloq && !pousoCena; VID.escuro.style.opacity = drena ? 1 : 0;
  if (drena) { if (E === J) VID.j -= dt * 4; else VID.k -= dt * 4; VID.calma = 0; VID.avisoT -= dt; if (VID.avisoT < 0) { VID.avisoT = 6; aviso('🌑 A escuridão está drenando sua vida — volte para perto de uma <b>luz</b>!', 2.4); } if (VID.j <= 0 || VID.k <= 0) nocaute('A escuridão venceu.'); }
  if (M && M.id === 'fuga' && !c.feito) { olhos13.t = (olhos13.t || 0) - dE; if (olhos13.t < 0) { olhos13.t = .85; const v = E.vel || 0; perigo13(E.x + Math.sin(E.face) * v * .9 + (rnd() - .5) * 4, E.z + Math.cos(E.face) * v * .9 + (rnd() - .5) * 4, 1.05); }
    if (Math.hypot(E.x - PN.x, E.z - PN.z) < 8 && !J.bloq) concluiCap13(); }
  sent13.forEach(o => { if (o.caindo) return; o.fase += dE * .45; const x = o.ax + Math.cos(o.fase) * o.r, z = o.az + Math.sin(o.fase) * o.r; o.g.position.set(x, hNihil(x, z) + Math.sin(tempo * 2 + o.id) * .3, z); o.g.rotation.y = Math.atan2(E.x - x, E.z - z); o.g.userData.an.rotation.z += dE * 3;
    if (Math.hypot(E.x - x, E.z - z) < 28 && !J.bloq) { o.tiroT -= dE; if (o.tiroT < 0) { o.tiroT = 1.7; tiro13(o.g.position.clone().setY(o.g.position.y + 2.6), peito(E), 0xff2a4a, 3, .2, 11); som('tiro'); } } }); };

// ================= CAPÍTULO 14 — A FORJA DE TITAN =================
// Rios de lava, gêiseres de fogo e as fornalhas onde o exército de ferro do Overlord é fabricado.
const FORN = [{ x: -55, z: -42 }, { x: 55, z: -42 }, { x: -30, z: -98 }, { x: 30, z: -98 }], ARENA = { x: 0, z: -64 }, PORTAO = { x: 0, z: -16 };
const RIOS = [{ c: x => 55 + 6 * Math.sin(x * .06), hw: 5, pontes: [-40, 35] }, { c: x => 12 + 7 * Math.sin(x * .045 + 1), hw: 6, pontes: [-62, 8, 66] }];
const rioDe = (x, z) => { for (const r of RIOS) { const d = Math.abs(z - r.c(x)); if (d < r.hw + 1.5) return { r, d }; } return null; };
const naPonte = (x, r) => r.pontes.some(px => Math.abs(x - px) < 2.6);
const naLava = (x, z) => { const q = rioDe(x, z); return !!q && q.d < q.r.hw && !naPonte(x, q.r); };
const hForja = (x, z) => { let h = 1.1 * Math.sin(x * .04) * Math.cos(z * .035) + .5 * Math.sin(x * .13 + z * .09); const q = rioDe(x, z); if (q) { const k = clamp(1 - (q.d - q.r.hw + 1.5) / 3, 0, 1); h = naPonte(x, q.r) ? lerp(h, .6, k) : lerp(h, -1.6, k); }
  const da = Math.hypot(x - ARENA.x, z - ARENA.z); if (da < 26) h = lerp(h, 0, clamp(1 - (da - 20) / 6, 0, 1)); const db = Math.hypot(x, z); if (db > 140) h += (db - 140) * .5; return h; };
const MISSOES14 = [
  { id: 'lava', nome: 'Os Rios de Lava', passos: [{ txt: 'Atravesse os <b>rios de lava</b> pelas <b>pontes de pedra</b> até o portão da Forja. Cuidado com os <b>gêiseres</b>!', alvo: [PORTAO.x, PORTAO.z] }] },
  { id: 'fornalhas', nome: 'As Fornalhas', tempo: 200, passos: [{ txt: 'Destrua as <b>4 Fornalhas</b> antes que o Exército de Ferro fique pronto. Primeiro derrube os <b>Ferreiros</b> de cada uma', alvo: null }] },
  { id: 'titan', nome: 'Titan Forjado', passos: [{ txt: 'Derrote o <b>Titan Forjado</b>: ele só fica vulnerável quando para <b>cansado</b> depois da investida. Pule as ondas de choque!', alvo: [ARENA.x, ARENA.z] }] },
];
let fornM = [], ferrL = [], titanF = null, lavaM = [], lavaT = 0, geiserT = 0;
const fornalhaMalha = () => { const g = new T3.Group(), fe = mDark(0x2a2420, { metalness: .7, roughness: .4 }); malha(new T3.CylinderGeometry(2.4, 2.8, 4, 12), fe, 0, 2, 0, g); malha(new T3.ConeGeometry(2.4, 2.4, 12), fe, 0, 5.2, 0, g); malha(new T3.CylinderGeometry(.5, .6, 4, 8), fe, 0, 7.4, 0, g);
  const nuc = malha(new T3.SphereGeometry(1.1, 18, 12), brilho(0xff6a1a, 3), 0, 2.4, 1.9, g); const boca = malha(new T3.TorusGeometry(1.2, .2, 8, 20), brilho(0xffaa3a, 2), 0, 2.4, 2.4, g); g.userData = { nuc, boca }; return g; };
const montarForja = () => {
  chaoMundo(hForja, (x, z, c) => { const n = .5 + .5 * Math.sin(x * .19) * Math.cos(z * .17); c.setRGB(.17 + n * .05, .14 + n * .04, .13 + n * .04); const q = rioDe(x, z); if (q && !naPonte(x, q.r)) { const k = clamp(1 - (q.d - q.r.hw) / 1.6, 0, 1); c.lerp(new T3.Color(.9, .3, .05), k * .6); } }, { r: .9 });
  // rios de lava (faixas brilhantes) e pontes de pedra
  RIOS.forEach(r => { const pts = [], idx = []; let n = 0; for (let x = -170; x <= 170; x += 3) { const zc = r.c(x); pts.push(x, -1.05, zc - r.hw, x, -1.05, zc + r.hw); if (n) idx.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2); n++; }
    const gg = new T3.BufferGeometry(); gg.setAttribute('position', new T3.Float32BufferAttribute(pts, 3)); gg.setIndex(idx); gg.computeVertexNormals(); const lm = new T3.Mesh(gg, new T3.MeshBasicMaterial({ color: 0xff5a1a, side: T3.DoubleSide })); scene.add(lm); lavaM.push(lm);
    r.pontes.forEach(px => { const zc = r.c(px), inc = Math.atan((r.c(px + 1) - r.c(px - 1)) / 2); const p = malha(new T3.BoxGeometry(5.2, .7, r.hw * 2 + 3.5), mat(0x5a5048, { roughness: .95, flatShading: true }), px, .28, zc, scene); p.rotation.y = -inc * .0; [-1, 1].forEach(s => malha(new T3.BoxGeometry(.4, .9, r.hw * 2 + 3), mat(0x3a332c), px + s * 2.5, .9, zc, scene)); }); });
  // rochas e espigões
  const rm = mat(0x2a2320, { roughness: .9, flatShading: true }), rg = new T3.DodecahedronGeometry(2, 0), N = 120, ri = new T3.InstancedMesh(rg, rm, N), d = new T3.Object3D(); let n = 0;
  for (let i = 0; i < N * 5 && n < N; i++) { const x = (rnd() - .5) * 270, z = (rnd() - .5) * 270; if (rioDe(x, z) || Math.hypot(x - PF.x, z - PF.z) < 16 || Math.hypot(x - ARENA.x, z - ARENA.z) < 28 || FORN.some(f => Math.hypot(x - f.x, z - f.z) < 12) || Math.hypot(x - PORTAO.x, z - PORTAO.z) < 12 || Math.abs(x) < 6) continue;
    const s = .6 + rnd() * 1.4; d.position.set(x, hForja(x, z) + s * .4, z); d.rotation.set(rnd(), rnd() * 6, rnd()); d.scale.set(s, s * (.7 + rnd() * .8), s); d.updateMatrix(); ri.setMatrixAt(n++, d.matrix); colisores.push({ x, z, r: 1.8 * s }); }
  ri.count = n; ri.castShadow = true; scene.add(ri);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, x = Math.cos(a) * 230, z = Math.sin(a) * 230; malha(new T3.ConeGeometry(40, 70, 10), mat(0x1e1816, { roughness: 1 }), x, 30, z, scene); malha(new T3.SphereGeometry(9, 12, 8), new T3.MeshBasicMaterial({ color: 0xff6a1a }), x, 64, z, scene); }
  // o portão da Forja
  const yP = hForja(PORTAO.x, PORTAO.z); [-1, 1].forEach(s => { malha(new T3.BoxGeometry(3, 14, 3), mDark(0x2a2420), PORTAO.x + s * 8, yP + 7, PORTAO.z, scene); colisores.push({ x: PORTAO.x + s * 8, z: PORTAO.z, r: 2.2 }); });
  malha(new T3.BoxGeometry(19, 2.4, 3), mDark(0x2a2420), PORTAO.x, yP + 14.5, PORTAO.z, scene); malha(new T3.BoxGeometry(10, .6, .4), brilho(0xff6a1a, 2), PORTAO.x, yP + 14.5, PORTAO.z + 1.6, scene);
  const an = malha(new T3.TorusGeometry(20, .35, 8, 64), brilho(0xff6a1a, 1.4), ARENA.x, hForja(ARENA.x, ARENA.z) + .15, ARENA.z, scene); an.rotation.x = Math.PI / 2;
  fornM = FORN.map(f => { const g = fornalhaMalha(); g.position.set(f.x, hForja(f.x, f.z), f.z); g.rotation.y = Math.atan2(PORTAO.x - f.x, PORTAO.z - f.z); scene.add(g); colisores.push({ x: f.x, z: f.z, r: 2.8 }); return g; });
  ninhoNave(PF, hForja);
};
const fornalhaApagada = i => { const g = fornM[i]; if (!g) return; g.userData.nuc.material = mat(0x1a1410); g.userData.boca.material = mat(0x2a2420); g.rotation.z = .06; };
const criaFornalhas = () => { ferrL = []; FORN.forEach((f, i) => { if (C14().fornalhas[i]) return; const fo = { g: fornM[i], tipoIni: 'fornalha', id: i, caindo: false, hp: 5, hy: 2.4, hr: 2.8, cd: 0, invul: true, tiroT: 2 + i * .4 }; inimU.push(fo);
  for (let k = 0; k < 2; k++) { const id = i * 2 + k; if (C14().ferr.includes(id)) continue; const g = droneMalha(1.15, 0x3a2a1a); g.position.set(f.x + 6, 5, f.z); scene.add(g); linearizar(g); const o = { g, tipoIni: 'ferreiro', id, f: i, caindo: false, hp: 2, fase: k * Math.PI, tiroT: 1.2 + k * .6, hy: 0, hr: 1.5, cd: 0 }; ferrL.push(o); inimU.push(o); } }); };
const titanFMalha = () => { const g = titanMalha(); g.scale.setScalar(1.5); g.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity > 1) { o.material = o.material.clone(); o.material.emissiveIntensity = 3; } }); return g; };
const criaTitanF = () => { if (titanF || C14().titan) return; const g = titanFMalha(); g.position.set(ARENA.x, hForja(ARENA.x, ARENA.z), ARENA.z - 8); scene.add(g); linearizar(g);
  const lg = new T3.Group(), lb = new T3.Mesh(new T3.BoxGeometry(2.8, .06, 1), new T3.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: .55, depthWrite: false })); lg.add(lb); lg.visible = false; scene.add(lg);
  const ond = new T3.Mesh(new T3.RingGeometry(.92, 1, 64), new T3.MeshBasicMaterial({ color: 0xffaa3a, transparent: true, opacity: .9, side: T3.DoubleSide, depthWrite: false })); ond.rotation.x = -Math.PI / 2; ond.visible = false; scene.add(ond);
  titanF = { g, tipoIni: 'titanF', caindo: false, hp: 8, hy: 4.5, hr: 3.2, cd: 0, invul: true, estado: 'segue', t: 0, dir: new T3.Vector3(), slamCd: 3, lg, lb, ond, ondR: 0, ondOn: false, bateu: false }; inimU.push(titanF); titulo('TITAN FORJADO', 'Refeito no fogo da Forja', 3); };
const atualizaForja = (dt, dE) => { const E = ctrlEnt(), c = C14(); lavaT += dt; lavaM.forEach(m => m.material.color.setHSL(.025 + Math.sin(lavaT * 2) * .012, 1, .4 + Math.sin(lavaT * 3) * .05));
  fornM.forEach((g, i) => { if (!c.fornalhas[i]) { g.userData.nuc.scale.setScalar(1 + Math.sin(tempo * 6 + i) * .12); if (rnd() < .2) faisca(g.position.x + (rnd() - .5), g.position.y + 9.5, g.position.z + (rnd() - .5), 0xff8a3a, .9); } });
  const M = S.cap === 14 ? LISTA()[S.m] : null;
  // lava queima quem pisa nela (pular por cima é seguro)
  if (S.cap === 14 && !c.feito && !J.bloq && !pousoCena && naLava(E.x, E.z) && E.y < hForja(E.x, E.z) + .6) { E.queimaT = (E.queimaT || 0) - dt; if (E.queimaT < 0) { E.queimaT = .3; danoD(E, 12, '🔥 Lava! Saia daí!'); E.vy = 7; faisca(E.x, E.y + .3, E.z, 0xff6a1a, .8); } }
  if (M && (M.id === 'lava' || M.id === 'fornalhas') && !J.bloq) { geiserT -= dE; if (geiserT < 0) { geiserT = M.id === 'lava' ? 1.3 : 2.2; const v = E.vel || 0; perigo13(E.x + Math.sin(E.face) * v * .8 + (rnd() - .5) * 5, E.z + Math.cos(E.face) * v * .8 + (rnd() - .5) * 5, 1, 0xff7a1a, 25, '🌋 Um gêiser de fogo!'); } }
  if (M && M.id === 'lava' && !c.portao && Math.hypot(E.x - PORTAO.x, E.z - PORTAO.z) < 7) { c.portao = true; salvar(true); dialogo([['JohnJohn', 'Chegamos no portão da Forja… Olha lá dentro: quatro fornalhas fabricando soldados de ferro!'], ['Titan', '(uma voz de pedra ecoa) PEQUENO GUERREIRO. EU LEMBRO DE VOCÊ. O SOBERANO ME REFEZ NESTE FOGO.'], ['Titan', 'QUANDO AS FORNALHAS TERMINAREM, MEU EXÉRCITO VAI MARCHAR PARA A SUA TERRA.'], ['Astra', 'Então a gente não deixa elas terminarem. JohnJohn, os drones protegem cada fornalha. Derruba eles primeiro!']], avanca); }
  inimU.forEach(o => { if (o.caindo) return;
    if (o.tipoIni === 'ferreiro') { const f = FORN[o.f]; o.fase += dE * .7; const x = f.x + Math.cos(o.fase) * 6.5, z = f.z + Math.sin(o.fase) * 6.5; o.g.position.set(x, hForja(x, z) + 4.5 + Math.sin(tempo * 3 + o.id) * .5, z); o.g.userData.rot.forEach(r => r.rotation.y += dE * 30);
      if (Math.hypot(E.x - x, E.z - z) < 26 && !J.bloq) { o.tiroT -= dE; if (o.tiroT < 0) { o.tiroT = 1.4; tiro13(o.g.position.clone(), peito(E), 0xffaa3a, 1, 0, 13); som('tiro'); } } }
    if (o.tipoIni === 'fornalha') { o.invul = ferrL.some(d => d.f === o.id && !d.caindo); if (Math.hypot(E.x - o.g.position.x, E.z - o.g.position.z) < 22 && !J.bloq) { o.tiroT -= dE; if (o.tiroT < 0) { o.tiroT = 3; tiro13(o.g.position.clone().setY(o.g.position.y + 2.6), peito(E), 0xff5a1a, 2, .25, 9); } } }
    if (o.tipoIni === 'titanF') titanIA(o, E, dE); }); };
const titanIA = (o, E, dE) => { const g = o.g, p = g.position, dx = E.x - p.x, dz = E.z - p.z, d = Math.hypot(dx, dz) || 1; o.t += dE; o.slamCd -= dE; o.invul = o.estado !== 'cansado'; if (J.bloq) return;
  const prende = () => { const ax = p.x - ARENA.x, az = p.z - ARENA.z, r = Math.hypot(ax, az); if (r > 24) { p.x = ARENA.x + ax / r * 24; p.z = ARENA.z + az / r * 24; } p.y = hForja(p.x, p.z); };
  if (o.estado === 'segue') { g.rotation.y = Math.atan2(dx, dz); g.rotation.x = 0; if (d > 4) { p.x += dx / d * 3.4 * dE; p.z += dz / d * 3.4 * dE; } prende(); g.position.y += Math.abs(Math.sin(tempo * 4)) * .25;
    if (d < 8 && o.slamCd <= 0) { o.estado = 'pisa'; o.t = 0; } else if (o.t > 4.2) { o.estado = 'mira'; o.t = 0; o.dir.set(dx / d, 0, dz / d); o.lg.visible = true; som('ping'); } }
  else if (o.estado === 'mira') { g.rotation.y = Math.atan2(o.dir.x, o.dir.z); o.lg.position.set(p.x, hForja(p.x, p.z) + .15, p.z); o.lg.rotation.y = g.rotation.y; o.lb.position.z = 15; o.lb.scale.z = 30; o.lb.material.opacity = .3 + Math.abs(Math.sin(tempo * 14)) * .5; if (o.t > .95) { o.estado = 'carga'; o.t = 0; o.lg.visible = false; o.bateu = false; som('bum'); } }
  else if (o.estado === 'carga') { p.x += o.dir.x * 22 * dE; p.z += o.dir.z * 22 * dE; p.y = hForja(p.x, p.z); if (rnd() < .6) faisca(p.x, p.y + .4, p.z, 0xff8a3a, .8);
    if (!o.bateu && Math.hypot(E.x - p.x, E.z - p.z) < 3.4) { o.bateu = true; danoD(E, 35, '🪨 A investida do Titan!'); E.vy = 10; }
    if (o.t > 1.15 || Math.hypot(p.x - ARENA.x, p.z - ARENA.z) > 24) { prende(); o.estado = 'cansado'; o.t = 0; explosao(p.clone().setY(p.y + 1), 0xc9a040, 30); onda(p.clone().setY(p.y + .3), 0xff6a1a); som('bum'); aviso('😮‍💨 O Titan está <b>cansado</b> — ATAQUE AGORA!', 2.4); } }
  else if (o.estado === 'cansado') { g.rotation.x = .25; if (rnd() < .1) faisca(p.x, p.y + 6.5, p.z, 0xffffff, .6); if (o.t > 3.4) { o.estado = 'segue'; o.t = 0; g.rotation.x = 0; } }
  else if (o.estado === 'pisa') { g.rotation.x = -.2; if (o.t > .55 && !o.ondOn) { o.ondOn = true; o.ondR = 1; o.ond.visible = true; o.ond.position.set(p.x, hForja(p.x, p.z) + .2, p.z); o.ondX = p.x; o.ondZ = p.z; o.ondHit = false; explosao(p.clone().setY(p.y + .4), 0xffaa3a, 30); som('bum'); } if (o.t > 1.1) { o.estado = 'segue'; o.t = 0; o.slamCd = 5; g.rotation.x = 0; } }
  if (o.ondOn) { o.ondR += dE * 13; o.ond.scale.setScalar(o.ondR); o.ond.material.opacity = Math.max(0, .9 - o.ondR / 18); const de = Math.hypot(E.x - o.ondX, E.z - o.ondZ); if (!o.ondHit && Math.abs(de - o.ondR) < 1.1 && E.y < hForja(E.x, E.z) + .7) { o.ondHit = true; danoD(E, 25, '💥 Onda de choque! (pule por cima)'); E.vy = 7; } if (o.ondR > 18) { o.ondOn = false; o.ond.visible = false; } } };
const concluiCap14 = () => { const c = C14(); c.titan = true; c.feito = true; VID.timerOn = false; salvar(true);
  dialogo([['Titan', '(o Titan cai de joelhos, e a lava dentro dele esfria) …Chega. Minhas pedras estão cansadas de obedecer.'], ['Titan', 'O Soberano me refez neste fogo. Mas o fogo não manda em mim. Vocês me libertaram — duas vezes.'],
    ['Titan', 'O TRONO dele fica no centro deste universo, numa ponte sobre o nada. Levem o Coração da Forja: ele vai proteger vocês lá.'], ['Astra', 'No meu futuro, o Titan nunca foi libertado. JohnJohn… o futuro já está mudando.'], ['K7', '(o K7 bate no ombro de pedra do Titan, como quem diz "valeu, grandão")']],
    () => { ganha('poder', 'forja', ' Automático: você recebe 30% menos dano.'); setTimeout(() => { som('ok'); cartao(`<div class="cap">CAPÍTULO 14 CONCLUÍDO · A SEGUNDA SAGA</div><h2>A Forja de Titan</h2><ul>
    <li><i>🌋</i><b>Rios de lava</b> atravessados e as <b>4 Fornalhas</b> destruídas a tempo: o Exército de Ferro nunca vai marchar.</li>
    <li><i>🪨</i><b>Titan Forjado</b> foi derrotado e libertado do Overlord.</li>
    <li><i>❤️‍🔥</i><b>Novo poder:</b> Coração da Forja (você recebe 30% menos dano).</li>
    <li><i>💀</i><b>Quedas até agora:</b> ${S.quedas || 0}.</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 15 — O Trono do Overlord (a batalha final da segunda saga).</li></ul>
    <button class="t-btn" id="tc15">👑 Ir para o Trono do Overlord (Capítulo 15)</button><button class="t-btn g" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
      $('tc15').onclick = iniciaCap15; $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); }, 3800); }); };

// ================= CAPÍTULO 15 — O TRONO DO OVERLORD =================
// Uma ponte de obsidiana sobre o nada leva a uma arena flutuante. Batalha em 3 fases.
const TRC = { x: 0, z: -42 }, TRONO = { x: 0, z: -72 }, ANC15 = [[-17, -25], [17, -25], [17, -59], [-17, -59]];
const hTrono = (x, z) => { const base = .25 * Math.sin(x * .2) * Math.cos(z * .17); if ((Math.abs(x) < 9.5 && z > -10 && z < 100) || Math.hypot(x - TRC.x, z - TRC.z) < 38.5 || Math.hypot(x - PT.x, z - PT.z) < 16.5) return base; return -40; };
const MISSOES15 = [
  { id: 'portao', nome: 'A Ponte de Obsidiana', passos: [{ txt: 'Atravesse a <b>Ponte de Obsidiana</b> até a arena do Trono. As <b>Sombras</b> vão tentar te parar', alvo: [0, -6] }] },
  { id: 'ancoras', nome: 'As Âncoras do Tempo', passos: [{ txt: 'O Overlord está protegido pelas <b>4 Âncoras do Tempo</b>. Destrua todas', alvo: null }] },
  { id: 'overlord', nome: 'O Soberano das Sombras', passos: [{ txt: 'Derrote o <b>Overlord</b>! Quando o céu escurecer (eclipse), fique dentro dos <b>círculos de luz</b>', alvo: null }] },
];
let ancL = [], overT = null, sombrasL = [], luzes15 = [], escudoOv = null, eclipse = false, sombraCd = 0, luzBase = null;
const sombraMalha = () => { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: 0x120818, emissive: 0x2a0a3a, emissiveIntensity: .6, transparent: true, opacity: .88, roughness: .6 });
  const c = malha(new T3.ConeGeometry(.6, 1.9, 10, 1, true), m, 0, .95, 0, g); c.rotation.x = Math.PI; malha(new T3.SphereGeometry(.34, 12, 10), m, 0, 2.05, 0, g); [-1, 1].forEach(s => malha(new T3.SphereGeometry(.07, 8, 6), brilho(0xff2a4a, 3), s * .12, 2.1, .3, g));
  [-1, 1].forEach(s => { const b = malha(new T3.ConeGeometry(.1, 1.2, 6), m, s * .55, 1.3, .1, g); b.rotation.z = s * .5; }); return g; };
const ancoraMalha = () => { const g = new T3.Group(), cr = new T3.MeshStandardMaterial({ color: 0x8a5aff, emissive: 0x6a1aa0, emissiveIntensity: 1.4, roughness: .1, flatShading: true, transparent: true, opacity: .9 });
  malha(new T3.CylinderGeometry(1.6, 2, .8, 8), mDark(0x1a1424), 0, .4, 0, g); const k = malha(new T3.OctahedronGeometry(1.4, 0), cr, 0, 4, 0, g); k.scale.set(.8, 2.2, .8); const an = malha(new T3.TorusGeometry(2, .1, 6, 32), brilho(0xb48cff, 2), 0, 4, 0, g); an.rotation.x = Math.PI / 2; g.userData = { k, an }; return g; };
const montarTrono = () => {
  chaoMundo(hTrono, (x, z, c) => { const n = .5 + .5 * Math.sin(x * .23) * Math.cos(z * .21), y = hTrono(x, z); if (y < -5) c.setRGB(.03, .01, .05); else { c.setRGB(.09 + n * .04, .07 + n * .03, .12 + n * .05); if (Math.abs(Math.sin(x * .35 + z * .12)) < .05) c.setRGB(.4, .15, .6); } }, { r: .75, m: .1 });
  // bordas: pilares de obsidiana (e paredes invisíveis) para ninguém cair no nada
  const pm = mDark(0x140e1c, { metalness: .8, roughness: .2 }), pts = [];
  for (let z = -4; z < 82; z += 3) [-1, 1].forEach(s => pts.push([s * 10, z]));
  for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2, x = TRC.x + Math.cos(a) * 39, z = TRC.z + Math.sin(a) * 39; if (Math.abs(x) < 10.5 && z > TRC.z) continue; pts.push([x, z]); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, x = PT.x + Math.cos(a) * 17, z = PT.z + Math.sin(a) * 17; if (Math.abs(x) < 10.5 && z < PT.z) continue; pts.push([x, z]); }
  const pg = new T3.BoxGeometry(1.2, 4, 1.2), pi = new T3.InstancedMesh(pg, pm, pts.length), d = new T3.Object3D(); pts.forEach(([x, z], i) => { d.position.set(x, 1.5 + (i % 3) * .6, z); d.rotation.y = i; d.updateMatrix(); pi.setMatrixAt(i, d.matrix); colisores.push({ x, z, r: 1.4 }); }); pi.castShadow = true; scene.add(pi);
  for (let i = 0; i < 90; i++) { const x = (rnd() - .5) * 320, z = (rnd() - .5) * 320; if (hTrono(x, z) > -5) continue; const s = 1 + rnd() * 4; malha(new T3.DodecahedronGeometry(s, 0), mDark(0x1a1226), x, -20 - rnd() * 60, z, scene); }
  // a Ampulheta quebrada no céu
  const amp = new T3.Group(); amp.position.set(0, 120, -320); scene.add(amp); [1, -1].forEach(s => { const c = malha(new T3.ConeGeometry(30, 45, 6, 1, true), new T3.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: .35, side: T3.DoubleSide, fog: false }), 0, s * 23, 0, amp); c.rotation.x = s > 0 ? Math.PI : 0; }); malha(new T3.SphereGeometry(4, 16, 12), new T3.MeshBasicMaterial({ color: 0xffd23f, fog: false }), 0, 0, 0, amp); objs.amp = amp;
  // o Trono
  const yT = hTrono(TRONO.x, TRONO.z), tg = new T3.Group(); tg.position.set(TRONO.x, yT, TRONO.z); scene.add(tg); malha(new T3.BoxGeometry(8, 2, 6), pm, 0, 1, 0, tg); malha(new T3.BoxGeometry(6, 2, 4), pm, 0, 3, -.4, tg); malha(new T3.BoxGeometry(6, 12, 1.2), pm, 0, 8, -2.4, tg);
  for (let i = 0; i < 5; i++) { const s = malha(new T3.ConeGeometry(.5, 4, 5), pm, -2.4 + i * 1.2, 15.5 + (i === 2 ? 1.2 : 0), -2.4, tg); s.scale.y = i === 2 ? 1.4 : 1; } malha(new T3.SphereGeometry(.9, 16, 12), brilho(0xff2fd0, 2.6), 0, 12, -1.7, tg); colisores.push({ x: TRONO.x, z: TRONO.z, r: 4.5 });
  ancL = ANC15.map(([x, z]) => { const g = ancoraMalha(); g.position.set(x, hTrono(x, z), z); scene.add(g); colisores.push({ x, z, r: 2 }); const raio = new T3.Mesh(new T3.CylinderGeometry(.12, .12, 1, 6), new T3.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: .7, blending: T3.AdditiveBlending, depthWrite: false })); scene.add(raio); return { g, raio, x, z }; });
  luzes15 = [0, 1, 2].map(i => { const m = new T3.Mesh(new T3.CircleGeometry(5, 40), new T3.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .32, blending: T3.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); const col = new T3.Mesh(new T3.CylinderGeometry(5, 5, 30, 32, 1, true), new T3.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .07, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide })); col.visible = false; scene.add(col); return { m, col, a: i / 3 * Math.PI * 2, x: 0, z: 0 }; });
  ninhoNave(PT, hTrono);
};
const ancVisual = () => C15().ancoras.forEach((a, i) => { if (a) { ancL[i].g.visible = false; ancL[i].raio.visible = false; } });
const criaSombras = (n, z0, x0 = 0) => { for (let i = 0; i < n; i++) { const g = sombraMalha(), x = x0 + (i - (n - 1) / 2) * 3, z = z0 + (rnd() - .5) * 3; g.position.set(x, hTrono(x, z), z); scene.add(g); linearizar(g); const o = { g, tipoIni: 'sombraT', caindo: false, hp: 2, hy: 1.2, hr: 1.1, cd: 0, atk: .6 }; sombrasL.push(o); inimU.push(o); explosao(new T3.Vector3(x, g.position.y + 1, z), 0x6a1aa0, 16); } };
const criaOverT = () => { const c = C15(); if (!overT) { const g = overlordMalha(); g.scale.setScalar(1.6); g.position.set(TRC.x, hTrono(TRC.x, TRC.z) + 1.5, TRC.z - 4); scene.add(g);
    escudoOv = new T3.Mesh(new T3.SphereGeometry(6, 32, 20), new T3.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: .16, blending: T3.AdditiveBlending, depthWrite: false })); escudoOv.position.y = 7; g.add(escudoOv);
    overT = { g, tipoIni: 'overT', caindo: false, hp: 16, hy: 8, hr: 3.5, cd: 0, invul: true, tiroT: 2, anelT: 2.5, telT: 6, giro: 0 }; inimU.push(overT); }
  if (LISTA()[S.m] && LISTA()[S.m].id === 'ancoras') ancL.forEach((a, i) => { if (c.ancoras[i] || inimU.some(o => o.tipoIni === 'ancora' && o.id === i && !o.caindo)) return; inimU.push({ g: a.g, tipoIni: 'ancora', id: i, caindo: false, hp: 4, hy: 4, hr: 2.2, cd: 0 }); }); };
const mudaEclipse = on => { if (eclipse === on) return; eclipse = on; if (!luzBase) luzBase = { h: hemi.intensity, s: sol.intensity }; hemi.intensity = on ? luzBase.h * .3 : luzBase.h; sol.intensity = on ? luzBase.s * .25 : luzBase.s; luzes15.forEach(l => { l.m.visible = on; l.col.visible = on; });
  if (on) { titulo('ECLIPSE', 'Fique dentro dos círculos de luz!', 3); som('trans'); } };
const atualizaTrono = (dt, dE) => { const E = ctrlEnt(), c = C15(); if (objs.amp) objs.amp.rotation.y += dt * .05;
  ancL.forEach((a, i) => { if (c.ancoras[i]) return; a.g.userData.k.rotation.y += dt; a.g.userData.an.rotation.z += dt * 2; if (overT && !overT.caindo) { const p = new T3.Vector3(a.x, a.g.position.y + 4, a.z), q = overT.g.position.clone().setY(overT.g.position.y + 7); a.raio.visible = true; a.raio.position.copy(p).add(q).multiplyScalar(.5); a.raio.scale.set(1, p.distanceTo(q), 1); a.raio.lookAt(q); a.raio.rotateX(Math.PI / 2); } else a.raio.visible = false; });
  // quem cai da ponte volta ao checkpoint (as bordas seguram quase sempre)
  if (S.cap === 15 && !c.feito && E.y < -8 && !J.bloq) nocaute('Você caiu no nada!'); if (k7Mundo && k7Mundo.g.visible && E !== K && K.y < -8) { K.x = J.x + 1.5; K.z = J.z + 1.5; K.y = hgt(K.x, K.z); K.vy = 0; }
  const M = S.cap === 15 ? LISTA()[S.m] : null;
  if (M && M.id === 'portao' && !c.chegou) { if (ondaP === 0 && E.z < 46) { ondaP = 1; criaSombras(4, 22); } if (ondaP === 1 && E.z < 18) { ondaP = 2; criaSombras(4, -2); }
    if (E.z < -8 && Math.hypot(E.x - TRC.x, E.z - TRC.z) < 34 && !J.bloq) { c.chegou = true; salvar(true); overVisivel(); dialogo([['Overlord', '(a voz vem de todos os lados) Um menino. Uma guerreira perdida. E um macaco que cresceu demais.'], ['Overlord', 'Vieram até o meu trono para devolver o que é meu? Os pedaços da Ampulheta estão aqui, dentro das minhas Âncoras.'], ['Astra', 'No meu futuro você venceu. Hoje não.'], ['JohnJohn', 'K7, Astra: as Âncoras primeiro. Sem elas ele não tem escudo!'], ['Overlord', 'Então venham. O tempo deste universo obedece a MIM.']], avanca); } }
  // inimigos
  sombraCd -= dE; if (M && (M.id === 'ancoras' || M.id === 'overlord') && overT && !overT.caindo && sombraCd < 0 && !J.bloq) { sombraCd = M.id === 'overlord' ? 11 : 14; if (sombrasL.filter(s => !s.caindo).length < 3) { const a = rnd() * 6.28; criaSombras(2, TRC.z + Math.sin(a) * 20, TRC.x + Math.cos(a) * 20); } }
  inimU.forEach(o => { if (o.caindo) return;
    if (o.tipoIni === 'sombraT') { const g = o.g, p = g.position, dx = E.x - p.x, dz = E.z - p.z, d = Math.hypot(dx, dz) || 1; g.rotation.y = Math.atan2(dx, dz); if (d < 40 && d > 1.4 && !J.bloq) { const nx = p.x + dx / d * 4.6 * dE, nz = p.z + dz / d * 4.6 * dE; if (hTrono(nx, nz) > -5) p.set(nx, hTrono(nx, nz), nz); } g.position.y += Math.abs(Math.sin(tempo * 8 + p.x)) * .12;
      o.atk -= dE; if (d < 1.9 && o.atk < 0 && !J.bloq) { o.atk = 1.2; danoD(E, 18, '🖤 Uma Sombra te acertou!'); } }
    if (o.tipoIni === 'overT') overIA(o, E, dE); }); };
const overVisivel = () => { if (!overT) criaOverT(); };
const overIA = (o, E, dE) => { const c = C15(), g = o.g, alvo = peito(E); o.invul = c.ancoras.some(a => !a); if (escudoOv) escudoOv.visible = o.invul; g.rotation.y = Math.atan2(E.x - g.position.x, E.z - g.position.z); g.position.y = hTrono(g.position.x, g.position.z) + 1.5 + Math.sin(tempo * 1.5) * .6; if (J.bloq || !c.chegou) return;
  const fase2 = !o.invul, fase3 = fase2 && o.hp <= 7; mudaEclipse(fase3);
  o.anelT -= dE; if (o.anelT < 0) { o.anelT = fase3 ? 1.8 : fase2 ? 2 : 2.5; o.giro += .35; anel13(g.position.clone().setY(E.y + 1), 0xb48cff, fase2 ? 12 : 10, 7.5, o.giro); som('tiro'); }
  o.tiroT -= dE; if (o.tiroT < 0) { o.tiroT = fase2 ? 1.7 : 2.2; tiro13(g.position.clone().setY(g.position.y + 7), alvo, 0xff2fd0, fase2 ? 5 : 3, .18, 12.5); }
  if (fase2) { o.telT -= dE; if (o.telT < 0) { o.telT = 6; explosao(g.position.clone().setY(g.position.y + 6), 0x6a1aa0, 40); const a = rnd() * 6.28; g.position.x = TRC.x + Math.cos(a) * 16; g.position.z = TRC.z + Math.sin(a) * 16; explosao(g.position.clone().setY(g.position.y + 6), 0xb48cff, 40); som('trans'); } }
  if (fase3) { luzes15.forEach((l, i) => { l.a += dE * .22; l.x = TRC.x + Math.cos(l.a) * 14; l.z = TRC.z + Math.sin(l.a) * 14; const y = hTrono(l.x, l.z) + .15; l.m.position.set(l.x, y, l.z); l.col.position.set(l.x, y + 15, l.z); });
    const dentro = luzes15.some(l => Math.hypot(E.x - l.x, E.z - l.z) < 5); VID.escuro.style.opacity = dentro ? 0 : 1; if (!dentro) { if (E === J) VID.j -= dE * 7; else VID.k -= dE * 7; VID.calma = 0; VID.avisoT -= dE; if (VID.avisoT < 0) { VID.avisoT = 4; aviso('🌑 Eclipse! Entre num <b>círculo de luz</b>!', 2); } if (VID.j <= 0 || VID.k <= 0) nocaute('O eclipse te venceu.'); }
    olhos13.t = (olhos13.t || 0) - dE; if (olhos13.t < 0) { olhos13.t = 1.6; perigo13(E.x + (rnd() - .5) * 3, E.z + (rnd() - .5) * 3, 1.1); } } };
const concluiCap15 = () => { const c = C15(); c.overlord = true; c.feito = true; VID.timerOn = false; mudaEclipse(false); VID.escuro.style.opacity = 0; olhos13.forEach(o => { if (o.anel) scene.remove(o.anel); if (o.raio) scene.remove(o.raio); }); olhos13 = []; inimU.forEach(o => { if (o.tipoIni === 'sombraT' && !o.caindo) { o.caindo = true; scene.remove(o.g); } }); salvar(true);
  titulo('OVERLORD DERROTADO', 'O Soberano das Sombras caiu', 3.4);
  dialogo([['Overlord', '(a coroa do Overlord racha ao meio) Impossível… um menino, uma guerreira… e um macaco de pelúcia.'], ['K7', '(o K7, gigante, segura a coroa rachada com as duas luvas, e ela vira pó)'],
    ['Overlord', 'Vocês acham que venceram? Eu só juntava os pedaços… para ELE.'], ['JohnJohn', 'Ele quem?!'],
    ['Overlord', 'O Primeiro Relojoeiro. Aquele que fez a Ampulheta antes dos Construtores. Ele está acordando… e quer o tempo de volta.'], ['JohnJohn', '(debaixo do capuz não tem rosto: só uma pequena ampulheta, com a areia acabando)'],
    ['Astra', 'Os pedaços da Ampulheta que estavam nas Âncoras… estão com a gente agora. No meu futuro, isso nunca aconteceu.'], ['JohnJohn', 'Então a gente escreve um futuro novo. Juntos.']],
    () => { setTimeout(() => { som('ok'); cartao(`<div class="cap">CAPÍTULO 15 CONCLUÍDO · FIM DA SEGUNDA SAGA</div><h2>O Trono do Overlord</h2><ul>
    <li><i>👑</i><b>Overlord derrotado</b> em três fases: Âncoras do Tempo, o duelo e o eclipse.</li>
    <li><i>⏳</i>Os <b>pedaços da Ampulheta</b> das Âncoras agora estão com JohnJohn, K7 e Astra.</li>
    <li><i>❓</i><b>Mistério:</b> o Overlord servia ao <b>Primeiro Relojoeiro</b>, que está acordando.</li>
    <li><i>💀</i><b>Quedas na segunda saga:</b> ${S.quedas || 0}. ${(S.quedas || 0) === 0 ? 'Sem cair nenhuma vez: lendário!' : (S.quedas || 0) < 6 ? 'Muito bem!' : 'Persistência é o que faz um herói.'}</li>
    <li><i>➡</i><b>Próximo:</b> Capítulo 16 — O Primeiro Relojoeiro (em produção).</li></ul>
    <button class="t-btn" id="tcC">Continuar explorando</button><button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
      $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); }; $('tcM').onclick = () => sair(); }, 900); }); };

// ----- ganchos usados pelo resto do jogo -----
const golpeVivo13 = c => { const msg = { titanF: `Titan atingido! (${8 - c.hp}/8)`, overT: `Overlord atingido! (${16 - c.hp}/16)`, fornalha: `Fornalha rachando… faltam ${c.hp}`, ancora: `Âncora rachando… faltam ${c.hp}`, sentU: 'Sentinela atingida!', ferreiro: 'Ferreiro atingido!', sombraT: 'Sombra atingida!' }[c.tipoIni]; aviso(msg, 1.3);
  if (c.tipoIni === 'titanF' || c.tipoIni === 'overT') atualizaObjetivo(); };
const golpe13 = c => { const p = c.g.position.clone().setY(c.g.position.y + (c.hy || 1)); explosao(p, c.tipoIni === 'ferreiro' || c.tipoIni === 'fornalha' ? 0xff8a3a : 0xb48cff, 36); som('bum');
  if (c.tipoIni === 'sentU') { scene.remove(c.g); if (c.f >= 0) { C13().sent.push(c.id); salvar(true); if (!sent13.some(s => s.f === c.f && !s.caindo)) aviso('Pilar livre! Chegue perto e <b>acenda</b> (E).', 2.6); else aviso('Sentinela destruída!', 1.3); } else aviso('Sentinela destruída!', 1.3); return; }
  if (c.tipoIni === 'ferreiro') { scene.remove(c.g); C14().ferr.push(c.id); salvar(true); aviso(ferrL.some(d => d.f === c.f && !d.caindo) ? 'Ferreiro derrubado!' : '🔥 A fornalha perdeu a proteção! Destrua-a.', 2); return; }
  if (c.tipoIni === 'fornalha') { C14().fornalhas[c.id] = 1; fornalhaApagada(c.id); onda(p, 0xff6a1a); salvar(true); atualizaObjetivo(); const n = C14().fornalhas.filter(Boolean).length; titulo('FORNALHA DESTRUÍDA', `${n} de 4`, 2.2);
    if (n >= 4) { VID.timerOn = false; dialogo([['JohnJohn', 'A última fornalha apagou! O exército nunca vai ficar pronto.'], ['Titan', '(o chão da arena racha e o Titan sobe da lava, maior do que nunca) ENTÃO EU MESMO VOU MARCHAR.'], ['Astra', 'Ele é rápido quando corre, mas depois de cada investida ele fica cansado. É aí que a gente bate!']], avanca); } return; }
  if (c.tipoIni === 'titanF') { c.lg.visible = false; c.ond.visible = false; c.ondOn = false; titanF = null; concluiCap14(); return; }
  if (c.tipoIni === 'sombraT') { scene.remove(c.g); return; }
  if (c.tipoIni === 'ancora') { C15().ancoras[c.id] = 1; ancVisual(); onda(p, 0xb48cff); salvar(true); atualizaObjetivo(); const n = C15().ancoras.filter(Boolean).length; titulo('ÂNCORA DESTRUÍDA', `${n} de 4`, 2.2);
    if (n >= 4) dialogo([['Overlord', 'NÃO! Os pedaços… a Ampulheta…'], ['Astra', 'O escudo caiu! Agora ele é nosso, JohnJohn!'], ['Overlord', 'Então eu apago a luz deste universo inteiro. Vamos ver se vocês enxergam no escuro.']], avanca); return; }
  if (c.tipoIni === 'overT') { overT = null; concluiCap15(); }
};
const txtObj13 = (id, t) => { if (S.cap === 13 && id === 'pilares') t += ` (${C13().pilares.filter(Boolean).length}/3)`; if (S.cap === 14 && id === 'fornalhas') t += ` (${C14().fornalhas.filter(Boolean).length}/4)`; if (S.cap === 15 && id === 'ancoras') t += ` (${C15().ancoras.filter(Boolean).length}/4)`;
  if (S.cap === 14 && id === 'titan' && titanF) t += ` (${8 - titanF.hp}/8)`; if (S.cap === 15 && id === 'overlord' && overT) t += ` (${16 - overT.hp}/16)`; return t; };
const alvo13 = id => { if (S.cap === 13 && id === 'pilares') { const i = C13().pilares.findIndex(f => !f); return i >= 0 ? [PIL13[i].x, PIL13[i].z] : null; } if (S.cap === 14 && id === 'fornalhas') { const i = C14().fornalhas.findIndex(f => !f); return i >= 0 ? [FORN[i].x, FORN[i].z] : null; }
  if (S.cap === 15 && id === 'ancoras') { const i = C15().ancoras.findIndex(f => !f); return i >= 0 ? ANC15[i] : null; } if (S.cap === 15 && id === 'overlord') return overT ? [overT.g.position.x, overT.g.position.z] : null; return undefined; };
const objFixo13 = () => { const n = { 13: ['nihil', 'Nihil', C13], 14: ['forja', 'a Forja de Titan', C14], 15: ['trono', 'o Trono do Overlord', C15] }[S.cap]; if (!n) return null; const [w, nome, Cx] = n;
  if (S.cap === 15 && C15().feito) return 'Fim da segunda saga · explore à vontade · o painel da nave leva a todos os mundos';
  if (Cx().feito) return MUNDO === w ? `Capítulo ${S.cap} concluído · clique em <b>Começar o Capítulo ${S.cap + 1}</b> (no alto da tela) ou use o painel da nave` : `Capítulo ${S.cap} concluído · use o painel da nave para viajar`;
  if (MUNDO !== w) return `Capítulo ${S.cap}: use o <b>painel de navegação</b> da nave para ir a <b>${nome}</b>`; return null; };
const iniciaMissao13 = M => { if (CAP_DE[MUNDO] !== S.cap) return; VID.timerOn = !!M.tempo; VID.timer = M.tempo || 0; marcaCheckpoint();
  if (S.cap === 13) { if (M.id === 'pilares') criaSent13(); if (M.id === 'fuga') criaFuga13(); }
  if (S.cap === 14) { if (M.id === 'fornalhas') criaFornalhas(); if (M.id === 'titan') criaTitanF(); }
  if (S.cap === 15) { if (M.id === 'portao') { ondaP = 0; criaSombras(3, 60); } if (M.id === 'ancoras' || M.id === 'overlord') criaOverT(); } };
const pousou13 = () => { const c = CN(); c.pousou = true; salvar(true);
  const D = { nihil: ['CAPÍTULO 13', 'Nihil · O Universo do Overlord', [['JohnJohn', 'Está tudo… escuro. Só aquelas chamas azuis iluminam alguma coisa.'], ['K7', '(o K7 põe a mão fora da luz e puxa de volta, como se tivesse queimado)'], ['JohnJohn', 'A escuridão daqui machuca! A gente precisa ir de luz em luz.'], ['JohnJohn', 'E aquele olho vermelho no céu… está olhando para nós. Aqui não vai ser fácil.']]],
    forja: ['CAPÍTULO 14', 'A Forja de Titan', [['Astra', 'Que calor… Isso é lava de verdade, JohnJohn. Pisou, queimou.'], ['JohnJohn', 'Rios de lava, gêiseres… só dá para atravessar pelas pontes de pedra.'], ['K7', '(o K7 aponta para o horizonte: chaminés soltando fumaça vermelha)'], ['Astra', 'As fornalhas do exército. Vamos rápido.']]],
    trono: ['CAPÍTULO 15', 'O Trono do Overlord', [['JohnJohn', 'Uma ponte… sobre o nada. Não tem chão lá embaixo.'], ['Astra', 'E lá no fim, o Trono. Ele está esperando por nós.'], ['K7', '(o K7 estala os dedos gigantes, pronto para a briga)'], ['JohnJohn', 'É agora, pessoal. A última batalha desta saga.']]] }[MUNDO];
  titulo(D[0], D[1], 3.6); if (MUNDO === 'nihil') setTimeout(() => ativo && MUNDO === 'nihil' && aviso('⚠️ <b>A partir de agora o jogo é mais difícil:</b> você tem uma barra de ❤️ vida, os inimigos são mais fortes e, se a vida acabar, você volta ao começo da missão.', 7), 4200);
  setTimeout(() => dialogo(D[2], () => { atualizaObjetivo(); iniciaMissao(); }), 1200); };
const cria13 = () => { const c13 = C13();
  if (MUNDO === 'nihil') { c13.pilares.forEach((a, i) => { if (a) acendeVisual(i); }); if (c13.prisao) abrePrisao(); if (c13.astra) { if (astraM) { scene.remove(astraM); astraM = null; } } }
  if (MUNDO === 'forja') C14().fornalhas.forEach((a, i) => { if (a) fornalhaApagada(i); });
  if (MUNDO === 'trono') { ancVisual(); if (C15().chegou && !C15().feito) criaOverT(); }
  if (c13.astra) criaAstraSegue();
  const c = CN(); if (c.pousou && !c.feito && CAP_DE[MUNDO] === S.cap) iniciaMissao(); };
const reset13 = () => { VID.j = 100; VID.k = 100; VID.quedaT = 0; VID.timerOn = false; VID.hud = null; VID.escuro = null; VID.calma = 0; olhos13 = []; astraM = null; astraSeg = null; astraTiro = 2; cinzas = null; ondaP = 0; sent13 = []; pilM = []; portaM = null; portaCol = [];
  fornM = []; ferrL = []; titanF = null; lavaM = []; geiserT = 1.5; ancL = []; overT = null; sombrasL = []; luzes15 = []; escudoOv = null; eclipse = false; sombraCd = 6; luzBase = null; };
const reinicia13 = () => { const w = { 13: 'nihil', 14: 'forja', 15: 'trono' }[S.cap]; S[CHAVE[w]] = { 13: novoC13, 14: novoC14, 15: novoC15 }[S.cap](); if (S.cap === 14) S.c13 = Object.assign(C13(), { astra: true }); S.m = 0; S.passo = 0; S.local = w; S.cp13 = null;
  S[POSK[w]] = { x: ({ nihil: PN, forja: PF, trono: PT })[w].x + 4.5, z: ({ nihil: PN, forja: PF, trono: PT })[w].z - 4.5, face: Math.PI }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); };
const atualiza13 = dt => { if (!novoMundo()) { if (VID.hud) VID.hud.style.display = 'none'; return; } const dE = dtE; passoPouso(dt); hudVida();
  if (DIFICIL()) { VID.calma += dt; if (VID.calma > 5) { VID.j = Math.min(100, VID.j + dt * 4); VID.k = Math.min(100, VID.k + dt * 4); }
    if (VID.timerOn && !J.bloq && !pousoCena && VID.quedaT <= 0) { VID.timer -= dt; if (VID.timer <= 0) { VID.timer = 0; nocaute('O tempo acabou!'); } } }
  inimU.forEach(o => { if (o.cd > 0) o.cd = Math.max(0, o.cd - dt); });
  atualizaPerigos(dE); atualizaAstra(dt, dE);
  if (MUNDO === 'nihil') atualizaNihil(dt, dE); else if (MUNDO === 'forja') atualizaForja(dt, dE); else atualizaTrono(dt, dE);
  desenhaHud(); };
const iniciaCap13 = () => { fechaCartao(); partir('nihil'); };
const iniciaCap14 = () => { fechaCartao(); partir('forja'); };
const iniciaCap15 = () => { fechaCartao(); partir('trono'); };


// ================= AMPULHETA ENTRE AS FASES + PLANETAS REAIS =================
// Ao passar de fase a ampulheta vira e a areia cai até a fase nova abrir. Cada fase tem o nome de um planeta
// real, catalogado por cientistas, e sempre uma analogia com o TEMPO (com base científica, valores aproximados).
const PLANETAS = {
  1: ['terra', 'Terra', 'Sistema Solar', 'A luz do Sol leva cerca de 8 minutos e 20 segundos para chegar aqui. O Sol que você vê agora é o Sol de 8 minutos atrás.'],
  2: ['terra', 'Terra', 'Sistema Solar', 'Os relógios dos satélites de GPS adiantam cerca de 38 microssegundos por dia em relação aos da Terra. Sem corrigir isso todo dia, o GPS erraria quilômetros. Einstein estava certo: o tempo não passa igual em todo lugar.'],
  3: ['terra', 'Terra', 'Sistema Solar', 'A Lua está a pouco mais de 1 segundo-luz daqui. A Lua que você vê é a Lua de 1,3 segundo atrás: olhar para o céu é sempre olhar para o passado.'],
  4: ['terra', 'Terra', 'Sistema Solar', 'A Terra gira cada vez mais devagar. Há cerca de 600 milhões de anos, um dia aqui durava umas 22 horas. Até o "dia" muda com o tempo.'],
  5: ['oryn', 'Oryn', 'Proxima Centauri b · descoberto em 2016 · a cerca de 4,2 anos-luz', 'A luz que sai daqui leva mais de 4 anos para chegar à Terra. Quem olhar da Terra para cá agora verá este lugar como ele era há 4 anos.'],
  6: ['vectra', 'Vectra', 'TRAPPIST-1e · descoberto em 2017 · a cerca de 40 anos-luz', 'Aqui um ano inteiro dura só uns 6 dias terrestres. Um aniversário por semana!'],
  7: ['umbra', 'Planeta das Sombras', 'Kepler-186f · descoberto em 2014 · a cerca de 580 anos-luz', 'A luz que chega hoje à Terra saiu daqui por volta do ano 1440, antes de Cabral chegar ao Brasil.'],
  8: ['aurelia', 'Aurélia', 'Kepler-452b · descoberto em 2015 · a cerca de 1.400 anos-luz', 'Um ano aqui dura 385 dias. A estrela deste planeta é cerca de 1,5 bilhão de anos mais velha que o Sol: visitar este lugar é como espiar o futuro da Terra.'],
  9: ['cronos', 'Santuário de Cronos', 'PSR B1257+12 b (Draugr) · confirmado em 1992 · a cerca de 2.300 anos-luz', 'Este é um dos primeiros planetas descobertos fora do Sistema Solar. A sua estrela é um pulsar: gira cerca de 160 vezes por segundo, com uma regularidade que rivaliza com relógios atômicos. O santuário do tempo tem o relógio mais preciso do céu.'],
  10: ['limite', 'Os Limites do Universo', 'WASP-12b · descoberto em 2008 · a cerca de 1.400 anos-luz', 'A órbita deste planeta está encolhendo: em alguns milhões de anos ele vai mergulhar na própria estrela. Até os planetas têm o tempo contado.'],
  11: ['quietus', 'Universo Quietus', 'Kepler-22b · descoberto em 2011 · a cerca de 640 anos-luz', 'Um ano aqui dura 290 dias. Num lugar tão quieto, você quase consegue ouvir o tempo passando.'],
  12: ['colosso', 'Universo Colossal', 'Kepler-16b · descoberto em 2011 · a cerca de 245 anos-luz', 'Este planeta gira em volta de DUAS estrelas, então tem dois pores do sol. Cada sol marca o tempo de um jeito.'],
  13: ['nihil', 'Nihil', 'TrES-2b · descoberto em 2006 · a cerca de 750 anos-luz', 'O planeta mais escuro já encontrado: reflete menos de 1% da luz que recebe. Aqui um ano dura só 2 dias e meio, e a escuridão parece não ter fim.'],
  14: ['forja', 'A Forja de Titan', '55 Cancri e (Janssen) · descoberto em 2004 · a cerca de 41 anos-luz', 'Um mundo tão quente que pode ter oceanos de lava. Um ano aqui dura só umas 18 horas: o tempo corre depressa na forja.'],
  15: ['trono', 'O Trono do Overlord', 'HD 189733 b · descoberto em 2005 · a cerca de 64 anos-luz', 'Aqui os ventos passam de milhares de km/h e chove vidro de lado. A luz que chega hoje à Terra saiu daqui por volta de 1962.'],
};
const CAP_MUNDO = { oryn: 5, vectra: 6, umbra: 7, aurelia: 8, cronos: 9, limite: 10, quietus: 11, colosso: 12, nihil: 13, forja: 14, trono: 15 };
const AMP = { on: false, t: 0, min: 3, dest: 'terra', cap: 0, fase: 0, el: null, falha: 0 };
const ampEl = () => { if (AMP.el && AMP.el.isConnected) return AMP.el; const d = document.createElement('div'); d.id = 'ampulhetaFase';
  d.innerHTML = `<style>
#ampulhetaFase{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:18px;background:radial-gradient(circle at 50% 45%,#0d2230 0%,#03070b 70%);opacity:0;transition:opacity .7s;pointer-events:none;font-family:system-ui,sans-serif;color:#e9f6ff;text-align:center;padding:24px}
#ampulhetaFase.on{opacity:1}#ampulhetaFase.cartao{background:rgba(3,7,11,.55)}
#ampulhetaFase svg{width:min(150px,34vw);height:auto;filter:drop-shadow(0 0 18px rgba(127,240,255,.45))}
#ampulhetaFase .gira{animation:ampGira 1s cubic-bezier(.6,.05,.3,1) both;transform-origin:60px 100px}
@keyframes ampGira{from{transform:rotate(-180deg)}to{transform:rotate(0)}}
#ampulhetaFase .aT{transform-box:fill-box;transform-origin:50% 100%;animation:ampT var(--d,5s) linear 1s both}
#ampulhetaFase .aB{transform-box:fill-box;transform-origin:50% 100%;animation:ampB var(--d,5s) linear 1s both}
#ampulhetaFase .fio{animation:ampF .15s linear 1s infinite alternate}
@keyframes ampT{from{transform:scaleY(1)}to{transform:scaleY(.02)}}@keyframes ampB{from{transform:scaleY(.02)}to{transform:scaleY(1)}}@keyframes ampF{from{opacity:.55}to{opacity:1}}
#ampulhetaFase .txt{font-size:15px;letter-spacing:.5px;color:#9fd8e8}
#ampulhetaFase .box{max-width:640px;background:rgba(6,16,24,.88);border:1px solid rgba(127,240,255,.35);border-radius:16px;padding:22px 26px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#ampulhetaFase .fase{font:800 15px system-ui;letter-spacing:4px;color:#ffd23f}#ampulhetaFase h1{margin:6px 0 2px;font:800 clamp(28px,6vw,46px)/1.05 system-ui}
#ampulhetaFase .pl{color:#7ff0ff;font-weight:700;font-size:15px}#ampulhetaFase .an{margin:12px 0 0;font-size:16px;line-height:1.5;color:#dbe9f2}
@media (prefers-reduced-motion:reduce){#ampulhetaFase *{animation-duration:.01s!important}}
</style><div id="ampConteudo"></div>`;
  d.style.setProperty('display', 'flex', 'important'); document.body.appendChild(d); AMP.el = d; return d; };
const ampSvg = d => `<svg viewBox="0 0 120 200" aria-hidden="true"><defs><clipPath id="ampCT"><polygon points="22,22 98,22 62,99 58,99"/></clipPath><clipPath id="ampCB"><polygon points="58,101 62,101 98,178 22,178"/></clipPath></defs>
  <g class="gira"><rect x="10" y="8" width="100" height="12" rx="4" fill="#9fb3bd"/><rect x="10" y="180" width="100" height="12" rx="4" fill="#9fb3bd"/>
  <g clip-path="url(#ampCT)"><rect class="aT" style="--d:${d}s" x="0" y="34" width="120" height="66" fill="#f0c674"/></g>
  <g clip-path="url(#ampCB)"><rect class="aB" style="--d:${d}s" x="0" y="112" width="120" height="66" fill="#f0c674"/></g>
  <rect class="fio" x="59" y="99" width="2" height="78" fill="#f0c674"/>
  <path d="M22 22 L98 22 L62 100 L98 178 L22 178 L58 100 Z" fill="rgba(127,240,255,.06)" stroke="#9ff4ff" stroke-width="3" stroke-linejoin="round"/></g></svg>`;
// começa a virar a ampulheta. fase = número da fase nova (0 quando é só uma viagem para um lugar já visitado)
const ampInicio = (dest, fase, min = 3) => { try { const el = ampEl(); AMP.on = true; AMP.t = 0; AMP.min = min; AMP.dest = dest; AMP.fase = fase; AMP.cap = fase || CAP_MUNDO[dest] || 1; AMP.cartao = false;
  el.classList.remove('cartao'); el.querySelector('#ampConteudo').innerHTML = ampSvg(Math.max(3, min + 1.5)) + `<div class="txt">${fase ? 'O tempo vira a página…' : 'Atravessando o tempo…'}</div>`; requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(AMP.falha); AMP.falha = setTimeout(() => ampFim(true), 30000); } catch (e) { console.warn(e); } };
const ampCartao = () => { const el = ampEl(), p = PLANETAS[AMP.cap] || PLANETAS[1]; AMP.cartao = true; el.classList.add('cartao');
  el.querySelector('#ampConteudo').innerHTML = `<div class="box"><div class="fase">${AMP.fase ? 'FASE ' + AMP.fase : 'VOCÊ CHEGOU'}</div><h1>${p[1]}</h1><div class="pl">🪐 Planeta real: ${p[2]}</div><p class="an">⏳ ${p[3]}</p></div>`;
  setTimeout(() => ampFim(), 6500); };
const ampFim = (ja) => { if (!AMP.on && !ja) return; AMP.on = false; clearTimeout(AMP.falha); if (AMP.el) AMP.el.classList.remove('on'); };
const ampTick = dt => { if (!AMP.on || AMP.cartao) return; AMP.t += dt; if (!viagem && MUNDO === AMP.dest && AMP.t > AMP.min) ampCartao(); };

// ================= CONTROLES =================
const toque = { x: 0, z: 0, ativo: false, id: null, corre: false };
let arrasta = null;
const tecla = (e, down) => {
  if (!ativo) return;
  const k = e.key.toLowerCase(); keys[k] = down;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  e.stopImmediatePropagation();
  if (!down || e.repeat) return;
  if (k === 'escape' && ui.tCard.style.display === 'grid' && ui.tCardC.querySelector('#tiF,#tpX')) { fechaCartao(); return; }
  if (k === 'i') { if (ui.tCard.style.display === 'grid' && ui.tCardC.querySelector('#tiF')) fechaCartao(); else if (ui.tCard.style.display !== 'grid' && ui.tDlg.style.display !== 'block') abreInv(); return; }
  if (ui.tCard.style.display === 'grid') return;
  if (k === 'escape') { if (ui.tCard.style.display === 'grid' && !S.feito) return; abreMenu(); return; }
  if (ui.tDlg.style.display === 'block') { if (k === 'e' || k === ' ' || k === 'enter') proxFala(); return; }
  if (introOn) { pulaIntro(); return; }
  if (k === 'e') usarInteracao();
  if (k === ' ') pula();
  if (k === 'f') { if (ctrlEnt() === K) lancaBanana(); else pulso(); }
  if (k === 'c') trocar();
  if (k === 'r' && S.cap >= 2) comeCereal();
  if (k === 'x') alternaOculos();
  if (k === 'h') wrap.classList.toggle('limpo');
  if (k === 'q') usaFerramenta();
  if (k === 't') pausaTempo();
  if (k === 'g') usaEscudo();
  if (k === 'v') curaVerde();
  if (k === 'b') retrocesso();
  if (k === 'z') tremor();
  if (k === '1' && S.poderes.includes('pulso')) { INV().arma = 'pulso'; aviso('Arma: ⚡ Pulso de Energia', 1.4); }
  if (k === '2' && INV().armas.includes('onda')) { INV().arma = 'onda'; aviso('Arma: 💥 Onda de Choque', 1.4); }
};
const pula = () => { const E = ctrlEnt(); if (J.bloq || E.bloq) return;
  if (!E.chao) { if (E === J && S.poderes.includes('jato') && !J.jatoUsado) { J.jatoUsado = true; J.vy = 9.5; som('tiro'); for (let i = 0; i < 14; i++) faisca(J.x + (rnd() - .5) * .4, J.y + .8, J.z + (rnd() - .5) * .4, 0x9fd4ff, .5); } return; }
  if (E === J) J.jatoUsado = false;
  if (E === K) { const forte = K.energia >= 12; E.vy = forte ? (K.forca > 0 ? 18 : 16) : 9; if (forte) { K.energia -= 12; explosao(new T3.Vector3(K.x, K.y + .2, K.z), 0xffc83c, 14); } } else E.vy = 8.4;
  E.chao = false; som('pulo'); };
const alternaOculos = () => {
  if (ctrlEnt() === K) return;
  if (J.bloq || trans) return;
  if (!S.feito) { if (S.poderes.includes('oculos')) aviso('Agora não: as faíscas ainda estão soltas.', 2); return; }
  transformar(J.forma === 'A', false);
};
const onKd = e => tecla(e, true), onKu = e => tecla(e, false);
const onMd = e => { if (!ativo || e.target !== renderer.domElement) return; if (ui.tDlg.style.display === 'block') { proxFala(); return; } if (introOn) { pulaIntro(); return; } if (e.button === 0 && !J.bloq) { if (ctrlEnt() === K) lancaBanana(); else if (J.forma === 'B') pulso(); } arrasta = { x: e.clientX, y: e.clientY, b: e.button }; };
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
  bt('tbPulo', pula); bt('tbTroca', trocar); bt('tbCereal', comeCereal);
  bt('tbE', usarInteracao); bt('tbMais', () => { $('tMais').classList.toggle('aberto'); $('tbMais').textContent = $('tMais').classList.contains('aberto') ? '－' : '＋'; }); bt('tbFerr', usaFerramenta); bt('tbTempo', pausaTempo); bt('tbEscudo', usaEscudo); bt('tbCura', curaVerde); bt('tbRetro', retrocesso); bt('tbTremor', tremor);
  bt('tbCorre', () => { toque.corre = !toque.corre; $('tbCorre').style.background = toque.corre ? 'rgba(98,216,255,.5)' : ''; });
  bt('tbPoder', () => { if (ctrlEnt() === K) lancaBanana(); else pulso(); }); bt('tbTrans', alternaOculos);
};

// ================= MENU =================
const abreMenu = () => {
  cartao(`<div class="cap">CAPÍTULO ${S.cap} · TERRA</div><h2>Pausa</h2>
    <p style="color:#bbb">O jogo salva sozinho em cada missão. Você também pode salvar agora.</p>
    <button class="t-btn" id="tmC">Continuar</button>
    <button class="t-btn g" id="tmS">Salvar checkpoint</button>
    ${S.feito && S.cap === 1 ? '<button class="t-btn" id="tm2">Começar o Capítulo 2</button>' : ''}${S.cap === 2 && C2().feito ? '<button class="t-btn" id="tm3">Começar o Capítulo 3</button>' : ''}${S.cap === 3 && C3().feito ? '<button class="t-btn" id="tm4">Começar o Capítulo 4</button>' : ''}${S.cap === 4 && C4().feito ? '<button class="t-btn" id="tm5">Começar o Capítulo 5</button>' : ''}${S.cap === 5 && C5().feito ? '<button class="t-btn" id="tm6">Começar o Capítulo 6</button>' : ''}${S.cap === 6 && C6().feito ? '<button class="t-btn" id="tm7">Começar o Capítulo 7</button>' : ''}${S.cap === 7 && C7().feito ? '<button class="t-btn" id="tm8">Começar o Capítulo 8</button>' : ''}${S.cap === 8 && C8().feito ? '<button class="t-btn" id="tm9">Começar o Capítulo 9</button>' : ''}${S.cap === 9 && C9().feito ? '<button class="t-btn" id="tm10">Começar o Capítulo 10</button>' : ''}${S.cap === 10 && C10().feito ? '<button class="t-btn" id="tm11">Começar o Capítulo 11</button>' : ''}${S.cap === 11 && C11().feito ? '<button class="t-btn" id="tm12">Começar o Capítulo 12</button>' : ''}${S.cap === 12 && C12().feito ? '<button class="t-btn" id="tm13">Começar o Capítulo 13</button>' : ''}${S.cap === 13 && C13().feito ? '<button class="t-btn" id="tm14">Começar o Capítulo 14</button>' : ''}${S.cap === 14 && C14().feito ? '<button class="t-btn" id="tm15">Começar o Capítulo 15</button>' : ''}
    <button class="t-btn g" id="tmR">Recomeçar o capítulo</button>
    <button class="t-btn g" id="tmM">Voltar ao menu principal</button>
    <p style="color:#9d97c7;font-size:13px;margin-top:12px">W A S D andar · Shift correr · Espaço pular · E usar · arrastar o mouse gira a câmera · roda do mouse aproxima${S.poderes.includes('pulso') ? ' · clique ou F: Pulso de Energia' : ''}${S.feito ? ' · X óculos' : ''}${S.cap >= 2 ? ' · C troca JohnJohn/K7 · R Flocos Estelares (K7)' : ''}${S.cap === 3 ? ' · K7 escala andando contra parede de cipós' : ''} · H tela limpa</p>`);
  $('tmC').onclick = fechaCartao; if ($('tm2')) $('tm2').onclick = iniciaCap2; if ($('tm3')) $('tm3').onclick = iniciaCap3; if ($('tm4')) $('tm4').onclick = iniciaCap4; if ($('tm5')) $('tm5').onclick = iniciaCap5; if ($('tm6')) $('tm6').onclick = iniciaCap6; if ($('tm7')) $('tm7').onclick = iniciaCap7; if ($('tm8')) $('tm8').onclick = iniciaCap8; if ($('tm9')) $('tm9').onclick = iniciaCap9; if ($('tm10')) $('tm10').onclick = iniciaCap10; if ($('tm11')) $('tm11').onclick = iniciaCap11; if ($('tm12')) $('tm12').onclick = iniciaCap12; if ($('tm13')) $('tm13').onclick = iniciaCap13; if ($('tm14')) $('tm14').onclick = iniciaCap14; if ($('tm15')) $('tm15').onclick = iniciaCap15;
  $('tmS').onclick = () => { salvar(false); fechaCartao(); };
  let arm = false; $('tmR').onclick = () => { if (!arm) { arm = true; $('tmR').textContent = 'Tem certeza? Clique de novo'; return; } if (S.cap >= 13) { reinicia13(); return; } if (S.cap === 12) { S.c12 = novoC12(); S.m = 0; S.passo = 0; S.local = 'colosso'; S.posG = { x: PG.x + 4.5, z: PG.z - 4.5, face: Math.PI }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 11) { S.c11 = novoC11(); S.m = 0; S.passo = 0; S.local = 'quietus'; S.posQ = { x: PQ.x + 4.5, z: PQ.z - 4.5, face: Math.PI }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 10) { S.c10 = novoC10(); S.m = 0; S.passo = 0; S.local = 'limite'; S.posL = { x: PL.x + 4.5, z: PL.z + 4.5, face: Math.PI * .75 }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 9) { S.c9 = novoC9(); S.m = 0; S.passo = 0; S.local = 'cronos'; S.posC = { x: PC.x + 3, z: PC.z - 3, face: Math.PI }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 8) { S.c8 = novoC8(); S.m = 0; S.passo = 0; S.local = 'aurelia'; S.posA = { x: PA.x + 4.5, z: PA.z + 4.5, face: Math.PI * .75 }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 7) { S.c7 = novoC7(); S.m = 0; S.passo = 0; S.local = 'umbra'; S.posU = { x: PU.x + 4.5, z: PU.z + 4.5, face: Math.PI * .75 }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 6) { S.c6 = novoC6(); S.m = 0; S.passo = 0; S.local = 'vectra'; S.posV = { x: PV.x + 4.5, z: PV.z + 4.5, face: Math.PI * .75 }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 5) { S.c5 = novoC5(); S.m = 0; S.passo = 0; S.local = 'oryn'; S.posO = { x: POUSO.x + 4.5, z: POUSO.z + 4.5, face: Math.PI * .75 }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} sair(true); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 4) { S.c4 = novoC4(); S.m = 0; S.passo = 0; salvar(true); sair(); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 3) { S.c3 = novoC3(); S.m = 0; S.passo = 0; salvar(true); sair(); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } if (S.cap === 2) { S.c2 = novoC2(); S.m = 0; S.passo = 0; salvar(true); sair(); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); return; } localStorage.removeItem(SAVE); sair(); setTimeout(() => window.ETERNUM_TERRA.iniciar(), 50); };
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
const colide = (nx, nz, ey = J.y) => {
  for (const c of colisores) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), m = c.r + .3; if (d < m && d > 1e-4) { nx = c.x + dx / d * m; nz = c.z + dz / d * m; } }
  for (const b of caixas) { if (b.teto) continue; if (b.base !== undefined && ey > b.base + 2.8 * b.s) continue; if (b.topo !== undefined && ey > b.topo - .3) continue; const cs = Math.cos(-b.rot), sn = Math.sin(-b.rot); let lx = (nx - b.x) * cs - (nz - b.z) * sn, lz = (nx - b.x) * sn + (nz - b.z) * cs; const hw = b.w / 2 + .3, hd = b.d / 2 + .3;
    if (Math.abs(lx) < hw && Math.abs(lz) < hd) { if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx) * hw; else lz = Math.sign(lz) * hd; const c2 = Math.cos(b.rot), s2 = Math.sin(b.rot); nx = b.x + lx * c2 - lz * s2; nz = b.z + lx * s2 + lz * c2; } }
  // tronco: só passa pulando
  const t = objs.tronco; if (t) { const cs = Math.cos(-t.rot), sn = Math.sin(-t.rot); const lx = (nx - t.x) * cs - (nz - t.z) * sn, lz = (nx - t.x) * sn + (nz - t.z) * cs;
    if (Math.abs(lx) < t.comp / 2 && Math.abs(lz) < .7 && ey < hgt(nx, nz) + t.alt) { const lzN = Math.sign(lz || 1) * .7; const c2 = Math.cos(t.rot), s2 = Math.sin(t.rot); nx = t.x + lx * c2 - lzN * s2; nz = t.z + lx * s2 + lzN * c2; } }
  // lago fundo e borda do mundo
  const dl = MUNDO === 'terra' ? Math.hypot(nx - LAGO.x, nz - LAGO.z) : 1e9; if (dl < LAGO.r - 2) { nx = LAGO.x + (nx - LAGO.x) / dl * (LAGO.r - 2); nz = LAGO.z + (nz - LAGO.z) / dl * (LAGO.r - 2); }
  const db = Math.hypot(nx, nz); if (db > 148) { nx *= 148 / db; nz *= 148 / db; }
  return [nx, nz];
};
let passoSom = 0, pingT = 0, k7T = 6;
const atualiza = dt => {
  tempo += dt; dtE = dt * (pausaT > 0 ? .12 : 1) * fatorTempo();
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) ui.tMsg.style.opacity = 0; }
  passoTrans(dt);
  // movimento (personagem controlado) — ↑/W frente, ↓/S trás, →/D direita, ←/A esquerda (relativo à câmera)
  const CE = ctrlEnt();
  let mx = 0, mz = 0;
  if (!J.bloq && !CE.bloq) { if (keys.w || keys.arrowup) mz -= 1; if (keys.s || keys.arrowdown) mz += 1; if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1; if (toque.ativo) { mx += toque.x; mz += toque.z; } }
  const corre = (keys.shift || toque.corre || (toque.ativo && Math.hypot(toque.x, toque.z) > .85)) && !J.bloq;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const vMax = CE === K ? (corre ? 9.4 : 4.8) * (K.forca > 0 ? 1.2 : 1) : (corre ? 8.2 : 4.3) * (J.forma === 'B' ? 1.12 : 1);
  if (!cena) moveEnt(CE, mag > .05 ? Math.atan2(mx, mz) + camS.yaw : null, mag * vMax, dt);
  if (S.cap >= 2 && k7Mundo.g.visible && !cena && !C2().falha && !escala) segue(CE === K ? J : K, CE, dt);
  if (!J.bloq) J.energia = Math.min(100, J.energia + dt * (DIFICIL() ? 10 : 14));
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
  jj.position.set(J.x, J.y + .04, J.z); jj.rotation.y = J.face;
  animaModelos(dt);
  if (J.forma === 'B') { u.aura.rotation.z += dt * 1.5; u.aura.material.opacity = .18 + Math.sin(tempo * 3) * .07; }
  // K7 na mochila: às vezes vira a cabeça sozinho (mistério do Capítulo 2)
  const k7 = u.k7.userData; k7T -= dt;
  if (k7T < 0) { k7T = 9 + rnd() * 10; k7.olha = 1.6; }
  if (k7.olha > 0) { k7.olha -= dt; const giro = Math.sin(clamp(k7.olha / 1.6, 0, 1) * Math.PI); k7.cab.rotation.y = giro * .9; if (GLB.k7P) GLB.k7P.g.rotation.y = Math.PI * .9 + giro * .7; if (!S.k7piscou && S.cap === 1 && k7.olha < .2 && S.m >= 1) { S.k7piscou = true; aviso('…Por um segundo, pareceu que o <b>K7</b> virou a cabeça sozinho.', 4); } }
  // missões por chegada
  const p = passoAtual();
  if (S.cap === 1 && !J.bloq && p && p.alvo && !p.usar && Math.hypot(J.x - p.alvo[0], J.z - p.alvo[1]) < p.raio) {
    if (MISSOES[S.m].id === 'cesta') { dialogo([['JohnJohn', 'As pegadas param aqui… mas meu relógio de pulso começou a apitar. Que estranho.']], avanca); }
    else { som('pega'); avanca(); }
  }
  if (MUNDO === 'terra') {
  // pegadas aparecem aos poucos
  objs.pegadas.forEach((pg, i) => { const alvoO = pg.vista ? .85 : 0; pg.g.children.forEach(c => { c.material.opacity = lerp(c.material.opacity, alvoO * (.6 + .4 * Math.sin(tempo * 3 + i)), dt * 2); }); });
  // fragmentos + ping do relógio
  if (S.cap === 1 && MISSOES[S.m] && MISSOES[S.m].id === 'pulso') {
    let md = 1e9; objs.frag.forEach((f, i) => { if (S.frag.includes(i)) return; const d = Math.hypot(J.x - f.x, J.z - f.z); md = Math.min(md, d); f.l.intensity = d < 12 ? 1.2 : 0; f.cr.material.emissiveIntensity = d < 12 ? 1.6 : .4;
      if (d < 1.6) { S.frag.push(i); f.g.visible = false; som('pega'); acao(J, 'pegar', .8); explosao(f.g.position.clone().setY(f.g.position.y + .5), 0x62d8ff, 18); aviso(`Fragmento ${S.frag.length}/3. Está morno e vibra na mão.`, 2.5);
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
  }
  // faíscas
  faiscas.forEach(f => { f.fase += dt; f.g.position.x = f.base.x + Math.sin(f.fase * .9) * 2.5; f.g.position.z = f.base.z + Math.cos(f.fase * .7) * 2.5; f.g.position.y = hgt(f.g.position.x, f.g.position.z) + 1.8 + Math.sin(f.fase * 2.3) * .5; f.h.scale.setScalar(1 + Math.sin(f.fase * 9) * .2); if (rnd() < .3) faisca(f.g.position.x, f.g.position.y, f.g.position.z, 0xffb347, .5); });
  // tiros
  tiros = tiros.filter(t => { t.vida -= dt;
    if (t.alvo && (faiscas.includes(t.alvo) || (sentinelas.includes(t.alvo) && !t.alvo.caindo) || (condutores.includes(t.alvo) && !t.alvo.aceso) || (t.alvo.tipoIni && !t.alvo.caindo))) { const a = t.alvo.hy !== undefined ? t.alvo.g.position.clone().setY(t.alvo.g.position.y + t.alvo.hy) : t.alvo.g.position, dx = a.x - t.g.position.x, dy = a.y - t.g.position.y, dz = a.z - t.g.position.z, d = Math.hypot(dx, dy, dz); t.vx = lerp(t.vx, dx / d * 24, dt * 6); t.vy = lerp(t.vy, dy / d * 24, dt * 6); t.vz = lerp(t.vz, dz / d * 24, dt * 6); }
    t.g.position.x += t.vx * dt; t.g.position.y += t.vy * dt; t.g.position.z += t.vz * dt;
    if (rnd() < .8) faisca(t.g.position.x, t.g.position.y, t.g.position.z, 0x62d8ff, .3);
    const hit = faiscas.find(f => f.g.position.distanceTo(t.g.position) < .8);
    if (hit) { explosao(hit.g.position, 0xfff1a8, 34); som('bum'); scene.remove(hit.g); faiscas = faiscas.filter(f => f !== hit); S.faiscas++; atualizaObjetivo(); salvar(true); if (S.faiscas >= 3) concluiCapitulo(); }
    const hc = !hit && condutores.find(c => !c.aceso && S.cap === 4 && LISTA()[S.m] && LISTA()[S.m].id === 'motores' && c.bola.position.distanceTo(t.g.position) < 1); if (hc) { acendeCondutor(hc, true); atualizaObjetivo(); salvar(true); }
    const hx = !hit && !hc && alvosVivos().find(c => c.g.position.clone().setY(c.g.position.y + (c.hy !== undefined ? c.hy : c.tipoIni === 'drone' ? 0 : .4)).distanceTo(t.g.position) < (c.hr || 1.2)); if (hx) derruba(hx);
    const hs = !hit && !hc && !hx && sentinelas.find(s => !s.caindo && s.g.position.distanceTo(t.g.position) < 1.1); if (hs) { explosao(t.g.position, 0x62d8ff, 20); som('bum'); derrubaSentinela(hs); }
    if (hit || hs || hc || hx || t.vida <= 0) { scene.remove(t.g); return false; } return true; });
  particulas = particulas.filter(p => { p.vida -= dt; if (p.cresce) p.m.scale.multiplyScalar(1 + p.cresce * dt); p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.vy -= dt * 1.5; if (p.comp) p.m.scale.setScalar(Math.max(.05, p.vida / p.max)); else p.m.material.opacity = p.vida / p.max; if (p.vida <= 0) { scene.remove(p.m); if (!p.comp) { p.m.geometry.dispose(); p.m.material.dispose(); } return false; } return true; });
  // farol
  if (objs.farol.visible) { objs.farol.userData.anel.scale.setScalar(1 + Math.sin(tempo * 3) * .12); objs.farol.userData.f.material.opacity = .14 + Math.sin(tempo * 2) * .06; }
  // botões de toque
  $('tbPoder').hidden = !((ctrlEnt() === J && J.forma === 'B' && S.poderes.includes('pulso')) || ctrlEnt() === K); $('tbTrans').hidden = !S.feito || ctrlEnt() === K; $('tbTroca').hidden = !(S.cap >= 2 && C2().k7real); $('tbCereal').hidden = ctrlEnt() !== K;
  atualizaCap2(dt); atualizaCap3(dt); atualizaCap4(dt); atualizaOryn(dt); atualizaVectra(dt); atualizaUmbra(dt); atualizaAurelia(dt); atualizaCronos(dt); atualizaLimite(dt); atualizaQuietus(dt); atualizaColosso(dt); atualiza13(dt); ampTick(dt); atualizaViagem(dt);
  const proxCap = ((S.cap === 1 && S.feito) || (S.cap === 2 && C2().feito) || (S.cap === 3 && C3().feito) || (S.cap === 4 && C4().feito && MUNDO === 'terra') || (S.cap === 5 && C5().feito && MUNDO === 'oryn') || (S.cap === 6 && C6().feito && MUNDO === 'vectra') || (S.cap === 7 && C7().feito && MUNDO === 'umbra') || (S.cap === 8 && C8().feito && MUNDO === 'aurelia') || (S.cap === 9 && C9().feito && MUNDO === 'cronos') || (S.cap === 10 && C10().feito && MUNDO === 'limite') || (S.cap === 11 && C11().feito && MUNDO === 'quietus') || (S.cap === 12 && C12().feito && MUNDO === 'colosso') || (S.cap === 13 && C13().feito && MUNDO === 'nihil') || (S.cap === 14 && C14().feito && MUNDO === 'forja')) && !J.bloq && !trans && !viagem; $('tCap2').style.display = proxCap ? 'block' : 'none';
  if (proxCap) { const tx = '▶ Começar o Capítulo ' + (S.cap + 1); if ($('tCap2').textContent !== tx) $('tCap2').textContent = tx; }
  atualizaExtras(dt);
  $('tbFerr').hidden = INV().ferrAtiva !== 'scanner'; $('tbTempo').hidden = !S.poderes.includes('pausa'); $('tbEscudo').hidden = !S.poderes.includes('escudo'); $('tbCura').hidden = !S.poderes.includes('cura'); $('tbRetro').hidden = !S.poderes.includes('retro'); $('tbTremor').hidden = !S.poderes.includes('tremor');
  $('tbMais').hidden = ['tbTrans', 'tbFerr', 'tbTempo', 'tbEscudo', 'tbCereal', 'tbCura', 'tbRetro', 'tbTremor'].every(k => $(k).hidden);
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
    <button class="t-btn" id="tc2">Começar o Capítulo 2</button>
    <button class="t-btn g" id="tcC">Continuar explorando</button>
    <button class="t-btn g" id="tcM">Voltar ao menu principal</button>`);
    $('tc2').onclick = iniciaCap2;
    $('tcC').onclick = () => { fechaCartao(); atualizaObjetivo(); };
    $('tcM').onclick = () => sair();
  }, 1200);
};

// ================= CÂMERA (híbrida) =================
const camAlvo = new T3.Vector3(), camPos = new T3.Vector3();
const atualizaCamera = dt => {
  if (camViagem()) return;
  if (camVoo(dt)) return;
  if (camPouso(dt)) return;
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
  const E = ctrlEnt();
  if ((faiscas.length && J.forma === 'B' && E === J) || (E === K && (drones.length || mae)) || sentinelas.length || alvosVivos().length) { lado = .55; dist = Math.min(dist, 5.2); } // combate: ombro
  if (E === K) { alt = 2.2; dist = Math.max(dist + 2.2, 6.4); } // câmera mais alta e afastada para o K7 gigante
  const pt = dentroCab ? Math.max(camS.pitch, .85) : camS.pitch; if (dentroCab) dist = Math.min(dist, 4.4);
  const cy = Math.cos(pt), sy = Math.sin(pt);
  camAlvo.set(E.x + Math.cos(camS.yaw) * lado, E.y + alt, E.z - Math.sin(camS.yaw) * lado);
  camPos.set(camAlvo.x + Math.sin(camS.yaw) * cy * dist, camAlvo.y + sy * dist, camAlvo.z + Math.cos(camS.yaw) * cy * dist);
  { const dx = camPos.x - PEDRA.x, dz = camPos.z - PEDRA.z, d = Math.hypot(dx, dz); if (d < 2.2) { camPos.x = PEDRA.x + dx / d * 2.2; camPos.z = PEDRA.z + dz / d * 2.2; } }
  const ch = chaoEm(camPos.x, camPos.z, camPos.y) + .5; if (camPos.y < ch) camPos.y = ch;
  if (MUNDO === 'terra' && Math.hypot(E.x - CAV.x, E.z - CAV.z) < CAV.r - .3) { const dx = camPos.x - CAV.x, dz = camPos.z - CAV.z, d = Math.hypot(dx, dz), m = CAV.r - 1; if (d > m) { camPos.x = CAV.x + dx / d * m; camPos.z = CAV.z + dz / d * m; } const teto = objs.c3.base + Math.sqrt(Math.max(0, CAV.r * CAV.r - m * m)) + .3; if (camPos.y > teto) camPos.y = Math.max(teto, E.y + .8); }
  cam.position.lerp(camPos, clamp(dt * 8, 0, 1)); cam.lookAt(camAlvo);
};

// ================= LAÇO =================
let jj = null;
const laco = agora => {
  if (!ativo) return; raf = requestAnimationFrame(laco);
  const dtr = (agora - ultimo) / 1000 || 0, dt = Math.min(.05, dtr); ultimo = agora;
  if (dtr > 0 && dtr < 1) { resol.acc += dtr; resol.n++; if (resol.acc > 2) { const fps = resol.n / resol.acc; resol.acc = 0; resol.n = 0; const alvo = fps < 40 ? Math.max(.55, resol.pr - .15) : fps > 57 ? Math.min(resol.max, resol.pr + .1) : resol.pr; if (Math.abs(alvo - resol.pr) > .01) { resol.pr = alvo; renderer.setPixelRatio(alvo); tamanho(); } } }
  try { if (ui.tCard.style.display !== 'grid') atualiza(dt); atualizaCamera(dt);
    sol.position.set(J.x + 55, J.y + 38, J.z - 74); sol.target.position.set(J.x, J.y, J.z);
    if (espaco && espaco.on) renderer.render(espaco.scene, espaco.cam); else renderer.render(scene, cam);
  } catch (e) { console.error(e); aviso('Erro no jogo (mande um print): ' + e.message, 8); }
};
const tamanho = () => { if (!renderer) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (espaco) { espaco.cam.aspect = w / h; espaco.cam.updateProjectionMatrix(); } };

const iniciar = () => {
  if (ativo) return;
  window.ETERNUM_PAUSA = true; ativo = true;
  colisores = []; caixas = []; cabinas = []; tiros = []; faiscas = []; particulas = []; anim.length = 0; keys = {};
  const sv = lerSave();
  S = sv || novoS(); MUNDO = S.local === 'nihil' && S.cap >= 13 ? 'nihil' : S.local === 'forja' && S.cap >= 14 ? 'forja' : S.local === 'trono' && S.cap >= 15 ? 'trono' : S.local === 'oryn' && S.cap >= 5 ? 'oryn' : S.local === 'vectra' && S.cap >= 6 ? 'vectra' : S.local === 'umbra' && S.cap >= 7 ? 'umbra' : S.local === 'aurelia' && S.cap >= 8 ? 'aurelia' : S.local === 'cronos' && S.cap >= 9 ? 'cronos' : S.local === 'limite' && S.cap >= 10 ? 'limite' : S.local === 'quietus' && S.cap >= 11 ? 'quietus' : S.local === 'colosso' && S.cap >= 12 ? 'colosso' : 'terra';
  for (const k in objs) delete objs[k]; extras = []; porta3 = null; craxos = []; viagem = null; pousoCena = null; escudoM = null; escudoT = 0; escudoCd = 0; impulso.clear(); naveO = null; dronesO = []; zip = null; corda = null; portaoV = null; inimU = []; raiosU = []; phan = null; vort = null; dark = null; lanterna = null; titan = null; ondasT = []; ponteM = {}; histJ = []; ultimoSeguro = null; guardasL = []; meteoros = []; overM = null; fluxoQ = 1; notasM = []; guardasQ = []; arauto = null; lumensQ = []; pisadas = []; coletoresL = []; pernas = []; reset13();
  montarUI(); montarCena();
  jj = construirJohnJohn(); scene.add(jj); montarK7Mundo(); linearizar(scene);
  const P0 = MUNDO === 'nihil' ? (S.posN || { x: PN.x + 4.5, z: PN.z - 4.5, face: Math.PI }) : MUNDO === 'forja' ? (S.posF || { x: PF.x + 4.5, z: PF.z - 4.5, face: Math.PI }) : MUNDO === 'trono' ? (S.posT || { x: PT.x + 4.5, z: PT.z - 4.5, face: Math.PI }) : MUNDO === 'oryn' ? (S.posO || { x: POUSO.x + 4.5, z: POUSO.z + 4.5, face: Math.PI * .75 }) : MUNDO === 'vectra' ? (S.posV || { x: PV.x + 4.5, z: PV.z + 4.5, face: Math.PI * .75 }) : MUNDO === 'umbra' ? (S.posU || { x: PU.x + 4.5, z: PU.z + 4.5, face: Math.PI * .75 }) : MUNDO === 'aurelia' ? (S.posA || { x: PA.x + 4.5, z: PA.z + 4.5, face: Math.PI * .75 }) : MUNDO === 'cronos' ? (S.posC || { x: PC.x + 3, z: PC.z - 3, face: Math.PI }) : MUNDO === 'limite' ? (S.posL || { x: PL.x + 4.5, z: PL.z + 4.5, face: Math.PI * .75 }) : MUNDO === 'quietus' ? (S.posQ || { x: PQ.x + 4.5, z: PQ.z - 4.5, face: Math.PI }) : MUNDO === 'colosso' ? (S.posG || { x: PG.x + 4.5, z: PG.z - 4.5, face: Math.PI }) : S.pos;
  J.x = P0.x; J.z = P0.z; J.face = P0.face; J.y = hgt(J.x, J.z); J.forma = S.forma || 'A'; J.energia = 100; J.bloq = false; J.vel = 0;
  jj.userData.A.visible = J.forma === 'A'; jj.userData.B.visible = J.forma === 'B'; jj.userData.oculos.visible = J.forma === 'A';
  camS.yaw = J.face + Math.PI;
  if (S.poderes.includes('pulso')) ui.tBar.style.display = 'block';
  if (MUNDO === 'terra') {
  if (S.cap === 1 && S.m === MISSOES.findIndex(x => x.id === 'pulso')) ui.tPing.style.display = 'block';
  if (S.cap > 1 || S.m >= MISSOES.findIndex(x => x.id === 'cesta')) objs.pegadas.forEach(p => p.vista = true);
  if (S.poderes.includes('oculos')) { objs.pedra.anel.visible = true; objs.pedra.luz.intensity = 3; objs.pedra.m.material.emissiveIntensity = .5; }
  }
  if (S.cap === 1 && !S.feito && MISSOES[S.m] && MISSOES[S.m].id === 'poder') criaFaiscas();
  drones = []; mae = null; bananas = []; orbes = []; coletaveis = []; cereais = []; armadilhas = []; sentinelas = []; escala = false; nave = null; moedasM = []; condutores = []; voo = null; espaco = null; moduloM = null; pausaT = 0; scanT = 0; scanCd = 0; dentroCab = null; cena = null; controle = 'J';
  K.vida = 100; K.energia = 100; K.forca = 0; K.vel = 0; K.vy = 0;
  if (S.cap >= 2 && novoMundo()) { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; cria13(); }
  else if (S.cap >= 2 && (MUNDO === 'quietus' || MUNDO === 'colosso')) { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; if (MUNDO === 'quietus') { criaQuietus(); if (C11().pousou && !C11().feito) iniciaMissao(); } else { criaColosso(); if (C12().pousou && !C12().feito) iniciaMissao(); } }
  else if (S.cap >= 2 && (MUNDO === 'cronos' || MUNDO === 'limite')) { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; if (MUNDO === 'cronos') { criaCronos(); if (C9().pousou && !C9().feito) iniciaMissao(); } else { criaLimite(); if (C10().pousou && !C10().feito) iniciaMissao(); } }
  else if (S.cap >= 2 && MUNDO === 'aurelia') { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; if (C8().pousou && !C8().feito) iniciaMissao(); }
  else if (S.cap >= 2 && MUNDO === 'umbra') { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; criaUmbra(); if (C7().pousou && !C7().feito) iniciaMissao(); }
  else if (S.cap >= 2 && MUNDO === 'vectra') { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; criaVectra(); if (C6().pousou && !C6().feito) iniciaMissao(); }
  else if (S.cap >= 2 && MUNDO === 'oryn') { const c2 = C2(); K.x = J.x + 1.5; K.z = J.z + 1.5; K.face = J.face; K.y = hgt(K.x, K.z); if (c2.k7real && !c2.falha) controle = c2.ctrl || 'J'; criaOryn(); if (C5().pousou && !C5().feito) iniciaMissao(); }
  else if (S.cap >= 2) { const c2 = C2(); criaCap2(); const kp = c2.K || { x: J.x + 1.5, z: J.z + 1.5, face: J.face }; K.x = kp.x; K.z = kp.z; K.face = kp.face; K.y = hgt(K.x, K.z);
    if (c2.k7real && !c2.falha) { controle = c2.ctrl || 'J'; } if (S.cap === 2 && !c2.feito) iniciaMissao(); }
  if (S.cap >= 3 && MUNDO === 'terra') { criaCap3(); if (S.cap === 3 && !C3().feito) iniciaMissao(); }
  if (S.cap >= 4 && MUNDO === 'terra') { criaCap4(); if (S.cap === 4 && !C4().feito) iniciaMissao(); }
  addEventListener('keydown', onKd, true); addEventListener('keyup', onKu, true);
  addEventListener('mousedown', onMd); addEventListener('mousemove', onMm); addEventListener('mouseup', onMu); addEventListener('wheel', onWheel, { passive: true }); addEventListener('resize', tamanho);
  addEventListener('contextmenu', bloqCtx);
  ui.tMenuB.onclick = abreMenu; if (wrap.classList.contains('toque')) ui.tMenuB.textContent = '☰'; ui.tObj.onclick = () => { ui.tObj.classList.remove('curto'); clearTimeout(objetivo.t); objetivo.t = setTimeout(() => ui.tObj && ui.tObj.classList.add('curto'), 9000); }; $('tInvB').onclick = () => { if (ui.tCard.style.display !== 'grid' && ui.tDlg.style.display !== 'block') abreInv(); }; ui.tInt.addEventListener('click', e => { e.stopPropagation(); usarInteracao(); }); ui.tInt.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); usarInteracao(); }, { passive: false }); ui.tDlg.onclick = proxFala; $('tCap2').onclick = () => { if (!J.bloq) (S.cap === 1 ? iniciaCap2 : S.cap === 2 ? iniciaCap3 : S.cap === 3 ? iniciaCap4 : S.cap === 4 ? iniciaCap5 : S.cap === 5 ? iniciaCap6 : S.cap === 6 ? iniciaCap7 : S.cap === 7 ? iniciaCap8 : S.cap === 8 ? iniciaCap9 : S.cap === 9 ? iniciaCap10 : S.cap === 10 ? iniciaCap11 : S.cap === 11 ? iniciaCap12 : S.cap === 12 ? iniciaCap13 : S.cap === 13 ? iniciaCap14 : iniciaCap15)(); };
  montarToque(); tamanho();
  for (const k in GLB) delete GLB[k];
  objetivo(''); jj.visible = false; J.bloq = true;
  ultimo = performance.now(); raf = requestAnimationFrame(laco);
  carregaModelos().then(falhas => {
    if (!ativo) return;
    ui.tCard.style.display = 'none'; jj.visible = true; J.bloq = false;
    if (S.cap >= 2 && C2().k7real && !C2().falha) k7Lugar('real');
    if (MUNDO === 'oryn' && !C5().pousou) { comecaPouso(); return; }
    if (MUNDO === 'vectra' && !C6().pousou) { comecaPouso(); return; }
    if (MUNDO === 'umbra' && !C7().pousou) { comecaPouso(); return; }
    if (MUNDO === 'aurelia' && !C8().pousou) { comecaPouso(); return; }
    if (MUNDO === 'cronos' && !C9().pousou) { comecaPouso(); return; }
    if (MUNDO === 'limite' && !C10().pousou) { comecaPouso(); return; }
    if (MUNDO === 'quietus' && !C11().pousou) { comecaPouso(); return; }
    if (MUNDO === 'colosso' && !C12().pousou) { comecaPouso(); return; }
    if (novoMundo() && !CN().pousou) { comecaPouso(); return; }
    if (falhas.length) aviso('Não consegui carregar: ' + falhas.join(' · ') + '. Mande um print para o suporte.', 12);
    if (!sv) intro(); else { if (novoMundo()) titulo({ nihil: 'CAPÍTULO 13 · NIHIL', forja: 'CAPÍTULO 14 · FORJA', trono: 'CAPÍTULO 15 · TRONO' }[MUNDO], 'A Segunda Saga · modo difícil', 2.6); else if (MUNDO === 'quietus') titulo('CAPÍTULO 11 · QUIETUS', 'Outros Universos', 2.6); else if (MUNDO === 'colosso') titulo('CAPÍTULO 12 · COLOSSAL', 'Outros Universos', 2.6); else if (MUNDO === 'limite') titulo('CAPÍTULO 10 · LIMITES', 'Os Limites do Universo', 2.6); else if (MUNDO === 'cronos') titulo('CAPÍTULO 9 · SANTUÁRIO', 'A Origem da Energia Eternum', 2.6); else if (MUNDO === 'aurelia') titulo('CAPÍTULO 8 · AURÉLIA', 'A Guerra das Galáxias', 2.6); else if (MUNDO === 'umbra') titulo('CAPÍTULO 7 · SOMBRAS', 'O Planeta das Sombras', 2.6); else if (MUNDO === 'vectra') titulo('CAPÍTULO 6 · VECTRA', 'O Planeta dos Engenheiros', 2.6); else if (MUNDO === 'oryn') titulo('CAPÍTULO 5 · ORYN', 'Primeiro Contato', 2.6); else if (S.cap === 4) titulo('CAPÍTULO 4 · CHECKPOINT', 'A Construção da Primeira Nave', 2.6); else if (S.cap === 3) titulo('CAPÍTULO 3 · CHECKPOINT', 'Os Segredos Escondidos da Terra', 2.6); else if (S.cap === 2) titulo('CAPÍTULO 2 · CHECKPOINT', 'O Segredo de K7', 2.6); else titulo('CAPÍTULO 1 · CHECKPOINT', 'O Despertar na Terra', 2.6); atualizaObjetivo(); }
  });
};
const bloqCtx = e => { if (ativo) e.preventDefault(); };
const sair = (silencioso) => {
  ativo = false; cancelAnimationFrame(raf);
  removeEventListener('keydown', onKd, true); removeEventListener('keyup', onKu, true);
  removeEventListener('mousedown', onMd); removeEventListener('mousemove', onMm); removeEventListener('mouseup', onMu); removeEventListener('wheel', onWheel); removeEventListener('resize', tamanho); removeEventListener('contextmenu', bloqCtx);
  try { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e) {}
  wrap.remove(); const st = $('terraCss'); if (st) st.remove(); ui = {}; introOn = false; trans = null; dlgFila = []; J.bloq = false;
  if (silencioso === true) return;
  const st0 = $('start'); if (st0) st0.style.display = '';
  if (window.ETERNUM_MENU) window.ETERNUM_MENU();
};

window.ETERNUM_TERRA = { iniciar, sair, get estado() { return S; }, get jogador() { return J; },
  // atalhos para testes automáticos
  _teste: { colet: () => coletaveis.map(c => ({ x: c.g.position.x, z: c.g.position.z, t: c.tipo })), camK: (d, yaw, pit) => { camS.dist = d; camS.yaw = K.face + yaw; camS.pitch = pit; }, kpos: () => ({ x: K.x, y: K.y, z: K.z, face: K.face, vel: K.vel }),
  c13: () => JSON.parse(JSON.stringify(C13())), c14: () => JSON.parse(JSON.stringify(C14())), c15: () => JSON.parse(JSON.stringify(C15())), vida: () => ({ j: VID.j, k: VID.k, timer: VID.timer, timerOn: VID.timerOn, quedas: S.quedas || 0 }), setVida: v => { VID.j = v; }, pos13: () => ({ PN, PIL13, PRIS, BRASAS, PF, FORN, ARENA, PORTAO, PT, TRC, ANC15 }), titanCansa: () => { if (titanF) { titanF.estado = 'cansado'; titanF.t = 0; } }, titanFEst: () => titanF && { est: titanF.estado, hp: titanF.hp, invul: titanF.invul }, overEst: () => overT && { hp: overT.hp, invul: overT.invul, eclipse }, naLava: (x, z) => naLava(x, z), runas: () => window.__eternumRunas,
  c11: () => JSON.parse(JSON.stringify(C11())), c12: () => JSON.parse(JSON.stringify(C12())), posQ: () => ({ PQ, VAEL, NOTAS, RELOGIO }), posG: () => ({ PG, BRU, FLOR }), fluxo: () => fluxoQ, dtE: () => dtE, tremor: () => tremor(),
  c9: () => JSON.parse(JSON.stringify(C9())), c10: () => JSON.parse(JSON.stringify(C10())), posC: () => ({ PC, GUARD, ORBES9, ENGR }), posL: () => ({ PL, FAROIS, DEVOR }), retro: () => retrocesso(), queda: () => { J.y = -20; },
  c8: () => JSON.parse(JSON.stringify(C8())), posA: () => ({ PA, CAMPA, FORTE, BOSQUE, POCO, AUREON, LYRA }), cansar: () => { if (titan) { titan.estado = 'cansado'; titan.t = -6; } }, titanEst: () => titan && { est: titan.estado, hp: titan.hp },
  c7: () => JSON.parse(JSON.stringify(C7())), posU: () => ({ PU, PORTAL, CAMPO, COVIL: { x: COVIL.x, z: COVIL.z }, ANF }), inim: () => inimU.filter(c => !c.caindo).map(c => ({ t: c.tipoIni, x: c.g.position.x, y: c.g.position.y, z: c.g.position.z, est: c.estado, vis: c.vis, hp: c.hp })), alvos: () => alvosVivos().map(c => c.tipoIni), golpeTipo: t => { const c = alvosVivos().find(x => x.tipoIni === t); if (c) derruba(c); return !!c; }, revela: () => { if (phan) phan.vis = 6; }, tontear: () => { if (vort) { vort.estado = 'tonto'; vort.t = -5; } },
  camera: (d, yaw, pit) => { camS.dist = d; camS.yaw = J.face + yaw; camS.pitch = pit; }, rigInfo: () => { const r = GLB[J.forma === 'A' ? 'jjA' : 'jjB']; return r && r.rig && r.rig.info; },
  c6: () => JSON.parse(JSON.stringify(C6())), nave: () => JSON.parse(JSON.stringify(NAVEUP())), drones6: () => dronesO.filter(d => !d.caindo).map(d => ({ x: d.g.position.x, y: d.g.position.y, z: d.g.position.z })), cristaisV: () => cristaisM.filter(m => m.g.visible).map(m => [m.x, m.z]), posV: () => ({ PV, OMEGA, TERM, NEXA, ANCORA, OFI, PLAT, MOEDA_V }), zip: () => !!zip, pula: () => pula(),
  mundo: () => MUNDO, partir, c5: () => JSON.parse(JSON.stringify(C5())), craxos: () => craxos.filter(c => !c.caindo).map(c => ({ x: c.g.position.x, y: c.g.position.y, z: c.g.position.z })), pouso: () => !!pousoCena, viagem: () => !!viagem, escudo: usaEscudo, escudoT: () => escudoT, pos: () => ({ POUSO, ALDEIA, MONO, FAZ, NEV, THESSA }), geiseres: () => geiseres.map(g => [g.x, g.z]), yaw: a => { camS.yaw = a - Math.PI; }, inv: () => JSON.parse(JSON.stringify(INV())), abreInv, scan: usaFerramenta, pausa: pausaTempo, pausaT: () => pausaT, dentro: () => dentroCab && dentroCab.id, cabPos: (id, lx, lz) => loc2mundo(CABS.find(c => c.id === id), lx, lz), ganha, onda: ondaChoque,
  cap4: () => iniciaCap4(), c4: () => JSON.parse(JSON.stringify(C4())), voo: () => voo && { fase: voo.fase, t: voo.t }, espaco: () => !!(espaco && espaco.on), condutores: () => condutores.map(c => ({ x: c.bola.position.x, y: c.bola.position.y, z: c.bola.position.z, aceso: c.aceso })), moedas: () => moedasM.filter(m => m.g.visible).map(m => [m.x, m.z]), hide: () => [HIDE.x, HIDE.z], nave: () => [NAVE.x, NAVE.z], comer: () => comeCereal(),
  cap3: () => iniciaCap3(), c3: () => JSON.parse(JSON.stringify(C3())), sent: () => sentinelas.map(s => ({ x: s.g.position.x, y: s.g.position.y, z: s.g.position.z, caindo: s.caindo })), escala: () => escala, trocar, porta: () => porta3 && porta3.t, forma: b => { J.forma = b ? 'B' : 'A'; trocaVisual(); },
  gesto: t => acao(ctrlEnt(), t, 3), cap2: () => iniciaCap2(), maisCereal: () => { C2().cereal += 3; }, k7: () => ({ x: K.x, y: K.y, z: K.z, vida: K.vida, forca: K.forca, ctrl: controle }), c2: () => JSON.parse(JSON.stringify(C2())), moverK: (x, z) => { K.x = x; K.z = z; K.y = chaoEm(x, z, 99); }, drones: () => drones.map(d => ({ x: d.g.position.x, y: d.g.position.y, z: d.g.position.z, caindo: d.caindo })), mae: () => mae && { hp: mae.hp, x: mae.g.position.x, y: mae.g.position.y, z: mae.g.position.z }, faceK: a => { K.face = a; }, cam: () => ({ x: cam.position.x, z: cam.position.z }), glb: () => Object.keys(GLB).map(k => k + ':' + Object.keys(GLB[k].acoes).join('+')), visivel: () => ({ corpo: jj.userData.corpo.visible, A: GLB.jjA ? GLB.jjA.g.visible : null, B: GLB.jjB ? GLB.jjB.g.visible : null }), mover: (x, z) => { J.x = x; J.z = z; J.y = hgt(x, z); }, usar: () => perto && perto.acao(), fala: () => proxFala(), pulso, missao: () => LISTA()[S.m] && LISTA()[S.m].id, perto: () => perto && perto.rotulo, faiscas: () => faiscas.map(f => f.g.position.clone()), trans: () => !!trans, intro: () => introOn, pulaIntro, face: a => { J.face = a; } } };
})();
