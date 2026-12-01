import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, Float32BufferAttribute, CanvasTexture, MeshStandardMaterial,
  Mesh, DirectionalLight, HemisphereLight, Vector3, DoubleSide, SRGBColorSpace, PCFShadowMap, NoToneMapping
} from 'three';
import { pintar } from './papel.js';
import { vidrio } from './vidrio3d.js';

const ANCHO = 3.3, PASO = 0.05, COLS = 8;
// Qué mira la lente en cada parada: altura en el papel, desvío lateral y tamaño (en anchos de papel).
const FOCOS = [[0.464, 0, 0.62, 0.125], [0.532, 0, 0.64, 0.175], [0.3, 0.5, 0.32, 0.22], [0.69, 0, 0.62, 0.13], [0.307, 0, 0.64, 0.21]];
const suave = t => t * t * (3 - 2 * t);
const entre = (a, b, t) => a + (b - a) * t;
const limitar = t => Math.min(1, Math.max(0, t));

// La cinta es una sola hoja: tramos planos (donde se lee) unidos por dobleces y giros.
// a: cuánto se dobla hacia el frente; g: vueltas sobre sí misma; x: a dónde se desplaza.
const TRAMOS = [
  { l: 6, x: 2.5 },
  { l: 6.4, x: 2.5, papel: 'portada' },
  { l: 8.5, x: 2.5, g: 1 },
  { l: 7.4, x: 2.5, papel: 'caja' },
  { l: 11, x: -2.5, a: 2.15 },
  { l: 7.4, x: -2.5, papel: 'bodega' },
  { l: 10, x: 2.5, g: -1 },
  { l: 7.4, x: 2.5, papel: 'tienda' },
  { l: 11, x: -2.5, a: -2.15 },
  { l: 7.4, x: -2.5, papel: 'dueno' },
  { l: 9, x: -1, g: 0.5 }
];

function construir() {
  const filas = [], bloques = [];
  const pos = new Vector3(0, 8.2, 0);
  let x0 = 2.5, giro0 = 0, s = 0;
  TRAMOS.forEach((t, k) => {
    const n = Math.round(t.l / PASO), ini = filas.length ? filas.length - 1 : 0;
    const desde = filas.length ? 1 : 0;
    for (let i = desde; i <= n; i++) {
      const u = i / n, theta = (t.a || 0) * Math.sin(Math.PI * u) ** 2 + Math.sin((s + i * PASO) * 0.5) * 0.06;
      const x = entre(x0, t.x, suave(u)), xPrev = entre(x0, t.x, suave(Math.max(0, u - 1 / n)));
      if (i || !k) { pos.y -= Math.cos(theta) * PASO; pos.z += Math.sin(theta) * PASO; }
      pos.x = x;
      const tan = new Vector3((x - xPrev) / PASO, -Math.cos(theta), Math.sin(theta)).normalize();
      const w = new Vector3(1, 0, 0).addScaledVector(tan, -tan.x).normalize();
      w.applyAxisAngle(tan, giro0 + (t.g || 0) * Math.PI * 2 * suave(u));
      filas.push({ p: pos.clone(), w, n: new Vector3().crossVectors(tan, w), s: s + i * PASO });
    }
    // Cada doblez empuja la hoja hacia el frente; el regreso queda repartido en los tramos siguientes.
    bloques.push({ ini, fin: filas.length - 1, papel: t.papel, largo: t.l });
    x0 = t.x; giro0 += (t.g || 0) * Math.PI * 2; s += t.l;
  });
  return { filas, bloques };
}

function malla(filas, b, textura, u) {
  const P = [], N = [], T = [], I = [], S = [], filasB = b.fin - b.ini;
  for (let i = 0; i <= filasB; i++) {
    const f = filas[b.ini + i];
    for (let j = 0; j <= COLS; j++) {
      const c = j / COLS * 2 - 1, comba = c * c * 0.07;
      const v = f.p.clone().addScaledVector(f.w, c * ANCHO / 2).addScaledVector(f.n, comba);
      const n = f.n.clone().addScaledVector(f.w, -c * 0.085).normalize();
      P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); T.push(j / COLS, 1 - i / filasB); S.push(f.s);
    }
  }
  for (let i = 0; i < filasB; i++) for (let j = 0; j < COLS; j++) {
    const a = i * (COLS + 1) + j, d = a + COLS + 1;
    I.push(a, d, a + 1, a + 1, d, d + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new Float32BufferAttribute(T, 2));
  g.setAttribute('aS', new Float32BufferAttribute(S, 1));
  g.setIndex(I);
  const m = new MeshStandardMaterial({ map: textura, side: DoubleSide, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = u.t; sh.uniforms.uSale = u.sale;
    sh.vertexShader = 'uniform float uT;attribute float aS;varying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvS=aS;transformed+=objectNormal*(sin(aS*.85-uT*1.1)*.07+sin(aS*.3+uT*.6)*.06);');
    sh.fragmentShader = 'uniform float uSale;varying float vS;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      'if(vS>uSale+sin(vMapUv.x*94.)*.07)discard;\n#include <map_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.86,.88,.90);');
  };
  const me = new Mesh(g, m);
  me.castShadow = me.receiveShadow = true;
  return me;
}

export async function iniciar(lienzo, { movil, quieto, barra, tarjeta }) {
  await Promise.all(['400 40px Archivo', '800 40px Archivo'].map(f => document.fonts.load(f, 'Aá0')));
  const r = new WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NoToneMapping;
  r.shadowMap.enabled = !movil;
  r.shadowMap.type = PCFShadowMap;

  const escena = new Scene(), cam = new PerspectiveCamera(34, 1, 0.1, 80);
  escena.add(new HemisphereLight(0xffffff, 0xcfd6de, 2.2));
  const sol = new DirectionalLight(0xfffaf2, 1.95);
  sol.castShadow = !movil;
  sol.shadow.mapSize.set(1536, 1536);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 11, bottom: -11, near: 1, far: 40 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; sol.shadow.radius = 5; sol.shadow.intensity = 0.55;
  escena.add(sol, sol.target);

  const { filas, bloques } = construir(), u = { t: { value: 0 }, sale: { value: 0 } };
  const total = filas.at(-1).s, px = movil ? 512 : 768, paradas = [], focos = [], gl = vidrio(r, movil);
  escena.add(gl.mallaFondo);
  let focoBajo;
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  for (const b of bloques) {
    const c = document.createElement('canvas');
    c.width = px; c.height = Math.round(px * b.largo / ANCHO);
    pintar(c, b.papel);
    const tx = new CanvasTexture(c);
    tx.colorSpace = SRGBColorSpace; tx.anisotropy = aniso;
    escena.add(malla(filas, b, tx, u));
    if (b.papel) {
      const [v, l] = FOCOS[paradas.length], f = filas[Math.round(b.ini + (b.fin - b.ini) * v)];
      focos.push({ p: f.p.clone().addScaledVector(f.w, l * ANCHO / 2), w: f.w.clone() });
      if (!paradas.length) { const k = filas[Math.round(b.ini + (b.fin - b.ini) * 0.464)]; focoBajo = { p: k.p.clone(), w: k.w.clone() }; }
      paradas.push(filas[Math.round((b.ini + b.fin) / 2)].p.clone());
    }
  }

  let ancho = 0, alto = 0, meta = 0, actual = 0, mx = 0, my = 0, sx = 0, sy = 0, activo = true, pedido = 0, inicio = 0;
  const mira = new Vector3(), ojo = new Vector3();
  const medir = () => {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    if (!ancho || !alto) return;
    r.setSize(ancho, alto, false);
    cam.aspect = ancho / alto; cam.updateProjectionMatrix(); gl.medir(ancho, alto);
  };

  // La lente es un resorte: persigue su foco (o el mouse si está sobre el papel) y se estira al moverse.
  const L = { x: 0, y: 0, vx: 0, vy: 0, w: 60, h: 60, gx: 0, gy: 0, listo: false }, v1 = new Vector3(), v2 = new Vector3();
  let tx = 0, ty = 0, uso = -9, pt = 0;
  const aPx = (v, o) => { o.copy(v).project(cam); o.x = (o.x + 1) / 2 * ancho; o.y = (1 - o.y) / 2 * alto; return o; };
  const caja = (el, c) => { const b = el.getBoundingClientRect(); return [b.left - c.left + b.width / 2, b.top - c.top + b.height / 2, b.width / 2, b.height / 2]; };
  function lente(p, t) {
    const n = Math.round(p), bajo = !n && cam.aspect < 0.85, f = bajo ? focoBajo : focos[n], [fw, fh] = bajo ? [0.6, 0.11] : FOCOS[n].slice(2), U = gl.u;
    aPx(f.p, v1); aPx(v2.copy(f.p).addScaledVector(f.w, ANCHO), v2);
    const papel = Math.abs(v2.x - v1.x), mano = !movil && t - uso < 1.6 && Math.abs(tx - (v1.x - FOCOS[n][1] * papel / 2)) < papel * 0.75;
    const viaje = limitar((Math.abs(p - n) - 0.16) / 0.3);
    const dx = mano ? tx : v1.x + (quieto ? 0 : Math.sin(t * 0.7) * 4), dy = mano ? ty : v1.y + (quieto ? 0 : Math.cos(t * 0.9) * 5);
    const r0 = papel * 0.2, ancho2 = (mano ? Math.max(0.26, fw * 0.8) : fw) * papel, alto2 = (mano ? Math.max(0.17, fh) : fh) * papel;
    if (!L.listo || quieto) { Object.assign(L, { x: dx, y: dy, gx: dx, gy: dy, w: ancho2, h: alto2, listo: true }); }
    L.vx = (L.vx + (dx - L.x) * 0.055) * 0.76; L.vy = (L.vy + (dy - L.y) * 0.055) * 0.76;
    L.x += L.vx; L.y += L.vy; L.gx += (L.x - L.gx) * 0.085; L.gy += (L.y - L.gy) * 0.085;
    const est = Math.min(26, Math.hypot(L.vx, L.vy) * 1.1), ux = Math.abs(L.vx) / (Math.abs(L.vx) + Math.abs(L.vy) + 0.01);
    L.w += (entre(ancho2, r0, viaje) + est * (ux * 1.4 - 0.4) - L.w) * 0.11; L.h += (entre(alto2, r0, viaje) + est * (1 - ux * 1.4) - L.h) * 0.11;
    U.lente.value.set(L.x, L.y, Math.max(24, L.w), Math.max(22, L.h));
    U.gota.value.set(L.gx, L.gy, Math.min(L.w, L.h) * (0.3 + 0.36 * viaje), 0);
    U.radios.value.x = Math.min(L.w, L.h);
    U.pl.value = quieto ? 1 : limitar((t - 1.3) / 0.7);
    U.luz.value.set(-0.55 - sx * 0.5, -0.83 + sy * 0.25).normalize();
    const c = lienzo.getBoundingClientRect(), a = tarjeta();
    if (a) U.tarj.value.set(...caja(a, c));
    pt += ((a ? 1 : 0) - pt) * (quieto ? 1 : 0.14); U.pt.value = pt;
    if (barra && barra.offsetParent) { U.barra.value.set(...caja(barra, c)); U.pb.value = 1; } else U.pb.value = 0;
  }

  function camara(p) {
    const i = Math.min(paradas.length - 2, Math.floor(p)), f = suave(limitar((p - i - 0.18) / 0.64));
    const a = paradas[i], b = paradas[i + 1], vertical = cam.aspect < 0.85;
    const dist = vertical ? 16.5 : cam.aspect < 1.3 ? 14.5 : 11.4;
    mira.lerpVectors(a, b, f);
    const lejos = Math.sin(Math.PI * f) * (vertical ? 3 : 4.2);
    if (vertical) {
      ojo.set(mira.x + sx * 0.3, mira.y - 3.1, mira.z + dist + lejos);
      mira.y -= 3.1;
    } else {
      const lado = cam.aspect < 1.3 ? 0.72 : 1;
      ojo.set(mira.x * (1 - lado) + sx * 0.9 - mira.x * 1.05, mira.y + 0.2 - sy * 0.5, mira.z + dist + lejos);
      mira.x *= 1 - lado;
    }
    cam.position.copy(ojo); cam.lookAt(mira);
    sol.position.set(ojo.x - 6, mira.y + 8, mira.z + 12);
    sol.target.position.set(mira.x, mira.y - 1, mira.z);
    sol.target.updateMatrixWorld();
  }

  function cuadro(ms) {
    pedido = 0;
    if (!inicio) inicio = ms;
    const t = (ms - inicio) / 1000;
    actual += (meta - actual) * (quieto ? 1 : 0.11);
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;
    u.t.value = quieto ? 0 : t;
    u.sale.value = quieto ? total : Math.max(limitar((t - 0.15) / 1.5) * 21, actual > 0.01 || t > 1.7 ? total : 0);
    const p = limitar(actual / (paradas.length - 1)) * (paradas.length - 1);
    camara(p); cam.updateMatrixWorld(); gl.tono(p, quieto ? 0 : t); lente(p, t);
    gl.pintar(escena, cam);
    if (activo && !quieto) pedir();
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };

  new ResizeObserver(() => { medir(); pedir(); }).observe(lienzo);
  if (!movil) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; const c = lienzo.getBoundingClientRect(); tx = e.clientX - c.left; ty = e.clientY - c.top; uso = inicio ? (performance.now() - inicio) / 1000 : -9; }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && activo) pedir(); });
  medir(); pedir();
  return {
    avance(p) { meta = p; if (activo) pedir(); },
    activar(v) { activo = v; if (v) pedir(); }
  };
}
