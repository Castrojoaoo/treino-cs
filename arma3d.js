/* =====================================================
   ARMAS EM 3D, EM PRIMEIRA PESSOA (Three.js)
   Substitui só o DESENHO da arma. Tiro, som, cadência e
   luneta continuam no armas.js e no script.js.
   Se a biblioteca 3D não carregar, o jogo usa o desenho antigo.
   ===================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/* ---------- Tela 3D ---------- */
const tela = document.createElement('canvas');
tela.id = 'arma3d';
tela.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:5;pointer-events:none;display:none';
document.body.appendChild(tela);

const render = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.05;

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.01, 10);

cena.add(new THREE.HemisphereLight(0xdfeaff, 0x5a4a38, 1.4));
const sol = new THREE.DirectionalLight(0xfff0d8, 2.4);
sol.position.set(-1.5, 2, 0.8);
cena.add(sol);
const recorte = new THREE.DirectionalLight(0x9fc4ff, 0.8);
recorte.position.set(2, 0.5, -1);
cena.add(recorte);

/* ---------- Texturas feitas por código ---------- */
function textura(desenhar, repX, repY) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  desenhar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  return t;
}
function riscos(g, base, claros, escuros, qtd, comprido) {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < qtd; i++) {
    g.strokeStyle = Math.random() < 0.5 ? claros : escuros;
    g.lineWidth = 0.5 + Math.random() * 2;
    const x = Math.random() * 256, y = Math.random() * 256, l = comprido * (0.3 + Math.random());
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + l / 2, y + (Math.random() - 0.5) * 8, x + l, y + (Math.random() - 0.5) * 6);
    g.stroke();
  }
}
const texMadeira = textura(g => riscos(g, '#9a4a1c', 'rgba(230,140,60,.35)', 'rgba(50,18,4,.45)', 420, 90), 2.5, 6);
const texAco     = textura(g => riscos(g, '#8b8f94', 'rgba(255,255,255,.20)', 'rgba(0,0,0,.20)', 500, 18), 3, 3);
const texPano    = textura(g => riscos(g, '#6d6a55', 'rgba(255,255,220,.14)', 'rgba(0,0,0,.22)', 1400, 7), 3, 3);

/* Reflexo do ambiente, para o metal parecer metal */
(function () {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#9cc0ee'); gr.addColorStop(0.48, '#efe6d6'); gr.addColorStop(0.55, '#8a7458'); gr.addColorStop(1, '#2a241d');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(40, 20, 50, 14);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  cena.environment = new THREE.PMREMGenerator(render).fromEquirectangular(t).texture;
})();

/* ---------- Materiais ---------- */
const mat = (cor, metal, aspero, mapa) => new THREE.MeshStandardMaterial({ color: cor, metalness: metal, roughness: aspero, map: mapa || null, envMapIntensity: 0.8 });
const ACO     = mat(0x9a9fa6, 0.8, 0.40, texAco);
const ACO_ESC = mat(0x5d6167, 0.75, 0.45, texAco);
const PRETO   = mat(0x17181a, 0.4, 0.6);
const MADEIRA = mat(0xffffff, 0.05, 0.38, texMadeira);
const BAQUEL  = mat(0x8c3d20, 0.1, 0.35, texMadeira);
const VERDE   = mat(0x6f7d52, 0.15, 0.55, texAco);
const POLIM   = mat(0x26282c, 0.2, 0.55);
const CROMO   = mat(0xc9ced6, 0.95, 0.28, texAco);
const PELE    = mat(0xb87c58, 0.0, 0.62);
const LUVA    = mat(0x2c2d2f, 0.05, 0.75, texPano);
const LUVA_R  = mat(0x45474a, 0.1, 0.6);
const MANGA   = mat(0xb0a98a, 0.0, 0.92, texPano);

/* ---------- Peças básicas ----------
   Eixos da arma: z negativo = para frente (cano), y = para cima, x = direita.
   Os perfis são desenhados de lado, em [frente, altura], como numa foto de perfil. */
function perfil(grupo, pontos, largura, material, x = 0, chanfro = 0.005, furo = null) {
  const s = new THREE.Shape();
  pontos.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
  s.closePath();
  if (furo) s.holes.push(new THREE.Path(furo.map(p => new THREE.Vector2(p[0], p[1]))));
  const prof = Math.max(0.001, largura - chanfro * 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: chanfro > 0, bevelThickness: chanfro, bevelSize: chanfro, bevelOffset: -chanfro, bevelSegments: 3 });
  geo.translate(0, 0, -prof / 2);
  geo.rotateY(Math.PI / 2);                 // o "frente" do perfil vira -z
  const m = new THREE.Mesh(geo, material);
  m.position.x = x;
  grupo.add(m);
  return m;
}
function tubo(grupo, z0, z1, y, r, material, x = 0, r2 = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, Math.abs(z1 - z0), 24), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, -(z0 + z1) / 2);
  grupo.add(m);
  return m;
}
function caixa(grupo, larg, alt, comp, x, y, frente, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, comp), material);
  m.position.set(x, y, -frente);
  grupo.add(m);
  return m;
}

/* Membro arredondado entre dois pontos (dedos, braço) */
function membro(grupo, a, b, r1, r2, material) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 18, 1, true), material);
  m.position.copy(va).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  grupo.add(m);
  [[va, r1], [vb, r2]].forEach(([p, r]) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
    e.position.copy(p); grupo.add(e);
  });
  return m;
}
function dedo(grupo, pontos, r) {
  // primeira falange com luva, pontas de fora (luva sem dedos)
  membro(grupo, pontos[0], pontos[1], r * 1.12, r, LUVA);
  membro(grupo, pontos[1], pontos[2], r * 0.92, r * 0.84, PELE);
  if (pontos[3]) membro(grupo, pontos[2], pontos[3], r * 0.84, r * 0.72, PELE);
}

/* ---------- Mãos ---------- */
// mão da frente: apoia o guarda-mão por baixo, dedos sobem pelo lado direito
let semMaos = false;      // o catálogo mostra só a arma
function maoEsquerda(alvo, z, y, meia) {
  if (semMaos) return;
  const g = new THREE.Group(); alvo.add(g);
  const k = 1.14, centro = new THREE.Vector3(0, y - 0.02, -z);
  g.scale.setScalar(k); g.position.copy(centro).multiplyScalar(1 - k);
  const f = d => -(z + d);
  membro(g, [-meia - 0.012, y - 0.040, f(-0.035)], [-0.004, y - 0.050, f(0.005)], 0.031, 0.034, LUVA);
  membro(g, [-meia - 0.008, y - 0.038, f(0.020)], [meia * 0.4, y - 0.048, f(0.035)], 0.024, 0.022, LUVA);
  for (let i = 0; i < 4; i++) {
    const d = -0.030 + i * 0.027;
    dedo(g, [[-0.008, y - 0.052, f(d)], [meia + 0.008, y - 0.036, f(d + 0.006)], [meia + 0.014, y - 0.004, f(d + 0.010)], [meia + 0.002, y + 0.018, f(d + 0.012)]], 0.0125);
  }
  // polegar pelo lado esquerdo, apontando para a frente
  dedo(g, [[-meia - 0.018, y - 0.034, f(-0.020)], [-meia - 0.018, y - 0.012, f(0.026)], [-meia - 0.006, y - 0.002, f(0.062)]], 0.0145);
  // placa da luva e braço
  membro(g, [-meia - 0.030, y - 0.030, f(-0.030)], [-meia - 0.026, y - 0.020, f(0.010)], 0.016, 0.014, LUVA_R);
  const pulso = [-meia - 0.038, y - 0.070, f(-0.060)];
  membro(g, [-meia - 0.012, y - 0.044, f(-0.025)], pulso, 0.031, 0.030, LUVA);
  membro(g, pulso, [-0.170, y - 0.170, f(-0.170)], 0.028, 0.040, PELE);
  membro(g, [-0.170, y - 0.170, f(-0.170)], [-0.340, y - 0.330, f(-0.300)], 0.050, 0.070, MANGA);
}
// mão de trás: segura a empunhadura, indicador no gatilho
function maoDireita(g, z, y) {
  if (semMaos) return;
  const f = d => -(z + d);
  membro(g, [0.028, y - 0.020, f(-0.012)], [0.030, y - 0.090, f(-0.030)], 0.033, 0.032, LUVA);
  dedo(g, [[0.028, y + 0.006, f(0.000)], [0.026, y + 0.004, f(0.050)], [0.008, y + 0.000, f(0.072)]], 0.012);
  for (let i = 0; i < 3; i++) {
    const h = y - 0.030 - i * 0.024;
    dedo(g, [[0.028, h, f(0.004)], [0.010, h - 0.004, f(0.038 - i * 0.008)], [-0.022, h - 0.004, f(0.028 - i * 0.008)]], 0.012);
  }
  dedo(g, [[0.022, y + 0.012, f(-0.030)], [-0.022, y + 0.018, f(-0.012)], [-0.028, y + 0.010, f(0.022)]], 0.014);
  membro(g, [0.034, y - 0.060, f(-0.028)], [0.070, y - 0.130, f(-0.100)], 0.034, 0.032, LUVA);
  membro(g, [0.070, y - 0.130, f(-0.100)], [0.170, y - 0.260, f(-0.240)], 0.036, 0.056, MANGA);
}

/* ---------- As armas ---------- */
function montarAK(g) {
  // receptor e tampa
  perfil(g, [[-0.10, -0.035], [0.17, -0.035], [0.17, 0.030], [-0.10, 0.030]], 0.052, ACO_ESC);
  perfil(g, [[-0.095, 0.028], [0.155, 0.028], [0.155, 0.052], [0.13, 0.060], [-0.07, 0.058], [-0.095, 0.040]], 0.044, ACO, 0, 0.012);
  caixa(g, 0.006, 0.004, 0.19, -0.013, 0.059, 0.035, CROMO);      // vinco da tampa
  // janela do ferrolho e alavanca
  caixa(g, 0.004, 0.016, 0.085, 0.026, 0.022, 0.075, PRETO);
  caixa(g, 0.034, 0.011, 0.014, 0.040, 0.026, 0.055, CROMO);
  caixa(g, 0.004, 0.006, 0.11, 0.028, -0.004, 0.0, ACO);      // seletor
  [-0.07, 0.02, 0.13].forEach(z => [-0.027, 0.027].forEach(x => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), CROMO); p.position.set(x, -0.012, -z); g.add(p);
  }));
  // alça de mira
  perfil(g, [[0.155, 0.030], [0.235, 0.030], [0.235, 0.058], [0.175, 0.068], [0.155, 0.060]], 0.040, ACO_ESC);
  caixa(g, 0.022, 0.006, 0.07, 0, 0.072, 0.20, ACO);
  // guarda-mão de madeira
  perfil(g, [[0.17, -0.040], [0.36, -0.032], [0.37, -0.020], [0.37, 0.014], [0.17, 0.014]], 0.058, MADEIRA, 0, 0.018);
  perfil(g, [[0.235, 0.028], [0.362, 0.028], [0.362, 0.058], [0.345, 0.064], [0.245, 0.064], [0.235, 0.055]], 0.042, MADEIRA, 0, 0.015);
  [0.27, 0.30, 0.33].forEach(z => [-0.022, 0.022].forEach(x => caixa(g, 0.003, 0.012, 0.020, x, 0.046, z, PRETO)));
  caixa(g, 0.060, 0.060, 0.016, 0, -0.005, 0.372, ACO);
  // cano, tubo de gás, massa de mira e quebra-chama
  tubo(g, 0.37, 0.62, 0.000, 0.011, ACO_ESC);
  tubo(g, 0.362, 0.47, 0.042, 0.013, ACO);
  perfil(g, [[0.455, -0.012], [0.495, -0.012], [0.485, 0.052], [0.468, 0.052]], 0.030, ACO_ESC);
  perfil(g, [[0.57, -0.014], [0.612, -0.014], [0.600, 0.070], [0.588, 0.070]], 0.022, ACO_ESC);
  [-0.012, 0.012].forEach(x => caixa(g, 0.005, 0.028, 0.012, x, 0.080, 0.594, ACO_ESC));
  caixa(g, 0.003, 0.022, 0.003, 0, 0.078, 0.594, PRETO);
  tubo(g, 0.62, 0.665, 0.000, 0.016, ACO);
  // carregador curvo
  perfil(g, [[0.045, -0.030], [0.135, -0.030], [0.150, -0.090], [0.178, -0.150], [0.222, -0.205], [0.158, -0.248], [0.108, -0.190], [0.072, -0.120], [0.050, -0.060]], 0.036, ACO_ESC, 0, 0.008);
  perfil(g, [[0.068, -0.040], [0.078, -0.040], [0.098, -0.110], [0.134, -0.180], [0.180, -0.230], [0.170, -0.235], [0.124, -0.184], [0.088, -0.112]], 0.040, ACO, 0, 0.001);
  perfil(g, [[0.100, -0.040], [0.110, -0.040], [0.128, -0.104], [0.160, -0.166], [0.204, -0.214], [0.195, -0.219], [0.150, -0.170], [0.118, -0.106]], 0.040, ACO, 0, 0.001);
  // empunhadura, gatilho, coronha
  perfil(g, [[-0.075, -0.030], [-0.020, -0.030], [-0.055, -0.155], [-0.108, -0.142]], 0.036, BAQUEL, 0, 0.012);
  perfil(g, [[-0.020, -0.034], [0.050, -0.034], [0.042, -0.078], [-0.012, -0.078], [-0.012, -0.070], [0.034, -0.070], [0.040, -0.042], [-0.020, -0.042]], 0.010, ACO_ESC, 0, 0.002);
  perfil(g, [[0.004, -0.036], [0.016, -0.036], [0.010, -0.066], [0.000, -0.062]], 0.007, ACO, 0, 0.001);
  perfil(g, [[-0.10, 0.028], [-0.10, -0.035], [-0.30, -0.115], [-0.34, -0.110], [-0.34, -0.010], [-0.16, 0.014]], 0.044, MADEIRA, 0, 0.012);
  maoEsquerda(g, 0.285, -0.005, 0.031);
  maoDireita(g, -0.062, -0.048);
}

function montarM4(g) {
  perfil(g, [[-0.10, -0.040], [0.17, -0.040], [0.17, 0.040], [-0.10, 0.040]], 0.050, POLIM);
  perfil(g, [[-0.08, 0.040], [0.17, 0.040], [0.17, 0.052], [-0.08, 0.052]], 0.026, ACO_ESC);
  for (let z = -0.07; z < 0.37; z += 0.018) caixa(g, 0.028, 0.008, 0.009, 0, 0.056, z, ACO_ESC);
  caixa(g, 0.004, 0.022, 0.075, 0.026, 0.008, 0.060, PRETO);
  caixa(g, 0.012, 0.012, 0.022, 0.030, 0.024, -0.005, ACO);
  tubo(g, 0.17, 0.37, 0.008, 0.033, POLIM);
  [0.20, 0.23, 0.26, 0.29, 0.32, 0.35].forEach(z => {
    [-0.031, 0.031].forEach(x => caixa(g, 0.004, 0.030, 0.012, x, 0.008, z, PRETO));
  });
  for (let z = 0.185; z < 0.365; z += 0.018) {      // trilhos dos lados e de baixo
    [-0.036, 0.036].forEach(x => caixa(g, 0.008, 0.022, 0.009, x, 0.008, z, ACO_ESC));
    caixa(g, 0.022, 0.008, 0.009, 0, -0.029, z, ACO_ESC);
  }
  tubo(g, 0.37, 0.56, 0.008, 0.012, ACO_ESC);
  perfil(g, [[0.385, 0.012], [0.430, 0.012], [0.415, 0.095], [0.403, 0.095]], 0.024, ACO_ESC);
  tubo(g, 0.56, 0.615, 0.008, 0.016, ACO);
  perfil(g, [[-0.065, 0.058], [-0.015, 0.058], [-0.022, 0.100], [-0.050, 0.100]], 0.030, ACO_ESC);
  perfil(g, [[0.050, -0.035], [0.125, -0.035], [0.150, -0.215], [0.080, -0.228]], 0.034, ACO, 0, 0.006);
  perfil(g, [[-0.070, -0.035], [-0.018, -0.035], [-0.052, -0.160], [-0.102, -0.148]], 0.034, POLIM, 0, 0.011);
  perfil(g, [[-0.018, -0.040], [0.050, -0.040], [0.044, -0.080], [-0.012, -0.080], [-0.012, -0.072], [0.036, -0.072], [0.040, -0.048], [-0.018, -0.048]], 0.010, ACO_ESC, 0, 0.002);
  tubo(g, -0.24, -0.10, 0.004, 0.022, ACO_ESC);
  perfil(g, [[-0.19, 0.032], [-0.36, 0.028], [-0.36, -0.110], [-0.30, -0.100], [-0.20, -0.028]], 0.044, POLIM, 0, 0.010, [[-0.248, -0.006], [-0.336, -0.006], [-0.336, -0.072], [-0.306, -0.072]]);
  maoEsquerda(g, 0.275, 0.004, 0.033);
  maoDireita(g, -0.060, -0.052);
}

function montarAWP(g) {
  perfil(g, [[-0.37, -0.145], [-0.37, 0.000], [-0.16, 0.022], [0.20, 0.018], [0.42, 0.000], [0.42, -0.040], [0.13, -0.062], [-0.035, -0.056], [-0.062, -0.165], [-0.122, -0.170], [-0.215, -0.105]], 0.062, VERDE, 0, 0.016,
    [[-0.104, -0.036], [-0.115, -0.118], [-0.190, -0.082], [-0.215, -0.040]]);
  caixa(g, 0.064, 0.150, 0.018, 0, -0.072, -0.372, PRETO);      // soleira
  caixa(g, 0.048, 0.022, 0.120, 0, 0.026, -0.270, VERDE);       // apoio do rosto
  tubo(g, -0.08, 0.22, 0.030, 0.022, ACO_ESC);
  tubo(g, 0.22, 0.74, 0.026, 0.014, ACO_ESC, 0, 0.012);
  tubo(g, 0.74, 0.82, 0.026, 0.023, ACO_ESC);
  [0.755, 0.775, 0.795].forEach(z => caixa(g, 0.048, 0.014, 0.009, 0, 0.026, z, PRETO));
  // luneta
  tubo(g, -0.03, 0.20, 0.104, 0.022, PRETO);
  tubo(g, 0.20, 0.29, 0.104, 0.022, PRETO, 0, 0.038);
  tubo(g, -0.09, -0.03, 0.104, 0.030, PRETO, 0, 0.022);
  tubo(g, 0.284, 0.292, 0.104, 0.033, mat(0x2b5f9e, 0.9, 0.1));
  tubo(g, 0.06, 0.10, 0.104, 0.028, ACO_ESC);
  caixa(g, 0.022, 0.030, 0.022, 0, 0.134, 0.08, ACO_ESC);
  [0.0, 0.16].forEach(z => caixa(g, 0.030, 0.042, 0.024, 0, 0.064, z, ACO_ESC));
  caixa(g, 0.050, 0.010, 0.012, 0.038, 0.030, -0.035, CROMO);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), CROMO); bola.position.set(0.068, 0.030, 0.035); g.add(bola);
  perfil(g, [[0.040, -0.050], [0.115, -0.050], [0.120, -0.125], [0.050, -0.128]], 0.038, PRETO);
  perfil(g, [[-0.015, -0.052], [0.040, -0.052], [0.034, -0.092], [-0.012, -0.092], [-0.012, -0.084], [0.028, -0.084], [0.032, -0.060], [-0.015, -0.060]], 0.010, ACO_ESC, 0, 0.002);
  maoEsquerda(g, 0.285, -0.014, 0.033);
  maoDireita(g, -0.068, -0.060);
}

function montarPistola(g, tipo) {
  const grande = tipo === 'deagle';
  const slide = grande ? mat(0xdde2ea, 0.65, 0.28) : (tipo === 'usp' ? ACO_ESC : POLIM);
  const c = grande ? 0.20 : 0.17;
  const larg = grande ? 0.040 : 0.032;
  perfil(g, [[-0.06, -0.005], [c, -0.005], [c, 0.038], [c - 0.012, 0.046], [-0.052, 0.046], [-0.062, 0.030]], larg, slide, 0, 0.007);
  for (let i = 0; i < 6; i++) caixa(g, larg + 0.002, 0.030, 0.004, 0, 0.022, -0.045 + i * 0.010, PRETO);
  caixa(g, 0.004, 0.014, 0.045, larg / 2, 0.028, 0.055, PRETO);
  caixa(g, 0.006, 0.010, 0.008, 0, 0.051, c - 0.018, PRETO);
  [-0.009, 0.009].forEach(x => caixa(g, 0.008, 0.010, 0.010, x, 0.050, -0.045, PRETO));
  perfil(g, [[-0.055, -0.035], [c - 0.01, -0.035], [c - 0.005, 0.004], [-0.055, 0.004]], larg - 0.004, grande ? slide : POLIM);
  for (let i = 0; i < 7; i++) caixa(g, larg + 0.001, 0.003, 0.030, 0, -0.060 - i * 0.012, -0.040 - i * 0.0026, PRETO);      // textura do cabo
  tubo(g, c, c + 0.012, 0.022, 0.008, PRETO);
  if (grande) {      // nervura no topo e medalhão no cabo
    caixa(g, 0.018, 0.008, c, 0, 0.049, c / 2 - 0.02, ACO);
    for (let z = 0.02; z < c - 0.03; z += 0.012) caixa(g, 0.020, 0.002, 0.005, 0, 0.054, z, PRETO);
    [-0.021, 0.021].forEach(x => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 14, 10), CROMO); m.scale.x = 0.35; m.position.set(x, -0.085, 0.048); g.add(m); });
  }
  if (tipo === 'usp') { tubo(g, c, c + 0.15, 0.022, 0.018, ACO_ESC); tubo(g, c + 0.02, c + 0.13, 0.022, 0.019, PRETO); }
  perfil(g, [[-0.060, -0.030], [0.000, -0.030], [-0.028, -0.155], [-0.092, -0.142]], larg, POLIM, 0, 0.010);
  perfil(g, [[0.000, -0.034], [0.062, -0.034], [0.056, -0.075], [0.006, -0.075], [0.006, -0.067], [0.048, -0.067], [0.052, -0.042], [0.000, -0.042]], 0.009, ACO_ESC, 0, 0.002);
  maoDireita(g, -0.045, -0.048);
  if (semMaos) return;
  // mão de apoio envolve a empunhadura por baixo
  const f = d => -(-0.045 + d);
  membro(g, [-0.030, -0.115, f(-0.010)], [-0.004, -0.140, f(0.000)], 0.030, 0.029, LUVA);
  for (let i = 0; i < 3; i++) {
    const h = -0.078 - i * 0.022;
    dedo(g, [[-0.030, h - 0.012, f(0.012)], [-0.004, h - 0.006, f(0.052 - i * 0.008)], [0.030, h - 0.002, f(0.036 - i * 0.008)]], 0.012);
  }
  dedo(g, [[-0.034, -0.070, f(-0.008)], [-0.030, -0.040, f(0.035)], [-0.024, -0.030, f(0.070)]], 0.014);
  membro(g, [-0.030, -0.125, f(-0.015)], [-0.090, -0.190, f(-0.090)], 0.031, 0.030, LUVA);
  membro(g, [-0.090, -0.190, f(-0.090)], [-0.290, -0.330, f(-0.240)], 0.036, 0.062, MANGA);
}

/* ---------- Posição de cada arma na tela ----------
   Se quiser mexer: pos = [direita, altura, distância] */
const AJUSTES = {
  ak:     { montar: montarAK,  pos: [0.180, -0.200, -0.460], coice: 1.0 },
  m4:     { montar: montarM4,  pos: [0.180, -0.200, -0.460], coice: 0.8 },
  awp:    { montar: montarAWP, pos: [0.185, -0.205, -0.480], coice: 2.2 },
  glock:  { montar: g => montarPistola(g, 'glock'),  pos: [0.125, -0.122, -0.430], coice: 0.9 },
  usp:    { montar: g => montarPistola(g, 'usp'),    pos: [0.125, -0.122, -0.430], coice: 0.7 },
  deagle: { montar: g => montarPistola(g, 'deagle'), pos: [0.125, -0.127, -0.440], coice: 1.8 }
};
const PONTA = { ak: [0, 0.000, -0.68], m4: [0, 0.008, -0.63], awp: [0, 0.026, -0.83], glock: [0, 0.022, -0.19], usp: [0, 0.022, -0.34], deagle: [0, 0.022, -0.22] };

const suporte = new THREE.Group();
cena.add(suporte);
const prontas = {};
let idAtual = null;

/* clarão do tiro */
const texClarao = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,215,90,.95)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = gr;
  g.beginPath();
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = i % 2 ? 24 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  return new THREE.CanvasTexture(c);
})();
const clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: texClarao, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
clarao.visible = false;
const luzTiro = new THREE.PointLight(0xffb050, 0, 1.5);

function mostrarModelo(id) {
  if (!AJUSTES[id]) id = 'ak';
  if (id === idAtual) return;
  if (!prontas[id]) { prontas[id] = new THREE.Group(); AJUSTES[id].montar(prontas[id]); }
  suporte.clear();
  suporte.add(prontas[id], clarao, luzTiro);
  clarao.position.set(...PONTA[id]);
  luzTiro.position.set(...PONTA[id]);
  idAtual = id;
}

/* ---------- Animação: coice, clarão e balanço ---------- */
let coice = 0, tempoClarao = 0, balanco = 0, yawAntes = 0, antes = performance.now();
const caixaArma = document.getElementById('arma');

new MutationObserver(() => {
  if (!caixaArma.classList.contains('tiro')) return;
  coice = 1; tempoClarao = idAtual === 'usp' ? 0 : 0.05;
  clarao.material.rotation = Math.random() * 6.28;
}).observe(caixaArma, { attributes: true, attributeFilter: ['class'] });

let largura = 0, altura = 0;
function ajustarTamanho() {
  if (largura === innerWidth && altura === innerHeight) return;
  largura = innerWidth; altura = innerHeight;
  render.setSize(largura, altura, false);
  camera.aspect = largura / altura;
  camera.updateProjectionMatrix();
}

function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;

  // quem decide se a arma aparece continua sendo o jogo (menu, pausa, luneta, opção desligada)
  const visivel = caixaArma.style.display === 'block' && caixaArma.style.visibility !== 'hidden';
  tela.style.display = visivel ? 'block' : 'none';
  if (!visivel) return;

  ajustarTamanho();
  mostrarModelo(typeof armaId !== 'undefined' ? armaId : 'ak');

  const aj = AJUSTES[idAtual];
  const giro = typeof yaw !== 'undefined' ? (yaw - yawAntes) / Math.max(dt, 0.001) : 0;
  if (typeof yaw !== 'undefined') yawAntes = yaw;
  balanco += (Math.max(-1, Math.min(1, giro * 0.25)) - balanco) * Math.min(1, dt * 8);
  coice *= Math.exp(-dt * 14);
  tempoClarao -= dt;

  const lado = Math.min(1.15, camera.aspect / (16 / 9));       // telas mais estreitas puxam a arma para o meio
  const respiro = Math.sin(agora / 700) * 0.0025;
  suporte.position.set(aj.pos[0] * lado - balanco * 0.018, aj.pos[1] + respiro, aj.pos[2] + coice * 0.035 * aj.coice);
  suporte.rotation.set(0.075 + coice * 0.07 * aj.coice, 0.150 + balanco * 0.05, balanco * 0.03, 'YXZ');

  clarao.visible = tempoClarao > 0;
  clarao.scale.setScalar(idAtual === 'awp' ? 0.24 : 0.15);
  luzTiro.intensity = tempoClarao > 0 ? 1.2 : 0;
  render.render(cena, camera);
}
requestAnimationFrame(quadro);

/* ---------- Catálogo: fotos de perfil feitas com os próprios modelos 3D ---------- */
const fotos = {};
function fotografar(id) {
  if (fotos[id]) return fotos[id];
  const grupo = new THREE.Group();
  semMaos = true; AJUSTES[id].montar(grupo); semMaos = false;

  const limite = new THREE.Box3().setFromObject(grupo);
  const meio = limite.getCenter(new THREE.Vector3()), tam = limite.getSize(new THREE.Vector3());
  const prop = 480 / 260;
  const meiaL = Math.max(tam.z * 0.56, tam.y * 0.62 * prop), meiaA = meiaL / prop;
  const cam = new THREE.OrthographicCamera(-meiaL, meiaL, meiaA, -meiaA, 0.01, 10);
  cam.position.set(meio.x + 2, meio.y + 0.12, meio.z);
  cam.lookAt(meio);

  const luz = new THREE.DirectionalLight(0xffffff, 2.2); luz.position.set(2, 1.5, 0.5);
  suporte.visible = false;
  cena.add(grupo, luz);
  render.setPixelRatio(1); render.setSize(480, 260, false);
  render.render(cena, cam);
  const foto = document.createElement('canvas'); foto.width = 480; foto.height = 260;
  foto.getContext('2d').drawImage(render.domElement, 0, 0);
  cena.remove(grupo, luz);
  suporte.visible = true;
  render.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  largura = 0;      // força voltar ao tamanho da tela no próximo quadro
  return (fotos[id] = foto);
}
window.desenharArma = function (canvas, id) {
  canvas.width = 480; canvas.height = 260;
  canvas.getContext('2d').drawImage(fotografar(AJUSTES[id] ? id : 'ak'), 0, 0);
};
if (typeof montarArmas === 'function') montarArmas();

// o desenho antigo fica escondido
const estilo = document.createElement('style');
estilo.textContent = '#arma { opacity:0 !important; } .arma-card canvas { max-width:200px !important; background:radial-gradient(circle, #6a7b94, #1b2431) !important; }';
document.head.appendChild(estilo);
