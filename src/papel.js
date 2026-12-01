// Lo que va impreso en cada tramo del papel. Todo son datos de ejemplo.
const TINTA = '#15245A', CLARO = '#5C6A96', LINEA = '#C9D3EC', SOL = '#FFD23F';
const MARCA = ['M55 224V94A51 51 0 0 1 106 43H266C313 43 354 85 354 130C354 165 337 196 303 228C269 260 215 285.5 162 285.5',
  'M58.5 346C58.5 273.5 134.5 201 221.5 201C300 201 368.5 244.5 368.5 312C368.5 361 330 411 267.5 411H97A38.5 38.5 0 0 1 58.5 372.5Z', 'M453.5 104.5 570 226 451 352'];

export function pintar(lienzo, tipo) {
  const c = lienzo.getContext('2d'), W = 768, k = lienzo.width / W, H = lienzo.height / k, M = 74;
  c.scale(k, k);
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic';
  const letra = (px, peso = 400, ancho = 'normal') => { c.font = `${peso} ${px}px Archivo`; c.fontStretch = ancho; };
  const texto = (t, x, y, px, { peso = 400, color = TINTA, al = 'left', ancho } = {}) => { letra(px, peso, ancho); c.fillStyle = color; c.textAlign = al; c.fillText(t, x, y); };
  const raya = (y, d = [14, 12]) => { c.strokeStyle = LINEA; c.lineWidth = 4; c.setLineDash(d); c.beginPath(); c.moveTo(M, y); c.lineTo(W - M, y); c.stroke(); c.setLineDash([]); };
  const par = (a, b, y, px, o = {}) => { texto(a, M, y, px, o); texto(b, W - M, y, px, { ...o, al: 'right' }); };
  const barras = (y, h) => { let x = M, i = 7; c.fillStyle = TINTA; while (x < W - M - 12) { i = (i * 16807) % 2147483647; const w = 4 + i % 4 * 4; c.fillRect(x, y, w, h); x += w + 5 + (i >> 5) % 3 * 5; } };
  const marca = (x, y, s, color = TINTA) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = color; c.lineWidth = 44; c.lineCap = 'butt'; MARCA.forEach((d, i) => { if (i === 2) c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); }); c.fillStyle = color; c.beginPath(); c.arc(162, 285.5, 22, 0, 7); c.fill(); c.restore(); };
  const ancho = 'expanded';

  if (tipo === 'portada') {
    marca(W / 2 - 152, 120, 0.5);
    texto('KALB Dev', W / 2, 450, 92, { peso: 800, al: 'center', ancho });
    raya(530);
    ['Puntos de venta', 'Inventarios', 'Tiendas en línea', 'Agendas de citas', 'Apps para Android'].forEach((t, i) => { texto(t, M, 620 + i * 84, 48); c.fillStyle = TINTA; c.fillRect(W - M - 30, 588 + i * 84, 30, 30); });
    raya(1030);
    barras(1090, 150);
    texto('Hecho en Guatemala', W / 2, 1310, 40, { al: 'center', color: CLARO });
  } else if (tipo === 'caja') {
    texto('Boutique', W / 2, 190, 84, { peso: 800, al: 'center', ancho });
    texto('Ticket 0128', W / 2, 262, 42, { al: 'center', color: CLARO });
    raya(325);
    [['1  Blusa básica, M', 'Q149.00'], ['1  Bolso tote', 'Q259.00'], ['2  Aretes dorados', 'Q90.00']].forEach(([a, b], i) => par(a, b, 420 + i * 92, 48));
    raya(680);
    par('Descuento', '−Q18.00', 770, 44, { color: CLARO });
    c.fillStyle = SOL; c.fillRect(M - 22, 830, W - 2 * M + 44, 168);
    texto('Total', M, 940, 58, { peso: 700 });
    texto('Q480.00', W - M, 944, 92, { peso: 800, al: 'right' });
    par('Pago', 'Efectivo', 1090, 44); par('Comprobante', 'WhatsApp', 1166, 44);
    raya(1230);
    barras(1290, 160);
    texto('Gracias por tu compra', W / 2, 1540, 44, { al: 'center' });
  } else if (tipo === 'bodega') {
    texto('Bodega', M, 190, 92, { peso: 800, ancho });
    texto('Cambió hace un segundo', M, 262, 42, { color: CLARO });
    raya(325);
    [['Blusa básica, M', 14, 13], ['Bolso tote', 5, 4], ['Aretes dorados', 22, 20]].forEach(([n, a, b], i) => {
      const y = 420 + i * 340;
      texto(n, M, y, 50, { peso: 600 });
      texto(a, M, y + 160, 150, { peso: 400, color: CLARO, ancho });
      letra(150, 400, ancho); const w = c.measureText(a).width;
      c.fillStyle = CLARO; c.fillRect(M - 8, y + 102, w + 16, 10);
      texto(b, W - M, y + 160, 170, { peso: 800, al: 'right', ancho });
      if (i < 2) raya(y + 232);
    });
    c.fillStyle = SOL; c.fillRect(M - 22, 1352, W - 2 * M + 44, 124);
    texto('Pedir más bolsos: quedan 4', W / 2, 1430, 48, { peso: 700, al: 'center' });
  } else if (tipo === 'tienda') {
    texto('Tu tienda en línea', M, 190, 70, { peso: 800 });
    texto('Lo que ve tu clienta ahora mismo', M, 256, 42, { color: CLARO });
    c.fillStyle = '#E6EDFB'; c.beginPath(); c.roundRect(M, 310, W - 2 * M, 560, 34); c.fill();
    c.save(); c.translate(W / 2 - 190, 396); c.scale(8, 8); c.strokeStyle = TINTA; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(new Path2D('m16 8-10 7 4 8 5-3v20h18V20l5 3 4-8-10-7c-3 5-13 5-16 0z')); c.restore();
    texto('Blusa básica', M, 970, 52, { peso: 700 }); texto('Q149.00', W - M, 970, 52, { peso: 700, al: 'right' });
    ['S', 'M', 'L'].forEach((t, i) => { const x = M + i * 132; c.lineWidth = 4; c.strokeStyle = TINTA; c.fillStyle = i === 1 ? TINTA : '#fff'; c.beginPath(); c.roundRect(x, 1016, 108, 92, 18); c.fill(); c.stroke(); texto(t, x + 54, 1080, 50, { peso: 600, al: 'center', color: i === 1 ? '#fff' : TINTA }); });
    par('Disponibles en talla M', '13', 1200, 48, { peso: 600 });
    c.fillStyle = SOL; c.beginPath(); c.roundRect(M, 1262, W - 2 * M, 138, 69); c.fill();
    texto('Agregar a la bolsa', W / 2, 1350, 54, { peso: 700, al: 'center' });
    texto('Recoger en tienda o envío', W / 2, 1490, 44, { al: 'center', color: CLARO });
  } else if (tipo === 'dueno') {
    texto('Tu día', M, 190, 92, { peso: 800, ancho });
    texto('En tu teléfono, a las 6:40 p. m.', M, 262, 42, { color: CLARO });
    raya(325);
    texto('Vendido hoy', M, 420, 48);
    texto('Q3,482', M, 570, 168, { peso: 800 });
    const v = [2, 3, 5, 4, 6, 9, 7, 5, 8, 10], bw = (W - 2 * M) / v.length;
    v.forEach((n, i) => { c.fillStyle = i === 9 ? SOL : TINTA; c.fillRect(M + i * bw, 990 - n * 34, bw - 14, n * 34); });
    par('9 a. m.', '6 p. m.', 1050, 40, { color: CLARO });
    raya(1110);
    par('Ventas', '22', 1200, 44, { peso: 600 }); par('Más vendido', 'Blusa básica', 1284, 44, { peso: 600 }); par('Por pedir', 'Bolso tote', 1368, 44, { peso: 600 });
    barras(1440, 110);
  } else {
    for (let y = 110, i = 0; y < H - 90; y += 250, i++) {
      if (i % 3 === 1) marca(W / 2 - 107, y - 10, 0.35, '#B9C6E6');
      else { par('KALB Dev', 'Q0.00', y + 60, 44, { color: '#A9B7DB' }); raya(y + 120); }
    }
  }
}
