'use strict';
// =====================================================================
//  PODERES de cada personaje: especial (tecla H) y super (tecla J).
//  "f" es el luchador que lanza el poder.
//  esc = tamaño con el que se dibuja el objeto (píxeles gordos, como en las recreativas).
// =====================================================================

const PODERES = {
  garri: {
    // Casco volador: lanza su casco de moto dando vueltas
    especial(f) {
      J.proj.push({ tipo: 'casco', duenyo: f, x: f.x + f.mira * 24, y: f.y - 80 * f.s, vx: f.mira * 6, vy: -1.2, g: 0.05, r: 15, dmg: 8, stun: 20 });
      texto('¡CASCAZO!', f.x, f.y - 136 * f.s, '#ff9f1c', 3);
    },
    // A todo gas: llega su moto desde detrás, se sube de un salto y atropella al rival
    super(f) { f.coche = null; f.veh = { sprite: 'moto', txt: '¡BRRRUM!' }; f.cambia('moto'); texto('¡A TODO GAS!', f.x, f.y - 140, '#ff9f1c', 3); destello('#ff9f1c', 8); },
  },
  rubi: {
    // Llamada en espera: ondas de teléfono que no paran de sonar
    especial(f) {
      J.proj.push({ tipo: 'onda', duenyo: f, x: f.x + f.mira * 26, y: f.y - 90 * f.s, vx: f.mira * 3.8, vy: 0, g: 0, r: 14, r0: 30, dmg: 6, stun: 26, emp: 5, vida: 50, txt: '¡RING!', cols: ['#ffffff', '#c8f0ff', '#6ac0ff', '#2a8ad0', '#0a4a8a'] });
      texto('¡SU LLAMADA ES IMPORTANTE!', f.x, f.y - 136 * f.s, '#6ac0ff', 2);
    },
    // Invasión marciana: le encantan los videojuegos. Bajan marcianitos en formación y se lanzan en picado
    super(f) {
      const r = rivalDe(f), cx = Math.max(90, Math.min(MUNDO - 90, r.x)) - 52;
      let orden = 0;
      for (let fila = 0; fila < 3; fila++) for (let col = 0; col < 5; col++)
        J.proj.push({ tipo: 'marciano', v: fila, duenyo: f, cx, col, fila, by: 40 + fila * 22, orden: orden++, x: cx + col * 26, y: -100, vx: 0, vy: 0, g: 0, r: 10, dmg: 2, stun: 12, emp: 1, txt: '¡PIU!' });
      texto('¡INVASIÓN MARCIANA!', f.x, f.y - 140, '#3aff3a', 3); destello('#3aff3a', 6);
    },
  },
  moya: {
    // Llave inglesa que vuela dando vueltas
    especial(f) {
      J.proj.push({ tipo: 'llave', duenyo: f, x: f.x + f.mira * 22, y: f.y - 80 * f.s, vx: f.mira * 6, vy: -1, g: 0.04, r: 14, dmg: 8, stun: 20, txt: '¡CLONK!' });
      texto('¡AJUSTE RÁPIDO!', f.x, f.y - 136 * f.s, '#d4d4e2', 2);
    },
    // Ascensor averiado: le cae un ascensor entero encima
    super(f) { J.proj.push({ tipo: 'cae', sprite: 'ascensor', duenyo: f, x: rivalDe(f).x, y: -80, vx: 0, vy: 1, g: 0.3, r: 40, dmg: 26, txt: '¡PLANTA BAJA!', cols: ['#9c9cac', '#ff3a3a', '#ffffff'] }); texto('¡ASCENSOR AVERIADO!', f.x, f.y - 140, '#ff3a3a', 3); },
  },
  dani: {
    // Sushi volador: tres makis seguidos
    especial(f) {
      for (let i = 0; i < 3; i++) J.proj.push({ tipo: 'sushi', color: i % 2, duenyo: f, x: f.x + f.mira * 22, y: f.y - (70 + i * 8) * f.s, vx: f.mira * 5.5, vy: -0.5, g: 0.03, r: 10, dmg: 3, stun: 14, retraso: i * 6, txt: '¡MAKI!' });
      texto('¡ITADAKIMASU!', f.x, f.y - 136 * f.s, '#ff6a3a', 2);
    },
    // Chut a puerta: un balonazo que cruza la pantalla
    super(f) {
      J.proj.push({ tipo: 'balon', k: 3, duenyo: f, x: f.x + f.mira * 30, y: f.y - 40, vx: f.mira * 11, vy: 0, g: 0, r: 30, dmg: 24, stun: 50, emp: 10, txt: '¡GOLAZO!' });
      texto('¡CHUT A PUERTA!', f.x, f.y - 140, '#ffffff', 3); destello('#ffffff', 8); J.temblor = 10;
    },
  },
  negro: {
    // Humareda: tira dos porros que atontan
    especial(f) {
      [[5.6, -1.2], [6.2, -0.4]].forEach(([vx, vy], i) => J.proj.push({ tipo: 'porro', duenyo: f, x: f.x + f.mira * 18, y: f.y - 84 * f.s, vx: f.mira * vx, vy, g: 0.04, r: 10, dmg: 3.5, stun: 16, retraso: i * 8 }));
      texto('¡AHÍ VA UNO!', f.x, f.y - 136 * f.s, '#d8e8c8', 2);
    },
    // La grúa: baja la bola de demolición
    super(f) { J.proj.push({ tipo: 'cae', sprite: 'demolicion', duenyo: f, x: rivalDe(f).x, y: -80, vx: 0, vy: 1, g: 0.3, r: 40, dmg: 26, txt: '¡DEMOLIDO!', cols: ['#5a5a66', '#c8a010', '#ffffff'] }); texto('¡A LA GRÚA!', f.x, f.y - 140, '#c8a010', 3); },
  },
  miquel: {
    // Brochazo: tira botes de pintura
    especial(f) {
      for (let i = 0; i < 2; i++) J.proj.push({ tipo: 'pintura', color: i, duenyo: f, x: f.x + f.mira * 20, y: f.y - 80 * f.s, vx: f.mira * (4.4 + i), vy: -3, g: 0.15, r: 12, dmg: 4.5, stun: 18, retraso: i * 8, txt: '¡PLAF!' });
      texto('¡UNA MANITA!', f.x, f.y - 136 * f.s, '#ffe060', 2);
    },
    // Mano de pintura: un rodillo gigante pasa por encima del rival
    super(f) { f.coche = null; f.veh = { sprite: 'rodillo', txt: '¡PINTADO!' }; f.cambia('moto'); texto('¡MANO DE PINTURA!', f.x, f.y - 140, '#ffe060', 3); destello('#ffe060', 8); },
  },
  silver: {
    // Su Instagram: no para de dar la lata con la cuenta de la clínica
    especial(f) {
      J.proj.push({ tipo: 'insta', duenyo: f, x: f.x + f.mira * 40, y: f.y - 80 * f.s, vx: f.mira * 4.6, vy: 0, g: 0, r: 16, dmg: 7, stun: 22, txt: '¡LIKE!' });
      texto(pick(['¡SÍGUEME EN INSTA!', '¡DALE A LIKE!', '¡PIDE CITA POR INSTA!']), f.x, f.y - 136 * f.s, '#ff3a6a', 2);
    },
    // Masaje brutal: se planta detrás del rival y le da cinco golpes
    super(f) { f.cambia('masaje'); },
  },
  heman: {
    // Triatlón: lanza por turnos unas gafas de natación, una bici y una zapatilla de correr
    especial(f) {
      const k = f.triatlon = ((f.triatlon ?? -1) + 1) % 3;
      if (k === 0) J.proj.push({ tipo: 'gafasNat', duenyo: f, x: f.x + f.mira * 22, y: f.y - 80 * f.s, vx: f.mira * 6.5, vy: -0.6, g: 0.03, r: 12, dmg: 6, stun: 18, txt: '¡PLOF!' });
      if (k === 1) J.proj.push({ tipo: 'bici', duenyo: f, x: f.x + f.mira * 28, y: f.y - 70 * f.s, vx: f.mira * 4.6, vy: -2.5, g: 0.12, r: 16, dmg: 9, stun: 24, emp: 5, txt: '¡RING RING!' });
      if (k === 2) J.proj.push({ tipo: 'zapatilla', duenyo: f, x: f.x + f.mira * 22, y: f.y - 80 * f.s, vx: f.mira * 6, vy: -1.5, g: 0.06, r: 12, dmg: 7, stun: 20, txt: '¡ZAPATILLAZO!' });
      texto(['¡NATACIÓN!', '¡CICLISMO!', '¡A CORRER!'][k], f.x, f.y - 136 * f.s, ['#5ab0ff', '#ff5a4a', '#3ad8d0'][k], 2);
    },
    // Alarma de incendio: llega el camión de bomberos con la sirena
    super(f) { f.coche = null; f.veh = { sprite: 'camion', txt: '¡NINO NINO!' }; f.cambia('moto'); texto('¡ALARMA DE INCENDIO!', f.x, f.y - 140, '#ff3a3a', 3); destello('#ff3a3a', 8); },
  },
  jaume: {
    // Pantallazo azul: lanza un monitor
    especial(f) {
      J.proj.push({ tipo: 'monitor', duenyo: f, x: f.x + f.mira * 22, y: f.y - 80 * f.s, vx: f.mira * 5, vy: -2, g: 0.08, r: 15, dmg: 8, stun: 20, txt: '¡ERROR!' });
      texto('¿HAS PROBADO A REINICIAR?', f.x, f.y - 136 * f.s, '#6a8aff', 2);
    },
    // Halterofilia: levanta la barra y se la tira encima
    super(f) { J.proj.push({ ...{ tipo: 'cae', sprite: 'pesa', duenyo: f, x: rivalDe(f).x, y: -80, vx: 0, vy: 1, g: 0.3, r: 44, dmg: 26, txt: '¡150 KILOS!', cols: ['#e02020', '#2020c0', '#ffffff'] }}); texto('¡HALTEROFILIA!', f.x, f.y - 140, '#7a9a5a', 3); destello('#ffffff', 8); },
  },
  cerdo: {
    // Bacon: tres lonchas de tocino bien crujientes
    especial(f) {
      for (let i = 0; i < 3; i++) J.proj.push({ tipo: 'tocino', duenyo: f, x: f.x + f.mira * 22, y: f.y - (72 + i * 6) * f.s, vx: f.mira * (5.5 + i * 0.4), vy: -1 - i * 0.4, g: 0.05, r: 10, dmg: 3, stun: 14, retraso: i * 6, txt: '¡CRUNCH!' });
      texto('¡BACON PARA TODOS!', f.x, f.y - 136 * f.s, '#ff9090', 2);
    },
    // La piara: entra una manada de cerdos corriendo desde detrás y pasa por encima del rival
    super(f) {
      for (let i = 0; i < 8; i++) J.proj.push({ tipo: 'cerdito', duenyo: f, x: f.x - f.mira * (30 + i * 10), y: SUELO - 15 - Math.random() * 10, vx: f.mira * (6 + Math.random() * 1.5), vy: -2, g: 0.45, r: 13, dmg: 3.5, stun: 16, emp: 4, retraso: i * 9, txt: '¡OINK!' });
      texto('¡SOLTAD LA PIARA!', f.x, f.y - 140, '#ffa8b4', 3); destello('#ffa8b4', 8); J.temblor = 12;
    },
  },
  pirul: {
    // Botes de cerveza: dos latas seguidas que salpican espuma
    especial(f) {
      for (let i = 0; i < 2; i++) J.proj.push({ tipo: 'lata', duenyo: f, x: f.x + f.mira * 22, y: f.y - (78 + i * 6) * f.s, vx: f.mira * (5.6 + i * 0.6), vy: -1.6 - i * 0.5, g: 0.07, r: 11, dmg: 4.5, stun: 16, retraso: i * 8, txt: '¡PSST!' });
      texto(pick(['¡SALUD!', '¡OTRA RONDA!', '¡ESTA INVITO YO!']), f.x, f.y - 136 * f.s, '#ffe070', 2);
    },
    // La mochila: la abre y empieza a sacar de todo y tirárselo al rival
    super(f) {
      for (let i = 0; i < 12; i++) {
        const lat = i % 4 === 3;
        J.proj.push({ tipo: lat ? 'lata' : 'trasto', v: i % 6, duenyo: f, x: f.x - f.mira * 6, y: f.y - 80 * f.s, vx: f.mira * (4 + Math.random() * 3), vy: -3 - Math.random() * 3, g: 0.16, r: 11, dmg: 2.2, stun: 12, emp: 1, retraso: i * 5, txt: lat ? '¡CLINK!' : pick(['¡TOMA!', '¡ZAS!', '¡PLAF!']) });
      }
      texto('¡A VER QUÉ LLEVO AQUÍ!', f.x, f.y - 140, '#ffe070', 3); destello('#ffe070', 6);
    },
  },
  prosikito: {
    // Pez volador: lanza un pez que va coleteando
    especial(f) {
      J.proj.push({ tipo: 'pez', duenyo: f, x: f.x + f.mira * 24, y: f.y - 80 * f.s, vx: f.mira * 5.8, vy: -1.4, g: 0.05, r: 13, dmg: 7, stun: 20, txt: '¡CHOF!' });
      texto(pick(['¡PESCAÍTO FRESCO!', '¡ERA ASÍ DE GRANDE!', '¡HA PICADO!']), f.x, f.y - 136 * f.s, '#7ab0c8', 2);
    },
    // A la caza: saca la escopeta y dispara dos veces
    super(f) { f.cambia('escopeta'); texto('¡A LA CAZA!', f.x, f.y - 140, '#c8a060', 3); },
  },
  salva: {
    // Lim go home: tira carteles amarillos
    especial(f) {
      for (let i = 0; i < 2; i++) J.proj.push({ tipo: 'cartelLim', duenyo: f, x: f.x + f.mira * 30, y: f.y - (86 - i * 22) * f.s, vx: f.mira * (5 - i * 0.6), vy: 0, g: 0, r: 15, dmg: 4, stun: 16, retraso: i * 10, txt: '¡LIM GO HOME!' });
      texto('¡LIM GO HOME!', f.x, f.y - 136 * f.s, '#ffe83a', 2);
    },
    // Desaparece: cinco segundos invisible, sin que le puedan tocar
    super(f) {
      f.invisible = 300;
      bolaFuego(f.x, f.y - 50, 40, 0, ['#ffffff', '#e8e8e0', '#c8c8c0', '#a8a8a0', '#8a8a88', '#7a7a78']);
      chispasSueltas(f.x, f.y - 50, ['#ffffff', '#c8c8c0', '#ffe83a'], 60, 5, 2);
      texto('¡PUF! ¿DÓNDE ESTÁ?', f.x, f.y - 140, '#ffe83a', 3);
    },
  },
  concu: {
    // Su número de teléfono: un papelito que va directo
    especial(f) {
      J.proj.push({ tipo: 'numeroTel', duenyo: f, x: f.x + f.mira * 34, y: f.y - 84 * f.s, vx: f.mira * 4.6, vy: 0, g: 0, r: 15, dmg: 7, stun: 22, txt: '¡LLÁMAME!' });
      texto(pick(['¡TE DEJO MI NÚMERO!', '¡LLÁMAME, ¿VALE?!', '¡ESCRÍBEME!']), f.x, f.y - 136 * f.s, '#ff7ab0', 2);
    },
    // Perreo: suena un reguetón, él baila y el rival baila a la fuerza recibiendo en cada compás
    super(f) {
      f.cambia('baila'); f.bailaT = 190;
      J.disco = { f, t: 0, regueton: true };
      texto('¡DALE, QUE SUENA REGUETÓN!', f.x, f.y - 140, '#ff7ab0', 3); destello('#ff3a8a', 8);
    },
  },
  poti: {
    // Pedrada: dos piedras con mucha puntería
    especial(f) {
      for (let i = 0; i < 2; i++) J.proj.push({ tipo: 'piedra', v: i, duenyo: f, x: f.x + f.mira * 20, y: f.y - 82 * f.s, vx: f.mira * (6.4 - i * 0.8), vy: -2.2 - i * 0.6, g: 0.1, r: 9, dmg: 4.5, stun: 16, retraso: i * 7, txt: '¡TOC!' });
      texto('¡AHÍ VA PIEDRA!', f.x, f.y - 136 * f.s, '#b8b2a4', 2);
    },
    // A la farola: se sube a una farola, tira piedras desde arriba y se deja caer encima del rival
    super(f) { f.cambia('farola'); },
  },
  manza: {
    // Bla, bla, bla: no para de hablar y los bocadillos atontan
    especial(f) {
      for (let i = 0; i < 3; i++) J.proj.push({ tipo: 'blabla', v: i, duenyo: f, x: f.x + f.mira * 36, y: f.y - (96 - i * 14) * f.s, vx: f.mira * (3.4 + i * 0.4), vy: 0, g: 0, r: 14, dmg: 2.5, stun: 14, retraso: i * 12, marea: i === 2 ? 50 : 0 });
      texto(pick(['¡DÉJAME QUE TE CUENTE!', '¡Y OTRA COSA TE DIGO!', '¡ESCÚCHAME UN MOMENTO!']), f.x, f.y - 136 * f.s, '#ffffff', 2);
    },
    // Coche patrulla: llama a los compañeros y llega el coche con la sirena
    super(f) { f.coche = null; f.veh = { sprite: 'patrulla', txt: '¡QUEDA DETENIDO!' }; f.cambia('moto'); texto('¡CENTRAL, MANDAD UNA PATRULLA!', f.x, f.y - 140, '#3a8aff', 3); destello('#3a8aff', 8); },
  },
  edgar: {
    // Menú completo: hamburguesa, nuggets, bola de queso y alitas, por turnos
    especial(f) {
      const k = f.menu = ((f.menu ?? -1) + 1) % 4;
      const n = k === 1 ? 3 : 1;
      for (let i = 0; i < n; i++) J.proj.push({ tipo: 'comida', v: k, duenyo: f, x: f.x + f.mira * 22, y: f.y - (80 + i * 6) * f.s, vx: f.mira * (5.6 + i * 0.4), vy: -1.2 - i * 0.4, g: 0.06, r: 11, dmg: n > 1 ? 2.6 : 7, stun: 18, retraso: i * 6, txt: ['¡ÑAM!', '¡NUGGET!', '¡QUESO!', '¡ALITAS!'][k] });
      texto(['¡UNA HAMBURGUESA!', '¡NUGGETS!', '¡BOLAS DE QUESO!', '¡ALITAS!'][k], f.x, f.y - 136 * f.s, '#ffb030', 2);
    },
    // Pollo gigante: se disfraza de pollo y va a picotazos
    super(f) { f.cambia('pollo'); },
  },
  timpi: {
    // Se vende piso: te lanza el cartel y la oferta
    especial(f) {
      J.proj.push({ tipo: 'seVende', duenyo: f, x: f.x + f.mira * 30, y: f.y - 82 * f.s, vx: f.mira * 4.8, vy: -0.4, g: 0.01, r: 15, dmg: 7, stun: 22, txt: '¡VENDIDO!' });
      texto(pick(['¡ESTE PISO ES UNA OPORTUNIDAD!', '¡FIRMA AQUÍ!', '¡CON VISTAS AL LOCALITO!']), f.x, f.y - 136 * f.s, '#ff6a5a', 2);
    },
    // El niño rumano: se transforma y va dando tumbos y repartiendo golpes de borracho
    super(f) { f.cambia('borracho'); },
  },
};
