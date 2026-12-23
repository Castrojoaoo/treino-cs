/* =====================================================
   NÍVEIS
   tam = tamanho do alvo em pixels
   tempo = quanto o alvo fica na tela, em milissegundos
   mov = parado, horizontal, vertical ou ambos
   vel = velocidade do movimento, de 1 a 10
   ===================================================== */
const NIVEIS = [
  { id:'n1', nome:'Iniciante', tam:110, tempo:3200, mov:'parado',     vel:0, info:'Alvo enorme e muito tempo. Para aprender o jogo.' },
  { id:'n2', nome:'Fácil',     tam:90,  tempo:2500, mov:'parado',     vel:0, info:'Alvo grande e bastante tempo. Ideal para começar.' },
  { id:'n3', nome:'Médio',     tam:65,  tempo:1800, mov:'parado',     vel:0, info:'Alvo menor e menos tempo. Pegando o ritmo.' },
  { id:'n4', nome:'Difícil',   tam:48,  tempo:1300, mov:'parado',     vel:0, info:'Alvo pequeno e rápido. Exige mira firme.' },
  { id:'n5', nome:'Em movimento', tam:70, tempo:2200, mov:'horizontal', vel:3, info:'Alvo que anda de um lado para o outro. Acompanhe e atire.' },
  { id:'n6', nome:'Veloz',     tam:56,  tempo:1800, mov:'ambos',      vel:5, info:'Alvo se mexendo para os lados e para cima e para baixo.' },
  { id:'n7', nome:'Pro',       tam:40,  tempo:1300, mov:'ambos',      vel:7, info:'Alvo pequeno, rápido e se mexendo muito. Para quem quer treinar de verdade.' },
  { id:'n8', nome:'Lendário',  tam:30,  tempo:1000, mov:'ambos',      vel:9, info:'Alvo minúsculo, veloz e imprevisível. O nível mais difícil.' },
  { id:'pers', nome:'Personalizado', tam:70, tempo:2000, mov:'horizontal', vel:4, info:'Você escolhe o tamanho, o tempo, a movimentação e a velocidade.', personalizado:true }
];
const NIVEIS_PRONTOS = NIVEIS.length - 1;     // quantos níveis têm desafio de liberar

const TOTAL = 30;
const META = 70;
const NOMES_MODO = { livre:'Mira Livre', fps:'Primeira Pessoa' };

const MODELOS = [
  { id:'classica', nome:'Clássica' },
  { id:'cruz',     nome:'Cruz sem ponto' },
  { id:'ponto',    nome:'Só ponto' },
  { id:'circulo',  nome:'Círculo' },
  { id:'t',        nome:'Em T' },
  { id:'circcruz', nome:'Círculo com cruz' }
];

const CENARIOS = [
  { id:'campo',   nome:'Campo' },
  { id:'espaco',  nome:'Espaço' },
  { id:'estadio', nome:'Estádio' },
  { id:'deserto', nome:'Deserto' }
];

const PADRAO = {
  modelo:'classica', cor:'#39ff6a', tam:8, esp:2, gap:4, opa:100, contorno:true,
  som:true, vol:60, arma:true, sens:8, cenario:'campo',
  escala:100,
  pers:{ tam:70, tempo:20, mov:'horizontal', vel:4 }   // tempo em décimos de segundo (20 = 2,0 s)
};

const $ = id => document.getElementById(id);
const jogo = $('jogo'), arma = $('arma'), mira = $('mira');

/* ---------- Dados no navegador (cache local) ---------- */
function ler(chave, padrao) {
  try { const v = JSON.parse(localStorage.getItem(chave)); return v === null ? padrao : v; }
  catch (e) { return padrao; }
}
function gravar(chave, valor) { localStorage.setItem(chave, JSON.stringify(valor)); }

let cfg = Object.assign({}, PADRAO, ler('cs9-config', {}));
cfg.pers = Object.assign({}, PADRAO.pers, cfg.pers || {});
let historico = [];
let liberado = { livre:0, fps:0 };

function salvarCfg() { gravar('cs9-config', cfg); }

/* ---------- Nível efetivo: junta o nível, o tamanho e o personalizado ---------- */
function nivelEfetivo(i) {
  const base = NIVEIS[i];
  if (base.personalizado) {
    return {
      id:'pers', nome:'Personalizado', tam:cfg.pers.tam, tempo:cfg.pers.tempo * 100,
      mov:cfg.pers.mov, vel:cfg.pers.vel, personalizado:true
    };
  }
  return Object.assign({}, base, { tam: Math.round(base.tam * cfg.escala / 100) });
}

/* ---------- Desenho da mira ---------- */
function desenharMira(canvas, c, S) {
  canvas.width = S; canvas.height = S;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, S, S);
  const m = S / 2;
  g.globalAlpha = c.opa / 100;

  function risco(x1, y1, x2, y2) {
    if (c.contorno) {
      g.strokeStyle = '#000'; g.lineWidth = c.esp + 2; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    g.strokeStyle = c.cor; g.lineWidth = c.esp;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  function ponto() {
    const r = Math.max(1, c.esp / 2 + 0.5);
    if (c.contorno) { g.fillStyle = '#000'; g.beginPath(); g.arc(m, m, r + 1, 0, 7); g.fill(); }
    g.fillStyle = c.cor; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill();
  }
  function cruz(comTopo) {
    const a = c.gap, b = c.gap + c.tam;
    risco(m - b, m, m - a, m);
    risco(m + a, m, m + b, m);
    if (comTopo) risco(m, m - b, m, m - a);
    risco(m, m + a, m, m + b);
  }
  function circulo(r) {
    if (c.contorno) { g.strokeStyle = '#000'; g.lineWidth = c.esp + 2; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
    g.strokeStyle = c.cor; g.lineWidth = c.esp; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke();
  }

  switch (c.modelo) {
    case 'classica': cruz(true); ponto(); break;
    case 'cruz':     cruz(true); break;
    case 'ponto':    ponto(); break;
    case 'circulo':  circulo(c.gap + c.tam / 2 + 2); ponto(); break;
    case 't':        cruz(false); break;
    case 'circcruz': circulo(c.gap + c.tam + 4); cruz(true); break;
  }
}

function atualizarMira() {
  desenharMira(mira, cfg, 100);
  mira.style.width = mira.style.height = '100px';
}

function atualizarPrevia() {
  const p = $('previa');
  const tmp = document.createElement('canvas');
  desenharMira(tmp, cfg, 100);
  const g = p.getContext('2d');
  g.clearRect(0, 0, p.width, p.height);
  g.drawImage(tmp, 50, 10);
}

/* ---------- Som de tiro (o armas.js troca esta função pela versão com som de arma) ---------- */
function tocarTiro(forcar) {}

/* ---------- Estado geral ---------- */
let modo = 'livre';
let nivel = 0, rodando = false, pausado = false, veioDe = 'telaNiveis';
let criados, acertos, erros, tempos, alvo, timer, inicio, tRestante, tFim;
let mx = innerWidth / 2, my = innerHeight / 2;
let rafMov = 0;

// controle de partida e de etapa: cancela agendamentos antigos (corrige o bug da pausa)
let idPartida = 0;
let etapa = 0;
let esperandoProximo = null;

function agendarProximo(ms) {
  clearTimeout(esperandoProximo);
  const minhaPartida = idPartida, minhaEtapa = etapa;
  esperandoProximo = setTimeout(function () {
    esperandoProximo = null;
    if (minhaPartida !== idPartida || minhaEtapa !== etapa) return;
    if (!rodando || pausado) return;
    proximo();
  }, ms);
}

// cliques em botões, telas e painéis nunca contam como tiro
function cliqueNoJogo(e) {
  const t = e.target;
  if (!t || !t.closest) return true;
  return !t.closest('button, .tela, #painel, #rankEsq, #barraUsuario, #hud, select, input, a');
}

function mostrar(id) {
  document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
  if (id) $(id).classList.add('ativa');
}

function melhorDoNivel(n) {
  const p = historico.filter(h => h.nivel === n && (h.modo || 'livre') === modo);
  if (!p.length) return null;
  return p.reduce((a, b) => (b.precisao > a.precisao || (b.precisao === a.precisao && b.medio < a.medio)) ? b : a);
}

function montarNiveis() {
  $('subNiveis').textContent = 'Modo ' + NOMES_MODO[modo] + ' · acerte ' + META + '% ou mais para liberar o próximo';
  const lib = liberado[modo];
  const c = $('niveis'); c.innerHTML = '';
  NIVEIS.forEach((n, i) => {
    const pers = !!n.personalizado;
    const bloq = !pers && i > lib;
    const d = document.createElement('div');
    d.className = 'nivel' + (i === nivel ? ' sel' : '') + (bloq ? ' bloq' : '') + (pers ? ' pers' : '');
    const e = nivelEfetivo(i);
    const resumo = pers ? 'Você escolhe' : e.tam + ' px · ' + (e.tempo / 1000) + ' s';
    d.innerHTML = (bloq ? '<span class="cad">🔒</span>' : '') + '<b>' + n.nome + '</b><small>' + resumo + '</small>';
    d.onclick = () => {
      if (bloq) { $('desc').textContent = 'Bloqueado. Acerte ' + META + '% ou mais no nível ' + NIVEIS[i - 1].nome + ' para liberar.'; return; }
      nivel = i; montarNiveis();
    };
    c.appendChild(d);
  });
  if (nivel > lib && !NIVEIS[nivel].personalizado) nivel = lib;

  const atual = NIVEIS[nivel];
  const efet = nivelEfetivo(nivel);
  const movTxt = { parado:'alvo parado', horizontal:'move na horizontal', vertical:'move na vertical', ambos:'move na horizontal e na vertical' }[efet.mov];
  $('desc').textContent = atual.info + (atual.personalizado ? '' : ' (' + movTxt + (efet.vel ? ', velocidade ' + efet.vel : '') + ')');

  const pers = !!atual.personalizado;
  $('ajustes').style.display = pers ? 'none' : 'block';
  $('ajustesPers').style.display = pers ? 'block' : 'none';
  $('aEscala').value = cfg.escala; $('vEscala').textContent = cfg.escala + '%';
  $('pTam').value = cfg.pers.tam; $('vPTam').textContent = cfg.pers.tam + ' px';
  $('pTempo').value = cfg.pers.tempo; $('vPTempo').textContent = (cfg.pers.tempo / 10).toFixed(1) + ' s';
  $('pMov').value = cfg.pers.mov;
  $('pVel').value = cfg.pers.vel; $('vPVel').textContent = cfg.pers.vel;

  const r = pers ? null : melhorDoNivel(nivel);
  $('recorde').textContent = pers ? 'O nível personalizado não entra no ranking, mas conta no seu histórico.' :
    (r ? 'Seu melhor neste nível: ' + r.precisao + '% de precisão · ' + r.medio + ' ms' : 'Sem recorde neste nível ainda.');
}

function ligarCS(sim) {
  const fps = modo === 'fps';
  mira.style.display = sim ? 'block' : 'none';
  if (sim && fps) { mira.style.left = '50%'; mira.style.top = '50%'; }
  arma.style.display = (sim && cfg.arma) ? 'block' : 'none';
  $('hud').classList.toggle('ativa', sim);
  $('bussola').classList.toggle('ativa', sim && fps);
  $('dica').classList.toggle('ativa', sim);
  $('dica').textContent = fps
    ? 'Mova o mouse para girar a visão e clique para atirar. Com a AWP, o botão direito abre a luneta. Esc pausa.'
    : 'Clique nos alvos antes que sumam. Esc pausa o jogo.';
  $('btnPainel').style.display = sim ? 'none' : 'block';
  document.body.style.cursor = sim ? 'none' : 'default';
  jogo.classList.toggle('fps', fps);
  jogo.classList.toggle('livre', !fps);
  if (!sim) { $('setaEsq').style.display = 'none'; $('setaDir').style.display = 'none'; }
  if (sim) fecharPainel();
}

function atualizar() {
  $('sAlvos').textContent = criados + '/' + TOTAL;
  $('sAcertos').textContent = acertos;
  $('sErros').textContent = erros;
  $('barra').style.width = (criados / TOTAL * 100) + '%';
}

function texto(x, y, t, erro) {
  const s = document.createElement('div');
  s.className = 'acerto' + (erro ? ' erro' : '');
  s.textContent = t; s.style.left = x + 'px'; s.style.top = y + 'px';
  jogo.appendChild(s); setTimeout(() => s.remove(), 600);
}

function atirar() {
  tocarTiro();
  arma.classList.remove('tiro'); void arma.offsetWidth; arma.classList.add('tiro');
}

/* ---------- Fluxo da partida ---------- */
function prepararPartida() {
  idPartida++; etapa++;
  clearTimeout(esperandoProximo); esperandoProximo = null;
  criados = 0; acertos = 0; erros = 0; tempos = [];
  rodando = true; pausado = false;
  atualizarMira();
  atualizar();
}

function iniciar() {
  if (modo === 'fps') { mostrar('telaPronto'); return; }
  prepararPartida();
  mostrar(null); ligarCS(true);
  desenharFundoLivre();
  agendarProximo(400);
}

function comecarFps() {
  prepararPartida();
  mostrar(null); ligarCS(true);
  iniciarCena();
  prenderMouse();
  agendarProximo(600);
}

function proximo() {
  if (!rodando || pausado) return;
  if (criados >= TOTAL) { terminar(); return; }
  criados++; etapa++; atualizar();
  if (modo === 'fps') novoAlvoFps(); else novoAlvoLivre();
}

/* ---------- Movimento dos alvos (vale nos dois modos) ---------- */
function velocidadePorNivel(n) { return n.vel * 55; }   // velocidade 1 a 10 vira pixels por segundo

function criarMovimento(n) {
  const v = velocidadePorNivel(n);
  const dir = () => (Math.random() < 0.5 ? -1 : 1);
  return {
    vx: (n.mov === 'horizontal' || n.mov === 'ambos') ? v * dir() * (0.7 + Math.random() * 0.6) : 0,
    vy: (n.mov === 'vertical'   || n.mov === 'ambos') ? v * dir() * (0.7 + Math.random() * 0.6) : 0
  };
}

function novoAlvoLivre() {
  const n = nivelEfetivo(nivel);
  const a = document.createElement('div');
  a.className = 'alvo';
  a.style.width = a.style.height = n.tam + 'px';
  const minY = 90, maxY = innerHeight - n.tam - 40;
  const x = 20 + Math.random() * (innerWidth - n.tam - 40);
  const y = minY + Math.random() * Math.max(10, maxY - minY);
  a.style.left = x + 'px'; a.style.top = y + 'px';
  a.onmousedown = e => { e.stopPropagation(); if (modo === 'livre' && e.button === 0) acertar(e.clientX, e.clientY); };
  jogo.appendChild(a);
  alvo = a;
  a._x = x; a._y = y; a._tam = n.tam;
  Object.assign(a, criarMovimento(n));
  a._ultimo = performance.now();
  inicio = performance.now(); tRestante = n.tempo;
  tFim = performance.now() + n.tempo;
  clearTimeout(timer);
  timer = setTimeout(perder, n.tempo);
  mx = x + n.tam / 2; my = y + n.tam / 2;
  if (a.vx || a.vy) { cancelAnimationFrame(rafMov); rafMov = requestAnimationFrame(moverLivre); }
}

function moverLivre(agora) {
  const a = alvo;
  if (!a || !a._tam || modo !== 'livre' || !rodando || pausado) return;
  const dt = Math.min(0.05, (agora - a._ultimo) / 1000);
  a._ultimo = agora;
  a._x += a.vx * dt; a._y += a.vy * dt;
  const maxX = innerWidth - a._tam - 10, maxY = innerHeight - a._tam - 20, minX = 10, minY = 80;
  if (a._x < minX) { a._x = minX; a.vx = Math.abs(a.vx); }
  if (a._x > maxX) { a._x = maxX; a.vx = -Math.abs(a.vx); }
  if (a._y < minY) { a._y = minY; a.vy = Math.abs(a.vy); }
  if (a._y > maxY) { a._y = maxY; a.vy = -Math.abs(a.vy); }
  a.style.left = a._x + 'px'; a.style.top = a._y + 'px';
  rafMov = requestAnimationFrame(moverLivre);
}

function acertar(x, y) {
  if (pausado || !rodando || !alvo) return;
  const t = Math.round(performance.now() - inicio);
  acertos++; tempos.push(t);
  texto(x - 20, y - 30, t + ' ms');
  atirar(); limparAlvo(); atualizar();
  agendarProximo(250);
}

function perder() {
  // só conta erro se o alvo ainda existe e o jogo não está pausado
  if (!rodando || pausado || !alvo) return;
  erros++; texto(innerWidth / 2 - 40, 140, 'Errou!', true);
  limparAlvo(); atualizar();
  agendarProximo(250);
}

function limparAlvo() {
  clearTimeout(timer); timer = null;
  cancelAnimationFrame(rafMov);
  if (alvo && alvo.remove) alvo.remove();
  alvo = null;
}

// tiro que erra na mira livre: só conta se foi no jogo e não em um botão
jogo.onmousedown = e => {
  if (!rodando || pausado || !alvo || e.button !== 0) return;
  if (!cliqueNoJogo(e)) return;
  if (modo === 'livre') {
    atirar(); erros++; texto(e.clientX - 20, e.clientY - 30, 'Errou', true); atualizar();
  }
};
/* =====================================================
   PRIMEIRA PESSOA
   A câmera gira na horizontal (yaw) e na vertical (pitch).
   Os alvos ficam numa faixa de 180 graus à frente.
   A luneta (AWP) reduz o campo de visão: 2x ou 4x.
   ===================================================== */
const FOV_BASE = 90 * Math.PI / 180;
const LIMITE_YAW = Math.PI / 2;
const LIMITE_PITCH = 40 * Math.PI / 180;

let yaw = 0, pitch = 0;
let alvoFps = null;
let cenaAtiva = false, rafId = 0, ultimoQuadro = 0;
let mouseTravado = false;
let zoom = 1;                       // 1 = sem luneta, 2 ou 4 = com luneta

const canvasCena = document.createElement('canvas');
canvasCena.id = 'cenario';
jogo.insertBefore(canvasCena, jogo.firstChild);
const ctx = canvasCena.getContext('2d');

// canvas separado para o fundo da mira livre
const fundoLivre = document.createElement('canvas');
fundoLivre.id = 'fundoLivre';
jogo.insertBefore(fundoLivre, jogo.firstChild);

function ajustarCanvas() { canvasCena.width = innerWidth; canvasCena.height = innerHeight; }
addEventListener('resize', function () {
  ajustarCanvas();
  if (modo === 'livre' && rodando) desenharFundoLivre();
});
ajustarCanvas();

function foco() { return (canvasCena.width / 2) / Math.tan(FOV_BASE / 2) * zoom; }

function paraTela(ay, ap) {
  const f = foco();
  let dy = ay - yaw;
  while (dy > Math.PI) dy -= 2 * Math.PI;
  while (dy < -Math.PI) dy += 2 * Math.PI;
  const dp = ap - pitch;
  if (Math.abs(dy) >= Math.PI / 2 - 0.02) return null;
  const x = canvasCena.width / 2 + Math.tan(dy) * f;
  const y = canvasCena.height / 2 - Math.tan(dp) / Math.cos(dy) * f;
  return { x: x, y: y, escala: f / Math.cos(dy), dy: dy };
}

function iniciarCena() {
  yaw = 0; pitch = 0; alvoFps = null; zoom = 1;
  if (typeof atualizarLuneta === 'function') atualizarLuneta();
  ajustarCanvas();
  ultimoQuadro = performance.now();
  if (!cenaAtiva) { cenaAtiva = true; rafId = requestAnimationFrame(desenharCena); }
}

function pararCena() { cenaAtiva = false; cancelAnimationFrame(rafId); }

/* ---------- Cenários de fundo ---------- */
function pseudo(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

function xDoAngulo(a) { return canvasCena.width / 2 + Math.tan(a - yaw) * foco(); }

// desenha o cenário no canvas da cena (ctx). Funciona com yaw e pitch em qualquer valor.
function desenharCenario(tipo, W, H, hz) {
  const f = foco();
  const chaoH = Math.max(0, H - hz);

  if (tipo === 'espaco') {
    ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      const a = (pseudo(i) * 2 - 1) * Math.PI * 0.8;
      const e = (pseudo(i + 500) * 2 - 1) * 0.9;
      const x = xDoAngulo(a), y = H / 2 - Math.tan(e - pitch) * f * 0.9;
      if (x < -5 || x > W + 5 || y < -5 || y > H + 5) continue;
      const br = 0.4 + pseudo(i + 900) * 0.6;
      ctx.fillStyle = 'rgba(255,255,255,' + br + ')';
      ctx.fillRect(x, y, 1 + pseudo(i + 40) * 1.6, 1 + pseudo(i + 40) * 1.6);
    }
    [[-0.6, '#3b2a6b'], [0.5, '#16487a'], [1.2, '#6b2a55']].forEach(function (n, i) {
      const x = xDoAngulo(n[0]), y = H / 2 - Math.tan(0.1 * i - pitch) * f * 0.9;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 340);
      g.addColorStop(0, n[1] + '88'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 340, y - 340, 680, 680);
    });
    const px = xDoAngulo(0.55), py = H / 2 - Math.tan(0.28 - pitch) * f * 0.9;
    const gp = ctx.createRadialGradient(px - 30, py - 30, 10, px, py, 110);
    gp.addColorStop(0, '#e8a96b'); gp.addColorStop(1, '#4a2a18');
    ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(px, py, 110, 0, 7); ctx.fill();
    const ch = ctx.createLinearGradient(0, hz, 0, H);
    ch.addColorStop(0, '#1a1f2b'); ch.addColorStop(1, '#090b11');
    ctx.fillStyle = ch; ctx.fillRect(0, Math.max(0, hz), W, chaoH);
  } else if (tipo === 'estadio') {
    const ceu = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz));
    ceu.addColorStop(0, '#05070d'); ceu.addColorStop(1, '#1a2438');
    ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, Math.max(0, hz));
    const topo = Math.max(0, hz - 170), base = hz;
    const arq = ctx.createLinearGradient(0, topo, 0, base);
    arq.addColorStop(0, '#252b38'); arq.addColorStop(1, '#10141c');
    ctx.fillStyle = arq; ctx.fillRect(0, topo, W, base - topo);
    for (let i = 0; i < 420; i++) {
      const a = (pseudo(i) * 2 - 1) * Math.PI * 0.55;
      const x = xDoAngulo(a);
      if (x < 0 || x > W) continue;
      const y = topo + 6 + pseudo(i + 300) * (base - topo - 12);
      ctx.fillStyle = 'hsl(' + Math.floor(pseudo(i + 77) * 360) + ',55%,' + (35 + pseudo(i + 9) * 25) + '%)';
      ctx.fillRect(x, y, 4, 5);
    }
    [-0.7, -0.25, 0.25, 0.7].forEach(function (a) {
      const x = xDoAngulo(a), y = Math.max(20, topo - 40);
      const g = ctx.createRadialGradient(x, y, 2, x, y, 150);
      g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 150, y - 150, 300, 300);
    });
    const ch = ctx.createLinearGradient(0, hz, 0, H);
    ch.addColorStop(0, '#2d6a35'); ch.addColorStop(1, '#16381c');
    ctx.fillStyle = ch; ctx.fillRect(0, Math.max(0, hz), W, chaoH);
    for (let k = -14; k <= 14; k++) {
      if (k % 2) continue;
      const x1 = xDoAngulo(k * 0.09 - 0.045), x2 = xDoAngulo(k * 0.09 + 0.045);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.beginPath(); ctx.moveTo(x1 * 0.2 + W * 0.4, hz); ctx.lineTo(x2 * 0.2 + W * 0.4, hz); ctx.lineTo(x2 * 1.7 - W * 0.35, H); ctx.lineTo(x1 * 1.7 - W * 0.35, H); ctx.fill();
    }
  } else if (tipo === 'deserto') {
    const ceu = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz));
    ceu.addColorStop(0, '#2a7bc4'); ceu.addColorStop(1, '#f3c58a');
    ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, Math.max(0, hz));
    const sx = xDoAngulo(0.35), sy = Math.max(40, hz - 190);
    const gs = ctx.createRadialGradient(sx, sy, 5, sx, sy, 200);
    gs.addColorStop(0, 'rgba(255,250,210,1)'); gs.addColorStop(0.2, 'rgba(255,225,150,.7)'); gs.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = gs; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    [[0.5, '#c98d4e', 90], [0.8, '#a9703a', 60]].forEach(function (c) {
      ctx.fillStyle = c[1]; ctx.beginPath(); ctx.moveTo(0, hz);
      for (let x = 0; x <= W; x += 24) {
        const a = Math.atan((x - W / 2) / f) + yaw;
        ctx.lineTo(x, hz - 20 - c[2] * (0.5 + 0.5 * Math.sin(a * 3 * c[0] + 1.3)) - 10 * Math.sin(a * 9));
      }
      ctx.lineTo(W, hz); ctx.closePath(); ctx.fill();
    });
    const ch = ctx.createLinearGradient(0, hz, 0, H);
    ch.addColorStop(0, '#d9a45f'); ch.addColorStop(1, '#8c5d2c');
    ctx.fillStyle = ch; ctx.fillRect(0, Math.max(0, hz), W, chaoH);
    for (let i = 0; i < 9; i++) {
      const a = (pseudo(i + 30) * 2 - 1) * Math.PI * 0.45;
      const x = xDoAngulo(a);
      if (x < -30 || x > W + 30) continue;
      const h = 26 + pseudo(i + 3) * 24;
      ctx.fillStyle = '#2d5a27'; ctx.fillRect(x - 3, hz - h, 6, h);
      ctx.fillRect(x - 11, hz - h * 0.7, 5, h * 0.35); ctx.fillRect(x + 6, hz - h * 0.55, 5, h * 0.3);
    }
  } else {
    const ceu = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz));
    ceu.addColorStop(0, '#3f8fd8'); ceu.addColorStop(1, '#bfe3f7');
    ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, Math.max(0, hz));
    for (let i = 0; i < 7; i++) {
      const a = (pseudo(i + 11) * 2 - 1) * Math.PI * 0.7;
      const x = xDoAngulo(a), y = Math.max(30, hz - 160 - pseudo(i) * 120);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      [[0, 0, 34], [30, 8, 26], [-30, 10, 24], [10, -10, 26]].forEach(function (b) { ctx.beginPath(); ctx.arc(x + b[0], y + b[1], b[2], 0, 7); ctx.fill(); });
    }
    [['#5a9a4a', 70, 2], ['#3f7a35', 45, 3.4]].forEach(function (c) {
      ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(0, hz);
      for (let x = 0; x <= W; x += 24) {
        const a = Math.atan((x - W / 2) / f) + yaw;
        ctx.lineTo(x, hz - c[1] * (0.5 + 0.5 * Math.sin(a * c[2] + 0.7)) - 6 * Math.sin(a * 11));
      }
      ctx.lineTo(W, hz); ctx.closePath(); ctx.fill();
    });
    for (let i = 0; i < 12; i++) {
      const a = (pseudo(i + 60) * 2 - 1) * Math.PI * 0.5;
      const x = xDoAngulo(a);
      if (x < -40 || x > W + 40) continue;
      const h = 34 + pseudo(i + 5) * 26;
      ctx.fillStyle = '#5b3a1e'; ctx.fillRect(x - 3, hz - h * 0.5, 6, h * 0.5);
      ctx.fillStyle = '#2f6b2a'; ctx.beginPath(); ctx.arc(x, hz - h * 0.7, h * 0.38, 0, 7); ctx.fill();
    }
    const ch = ctx.createLinearGradient(0, hz, 0, H);
    ch.addColorStop(0, '#4f9a3c'); ch.addColorStop(1, '#245c1f');
    ctx.fillStyle = ch; ctx.fillRect(0, Math.max(0, hz), W, chaoH);
  }

  // linhas do chão em perspectiva
  ctx.strokeStyle = tipo === 'espaco' ? 'rgba(80,160,255,.28)' : 'rgba(255,255,255,.10)'; ctx.lineWidth = 1;
  for (let g = -90; g <= 90; g += 10) {
    const a = g * Math.PI / 180;
    if (Math.abs(a - yaw) >= Math.PI / 2 - 0.05) continue;
    const p = paraTela(a, -0.6);
    if (!p) continue;
    ctx.beginPath(); ctx.moveTo(xDoAngulo(a), hz); ctx.lineTo(p.x, H); ctx.stroke();
  }
  for (let k = 1; k <= 6; k++) {
    const yy = hz + Math.pow(k, 1.7) * (H - hz) / 20;
    if (yy > H) break;
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
  }
}

/* ---------- Imagem de fundo escolhida pelo jogador ---------- */
let imagemFundo = null;
(function carregarImagemSalva() {
  try {
    const dados = localStorage.getItem('cs9-fundo-img');
    if (!dados) return;
    const im = new Image();
    im.onload = function () { imagemFundo = im; };
    im.src = dados;
  } catch (e) {}
})();

function desenharImagemCobrindo(c, im, W, H) {
  const r = Math.max(W / im.width, H / im.height);
  const w = im.width * r, h = im.height * r;
  c.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, W, H);   // escurece um pouco para os alvos aparecerem
}

/* ---------- Fundo da mira livre: o cenário fica parado atrás dos alvos ---------- */
function desenharFundoLivre() {
  const W = innerWidth, H = innerHeight;
  fundoLivre.width = W; fundoLivre.height = H;
  const c = fundoLivre.getContext('2d');
  if (imagemFundo) { desenharImagemCobrindo(c, imagemFundo, W, H); return; }
  // usa o desenhador da cena por um instante, com a câmera parada olhando para frente
  const guardado = { yaw: yaw, pitch: pitch, zoom: zoom, w: canvasCena.width, h: canvasCena.height };
  canvasCena.width = W; canvasCena.height = H;
  yaw = 0; pitch = 0; zoom = 1;
  desenharCenario(cfg.cenario || 'campo', W, H, H * 0.55);
  c.drawImage(canvasCena, 0, 0);
  yaw = guardado.yaw; pitch = guardado.pitch; zoom = guardado.zoom;
  canvasCena.width = guardado.w; canvasCena.height = guardado.h;
}

function desenharCena(agora) {
  if (!cenaAtiva) return;
  const dt = Math.min(0.05, ((agora || performance.now()) - ultimoQuadro) / 1000);
  ultimoQuadro = agora || performance.now();
  const W = canvasCena.width, H = canvasCena.height;
  const hz = H / 2 + Math.tan(pitch) * foco();

  if (imagemFundo) desenharImagemCobrindo(ctx, imagemFundo, W, H);
  else desenharCenario(cfg.cenario || 'campo', W, H, hz);

  [-LIMITE_YAW, LIMITE_YAW].forEach(a => {
    const pa = paraTela(a * 0.995, 0);
    if (!pa) return;
    const grad = ctx.createLinearGradient(pa.x, 0, pa.x + (a < 0 ? 60 : -60), 0);
    grad.addColorStop(0, 'rgba(240,163,10,.25)'); grad.addColorStop(1, 'rgba(240,163,10,0)');
    ctx.fillStyle = grad; ctx.fillRect(a < 0 ? pa.x : pa.x - 60, 0, 60, H);
  });

  if (alvoFps) {
    if (!pausado && rodando) moverAlvoFps(dt);
    const p = paraTela(alvoFps.yaw, alvoFps.pitch);
    if (p) {
      const raio = Math.max(5, alvoFps.raio * p.escala);
      const surgir = Math.min(1, (performance.now() - alvoFps.nasc) / 120);
      desenharAlvo(p.x, p.y, raio * surgir);
    }
    atualizarBussola();
  }
  if (typeof balancarArma === 'function') balancarArma(dt);
  rafId = requestAnimationFrame(desenharCena);
}

function desenharAlvo(x, y, r) {
  ctx.save();
  ctx.shadowColor = 'rgba(231,76,60,.7)'; ctx.shadowBlur = 20;
  const cores = ['#e74c3c', '#fff', '#e74c3c', '#fff', '#e74c3c'];
  const fatias = [1, .78, .56, .34, .14];
  cores.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, y, r * fatias[i], 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  });
  ctx.restore();
}

function atualizarBussola() {
  if (!alvoFps) return;
  let dy = alvoFps.yaw - yaw;
  while (dy > Math.PI) dy -= 2 * Math.PI;
  while (dy < -Math.PI) dy += 2 * Math.PI;
  const larg = 420;
  const pos = Math.max(-1, Math.min(1, dy / (Math.PI / 2)));
  $('bussolaAlvo').style.left = (larg / 2 + pos * (larg / 2 - 10)) + 'px';
  const metade = (FOV_BASE / zoom) / 2 + 0.05;
  $('setaEsq').style.display = (dy < -metade) ? 'block' : 'none';
  $('setaDir').style.display = (dy > metade) ? 'block' : 'none';
}

function sortearYaw() {
  const r = Math.random();
  let graus;
  if (r < 0.6) graus = (Math.random() * 2 - 1) * 35;
  else { const lado = Math.random() < 0.5 ? -1 : 1; graus = lado * (35 + Math.random() * 50); }
  return graus * Math.PI / 180;
}

// no modo primeira pessoa o tamanho é angular: o pixel do nível vira um raio em radianos
function novoAlvoFps() {
  const n = nivelEfetivo(nivel);
  const focoBase = (canvasCena.width / 2) / Math.tan(FOV_BASE / 2);
  const raio = (n.tam / 2) / focoBase;
  const v = velocidadePorNivel(n) / focoBase;      // radianos por segundo
  const dir = () => (Math.random() < 0.5 ? -1 : 1);
  alvoFps = {
    yaw: sortearYaw(), pitch: (Math.random() * 2 - 1) * 20 * Math.PI / 180,
    raio: raio, nasc: performance.now(),
    vyaw:   (n.mov === 'horizontal' || n.mov === 'ambos') ? v * dir() * (0.7 + Math.random() * 0.6) : 0,
    vpitch: (n.mov === 'vertical'   || n.mov === 'ambos') ? v * dir() * (0.7 + Math.random() * 0.6) : 0
  };
  alvo = alvoFps;
  inicio = performance.now(); tRestante = n.tempo * 1.4;
  tFim = performance.now() + tRestante;
  clearTimeout(timer);
  timer = setTimeout(perder, tRestante);
  atualizarBussola();
}

function moverAlvoFps(dt) {
  const a = alvoFps;
  if (!a || (!a.vyaw && !a.vpitch)) return;
  a.yaw += a.vyaw * dt; a.pitch += a.vpitch * dt;
  const limY = LIMITE_YAW * 0.95, limP = 24 * Math.PI / 180;
  if (a.yaw < -limY) { a.yaw = -limY; a.vyaw = Math.abs(a.vyaw); }
  if (a.yaw >  limY) { a.yaw =  limY; a.vyaw = -Math.abs(a.vyaw); }
  if (a.pitch < -limP) { a.pitch = -limP; a.vpitch = Math.abs(a.vpitch); }
  if (a.pitch >  limP) { a.pitch =  limP; a.vpitch = -Math.abs(a.vpitch); }
}

function tiroFps() {
  if (!rodando || pausado || !alvoFps) return;
  const p = paraTela(alvoFps.yaw, alvoFps.pitch);
  const cx = canvasCena.width / 2, cy = canvasCena.height / 2;
  let acertou = false;
  if (p) {
    const raio = Math.max(5, alvoFps.raio * p.escala);
    acertou = Math.hypot(p.x - cx, p.y - cy) <= raio;
  }
  if (acertou) {
    const t = Math.round(performance.now() - inicio);
    acertos++; tempos.push(t);
    texto(cx + 20, cy - 40, t + ' ms');
    atirar(); limparAlvo(); alvoFps = null; atualizar();
    $('setaEsq').style.display = 'none'; $('setaDir').style.display = 'none';
    agendarProximo(250);
  } else {
    atirar(); erros++; texto(cx + 20, cy - 40, 'Errou', true); atualizar();
  }
}

function prenderMouse() { try { jogo.requestPointerLock(); } catch (e) {} }

document.addEventListener('pointerlockchange', () => {
  mouseTravado = document.pointerLockElement === jogo;
  if (!mouseTravado && modo === 'fps' && rodando && !pausado) pausar();
});

document.addEventListener('mousemove', e => {
  if (modo === 'fps') {
    if (!rodando || pausado || !mouseTravado) return;
    const sens = cfg.sens / 5000 / zoom;      // com luneta a sensibilidade cai junto com o zoom
    yaw += e.movementX * sens;
    pitch -= e.movementY * sens;
    yaw = Math.max(-LIMITE_YAW, Math.min(LIMITE_YAW, yaw));
    pitch = Math.max(-LIMITE_PITCH, Math.min(LIMITE_PITCH, pitch));
  } else {
    mira.style.left = e.clientX + 'px'; mira.style.top = e.clientY + 'px';
    if (rodando && !pausado) { mx = e.clientX; my = e.clientY; }
  }
});

document.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  if (modo === 'fps' && rodando && !pausado && mouseTravado) tiroFps();
});

document.addEventListener('contextmenu', e => { if (rodando) e.preventDefault(); });

/* ---------- Pausa, menu e fim (já com a correção do bug da pausa) ---------- */
function pausar() {
  if (!rodando || pausado) return;
  pausado = true;
  etapa++;                                  // invalida qualquer agendamento pendente
  clearTimeout(esperandoProximo); esperandoProximo = null;
  clearTimeout(timer); timer = null;
  cancelAnimationFrame(rafMov);
  tRestante = alvo ? Math.max(150, tFim - performance.now()) : 0;
  if (alvo && alvo.style) alvo.style.visibility = 'hidden';
  if (document.pointerLockElement) document.exitPointerLock();
  ligarCS(false);
  mostrar('telaPausa');
}

function continuar() {
  if (!rodando || !pausado) return;
  pausado = false;
  etapa++;
  mostrar(null); ligarCS(true);
  if (modo === 'fps') prenderMouse();
  if (alvo) {
    if (alvo.style) {
      alvo.style.visibility = 'visible';
      alvo._ultimo = performance.now();
      if (alvo.vx || alvo.vy) rafMov = requestAnimationFrame(moverLivre);
    }
    tFim = performance.now() + tRestante;
    clearTimeout(timer);
    timer = setTimeout(perder, tRestante);
  } else {
    agendarProximo(300);
  }
}

function sairDaPartida() {
  idPartida++; etapa++;
  clearTimeout(esperandoProximo); esperandoProximo = null;
  rodando = false; pausado = false;
  limparAlvo(); alvoFps = null; zoom = 1;
  if (typeof atualizarLuneta === 'function') atualizarLuneta();
  if (document.pointerLockElement) document.exitPointerLock();
  pararCena();
  ligarCS(false);
  $('barra').style.width = '0';
}

function irParaNiveis() { sairDaPartida(); montarNiveis(); mostrar('telaNiveis'); }
function irParaInicio() { sairDaPartida(); mostrar('telaInicio'); }
function irParaModo()   { sairDaPartida(); mostrar('telaModo'); }
/* =====================================================
   FIM DA PARTIDA
   ===================================================== */
function terminar() {
  rodando = false; limparAlvo(); alvoFps = null; zoom = 1;
  clearTimeout(esperandoProximo); esperandoProximo = null;
  if (typeof atualizarLuneta === 'function') atualizarLuneta();
  if (document.pointerLockElement) document.exitPointerLock();
  pararCena();
  ligarCS(false);

  const efet = nivelEfetivo(nivel);
  const pers = !!NIVEIS[nivel].personalizado;
  const precisao = Math.round(acertos / TOTAL * 100);
  const medio = tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : 0;

  historico.push({
    data: Date.now(), modo: modo, nivel: nivel, nivelId: NIVEIS[nivel].id,
    arma: (typeof armaId !== 'undefined' ? armaId : 'ak'),
    escala: cfg.escala, acertos: acertos, erros: erros, precisao: precisao, medio: medio
  });
  if (historico.length > 400) historico = historico.slice(-400);

  const passou = precisao >= META;
  let liberouAgora = false;
  if (!pers && passou && nivel < NIVEIS_PRONTOS - 1 && liberado[modo] < nivel + 1) { liberado[modo] = nivel + 1; liberouAgora = true; }

  $('fimTitulo').textContent = pers ? 'PARTIDA PERSONALIZADA' : (passou ? 'NÍVEL CONCLUÍDO' : 'TENTE DE NOVO');
  $('fimResumo').innerHTML = NOMES_MODO[modo] + ' · ' + efet.nome + '<br>Acertos: <b>' + acertos + '</b> de ' + TOTAL + ' · Erros: <b>' + erros + '</b><br>Precisão: <b>' + precisao + '%</b> · Reação média: <b>' + medio + ' ms</b>';

  let dica;
  if (pers) dica = 'Você fez ' + precisao + '%. Ajuste o nível do seu jeito e jogue de novo.';
  else if (passou && nivel >= NIVEIS_PRONTOS - 1) dica = 'Você zerou o nível mais difícil. Agora é melhorar seus números!';
  else if (passou && liberouAgora) dica = 'Você fez ' + precisao + '%. Nível ' + NIVEIS[nivel + 1].nome + ' liberado!';
  else if (passou) dica = 'Você fez ' + precisao + '%. Pode avançar para o próximo nível.';
  else dica = 'Você fez ' + precisao + '%. Precisa de ' + META + '% para avançar. Falta pouco, continue!';
  $('fimDica').textContent = dica;

  $('btnProximo').style.display = (!pers && passou && nivel < NIVEIS_PRONTOS - 1) ? 'inline-block' : 'none';
  mostrar('telaFim');
  desenharPainel();
  abrirPainel();

  salvarNaNuvem(pers ? null : { modo: modo, nivelId: NIVEIS[nivel].id, precisao: precisao, medio: medio });
  setTimeout(carregarRanking, 1000);
}

/* =====================================================
   PAINEL DE EVOLUÇÃO
   ===================================================== */
function media(lista, campo) { return lista.length ? lista.reduce((s, h) => s + h[campo], 0) / lista.length : 0; }

function pontuacao(h) {
  const vel = Math.max(0, Math.min(100, 100 - (h.medio - 250) / 12));
  const base = h.precisao * 0.7 + vel * 0.3;
  const idx = Math.min(h.nivel || 0, NIVEIS_PRONTOS - 1);
  return Math.round(base * (1 + idx * 0.1));
}

function rankDe(p) {
  if (p >= 125) return { nome:'ELITE',  cor:'#e74c3c' };
  if (p >= 100) return { nome:'OURO',   cor:'#f0c40a' };
  if (p >= 75)  return { nome:'PRATA',  cor:'#bdc3c7' };
  return { nome:'BRONZE', cor:'#cd7f32' };
}

function abrirPainel()  { $('painel').classList.add('aberto'); }
function fecharPainel() { $('painel').classList.remove('aberto'); }

function desenharGrafico(valores) {
  const W = 300, H = 110, pad = 12;
  if (valores.length < 2) return '<div class="grafico"><div class="vazio" style="padding-top:40px">Jogue mais partidas para ver o gráfico</div></div>';
  const max = Math.max(...valores, 100), min = Math.min(...valores, 0);
  const pts = valores.map((v, i) => {
    const x = pad + i * (W - 2 * pad) / (valores.length - 1);
    const y = H - pad - (v - min) / (max - min || 1) * (H - 2 * pad);
    return x.toFixed(1) + ',' + y.toFixed(1);
  });
  const ultimo = pts[pts.length - 1].split(',');
  return '<svg class="grafico" viewBox="0 0 ' + W + ' ' + H + '"><polyline points="' + pts.join(' ') + '" fill="none" stroke="#f0a30a" stroke-width="2.5"/><circle cx="' + ultimo[0] + '" cy="' + ultimo[1] + '" r="4" fill="#f0a30a"/></svg>';
}

function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function desenharPainel() {
  const corpo = $('painelCorpo');
  const idxRank = Math.min(nivel, NIVEIS_PRONTOS - 1);
  const rankHtml = (window.Nuvem && Nuvem.usuario)
    ? '<div class="sec-titulo">RANKING: ' + NOMES_MODO[modo].toUpperCase() + ' · ' + esc(NIVEIS[idxRank].nome).toUpperCase() + '</div>' + htmlRanking(5, modo, NIVEIS[idxRank].id)
    : '';
  if (!historico.length) {
    corpo.innerHTML = '<div class="vazio">Nenhuma partida ainda.<br>Jogue uma para ver sua evolução aqui.</div>' + rankHtml;
    return;
  }
  const pontos = historico.map(pontuacao);
  const recentes = historico.slice(-5);
  const anteriores = historico.slice(-10, -5);
  const mediaRec = recentes.map(pontuacao).reduce((a, b) => a + b, 0) / recentes.length;
  const rank = rankDe(mediaRec);

  let tend, classe;
  if (!anteriores.length) { tend = 'Jogue mais partidas para comparar com as anteriores.'; classe = 'novo'; }
  else {
    const mediaAnt = anteriores.map(pontuacao).reduce((a, b) => a + b, 0) / anteriores.length;
    const dif = mediaRec - mediaAnt;
    if (dif > 2)       { tend = '▲ Você está melhorando! (+' + Math.round(dif) + ' pontos)'; classe = 'sobe'; }
    else if (dif < -2) { tend = '▼ Você piorou um pouco (' + Math.round(dif) + ' pontos)'; classe = 'desce'; }
    else               { tend = '▬ Estável, sem muita mudança'; classe = 'igual'; }
  }

  const precRec = media(recentes, 'precisao'), medRec = media(recentes, 'medio');
  let compPrec = '', compMed = '';
  if (anteriores.length) {
    const dp = precRec - media(anteriores, 'precisao');
    const dm = medRec - media(anteriores, 'medio');
    compPrec = '<br><small style="color:' + (dp >= 0 ? '#2ecc71' : '#e74c3c') + '">' + (dp >= 0 ? '+' : '') + Math.round(dp) + ' pontos %</small>';
    compMed = '<br><small style="color:' + (dm <= 0 ? '#2ecc71' : '#e74c3c') + '">' + (dm > 0 ? '+' : '') + Math.round(dm) + ' ms</small>';
  }

  const ultimas = historico.slice(-8).reverse().map(h => {
    const d = new Date(h.data);
    const hora = d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
    const m = (h.modo || 'livre') === 'fps' ? '1ª' : 'Livre';
    const nome = (NIVEIS[h.nivel] || NIVEIS[0]).nome;
    return '<tr><td>' + hora + '</td><td>' + m + ' · ' + esc(nome) + '</td><td>' + h.precisao + '%</td><td>' + h.medio + ' ms</td><td class="p">' + pontuacao(h) + '</td></tr>';
  }).join('');

  corpo.innerHTML =
    '<div class="rank" style="border-color:' + rank.cor + '"><small>SEU RANK (média das últimas ' + recentes.length + ')</small><div class="nome" style="color:' + rank.cor + '">' + rank.nome + '</div><small>' + Math.round(mediaRec) + ' pontos</small></div>' +
    '<div class="tend ' + classe + '">' + tend + '</div>' +
    '<div class="comp"><div><small>PRECISÃO MÉDIA</small><b>' + Math.round(precRec) + '%</b>' + compPrec + '</div><div><small>REAÇÃO MÉDIA</small><b>' + Math.round(medRec) + ' ms</b>' + compMed + '</div></div>' +
    '<div class="sec-titulo">PONTUAÇÃO POR PARTIDA</div>' + desenharGrafico(pontos.slice(-20)) +
    '<div class="sec-titulo">ÚLTIMAS PARTIDAS</div>' +
    '<table class="hist"><tr><td><small>QUANDO</small></td><td><small>MODO</small></td><td><small>PREC.</small></td><td><small>REAÇÃO</small></td><td><small>PTS</small></td></tr>' + ultimas + '</table>' +
    '<div class="sec-titulo">TOTAL</div><div style="color:#8b98a8;font-size:13px">' + historico.length + ' partidas jogadas</div>' + rankHtml;
}

/* =====================================================
   RANKING POR MODO E POR NÍVEL
   ===================================================== */
let rankingCats = {};
let filtroModo = 'livre';
let filtroNivelId = 'n1';

function htmlRanking(limite, m, nId) {
  if (!window.Nuvem || !Nuvem.usuario) return '';
  const meu = Nuvem.usuario.uid;
  const lista = (rankingCats[m + '_' + nId] || []).slice(0, limite);
  if (!lista.length) return '<div class="vazio">Ninguém jogou esta categoria ainda. Seja o primeiro!</div>';
  return '<table class="rk">' + lista.map((r, i) =>
    '<tr class="' + (r.uid === meu ? 'eu ' : '') + (i < 3 ? 'top' + (i + 1) : '') + '"><td class="pos">' + (i + 1) + '</td><td>' + esc(r.nome) + '<small>' + r.precisao + '% · ' + r.medio + ' ms</small></td><td class="pts">' + r.pontos + '</td></tr>'
  ).join('') + '</table>';
}

function montarFiltrosRanking() {
  const g = $('filtroModo'); g.innerHTML = '';
  [['livre', 'Mira Livre'], ['fps', 'Primeira Pessoa']].forEach(function (m) {
    const b = document.createElement('button');
    b.className = 'filtro-btn' + (filtroModo === m[0] ? ' sel' : '');
    b.textContent = m[1];
    b.onclick = function () { filtroModo = m[0]; montarFiltrosRanking(); desenharRankingEsq(); };
    g.appendChild(b);
  });
  const s = $('filtroNivel'); s.innerHTML = '';
  NIVEIS.slice(0, NIVEIS_PRONTOS).forEach(function (n) {
    const o = document.createElement('option');
    o.value = n.id; o.textContent = n.nome;
    if (n.id === filtroNivelId) o.selected = true;
    s.appendChild(o);
  });
  s.onchange = function () { filtroNivelId = s.value; desenharRankingEsq(); };
}

function desenharRankingEsq() {
  const nomeNivel = (NIVEIS.find(n => n.id === filtroNivelId) || NIVEIS[0]).nome;
  $('rankEsqCorpo').innerHTML =
    '<div style="color:#8b98a8;font-size:12px;margin-bottom:10px">' + NOMES_MODO[filtroModo] + ' · ' + esc(nomeNivel) + '. Vale o melhor resultado de cada jogador neste nível.</div>' + htmlRanking(50, filtroModo, filtroNivelId);
}

async function carregarRanking() {
  if (!window.Nuvem || !Nuvem.usuario) return;
  try {
    const todos = await Nuvem.rankingPorNivel();
    rankingCats = {};
    todos.forEach(function (r) { (rankingCats[r.categoria] = rankingCats[r.categoria] || []).push(r); });
    Object.keys(rankingCats).forEach(function (k) { rankingCats[k].sort(function (a, b) { return b.pontos - a.pontos; }); });
  } catch (e) { rankingCats = {}; }
  montarFiltrosRanking(); desenharRankingEsq(); desenharPainel();
}

$('btnRankEsq').onclick = function () {
  filtroModo = modo;
  filtroNivelId = NIVEIS[Math.min(nivel, NIVEIS_PRONTOS - 1)].id;
  $('rankEsq').classList.toggle('aberto');
  carregarRanking();
};
$('fecharRankEsq').onclick = function () { $('rankEsq').classList.remove('aberto'); };

/* =====================================================
   CONFIGURAÇÕES
   ===================================================== */
function montarModelos() {
  const c = $('modelos'); c.innerHTML = '';
  MODELOS.forEach(m => {
    const d = document.createElement('div');
    d.className = 'modelo' + (m.id === cfg.modelo ? ' sel' : '');
    const cv = document.createElement('canvas');
    desenharMira(cv, Object.assign({}, cfg, { modelo: m.id }), 60);
    d.appendChild(cv);
    d.appendChild(document.createTextNode(m.nome));
    d.onclick = () => { cfg.modelo = m.id; salvarCfg(); refletirCfg(); agendarNuvem(); };
    c.appendChild(d);
  });
}

// miniaturas dos cenários: desenhos pequenos feitos na hora
function miniaturaCenario(canvas, tipo) {
  canvas.width = 160; canvas.height = 90;
  const g = canvas.getContext('2d');
  function faixa(y0, y1, c0, c1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, y0, 160, y1 - y0); }
  if (tipo === 'espaco') {
    faixa(0, 90, '#04060d', '#0c1020');
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + pseudo(i) * 0.6) + ')'; g.fillRect(pseudo(i) * 160, pseudo(i + 50) * 60, 1.5, 1.5); }
    const gp = g.createRadialGradient(110, 28, 4, 110, 28, 20); gp.addColorStop(0, '#e8a96b'); gp.addColorStop(1, '#4a2a18');
    g.fillStyle = gp; g.beginPath(); g.arc(110, 28, 20, 0, 7); g.fill();
    faixa(60, 90, '#1a1f2b', '#090b11');
  } else if (tipo === 'estadio') {
    faixa(0, 60, '#05070d', '#1a2438');
    g.fillStyle = '#252b38'; g.fillRect(0, 18, 160, 42);
    for (let i = 0; i < 90; i++) { g.fillStyle = 'hsl(' + Math.floor(pseudo(i) * 360) + ',55%,45%)'; g.fillRect(pseudo(i + 1) * 160, 22 + pseudo(i + 2) * 34, 2, 2); }
    faixa(60, 90, '#2d6a35', '#16381c');
  } else if (tipo === 'deserto') {
    faixa(0, 55, '#2a7bc4', '#f3c58a');
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(120, 22, 11, 0, 7); g.fill();
    g.fillStyle = '#c98d4e'; g.beginPath(); g.moveTo(0, 55); g.quadraticCurveTo(50, 30, 100, 55); g.fill();
    g.fillStyle = '#a9703a'; g.beginPath(); g.moveTo(60, 55); g.quadraticCurveTo(120, 36, 160, 55); g.fill();
    faixa(55, 90, '#d9a45f', '#8c5d2c');
  } else {
    faixa(0, 55, '#3f8fd8', '#bfe3f7');
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(40, 18, 9, 0, 7); g.arc(52, 20, 7, 0, 7); g.fill();
    g.fillStyle = '#5a9a4a'; g.beginPath(); g.moveTo(0, 55); g.quadraticCurveTo(60, 28, 120, 55); g.fill();
    faixa(55, 90, '#4f9a3c', '#245c1f');
  }
}

function montarCenarios() {
  const c = $('cenarios'); c.innerHTML = '';
  CENARIOS.forEach(function (ce) {
    const d = document.createElement('div');
    d.className = 'cenario-card' + (ce.id === cfg.cenario ? ' sel' : '');
    const cv = document.createElement('canvas');
    miniaturaCenario(cv, ce.id);
    d.appendChild(cv);
    d.appendChild(document.createTextNode(ce.nome));
    d.onclick = function () { cfg.cenario = ce.id; salvarCfg(); montarCenarios(); agendarNuvem(); };
    c.appendChild(d);
  });
}

function refletirCfg() {
  $('cCor').value = cfg.cor;
  $('cTam').value = cfg.tam;  $('vTam').textContent = cfg.tam;
  $('cEsp').value = cfg.esp;  $('vEsp').textContent = cfg.esp;
  $('cGap').value = cfg.gap;  $('vGap').textContent = cfg.gap;
  $('cOpa').value = cfg.opa;  $('vOpa').textContent = cfg.opa + '%';
  $('cContorno').checked = cfg.contorno;
  $('cSom').checked = cfg.som;
  $('cVol').value = cfg.vol;  $('vVol').textContent = cfg.vol + '%';
  $('cArma').checked = cfg.arma;
  $('cSens').value = cfg.sens; $('vSens').textContent = cfg.sens;
  montarModelos(); montarCenarios(); atualizarPrevia(); atualizarMira();
}

let timerCfg = null;
function agendarNuvem() { clearTimeout(timerCfg); timerCfg = setTimeout(function () { salvarNaNuvem(null); }, 1500); }

function ligar(id, chave, tipo) {
  $(id).oninput = () => {
    const el = $(id);
    cfg[chave] = tipo === 'bool' ? el.checked : tipo === 'num' ? Number(el.value) : el.value;
    salvarCfg(); refletirCfg(); agendarNuvem();
  };
}
ligar('cCor', 'cor'); ligar('cTam', 'tam', 'num'); ligar('cEsp', 'esp', 'num');
ligar('cGap', 'gap', 'num'); ligar('cOpa', 'opa', 'num'); ligar('cContorno', 'contorno', 'bool');
ligar('cSom', 'som', 'bool'); ligar('cVol', 'vol', 'num'); ligar('cArma', 'arma', 'bool');
ligar('cSens', 'sens', 'num');

// ajustes de alvo na tela de níveis
$('aEscala').oninput = function () { cfg.escala = Number($('aEscala').value); salvarCfg(); montarNiveis(); agendarNuvem(); };
$('pTam').oninput    = function () { cfg.pers.tam = Number($('pTam').value); salvarCfg(); montarNiveis(); agendarNuvem(); };
$('pTempo').oninput  = function () { cfg.pers.tempo = Number($('pTempo').value); salvarCfg(); montarNiveis(); agendarNuvem(); };
$('pMov').onchange   = function () { cfg.pers.mov = $('pMov').value; salvarCfg(); montarNiveis(); agendarNuvem(); };
$('pVel').oninput    = function () { cfg.pers.vel = Number($('pVel').value); salvarCfg(); montarNiveis(); agendarNuvem(); };

document.querySelectorAll('.aba').forEach(a => {
  a.onclick = () => {
    document.querySelectorAll('.aba').forEach(x => x.classList.remove('sel'));
    document.querySelectorAll('.conteudo').forEach(x => x.classList.remove('ativa'));
    a.classList.add('sel');
    $(a.dataset.aba).classList.add('ativa');
  };
});

function abrirConfig(origem) { veioDe = origem; refletirCfg(); $('msgLimpar').textContent = ''; mostrar('telaConfig'); }

/* ---------- Upload da imagem de fundo ---------- */
$('btnFundoUp').onclick = function () { $('inputFundo').click(); };

$('inputFundo').onchange = function () {
  const arq = this.files && this.files[0];
  if (!arq) return;
  if (!arq.type.startsWith('image/')) { $('msgFundo').textContent = 'Escolha um arquivo de imagem.'; return; }
  const leitor = new FileReader();
  leitor.onload = function () {
    const im = new Image();
    im.onload = function () {
      const max = 1600, r = Math.min(1, max / Math.max(im.width, im.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      const dados = cv.toDataURL('image/jpeg', 0.82);
      try {
        localStorage.setItem('cs9-fundo-img', dados);
        const pronta = new Image();
        pronta.onload = function () { imagemFundo = pronta; $('msgFundo').textContent = 'Imagem aplicada. Ela fica salva neste navegador.'; };
        pronta.src = dados;
      } catch (e) { $('msgFundo').textContent = 'A imagem é grande demais para guardar. Tente uma menor.'; }
    };
    im.src = leitor.result;
  };
  leitor.readAsDataURL(arq);
  this.value = '';
};

$('btnFundoLimpar').onclick = function () {
  try { localStorage.removeItem('cs9-fundo-img'); } catch (e) {}
  imagemFundo = null;
  $('msgFundo').textContent = 'Imagem removida. Voltou para o cenário escolhido.';
};

/* ---------- Botões do jogo ---------- */
$('btnJogarGrande').onclick = () => mostrar('telaModo');
$('btnVoltarModo').onclick = irParaInicio;
$('modoLivre').onclick = () => { modo = 'livre'; nivel = 0; montarNiveis(); mostrar('telaNiveis'); };
$('modoPrimeira').onclick = () => { modo = 'fps'; nivel = 0; montarNiveis(); mostrar('telaNiveis'); };
$('btnVoltarNiveis').onclick = irParaModo;

$('btnComecar').onclick = iniciar;
$('btnPronto').onclick = comecarFps;
$('telaPronto').onclick = e => { if (e.target.id === 'telaPronto') comecarFps(); };

$('btnConfigMenu').onclick = () => abrirConfig('telaNiveis');
$('btnConfigPausa').onclick = () => abrirConfig('telaPausa');
$('btnVoltarConfig').onclick = () => mostrar(veioDe);
$('btnPadrao').onclick = () => { cfg = Object.assign({}, PADRAO); cfg.pers = Object.assign({}, PADRAO.pers); salvarCfg(); refletirCfg(); montarNiveis(); agendarNuvem(); };
$('btnTestar').onclick = () => tocarTiro(true);
$('btnLimpar').onclick = () => {
  historico = []; liberado = { livre:0, fps:0 }; nivel = 0;
  $('msgLimpar').textContent = 'Histórico e recordes apagados.';
  desenharPainel(); montarNiveis(); salvarNaNuvem(null);
};

$('btnContinuar').onclick = continuar;
$('btnReiniciar').onclick = () => { sairDaPartida(); iniciar(); };
$('btnMenu1').onclick = irParaNiveis;
$('btnPausa').onclick = pausar;

$('btnDenovo').onclick = iniciar;
$('btnMenu2').onclick = irParaNiveis;
$('btnProximo').onclick = () => { nivel = Math.min(nivel + 1, liberado[modo], NIVEIS_PRONTOS - 1); iniciar(); };

$('btnPainel').onclick = () => { desenharPainel(); $('painel').classList.contains('aberto') ? fecharPainel() : abrirPainel(); };
$('fecharPainel').onclick = fecharPainel;

addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('telaConfig').classList.contains('ativa')) { mostrar(veioDe); return; }
  if ($('telaArmas').classList.contains('ativa')) { mostrar('telaNiveis'); return; }
  if (rodando && !pausado && modo === 'livre') pausar();
  else if (rodando && pausado) continuar();
});

/* =====================================================
   CONTA E NUVEM
   ===================================================== */
let modoCadastro = false;

function mostrarLogin() {
  mostrar('telaLogin');
  $('barraUsuario').classList.remove('ativa');
  $('btnRankEsq').style.display = 'none';
  $('btnPainel').style.display = 'none';
}

function ajustarFormLogin() {
  $('lNome').style.display = modoCadastro ? 'block' : 'none';
  $('lCodigo').style.display = modoCadastro ? 'block' : 'none';
  $('lEnviar').textContent = modoCadastro ? 'CRIAR CONTA' : 'ENTRAR';
  $('lTrocar').textContent = modoCadastro ? 'Já tenho conta' : 'Ainda não tenho conta';
  $('loginSub').textContent = modoCadastro ? 'Crie sua conta com o código de convite' : 'Entre na sua conta para salvar seu progresso';
  $('lErro').textContent = '';
}

$('lTrocar').onclick = e => { e.preventDefault(); modoCadastro = !modoCadastro; ajustarFormLogin(); };

$('lEnviar').onclick = async () => {
  $('lErro').style.color = '#e74c3c';
  $('lErro').textContent = '';
  $('lEnviar').disabled = true;
  try {
    if (modoCadastro) await Nuvem.cadastrar($('lNome').value, $('lEmail').value, $('lSenha').value, $('lCodigo').value.trim());
    else await Nuvem.entrar($('lEmail').value, $('lSenha').value);
  } catch (e) { $('lErro').textContent = e.message; }
  $('lEnviar').disabled = false;
};

$('lEsqueci').onclick = async e => {
  e.preventDefault();
  const em = $('lEmail').value.trim();
  if (!em) { $('lErro').textContent = 'Digite seu e-mail acima primeiro.'; return; }
  try {
    await Nuvem.recuperarSenha(em);
    $('lErro').style.color = '#2ecc71';
    $('lErro').textContent = 'Enviamos um e-mail para redefinir a senha.';
  } catch (err) { $('lErro').style.color = '#e74c3c'; $('lErro').textContent = err.message; }
};

$('btnSair').onclick = async () => { sairDaPartida(); await Nuvem.sair(); };

function empacotarProgresso() {
  return { historico: historico.slice(-400), liberado: liberado, config: cfg, arma: (typeof armaId !== 'undefined' ? armaId : 'ak') };
}

function resumoParaRanking() {
  const recentes = historico.slice(-10);
  const pontos = recentes.length ? Math.round(recentes.reduce((s, h) => s + pontuacao(h), 0) / recentes.length) : 0;
  const melhor = historico.length ? Math.max(...historico.map(pontuacao)) : 0;
  return { pontos: pontos, partidas: historico.length, melhor: melhor };
}

// resultado: { modo, nivelId, precisao, medio } quando acabou de terminar uma partida de nível pronto
function salvarNaNuvem(resultado) {
  if (!window.Nuvem || !Nuvem.usuario) return;
  Nuvem.salvarProgresso(empacotarProgresso(), resumoParaRanking());
  if (resultado) {
    const h = { nivel: NIVEIS.findIndex(n => n.id === resultado.nivelId), precisao: resultado.precisao, medio: resultado.medio };
    Nuvem.salvarMelhorNivel(resultado.modo, resultado.nivelId, { precisao: resultado.precisao, medio: resultado.medio, pontos: pontuacao(h) });
  }
}

async function aoMudarLogin(user) {
  if (!user) {
    historico = []; liberado = { livre:0, fps:0 }; rankingCats = {};
    mostrarLogin(); ajustarFormLogin();
    return;
  }
  $('lSenha').value = '';
  $('usuarioNome').textContent = user.displayName || user.email;
  $('linkAdmin').style.display = Nuvem.ehAdmin ? 'inline' : 'none';
  $('barraUsuario').classList.add('ativa');

  try {
    const p = await Nuvem.carregarProgresso();
    if (p) {
      historico = Array.isArray(p.historico) ? p.historico : [];
      liberado = Object.assign({ livre:0, fps:0 }, p.liberado || {});
      if (p.config) { cfg = Object.assign({}, PADRAO, p.config); cfg.pers = Object.assign({}, PADRAO.pers, p.config.pers || {}); salvarCfg(); }
      if (p.arma && typeof trocarArmaPorId === 'function') trocarArmaPorId(p.arma);
    } else { historico = []; liberado = { livre:0, fps:0 }; }
  } catch (e) { console.warn('Não consegui carregar o progresso', e); }

  refletirCfg(); montarNiveis();
  mostrar('telaInicio');
  $('btnPainel').style.display = 'block';
  $('btnRankEsq').style.display = 'block';
  if (typeof aoEntrarNoLobby === 'function') aoEntrarNoLobby();
  await carregarRanking();
}

function ligarNuvem() {
  Nuvem.aoMudarLogin = aoMudarLogin;
  aoMudarLogin(Nuvem.usuario);
}
if (window.Nuvem) ligarNuvem(); else addEventListener('nuvem-pronta', ligarNuvem);

refletirCfg();
montarNiveis();
mostrarLogin(); ajustarFormLogin();