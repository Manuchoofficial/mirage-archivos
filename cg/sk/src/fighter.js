// Luchadores: poses, movimientos, estados y dibujo en tinta.
(function () {
  var G = D.GROUND, lerp = D.lerp, clamp = D.clamp;

  // ---------- poses (pies en 0,0, mirando a la derecha) ----------
  function P(o) { return o; }
  var POSES = D.POSES = {
    guard: P({ hip: [0, -66], kB: [-20, -36], fB: [-32, 0], kF: [20, -38], fF: [34, 0], neck: [4, -110], head: [8, -123],
      eF: [22, -90], hF: [30, -80], eB: [6, -92], hB: [24, -82], sw: -0.55 }),
    block: P({ hip: [-2, -62], kB: [-22, -34], fB: [-34, 0], kF: [18, -36], fF: [30, 0], neck: [0, -106], head: [3, -119],
      eF: [16, -88], hF: [26, -98], eB: [8, -90], hB: [22, -92], sw: -1.35 }),
    parry: P({ hip: [2, -64], kB: [-22, -34], fB: [-34, 0], kF: [22, -38], fF: [36, 0], neck: [8, -108], head: [12, -121],
      eF: [26, -98], hF: [36, -110], eB: [14, -98], hB: [30, -106], sw: -0.7 }),
    windL1: P({ hip: [-2, -66], kB: [-22, -36], fB: [-34, 0], kF: [18, -38], fF: [32, 0], neck: [-2, -110], head: [0, -123],
      eF: [-4, -100], hF: [-10, -112], eB: [-14, -96], hB: [-6, -108], sw: -2.4 }),
    strikeL1: P({ hip: [6, -64], kB: [-24, -34], fB: [-38, 0], kF: [30, -38], fF: [46, 0], neck: [16, -106], head: [22, -118],
      eF: [42, -94], hF: [60, -90], eB: [24, -92], hB: [52, -90], sw: 0.15 }),
    windL2: P({ hip: [2, -64], kB: [-24, -34], fB: [-38, 0], kF: [26, -38], fF: [42, 0], neck: [8, -108], head: [12, -120],
      eF: [10, -74], hF: [-6, -64], eB: [0, -76], hB: [-2, -66], sw: 2.6 }),
    strikeL2: P({ hip: [8, -66], kB: [-22, -36], fB: [-36, 0], kF: [30, -40], fF: [46, 0], neck: [12, -110], head: [16, -123],
      eF: [34, -104], hF: [44, -120], eB: [22, -102], hB: [38, -116], sw: -1.2 }),
    windL3: P({ hip: [-4, -64], kB: [-26, -34], fB: [-40, 0], kF: [18, -38], fF: [30, 0], neck: [-6, -108], head: [-4, -121],
      eF: [6, -88], hF: [-4, -84], eB: [0, -90], hB: [-10, -82], sw: 0 }),
    strikeL3: P({ hip: [8, -58], kB: [-30, -26], fB: [-50, 0], kF: [34, -34], fF: [56, 0], neck: [24, -102], head: [30, -113],
      eF: [44, -96], hF: [62, -92], eB: [36, -96], hB: [54, -92], sw: 0.05 }),
    windH: P({ hip: [-2, -68], kB: [-26, -36], fB: [-40, 0], kF: [22, -40], fF: [38, 0], neck: [-2, -112], head: [0, -125],
      eF: [16, -134], hF: [4, -150], eB: [-8, -132], hB: [0, -146], sw: -2.3 }),
    strikeH: P({ hip: [4, -54], kB: [-30, -28], fB: [-48, 0], kF: [30, -32], fF: [44, 0], neck: [22, -96], head: [28, -108],
      eF: [44, -84], hF: [58, -70], eB: [30, -82], hB: [50, -72], sw: 0.9 }),
    windSweep: P({ hip: [-4, -50], kB: [-30, -24], fB: [-48, 0], kF: [24, -30], fF: [36, 0], neck: [-6, -92], head: [-4, -104],
      eF: [-6, -64], hF: [-20, -50], eB: [-12, -66], hB: [-18, -54], sw: 2.85 }),
    strikeSweep: P({ hip: [8, -46], kB: [-32, -20], fB: [-52, 0], kF: [34, -28], fF: [52, 0], neck: [26, -86], head: [32, -97],
      eF: [44, -54], hF: [62, -38], eB: [32, -58], hB: [54, -42], sw: 0.08 }),
    windS: P({ hip: [-6, -52], kB: [-30, -24], fB: [-46, 0], kF: [22, -30], fF: [34, 0], neck: [-2, -94], head: [2, -106],
      eF: [4, -72], hF: [-10, -64], eB: [-4, -74], hB: [-6, -66], sw: 3.0 }),
    dash: P({ hip: [0, -54], kB: [-36, -26], fB: [-58, -4], kF: [28, -38], fF: [46, 0], neck: [22, -98], head: [30, -108],
      eF: [44, -96], hF: [66, -98], eB: [0, -84], hB: [-20, -74], sw: -0.05 }),
    hit: P({ hip: [-6, -64], kB: [-24, -34], fB: [-36, 0], kF: [16, -38], fF: [28, 0], neck: [-14, -104], head: [-20, -116],
      eF: [8, -82], hF: [16, -74], eB: [0, -84], hB: [10, -76], sw: 0.6 }),
    stagger: P({ hip: [-8, -66], kB: [-26, -36], fB: [-40, 0], kF: [14, -38], fF: [26, 0], neck: [-18, -108], head: [-24, -120],
      eF: [-6, -122], hF: [-14, -138], eB: [-20, -116], hB: [-18, -134], sw: -2.0 }),
    broken: P({ hip: [-6, -50], kB: [-22, -4], fB: [-48, -2], kF: [22, -30], fF: [28, 0], neck: [12, -94], head: [20, -105],
      eF: [20, -68], hF: [24, -44], eB: [2, -70], hB: [8, -46], sw: 1.35 }),
    jump: P({ hip: [0, -70], kB: [-16, -52], fB: [-28, -30], kF: [18, -56], fF: [12, -32], neck: [4, -114], head: [8, -127],
      eF: [22, -94], hF: [30, -86], eB: [6, -96], hB: [24, -88], sw: -0.8 }),
    tuck: P({ hip: [0, -44], kB: [10, -40], fB: [-6, -26], kF: [18, -44], fF: [4, -24], neck: [12, -70], head: [20, -64],
      eF: [20, -58], hF: [24, -48], eB: [14, -60], hB: [20, -50], sw: 2.6 }),
    victory: P({ hip: [0, -68], kB: [-12, -36], fB: [-18, 0], kF: [12, -36], fF: [18, 0], neck: [2, -114], head: [4, -127],
      eF: [14, -90], hF: [18, -70], eB: [-6, -92], hB: [-8, -72], sw: 1.9 }),
    walkIn: P({ hip: [0, -68], kB: [-14, -36], fB: [-20, 0], kF: [14, -36], fF: [20, 0], neck: [4, -113], head: [7, -126],
      eF: [16, -90], hF: [22, -72], eB: [-4, -92], hB: [-6, -74], sw: 1.5 })
  };

  // mezcla dos posturas; si se da «o», se reutiliza (menos basura por cuadro en equipos lentos)
  function mixPose(a, b, t, o) {
    o = o || {};
    for (var k in b) {
      if (Array.isArray(b[k])) { var x0 = lerp(a[k][0], b[k][0], t), y0 = lerp(a[k][1], b[k][1], t); if (Array.isArray(o[k])) { o[k][0] = x0; o[k][1] = y0; } else o[k] = [x0, y0]; }
      else o[k] = lerp(a[k], b[k], t);
    }
    return o;
  }
  function clonePose(a) { return mixPose(a, a, 0); }
  D.mixPose = mixPose;

  // ---------- personajes y movimientos ----------
  var NIMA_MOVES = {
    light1: { wind: 'windL1', strike: 'strikeL1', s: 0.075, a: 0.06, r: 0.15, dmg: 6, g: 7, range: 86, lunge: 210, knock: 35, stun: 0.26, next: 'light2' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.07, a: 0.06, r: 0.16, dmg: 6, g: 7, range: 86, lunge: 210, knock: 35, stun: 0.26, next: 'light3' },
    light3: { wind: 'windL3', strike: 'strikeL3', s: 0.11, a: 0.07, r: 0.24, dmg: 10, g: 16, range: 96, lunge: 340, knock: 280, stun: 0.36 },
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.27, a: 0.08, r: 0.34, dmg: 19, g: 30, range: 102, lunge: 290, knock: 340, stun: 0.44, heavy: true },
    special: { wind: 'windS', strike: 'dash', s: 0.14, a: 0.15, r: 0.28, dmg: 20, g: 45, range: 50, dash: 300, knock: 220, stun: 0.45, unblockable: true, cost: 100, special: true },
    air: { wind: 'windL1', strike: 'strikeH', s: 0.06, a: 0.08, r: 0.14, dmg: 8, g: 12, range: 90, knock: 120, stun: 0.26, air: true }
  };
  var GORRAN_MOVES = {
    light1: { wind: 'windL1', strike: 'strikeL1', s: 0.34, a: 0.08, r: 0.26, dmg: 12, g: 14, range: 106, lunge: 220, knock: 130, stun: 0.3, next: 'light2', glint: 's' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.26, a: 0.08, r: 0.34, dmg: 13, g: 16, range: 106, lunge: 230, knock: 220, stun: 0.34 },
    light3: null,
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.56, a: 0.09, r: 0.4, dmg: 22, g: 38, range: 122, lunge: 260, knock: 360, stun: 0.5, heavy: true, armor: true, glint: 'w' },
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.52, a: 0.1, r: 0.34, dmg: 17, g: 0, range: 132, lunge: 160, knock: 170, stun: 0.4, low: true, unblockable: true, glint: 'r' },
    thrust: { wind: 'windL3', strike: 'strikeL3', s: 0.5, a: 0.11, r: 0.36, dmg: 18, g: 0, range: 70, dash: 260, knock: 260, stun: 0.45, unblockable: true, glint: 'r' },
    special: null,
    air: { wind: 'windL1', strike: 'strikeH', s: 0.08, a: 0.09, r: 0.18, dmg: 10, g: 14, range: 100, knock: 140, stun: 0.28, air: true }
  };
  GORRAN_MOVES.special = Object.assign({}, GORRAN_MOVES.thrust, { cost: 100, special: true });

  // Sayo, la garza: rápida, encadena, salta y se lanza en picada
  var SEFA_MOVES = {
    light1: { wind: 'windL1', strike: 'strikeL1', s: 0.27, a: 0.07, r: 0.2, dmg: 8, g: 11, range: 96, lunge: 260, knock: 60, stun: 0.26, next: 'light2', glint: 's' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.2, a: 0.07, r: 0.22, dmg: 8, g: 11, range: 96, lunge: 260, knock: 60, stun: 0.26, next: 'light3' },
    light3: { wind: 'windL3', strike: 'strikeL3', s: 0.22, a: 0.07, r: 0.32, dmg: 11, g: 15, range: 104, lunge: 380, knock: 260, stun: 0.36 },
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.46, a: 0.08, r: 0.36, dmg: 16, g: 28, range: 104, lunge: 300, knock: 320, stun: 0.45, heavy: true, glint: 'w' },
    thrust: { wind: 'windS', strike: 'dash', s: 0.42, a: 0.15, r: 0.36, dmg: 15, g: 0, range: 50, dash: 330, knock: 220, stun: 0.45, unblockable: true, glint: 'r' },
    air: { wind: 'windL1', strike: 'strikeH', s: 0.1, a: 0.09, r: 0.18, dmg: 9, g: 12, range: 96, knock: 120, stun: 0.28, air: true }
  };
  SEFA_MOVES.special = Object.assign({}, SEFA_MOVES.thrust, { cost: 100, special: true });

  // Rin, la lanza: mucho alcance, giros bajos y estocadas largas
  var ILSA_MOVES = {
    light1: { wind: 'windL3', strike: 'strikeL3', s: 0.32, a: 0.08, r: 0.28, dmg: 10, g: 13, range: 150, lunge: 150, knock: 140, stun: 0.3, next: 'light2', glint: 's' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.26, a: 0.08, r: 0.34, dmg: 11, g: 15, range: 150, lunge: 160, knock: 220, stun: 0.34 },
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.55, a: 0.09, r: 0.42, dmg: 20, g: 36, range: 160, lunge: 200, knock: 360, stun: 0.5, heavy: true, armor: true, glint: 'w' },
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.5, a: 0.11, r: 0.36, dmg: 15, g: 0, range: 170, lunge: 120, knock: 180, stun: 0.42, low: true, unblockable: true, glint: 'r' },
    thrust: { wind: 'windL3', strike: 'strikeL3', s: 0.48, a: 0.12, r: 0.4, dmg: 16, g: 0, range: 60, dash: 240, knock: 280, stun: 0.45, unblockable: true, glint: 'r' },
    air: { wind: 'windL1', strike: 'strikeH', s: 0.1, a: 0.1, r: 0.22, dmg: 10, g: 14, range: 140, knock: 140, stun: 0.28, air: true }
  };
  ILSA_MOVES.special = Object.assign({}, ILSA_MOVES.thrust, { cost: 100, special: true });

  // Maestra Kaede: tus mismas técnicas, más pulidas
  var ILUN_MOVES = {
    light1: Object.assign({}, NIMA_MOVES.light1, { s: 0.28, dmg: 9, glint: 's' }),
    light2: Object.assign({}, NIMA_MOVES.light2, { s: 0.24, dmg: 9 }),
    light3: Object.assign({}, NIMA_MOVES.light3, { s: 0.22, dmg: 12 }),
    heavy: Object.assign({}, NIMA_MOVES.heavy, { s: 0.44, dmg: 20, glint: 'w', armor: true }),
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.46, a: 0.1, r: 0.34, dmg: 15, g: 0, range: 120, lunge: 200, knock: 170, stun: 0.4, low: true, unblockable: true, glint: 'r' },
    thrust: Object.assign({}, NIMA_MOVES.special, { s: 0.38, cost: 0, special: false, glint: 'r', dmg: 17 }),
    air: NIMA_MOVES.air
  };
  ILUN_MOVES.special = Object.assign({}, ILUN_MOVES.thrust, { cost: 100, special: true });

  // Kage, la que no se ve: secreta, pelea en la oscuridad, rápida y traicionera
  var ORU_MOVES = {
    light1: Object.assign({}, SEFA_MOVES.light1, { s: 0.3, dmg: 9 }),
    light2: Object.assign({}, SEFA_MOVES.light2, { s: 0.24, dmg: 9, glint: 's' }),
    light3: Object.assign({}, SEFA_MOVES.light3, { s: 0.26, dmg: 12, glint: 's' }),
    heavy: Object.assign({}, SEFA_MOVES.heavy, { s: 0.5, dmg: 19, armor: true }),
    sweep: Object.assign({}, ILUN_MOVES.sweep, { s: 0.5 }),
    thrust: Object.assign({}, SEFA_MOVES.thrust, { s: 0.44, dash: 360, dmg: 16 }),
    air: SEFA_MOVES.air
  };
  ORU_MOVES.special = Object.assign({}, ORU_MOVES.thrust, { cost: 100, special: true });

  // Kiri (maestro de la niebla) y su aprendiz Taro; la Sombra de Akari (jefa final)
  var KESH_MOVES = {
    light1: Object.assign({}, NIMA_MOVES.light1, { s: 0.3, dmg: 9, glint: 's' }),
    light2: Object.assign({}, NIMA_MOVES.light2, { s: 0.24, dmg: 9 }),
    light3: Object.assign({}, NIMA_MOVES.light3, { s: 0.26, dmg: 12 }),
    heavy: Object.assign({}, NIMA_MOVES.heavy, { s: 0.48, dmg: 19, glint: 'w', armor: true }),
    sweep: Object.assign({}, ILUN_MOVES.sweep, { s: 0.5 }),
    thrust: Object.assign({}, NIMA_MOVES.special, { s: 0.42, cost: 0, special: false, glint: 'r', dmg: 15 }),
    air: NIMA_MOVES.air
  };
  KESH_MOVES.special = Object.assign({}, KESH_MOVES.thrust, { cost: 100, special: true });
  var PIM_MOVES = {
    light1: Object.assign({}, SEFA_MOVES.light1, { s: 0.36, dmg: 6, next: null }),
    heavy: Object.assign({}, SEFA_MOVES.light1, { s: 0.42, dmg: 8, next: null }),
    thrust: Object.assign({}, SEFA_MOVES.thrust, { s: 0.5, dmg: 9 }),
    air: SEFA_MOVES.air
  };
  var SOMBRA_MOVES = {
    light1: Object.assign({}, NIMA_MOVES.light1, { s: 0.3, dmg: 9, glint: 's' }),
    light2: Object.assign({}, NIMA_MOVES.light2, { s: 0.2, dmg: 9 }),
    light3: Object.assign({}, NIMA_MOVES.light3, { s: 0.22, dmg: 12 }),
    heavy: Object.assign({}, NIMA_MOVES.heavy, { s: 0.42, dmg: 20, glint: 'w' }),
    sweep: Object.assign({}, ILUN_MOVES.sweep, { s: 0.46 }),
    thrust: Object.assign({}, NIMA_MOVES.special, { s: 0.4, cost: 0, special: false, glint: 'r', dmg: 17 }),
    air: NIMA_MOVES.air, plunge: null
  };
  SOMBRA_MOVES.special = Object.assign({}, SOMBRA_MOVES.thrust, { cost: 100, special: true });

  // Hayate, el vendaval: dos hojas cortas; cadena de cinco cortes rapidísimos y un torbellino
  var HAYATE_MOVES = {
    light1: { wind: 'windL1', strike: 'strikeL1', s: 0.06, a: 0.05, r: 0.12, dmg: 5, g: 6, range: 78, lunge: 230, knock: 20, stun: 0.22, next: 'light2' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.055, a: 0.05, r: 0.12, dmg: 5, g: 6, range: 78, lunge: 230, knock: 20, stun: 0.22, next: 'light3' },
    light3: { wind: 'windL1', strike: 'strikeL1', s: 0.055, a: 0.05, r: 0.12, dmg: 5, g: 6, range: 78, lunge: 230, knock: 20, stun: 0.22, next: 'light4' },
    light4: { wind: 'windL2', strike: 'strikeL2', s: 0.055, a: 0.05, r: 0.14, dmg: 6, g: 7, range: 80, lunge: 250, knock: 30, stun: 0.24, next: 'light5' },
    light5: { wind: 'windL3', strike: 'strikeL3', s: 0.09, a: 0.07, r: 0.26, dmg: 11, g: 14, range: 86, lunge: 360, knock: 300, stun: 0.36 },
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.24, a: 0.08, r: 0.32, dmg: 16, g: 26, range: 90, lunge: 320, knock: 300, stun: 0.42, heavy: true, glint: 'w' },
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.4, a: 0.1, r: 0.3, dmg: 12, g: 0, range: 100, lunge: 220, knock: 160, stun: 0.38, low: true, unblockable: true, glint: 'r' },
    thrust: { wind: 'windS', strike: 'dash', s: 0.36, a: 0.32, r: 0.3, dmg: 6, g: 0, range: 50, dash: 380, knock: 120, stun: 0.3, unblockable: true, glint: 'r', spin: true, multi: 4 },
    air: { wind: 'windL1', strike: 'strikeH', s: 0.05, a: 0.08, r: 0.12, dmg: 7, g: 10, range: 80, knock: 100, stun: 0.24, air: true }
  };
  HAYATE_MOVES.special = Object.assign({}, HAYATE_MOVES.thrust, { s: 0.14, dmg: 7, cost: 100, special: true, multi: 5 });
  // Daigo, la montaña: hacha enorme; cada golpe aguanta (armadura) y el especial parte el suelo
  var DAIGO_MOVES = {
    light1: { wind: 'windL1', strike: 'strikeL1', s: 0.34, a: 0.09, r: 0.34, dmg: 11, g: 16, range: 130, lunge: 150, knock: 220, stun: 0.32, next: 'light2', glint: 's' },
    light2: { wind: 'windL2', strike: 'strikeL2', s: 0.32, a: 0.09, r: 0.42, dmg: 13, g: 20, range: 130, lunge: 160, knock: 300, stun: 0.38 },
    heavy: { wind: 'windH', strike: 'strikeH', s: 0.62, a: 0.1, r: 0.52, dmg: 25, g: 44, range: 150, lunge: 180, knock: 440, stun: 0.55, heavy: true, armor: true, glint: 'w' },
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.55, a: 0.12, r: 0.4, dmg: 20, g: 0, range: 160, lunge: 120, knock: 220, stun: 0.45, low: true, unblockable: true, glint: 'r', armor: true },
    thrust: { wind: 'windH', strike: 'strikeH', s: 0.62, a: 0.12, r: 0.5, dmg: 24, g: 0, range: 70, ranged: 300, quake: true, knock: 260, stun: 0.5, low: true, unblockable: true, glint: 'r', armor: true },
    air: { wind: 'windL1', strike: 'strikeH', s: 0.12, a: 0.1, r: 0.24, dmg: 14, g: 18, range: 120, knock: 200, stun: 0.3, air: true }
  };
  DAIGO_MOVES.special = Object.assign({}, DAIGO_MOVES.thrust, { s: 0.42, dmg: 30, cost: 100, special: true });
  // Mai, el abanico de hierro: danza de cortes, ráfaga de viento a distancia y parry amplio
  var MAI_MOVES = {
    light1: { wind: 'windL2', strike: 'strikeL2', s: 0.09, a: 0.07, r: 0.16, dmg: 6, g: 8, range: 92, lunge: 260, knock: 80, stun: 0.26, next: 'light2' },
    light2: { wind: 'windL1', strike: 'strikeL1', s: 0.09, a: 0.07, r: 0.16, dmg: 6, g: 8, range: 92, lunge: 260, knock: 80, stun: 0.26, next: 'light3' },
    light3: { wind: 'windS', strike: 'strikeL3', s: 0.12, a: 0.08, r: 0.26, dmg: 10, g: 14, range: 100, lunge: 300, knock: 320, stun: 0.36 },
    heavy: { wind: 'windH', strike: 'strikeL3', s: 0.3, a: 0.1, r: 0.36, dmg: 12, g: 36, range: 92, ranged: 250, knock: 380, stun: 0.42, heavy: true, glint: 'w', gale: true },
    sweep: { wind: 'windSweep', strike: 'strikeSweep', s: 0.42, a: 0.1, r: 0.32, dmg: 12, g: 0, range: 110, lunge: 200, knock: 180, stun: 0.38, low: true, unblockable: true, glint: 'r' },
    thrust: { wind: 'windS', strike: 'dash', s: 0.4, a: 0.2, r: 0.32, dmg: 9, g: 0, range: 50, dash: 360, knock: 200, stun: 0.4, unblockable: true, glint: 'r', multi: 2 },
    air: { wind: 'windL2', strike: 'strikeH', s: 0.07, a: 0.08, r: 0.14, dmg: 7, g: 10, range: 90, knock: 120, stun: 0.26, air: true }
  };
  MAI_MOVES.special = Object.assign({}, MAI_MOVES.thrust, { s: 0.16, dmg: 9, cost: 100, special: true, multi: 3 });

  // empujón (rompe a quien solo bloquea) y ataque en picada desde el aire
  var SHOVE = { wind: 'windL3', strike: 'strikeL3', s: 0.32, a: 0.08, r: 0.3, glint: 'r', dmg: 0, g: 42, range: 72, lunge: 240, knock: 320, stun: 0.5, unblockable: true, shove: true };
  var PLUNGE = { wind: 'jump', strike: 'strikeH', s: 0.07, a: 0.7, r: 0.22, dmg: 13, g: 30, range: 96, knock: 220, stun: 0.4, air: true, plunge: true };
  [NIMA_MOVES, GORRAN_MOVES, SEFA_MOVES, ILSA_MOVES, ILUN_MOVES, ORU_MOVES, KESH_MOVES, SOMBRA_MOVES, HAYATE_MOVES, DAIGO_MOVES, MAI_MOVES].forEach(function (M) { M.shove = SHOVE; });
  HAYATE_MOVES.plunge = PLUNGE; MAI_MOVES.plunge = PLUNGE;
  PIM_MOVES.special = Object.assign({}, PIM_MOVES.thrust, { cost: 100, special: true, dmg: 14 });
  SOMBRA_MOVES.plunge = PLUNGE;
  NIMA_MOVES.plunge = PLUNGE; SEFA_MOVES.plunge = PLUNGE; ILUN_MOVES.plunge = PLUNGE;

  // juegos de movimientos base para armar rivales nuevos (rivales del camino)
  D.MOVESETS = { katana: NIMA_MOVES, nodachi: GORRAN_MOVES, crane: SEFA_MOVES, spear: ILSA_MOVES, master: ILUN_MOVES, shadow: ORU_MOVES, mist: KESH_MOVES, twin: HAYATE_MOVES, axe: DAIGO_MOVES, fan: MAI_MOVES };
  D.makeMoves = function (base, o) {
    var out = {}, spd = o.spd || 1, dmg = o.dmg || 1, rng = o.range || 1;
    Object.keys(base).forEach(function (k) {
      var m = base[k]; if (!m || typeof m !== 'object') { out[k] = m; return; }
      var c = Object.assign({}, m);
      if (k !== 'shove' && k !== 'plunge') { c.s = m.s * spd; c.dmg = m.dmg * dmg; c.range = m.range * rng; if (m.ranged) c.ranged = m.ranged * rng; }
      if (o.extra && o.extra[k]) Object.assign(c, o.extra[k]);
      out[k] = c;
    });
    // tiempos mínimos de preparación para que un rival de la máquina se pueda leer
    if (o.minS) Object.keys(out).forEach(function (k) {
      var c = out[k]; if (!c || typeof c !== 'object' || k === 'shove' || k === 'plunge' || c.air) return;
      var floor = c.heavy || c.special ? o.minS * 1.7 : /light[2-5]/.test(k) ? o.minS * 0.8 : o.minS;
      if (c.s < floor) out[k] = Object.assign({}, c, { s: floor, glint: c.glint || (c.heavy ? 'w' : k === 'light1' ? 's' : c.glint) });
    });
    if (o.chain === false) { if (out.light1) out.light1 = Object.assign({}, out.light1, { next: null }); }
    if (o.ranged && out.thrust) { out.thrust = Object.assign({}, out.thrust, { ranged: o.ranged, dash: 0 }); out.special = Object.assign({}, out.thrust, { cost: 100, special: true, dmg: out.thrust.dmg * 1.3 }); }
    return out;
  };
  D.CHARS = {
    nima: { id: 'nima', name: 'AKARI', sub: { es: 'la errante', en: 'the wanderer' }, stepCost: 4, trait: { es: 'pasos rápidos casi gratis', en: 'near-free quick steps' }, hp: 130, guard: 100, speed: 250, rollSpeed: 560, scale: 1,
      build: 'hood', blade: 100, moves: NIMA_MOVES, guardRegen: 13 },
    gorran: { id: 'gorran', name: 'TETSUO', sub: { es: 'el inamovible', en: 'the immovable' }, defense: 0.85, trait: { es: 'recibe menos daño; su pesado no se frena', en: 'takes less damage; heavy cannot be stopped' }, hp: 210, guard: 130, speed: 180, rollSpeed: 430, scale: 1.16,
      build: 'horns', blade: 118, moves: GORRAN_MOVES, guardRegen: 16, poise: 2 },
    sefa: { id: 'sefa', name: 'SAYO', hair: 'tail', sub: { es: 'la garza', en: 'the heron' }, airJumps: 1, trait: { es: 'doble salto y picada', en: 'double jump and plunge' }, poise: 1, hp: 180, guard: 95, speed: 270, rollSpeed: 560, scale: 0.98,
      build: 'crane', blade: 106, moves: SEFA_MOVES, guardRegen: 20, accent: '#efe4cc' },
    ilsa: { id: 'ilsa', name: 'RIN', hair: 'braid', sub: { es: 'la lanza', en: 'the spear' }, trait: { es: 'alcance enorme con la lanza', en: 'huge spear reach' }, hp: 225, guard: 120, speed: 190, rollSpeed: 460, scale: 1.05,
      build: 'spear', weapon: 'spear', blade: 165, moves: ILSA_MOVES, guardRegen: 16, poise: 1, accent: '#c4242f' },
    ilun: { id: 'ilun', name: 'KAEDE', hair: 'long', sub: { es: 'la maestra', en: 'the master' }, parryWin: 0.26, counterMul: 1.5, trait: { es: 'parry más fácil y contraataques más fuertes', en: 'easier parries, stronger counters' }, hp: 210, guard: 130, speed: 240, rollSpeed: 540, scale: 1.03,
      build: 'master', blade: 108, moves: ILUN_MOVES, guardRegen: 18, poise: 1, accent: '#8a1520' },
    oru: { id: 'oru', name: 'KAGE', sub: { es: 'la que no se ve', en: 'the unseen' }, shadowStep: true, trait: { es: 'al rodar hacia el rival aparece a su espalda', en: 'rolling at a rival appears behind them' }, hp: 200, guard: 110, speed: 260, rollSpeed: 560, scale: 1.0,
      build: 'mask', blade: 96, moves: ORU_MOVES, guardRegen: 18, poise: 1, accent: '#e8e2d4' },
    kesh: { id: 'kesh', name: 'KIRI', sub: { es: 'el de la niebla', en: 'of the mist' }, mist: true, rollIF: 0.3, trait: { es: 'se vuelve niebla al rodar', en: 'turns to mist when rolling' }, hp: 190, guard: 120, speed: 230, rollSpeed: 520, scale: 1.06,
      build: 'hood', blade: 104, moves: KESH_MOVES, guardRegen: 16, poise: 1, scarf: '#9aa39c' },
    pim: { id: 'pim', name: 'TARO', hair: 'short', sub: { es: 'el aprendiz', en: 'the apprentice' }, trait: { es: 'pequeño, veloz y difícil de alcanzar', en: 'small, fast and hard to hit' }, hp: 60, guard: 60, speed: 230, rollSpeed: 480, scale: 0.82,
      build: 'crane', blade: 84, moves: PIM_MOVES, guardRegen: 10, accent: '#c4242f' },
    sombra: { id: 'sombra', name: 'YAMI', sub: { es: 'tu reflejo', en: 'your reflection' }, drain: 0.25, trait: { es: 'se cura con el daño que hace', en: 'heals from the damage she deals' }, hp: 240, guard: 130, speed: 250, rollSpeed: 560, scale: 1.0,
      build: 'hood', blade: 100, moves: SOMBRA_MOVES, guardRegen: 18, poise: 1, scarf: '#3a0a10', ink: '#16040a', eyes: true },
    hayate: { id: 'hayate', name: 'HAYATE', hair: 'tail', sub: { es: 'el vendaval', en: 'the gale' }, hp: 165, guard: 95, speed: 295, rollSpeed: 620, scale: 0.94,
      build: 'twin', weapon: 'twin', blade: 70, moves: HAYATE_MOVES, guardRegen: 15, airJumps: 1, entrance: 'drop', scarf: '#c4242f',
      trait: { es: 'cinco cortes seguidos, doble salto y torbellino', en: 'five-cut chain, double jump and whirlwind' } },
    daigo: { id: 'daigo', name: 'DAIGO', sub: { es: 'la montaña', en: 'the mountain' }, hp: 225, guard: 140, speed: 150, rollSpeed: 330, scale: 1.36,
      build: 'giant', weapon: 'axe', blade: 150, moves: DAIGO_MOVES, guardRegen: 20, poise: 2, defense: 0.9, jumpMul: 0.75, rollIF: 0.14, entrance: 'stomp',
      trait: { es: 'sus golpes fuertes no se frenan; el especial parte el suelo', en: 'heavy swings cannot be stopped; the special splits the ground' } },
    mai: { id: 'mai', name: 'MAI', hair: 'long', sub: { es: 'el abanico de hierro', en: 'the iron fan' }, hp: 165, guard: 105, speed: 265, rollSpeed: 560, scale: 0.97,
      build: 'fan', weapon: 'fan', blade: 58, moves: MAI_MOVES, guardRegen: 18, parryWin: 0.28, parryPush: true, entrance: 'fan', accent: '#c4242f',
      trait: { es: 'ráfaga de viento a distancia y parry que lanza lejos', en: 'ranged wind gust and a parry that throws far' } }
  };

  // ---------- tela con física ----------
  function Cloth(n, seg, drag, grav) { this.grav = grav; this.p = []; for (var i = 0; i < n; i++) this.p.push({ x: 0, y: 0, ox: 0, oy: 0 }); this.seg = seg; this.drag = drag; this.init = false; }
  Cloth.prototype.step = function (ax, ay, dt, wind, t) {
    var p = this.p, i;
    if (!this.init || !isFinite(p[1].x)) { for (i = 0; i < p.length; i++) { p[i].x = p[i].ox = ax - i * this.seg * 0.75; p[i].y = p[i].oy = ay + i * this.seg * 0.65; } this.init = true; }
    if (dt <= 0) return;
    p[0].x = ax; p[0].y = ay;
    for (i = 1; i < p.length; i++) {
      var q = p[i], vx = (q.x - q.ox) * this.drag, vy = (q.y - q.oy) * this.drag;
      q.ox = q.x; q.oy = q.y;
      var flutter = Math.sin(t * 9 + i * 0.9) * 26 * (i / p.length);
      q.x += vx + (wind + Math.sin(t * 5 + i) * 60) * dt * dt * (0.6 + i / p.length);
      q.y += vy + (this.grav + flutter * 6) * dt * dt;
      if (q.y > G - 1) q.y = G - 1;
    }
    for (var it = 0; it < 4; it++) {
      for (i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        var diff = (d - this.seg) / d;
        if (i === 1) { b.x -= dx * diff; b.y -= dy * diff; }
        else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
      }
      p[0].x = ax; p[0].y = ay;
    }
  };
  Cloth.prototype.draw = function (g, w0, w1, color, frac) {
    var p = this.p, L = [], R = [], i, n = frac ? Math.max(3, Math.round(p.length * frac)) : p.length;
    for (i = 0; i < n; i++) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var w = lerp(w0, w1, i / (p.length - 1)) / 2;
      L.push([p[i].x - dy / d * w, p[i].y + dx / d * w]); R.push([p[i].x + dy / d * w, p[i].y - dx / d * w]);
    }
    g.fillStyle = color; g.beginPath(); g.moveTo(L[0][0], L[0][1]);
    for (i = 1; i < L.length; i++) g.lineTo(L[i][0], L[i][1]);
    for (i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath(); g.fill();
  };

  // estilos de pelo: largo de la tela y grosor (inicio, punta)
  var HAIR_LEN = { none: 0, short: 4, tail: 7, long: 12, braid: 11, wild: 6 };
  var HAIR_W = { short: [10, 5], tail: [7, 2], long: [12, 3.5], braid: [4, 3], wild: [13, 6] };
  var HAIR_GRAV = { short: 300, tail: 520, long: 760, braid: 900, wild: 260 };
  // ---------- luchador ----------
  function Fighter(charId, x, face, side) {
    var C = this.C = D.CHARS[charId];
    this.side = side;                 // 0 izquierda, 1 derecha
    this.x = x; this.y = G; this.vx = 0; this.vy = 0; this.face = face; this.onGround = true;
    this.hp = C.hp; this.guard = C.guard; this.spirit = 0;
    this.state = 'idle'; this.st = 0; this.move = null; this.moveId = null;
    this.buf = { light: 0, heavy: 0, roll: 0, special: 0, jump: 0 };
    this.blockPressT = 9; this.lastBlockPress = -9; this.parryOk = false;
    this.guardDelay = 0; this.flash = 0; this.glint = 0; this.glintKind = 'w';
    this.walkPh = 0; this.trail = []; this.hitDone = false; this.airUsed = false;
    this.pose = clonePose(POSES.guard); this.from = clonePose(POSES.guard); this.poseBuf = {};
    this.rot = 0; this.rotPivot = -44;
    var hairB = ['crane', 'spear', 'master', 'fan', 'twin'].indexOf(C.build) >= 0 && HAIR_LEN[C.hair] !== undefined;
    this.scarf = new Cloth(hairB ? Math.max(4, HAIR_LEN[C.hair]) : Math.max(6, C.scarfLen || 14), C.hair === 'braid' ? 7 : 8, 0.985, hairB ? (HAIR_GRAV[C.hair] || 220) : 220);
    this.coat = new Cloth(8, 8, 0.97, 700);
    this.cape = new Cloth(10, 10, 0.96, 1100); this.cape2 = new Cloth(9, 10, 0.96, 1100);
    this.stats = { hits: 0, parries: 0, blocks: 0, perfect: 0, counters: 0, rolls: 0, lights: 0, heavies: 0, specials: 0, shoves: 0, charges: 0, plunges: 0, feints: 0, stances: 0, steps: 0, walls: 0, blocking: 0 };
    this.stamina = 100; this.staminaDelay = 0; this.counterT = 0; this.disarmT = 0; this.charge = 0; this.chargeMul = 1;
    this.stance = 0; this.focus = 0; this.tapDir = 0; this.tapT = -9; this.fallT = 0; this.lastHurtT = -9;
    this.lastStepPh = 0;
    this.breath = Math.random() * 6;
    this.time = 0;
  }
  D.Fighter = Fighter;
  D.Cloth = Cloth;

  Fighter.prototype.setState = function (s) {
    this.from = clonePose(this.poseBase || this.pose);
    this.state = s; this.st = 0;
  };
  Fighter.prototype.can = function () { return this.state === 'idle' || this.state === 'walk' || this.state === 'block'; };
  Fighter.prototype.alive = function () { return this.state !== 'dead'; };

  Fighter.prototype.startMove = function (id) {
    this.chargeFull = false;
    var m = this.C.moves[id];
    if (!m) return false;
    if (this.disarmT > 0 && id !== 'shove') return false;   // sin espada no hay corte (solo empujón)
    if (m.cost && this.spirit < m.cost) return false;
    this.dodgedOnce = false;
    if (m.cost) this.spirit -= m.cost;
    this.from = clonePose(this.poseBase || this.pose);
    // la IA varía un poco el ritmo de su preparación (×0,9–×1,15: sigue sirviendo para medir el parry)
    if (this.isAI && !m.air) m = Object.assign({}, m, { s: m.s * (0.9 + Math.random() * 0.25) * (this.phase2 ? 0.9 : 1) * (this.startMul || 1) });
    this.charge = 0; this.chargeMul = 1;
    // posturas: alta (pesados rápidos y fuertes), baja (cortes bajos que solo se paran abajo)
    if (this.stance === 1 && !m.air && !m.shove) {
      if (m.heavy) m = Object.assign({}, m, { s: m.s * 0.82, dmg: m.dmg * 1.15, g: m.g * 1.2 });
      else if (!m.special) m = Object.assign({}, m, { s: m.s * 1.12 });
    } else if (this.stance === 2 && !m.air && !m.shove && !m.special) {
      if (m.heavy) m = Object.assign({}, m, { s: m.s * 1.2 });
      else if (!m.unblockable) m = Object.assign({}, m, { low: true, s: m.s * 1.15, dmg: m.dmg * 0.8, range: m.range * 0.92, strike: 'strikeSweep', wind: m.wind === 'windL1' ? 'windSweep' : m.wind });
    }
    this.moveSeq = (this.moveSeq | 0) + 1;
    var st0 = this.stats; if (m.shove) st0.shoves++; else if (m.plunge) st0.plunges++; else if (m.special) st0.specials++; else if (m.heavy) st0.heavies++; else st0.lights++;
    // pesados seguidos se recuperan más lento (el spam deja huecos)
    if (!this.isAI && m.heavy && !m.special && this.lastHeavyT !== undefined && this.time - this.lastHeavyT < 1.3) m = Object.assign({}, m, { r: m.r * 1.45 });
    if (m.heavy) this.lastHeavyT = this.time;
    this.state = 'attack'; this.st = 0; this.move = m; this.moveId = id; this.hitDone = false; this.swung = false; this.multiC = 0; this.multiT = 0; this.waved = false;
    this.trail = [];
    if (m.glint) { this.glint = 0.45; this.glintKind = m.glint; if (m.glint !== 's') D.Audio.play('glint', m.glint === 'r'); }
    if (m.special) D.Audio.play('special');
    if (!m.air) this.vx = 0;
    return true;
  };

  // Cambia un ataque en preparación por otro (fintas de la IA)
  Fighter.prototype.feintInto = function (id) {
    if (this.state !== 'attack') return;
    this.glint = 0;
    this.startMove(id);
  };

  Fighter.prototype.update = function (dt, c, opp, M) {
    if (this.fallT > 0) c = { dir: 0 };
    this.time += dt;
    this.st += dt;
    this.flash = Math.max(0, this.flash - dt); if (this.noBlockT > 0) this.noBlockT -= dt;
    this.armorT = Math.max(0, (this.armorT || 0) - dt);
    this.counterT = Math.max(0, this.counterT - dt);
    if (this.disarmT > 0) { this.disarmT -= dt; if (this.disarmT <= 0) { this.disarmT = 0; M.rearm && M.rearm(this); } }
    this.staminaDelay -= dt;
    if (this.staminaDelay <= 0) this.stamina = Math.min(100, this.stamina + 38 * dt);
    this.glint = Math.max(0, this.glint - dt);
    // segundo destello, con sonido, justo cuando es momento de hacer el parry (0,12 s antes del impacto)
    this.glint2 = Math.max(0, (this.glint2 || 0) - dt);
    if (this.state === 'attack' && this.move && this.move.glint && this.move.glint !== 's' && !this.g2Done && this.st >= this.move.s - 0.12 && this.st < this.move.s) { this.g2Done = true; this.glint2 = 0.2; try { D.Audio.play('click'); } catch (e) {} }
    if (this.state !== 'attack') this.g2Done = false;
    this.blockPressT += dt;
    for (var k in this.buf) this.buf[k] = Math.max(0, this.buf[k] - dt);
    // jugador (fuera de línea): UNA sola acción guardada (0,2 s; rodar 0,16) — la última pulsada reemplaza a las demás, nunca una cola
    if (this.isPlayer && !(M && M.opts && M.opts.online)) {
      var pick = c.special && this.spirit >= 100 ? 'special' : c.light ? 'light' : c.heavy ? 'heavy' : c.roll ? 'roll' : null;   // un especial sin espíritu no borra el golpe guardado
      if (pick) { this.buf.light = this.buf.heavy = this.buf.roll = this.buf.special = 0; this.buf[pick] = pick === 'roll' ? 0.16 : 0.2; }
    } else {
      if (c.light) this.buf.light = 0.2;
      if (c.heavy) this.buf.heavy = 0.2;
      if (c.roll) this.buf.roll = 0.16;
      if (c.special) this.buf.special = 0.2;
    }
    if (c.jump) this.buf.jump = 0.12;
    if (c.blockP) {
      this.parryOk = (this.time - this.lastBlockPress) > 0.4;      // sin spam de parry
      this.lastBlockPress = this.time; this.blockPressT = 0;
    }
    // regeneración de guardia
    this.guardDelay -= dt;
    if (this.guardDelay <= 0 && this.state !== 'block' && this.state !== 'broken' && this.state !== 'dead') {
      this.guard = Math.min(this.C.guard, this.guard + this.C.guardRegen * dt * (this.state === 'idle' ? 1.4 : 1));
    }
    var C = this.C, s = this.state, dir = c.dir || 0;
    this.lastOpp = opp;
    var faceOpp = opp.x > this.x ? 1 : -1;
    if (c.stance && (this.can() || s === 'attack' || s === 'jump')) {
      this.stance = (this.stance + 1) % 3; D.Audio.play('click'); this.stats.stances++;
      if (M.popup) M.popup(this, [D.T('POSTURA MEDIA', 'MID STANCE'), D.T('POSTURA ALTA', 'HIGH STANCE'), D.T('POSTURA BAJA', 'LOW STANCE')][this.stance], 'rgba(239,228,204,0.75)', 0.7);
    }
    // doble toque = paso rápido
    var tapped = c.leftP ? -1 : c.rightP ? 1 : 0;
    if (tapped) {
      if (tapped === this.tapDir && this.time - this.tapT < 0.24 && (s === 'idle' || s === 'walk') && this.stamina >= (C.stepCost || 10)) {
        this.stamina -= (C.stepCost || 10); this.staminaDelay = 0.5; this.stats.steps++; this.setState('step'); this.stepDir = tapped; D.Audio.play('roll'); this.tapT = -9;
        s = 'step';
      } else { this.tapDir = tapped; this.tapT = this.time; }
    }

    if (s === 'idle' || s === 'walk' || s === 'block') {
      this.face = faceOpp;
      if (this.disarmT > 0) { this.buf.light = this.buf.heavy = this.buf.special = 0; }
      if (this.buf.special && this.spirit >= 100 && this.startMove('special')) { this.buf.special = 0; }
      else if (this.buf.light && c.block && C.moves.shove) { this.buf.light = 0; this.startMove('shove'); }
      else if (this.buf.light) { this.buf.light = 0; this.startMove('light1'); }
      else if (this.buf.heavy) { this.buf.heavy = 0; this.startMove('heavy'); }
      else if (this.buf.roll) { this.buf.roll = 0; this.startRoll(dir || -this.face); }
      else if (this.buf.jump && this.onGround) { this.buf.jump = 0; this.vy = -640 * (C.jumpMul || 1); this.vx = dir * C.speed * 0.95; this.onGround = false; this.airUsed = false; this.wallUsed = false; this.djUsed = false; this.setState('jump'); D.Audio.play('jump'); }
      else if (c.block) {
        if (s !== 'block') { this.setState('block'); this.stats.blocking++; }
        this.vx = 0;
      } else {
        var sp = C.speed;
        this.vx = dir * sp;
        if (dir) { if (s !== 'walk') this.setState('walk'); }
        else if (s !== 'idle') this.setState('idle');
      }
    } else if (s === 'step') {
      this.vx = this.stepDir * 540 * (1 - this.st / 0.17);
      if (this.st >= 0.17) { this.vx = 0; this.setState('idle'); }
    } else if (s === 'meditate') {
      this.vx = 0;
      this.hp = Math.min(this.C.hp, this.hp + 5 * dt); this.spirit = Math.min(100, this.spirit + 10 * dt);
      if (dir || c.light || c.heavy || c.block || c.roll) this.setState('idle');
    } else if (s === 'jump') {
      // rebote en la pared
      if (c.jump && ((this.x <= D.ARENA_L + 10 && dir < 0) || (this.x >= D.ARENA_R - 10 && dir > 0)) && !this.wallUsed) {
        this.wallUsed = true; this.stats.walls++; this.vy = -600; this.vx = -dir * 360; this.airUsed = false; D.Audio.play('jump'); if (M.dust) M.dust(this.x, 5);
      } else if (c.jump && C.airJumps && !this.djUsed && this.vy > -420) { this.djUsed = true; this.vy = -560; this.airUsed = false; D.Audio.play('jump'); if (M.sparkBurst) M.sparkBurst(this.x, this.y - 10, 5, 0.4); }
      this.vx = D.approach(this.vx, dir * C.speed * 0.9, 900 * dt);
      if ((this.buf.light || this.buf.heavy) && !this.airUsed && this.disarmT <= 0) {
        var pl = this.buf.heavy && C.moves.plunge; this.buf.light = this.buf.heavy = 0; this.airUsed = true; this.face = faceOpp; this.startMove(pl ? 'plunge' : 'air');
      }
    } else if (s === 'attack') {
      this.updateAttack(dt, c, opp, M);
    } else if (s === 'roll') {
      var rt = this.st / 0.3;
      this.vx = this.rollDir * C.rollSpeed * (1 - rt * rt) * (this.tired ? 0.55 : 1);
      if (this.st >= 0.3) { this.vx = 0; this.setState('idle'); }
    } else if (s === 'hit' || s === 'stagger' || s === 'blockstun') {
      this.vx = D.approach(this.vx, 0, 1400 * dt);
      if (this.st >= this.stun) {
        if (s === 'blockstun') this.setState(c.block ? 'block' : 'idle');
        else this.setState(this.onGround === false ? 'jump' : 'idle');
      }
    } else if (s === 'broken') {
      this.vx = D.approach(this.vx, 0, 1000 * dt);
      if (this.st >= 1.9) { this.guard = this.C.guard * 0.6; this.setState('idle'); }
    } else if (s === 'lock') {
      this.vx = 0;
    } else if (s === 'intro') {
      // la cinemática mueve al luchador
    } else if (s === 'dead' || s === 'victory') {
      this.vx = D.approach(this.vx, 0, 600 * dt);
    }

    // física
    if (!this.onGround) {
      this.vy += 2200 * dt * (M.gravMul || 1);
      this.y += this.vy * dt;
      if (this.y >= G) {
        this.y = G; this.vy = 0; this.onGround = true;
        D.Audio.play('land');
        M.dust(this.x, 6);
        if (this.state === 'attack' && this.move.plunge) { M.plungeLand && M.plungeLand(this, opp); this.stun = 0.3; this.setState('blockstun'); this.noBlockT = 0.3; }
        else if (this.state === 'jump' || (this.state === 'attack' && this.move.air)) this.setState('idle');
      }
    }
    this.x += this.vx * dt;
    this.x = clamp(this.x, D.ARENA_L, D.ARENA_R);

    // pasos
    if (this.state === 'walk') {
      this.walkPh += dt * (Math.abs(this.vx) / 22);
      if (Math.floor(this.walkPh / Math.PI) !== Math.floor(this.lastStepPh / Math.PI)) D.Audio.play('step');
      this.lastStepPh = this.walkPh;
    }
    this.computePose(dt);
    this.poseBase = this.sliced ? this.pose : mixPose(this.pose, this.pose, 0, this.poseBase && this.poseBase !== this.pose ? this.poseBase : null);
    // postura visible
    if (!this.sliced && this.state !== 'dead' && this.state !== 'meditate' && this.state !== 'broken') {
      if (this.stance === 2) { ['hip', 'neck', 'head', 'eF', 'hF', 'eB', 'hB'].forEach(function (k) { this.pose[k][1] += 12; }, this); this.pose.kF[1] += 8; this.pose.kB[1] += 8; this.pose.kF[0] += 5; this.pose.kB[0] -= 5; }
      else if (this.stance === 1 && this.state !== 'attack') { this.pose.hF[1] -= 14; this.pose.hB[1] -= 12; this.pose.eF[1] -= 8; this.pose.eB[1] -= 8; this.pose.sw -= 0.4; }
    }
    // herido: se encorva un poco
    if (!this.sliced && this.hp < this.C.hp * 0.5 && this.state !== 'dead') {
      var hk = this.hp < this.C.hp * 0.25 ? 1 : 0.5;
      this.pose.neck[1] += 3 * hk; this.pose.head[1] += 4 * hk; this.pose.head[0] -= 2 * hk; this.pose.neck[0] -= 1 * hk;
    }
    // retroceso visible cuando aguanta un golpe sin frenarse
    if (this.flinch > 0 && !this.sliced) {
      this.flinch -= dt;
      var fk = Math.sin(Math.max(0, this.flinch) / 0.18 * Math.PI) * 1;
      this.pose.neck[0] -= 9 * fk; this.pose.head[0] -= 12 * fk; this.pose.hip[0] -= 3 * fk;
      this.pose.eF[0] -= 6 * fk; this.pose.hF[0] -= 6 * fk; this.pose.eB[0] -= 6 * fk; this.pose.hB[0] -= 6 * fk;
      this.pose.sw += 0.25 * fk;
    }
  };

  D.approach = function (v, t, s) { return v < t ? Math.min(v + s, t) : Math.max(v - s, t); };

  Fighter.prototype.startRoll = function (d) {
    this.tired = this.stamina < 25;
    if (!this.tired) { this.stamina -= 25; } else if (this.isPlayer && this.Mref) this.Mref.popup(this, D.T('SIN ALIENTO', 'OUT OF BREATH'), 'rgba(239,228,204,0.8)', 0.8);
    this.staminaDelay = 0.6;
    this.stats.rolls++;
    this.setState('roll'); this.rollDir = d; D.Audio.play('roll');
    // Kage: rodar hacia el rival la deja a su espalda
    var o = this.lastOpp;
    if (this.C.shadowStep && o && !this.tired && Math.abs(o.x - this.x) < 230 && d === (o.x > this.x ? 1 : -1)) {
      this.x = clamp(o.x + d * 78, D.ARENA_L, D.ARENA_R); this.st = 0.12; this.face = -d;
      if (this.Mref && this.Mref.sparkBurst) this.Mref.sparkBurst(this.x, this.y - 60, 8, 0.5);
    }
  };
  Fighter.prototype.invulnerable = function () {
    return (this.state === 'roll' && this.st > 0.015 && this.st < (this.tired ? 0.1 : (this.C.rollIF || 0.24))) || (this.state === 'step' && this.st < 0.1) || this.fallT > 0 || this.state === 'dead' || this.state === 'intro';
  };

  Fighter.prototype.updateAttack = function (dt, c, opp, M) {
    var m = this.move, t = this.st, s = m.s, a = m.a, r = m.r;
    // embestida hacia adelante al soltar el golpe
    if (m.dash) {
      if (t >= s && t < s + a) this.vx = this.face * m.dash / a; else this.vx = D.approach(this.vx, 0, 3000 * dt);
    } else if (!m.air) {
      if (t >= s * 0.6 && t < s + a) this.vx = this.face * (m.lunge || 0) * (1 - (t - s * 0.6) / (s * 0.4 + a)) ;
      else this.vx = D.approach(this.vx, 0, 2200 * dt);
      // no atravesar al rival con la embestida
      var gap = (opp.x - this.x) * this.face;
      if (gap < 88 * (this.C.scale + opp.C.scale) / 2 && gap > 0 && this.vx * this.face > 0) this.vx = 0;
    }
    if (c.blockP && !this.swung && t < s * 0.5 && !m.heavy && !m.special && !m.glint && !m.air) { this.setState('block'); return; }
    // finta: cancelar un pesado antes de soltarlo (cuesta aliento)
    if (c.blockP && !this.swung && m.heavy && t < s * 0.8 && this.isPlayer && this.stamina >= 15) {
      this.stamina = Math.max(0, this.stamina - 15); this.staminaDelay = 0.6; this.stats.feints++; this.setState('block');
      if (M.popup) M.popup(this, D.T('FINTA', 'FEINT'), 'rgba(239,228,204,0.8)', 0.7);
      return;
    }
    // golpe cargado: mantener el pesado lo retiene y lo hace más fuerte
    if (m.heavy && this.isPlayer && c.heavyHeld && !this.swung && t >= s * 0.85 && this.charge < 0.9) {
      this.charge += dt; this.st = s * 0.85; t = this.st; this.vx = 0;
      this.glint = 0.2; this.glintKind = 'w';
      if (this.charge >= 0.9 && !this.chargeFull) { this.chargeFull = true; D.Audio.play('spiritFull'); }
    }
    if (m.heavy && this.charge > 0 && !this.swung && t >= s) { this.chargeMul = 1 + Math.min(1, this.charge / 0.9) * 0.8; this.chargeFull = false; if (this.chargeMul > 1.3) this.stats.charges++; }
    if (m.plunge && t >= s) { this.vy = 1100; this.vx = this.face * 60; }
    if (!this.swung && t >= s) { this.swung = true; D.Audio.play('swing', m.heavy || m.special); }
    if (m.multi && this.hitDone && t - dt < s + a && (this.multiC || 0) < m.multi - 1 && this.time - (this.multiT || 0) > Math.min(0.07, a / m.multi * 0.9)) { this.multiC = (this.multiC || 0) + 1; this.multiT = this.time; this.hitDone = false; }
    if (m.ranged && !this.waved && t >= s) { this.waved = true; if (M.wave) M.wave(this, m); }
    // la ventana se mide por tramo de tiempo, no por cuadro: con pocos FPS el golpe no se salta
    if (t >= s && t - dt < s + a && !this.hitDone) M.tryHit(this, opp, m);
    if (t >= s && t < s + a + 0.04) this.recordTrail(); else this.trail.length && this.ageTrail(dt);
    
    // cadena del combo: se puede encadenar en cuanto termina el golpe
    if (t >= s + a) {
      if (m.next && this.buf.light && this.C.moves[m.next]) { this.buf.light = 0; this.startMove(m.next); return; }
      if (this.buf.heavy && !m.heavy && !m.air && !m.special) { this.buf.heavy = 0; this.startMove('heavy'); return; }
      if (this.buf.roll && t >= s + a + r * 0.2) { this.buf.roll = 0; this.startRoll(c.dir || -this.face); return; }
      if (c.block && !m.air && t >= s + a + r * 0.3) { this.setState('block'); return; }
      if (!m.next && (this.buf.light || this.buf.heavy) && !m.air && t >= s + a + r * 0.6) { var nx = this.buf.heavy ? 'heavy' : 'light1'; this.buf.light = this.buf.heavy = 0; this.startMove(nx); return; }
    }
    if (t >= s + a + r) {
      if (m.air && !this.onGround) { this.state = 'jump'; this.st = 0.3; return; }
      this.setState('idle');
    }
  };

  Fighter.prototype.recordTrail = function () {
    var b = this.bladeWorld();
    if (b) this.trail.push({ tx: b.tip[0], ty: b.tip[1], mx: b.mid[0], my: b.mid[1], age: 0 });
    if (this.trail.length > 12) this.trail.shift();
  };
  Fighter.prototype.ageTrail = function (dt) {
    for (var i = 0; i < this.trail.length; i++) this.trail[i].age += dt * 0.5;
    while (this.trail.length && this.trail[0].age > 0.12) this.trail.shift();
  };

  // ---------- recibir golpes ----------
  Fighter.prototype.facing = function (other) { return (other.x > this.x ? 1 : -1) === this.face; };
  Fighter.prototype.canBlockMove = function (m) {
    if (!this.canBlock()) return false;
    if (m.low) return this.stance === 2;
    if (m.heavy && this.stance === 2) return false;
    return true;
  };
  Fighter.prototype.canBlock = function () {
    if (this.noBlockT > 0) return false;   // aterrizando de una picada: queda expuesto
    // el parry también vale si solo se TOCÓ bloquear (como dice el tutorial), no solo si se sigue manteniendo
    return this.state === 'block' || this.state === 'blockstun' || ((this.state === 'idle' || this.state === 'walk') && (this.blockPressT < 0.05 || this.inParryWindow()));
  };
  Fighter.prototype.inParryWindow = function () { return this.parryOk && this.blockPressT <= (this.C.parryWin || 0.17) && !(this.disarmT > 0); };

  Fighter.prototype.takeHit = function (stun, knockDir, knock) {
    if (this.state === 'broken' || this.state === 'dead') { this.vx = knockDir * knock * 0.5; return; }
    this.stun = stun; this.setState('hit'); this.vx = knockDir * knock;
    if (!this.onGround) { this.vy = Math.min(this.vy, -150); }
  };

  // ---------- pose del momento ----------
  Fighter.prototype.computePose = function (dt) {
    if (this.sliced) return;
    var s = this.state, t = this.st, target, blend = 0.06;
    this.rot = 0; this.rotPivot = -44;
    if (s === 'attack') {
      var m = this.move, W1 = POSES[m.wind], S1 = POSES[m.strike];
      if (t < m.s) this.pose = mixPose(this.from, W1, D.easeOut(t / (m.s * 0.8)), this.poseBuf);
      else if (t < m.s + m.a) this.pose = mixPose(W1, S1, D.easeOut((t - m.s) / m.a), this.poseBuf);
      else {
        var rt = (t - m.s - m.a) / m.r;
        this.pose = rt < 0.45 ? mixPose(S1, S1, 0, this.poseBuf) : mixPose(S1, POSES.guard, D.ease((rt - 0.45) / 0.55), this.poseBuf);
      }
      if (m.spin && t >= m.s && t < m.s + m.a) { this.rot = this.face * ((t - m.s) / m.a) * Math.PI * 4; this.rotPivot = -64; }
      return;
    }
    switch (s) {
      case 'idle': target = POSES.guard; break;
      case 'walk': target = this.walkPose(); blend = 0.12; break;
      case 'block': target = POSES.block; break;
      case 'blockstun': target = POSES.block; break;
      case 'jump': target = POSES.jump; blend = 0.15; break;
      case 'roll':
        target = POSES.tuck; blend = 0.06;
        this.rot = this.rollDir * D.easeOut(t / 0.28) * Math.PI * 2;
        break;
      case 'hit': target = POSES.hit; blend = 0.05; break;
      case 'stagger': target = POSES.stagger; blend = 0.08; break;
      case 'lock': target = POSES.block; blend = 0.08; break;
      case 'meditate': target = POSES.broken; blend = 0.4; break;
      case 'step': target = POSES.guard; blend = 0.05; break;
      case 'broken': target = POSES.broken; blend = 0.25; break;
      case 'dead':
        target = POSES.broken; blend = 0.3;
        this.rot = -this.face * D.easeIn(clamp((t - 0.35) / 0.55, 0, 1)) * 1.42; this.rotPivot = 0;
        break;
      case 'victory': target = POSES.victory; blend = 0.6; break;
      case 'intro': target = this.introPose(); blend = 0.2; break;
      default: target = POSES.guard;
    }
    if (this.parryFlash > 0) { this.parryFlash -= dt; target = POSES.parry; }
    var k = blend > 0 ? D.easeOut(t / blend) : 1;
    this.pose = mixPose(this.from, target, k, this.poseBuf);
    // respiración
    var br = Math.sin(this.time * 1.7 + this.breath) * 1.3;
    this.pose.neck[1] += br; this.pose.head[1] += br; this.pose.hF[1] += br * 0.6; this.pose.hB[1] += br * 0.6; this.pose.eF[1] += br * 0.6; this.pose.eB[1] += br * 0.6;
  };

  Fighter.prototype.walkPose = function () {
    var p = clonePose(POSES.guard), ph = this.walkPh, sgn = (this.vx * this.face) >= 0 ? 1 : -1;
    var sw = Math.sin(ph) * 11 * sgn, lift = 5;
    p.fF[0] += sw; p.kF[0] += sw * 0.5; p.fF[1] -= Math.max(0, Math.cos(ph)) * lift; p.kF[1] -= Math.max(0, Math.cos(ph)) * lift * 0.5;
    p.fB[0] -= sw; p.kB[0] -= sw * 0.5; p.fB[1] -= Math.max(0, -Math.cos(ph)) * lift; p.kB[1] -= Math.max(0, -Math.cos(ph)) * lift * 0.5;
    var bob = -Math.abs(Math.sin(ph)) * 2;
    ['hip', 'neck', 'head', 'eF', 'hF', 'eB', 'hB'].forEach(function (k) { p[k][1] += bob; });
    return p;
  };
  Fighter.prototype.introPose = function () {
    var p = clonePose(POSES.walkIn);
    if (Math.abs(this.vx) > 5) {
      var ph = this.walkPh, sw = Math.sin(ph) * 13;
      p.fF[0] += sw; p.kF[0] += sw * 0.5; p.fF[1] -= Math.max(0, Math.cos(ph)) * 5;
      p.fB[0] -= sw; p.kB[0] -= sw * 0.5; p.fB[1] -= Math.max(0, -Math.cos(ph)) * 5;
    }
    return p;
  };

  // ---------- geometría en el mundo ----------
  Fighter.prototype.toWorld = function (pt) {
    var sc = this.C.scale, x = pt[0] * this.face * sc, y = pt[1] * sc;
    if (this.rot) {
      var py = this.rotPivot * sc, cs = Math.cos(this.rot), sn = Math.sin(this.rot), dy = y - py;
      return [this.x + x * cs - dy * sn, this.y + py + x * sn + dy * cs];
    }
    return [this.x + x, this.y + y];
  };
  Fighter.prototype.bladeAngle = function () {
    var a = this.face > 0 ? this.pose.sw : Math.PI - this.pose.sw;
    return a + this.rot;
  };
  Fighter.prototype.bladeWorld = function () {
    var h = this.toWorld(this.pose.hF), ang = this.bladeAngle(), len = this.C.blade * this.C.scale;
    return { h: h, ang: ang, tip: [h[0] + Math.cos(ang) * len, h[1] + Math.sin(ang) * len], mid: [h[0] + Math.cos(ang) * len * 0.35, h[1] + Math.sin(ang) * len * 0.35], len: len };
  };

  // ---------- dibujo ----------
  Fighter.prototype.updateCloth = function (dt, wind) {
    var n = this.toWorld(this.pose.neck), hp = this.toWorld(this.pose.hip), t = this.time;
    var hd = this.toWorld(this.pose.head), sc = this.C.scale, b = this.C.build;
    if (b === 'hood') {
      this.scarf.step(n[0] - 2 * this.face, n[1] + 3, dt, wind, t);
      this.coat.step(hp[0] - 8 * this.face, hp[1] - 4, dt, wind * 0.45, t);
    } else if (b === 'mask') {
      this.scarf.step(hd[0] - 6 * this.face * sc, hd[1] - 6 * sc, dt, wind * 0.7, t);
      this.coat.step(n[0] - 8 * this.face, n[1] + 10, dt, wind * 0.4, t);
    } else if (b === 'crane') {
      this.scarf.step(hd[0] - 9 * this.face * sc, hd[1] - 9 * sc, dt, wind * 0.9, t);        // coleta
      this.coat.step(hp[0] - 6 * this.face, hp[1] - 2, dt, wind * 0.5, t);
    } else if (b === 'spear') {
      this.scarf.step(hd[0] - 8 * this.face * sc, hd[1] - 2 * sc, dt, wind * 0.6, t);        // trenza
      this.cape.step(n[0] - 12 * this.face, n[1] + 6, dt, wind * 0.35, t);
    } else if (b === 'master') {
      this.scarf.step(hd[0] - 6 * this.face * sc, hd[1] - 4 * sc, dt, wind * 0.8, t);        // cabello suelto
      this.coat.step(hp[0] - 4 * this.face, hp[1] + 4, dt, wind * 0.4, t);                    // túnica larga
      this.cape2.step(n[0] - 10 * this.face, n[1] + 10, dt, wind * 0.3, t);
    } else if (b === 'twin') {
      this.scarf.step(hd[0] - 8 * this.face * sc, hd[1] - 5 * sc, dt, wind * 1.1, t);        // cintas de la bandana
      this.coat.step(hp[0] - 6 * this.face, hp[1] - 2, dt, wind * 0.5, t);
    } else if (b === 'giant') {
      this.cape.step(n[0] - 22 * this.face * sc, n[1] + 4, dt, wind * 0.1, t);              // manto de piel
      this.coat.step(hp[0] - 6 * this.face, hp[1] + 2, dt, wind * 0.2, t);
    } else if (b === 'fan') {
      this.scarf.step(hd[0] - 8 * this.face * sc, hd[1] - 2 * sc, dt, wind * 0.9, t);        // cabello largo
      this.coat.step(n[0] + 4 * this.face, n[1] + 22, dt, wind * 0.6, t);                    // manga ancha
      this.cape2.step(hp[0] - 4 * this.face, hp[1] + 6, dt, wind * 0.35, t);                  // kimono
    } else {
      this.cape.step(n[0] - 16 * this.face, n[1] + 6, dt, wind * 0.14, t);
      this.cape2.step(n[0] - 4 * this.face, n[1] + 8, dt, wind * 0.1, t);
    }
  };

  Fighter.prototype.draw = function (g, moonWorldX) {
    if (this.C.mist && this.state === 'roll') { g.save(); g.globalAlpha *= 0.28; this.drawInner(g, moonWorldX); g.restore(); return; }
    this.drawInner(g, moonWorldX);
  };
  Fighter.prototype.drawInner = function (g, moonWorldX) {
    var dir = moonWorldX > this.x ? 1 : -1;
    // estela del filo
    this.drawTrail(g);
    var bld = this.C.build, tear = this.hp < this.C.hp * 0.5 ? 0.62 : undefined;
    if (bld === 'hood') this.coat.draw(g, 22, 8, '#0e0b14', tear);
    else if (bld === 'crane') { this.coat.draw(g, 16, 5, '#0e0b14', tear); this.drawHair(g, 6, 1.5, D.INK, tear); }
    else if (bld === 'mask') { this.coat.draw(g, 26, 10, '#07070b', tear); this.scarf.draw(g, 10, 3, '#07070b', tear); }
    else if (bld === 'spear') { this.cape.draw(g, 20, 9, '#10121a', tear); this.drawHair(g, 5, 2, D.INK, tear); }
    else if (bld === 'master') { this.coat.draw(g, 30, 14, '#0c0a10', tear); this.cape2.draw(g, 14, 6, '#0c0a10', tear); this.drawHair(g, 9, 2, D.INK, tear); }
    else if (bld === 'twin') { this.coat.draw(g, 14, 5, '#0e0b14', tear); this.drawHair(g, 4, 1.5, this.C.scarf, tear); }
    else if (bld === 'giant') { this.cape.draw(g, 34, 16, '#0d0a10', tear); this.coat.draw(g, 26, 12, '#0d0a10', tear); }
    else if (bld === 'fan') { this.cape2.draw(g, 26, 12, '#120c14', tear); this.drawHair(g, 9, 3, D.INK, tear); this.coat.draw(g, 14, 9, '#1a0e14', tear); }
    else { this.cape.draw(g, 18, 7, '#14101a', tear); this.cape2.draw(g, 15, 5, D.INK, tear); }
    // al recibir un golpe: destello corto en el borde de la silueta (no un relleno blanco)
    var white = this.flash > 0;
    if (white) { var fa = Math.min(1, this.flash * 10), fc = 'rgba(255,246,230,' + fa + ')'; [[2.4, 0], [-2.4, 0], [0, -2.4], [0, 2.2], [1.8 * dir, -0.8]].forEach(function (o) { this.drawBody(g, fc, o); }, this); }
    else if (!/,\s*0(\.0+)?\)$/.test(D.RIM)) this.drawBody(g, D.RIM, [1.8 * dir, -0.8]);
    this.drawBody(g, this.C.ink || D.INK, [0, 0]);
    if (this.C.eyes && !this.sliced && this.state !== 'dead') {
      var he = this.toWorld(this.pose.head);
      g.fillStyle = 'rgba(220,40,50,' + (0.7 + Math.sin(this.time * 5) * 0.3) + ')';
      g.fillRect(he[0] + 3 * this.face - 1, he[1] - 3, 4, 2); g.fillRect(he[0] + 8 * this.face - 1, he[1] - 3, 3, 2);
    }
    if (bld === 'hood') this.scarf.draw(g, 7, 2, this.cosScarf || this.C.scarf || D.CRIMSON, tear);
    this.drawMask(g);
    if (bld === 'crane') { var hd2 = this.toWorld(this.pose.head); g.fillStyle = this.C.accent; g.fillRect(hd2[0] - 12 * this.face - 2, hd2[1] - 12, 5, 3); }
    // destello de aviso en la hoja
    if (this.glint > 0) {
      var b = this.bladeWorld(), k = this.glint / 0.45;
      var px = b.h[0] + Math.cos(b.ang) * b.len * 0.85, py = b.h[1] + Math.sin(b.ang) * b.len * 0.85;
      var red = this.glintKind === 'r', sz = (red ? 44 : this.glintKind === 's' ? 16 : 32) * (0.6 + Math.sin(k * Math.PI) * 0.7);
      // también en el cuerpo: un aura del color del aviso (se ve aunque la hoja quede sobre la luna o sobre el otro luchador)
      if (this.glintKind !== 's') { var bn = this.toWorld(this.pose.neck), bh = this.toWorld(this.pose.hip); g.save(); g.globalAlpha = 0.28 * Math.sin(k * Math.PI); g.fillStyle = red ? '#ff3a46' : '#fff4dc'; g.beginPath(); g.ellipse((bn[0] + bh[0]) / 2, (bn[1] + bh[1]) / 2, 30 * this.C.scale, 56 * this.C.scale, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      g.save(); g.translate(px, py); g.rotate(k * 1.2);
      g.fillStyle = red ? 'rgba(230,40,50,0.95)' : 'rgba(255,250,235,0.95)';
      g.beginPath();
      g.moveTo(0, -sz); g.lineTo(sz * 0.14, -sz * 0.14); g.lineTo(sz, 0); g.lineTo(sz * 0.14, sz * 0.14);
      g.lineTo(0, sz); g.lineTo(-sz * 0.14, sz * 0.14); g.lineTo(-sz, 0); g.lineTo(-sz * 0.14, -sz * 0.14); g.closePath(); g.fill();
      // halo barato (sin degradado nuevo cada cuadro)
      g.fillStyle = red ? 'rgba(255,90,90,0.22)' : 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(0, 0, sz * 0.9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, 0, sz * 0.45, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // segundo destello (momento del parry): anillo que se cierra alrededor del cuerpo
    if (this.glint2 > 0) { var g2n = this.toWorld(this.pose.neck), g2h = this.toWorld(this.pose.hip), g2k = this.glint2 / 0.2; g.save(); g.globalAlpha = g2k; g.strokeStyle = this.glintKind === 'r' ? '#ff4a55' : '#fffaf0'; g.lineWidth = 3; g.beginPath(); g.ellipse((g2n[0] + g2h[0]) / 2, (g2n[1] + g2h[1]) / 2, (26 + 30 * g2k) * this.C.scale, (50 + 40 * g2k) * this.C.scale, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
    // guardia rota: anillo carmesí que late
    if (this.state === 'broken') {
      var hd = this.toWorld(this.pose.head), pul = (this.time * 2.2) % 1;
      g.strokeStyle = 'rgba(196,36,47,' + (1 - pul) + ')'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(hd[0], hd[1], 14 + pul * 26, 0, Math.PI * 2); g.stroke();
    }
    // furia: ojos rojos encendidos
    if (this.rage && this.state !== 'dead') {
      var hr = this.toWorld(this.pose.head);
      g.fillStyle = 'rgba(235,50,50,' + (0.6 + Math.sin(this.time * 9) * 0.3) + ')'; g.beginPath(); g.arc(hr[0] + 5 * this.face, hr[1] - 2, 2.6, 0, Math.PI * 2); g.fill();
    }
  };

  // máscara blanca de Kage (se ve aun en la oscuridad)
  Fighter.prototype.drawMask = function (g) {
    if (this.C.build !== 'mask' || this.sliced) return;
    var hd = this.toWorld(this.pose.head), f = this.face, sc = this.C.scale;
    g.save(); g.fillStyle = this.flash > 0 ? '#ffffff' : this.C.accent;
    g.beginPath(); g.ellipse(hd[0] + 3 * f, hd[1] + 1, 7 * sc, 9.5 * sc, 0.15 * f, 0, Math.PI * 2); g.fill();
    g.fillStyle = D.INK;
    g.beginPath(); g.ellipse(hd[0] + 1 * f, hd[1] - 2, 1.4, 2.6, 0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(hd[0] + 6 * f, hd[1] - 2, 1.4, 2.6, -0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = D.CRIMSON; g.fillRect(hd[0] + 2 * f - 2, hd[1] + 5, 5, 1.5);
    g.restore();
  };
  Fighter.prototype.drawGlint = function (g) {
    if (this.glint <= 0) return;
    var b = this.bladeWorld(), k = this.glint / 0.45;
    var px = b.h[0] + Math.cos(b.ang) * b.len * 0.85, py = b.h[1] + Math.sin(b.ang) * b.len * 0.85;
    var red = this.glintKind === 'r', sz = (red ? 26 : this.glintKind === 's' ? 10 : 18) * (0.6 + Math.sin(k * Math.PI) * 0.7);
    if (red && (!D.Settings || D.Settings.cues !== false)) {
      // aviso con forma para daltonismo: un «!» dentro de un rombo sobre la cabeza
      var hx = this.x, hy = this.y - 150 * this.C.scale;
      g.save(); g.globalAlpha = Math.min(1, k * 3); g.fillStyle = '#fff6e6'; g.strokeStyle = '#050508'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(hx, hy - 13); g.lineTo(hx + 11, hy); g.lineTo(hx, hy + 13); g.lineTo(hx - 11, hy); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#050508'; g.fillRect(hx - 1.5, hy - 7, 3, 9); g.fillRect(hx - 1.5, hy + 4, 3, 3); g.restore();
    }
  };

  Fighter.prototype.drawTrail = function (g) {
    var tr = this.trail;
    if (tr.length < 2) return;
    // una sola pincelada curva: gruesa al centro, punta fina en los extremos y se desvanece hacia atrás
    // solo la parte más reciente (≈0,1 s): una estela fina que se apaga rápido
    tr = tr.filter(function (q) { return q.age < 0.075; }); if (tr.length < 2) return;
    var n = tr.length, last = tr[n - 1], life = clamp(1 - last.age / 0.075, 0, 1); if (life <= 0) return;
    var col = (this.move && this.move.special) ? 'rgba(196,36,47,' : this.cosTrail ? this.cosTrail : 'rgba(255,248,232,', amax = (this.move && this.move.special) ? 0.6 : this.cosTrail ? 0.5 : 0.42;
    var out = [], inn = [], i;
    for (i = 0; i < n; i++) { var p = tr[i], u = n > 1 ? i / (n - 1) : 1, wv = 0.03 + Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.3; out.push([p.tx, p.ty]); inn.push([p.tx + (p.mx - p.tx) * wv, p.ty + (p.my - p.ty) * wv]); }
    g.save(); g.beginPath(); g.moveTo(out[0][0], out[0][1]);
    for (i = 1; i < n - 1; i++) g.quadraticCurveTo(out[i][0], out[i][1], (out[i][0] + out[i + 1][0]) / 2, (out[i][1] + out[i + 1][1]) / 2);
    g.lineTo(out[n - 1][0], out[n - 1][1]); g.lineTo(inn[n - 1][0], inn[n - 1][1]);
    for (i = n - 2; i > 0; i--) g.quadraticCurveTo(inn[i][0], inn[i][1], (inn[i][0] + inn[i - 1][0]) / 2, (inn[i][1] + inn[i - 1][1]) / 2);
    g.lineTo(inn[0][0], inn[0][1]); g.closePath();
    var gr = g.createLinearGradient(out[0][0], out[0][1], out[n - 1][0], out[n - 1][1]);
    gr.addColorStop(0, col + '0)'); gr.addColorStop(0.55, col + (amax * 0.55 * life).toFixed(3) + ')'); gr.addColorStop(1, col + (amax * life).toFixed(3) + ')');
    g.fillStyle = gr; g.fill();
    g.restore();
  };

  Fighter.prototype.drawBody = function (g, color, off) {
    var P0 = this.pose, f = this.face, self = this, sc = this.C.scale;
    function w(pt) { var r = self.toWorld(pt); return [r[0] + off[0], r[1] + off[1]]; }
    var big = this.C.build === 'horns' || this.C.build === 'giant';
    var hip = w(P0.hip), neck = w(P0.neck), head = w(P0.head);
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
    var bk = this.C.bulk || 1;
    var L1 = (big ? 15 : 12) * sc * bk, L2 = (big ? 10 : 8) * sc * bk;
    limb(g, hip, w(P0.kB), w(P0.fB), L1, L2);
    limb(g, hip, w(P0.kF), w(P0.fF), L1, L2);
    [P0.fB, P0.fF].forEach(function (ft) { var p = w(ft); g.beginPath(); g.ellipse(p[0] + 4 * f * sc, p[1] - 2, (big ? 10 : 8) * sc, 3.5 * sc, self.rot, 0, Math.PI * 2); g.fill(); });
    var sw = (big ? 20 : 13) * sc * bk, hw = (big ? 15 : 11) * sc * bk;
    // torso como cuadrilátero entre hombros y cadera (perpendicular a la columna)
    var dx = neck[0] - hip[0], dy = neck[1] - hip[1], dl = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / dl, ny = dx / dl;
    g.beginPath();
    g.moveTo(neck[0] + nx * sw, neck[1] + ny * sw + 4); g.lineTo(neck[0] - nx * sw, neck[1] - ny * sw + 4);
    g.lineTo(hip[0] - nx * hw, hip[1] - ny * hw); g.lineTo(hip[0] + nx * hw, hip[1] + ny * hw); g.closePath(); g.fill();
    // faldón que cae de la cintura
    var flap = Math.sin(this.time * 6) * 2;
    g.beginPath();
    g.moveTo(hip[0] + nx * (hw + 2) - dx / dl * 6, hip[1] + ny * (hw + 2) - dy / dl * 6);
    g.lineTo(hip[0] - nx * (hw + 2) - dx / dl * 6, hip[1] - ny * (hw + 2) - dy / dl * 6);
    g.lineTo(hip[0] - nx * (hw + 10) - dx / dl * -26 + flap, hip[1] - ny * (hw + 6) + 24 * sc);
    g.lineTo(hip[0] + nx * (hw + 8) - dx / dl * -26 + flap, hip[1] + ny * (hw + 6) + 26 * sc);
    g.closePath(); g.fill();
    // brazo de atrás
    limb(g, [neck[0] + (6 * f) * sc, neck[1] + 8 * sc], w(P0.eB), w(P0.hB), (big ? 10 : 8) * sc, (big ? 8 : 6) * sc);
    // cabeza
    var hr = (big ? 13 : 11) * sc;
    g.beginPath(); g.arc(head[0], head[1], hr, 0, Math.PI * 2); g.fill();
    if (this.C.build === 'giant') {
      // sombrero de paja ancho, barba y hombreras de piel
      g.beginPath(); g.moveTo(head[0] - 30 * sc, head[1] - 4 * sc); g.quadraticCurveTo(head[0], head[1] - 30 * sc, head[0] + 30 * sc, head[1] - 4 * sc); g.lineTo(head[0] + 24 * sc, head[1] - 1 * sc); g.lineTo(head[0] - 24 * sc, head[1] - 1 * sc); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(head[0] - 6 * f * sc, head[1] + 4 * sc); g.quadraticCurveTo(head[0] + 6 * f * sc, head[1] + 22 * sc, head[0] + 14 * f * sc, head[1] + 6 * sc); g.closePath(); g.fill();
      var gs1 = [neck[0] + nx * (sw - 2), neck[1] + ny * (sw - 2) + 6], gs2 = [neck[0] - nx * (sw - 2), neck[1] - ny * (sw - 2) + 6];
      g.beginPath(); g.ellipse(gs1[0], gs1[1], 14 * sc, 9 * sc, 0.3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(gs2[0], gs2[1], 14 * sc, 9 * sc, -0.3, 0, Math.PI * 2); g.fill();
    } else if (big) {
      g.lineWidth = 5 * sc;
      g.beginPath(); g.moveTo(head[0] - 8 * sc, head[1] - 8 * sc); g.quadraticCurveTo(head[0] - 26 * sc, head[1] - 20 * sc, head[0] - 18 * sc, head[1] - 40 * sc); g.stroke();
      g.beginPath(); g.moveTo(head[0] + 8 * sc, head[1] - 8 * sc); g.quadraticCurveTo(head[0] + 26 * sc, head[1] - 20 * sc, head[0] + 18 * sc, head[1] - 40 * sc); g.stroke();
      g.lineWidth = 3 * sc;
      g.beginPath(); g.moveTo(head[0] - 15 * sc, head[1] + 2 * sc); g.lineTo(head[0] + 15 * sc, head[1] + 2 * sc); g.stroke();
      var sh1 = [neck[0] + nx * (sw - 2), neck[1] + ny * (sw - 2) + 8], sh2 = [neck[0] - nx * (sw - 2), neck[1] - ny * (sw - 2) + 8];
      g.beginPath(); g.ellipse(sh1[0], sh1[1], 11 * sc, 7 * sc, 0.3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(sh2[0], sh2[1], 11 * sc, 7 * sc, -0.3, 0, Math.PI * 2); g.fill();
    } else if (this.C.build === 'crane') {
      // moño alto
      g.beginPath(); g.arc(head[0] - 6 * f * sc, head[1] - 10 * sc, 5.5 * sc, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2; g.beginPath(); g.moveTo(head[0] - 14 * f * sc, head[1] - 16 * sc); g.lineTo(head[0] + 4 * f * sc, head[1] - 7 * sc); g.stroke();
    } else if (this.C.build === 'spear') {
      // capucha redonda con visera
      g.beginPath(); g.ellipse(head[0] - 2 * f, head[1] - 3, 15 * sc, 11 * sc, 0, Math.PI, 0); g.fill();
      g.beginPath(); g.moveTo(head[0] - 16 * f * sc, head[1]); g.lineTo(head[0] + 18 * f * sc, head[1] - 2); g.lineTo(head[0] + 6 * f, head[1] + 3); g.closePath(); g.fill();
    } else if (this.C.build === 'mask') {
      g.beginPath(); g.moveTo(head[0] - 14 * f, head[1] + 8); g.quadraticCurveTo(head[0] - 4 * f, head[1] - 26, head[0] + 10 * f, head[1] - 10); g.lineTo(head[0] + 4 * f, head[1] + 6); g.closePath(); g.fill();
    } else if (this.C.build === 'twin') {
      // bandana atada con nudo atrás y pelo en punta
      g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(head[0] - 11 * sc, head[1] - 3 * sc); g.lineTo(head[0] + 11 * sc, head[1] - 5 * sc); g.stroke();
      for (var sp2 = 0; sp2 < 3; sp2++) { g.beginPath(); g.moveTo(head[0] - (2 + sp2 * 5) * f * sc, head[1] - 9 * sc); g.lineTo(head[0] - (6 + sp2 * 6) * f * sc, head[1] - (20 - sp2 * 3) * sc); g.lineTo(head[0] - (sp2 * 5 - 3) * f * sc, head[1] - 10 * sc); g.closePath(); g.fill(); }
    } else if (this.C.build === 'fan') {
      // moño con dos horquillas largas
      g.beginPath(); g.ellipse(head[0] - 6 * f * sc, head[1] - 9 * sc, 9 * sc, 6 * sc, -0.4 * f, 0, Math.PI * 2); g.fill();
      g.lineWidth = 1.6 * sc; g.beginPath(); g.moveTo(head[0] - 18 * f * sc, head[1] - 20 * sc); g.lineTo(head[0] + 2 * f * sc, head[1] - 4 * sc); g.moveTo(head[0] - 20 * f * sc, head[1] - 13 * sc); g.lineTo(head[0] + 4 * f * sc, head[1] - 9 * sc); g.stroke();
      if (color === D.INK && this.C.accent) { g.fillStyle = this.C.accent; g.beginPath(); g.arc(head[0] - 19 * f * sc, head[1] - 20 * sc, 2.4 * sc, 0, Math.PI * 2); g.fill(); g.fillStyle = color; }
    } else if (this.C.build === 'master') {
      // moño bajo y frente alta
      g.beginPath(); g.arc(head[0] - 10 * f * sc, head[1] - 4 * sc, 6 * sc, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2; g.beginPath(); g.moveTo(head[0] - 18 * f * sc, head[1] - 9 * sc); g.lineTo(head[0] - 3 * f * sc, head[1] + 1 * sc); g.stroke();
    } else {
      g.beginPath(); g.moveTo(head[0] + 9 * f, head[1] - 8); g.quadraticCurveTo(head[0] - 6 * f, head[1] - 20, head[0] - 26 * f, head[1] - 4 + Math.sin(this.time * 7) * 2);
      g.lineTo(head[0] - 6 * f, head[1] + 10); g.closePath(); g.fill();
    }
    if (this.C.armor && !big) {
      // hombreras de armadura en capas, siguiendo el torso
      var ux = -dx / dl, uy = -dy / dl, aa = Math.atan2(ny, nx);
      [1, -1].forEach(function (sd) { for (var al = 0; al < 3; al++) { var k0 = 6 + al * 5 * sc; g.beginPath(); g.ellipse(neck[0] + sd * nx * (sw + 2) + ux * k0, neck[1] + sd * ny * (sw + 2) + uy * k0, (12 - al * 1.5) * sc, 4 * sc, aa, 0, Math.PI * 2); g.fill(); } });
    }
    if (this.cosDeco || this.C.deco) this.drawDeco(g, head, neck, f, sc, color);
    // arma
    if (this.disarmT > 0) { limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), (big ? 10 : 8) * sc, (big ? 8 : 6) * sc); g.restore(); return; }
    var h = w(P0.hF), ang = this.bladeAngle(), len = this.C.blade * sc * (this.cosBlade ? this.cosBlade.len : 1);
    var tip = [h[0] + Math.cos(ang) * len, h[1] + Math.sin(ang) * len];
    var wp = this.C.weapon, ca2 = Math.cos(ang), sa2 = Math.sin(ang), pnx = -sa2, pny = ca2;
    if (wp === 'staff' || wp === 'naginata') {
      var bk = len * 0.55; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(h[0] - ca2 * bk, h[1] - sa2 * bk); g.lineTo(tip[0], tip[1]); g.stroke();
      if (wp === 'naginata') {
        var nb = tip[0] - ca2 * 4 * sc, nby = tip[1] - sa2 * 4 * sc, sd = f > 0 ? 1 : -1;
        g.beginPath(); g.moveTo(nb + pnx * 3 * sc * sd, nby + pny * 3 * sc * sd); g.quadraticCurveTo(nb + ca2 * 22 * sc + pnx * 12 * sc * sd, nby + sa2 * 22 * sc + pny * 12 * sc * sd, nb + ca2 * 34 * sc + pnx * 2 * sc * sd, nby + sa2 * 34 * sc + pny * 2 * sc * sd);
        g.lineTo(nb + ca2 * 4 * sc - pnx * 2 * sc * sd, nby + sa2 * 4 * sc - pny * 2 * sc * sd); g.closePath(); g.fill();
      } else { g.lineWidth = 6 * sc; g.beginPath(); g.moveTo(tip[0] - ca2 * 8 * sc, tip[1] - sa2 * 8 * sc); g.lineTo(tip[0], tip[1]); g.stroke(); }
      if (color === D.INK && this.C.accent) { g.strokeStyle = this.C.accent; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(h[0] - ca2 * (bk - 6), h[1] - sa2 * (bk - 6)); g.lineTo(h[0] - ca2 * (bk - 14), h[1] - sa2 * (bk - 14)); g.stroke(); g.strokeStyle = color; }
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), 8 * sc, 6 * sc);
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eB), [h[0] - ca2 * 24 * sc, h[1] - sa2 * 24 * sc], 7 * sc, 5 * sc);
      g.restore(); return;
    }
    if (wp === 'sickle') {
      // hoz con cadena (kusarigama): mango corto, hoja curva y cadena que cuelga a la otra mano
      var sl = len * 0.55, se = [h[0] + ca2 * sl, h[1] + sa2 * sl], sd2 = f > 0 ? 1 : -1;
      g.lineWidth = 3.5 * sc; g.beginPath(); g.moveTo(h[0] - ca2 * 6 * sc, h[1] - sa2 * 6 * sc); g.lineTo(se[0], se[1]); g.stroke();
      g.beginPath(); g.moveTo(se[0], se[1]); g.quadraticCurveTo(se[0] + pnx * 26 * sc * sd2 + ca2 * 6 * sc, se[1] + pny * 26 * sc * sd2 + sa2 * 6 * sc, se[0] + pnx * 30 * sc * sd2 - ca2 * 14 * sc, se[1] + pny * 30 * sc * sd2 - sa2 * 14 * sc);
      g.quadraticCurveTo(se[0] + pnx * 16 * sc * sd2, se[1] + pny * 16 * sc * sd2, se[0], se[1] + 2); g.fill();
      var hbk = w(P0.hB); g.lineWidth = 1.2 * sc; g.beginPath(); g.moveTo(h[0], h[1]); g.quadraticCurveTo((h[0] + hbk[0]) / 2, Math.max(h[1], hbk[1]) + 26 * sc + Math.sin(this.time * 5) * 4, hbk[0], hbk[1]); g.stroke();
      g.beginPath(); g.arc(hbk[0], hbk[1] + 4 * sc, 4 * sc, 0, Math.PI * 2); g.fill();
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), 8 * sc, 6 * sc);
      g.restore(); return;
    }
    if (wp === 'axe') {
      // mango largo y hoja de media luna
      var back2 = 30 * sc; g.lineWidth = 5 * sc; g.beginPath(); g.moveTo(h[0] - ca2 * back2, h[1] - sa2 * back2); g.lineTo(tip[0], tip[1]); g.stroke();
      var ax = tip[0] - ca2 * 16 * sc, ay = tip[1] - sa2 * 16 * sc, side = f > 0 ? 1 : -1;
      g.beginPath(); g.moveTo(ax + pnx * 4 * sc * side, ay + pny * 4 * sc * side);
      g.quadraticCurveTo(ax + pnx * 40 * sc * side + ca2 * 14 * sc, ay + pny * 40 * sc * side + sa2 * 14 * sc, ax + pnx * 30 * sc * side + ca2 * 30 * sc, ay + pny * 30 * sc * side + sa2 * 30 * sc);
      g.quadraticCurveTo(ax + pnx * 18 * sc * side + ca2 * 12 * sc, ay + pny * 18 * sc * side + sa2 * 12 * sc, ax + pnx * 4 * sc * side + ca2 * 22 * sc, ay + pny * 4 * sc * side + sa2 * 22 * sc);
      g.closePath(); g.fill();
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), 11 * sc, 9 * sc);
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eB), [h[0] - ca2 * 18 * sc, h[1] - sa2 * 18 * sc], 10 * sc, 8 * sc);
      g.restore(); return;
    }
    if (wp === 'fan') {
      // abanico de acero: varillas abiertas en semicírculo
      var r0 = len, a0 = ang - 0.95, a1 = ang + 0.95;
      g.beginPath(); g.moveTo(h[0], h[1]); g.arc(h[0], h[1], r0, a0, a1); g.closePath(); g.fill();
      if (color === D.INK) {
        g.strokeStyle = 'rgba(239,228,204,0.35)'; g.lineWidth = 1;
        for (var rb = 0; rb <= 6; rb++) { var aa = a0 + (a1 - a0) * rb / 6; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(h[0] + Math.cos(aa) * r0, h[1] + Math.sin(aa) * r0); g.stroke(); }
        g.strokeStyle = this.C.accent || D.CRIMSON; g.lineWidth = 2; g.beginPath(); g.arc(h[0], h[1], r0 - 2, a0, a1); g.stroke();
        g.strokeStyle = color;
      }
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), 7 * sc, 5.5 * sc);
      g.restore(); return;
    }
    if (wp === 'twin') {
      // segunda hoja corta en la mano de atrás
      var hb2 = w(P0.hB), ang2 = ang + 0.9 * (f > 0 ? 1 : -1), l2 = len * 0.92, tip2 = [hb2[0] + Math.cos(ang2) * l2, hb2[1] + Math.sin(ang2) * l2];
      g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(hb2[0] - Math.cos(ang2) * 10 * sc, hb2[1] - Math.sin(ang2) * 10 * sc); g.lineTo(hb2[0], hb2[1]); g.stroke();
      var b2x = -Math.sin(ang2), b2y = Math.cos(ang2);
      g.beginPath(); g.moveTo(hb2[0] + b2x * 2, hb2[1] + b2y * 2); g.quadraticCurveTo(hb2[0] + Math.cos(ang2) * l2 * 0.55 + b2x * 5, hb2[1] + Math.sin(ang2) * l2 * 0.55 + b2y * 5, tip2[0], tip2[1]);
      g.lineTo(hb2[0] - b2x * 1.5, hb2[1] - b2y * 1.5); g.closePath(); g.fill();
    }
    if (this.C.weapon === 'spear') {
      var ca = Math.cos(ang), sa = Math.sin(ang), back = 46 * sc;
      g.lineWidth = 3.2 * sc; g.beginPath(); g.moveTo(h[0] - ca * back, h[1] - sa * back); g.lineTo(tip[0] - ca * 18 * sc, tip[1] - sa * 18 * sc); g.stroke();
      var bx = tip[0] - ca * 20 * sc, by = tip[1] - sa * 20 * sc, nnx = -sa, nny = ca;
      g.beginPath(); g.moveTo(bx + nnx * 4.5 * sc, by + nny * 4.5 * sc); g.quadraticCurveTo(tip[0] - ca * 8 * sc + nnx * 5 * sc, tip[1] - sa * 8 * sc + nny * 5 * sc, tip[0], tip[1]);
      g.quadraticCurveTo(tip[0] - ca * 8 * sc - nnx * 5 * sc, tip[1] - sa * 8 * sc - nny * 5 * sc, bx - nnx * 4.5 * sc, by - nny * 4.5 * sc); g.closePath(); g.fill();
      if (color === D.INK && this.C.accent) {
        g.strokeStyle = this.C.accent; g.lineWidth = 2;
        for (var q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - ca * 10 + nnx * q * 4 + Math.sin(this.time * 9 + q) * 2, by - sa * 10 + nny * q * 4 + 6); g.stroke(); }
        g.strokeStyle = color;
      }
      limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), 8 * sc, 6 * sc);
      g.restore();
      return;
    }
    g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(h[0] - Math.cos(ang) * 16 * sc, h[1] - Math.sin(ang) * 16 * sc); g.lineTo(h[0], h[1]); g.stroke();
    g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(h[0] - Math.sin(ang) * 6 * sc, h[1] + Math.cos(ang) * 6 * sc); g.lineTo(h[0] + Math.sin(ang) * 6 * sc, h[1] - Math.cos(ang) * 6 * sc); g.stroke();
    var bnx = -Math.sin(ang), bny = Math.cos(ang), curve = (big ? 7 : 6) * (f > 0 ? 1 : -1);
    g.beginPath(); g.moveTo(h[0] + bnx * 2.4, h[1] + bny * 2.4);
    g.quadraticCurveTo(h[0] + Math.cos(ang) * len * 0.55 + bnx * (curve + 2), h[1] + Math.sin(ang) * len * 0.55 + bny * (curve + 2), tip[0], tip[1]);
    g.quadraticCurveTo(h[0] + Math.cos(ang) * len * 0.55 + bnx * (curve - 2.5), h[1] + Math.sin(ang) * len * 0.55 + bny * (curve - 2.5), h[0] - bnx * 1.6, h[1] - bny * 1.6);
    g.closePath(); g.fill();
    if (this.cosBlade && this.cosBlade.edge && color !== D.RIM && color !== '#fff6e6') {
      g.strokeStyle = this.cosBlade.edge; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(h[0] + bnx * 2.4, h[1] + bny * 2.4);
      g.quadraticCurveTo(h[0] + Math.cos(ang) * len * 0.55 + bnx * (curve + 2), h[1] + Math.sin(ang) * len * 0.55 + bny * (curve + 2), tip[0], tip[1]); g.stroke();
      g.strokeStyle = color;
    }
    // brazo de adelante
    limb(g, [neck[0] + 2 * f * sc, neck[1] + 8 * sc], w(P0.eF), w(P0.hF), (big ? 10 : 8) * sc, (big ? 8 : 6) * sc);
    g.restore();
  };
  Fighter.prototype.drawHair = function (g, w0, w1, col, tear) {
    var h = this.C.hair; if (h === 'none') return;
    var hw = HAIR_W[h]; this.scarf.draw(g, hw ? hw[0] : w0, hw ? hw[1] : w1, col, tear);
    if (h === 'braid' && this.scarf.p.length > 3) { var p = this.scarf.p, e = p[p.length - 1]; g.fillStyle = this.C.accent || col; g.beginPath(); g.arc(e.x, e.y, 3, 0, Math.PI * 2); g.fill(); }
  };
  Fighter.prototype.drawDeco = function (g, head, neck, f, sc, color) {
    var dc = this.cosDeco || this.C.deco, ink = color, acc = this.cosScarf || this.C.accent || D.CRIMSON, tint = color === D.INK || color === this.C.ink;
    g.save(); g.fillStyle = ink; g.strokeStyle = ink;
    var dl = this._decoSorted && this._decoSrc === dc ? this._decoSorted : (this._decoSrc = dc, this._decoSorted = (Array.isArray(dc) ? dc : [dc]).slice().sort(function (a, b) { return (a === 'oni' ? 1 : 0) - (b === 'oni' ? 1 : 0); }));
    dl.forEach(function (d) {
      if (d === 'kasa') { g.beginPath(); g.moveTo(head[0] - 24 * sc, head[1] - 2 * sc); g.lineTo(head[0] + 2 * f * sc, head[1] - 24 * sc); g.lineTo(head[0] + 24 * sc, head[1] - 2 * sc); g.closePath(); g.fill(); }
      else if (d === 'kabuto') {
        g.beginPath(); g.ellipse(head[0], head[1] - 4 * sc, 15 * sc, 12 * sc, 0, Math.PI, 0); g.fill();
        g.beginPath(); g.moveTo(head[0] - 17 * sc, head[1] - 2 * sc); g.lineTo(head[0] - 22 * sc, head[1] + 8 * sc); g.lineTo(head[0] + 22 * sc, head[1] + 8 * sc); g.lineTo(head[0] + 17 * sc, head[1] - 2 * sc); g.closePath(); g.fill();
        if (tint) { g.strokeStyle = '#d8c48a'; g.lineWidth = 2.5 * sc; g.beginPath(); g.moveTo(head[0] - 14 * sc, head[1] - 26 * sc); g.quadraticCurveTo(head[0], head[1] - 10 * sc, head[0] + 14 * sc, head[1] - 26 * sc); g.stroke(); g.strokeStyle = ink; }
      }
      else if (d === 'oni') {
        if (tint) { g.fillStyle = acc; g.beginPath(); g.ellipse(head[0] + 3 * f * sc, head[1] + 1 * sc, 8 * sc, 10 * sc, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#050508'; g.fillRect(head[0] + 1 * f * sc - 1, head[1] - 3 * sc, 3, 2); g.fillRect(head[0] + 6 * f * sc - 1, head[1] - 3 * sc, 3, 2); g.fillRect(head[0] + 1 * f * sc, head[1] + 5 * sc, 6 * sc * f, 1.5); g.fillStyle = ink; }
        g.beginPath(); g.moveTo(head[0] - 6 * sc, head[1] - 9 * sc); g.lineTo(head[0] - 10 * sc, head[1] - 22 * sc); g.lineTo(head[0] - 2 * sc, head[1] - 11 * sc); g.fill();
        g.beginPath(); g.moveTo(head[0] + 6 * sc, head[1] - 9 * sc); g.lineTo(head[0] + 10 * sc, head[1] - 22 * sc); g.lineTo(head[0] + 2 * sc, head[1] - 11 * sc); g.fill();
      }
      else if (d === 'cloth') { if (tint) { g.fillStyle = acc; g.fillRect(head[0] - 4 * f * sc - 6 * sc, head[1] + 1 * sc, 18 * sc, 6 * sc); g.fillStyle = ink; } }
      else if (d === 'beads') { if (tint) { g.fillStyle = '#d8c48a'; for (var bi = 0; bi < 7; bi++) { g.beginPath(); g.arc(neck[0] + (bi - 3) * 4 * sc, neck[1] + 6 * sc + Math.abs(bi - 3) * -1.5 * sc + 4 * sc, 2 * sc, 0, 7); g.fill(); } g.fillStyle = ink; } }
      else if (d === 'ponytail') { g.lineWidth = 5 * sc; g.beginPath(); g.moveTo(head[0] - 8 * f * sc, head[1] - 6 * sc); g.quadraticCurveTo(head[0] - 24 * f * sc, head[1] - 4 * sc, head[0] - 26 * f * sc, head[1] + 16 * sc); g.stroke(); }
      else if (d === 'longhair') { g.beginPath(); g.moveTo(head[0] - 10 * f * sc, head[1] - 8 * sc); g.quadraticCurveTo(head[0] - 22 * f * sc, head[1] + 12 * sc, head[0] - 16 * f * sc, head[1] + 34 * sc); g.lineTo(head[0] - 4 * f * sc, head[1] + 6 * sc); g.closePath(); g.fill(); }
      else if (d === 'headband') { if (tint) { g.strokeStyle = acc; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(head[0] - 11 * sc, head[1] - 4 * sc); g.lineTo(head[0] + 11 * sc, head[1] - 5 * sc); g.stroke(); g.beginPath(); g.moveTo(head[0] - 10 * f * sc, head[1] - 4 * sc); g.lineTo(head[0] - 22 * f * sc, head[1] + 2 * sc); g.stroke(); g.strokeStyle = ink; } }
      else if (d === 'feather') { if (tint) { g.strokeStyle = acc; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(head[0] - 4 * f * sc, head[1] - 10 * sc); g.quadraticCurveTo(head[0] - 18 * f * sc, head[1] - 30 * sc, head[0] - 30 * f * sc, head[1] - 26 * sc); g.stroke(); g.strokeStyle = ink; } }
      else if (d === 'topknot') { g.beginPath(); g.arc(head[0] - 2 * f * sc, head[1] - 13 * sc, 4.5 * sc, 0, 7); g.fill(); }
      else if (d === 'bandage') { if (tint) { g.strokeStyle = '#e8e2d4'; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(head[0] - 9 * sc, head[1] - 6 * sc); g.lineTo(head[0] + 9 * sc, head[1] + 2 * sc); g.stroke(); g.strokeStyle = ink; } }
    });
    g.restore();
  };
  function limb(g, a, b, c, w1, w2) {
    g.lineWidth = w1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.lineWidth = w2; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke();
  }
})();
