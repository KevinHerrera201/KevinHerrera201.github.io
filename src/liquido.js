// Vidrio líquido para elementos de la página: brillo que sigue al mouse y, donde el navegador
// lo permite (Chromium), refracción real del fondo con un mapa de desplazamiento por elemento.
const NS = 'http://www.w3.org/2000/svg';
let svg, n = 0;

function mapa(w, h, radio, bisel) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), d = x.createImageData(w, h);
  const sd = (px, py) => { const qx = Math.abs(px - w / 2) - w / 2 + radio, qy = Math.abs(py - h / 2) - h / 2 + radio; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radio; };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const s = sd(i + 0.5, j + 0.5), b = Math.min(1, Math.max(0, 1 + s / bisel)), f = b ** 3;
    const gx = sd(i + 1.5, j + 0.5) - sd(i - 0.5, j + 0.5), gy = sd(i + 0.5, j + 1.5) - sd(i + 0.5, j - 0.5), g = Math.hypot(gx, gy) || 1;
    d.data[k] = 128 - gx / g * f * 127; d.data[k + 1] = 128 - gy / g * f * 127; d.data[k + 2] = 128; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return c.toDataURL();
}

function refractar(el) {
  const id = 'vl' + ++n, f = document.createElementNS(NS, 'filter'), im = document.createElementNS(NS, 'feImage'), dm = document.createElementNS(NS, 'feDisplacementMap');
  const set = (e, o) => Object.entries(o).forEach(([k, v]) => e.setAttribute(k, v));
  set(f, { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: 0, y: 0 });
  set(dm, { in: 'SourceGraphic', in2: 'm', xChannelSelector: 'R', yChannelSelector: 'G', scale: el.dataset.liquido || 60 });
  f.append(im, dm); svg.append(f);
  let w = 0, h = 0, espera;
  new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => {
    const W = Math.round(el.offsetWidth), H = Math.round(el.offsetHeight);
    if (!W || !H || (W === w && H === h) || W * H > 900000) return;
    w = W; h = H;
    const radio = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, W / 2, H / 2);
    set(f, { width: W, height: H });
    set(im, { href: mapa(W, H, radio, Math.min(40, H / 2)), x: 0, y: 0, width: W, height: H, result: 'm', preserveAspectRatio: 'none' });
    el.style.backdropFilter = `url(#${id}) blur(${el.dataset.velo || 6}px) saturate(1.15)`;
  }, 60); }).observe(el);
}

export function liquido(mouse) {
  const els = [...document.querySelectorAll('[data-liquido]')];
  if (navigator.userAgentData?.brands.some(b => b.brand === 'Chromium')) {
    svg = document.body.appendChild(document.createElementNS(NS, 'svg'));
    svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0';
    els.forEach(refractar);
  }
  if (mouse) document.querySelectorAll('.vidrio').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true }));
}
