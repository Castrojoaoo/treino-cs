/* =====================================================
   MAPAS em 3D, andando com WASD (inspirados no CS, desenho próprio).
   Para desligar, apague a linha do mapas.js no index.html.
   ===================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { criarSoldado, armar, animar, partesAtingiveis } from './boneco.js';
import { prepararRender, medirDesempenho, iluminar, materiais, enfeitar } from './cenario.js';

const CEL = 3;                 // cada letra do mapa é um quadrado de 3 metros
const META_BONECOS = 20;       // derrube 20 para terminar

/* # parede   C caixa alta   c caixa baixa   S você começa aqui   . chão */
const MAPAS = [
  { id:'areia', nome:'AREIA', icone:'🏜️', texto:'Inspirado na Dust: corredor longo, portas duplas e caixas.',
    ceu:0x9cc4e8, chao:0xc9ad7a, parede:'#c2a46f', junta:'#8f754a', caixa:'#8a6a3b',
    grade:[
      '###############',
      '#.....#.......#',
      '#.C...#..cc...#',
      '#.....#.......#',
      '#..#......#C..#',
      '#..#..C...#...#',
      '#..#......#...#',
      '##.####.###.###',
      '#......c......#',
      '#.cC.......C..#',
      '#.....##......#',
      '#..C..##..c...#',
      '#...S.........#',
      '###############'] },
  { id:'praca', nome:'PRAÇA', icone:'🕌', texto:'Inspirado na Mirage: praça aberta, pilares e passagens laterais.',
    ceu:0xbfd8ee, chao:0xb9a58a, parede:'#d8c7a3', junta:'#a89572', caixa:'#5f7f8c',
    grade:[
      '###############',
      '#....#...#....#',
      '#.cc.......C..#',
      '#....#...#....#',
      '##.###...###.##',
      '#.............#',
      '#..#..C.c..#..#',
      '#.............#',
      '#..#..c.C..#..#',
      '#.............#',
      '##.###...###.##',
      '#....C.....c..#',
      '#......S......#',
      '###############'] },
  { id:'vila', nome:'VILA', icone:'🏘️', texto:'Inspirado na Inferno: becos estreitos, curvas e pouco espaço.',
    ceu:0xa9bfd6, chao:0x8d8378, parede:'#b5654a', junta:'#7a3f2d', caixa:'#7b5a34',
    grade:[
      '###############',
      '#......##.....#',
      '#.##.c.##..C..#',
      '#.##........#.#',
      '#.....###.##..#',
      '###.#.....##.##',
      '#...#..C......#',
      '#.c.####.###..#',
      '#.........#...#',
      '#.###.##..#.c.#',
      '#.###.##......#',
      '#..C.....###..#',
      '#....S........#',
      '###############'] }
];

// inimigos: reacao = segundos até atirar | cad = intervalo entre tiros | chance = chance de acertar
const NIVEL = {
  facil:   { nome:'Fácil',   reacao:1.2, cad:0.85, chance:0.35, dano:7 },
  medio:   { nome:'Médio',   reacao:0.8, cad:0.6,  chance:0.5,  dano:11 },
  dificil: { nome:'Difícil', reacao:0.5, cad:0.42, chance:0.65, dano:16 }
};
const CURA = 15;               // vida que volta a cada inimigo abatido

// vida e dano como no CS2: boneco tem 100 de vida
const DANO = {
  ak:     { sem:36,  com:27,  cabSem:144, cabCom:111 },
  m4:     { sem:33,  com:23,  cabSem:132, cabCom:92 },
  awp:    { sem:115, com:112, cabSem:460, cabCom:448 },
  glock:  { sem:30,  com:14,  cabSem:120, cabCom:56 },
  usp:    { sem:35,  com:17,  cabSem:140, cabCom:70 },
  deagle: { sem:53,  com:49,  cabSem:206, cabCom:192 }
};
const PASSO = { faca:5.3, ak:4.1, m4:4.3, awp:3.8, glock:4.6, usp:4.6, deagle:4.4 };          // metros por segundo
const COICE = { ak:0.016, m4:0.012, awp:0.05, glock:0.01, usp:0.008, deagle:0.04 }; // radianos por tiro

function extras() {
  if (rede) return { colete:true, recuo:true };     // online: igual para todos
  let o = { colete:true, recuo:true };
  try { Object.assign(o, JSON.parse(localStorage.getItem('cs-extras') || '{}')); } catch (e) {}
  return o;
}

/* ---------- Telas e menu ---------- */
const css = document.createElement('style');
css.textContent = `
  #mapa3d { position:fixed; left:0; top:0; width:100vw; height:100vh; z-index:1; display:none; }
  #jogo .acerto { z-index:3; }
  body.no-mapa #btnPausa, body.no-mapa #btnRankEsq { visibility:hidden; }
  #telaMapas, #telaMapaFim { justify-content:safe center; }
  .modos .modo-card.mapa-card { max-width:230px; }
  #minhaVida { position:fixed; left:26px; bottom:24px; z-index:20; display:none; pointer-events:none; color:#fff; font-weight:900; text-shadow:0 2px 6px #000; }
  body.no-mapa.jogando #minhaVida { display:block; }
  #minhaVida b { font-size:42px; margin-right:10px; }
  #minhaVida div { display:inline-block; width:220px; height:16px; background:#111; border:2px solid #000; border-radius:4px; }
  #minhaVida i { display:block; height:100%; border-radius:2px; }
  #dano { position:fixed; inset:0; z-index:8; pointer-events:none; opacity:0; box-shadow:inset 0 0 140px 50px rgba(200,0,0,.85); }
  #direcao { position:fixed; left:50%; top:50%; width:0; height:0; z-index:9; pointer-events:none; opacity:0; }
  #direcao i { position:absolute; left:-45px; top:-150px; width:90px; height:14px; border-top:8px solid #ff3b30; border-radius:50% 50% 0 0; }
`;
document.head.appendChild(css);

function criar(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

const cardModo = criar('<div class="modo-card" id="modoMapas"><div class="modo-icone">🗺️</div><h3>MAPAS (WASD)</h3><p>Ande pelo mapa em primeira pessoa e derrube os bonecos, como no CS.</p></div>');
document.querySelector('#telaModo .modos').appendChild(cardModo);

document.body.appendChild(criar('<div class="tela" id="telaMapas"><h1 class="titulo pequeno">ESCOLHA O <span>MAPA</span></h1>' +
  '<p class="sub">WASD anda · Shift anda devagar · C agacha · R recarrega · botão direito usa a luneta da AWP · Esc pausa<br>Pare de andar antes de atirar: andando, o tiro espalha.</p>' +
  '<div class="modos" id="listaMapas"></div>' +
  '<div id="mapaArma" style="margin-bottom:12px">Arma: <select class="campo-sel" id="selArmaMapa"></select></div>' +
  '<button class="btn sec peq" id="btnVoltarMapas">← Voltar</button></div>'));
document.body.appendChild(criar('<div class="tela" id="telaMapaPausa"><h1 class="titulo">PAUSADO</h1><p class="sub">O jogo está parado</p>' +
  '<button class="btn" id="mapaContinuar">CONTINUAR</button><button class="btn sec" id="mapaReiniciar">REINICIAR</button><button class="btn sec" id="mapaSair">VOLTAR AO MENU</button></div>'));
document.body.appendChild(criar('<div class="tela" id="telaMapaFim"><h1 class="titulo">MAPA <span>LIMPO</span></h1><p class="sub" id="mapaResumo"></p>' +
  '<div><button class="btn" id="mapaDenovo">JOGAR DE NOVO</button><button class="btn sec" id="mapaOutro">OUTRO MAPA</button></div></div>'));
if (window.Municao) $('selArmaMapa').parentNode.after(window.Municao.opcao());
$('mapaArma').insertAdjacentHTML('beforeend', ' &nbsp; Inimigos: <select class="campo-sel" id="selNivelMapa">' +
  Object.keys(NIVEL).map(k => '<option value="' + k + '">' + NIVEL[k].nome + '</option>').join('') + '</select>');
document.body.appendChild(criar('<div id="minhaVida"><b></b><div><i></i></div></div>'));
document.body.appendChild(criar('<div id="dano"></div>'));
document.body.appendChild(criar('<div id="direcao"><i></i></div>'));

/* ---------- Cena 3D ---------- */
let renderer = null, cena, camera, solidos = [], caixas = [], livres = [], bonecos = [], marcas = [];
let grade, mapa = null, inicioSpawn;
const pos = new THREE.Vector3(), vel = new THREE.Vector3(), teclas = {};
let olho = 1.6, coice = 0, ultimoTiro = 0, passoSom = 0;
let vida = 100, altura = 0, subida = 0, comFaca = false, golpe = 0, ultimaFacada = 0, ultimaTroca = 0, nivelIni = NIVEL.facil;
let cenaMao = null, cameraMao = null, faca3d = null;
let rede = null, morto = false;      // usados pelo modo online (online.js)
let abatidos = 0, criadosB = 0, disparos = 0, acertosT = 0, cabecas = 0, tempoJogo = 0, antes = 0, rodada = 0;

const mundoX = c => (c - grade[0].length / 2 + 0.5) * CEL;
const mundoZ = l => (l - grade.length / 2 + 0.5) * CEL;

function textura(fundo, linha, tipo) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = fundo; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)'; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  g.strokeStyle = linha; g.lineWidth = tipo === 'caixa' ? 12 : 3;
  if (tipo === 'caixa') { g.strokeRect(6, 6, 116, 116); g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.stroke(); }
  else if (tipo === 'parede') for (let y = 0; y <= 128; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y);
    for (let x = (y / 32) % 2 ? 32 : 0; x <= 128; x += 64) { g.moveTo(x, y); g.lineTo(x, y + 32); }
    g.stroke();
  } else g.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bloco(x, z, lado, alt, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(lado, alt, lado), material);
  m.position.set(x, alt / 2, z); m.castShadow = m.receiveShadow = true; cena.add(m); solidos.push(m);
  caixas.push({ x0:x - lado / 2, x1:x + lado / 2, z0:z - lado / 2, z1:z + lado / 2, alt:alt });
}

function montarMapa(m) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias:true });
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    prepararRender(renderer);
    renderer.domElement.id = 'mapa3d';
    jogo.appendChild(renderer.domElement);
  }
  mapa = m; grade = m.grade;
  cena = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 200);
  camera.rotation.order = 'YXZ';
  iluminar(cena, m);

  solidos = []; caixas = []; livres = []; bonecos = []; marcas = [];
  const mats = materiais(m), matParede = mats.parede, matCaixa = mats.caixa;
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(grade[0].length * CEL, grade.length * CEL), mats.chao([grade[0].length, grade.length]));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao); solidos.push(chao);

  grade.forEach(function (linha, l) {
    for (let c = 0; c < linha.length; c++) {
      const ch = linha[c], x = mundoX(c), z = mundoZ(l);
      if (ch === '#') bloco(x, z, CEL, 4.2, matParede);
      else if (ch === 'C') bloco(x, z, 2.3, 2.1, matCaixa);
      else if (ch === 'c') bloco(x, z, 1.8, 1.05, matCaixa);
      else { livres.push({ c:c, l:l }); if (ch === 'S') inicioSpawn = { x:x, z:z }; }
    }
  });
  enfeitar(cena, m, grade, CEL, mundoX, mundoZ);
}

/* ---------- Bonecos ---------- */
let brilho = null;
function clarao() {                                  // clarão do tiro
  if (!brilho) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,230,1)'); r.addColorStop(0.3, 'rgba(255,200,60,.9)'); r.addColorStop(1, 'rgba(255,120,0,0)');
    x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    brilho = new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), blending:THREE.AdditiveBlending, depthWrite:false });
  }
  const s = new THREE.Sprite(brilho); s.scale.set(0.42, 0.42, 1); s.visible = false;
  return s;
}
function barraVida(b) {
  const g = b.tela.getContext('2d');
  g.clearRect(0, 0, 128, 20);
  g.fillStyle = '#111'; g.fillRect(0, 0, 128, 20);
  g.fillStyle = b.vida > 60 ? '#2ecc71' : b.vida > 30 ? '#f0c40a' : '#e74c3c';
  g.fillRect(3, 3, 122 * b.vida / 100, 14);
  b.sprite.material.map.needsUpdate = true;
}
function criarBoneco(cor) {
  const colete = extras().colete;
  // nasce longe de você
  const longe = livres.filter(p => Math.hypot(mundoX(p.c) - pos.x, mundoZ(p.l) - pos.z) > 11 &&
    !bonecos.some(b => Math.hypot(mundoX(p.c) - b.g.position.x, mundoZ(p.l) - b.g.position.z) < 3));
  const onde = longe[Math.floor(Math.random() * longe.length)] || livres[0];
  const rig = criarSoldado(cor || (colete ? 0x8a3a2c : 0xb03a2e), colete), g = rig.g;
  armar(rig, 'ak');
  const fogo = clarao();
  fogo.position.set(...rig.boca); rig.cima.add(fogo);
  const tela = document.createElement('canvas'); tela.width = 128; tela.height = 20;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(tela), toneMapped:false }));
  sprite.scale.set(0.72, 0.11, 1); sprite.position.y = 2.1; g.add(sprite);
  g.position.set(mundoX(onde.c), 0, mundoZ(onde.l));
  cena.add(g);
  const b = { g:g, rig:rig, tela:tela, sprite:sprite, vida:100, caminho:[], espera:0.4 + Math.random(), cel:onde, morto:0, fogo:fogo, visto:0, prox:0, clarao:0, agacha:0, mira:0 };
  barraVida(b); bonecos.push(b); criadosB++;
  return b;
}

// caminho de um quadrado livre até outro (busca em largura)
function caminho(de, ate) {
  const chave = p => p.c + ',' + p.l;
  const mapaLivre = new Map(livres.map(p => [chave(p), p]));
  const veio = new Map([[chave(de), null]]);
  const fila = [de];
  while (fila.length) {
    const p = fila.shift();
    if (p.c === ate.c && p.l === ate.l) break;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      const k = (p.c + d[0]) + ',' + (p.l + d[1]);
      if (mapaLivre.has(k) && !veio.has(k)) { veio.set(k, p); fila.push(mapaLivre.get(k)); }
    });
  }
  const volta = [];
  for (let p = veio.has(chave(ate)) ? ate : null; p && veio.get(chave(p)); p = veio.get(chave(p))) volta.unshift(p);
  return volta;
}

function moverBonecos(dt) {
  bonecos.slice().forEach(function (b) {
    if (b.morto) {
      b.morto += dt;
      b.rig.pernas.forEach((p, i) => { p.joelho.rotation.x = Math.min(1.1, b.morto * 3) * (i ? 0.6 : 1); });
      b.g.rotation.x = -Math.min(1, b.morto * 4) * Math.PI / 2;
      if (b.morto > 0.9) { cena.remove(b.g); bonecos.splice(bonecos.indexOf(b), 1); }
      return;
    }
    const g = b.g.position;
    animar(b.rig, dt, b.agacha, b.mira);
    if (b.clarao > 0) { b.clarao -= dt; if (b.clarao <= 0) b.fogo.visible = false; }
    if (rede || !rodando) return;
    if (meVe(b)) {                        // viu você: para, vira e atira
      b.g.rotation.y = Math.atan2(pos.x - g.x, pos.z - g.z);
      b.visto += dt;
      if (b.visto >= nivelIni.reacao) {
        b.prox -= dt;
        if (b.prox <= 0) { b.prox = nivelIni.cad * (0.8 + Math.random() * 0.5); atiraEmMim(b); }
      }
      return;
    }
    b.visto = 0; b.prox = 0;
    if (b.caminho.length) {
      const p = b.caminho[0], dx = mundoX(p.c) - g.x, dz = mundoZ(p.l) - g.z, d = Math.hypot(dx, dz);
      const anda = 2.4 * dt;
      if (d <= anda) { g.x += dx; g.z += dz; b.cel = p; b.caminho.shift(); if (!b.caminho.length) b.espera = 0.8 + Math.random() * 1.8; }
      else { g.x += dx / d * anda; g.z += dz / d * anda; b.g.rotation.y = Math.atan2(dx, dz); }
    } else {
      b.g.rotation.y = Math.atan2(pos.x - g.x, pos.z - g.z);     // parado, olha para você
      b.espera -= dt;
      if (b.espera <= 0) {
        const perto = livres.filter(p => Math.abs(p.c - b.cel.c) + Math.abs(p.l - b.cel.l) <= 5);
        b.caminho = caminho(b.cel, perto[Math.floor(Math.random() * perto.length)]);
        b.espera = 0.5;
      }
    }
  });
  const vivos = bonecos.filter(b => !b.morto).length;
  if (!rede && vivos < 3 && criadosB < META_BONECOS) criarBoneco();
}

/* ---------- Inimigos atirando e sua vida ---------- */
const visao = new THREE.Raycaster();
function meVe(b) {
  if (tempoJogo < 2) return false;                       // um respiro no começo
  const de = new THREE.Vector3(b.g.position.x, 1.6, b.g.position.z);
  const ate = new THREE.Vector3(pos.x, altura + olho - 0.05, pos.z);
  const dir = ate.sub(de), dist = dir.length();
  if (dist > 30) return false;
  visao.set(de, dir.normalize()); visao.far = dist;
  return visao.intersectObjects(solidos, false).length === 0;
}
function somInimigo(dist) {
  if (!cfg.som || cfg.vol <= 0) return;
  try {
    const c = pegarCtx(), t = c.currentTime;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.22), c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const n = c.createBufferSource(); n.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 4000 - dist * 120);
    const g = c.createGain(); g.gain.value = Math.pow(cfg.vol / 100, 1.5) * Math.max(0.15, 0.7 - dist / 45);
    n.connect(f); f.connect(g); g.connect(c.destination); n.start(t);
  } catch (e) {}
}
function mostrarVida() {
  const v = $('minhaVida');
  v.querySelector('b').textContent = '✚ ' + vida;
  v.querySelector('i').style.width = vida + '%';
  v.querySelector('i').style.background = vida > 60 ? '#2ecc71' : vida > 30 ? '#f0c40a' : '#e74c3c';
}
function piscar(el, forca) { el.animate([{ opacity:forca }, { opacity:0 }], { duration:500 }); }
function atiraEmMim(b) {
  const dx = b.g.position.x - pos.x, dz = b.g.position.z - pos.z, dist = Math.hypot(dx, dz);
  b.fogo.visible = true; b.clarao = 0.06; b.rig.coice = 1;
  somInimigo(dist);
  let chance = nivelIni.chance * Math.max(0.35, Math.min(1, 1.2 - dist / 35));
  if (Math.hypot(vel.x, vel.z) > 2.5 || altura > 0.1) chance *= 0.6;      // mexendo você é mais difícil de acertar
  if (Math.random() > chance) return;
  vida = Math.max(0, vida - nivelIni.dano);
  mostrarVida();
  $('direcao').style.transform = 'rotate(' + (Math.atan2(dx, -dz) - yaw) + 'rad)';
  piscar($('direcao'), 1); piscar($('dano'), 0.8);
  if (vida <= 0) fim(true);
}

/* ---------- Faca ---------- */
function montarFaca() {
  cenaMao = new THREE.Scene();
  cameraMao = new THREE.PerspectiveCamera(55, 1, 0.01, 10);
  cenaMao.add(new THREE.HemisphereLight(0xffffff, 0x554433, 2));
  const sol = new THREE.DirectionalLight(0xffffff, 1.4); sol.position.set(-1, 2, 1); cenaMao.add(sol);
  faca3d = new THREE.Group();
  const lamina = new THREE.Shape();
  [[0, -0.022], [0.19, -0.022], [0.27, 0.012], [0.2, 0.028], [0.11, 0.02], [0, 0.022]]
    .forEach((p, i) => lamina[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
  const metal = new THREE.MeshStandardMaterial({ color:0xc7ccd4, metalness:0.5, roughness:0.35 });
  const l = new THREE.Mesh(new THREE.ExtrudeGeometry(lamina, { depth:0.008, bevelEnabled:false }), metal);
  faca3d.add(l);
  const cor = c => new THREE.MeshLambertMaterial({ color:c });
  const caixa = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cor(c)); m.position.set(x, y, z); faca3d.add(m); };
  caixa(0.018, 0.075, 0.03, 0x2a2d33, -0.008, 0, 0.004);        // guarda
  caixa(0.13, 0.038, 0.03, 0x1b1d21, -0.08, 0, 0.004);          // cabo
  caixa(0.085, 0.07, 0.066, 0x2f333a, -0.085, -0.006, 0.004);   // luva
  const manga = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.17, 4, 12), cor(0x5c6e48));
  manga.position.set(-0.235, -0.03, 0.02); manga.rotation.z = 1.42; faca3d.add(manga);        // manga
  cenaMao.add(faca3d);
}
/* quadros da animação: [momento de 0 a 1, x, y, z, giro x, giro y, giro z] */
const PARADA = [0.2, -0.17, -0.5, 0.25, 0.5, 0.85];
const GOLPES = {
  corteA:  { dur:0.4,  q:[[0, ...PARADA], [0.22, 0.33, -0.03, -0.46, 0.1, 0.2, 1.7], [0.5, -0.12, -0.17, -0.5, 0.6, 1.7, -0.35], [0.68, -0.14, -0.2, -0.5, 0.6, 1.8, -0.5], [1, ...PARADA]] },
  corteB:  { dur:0.4,  q:[[0, ...PARADA], [0.25, -0.12, -0.06, -0.46, 0.1, 2.0, 1.1], [0.55, 0.3, -0.2, -0.52, 0.5, 0.1, -0.25], [0.7, 0.33, -0.23, -0.52, 0.5, 0, -0.3], [1, ...PARADA]] },
  estocada:{ dur:0.75, q:[[0, ...PARADA], [0.32, 0.28, -0.13, -0.3, 0.05, 1.35, 0.35], [0.48, 0.05, -0.08, -0.82, 0, 1.62, 0.08], [0.66, 0.05, -0.085, -0.8, 0, 1.62, 0.08], [1, ...PARADA]] }
};
let golpeAtual = null, vezCorte = false;
function quadroDoGolpe() {
  if (!golpeAtual) return PARADA;
  const g = GOLPES[golpeAtual], u = (performance.now() - ultimaFacada) / 1000 / g.dur;
  if (u >= 1) { golpeAtual = null; return PARADA; }
  let k = 0; while (u > g.q[k + 1][0]) k++;
  const a = g.q[k], b = g.q[k + 1];
  let f = (u - a[0]) / (b[0] - a[0]); f = f * f * (3 - 2 * f);
  return [1, 2, 3, 4, 5, 6].map(i => a[i] + (b[i] - a[i]) * f);
}
function desenharFaca(dt) {
  if (!cenaMao) montarFaca();
  const p = quadroDoGolpe(), passo = Math.min(1, Math.hypot(vel.x, vel.z) / 4);
  const t = performance.now() / 1000;
  const balX = Math.sin(t * 5) * passo * 0.014, balY = Math.abs(Math.cos(t * 5)) * passo * 0.018 + Math.sin(t * 1.6) * 0.004;
  const puxa = Math.max(0, 1 - (performance.now() - ultimaTroca) / 380), e = puxa * puxa;     // sacando a faca
  faca3d.position.set(p[0] + balX + e * 0.1, p[1] + balY - e * 0.28, p[2]);
  faca3d.rotation.set(p[3] + e * 0.6, p[4] + e * 2.6, p[5] - e * 0.8);
  cameraMao.aspect = camera.aspect; cameraMao.updateProjectionMatrix();
  renderer.autoClear = false; renderer.clearDepth();
  renderer.render(cenaMao, cameraMao);
  renderer.autoClear = true;
}
function somFaca() {
  if (!cfg.som || cfg.vol <= 0) return;
  try {
    const c = pegarCtx(), t = c.currentTime, dur = 0.18;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
    const n = c.createBufferSource(); n.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(4200, t + dur);
    const g = c.createGain(); g.gain.value = Math.pow(cfg.vol / 100, 1.5) * 0.7;
    n.connect(f); f.connect(g); g.connect(c.destination); n.start(t);
  } catch (e) {}
}
function aplicarArma() {
  window.comFaca = comFaca;
  arma.style.display = (rodando && !pausado && !morto && !comFaca && cfg.arma) ? 'block' : 'none';
}
function trocar(faca) {
  if (morto || faca === comFaca) return;
  comFaca = faca; ultimaTroca = performance.now(); golpeAtual = null;
  if (zoom > 1) { zoom = 1; atualizarLuneta(); }
  aplicarArma();
  if (window.Municao) window.Municao.cancelar();
}
function facada(forte) {
  const agora = performance.now();
  if (agora - ultimaFacada < (golpeAtual === 'estocada' ? 800 : 420)) return;
  ultimaFacada = agora;
  vezCorte = !vezCorte; golpeAtual = forte ? 'estocada' : vezCorte ? 'corteA' : 'corteB';
  somFaca();
  if (rede) rede.atirei();
  camera.updateMatrixWorld(); cena.updateMatrixWorld();
  raio.set(camera.position, new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)); raio.far = 2.1;
  const alvos = solidos.slice();
  bonecos.forEach(b => { if (!b.morto) partesAtingiveis(b.rig, alvos); });
  const hit = raio.intersectObjects(alvos, false)[0];
  raio.far = Infinity;
  if (!hit || !hit.object.userData.zona) return;
  const b = bonecos.find(x => x.g === hit.object.userData.dono), colete = extras().colete;
  const costas = Math.sin(b.g.rotation.y) * (pos.x - b.g.position.x) + Math.cos(b.g.rotation.y) * (pos.z - b.g.position.z) < 0;
  ferirBoneco(b, costas ? 180 : forte ? (colete ? 55 : 65) : (colete ? 34 : 40), hit.object.userData.zona === 'cabeca' ? 'cabeca' : 'peito');
}
function ferirBoneco(b, dano, zona) {
  if (rede) { if (!b.amigo) rede.acertei(b, dano, zona === 'cabeca'); return; }
  b.vida = Math.max(0, b.vida - dano); barraVida(b);
  const cx = innerWidth / 2, cy = innerHeight / 2;
  if (b.vida > 0) { texto(cx + 24, cy - 40, '-' + dano, true); return; }
  b.morto = 0.001; b.sprite.visible = false; b.fogo.visible = false; abatidos++;
  if (zona === 'cabeca') cabecas++;
  const cura = Math.min(CURA, 100 - vida);
  vida += cura; mostrarVida();
  texto(cx + 24, cy - 40, (zona === 'cabeca' ? 'NA CABEÇA!' : 'ABATIDO') + (cura ? ' +' + cura + ' ✚' : ''));
  placar();
  if (abatidos >= META_BONECOS) fim(false);
}

/* ---------- Andar e pular ---------- */
const sobre = (c, x, z) => x + 0.35 > c.x0 && x - 0.35 < c.x1 && z + 0.35 > c.z0 && z - 0.35 < c.z1;
function bate(x, z) { return caixas.some(c => altura < c.alt - 0.05 && sobre(c, x, z)); }
function pular(dt) {
  const piso = caixas.reduce((h, c) => (c.alt <= altura + 0.05 && c.alt > h && sobre(c, pos.x, pos.z)) ? c.alt : h, 0);
  if (teclas.Space && altura <= piso + 0.001 && subida === 0) subida = 5.8;
  subida -= 14 * dt;
  altura += subida * dt;
  if (altura <= piso) { altura = piso; subida = 0; }
}
function andar(dt) {
  const frente = (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0);
  const lado = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0);
  const agachado = !!teclas.KeyC, devagar = !!(teclas.ShiftLeft || teclas.ShiftRight);
  let v = (PASSO[comFaca ? 'faca' : armaId] || 4.2) * (agachado ? 0.34 : devagar ? 0.52 : 1) * (zoom > 1 ? 0.5 : 1);
  const n = Math.hypot(frente, lado) || 1;
  const alvoX = (Math.sin(yaw) * frente + Math.cos(yaw) * lado) / n * v;
  const alvoZ = (-Math.cos(yaw) * frente + Math.sin(yaw) * lado) / n * v;
  const k = Math.min(1, dt * 12);
  vel.x += (alvoX - vel.x) * k; vel.z += (alvoZ - vel.z) * k;
  if (!bate(pos.x + vel.x * dt, pos.z)) pos.x += vel.x * dt; else vel.x = 0;
  if (!bate(pos.x, pos.z + vel.z * dt)) pos.z += vel.z * dt; else vel.z = 0;
  olho += ((agachado ? 1.05 : 1.6) - olho) * k;
  pular(dt);
  const rapidez = Math.hypot(vel.x, vel.z);
  if (rapidez > 3 && subida === 0) { passoSom += rapidez * dt; if (passoSom > 1.9) { passoSom = 0; somPasso(); } }
}
function somPasso() {
  if (!cfg.som || cfg.vol <= 0) return;
  try {
    const c = pegarCtx(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.09);
    g.gain.setValueAtTime(Math.pow(cfg.vol / 100, 1.5) * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.12);
  } catch (e) {}
}

/* ---------- Atirar ---------- */
const raio = new THREE.Raycaster();
function tiro() {
  disparos++;
  const rapidez = Math.hypot(vel.x, vel.z) / (PASSO[armaId] || 4.2);
  let espalha = 0.002 + Math.max(0, rapidez - 0.34) * (armaId === 'awp' ? 0.12 : 0.065);
  if (teclas.KeyC) espalha *= 0.6;
  if (subida !== 0) espalha += 0.09;                             // atirar pulando erra muito
  if (armaId === 'awp' && zoom === 1) espalha += 0.06;           // AWP sem luneta não é precisa
  const ang = Math.random() * Math.PI * 2, r = Math.random() * espalha;
  camera.updateMatrixWorld();
  const dir = new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, -1).normalize().applyQuaternion(camera.quaternion);
  raio.set(camera.position, dir);
  cena.updateMatrixWorld();
  const alvos = solidos.slice();
  bonecos.forEach(b => { if (!b.morto) partesAtingiveis(b.rig, alvos); });
  const hit = raio.intersectObjects(alvos, false)[0];
  atirar();
  if (rede) rede.atirei();
  if (extras().recuo) coice += COICE[armaId] || 0.012;
  if (!hit) { placar(); return; }
  const zona = hit.object.userData.zona;
  if (!zona) {                                                    // marca de bala na parede
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color:0x1b1712 }));
    m.position.copy(hit.point); cena.add(m); marcas.push(m);
    if (marcas.length > 40) cena.remove(marcas.shift());
    placar();
    return;
  }
  const b = bonecos.find(x => x.g === hit.object.userData.dono);
  const d = DANO[armaId] || DANO.ak, colete = extras().colete;
  const dano = zona === 'cabeca' ? (colete ? d.cabCom : d.cabSem) : zona === 'perna' ? Math.floor(d.sem * 0.75)
    : zona === 'barriga' ? Math.floor((colete ? d.com : d.sem) * 1.25) : (colete ? d.com : d.sem);
  acertosT++; placar();
  ferirBoneco(b, dano, zona);
}

function placar() {
  if (rede) return rede.placar();
  $('sAlvos').textContent = abatidos + '/' + META_BONECOS;
  $('sAcertos').textContent = acertosT;
  $('sErros').textContent = disparos - acertosT;
  $('barra').style.width = (abatidos / META_BONECOS * 100) + '%';
}

/* ---------- Partida ---------- */
function ligarTela() {
  mostrar(null); ligarCS(true);
  renderer.domElement.style.display = 'block';
  document.body.classList.add('no-mapa', 'jogando');
  aplicarArma(); mostrarVida();
  $('dica').textContent = 'WASD anda · Espaço pula · Q: faca/arma · R recarrega · Esc pausa';
  mira.style.left = '50%'; mira.style.top = '50%';
  mx = innerWidth / 2; my = innerHeight / 2;
  prenderMouse();
}

function comecar(m) {
  sairDaPartida();
  modo = 'mapa';
  montarMapa(m);
  idPartida++; rodando = true; pausado = false;
  pos.set(inicioSpawn.x, 0, inicioSpawn.z); vel.set(0, 0, 0);
  yaw = 0; pitch = 0; zoom = 1; coice = 0; olho = 1.6;
  vida = 100; altura = 0; subida = 0; golpe = 0; comFaca = false; window.comFaca = false;
  nivelIni = NIVEL[$('selNivelMapa').value] || NIVEL.facil;
  abatidos = criadosB = disparos = acertosT = cabecas = 0; tempoJogo = 0;
  Object.keys(teclas).forEach(k => delete teclas[k]);
  if (window.Municao) window.Municao.resetar();
  atualizarMira(); placar();
  if (rede) esperar(); else { ligarTela(); for (let i = 0; i < 3; i++) criarBoneco(); }
  antes = performance.now();
  const minha = ++rodada;
  requestAnimationFrame(function quadro(agora) {
    if (minha !== rodada || modo !== 'mapa') return;
    const dt = Math.max(0, Math.min(0.05, (agora - antes) / 1000));
    antes = agora;
    if (rede && rodando) { rede.quadro(dt); if (pausado) moverBonecos(dt); }
    if (rodando && !pausado) {
      tempoJogo += dt;
      if (!morto) andar(dt);
      moverBonecos(dt);
      if (performance.now() - ultimoTiro > 160) coice -= coice * Math.min(1, dt * 8);
    }
    desenhar(dt);
    medirDesempenho(dt, renderer, cena);
    if (rodando) requestAnimationFrame(quadro);
  });
}

function desenhar(dt) {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 90 graus na horizontal, como no CS; a luneta aproxima
  camera.fov = 2 * Math.atan(1 / camera.aspect / (zoom === 1 ? 1 : zoom * 1.2)) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  camera.position.set(pos.x, morto ? 0.45 : altura + olho, pos.z);
  camera.rotation.set(pitch + coice, -yaw, 0);
  renderer.render(cena, camera);
  if (comFaca) desenharFaca(dt);
}

function esconder() {
  if (renderer) renderer.domElement.style.display = 'none';
  document.body.classList.remove('no-mapa', 'jogando');
  comFaca = false; window.comFaca = false;
}

function pausarMapa() {
  if (!rodando || pausado) return;
  pausado = true;
  if (rede) telaPausaOnline('MENU', 'CONTINUAR');
  document.body.classList.remove('jogando');
  Object.keys(teclas).forEach(k => delete teclas[k]);
  if (document.pointerLockElement) document.exitPointerLock();
  ligarCS(false);
  mostrar('telaMapaPausa');
}

function sairDoMapa(tela) {
  rodada++;
  sairDaPartida();
  esconder();
  modo = 'livre';
  atualizarLuneta();
  mostrar(tela);
}

function fim(morreu) {
  rodando = false; zoom = 1; atualizarLuneta();
  document.body.classList.remove('jogando');
  comFaca = false; window.comFaca = false;
  if (document.pointerLockElement) document.exitPointerLock();
  ligarCS(false);
  let melhores = {};
  try { melhores = JSON.parse(localStorage.getItem('cs-mapas') || '{}'); } catch (e) {}
  const t = Math.round(tempoJogo * 10) / 10;
  const recorde = !morreu && (!melhores[mapa.id] || t < melhores[mapa.id]);
  if (recorde) { melhores[mapa.id] = t; try { localStorage.setItem('cs-mapas', JSON.stringify(melhores)); } catch (e) {} }
  $('mapaResumo').innerHTML = mapa.nome + '<br>Tempo: <b>' + t + ' s</b>' + (recorde ? ' · novo recorde!' : melhores[mapa.id] ? ' · recorde: ' + melhores[mapa.id] + ' s' : '') +
    '<br>Precisão: <b>' + Math.round(acertosT / Math.max(1, disparos) * 100) + '%</b> · Na cabeça: <b>' + cabecas + '</b> de ' + abatidos;
  document.querySelector('#telaMapaFim h1').innerHTML = morreu ? 'VOCÊ <span>MORREU</span>' : 'MAPA <span>LIMPO</span>';
  mostrar('telaMapaFim');
}

/* ---------- Botões e teclado ---------- */
cardModo.onclick = function () {
  const s = $('selArmaMapa');
  s.innerHTML = ARMAS.map(a => '<option value="' + a.id + '"' + (a.id === armaId ? ' selected' : '') + '>' + a.nome + '</option>').join('');
  mostrar('telaMapas');
};
$('selArmaMapa').onchange = function () { trocarArmaPorId(this.value); };
MAPAS.forEach(function (m) {
  const c = criar('<div class="modo-card mapa-card"><div class="modo-icone">' + m.icone + '</div><h3>' + m.nome + '</h3><p>' + m.texto + '</p></div>');
  c.onclick = function () { comecar(m); };
  $('listaMapas').appendChild(c);
});
$('btnVoltarMapas').onclick = function () { mostrar('telaModo'); };
$('mapaContinuar').onclick = function () { pausado = false; antes = performance.now(); ligarTela(); };
$('mapaReiniciar').onclick = function () { comecar(mapa); };
$('mapaSair').onclick = function () { if (rede) rede.sair(); else sairDoMapa('telaModo'); };
$('mapaDenovo').onclick = function () { comecar(mapa); };
$('mapaOutro').onclick = function () { sairDoMapa('telaMapas'); };

// no mapa, só o botão CONTINUAR tira da pausa (o mouse precisa de um clique)
const continuarBase = window.continuar;
window.continuar = function () { if (modo !== 'mapa') continuarBase(); };

document.addEventListener('pointerlockchange', function () {
  if (modo === 'mapa' && document.pointerLockElement !== jogo) pausarMapa();
});
addEventListener('keydown', function (e) {
  if (modo !== 'mapa' || !rodando || pausado) return;
  teclas[e.code] = true;
  if (e.code === 'KeyQ' && !e.repeat) trocar(!comFaca);
  if (e.code === 'Digit3') trocar(true);
  if (e.code === 'Digit1') trocar(false);
  if (e.code === 'Escape') pausarMapa(); else if (/^(Key|Space)/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', function (e) { delete teclas[e.code]; });
addEventListener('blur', function () { if (modo === 'mapa') pausarMapa(); });

addEventListener('wheel', function (e) {
  if (modo !== 'mapa' || !rodando || pausado) return;
  e.preventDefault();
  if (performance.now() - ultimaTroca > 250) trocar(!comFaca);
}, { passive:false });

document.addEventListener('mousemove', function (e) {
  if (modo !== 'mapa') return;
  mira.style.left = '50%'; mira.style.top = '50%';
  mx = innerWidth / 2; my = innerHeight / 2;
  if (!rodando || pausado || document.pointerLockElement !== jogo) return;
  const sens = cfg.sens / 5000 / zoom;
  yaw += e.movementX * sens;
  pitch = Math.max(-1.4, Math.min(1.4, pitch - e.movementY * sens));
});

document.addEventListener('mousedown', function (e) {
  if (modo !== 'mapa' || !rodando || pausado || !cliqueNoJogo(e)) return;
  if (document.pointerLockElement !== jogo) { prenderMouse(); return; }
  if (morto) { if (e.isTrusted && e.button === 0) rede.ressurgir(); return; }
  if (comFaca) { if (e.button === 0 || e.button === 2) facada(e.button === 2); return; }
  if (e.button === 2 && armaAtual().luneta) { zoom = zoom === 1 ? 2 : zoom === 2 ? 4 : 1; atualizarLuneta(); }
  if (e.button === 0) { ultimoTiro = performance.now(); tiro(); }
});

/* ---------- Ligação com o modo online ---------- */
function esperar() {
  pausado = true;
  renderer.domElement.style.display = 'block';
  document.body.classList.add('no-mapa');
  telaPausaOnline('PARTIDA <span>PRONTA</span>', 'ENTRAR');
  mostrar('telaMapaPausa');
}
function telaPausaOnline(titulo, botao) {
  document.querySelector('#telaMapaPausa h1').innerHTML = titulo;
  document.querySelector('#telaMapaPausa p').textContent = botao === 'ENTRAR' ? 'Clique para entrar no mapa' : 'Atenção: a partida continua enquanto você está aqui';
  $('mapaContinuar').textContent = botao;
  $('mapaReiniciar').style.display = botao === 'CONTINUAR' && !rede ? '' : 'none';
}
const online = {
  comecar(i, r) { rede = r; morto = false; comecar(MAPAS[i]); },
  soldado(cor) { return criarBoneco(cor); },
  remover(b) { cena.remove(b.g); const i = bonecos.indexOf(b); if (i >= 0) bonecos.splice(i, 1); },
  derrubar(b) { b.morto = 0.001; b.sprite.visible = false; b.fogo.visible = false; },
  vidaDe(b, v) { b.vida = v; barraVida(b); },
  tiroDe(b) {
    if (b.rig.tipo === 'faca') { b.rig.golpe = 1; if (b.g.position.distanceTo(pos) < 8) somFaca(); return; }
    b.fogo.visible = true; b.clarao = 0.06; b.rig.coice = 1; somInimigo(Math.hypot(b.g.position.x - pos.x, b.g.position.z - pos.z));
  },
  armar(b, tipo) { if (b.rig.tipo !== tipo) { armar(b.rig, tipo); b.fogo.position.set(...b.rig.boca); } },
  vida(v, de) {
    const levou = v < vida;
    vida = v; mostrarVida();
    if (!levou) return;
    if (de) $('direcao').style.transform = 'rotate(' + (Math.atan2(de.x - pos.x, -(de.z - pos.z)) - yaw) + 'rad)';
    if (de) piscar($('direcao'), 1);
    piscar($('dano'), 0.8);
  },
  morrer() {
    morto = true; comFaca = false; window.comFaca = false; zoom = 1; subida = 0;
    atualizarLuneta(); aplicarArma();
    if (window.Municao) window.Municao.resetar();
  },
  nascer(x, z) {
    pos.set(x, 0, z); vel.set(0, 0, 0); altura = 0; subida = 0; vida = 100; morto = false;
    yaw = Math.atan2(-x, z); pitch = 0;           // nasce olhando para o meio do mapa
    if (window.Municao) window.Municao.resetar();
    mostrarVida(); aplicarArma();
  },
  eu() { return { x:pos.x, z:pos.z, y:altura, yaw:yaw, p:pitch, c:teclas.KeyC ? 1 : 0, w:comFaca ? 'faca' : armaId }; },
  pontos() { return livres.map(p => ({ x:mundoX(p.c), z:mundoZ(p.l), l:p.l, total:grade.length })); },
  encerrar() {
    rodando = false; pausado = false; zoom = 1; comFaca = false; window.comFaca = false;
    atualizarLuneta();
    document.body.classList.remove('jogando');
    if (document.pointerLockElement) document.exitPointerLock();
    ligarCS(false);
  },
  sair(tela) {
    rede = null; morto = false;
    telaPausaOnline('PAUSADO', 'CONTINUAR');
    document.querySelector('#telaMapaPausa p').textContent = 'O jogo está parado';
    sairDoMapa(tela);
  }
};

window.Mapas = { online:online, lista:MAPAS, comecar:comecar, estado:() => ({ pos:pos, bonecos:bonecos, abatidos:abatidos, disparos:disparos, vida:vida, altura:altura, faca:comFaca }) };
