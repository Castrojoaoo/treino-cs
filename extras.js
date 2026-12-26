/* =====================================================
   EXTRAS: boneco com cabeça, reflexo, recuo, marcador e plim,
   sequência, mapa de erros, desafio do dia e conquistas.
   Vem depois do som.js. Para desligar tudo, apague a linha
   <script src="extras.js"></script> do index.html.
   ===================================================== */
(function () {
  /* ---------- Opções escolhidas ---------- */
  const PADRAO_OP = { boneco:false, reflexo:false, recuo:true, aviso:true, cobertura:false, colete:true };
  let op = Object.assign({}, PADRAO_OP);
  try { Object.assign(op, JSON.parse(localStorage.getItem('cs-extras') || '{}')); } catch (e) {}
  const salvarOp = () => { try { localStorage.setItem('cs-extras', JSON.stringify(op)); } catch (e) {} };

  let desafio = null;          // guarda as escolhas normais enquanto o desafio do dia está ativo
  let tiros = [];              // onde cada tiro caiu em relação ao alvo
  let seq = 0, melhorSeq = 0, cabecas = 0, ultimaCabeca = false, fechando = false, antesLiberado = null;

  const variacao = () => !desafio && (op.boneco || op.reflexo || op.cobertura);
  const usaCobertura = () => !desafio && op.cobertura;
  const usaBoneco = () => !desafio && op.boneco;
  const usaReflexo = () => !desafio && op.reflexo;
  const usaRecuo = () => !desafio && op.recuo;

  /* ---------- Visual, no mesmo estilo do jogo ---------- */
  const css = document.createElement('style');
  css.textContent = `
    #telaNiveis, #telaModo, #telaFim { justify-content:safe center; }
    .extra-caixa { width:min(620px,94vw); background:#121923; border:1px solid #2a3547; border-radius:12px; padding:10px 14px; margin-bottom:12px; text-align:left; }
    .extra-caixa h4 { margin:0 0 6px; color:#f0a30a; letter-spacing:2px; font-size:13px; }
    .extra-linha { display:flex; align-items:center; gap:10px; margin:6px 0; flex-wrap:wrap; }
    .extra-linha b { width:120px; font-size:14px; }
    .extra-linha small { flex:1; min-width:160px; color:#8b98a8; font-size:12px; }
    .extra-op { background:#161d27; border:2px solid #2a3547; color:#e6edf3; border-radius:8px; padding:6px 12px; cursor:pointer; font-weight:700; font-size:13px; min-width:104px; }
    .extra-op.sel { border-color:#f0a30a; background:#2a2210; color:#f0a30a; }
    .menu-extra { display:flex; gap:14px; flex-wrap:wrap; justify-content:center; margin-bottom:18px; }
    .boneco-alvo { position:absolute; cursor:none; filter:drop-shadow(0 0 10px rgba(231,76,60,.7)); animation:surge .12s ease-out; }
    .boneco-alvo svg { display:block; width:100%; height:100%; pointer-events:none; }
    .espiar-e { animation:espiarE .12s ease-out; } .espiar-d { animation:espiarD .12s ease-out; }
    @keyframes espiarE { from { transform:translateX(-70px); opacity:0; } }
    @keyframes espiarD { from { transform:translateX(70px); opacity:0; } }
    .marcador { position:fixed; z-index:61; pointer-events:none; width:30px; height:30px; margin:-15px 0 0 -15px; animation:some .22s forwards; }
    .marcador:before, .marcador:after { content:''; position:absolute; left:14px; top:0; width:2px; height:30px; background:linear-gradient(#fff 0 9px, transparent 9px 21px, #fff 21px); }
    .marcador:before { transform:rotate(45deg); } .marcador:after { transform:rotate(-45deg); }
    .marcador.cabeca { filter:drop-shadow(0 0 4px #f00) sepia(1) saturate(8) hue-rotate(-30deg); }
    @keyframes some { to { opacity:0; transform:scale(1.3); } }
    .seq-aviso { position:fixed; top:112px; left:0; right:0; text-align:center; z-index:12; pointer-events:none; color:#f0a30a; font-weight:900; font-size:26px; letter-spacing:3px; text-shadow:0 0 10px #000; animation:sobe 1s forwards; }
    #mapaErros { margin:4px auto 10px; text-align:center; color:#8b98a8; font-size:13px; }
    #mapaErros canvas { display:block; margin:0 auto 6px; background:#161d27; border:1px solid #2a3547; border-radius:12px; }
    .lista-conq { display:grid; grid-template-columns:repeat(2,minmax(200px,1fr)); gap:10px; width:min(620px,94vw); margin-bottom:14px; }
    .conq { background:#161d27; border:2px solid #2a3547; border-radius:10px; padding:10px; text-align:left; opacity:.45; }
    .conq.ok { opacity:1; border-color:#f0a30a; background:#2a2210; }
    .conq small { display:block; color:#8b98a8; }
    #diaRanking { width:min(420px,94vw); margin-bottom:14px; }
    .vida { position:absolute; left:-10%; width:120%; top:-14px; height:9px; background:#111; border:1px solid #000; border-radius:3px; }
    .vida i { display:block; height:100%; width:100%; background:#2ecc71; border-radius:2px; }
    .obstaculo { position:absolute; z-index:5; border:3px solid #1c1f24; box-shadow:0 14px 24px rgba(0,0,0,.5); }
    .obstaculo.parede { background:repeating-linear-gradient(0deg, transparent 0 46px, rgba(0,0,0,.25) 46px 49px), linear-gradient(90deg,#b7a98c,#8d8068); }
    .obstaculo.caixote { background:linear-gradient(45deg, transparent 47%, #5a3716 47% 53%, transparent 53%), linear-gradient(-45deg, transparent 47%, #5a3716 47% 53%, transparent 53%), #9a6a32; border:10px solid #6b431c; }
  `;
  document.head.appendChild(css);

  function criar(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  /* ---------- Menu: caixa "Treino extra" na tela de níveis ---------- */
  const LINHAS = [
    { chave:'boneco',  nome:'Alvo',            a:'● Bolinha', b:'☺ Boneco',   dica:'Boneco: 100 de vida, dano de cada arma como no CS2. Não entra no ranking.' },
    { chave:'colete',  nome:'Colete e capacete', a:'Sem',     b:'Com',        dica:'Só vale para o boneco. Com colete, o dano é menor.' },
    { chave:'cobertura', nome:'Obstáculos',    a:'Sem',       b:'Com',        dica:'Alvos saem de trás de paredes e caixas e se escondem de novo. Não entra no ranking.' },
    { chave:'reflexo', nome:'Ritmo',           a:'Normal',    b:'⚡ Reflexo',  dica:'Reflexo: o alvo surge do lado e some em menos de 1 segundo. Não entra no ranking.' },
    { chave:'recuo',   nome:'Recuo da arma',   a:'Desligado', b:'Ligado',     dica:'A mira sobe a cada tiro. Puxe o mouse para baixo para compensar.' },
    { chave:'aviso',   nome:'Aviso de acerto', a:'Desligado', b:'Ligado',     dica:'Marcador na mira, "plim" e aviso de sequência.' }
  ];
  const caixa = criar('<div class="extra-caixa"><h4>TREINO EXTRA</h4><div id="extraLinhas"></div></div>');
  $('btnComecar').parentNode.before(caixa);

  function montarOpcoes() {
    const c = $('extraLinhas'); c.innerHTML = '';
    LINHAS.forEach(function (l) {
      const linha = criar('<div class="extra-linha"><b>' + l.nome + '</b></div>');
      [[false, l.a], [true, l.b]].forEach(function (o) {
        const bt = document.createElement('button');
        bt.className = 'extra-op' + (op[l.chave] === o[0] ? ' sel' : '');
        bt.textContent = o[1];
        bt.onclick = function () { op[l.chave] = o[0]; salvarOp(); montarOpcoes(); };
        linha.appendChild(bt);
      });
      linha.appendChild(criar('<small>' + l.dica + '</small>'));
      c.appendChild(linha);
    });
  }
  montarOpcoes();

  /* ---------- Menu: desafio do dia e conquistas ---------- */
  const menu = criar('<div class="menu-extra"><button class="btn sec" id="btnDia">📅 DESAFIO DO DIA</button><button class="btn sec" id="btnConq">🏅 CONQUISTAS</button></div>');
  $('btnVoltarModo').before(menu);
  document.body.appendChild(criar('<div class="tela" id="telaDia"><h1 class="titulo pequeno">DESAFIO <span>DO DIA</span></h1><p class="sub">Mira Livre, nível Médio, sem extras. Hoje todos pegam a mesma sequência de alvos.<br>Vale o seu melhor resultado do dia.</p><div id="diaRanking"></div><div><button class="btn" id="btnJogarDia">JOGAR DESAFIO</button><button class="btn sec" id="btnVoltarDia">← Voltar</button></div></div>'));
  document.body.appendChild(criar('<div class="tela" id="telaConquistas" style="justify-content:safe center"><h1 class="titulo pequeno">SUAS <span>CONQUISTAS</span></h1><p class="sub" id="conqTotal"></p><div class="lista-conq" id="listaConq"></div><button class="btn sec" id="btnVoltarConq">← Voltar</button></div>'));

  function hoje() {
    const d = new Date();
    return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function rankingDoDia() {
    $('diaRanking').innerHTML = '<div class="sec-titulo">RANKING DE HOJE</div>' + (htmlRanking(15, 'livre', 'dia-' + hoje()) || '<div class="vazio">Entre na sua conta para ver o ranking.</div>');
  }
  $('btnDia').onclick = async function () { mostrar('telaDia'); rankingDoDia(); await carregarRanking(); rankingDoDia(); };
  $('btnVoltarDia').onclick = function () { mostrar('telaModo'); };
  $('btnJogarDia').onclick = function () {
    desafio = { dia: hoje(), modo: modo, nivel: nivel, escala: cfg.escala };
    modo = 'livre'; nivel = 2; cfg.escala = 100;
    iniciar();
  };

  const CONQUISTAS = [
    ['Primeiro passo',   'Termine sua primeira partida',           h => h.length >= 1],
    ['Sem errar',        'Acerte os 30 alvos sem nenhum erro',     h => h.some(p => p.acertos === 30 && p.erros === 0)],
    ['Em chamas',        '10 acertos seguidos',                    h => h.some(p => p.seq >= 10)],
    ['Imparável',        '20 acertos seguidos',                    h => h.some(p => p.seq >= 20)],
    ['Na cabeça',        '15 tiros na cabeça em uma partida',      h => h.some(p => p.cabecas >= 15)],
    ['Reflexo de gato',  'Passe no ritmo Reflexo (70% ou mais)',   h => h.some(p => p.reflexo && p.precisao >= 70)],
    ['Controle total',   'Passe com o recuo ligado usando AK-47',  h => h.some(p => p.recuo && p.arma === 'ak' && p.precisao >= 70)],
    ['Desafiante',       'Jogue o desafio do dia',                 h => h.some(p => p.dia)],
    ['Dedicado',         'Jogue 25 partidas',                      h => h.length >= 25],
    ['Nível Pro',        'Passe no nível Pro',                     h => h.some(p => p.nivelId === 'n7' && p.precisao >= 70)]
  ];
  $('btnConq').onclick = function () {
    let n = 0;
    $('listaConq').innerHTML = CONQUISTAS.map(function (c) {
      const ok = c[2](historico); if (ok) n++;
      return '<div class="conq' + (ok ? ' ok' : '') + '"><b>' + (ok ? '🏅 ' : '🔒 ') + c[0] + '</b><small>' + c[1] + '</small></div>';
    }).join('');
    $('conqTotal').textContent = n + ' de ' + CONQUISTAS.length + ' liberadas';
    mostrar('telaConquistas');
  };
  $('btnVoltarConq').onclick = function () { mostrar('telaModo'); };

  // ao voltar para um menu, o desafio termina e as escolhas normais voltam
  const mostrarBase = mostrar;
  window.mostrar = function (id) {
    if (desafio && !rodando && ['telaNiveis', 'telaModo', 'telaInicio', 'telaDia'].indexOf(id) >= 0) {
      modo = desafio.modo; nivel = desafio.nivel; cfg.escala = desafio.escala; salvarCfg();
      desafio = null; montarNiveis();
    }
    mostrarBase(id);
  };

  /* ---------- Cursor de verdade (corrige a rajada que mirava sozinha no alvo novo) ---------- */
  let curX = innerWidth / 2, curY = innerHeight / 2;
  document.addEventListener('mousemove', function (e) { if (modo === 'livre') { curX = e.clientX; curY = e.clientY; } }, true);

  /* ---------- Sorteio igual para todos no desafio do dia ---------- */
  function sorteio(semente) {
    return function () {
      semente = (semente + 0x6D2B79F5) | 0;
      let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Alvos ---------- */
  const SVG_BONECO = '<svg viewBox="0 0 100 210" preserveAspectRatio="none">' +
    '<path d="M22 60 Q50 50 78 60 L90 130 L74 134 L70 100 L70 150 L76 210 L55 210 L50 164 L45 210 L24 210 L30 150 L30 100 L26 134 L10 130 Z" fill="#c0392b" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="50" cy="30" r="27" fill="#f4d03f" stroke="#fff" stroke-width="3"/><circle cx="50" cy="30" r="8" fill="#e74c3c"/></svg>';

  function tempoReflexo(n) { return Math.max(550, Math.min(900, n.tempo * 0.45)); }
  function encurtarTempo() {
    const T = tempoReflexo(nivelEfetivo(nivel)) * (modo === 'fps' ? 1.25 : 1);
    clearTimeout(timer);
    tRestante = T; tFim = performance.now() + T;
    timer = setTimeout(function () { perder(); }, T);
  }

  const livreBase = novoAlvoLivre;
  window.novoAlvoLivre = function () {
    const sorteioNormal = Math.random;
    if (desafio) Math.random = sorteio(Number(desafio.dia) * 100 + criados);
    try { livreBase(); } finally { Math.random = sorteioNormal; }
    let a = alvo;
    const n = nivelEfetivo(nivel);
    let x = a._x, y = a._y, w = n.tam, h = n.tam;

    if (usaBoneco()) {
      const b = document.createElement('div');
      b.className = 'boneco-alvo'; b.innerHTML = SVG_BONECO;
      h = n.tam * 2.1;
      y = Math.max(85, Math.min(y, innerHeight - h - 30));
      Object.assign(b, { _y:y, _tam:h, vx:a.vx, vy:a.vy, _ultimo:a._ultimo, _boneco:true });
      b.style.width = w + 'px'; b.style.height = h + 'px';
      a.remove(); jogo.appendChild(b);
      alvo = a = b;
    }
    if (usaReflexo()) {
      const esquerda = Math.random() < 0.5;
      x = esquerda ? 70 + Math.random() * innerWidth * 0.12 : innerWidth - w - 70 - Math.random() * innerWidth * 0.12;
      a.vx = 0; a.vy = 0;
      a.classList.add(esquerda ? 'espiar-e' : 'espiar-d');
      encurtarTempo();
    }
    a._x = x; a._y = y;
    a.style.left = x + 'px'; a.style.top = y + 'px';
    a.onmousedown = null;                // o tiro é tratado pelo disparoLivre
    mx = curX; my = curY;
    if (a.vx || a.vy) { cancelAnimationFrame(rafMov); rafMov = requestAnimationFrame(moverLivre); }
  };

  const fpsBase = novoAlvoFps;
  window.novoAlvoFps = function () {
    fpsBase();
    if (usaReflexo()) { alvoFps.vyaw = 0; alvoFps.vpitch = 0; encurtarTempo(); }
  };
  const yawBase = sortearYaw;
  window.sortearYaw = function () {
    if (!usaReflexo()) return yawBase();
    return (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 14) * Math.PI / 180;
  };

  // no ritmo reflexo o próximo alvo demora um tempo que você não adivinha
  const agendarBase = agendarProximo;
  window.agendarProximo = function (ms) { agendarBase(usaReflexo() ? ms + 250 + Math.random() * 1100 : ms); };

  const desenharAlvoBase = desenharAlvo;
  window.desenharAlvo = function (x, y, r) {
    if (!usaBoneco()) return desenharAlvoBase(x, y, r);
    ctx.save();
    ctx.shadowColor = 'rgba(231,76,60,.8)'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#c0392b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath();
    [[-.7,-.65], [0,-.8], [.7,-.65], [.95,.8], [.6,.9], [.5,.1], [.5,1.1], [.6,2.2], [.15,2.2], [0,1.35], [-.15,2.2], [-.6,2.2], [-.5,1.1], [-.5,.1], [-.6,.9], [-.95,.8]]
      .forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](x + p[0] * r, y + p[1] * r); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4d03f'; ctx.beginPath(); ctx.arc(x, y - 1.3 * r, 0.56 * r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(x, y - 1.3 * r, 0.17 * r, 0, 7); ctx.fill();
    const vida = Math.max(0, alvoFps && alvoFps.vida !== undefined ? alvoFps.vida : 100);
    const larg = Math.max(44, r * 1.7), topo = y - 1.86 * r - 16;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#111'; ctx.fillRect(x - larg / 2 - 1, topo - 1, larg + 2, 10);
    ctx.fillStyle = corVida(vida); ctx.fillRect(x - larg / 2, topo, larg * vida / 100, 8);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillText(vida, x, topo - 4);
    ctx.restore();
  };

  /* ---------- Recuo ---------- */
  const FORCA = { ak:0.9, m4:0.7, glock:0.55, usp:0.45, deagle:2.2, awp:3.0 };   // graus por tiro
  let subiu = 0, subiuPx = 0, rajadaN = 0, ultimo = 0;

  function aplicarRecuo() {
    const agora = performance.now();
    rajadaN = (agora - ultimo < 60000 / armaAtual().rpm + 130) ? rajadaN + 1 : 0;
    ultimo = agora;
    const graus = (FORCA[armaId] || 0.8) * (rajadaN === 0 ? 0.5 : rajadaN < 9 ? 1 : 0.25);
    const lado = rajadaN < 6 ? 0 : Math.sin(rajadaN * 0.55) * 0.5;
    if (modo === 'fps') {
      const r = graus * Math.PI / 180;
      pitch += r; subiu += r; yaw += lado * Math.PI / 180;
    } else subiuPx = Math.min(220, subiuPx + graus * 16);
  }
  document.addEventListener('mousemove', function (e) {
    if (e.movementY <= 0) return;           // puxar o mouse para baixo compensa o recuo
    if (modo === 'fps') subiu = Math.max(0, subiu - e.movementY * cfg.sens / 5000 / zoom);
    else subiuPx = Math.max(0, subiuPx - e.movementY);
  });
  let quadroAntes = performance.now();
  (function voltar(agora) {
    requestAnimationFrame(voltar);
    const dt = Math.min(0.05, ((agora || performance.now()) - quadroAntes) / 1000);
    quadroAntes = agora || performance.now();
    if (pausado) return;
    if (performance.now() - ultimo > 180) {   // parou de atirar: a mira volta
      const f = Math.min(1, dt * 9);
      pitch -= subiu * f; subiu -= subiu * f;
      subiuPx -= subiuPx * f;
    }
    mira.style.marginTop = (modo === 'livre' && subiuPx > 0.5) ? (-subiuPx) + 'px' : '0px';
  })();

  const atirarBase = atirar;
  window.atirar = function () { atirarBase(); if (usaRecuo()) aplicarRecuo(); };

  /* ---------- Marcador, plim e sequência ---------- */
  function plim(cabeca) {
    if (!cfg.som || cfg.vol <= 0) return;
    try {
      const c = pegarCtx(), t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = cabeca ? 2350 : 1550;
      g.gain.setValueAtTime(Math.pow(cfg.vol / 100, 1.5) * (cabeca ? 0.5 : 0.3), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (cabeca ? 0.28 : 0.12));
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.3);
    } catch (e) {}
  }
  function efemero(classe, ms, texto_, x, y) {
    const d = document.createElement('div');
    d.className = classe; if (texto_) d.textContent = texto_;
    if (x !== undefined) { d.style.left = x + 'px'; d.style.top = y + 'px'; }
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, ms);
  }
  const textoBase = texto;
  window.texto = function (x, y, t, erro) {
    if (erro) { seq = 0; return textoBase(x, y, t, erro); }
    seq++; melhorSeq = Math.max(melhorSeq, seq);
    if (ultimaCabeca) t = 'NA CABEÇA! ' + t;
    textoBase(x, y, t, erro);
    if (op.aviso) {
      const px = modo === 'fps' ? innerWidth / 2 : curX, py = modo === 'fps' ? innerHeight / 2 : curY - subiuPx;
      efemero('marcador' + (ultimaCabeca ? ' cabeca' : ''), 240, '', px, py);
      plim(ultimaCabeca);
      if (seq % 5 === 0) efemero('seq-aviso', 1000, '🔥 ' + seq + ' SEGUIDOS');
    }
  };

  /* ---------- Vida e dano, como no CS2 (boneco tem 100 de vida) ----------
     sem = sem colete | com = com colete e capacete */
  const DANO = {
    ak:     { sem:36,  com:27,  cabSem:144, cabCom:111 },
    m4:     { sem:33,  com:23,  cabSem:132, cabCom:92 },
    awp:    { sem:115, com:112, cabSem:460, cabCom:448 },
    glock:  { sem:30,  com:14,  cabSem:120, cabCom:56 },
    usp:    { sem:35,  com:17,  cabSem:140, cabCom:70 },
    deagle: { sem:53,  com:49,  cabSem:206, cabCom:192 }
  };
  // zona: cabeca, peito (e braços), barriga (x1,25) ou perna (x0,75, o colete não protege)
  function danoDe(zona) {
    const d = DANO[armaId] || DANO.ak;
    if (zona === 'cabeca') return op.colete ? d.cabCom : d.cabSem;
    if (zona === 'perna') return Math.floor(d.sem * 0.75);
    const base = op.colete ? d.com : d.sem;
    return zona === 'barriga' ? Math.floor(base * 1.25) : base;
  }
  function corVida(v) { return v > 60 ? '#2ecc71' : v > 30 ? '#f0c40a' : '#e74c3c'; }

  // tira vida do boneco e devolve true quando ele cai
  function ferir(zona, x, y) {
    const d = danoDe(zona);
    alvo.vida = Math.max(0, alvo.vida - d);
    const barra = alvo.querySelector && alvo.querySelector('.vida i');
    if (barra) { barra.style.width = alvo.vida + '%'; barra.style.background = corVida(alvo.vida); }
    textoBase(x + 24, y, '-' + d, true);
    if (alvo.vida <= 0) return true;
    atirar();
    if (op.aviso) {
      const px = modo === 'fps' ? innerWidth / 2 : curX, py = modo === 'fps' ? innerHeight / 2 : curY - subiuPx;
      efemero('marcador' + (zona === 'cabeca' ? ' cabeca' : ''), 240, '', px, py);
      plim(zona === 'cabeca');
    }
    return false;
  }

  /* ---------- Obstáculos ---------- */
  // Mira Livre: frações da tela
  const PAREDES = [
    { tipo:'parede',  x:0.17, y:0.40, w:0.11, h:0.50 },
    { tipo:'caixote', x:0.44, y:0.60, w:0.13, h:0.30 },
    { tipo:'parede',  x:0.71, y:0.40, w:0.11, h:0.50 }
  ];
  // Primeira Pessoa: ângulos em radianos
  const MUROS = [
    { tipo:'parede',  yaw:-1.05, meia:0.12, topo:0.18,  base:-0.30 },
    { tipo:'parede',  yaw:-0.50, meia:0.12, topo:0.18,  base:-0.30 },
    { tipo:'caixote', yaw:0,     meia:0.14, topo:-0.08, base:-0.30 },
    { tipo:'parede',  yaw:0.50,  meia:0.12, topo:0.18,  base:-0.30 },
    { tipo:'parede',  yaw:1.05,  meia:0.12, topo:0.18,  base:-0.30 }
  ];
  let paredesTela = [];

  function limparParedes() { paredesTela.forEach(p => p.el.remove()); paredesTela = []; }
  function montarParedes() {
    limparParedes();
    if (!usaCobertura() || modo !== 'livre') return;
    PAREDES.forEach(function (p) {
      const el = document.createElement('div');
      el.className = 'obstaculo ' + p.tipo;
      const r = { el:el, tipo:p.tipo, x:p.x * innerWidth, y:p.y * innerHeight, w:p.w * innerWidth, h:p.h * innerHeight };
      el.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px';
      jogo.appendChild(el); paredesTela.push(r);
    });
  }
  const naParede = (x, y) => paredesTela.some(p => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  const noMuro = () => usaCobertura() && MUROS.some(m => Math.abs(yaw - m.yaw) <= m.meia && pitch <= m.topo && pitch >= m.base);

  // quanto o alvo está para fora: sai, fica um tempo, volta e espera escondido
  function exposicao(t, fica) {
    const u = t % (0.3 + fica + 0.3 + 0.45);
    if (u < 0.3) return u / 0.3;
    if (u < 0.3 + fica) return 1;
    if (u < 0.6 + fica) return 1 - (u - 0.3 - fica) / 0.3;
    return 0;
  }
  function tempoDeFora() { return usaReflexo() ? 0.45 : Math.max(0.6, nivelEfetivo(nivel).tempo / 1000 * 0.45); }
  function ajustarPrazo() {
    const n = nivelEfetivo(nivel);
    let T = 0;
    if (usaCobertura()) T = usaReflexo() ? 1900 : n.tempo + 1800;
    else if (usaBoneco()) T = (usaReflexo() ? tempoReflexo(n) : n.tempo) + 1200;     // dá tempo de acertar várias vezes
    if (!T) return;
    clearTimeout(timer);
    tRestante = T; tFim = performance.now() + T;
    timer = setTimeout(function () { perder(); }, T);
  }

  const livreComExtras = window.novoAlvoLivre;
  window.novoAlvoLivre = function () {
    livreComExtras();
    const a = alvo;
    if (a._boneco) { a.vida = 100; a.appendChild(criar('<div class="vida"><i></i></div>')); }
    if (usaCobertura() && paredesTela.length) {
      const p = paredesTela[Math.floor(Math.random() * paredesTela.length)];
      const w = parseFloat(a.style.width), h = parseFloat(a.style.height);
      const x0 = p.x + (p.w - w) / 2;
      if (p.tipo === 'caixote') a.peek = { x0:x0, y0:p.y + 14, x1:x0, y1:p.y - h - 4, t:0 };
      else {
        const x1 = Math.random() < 0.5 ? p.x - w - 6 : p.x + p.w + 6, y = p.y + p.h - h - 8;
        a.peek = { x0:x0, y0:y, x1:x1, y1:y, t:0 };
      }
      a.peek.fica = tempoDeFora();
      a.classList.remove('espiar-e', 'espiar-d');
      a._x = a.peek.x0; a._y = a.peek.y0;
      a.style.left = a._x + 'px'; a.style.top = a._y + 'px';
      a.vx = 1; a.vy = 0; a._ultimo = performance.now();
      cancelAnimationFrame(rafMov); rafMov = requestAnimationFrame(moverLivre);
    }
    ajustarPrazo();
  };

  const moverBase = moverLivre;
  window.moverLivre = function (agora) {
    const a = alvo;
    if (!a || !a.peek) return moverBase(agora);
    if (modo !== 'livre' || !rodando || pausado) return;
    a.peek.t += Math.max(0, Math.min(0.05, (agora - a._ultimo) / 1000));
    a._ultimo = agora;
    const p = a.peek, f = exposicao(p.t, p.fica);
    a._x = p.x0 + (p.x1 - p.x0) * f; a._y = p.y0 + (p.y1 - p.y0) * f;
    a.style.left = a._x + 'px'; a.style.top = a._y + 'px';
    rafMov = requestAnimationFrame(moverLivre);
  };

  const fpsComExtras = window.novoAlvoFps;
  window.novoAlvoFps = function () {
    fpsComExtras();
    const a = alvoFps;
    if (usaBoneco()) a.vida = 100;
    if (usaCobertura()) {
      const perto = usaReflexo() ? MUROS.slice(1, 4) : MUROS;
      const m = perto[Math.floor(Math.random() * perto.length)];
      if (m.tipo === 'caixote') a.peek = { y0:m.yaw, p0:m.topo - a.raio * 2.1, y1:m.yaw, p1:m.topo + a.raio * 2.3, t:0 };
      else {
        const lado = Math.random() < 0.5 ? -1 : 1, chao = m.base + a.raio * (usaBoneco() ? 2.2 : 2);
        a.peek = { y0:m.yaw, p0:chao, y1:m.yaw + lado * (m.meia + a.raio * 1.15), p1:chao, t:0 };
      }
      a.peek.fica = tempoDeFora();
      a.vyaw = 0; a.vpitch = 0; a.yaw = a.peek.y0; a.pitch = a.peek.p0;
    }
    ajustarPrazo();
  };

  const moverFpsBase = moverAlvoFps;
  window.moverAlvoFps = function (dt) {
    const a = alvoFps;
    if (!a || !a.peek) return moverFpsBase(dt);
    a.peek.t += dt;
    const p = a.peek, f = exposicao(p.t, p.fica);
    a.yaw = p.y0 + (p.y1 - p.y0) * f; a.pitch = p.p0 + (p.p1 - p.p0) * f;
  };

  // os muros são desenhados por cima dos alvos, na Primeira Pessoa
  const cenaBase = desenharCena;
  window.desenharCena = function (agora) {
    cenaBase(agora);
    if (!cenaAtiva || !usaCobertura()) return;
    MUROS.forEach(function (m) {
      const c = [paraTela(m.yaw - m.meia, m.topo), paraTela(m.yaw + m.meia, m.topo), paraTela(m.yaw + m.meia, m.base), paraTela(m.yaw - m.meia, m.base)];
      if (c.some(v => !v)) return;
      ctx.beginPath(); c.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](v.x, v.y)); ctx.closePath();
      ctx.fillStyle = m.tipo === 'caixote' ? '#9a6a32' : '#a39678'; ctx.fill();
      ctx.strokeStyle = m.tipo === 'caixote' ? '#5a3716' : '#4d4638'; ctx.lineWidth = m.tipo === 'caixote' ? 9 : 3; ctx.stroke();
      ctx.lineWidth = m.tipo === 'caixote' ? 8 : 2;
      ctx.beginPath();
      if (m.tipo === 'caixote') { ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[2].x, c[2].y); ctx.moveTo(c[1].x, c[1].y); ctx.lineTo(c[3].x, c[3].y); }
      else [0.25, 0.5, 0.75].forEach(k => { ctx.moveTo(c[0].x + (c[3].x - c[0].x) * k, c[0].y + (c[3].y - c[0].y) * k); ctx.lineTo(c[1].x + (c[2].x - c[1].x) * k, c[1].y + (c[2].y - c[1].y) * k); });
      ctx.stroke();
    });
  };

  const ligarBase = ligarCS;
  window.ligarCS = function (sim) {
    ligarBase(sim);
    if (!sim && !pausado) limparParedes();
  };

  /* ---------- Tiro na mira livre ---------- */
  jogo.onmousedown = function (e) {
    if (!rodando || pausado || !alvo || e.button !== 0 || modo !== 'livre') return;
    if (!cliqueNoJogo(e)) return;
    const x = e.clientX, y = e.clientY - subiuPx;
    if (naParede(x, y)) { atirar(); erros++; texto(x - 20, y - 30, 'Na parede', true); atualizar(); return; }
    const a = alvo, box = a.getBoundingClientRect();
    let acertou, cx, cy, raio;
    ultimaCabeca = false;
    if (a._boneco) {
      const k = box.width / 100;
      cx = box.left + 50 * k; cy = box.top + 30 * (box.height / 210); raio = 28 * k;
      ultimaCabeca = Math.hypot(x - cx, y - cy) <= raio;
      acertou = ultimaCabeca || (Math.abs(x - cx) <= 38 * k && y >= box.top + box.height * 0.27 && y <= box.bottom);
    } else {
      raio = box.width / 2; cx = box.left + raio; cy = box.top + raio;
      acertou = Math.hypot(x - cx, y - cy) <= raio;
    }
    tiros.push({ x:(x - cx) / raio, y:(y - cy) / raio, ok:acertou });
    if (acertou && a._boneco) {
      const alt = (y - box.top) / box.height;
      const zona = ultimaCabeca ? 'cabeca' : alt < 0.5 ? 'peito' : alt < 0.71 ? 'barriga' : 'perna';
      if (ferir(zona, x, y)) { if (ultimaCabeca) cabecas++; acertar(x, y + subiuPx); }
    }
    else if (acertou) acertar(x, y + subiuPx);
    else { atirar(); erros++; texto(e.clientX - 20, y - 30, 'Errou', true); atualizar(); }
    ultimaCabeca = false;
  };

  /* ---------- Tiro na primeira pessoa ---------- */
  const tiroBase = tiroFps;
  window.tiroFps = function () {
    if (!rodando || pausado || !alvoFps) return;
    const p = paraTela(alvoFps.yaw, alvoFps.pitch);
    const cx = canvasCena.width / 2, cy = canvasCena.height / 2;
    ultimaCabeca = false;
    if (noMuro()) { atirar(); erros++; texto(cx + 20, cy - 40, 'Na parede', true); atualizar(); return; }
    if (!p) return tiroBase();
    const r = Math.max(5, alvoFps.raio * p.escala);
    if (!usaBoneco()) {
      tiros.push({ x:(cx - p.x) / r, y:(cy - p.y) / r, ok:Math.hypot(cx - p.x, cy - p.y) <= r });
      return tiroBase();
    }
    const hy = p.y - 1.3 * r, hr = 0.56 * r;
    ultimaCabeca = Math.hypot(cx - p.x, cy - hy) <= hr;
    const acertou = ultimaCabeca || (Math.abs(cx - p.x) <= 0.75 * r && cy >= p.y - 0.75 * r && cy <= p.y + 2.2 * r);
    tiros.push({ x:(cx - p.x) / hr, y:(cy - hy) / hr, ok:acertou });
    if (acertou) {
      const zona = ultimaCabeca ? 'cabeca' : cy < p.y + 0.35 * r ? 'peito' : cy < p.y + 1.1 * r ? 'barriga' : 'perna';
      if (!ferir(zona, cx, cy - 20)) { ultimaCabeca = false; return; }
      if (ultimaCabeca) cabecas++;
      const t = Math.round(performance.now() - inicio);
      acertos++; tempos.push(t);
      texto(cx + 20, cy - 40, t + ' ms');
      atirar(); limparAlvo(); alvoFps = null; atualizar();
      $('setaEsq').style.display = 'none'; $('setaDir').style.display = 'none';
      agendarProximo(250);
    } else { atirar(); erros++; texto(cx + 20, cy - 40, 'Errou', true); atualizar(); }
    ultimaCabeca = false;
  };

  /* ---------- Começo e fim da partida ---------- */
  const prepararBase = prepararPartida;
  window.prepararPartida = function () {
    tiros = []; seq = 0; melhorSeq = 0; cabecas = 0; subiu = 0; subiuPx = 0; rajadaN = 0;
    antesLiberado = Object.assign({}, liberado);
    prepararBase();
    montarParedes();
  };

  const salvarBase = salvarNaNuvem;
  window.salvarNaNuvem = function (resultado) {
    if (fechando) {
      fechando = false;
      const h = historico[historico.length - 1];
      Object.assign(h, { seq:melhorSeq, cabecas:cabecas, reflexo:usaReflexo(), boneco:usaBoneco(), recuo:usaRecuo(), dia:desafio ? desafio.dia : null });
      if (desafio || variacao()) Object.assign(liberado, antesLiberado);     // extras não liberam níveis
      if (desafio && resultado) resultado = Object.assign({}, resultado, { modo:'livre', nivelId:'dia-' + desafio.dia });
      else if (variacao()) resultado = null;                                  // nem entram no ranking
    }
    salvarBase(resultado);
  };

  const terminarBase = terminar;
  window.terminar = function () {
    fechando = true;
    terminarBase();
    if (desafio || variacao()) $('btnProximo').style.display = 'none';
    if (desafio) {
      $('fimTitulo').textContent = 'DESAFIO DO DIA';
      $('fimDica').textContent = 'Seu resultado foi para o ranking de hoje. Veja em Desafio do dia.';
    } else if (variacao()) {
      $('fimDica').textContent = 'Treino extra: fica no seu histórico, mas não entra no ranking nem libera níveis.';
    }
    const partes = ['Maior sequência: <b>' + melhorSeq + '</b>'];
    if (usaBoneco()) partes.push('Na cabeça: <b>' + cabecas + '</b> de ' + acertos);
    $('fimResumo').innerHTML += '<br>' + partes.join(' · ');
    desenharMapa();
    desenharPainel();
  };

  // o recorde de cada nível considera só as partidas sem extras de alvo
  window.melhorDoNivel = function (n) {
    const p = historico.filter(h => h.nivel === n && (h.modo || 'livre') === modo && !h.boneco && !h.reflexo);
    if (!p.length) return null;
    return p.reduce((a, b) => (b.precisao > a.precisao || (b.precisao === a.precisao && b.medio < a.medio)) ? b : a);
  };

  /* ---------- Mapa de erros ---------- */
  const mapa = criar('<div id="mapaErros"><canvas width="180" height="180"></canvas><span></span></div>');
  $('fimDica').after(mapa);
  function desenharMapa() {
    const g = mapa.querySelector('canvas').getContext('2d');
    g.clearRect(0, 0, 180, 180);
    g.strokeStyle = '#2a3547'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(90, 8); g.lineTo(90, 172); g.moveTo(8, 90); g.lineTo(172, 90); g.stroke();
    g.strokeStyle = '#f0a30a'; g.beginPath(); g.arc(90, 90, 30, 0, 7); g.stroke();
    tiros.forEach(function (t) {
      const x = Math.max(6, Math.min(174, 90 + t.x * 30)), y = Math.max(6, Math.min(174, 90 + t.y * 30));
      g.fillStyle = t.ok ? '#2ecc71' : '#e74c3c';
      g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    });
    const erradas = tiros.filter(t => !t.ok);
    let frase = 'Verde: acertos. Vermelho: erros. O círculo é o alvo.';
    if (erradas.length >= 3) {
      const mX = erradas.reduce((s, t) => s + t.x, 0) / erradas.length;
      const mY = erradas.reduce((s, t) => s + t.y, 0) / erradas.length;
      const lados = [];
      if (Math.abs(mX) > 0.45) lados.push(mX > 0 ? 'para a direita' : 'para a esquerda');
      if (Math.abs(mY) > 0.45) lados.push(mY > 0 ? 'para baixo' : 'para cima');
      frase += '<br><b style="color:#f0a30a">' + (lados.length ? 'Você costuma errar ' + lados.join(' e ') + '.' : 'Seus erros estão espalhados, sem um lado só.') + '</b>';
    }
    mapa.querySelector('span').innerHTML = frase;
  }
})();
