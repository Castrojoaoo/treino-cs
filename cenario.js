/* Visual dos mapas: céu, luz com sombra, texturas e enfeites. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

let leve = false, soma = 0, quadros = 0;

function tela(lado, desenho) {
  const c = document.createElement('canvas'); c.width = c.height = lado;
  desenho(c.getContext('2d'), lado);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
const sorte = (a, b) => a + Math.random() * (b - a);
const tom = (cor, f) => '#' + new THREE.Color(cor).multiplyScalar(f).getHexString();
function graos(g, n, lado, forca, tam) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.55 ? 'rgba(0,0,0,' + sorte(0.02, forca) + ')' : 'rgba(255,255,255,' + sorte(0.02, forca) + ')';
    g.fillRect(Math.random() * lado, Math.random() * lado, sorte(1, tam), sorte(1, tam));
  }
}
function texParede(cor, junta) {          // blocos de pedra, um de cada tom
  return tela(512, function (g) {
    g.fillStyle = junta; g.fillRect(0, 0, 512, 512);
    const alt = 64, larg = 128;
    for (let y = 0; y < 512; y += alt) for (let x = (y / alt) % 2 ? -larg / 2 : 0; x < 512; x += larg) {
      g.fillStyle = tom(cor, sorte(0.88, 1.1)); g.fillRect(x + 3, y + 3, larg - 6, alt - 6);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 3, y + 3, larg - 6, 4);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 3, y + alt - 8, larg - 6, 5);
    }
    graos(g, 7000, 512, 0.12, 4);
    const s = g.createLinearGradient(0, 320, 0, 512); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(40,25,10,.3)');
    g.fillStyle = s; g.fillRect(0, 320, 512, 192);
  });
}
function texChao(cor, pedras) {
  return tela(512, function (g) {
    g.fillStyle = tom(cor, pedras ? 0.78 : 1); g.fillRect(0, 0, 512, 512);
    if (pedras) for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) {
      g.fillStyle = tom(cor, sorte(0.9, 1.12));
      g.beginPath(); g.roundRect(x + 3 + sorte(-1, 2), y + 3 + sorte(-1, 2), 57, 57, 9); g.fill();
    } else for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '90,60,25' : '255,240,205') + ',.07)';
      g.beginPath(); g.arc(sorte(40, 470), sorte(40, 470), sorte(12, 40), 0, 7); g.fill();
    }
    graos(g, 9000, 512, 0.13, 4);
  });
}
function texCaixa(cor) {
  return tela(256, function (g) {
    for (let x = 0; x < 256; x += 51) {
      g.fillStyle = tom(cor, sorte(0.9, 1.12)); g.fillRect(x, 0, 51, 256);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 2, 256);
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(40,20,0,.18)'; g.fillRect(x + sorte(4, 46), sorte(0, 200), 1.5, sorte(20, 70)); }
    }
    g.strokeStyle = tom(cor, 0.72); g.lineWidth = 30; g.strokeRect(15, 15, 226, 226);
    g.lineWidth = 24; g.beginPath(); g.moveTo(30, 226); g.lineTo(226, 30); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.strokeRect(30, 30, 196, 196); g.strokeRect(1, 1, 254, 254);
    g.fillStyle = '#c9ccd1'; [[15, 15], [241, 15], [15, 241], [241, 241], [128, 15], [128, 241]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); });
    graos(g, 1800, 256, 0.12, 3);
  });
}
function texCeu(cor) {
  return tela(1024, function (g) {
    const s = g.createLinearGradient(0, 0, 0, 560);
    s.addColorStop(0, tom(cor, 0.55)); s.addColorStop(1, tom(cor, 1.08));
    g.fillStyle = s; g.fillRect(0, 0, 1024, 1024);
    for (let n = 0; n < 16; n++) {
      const x = sorte(60, 960), y = sorte(200, 430);
      for (let i = 0; i < 14; i++) {
        const cx = x + sorte(-60, 60), cy = y + sorte(-10, 12), r = sorte(12, 34);
        const b = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        b.addColorStop(0, 'rgba(255,255,255,.3)'); b.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = b; g.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  });
}

/* ajusta o desenhista uma vez */
export function prepararRender(renderer) {
  renderer.shadowMap.enabled = !leve;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
}
/* se o computador não aguentar, desliga as sombras sozinho */
export function medirDesempenho(dt, renderer, cena) {
  if (leve || dt <= 0) return;
  soma += dt; quadros++;
  if (soma < 3) return;
  if (quadros / soma < 32) {
    leve = true; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1);
    cena.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  }
  soma = 0; quadros = 0;
}

export function iluminar(cena, m) {
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.MeshBasicMaterial({ map:texCeu(m.ceu), side:THREE.BackSide, fog:false, toneMapped:false }));
  cena.add(ceu);
  cena.fog = new THREE.Fog(m.ceu, 35, 90);
  cena.add(new THREE.HemisphereLight(0xdcecff, 0xa8906c, 1.95));
  const sol = new THREE.DirectionalLight(0xffedc7, 2.4); sol.position.set(17, 30, 11);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  const s = sol.shadow.camera; s.left = s.bottom = -34; s.right = s.top = 34; s.near = 5; s.far = 80;
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  cena.add(sol);
}

export function materiais(m) {
  return {
    parede:new THREE.MeshStandardMaterial({ map:texParede(m.parede, m.junta), roughness:0.95 }),
    caixa:new THREE.MeshStandardMaterial({ map:texCaixa(m.caixa), roughness:0.75 }),
    chao:t => { const x = texChao(m.chao, m.id !== 'areia'); x.repeat.set(t[0], t[1]); return new THREE.MeshStandardMaterial({ map:x, roughness:1 }); }
  };
}

/* só enfeite: não atrapalha andar nem atirar */
export function enfeitar(cena, m, grade, CEL, mundoX, mundoZ) {
  const M = (cor, a) => new THREE.MeshStandardMaterial({ color:cor, roughness:a === undefined ? 0.9 : a });
  const pedra = M(new THREE.Color(m.parede).multiplyScalar(1.15)), base = M(new THREE.Color(m.parede).multiplyScalar(0.55));
  const moldura = M(0x6d4a2c, 0.7), vidro = new THREE.MeshStandardMaterial({ color:0x2b4256, roughness:0.15, metalness:0.6 });
  const toldos = [0xb5402f, 0x2f7d8c, 0xd99a2b];
  const por = (geo, mat, x, y, z, giro) => { const p = new THREE.Mesh(geo, mat); p.position.set(x, y, z); p.rotation.y = giro || 0; p.castShadow = p.receiveShadow = true; cena.add(p); return p; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const topo = B(CEL + 0.16, 0.22, CEL + 0.16), pe = B(CEL + 0.08, 0.35, CEL + 0.08);
  let face = 0;
  grade.forEach(function (linha, l) {
    for (let c = 0; c < linha.length; c++) {
      if (linha[c] !== '#') continue;
      const x = mundoX(c), z = mundoZ(l);
      por(topo, pedra, x, 4.31, z); por(pe, base, x, 0.175, z);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        const viz = grade[l + d[1]] && grade[l + d[1]][c + d[0]];
        if (!viz || viz === '#') return;
        face++;
        if (face % 4) return;                        // uma janela a cada 4 paredes
        const giro = Math.atan2(d[0], d[1]), em = (dist, y, geo, mat) =>
          por(geo, mat, x + d[0] * dist, y, z + d[1] * dist, giro);
        em(CEL / 2 + 0.02, 2.55, B(1.1, 1.2, 0.08), moldura);
        em(CEL / 2 + 0.07, 2.55, B(0.9, 1.0, 0.02), vidro);
        em(CEL / 2 + 0.09, 2.55, B(0.07, 1.0, 0.03), moldura);
        em(CEL / 2 + 0.11, 1.9, B(1.3, 0.1, 0.22), pedra);
        if (face % 8 === 0) {                        // toldo
          const t = em(CEL / 2 + 0.32, 3.3, B(1.5, 0.08, 0.65), M(toldos[(face / 8) % 3]));
          t.rotation.order = 'YXZ'; t.rotation.x = 0.4;
        }
      });
    }
  });
  // prédios ao longe, atrás das muralhas
  const larg = grade[0].length * CEL / 2, fundo = grade.length * CEL / 2;
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, x = Math.cos(a) * (larg + sorte(6, 16)), z = Math.sin(a) * (fundo + sorte(6, 16));
    const h = sorte(6, 12), w = sorte(3.5, 7), giro = sorte(0, 1);
    por(B(w, h, w), M(new THREE.Color(m.parede).multiplyScalar(sorte(0.75, 1.1))), x, h / 2, z, giro);
    por(B(w * 1.08, 0.3, w * 1.08), base, x, h, z, giro);
  }
  // pedrinhas no chão
  const livres = [];
  grade.forEach((linha, l) => { for (let c = 0; c < linha.length; c++) if (linha[c] === '.') livres.push([mundoX(c), mundoZ(l)]); });
  const pedrinhas = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.07), base, 260), o = new THREE.Object3D();
  for (let i = 0; i < 260; i++) {
    const q = livres[Math.floor(Math.random() * livres.length)];
    o.position.set(q[0] + sorte(-1.4, 1.4), 0.02, q[1] + sorte(-1.4, 1.4));
    o.rotation.set(sorte(0, 3), sorte(0, 3), 0); o.scale.setScalar(sorte(0.4, 1.3)); o.updateMatrix();
    pedrinhas.setMatrixAt(i, o.matrix);
  }
  pedrinhas.receiveShadow = true; cena.add(pedrinhas);
}
