/* =====================================================
   MUNIÇÃO E RECARGA como no CS2, e mira da AWP na Mira Livre.
   Vem depois do extras.js. R recarrega. O pente é jogado fora
   junto com as balas que sobraram nele.
   ===================================================== */
(function () {
  // pente = balas no pente | reserva = pentes guardados | tempo = segundos para recarregar
  const TABELA = {
    ak:     { pente:30, reserva:3, tempo:2.4 },
    m4:     { pente:30, reserva:4, tempo:3.1 },
    awp:    { pente:5,  reserva:2, tempo:3.7 },
    glock:  { pente:20, reserva:3, tempo:2.3 },
    usp:    { pente:12, reserva:2, tempo:2.2 },
    deagle: { pente:7,  reserva:3, tempo:2.2 }
  };
  const dados = () => TABELA[armaId] || TABELA.ak;

  let doCS = false;
  try { doCS = localStorage.getItem('cs-reserva') === 'cs'; } catch (e) {}
  let balas = 30, pentes = 3, recarga = 0;      // recarga = segundos que faltam

  const css = document.createElement('style');
  css.textContent = `
    #municao { position:fixed; right:26px; bottom:20px; z-index:20; display:none; pointer-events:none; text-align:right;
      color:#fff; font-weight:900; text-shadow:0 2px 6px #000; font-family:inherit; }
    #municao b { font-size:46px; } #municao span { font-size:22px; color:#c9d3df; margin-left:8px; }
    #municao small { display:block; font-size:14px; letter-spacing:2px; color:#f0a30a; }
    #municao.pouca b { color:#e74c3c; }
    #arma3d { transition:transform .25s ease; }
    body.recarregando #arma3d { transform:translate(3vw, 22vh) rotate(9deg); }
    .op-municao { display:flex; gap:8px; align-items:center; justify-content:center; flex-wrap:wrap; margin-bottom:12px; color:#8b98a8; font-size:13px; }
  `;
  document.head.appendChild(css);

  const hud = document.createElement('div');
  hud.id = 'municao';
  document.body.appendChild(hud);

  function desenhar() {
    if (window.comFaca) { hud.innerHTML = '<b>FACA</b><small>1 = ARMA</small>'; hud.classList.remove('pouca'); return; }
    hud.innerHTML = '<b>' + balas + '</b><span>/ ' + (doCS ? pentes * dados().pente : '∞') + '</span><small>' +
      (recarga > 0 ? 'RECARREGANDO…' : balas === 0 && doCS && pentes === 0 ? 'SEM MUNIÇÃO' : 'R = RECARREGAR') + '</small>';
    hud.classList.toggle('pouca', balas <= Math.ceil(dados().pente * 0.2));
  }

  function clique(freq, quando, forca) {
    if (!cfg.som || cfg.vol <= 0) return;
    try {
      const c = pegarCtx(), t = c.currentTime + quando;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      const n = c.createBufferSource(); n.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2;
      const g = c.createGain(); g.gain.value = Math.pow(cfg.vol / 100, 1.5) * forca;
      n.connect(f); f.connect(g); g.connect(c.destination); n.start(t);
    } catch (e) {}
  }

  function resetar() {
    balas = dados().pente; pentes = dados().reserva; recarga = 0;
    document.body.classList.remove('recarregando');
    desenhar();
  }

  function recarregar() {
    if (window.comFaca || !rodando || pausado || recarga > 0 || balas >= dados().pente || (doCS && pentes === 0)) return;
    recarga = dados().tempo;
    if (zoom > 1) { zoom = 1; atualizarLuneta(); }
    document.body.classList.add('recarregando');
    clique(900, 0.15, 1.2);                      // tira o pente
    clique(1400, recarga * 0.55, 1.4);           // encaixa o novo
    clique(2600, recarga * 0.82, 1.2);           // puxa o ferrolho
    desenhar();
  }

  let antes = performance.now();
  (function quadro() {
    requestAnimationFrame(quadro);
    const agora = performance.now(), dt = Math.min(0.1, (agora - antes) / 1000);
    antes = agora;
    hud.style.display = (rodando && !pausado) ? 'block' : 'none';
    if (!rodando) { recarga = 0; document.body.classList.remove('recarregando'); return; }
    if (pausado || recarga <= 0) return;
    recarga -= dt;
    if (recarga <= 0) {
      recarga = 0; balas = dados().pente; if (doCS) pentes--;
      document.body.classList.remove('recarregando');
      desenhar();
    }
  })();

  // trava o tiro sem bala ou durante a recarga (vale também para a rajada automática)
  addEventListener('mousedown', function (e) {
    if (window.comFaca || e.button !== 0 || !rodando || pausado || !cliqueNoJogo(e)) return;
    if (recarga > 0 || balas <= 0) {
      e.stopImmediatePropagation(); e.preventDefault();
      if (recarga <= 0 && e.isTrusted) { clique(3200, 0, 0.8); recarregar(); }
    }
  }, true);

  addEventListener('keydown', function (e) { if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) recarregar(); });

  const atirarBase = atirar;
  window.atirar = function () {
    atirarBase();
    if (!rodando) return;
    balas = Math.max(0, balas - 1);
    desenhar();
    if (balas === 0) setTimeout(recarregar, 250);
  };

  const prepararBase = prepararPartida;
  window.prepararPartida = function () { resetar(); prepararBase(); };

  /* ---------- Escolha da reserva ---------- */
  function opcao() {
    const d = document.createElement('div');
    d.className = 'op-municao';
    function montar() {
      d.innerHTML = '<span>Pentes de reserva:</span>';
      [[false, '∞ Treino'], [true, 'Igual ao CS']].forEach(function (o) {
        const b = document.createElement('button');
        b.className = 'extra-op' + (doCS === o[0] ? ' sel' : '');
        b.textContent = o[1];
        b.onclick = function () {
          doCS = o[0];
          try { localStorage.setItem('cs-reserva', doCS ? 'cs' : 'treino'); } catch (e) {}
          document.querySelectorAll('.op-municao').forEach(x => x._montar());
        };
        d.appendChild(b);
      });
    }
    d._montar = montar; montar();
    return d;
  }
  $('btnComecar').parentNode.before(opcao());
  // trocar de arma interrompe a recarga, como no CS
  function cancelar() { recarga = 0; document.body.classList.remove('recarregando'); desenhar(); }
  window.Municao = { resetar:resetar, opcao:opcao, cancelar:cancelar };

  /* ---------- AWP na Mira Livre: mostra a mira, porque ali não tem luneta ---------- */
  const lunetaBase = atualizarLuneta;
  window.atualizarLuneta = function () {
    lunetaBase();
    if (modo === 'livre') mira.style.visibility = 'visible';
  };
  atualizarLuneta();
})();
