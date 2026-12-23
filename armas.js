/* =====================================================
   ARMAS, LUNETA, SOM E MÚSICA (versão 8)
   Vem DEPOIS do script.js. Usa as variáveis dele.
   ===================================================== */

// cadência em tiros por minuto (valores do CS2). A AWP foi acelerada para ficar jogável.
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
   DESENHO DAS ARMAS EM PRIMEIRA PESSOA
   A arma fica na vertical: o cano aponta para o alto da tela
   (para dentro do jogo) e a coronha fica embaixo, perto de você.
   Cada peça é uma caixa com topo e lados sombreados, para
   dar a ideia de volume em 3D.
   ===================================================== */
const PERSP = 0.0;   // reservado para ajustes de perspectiva

function desenharArma(canvas, id) {
  const W = 340, H = 520;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const cx = W / 2;

  // peça com perspectiva: afunila para o topo (longe) e alarga embaixo (perto)
  // yTopo e yBase são as alturas na tela; wTopo e wBase as larguras nessas alturas
  function peca(yTopo, yBase, wTopo, wBase, cor, opts) {
    opts = opts || {};
    const dx = opts.dx || 0;                       // deslocamento horizontal
    const claro = opts.claro || '#6b717b', meio = cor || '#454a52', escuro = opts.escuro || '#17191d';
    const xT = cx + dx;
    // face da frente
    const gr = g.createLinearGradient(xT - wBase / 2, 0, xT + wBase / 2, 0);
    gr.addColorStop(0, claro); gr.addColorStop(0.45, meio); gr.addColorStop(1, escuro);
    g.fillStyle = gr; g.strokeStyle = '#07080a'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(xT - wTopo / 2, yTopo); g.lineTo(xT + wTopo / 2, yTopo);
    g.lineTo(xT + wBase / 2, yBase); g.lineTo(xT - wBase / 2, yBase);
    g.closePath(); g.fill(); g.stroke();
    // realce no topo da peça (face de cima, vista de leve)
    if (!opts.semTopo) {
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.beginPath();
      g.moveTo(xT - wTopo / 2, yTopo); g.lineTo(xT + wTopo / 2, yTopo);
      g.lineTo(xT + wTopo / 2 - 2, yTopo + 5); g.lineTo(xT - wTopo / 2 + 2, yTopo + 5);
      g.closePath(); g.fill();
    }
    // brilho vertical, dá a sensação de cilindro/metal
    if (opts.brilho) {
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath();
      g.moveTo(xT - wTopo * 0.28, yTopo); g.lineTo(xT - wTopo * 0.08, yTopo);
      g.lineTo(xT - wBase * 0.08, yBase); g.lineTo(xT - wBase * 0.28, yBase);
      g.closePath(); g.fill();
    }
  }

  function mira(yTopo, wBase) {
    // massa de mira e alça: pontinhos que ajudam a mirar
    g.fillStyle = '#111'; g.strokeStyle = '#000'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(cx - 3, yTopo, 6, 16, 2); g.fill(); g.stroke();
    g.fillStyle = '#e8b04a'; g.fillRect(cx - 1, yTopo + 2, 2, 5);
  }

  function mao(yTopo, esquerda) {
    // mão segurando a empunhadura, vista de trás
    const x = cx + (esquerda ? -64 : 64);
    const gr = g.createLinearGradient(x - 40, 0, x + 40, 0);
    gr.addColorStop(0, '#d2a47c'); gr.addColorStop(0.6, '#b0805a'); gr.addColorStop(1, '#6e4a30');
    g.fillStyle = gr; g.strokeStyle = '#3d2614'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x - 44, yTopo, 88, 120, 30); g.fill(); g.stroke();
    // dedos
    g.strokeStyle = 'rgba(60,35,18,.55)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - 38, yTopo + 14 + i * 22); g.lineTo(x + 38, yTopo + 14 + i * 22); g.stroke(); }
  }

  function manga(esquerda) {
    // manga da roupa subindo da parte de baixo da tela
    const x = cx + (esquerda ? -88 : 88);
    const gr = g.createLinearGradient(x - 60, 0, x + 60, 0);
    gr.addColorStop(0, '#3a4a32'); gr.addColorStop(1, '#1b2418');
    g.fillStyle = gr; g.strokeStyle = '#0b100a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - 50, 380); g.lineTo(x + 50, 380); g.lineTo(x + 76, H + 4); g.lineTo(x - 76, H + 4); g.closePath(); g.fill(); g.stroke();
  }

  if (id === 'ak') {
    manga(true); manga(false);
    peca(18, 150, 16, 22, '#4a4f57', { brilho:true });              // cano
    peca(6, 24, 22, 26, '#3a3e45');                                  // quebra-chama
    mira(0, 22);
    peca(150, 232, 46, 62, '#9a5f2a', { claro:'#c78945', escuro:'#4a2b12' }); // guarda-mão de madeira
    peca(232, 330, 62, 74, '#3f444c', { brilho:true });              // caixa da culatra
    peca(300, 420, 36, 40, '#8a5426', { dx:34, claro:'#b97a3a', escuro:'#3f2410' }); // carregador curvo
    peca(330, 420, 54, 64, '#a8662b', { claro:'#cf9050', escuro:'#4a2b12' }); // empunhadura
    peca(400, 520, 76, 120, '#8a5426', { claro:'#bb803f', escuro:'#3f2410', semTopo:true }); // coronha
    mao(344, false);
  } else if (id === 'm4') {
    manga(true); manga(false);
    peca(14, 160, 15, 20, '#4a4f57', { brilho:true });              // cano
    peca(2, 22, 24, 28, '#33373d');                                  // supressor
    mira(-2, 20);
    peca(160, 240, 48, 62, '#3a3e45', { brilho:true });              // guarda-mão
    peca(240, 332, 60, 72, '#4f545c', { brilho:true });              // caixa
    peca(300, 420, 34, 38, '#2f333a', { dx:32 });                    // carregador reto
    peca(332, 420, 48, 58, '#2f333a');                               // empunhadura
    peca(404, 520, 70, 108, '#30343b', { claro:'#505660', semTopo:true }); // coronha
    mao(346, false);
  } else if (id === 'awp') {
    manga(true); manga(false);
    peca(8, 180, 14, 22, '#3a3e45', { brilho:true });               // cano longo
    peca(0, 22, 26, 30, '#2c2f35');                                  // freio de boca
    peca(130, 214, 28, 34, '#25282e', { brilho:true });              // luneta, tubo da frente
    peca(214, 262, 38, 46, '#1d2025', { brilho:true });              // luneta, centro
    peca(262, 308, 28, 32, '#25282e', { brilho:true });              // luneta, ocular
    peca(180, 330, 56, 70, '#4b5a44', { claro:'#6b7d62', escuro:'#1e261b' }); // corpo verde
    peca(300, 400, 34, 38, '#3c4a36', { dx:-26 });                   // carregador
    peca(330, 430, 48, 60, '#3c4a36');                               // empunhadura
    peca(408, 520, 78, 118, '#3c4a36', { claro:'#5d6d56', escuro:'#1b2217', semTopo:true }); // coronha
    mao(352, false);
  } else if (id === 'deagle') {
    g.save(); g.translate(0, 60);
    manga(false);
    peca(40, 250, 40, 56, '#c3c8cf', { claro:'#eef1f4', escuro:'#6c727b', brilho:true }); // ferrolho prateado
    peca(26, 60, 22, 26, '#9aa0a8', { claro:'#cdd2d8' });                              // boca do cano
    peca(250, 400, 46, 60, '#2c2f35', { claro:'#4a4f57' });                            // empunhadura
    peca(24, 40, 8, 10, '#222');                                                        // massa de mira
    mao(290, false);
    g.restore();
  } else if (id === 'usp') {
    g.save(); g.translate(0, 60);
    manga(false);
    peca(14, 100, 24, 26, '#2c2f35', { brilho:true });               // silenciador
    peca(80, 250, 38, 52, '#454a52', { brilho:true });               // ferrolho
    peca(250, 400, 44, 58, '#2c2f35', { claro:'#4a4f57' });          // empunhadura
    peca(76, 88, 8, 10, '#222');
    mao(290, false);
    g.restore();
  } else {
    // glock
    g.save(); g.translate(0, 60);
    manga(false);
    peca(40, 250, 38, 52, '#3d4249', { brilho:true });               // ferrolho
    peca(26, 46, 16, 20, '#2c2f35');                                 // boca do cano
    peca(250, 400, 44, 58, '#2c2f35', { claro:'#4a4f57' });          // empunhadura
    peca(36, 48, 8, 10, '#222');
    mao(290, false);
    g.restore();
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
  const nome = document.getElementById('armaAtualNome');
  if (nome) nome.textContent = armaAtual().nome;
}

// a arma balança de leve quando a visão gira, como se tivesse peso
let balanco = 0, yawAnterior = 0;
function balancarArma(dt) {
  const a = document.getElementById('arma');
  const giro = (yaw - yawAnterior) / Math.max(dt, 0.001);
  yawAnterior = yaw;
  balanco += (Math.max(-1, Math.min(1, giro * 0.25)) - balanco) * Math.min(1, dt * 8);
  a.style.transform = 'translateX(calc(-50% + ' + (-balanco * 38) + 'px)) rotate(' + (balanco * 2.2) + 'deg)';
}

/* =====================================================
   LUNETA DA AWP: botão direito abre 2x, depois 4x, depois fecha
   ===================================================== */
function atualizarLuneta() {
  const aberta = zoom > 1;
  document.getElementById('luneta').classList.toggle('ativa', aberta);
  document.getElementById('lunetaZoom').textContent = zoom + 'x';
  // com a luneta aberta, a mira em cruz e a arma somem
  mira.style.visibility = aberta ? 'hidden' : 'visible';
  document.getElementById('arma').style.visibility = aberta ? 'hidden' : 'visible';
}

document.addEventListener('mousedown', function (e) {
  if (e.button !== 2 || !rodando || pausado || modo !== 'fps') return;
  if (!armaAtual().luneta) return;
  zoom = (zoom === 1) ? 2 : (zoom === 2 ? 4 : 1);
  atualizarLuneta();
});

// trocar de arma ou sair da partida fecha a luneta
function fecharLuneta() { zoom = 1; atualizarLuneta(); }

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

/* ---------- Cadência: cada arma atira no seu ritmo ---------- */
let ultimoTiro = 0;
let rajada = null;

function intervaloArma() { return 60000 / armaAtual().rpm; }

function filtrarTiro(e) {
  if (e.button !== 0) return;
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
    cv.style.maxWidth = '110px';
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
    (a.luneta ? 'Sniper com luneta: no modo Primeira Pessoa, o botão direito abre o zoom 2x e depois 4x. ' : '') +
    (a.auto ? 'Automática. Segure o botão do mouse para atirar em rajada.' : 'Semiautomática. Um clique por tiro.');
}

document.getElementById('btnEscolherArma').onclick = function () { montarArmas(); mostrar('telaArmas'); };
document.getElementById('btnArmaOk').onclick = function () { mostrar('telaNiveis'); };

/* ---------- Música calma do lobby, gerada no navegador ---------- */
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

// a música só toca nos menus. Para quando a partida começa e volta ao sair.
const ligarCSBase = ligarCS;
ligarCS = function (sim) {
  ligarCSBase(sim);
  if (!sim) { zoom = 1; atualizarLuneta(); }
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