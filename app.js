// Testimonios: solo citas reales y con permiso. La sección aparece sola cuando hay al menos una.
// { cita: "Lo que dijo", nombre: "Nombre", negocio: "Negocio" }
const TESTIMONIOS = [];

const ICONOS = {
  taladro: '<path d="M6 12h22l6 5v6l-6 3H16l3 14H9L6 26zM34 20h8"/>',
  cinta: '<circle cx="22" cy="22" r="14"/><circle cx="22" cy="22" r="5"/><path d="M34 32h8v5"/>',
  bote: '<path d="M10 14h28v26H10zM10 20h28M14 14c0-12 20-12 20 0"/>',
  blusa: '<path d="m16 8-10 7 4 8 5-3v20h18V20l5 3 4-8-10-7c-3 5-13 5-16 0z"/>',
  jeans: '<path d="M14 6h20l4 36h-9l-5-24-5 24h-9z"/>',
  bolso: '<path d="M8 18h32l3 24H5zM16 18c0-14 16-14 16 0"/>',
  taza: '<path d="M8 18h26v10c0 14-26 14-26 0zM34 20h4c6 0 6 11-1 11h-4M16 6v6M26 6v6"/>',
  frio: '<path d="M12 14h24l-4 28H16zM8 14h32M26 14l4-10"/>',
  pan: '<path d="M6 34c0-32 36-32 36 0-6-8-12-8-18 0-6-8-12-8-18 0z"/>',
  consulta: '<path d="M12 6v12c0 14 18 14 18 0V6M21 29c0 16 19 14 19 1"/><circle cx="40" cy="25" r="4"/>',
  diente: '<path d="M14 7c5 0 6 3 10 3s5-3 10-3c12 0 6 22 2 33-4 4-5-12-12-12s-8 16-12 12C8 29 2 7 14 7z"/>',
  ojo: '<path d="M4 24c12-18 28-18 40 0-12 18-28 18-40 0z"/><circle cx="24" cy="24" r="6"/>'
};
const plural = (uno, varios) => n => n + ' ' + (n === 1 ? uno : varios);
const RUBROS = {
  ferreteria: { nombre: 'Ferretería', color: '#1E4396', titular: 'Vendes un taladro y tu inventario ya lo sabe.', movil: 'Tu bodega', unidad: plural('unidad', 'unidades'),
    items: [['Taladro inalámbrico', 899, 8, 'taladro'], ['Cinta métrica 8 m', 75, 25, 'cinta'], ['Pintura, cubeta', 420, 12, 'bote']] },
  boutique: { nombre: 'Boutique', color: '#9A1B5A', titular: 'Vendes una blusa y tu tienda en línea se actualiza.', movil: 'Tu tienda en línea', unidad: plural('prenda', 'prendas'),
    items: [['Blusa básica', 149, 14, 'blusa'], ['Jeans tiro alto', 289, 9, 'jeans'], ['Bolso tote', 259, 5, 'bolso']] },
  cafeteria: { nombre: 'Cafetería', color: '#7A3C14', titular: 'Cobras un latte y tus existencias ya bajaron.', movil: 'Tu barra', unidad: plural('porción', 'porciones'),
    items: [['Latte', 28, 40, 'taza'], ['Frappé', 36, 22, 'frio'], ['Croissant', 20, 15, 'pan']] },
  clinica: { nombre: 'Clínica', color: '#0B665E', titular: 'Agendas una cita y el médico ya la tiene en su día.', movil: 'La agenda de hoy', unidad: plural('cupo', 'cupos'),
    items: [['Consulta general', 200, 6, 'consulta'], ['Limpieza dental', 300, 4, 'diente'], ['Examen de la vista', 150, 5, 'ojo']] }
};

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = n => 'Q' + n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Caja de demostración
let rubro, existencias, carrito, vendido;
const totalCarrito = () => carrito.reduce((s, n, i) => s + n * RUBROS[rubro].items[i][1], 0);

function pintarCaja() {
  const { unidad } = RUBROS[rubro];
  $$('#productos button').forEach((b, i) => {
    b.disabled = carrito[i] >= existencias[i];
    b.querySelector('small').textContent = carrito[i] ? carrito[i] + ' en la cuenta' : existencias[i] ? 'Hay ' + unidad(existencias[i]) : 'Agotado';
  });
  $('#total').textContent = Q(totalCarrito());
  $('#cobrar').disabled = !totalCarrito();
  $('#dia').textContent = Q(vendido);
  $$('#existencias b').forEach((b, i) => { b.textContent = existencias[i] ? unidad(existencias[i]) : 'Agotado'; });
}

function imprimir(html) {
  const papel = $('#papel');
  papel.innerHTML = html;
  papel.classList.remove('sale'); void papel.offsetWidth; papel.classList.add('sale');
}

function cargarRubro(clave) {
  rubro = clave;
  const r = RUBROS[clave], cita = clave === 'clinica';
  document.documentElement.dataset.rubro = clave;
  $('meta[name=theme-color]').content = r.color;
  $('#titular').textContent = r.titular;
  $('#caja-nombre').textContent = (cita ? 'Recepción de tu ' : 'Caja de tu ') + r.nombre.toLowerCase();
  $('.caja-guia').textContent = cita ? 'Toca lo que quieras agendar y confirma.' : 'Toca lo que quieras vender y cobra.';
  $('.dia span').textContent = cita ? 'Agendado hoy' : 'Vendido hoy';
  $('#movil-titulo').textContent = r.movil;
  $('#cobrar').textContent = cita ? 'Agendar' : 'Cobrar';
  existencias = r.items.map(x => x[2]);
  carrito = r.items.map(() => 0);
  vendido = 0;
  $('#productos').innerHTML = r.items.map(([n, p, , ic]) => `<li><button type="button"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONOS[ic]}</svg><span><b>${n}</b><small></small></span><em>${Q(p)}</em></button></li>`).join('');
  $('#existencias').innerHTML = r.items.map(([n]) => `<li><span>${n}</span><b></b></li>`).join('');
  $$('#productos button').forEach((b, i) => b.addEventListener('click', () => { carrito[i]++; pintarCaja(); }));
  imprimir('<strong>Aquí sale tu ticket</strong>' + (cita ? 'Agenda una cita para probarlo.' : 'Haz una venta para probarlo.'));
  $('#f-negocio').value = r.nombre;
  pintarTicket();
  pintarCaja();
}

$('#cobrar').addEventListener('click', () => {
  const { items, nombre } = RUBROS[rubro], total = totalCarrito();
  imprimir(`<strong>Tu ${nombre.toLowerCase()}</strong>` +
    items.map(([n, p], i) => carrito[i] ? `<div><span>${carrito[i]} ${n}</span><span>${Q(p * carrito[i])}</span></div>` : '').join('') +
    `<div class="t"><span>Total</span><span>${Q(total)}</span></div>`);
  $$('#existencias li').forEach((li, i) => {
    li.classList.remove('baja');
    if (carrito[i]) { void li.offsetWidth; li.classList.add('baja'); }
    existencias[i] -= carrito[i];
  });
  vendido += total;
  carrito = carrito.map(() => 0);
  pintarCaja();
});

$$('.rubros input').forEach(r => r.addEventListener('change', () => {
  if (!document.startViewTransition || quieto) return cargarRubro(r.value);
  const b = r.nextElementSibling.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => cargarRubro(r.value)).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
    { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }
  )).catch(() => {});
}));

// Cotizador
let previas = [];
function pintarTicket() {
  const m = $$('#form input[type=checkbox]:checked').map(i => (i.dataset.tipo === 'equipo' ? 'En ' + i.value.toLowerCase() : i.value));
  const ul = $('#tk-lista');
  $('#tk-negocio').textContent = $('#f-negocio').value;
  ul.textContent = '';
  (m.length ? m : ['Marca opciones y aparecen aquí']).forEach(t => {
    const li = document.createElement('li');
    li.textContent = t;
    li.className = !m.length ? 'vacio' : previas.includes(t) ? '' : 'nuevo';
    ul.append(li);
  });
  $('#f-resumen').value = m.join(', ');
  previas = m;
}
$('#form').addEventListener('change', pintarTicket);

// Caso: la pantalla fija sigue al paso que se está leyendo
const pasos = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const n = +e.target.dataset.paso;
  $('.caso-escena').dataset.paso = n;
  $$('.pantalla').forEach(p => p.classList.toggle('activa', +p.dataset.paso <= n));
}), { rootMargin: '-50% 0px -50% 0px' });
$$('.caso-pasos article').forEach(a => pasos.observe(a));

// Menú móvil
const btn = $('.menu-btn'), menu = $('#menu');
const abrir = v => { menu.classList.toggle('abierto', v); btn.setAttribute('aria-expanded', v); btn.textContent = v ? 'Cerrar' : 'Menú'; };
btn.addEventListener('click', () => abrir(!menu.classList.contains('abierto')));
menu.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrir(false); btn.focus(); } });

// Video
const video = $('#video'), play = $('#play');
play.addEventListener('click', () => { video.play(); video.focus(); });
video.addEventListener('play', () => { play.hidden = true; });

if (TESTIMONIOS.length) {
  TESTIMONIOS.forEach(t => {
    const b = document.createElement('blockquote'), c = document.createElement('cite');
    b.textContent = t.cita;
    c.textContent = t.nombre + ', ' + t.negocio;
    b.append(c);
    $('#voces-lista').append(b);
  });
  $('#voces').hidden = false;
}

function gracias() {
  if (location.hash !== '#gracias') return;
  $('#form').hidden = $('#cot-intro').hidden = true;
  $('#gracias').hidden = false;
  $('#gracias').focus();
}
addEventListener('hashchange', gracias);

cargarRubro('ferreteria');
$('.rubros input[value=ferreteria]').checked = true;
gracias();
