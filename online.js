/* =====================================================
   ONLINE: mata-mata 1x1, 2x2 e 3x3 nos mapas, com sala por código.
   Quem cria a sala é o "servidor": não pode fechar nem minimizar o jogo.
   Vem depois do mapas.js. Para desligar, apague a linha no index.html.
   ===================================================== */
(function () {
  const PREFIXO = 'treinomira-cs-';
  const VAGAS = 8;                            // quantas salas abertas podem existir ao mesmo tempo
  const SITE = Array.from(location.host + location.pathname.replace(/[^/]*$/, '')).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
  const idDaSala = c => /^SALA[1-8]$/.test(c) ? PREFIXO + SITE + '-' + c : PREFIXO + c;
  let olheiro = null, buscando = false;       // usados para listar as salas
  const CORES = [0x2f6fd6, 0xe07b1a, 0x27a85a, 0x8e44ad, 0xd63384, 0xd4ac0d];
  const NOMES_TIME = ['AZUL', 'LARANJA', 'VERDE', 'ROXO', 'ROSA', 'AMARELO'];
  const CSS_TIME = ['#5aa0ff', '#ffa040', '#4cd787', '#c07ae0', '#ff6fae', '#f7d038'];
  const ARMAS_REDE = ['glock', 'usp', 'deagle', 'ak', 'm4', 'awp', 'faca'];
  // tam = 0 quer dizer "cada um por si": até 6 jogadores, todos contra todos
  const lotacao = c => Number(c.tam) * 2 || 6;
  const nomeModo = c => Number(c.tam) ? c.tam + ' x ' + c.tam : 'Cada um por si';
  const solo = () => !!sala && !Number(sala.cfg.tam);
  const CURA = 15;

  let peer = null, souHost = false, hostConn = null, meuId = '', codigo = '';
  const conexoes = new Map();                 // só no host: id -> conexão
  let sala = null;                            // cópia local: { cfg, jogadores, pts, jogando }
  let H = null;                               // no host: estado oficial
  const soldados = new Map();                 // id -> { b, alvo }
  let emPartida = false, morri = false, podeVoltar = 0, desdeEnvio = 0, proximoId = 1;
  const motor = () => window.Mapas && window.Mapas.online;

  /* ---------- Telas ---------- */
  const css = document.createElement('style');
  css.textContent = `
    #telaOnline, #telaSala, #telaOnlineFim { justify-content:safe center; }
    .on-caixa { width:min(560px,94vw); background:#121923; border:1px solid #2a3547; border-radius:12px; padding:12px 16px; margin-bottom:12px; }
    .on-caixa h4 { margin:0 0 8px; color:#f0a30a; letter-spacing:2px; font-size:13px; }
    .on-linha { display:flex; gap:10px; align-items:center; justify-content:center; flex-wrap:wrap; margin:8px 0; }
    #onCodigo { font-size:40px; font-weight:900; letter-spacing:10px; color:#f0a30a; user-select:all; }
    .on-times { display:flex; gap:12px; width:min(560px,94vw); margin-bottom:12px; }
    .on-time { flex:1; background:#161d27; border:2px solid; border-radius:10px; padding:10px; min-height:90px; }
    .on-erro { color:#e74c3c; min-height:20px; margin-bottom:8px; }
    .on-tabela { border-collapse:collapse; min-width:min(440px,92vw); margin:0 auto 12px; background:#121923; color:#fff; }
    .on-tabela th, .on-tabela td { padding:5px 14px; border-bottom:1px solid #2a3547; text-align:center; }
    .on-tabela td:first-child, .on-tabela th:first-child { text-align:left; }
    .on-tabela tr.eu { background:#2a2210; }
    #onPlacar { position:fixed; top:64px; left:0; right:0; z-index:20; display:none; text-align:center; pointer-events:none; font-weight:900; font-size:22px; color:#fff; text-shadow:0 2px 6px #000; }
    #onPlacar small { display:block; font-size:12px; color:#c9d3df; }
    #onFeed { position:fixed; top:64px; right:14px; z-index:20; display:none; text-align:right; pointer-events:none; font-weight:700; font-size:14px; text-shadow:0 1px 4px #000; }
    #onFeed div { background:rgba(0,0,0,.55); border-radius:6px; padding:3px 8px; margin-bottom:4px; color:#fff; }
    #onTab { position:fixed; left:50%; top:50%; transform:translate(-50%,-50%); z-index:30; display:none; pointer-events:none; }
    #onMorte { position:fixed; left:0; right:0; top:58%; z-index:25; display:none; pointer-events:none; text-align:center; color:#fff; font-weight:900; font-size:30px; text-shadow:0 2px 8px #000; }
    #onMorte small { display:block; font-size:15px; font-weight:600; margin-top:6px; }
    .on-sala { display:flex; justify-content:space-between; align-items:center; gap:10px; background:#161d27; border:1px solid #2a3547; border-radius:8px; padding:8px 12px; margin-bottom:6px; text-align:left; }
    .on-sala small { display:block; color:#8b98a8; }
    .on-vazio { color:#8b98a8; font-size:13px; text-align:center; padding:6px; }
    body.online.no-mapa #onPlacar, body.online.no-mapa #onFeed { display:block; }
  `;
  document.head.appendChild(css);
  function criar(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  const opcoes = (lista, sel) => lista.map(o => '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>').join('');

  const card = criar('<div class="modo-card" id="modoOnline"><div class="modo-icone">🌐</div><h3>MULTIJOGADOR</h3><p>Mata-mata 1x1, 2x2, 3x3 ou cada um por si.</p></div>');
  document.querySelector('#telaModo .modos').appendChild(card);
  [
    '<div class="tela" id="telaOnline"><h1 class="titulo pequeno"><span>MULTIJOGADOR</span></h1>' +
      '<div class="on-linha">Seu nome: <input class="campo" id="onNome" maxlength="16" style="width:220px;margin:0"></div>' +
      '<div class="on-caixa"><h4>SALAS DISPONÍVEIS</h4><div id="onLista"></div><div class="on-linha"><button class="btn sec peq" id="onAtualizar">↻ Atualizar lista</button></div></div>' +
      '<div class="on-caixa"><h4>CRIAR SALA</h4><div class="on-linha">Modo <select class="campo-sel" id="onModo">' + opcoes([[1, '1 x 1'], [2, '2 x 2'], [3, '3 x 3'], [0, 'Cada um por si (até 6)']], 1) + '</select>' +
      'Vence com <select class="campo-sel" id="onLimite">' + opcoes([[5, '5 abates'], [10, '10 abates'], [20, '20 abates'], [30, '30 abates'], [50, '50 abates']], 10) + '</select>' +
      'Mapa <select class="campo-sel" id="onMapa"></select></div><div class="on-linha"><label><input type="checkbox" id="onPublica" checked> Mostrar na lista de salas</label></div><button class="btn" id="onCriar">CRIAR SALA</button></div>' +
      '<div class="on-caixa"><h4>ENTRAR PELO CÓDIGO</h4><div class="on-linha"><input class="campo" id="onEntrada" maxlength="5" placeholder="CÓDIGO" style="width:140px;margin:0;text-transform:uppercase"><button class="btn" id="onEntrar">ENTRAR</button></div></div>' +
      '<div class="on-erro" id="onErro"></div><button class="btn sec peq" id="onVoltar">← Voltar</button></div>',
    '<div class="tela" id="telaSala"><h1 class="titulo pequeno">SALA DE <span>ESPERA</span></h1><p class="sub">Passe este código para os amigos</p><div id="onCodigo"></div><p class="sub" id="onRegra"></p>' +
      '<div class="on-times" id="onTimes"></div><div class="on-linha">Arma <select class="campo-sel" id="onArma"></select><button class="btn sec peq" id="onTrocarTime">⇄ Trocar de time</button></div>' +
      '<div class="on-erro" id="onAviso"></div><div><button class="btn" id="onComecar">COMEÇAR</button><button class="btn sec" id="onSair">SAIR DA SALA</button></div></div>',
    '<div class="tela" id="telaOnlineFim"><h1 class="titulo" id="onVencedor"></h1><div id="onFinal"></div><div><button class="btn" id="onRevanche">VOLTAR PARA A SALA</button><button class="btn sec" id="onSairFim">SAIR</button></div></div>'
  ].forEach(h => document.body.appendChild(criar(h)));
  ['onPlacar', 'onFeed', 'onTab', 'onMorte'].forEach(id => document.body.appendChild(criar('<div id="' + id + '"></div>')));

  /* ---------- Conexão ---------- */
  function carregarPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise(function (ok, falha) {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
      s.onload = ok; s.onerror = () => falha(new Error('Não consegui carregar a biblioteca de conexão. Veja sua internet.'));
      document.head.appendChild(s);
    });
  }
  function abrirPeer(id) {
    return new Promise(function (ok, falha) {
      const p = id ? new window.Peer(id, window.PEER_OPCOES) : new window.Peer(window.PEER_OPCOES);
      const prazo = setTimeout(() => { p.destroy(); falha(new Error('Não consegui conectar. A rede pode estar bloqueando.')); }, 15000);
      p.on('open', () => { clearTimeout(prazo); ok(p); });
      p.on('error', function (e) {
        clearTimeout(prazo);
        if (e.type === 'peer-unavailable') return desconectar('Sala não encontrada. Confira o código.');
        if (e.type === 'unavailable-id') p.destroy();
        falha(Object.assign(new Error('Erro de conexão (' + e.type + ').'), { tipo:e.type }));
      });
    });
  }
  const meuNome = () => ($('onNome').value.trim() || 'Jogador').slice(0, 16);
  const erro = t => { $('onErro').textContent = t || ''; };
  function ocupado(sim) { $('onCriar').disabled = $('onEntrar').disabled = sim; }

  async function criarSala() {
    erro(''); ocupado(true);
    try {
      await carregarPeer();
      if ($('onPublica').checked) {                 // sala aberta: pega a primeira vaga livre
        for (let n = 1; n <= VAGAS && !peer; n++) {
          codigo = 'SALA' + n;
          try { peer = await abrirPeer(idDaSala(codigo)); }
          catch (e) { if (e.tipo !== 'unavailable-id') throw e; }
        }
        if (!peer) throw new Error('Todas as salas da lista estão ocupadas. Desmarque "Mostrar na lista" e passe o código.');
      } else {
        const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        codigo = Array.from({ length:5 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
        peer = await abrirPeer(idDaSala(codigo));
      }
      souHost = true; meuId = 'h';
      H = { cfg:{ tam:Number($('onModo').value), limite:Number($('onLimite').value), mapa:Number($('onMapa').value) }, jogadores:{}, pts:[0, 0, 0, 0, 0, 0], jogando:false };
      novoJogador('h', meuNome());
      peer.on('connection', receberConexao);
      avisarSala();
    } catch (e) { erro(e.message); desligar(); }
    ocupado(false);
  }

  async function entrarSala() {
    const c = $('onEntrada').value.trim().toUpperCase();
    if (c.length !== 5) return erro('O código tem 5 letras ou números.');
    erro('Conectando…'); ocupado(true);
    try {
      await carregarPeer();
      peer = await abrirPeer();
      souHost = false; codigo = c;
      hostConn = peer.connect(idDaSala(c), { reliable:true });
      const prazo = setTimeout(() => { if (!sala) desconectar('Não consegui entrar. Confira o código e tente de novo.'); }, 15000);
      hostConn.on('open', () => hostConn.send({ t:'entrar', nome:meuNome() }));
      hostConn.on('data', m => { clearTimeout(prazo); clienteRecebe(m); });
      hostConn.on('close', () => desconectar('A sala foi fechada.'));
    } catch (e) { erro(e.message); desligar(); ocupado(false); }
  }

  function desligar() {
    const p = peer; peer = null; hostConn = null; conexoes.clear(); H = null; sala = null; souHost = false;
    if (p) setTimeout(() => p.destroy(), 200);          // dá tempo do "tchau" sair
  }
  function desconectar(motivo) {
    if (!peer) return;
    const estava = emPartida;
    desligar();
    if (estava) sairDaArena('telaOnline'); else mostrar('telaOnline');
    ocupado(false); erro(motivo || '');
  }
  function sairVontade() {
    if (souHost) conexoes.forEach(c => c.send({ t:'tchau' }));
    else if (hostConn) hostConn.send({ t:'tchau' });
    desconectar('');
  }
  addEventListener('beforeunload', () => { if (peer) sairVontade(); });

  /* ---------- Lista de salas abertas ---------- */
  const naTelaOnline = () => $('telaOnline').classList.contains('ativa');
  function abrirOlheiro() {
    return new Promise(function (ok, falha) {
      const p = new window.Peer(window.PEER_OPCOES);
      const prazo = setTimeout(() => { p.destroy(); falha(new Error('sem conexão')); }, 10000);
      p.on('open', () => { clearTimeout(prazo); ok(p); });
      p.on('error', e => { if (e.type !== 'peer-unavailable') { clearTimeout(prazo); falha(e); } });   // vaga sem sala é normal
    });
  }
  function perguntar(n) {
    return new Promise(function (ok) {
      const codigoSala = 'SALA' + n, c = olheiro.connect(idDaSala(codigoSala), { reliable:true });
      const prazo = setTimeout(() => { c.close(); ok(null); }, 4500);
      c.on('open', () => c.send({ t:'info' }));
      c.on('data', function (m) {
        if (!m || m.t !== 'info') return;
        clearTimeout(prazo); ok(Object.assign({ codigo:codigoSala }, m));
        setTimeout(() => c.close(), 100);
      });
    });
  }
  function mostrarLista(salas) {
    const lista = $('onLista');
    lista.innerHTML = salas.length ? '' : '<div class="on-vazio">Nenhuma sala aberta agora. Crie a sua!</div>';
    salas.forEach(function (s) {
      const max = lotacao(s.cfg), cheia = s.n >= max, mapa = window.Mapas.lista[s.cfg.mapa];
      const linha = criar('<div class="on-sala"><div><b>Sala de ' + esc(s.nome) + '</b><small>' + esc(nomeModo(s.cfg)) + ' · ' + (mapa ? mapa.nome : '') +
        ' · até ' + Number(s.cfg.limite) + ' abates · ' + Number(s.n) + '/' + max + ' jogadores' + (s.jogando ? ' · em andamento' : '') + '</small></div></div>');
      const b = document.createElement('button');
      b.className = 'btn peq'; b.textContent = cheia ? 'CHEIA' : 'ENTRAR'; b.disabled = cheia;
      b.onclick = function () { if (peer) return; $('onEntrada').value = s.codigo; entrarSala(); };
      linha.appendChild(b); lista.appendChild(linha);
    });
  }
  async function listarSalas() {
    if (buscando || peer || !naTelaOnline()) return;
    buscando = true;
    try {
      await carregarPeer();
      if (!olheiro || olheiro.destroyed || olheiro.disconnected) { if (olheiro) olheiro.destroy(); olheiro = await abrirOlheiro(); }
      const salas = await Promise.all(Array.from({ length:VAGAS }, (x, i) => perguntar(i + 1)));
      mostrarLista(salas.filter(Boolean));
    } catch (e) {
      $('onLista').innerHTML = '<div class="on-vazio">Não consegui buscar as salas. Veja sua internet e clique em Atualizar.</div>';
    }
    buscando = false;
  }
  setInterval(function () {
    if (naTelaOnline()) { if (!document.hidden) listarSalas(); }
    else if (olheiro && !buscando) { olheiro.destroy(); olheiro = null; }
  }, 6000);

  /* ---------- Host: quem manda nas regras ---------- */
  function novoJogador(id, nome) {
    const n = [0, 1].map(t => Object.values(H.jogadores).filter(j => j.time === t).length);
    let time = n[0] <= n[1] ? 0 : 1;
    if (!H.cfg.tam) {                                   // cada um por si: uma cor para cada
      const usadas = Object.values(H.jogadores).map(j => j.time);
      for (time = 0; usadas.indexOf(time) >= 0; time++);
    }
    H.jogadores[id] = { nome:nome, time:time, k:0, d:0, vida:100, vivo:true, protege:0 };
  }
  function receberConexao(conn) {
    const id = 'j' + (proximoId++);
    conn.on('data', function (m) {
      if (!H || !m || typeof m !== 'object') return;
      if (m.t === 'info') {                         // alguém olhando a lista de salas
        conn.send({ t:'info', nome:H.jogadores.h.nome, cfg:H.cfg, n:Object.keys(H.jogadores).length, jogando:H.jogando });
        return;
      }
      if (m.t === 'entrar') {
        if (H.jogadores[id]) return;
        if (Object.keys(H.jogadores).length >= lotacao(H.cfg)) { conn.send({ t:'erro', msg:'A sala está cheia.' }); return; }
        conexoes.set(id, conn);
        novoJogador(id, String(m.nome || 'Jogador').slice(0, 16));
        avisarSala();
        if (H.jogando) conn.send(estado('inicio', id));
      } else if (H.jogadores[id]) hostRecebe(id, m);
    });
    conn.on('close', () => tirar(id));
  }
  function tirar(id) {
    if (!H || !H.jogadores[id]) return;
    delete H.jogadores[id]; conexoes.delete(id);
    todos({ t:'saiu', id:id });
    avisarSala();
  }
  const estado = (t, voce) => ({ t:t, voce:voce, codigo:codigo, cfg:H.cfg, jogadores:H.jogadores, pts:H.pts, jogando:H.jogando });
  function paraCliente(m) { clienteRecebe(JSON.parse(JSON.stringify(m))); }
  function todos(m, menos) {
    conexoes.forEach((c, id) => { if (id !== menos && c.open) c.send(m); });
    if (menos !== 'h') paraCliente(m);
  }
  function avisarSala() {
    conexoes.forEach((c, id) => { if (c.open) c.send(estado('sala', id)); });
    paraCliente(estado('sala', 'h'));
  }
  const num = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));

  function hostRecebe(id, m) {
    const j = H.jogadores[id];
    if (!j) return;
    if (m.t === 'tchau') return tirar(id);
    if (m.t === 'time' && !H.jogando && H.cfg.tam) {
      const outro = 1 - j.time;
      if (Object.values(H.jogadores).filter(x => x.time === outro).length < H.cfg.tam) { j.time = outro; avisarSala(); }
    }
    if (!H.jogando) return;
    if (m.t === 'pos' && m.e) todos({ t:'pos', id:id, e:{ x:num(m.e.x, -30, 30), z:num(m.e.z, -30, 30), y:num(m.e.y, 0, 5), yaw:Number(m.e.yaw) || 0, c:m.e.c ? 1 : 0, p:Math.max(-1.4, Math.min(1.4, Number(m.e.p) || 0)), w:ARMAS_REDE.indexOf(m.e.w) >= 0 ? m.e.w : 'ak' } }, id);
    if (m.t === 'tiro' && j.vivo) todos({ t:'tiro', id:id }, id);
    if (m.t === 'nasci' && !j.vivo) {
      j.vivo = true; j.vida = 100; j.protege = Date.now() + 1500;
      todos({ t:'nasci', id:id, x:num(m.x, -30, 30), z:num(m.z, -30, 30), jogadores:H.jogadores });
    }
    if (m.t === 'acerto') {
      const v = H.jogadores[m.alvo];
      if (!v || !v.vivo || !j.vivo || v.time === j.time || Date.now() < v.protege) return;
      v.vida = Math.max(0, v.vida - num(m.dano, 0, 500));
      if (v.vida > 0) return todos({ t:'vida', id:m.alvo, vida:v.vida, de:id });
      v.vivo = false; v.d++; j.k++; H.pts[j.time]++;
      j.vida = Math.min(100, j.vida + CURA);
      todos({ t:'morte', v:m.alvo, a:id, cab:!!m.cab, jogadores:H.jogadores, pts:H.pts });
      todos({ t:'vida', id:id, vida:j.vida });
      if ((H.cfg.tam ? H.pts[j.time] : j.k) >= H.cfg.limite) { H.jogando = false; todos({ t:'fim', vencedor:H.cfg.tam ? j.time : id, jogadores:H.jogadores, pts:H.pts }); }
    }
  }
  function comecarPartida() {
    const lista = Object.values(H.jogadores);
    if (H.cfg.tam && ![0, 1].every(t => lista.some(j => j.time === t))) { $('onAviso').textContent = 'Precisa de pelo menos 1 jogador em cada time.'; return; }
    if (lista.length < 2) { $('onAviso').textContent = 'Precisa de pelo menos 2 jogadores.'; return; }
    H.pts = [0, 0, 0, 0, 0, 0]; H.jogando = true;
    lista.forEach(j => Object.assign(j, { k:0, d:0, vida:100, vivo:true, protege:Date.now() + 3000 }));
    conexoes.forEach((c, id) => c.send(estado('inicio', id)));
    paraCliente(estado('inicio', 'h'));
  }
  function enviar(m) { if (souHost) hostRecebe('h', m); else if (hostConn && hostConn.open) hostConn.send(m); }

  /* ---------- Cliente: o que cada jogador vê ---------- */
  function clienteRecebe(m) {
    if (m.t === 'erro') return desconectar(m.msg);
    if (m.t === 'tchau') return desconectar('Quem criou a sala saiu.');
    if (m.t === 'sala') {
      const primeira = !sala;
      sala = m; meuId = m.voce; codigo = m.codigo;
      desenharSala();
      if (primeira) { erro(''); ocupado(false); mostrar('telaSala'); }
      if (emPartida) desenharPlacar();
      return;
    }
    if (!sala) return;
    if (m.jogadores) sala.jogadores = m.jogadores;
    if (m.pts) sala.pts = m.pts;
    if (m.t === 'inicio') { sala = m; meuId = m.voce; return entrarNaArena(); }
    if (!emPartida) return;
    const j = sala.jogadores;
    if (m.t === 'pos' && m.id !== meuId && j[m.id] && j[m.id].vivo) {
      const s = soldadoDe(m.id);
      if (!s.alvo) s.b.g.position.set(m.e.x, m.e.y, m.e.z);
      s.alvo = m.e;
      motor().armar(s.b, m.e.w);
    }
    if (m.t === 'tiro' && soldados.has(m.id)) motor().tiroDe(soldados.get(m.id).b);
    if (m.t === 'vida') {
      if (j[m.id]) j[m.id].vida = m.vida;
      if (m.id === meuId) { const s = soldados.get(m.de); if (!morri) motor().vida(m.vida, s && s.b.g.position); }
      else if (soldados.has(m.id)) motor().vidaDe(soldados.get(m.id).b, m.vida);
    }
    if (m.t === 'morte') {
      anunciar(m);
      if (m.v === meuId) { morri = true; podeVoltar = performance.now() + 2000; motor().vida(0); motor().morrer(); }
      else derrubar(m.v);
      desenharPlacar();
    }
    if (m.t === 'nasci' && m.id !== meuId) { derrubar(m.id); const s = soldadoDe(m.id); s.b.g.position.set(m.x, 0, m.z); }
    if (m.t === 'saiu') { derrubar(m.id); }
    if (m.t === 'fim') terminar(m.vencedor);
  }
  function soldadoDe(id) {
    let s = soldados.get(id);
    if (s) return s;
    const j = sala.jogadores[id], b = motor().soldado(CORES[j.time]);
    b.id = id; b.amigo = !solo() && j.time === sala.jogadores[meuId].time;
    b.sprite.visible = b.amigo;                      // barra de vida só de quem é do seu time
    if (b.amigo) {                                   // nome em cima só de quem é do seu time
      const c = document.createElement('canvas'); c.width = 256; c.height = 48;
      const g = c.getContext('2d'); g.font = 'bold 32px Arial'; g.textAlign = 'center'; g.fillStyle = CSS_TIME[j.time]; g.fillText(j.nome, 128, 34);
      const etiqueta = b.sprite.clone();
      etiqueta.material = b.sprite.material.clone();
      etiqueta.material.map = b.sprite.material.map.clone();
      etiqueta.material.map.image = c; etiqueta.material.map.needsUpdate = true;
      etiqueta.scale.set(1.1, 0.2, 1); etiqueta.position.y = 2.3; b.g.add(etiqueta);
    }
    motor().vidaDe(b, j.vida);
    s = { b:b, alvo:null }; soldados.set(id, s);
    return s;
  }
  function derrubar(id) {
    const s = soldados.get(id);
    if (s) { motor().derrubar(s.b); soldados.delete(id); }
  }

  /* ---------- Ligação com o mapa ---------- */
  const rede = {
    acertei(b, dano, cabeca) {
      texto(innerWidth / 2 + 24, innerHeight / 2 - 40, '-' + dano + (cabeca ? ' NA CABEÇA' : ''), true);
      enviar({ t:'acerto', alvo:b.id, dano:dano, cab:cabeca });
    },
    atirei() { enviar({ t:'tiro' }); },
    placar() { desenharPlacar(); },
    sair() { sairVontade(); },
    ressurgir() {
      if (!morri || performance.now() < podeVoltar) return;
      const p = pontoLonge();
      morri = false; motor().nascer(p.x, p.z);
      enviar({ t:'nasci', x:p.x, z:p.z });
    },
    quadro(dt) {
      desdeEnvio += dt;
      if (!morri && desdeEnvio >= 0.05) { desdeEnvio = 0; enviar({ t:'pos', e:motor().eu() }); }
      soldados.forEach(function (s) {                       // movimento suave dos outros
        const a = s.alvo, g = s.b.g;
        if (!a) return;
        const k = Math.min(1, dt * 14);
        g.position.x += (a.x - g.position.x) * k; g.position.y += (a.y - g.position.y) * k; g.position.z += (a.z - g.position.z) * k;
        g.rotation.y = Math.atan2(Math.sin(a.yaw), -Math.cos(a.yaw));
        s.b.agacha = a.c; s.b.mira = a.p || 0;
      });
      const d = $('onMorte');
      d.style.display = morri && !pausado ? 'block' : 'none';
      if (morri) {
        const falta = Math.ceil((podeVoltar - performance.now()) / 1000);
        d.innerHTML = 'VOCÊ MORREU<small>' + (falta > 0 ? 'Ressurgir em ' + falta + '…' : 'Clique ou aperte ESPAÇO para ressurgir') +
          '<br>Trocar de arma: ' + ARMAS.map((a, i) => (i + 1) + ' ' + a.nome + (a.id === armaId ? ' ✔' : '')).join(' · ') + '</small>';
      }
    }
  };
  // primeiro nascimento: cada time de um lado; depois, o ponto mais longe dos inimigos
  function pontoLonge() {
    const pontos = motor().pontos();
    const inimigos = Array.from(soldados.values()).filter(s => !s.b.amigo).map(s => s.b.g.position);
    const notas = pontos.map(p => ({ p:p, n:inimigos.length ? Math.min.apply(null, inimigos.map(i => Math.hypot(i.x - p.x, i.z - p.z))) : Math.random() }));
    notas.sort((a, b) => b.n - a.n);
    return notas[Math.floor(Math.random() * Math.min(8, notas.length))].p;
  }
  function pontoInicial() {
    const eu = sala.jogadores[meuId];
    const doTime = Object.keys(sala.jogadores).filter(id => sala.jogadores[id].time === eu.time);
    const grupo = solo() ? Object.keys(sala.jogadores) : doTime;
    const lado = motor().pontos().filter(p => solo() || (eu.time === 0 ? p.l >= p.total - 3 : p.l <= 2));
    return lado[Math.floor((grupo.indexOf(meuId) + 0.5) * lado.length / grupo.length)];
  }

  function entrarNaArena() {
    soldados.clear(); emPartida = true; morri = false; desdeEnvio = 0;
    $('onFeed').innerHTML = '';
    document.body.classList.add('online');
    document.querySelectorAll('#hud .stat small').forEach((s, i) => { s.textContent = ['PLACAR', 'MATOU', 'MORREU'][i]; });
    motor().comecar(sala.cfg.mapa, rede);
    const p = pontoInicial();
    motor().nascer(p.x, p.z);
    desenharPlacar();
  }
  function limparArena() {
    emPartida = false; morri = false; soldados.clear();
    document.body.classList.remove('online');
    ['onTab', 'onMorte'].forEach(id => { $(id).style.display = 'none'; });
    document.querySelectorAll('#hud .stat small').forEach((s, i) => { s.textContent = ['ALVOS', 'ACERTOS', 'ERROS'][i]; });
    $('barra').style.width = '0';
  }
  function sairDaArena(tela) { limparArena(); motor().sair(tela); }

  function terminar(vencedor) {
    motor().encerrar();
    const ganhei = vencedor === (solo() ? meuId : sala.jogadores[meuId].time);
    const quem = solo() ? esc((sala.jogadores[vencedor] || {}).nome) : 'TIME ' + NOMES_TIME[vencedor];
    $('onVencedor').innerHTML = (ganhei ? 'VITÓRIA' : 'DERROTA') + ' <span>· ' + quem + '</span>';
    $('onFinal').innerHTML = tabela();
    sairDaArena('telaOnlineFim');
  }

  /* ---------- Placar, tabela e avisos ---------- */
  function tabela() {
    const linhas = Object.keys(sala.jogadores).map(id => Object.assign({ id:id }, sala.jogadores[id])).sort((a, b) => (solo() ? 0 : a.time - b.time) || b.k - a.k || a.d - b.d);
    return '<table class="on-tabela"><tr><th>Jogador</th><th>' + (solo() ? 'Cor' : 'Time') + '</th><th>Matou</th><th>Morreu</th></tr>' + linhas.map(j =>
      '<tr class="' + (j.id === meuId ? 'eu' : '') + '"><td style="color:' + CSS_TIME[j.time] + '">' + esc(j.nome) + '</td><td>' + NOMES_TIME[j.time] + '</td><td>' + j.k + '</td><td>' + j.d + '</td></tr>').join('') + '</table>';
  }
  function desenharPlacar() {
    if (!emPartida || !sala) return;
    const eu = sala.jogadores[meuId], pts = sala.pts;
    if (solo()) {
      const lider = Object.values(sala.jogadores).sort((a, b) => b.k - a.k)[0];
      $('onPlacar').innerHTML = 'VOCÊ ' + eu.k + ' · <span style="color:' + CSS_TIME[lider.time] + '">LÍDER: ' + esc(lider.nome) + ' ' + lider.k + '</span>' +
        '<small>cada um por si · vence quem fizer ' + sala.cfg.limite + ' abates · segure TAB para a tabela</small>';
    } else $('onPlacar').innerHTML = '<span style="color:' + CSS_TIME[0] + '">AZUL ' + pts[0] + '</span> × <span style="color:' + CSS_TIME[1] + '">' + pts[1] + ' LARANJA</span>' +
      '<small>vence com ' + sala.cfg.limite + ' · você é do time ' + NOMES_TIME[eu.time] + ' · segure TAB para a tabela</small>';
    const meusPontos = solo() ? eu.k : pts[eu.time];
    $('sAlvos').textContent = meusPontos + '/' + sala.cfg.limite;
    $('sAcertos').textContent = eu.k;
    $('sErros').textContent = eu.d;
    $('barra').style.width = (meusPontos / sala.cfg.limite * 100) + '%';
    $('onTab').innerHTML = tabela();
  }
  function anunciar(m) {
    const n = id => sala.jogadores[id] ? '<span style="color:' + CSS_TIME[sala.jogadores[id].time] + '">' + esc(sala.jogadores[id].nome) + '</span>' : '?';
    const d = criar('<div>' + n(m.a) + (m.cab ? ' 🎯 ' : ' ▸ ') + n(m.v) + '</div>');
    $('onFeed').appendChild(d);
    setTimeout(() => d.remove(), 5000);
  }
  function desenharSala() {
    $('onCodigo').textContent = codigo;
    const c = sala.cfg, lista = Object.keys(sala.jogadores).map(id => Object.assign({ id:id }, sala.jogadores[id]));
    $('onRegra').textContent = nomeModo(c) + ' · vence ' + (solo() ? 'quem' : 'o time que') + ' fizer ' + c.limite + ' abates · mapa ' + window.Mapas.lista[c.mapa].nome;
    $('onTrocarTime').style.display = solo() ? 'none' : '';
    $('onTimes').innerHTML = solo() ? '<div class="on-time" style="border-color:#f0a30a"><b style="color:#f0a30a">JOGADORES (' + lista.length + '/6)</b>' +
      lista.map(j => '<div style="color:' + CSS_TIME[j.time] + '">' + esc(j.nome) + (j.id === meuId ? ' (você)' : '') + '</div>').join('') + '</div>' : [0, 1].map(function (t) {
      const dele = lista.filter(j => j.time === t);
      return '<div class="on-time" style="border-color:' + CSS_TIME[t] + '"><b style="color:' + CSS_TIME[t] + '">TIME ' + NOMES_TIME[t] + ' (' + dele.length + '/' + c.tam + ')</b>' +
        dele.map(j => '<div>' + esc(j.nome) + (j.id === meuId ? ' (você)' : '') + '</div>').join('') + '</div>';
    }).join('');
    $('onComecar').style.display = souHost ? '' : 'none';
    $('onAviso').textContent = souHost ? '' : 'Esperando quem criou a sala começar…';
  }

  /* ---------- Botões e teclas ---------- */
  card.onclick = function () {
    if (!motor()) return;
    $('onMapa').innerHTML = opcoes(window.Mapas.lista.map((m, i) => [i, m.nome]), 0);
    $('onArma').innerHTML = opcoes(ARMAS.map(a => [a.id, a.nome]), armaId);
    if (!$('onNome').value) $('onNome').value = (($('usuarioNome') && $('usuarioNome').textContent) || '').trim().slice(0, 16);
    erro(''); ocupado(false); mostrar('telaOnline');
    $('onLista').innerHTML = '<div class="on-vazio">Procurando salas…</div>';
    listarSalas();
  };
  $('onAtualizar').onclick = function () { $('onLista').innerHTML = '<div class="on-vazio">Procurando salas…</div>'; listarSalas(); };
  $('onVoltar').onclick = function () { desligar(); mostrar('telaModo'); };
  $('onCriar').onclick = criarSala;
  $('onEntrar').onclick = entrarSala;
  $('onArma').onchange = function () { trocarArmaPorId(this.value); };
  $('onTrocarTime').onclick = () => enviar({ t:'time' });
  $('onComecar').onclick = () => { if (souHost) comecarPartida(); };
  $('onSair').onclick = () => { sairVontade(); };
  $('onSairFim').onclick = () => { sairVontade(); mostrar('telaModo'); };
  $('onRevanche').onclick = () => { if (sala) { $('onArma').value = armaId; desenharSala(); mostrar('telaSala'); } else mostrar('telaOnline'); };

  addEventListener('keydown', function (e) {
    if (!emPartida) return;
    if (e.code === 'Tab') { e.preventDefault(); $('onTab').innerHTML = tabela(); $('onTab').style.display = 'block'; }
    if (!morri || pausado) return;
    if (e.code === 'Space' && !e.repeat) rede.ressurgir();
    const n = /^Digit([1-6])$/.exec(e.code);
    if (n) { trocarArmaPorId(ARMAS[n[1] - 1].id); if (window.Municao) window.Municao.resetar(); }
  });
  addEventListener('keyup', function (e) { if (e.code === 'Tab') $('onTab').style.display = 'none'; });
})();
