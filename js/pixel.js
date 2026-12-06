'use strict';
// =====================================================================
//  Herramientas de pixel art: dibujo sin suavizado, contornos,
//  letra pixelada propia y caras sacadas de las fotos.
// =====================================================================

const ANCHO = 480, ALTO = 270;
const CONTORNO = '#1a0f1f';

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}

// Círculo relleno pixel a pixel
function disco(g, x, y, r, col) {
  g.fillStyle = col;
  x = Math.round(x); y = Math.round(y);
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) {
    const q = r * r - dy * dy;
    if (q < 0) continue;
    const hw = Math.floor(Math.sqrt(q) + 0.001);
    g.fillRect(x - hw, y + dy, hw * 2 + 1, 1);
  }
}

// Trazo grueso: muchos discos seguidos
function trazo(g, x0, y0, x1, y1, r, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= n; i++) disco(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, col);
}

function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

function hexRGB(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }

// Añade un borde de 1 píxel alrededor de todo lo dibujado
function contorno(cv, col = CONTORNO, ocho = false) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height;
  const d = g.getImageData(0, 0, w, h), a = d.data;
  const op = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) op[i] = a[i * 4 + 3] > 0 ? 1 : 0;
  const [r, gg, b] = hexRGB(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (op[i]) continue;
    let v = (x > 0 && op[i - 1]) || (x < w - 1 && op[i + 1]) || (y > 0 && op[i - w]) || (y < h - 1 && op[i + w]);
    if (!v && ocho) v = (x > 0 && y > 0 && op[i - w - 1]) || (x < w - 1 && y > 0 && op[i - w + 1]) || (x > 0 && y < h - 1 && op[i + w - 1]) || (x < w - 1 && y < h - 1 && op[i + w + 1]);
    if (v) { a[i * 4] = r; a[i * 4 + 1] = gg; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  return cv;
}

// Copia de un sprite toda en un color (para el destello al recibir un golpe)
function silueta(cv, col = '#ffffff') {
  const c = lienzo(cv.width, cv.height), g = c.getContext('2d');
  g.drawImage(cv, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// Generador de números aleatorios con semilla (para que el escenario salga siempre igual)
function azar(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------------------------------------------------------------------
//  Letra pixelada de 5x7
// ---------------------------------------------------------------------
const GLIFOS = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.####'],
  '¡': ['..#..', '.....', '..#..', '..#..', '..#..', '..#..', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '¿': ['..#..', '.....', '..#..', '.#...', '#....', '#...#', '.###.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'],
  ':': ['.', '#', '.', '.', '.', '#', '.'],
  ';': ['..', '.#', '..', '..', '..', '.#', '#.'],
  "'": ['#', '#', '.', '.', '.', '.', '.'],
  '"': ['#.#', '#.#', '...', '...', '...', '...', '...'],
  '-': ['....', '....', '....', '####', '....', '....', '....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '×': ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
  '÷': ['.....', '..#..', '.....', '#####', '.....', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '²': ['##.', '..#', '.#.', '###', '...', '...', '...'],
  'π': ['.....', '#####', '.#.#.', '.#.#.', '.#.#.', '.#.#.', '.#..#'],
  '√': ['...##', '...#.', '...#.', '#..#.', '.#.#.', '..#..', '.....'],
  '∞': ['.....', '.....', '.#.#.', '#.#.#', '.#.#.', '.....', '.....'],
  '«': ['.....', '..#.#', '.#.#.', '#.#..', '.#.#.', '..#.#', '.....'],
  '»': ['.....', '#.#..', '.#.#.', '..#.#', '.#.#.', '#.#..', '.....'],
  '(': ['..#', '.#.', '#..', '#..', '#..', '.#.', '..#'],
  ')': ['#..', '.#.', '..#', '..#', '..#', '.#.', '#..'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '·': ['.', '.', '.', '#', '.', '.', '.'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'],
  '▶': ['#...', '##..', '###.', '####', '###.', '##..', '#...'],
  '◀': ['...#', '..##', '.###', '####', '.###', '..##', '...#'],
  '↑': ['..#..', '.###.', '#.#.#', '..#..', '..#..', '..#..', '..#..'],
  '↓': ['..#..', '..#..', '..#..', '..#..', '#.#.#', '.###.', '..#..'],
  '←': ['.....', '..#..', '.#...', '#####', '.#...', '..#..', '.....'],
  '→': ['.....', '..#..', '...#.', '#####', '...#.', '..#..', '.....'],
  '★': ['..#..', '..#..', '#####', '.###.', '.#.#.', '#...#', '.....'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
};
const ACENTOS = {
  'Á': ['A', 'agudo'], 'É': ['E', 'agudo'], 'Í': ['I', 'agudo'], 'Ó': ['O', 'agudo'], 'Ú': ['U', 'agudo'],
  'Ü': ['U', 'dieresis'], 'Ñ': ['N', 'tilde'], 'À': ['A', 'grave'], 'È': ['E', 'grave'], 'Ò': ['O', 'grave'], 'Ç': ['C', 'cedilla'],
};
const MARCAS = { agudo: ['...#.', '..#..'], grave: ['.#...', '..#..'], dieresis: ['.#.#.', '.....'], tilde: ['.##.#', '#.##.'] };

// Devuelve las filas del glifo con 3 filas extra arriba para acentos (10 de alto en total)
function glifo(ch) {
  if (ACENTOS[ch]) {
    const [base, marca] = ACENTOS[ch];
    const b = GLIFOS[base];
    if (marca === 'cedilla') return ['.....', '.....', '.....', ...b.slice(0, 6), '..#..'];
    return [...MARCAS[marca], '.....', ...b];
  }
  const g = GLIFOS[ch] || GLIFOS['?'];
  const vacio = '.'.repeat(g[0].length);
  return [vacio, vacio, vacio, ...g];
}

const cacheTexto = new Map();
// Dibuja un texto pixelado y lo guarda en caché.
// col puede ser un color o una lista de 7 colores (degradado de arriba abajo).
function textoCanvas(str, esc = 1, col = '#ffffff', borde = CONTORNO, sombra = false) {
  str = String(str).toUpperCase();
  const clave = [str, esc, col, borde, sombra].join('|');
  if (cacheTexto.has(clave)) return cacheTexto.get(clave);
  const glifos = [...str].map(glifo);
  const anchoG = glifos.reduce((s, g) => s + g[0].length + 1, 0) - 1;
  const w = anchoG + 2 + (sombra ? 1 : 0), h = 10 + 2 + (sombra ? 1 : 0);
  const m = new Uint8Array(w * h);
  let x0 = 1;
  for (const g of glifos) {
    g.forEach((fila, y) => { for (let x = 0; x < fila.length; x++) if (fila[x] === '#') m[(y + 1) * w + x0 + x] = 1; });
    x0 += g[0].length + 1;
  }
  const c = lienzo(w * esc, h * esc), gx = c.getContext('2d');
  const pon = (x, y, color) => { gx.fillStyle = color; gx.fillRect(x * esc, y * esc, esc, esc); };
  if (borde) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (m[y * w + x]) continue;
      let v = false;
      for (let dy = -1; dy <= 1 && !v; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy * w + xx]) { v = true; break; }
      }
      if (sombra && !v && x > 0 && y > 0) {
        // sombra: borde desplazado abajo a la derecha
        const xx = x - 1, yy = y - 1;
        for (let dy = -1; dy <= 1 && !v; dy++) for (let dx = -1; dx <= 1; dx++) {
          const a = xx + dx, b = yy + dy;
          if (a >= 0 && b >= 0 && a < w && b < h && m[b * w + a]) { v = true; break; }
        }
      }
      if (v) pon(x, y, borde);
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y * w + x]) continue;
    const fila = Math.max(0, Math.min(6, y - 4));
    pon(x, y, Array.isArray(col) ? col[fila] : col);
  }
  if (cacheTexto.size > 400) cacheTexto.clear();
  cacheTexto.set(clave, c);
  return c;
}

// Escribe un texto. (x, y) es la parte de arriba de las letras mayúsculas.
function escribe(g, str, x, y, op = {}) {
  const esc = op.esc || 1;
  const c = textoCanvas(str, esc, op.col || '#ffffff', op.borde === undefined ? CONTORNO : op.borde, op.sombra);
  let dx = x - esc;
  if (op.alinea === 'centro') dx = x - Math.floor(c.width / 2);
  else if (op.alinea === 'der') dx = x - c.width + esc;
  g.drawImage(c, Math.round(dx), Math.round(y - 4 * esc));
  return c.width;
}
function anchoTexto(str, esc = 1) {
  return ([...String(str).toUpperCase()].reduce((s, ch) => s + glifo(ch)[0].length + 1, 0) - 1) * esc;
}
// Parte un texto en líneas que quepan en un ancho
function parte(str, ancho, esc = 1) {
  const palabras = String(str).split(' '), lineas = [];
  let l = '';
  for (const p of palabras) {
    const prueba = l ? l + ' ' + p : p;
    if (anchoTexto(prueba, esc) > ancho && l) { lineas.push(l); l = p; } else l = prueba;
  }
  if (l) lineas.push(l);
  return lineas;
}

// Degradados típicos para títulos
const DEGRADADO = {
  oro: ['#fff6c2', '#ffe066', '#ffd23f', '#ffb000', '#f08c00', '#d86a00', '#b04a00'],
  fuego: ['#ffffff', '#fff1a8', '#ffd166', '#ff9f1c', '#ff6b2c', '#e83a2c', '#b5202e'],
  hielo: ['#ffffff', '#d8f6ff', '#a8e6ff', '#6fcfff', '#3fa9f5', '#2a7bd6', '#1d4fa8'],
  rosa: ['#ffffff', '#ffd6ec', '#ffa6d2', '#ff6fb5', '#f7258a', '#c7106a', '#8f0b4f'],
  verde: ['#ffffff', '#e2ffc8', '#bff59a', '#8fe36a', '#5cc94a', '#3aa03a', '#26732c'],
  sangre: ['#ffd0c0', '#ff8a70', '#ff3a2a', '#e01010', '#b00808', '#800404', '#500202'],
  gris: ['#ffffff', '#f0f0f0', '#dcdcdc', '#c4c4c4', '#a8a8a8', '#8c8c8c', '#707070'],
};

// ---------------------------------------------------------------------
//  Caras pixeladas (vienen de js/caras.js, generado a partir de las fotos)
// ---------------------------------------------------------------------
const SIMBOLOS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const cacheCaras = new Map();
// Datos de una cara. variante: normal, adelante, atras, grito, dolor, espalda, estrecha
function datosCara(id, tam, variante) {
  const C = CARAS_PIXEL[id];
  if (variante && variante !== 'normal' && C.variantes && C.variantes[variante]) return C.variantes[variante];
  return C[tam];
}
function caraCanvas(id, tam, variante = 'normal') {
  const conBorde = false; // las caras ya vienen con su contorno
  const clave = id + tam + variante;
  if (cacheCaras.has(clave)) return cacheCaras.get(clave);
  const d = datosCara(id, tam, variante);
  const m = conBorde ? 1 : 0;
  const c = lienzo(d.w + 2 * m, d.h + 2 * m), g = c.getContext('2d');
  d.filas.forEach((fila, y) => {
    for (let x = 0; x < fila.length; x++) {
      const ch = fila[x];
      if (ch === '.') continue;
      g.fillStyle = d.paleta[SIMBOLOS.indexOf(ch)];
      g.fillRect(x + m, y + m, 1, 1);
    }
  });
  if (conBorde) contorno(c);
  cacheCaras.set(clave, c);
  return c;
}
