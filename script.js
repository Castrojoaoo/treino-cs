const NIVEIS = [
  { nome:'Fácil',   tam:90, tempo:2500, info:'Alvo grande e bastante tempo. Ideal para começar.' },
  { nome:'Médio',   tam:65, tempo:1700, info:'Alvo menor e menos tempo. Pegando o ritmo.' },
  { nome:'Difícil', tam:46, tempo:1100, info:'Alvo pequeno e rápido. Exige mira firme.' },
  { nome:'Pro',     tam:32, tempo:750,  info:'Alvo minúsculo e muito rápido. Para quem quer treinar de verdade.' }
];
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

const PADRAO = { modelo:'classica', cor:'#39ff6a', tam:8, esp:2, gap:4, opa:100, contorno:true, som:true, vol:60, arma:true, sens:8 };

const $ = id => document.getElementById(id);
const jogo = $('jogo'), arma = $('arma'), mira = $('mira');

/* ---------- Dados no navegador (cache local) ---------- */
function ler(chave, padrao) {
  try { const v = JSON.parse(localStorage.getItem(chave)); return v === null ? padrao : v; }
  catch (e) { return padrao; }
}
function gravar(chave, valor) { localStorage.setItem(chave, JSON.stringify(valor)); }

let cfg = Object.assign({}, PADRAO, ler('cs7-config', {}));
let historico = [];
let liberado = { livre:0, fps:0 };

function salvarCfg() { gravar('cs7-config', cfg); }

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
    const bloq = i > lib;
    const d = document.createElement('div');
    d.className = 'nivel' + (i === nivel ? ' sel' : '') + (bloq ? ' bloq' : '');
    d.innerHTML = (bloq ? '<span class="cad">🔒</span>' : '') + '<b>' + n.nome + '</b><small>' + n.tam + ' px · ' + (n.tempo / 1000) + ' s</small>';
    d.onclick = () => {
      if (bloq) { $('desc').textContent = 'Bloqueado. Acerte ' + META + '% ou mais no nível ' + NIVEIS[i - 1].nome + ' para liberar.'; return; }
      nivel = i; montarNiveis();
    };
    c.appendChild(d);
  });
  if (nivel > lib) nivel = lib;
  $('desc').textContent = NIVEIS[nivel].info;
  const r = melhorDoNivel(nivel);
  $('recorde').textContent = r ? 'Seu melhor neste nível: ' + r.precisao + '% de precisão · ' + r.medio + ' ms' : 'Sem recorde neste nível ainda.';
}

function ligarCS(sim) {
  const fps = modo === 'fps';
  mira.style.display = sim ? 'block' : 'none';
  if (sim && fps) { mira.style.left = '50%'; mira.style.top = '50%'; }
  arma.style.display = (sim && cfg.arma) ? 'block' : 'none';
  $('hud').classList.toggle('ativa', sim);
  $('bussola').classList.toggle('ativa', sim && fps);
  $('dica').classList.toggle('ativa', sim);
  $('dica').textContent = fps ? 'Mova o mouse para girar a visão e clique para atirar. Esc pausa.' : 'Clique nos alvos antes que sumam. Esc pausa o jogo.';
  $('btnPainel').style.display = sim ? 'none' : 'block';
  document.body.style.cursor = sim ? 'none' : 'default';
  jogo.classList.toggle('fps', fps);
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

function apontarArma() {}

/* ---------- Fluxo da partida ---------- */
function prepararPartida() {
  criados = 0; acertos = 0; erros = 0; tempos = [];
  rodando = true; pausado = false;
  atualizarMira();
  atualizar();
}

function iniciar() {
  if (modo === 'fps') { mostrar('telaPronto'); return; }
  prepararPartida();
  mostrar(null); ligarCS(true);
  setTimeout(proximo, 400);
}

function comecarFps() {
  prepararPartida();
  mostrar(null); ligarCS(true);
  iniciarCena();
  prenderMouse();
  setTimeout(proximo, 600);
}

function proximo() {
  if (!rodando || pausado) return;
  if (criados >= TOTAL) { terminar(); return; }
  criados++; atualizar();
  if (modo === 'fps') novoAlvoFps(); else novoAlvoLivre();
}

function novoAlvoLivre() {
  const n = NIVEIS[nivel];
  const a = document.createElement('div');
  a.className = 'alvo';
  a.style.width = a.style.height = n.tam + 'px';
  const x = 20 + Math.random() * (innerWidth - n.tam - 40);
  const y = Math.max(90, 90 + Math.random() * (innerHeight - n.tam - 380));
  a.style.left = x + 'px'; a.style.top = y + 'px';
  a.onmousedown = e => { e.stopPropagation(); if (modo === 'livre') acertar(e.clientX, e.clientY); };
  jogo.appendChild(a);
  alvo = a; inicio = performance.now(); tRestante = n.tempo;
  tFim = performance.now() + n.tempo;
  timer = setTimeout(perder, n.tempo);
  mx = x + n.tam / 2; my = y + n.tam / 2;
}

function acertar(x, y) {
  if (pausado || !rodando) return;
  const t = Math.round(performance.now() - inicio);
  acertos++; tempos.push(t);
  texto(x - 20, y - 30, t + ' ms');
  atirar(); limparAlvo(); atualizar();
  setTimeout(proximo, 250);
}

function perder() {
  erros++; texto(innerWidth / 2 - 40, 140, 'Errou!', true);
  limparAlvo(); atualizar();
  setTimeout(proximo, 250);
}

function limparAlvo() {
  clearTimeout(timer);
  if (alvo && alvo.remove) alvo.remove();
  alvo = null;
}

jogo.onmousedown = e => {
  if (!rodando || pausado || !alvo) return;
  if (modo === 'livre') {
    atirar(); erros++; texto(e.clientX - 20, e.clientY - 30, 'Errou', true); atualizar();
  }
};
/* =====================================================
   PRIMEIRA PESSOA: câmera com yaw e pitch, alvos numa faixa de 180 graus
   ===================================================== */
const FOV_H = 90 * Math.PI / 180;
const LIMITE_YAW = Math.PI / 2;
const LIMITE_PITCH = 40 * Math.PI / 180;

let yaw = 0, pitch = 0;
let alvoFps = null;
let cenaAtiva = false, rafId = 0;
let mouseTravado = false;

const canvasCena = document.createElement('canvas');
canvasCena.id = 'cenario';
jogo.insertBefore(canvasCena, jogo.firstChild);
const ctx = canvasCena.getContext('2d');

function ajustarCanvas() { canvasCena.width = innerWidth; canvasCena.height = innerHeight; }
addEventListener('resize', ajustarCanvas);
ajustarCanvas();

function foco() { return (canvasCena.width / 2) / Math.tan(FOV_H / 2); }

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
  yaw = 0; pitch = 0; alvoFps = null;
  ajustarCanvas();
  if (!cenaAtiva) { cenaAtiva = true; rafId = requestAnimationFrame(desenharCena); }
}

function pararCena() { cenaAtiva = false; cancelAnimationFrame(rafId); }

function desenharCena() {
  if (!cenaAtiva) return;
  const W = canvasCena.width, H = canvasCena.height;
  const hz = H / 2 + Math.tan(pitch) * foco();

  const ceu = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz));
  ceu.addColorStop(0, '#0b1018'); ceu.addColorStop(1, '#223148');
  ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, Math.max(0, hz));
  const chao = ctx.createLinearGradient(0, hz, 0, H);
  chao.addColorStop(0, '#2a3341'); chao.addColorStop(1, '#10151d');
  ctx.fillStyle = chao; ctx.fillRect(0, Math.max(0, hz), W, H - Math.max(0, hz));

  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
  const f = foco();
  for (let g = -90; g <= 90; g += 10) {
    const a = g * Math.PI / 180;
    const p = paraTela(a, -0.6);
    if (!p) continue;
    ctx.beginPath(); ctx.moveTo(W / 2 + Math.tan(a - yaw) * f, hz); ctx.lineTo(p.x, H); ctx.stroke();
  }
  for (let k = 1; k <= 6; k++) {
    const yy = hz + Math.pow(k, 1.7) * (H - hz) / 20;
    if (yy > H) break;
    ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
  }

  [-LIMITE_YAW, LIMITE_YAW].forEach(a => {
    const pa = paraTela(a * 0.995, 0);
    if (!pa) return;
    const grad = ctx.createLinearGradient(pa.x, 0, pa.x + (a < 0 ? 60 : -60), 0);
    grad.addColorStop(0, 'rgba(240,163,10,.25)'); grad.addColorStop(1, 'rgba(240,163,10,0)');
    ctx.fillStyle = grad; ctx.fillRect(a < 0 ? pa.x : pa.x - 60, 0, 60, H);
  });

  if (alvoFps) {
    const p = paraTela(alvoFps.yaw, alvoFps.pitch);
    if (p) {
      const raio = Math.max(6, alvoFps.raio * p.escala);
      const surgir = Math.min(1, (performance.now() - alvoFps.nasc) / 120);
      desenharAlvo(p.x, p.y, raio * surgir);
    }
    atualizarBussola();
  }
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
  const metade = FOV_H / 2 + 0.05;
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

function novoAlvoFps() {
  const n = NIVEIS[nivel];
  const raio = (n.tam / 2) / foco();
  alvoFps = { yaw: sortearYaw(), pitch: (Math.random() * 2 - 1) * 20 * Math.PI / 180, raio: raio, nasc: performance.now() };
  alvo = alvoFps;
  inicio = performance.now(); tRestante = n.tempo * 1.4;
  tFim = performance.now() + tRestante;
  timer = setTimeout(perder, tRestante);
  atualizarBussola();
}

function tiroFps() {
  if (!rodando || pausado || !alvoFps) return;
  const p = paraTela(alvoFps.yaw, alvoFps.pitch);
  const cx = canvasCena.width / 2, cy = canvasCena.height / 2;
  let acertou = false;
  if (p) {
    const raio = Math.max(6, alvoFps.raio * p.escala);
    acertou = Math.hypot(p.x - cx, p.y - cy) <= raio;
  }
  if (acertou) {
    const t = Math.round(performance.now() - inicio);
    acertos++; tempos.push(t);
    texto(cx + 20, cy - 40, t + ' ms');
    atirar(); limparAlvo(); alvoFps = null; atualizar();
    $('setaEsq').style.display = 'none'; $('setaDir').style.display = 'none';
    setTimeout(proximo, 250);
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
    const sens = cfg.sens / 5000;
    yaw += e.movementX * sens;
    pitch -= e.movementY * sens;
    yaw = Math.max(-LIMITE_YAW, Math.min(LIMITE_YAW, yaw));
    pitch = Math.max(-LIMITE_PITCH, Math.min(LIMITE_PITCH, pitch));
  } else {
    mira.style.left = e.clientX + 'px'; mira.style.top = e.clientY + 'px';
    if (rodando && !pausado) { mx = e.clientX; my = e.clientY; }
  }
});

document.addEventListener('mousedown', () => {
  if (modo === 'fps' && rodando && !pausado && mouseTravado) tiroFps();
});

/* ---------- Pausa, menu e fim ---------- */
function pausar() {
  if (!rodando || pausado) return;
  pausado = true;
  clearTimeout(timer);
  tRestante = Math.max(100, tFim - performance.now());
  if (alvo && alvo.style) alvo.style.visibility = 'hidden';
  if (document.pointerLockElement) document.exitPointerLock();
  ligarCS(false);
  mostrar('telaPausa');
}

function continuar() {
  pausado = false;
  mostrar(null); ligarCS(true);
  if (modo === 'fps') prenderMouse();
  if (alvo && alvo.style) alvo.style.visibility = 'visible';
  if (alvo) { tFim = performance.now() + tRestante; timer = setTimeout(perder, tRestante); }
  else { proximo(); }
}

function sairDaPartida() {
  rodando = false; pausado = false;
  limparAlvo(); alvoFps = null;
  if (document.pointerLockElement) document.exitPointerLock();
  pararCena();
  ligarCS(false);
  $('barra').style.width = '0';
}

function irParaNiveis() { sairDaPartida(); montarNiveis(); mostrar('telaNiveis'); }
function irParaInicio() { sairDaPartida(); mostrar('telaInicio'); }
function irParaModo()   { sairDaPartida(); mostrar('telaModo'); }

function terminar() {
  rodando = false; limparAlvo(); alvoFps = null;
  if (document.pointerLockElement) document.exitPointerLock();
  pararCena();
  ligarCS(false);

  const precisao = Math.round(acertos / TOTAL * 100);
  const medio = tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : 0;

  historico.push({ data: Date.now(), modo: modo, nivel: nivel, arma: (typeof armaId !== 'undefined' ? armaId : 'ak'), acertos: acertos, erros: erros, precisao: precisao, medio: medio });
  if (historico.length > 300) historico = historico.slice(-300);

  const passou = precisao >= META;
  let liberouAgora = false;
  if (passou && nivel < NIVEIS.length - 1 && liberado[modo] < nivel + 1) { liberado[modo] = nivel + 1; liberouAgora = true; }

  $('fimTitulo').textContent = passou ? 'NÍVEL CONCLUÍDO' : 'TENTE DE NOVO';
  $('fimResumo').innerHTML = NOMES_MODO[modo] + '<br>Acertos: <b>' + acertos + '</b> de ' + TOTAL + ' · Erros: <b>' + erros + '</b><br>Precisão: <b>' + precisao + '%</b> · Reação média: <b>' + medio + ' ms</b>';

  let dica;
  if (passou && nivel >= NIVEIS.length - 1) dica = 'Você zerou o nível mais difícil. Agora é melhorar seus números!';
  else if (passou && liberouAgora) dica = 'Você fez ' + precisao + '%. Nível ' + NIVEIS[nivel + 1].nome + ' liberado!';
  else if (passou) dica = 'Você fez ' + precisao + '%. Pode avançar para o próximo nível.';
  else dica = 'Você fez ' + precisao + '%. Precisa de ' + META + '% para avançar. Falta pouco, continue!';
  $('fimDica').textContent = dica;

  $('btnProximo').style.display = (passou && nivel < NIVEIS.length - 1) ? 'inline-block' : 'none';
  mostrar('telaFim');
  desenharPainel();
  abrirPainel();

  // grava na nuvem e atualiza o ranking
  salvarNaNuvem();
  setTimeout(carregarRanking, 900);
}

/* ---------- Painel de evolução ---------- */
function media(lista, campo) { return lista.length ? lista.reduce((s, h) => s + h[campo], 0) / lista.length : 0; }

function pontuacao(h) {
  const vel = Math.max(0, Math.min(100, 100 - (h.medio - 250) / 12));
  const base = h.precisao * 0.7 + vel * 0.3;
  return Math.round(base * (1 + h.nivel * 0.12));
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

let rankingCache = [];

function htmlRanking(limite) {
  if (!window.Nuvem || !Nuvem.usuario) return '';
  const meu = Nuvem.usuario.uid;
  const linhas = rankingCache.filter(r => r.partidas > 0).slice(0, limite).map((r, i) =>
    '<tr class="' + (r.uid === meu ? 'eu ' : '') + (i < 3 ? 'top' + (i + 1) : '') + '"><td class="pos">' + (i + 1) + '</td><td>' + esc(r.nome) + '</td><td class="pts">' + r.pontos + '</td></tr>'
  ).join('');
  if (!linhas) return '<div class="vazio">Ninguém jogou ainda. Seja o primeiro!</div>';
  return '<table class="rk">' + linhas + '</table>';
}

function desenharPainel() {
  const corpo = $('painelCorpo');
  const rankHtml = (window.Nuvem && Nuvem.usuario) ? '<div class="sec-titulo">RANKING DOS JOGADORES</div>' + htmlRanking(5) : '';
  if (!historico.length) {
    corpo.innerHTML = '<div class="vazio">Nenhuma partida ainda.<br>Jogue uma para ver sua evolução aqui.</div>' + rankHtml;
    return;
  }
  const pontos = historico.map(pontuacao);
  const recentes = historico.slice(-5);
  const anteriores = historico.slice(-10, -5);
  const pRec = recentes.map(pontuacao);
  const mediaRec = pRec.reduce((a, b) => a + b, 0) / pRec.length;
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
    return '<tr><td>' + hora + '</td><td>' + m + ' · ' + NIVEIS[h.nivel].nome + '</td><td>' + h.precisao + '%</td><td>' + h.medio + ' ms</td><td class="p">' + pontuacao(h) + '</td></tr>';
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

/* ---------- Configurações ---------- */
function montarModelos() {
  const c = $('modelos'); c.innerHTML = '';
  MODELOS.forEach(m => {
    const d = document.createElement('div');
    d.className = 'modelo' + (m.id === cfg.modelo ? ' sel' : '');
    const cv = document.createElement('canvas');
    desenharMira(cv, Object.assign({}, cfg, { modelo: m.id }), 60);
    d.appendChild(cv);
    d.appendChild(document.createTextNode(m.nome));
    d.onclick = () => { cfg.modelo = m.id; salvarCfg(); refletirCfg(); };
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
  montarModelos(); atualizarPrevia(); atualizarMira();
}

function ligar(id, chave, tipo) {
  $(id).oninput = () => {
    const el = $(id);
    cfg[chave] = tipo === 'bool' ? el.checked : tipo === 'num' ? Number(el.value) : el.value;
    salvarCfg(); refletirCfg();
    clearTimeout(timerCfg); timerCfg = setTimeout(salvarNaNuvem, 1500);
  };
}
let timerCfg = null;
ligar('cCor', 'cor'); ligar('cTam', 'tam', 'num'); ligar('cEsp', 'esp', 'num');
ligar('cGap', 'gap', 'num'); ligar('cOpa', 'opa', 'num'); ligar('cContorno', 'contorno', 'bool');
ligar('cSom', 'som', 'bool'); ligar('cVol', 'vol', 'num'); ligar('cArma', 'arma', 'bool');
ligar('cSens', 'sens', 'num');

document.querySelectorAll('.aba').forEach(a => {
  a.onclick = () => {
    document.querySelectorAll('.aba').forEach(x => x.classList.remove('sel'));
    document.querySelectorAll('.conteudo').forEach(x => x.classList.remove('ativa'));
    a.classList.add('sel');
    $(a.dataset.aba).classList.add('ativa');
  };
});

function abrirConfig(origem) { veioDe = origem; refletirCfg(); $('msgLimpar').textContent = ''; mostrar('telaConfig'); }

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
$('btnPadrao').onclick = () => { cfg = Object.assign({}, PADRAO); salvarCfg(); refletirCfg(); salvarNaNuvem(); };
$('btnTestar').onclick = () => tocarTiro(true);
$('btnLimpar').onclick = () => {
  historico = []; liberado = { livre:0, fps:0 }; nivel = 0;
  $('msgLimpar').textContent = 'Histórico e recordes apagados.';
  desenharPainel(); montarNiveis(); salvarNaNuvem();
};

$('btnContinuar').onclick = continuar;
$('btnReiniciar').onclick = () => { limparAlvo(); alvoFps = null; if (document.pointerLockElement) document.exitPointerLock(); iniciar(); };
$('btnMenu1').onclick = irParaNiveis;
$('btnPausa').onclick = pausar;

$('btnDenovo').onclick = iniciar;
$('btnMenu2').onclick = irParaNiveis;
$('btnProximo').onclick = () => { nivel = Math.min(nivel + 1, liberado[modo]); iniciar(); };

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
   CONTA, NUVEM E RANKING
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
  return { historico: historico.slice(-300), liberado: liberado, config: cfg, arma: (typeof armaId !== 'undefined' ? armaId : 'ak') };
}

function resumoParaRanking() {
  const recentes = historico.slice(-10);
  const pontos = recentes.length ? Math.round(recentes.reduce((s, h) => s + pontuacao(h), 0) / recentes.length) : 0;
  const melhor = historico.length ? Math.max(...historico.map(pontuacao)) : 0;
  return { pontos: pontos, partidas: historico.length, melhor: melhor };
}

function salvarNaNuvem() {
  if (window.Nuvem && Nuvem.usuario) Nuvem.salvarProgresso(empacotarProgresso(), resumoParaRanking());
}

async function carregarRanking() {
  if (!window.Nuvem || !Nuvem.usuario) return;
  try { rankingCache = await Nuvem.ranking(); } catch (e) { rankingCache = []; }
  $('rankEsqCorpo').innerHTML =
    '<div style="color:#8b98a8;font-size:12px;margin-bottom:10px">Média de pontos das últimas 10 partidas de cada jogador.</div>' + htmlRanking(50);
  desenharPainel();
}

$('btnRankEsq').onclick = () => { $('rankEsq').classList.toggle('aberto'); carregarRanking(); };
$('fecharRankEsq').onclick = () => $('rankEsq').classList.remove('aberto');

async function aoMudarLogin(user) {
  if (!user) {
    historico = []; liberado = { livre:0, fps:0 }; rankingCache = [];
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
      if (p.config) { cfg = Object.assign({}, PADRAO, p.config); salvarCfg(); }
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