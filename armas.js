/* =====================================================
   ARMAS, LUNETA, SOM E MÚSICA (versão 9.2)
   Vem DEPOIS do script.js. Usa as variáveis dele.
   ===================================================== */

const ARMAS = [
  { id:'glock',  nome:'Glock-18',     tipo:'Pistola', rpm:400, auto:false, som:'pistola' },
  { id:'usp',    nome:'USP-S',        tipo:'Pistola', rpm:353, auto:false, som:'silenciada' },
  { id:'deagle', nome:'Desert Eagle', tipo:'Pistola', rpm:267, auto:false, som:'pesada' },
  { id:'ak',     nome:'AK-47',        tipo:'Rifle',   rpm:600, auto:true,  som:'rifle' },
  { id:'m4',     nome:'M4A4',         tipo:'Rifle',   rpm:667, auto:true,  som:'rifle2' },
  { id:'awp',    nome:'AWP',          tipo:'Sniper',  rpm:120, auto:false, som:'sniper', luneta:true }
];
const RPM_MAX = 667;

let armaId = (function () { try { return localStorage.getItem('cs-arma') || 'ak'; } catch (e) { return 'ak'; } })();
function armaAtual() { return ARMAS.find(a => a.id === armaId) || ARMAS[3]; }

function trocarArmaPorId(id) {
  if (!ARMAS.some(a => a.id === id)) return;
  armaId = id;
  try { localStorage.setItem('cs-arma', armaId); } catch (e) {}
  redesenharArmaNaTela();
  zoom = 1; atualizarLuneta();
}

/* =====================================================
   DESENHO DAS ARMAS: duas mãos, mais detalhe e sombreado
   ===================================================== */
function desenharArma(canvas, id) {
  const W = 900, H = 620;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.lineJoin = 'round'; g.lineCap = 'round';

  function grad(x0, y0, x1, y1, paradas) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach(function (p) { gr.addColorStop(p[0], p[1]); });
    return gr;
  }
  function caminho(pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }
  function poli(pts, preench, contorno, largura) {
    caminho(pts);
    g.fillStyle = preench; g.fill();
    g.strokeStyle = contorno || 'rgba(0,0,0,.85)'; g.lineWidth = largura || 2; g.stroke();
  }
  function shade(hex, q) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + q));
    const gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + q));
    const b = Math.max(0, Math.min(255, (n & 255) + q));
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }
  function metal(x, y, w, h, base, raio) {
    g.save();
    g.beginPath(); g.roundRect(x, y, w, h, raio || 4); g.clip();
    g.fillStyle = grad(x, y, x + w, y, [[0, shade(base, 38)], [0.25, shade(base, 16)], [0.55, base], [1, shade(base, -45)]]);
    g.fillRect(x, y, w, h);
    g.fillStyle = grad(x, y, x, y + h, [[0, 'rgba(255,255,255,.18)'], [0.2, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.28)']]);
    g.fillRect(x, y, w, h);
    g.restore();
    g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, y, w, h, raio || 4); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + 2, y + 3); g.lineTo(x + 2, y + h - 3); g.stroke();
  }
  function parafuso(x, y, r) {
    g.fillStyle = grad(x - r, y - r, x + r, y + r, [[0, '#8d939c'], [1, '#2b2f36']]);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke();
  }
  function ranhuras(x, y, w, h, passo, cor, horizontal) {
    g.strokeStyle = cor; g.lineWidth = 1;
    g.beginPath();
    if (horizontal) { for (let yy = y; yy < y + h; yy += passo) { g.moveTo(x, yy); g.lineTo(x + w, yy); } }
    else { for (let xx = x; xx < x + w; xx += passo) { g.moveTo(xx, y); g.lineTo(xx, y + h); } }
    g.stroke();
  }
  function sombraDeContato(x, y, w, h) {
    g.fillStyle = grad(x, y, x, y + h, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(x, y, w, h);
  }

  function manga(xBase, larg, inclinacao) {
    const x0 = xBase, x1 = xBase + larg;
    g.save();
    caminho([[x0, H + 10], [x0 + 30 + inclinacao, 430], [x1 - 10 + inclinacao, 410], [x1 + 70, H + 10]]);
    g.fillStyle = grad(x0, 0, x1, 0, [[0, '#4b5a3b'], [0.5, '#36432b'], [1, '#1d2517']]);
    g.fill(); g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2.5; g.stroke();
    g.clip();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.moveTo(x0 + 20 + i * 18, H); g.quadraticCurveTo(x0 + 30 + i * 20 + inclinacao, 520, x0 + 40 + i * 14 + inclinacao, 430); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(x0 + 30 + i * 26, H); g.quadraticCurveTo(x0 + 44 + i * 24 + inclinacao, 520, x0 + 52 + i * 18 + inclinacao, 430); g.stroke();
    }
    g.restore();
  }

  function maoCom(cx, cy, escala, rot) {
    g.save();
    g.translate(cx, cy); g.rotate(rot); g.scale(escala, escala);
    const luva = ['#3a3d42', '#25282c', '#121316'];
    caminho([[-52, 30], [-60, -24], [-36, -64], [34, -66], [58, -28], [52, 40], [14, 78], [-26, 76]]);
    g.fillStyle = grad(-60, -60, 60, 80, [[0, luva[0]], [0.55, luva[1]], [1, luva[2]]]); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.95)'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 4; i++) {
      const yy = -52 + i * 26;
      g.fillStyle = grad(-70, yy, 40, yy + 22, [[0, '#4a4e55'], [0.5, luva[1]], [1, luva[2]]]);
      g.beginPath(); g.roundRect(-74, yy, 100, 23, 11); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-46, yy + 4); g.lineTo(-46, yy + 19); g.stroke();
      g.beginPath(); g.moveTo(-10, yy + 4); g.lineTo(-10, yy + 19); g.stroke();
    }
    g.fillStyle = grad(20, -70, 60, -10, [[0, '#4a4e55'], [1, luva[2]]]);
    g.beginPath(); g.roundRect(14, -86, 30, 74, 14); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = grad(-40, 60, 40, 100, [[0, '#2e3136'], [1, '#14161a']]);
    g.beginPath(); g.roundRect(-34, 62, 74, 44, 10); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#b98259'; g.fillRect(-26, 104, 58, 8);
    g.restore();
  }

  g.fillStyle = grad(0, H - 160, 0, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]);
  g.fillRect(0, H - 160, W, 160);

  const ANGULO = -18 * Math.PI / 180;
  g.save();
  g.translate(W * 0.60, H + 20);
  g.rotate(ANGULO);
  g.translate(0, -620);
  const cx = 0;

  function desenharAK() {
    const mad = ['#c07a3a', '#8e5424', '#4f2c12'];
    metal(cx - 7, 30, 14, 190, '#575c64', 3);
    metal(cx - 13, 14, 26, 26, '#2f3238', 4);
    ranhuras(cx - 12, 18, 24, 18, 5, 'rgba(0,0,0,.55)', true);
    g.fillStyle = '#1b1d21'; g.beginPath(); g.ellipse(cx, 16, 7, 3, 0, 0, 7); g.fill();
    metal(cx - 4, 180, 8, 44, '#2b2e33', 2);
    metal(cx - 6, 150, 12, 18, '#202226', 2);
    poli([[cx - 24, 230], [cx + 24, 230], [cx + 30, 340], [cx - 30, 340]], grad(cx - 30, 0, cx + 30, 0, [[0, mad[0]], [0.5, mad[1]], [1, mad[2]]]));
    poli([[cx - 34, 330], [cx + 34, 330], [cx + 40, 440], [cx - 40, 440]], grad(cx - 40, 0, cx + 40, 0, [[0, mad[0]], [0.5, mad[1]], [1, mad[2]]]));
    g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(cx - 28 + i * 7, 232); g.quadraticCurveTo(cx - 24 + i * 7 + (i % 2 ? 3 : -3), 330, cx - 36 + i * 9, 438); g.stroke(); }
    ranhuras(cx - 30, 360, 60, 70, 7, 'rgba(0,0,0,.35)', true);
    poli([[cx - 40, 430], [cx + 40, 430], [cx + 50, 520], [cx - 50, 520]], grad(cx - 50, 0, cx + 50, 0, [[0, '#6b717a'], [0.5, '#3a3e45'], [1, '#14161a']]));
    ranhuras(cx - 42, 440, 84, 70, 9, 'rgba(255,255,255,.07)', true);
    parafuso(cx - 30, 470, 4); parafuso(cx + 30, 470, 4); parafuso(cx, 500, 4);
    metal(cx + 14, 448, 22, 12, '#23262b', 2);
    poli([[cx - 20, 500], [cx + 26, 500], [cx + 64, 640], [cx + 12, 660]], grad(cx - 20, 0, cx + 64, 0, [[0, '#6e7178'], [0.5, '#33363c'], [1, '#101114']]));
    ranhuras(cx + 4, 520, 30, 110, 12, 'rgba(255,255,255,.08)', true);
    g.strokeStyle = '#17181b'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 38, 500); g.quadraticCurveTo(cx - 60, 580, cx - 20, 600); g.stroke();
    poli([[cx - 34, 520], [cx + 4, 520], [cx + 8, 620], [cx - 34, 620]], grad(cx - 34, 0, cx + 8, 0, [[0, mad[0]], [1, mad[2]]]));
    ranhuras(cx - 30, 530, 34, 84, 6, 'rgba(0,0,0,.35)', true);
    sombraDeContato(cx - 50, 520, 100, 14);
  }

  function desenharM4() {
    const pr = '#3a3e45';
    metal(cx - 6, 36, 12, 180, '#4a4e55', 3);
    metal(cx - 15, 8, 30, 34, '#2a2d33', 4);
    ranhuras(cx - 14, 12, 28, 26, 5, 'rgba(0,0,0,.6)', true);
    g.fillStyle = '#121316'; g.beginPath(); g.ellipse(cx, 10, 8, 3, 0, 0, 7); g.fill();
    metal(cx - 4, 198, 8, 22, '#202226', 2);
    poli([[cx - 28, 210], [cx + 28, 210], [cx + 34, 340], [cx - 34, 340]], grad(cx - 34, 0, cx + 34, 0, [[0, '#575c64'], [0.55, pr], [1, '#121316']]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.fillStyle = '#0a0b0d'; g.beginPath(); g.ellipse(cx - 14 + j * 14, 230 + i * 28, 4, 8, 0, 0, 7); g.fill(); }
    metal(cx - 9, 200, 18, 220, '#2b2e33', 2);
    ranhuras(cx - 8, 204, 16, 214, 6, 'rgba(255,255,255,.12)', true);
    poli([[cx - 38, 330], [cx + 38, 330], [cx + 46, 470], [cx - 46, 470]], grad(cx - 46, 0, cx + 46, 0, [[0, '#656b73'], [0.5, '#3c4047'], [1, '#141619']]));
    ranhuras(cx - 40, 340, 80, 120, 10, 'rgba(255,255,255,.06)', true);
    parafuso(cx - 28, 360, 4); parafuso(cx + 28, 360, 4);
    metal(cx + 22, 392, 20, 14, '#1a1c20', 2);
    metal(cx - 10, 304, 20, 26, '#2a2d33', 3);
    g.fillStyle = '#0a0b0d'; g.beginPath(); g.arc(cx, 316, 4, 0, 7); g.fill();
    poli([[cx - 18, 470], [cx + 24, 470], [cx + 30, 610], [cx - 14, 616]], grad(cx - 18, 0, cx + 30, 0, [[0, '#5a5f66'], [0.5, '#2c2f34'], [1, '#0f1012']]));
    ranhuras(cx - 12, 490, 36, 110, 14, 'rgba(255,255,255,.08)', true);
    poli([[cx - 36, 480], [cx + 4, 480], [cx + 10, 620], [cx - 40, 620]], grad(cx - 40, 0, cx + 10, 0, [[0, '#33363c'], [1, '#0b0c0e']]));
    ranhuras(cx - 34, 500, 40, 110, 7, 'rgba(255,255,255,.08)', true);
    sombraDeContato(cx - 46, 470, 92, 12);
  }

  function desenharAWP() {
    const ver = '#56664d';
    metal(cx - 5, 20, 10, 250, '#43474e', 3);
    metal(cx - 12, 4, 24, 34, '#26292e', 4);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#0a0b0d'; g.fillRect(cx - 10, 10 + i * 7, 20, 2); }
    metal(cx - 16, 150, 32, 66, '#202328', 8);
    g.fillStyle = grad(cx - 12, 150, cx + 12, 150, [[0, 'rgba(120,180,255,.75)'], [1, 'rgba(10,30,60,.9)']]);
    g.beginPath(); g.ellipse(cx, 152, 12, 5, 0, 0, 7); g.fill();
    metal(cx - 13, 210, 26, 74, '#17191d', 6);
    metal(cx - 18, 230, 36, 24, '#2c2f35', 5);
    ranhuras(cx - 16, 233, 32, 18, 4, 'rgba(255,255,255,.18)', false);
    metal(cx - 16, 278, 32, 58, '#202328', 8);
    metal(cx - 22, 186, 44, 10, '#2a2d32', 3);
    metal(cx - 22, 300, 44, 10, '#2a2d32', 3);
    poli([[cx - 36, 280], [cx + 36, 280], [cx + 48, 470], [cx - 48, 470]], grad(cx - 48, 0, cx + 48, 0, [[0, '#7a8a70'], [0.5, ver], [1, '#1d261a']]));
    ranhuras(cx - 40, 300, 80, 160, 11, 'rgba(0,0,0,.18)', true);
    parafuso(cx - 28, 330, 4); parafuso(cx + 28, 330, 4);
    metal(cx + 26, 380, 26, 14, '#1c2018', 2);
    metal(cx + 40, 350, 44, 10, '#6b7078', 3);
    g.fillStyle = '#d6d9de'; g.beginPath(); g.arc(cx + 86, 355, 9, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
    poli([[cx - 18, 440], [cx + 20, 440], [cx + 24, 540], [cx - 14, 546]], grad(cx - 18, 0, cx + 24, 0, [[0, '#4a5642'], [1, '#161c13']]));
    poli([[cx - 44, 460], [cx + 44, 460], [cx + 62, 640], [cx - 62, 640]], grad(cx - 62, 0, cx + 62, 0, [[0, '#6a7a60'], [0.5, '#46543f'], [1, '#161c13']]));
    ranhuras(cx - 50, 480, 100, 150, 10, 'rgba(0,0,0,.2)', true);
    sombraDeContato(cx - 48, 460, 96, 12);
  }

  function desenharPistola(tipo) {
    const cor = tipo === 'deagle' ? '#b9bec6' : (tipo === 'usp' ? '#3f434a' : '#34383e');
    const compr = tipo === 'deagle' ? 270 : 240;
    g.save(); g.translate(0, 120);
    metal(cx - 24, 60, 48, compr, cor, 5);
    ranhuras(cx - 22, 70, 44, 30, 5, 'rgba(0,0,0,.5)', true);
    ranhuras(cx - 22, 70, 44, 30, 5, 'rgba(255,255,255,.12)', true);
    metal(cx - 9, 40, 18, 30, tipo === 'usp' ? '#1f2227' : '#2a2d33', 3);
    g.fillStyle = '#050607'; g.beginPath(); g.ellipse(cx, 42, 6, 2.5, 0, 0, 7); g.fill();
    if (tipo === 'usp') { metal(cx - 13, 6, 26, 70, '#272a30', 6); ranhuras(cx - 12, 14, 24, 56, 6, 'rgba(255,255,255,.1)', true); }
    metal(cx + 8, 130, 16, 10, '#14161a', 2);
    metal(cx - 4, 50, 8, 10, '#14161a', 2);
    g.fillStyle = '#f2f2f2'; g.fillRect(cx - 1, 52, 2, 4);
    metal(cx - 16, compr + 40, 32, 10, '#14161a', 2);
    poli([[cx - 32, compr + 50], [cx + 32, compr + 50], [cx + 38, compr + 210], [cx - 38, compr + 210]], grad(cx - 38, 0, cx + 38, 0, [[0, '#3b3f46'], [0.5, '#1f2227'], [1, '#08090a']]));
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(cx - 30 + i * 5, compr + 60); g.lineTo(cx - 36 + i * 5, compr + 200); g.stroke(); }
    for (let j = 0; j < 14; j++) { g.beginPath(); g.moveTo(cx - 36, compr + 62 + j * 10); g.lineTo(cx + 36, compr + 62 + j * 10); g.stroke(); }
    g.strokeStyle = '#121316'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 30, compr + 60); g.quadraticCurveTo(cx - 52, compr + 100, cx - 22, compr + 120); g.stroke();
    sombraDeContato(cx - 40, compr + 50, 80, 12);
    g.restore();
  }

  if (id === 'ak') {
    manga(-170, 150, -20); manga(40, 170, 16);
    desenharAK();
    maoCom(cx - 4, 560, 1.25, -0.10);
    maoCom(cx - 6, 360, 1.2, 0.05);
  } else if (id === 'm4') {
    manga(-170, 150, -20); manga(40, 170, 16);
    desenharM4();
    maoCom(cx - 14, 560, 1.25, -0.10);
    maoCom(cx - 4, 300, 1.2, 0.05);
  } else if (id === 'awp') {
    manga(-170, 150, -20); manga(40, 170, 16);
    desenharAWP();
    maoCom(cx - 4, 580, 1.25, -0.10);
    maoCom(cx - 6, 440, 1.2, 0.05);
  } else {
    manga(-150, 150, -10); manga(10, 170, 10);
    desenharPistola(id);
    maoCom(cx - 4, 590, 1.3, -0.06);
    maoCom(cx + 22, 560, 1.2, 0.10);
  }

  g.restore();
  g.fillStyle = grad(0, 0, 0, H, [[0, 'rgba(255,255,255,.05)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.22)']]);
  g.fillRect(0, 0, W, H);
}

/* ---------- Arma na tela ---------- */
(function montarArmaNaTela() {
  const a = document.getElementById('arma');
  a.innerHTML = '<canvas id="armaCanvas"></canvas><div id="clarao"></div>';
  redesenharArmaNaTela();
})();

function redesenharArmaNaTela() {
  desenharArma(document.getElementById('armaCanvas'), armaId);
  const nome = document.getElementById('armaAtualNome');
  if (nome) nome.textContent = armaAtual().nome;
  atualizarLuneta();
}

let balanco = 0, yawAnterior = 0;
function balancarArma(dt) {
  const a = document.getElementById('arma');
  const giro = (yaw - yawAnterior) / Math.max(dt, 0.001);
  yawAnterior = yaw;
  balanco += (Math.max(-1, Math.min(1, giro * 0.25)) - balanco) * Math.min(1, dt * 8);
  a.style.transform = 'translateX(' + (-balanco * 26) + 'px) rotate(' + (balanco * 1.6) + 'deg)';
}

/* =====================================================
   LUNETA DA AWP: com a AWP, fora da luneta não há mira nenhuma
   ===================================================== */
function atualizarLuneta() {
  const awp = !!armaAtual().luneta;
  const aberta = zoom > 1;
  document.getElementById('luneta').classList.toggle('ativa', aberta);
  document.getElementById('lunetaZoom').textContent = zoom + 'x';
  mira.style.visibility = (aberta || awp) ? 'hidden' : 'visible';
  document.getElementById('arma').style.visibility = aberta ? 'hidden' : 'visible';
}

document.addEventListener('mousedown', function (e) {
  if (e.button !== 2 || !rodando || pausado || modo !== 'fps') return;
  if (!armaAtual().luneta) return;
  zoom = (zoom === 1) ? 2 : (zoom === 2 ? 4 : 1);
  atualizarLuneta();
});

/* ---------- Som de tiro ---------- */
let ctxSom = null;
let reverb = null;

function pegarCtx() {
  if (!ctxSom) {
    ctxSom = new (window.AudioContext || window.webkitAudioContext)();
    const dur = 0.9, rate = ctxSom.sampleRate;
    const buf = ctxSom.createBuffer(2, rate * dur, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6);
    }
    reverb = ctxSom.createConvolver(); reverb.buffer = buf;
    const gR = ctxSom.createGain(); gR.gain.value = 0.28;
    reverb.connect(gR); gR.connect(ctxSom.destination);
  }
  if (ctxSom.state === 'suspended') ctxSom.resume();
  return ctxSom;
}

function ruidoBuf(c, dur) {
  const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

const PERFIL = {
  pistola:    { estalo:3800, corpo:900,  grave:130, dur:0.26, forca:0.8 },
  silenciada: { estalo:2200, corpo:600,  grave:110, dur:0.18, forca:0.45 },
  pesada:     { estalo:3000, corpo:700,  grave:80,  dur:0.5,  forca:1.1 },
  rifle:      { estalo:3400, corpo:800,  grave:95,  dur:0.34, forca:1.0 },
  rifle2:     { estalo:3800, corpo:950,  grave:105, dur:0.3,  forca:0.95 },
  sniper:     { estalo:2600, corpo:500,  grave:55,  dur:0.9,  forca:1.3 }
};

function tocarArma(forcar) {
  if ((!cfg.som && !forcar) || cfg.vol <= 0) return;
  try {
    const c = pegarCtx();
    const p = PERFIL[armaAtual().som] || PERFIL.rifle;
    const t = c.currentTime;
    const vol = Math.pow(cfg.vol / 100, 1.5) * p.forca;
    const saida = c.createGain(); saida.gain.value = 1;
    saida.connect(c.destination);
    saida.connect(reverb);

    const n1 = c.createBufferSource(); n1.buffer = ruidoBuf(c, 0.06);
    const f1 = c.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = p.estalo * 0.5;
    const g1 = c.createGain(); g1.gain.setValueAtTime(vol, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n1.connect(f1); f1.connect(g1); g1.connect(saida); n1.start(t);

    const n2 = c.createBufferSource(); n2.buffer = ruidoBuf(c, p.dur);
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 0.7;
    f2.frequency.setValueAtTime(p.corpo * 3, t); f2.frequency.exponentialRampToValueAtTime(p.corpo * 0.5, t + p.dur);
    const g2 = c.createGain(); g2.gain.setValueAtTime(vol * 0.95, t); g2.gain.exponentialRampToValueAtTime(0.001, t + p.dur);
    n2.connect(f2); f2.connect(g2); g2.connect(saida); n2.start(t);

    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(p.grave * 2.2, t); o.frequency.exponentialRampToValueAtTime(p.grave * 0.4, t + 0.14);
    const g3 = c.createGain(); g3.gain.setValueAtTime(vol * 0.9, t); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g3); g3.connect(saida); o.start(t); o.stop(t + 0.2);
  } catch (e) {}
}

tocarTiro = tocarArma;

/* ---------- Cadência ---------- */
let ultimoTiro = 0;
let rajada = null;

function intervaloArma() { return 60000 / armaAtual().rpm; }

function filtrarTiro(e) {
  if (e.button !== 0) return;
  if (!rodando || pausado || e.isTrusted === false) return;
  if (!cliqueNoJogo(e)) return;
  const agora = performance.now();
  if (agora - ultimoTiro < intervaloArma()) { e.stopImmediatePropagation(); e.preventDefault(); return; }
  ultimoTiro = agora;
}
document.addEventListener('mousedown', filtrarTiro, true);

document.addEventListener('mousedown', function (e) {
  if (!rodando || pausado || !armaAtual().auto || e.button !== 0 || !e.isTrusted || !cliqueNoJogo(e)) return;
  clearInterval(rajada);
  rajada = setInterval(function () {
    if (!rodando || pausado) { clearInterval(rajada); return; }
    const px = (modo === 'fps') ? innerWidth / 2 : mx;
    const py = (modo === 'fps') ? innerHeight / 2 : my;
    const alvoEl = document.elementFromPoint(px, py) || jogo;
    ultimoTiro = performance.now();
    alvoEl.dispatchEvent(new MouseEvent('mousedown', { bubbles:true, cancelable:true, clientX:px, clientY:py, button:0 }));
  }, intervaloArma());
});
document.addEventListener('mouseup', function () { clearInterval(rajada); });

/* ---------- Tela de escolha de arma ---------- */
function montarArmas() {
  const grade = document.getElementById('armasGrade');
  grade.innerHTML = '';
  ARMAS.forEach(a => {
    const card = document.createElement('div');
    card.className = 'arma-card' + (a.id === armaId ? ' sel' : '');
    const cv = document.createElement('canvas');
    desenharArma(cv, a.id);
    card.appendChild(cv);
    const barra = Math.max(4, Math.round(a.rpm / RPM_MAX * 100));
    card.insertAdjacentHTML('beforeend',
      '<b>' + a.nome + '</b><small>' + a.tipo + ' · ' + a.rpm + ' tiros/min</small>' +
      '<div class="barra-cad"><i style="width:' + barra + '%"></i></div>');
    card.onclick = function () {
      trocarArmaPorId(a.id);
      montarArmas();
      tocarArma(true);
      if (typeof salvarNaNuvem === 'function') salvarNaNuvem(null);
    };
    grade.appendChild(card);
  });
  const a = armaAtual();
  document.getElementById('armaInfo').textContent =
    a.nome + ': ' + a.rpm + ' tiros por minuto. ' +
    (a.luneta ? 'Sniper sem mira fora da luneta: no modo Primeira Pessoa, o botão direito abre o zoom 2x e depois 4x. ' : '') +
    (a.auto ? 'Automática. Segure o botão do mouse para atirar em rajada.' : 'Semiautomática. Um clique por tiro.');
}

document.getElementById('btnEscolherArma').onclick = function () { montarArmas(); mostrar('telaArmas'); };
document.getElementById('btnArmaOk').onclick = function () { mostrar('telaNiveis'); };

/* ---------- Música calma do lobby ---------- */
let musicaOn = (function () { try { return localStorage.getItem('cs-musica') !== 'off'; } catch (e) { return true; } })();
let musica = { ctx:null, mestre:null, timer:null, tocando:false, passo:0 };

const ACORDES = [[57,60,64,67], [53,57,60,64], [48,52,55,59], [55,59,62,64]];
const MELODIA = [76, 74, 72, 74, 71, 72, 69, 71];
function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

function notaMusica(c, saida, freq, t, dur, vol, tipo) {
  const o = c.createOscillator(); o.type = tipo || 'sine';
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
  o.connect(f); f.connect(g); g.connect(saida);
  o.start(t); o.stop(t + dur + 0.1);
}

function tocarCompasso() {
  if (!musica.tocando) return;
  const c = musica.ctx, t = c.currentTime + 0.05;
  const ac = ACORDES[musica.passo % ACORDES.length];
  const compasso = 4.8;
  ac.forEach(function (n, i) { notaMusica(c, musica.mestre, hz(n), t + i * 0.12, compasso + 1.2, 0.05, 'triangle'); });
  notaMusica(c, musica.mestre, hz(ac[0] - 12), t, compasso, 0.09, 'sine');
  const m = MELODIA[(musica.passo * 2) % MELODIA.length], m2 = MELODIA[(musica.passo * 2 + 1) % MELODIA.length];
  notaMusica(c, musica.mestre, hz(m), t + 1.2, 2.4, 0.04, 'sine');
  notaMusica(c, musica.mestre, hz(m2), t + 3.0, 2.4, 0.035, 'sine');
  musica.passo++;
  musica.timer = setTimeout(tocarCompasso, compasso * 1000);
}

function iniciarMusica() {
  if (musica.tocando || !musicaOn) return;
  try {
    musica.ctx = musica.ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (musica.ctx.state === 'suspended') musica.ctx.resume();
    if (!musica.mestre) {
      musica.mestre = musica.ctx.createGain();
      musica.mestre.gain.value = 0;
      const rate = musica.ctx.sampleRate, buf = musica.ctx.createBuffer(2, rate * 2.2, rate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
      const rv = musica.ctx.createConvolver(); rv.buffer = buf;
      const gr = musica.ctx.createGain(); gr.gain.value = 0.45;
      musica.mestre.connect(musica.ctx.destination);
      musica.mestre.connect(rv); rv.connect(gr); gr.connect(musica.ctx.destination);
    }
    musica.tocando = true;
    musica.mestre.gain.cancelScheduledValues(musica.ctx.currentTime);
    musica.mestre.gain.linearRampToValueAtTime(0.9, musica.ctx.currentTime + 2.5);
    tocarCompasso();
  } catch (e) {}
}

function pararMusica() {
  if (!musica.tocando) return;
  musica.tocando = false;
  clearTimeout(musica.timer);
  if (musica.mestre) {
    const t = musica.ctx.currentTime;
    musica.mestre.gain.cancelScheduledValues(t);
    musica.mestre.gain.setValueAtTime(musica.mestre.gain.value, t);
    musica.mestre.gain.linearRampToValueAtTime(0, t + 1.2);
  }
}

function atualizarBotaoMusica() {
  const b = document.getElementById('btnMusica');
  b.classList.toggle('on', musicaOn);
  b.textContent = musicaOn ? '🎵' : '🔇';
}

document.getElementById('btnMusica').onclick = function () {
  musicaOn = !musicaOn;
  try { localStorage.setItem('cs-musica', musicaOn ? 'on' : 'off'); } catch (e) {}
  if (musicaOn) iniciarMusica(); else pararMusica();
  atualizarBotaoMusica();
};

const ligarCSBase = ligarCS;
ligarCS = function (sim) {
  ligarCSBase(sim);
  if (!sim) zoom = 1;
  atualizarLuneta();
  document.getElementById('btnMusica').style.display = (!sim && window.Nuvem && Nuvem.usuario) ? 'block' : 'none';
  if (sim) pararMusica(); else if (musicaOn && window.Nuvem && Nuvem.usuario) iniciarMusica();
};

function aoEntrarNoLobby() {
  document.getElementById('btnMusica').style.display = 'block';
  if (musicaOn) iniciarMusica();
}

document.addEventListener('click', function () {
  if (musicaOn && !rodando && window.Nuvem && Nuvem.usuario) iniciarMusica();
});

atualizarBotaoMusica();
montarArmas();
atualizarLuneta();