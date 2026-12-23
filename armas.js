/* =====================================================
   ARMAS, SOM E MÚSICA
   Vem DEPOIS do script.js. Usa as variáveis dele.
   ===================================================== */

// cadência em tiros por minuto (valores do CS2)
const ARMAS = [
  { id:'glock',  nome:'Glock-18',     tipo:'Pistola', rpm:400, auto:false, som:'pistola' },
  { id:'usp',    nome:'USP-S',        tipo:'Pistola', rpm:353, auto:false, som:'silenciada' },
  { id:'deagle', nome:'Desert Eagle', tipo:'Pistola', rpm:267, auto:false, som:'pesada' },
  { id:'ak',     nome:'AK-47',        tipo:'Rifle',   rpm:600, auto:true,  som:'rifle' },
  { id:'m4',     nome:'M4A4',         tipo:'Rifle',   rpm:667, auto:true,  som:'rifle2' },
  { id:'awp',    nome:'AWP',          tipo:'Sniper',  rpm:41,  auto:false, som:'sniper' }
];
const RPM_MAX = 667;

let armaId = (function () { try { return localStorage.getItem('cs-arma') || 'ak'; } catch (e) { return 'ak'; } })();
function armaAtual() { return ARMAS.find(a => a.id === armaId) || ARMAS[3]; }

function trocarArmaPorId(id) {
  if (!ARMAS.some(a => a.id === id)) return;
  armaId = id;
  try { localStorage.setItem('cs-arma', armaId); } catch (e) {}
  redesenharArmaNaTela();
}

/* ---------- Desenho das armas (vista lateral, estilo CS) ---------- */
function desenharArma(canvas, id) {
  const W = 560, H = 260;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.lineJoin = 'round'; g.lineCap = 'round';

  function metal(x, y, w, h, r, c1, c2) {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, c1 || '#4a4f57'); gr.addColorStop(1, c2 || '#16191d');
    g.fillStyle = gr; g.strokeStyle = '#0a0c0f'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, y, w, h, r || 3); g.fill(); g.stroke();
  }
  function madeira(x, y, w, h, r) {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#b0702f'); gr.addColorStop(1, '#5b3416');
    g.fillStyle = gr; g.strokeStyle = '#2a170a'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, y, w, h, r || 4); g.fill(); g.stroke();
  }
  function poli(pts, c1, c2) {
    const ys = pts.map(p => p[1]);
    const gr = g.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    gr.addColorStop(0, c1 || '#4a4f57'); gr.addColorStop(1, c2 || '#16191d');
    g.fillStyle = gr; g.strokeStyle = '#0a0c0f'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fill(); g.stroke();
  }
  function mao(x, y) {
    const gr = g.createLinearGradient(x, y, x + 120, y + 100);
    gr.addColorStop(0, '#c99872'); gr.addColorStop(1, '#8e6444');
    g.fillStyle = gr; g.strokeStyle = '#3d2614'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, y, 120, 70, 28); g.fill(); g.stroke();
    g.fillStyle = '#2a323d'; g.beginPath(); g.roundRect(x + 70, y + 40, 200, 70, 12); g.fill();
  }

  // todas as armas apontam para a esquerda: cano à esquerda, coronha à direita
  if (id === 'ak') {
    madeira(360, 108, 170, 48, 10);
    poli([[330,98],[372,98],[372,150],[330,160]], '#3b3f46', '#14171b');
    metal(150, 96, 190, 40, 4, '#555a62', '#1b1e23');
    metal(40, 104, 130, 14, 3, '#4a4f57', '#181b1f');
    metal(22, 100, 26, 22, 3, '#3a3e45', '#121417');
    madeira(150, 82, 118, 20, 6);
    madeira(152, 134, 112, 26, 8);
    poli([[212,134],[262,134],[300,236],[258,244]], '#8a5426', '#4a2b12');
    metal(296, 138, 22, 30, 6, '#3b3f46', '#14171b');
    poli([[340,132],[372,132],[388,206],[352,210]], '#a8662b', '#5a3416');
    metal(60, 90, 8, 14, 2, '#2c2f35', '#121417');
    mao(150, 150);
  } else if (id === 'm4') {
    poli([[352,100],[520,112],[520,152],[352,146]], '#33373d', '#14171b');
    metal(150, 90, 210, 46, 6, '#565b63', '#1b1e23');
    metal(36, 102, 130, 14, 3, '#4a4f57', '#181b1f');
    metal(20, 98, 32, 22, 3, '#3a3e45', '#121417');
    metal(150, 130, 150, 28, 5, '#3f434a', '#16191d');
    metal(70, 84, 120, 10, 2, '#2c2f35', '#121417');
    metal(78, 96, 90, 30, 8, '#3a3e45', '#14171b');
    poli([[236,148],[272,148],[282,224],[246,226]], '#2f333a', '#121417');
    metal(296, 140, 20, 26, 6, '#3b3f46', '#14171b');
    poli([[330,136],[360,136],[374,204],[342,208]], '#2f333a', '#121417');
    metal(268, 74, 28, 14, 2, '#2c2f35', '#121417');
    mao(150, 150);
  } else if (id === 'awp') {
    poli([[380,96],[528,108],[528,168],[392,160]], '#3c4a36', '#1c2419');
    metal(220, 92, 170, 44, 6, '#4b5a44', '#1e261b');
    metal(10, 104, 230, 16, 3, '#3a3e45', '#121417');
    metal(6, 100, 30, 24, 3, '#2c2f35', '#101214');
    metal(240, 58, 120, 28, 10, '#2c2f35', '#0f1113');
    metal(232, 84, 16, 14, 2, '#2c2f35', '#101214');
    metal(344, 84, 16, 14, 2, '#2c2f35', '#101214');
    poli([[290,134],[326,134],[330,176],[294,178]], '#3c4a36', '#1c2419');
    metal(380, 80, 36, 8, 4, '#4a4f57', '#181b1f');
    mao(190, 148);
  } else if (id === 'deagle') {
    metal(130, 96, 220, 38, 6, '#c8ccd2', '#7d838c');
    metal(60, 104, 90, 24, 4, '#aeb3ba', '#6b7078');
    poli([[330,124],[372,124],[386,200],[346,204]], '#2c2f35', '#101214');
    metal(300, 130, 30, 22, 6, '#3b3f46', '#14171b');
    metal(344, 90, 26, 12, 2, '#555a62', '#1b1e23');
    metal(66, 92, 12, 12, 2, '#555a62', '#1b1e23');
    mao(300, 150);
  } else if (id === 'usp') {
    metal(140, 100, 210, 34, 5, '#4a4f57', '#181b1f');
    metal(40, 108, 130, 22, 4, '#33373d', '#101214');
    poli([[324,128],[364,128],[378,196],[338,200]], '#2c2f35', '#101214');
    metal(296, 132, 28, 20, 6, '#3b3f46', '#14171b');
    metal(340, 92, 24, 10, 2, '#555a62', '#1b1e23');
    mao(290, 146);
  } else {
    metal(150, 100, 200, 34, 5, '#3d4249', '#15181c');
    metal(80, 108, 90, 22, 4, '#33373d', '#101214');
    poli([[326,128],[366,128],[380,196],[340,200]], '#2c2f35', '#101214');
    metal(298, 132, 28, 20, 6, '#3b3f46', '#14171b');
    metal(340, 92, 22, 10, 2, '#555a62', '#1b1e23');
    mao(290, 146);
  }
}

/* ---------- Arma na tela ---------- */
(function montarArmaNaTela() {
  const a = document.getElementById('arma');
  a.innerHTML = '<canvas id="armaCanvas"></canvas><div id="clarao"></div>';
  redesenharArmaNaTela();
})();

function redesenharArmaNaTela() {
  desenharArma(document.getElementById('armaCanvas'), armaId);
  const cl = document.getElementById('clarao');
  cl.style.left = '-30px'; cl.style.top = '16%';
  const nome = document.getElementById('armaAtualNome');
  if (nome) nome.textContent = armaAtual().nome;
}

/* ---------- Som de tiro de arma de verdade ---------- */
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

    // 1) estalo seco e agudo
    const n1 = c.createBufferSource(); n1.buffer = ruidoBuf(c, 0.06);
    const f1 = c.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = p.estalo * 0.5;
    const g1 = c.createGain(); g1.gain.setValueAtTime(vol, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n1.connect(f1); f1.connect(g1); g1.connect(saida); n1.start(t);

    // 2) estouro do gás
    const n2 = c.createBufferSource(); n2.buffer = ruidoBuf(c, p.dur);
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 0.7;
    f2.frequency.setValueAtTime(p.corpo * 3, t); f2.frequency.exponentialRampToValueAtTime(p.corpo * 0.5, t + p.dur);
    const g2 = c.createGain(); g2.gain.setValueAtTime(vol * 0.95, t); g2.gain.exponentialRampToValueAtTime(0.001, t + p.dur);
    n2.connect(f2); f2.connect(g2); g2.connect(saida); n2.start(t);

    // 3) pancada grave
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(p.grave * 2.2, t); o.frequency.exponentialRampToValueAtTime(p.grave * 0.4, t + 0.14);
    const g3 = c.createGain(); g3.gain.setValueAtTime(vol * 0.9, t); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g3); g3.connect(saida); o.start(t); o.stop(t + 0.2);
  } catch (e) {}
}

// o jogo passa a usar o som novo
tocarTiro = tocarArma;

/* ---------- Cadência: cada arma atira no seu ritmo ---------- */
let ultimoTiro = 0;
let rajada = null;

function intervaloArma() { return 60000 / armaAtual().rpm; }

function filtrarTiro(e) {
  if (!rodando || pausado || e.isTrusted === false) return;
  const agora = performance.now();
  if (agora - ultimoTiro < intervaloArma()) { e.stopImmediatePropagation(); e.preventDefault(); return; }
  ultimoTiro = agora;
}
// roda ANTES dos tratadores do jogo (fase de captura)
document.addEventListener('mousedown', filtrarTiro, true);

// segurando o botão: as automáticas disparam em rajada no ritmo da arma
document.addEventListener('mousedown', function (e) {
  if (!rodando || pausado || !armaAtual().auto || e.button !== 0 || !e.isTrusted) return;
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
      if (typeof salvarNaNuvem === 'function') salvarNaNuvem();
    };
    grade.appendChild(card);
  });
  const a = armaAtual();
  document.getElementById('armaInfo').textContent =
    a.nome + ': ' + a.rpm + ' tiros por minuto. ' +
    (a.id === 'awp' ? 'Muito lenta, um tiro por vez. Treina precisão.' :
     a.auto ? 'Automática. Segure o botão do mouse para atirar em rajada.' : 'Semiautomática. Um clique por tiro.');
}

document.getElementById('btnEscolherArma').onclick = function () { montarArmas(); mostrar('telaArmas'); };
document.getElementById('btnArmaOk').onclick = function () { mostrar('telaNiveis'); };

/* ---------- Música calma do lobby, gerada no navegador ---------- */
let musicaOn = (function () { try { return localStorage.getItem('cs-musica') !== 'off'; } catch (e) { return true; } })();
let musica = { ctx:null, mestre:null, timer:null, tocando:false, passo:0 };

// progressão suave: Am7, Fmaj7, Cmaj7, G6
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

// a música só toca nos menus. Para quando a partida começa e volta ao sair.
const ligarCSBase = ligarCS;
ligarCS = function (sim) {
  ligarCSBase(sim);
  document.getElementById('btnMusica').style.display = (!sim && window.Nuvem && Nuvem.usuario) ? 'block' : 'none';
  if (sim) pararMusica(); else if (musicaOn && window.Nuvem && Nuvem.usuario) iniciarMusica();
};

// chamado pelo script.js quando o login termina
function aoEntrarNoLobby() {
  document.getElementById('btnMusica').style.display = 'block';
  if (musicaOn) iniciarMusica();
}

// navegadores só liberam áudio depois de um clique: o primeiro clique liga a música
document.addEventListener('click', function () {
  if (musicaOn && !rodando && window.Nuvem && Nuvem.usuario) iniciarMusica();
});

atualizarBotaoMusica();
montarArmas();