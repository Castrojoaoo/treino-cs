/* =====================================================
   SONS DAS ARMAS (vem depois do armas.js)
   Cada som é calculado por código em camadas: estalo, explosão,
   grave, mecanismo e eco.
   ===================================================== */

// Se quiser usar um áudio seu, coloque o arquivo na pasta e escreva aqui.
// Exemplo: const ARQUIVOS_DE_SOM = { ak: 'ak.mp3', awp: 'awp.mp3' };
const ARQUIVOS_DE_SOM = {};

const SONS = {
  // estalo | explosão: brilho e queda | grave: Hz e força | eco | mecanismo [segundos, Hz, força]
  ak:     { dur:0.75, estalo:0.9,  brilho:5200, queda:0.055, grave:105, forcaGrave:1.0,  eco:0.22, caudaEco:0.16, mec:[[0.045,2300,0.20],[0.075,1500,0.16]], volume:0.95 },
  m4:     { dur:0.65, estalo:1.0,  brilho:7200, queda:0.042, grave:135, forcaGrave:0.7,  eco:0.18, caudaEco:0.13, mec:[[0.040,3300,0.18],[0.065,2400,0.12]], volume:0.85 },
  awp:    { dur:1.90, estalo:1.0,  brilho:4200, queda:0.140, grave:62,  forcaGrave:1.5,  eco:0.42, caudaEco:0.55, mec:[[0.270,1700,0.30],[0.330,2600,0.22],[0.430,1200,0.30]], volume:1.00 },
  glock:  { dur:0.45, estalo:0.85, brilho:6000, queda:0.030, grave:165, forcaGrave:0.55, eco:0.12, caudaEco:0.09, mec:[[0.035,3600,0.20]], volume:0.75 },
  usp:    { dur:0.30, estalo:0.12, brilho:1900, queda:0.028, grave:120, forcaGrave:0.30, eco:0.04, caudaEco:0.05, mec:[[0.022,3000,0.30],[0.055,2100,0.22]], volume:0.55 },
  deagle: { dur:1.10, estalo:1.0,  brilho:3900, queda:0.090, grave:78,  forcaGrave:1.3,  eco:0.30, caudaEco:0.28, mec:[[0.085,2000,0.20]], volume:1.00 }
};

/* calcula as amostras de um tiro */
function sintetizarTiro(p, taxa) {
  const n = Math.floor(p.dur * taxa);
  const s = new Float32Array(n);
  const ruido = () => Math.random() * 2 - 1;
  const coef = hz => 1 - Math.exp(-2 * Math.PI * hz / taxa);
  let a = 0, b = 0, e1 = 0, e2 = 0, fase = 0, ant = 0;
  for (let i = 0; i < n; i++) {
    const t = i / taxa;
    const r = ruido();
    // estalo: os primeiros milissegundos, bem agudo
    let v = (r - ant) * p.estalo * Math.exp(-t / 0.0035);
    ant = r;
    // explosão: ruído que vai ficando abafado
    const k = coef(p.brilho * Math.exp(-t / (p.queda * 2.5)) + 250);
    a += k * (ruido() - a); b += k * (a - b);
    v += b * 2.6 * Math.exp(-t / p.queda);
    // pancada grave que desce de tom
    fase += 2 * Math.PI * p.grave * (0.45 + 1.4 * Math.exp(-t / 0.025)) / taxa;
    v += Math.sin(fase) * p.forcaGrave * Math.exp(-t / (p.queda * 1.3)) * Math.min(1, t / 0.0015);
    v = Math.tanh(v * 1.9);                       // saturação, como um microfone perto da arma
    // eco do ambiente
    e1 += coef(1400) * (ruido() - e1); e2 += coef(160) * (e1 - e2);
    v += (e1 - e2) * p.eco * 2.2 * Math.exp(-t / p.caudaEco) * Math.min(1, t / 0.02);
    s[i] = v;
  }
  // peças de metal se mexendo (ferrolho)
  p.mec.forEach(function (m) {
    const ini = Math.floor(m[0] * taxa);
    for (let i = ini; i < n && i < ini + taxa * 0.03; i++) {
      const t = (i - ini) / taxa;
      s[i] += (Math.sin(2 * Math.PI * m[1] * t) * 0.6 + Math.sin(2 * Math.PI * m[1] * 1.73 * t) * 0.3 + ruido() * 0.5) * m[2] * Math.exp(-t / 0.006);
    }
  });
  let pico = 0;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(s[i]));
  const fim = Math.floor(taxa * 0.03);
  for (let i = 0; i < n; i++) s[i] *= (0.92 / pico) * Math.min(1, (n - i) / fim);
  return s;
}

(function () {
  const prontos = {};        // 3 variações de cada arma, para a rajada não soar repetida
  const gravados = {};       // áudios listados em ARQUIVOS_DE_SOM
  let saidaSom = null;

  window.tocarArma = window.tocarTiro = function (forcar) {
    if ((!cfg.som && !forcar) || cfg.vol <= 0) return;
    try {
      const c = pegarCtx();
      const id = SONS[armaId] ? armaId : 'ak';
      const p = SONS[id];
      if (!saidaSom) {
        saidaSom = c.createDynamicsCompressor();     // evita estourar na rajada
        saidaSom.threshold.value = -10; saidaSom.ratio.value = 6;
        saidaSom.attack.value = 0.002; saidaSom.release.value = 0.12;
        saidaSom.connect(c.destination);
        Object.keys(ARQUIVOS_DE_SOM).forEach(function (nome) {
          fetch(ARQUIVOS_DE_SOM[nome])
            .then(r => r.arrayBuffer())
            .then(d => c.decodeAudioData(d))
            .then(buf => { gravados[nome] = buf; })
            .catch(e => console.warn('Não abri o áudio de ' + nome, e));
        });
      }
      if (!prontos[id]) {
        prontos[id] = [0, 1, 2].map(function () {
          const amostras = sintetizarTiro(p, c.sampleRate);
          const buf = c.createBuffer(1, amostras.length, c.sampleRate);
          buf.getChannelData(0).set(amostras);
          return buf;
        });
      }
      const fonte = c.createBufferSource();
      fonte.buffer = gravados[id] || prontos[id][Math.floor(Math.random() * 3)];
      fonte.playbackRate.value = 0.97 + Math.random() * 0.06;
      const ganho = c.createGain();
      ganho.gain.value = Math.pow(cfg.vol / 100, 1.5) * p.volume;
      fonte.connect(ganho); ganho.connect(saidaSom);
      fonte.start();
    } catch (e) { console.warn('Som', e); }
  };
})();
