import Lenis from 'lenis';
import { caja } from './caja.js';
import { liquido } from './liquido.js';

// Testimonios: solo citas reales y con permiso. La sección aparece sola cuando hay al menos una.
// { cita: "Lo que dijo", nombre: "Nombre", negocio: "Negocio" }
const TESTIMONIOS = [];

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const limitar = t => Math.min(1, Math.max(0, t));
document.documentElement.classList.add('listo');

// Desplazamiento suave solo con mouse; en táctil y con movimiento reducido queda el nativo.
let lenis;
if (fino && !quieto) {
  lenis = new Lenis({ autoRaf: true, lerp: 0.12 });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), d = a && document.getElementById(a.hash.slice(1));
    if (!d) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    lenis.scrollTo(d, { offset: a.classList.contains('saltar') ? 0 : -8, duration: 1.4, onComplete: () => { d.tabIndex = -1; d.focus({ preventScroll: true }); } });
  });
}

// El recorrido de la venta
const viaje = $('.viaje');
if (viaje) {
  const lienzo = $('#papel3d'), paradas = $$('.parada'), N = paradas.length;
  let escena, ultima = null;
  const actualizar = () => {
    const r = viaje.getBoundingClientRect(), p = limitar(-r.top / (r.height - innerHeight)) * (N - 1), n = Math.round(p), quietoEn = Math.abs(p - n) < 0.27 ? n : -1;
    escena?.avance(p);
    if (n + quietoEn * 10 === ultima) return;
    ultima = n + quietoEn * 10;
    paradas.forEach((e, i) => { e.classList.toggle('activa', i === quietoEn); e.classList.toggle('antes', i < p); e.inert = i !== n; });
    $('.viaje-fijo').dataset.n = n;
  };
  const sin3d = () => { document.documentElement.classList.add('sin3d'); removeEventListener('scroll', actualizar); paradas.forEach(e => { e.inert = false; }); };
  addEventListener('scroll', actualizar, { passive: true });
  addEventListener('resize', actualizar);
  actualizar();
  const prueba = document.createElement('canvas').getContext('webgl2');
  if (!prueba) sin3d();
  else {
    prueba.getExtension('WEBGL_lose_context')?.loseContext();
    import('./escena.js').then(m => m.iniciar(lienzo, { movil: innerWidth < 900 || !fino, quieto, barra: $('.menu'), tarjeta: () => $('.parada.tarj.activa') })).then(e => {
      escena = e;
      lienzo.classList.add('pintado');
      ultima = null; actualizar();
      new IntersectionObserver(([x]) => escena.activar(x.isIntersecting)).observe(viaje);
      lienzo.addEventListener('webglcontextlost', ev => { ev.preventDefault(); escena.activar(false); sin3d(); });
    }).catch(sin3d);
  }
}

// La declaración se lee palabra por palabra
const gran = $('.gran');
if (gran && !quieto) {
  const t = gran.textContent;
  gran.innerHTML = `<span class="sr">${t}</span>` + t.split(' ').map(w => `<span class="p" aria-hidden="true">${w}</span>`).join(' ');
  const ps = $$('.gran .p');
  const leer = () => { const r = gran.getBoundingClientRect(), k = limitar((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.36)) * ps.length; ps.forEach((e, i) => e.classList.toggle('ya', i < k)); };
  addEventListener('scroll', leer, { passive: true }); leer();
}

// Barra: se esconde al bajar y vuelve al subir; sobre fondo oscuro cambia de tinta
const barra = $('.barra');
let antes = scrollY;
const pintarBarra = () => {
  const d = document.elementsFromPoint(innerWidth / 2, 36).find(e => !barra.contains(e) && e.closest('main,footer')), v = d?.closest('.viaje-fijo');
  barra.classList.toggle('sobre3d', !!v && !document.documentElement.classList.contains('sin3d'));
  barra.dataset.tono = d?.closest('footer,.c-celulares,.c-fin') || v?.dataset.n === '4' ? 'claro' : 'oscuro';
  if (Math.abs(scrollY - antes) > 6) { barra.classList.toggle('oculta', scrollY > antes && scrollY > innerHeight * 0.6 && !barra.contains(document.activeElement)); antes = scrollY; }
};
addEventListener('scroll', pintarBarra, { passive: true });
barra.addEventListener('focusin', () => barra.classList.remove('oculta'));
pintarBarra();

const btn = $('.menu-btn'), menu = $('#menu');
const abrir = v => { menu.classList.toggle('abierto', v); barra.classList.toggle('abierta', v); btn.setAttribute('aria-expanded', v); btn.textContent = v ? 'Cerrar' : 'Menú'; };
btn.addEventListener('click', () => abrir(!menu.classList.contains('abierto')));
menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); btn.focus(); } });

// Índice: la vista previa sigue al mouse
const vista = $('.vista');
if (vista && fino) {
  const imgs = [...vista.children];
  new IntersectionObserver(([x], o) => { if (!x.isIntersecting) return; imgs.forEach(m => { m.src = m.dataset.src; }); o.disconnect(); }, { rootMargin: '600px' }).observe($('.filas'));
  let x = 0, y = 0, vx = 0, vy = 0, corre = false;
  const mover = () => {
    vx += (x - vx) * (quieto ? 1 : 0.16); vy += (y - vy) * (quieto ? 1 : 0.16);
    vista.style.translate = `${vx}px ${vy}px`;
    corre = vista.classList.contains('ver') || Math.abs(x - vx) > 1;
    if (corre) requestAnimationFrame(mover);
  };
  $$('.filas details').forEach((d, i) => {
    const s = d.firstElementChild;
    s.addEventListener('pointermove', e => {
      x = Math.min(Math.max(e.clientX + 30, innerWidth * 0.56), innerWidth - vista.offsetWidth - 20); y = Math.min(Math.max(e.clientY - vista.offsetHeight / 2, 90), innerHeight - vista.offsetHeight - 20);
      if (!vista.classList.contains('ver')) { vx = x; vy = y; }
      vista.classList.toggle('ver', !d.open);
      imgs.forEach((m, k) => m.classList.toggle('ver', k === i));
      if (!corre) { corre = true; requestAnimationFrame(mover); }
    });
    s.addEventListener('pointerleave', () => vista.classList.remove('ver'));
    s.addEventListener('click', () => vista.classList.remove('ver'));
  });
  addEventListener('scroll', () => vista.classList.remove('ver'), { passive: true });
}

const video = $('#video');
if (video) {
  const play = $('#play');
  play.addEventListener('click', () => { video.play(); video.focus(); });
  video.addEventListener('play', () => { play.hidden = true; });
}

if (TESTIMONIOS.length && $('#voces')) {
  TESTIMONIOS.forEach(t => { const b = document.createElement('blockquote'), c = document.createElement('cite'); b.textContent = t.cita; c.textContent = t.nombre + ', ' + t.negocio; b.append(c); $('#voces-lista').append(b); });
  $('#voces').hidden = false;
}

if ($('#productos')) {
  caja(quieto);
  const gracias = () => {
    if (location.hash !== '#gracias') return;
    $('#form').hidden = $('#cot-intro').hidden = true;
    $('#gracias').hidden = false; $('#gracias').focus();
  };
  addEventListener('hashchange', gracias); gracias();
}

// La cinta también pasa por detrás de las secciones de abajo, a otra velocidad que el contenido
const cintas = $$('.cinta');
if (cintas.length && !quieto) {
  const mover = () => cintas.forEach(c => { const r = c.parentElement.getBoundingClientRect(); if (r.bottom > -300 && r.top < innerHeight + 300) c.style.transform = `translateY(${(innerHeight / 2 - r.top - r.height / 2) * -0.16}px)`; });
  addEventListener('scroll', mover, { passive: true }); mover();
}

liquido(fino && !quieto);

// Selector de rubro: una gota de vidrio se desliza hasta la opción elegida
const rubros = $('.rubros .riel');
if (rubros) {
  const gota = rubros.appendChild(Object.assign(document.createElement('i'), { className: 'gota' }));
  const mover = () => { const e = rubros.querySelector('input:checked + span'); if (e) Object.assign(gota.style, { width: e.offsetWidth + 'px', height: e.offsetHeight + 'px', translate: `${e.parentElement.offsetLeft}px ${e.parentElement.offsetTop}px` }); };
  rubros.addEventListener('change', mover);
  new ResizeObserver(mover).observe(rubros);
}
