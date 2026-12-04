'use strict';
// =====================================================================
//  SPRITES: cada personaje se dibuja pixel a pixel a partir de una
//  postura (puntos de hombros, codos, manos, caderas, rodillas y pies).
//  Cada fotograma se genera una vez y se guarda en caché.
// =====================================================================

const SPR_W = 176, SPR_H = 160, SPR_OX = 88, SPR_OY = 152; // origen = entre los pies

// ---------------------------------------------------------------------
//  Posturas. Coordenadas de un personaje de escala 1 mirando a la derecha.
//  y negativa hacia arriba, 0 = suelo.
// ---------------------------------------------------------------------
// Fotogramas de cada animación (los usa juego.js para elegir el dibujo)
const FOTOGRAMAS = { quieto: 6, anda: 8, punyo: 4, patada: 4, lanza: 2, golpe: 2, escala: 2, gana: 2 };

// Qué versión de la cara va con cada postura, para que la cabeza siga la acción
function caraDe(nombre, fr) {
  switch (nombre) {
    case 'punyo': case 'patada': return fr === 1 || fr === 2 ? 'grito' : 'adelante';
    case 'punyoAire': case 'patadaAire': return 'grito';
    case 'lanza': return fr === 0 ? 'atras' : 'grito';
    case 'golpe': return fr === 0 ? 'dolor' : 'atras';
    case 'gana': return fr === 0 ? 'grito' : 'frente';
    case 'bloquea': return 'adelante';
    case 'anda': return fr % 4 === 1 ? 'adelante' : 'normal';
    case 'subida': return 'arriba';
    case 'cumbre': return 'adelante';
    case 'aterriza': return 'adelante';
    case 'quieto': return fr === 5 ? 'parpadeo' : 'normal';
    case 'escala': case 'giraA': return 'espalda';
    case 'giraB': return 'estrecha';
    default: return 'normal';
  }
}
// La cabeza también se mueve: se adelanta al pegar y sale despedida al recibir
const DESPLAZA_CARA = { grito: [4, 1], adelante: [2, 1], dolor: [-5, 2], atras: [-3, 1], arriba: [0, -2] };

function postura(nombre, fr) {
  if (nombre === 'giraA' || nombre === 'giraB') return { ...postura('quieto', 0), espalda: nombre === 'giraA' };
  const P = {
    b: 0, inc: 0, // b = agacharse (px hacia abajo), inc = inclinación del tronco (px, + hacia delante)
    pD: [[4, -40], [14, -21], [18, 0]], pT: [[-4, -40], [-12, -21], [-17, 0]],
    bD: [[5, -71], [18, -62], [20, -78]], bT: [[-4, -71], [6, -60], [12, -73]],
  };
  // baja hombros, codos y manos b píxeles y los desplaza con la inclinación
  const sube = (pts, b, inc) => pts.map(([x, y], i) => [x + (i === 0 ? inc : inc * 0.85), y + b]);
  const piernas = (b, abre = 0) => {
    P.pD = [[4, -40 + b], [15 + abre + b, -21 + Math.round(b / 2)], [19 + abre, 0]];
    P.pT = [[-4, -40 + b], [-13 - abre - b, -21 + Math.round(b / 2)], [-18 - abre, 0]];
  };
  switch (nombre) {
    case 'quieto': {
      // guardia: rebota en el sitio, los puños se mecen y el tronco se balancea
      const ph = fr / 6 * Math.PI * 2, b = 4 + Math.round(Math.sin(ph) * 3), inc = 4 + Math.round(Math.sin(ph + 1) * 2);
      P.b = b; P.inc = inc; piernas(b);
      P.bD = sube([[5, -71], [18, -62], [21, -78 + Math.round(Math.sin(ph) * 3)]], b, inc);
      P.bT = sube([[-4, -71], [7, -61], [13, -73 - Math.round(Math.sin(ph) * 3)]], b, inc);
      break;
    }
    case 'anda': {
      const ph = fr / 8 * Math.PI * 2, fd = Math.sin(ph) * 14, ft = -fd;
      const b = 3 + Math.round(3 - Math.abs(Math.cos(ph)) * 3), inc = 6;
      P.b = b; P.inc = inc;
      P.pD = [[4, -40 + b], [6 + fd * 0.6 + 5, -21 + b / 2], [fd + 3, -Math.round(Math.max(0, Math.cos(ph)) * 8)]];
      P.pT = [[-4, -40 + b], [-6 + ft * 0.6 + 5, -21 + b / 2], [ft - 3, -Math.round(Math.max(0, -Math.cos(ph)) * 8)]];
      // brazos al contrario que las piernas, con mucho balanceo
      P.bD = sube([[5, -71], [16 - fd * 0.5, -61], [19 - fd * 0.7, -75]], b, inc);
      P.bT = sube([[-4, -71], [4 + fd * 0.5, -60], [10 + fd * 0.7, -71]], b, inc);
      break;
    }
    case 'subida': // se estira hacia arriba
      P.b = -3; P.inc = 2;
      P.pD = [[4, -40], [9, -22], [8, -2]]; P.pT = [[-4, -40], [-6, -22], [-9, -4]];
      P.bD = [[6, -74], [16, -86], [20, -100]]; P.bT = [[-3, -74], [-10, -86], [-12, -98]];
      break;
    case 'cumbre': // bien encogido
      P.b = 2; P.inc = 4;
      P.pD = [[4, -40], [20, -46], [10, -28]]; P.pT = [[-4, -40], [8, -42], [-6, -28]];
      P.bD = [[6, -70], [18, -60], [16, -50]]; P.bT = [[-3, -70], [8, -58], [6, -48]];
      break;
    case 'bajada': // brazos abiertos para equilibrarse, piernas buscando el suelo
      P.inc = 1;
      P.pD = [[4, -40], [13, -22], [12, -2]]; P.pT = [[-4, -40], [-6, -24], [-14, -8]];
      P.bD = [[5, -71], [20, -72], [32, -80]]; P.bT = [[-4, -71], [-18, -72], [-28, -80]];
      break;
    case 'aterriza': // sentadilla al caer
      P.b = 11; P.inc = 7;
      P.pD = [[4, -29], [20, -16], [20, 0]]; P.pT = [[-4, -29], [-16, -14], [-18, 0]];
      P.bD = sube([[5, -71], [20, -60], [26, -64]], 11, 7); P.bT = sube([[-4, -71], [-14, -60], [-20, -62]], 11, 7);
      break;
    case 'bloquea': // agachado, brazos cruzados delante de la cara
      P.b = 9; P.inc = -3; piernas(9, 2);
      P.bD = [[4, -62], [16, -60], [16, -82]]; P.bT = [[-4, -62], [14, -54], [19, -76]];
      break;
    case 'punyo':
      if (fr === 0) { // carga: gira el tronco hacia atrás y retrasa el puño
        P.inc = -7; P.b = 4; piernas(4);
        P.bD = [[1, -68], [-2, -58], [4, -70]]; P.bT = [[-8, -68], [10, -66], [18, -74]];
      } else if (fr === 1 || fr === 2) { // zancada y brazo estirado: todo el cuerpo empuja
        P.inc = fr === 1 ? 10 : 8; P.b = 6;
        P.pD = [[4, -34], [20, -20], [26, 0]]; P.pT = [[-4, -34], [-16, -17], [-28, 0]];
        P.bD = [[12, -66], [30, -68], [fr === 1 ? 46 : 43, -69]]; P.bT = [[2, -66], [-4, -56], [6, -60]];
      } else { // recoge
        P.inc = 4; P.b = 4; piernas(4);
        P.bD = [[8, -68], [22, -62], [28, -72]];
      }
      break;
    case 'patada':
      if (fr === 0) { // rodilla arriba
        P.inc = -5; P.b = 1;
        P.pD = [[4, -40], [20, -50], [14, -30]];
        P.bD = [[3, -71], [14, -66], [14, -82]]; P.bT = [[-6, -71], [-16, -62], [-20, -70]];
      } else if (fr === 1 || fr === 2) { // patada alta, cuerpo echado atrás y brazos al aire
        P.inc = fr === 1 ? -12 : -10;
        P.pT = [[-4, -40], [-8, -21], [-12, 0]];
        P.pD = [[4, -43], [27, -52], [fr === 1 ? 52 : 49, -58]];
        P.bD = [[0, -71], [6, -86], [-2, -98]]; P.bT = [[-9, -71], [-22, -66], [-32, -74]];
      } else { // recoge
        P.inc = -3; P.pD = [[4, -40], [20, -40], [16, -20]];
      }
      break;
    case 'patadaAire':
      P.inc = -6;
      P.pD = [[4, -40], [24, -34], [44, -26]]; P.pT = [[-4, -40], [2, -30], [-6, -18]];
      P.bD = [[3, -71], [10, -84], [4, -94]]; P.bT = [[-6, -71], [-18, -66], [-26, -74]];
      break;
    case 'punyoAire':
      P.pD = [[4, -40], [18, -36], [10, -20]]; P.pT = [[-4, -40], [4, -30], [-6, -18]];
      P.inc = 6; P.bD = [[8, -70], [26, -66], [42, -60]]; P.bT = [[-2, -70], [-8, -60], [0, -58]];
      break;
    case 'lanza':
      if (fr === 0) { P.inc = -9; P.b = 3; piernas(3); P.bD = [[1, -71], [-10, -84], [-18, -98]]; P.bT = [[-6, -70], [8, -66], [14, -72]]; }
      else {
        P.inc = 10; P.b = 6;
        P.pD = [[4, -34], [20, -20], [25, 0]]; P.pT = [[-4, -34], [-15, -17], [-27, 0]];
        P.bD = [[11, -68], [28, -72], [44, -76]]; P.bT = [[1, -68], [-10, -58], [-6, -52]];
      }
      break;
    case 'golpe':
      if (fr === 0) { // latigazo: cabeza y tronco hacia atrás, brazos al aire, rodillas flojas
        P.inc = -14; P.b = 4;
        P.bD = [[-2, -69], [-10, -84], [-16, -98]]; P.bT = [[-10, -69], [-24, -66], [-34, -60]];
        P.pD = [[4, -36], [14, -19], [18, 0]]; P.pT = [[-4, -36], [-15, -18], [-20, 0]];
      } else {
        P.inc = -6; P.b = 6;
        P.bD = [[2, -68], [10, -60], [8, -72]]; P.bT = [[-7, -68], [-14, -58], [-10, -66]];
        P.pD = [[4, -34], [16, -18], [18, 0]]; P.pT = [[-4, -34], [-15, -17], [-18, 0]];
      }
      break;
    case 'escala': {
      const o = fr ? 4 : -4;
      P.espalda = true;
      P.bD = [[5, -71], [-6, -86], [-16, -100 + o]]; P.bT = [[-4, -71], [-14, -82], [-18, -92 - o]];
      P.pD = [[4, -40], [-6, -30], [-16, -20 + o]]; P.pT = [[-4, -40], [-12, -22], [-16, -6 - o]];
      break;
    }
    case 'gana':
      if (fr === 0) { P.b = -2; P.bD = [[5, -73], [14, -90], [16, -106]]; P.bT = [[-4, -73], [-12, -90], [-14, -106]]; piernas(-2, -4); }
      else { P.b = 3; piernas(3); P.bD = [[5, -70], [20, -84], [24, -100]]; P.bT = [[-4, -70], [-10, -60], [-4, -56]]; }
      break;
  }
  return P;
}

// ---------------------------------------------------------------------
//  Dibujo de un fotograma
//  La luz viene de delante y de arriba: sombra en la espalda, brillo delante.
//  Brazo y pierna de detrás van más oscuros para dar profundidad, y cada
//  pieza lleva su propio contorno, como en los juegos de lucha de recreativa.
// ---------------------------------------------------------------------
function oscurece(hex, f) {
  const [r, g, b] = hexRGB(hex), k = 1 - f;
  return '#' + [r * k, g * k, b * k * 1.04].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
const rampaAtras = r => [oscurece(r[0], 0.22), oscurece(r[0], 0.04), oscurece(r[1], 0.1)];

// Camino curvo que pasa por hombro, codo y mano (o cadera, rodilla y tobillo).
// flex mezcla la curva con la línea recta: así los miembros se doblan con suavidad.
function curva(A, B, C, flex = 0.6) {
  return t => {
    const lag = [0, 1].map(i => A[i] * (1 - t) * (1 - 2 * t) + 4 * B[i] * t * (1 - t) + C[i] * t * (2 * t - 1));
    const lin = t < 0.5 ? [A[0] + (B[0] - A[0]) * t * 2, A[1] + (B[1] - A[1]) * t * 2]
                        : [B[0] + (C[0] - B[0]) * (t - 0.5) * 2, B[1] + (C[1] - B[1]) * (t - 0.5) * 2];
    return [lin[0] + (lag[0] - lin[0]) * flex, lin[1] + (lag[1] - lin[1]) * flex];
  };
}
const tramo = (f, t0, t1) => t => f(t0 + (t1 - t0) * t);
const recto = (a, b) => t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Miembro que se estrecha a lo largo de un camino: radio r0 al principio, r1 al final,
// con bulto opcional (gemelo, bíceps) y rayas opcionales a lo largo
function miembroP(g, camino, r0, r1, ramp, bulto = 0, rayas = null) {
  const largo = Math.hypot(...[0, 1].map(i => camino(1)[i] - camino(0)[i])) + 2;
  const n = Math.max(3, Math.ceil(largo * 1.8));
  const R = t => (r0 + (r1 - r0) * t) * (1 + bulto * Math.sin(Math.PI * Math.min(1, t * 1.7)));
  for (let i = 0; i <= n; i++) { const [x, y] = camino(i / n); disco(g, x, y, R(i / n), ramp[0]); }
  for (let i = 0; i <= n; i++) { const [x, y] = camino(i / n); disco(g, x + 1, y - 1, Math.max(1, R(i / n) - 1.2), ramp[1]); }
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const [xa, ya] = camino(Math.max(0, t - 0.05)), [xb, yb] = camino(Math.min(1, t + 0.05));
    const L = Math.hypot(xb - xa, yb - ya) || 1;
    let nx = -(yb - ya) / L, ny = (xb - xa) / L;
    if (nx - ny < 0) { nx = -nx; ny = -ny; } // la normal mira hacia la luz
    const [x, y] = camino(t);
    if (rayas && t > 0.12 && t < 0.9) for (const off of [-1.2, 1.4]) rect(g, x + nx * off, y + ny * off, 1, 1, rayas);
    const r = R(t) - 1.6;
    if (t > 0.15 && t < 0.85 && r > 0.5) rect(g, x + 1 + nx * r, y - 1 + ny * r, 1, 1, ramp[2]);
  }
}

function puno(g, x, y, r, ramp, abierto) {
  disco(g, x, y, r, ramp[0]);
  disco(g, x + 1, y - 1, r - 1, ramp[1]);
  if (abierto) {
    rect(g, x + r - 1, y - r, 2, 1, ramp[1]); rect(g, x + r, y - r + 2, 2, 1, ramp[1]);
  } else {
    rect(g, x + r - 1, y - r + 1, 1, 1, ramp[2]); rect(g, x + r - 1, y - r + 3, 1, 1, ramp[2]);
    rect(g, x + r - 2, y - r + 2, 1, 1, ramp[0]);
  }
}

function zapato(g, x, y, R, atras, s) {
  x = Math.round(x); y = Math.round(y);
  const z = atras ? rampaAtras(R.zapato.concat([R.zapato[1]])) : R.zapato.concat([R.zapato[1]]);
  const largo = Math.round(15 * Math.max(0.85, s));
  if (R.zapatilla) {
    rect(g, x - 5, y - 7, largo, 6, z[0]);
    rect(g, x - 4, y - 7, largo - 3, 3, z[1]);
    disco(g, x + largo - 8, y - 4, 3, z[0]);
    rect(g, x - 5, y - 2, largo + 1, 3, atras ? '#bdbdbd' : '#f2f2f2');
    rect(g, x, y - 5, 4, 1, atras ? '#9a9a9a' : '#d8d8d8');
  } else {
    rect(g, x - 5, y - 7, largo - 1, 5, z[0]);
    rect(g, x - 4, y - 7, largo - 4, 3, z[1]);
    disco(g, x + largo - 8, y - 3, 3.2, z[0]);
    rect(g, x + largo - 8, y - 6, 3, 1, z[1]);
    rect(g, x + largo - 7, y - 5, 1, 1, atras ? z[1] : '#8a6448');
    rect(g, x - 5, y - 2, largo, 3, '#140c08');
  }
}

function pierna(g, p, pts, atras) {
  const R = p.ropa, s = p.escala;
  const pan = atras ? rampaAtras(R.pantalon) : R.pantalon, piel = atras ? rampaAtras(R.piel) : R.piel;
  const [cad, rod, pie] = pts;
  const tobillo = [pie[0], pie[1] - 4];
  const cv = curva(cad, rod, tobillo);
  if (R.pantalonLargo) {
    miembroP(g, tramo(cv, 0, 0.5), 7.5 * s, 6.1 * s, pan);
    miembroP(g, tramo(cv, 0.5, 1), 6.1 * s, 5.0 * s, pan, 0.06);
    if (!atras) for (let i = 1; i < 8; i++) { const [x, y] = cv(0.5 + i / 16); rect(g, x + 2, y, 1, 1, R.pantalon[2]); }
    rect(g, tobillo[0] - 3, tobillo[1] + 1, 7, 1, pan[0]);
  } else {
    // pantalón corto por encima de la rodilla
    miembroP(g, tramo(cv, 0.36, 0.5), 5.0 * s, 4.7 * s, piel);
    miembroP(g, tramo(cv, 0.5, 1), 4.6 * s, 3.3 * s, piel, 0.22);
    miembroP(g, tramo(cv, 0, 0.36), 7.5 * s, 6.9 * s, pan);
    const [hx, hy] = cv(0.36);
    trazo(g, hx - 4 * s, hy + 1, hx + 4 * s, hy + 1, 0.6, pan[0]);
    rect(g, tobillo[0] - 2, tobillo[1] - 2, 5, 3, atras ? '#c8c8c8' : R.calcetin);
  }
  zapato(g, pie[0], pie[1], R, atras, s);
}

function brazo(g, p, pts, atras, abierto) {
  const R = p.ropa, s = p.escala;
  const cam = atras ? rampaAtras(R.camisa) : R.camisa, piel = atras ? rampaAtras(R.piel) : R.piel;
  const [hom, codo, mano] = pts;
  const cv = curva(hom, codo, mano);
  const rayas = R.tipo === 'camisa' ? (atras ? oscurece(R.raya, 0.3) : R.raya) : null;
  if (R.mangaLarga) {
    miembroP(g, tramo(cv, 0, 0.5), 5.9 * s, 5.0 * s, cam, 0.05, rayas);
    miembroP(g, tramo(cv, 0.5, 1), 5.0 * s, 4.1 * s, cam, 0, rayas);
    const [px, py] = cv(0.88);
    disco(g, px, py, 4.1 * s, cam[2]);
  } else {
    miembroP(g, tramo(cv, 0.5, 1), 4.3 * s, 3.4 * s, piel, 0.12);
    miembroP(g, tramo(cv, 0.3, 0.5), 4.1 * s, 4.0 * s, piel);
    miembroP(g, tramo(cv, 0, 0.3), 6.3 * s, 5.8 * s, cam);
    const [mx, my] = cv(0.3), [ax, ay] = cv(0.26);
    disco(g, mx, my, 5.2 * s, R.raya);
    disco(g, ax, ay, 5.0 * s, cam[1]);
  }
  puno(g, mano[0], mano[1], Math.max(3.6, 5.2 * s), piel, abierto);
}

function tronco(g, p, P) {
  const R = p.ropa, s = p.escala;
  const cadY = SPR_OY + Math.round((-40 + P.b) * s), topY = SPR_OY + Math.round((-77 + P.b) * s);
  const alto = cadY - topY;
  const bajo = R.tipo !== 'camisa' ? Math.round(4 * s) : 0; // polo y camiseta van por fuera del pantalón
  for (let y = topY; y <= cadY + bajo; y++) {
    const t = Math.min(1, (y - topY) / alto);
    const cx = SPR_OX + Math.round(P.inc * s * (1 - t));
    const fila = y - topY, hombro = fila === 0 ? 4 : fila === 1 ? 2 : fila === 2 ? 1 : 0;
    let hw = Math.round((t < 0.25 ? 16 : 16 - (t - 0.25) * 4) * s) - hombro;
    let delante = 0;
    if (R.barriga) delante += Math.round(R.barriga * Math.max(0, Math.sin(Math.PI * (t - 0.35) / 0.75)));
    if (t > 0.08 && t < 0.3) delante += 1;
    const x0 = cx - hw, x1 = cx + hw + delante;
    for (let x = x0; x <= x1; x++) {
      let col = R.camisa[1];
      const dB = x - x0, dF = x1 - x;
      if (dB < 2) col = R.camisa[0];
      else if (dB < 4 && (x + y) % 2 === 0) col = R.camisa[0];
      else if (dF < 1) col = R.camisa[2];
      else if (dF < 3 && t < 0.5) col = R.camisa[2];
      if (R.tipo === 'camisa' && ((x - SPR_OX + 300) % 3 === 0)) col = dB < 3 ? oscurece(R.raya, 0.3) : R.raya;
      if (R.tipo === 'blusa') {
        // estampado de flores pegado al tronco (no baila entre fotogramas)
        const u = x - cx + 40, v = y - topY + 7;
        const h = ((Math.floor(u / 3) * 73856093) ^ (Math.floor(v / 3) * 19349663)) >>> 0;
        if (h % 7 < 3) { const c = R.flores[(h >> 4) % R.flores.length]; col = dB < 3 ? oscurece(c, 0.3) : c; }
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  const cx = SPR_OX + Math.round(P.inc * s);
  const cxA = y => SPR_OX + Math.round(P.inc * s * (1 - (y - topY) / alto));
  // pliegues desde la axila
  trazo(g, cx - 5 * s, topY + 9 * s, cx - 1 * s, topY + 15 * s, 0.5, R.camisa[0]);
  trazo(g, cxA(cadY - 9) + 2, cadY - 9, cxA(cadY - 4) + 6, cadY - 4, 0.5, R.camisa[0]);
  if (P.espalda) {
    // vista de espaldas: sin botones ni escudo, solo el cuello por detrás y una costura
    rect(g, cx - 5, topY, 11, 2, R.tipo === 'polo' ? R.raya : R.tipo === 'camisa' ? '#ffffff' : R.camisa[0]);
    for (let y = topY + 4; y < cadY - 2; y += 2) rect(g, cxA(y), y, 1, 1, R.camisa[0]);
    if (R.tipo !== 'camisa') rect(g, cxA(cadY) - Math.round(12 * s), cadY + bajo, Math.round(25 * s) + 1, 1, R.camisa[0]);
  } else if (R.tipo === 'camisa') {
    // cuello, botones y camisa remetida con cinturón
    rect(g, cx - 4, topY, 3, 3, '#ffffff'); rect(g, cx + 2, topY, 4, 3, '#ffffff');
    rect(g, cx - 1, topY + 1, 2, 3, R.camisa[0]);
    for (let y = topY + 6; y < cadY - 4; y += 5) rect(g, cxA(y) + 3, y, 1, 1, '#8a90a8');
    for (let x = cxA(cadY) - 10; x < cxA(cadY) + 12; x += 2) rect(g, x, cadY - 4, 1, 1, R.camisa[0]);
  } else if (R.tipo === 'blusa') {
    // blusa de cuello de pico con botones y collar con crucecita dorada
    for (let i = 0; i < 6; i++) rect(g, cx - 5 + i, topY + i, 11 - 2 * i, 1, R.piel[1]);
    for (let i = 0; i < 5; i++) rect(g, cx - 4 + i, topY + 1 + i, 1, 1, '#e8b830');
    for (let i = 0; i < 5; i++) rect(g, cx + 4 - i, topY + 1 + i, 1, 1, '#e8b830');
    rect(g, cx, topY + 6, 1, 3, '#e8b830'); rect(g, cx - 1, topY + 7, 3, 1, '#e8b830');
    for (let y = topY + 10; y < cadY - 2; y += 6) rect(g, cxA(y) + 1, y, 2, 2, '#c8a060');
    rect(g, cxA(cadY) - Math.round(15 * s), cadY + bajo, Math.round(31 * s) + 1, 1, R.camisa[0]);
  } else if (R.tipo === 'camiseta') {
    // camiseta de cuello de pico, correa del bolso cruzada y bajo por fuera
    for (let i = 0; i < 5; i++) rect(g, cx - 4 + i, topY + i, 9 - 2 * i, 1, R.piel[1]);
    trazo(g, cx + 9 * s, topY + 1, cxA(cadY - 2) - 10 * s, cadY - 2, 0.8, R.correa);
    rect(g, cxA(cadY) - 13 * s, cadY - 4, 5, 6, R.correa); rect(g, cxA(cadY) - 12 * s, cadY - 3, 3, 1, '#6a5a50');
    rect(g, cxA(cadY) - Math.round(12 * s), cadY + bajo, Math.round(25 * s) + 1, 1, R.camisa[0]);
  } else {
    // polo: cuello blanco con tapeta, escudo y bajo por fuera
    rect(g, cx - 5, topY, 11, 2, R.raya); rect(g, cx - 4, topY + 2, 2, 1, R.raya); rect(g, cx + 3, topY + 2, 2, 1, R.raya);
    rect(g, cx, topY + 2, 2, 7, R.camisa[0]); rect(g, cx + 1, topY + 4, 1, 1, '#ffffff'); rect(g, cx + 1, topY + 7, 1, 1, '#ffffff');
    const ex = cx + Math.round(6 * s), ey = topY + Math.round(9 * s);
    rect(g, ex, ey, 4, 3, '#f2c14e'); rect(g, ex + 1, ey + 3, 2, 1, '#f2c14e'); rect(g, ex + 1, ey + 1, 2, 1, '#2b6cb0');
    rect(g, cxA(cadY) - Math.round(12 * s), cadY + bajo, Math.round(25 * s) + 1, 1, R.camisa[0]);
  }
  // cadera
  const hx = SPR_OX - Math.round(14 * s), hw2 = Math.round(29 * s);
  if (R.tipo === 'camisa') {
    rect(g, hx, cadY - 2, hw2 + 1, Math.round(7 * s), R.pantalon[1]);
    rect(g, hx, cadY - 2, 2, Math.round(7 * s), R.pantalon[0]);
    rect(g, hx, cadY - 3, hw2 + 1, 2, R.cinturon);
    rect(g, hx + hw2 - 5, cadY - 3, 3, 2, '#e0b040');
  } else {
    rect(g, hx, cadY + bajo + 1, hw2 + 1, Math.round(4 * s), R.pantalon[1]);
  }
  return { topY, cx };
}

function dibujaCuerpo(p, P, nombre, fr = 0) {
  const atras = lienzo(SPR_W, SPR_H), cuerpo = lienzo(SPR_W, SPR_H), delante = lienzo(SPR_W, SPR_H);
  const s = p.escala, R = p.ropa;
  const k = pt => [SPR_OX + Math.round(pt[0] * s), SPR_OY + Math.round(pt[1] * s)];
  // hombros y caderas más separados para que el cuerpo tenga volumen
  const ensancha = (pts, dx) => pts.map((q, i) => i === 0 ? [q[0] + dx, q[1]] : q);
  const pD = ensancha(P.pD, 2).map(k), pT = ensancha(P.pT, -2).map(k), bD = ensancha(P.bD, 4).map(k), bT = ensancha(P.bT, -4).map(k);
  const abierto = nombre === 'gana' || nombre === 'lanza' || nombre === 'golpe';

  const ga = atras.getContext('2d');
  pierna(ga, p, pT, true);
  brazo(ga, p, bT, true, abierto);
  contorno(atras);

  const gc = cuerpo.getContext('2d');
  const { topY, cx } = tronco(gc, p, P);
  pierna(gc, p, pD, false);
  // cuello con sombra de la barbilla
  rect(gc, cx - 3, topY - 5, 7, 6, R.piel[1]);
  rect(gc, cx - 3, topY - 5, 2, 6, R.piel[0]);
  rect(gc, cx - 3, topY - 5, 7, 2, R.piel[0]);
  contorno(cuerpo);

  const gd = delante.getContext('2d');
  brazo(gd, p, bD, false, abierto);
  contorno(delante);

  const c = lienzo(SPR_W, SPR_H), g = c.getContext('2d');
  estela(g, nombre, P, k, s);
  g.drawImage(atras, 0, 0);
  g.drawImage(cuerpo, 0, 0);
  const v = caraDe(nombre, fr), dc = datosCara(p.id, 'juego', v), cara = caraCanvas(p.id, 'juego', v);
  const ancla = dc.ancla || [Math.round(cara.width * 0.56), cara.height - 3];
  const [ddx, ddy] = DESPLAZA_CARA[v] || [0, 0];
  g.drawImage(cara, cx + 3 + ddx - ancla[0], topY + 1 + ddy - ancla[1]);
  g.drawImage(delante, 0, 0);
  return c;
}

// Estela de movimiento detrás del puño o del pie en los golpes (efecto de velocidad)
function estela(g, nombre, P, k, s) {
  const claro = '#fff4d0', medio = '#ffd27a';
  const arco = (centro, radio, a0, a1, grosor) => {
    const n = Math.ceil(Math.abs(a1 - a0) * radio);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, t = i / n;
      const r = Math.max(0.6, grosor * t);
      disco(g, centro[0] + Math.cos(a) * radio, centro[1] + Math.sin(a) * radio, r, t > 0.6 ? claro : medio);
    }
  };
  if (nombre === 'punyo' && P.bD[2][0] > 30) {
    const [hx, hy] = k(P.bD[2]);
    for (const [dy, l] of [[-7, 14], [-5, 22], [5, 20], [7, 12]]) {
      for (let x = hx - 6 - l; x < hx - 6; x++) if ((x + dy) % 5 !== 0) rect(g, x, hy + dy, 1, 1, x > hx - 6 - l / 2 ? claro : medio);
    }
  }
  if (nombre === 'patada' && P.pD[2][0] > 40) {
    const cad = k(P.pD[0]), pie = k(P.pD[2]);
    const radio = Math.hypot(pie[0] - cad[0], pie[1] - cad[1]), a1 = Math.atan2(pie[1] - cad[1], pie[0] - cad[0]);
    arco(cad, radio, a1 + 1.3, a1 - 0.05, 3.2 * s);
  }
  if (nombre === 'patadaAire') {
    const cad = k(P.pD[0]), pie = k(P.pD[2]);
    const radio = Math.hypot(pie[0] - cad[0], pie[1] - cad[1]), a1 = Math.atan2(pie[1] - cad[1], pie[0] - cad[0]);
    arco(cad, radio, a1 + 1.1, a1 - 0.05, 3 * s);
  }
  if (nombre === 'lanza' && P.bD[2][0] > 30) {
    const hom = k(P.bD[0]), mano = k(P.bD[2]);
    const radio = Math.hypot(mano[0] - hom[0], mano[1] - hom[1]), a1 = Math.atan2(mano[1] - hom[1], mano[0] - hom[0]);
    arco(hom, radio, a1 - 1.8, a1 - 0.05, 2.6 * s);
  }
}

// Hojas de sprites hechas con herramientas/marionetas.py a partir de las ilustraciones
const HOJAS = {};
if (typeof SPRITES_DATOS !== 'undefined') {
  for (const id in SPRITES_DATOS) {
    const img = new Image();
    img.onload = () => { HOJAS[id].lista = true; };
    img.src = (typeof RUTA_SPRITES !== 'undefined' ? RUTA_SPRITES : 'sprites/') + id + '.png';
    HOJAS[id] = { img, lista: false, ...SPRITES_DATOS[id] };
  }
}
function deHoja(p, nombre, fr) {
  const h = HOJAS[p.id];
  if (!h || !h.lista) return null;
  let i = h.indice[nombre + fr];
  if (i === undefined) i = h.indice[nombre + '0'];
  if (i === undefined) i = h.indice['quieto0'];
  const c = lienzo(SPR_W, SPR_H), r = Math.floor(i / h.columnas), q = i % h.columnas;
  c.getContext('2d').drawImage(h.img, q * SPR_W, r * SPR_H, SPR_W, SPR_H, 0, 0, SPR_W, SPR_H);
  return c;
}

const cacheSprites = new Map();
function sprite(p, nombre, fr, blanco = false) {
  const clave = `${p.id}|${nombre}|${fr}|${blanco}`;
  let c = cacheSprites.get(clave);
  if (c) return c;
  const hoja = HOJAS[p.id];
  if (hoja && !hoja.lista) return deHoja(p, 'quieto', 0) || lienzo(SPR_W, SPR_H); // aún cargando
  if (blanco) c = silueta(sprite(p, nombre, fr), '#ffffff');
  else if (nombre === 'tumbado') {
    // En el suelo: el sprite de golpe girado 90 grados (giro exacto, sin perder píxeles)
    const base = sprite(p, 'golpe', 0);
    c = lienzo(SPR_W + 40, SPR_H); const g = c.getContext('2d');
    g.translate(SPR_OX + 20, SPR_OY - Math.round(9 * p.escala));
    g.rotate(-Math.PI / 2);
    g.drawImage(base, -SPR_OX, -SPR_OY);
  } else c = deHoja(p, nombre, fr) || dibujaCuerpo(p, postura(nombre, fr), nombre, fr);
  cacheSprites.set(clave, c);
  return c;
}

// ---------------------------------------------------------------------
//  Retratos con hombros (para menús y pantalla VS)
// ---------------------------------------------------------------------
const cacheRetratos = new Map();
function retrato(p, tam) {
  const clave = p.id + tam;
  if (cacheRetratos.has(clave)) return cacheRetratos.get(clave);
  if (CARAS_PIXEL[p.id][tam].busto) { const b = caraCanvas(p.id, tam); cacheRetratos.set(clave, b); return b; }
  const cara = caraCanvas(p.id, tam), R = p.ropa;
  const w = Math.round(cara.width * 1.6), h = Math.round(cara.height * 1.32);
  const hombros = lienzo(w, h), g = hombros.getContext('2d');
  const cx = Math.floor(w / 2), hombroY = Math.round(cara.height * 0.9), ancho = Math.round(cara.width * 0.78);
  const u = Math.max(1, Math.round(cara.width / 28)); // grosor de los detalles
  for (let y = hombroY; y < h; y++) {
    const t = Math.min(1, (y - hombroY) / (cara.height * 0.2));
    const hw = Math.round(ancho * (0.5 + 0.5 * Math.sqrt(t)));
    for (let x = cx - hw; x <= cx + hw; x++) {
      const dB = x - (cx - hw), dF = cx + hw - x;
      let col = R.camisa[1];
      if (dB < hw * 0.22) col = R.camisa[0];
      else if (dB < hw * 0.32 && (x + y) % 2 === 0) col = R.camisa[0];
      else if (dF < hw * 0.12) col = R.camisa[2];
      if (R.tipo === 'camisa' && Math.floor(x / u) % 3 === 0) col = dB < hw * 0.22 ? oscurece(R.raya, 0.3) : R.raya;
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  // cuello y solapas
  const nx = cx + Math.round(cara.width * 0.06), nw = Math.round(cara.width * 0.2);
  rect(g, nx - nw, hombroY - Math.round(cara.height * 0.14), nw * 2, Math.round(cara.height * 0.2), R.piel[1]);
  rect(g, nx - nw, hombroY - Math.round(cara.height * 0.14), Math.round(nw * 0.6), Math.round(cara.height * 0.2), R.piel[0]);
  if (R.tipo === 'polo') {
    rect(g, nx - nw - 2 * u, hombroY + 1, nw * 2 + 4 * u, 2 * u, R.raya);
    rect(g, nx - u, hombroY + 3 * u, 2 * u, Math.round(cara.height * 0.18), R.camisa[0]);
    const ex = nx + Math.round(cara.width * 0.32), ey = hombroY + Math.round(cara.height * 0.16);
    rect(g, ex, ey, 4 * u, 3 * u, '#f2c14e'); rect(g, ex + u, ey + u, 2 * u, u, '#2b6cb0');
  } else {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 4 * u; i++) { g.fillRect(nx - nw - u, hombroY + i, 4 * u - i, 1); g.fillRect(nx + nw - 3 * u + i, hombroY + i, 4 * u - i, 1); }
  }
  contorno(hombros);
  const c = lienzo(w, h);
  c.getContext('2d').drawImage(hombros, 0, 0);
  c.getContext('2d').drawImage(cara, nx - Math.round(cara.width * 0.56), 0);
  cacheRetratos.set(clave, c);
  return c;
}
// ---------------------------------------------------------------------
//  Proyectiles y efectos
// ---------------------------------------------------------------------
const cacheObjetos = new Map();
function objeto(tipo, variante = '') {
  const clave = tipo + variante;
  if (cacheObjetos.has(clave)) return cacheObjetos.get(clave);
  let c;
  if (tipo === 'aceituna') {
    c = lienzo(9, 8); const g = c.getContext('2d');
    disco(g, 4, 4, 3.2, '#2f3a14'); disco(g, 4, 3, 2.5, '#55682a'); rect(g, 3, 2, 1, 1, '#a9bb6a');
    rect(g, 4, 0, 1, 1, '#5a3a1a');
    contorno(c);
  } else if (tipo === 'bloque') {
    const pal = {
      tierra: ['#8b5a2b', '#74481f', '#9c6a3a', '#5e3a18'],
      piedra: ['#8c8c8c', '#767676', '#a0a0a0', '#5e5e5e'],
      madera: ['#b0844c', '#946a38', '#c29558', '#7a5428'],
      diamante: ['#8c8c8c', '#767676', '#a0a0a0', '#5e5e5e'],
    }[variante];
    const rnd = azar(variante.length * 977 + 13);
    c = lienzo(14, 14); const g = c.getContext('2d');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      let col = pal[Math.floor(rnd() * 4)];
      if (variante === 'tierra' && y < 2) col = ['#5aa832', '#4a8f26', '#6cc03e'][Math.floor(rnd() * 3)];
      if (variante === 'diamante' && ((x === 2 && y === 2) || (x === 3 && y === 3) || (x === 1 && y === 4) || (x === 4 && y === 1))) col = '#5ff0e8';
      if (variante === 'madera' && x % 3 === 2) col = '#6e4a22';
      rect(g, 1 + x * 2, 1 + y * 2, 2, 2, col);
    }
    contorno(c);
  } else if (tipo === 'tnt') {
    c = lienzo(16, 16); const g = c.getContext('2d');
    const blanco = variante === 'b';
    rect(g, 1, 1, 14, 14, blanco ? '#ffffff' : '#d62828');
    if (!blanco) { for (let x = 1; x < 15; x += 3) rect(g, x, 1, 1, 14, '#a81c1c'); }
    rect(g, 1, 6, 14, 4, '#eeeeee');
    // letras T N T diminutas
    g.fillStyle = '#222';
    [[2, 7], [3, 7], [4, 7], [3, 8], [3, 9]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    [[6, 7], [6, 8], [6, 9], [7, 7], [8, 8], [9, 7], [9, 8], [9, 9]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    [[11, 7], [12, 7], [13, 7], [12, 8], [12, 9]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    rect(g, 7, 0, 2, 2, '#444');
    contorno(c);
  }
  cacheObjetos.set(clave, c);
  return c;
}

// Chispa de golpe tipo recreativa, por fotogramas
function dibujaChispa(g, x, y, t, tipo) {
  const cols = tipo === 'bloqueo' ? ['#ffffff', '#bfe8ff', '#6fcfff', '#2a7bd6'] : ['#ffffff', '#fff1a8', '#ffb000', '#ff5a1f'];
  const f = Math.floor(t / 2);
  x = Math.round(x); y = Math.round(y);
  if (f === 0) {
    disco(g, x, y, 5, cols[2]); disco(g, x, y, 3, cols[0]);
  } else if (f === 1) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2, l = i % 2 ? 7 : 11;
      trazo(g, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1, cols[1]);
    }
    disco(g, x, y, 4, cols[0]);
  } else if (f === 2) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2, l0 = 6, l1 = i % 2 ? 10 : 14;
      trazo(g, x + Math.cos(a) * l0, y + Math.sin(a) * l0, x + Math.cos(a) * l1, y + Math.sin(a) * l1, 1, cols[2]);
    }
  } else if (f === 3) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2, l = i % 2 ? 12 : 16;
      rect(g, x + Math.cos(a) * l, y + Math.sin(a) * l, 2, 2, cols[3]);
    }
  }
}

// Sombra punteada bajo los personajes
function dibujaSombra(g, x, y, ancho) {
  g.fillStyle = 'rgba(30,15,10,.45)';
  const hw = Math.round(ancho), hh = 3;
  for (let dy = -hh; dy <= hh; dy++) {
    const w = Math.round(hw * Math.sqrt(1 - (dy / (hh + 0.5)) ** 2));
    g.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2, 1);
  }
}
