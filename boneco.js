/* Bonecos dos mapas: corpo, armas na mão e animações (andar, correr, agachar, pular). */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const guardados = {};
function mat(cor, aspereza, metal) {
  const k = cor + '|' + aspereza + '|' + metal;
  return guardados[k] || (guardados[k] = new THREE.MeshStandardMaterial({ color:cor, roughness:aspereza === undefined ? 0.85 : aspereza, metalness:metal || 0 }));
}
function malha(pai, geo, m, x, y, z) {
  const p = new THREE.Mesh(geo, m); p.position.set(x || 0, y || 0, z || 0);
  p.castShadow = true; p.receiveShadow = true; pai.add(p); return p;
}
const caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const capsula = (r, comp) => new THREE.CapsuleGeometry(r, comp, 4, 10);
const bola = r => new THREE.SphereGeometry(r, 18, 14);
const grupo = (pai, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); pai.add(g); return g; };
function zona(p, nome, dono) { p.userData.zona = nome; p.userData.dono = dono; return p; }

const PELE = 0xc98e66, CALCA = 0x646a50, BOTA = 0x45392c, LUVA = 0x33373e, EQUIP = 0x474d3a;
const QUADRIL = 0.92;

export function criarSoldado(cor, colete) {
  const g = new THREE.Group();
  const escuro = new THREE.Color(cor).multiplyScalar(0.55).getHex();
  const quadril = grupo(g, 0, QUADRIL, 0);
  zona(malha(quadril, caixa(0.4, 0.17, 0.25), mat(CALCA), 0, 0.02, 0), 'barriga', g);
  malha(quadril, caixa(0.43, 0.06, 0.28), mat(BOTA, 0.6), 0, 0.1, 0);                  // cinto
  malha(quadril, caixa(0.1, 0.14, 0.08), mat(EQUIP), -0.2, 0.01, 0.1);                 // coldre

  // pernas: coxa, joelho, canela e bota
  const pernas = [-0.12, 0.12].map(function (x) {
    const coxa = grupo(quadril, x, 0, 0);
    zona(malha(coxa, capsula(0.098, 0.27), mat(CALCA), 0, -0.21, 0), 'perna', g);
    const joelho = grupo(coxa, 0, -0.44, 0);
    zona(malha(joelho, capsula(0.082, 0.28), mat(CALCA), 0, -0.2, 0), 'perna', g);
    malha(joelho, caixa(0.13, 0.12, 0.07), mat(EQUIP, 0.6), 0, -0.02, 0.07);           // joelheira
    zona(malha(joelho, caixa(0.16, 0.13, 0.27), mat(BOTA, 0.7), 0, -0.415, 0.045), 'perna', g);
    return { coxa:coxa, joelho:joelho };
  });

  // parte de cima: gira para mirar para cima e para baixo
  const tronco = grupo(quadril, 0, 0, 0);
  const cima = grupo(tronco, 0, -QUADRIL, 0);              // dentro dele a altura é medida do chão
  const barriga = zona(malha(cima, capsula(0.17, 0.1), mat(cor), 0, 1.08, 0), 'barriga', g);
  barriga.scale.set(1.08, 1, 0.75);
  const peito = zona(malha(cima, capsula(0.21, 0.14), mat(cor), 0, 1.32, 0), 'peito', g);
  peito.scale.set(1.2, 1, 0.72);
  [-0.29, 0.29].forEach(x => zona(malha(cima, bola(0.105), mat(cor), x, 1.44, 0), 'peito', g));    // ombros
  if (colete) {
    zona(malha(cima, caixa(0.42, 0.38, 0.35), mat(escuro, 0.75), 0, 1.3, 0), 'peito', g);
    [-0.13, 0, 0.13].forEach(x => malha(cima, caixa(0.1, 0.13, 0.06), mat(EQUIP), x, 1.19, 0.2));   // bolsos
    [-0.15, 0.15].forEach(x => malha(cima, caixa(0.07, 0.13, 0.37), mat(EQUIP), x, 1.51, 0));       // alças
    malha(cima, caixa(0.28, 0.3, 0.1), mat(EQUIP), 0, 1.32, -0.22);                                // mochila
  }

  const cabeca = grupo(cima, 0, 1.57, 0);
  malha(cabeca, capsula(0.07, 0.05), mat(PELE), 0, 0.02, 0);                                        // pescoço
  zona(malha(cabeca, bola(0.145), mat(PELE, 0.7), 0, 0.12, 0), 'cabeca', g);
  zona(malha(cabeca, new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42), mat(0x2a2c30), 0, 0.12, 0), 'cabeca', g); // lenço
  [-0.052, 0.052].forEach(x => malha(cabeca, bola(0.019), mat(0x191410, 0.3), x, 0.125, 0.136));    // olhos
  if (colete) {
    zona(malha(cabeca, new THREE.SphereGeometry(0.178, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), mat(escuro, 0.45, 0.25), 0, 0.14, -0.005), 'cabeca', g);
    malha(cabeca, new THREE.TorusGeometry(0.172, 0.014, 6, 24), mat(EQUIP), 0, 0.155, -0.005).rotation.x = Math.PI / 2;
  } else zona(malha(cabeca, new THREE.SphereGeometry(0.152, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(0x3a2a1c), 0, 0.12, -0.01), 'cabeca', g);

  return { g:g, quadril:quadril, tronco:tronco, cima:cima, cabeca:cabeca, pernas:pernas, manga:cor,
    fase:Math.random() * 6, ritmo:0, agacha:0, ar:0, pouso:0, mira:0, coice:0, golpe:0, ultimo:null, tipo:'', partes:[] };
}

/* ---------- Armas ---------- */
function montarArma(tipo) {
  const a = new THREE.Group();
  const cx = (w, h, d, m, x, y, z, rx) => { const p = malha(a, caixa(w, h, d), m, x, y, z); p.rotation.x = rx || 0; return p; };
  const cano = (r, comp, m, y, z) => { const p = malha(a, new THREE.CylinderGeometry(r, r, comp, 14), m, 0, y, z); p.rotation.x = Math.PI / 2; return p; };
  const guarda = (z) => { const p = malha(a, new THREE.TorusGeometry(0.035, 0.007, 6, 14, Math.PI), PRETO, 0, 0.005, z); p.rotation.set(Math.PI, Math.PI / 2, 0); };
  const PRETO = mat(0x2f343c, 0.45, 0.4), ACO = mat(0x6b727d, 0.3, 0.8), MADEIRA = mat(0xa8622c, 0.55), PENTE = mat(0x2a2d33, 0.4, 0.6);
  if (tipo === 'ak') {
    cx(0.055, 0.08, 0.3, PRETO, 0, 0.05, 0.07); cx(0.05, 0.02, 0.28, ACO, 0, 0.098, 0.06);
    cx(0.066, 0.06, 0.17, MADEIRA, 0, 0.035, 0.3); cx(0.045, 0.03, 0.15, MADEIRA, 0, 0.09, 0.3);
    cano(0.015, 0.26, ACO, 0.052, 0.51); cano(0.01, 0.2, ACO, 0.088, 0.46); cano(0.021, 0.05, PRETO, 0.052, 0.64);
    cx(0.016, 0.065, 0.016, PRETO, 0, 0.095, 0.59); cx(0.03, 0.03, 0.03, PRETO, 0, 0.118, 0.19);
    cx(0.048, 0.08, 0.24, MADEIRA, 0, 0.022, -0.19, -0.13); cx(0.052, 0.11, 0.025, PRETO, 0, 0.005, -0.31, -0.13);
    cx(0.04, 0.085, 0.072, PENTE, 0, -0.035, 0.15, -0.22); cx(0.04, 0.08, 0.072, PENTE, 0, -0.1, 0.172, -0.48); cx(0.04, 0.07, 0.072, PENTE, 0, -0.158, 0.212, -0.75);
    cx(0.037, 0.11, 0.048, MADEIRA, 0, -0.04, -0.015, 0.38); guarda(0.055);
  } else if (tipo === 'm4') {
    cx(0.055, 0.085, 0.28, PRETO, 0, 0.05, 0.07); cano(0.036, 0.22, PRETO, 0.05, 0.32);
    [0.25, 0.29, 0.33, 0.37].forEach(z => cano(0.039, 0.012, PENTE, 0.05, z));
    cano(0.013, 0.17, ACO, 0.05, 0.51); cano(0.022, 0.06, PRETO, 0.05, 0.62);
    cx(0.012, 0.07, 0.03, PRETO, 0, 0.1, 0.44);
    cx(0.03, 0.022, 0.24, PENTE, 0, 0.1, 0.07); cx(0.036, 0.05, 0.08, PRETO, 0, 0.135, 0.05); cx(0.02, 0.02, 0.004, mat(0xff3b30, 0.3), 0, 0.14, 0.008);
    cano(0.018, 0.14, ACO, 0.045, -0.14); cx(0.046, 0.11, 0.11, PRETO, 0, 0.025, -0.25); cx(0.05, 0.13, 0.022, PENTE, 0, 0.02, -0.315);
    cx(0.04, 0.17, 0.065, PENTE, 0, -0.075, 0.14, -0.14);
    cx(0.037, 0.11, 0.048, PRETO, 0, -0.04, -0.015, 0.38); guarda(0.055);
  } else if (tipo === 'awp') {
    const VERDE = mat(0x56753f, 0.6);
    cx(0.066, 0.095, 0.5, VERDE, 0, 0.035, 0.11); cx(0.06, 0.15, 0.2, VERDE, 0, 0, -0.22); cx(0.062, 0.04, 0.12, PRETO, 0, 0.09, -0.21);
    cx(0.064, 0.17, 0.025, PRETO, 0, 0, -0.33);
    cano(0.019, 0.48, ACO, 0.052, 0.59); cano(0.03, 0.09, PRETO, 0.052, 0.86);
    cano(0.032, 0.26, PRETO, 0.155, 0.08); cano(0.048, 0.08, PRETO, 0.155, 0.23); cano(0.042, 0.06, PRETO, 0.155, -0.065);
    cano(0.04, 0.004, mat(0x3d7fd0, 0.1, 0.6), 0.155, 0.272);
    cx(0.02, 0.05, 0.03, PENTE, 0, 0.11, 0.02); cx(0.02, 0.05, 0.03, PENTE, 0, 0.11, 0.14);
    cx(0.07, 0.015, 0.015, ACO, -0.06, 0.075, -0.02); cx(0.044, 0.08, 0.09, PENTE, 0, -0.045, 0.15); guarda(0.06);
  } else if (tipo === 'faca') {
    const forma = new THREE.Shape();
    [[0, -0.022], [0.19, -0.022], [0.27, 0.012], [0.2, 0.028], [0.11, 0.02], [0, 0.022]].forEach((p, i) => forma[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    const l = malha(a, new THREE.ExtrudeGeometry(forma, { depth:0.008, bevelEnabled:false }), mat(0xdfe4ea, 0.2, 0.85), 0.004, 0, 0.06);
    l.rotation.y = -Math.PI / 2;
    cx(0.02, 0.08, 0.022, PRETO, 0, 0, 0.055); cx(0.028, 0.038, 0.11, mat(0x1b1d21, 0.9), 0, 0, -0.01);
  } else {
    const deagle = tipo === 'deagle', comp = deagle ? 0.26 : 0.2;
    const cima = deagle ? mat(0xc3c9d1, 0.25, 0.85) : tipo === 'usp' ? mat(0x30343b, 0.35, 0.7) : mat(0x3c4048, 0.45, 0.55);
    cx(0.046, deagle ? 0.055 : 0.044, comp, cima, 0, 0.062, comp / 2 - 0.045); cx(0.042, 0.026, comp - 0.02, PRETO, 0, 0.026, comp / 2 - 0.05);
    cx(0.012, 0.014, 0.012, PRETO, 0, 0.097, comp - 0.06); cx(0.028, 0.014, 0.012, PRETO, 0, 0.097, -0.035);
    cx(0.038, 0.12, 0.056, PRETO, 0, -0.035, -0.008, 0.27); guarda(0.045);
    if (tipo === 'usp') cano(0.024, 0.13, mat(0x23262b, 0.4, 0.6), 0.058, 0.22);
  }
  return a;
}
function membro(pai, de, ate, raio, cor, dono) {
  const a = new THREE.Vector3(...de), b = new THREE.Vector3(...ate), v = b.clone().sub(a);
  const p = malha(pai, capsula(raio, Math.max(0.01, v.length() - raio)), mat(cor));
  p.position.copy(a).add(b).multiplyScalar(0.5);
  p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  return zona(p, 'peito', dono);
}
const DIR = [-0.3, 1.44, 0], ESQ = [0.3, 1.44, 0];
/* braços e arma na posição certa para cada tipo (o boneco olha para +z; a direita dele é -x) */
export function armar(r, tipo) {
  if (r.tipo === tipo) return;
  r.tipo = tipo;
  r.partes.forEach(p => p.parent.remove(p)); r.partes = [];
  const pistola = tipo === 'glock' || tipo === 'usp' || tipo === 'deagle';
  const punho = tipo === 'faca' ? [-0.27, 1.14, 0.34] : pistola ? [-0.03, 1.38, 0.5] : [-0.13, 1.28, 0.25];
  // braço direito e arma ficam num "pivô" no ombro, para a facada mexer o braço inteiro
  const pivo = grupo(r.cima, ...DIR), esq = grupo(r.cima, 0, 0, 0);
  const rel = p => [p[0] - DIR[0], p[1] - DIR[1], p[2] - DIR[2]];
  r.pivo = pivo; r.partes = [pivo, esq];
  const arma = montarArma(tipo); arma.position.set(...rel(punho)); pivo.add(arma); r.arma = arma; r.punho = rel(punho);
  const cot = tipo === 'faca' ? [-0.37, 1.16, 0.08] : pistola ? [-0.22, 1.28, 0.24] : [-0.36, 1.18, 0.06];
  const maoE = tipo === 'faca' ? [0.37, 0.93, 0.16] : pistola ? [0.03, 1.36, 0.5] : [-0.1, 1.29, 0.54];
  const cotE = tipo === 'faca' ? [0.4, 1.17, 0.02] : pistola ? [0.21, 1.27, 0.26] : [0.19, 1.18, 0.3];
  [[pivo, rel(DIR), rel(cot), rel(punho)], [esq, ESQ, cotE, maoE]].forEach(function (l) {
    membro(l[0], l[1], l[2], 0.075, r.manga, r.g);
    membro(l[0], l[2], l[3], 0.062, r.manga, r.g);
    zona(malha(l[0], bola(0.06), mat(LUVA, 0.6), ...l[3]), 'peito', r.g);
  });
  // ponta do cano, onde sai o clarão
  const ponta = { ak:0.68, m4:0.67, awp:0.93, glock:0.18, usp:0.3, deagle:0.23, faca:0 }[tipo];
  r.boca = [punho[0], punho[1] + 0.055, punho[2] + ponta];
}
export function partesAtingiveis(r, lista) { r.g.traverse(p => { if (p.userData.zona) lista.push(p); }); }

/* ---------- Animações ---------- */
const ate = (v, alvo, dt, vel) => v + (alvo - v) * Math.min(1, dt * vel);
export function animar(r, dt, agachado, mira) {
  if (dt <= 0) return;
  const p = r.g.position;
  if (!r.ultimo || r.ultimo.distanceTo(p) > 2) r.ultimo = p.clone();     // nasceu ou foi movido
  const dx = p.x - r.ultimo.x, dz = p.z - r.ultimo.z;
  r.ultimo.copy(p);
  const dist = Math.hypot(dx, dz), v = dist / dt, giro = r.g.rotation.y;
  const frente = dist ? (dx * Math.sin(giro) + dz * Math.cos(giro)) / dist : 1;
  const lado = dist ? (dx * Math.cos(giro) - dz * Math.sin(giro)) / dist : 0;
  r.ritmo = ate(r.ritmo, Math.min(1, v / 4.3), dt, 9);
  r.agacha = ate(r.agacha, agachado ? 1 : 0, dt, 11);
  const noAr = p.y > 0.08 ? 1 : 0;
  if (!noAr && r.ar > 0.5) r.pouso = 1;
  r.ar = noAr ? ate(r.ar, 1, dt, 14) : 0;
  r.pouso = Math.max(0, r.pouso - dt * 4);
  r.mira = ate(r.mira, mira || 0, dt, 12);
  r.coice = Math.max(0, r.coice - dt * 9);
  r.fase += dist * (r.agacha > 0.5 ? 3.4 : 2.5);

  const corre = r.ritmo * (1 - r.ar), baixo = Math.min(1, r.agacha + Math.sin(r.pouso * Math.PI) * 0.35);
  const respira = Math.sin(performance.now() / 600 + r.fase) * 0.008 * (1 - r.ritmo);
  r.quadril.position.y = QUADRIL - 0.45 * baixo + Math.abs(Math.cos(r.fase)) * 0.06 * corre - 0.03 * corre + respira;
  r.quadril.rotation.z = Math.sin(r.fase) * 0.04 * corre;
  r.pernas.forEach(function (perna, i) {
    const f = r.fase + i * Math.PI, passo = Math.sin(f) * 0.8 * corre * (1 - 0.5 * r.agacha);
    let coxa = -passo * frente - 1.25 * baixo;
    let joelho = Math.max(0, Math.cos(f) * (frente < -0.2 ? -1 : 1)) * 1.35 * corre + 2.1 * baixo + 0.04;
    coxa += ((i ? -0.3 : -0.95) - coxa) * r.ar;
    joelho += ((i ? 0.7 : 1.5) - joelho) * r.ar;
    perna.coxa.rotation.set(coxa, 0, passo * lado * 0.55);
    perna.joelho.rotation.x = joelho;
  });
  r.tronco.rotation.set(0.2 * corre * Math.max(0, frente) + 0.16 * r.agacha - r.mira * 0.6, Math.sin(r.fase) * 0.09 * corre, -lado * 0.07 * corre);
  r.cabeca.rotation.x = -r.mira * 0.35 - 0.12 * r.agacha;
  r.cabeca.rotation.y = -r.tronco.rotation.y;
  if (!r.pivo) return;
  r.golpe = Math.max(0, r.golpe - dt * 3);
  const s = Math.sin(r.golpe * Math.PI), corte = Math.sin(r.golpe * Math.PI * 2);
  r.pivo.rotation.set(-s * 1.15, s * 0.5 + corte * 0.55, 0);
  r.pivo.position.z = DIR[2] - r.coice * 0.05;
  r.arma.rotation.x = -r.coice * 0.14;
}
