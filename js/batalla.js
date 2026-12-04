'use strict';
// =====================================================================
//  MODO BATALLA: los pequeños contra los mayores.
//  Pelea un pequeño contra un mayor, a un solo asalto.
//   · Los pequeños se turnan: en cada combate sale el siguiente, y el que acaba de
//     pelear se va al final de la fila (gane o pierda), con la vida entera para la próxima.
//   · Si gana el pequeño, el mayor queda eliminado y sale el siguiente mayor.
//   · Si gana el mayor, sigue con la vida que le quede (y recupera un poco).
//   · La batalla acaba cuando no quedan mayores.
//  En 1 jugador se elige equipo y el ordenador lleva al otro.
//  En 2 jugadores, el jugador 1 lleva a los pequeños y el 2 a los mayores.
// =====================================================================

const RECUPERA = 25;   // vida que recupera el ganador antes del siguiente combate

const Batalla = {
  inicia(modo) {
    const baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    J.tipo = 'batalla'; J.modo = modo;
    J.bat = {
      peq: baraja(PERSONAJES.filter(p => p.pequeno).map(p => p.id)),
      may: baraja(PERSONAJES.filter(p => !p.pequeno).map(p => p.id)),
      elim: [], vida: {}, combate: 0, ladoPeq: 0, equipoSel: 0, ultimo: null,
    };
    vaA(modo === 1 ? 'equipo' : 'escenario');
  },

  // Pone frente a frente al primero de cada fila y empieza el combate
  siguiente() {
    const b = J.bat, idx = id => PERSONAJES.findIndex(p => p.id === id);
    b.combate++;
    J.sel[b.ladoPeq].i = idx(b.peq[0]);
    J.sel[1 - b.ladoPeq].i = idx(b.may[0]);
    vaA('vs'); SONIDO.voz();
  },

  // ganador: 0 o 1 (lado), -1 = empate (cuenta como victoria del mayor)
  resultado(ganador) {
    const b = J.bat, peq = b.peq[0], may = b.may[0];
    const ganaPeq = ganador === b.ladoPeq;
    const vidaGanador = Math.max(1, J.luch[ganaPeq ? b.ladoPeq : 1 - b.ladoPeq].vida);
    b.peq.push(b.peq.shift());            // el pequeño que ha peleado pasa al final de la fila, gane o pierda
    delete b.vida[peq];
    if (ganaPeq) {
      b.elim.push(b.may.shift());
      b.ultimo = { gana: peq, pierde: may, txt: `¡GANA ${nombreDe(peq)}! ¡FUERA, ${nombreDe(may)}!` };
    } else {
      b.vida[may] = Math.min(100, vidaGanador + RECUPERA);
      b.ultimo = { gana: may, pierde: peq, txt: `GANA ${nombreDe(may)} · ${nombreDe(peq)} VUELVE A LA FILA` };
    }
    if (!b.may.length) { vaA('finBatalla'); Musica.toca('victoria'); }
    else vaA('batalla');
  },

  // Vida con la que empieza cada uno (los ganadores arrastran la suya)
  vidaInicial(id) { return J.bat.vida[id] ?? 100; },
};

function nombreDe(id) { return PERSONAJES.find(p => p.id === id).nombre; }

// --- Pasos de las pantallas propias de la batalla ----------------------
function pasoEquipo() {
  const m = mezcla(leeMando(MANDOS[0]), leeMando(MANDOS[1])), b = J.bat;
  if (m.izqP || m.derP) { b.equipoSel = 1 - b.equipoSel; SONIDO.menu(); }
  if (J.faseT > 8 && (m.punP || pulsadas.has('Enter') || pulsadas.has('Space'))) {
    b.ladoPeq = b.equipoSel === 0 ? 0 : 1;   // el jugador siempre es el lado 0
    vaA('escenario'); SONIDO.ok();
  } else if (m.patP || pulsadas.has('Escape') || pulsadas.has('Backspace')) vaA('titulo');
}
function pasoBatalla() {
  if ((J.faseT > 20 && confirmar()) || (J.auto && J.faseT > 40)) { Batalla.siguiente(); return; }
  if (pulsadas.has('Escape')) vaA('titulo');
}
function pasoFinBatalla() {
  if (J.faseT > 60 && confirmar()) { vaA('titulo'); SONIDO.ok(); }
}

// --- Dibujo -------------------------------------------------------------
function dibujaEquipo(g) {
  fondoRayas(g, '#141432', '#1c1c44');
  escribe(g, 'MODO BATALLA', ANCHO / 2, 10, { esc: 3, col: DEGRADADO.fuego, alinea: 'centro', sombra: true });
  escribe(g, '¿CON QUÉ EQUIPO JUEGAS?', ANCHO / 2, 46, { esc: 1, col: '#ffffff', alinea: 'centro' });
  const b = J.bat;
  [['PEQUEÑOS', PERSONAJES.filter(p => p.pequeno), '#4cc9f0'], ['MAYORES', PERSONAJES.filter(p => !p.pequeno), '#f72585']].forEach(([nom, lista, col], k) => {
    const x0 = k === 0 ? 20 : 250, w = 210, y0 = 66, sel = b.equipoSel === k;
    rect(g, x0 - 3, y0 - 3, w + 6, 150 + 6, sel && J.frames % 16 < 12 ? col : '#2a2a4a');
    rect(g, x0, y0, w, 150, '#101028');
    escribe(g, nom, x0 + w / 2, y0 + 8, { esc: 2, col: sel ? DEGRADADO.oro : '#7a7a9a', alinea: 'centro', sombra: sel });
    lista.forEach((p, i) => {
      const c = caraCanvas(p.id, 'juego'), x = x0 + 8 + (i % 4) * 50, y = y0 + 34 + Math.floor(i / 4) * 54;
      g.drawImage(c, x + Math.floor((44 - c.width) / 2), y + 44 - c.height);
      escribe(g, p.nombre.length > 8 ? p.nombre.slice(0, 7) + '.' : p.nombre, x + 22, y + 46, { col: '#c8c8e8', alinea: 'centro' });
    });
  });
  escribe(g, 'LOS PEQUEÑOS SE TURNAN EN CADA COMBATE · LOS MAYORES QUE PIERDEN, FUERA', ANCHO / 2, 232, { col: '#ffe066', alinea: 'centro' });
  escribe(g, '← → ELEGIR · F O ENTER ACEPTAR · G VOLVER', ANCHO / 2, 252, { col: '#a0a0c8', alinea: 'centro' });
}

// Las dos filas: pequeños a un lado (el primero es el que sale) y mayores al otro (los eliminados tachados)
function dibujaBatalla(g) {
  fondoRayas(g, '#141432', '#1c1c44');
  const b = J.bat;
  escribe(g, `BATALLA · COMBATE ${b.combate + 1}`, ANCHO / 2, 8, { esc: 2, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  if (b.ultimo) escribe(g, b.ultimo.txt, ANCHO / 2, 30, { col: PERSONAJES.find(p => p.id === b.ultimo.gana).pequeno ? '#4cc9f0' : '#f72585', alinea: 'centro' });
  const fila = (ids, x0, titulo, col, tachados = []) => {
    escribe(g, titulo, x0 + 40, 46, { esc: 2, col, alinea: 'centro', sombra: true });
    [...ids, ...tachados].forEach((id, i) => {
      const y = 66 + i * 22, fuera = i >= ids.length, c = caraCanvas(id, 'juego');
      rect(g, x0 - 2, y - 1, 84, 21, i === 0 && !fuera ? col : '#20203a');
      g.save(); g.beginPath(); g.rect(x0 - 1, y, 82, 19); g.clip(); g.globalAlpha = fuera ? 0.35 : 1;
      g.drawImage(c, x0 + 2, y - 6, Math.round(c.width * 0.62), Math.round(c.height * 0.62)); g.restore();
      const nom = nombreDe(id); escribe(g, anchoTexto(nom) > 50 ? nom.split(' ').pop() : nom, x0 + 30, y + 6, { col: fuera ? '#5a5a7a' : '#ffffff' });
      if (fuera) { g.strokeStyle = '#ff3a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y + 2); g.lineTo(x0 + 80, y + 17); g.moveTo(x0 + 80, y + 2); g.lineTo(x0, y + 17); g.stroke(); }
    });
  };
  fila(b.peq, 14, 'PEQUEÑOS', '#4cc9f0');
  fila(b.may, ANCHO - 96, 'MAYORES', '#f72585', b.elim);
  // el próximo combate, en grande en el centro
  const rp = retrato(PERSONAJES.find(p => p.id === b.peq[0]), 'retrato'), rm = retrato(PERSONAJES.find(p => p.id === b.may[0]), 'retrato');
  const bote = Math.round(Math.sin(J.frames * 0.08) * 2);
  g.drawImage(rp, 112, 70 + bote);
  g.save(); g.translate(ANCHO - 112, 0); g.scale(-1, 1); g.drawImage(rm, 0, 70 - bote); g.restore();
  escribe(g, 'VS', ANCHO / 2, 110, { esc: 4, col: DEGRADADO.fuego, alinea: 'centro', sombra: true });
  escribe(g, nombreDe(b.peq[0]), 150, 192, { esc: 1, col: '#4cc9f0', alinea: 'centro' });
  escribe(g, nombreDe(b.may[0]), ANCHO - 150, 192, { esc: 1, col: '#f72585', alinea: 'centro' });
  const vp = Batalla.vidaInicial(b.peq[0]), vm = Batalla.vidaInicial(b.may[0]);
  if (vp < 100) escribe(g, `VIDA ${Math.round(vp)}`, 150, 204, { col: '#ffe066', alinea: 'centro' });
  if (vm < 100) escribe(g, `VIDA ${Math.round(vm)}`, ANCHO - 150, 204, { col: '#ffe066', alinea: 'centro' });
  escribe(g, `MAYORES ELIMINADOS: ${b.elim.length} DE ${b.elim.length + b.may.length}`, ANCHO / 2, 226, { col: '#ffffff', alinea: 'centro' });
  if (J.frames % 60 < 40) escribe(g, 'PULSA ENTER PARA LUCHAR', ANCHO / 2, 250, { col: '#9be564', alinea: 'centro' });
}

function dibujaFinBatalla(g) {
  fondoRayas(g, '#14321a', '#1c441e');
  const b = J.bat;
  escribe(g, '¡LOS PEQUEÑOS', ANCHO / 2, 16, { esc: 4, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
  escribe(g, 'GANAN LA BATALLA!', ANCHO / 2, 50, { esc: 3, col: DEGRADADO.fuego, alinea: 'centro', sombra: true });
  const peq = PERSONAJES.filter(p => p.pequeno);
  peq.forEach((p, i) => {
    const c = caraCanvas(p.id, 'ficha'), x = Math.round(ANCHO / 2 + (i - (peq.length - 1) / 2) * 54 - c.width / 2);
    const y = 140 - c.height - Math.abs(Math.round(Math.sin(J.frames * 0.12 + i) * 10));
    g.drawImage(c, x, y);
  });
  escribe(g, `EN ${b.combate} COMBATES`, ANCHO / 2, 168, { esc: 2, col: '#ffffff', alinea: 'centro', sombra: true });
  escribe(g, 'LOS MAYORES, A FREGAR LOS PLATOS', ANCHO / 2, 196, { col: '#ffe066', alinea: 'centro' });
  if (J.faseT > 60 && J.frames % 60 < 40) escribe(g, 'PULSA ENTER', ANCHO / 2, 240, { col: '#9be564', alinea: 'centro' });
}
