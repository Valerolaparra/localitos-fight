'use strict';
// =====================================================================
//  ESCENARIOS. Cada uno son capas que se mueven a distinta velocidad
//  cuando la cámara sigue la pelea (efecto de profundidad).
//   0  LA PACA: el olivar, dibujado aquí mismo
//   1  CUERNA: el patio de CASA VALERO, imágenes de herramientas/fondos.py
//   2  RIBARROJA: la valla con hiedra; la hiedra se va cayendo durante el combate
//   3  FARMACIA DE CORTES: el sótano; la bombilla parpadea y caen cajas (las cajas las pone juego.js)
//   4  CALLEJÓN DE MILA: la terraza del bar; la gente se mece y un señor pasea
//   5  LA TIENDA DE DANI: la persiana de la mercería se sube y el escaparate se puede romper
// =====================================================================

const MUNDO = 640, SUELO = 250;

const ESCENARIOS = [
  { id: 'localito', nombre: 'EL LOCALITO' },
  { id: 'suay', nombre: 'EL SUAY' },
  { id: 'penyarronya', nombre: 'PEÑARRONYA' },
  { id: 'jo', nombre: 'JO BAR' },
];

const Escenario = (() => {
  let capas = [];
  let nubes = [];
  const olivas = [];   // aceitunas de los olivos de La Paca, que se van cayendo
  let actual = 0;
  const hechos = {};   // capas ya construidas de cada escenario

  // Tramado: mezcla dos colores en damero para transiciones suaves pixeladas
  function franjas(g, y0, y1, colores, w) {
    const n = colores.length, alto = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const ya = Math.round(y0 + i * alto), yb = Math.round(y0 + (i + 1) * alto);
      rect(g, 0, ya, w, yb - ya, colores[i]);
      if (i < n - 1) {
        g.fillStyle = colores[i + 1];
        for (let y = yb - 2; y < yb; y++) for (let x = (y % 2); x < w; x += 2) if (y === yb - 1 || x % 4 === (y % 2)) g.fillRect(x, y, 1, 1);
      }
    }
  }

  function nube(rnd) {
    const c = lienzo(70, 30), g = c.getContext('2d');
    const bolas = [];
    for (let i = 0; i < 6; i++) bolas.push([12 + i * 9 + rnd() * 4, 18 - Math.sin(i / 5 * Math.PI) * 7 + rnd() * 3, 6 + rnd() * 5]);
    bolas.forEach(([x, y, r]) => disco(g, x, y + 2, r, '#c9d8ea'));
    bolas.forEach(([x, y, r]) => disco(g, x - 1, y, r - 1, '#ffffff'));
    rect(g, 6, 24, 58, 2, '#c9d8ea');
    return c;
  }

  function olivo(s, rnd, borde = true) {
    const w = Math.round(110 * s), h = Math.round(110 * s);
    const c = lienzo(w, h), g = c.getContext('2d');
    const bx = w / 2, by = h - 1;
    // tronco retorcido
    const tr = ['#3e2a1c', '#5c4030', '#7a5a42'];
    trazo(g, bx - 3 * s, by, bx - 6 * s, by - 22 * s, 5 * s, tr[0]);
    trazo(g, bx - 6 * s, by - 22 * s, bx + 2 * s, by - 44 * s, 4 * s, tr[0]);
    trazo(g, bx + 4 * s, by, bx + 6 * s, by - 26 * s, 4 * s, tr[0]);
    trazo(g, bx - 4 * s, by - 2, bx - 6 * s, by - 22 * s, 3 * s, tr[1]);
    trazo(g, bx + 4 * s, by - 2, bx + 6 * s, by - 24 * s, 2.5 * s, tr[1]);
    trazo(g, bx - 5 * s, by - 6, bx - 6 * s, by - 18 * s, 1, tr[2]);
    // copa: muchas bolas de hojas verde plateado
    const verdes = ['#3f4d2c', '#5a6b3c', '#778852', '#9aa972', '#bcc795'];
    const bolas = [];
    for (let i = 0; i < 22; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
      bolas.push([bx + Math.cos(a) * d * 36 * s, by - 58 * s + Math.sin(a) * d * 22 * s, (8 + rnd() * 7) * s]);
    }
    bolas.forEach(([x, y, r]) => disco(g, x, y + 2, r, verdes[0]));
    bolas.forEach(([x, y, r]) => disco(g, x, y, r - 1, verdes[1]));
    bolas.forEach(([x, y, r]) => disco(g, x - r * 0.3, y - r * 0.35, r * 0.55, verdes[2]));
    bolas.forEach(([x, y, r]) => { if (rnd() < 0.6) disco(g, x - r * 0.45, y - r * 0.5, r * 0.25, verdes[3]); });
    // brillos plateados; las aceitunas no se pintan aquí, se guardan para que puedan caerse
    const d = g.getImageData(0, 0, w, h).data, aceitunas = [];
    for (let i = 0; i < 260 * s * s; i++) {
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * (h - 30 * s));
      if (d[(y * w + x) * 4 + 3] === 0) continue;
      if (rnd() < 0.55) rect(g, x, y, 1, 1, verdes[4]);
      else if (rnd() < 0.5) aceitunas.push([x, y]);
      else rect(g, x, y, 1, 1, '#3f4d2c');
    }
    // olivo cargadísimo: racimos de aceitunas por toda la copa
    for (let i = 0; i < 200 * s * s; i++) {
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * (h - 30 * s));
      if (d[(y * w + x) * 4 + 3] === 0) continue;
      aceitunas.push([x, y]);
      if (rnd() < 0.3) aceitunas.push([x + 3 + Math.floor(rnd() * 2), y + 1 + Math.floor(rnd() * 2)]);
    }
    if (borde) contorno(c, '#23192a');
    c.aceitunas = aceitunas;
    return c;
  }

  // Señal de tráfico de entrada a poblado: panel blanco con borde negro y dos postes
  function senyal(nombre) {
    const txt = textoCanvas(nombre, 2, '#151515', '');
    const pw = txt.width + 14, ph = 30, alto = 74;
    const c = lienzo(pw + 2, alto), g = c.getContext('2d');
    // postes
    [Math.round(pw * 0.25), Math.round(pw * 0.75)].forEach(x => {
      rect(g, x, 10, 3, alto - 10, '#8d939b'); rect(g, x, 10, 1, alto - 10, '#c3c8cf'); rect(g, x + 2, 10, 1, alto - 10, '#5d636b');
    });
    // panel
    rect(g, 1, 1, pw, ph, '#f4f4f0');
    rect(g, 3, 3, pw - 4, 1, '#151515'); rect(g, 3, ph - 2, pw - 4, 1, '#151515');
    rect(g, 3, 3, 1, ph - 4, '#151515'); rect(g, pw - 2, 3, 1, ph - 4, '#151515');
    rect(g, 1, ph, pw, 1, '#b9b9b2');
    g.drawImage(txt, Math.round((pw + 2 - txt.width) / 2), Math.round((ph + 2 - txt.height) / 2) + 1);
    contorno(c, '#23192a');
    return c;
  }

  function pueblo(rnd) {
    const c = lienzo(150, 50), g = c.getContext('2d');
    const casas = [];
    for (let i = 0; i < 12; i++) casas.push([8 + i * 11 + rnd() * 4, 20 + rnd() * 18, 10 + rnd() * 6, 8 + rnd() * 6]);
    // iglesia con campanario
    rect(g, 66, 6, 10, 34, '#efe6d6'); rect(g, 66, 6, 3, 34, '#cfc3b0'); rect(g, 64, 4, 14, 3, '#b5653a');
    rect(g, 69, 10, 4, 5, '#4a3a3a'); rect(g, 70, 0, 2, 4, '#5a4a4a');
    casas.sort((a, b) => a[1] - b[1]).forEach(([x, y, w, h]) => {
      rect(g, x, y, w, h, '#f4ede0'); rect(g, x, y, 2, h, '#d5c9b5');
      rect(g, x - 1, y - 2, w + 2, 3, '#c0703f'); rect(g, x - 1, y - 2, w + 2, 1, '#d98a52');
      if (rnd() < 0.8) rect(g, x + 3 + Math.floor(rnd() * (w - 6)), y + 3, 2, 2, '#4a5a6a');
    });
    rect(g, 0, 44, 150, 6, '#8fa36c');
    return c;
  }

  function construyePaca() {
    const rnd = azar(2026);
    // --- Capa 0: cielo (fija)
    let c = lienzo(ANCHO, ALTO), g = c.getContext('2d');
    franjas(g, 0, 170, ['#3a64b0', '#4676c0', '#5688cc', '#6a9cd6', '#82b1df', '#9cc4e4', '#b9d5e4', '#d6e0dc', '#ecdfc4', '#f6d8a6'], ANCHO);
    // sol con halo tramado
    for (let r = 26; r > 18; r -= 3) disco(g, 380, 58, r, 'rgba(255,240,180,.18)');
    disco(g, 380, 58, 15, '#fff6c8'); disco(g, 378, 56, 11, '#ffffff');
    capas.push({ c, w: ANCHO, f: 0 });

    // --- Capa 1: sierra lejana
    c = lienzo(560, ALTO); g = c.getContext('2d');
    const sierra = (base, amp, col, luz, semilla) => {
      const r2 = azar(semilla);
      let y = base, alturas = [];
      for (let x = 0; x < 560; x++) { y += (r2() - 0.5) * 2.2 + (base - y) * 0.02; alturas.push(Math.round(y - amp * Math.sin(x / 70 + semilla))); }
      alturas.forEach((h, x) => {
        rect(g, x, h, 1, ALTO - h, col);
        if (x > 0 && h < alturas[x - 1]) rect(g, x, h, 1, 2, luz);
      });
    };
    sierra(128, 14, '#9aa6c4', '#b6c0d8', 3);
    sierra(146, 10, '#8597b4', '#a2b2cc', 7);
    capas.push({ c, w: 560, f: 0.5 });

    // --- Capa 2: lomas con olivos pequeños y el pueblo
    c = lienzo(600, ALTO); g = c.getContext('2d');
    for (let x = 0; x < 600; x++) {
      const h = Math.round(166 - 8 * Math.sin(x / 60) - 4 * Math.sin(x / 23 + 1));
      rect(g, x, h, 1, ALTO - h, '#a3b27e');
      rect(g, x, h, 1, 1, '#bcc996');
    }
    g.drawImage(pueblo(rnd), 330, 128);
    for (let fila = 0; fila < 3; fila++) {
      for (let x = (fila % 2) * 12; x < 600; x += 24) {
        const y = 176 + fila * 12 + Math.round(-6 * Math.sin(x / 60));
        if (x > 320 && x < 490 && fila === 0) continue;
        disco(g, x + 1, y + 1, 4 + fila, '#5f6f42'); disco(g, x, y, 3 + fila, '#7f8f58'); rect(g, x - 1, y - 2, 2, 1, '#a9b67e');
      }
    }
    rect(g, 0, 206, 600, 64, '#b89462');
    capas.push({ c, w: 600, f: 0.75 });

    // --- Capa 3: el plano de la pelea
    c = lienzo(MUNDO, ALTO); g = c.getContext('2d');
    franjas(g, 206, ALTO, ['#b48c5a', '#bd9663', '#c49d69', '#b8915e', '#a98352', '#9a7647'], MUNDO);
    // surcos de tierra
    for (let y = 214; y < ALTO; y += 7 + Math.floor((y - 206) / 12)) {
      for (let x = 0; x < MUNDO; x++) if ((x + y * 3) % 9 < 6) rect(g, x, y + Math.round(Math.sin(x / 40 + y) * 1), 1, 1, '#8c6a40');
    }
    // piedrecitas
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(rnd() * MUNDO), y = 210 + Math.floor(rnd() * 60);
      rect(g, x, y, 2, 1, rnd() < 0.5 ? '#d9bf90' : '#7a5a36');
    }
    // olivos grandes con redes verdes de recoger aceituna
    [[40, 0.95], [205, 0.85], [420, 0.9], [600, 1.0]].forEach(([x, s]) => {
      const red = Math.round(46 * s);
      for (let yy = 0; yy < 6; yy++) for (let xx = -red; xx < red; xx++) {
        if ((xx + yy) % 2 === 0) rect(g, x + xx, 208 + yy, 1, 1, yy % 3 === 0 ? '#2f7a3a' : '#3f9a4a');
      }
      const t = olivo(s, rnd), ox = x - Math.floor(t.width / 2), oy = 210 - t.height;
      g.drawImage(t, ox, oy);
      // cada aceituna con el momento del combate en que se cae (0 = al principio, 1 = al final)
      for (const [ax, ay] of t.aceitunas) olivas.push({ x: ox + ax, y: oy + ay, u: 0.02 + Math.pow(rnd(), 0.8) * 0.96, suelo: 205 + Math.floor(rnd() * 9), t0: -1, vx: (rnd() - 0.5) * 1.4, verde: rnd() < 0.3 });
    });
    // señal de entrada al pueblo, capazo de aceitunas y escalera
    const se = senyal("LOCALITO'S");
    g.drawImage(se, 512 - Math.floor(se.width / 2), 214 - se.height);
    const capazo = lienzo(26, 12), gc = capazo.getContext('2d');
    rect(gc, 1, 3, 24, 8, '#2d2d2d'); rect(gc, 2, 4, 22, 2, '#444');
    for (let i = 0; i < 14; i++) disco(gc, 3 + (i * 7) % 20, 3 - (i % 2), 1.6, i % 3 ? '#4b5d23' : '#3a2a3a');
    contorno(capazo, '#23192a');
    g.drawImage(capazo, 120, 202); g.drawImage(capazo, 520, 204);
    // escalera de madera apoyada en el olivo
    for (let i = 0; i < 2; i++) trazo(g, 222 + i * 9, 208, 234 + i * 9, 150, 1, '#7a5432');
    for (let y = 200; y > 156; y -= 8) { const k = (208 - y) / 58; trazo(g, 222 + k * 12, y, 231 + k * 12, y, 0.6, '#9a6c40'); }
    capas.push({ c, w: MUNDO, f: 1 });

    for (let i = 0; i < 4; i++) nubes.push({ c: nube(rnd), x: rnd() * 600, y: 14 + i * 18 + rnd() * 10, v: 0.04 + rnd() * 0.05 });
  }

  // CUERNA: pared de la casa (capa de fondo) y suelo de baldosas con la portería
  function construyeCuerna() {
    const carga = nombre => { const im = new Image(); im.src = (typeof RUTA_FONDOS !== 'undefined' ? RUTA_FONDOS : 'fondos/') + nombre; return im; };
    capas.push({ c: carga('cuerna_pared.png'), w: 600, f: 0.75, fondo: '#ecebe4' });
    capas.push({ c: carga('cuerna_suelo.png'), w: MUNDO, f: 1 });
  }

  // RIBARROJA: dos imágenes iguales salvo la hiedra. La hiedra se ve a través de una máscara de
  // manchas (bloques de 3 px con un umbral cada uno, de arriba abajo); cuando el avance del combate
  // supera el umbral de una mancha, por ahí ya se ve la valla. Sin leer píxeles de las imágenes,
  // que el navegador no deja hacer abriendo el juego desde un archivo.
  const rib = { hecho: -1 };
  const RIB_B = 3, RIB_Y0 = 0, RIB_Y1 = 196;   // zona de la hiedra en la imagen
  function construyeRibarroja() {
    const carga = nombre => { const im = new Image(); im.src = (typeof RUTA_FONDOS !== 'undefined' ? RUTA_FONDOS : 'fondos/') + nombre; return im; };
    rib.imA = carga('ribarroja_hiedra.png'); rib.imB = carga('ribarroja_valla.png');
    rib.lienzo = lienzo(MUNDO, ALTO); rib.mascara = lienzo(MUNDO, ALTO);
    const rnd = azar(99), bw = Math.ceil(MUNDO / RIB_B), bh = Math.ceil((RIB_Y1 - RIB_Y0) / RIB_B), manchas = [];
    for (let i = 0; i < 70; i++) manchas.push([rnd() * MUNDO, RIB_Y0 + rnd() * (RIB_Y1 - RIB_Y0), 10 + rnd() * 26, rnd()]);
    rib.umbral = new Float32Array(bw * bh);
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const x = bx * RIB_B, y = RIB_Y0 + by * RIB_B;
      let u = 0.15 + (y - RIB_Y0) / (RIB_Y1 - RIB_Y0) * 0.45 + rnd() * 0.12;   // la de arriba cae antes
      for (const [mx, my, r, v] of manchas) if (Math.hypot(x - mx, y - my) < r) u = Math.min(u, v * 0.8);   // calvas que se abren primero
      rib.umbral[by * bw + bx] = Math.min(0.97, u);
    }
    rib.bw = bw; rib.bh = bh;
    capas.push({ c: rib.lienzo, w: MUNDO, f: 1, rib: true });
  }
  function pintaRibarroja(avance) {
    const A = rib.imA, B = rib.imB;
    if (!(A.complete && A.naturalWidth && B.complete && B.naturalWidth)) return false;
    const paso = Math.round(avance * 80);
    if (paso === rib.hecho) return true;
    rib.hecho = paso;
    const k = paso / 80, m = rib.mascara.getContext('2d'), g = rib.lienzo.getContext('2d');
    m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, MUNDO, ALTO);
    m.fillStyle = '#fff'; m.fillRect(0, RIB_Y1, MUNDO, ALTO - RIB_Y1);
    for (let by = 0; by < rib.bh; by++) for (let bx = 0; bx < rib.bw; bx++) if (rib.umbral[by * rib.bw + bx] > k) m.fillRect(bx * RIB_B, RIB_Y0 + by * RIB_B, RIB_B, RIB_B);
    m.globalCompositeOperation = 'source-in'; m.drawImage(A, 0, 0);
    g.clearRect(0, 0, MUNDO, ALTO); g.drawImage(B, 0, 0); g.drawImage(rib.mascara, 0, 0);
    return true;
  }
  // Un punto de la hiedra que se está cayendo ahora (para soltar hojas)
  function hojaAlAzar(avance) {
    if (!rib.umbral) return null;
    for (let n = 0; n < 40; n++) {
      const i = Math.floor(Math.random() * rib.umbral.length);
      if (Math.abs(rib.umbral[i] - avance) < 0.04) return { x: (i % rib.bw) * RIB_B, y: RIB_Y0 + Math.floor(i / rib.bw) * RIB_B };
    }
    return null;
  }

  // FARMACIA DE CORTES: una sola capa; la bombilla de la escalera parpadea
  function construyeFarmacia() {
    const im = new Image(); im.src = (typeof RUTA_FONDOS !== 'undefined' ? RUTA_FONDOS : 'fondos/') + 'farmacia.png';
    capas.push({ c: im, w: MUNDO, f: 1, fondo: '#2a1a14' });
  }
  // Luz de la bombilla (1 = encendida, 0 = apagada): casi siempre bien, pero cada pocos segundos le da un ataque de parpadeo
  const azarDe = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function luz(t) {
    const ciclo = Math.floor(t / 200), en = t % 200, dura = 20 + Math.floor(azarDe(ciclo) * 40);
    if (azarDe(ciclo + 0.5) < 0.25 || en > dura) return 1;           // a veces no parpadea en todo el ciclo
    if (en > dura - 10 && azarDe(ciclo + 0.7) < 0.4) return 0;     // a veces se queda apagada un momento
    return azarDe(Math.floor(t / 3) + ciclo * 7) < 0.5 ? 1 : 0.15;
  }

  const cargaFondo = n => { const im = new Image(); im.src = (typeof RUTA_FONDOS !== 'undefined' ? RUTA_FONDOS : 'fondos/') + n; return im; };
  const listaImg = im => im && im.complete && im.naturalWidth > 0;

  // CALLEJÓN DE MILA: la gente de la terraza se mece en su sitio (cada uno a su ritmo) y un señor pasea
  const MECEN = [[334, 104, 26, 46], [474, 100, 20, 34], [495, 93, 24, 53], [563, 104, 24, 46]];   // x, y, ancho, alto
  const cal = {};
  function construyeCallejon() {
    cal.base = cargaFondo('callejon.png'); cal.senyor = cargaFondo('callejon_gente_0.png');
    capas.push({ c: cal.base, w: MUNDO, f: 1, fondo: '#c8b8a0', callejon: true });
  }
  function dibujaCallejon(g, x0, t) {
    if (!listaImg(cal.base)) return;
    MECEN.forEach(([x, y, w, h], i) => {
      const fase = Math.floor((t + i * 37) / (14 + i * 5)) % 4;
      const dx = [0, 1, 0, -1][fase], dy = (i === 3 ? Math.floor(t / 6) % 2 : fase === 2 ? -1 : 0);   // la chica da saltitos
      if (dx || dy) g.drawImage(cal.base, x, y, w, h, x0 + x + dx, y + dy, w, h);
    });
    if (listaImg(cal.senyor)) {   // pasea por delante de la terraza, de un lado a otro
      const ida = 380, vuelta = 612, largo = vuelta - ida, c = (t * 0.35) % (largo * 2), x = c < largo ? vuelta - c : ida + (c - largo);
      const mira = c < largo ? -1 : 1, y = 92 - (Math.floor(t / 8) % 2);
      g.save(); g.translate(Math.round(x0 + x + cal.senyor.width / 2), y);
      g.scale(-mira, 1); g.drawImage(cal.senyor, -Math.round(cal.senyor.width / 2), 0); g.restore();
    }
  }

  // LA TIENDA DE DANI: la persiana se va subiendo y deja ver la mercería; el escaparate se rompe a golpes
  const PER = { x: 328, y: 123, w: 145, h: 108 };
  const tie = { cristal: 0, golpes: [] };
  function construyeTienda() {
    tie.base = cargaFondo('tienda.png');
    tie.dentro = interiorMerceria();
    capas.push({ c: tie.base, w: MUNDO, f: 1, fondo: '#c8c8c4', tienda: true });
  }
  function interiorMerceria() {
    const w = PER.w, h = PER.h, c = lienzo(w, h), g = c.getContext('2d'), rnd = azar(12);
    rect(g, 0, 0, w, h, '#e8dcc4'); rect(g, 0, 0, w, 6, '#fff4dc');                       // pared y luz de arriba
    for (let k = 0; k < 3; k++) {                                                        // estanterías con hilos y telas
      const y = 18 + k * 22;
      rect(g, 4, y + 14, w - 8, 3, '#8a5a30'); rect(g, 4, y + 14, w - 8, 1, '#b07a48');
      for (let x = 8; x < w - 10; x += 5) {
        const col = pick2(rnd, ['#d02a3a', '#2a6ad0', '#2aa04a', '#e0a020', '#c04aff', '#ff7ab0', '#ffffff', '#202024']);
        if (k === 2) { rect(g, x, y + 2, 4, 12, col); rect(g, x, y + 2, 1, 12, '#ffffff55'); }       // rollos de tela
        else { rect(g, x + 1, y + 6, 3, 8, col); rect(g, x, y + 5, 5, 1, '#c8a070'); rect(g, x, y + 14, 5, 1, '#c8a070'); }   // carretes de hilo
      }
    }
    rect(g, 10, 82, w - 20, 26, '#a06a3a'); rect(g, 10, 82, w - 20, 3, '#c88a50');        // mostrador
    for (let x = 18; x < w - 22; x += 9) { disco(g, x, 92, 2, pick2(rnd, ['#ffd23f', '#ff5a5a', '#5ac8ff', '#ffffff'])); }   // botones
    rect(g, w - 30, 30, 2, 52, '#5a5a62'); disco(g, w - 29, 26, 6, '#e8c8a8');            // maniquí con vestido
    g.fillStyle = '#c84a7a'; g.beginPath(); g.moveTo(w - 38, 34); g.lineTo(w - 20, 34); g.lineTo(w - 16, 70); g.lineTo(w - 42, 70); g.fill();
    return c;
  }
  function pick2(rnd, a) { return a[Math.floor(rnd() * a.length)]; }
  function abierta() { return Math.max(0, Math.min(1, (avanceFondo - 0.02) * 4)); }
  // Golpe contra el escaparate (x del mundo): devuelve true si el cristal se ha roto un poco más
  function golpeEscaparate(x) {
    if (actual < 0 || ESCENARIOS[actual].id !== 'tienda' || abierta() < 0.9 || tie.cristal >= 3) return false;
    if (x < PER.x + 6 || x > PER.x + PER.w - 6) return false;
    tie.cristal++; tie.golpes.push({ x: x - PER.x, y: 50 + Math.random() * 40 });
    return true;
  }
  function dibujaTienda(g, x0) {
    if (!listaImg(tie.base)) return;
    const a = abierta(), X = x0 + PER.x, Y = PER.y, W = PER.w, H = PER.h;
    if (a > 0) {
      g.drawImage(tie.dentro, X, Y);
      // escaparate: cristal con reflejos, roto según los golpes
      if (tie.cristal < 3) {
        g.save(); g.globalAlpha = 0.32; g.fillStyle = '#bfe0f0'; g.fillRect(X, Y, W, H);
        g.globalAlpha = 0.5; g.fillStyle = '#ffffff';
        for (const d of [10, 26, 90]) { g.beginPath(); g.moveTo(X + d, Y + H); g.lineTo(X + d + 20, Y + H); g.lineTo(X + d + 50, Y); g.lineTo(X + d + 30, Y); g.fill(); }
        g.restore();
        for (const gp of tie.golpes) {   // grietas de telaraña desde cada golpe: líneas blancas con sombra
          const cx = X + gp.x, cy = Y + gp.y, r = 30 + tie.cristal * 12;
          const linea = (x0, y0, x1, y1) => { trazo(g, x0 + 1, y0 + 1, x1 + 1, y1 + 1, 0.5, '#2a3a48'); trazo(g, x0, y0, x1, y1, 0.5, '#ffffff'); };
          for (let k = 0; k < 10; k++) {
            const an = k * 0.63 + gp.x * 0.1; let px = cx, py = cy;
            for (let s = 1; s <= 4; s++) { const nx = cx + Math.cos(an + (s % 2 ? 0.12 : -0.1)) * r * s / 4, ny = cy + Math.sin(an + (s % 2 ? 0.12 : -0.1)) * r * s / 4; linea(px, py, nx, ny); px = nx; py = ny; }
          }
          for (const rr of [9, 19]) for (let k = 0; k < 10; k++) { const a0 = k * 0.63 + gp.x * 0.1, a1 = a0 + 0.63; linea(cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr, cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr); }
          disco(g, cx, cy, 3, '#ffffff');
        }
      } else {
        // roto del todo: picos de cristal en el marco y cristales por el suelo
        const pico = (x0, y0, x1, y1, x2, y2) => { g.fillStyle = '#c8ecfc'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.fill(); g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x2, y2); g.stroke(); };
        for (let x = 0; x < W; x += 12) pico(X + x, Y, X + x + 12, Y, X + x + 5, Y + 10 + (x * 7) % 20);
        for (let x = 0; x < W; x += 14) pico(X + x, Y + H, X + x + 14, Y + H, X + x + 8, Y + H - 8 - (x * 5) % 16);
        pico(X, Y, X, Y + H, X + 10, Y + 40); pico(X + W, Y, X + W, Y + H, X + W - 12, Y + 60);
        for (let i = 0; i < 40; i++) { const x = X + ((i * 37) % (W + 30)) - 15, y = Y + H + 3 + (i * 13) % 12; rect(g, x, y, 2 + (i % 3), 1, i % 4 ? '#d8f0fc' : '#ffffff'); }
      }
      rect(g, X, Y, W, 2, '#3a3a40'); rect(g, X, Y + H - 2, W, 2, '#3a3a40'); rect(g, X + Math.round(W / 2), Y, 2, H, '#3a3a40');   // marco
    }
    // la persiana: se ve solo el trozo de abajo, que va subiendo
    const hp = Math.round(H * (1 - a));
    if (hp > 0) g.drawImage(tie.base, PER.x, PER.y + H - hp, W, hp, X, Y, W, hp);
    if (a > 0 && a < 1) rect(g, X, Y + hp - 2, W, 3, '#2e4a3a');   // barra de abajo de la persiana
  }

  // EL LOCALITO y EL SUAY: cosas del escenario que se caen con los golpes (contenedores y vallas)
  const TUMBABLES = {
    localito: { fondo: 'localito_vacio.png', base: 'localito.png', modo: 'lado',
      cosas: [['localito_cont_0.png', 0, 110, 198, 107], ['localito_cont_1.png', 210, 110, 110, 107], ['localito_cont_2.png', 328, 115, 122, 102]] },
    suay: { fondo: 'suay_vacio.png', base: 'suay.png', modo: 'delante',
      cosas: [['suay_valla_0.png', 0, 176, 162, 60], ['suay_valla_1.png', 158, 156, 70, 50], ['suay_valla_2.png', 0, 228, 200, 42]] },
  };
  const tum = {};
  function construyeTumbables(id) {
    const d = TUMBABLES[id];
    tum[id] = { modo: d.modo, base: cargaFondo(d.base), cosas: d.cosas.map(([n, x, y, w, h]) => ({ img: cargaFondo(n), x, y, w, h, caida: 0, t: -1 })) };
    capas.push({ c: cargaFondo(d.fondo), w: MUNDO, f: 1, fondo: '#c8b8a0', tumbables: id });
  }
  // Un golpe fuerte en x (del mundo): tumba lo que haya ahí. Devuelve lo tumbado (o null)
  function tumba(x) {
    const id = actual >= 0 ? ESCENARIOS[actual].id : '', T = tum[id];
    if (!T) return null;
    for (const c of T.cosas) {
      if (c.caida) continue;
      if (x > c.x - 10 && x < c.x + c.w + 10) { c.caida = 1; c.t = 0; c.dir = x < c.x + c.w / 2 ? 1 : -1; return { x: c.x + c.w / 2, y: c.y + c.h / 2, id }; }
    }
    return null;
  }
  function dibujaTumbables(g, x0, id) {
    const T = tum[id];
    for (const c of T.cosas) {
      if (!listaImg(c.img)) continue;
      const w = c.img.width, h = c.img.height;
      if (!c.caida) { g.drawImage(c.img, x0 + c.x, c.y); continue; }
      if (c.t < 30) c.t++;
      const k = Math.min(1, c.t / 14), rebote = c.t > 14 && c.t < 22 ? Math.sin((c.t - 14) / 8 * Math.PI) * 0.06 : 0;
      g.save();
      // cae hacia delante: se aplasta contra el suelo (el contenedor queda más bajo y un poco más ancho, tumbado)
      const minimo = T.modo === 'lado' ? 0.42 : 0.18, e = Math.max(minimo, 1 - (k - rebote) * (1 - minimo));
      const ancho = T.modo === 'lado' ? 1 + (1 - e) * 0.25 : 1;
      g.translate(x0 + c.x + w / 2, c.y + h); g.scale(ancho, e); g.drawImage(c.img, -w / 2, -h);
      if (T.modo === 'lado' && k >= 1) { g.globalAlpha = 0.35; g.fillStyle = '#000'; g.fillRect(-w / 2, -h, w, h); }   // queda en sombra, tumbado
      g.restore();
    }
  }
  function reiniciaTumbables() { for (const id in tum) for (const c of tum[id].cosas) { c.caida = 0; c.t = -1; } }

  // PEÑARRONYA: la campana de la ermita se balancea y suena con los golpes fuertes
  const camp = { t: 999, fuerza: 0 };
  const HUECO = [289, 28, 6, 18], EJE = [291.5, 31];   // hueco del campanario y punto de donde cuelga
  function campana() {
    if (actual < 0 || ESCENARIOS[actual].id !== 'penyarronya') return false;
    const sonando = camp.t < 40;
    camp.fuerza = Math.min(1, (sonando ? camp.fuerza : 0) + 0.6); camp.t = 0;
    return !sonando;   // solo cuenta como campanada nueva si estaba quieta (para no repetir el ¡DONG!)
  }
  function dibujaCampana(g, x0) {
    camp.t++;
    const a = camp.t < 150 ? Math.sin(camp.t * 0.16) * 0.9 * camp.fuerza * Math.exp(-camp.t / 60) : 0;
    rect(g, x0 + HUECO[0], HUECO[1], HUECO[2], HUECO[3], '#5aa8e8');   // se tapa la campana de la foto (por el hueco se ve el cielo)
    rect(g, x0 + HUECO[0], HUECO[1], HUECO[2], 2, '#3a1a14');           // viga
    g.save(); g.translate(x0 + EJE[0], EJE[1]); g.rotate(a);
    g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(-1.5, 0); g.lineTo(1.5, 0); g.lineTo(3.5, 9); g.lineTo(4.5, 11); g.lineTo(-4.5, 11); g.lineTo(-3.5, 9); g.closePath(); g.fill();
    g.fillStyle = '#8a6a30'; g.fillRect(-2, 2, 2, 7); g.fillStyle = '#c8a050'; g.fillRect(-2, 3, 1, 4);
    g.fillStyle = '#1a1410'; g.fillRect(-1 + Math.round(-a * 3), 11, 2, 2);   // badajo
    g.restore();
    // ondas de sonido mientras suena
    if (camp.t < 70 && Math.abs(a) > 0.2) for (const k of [0, 1]) {
      const r = 6 + ((camp.t + k * 10) % 20) * 0.8;
      g.strokeStyle = `rgba(255,240,180,${1 - ((camp.t + k * 10) % 20) / 20})`; g.lineWidth = 1;
      g.beginPath(); g.arc(x0 + EJE[0], EJE[1] + 6, r, -0.6, 0.6); g.stroke();
      g.beginPath(); g.arc(x0 + EJE[0], EJE[1] + 6, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke();
    }
  }

  // JO BAR: Jo, sentado en su taburete, se mueve y bebe cerveza; por el desierto pasan bolas rodando
  const jo = { cuerpo: null, brindisT: -999, bolas: [], prox: 60 };
  const JO = { x: 296, y: 123, corte: 60,                       // recorte de Jo y fila de la cintura (lo de arriba respira)
    hombro: [334, 148], boca: [320, 137],
    reposo: { codo: [341, 175], mano: [332, 187] }, bebe: { codo: [357, 169], mano: [331, 144] }, alto: { codo: [349, 133], mano: [345, 112] } };
  function brindis() {
    const ahora = typeof J !== 'undefined' ? J.frames : 0;
    if (actual < 0 || ESCENARIOS[actual].id !== 'jo' || ahora - jo.brindisT < 60) return false;
    jo.brindisT = ahora; return true;
  }
  const suave = u => u * u * (3 - 2 * u);
  const mezcla = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  // jarra de cerveza (9x11), con espuma
  let jarra = null;
  function hazJarra() {
    jarra = lienzo(11, 12); const g = jarra.getContext('2d');
    rect(g, 1, 3, 7, 8, '#e0a020'); rect(g, 1, 3, 2, 8, '#ffd060'); rect(g, 6, 3, 2, 8, '#b07010');
    rect(g, 1, 1, 7, 3, '#fff8e8'); rect(g, 2, 0, 4, 1, '#ffffff');
    rect(g, 8, 4, 2, 1, '#e8e8f0'); rect(g, 9, 4, 1, 5, '#e8e8f0'); rect(g, 8, 8, 2, 1, '#e8e8f0');   // asa
    for (const y of [5, 8]) rect(g, 3, y, 1, 1, '#fff0a0');   // burbujas
    contorno(jarra);
  }
  // bola del desierto: maraña de ramitas secas
  const marannas = {};
  function maranna(r) {
    if (marannas[r]) return marannas[r];
    const c = lienzo(r * 2 + 4, r * 2 + 4), g = c.getContext('2d'), al = azar(r * 17 + 3), m = r + 2;
    const cols = ['#5a4022', '#7a5a30', '#9a7840', '#b89858', '#d0b070'];
    g.lineWidth = 1;
    for (let i = 0; i < r * 5; i++) {
      const a0 = al() * Math.PI * 2, rr = r * (0.35 + al() * 0.65);
      g.strokeStyle = cols[Math.floor(al() * cols.length)];
      g.beginPath(); g.arc(m + (al() - 0.5) * r * 0.5, m + (al() - 0.5) * r * 0.5, rr, a0, a0 + 1 + al() * 2.2); g.stroke();
    }
    marannas[r] = c; return c;
  }
  function dibujaJo(g, x0, t) {
    if (!jo.cuerpo) { jo.cuerpo = cargaFondo('jo_sinbrazo.png'); hazJarra(); }
    if (!(jo.cuerpo.complete && jo.cuerpo.naturalWidth)) return;
    // ciclo de beber: cada ~5 s levanta la jarra, da un trago largo y la baja
    const c = (t + 260) % 330, br = t - jo.brindisT;
    let u = 0, pose = JO.bebe;
    if (br < 60) { pose = JO.alto; u = suave(Math.min(1, br / 10, (60 - br) / 12)); }
    else if (c < 26) u = suave(c / 26);
    else if (c < 86) u = 1;
    else if (c < 112) u = suave(1 - (c - 86) / 26);
    const bebiendo = br >= 60 && c >= 26 && c < 86;
    // respira y se balancea un poco; al beber echa la cabeza atrás
    const resp = Math.round(Math.sin(t * 0.05) * 0.6 - (bebiendo ? 1 : 0));
    const vaiven = Math.round(Math.sin(t * 0.021));
    const W = jo.cuerpo.width, H = jo.cuerpo.height, X = Math.round(x0 + JO.x);
    g.drawImage(jo.cuerpo, 0, JO.corte, W, H - JO.corte, X, JO.y + JO.corte, W, H - JO.corte);
    g.drawImage(jo.cuerpo, 0, 0, W, JO.corte, X + vaiven, JO.y + resp, W, JO.corte);
    // el brazo con la jarra
    const s = [JO.hombro[0] + x0 + vaiven, JO.hombro[1] + resp];
    const codo = mezcla(JO.reposo.codo, pose.codo, u), mano = mezcla(JO.reposo.mano, pose.mano, u);
    const e = [codo[0] + x0 + vaiven * u, codo[1] + resp * u], h = [mano[0] + x0 + vaiven * u, mano[1] + resp * u];
    // la manga de la camisa de cuadros: contorno, base gris clara y cuadros oscuros
    for (const [p, q] of [[s, e], [e, h]]) trazo(g, p[0], p[1], q[0], q[1], 4.4, '#20222c');
    for (const [p, q] of [[s, e], [e, h]]) trazo(g, p[0], p[1], q[0], q[1], 3.4, '#c4c8d2');
    for (const [p, q] of [[s, e], [e, h]]) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
      for (let d = 2; d < L - 1; d += 4) for (const o of [-1.6, 1.6]) {
        const cx = p[0] + ux * d - uy * o, cy = p[1] + uy * d + ux * o;
        rect(g, Math.round(cx) - 1, Math.round(cy) - 1, 2, 2, (d / 4 + (o > 0 ? 1 : 0)) % 2 < 1 ? '#4a5266' : '#8a90a0');
      }
    }
    g.save(); g.translate(Math.round(h[0]), Math.round(h[1]));
    const giro = br < 60 ? 0 : -1.25 * Math.max(0, (u - 0.6) / 0.4) * (bebiendo ? 1 + Math.min(0.25, (c - 26) / 200) : 1);
    g.rotate(giro); g.drawImage(jarra, -4, -9); g.restore();
    disco(g, h[0], h[1], 3, '#20222c'); disco(g, h[0], h[1], 2.2, '#d89878'); rect(g, Math.round(h[0]) - 1, Math.round(h[1]) - 1, 1, 1, '#f0c0a0');   // la mano
    if (bebiendo && c % 20 === 0 && typeof texto === 'function' && typeof J !== 'undefined' && J.fase === 'pelea') texto(c === 40 ? '¡GLUP!' : 'GLUP', JO.boca[0] + 14, JO.boca[1] - 14, '#ffe070', 1);
    if (bebiendo && t % 5 === 0) rect(g, Math.round(h[0] - 5 + Math.random() * 4), Math.round(h[1] - 8 - Math.random() * 4), 1, 1, '#fff8e8');   // espuma
  }
  function dibujaBolas(g, x0, t) {
    if (--jo.prox <= 0) {   // nueva bola: de un lado o del otro, más lejos o más cerca
      const izq = Math.random() < 0.5, prof = Math.random();
      const r = Math.round(6 + prof * 8);
      jo.bolas.push({ x: izq ? -20 : MUNDO + 20, v: (izq ? 1 : -1) * (1.1 + Math.random() * 1.4) * (0.7 + prof * 0.5), r, base: Math.round(222 + prof * 26), fase: Math.random() * 3, alto: 6 + Math.random() * 10, ang: 0 });
      jo.prox = 120 + Math.floor(Math.random() * 300);
    }
    jo.bolas.sort((a, b) => a.base - b.base);
    for (const b of jo.bolas) {
      b.x += b.v; b.fase += Math.abs(b.v) * 0.045; b.ang += b.v / b.r;
      const salto = Math.abs(Math.sin(b.fase)) * b.alto * (b.r / 12);
      const x = Math.round(x0 + b.x), y = Math.round(b.base - b.r - salto);
      g.save(); g.globalAlpha = 0.25; g.fillStyle = '#6a3a14';
      g.beginPath(); g.ellipse(x, b.base, b.r * (1 - salto / 40), 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
      const m = maranna(b.r);
      g.save(); g.translate(x, y); g.rotate(b.ang); g.drawImage(m, -m.width / 2, -m.height / 2); g.restore();
      if (salto < 0.8 && Math.random() < 0.3) rect(g, x - b.v * 4 + (Math.random() - 0.5) * 6, b.base - 1 - Math.random() * 3, 1, 1, '#f0c890');   // arenilla
    }
    jo.bolas = jo.bolas.filter(b => b.x > -40 && b.x < MUNDO + 40);
  }

  function construye(i = actual) {
    if (!hechos[i]) {
      capas = []; nubes = [];
      if (ESCENARIOS[i].id === 'cuerna') construyeCuerna();
      else if (ESCENARIOS[i].id === 'ribarroja') construyeRibarroja();
      else if (ESCENARIOS[i].id === 'farmacia') construyeFarmacia();
      else if (ESCENARIOS[i].id === 'callejon') construyeCallejon();
      else if (ESCENARIOS[i].id === 'localito' || ESCENARIOS[i].id === 'suay') construyeTumbables(ESCENARIOS[i].id);
      else if (ESCENARIOS[i].id === 'tienda') construyeTienda();
      else if (ESCENARIOS[i].id === 'jo') { capas.push({ c: cargaFondo('jo.png'), w: MUNDO, f: 1, fondo: '#e8a858', jo: true }); jo.cuerpo = cargaFondo('jo_sinbrazo.png'); hazJarra(); }
      else if (ESCENARIOS[i].id === 'penyarronya') capas.push({ c: cargaFondo('penyarronya.png'), w: MUNDO, f: 1, fondo: '#8ac0f0', campana: true });
      else construyePaca();
      hechos[i] = { capas, nubes };
    }
    ({ capas, nubes } = hechos[i]);
  }

  function elige(i) { actual = (i + ESCENARIOS.length) % ESCENARIOS.length; construye(); }

  function listo(L) { return !(L.c instanceof Image) || (L.c.complete && L.c.naturalWidth > 0); }

  let avanceFondo = 0;   // 0 = principio del combate, 1 = final (lo pone el juego)
  function dibuja(g, cam, t, oscuro = 0) {
    construye();
    if (ESCENARIOS[actual].id === 'paca') {
      g.drawImage(capas[0].c, 0, 0);
      for (const n of nubes) {
        const x = Math.round(((n.x + t * n.v - cam * 0.2) % 620 + 620) % 620 - 70);
        g.drawImage(n.c, x, Math.round(n.y));
      }
      // pájaros que cruzan de vez en cuando
      const ciclo = t % 1400;
      if (ciclo < 700) {
        for (let i = 0; i < 3; i++) {
          const x = Math.round(ciclo * 0.8 - 40 - i * 14 - cam * 0.3), y = 70 + i * 5 + Math.round(Math.sin(ciclo / 30 + i) * 3);
          const ala = Math.floor((t + i * 7) / 8) % 2;
          g.fillStyle = '#3a3040';
          g.fillRect(x, y, 1, 1); g.fillRect(x - 2, y - ala, 2, 1); g.fillRect(x + 1, y - ala, 2, 1);
        }
      }
    }
    const desde = ESCENARIOS[actual].id === 'paca' ? 1 : 0;
    for (let i = desde; i < capas.length; i++) {
      const L = capas[i];
      const x = -Math.round(cam * (L.w - ANCHO) / (MUNDO - ANCHO));
      if (L.rib) { if (pintaRibarroja(Math.max(0, Math.min(1, avanceFondo)))) g.drawImage(L.c, x, 0); else rect(g, 0, 0, ANCHO, ALTO, '#7fb0d8'); }
      else if (listo(L)) {
        g.drawImage(L.c, x, 0);
        if (L.callejon) dibujaCallejon(g, x, t);
        if (L.tienda) dibujaTienda(g, x);
        if (L.tumbables) dibujaTumbables(g, x, L.tumbables);
        if (L.campana) dibujaCampana(g, x);
        if (L.jo) { dibujaJo(g, x, t); dibujaBolas(g, x, t); }
      }
      else if (L.fondo) rect(g, 0, 0, ANCHO, ALTO, L.fondo);
    }
    if (ESCENARIOS[actual].id === 'paca') dibujaOlivas(g, cam, t);
    if (oscuro) { g.fillStyle = `rgba(10,8,30,${oscuro})`; g.fillRect(0, 0, ANCHO, ALTO); }
  }

  // Aceitunas: en el árbol hasta que les llega su momento; entonces caen dando saltitos y se quedan en la red
  let avanceAntes = 0;
  // Se llama en cada paso del juego: marca cuándo empieza a caer cada aceituna
  function paso(t) {
    if (avanceFondo < avanceAntes) { olivas.forEach(o => (o.t0 = -1)); tie.cristal = 0; tie.golpes = []; reiniciaTumbables(); }   // partida nueva: aceitunas al árbol, escaparate nuevo
    avanceAntes = avanceFondo;
    for (const o of olivas) if (o.t0 < 0 && avanceFondo >= o.u) o.t0 = t;
  }
  function dibujaOlivas(g, cam, t) {
    for (const o of olivas) {
      let x = o.x, y = o.y;
      if (o.t0 >= 0) {
        const dt = t - o.t0, yy = o.y + 0.5 * 0.25 * dt * dt;   // caen por gravedad
        if (yy < o.suelo) { y = yy; x = o.x + o.vx * dt; }
        else {   // en el suelo, con un botecito al llegar
          const tc = Math.sqrt(2 * (o.suelo - o.y) / 0.25), rb = dt - tc;
          x = o.x + o.vx * tc; y = o.suelo - (rb < 10 ? Math.max(0, Math.sin(rb / 10 * Math.PI) * 3) : 0);
        }
      }
      const px = Math.round(x - cam), py = Math.round(y);
      if (px < -2 || px > ANCHO + 2) continue;
      // aceituna gorda de 4x5: negra o verde, con brillo
      g.fillStyle = '#100a14'; g.fillRect(px - 1, py - 1, 4, 6); g.fillRect(px - 2, py, 6, 4);
      g.fillStyle = o.verde ? '#4a6a22' : '#2e2040'; g.fillRect(px - 1, py, 4, 4);
      g.fillStyle = o.verde ? '#7a9a3a' : '#54406e'; g.fillRect(px - 1, py, 2, 2);
      g.fillStyle = o.verde ? '#d0e8a0' : '#b0a0d0'; g.fillRect(px - 1, py, 1, 1);
    }
  }

  // Vista pequeña de un escenario para la pantalla de elegir
  const minis = {};
  function miniatura(i, w, t) {
    const av = avanceFondo; avanceFondo = 0;
    const c = minis[i] || (minis[i] = lienzo(ANCHO, ALTO));
    const antes = actual;
    elige(i);
    dibuja(c.getContext('2d'), (MUNDO - ANCHO) / 2, t);
    elige(antes); avanceFondo = av;
    return c;
  }

  return { dibuja, construye, elige, miniatura, hojaAlAzar, paso, luz, golpeEscaparate, tumba, campana, brindis, get persiana() { return abierta(); }, get actual() { return actual; }, get id() { return ESCENARIOS[actual].id; },
    get avance() { return avanceFondo; }, set avance(v) { avanceFondo = v; } };
})();
