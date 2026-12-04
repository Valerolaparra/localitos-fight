'use strict';
// =====================================================================
//  SONIDO: efectos y música chiptune sintetizados (sin archivos).
//  La música se activa o se quita con la tecla M.
// =====================================================================

let AC = null, ruido = null, salidaFx = null, salidaMusica = null;

function iniciaAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    salidaFx = AC.createGain(); salidaFx.gain.value = 0.9; salidaFx.connect(AC.destination);
    salidaMusica = AC.createGain(); salidaMusica.gain.value = 0.32; salidaMusica.connect(AC.destination);
    Musica.siguiente = AC.currentTime + 0.05;
  } catch (e) { AC = null; }
}

function tono(f0, f1, dur, tipo = 'square', vol = 0.15, t = null, destino = null) {
  if (!AC) return;
  t = t ?? AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(destino || salidaFx); o.start(t); o.stop(t + dur + 0.02);
}
function chasquido(dur, vol = 0.3, filtro = 1200, t = null, destino = null, tipo = 'lowpass') {
  if (!AC) return;
  t = t ?? AC.currentTime;
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  s.buffer = ruido; f.type = tipo; f.frequency.value = filtro;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(destino || salidaFx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

const SONIDO = {
  golpe: () => { chasquido(0.1, 0.4, 1000); tono(180, 70, 0.1, 'square', 0.14); },
  fuerte: () => { chasquido(0.22, 0.55, 800); tono(140, 40, 0.22, 'square', 0.18); },
  bloqueo: () => { tono(1200, 700, 0.05, 'square', 0.08); chasquido(0.04, 0.2, 4000, null, null, 'highpass'); },
  aire: () => { chasquido(0.07, 0.12, 2500, null, null, 'bandpass'); },
  salto: () => { tono(220, 440, 0.08, 'square', 0.05); },
  especial: () => { tono(330, 990, 0.16, 'square', 0.1); tono(495, 1485, 0.16, 'triangle', 0.08); },
  super: () => { for (let i = 0; i < 6; i++) tono(300 + i * 150, 600 + i * 300, 0.09, 'square', 0.08, AC && AC.currentTime + i * 0.06); },
  boom: () => { chasquido(0.9, 0.7, 600); tono(110, 25, 0.8, 'square', 0.2); },
  ko: () => { tono(700, 50, 1.0, 'square', 0.15); chasquido(0.5, 0.4, 500); },
  menu: () => { tono(880, 880, 0.05, 'square', 0.07); },
  ok: () => { tono(523, 523, 0.07, 'square', 0.09); tono(784, 784, 0.12, 'square', 0.09, AC && AC.currentTime + 0.07); },
  campana: () => { for (const [f, v, d] of [[523, 0.16, 2.2], [1046, 0.07, 1.4], [1318, 0.05, 1.0], [262, 0.06, 2.4]]) tono(f, f * 0.995, d, 'sine', v); },
  voz: () => { tono(160, 120, 0.25, 'sawtooth', 0.08); },
};

// ---------------------------------------------------------------------
//  Música: cada símbolo es una corchea. "." silencio, "-" alarga la nota anterior.
// ---------------------------------------------------------------------
const TEMAS = {
  pelea: {
    bpm: 152,
    lead: 'A4 - C5 E5 - D5 C5 B4  B4 - D5 G5 - F5 E5 D5  C5 - A4 C5 F5 E5 D5 C5  B4 - G#4 - E4 - . .  ' +
          'E5 - - D5 C5 - B4 C5  D5 - - C5 B4 - A4 B4  C5 - A4 - F4 A4 C5 F5  E5 - - B4 G#4 - E4 -',
    bajo: 'A2 A2 A3 A2 . A2 A3 A2  G2 G2 G3 G2 . G2 G3 G2  F2 F2 F3 F2 . F2 F3 F2  E2 E2 E3 E2 G#2 E2 B2 E3  ' +
          'A2 A2 A3 A2 . A2 A3 A2  G2 G2 G3 G2 . G2 G3 G2  F2 F2 F3 F2 . F2 F3 F2  E2 E2 E3 E2 G#2 E2 B2 E3',
    bateria: 'k h s h k h s h',
  },
  titulo: {
    bpm: 112,
    lead: 'A4 C5 E5 A5 E5 C5 A4 C5  G4 B4 D5 G5 D5 B4 G4 B4  F4 A4 C5 F5 C5 A4 F4 A4  E4 G#4 B4 E5 B4 G#4 E4 G#4  ' +
          'E5 - D5 - C5 - B4 -  D5 - C5 - B4 - A4 -  C5 - B4 - A4 - F4 -  G#4 - - - E4 - - -',
    bajo: 'A2 - - - A2 - - -  G2 - - - G2 - - -  F2 - - - F2 - - -  E2 - - - E2 - - -  ' +
          'A2 - - - A2 - - -  G2 - - - G2 - - -  F2 - - - F2 - - -  E2 - - - E2 - G#2 -',
    bateria: 'k . h . s . h .',
  },
  victoria: {
    bpm: 140, unaVez: true,
    lead: 'E5 E5 E5 - C5 - D5 - E5 - D5 E5 - - - - A5 - - - - - - - . . . .',
    bajo: 'A2 - - - F2 - G2 - A2 - G2 A2 - - - - A2 - - - - - - - . . . .',
    bateria: 'k . . . k . . .',
  },
};

function frecuencia(n) {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  if (!m) return 0;
  const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (base + (m[3] - 4) * 12) / 12);
}
function trocea(s) { return s.trim().split(/\s+/); }
for (const t of Object.values(TEMAS)) {
  t.leadN = trocea(t.lead); t.bajoN = trocea(t.bajo); t.batN = trocea(t.bateria);
  t.largo = t.leadN.length;
}

const Musica = {
  actual: null, paso: 0, siguiente: 0, activa: true,
  toca(nombre) {
    if (this.actual === nombre) return;
    this.actual = nombre; this.paso = 0;
    if (AC) this.siguiente = AC.currentTime + 0.05;
  },
  para() { this.actual = null; },
  alterna() { this.activa = !this.activa; },
  tick() {
    if (!AC || !this.actual || !this.activa) return;
    const tema = TEMAS[this.actual], dur = 60 / tema.bpm / 2;
    if (this.siguiente < AC.currentTime - 0.3) this.siguiente = AC.currentTime + 0.05;
    while (this.siguiente < AC.currentTime + 0.25) {
      this.notas(tema, this.paso, this.siguiente, dur);
      this.paso++;
      if (this.paso >= tema.largo) { if (tema.unaVez) { this.actual = null; return; } this.paso = 0; }
      this.siguiente += dur;
    }
  },
  notas(tema, i, t, dur) {
    const largo = (lista) => { let n = 1; while (lista[(i + n) % lista.length] === '-' && n < 16) n++; return n; };
    const l = tema.leadN[i];
    if (l && l !== '.' && l !== '-') {
      const f = frecuencia(l), d = dur * largo(tema.leadN) * 0.92;
      tono(f, f, d, 'square', 0.09, t, salidaMusica);
      tono(f * 1.005, f * 1.005, d, 'square', 0.03, t + 0.01, salidaMusica);
    }
    const b = tema.bajoN[i % tema.bajoN.length];
    if (b && b !== '.' && b !== '-') {
      const f = frecuencia(b);
      tono(f, f, dur * largo(tema.bajoN) * 0.9, 'triangle', 0.22, t, salidaMusica);
    }
    const k = tema.batN[i % tema.batN.length];
    if (k === 'k') tono(150, 40, 0.12, 'sine', 0.35, t, salidaMusica);
    if (k === 's') chasquido(0.1, 0.18, 1800, t, salidaMusica);
    if (k === 'h') chasquido(0.03, 0.08, 7000, t, salidaMusica, 'highpass');
  },
};
setInterval(() => Musica.tick(), 50);
