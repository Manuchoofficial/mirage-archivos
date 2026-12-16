// Partida: cámara, golpes, sangre, cinemáticas, interfaz, menús y bucle principal.
(function () {
  var W = D.W, H = D.H, G = D.GROUND, clamp = D.clamp, lerp = D.lerp;
  var canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  var scale = 1, offX = 0, offY = 0, dpr = 1;

  // ---------- ajustes e idioma ----------
  var NL = (navigator.language || 'es').toLowerCase().slice(0, 2);
  var S = D.Settings = { gore: false, progress: 0, best: {}, diff: 0, lang: NL === 'es' ? 'es' : 'en', xl: ['pt', 'fr', 'de', 'ja'].indexOf(NL) >= 0 ? NL : null };
  try { var sv = JSON.parse(localStorage.getItem('usc.settings') || '{}'); if (sv && typeof sv === 'object' && !Array.isArray(sv)) for (var k in sv) { if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && Object.prototype.hasOwnProperty.call(sv, k)) S[k] = sv[k]; } } catch (e) {}
  // un guardado roto o editado a mano nunca debe trabar el juego
  function devId() { var d = null; try { d = localStorage.getItem('usc.dev'); if (!d || !/^[a-z0-9]{6,16}$/.test(d)) { d = Math.random().toString(36).slice(2, 12) || 'dev0000'; localStorage.setItem('usc.dev', d); } } catch (e) { d = 'local'; } return d; }
  function sumCoins() { var a = 0, b = 0, k; for (k in S.earnBy) a += S.earnBy[k]; for (k in S.spentBy) b += S.spentBy[k]; S.earned = a; S.spent = b; S.coins = Math.max(0, a - b); }
  // antes de sumar o gastar, toma el valor más nuevo guardado (otra pestaña pudo cambiarlo): así dos pestañas no se pisan las monedas
  function freshC(k, d) { try { var cv = JSON.parse(localStorage.getItem('usc.settings') || '{}'), v = cv && cv[k] && +cv[k][d]; if (isFinite(v) && v > (S[k][d] || 0)) S[k][d] = Math.floor(v); } catch (e) {} }
  function earnC(n) { var d = devId(); S.earnBy = S.earnBy || {}; freshC('earnBy', d); S.earnBy[d] = (S.earnBy[d] || 0) + n; sumCoins(); }
  function spendC(n) { var d = devId(); S.spentBy = S.spentBy || {}; freshC('spentBy', d); S.spentBy[d] = (S.spentBy[d] || 0) + n; sumCoins(); }
  function cleanSave() {
    S.progress = Math.max(0, Math.min(6, Math.floor(+S.progress) || 0));
    if (!S.levels || typeof S.levels !== 'object' || Array.isArray(S.levels)) S.levels = {};
    Object.keys(S.levels).forEach(function (k) { if (!/^[0-6]$/.test(k)) delete S.levels[k]; else S.levels[k] = Math.max(0, Math.min(10, Math.floor(+S.levels[k]) || 0)); });
    ['best', 'beaten', 'met', 'medals', 'records', 'usage', 'seenChars'].forEach(function (k) { if (S[k] !== undefined && (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k]))) S[k] = {}; });
    ['volSfx', 'volMusic'].forEach(function (k) { if (S[k] !== undefined) S[k] = isFinite(S[k]) ? Math.max(0, Math.min(1, +S[k])) : 1; });
    S.diff = [0, 1, 2].indexOf(S.diff) >= 0 ? S.diff : 0;
    ['vsWins', 'streak', 'bestStreak'].forEach(function (k) { if (S[k] !== undefined) S[k] = Math.max(0, Math.min(1e6, Math.floor(+S[k]) || 0)); });
    ['coins', 'league', 'playT', 'loseRow', 'earned', 'spent'].forEach(function (k) { if (S[k] !== undefined) S[k] = Math.max(0, Math.min(1e8, Math.floor(+S[k]) || 0)); });
    // monedas = ganadas − gastadas (así juntar dos aparatos no devuelve lo gastado)
    ['earnBy', 'spentBy'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; Object.keys(S[k]).forEach(function (d) { var v = Math.floor(+S[k][d]); if (!/^[a-z0-9]{1,16}$/i.test(d) || !(v >= 0)) delete S[k][d]; else S[k][d] = Math.min(1e8, v); }); });
    var dv = devId(); if (!Object.keys(S.earnBy).length) { S.earnBy[dv] = S.earned !== undefined ? S.earned : (S.coins || 0); S.spentBy[dv] = S.spent || 0; }
    sumCoins(); var dif = (S.coins || 0) - (S.earned - S.spent); if (dif) { if (dif > 0) S.earnBy[dv] = (S.earnBy[dv] || 0) + dif; else S.spentBy[dv] = (S.spentBy[dv] || 0) - dif; sumCoins(); }
    ['stats', 'ach', 'chal', 'techs', 'dailyPaid'].forEach(function (k) { if (S[k] !== undefined && (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k]))) S[k] = {}; });
    if (S.stats) for (var sk0 in S.stats) S.stats[sk0] = Math.max(0, Math.floor(+S.stats[sk0]) || 0);
    if (S.adDay && !(S.adDay && isFinite(S.adDay.d) && isFinite(S.adDay.n))) delete S.adDay;
    if (S.lostTo !== undefined && (!S.lostTo || typeof S.lostTo !== 'object' || Array.isArray(S.lostTo))) S.lostTo = {}; if (S.lostTo) Object.keys(S.lostTo).forEach(function (k) { var v = Math.floor(+S.lostTo[k]); if (!(v >= 0)) delete S.lostTo[k]; else S.lostTo[k] = Math.min(9999, v); });
    if (S.week && !(typeof S.week === 'object' && isFinite(S.week.k) && isFinite(S.week.n))) delete S.week; else if (S.week) { S.week.n = Math.max(0, Math.min(999, Math.floor(S.week.n))); S.week.paid = !!S.week.paid; }
    if (S.dch && (typeof S.dch !== 'object' || !isFinite(S.dch.day) || !S.dch.done || typeof S.dch.done !== 'object' || !S.dch.cnt || typeof S.dch.cnt !== 'object')) delete S.dch;
    if (S.pname !== undefined && S.pname !== null) { S.pname = typeof S.pname === 'string' ? Array.from(S.pname.replace(/[\u0000-\u001f\u007f<>]/g, '')).slice(0, 16).join('') || null : null; }
    ['sealId', 'uiTheme', 'vibK'].forEach(function (k) { if (S[k] !== undefined) S[k] = Math.max(0, Math.min(4, Math.floor(+S[k]) || 0)); });
    if (S.storyLost === undefined) S.storyLost = (S.progress || 0) > 0 && !!(S.stats && S.stats.losses);
    ['favs', 'exSeen', 'sets', 'owned', 'daily', 'cos', 'tales'].forEach(function (k) { if (S[k] !== undefined && (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k]))) S[k] = {}; });
    if (S.daily) Object.keys(S.daily).forEach(function (k) { var v = +S.daily[k]; if (!isFinite(v) || v < 3 || v > 900) delete S.daily[k]; else S.daily[k] = v; });
    if (S.dch !== undefined && !(S.dch && typeof S.dch === 'object' && S.dch.done && typeof S.dch.done === 'object' && S.dch.cnt && typeof S.dch.cnt === 'object')) delete S.dch;
    if (S.login !== undefined && !(S.login && typeof S.login === 'object' && isFinite(S.login.last) && isFinite(S.login.streak) && isFinite(S.login.claimed))) delete S.login;
    if (S.month !== undefined && !(S.month && typeof S.month === 'object' && isFinite(S.month.m) && isFinite(S.month.days) && S.month.got && typeof S.month.got === 'object')) delete S.month;
  }
  cleanSave();
  // sangre: en Poki nunca (lo prohíben), sin tocar el ajuste guardado del jugador; en los demás, lo que el jugador elija (apagada por defecto)
  // pedido de Ale (15 dic): sangre PRENDIDA por defecto en todas partes menos en Poki (allá está prohibida y no hay interruptor).
  // Se decide al vuelo (el portal se detecta después de cargar); si el jugador toca el interruptor (S.goreSet), manda su elección
  function goreOn() { if (D.Portal && D.Portal.name === 'poki') return false; return S.goreSet ? !!S.gore : true; }
  function setGore(v) { S.gore = !!v; S.goreSet = 1; saveSettings(); }
  // (las bajadas automáticas de calidad no se guardan: se guarda la calidad que eligió el jugador)
  function saveSettings() { S.savedAt = Date.now(); var sv0 = typeof App !== 'undefined' && (App.saver || (App.autoBase !== undefined ? { gfx: App.autoBase, fps: S.fps } : null)), g0 = S.gfx, f0 = S.fps, ag0 = S.autoGfx; if (sv0) { S.gfx = sv0.gfx; S.fps = sv0.fps; S.autoGfx = 0; } var js = JSON.stringify(S); if (sv0) { S.gfx = g0; S.fps = f0; S.autoGfx = ag0; } try { localStorage.setItem('usc.settings', js); } catch (e) { try { localStorage.removeItem('usc.photos'); localStorage.setItem('usc.settings', js); } catch (e2) { if (!saveSettings.warned && typeof toast === 'function') { saveSettings.warned = true; toast(T('NO SE PUDO GUARDAR', 'COULD NOT SAVE'), T('el navegador no tiene espacio', 'the browser is out of space')); } } } if (D.Portal) D.Portal.cloudSet('usc.settings', js); }
  // japonés: «第I章» (no «第 I ·»), separador «・» y sin cursiva falsa en los kanji
  // comillas de cada idioma: es «…», en y pt “…”, fr « … », de „…“, ja 「…」
  function quoteL(x) { var l = S.lang === 'es' ? 'es' : (S.xl || 'en'); return l === 'es' ? '«' + x + '»' : l === 'fr' ? '« ' + x + ' »' : l === 'de' ? '„' + x + '“' : l === 'ja' ? '「' + x + '」' : '“' + x + '”'; }
  function isJa() { return S.lang !== 'es' && S.xl === 'ja'; }
  function chLbl(rn) { return isJa() ? '第' + rn + '章' : T('CAPÍTULO ', 'CHAPTER ') + rn; }
  function SEP() { return isJa() ? '・' : '  ·  '; }
  try { var FD0 = typeof CanvasRenderingContext2D !== 'undefined' && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font'); if (FD0 && FD0.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'font', { configurable: true, get: FD0.get, set: function (v) { FD0.set.call(this, isJa() && typeof v === 'string' && v.indexOf('italic ') === 0 ? v.slice(7) : v); } }); } catch (e) {}
  var TREV = {};
  // idiomas extra (lang.js, ~100 KB): se cargan DESPUÉS de que el juego arranca; mientras tanto, inglés
  var GAME_SRC = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  if (!D.translate) D.translate = function (s) { return s; };
  function T(es, en) { var o = S.lang === 'es' ? es : (S.xl ? D.translate(en, S.xl) : en); if (typeof o === 'string' && o.length < 40) TREV[o] = en; return o; }
  // textos emergentes que pueden viajar en línea: solo estos (por número), nunca texto libre
  var POP_TXT = [['PARRY', 'PARRY'], ['BLOQUEA', 'BLOCKED'], ['CARGADO', 'CHARGED'], ['CONCENTRACIÓN', 'FOCUS'], ['EMPUJÓN', 'SHOVE'], ['Esquiva perfecta', 'Perfect dodge'], ['FINTA', 'FEINT'], ['GUARDIA ROTA', 'GUARD BROKEN'], ['MEDITA…', 'MEDITATES…'], ['NO SE INMUTA', 'UNFAZED'], ['POSTURA ALTA', 'HIGH STANCE'], ['POSTURA BAJA', 'LOW STANCE'], ['POSTURA MEDIA', 'MID STANCE'], ['REMATE', 'FINISHER'], ['SE SACUDE', 'SHRUGS IT OFF'], ['SIN ALIENTO', 'OUT OF BREATH'], ['YA NO ME CONTENGO', 'NO MORE HOLDING BACK'], ['el abanico se abre', 'the fan opens'], ['¡AL VACÍO!', 'INTO THE VOID!'], ['¡CAE TU ALIADO!', 'YOUR ALLY FALLS!'], ['¡CONTRA LA PARED!', 'WALL SPLAT!'], ['¡CONTRAATAQUE!', 'COUNTER!'], ['¡DESARMADO!', 'DISARMED!'], ['¡FURIA!', 'RAGE!'], ['¡GANA EL FORCEJEO!', 'WINS THE LOCK!'], ['¡HUYE!', 'FLEES!'], ['¡PRECIPITADO!', 'TOO EARLY!'], ['¡MÁS RÁPIDA!', 'QUICKER!'], ['¡RAYO!', 'LIGHTNING!'], ['¡TARO CAE!', 'TARO FALLS!'], ['¡VENDAVAL!', 'GALE!']];
  var POP_IDX = {}; POP_TXT.forEach(function (p, i) { POP_IDX[p[1]] = i; });
  function popKey(text) { if (/^-\d{1,3}$/.test(text)) return text; var en = text === 'PARRY' ? 'PARRY' : TREV[text]; return en !== undefined && POP_IDX[en] !== undefined ? POP_IDX[en] : null; }
  function popText(k) { if (typeof k === 'string' && /^-\d{1,3}$/.test(k)) return k; if (typeof k === 'number' && POP_TXT[k]) return T(POP_TXT[k][0], POP_TXT[k][1]); return null; }
  function migrateLevels() { S.levels = S.levels || {}; for (var lvm = 0; lvm < (S.progress || 0); lvm++) if (!S.levels[lvm]) S.levels[lvm] = 10; if (S.done && !S.levels[5]) S.levels[5] = 10; }
  migrateLevels();
  if (S.gfx === undefined) S.gfx = 1;
  if (!S.gfxV2) { S.gfxV2 = 1; if (S.gfx === 0 || S.autoGfx) { S.gfx = Math.max(1, S.gfx | 0); S.autoGfx = 0; } }
  // v3: la calidad automática vieja bajaba por un solo tirón de carga y nunca volvía: otra oportunidad desde Medio
  if (!S.gfxV3) { S.gfxV3 = 1; if (S.autoGfx && !S.gfxManual) { S.gfx = Math.max(1, S.gfx | 0); S.autoGfx = 0; } }
  // por defecto se sigue la frecuencia de la pantalla (90/120/144 Hz sin tirones); el tope de 60 viejo pasa a «sin límite» una vez
  if (!S.fpsV2) { S.fpsV2 = 1; if (S.fps === 60 || S.fps === undefined) S.fps = 0; }
  if ([30, 60, 120, 0].indexOf(S.fps) < 0) S.fps = 0;
  S.gfx = Math.max(0, Math.min(2, S.gfx | 0)); S.lowFx = S.gfx < 2 || !!S.autoFx;
  if (S.lang !== 'es' && S.lang !== 'en') S.lang = 'en';
  if (['pt', 'fr', 'de', 'ja'].indexOf(S.xl) < 0) S.xl = null;
  if (S.lang === 'es') S.xl = null;
  // mezcla inicial: música al 70 %, efectos al 90 % (el jugador lo cambia en Ajustes › Sonido)
  if (S.volSfx === undefined) S.volSfx = 0.9; if (S.volMusic === undefined) S.volMusic = 0.7;
  if (S.volSfx !== undefined) D.Audio.setVol(S.volSfx); if (S.volMusic !== undefined) D.Music.setVol(S.volMusic);
  function L(o) { var v = o[S.lang]; return S.xl ? D.translate(v, S.xl) : v; }
  D.T = T;
  // el aviso de girar el teléfono y el idioma de la página siguen al idioma del juego (también al cambiarlo)
  function langDom() { try { var rotT = document.getElementById('rotT'); if (rotT) rotT.textContent = T('Gira el teléfono para jugar', 'Turn your phone to play'); document.documentElement.lang = S.lang === 'es' ? 'es' : (S.xl || 'en'); } catch (e) {} }
  langDom();
  if (typeof S.progress !== 'number') S.progress = 0;
  // migrar partidas guardadas de versiones anteriores (4 capítulos)
  if (S.finished) {
    S.progress = Math.max(S.progress, 4); delete S.finished;
    if (S.best) Object.keys(S.best).forEach(function (k) { if (/:4$/.test(k)) { S.best[k.replace(/:4$/, ':6')] = S.best[k]; delete S.best[k]; } });
    if (S.rematchWon && S.rematchWon[4]) { S.rematchWon[6] = true; delete S.rematchWon[4]; }
  }
  if (!S.met && S.progress > 0) {
    S.met = {}; S.beaten = S.beaten || {};
    ['gorran', 'sefa', 'ilsa', 'ilun', 'kesh'].slice(0, S.progress).forEach(function (id) { S.met[id] = true; S.beaten[id] = S.beaten[id] || 1; });
    if (S.progress >= 1) S.met[['gorran', 'sefa', 'ilsa', 'ilun', 'kesh', 'sombra'][Math.min(5, S.progress)]] = true;
  }
  if (!S.best || typeof S.best !== 'object') S.best = {};

  // ---------- capítulos de la historia ----------
  var CHAPTERS = D.CHAPTERS = [
    { rival: 'gorran', theme: 'moon', es: 'La luna quieta', en: 'The still moon', dmg: 0.85, meditate: true,
      quote: { es: 'No me muevo. Tú vendrás a mí.', en: 'I do not move. You will come to me.' },
      ai: { react: [0.2, 0.3], parry: 0.08, block: 0.3, roll: 0.08, aggro: 0.85, want: 110, patterns: { combo: 2.6, heavy: 2, feint: 1.3, sweep: 1.0, thrust: 0.7, bait: 0.5 } } },
    { rival: 'sefa', theme: 'sunset', es: 'El atardecer rojo', en: 'The red dusk', flee: true,
      quote: { es: 'Ni siquiera vas a ver mi sombra.', en: "You won't even see my shadow." },
      ai: { react: [0.13, 0.22], parry: 0.15, block: 0.32, roll: 0.24, aggro: 1.5, want: 125, patterns: { combo: 3.4, heavy: 1, feint: 1.2, thrust: 1.3, bait: 0.6 } } },
    { rival: 'ilsa', theme: 'bridge', es: 'La tormenta', en: 'The storm', flee: true,
      quote: { es: 'Mi lanza llega antes que tu miedo.', en: 'My spear arrives before your fear.' },
      ai: { react: [0.14, 0.23], parry: 0.13, block: 0.44, roll: 0.12, aggro: 1.3, want: 170, patterns: { combo: 2.6, heavy: 1.5, feint: 0.8, sweep: 1.3, thrust: 1.2, bait: 0.7 } } },
    { rival: 'ilun', theme: 'snow', es: 'La nieve callada', en: 'The silent snow', phase2: true, dmg: 0.9, meditate: true,
      quote: { es: 'Te enseñé todo. Menos a ganarme.', en: 'I taught you everything. Except how to beat me.' },
      ai: { react: [0.14, 0.22], parry: 0.12, block: 0.4, roll: 0.12, aggro: 1.1, want: 120, patterns: { combo: 3, heavy: 1.6, feint: 1.5, sweep: 0.9, thrust: 1.0, bait: 0.5 } } },
    { rival: 'kesh', theme: 'fog', es: 'La niebla', en: 'The mist', apprentice: 'pim', flee: false, meditate: true,
      quote: { es: 'Mi aprendiz mira. Enséñale cómo se pierde.', en: 'My apprentice is watching. Show him how to lose.' },
      ai: { react: [0.13, 0.2], parry: 0.17, block: 0.45, roll: 0.12, aggro: 1.3, want: 120, patterns: { combo: 3, heavy: 1.6, feint: 1.3, sweep: 1, thrust: 1, bait: 0.6 } } },
    { rival: 'sombra', theme: 'fire', es: 'El templo en llamas', en: 'The burning temple', phase2: true, mirror: true,
      quote: { es: 'Soy todo lo que dudaste.', en: 'I am every doubt you had.' },
      ai: { react: [0.13, 0.2], parry: 0.15, block: 0.42, roll: 0.14, aggro: 1.2, want: 115, patterns: { combo: 3, heavy: 1.6, feint: 1.5, sweep: 1, thrust: 1.1, bait: 0.4 } } },
    { rival: 'oru', theme: 'dark', es: 'La noche sin luna', en: 'The moonless night', secret: true,
      quote: { es: '¿Me buscas? Ya estoy detrás de ti.', en: 'Looking for me? I am already behind you.' },
      ai: { react: [0.13, 0.21], parry: 0.14, block: 0.3, roll: 0.22, aggro: 1.35, want: 140, patterns: { combo: 3, heavy: 1, feint: 1.6, sweep: 1, thrust: 1.4, bait: 0.5 } } }
  ];
  function STAGE_NAMES() { return { moon: T('Luna quieta', 'Still moon'), sunset: T('Atardecer rojo', 'Red dusk'), storm: T('Tormenta', 'Storm'), snow: T('Nieve', 'Snow'), fog: T('Niebla', 'Mist'), fire: T('Templo en llamas', 'Burning temple'), roof: T('Tejados', 'Rooftops'), dusk: T('Del día a la noche', 'Dusk to night'), bridge: T('Puente colgante', 'Rope bridge'), dark: T('Sin luna', 'Moonless') }; }
  var LANG_NAMES = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', de: 'Deutsch', ja: '日本語' };
  var MAIN = 6;   // capítulos de la historia principal (el último es secreto)
  function cap(n) { return n.charAt(0) + n.slice(1).toLowerCase(); }
  var HUDGRAD = null, VIGNETTE = null, VIGNETTE2 = null, DARKGRAD = null, DAWNG = null, RESG = null;
  // viñeta pintada UNA vez en un lienzo chico y estirada (un degradado radial a pantalla completa costaba ~5 ms por cuadro)
  var VSPR = {};
  function vig(g, a) {
    if (typeof document === 'undefined') { g.fillStyle = makeVignette(g, a); g.fillRect(0, 0, W, H); return; }
    var k = a + '|' + W, c = VSPR[k];
    if (!c) { c = document.createElement('canvas'); c.width = 240; c.height = Math.max(60, Math.round(240 * H / W)); var x = c.getContext('2d'); x.scale(c.width / W, c.height / H); x.fillStyle = makeVignette(x, a); x.fillRect(0, 0, W, H); VSPR[k] = c; }
    g.drawImage(c, 0, 0, W, H);
  }
  function makeVignette(g, a) { var v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + a + ')'); return v; }
  // dificultad: Aprendiz, Samurái, Leyenda
  var DIFFS = [
    { es: 'Aprendiz', en: 'Apprentice', rivalDmg: 0.6, playerDmg: 1.2, aggro: 0.75, parry: 0.5, block: 0.6, react: 0.07 },
    { es: 'Samurái', en: 'Samurai', rivalDmg: 1, playerDmg: 1, aggro: 1, parry: 1, block: 1, react: 0 },
    { es: 'Leyenda', en: 'Legend', rivalDmg: 1.3, playerDmg: 0.9, aggro: 1.2, parry: 1.5, block: 1.15, react: -0.03 }
  ];
  if (typeof S.diff !== 'number' || !DIFFS[S.diff]) S.diff = 1;

  // ---------- escalado ----------
  function wantW(vw, vh) {
    var a = vw / Math.max(1, vh);
    if (a < 1) return W;                                  // en vertical se espera a que giren el teléfono
    return Math.round(540 * Math.max(16 / 9, Math.min(2.8, a)) / 2) * 2;
  }
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var nw = wantW(vw, vh);
    if (nw !== W && typeof scene !== 'undefined' && scene && !resize.now) { clearTimeout(resize.t); resize.t = setTimeout(function () { resize.now = true; resize(); resize.now = false; }, 160); nw = W; }
    if (nw !== W && typeof scene !== 'undefined' && scene) {
      for (var ak in ART_SKY) delete ART_SKY[ak];
      W = D.W = nw; D.Scene.setW(nw);
      D.Scene.pinned = menuTheme(); scene = D.Scene.get(menuTheme(), 11); MENU_GRAD = null; VIGNETTE = null; VIGNETTE2 = null; HUDGRAD = null; DARKGRAD = null; DAWNG = null;
      if (typeof layoutTouch === 'function') layoutTouch();
      if (App.M && App.M.scene) { var os = App.M.scene, ns = D.Scene.get(App.M.opts.stage || App.M.chap.theme, 11 + App.M.ch * 7); ns.t = os.t; ns.nightK = os.nightK; if (App.M.bridgeBroken) { ns.broken = true; ns.planks = os.planks || []; } App.M.scene = ns; }
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(vw / W, vh / H);
    var cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    offX = Math.floor((vw - cw) / 2); offY = Math.floor((vh - ch) / 2);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.style.left = offX + 'px'; canvas.style.top = offY + 'px';
    // Medio: nítido (hasta 1920 px de ancho en celular, 2560 en computador); Bajo: resolución lógica
    if (S.gfx === 1) dpr = Math.max(1, Math.min(dpr, (isTouchDevice() ? 1920 : 2560) / Math.max(1, cw))); else if (S.gfx === 0) dpr = Math.min(dpr, Math.max(isTouchDevice() ? 1.25 : 1, W / Math.max(1, cw)));   // en celular, Bajo nunca por debajo de 1,25 (si no, todo borroso)
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    if (D.Scene && D.Scene.setLow) D.Scene.setLow(S.gfx);
  }
  window.addEventListener('resize', resize);
  D.Input.bind(canvas, function (x, y) { return { x: (x - offX) / scale, y: (y - offY) / scale }; });

  // el fondo de los menús sigue la hora real: amanecer con niebla, tarde con sol rojo, noche con luna
  var MENU_TH = null;
  function menuTheme() { if (MENU_TH) return MENU_TH; var h = new Date().getHours(); return (MENU_TH = h >= 16 && h < 19 ? 'sunset' : 'moon'); }
  function dawnK() { if (dawnK.at && App.time - dawnK.at < 5) return dawnK.v; dawnK.at = App.time; var d = new Date(), h = d.getHours() + d.getMinutes() / 60; return (dawnK.v = h >= 5 && h < 9 ? Math.sin((h - 5) / 4 * Math.PI) : 0); }
  if (D.Scene) D.Scene.pinned = menuTheme();
  var scene = D.Scene.get ? D.Scene.get(menuTheme(), 11) : new D.Scene(11);
  var I = D.Input;

  // ---------- estado global ----------
  var App = D.App = { dt: 1 / 60, screen: 'title', menuIdx: 0, overlay: null, overlayT: 0, M: null, time: 0, trans: 0, transFn: null, buttons: [] };

  // ---------- controles ----------
  // Teclas configurables (se guardan). Cada acción tiene 2 casillas; vale teclado o ratón (Mouse0/1/2).
  var ACTIONS = ['left', 'right', 'jump', 'block', 'light', 'heavy', 'roll', 'special', 'stance'];
  var DEFAULT_BINDS = {
    solo: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp'], block: ['KeyS', 'ShiftLeft'],
      light: ['KeyJ', 'Mouse0'], heavy: ['KeyK', 'Mouse2'], roll: ['KeyL', 'Space'], special: ['KeyU', 'KeyE'], stance: ['KeyQ', 'KeyI'] },
    p1: { left: ['KeyA', ''], right: ['KeyD', ''], jump: ['KeyW', ''], block: ['KeyS', ''], light: ['KeyC', ''], heavy: ['KeyV', ''], roll: ['KeyB', ''], special: ['KeyE', ''], stance: ['KeyQ', ''] },
    p2: { left: ['ArrowLeft', ''], right: ['ArrowRight', ''], jump: ['ArrowUp', ''], block: ['ArrowDown', ''], light: ['KeyJ', ''], heavy: ['KeyK', ''], roll: ['KeyL', ''], special: ['KeyU', ''], stance: ['KeyO', ''] }
  };
  function cloneBinds(b) { return JSON.parse(JSON.stringify(b)); }
  if (!S.binds || !S.binds.solo || !S.binds.p1 || !S.binds.p2) S.binds = cloneBinds(DEFAULT_BINDS);
  ['solo', 'p1', 'p2'].forEach(function (set) { if (!S.binds[set] || typeof S.binds[set] !== 'object') S.binds[set] = cloneBinds(DEFAULT_BINDS)[set]; ACTIONS.forEach(function (a) { var b0 = S.binds[set][a]; if (!Array.isArray(b0) || b0.length !== 2 || !b0.every(function (c) { return c === null || (typeof c === 'string' && c.length < 30); })) S.binds[set][a] = DEFAULT_BINDS[set][a].slice(); }); });
  var KEYS = S.binds;
  try { Object.keys(KEYS || {}).forEach(function (st) { Object.keys(KEYS[st] || {}).forEach(function (a) { if (Array.isArray(KEYS[st][a])) KEYS[st][a] = KEYS[st][a].map(function (c) { return c === 'KeyP' ? '' : c; }); }); }); } catch (e) {}

  function codeDown(c) { if (!c) return false; if (c.indexOf('Mouse') === 0) return I.mouseDown(+c.slice(5)); return I.isDown(c); }
  function codePressed(c) { if (!c) return false; if (c.indexOf('Mouse') === 0) return I.mousePressed(+c.slice(5)); return I.pressed(c); }
  function anyDown(list) { for (var i = 0; i < list.length; i++) if (codeDown(list[i])) return true; return false; }
  function anyPressed(list) { for (var i = 0; i < list.length; i++) if (codePressed(list[i])) return true; return false; }
  function keyName(c) {
    if (!c) return '—';
    var map = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: T('Espacio', 'Space'), ShiftLeft: 'Shift', ShiftRight: 'Shift D', ControlLeft: 'Ctrl', ControlRight: 'Ctrl D',
      AltLeft: 'Alt', AltRight: 'Alt D', MetaLeft: 'Cmd', MetaRight: 'Cmd D', Enter: 'Enter', Tab: 'Tab', CapsLock: 'Bloq', Backquote: '`', Minus: '-', Equal: '=',
      BracketLeft: '[', BracketRight: ']', Semicolon: 'Ñ', Quote: "'", Backslash: '\\', Comma: ',', Period: '.', Slash: '/',
      Mouse0: T('Clic', 'Click'), Mouse1: T('Rueda', 'Wheel'), Mouse2: T('Clic der.', 'R-click') };
    if (map[c]) return map[c];
    if (c.indexOf('Key') === 0) return c.slice(3);
    if (c.indexOf('Digit') === 0) return c.slice(5);
    if (c.indexOf('Numpad') === 0) return 'Num' + c.slice(6);
    return c;
  }
  D.keyName = keyName;
  function bindLabel(set, action) {
    var b = KEYS[set][action].filter(function (x) { return x; });
    return b.length ? keyName(b[0]) : '—';
  }
  function padHit(i) { return D.Pad.connected && (D.Pad.pressed(i, 'x') || D.Pad.pressed(i, 'y')); }
  function readKeys(map, withTouch, pad) {
    if (pad === undefined) pad = map === KEYS.p2 ? 1 : 0;
    var c = {
      dir: (anyDown(map.right) ? 1 : 0) - (anyDown(map.left) ? 1 : 0), leftP: anyPressed(map.left), rightP: anyPressed(map.right), stance: anyPressed(map.stance || []),
      jump: anyPressed(map.jump), block: anyDown(map.block), blockP: anyPressed(map.block),
      light: anyPressed(map.light), heavy: anyPressed(map.heavy), heavyHeld: anyDown(map.heavy), roll: anyPressed(map.roll), special: anyPressed(map.special)
    };
    var t = Touch;
    if (withTouch && t.active) {
      c.dir += (t.held.right ? 1 : 0) - (t.held.left ? 1 : 0); c.dir = clamp(c.dir, -1, 1);
      c.block = c.block || !!t.held.block; c.blockP = c.blockP || !!t.pressed.block;
      ['jump', 'light', 'heavy', 'roll', 'special'].forEach(function (k) { if (t.pressed[k]) c[k] = true; });
      if (t.held.heavy) c.heavyHeld = true;
      if (t.pressed.left) c.leftP = true; if (t.pressed.right) c.rightP = true; if (t.pressed.stance) c.stance = true;
    }
    // mando
    var P = D.Pad;
    if (P.connected) {
      var pd = (P.held(pad, 'right') ? 1 : 0) - (P.held(pad, 'left') ? 1 : 0); if (pd) c.dir = pd;
      if (P.pressed(pad, 'left')) c.leftP = true; if (P.pressed(pad, 'right')) c.rightP = true;
      if (P.pressed(pad, 'a')) c.jump = true; if (P.pressed(pad, 'x')) c.light = true; if (P.pressed(pad, 'y')) c.heavy = true; if (P.held(pad, 'y')) c.heavyHeld = true;
      if (P.pressed(pad, 'b')) c.roll = true; if (P.pressed(pad, 'rt')) c.special = true; if (P.pressed(pad, 'lb')) c.stance = true;
      if (P.held(pad, 'rb') || P.held(pad, 'lt')) c.block = true; if (P.pressed(pad, 'rb') || P.pressed(pad, 'lt')) c.blockP = true;
    }
    return c;
  }

  // ---------- táctil ----------
  var Touch = { active: false, held: {}, pressed: {}, prev: {}, btns: [] };
  var TOUCH_BTNS = [
    { id: 'left', x: 72, y: 466, r: 42, icon: 'left' }, { id: 'right', x: 172, y: 466, r: 42, icon: 'right' },
    { id: 'light', x: 876, y: 462, r: 44, icon: 'light' }, { id: 'heavy', x: 772, y: 470, r: 36, icon: 'heavy' },
    { id: 'block', x: 772, y: 364, r: 34, icon: 'block' }, { id: 'roll', x: 876, y: 356, r: 32, icon: 'roll' },
    { id: 'jump', x: 672, y: 470, r: 32, icon: 'jump' }, { id: 'special', x: 672, y: 364, r: 30, icon: 'special' },
    { id: 'stance', x: 440, y: 480, r: 30, icon: 'stance' }
  ];
  Touch.stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  var STICK = { x: 128, y: 432, r: 62 };
  var TOUCH_BASE = null;
  // diseño táctil: lado de la palanca y tamaño de botones (Ajustes › Controles)
  function layoutTouch() {
    if (!TOUCH_BASE) TOUCH_BASE = TOUCH_BTNS.map(function (b) { return { x: b.x, y: b.y, r: b.r }; });
    var big = S.touchBig ? 1.12 : 1, swap = !!S.touchSwap;
    TOUCH_BTNS.forEach(function (b, i) {
      var o = TOUCH_BASE[i], x = o.x > 480 ? o.x + (W - 960) : o.x;
      if (o.x > 480) { var ax = W - 20, ay = 515; x = ax + (x - ax) * big; b.y = ay + (o.y - ay) * big; } else b.y = o.y;
      b.r = Math.round(o.r * (b.id === 'stance' ? 1 : 1.08) * big);
      b.x = swap ? W - x : x;
    });
    STICK.r = Math.round(62 * big); STICK.x = swap ? W - 128 * big : 128 * big; STICK.y = 540 - 108 * big;
    // posiciones elegidas por el jugador en el editor
    var TL = S.touchLayout; if (TL && typeof TL === 'object') { [STICK].concat(TOUCH_BTNS).forEach(function (b) { var o = TL[b === STICK ? 'stick' : b.id]; if (o && isFinite(o.fx) && isFinite(o.y) && isFinite(o.r)) { b.r = clamp(o.r, 20, 120); b.x = clamp(clamp(o.fx, 0, 1) * W, b.r, W - b.r); b.y = clamp(o.y, 80 + b.r, H - b.r); } }); }
  }
  var BTN_LABEL = { light: ['GOLPE', 'STRIKE'], heavy: ['FUERTE', 'HEAVY'], block: ['BLOQUEAR', 'BLOCK'], roll: ['RODAR', 'ROLL'], jump: ['SALTAR', 'JUMP'], special: ['ESPECIAL', 'SPECIAL'], stance: ['POSTURA', 'STANCE'] };
  layoutTouch();
  function updateTouch() {
    Touch.prev = Touch.held; Touch.held = {}; Touch.pressed = {};
    // en un celular (puntero «grueso») los botones salen desde el principio, aunque aún no se haya tocado la pantalla
    if (Touch.coarse === undefined) Touch.coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && isTouchDevice();
    Touch.active = (I.usedTouch || Touch.coarse) && App.screen === 'fight' && !App.overlay;
    if (!Touch.active) return;
    var ps = I.pointers(), stickAlive = false;
    for (var id in ps) {
      var p = ps[id]; if (p.type !== 'touch' || p.stale) continue;
      // palanca virtual: cualquier toque en la mitad izquierda (fuera del botón de postura) mueve
      // palanca fija: se agarra tocando cerca del círculo; la dirección sale del centro
      var sdx0 = p.x - STICK.x, sdy0 = p.y - STICK.y;
      var onBtn = TOUCH_BTNS.some(function (b) { if (b.id === 'left' || b.id === 'right') return false; var bx = p.x - b.x, by = p.y - b.y; return bx * bx + by * by < (b.r + 8) * (b.r + 8); });
      var onBtn0 = p.sx !== undefined && TOUCH_BTNS.some(function (b) { if (b.id === 'left' || b.id === 'right') return false; var bx = p.sx - b.x, by = p.sy - b.y; return bx * bx + by * by < (b.r + 8) * (b.r + 8); });
      if (Touch.stick.id === id || (Touch.stick.id === null && !onBtn && !onBtn0 && p.y > 150 && (STICK.x > W / 2 ? p.x > W * 0.5 : p.x < W * 0.5))) {
        Touch.stick.id = id; stickAlive = true; Touch.stick.x = p.x; Touch.stick.y = p.y;
        var was = Touch.stick.dir || 0, th = was ? 12 : 22;
        Touch.stick.dir = sdx0 < -th ? -1 : sdx0 > th ? 1 : 0;
        if (Touch.stick.dir < 0) Touch.held.left = true; else if (Touch.stick.dir > 0) Touch.held.right = true;
        if (sdy0 < -STICK.r * 0.75 && Math.abs(sdx0) < STICK.r * 1.2) Touch.held.jump = true;
        continue;
      }
      // deslizar rápido de lado = rodar (esquivar)
      if (p.swiped) continue;
      if (p.t0 && Date.now() - p.t0 < 320 && Math.abs(p.x - p.sx) > 70 && Math.abs(p.y - p.sy) < 60) { p.swiped = true; Touch.held.roll = true; continue; }
      var best = null, bd = 1e9; TOUCH_BTNS.forEach(function (b) { if (b.id === 'left' || b.id === 'right') return; var dx = p.x - b.x, dy = p.y - b.y, d2 = dx * dx + dy * dy; if (d2 < (b.r + 16) * (b.r + 16) && d2 < bd) { bd = d2; best = b; } }); if (best) Touch.held[best.id] = true;
    }
    if (!stickAlive) { Touch.stick.id = null; Touch.stick.dir = 0; }
    // toques más cortos que un cuadro: el dedo ya se fue, pero el toque cuenta igual
    var livePs = I.pointers(); I.peekTaps().forEach(function (tp) { if (tp.type !== 'touch') return; for (var pid in livePs) { var lp = livePs[pid]; if (lp.type === 'touch' && Math.abs(lp.sx - tp.x) < 20 && Math.abs(lp.sy - tp.y) < 20) return; } var bb = null, bd2 = 1e9; TOUCH_BTNS.forEach(function (b) { if (b.id === 'left' || b.id === 'right') return; var dx = tp.x - b.x, dy = tp.y - b.y, d2 = dx * dx + dy * dy; if (d2 < (b.r + 16) * (b.r + 16) && d2 < bd2) { bd2 = d2; bb = b; } }); if (bb) Touch.held[bb.id] = true; });
    for (var k in Touch.held) if (!Touch.prev[k]) Touch.pressed[k] = true;
    delete Touch.pressed.left; delete Touch.pressed.right;   // el paso rápido no sale de la palanca
  }

  // ---------- la partida ----------
  // ---------- plantel: quién está libre, cómo se desbloquea y cómo pelea la máquina con cada uno ----------
  var ALL_FIGHTERS = ['nima', 'gorran', 'sefa', 'ilsa', 'hayate', 'mai', 'daigo', 'ilun', 'kesh', 'pim', 'sombra', 'oru'];
  var UNLOCK = {
    hayate: { ok: function () { return (S.vsWins || 0) >= 3; }, es: 'Gana 3 duelos contra la máquina en Duelo', en: 'Win 3 duels against the CPU in Duel' },
    mai: { ok: function () { return !!(S.beaten && S.beaten.ilsa); }, es: 'Vence a Rin en la Historia (capítulo III)', en: 'Beat Rin in Story (chapter III)' },
    daigo: { ok: function () { return ((S.records && S.records.survival) || 0) >= 4; }, es: 'Llega a la oleada 5 en Supervivencia', en: 'Reach wave 5 in Survival' },
    ilun: { ok: function () { return !!(S.beaten && S.beaten.ilun); }, es: 'Vence a Kaede en la Historia (capítulo IV)', en: 'Beat Kaede in Story (chapter IV)' },
    kesh: { ok: function () { return !!(S.beaten && S.beaten.kesh); }, es: 'Vence a Kiri en la Historia (capítulo V)', en: 'Beat Kiri in Story (chapter V)' },
    pim: { ok: function () { return !!(S.beaten && (S.beaten.pim || S.beaten.kesh)); }, es: 'Vence a Kiri y Taro en la Historia (capítulo V)', en: 'Beat Kiri and Taro in Story (chapter V)' },
    sombra: { ok: function () { return !!(S.beaten && S.beaten.sombra); }, es: 'Vence a Yami, el final de la Historia', en: 'Beat Yami, the end of the Story' },
    oru: { ok: function () { return !!(S.beaten && S.beaten.oru) || !!S.secretWon; }, es: 'Encuentra y vence el capítulo oculto', en: 'Find and beat the hidden chapter' }
  };
  function isUnlocked(id) { return !UNLOCK[id] || UNLOCK[id].ok(); }
  function checkUnlocks() {
    S.seenChars = S.seenChars || {}; if (typeof checkSets === 'function') checkSets();
    ALL_FIGHTERS.forEach(function (id) { if (UNLOCK[id] && isUnlocked(id) && !S.seenChars[id]) { S.seenChars[id] = 1; toast(T('¡NUEVO LUCHADOR!  ·  ', 'NEW FIGHTER!  ·  ') + D.CHARS[id].name, L(D.CHARS[id].sub)); } });
  }
  var AI_EXTRA = {
    hayate: { react: [0.14, 0.22], parry: 0.1, block: 0.3, roll: 0.26, aggro: 1.5, want: 95, patterns: { combo: 4, heavy: 1, feint: 1, sweep: 1, thrust: 1.3, bait: 0.4 } },
    daigo: { react: [0.2, 0.3], parry: 0.05, block: 0.36, roll: 0.04, aggro: 1.0, want: 140, patterns: { combo: 2, heavy: 2.6, feint: 0.5, sweep: 1.2, thrust: 1.5, bait: 0.3 } },
    mai: { react: [0.13, 0.21], parry: 0.24, block: 0.4, roll: 0.14, aggro: 1.15, want: 160, patterns: { combo: 2.4, heavy: 2.4, feint: 1.2, sweep: 1, thrust: 1, bait: 0.8 } }
  };
  function aiCfgFor(id) { return JSON.parse(JSON.stringify(AI_EXTRA[id] || CHAPTERS[chOf(id === 'nima' || id === 'pim' ? 'sombra' : id)].ai)); }

  // ---------- temporadas: 10 niveles por capítulo (8 rivales del camino, una prueba y el jefe) ----------
  var LV_N = 10;
  var ROAD_STYLE = {
    rush: { react: [0.17, 0.27], parry: 0.06, block: 0.26, roll: 0.2, aggro: 1.35, want: 100, patterns: { combo: 3.6, heavy: 0.8, feint: 0.8, sweep: 0.5, thrust: 1, bait: 0.3 } },
    aggro: { react: [0.18, 0.28], parry: 0.06, block: 0.3, roll: 0.08, aggro: 1.3, want: 115, patterns: { combo: 2.6, heavy: 2.2, feint: 0.8, sweep: 0.8, thrust: 0.8, bait: 0.3 } },
    defensive: { react: [0.15, 0.24], parry: 0.15, block: 0.48, roll: 0.1, aggro: 0.85, want: 130, patterns: { combo: 2, heavy: 1.4, feint: 1.4, sweep: 0.8, thrust: 0.7, bait: 1.1 } },
    balanced: { react: [0.16, 0.26], parry: 0.1, block: 0.36, roll: 0.12, aggro: 1.05, want: 118, patterns: { combo: 3, heavy: 1.6, feint: 1.2, sweep: 0.9, thrust: 0.9, bait: 0.6 } },
    zoner: { react: [0.16, 0.25], parry: 0.1, block: 0.38, roll: 0.16, aggro: 1.0, want: 165, patterns: { combo: 1.6, heavy: 1.4, feint: 0.8, sweep: 1, thrust: 2.2, bait: 0.8 } },
    counter: { react: [0.15, 0.24], parry: 0.3, block: 0.5, roll: 0.08, aggro: 0.7, want: 135, guardUp: 3, patterns: { combo: 1.6, heavy: 1, feint: 0.6, sweep: 0.6, thrust: 0.8, bait: 2.2 } },
    jumper: { react: [0.17, 0.27], parry: 0.06, block: 0.28, roll: 0.18, aggro: 1.2, want: 120, jumpy: true, patterns: { combo: 2.8, heavy: 1, feint: 0.6, sweep: 0.6, thrust: 1, bait: 0.4 } },
    pressure: { react: [0.18, 0.28], parry: 0.08, block: 0.4, roll: 0.06, aggro: 1.25, want: 88, pressure: true, patterns: { combo: 3, heavy: 1.8, feint: 0.6, sweep: 0.8, thrust: 0.6, bait: 0.1 } },
    berserk: { react: [0.18, 0.29], parry: 0.04, block: 0.2, roll: 0.06, aggro: 1.1, want: 105, berserk: true, patterns: { combo: 3.2, heavy: 2.2, feint: 0.3, sweep: 0.6, thrust: 1, bait: 0.1 } },
    trickster: { react: [0.16, 0.25], parry: 0.1, block: 0.34, roll: 0.2, aggro: 1.0, want: 125, patterns: { combo: 1.8, heavy: 1, feint: 3, sweep: 1.2, thrust: 1, bait: 1.4 } }
  };
  function roadAi(ch, lv, style) {
    var c = JSON.parse(JSON.stringify(ROAD_STYLE[style] || ROAD_STYLE.balanced)), k = Math.min(1, lv / 8);
    c.react = [c.react[0] + 0.07 - 0.07 * k - 0.008 * ch, c.react[1] + 0.07 - 0.07 * k - 0.008 * ch];
    c.aggro *= 0.72 + 0.3 * k + 0.05 * ch; c.parry *= 0.5 + 0.5 * k + 0.08 * ch; c.block *= 0.7 + 0.3 * k;
    return c;
  }
  function hasRoad(ch) { return !!(D.ROAD && D.ROAD[ch] && D.ROAD[ch].length >= LV_N - 2); }
  function levelInfo(ch, lv) {
    if (lv >= LV_N - 1 || !hasRoad(ch)) return { type: 'boss', id: CHAPTERS[ch].rival };
    if (lv === LV_N - 2) { var tr = D.ROAD_TRIAL[ch] || { rival: D.ROAD[ch][0].id, mod: 'oneHit', es: 'Prueba', en: 'Trial' }; return { type: 'trial', id: tr.rival, mod: tr.mod, trial: tr }; }
    return { type: 'road', id: D.ROAD[ch][lv].id };
  }
  function levelsDone(ch) { S.levels = S.levels || {}; return S.levels[ch] || 0; }
  D.startLevel = function (ch, lv) { startLevel(ch, lv); };
  function startLevel(ch, lv) {
    var info = levelInfo(ch, lv), o = { lv: lv, assist: (S.loseRow || 0) >= 3 && S.loseAt === ch + ':' + lv };
    if (info.type !== 'boss') { o.road = info.id; o.p2 = info.id; o.stage = CHAPTERS[ch].theme; if (info.mod) o[info.mod] = true; }
    App.run = null; startMatch('story', false, ch, o);
  }

  function Match(mode, ch, opts) {
    opts = opts || {}; this.rematch = !!opts.rematch; this.opts = opts;
    this.mode = mode;                         // 'story' o 'versus'
    this.ch = ch || 0; this.chap = CHAPTERS[this.ch];
    this.scene = D.Scene.get(opts.stage || this.chap.theme, 11 + this.ch * 7);
    this.f = [new D.Fighter(opts.p1 || 'nima', 330, 1, 0), new D.Fighter(opts.p2 || this.chap.rival, 870, -1, 1)];
    this.gravMul = opts.lowGrav ? 0.55 : 1;
    if (opts.master || opts.waveMul) { var mc = this.f[1], mul = (opts.master ? 1.35 : 1) * (opts.waveMul || 1); mc.C = Object.assign({}, mc.C, { hp: Math.round(mc.C.hp * mul), guard: mc.C.guard * Math.min(1.4, mul) }); mc.hp = mc.C.hp; mc.guard = mc.C.guard; }
    if (opts.startHp) this.f[0].hp = Math.max(1, Math.min(this.f[0].C.hp, opts.startHp));
    if (this.rematch) { var rc = this.f[1]; rc.C = Object.assign({}, rc.C, { hp: Math.round(rc.C.hp * 1.25), guard: rc.C.guard * 1.25 }); rc.hp = rc.C.hp; rc.guard = rc.C.guard; }
    this.diff = mode === 'story' ? DIFFS[S.diff] : DIFFS[1];
    var aiCfg = JSON.parse(JSON.stringify(this.chap.ai));
    var lvE = (opts.lv === LV_N - 2 && !opts.oneHit) ? 5 : (opts.lv || 0);
    if (opts.road) { aiCfg = roadAi(this.ch, lvE, this.f[1].C.style); if (opts.lv === LV_N - 2) aiCfg.react = [aiCfg.react[0] + 0.08, aiCfg.react[1] + 0.08]; var rk = Math.min(1, lvE / 8), rf = this.f[1]; rf.C = Object.assign({}, rf.C, { hp: Math.round(rf.C.hp * (opts.master ? 1 : 0.75 + 0.35 * rk + 0.04 * this.ch)) }); rf.hp = rf.C.hp; rf.spirit = 50; }
    // el primer jefe es la puerta de entrada: un poco más amable
    // jefes de la historia: duelos de 35–50 s (antes caían en 12–20 s); vida ×1,25 en el cap. I hasta ×1,6 en el VI
    this.isBoss = mode === 'story' && !opts.road && !opts.run && !opts.custom && !opts.training && !opts.online && !opts.cinema && !D.forceTutorial && this.ch < MAIN;
    if (this.isBoss) { var bf = this.f[1], bm = [1.25, 1.3, 1.35, 1.4, 1.5, 1.6][this.ch] || 1.5; bf.C = Object.assign({}, bf.C, { hp: Math.round(bf.C.hp * bm) }); bf.hp = bf.C.hp; aiCfg.boss = true; }
    if (this.rematch) { aiCfg.aggro *= 1.2; aiCfg.parry += 0.05; aiCfg.react = [aiCfg.react[0] - 0.02, aiCfg.react[1] - 0.02]; }
    if (mode === 'story' && !opts.online && S.lostTo && this.f[1] && S.lostTo[this.f[1].C.id] >= 3) { aiCfg.aggro *= 1.12; aiCfg.parry += 0.04; }
    if (opts.master) { aiCfg.aggro *= 1.3; aiCfg.parry += 0.1; aiCfg.react = [aiCfg.react[0] - 0.03, aiCfg.react[1] - 0.03]; }
    if (opts.ghost) { aiCfg.mirror = true; }
    if (!opts.road) { aiCfg.flee = !!this.chap.flee; aiCfg.meditate = !!this.chap.meditate; aiCfg.mirror = aiCfg.mirror || !!this.chap.mirror; }
    // curva: Sayo (II) era un muro para el novato en Aprendiz; Rin (III) el jefe más duro para el jugador normal
    if (this.isBoss && this.ch === 1 && S.diff === 0) { aiCfg.aggro *= 0.8; aiCfg.parry *= 0.7; }
    if (this.isBoss && this.ch === 2) aiCfg.aggro *= 0.88;
    aiCfg.aggro *= this.diff.aggro; aiCfg.parry *= this.diff.parry; aiCfg.block = (aiCfg.block || 0) * (this.diff.block || 1); aiCfg.react = [Math.max(0.12, aiCfg.react[0] + this.diff.react), Math.max(0.12, aiCfg.react[1] + this.diff.react)];   // nadie reacciona en menos de 0,12 s
    this.ai = mode === 'story' ? new D.AI(this.f[1], this.f[0], aiCfg) : null;
    // en duelo y torneo, los lugares que nadie maneja los controla la máquina
    if (mode === 'versus' && !opts.cinema && (opts.cpu1 || opts.cpu2)) {
      var newbie = (S.vsWins || 0) < 2 && (S.progress || 0) < 1;
      var cfgOf = function (id) { var c0 = aiCfgFor(id), df = DIFFS[S.diff]; c0.aggro *= df.aggro * (newbie ? 0.75 : 1); c0.parry *= df.parry * (newbie ? 0.5 : 1); c0.block = (c0.block || 0) * (df.block || 1) * (newbie ? 0.6 : 1); c0.react = [c0.react[0] + df.react + (newbie ? 0.06 : 0), c0.react[1] + df.react + (newbie ? 0.06 : 0)]; return c0; };
      if (opts.cpu2) { this.ai = new D.AI(this.f[1], this.f[0], cfgOf(this.f[1].C.id)); this.f[1].isAI = true; }
      if (opts.cpu1) { this.ai0 = new D.AI(this.f[0], this.f[1], cfgOf(this.f[0].C.id)); this.f[0].isAI = true; }
    }
    if (this.ai && opts.ghost) this.ai.oppUse = Object.assign({ light: 0, heavy: 0, special: 0 }, S.usage || {});
    if (opts.online) {
      this.replayDone = true; this.f[0].isPlayer = this.f[1].isPlayer = true;
      if (opts.online === 'host') { NETIN.at = App.time;
        var mh = this, upd0 = Match.prototype.update, sb0 = Match.prototype.sparkBurst, pp0 = Match.prototype.popup;
        this.netEv = []; this.netTick = 0;
        this.sparkBurst = function (x, y, n, p) { mh.netEv.push(['s', Math.round(x), Math.round(y), n, p]); return sb0.call(mh, x, y, n, p); };
        this.popup = function (f, text, color, dur, big) { var pk = popKey(String(text)); if (pk !== null) mh.netEv.push(['p', mh.f.indexOf(f), pk, color, dur, big]); return pp0.call(mh, f, text, color, dur, big); };
        NETIN.clear(); mh.netClock = 0;
        this.update = function (rdt) { var ph0 = mh.phase; NETLOG = mh.netEv; upd0.call(mh, rdt); NETLOG = null; if ((mh.phase !== 'fight' && mh.phase !== 'standoff' && !mh.lock) || mh.phase !== ph0) NETIN.clear(); mh.netClock += rdt; if (mh.netClock >= 1 / 30 && !(App.overlay === 'result' && mh.netSentResult)) { mh.netClock = 0; mh.netSend(); if (App.overlay === 'result') mh.netSentResult = true; } };
      }
    }
    if (opts.custom) {
      var cu = opts.custom, cf = this.f[1];
      aiCfg.aggro = [0.55, 0.85, 1.15, 1.5][cu.ag]; aiCfg.parry = [0.08, 0.2, 0.34, 0.5][cu.df]; aiCfg.block = [0.3, 0.5, 0.65, 0.8][cu.df];
      aiCfg.react = [[0.3, 0.42], [0.22, 0.32], [0.17, 0.26], [0.13, 0.2]][cu.df];
      cf.startMul = [1.25, 1, 0.88, 0.78][cu.sp];
      cf.C = Object.assign({}, cf.C, { hp: Math.round(cf.C.hp * [0.7, 1, 1.3, 1.7][cu.hp]) }); cf.hp = cf.C.hp;
      if (cu.mirror) { aiCfg.mirror = true; this.ai.cfg.mirror = true; this.ai.oppUse = { light: cu.mirror[0], heavy: cu.mirror[1], special: cu.mirror[2] }; }
      for (var ak in aiCfg) this.ai.cfg[ak] = aiCfg[ak];
    }
    if (opts.training) { this.f[1].C = Object.assign({}, this.f[1].C, { hp: 999 }); this.f[1].hp = 999; this.dummy = 'attack'; }
    if (this.ai) this.f[1].isAI = true;
    var mm = this;
    applyCos(this.f[0]); if (mode === 'versus') applyCos(this.f[1]);
    this.allLow = true;
    this.f.forEach(function (f, i) { f.Mref = mm; f.isPlayer = !f.isAI && (i === 0 || mode === 'versus'); });
    this.snaps = []; this.dropped = []; this.clashLog = [];
    this.extras = []; this.allies = [];
    if (opts.coop) {
      var al = new D.Fighter(opts.ally || 'sefa', 250, 1, 0); al.isAlly = true; al.isPlayer = true; al.Mref = this;
      this.allies.push(al);
      var bc = this.f[1]; bc.C = Object.assign({}, bc.C, { hp: Math.round(bc.C.hp * 1.45) }); bc.hp = bc.C.hp;
    }
    if (opts.cinema) {
      var c0cfg = aiCfgFor(this.f[0].C.id), c1cfg = aiCfgFor(this.f[1].C.id);
      this.ai0 = new D.AI(this.f[0], this.f[1], c0cfg); this.ai = new D.AI(this.f[1], this.f[0], c1cfg);
      this.f[0].isAI = this.f[1].isAI = true; this.f[0].isPlayer = this.f[1].isPlayer = false;
    }
    if (this.chap.apprentice && mode === 'story' && !opts.road) {
      var ap = new D.Fighter(this.chap.apprentice, 1040, -1, 1);
      ap.isExtra = true; ap.Mref = this; ap.isAI = true; ap.state = 'intro'; ap.x = 1100;
      this.extras.push(ap); this.apCd = 2.5;
    }
    this.seen = {};
    if (mode === 'story' && !opts.road) { S.met = S.met || {}; if (!S.met[this.chap.rival]) { S.met[this.chap.rival] = true; if (this.chap.apprentice) S.met[this.chap.apprentice] = true; saveSettings(); } }
    this.tut = mode === 'story' && D.forceTutorial ? { step: 0, t: 0, doneT: -1, count: 0, cd: 1.5 } : null;
    this.tutorialMatch = !!this.tut;
    D.forceTutorial = false;
    this.cam = { x: 600, zoom: 1.18, fy: G - 100, sx: 0, sy: 0 };
    this.shakeT = 0; this.shakeA = 0; this.freeze = 0; this.slow = null;
    this.sparks = []; this.blood = []; this.decals = []; this.dustP = []; this.pieces = []; this.slashes = []; this.waves = []; this.clipSnaps = []; this.camKick = 0;
    this.flash = 0; this.cut = null; this.bars = 70; this.barsTarget = 70;
    this.phase = 'intro'; this.pt = 0; this.realT = 0; this.fightT = 0;
    if (this.tut) { this.pt = 2.55; this.f[0].x = 330; this.f[1].x = 870; }   // tutorial sin la caminata de entrada: «En guardia» breve y a pelear
    if (opts.assist && this.mode === 'story' && this.f[1]) { this.f[1].hp = Math.round(this.f[1].C.hp * 0.85); this.assistNote = true; }
    this.popups = []; this.winner = null; this.cine = null; App.coinPop = null;
    this.f.forEach(function (f) { f.state = 'intro'; });
    this.f[0].x = 170; this.f[1].x = 1030;
    this.heartT = 0;
    D.Audio.play('drum', 0, 70, 0.7); D.Audio.play('drum', 0.9, 70, 0.5);
  }

  Match.prototype.timeScale = function () {
    if (this.slow) {
      var k = this.slow.t / this.slow.dur;
      return lerp(this.slow.scale, 1, k > 0.7 ? (k - 0.7) / 0.3 : 0);
    }
    return 1;
  };
  Match.prototype.slowmo = function (scaleV, dur) { this.slow = { scale: scaleV, dur: dur, t: 0 }; };
  Match.prototype.shake = function (a, t) { if (S.calm) a *= 0.25; this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t || 0.25); };
  Match.prototype.dust = function (x, n) {
    for (var i = 0; i < n; i++) this.dustP.push({ x: x + (Math.random() - 0.5) * 30, y: G - 2, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 50, l: 0.5, s: 3 + Math.random() * 4 });
  };

  Match.prototype.update = function (rdt) {
    if (this.opts.online === 'guest') return this.updateGuest(rdt);
    var self = this;
    this.realT += rdt; this.pt += rdt;
    if (this.slow) { this.slow.t += rdt; if (this.slow.t >= this.slow.dur) this.slow = null; }
    var ts = this.timeScale();
    var dt = rdt * ts * (this.opts.fast ? 1.25 : 1);
    if (this.scene.sky2) this.scene.nightK = clamp(this.fightT / 50, 0, 1);
    if (this.phase === 'fight' && this.f[0].stance !== 2 && this.fightT > 1.5) this.allLow = false;
    if (this.phase === 'fight') { this.stUsed = this.stUsed || {}; this.stUsed[this.f[0].stance | 0] = 1; }
    if (this.freeze > 0) { this.freeze -= rdt; dt = 0; }
    this.flash = Math.max(0, this.flash - rdt * 3);
    this.shakeT = Math.max(0, this.shakeT - rdt);
    if (this.shakeT <= 0) this.shakeA = 0;
    this.bars = lerp(this.bars, this.barsTarget, 1 - Math.pow(0.001, rdt));

    // fases
    if (this.phase === 'intro') this.updateIntro(rdt);
    if (this.phase === 'ko') this.updateKO(rdt);
    this.checkPhase2(); this.checkPhase3();
    if (this.phase2 && this.phase === 'fight') { var bb = this.f[1]; if (bb.spirit < 100) bb.spirit = Math.min(100, bb.spirit + rdt * 6); if (this.scene.theme.lightning && this.scene.nextBolt > 3) this.scene.nextBolt = 3; }
    this.updateTutorial(rdt);
    if (this.cine) { this.cine.t += rdt; if (this.cine.t > this.cine.dur) { this.cine = null; if (this.phase === 'fight') this.barsTarget = 22; } }

    if (this.phase === 'standoff') this.updateStandoff(rdt);
    // controles
    var c0 = { dir: 0 }, c1 = { dir: 0 };
    if (this.inputSkip > 0) { this.inputSkip--; I.takeTaps(); }
    else if (this.lock) this.updateLock(rdt);
    else if (this.phase === 'fight') {
      if (this.opts.cinema) { c0 = this.ai0.update(dt); c1 = this.ai.update(dt); }
      else if (this.opts.coop) {
        c0 = readKeys(KEYS.p1, true); var al0 = this.allies[0];
        var bx = this.f[1].x, cur = this.rivalTarget || this.f[0];
        this.tgtHold = (this.tgtHold || 0) - dt;
        if (!al0 || al0.state === 'dead') cur = this.f[0];
        else if (this.tgtHold <= 0 && this.f[1].state !== 'attack') {
          var oth = cur === this.f[0] ? al0 : this.f[0];
          if (Math.abs(oth.x - bx) + 60 < Math.abs(cur.x - bx)) { cur = oth; this.tgtHold = 0.8; }
        }
        this.ai.opp = cur; this.rivalTarget = cur; c1 = this.ai.update(dt);
        this.allyCtl = readKeys(KEYS.p2, false);
      }
      else if (this.opts.training) { c0 = readKeys(KEYS.solo, true); c1 = this.dummyAI(dt); }
      else if (this.mode === 'story') { c0 = readKeys(KEYS.solo, true); c1 = this.tut && this.tut.step < 5 ? this.tutorialAI(dt) : this.ai.update(dt); }
      else if (this.opts.online === 'host') { c0 = App.overlay ? { dir: 0 } : readKeys(KEYS.solo, true); c1 = NETIN.take(); if (App.time - NETIN.at > 8 && !this.netLost) { this.netLost = true; toast(T('TU RIVAL NO RESPONDE', 'YOUR RIVAL IS NOT RESPONDING')); leaveOnline(); go('title'); } }
      else { c0 = this.opts.cpu1 ? this.ai0.update(dt) : readKeys(this.opts.cpu2 ? KEYS.solo : KEYS.p1, true); c1 = this.opts.cpu2 ? this.ai.update(dt) : readKeys(KEYS.p2, false); }
      if (this.opts.noRoll) { c0.roll = false; c1.roll = false; }
    }
    var PK = ['light', 'heavy', 'jump', 'roll', 'special', 'blockP', 'stance', 'leftP', 'rightP'];
    var mergeP = function (a, b) { if (!b) return a; var o = Object.assign({}, a); PK.forEach(function (k) { if (b[k]) o[k] = true; }); return o; };
    if (dt === 0 && this.phase === 'fight') { this.pendC0 = mergeP(this.pendC0 || {}, c0); this.pendC1 = mergeP(this.pendC1 || {}, c1); }
    else if (dt > 0) { if (this.pendC0) { c0 = mergeP(c0, this.pendC0); this.pendC0 = null; } if (this.pendC1) { c1 = mergeP(c1, this.pendC1); this.pendC1 = null; } }
    var wind = -(260 + (Math.sin(this.scene.t * 0.7) * 0.5 + Math.sin(this.scene.t * 1.9) * 0.3 + 0.8) * 260);
    if (dt > 0) {
      this.f[0].update(dt, c0, this.f[1], this);
      this.f[1].update(dt, c1, this.rivalTarget || this.f[0], this);
      var selfA = this; this.allies.forEach(function (al) { al.update(dt, selfA.phase === 'fight' && !selfA.lock ? (selfA.allyCtl || { dir: 0 }) : { dir: 0 }, selfA.f[1], selfA); });
      var self2 = this;
      this.extras.forEach(function (ap) { ap.update(dt, self2.phase === 'fight' && !self2.lock ? self2.apprenticeAI(ap, dt) : { dir: 0 }, self2.f[0], self2); });
      this.separate();
      this.environment(dt);
      var selfS = this; this.f.forEach(function (f) { if (f.spirit >= 100 && !f.spiritFullSaid) { f.spiritFullSaid = true; D.Audio.play('spiritFull'); if (f.isPlayer && !f.isAI && (S.spTip || 0) < 2 && !selfS.opts.online && !selfS.opts.cinema) { S.spTip = (S.spTip || 0) + 1; selfS.popup(f, T('ESPECIAL LISTO · ', 'SPECIAL READY · ') + (isTouchDevice() ? T('TOCA ESPECIAL', 'TAP SPECIAL') : T('PULSA ', 'PRESS ') + bindLabel('solo', 'special')), GOLD_HI, 2.2, true); } } if (f.spirit < 100) f.spiritFullSaid = false; });   // las 2 primeras veces se explica el especial
      this.fightT += this.phase === 'fight' ? dt : 0;
    }
    if (this.gust) { this.gust.t += dt; wind *= 2.4; if (this.gust.t > this.gust.dur) { this.gust = null; D.Audio.wind(0.28, 1); } }
    this.f.forEach(function (f) { f.updateCloth(dt, wind); });
    this.extras.forEach(function (f) { f.updateCloth(dt, wind); });
    this.allies.forEach(function (f) { f.updateCloth(dt, wind); });
    this.ambient(dt);
    this.scene.update(dt, wind);
    this.updateParticles(dt);
    this.updatePieces(dt);

    // latido con poca vida
    var me = this.f[0];
    if (this.mode === 'story' && this.phase === 'fight' && me.hp < me.C.hp * 0.25) {
      this.heartT -= rdt; if (this.heartT <= 0) { this.heartT = 1.0; if (!S.noHeart) { D.Audio.play('heartbeat'); this.breathN = (this.breathN || 0) + 1; if (this.breathN % 3 === 0) D.Audio.play('breath'); } }
    }
    this.updateCamera(rdt);
    this.popups = this.popups.filter(function (p) { p.t += rdt; return p.t < p.dur; });
    // grabación para la repetición del golpe final (últimos ~1,4 s)
    if (this.goldF > 0) this.goldF = Math.max(0, this.goldF - rdt);
    for (var cfi = 0; cfi < this.f.length; cfi++) { var cf0 = this.f[cfi].cuts; if (cf0 && cf0.length) { for (var cci = 0; cci < cf0.length; cci++) cf0[cci].t += rdt; while (cf0.length && cf0[0].t >= 7) cf0.shift(); } }
    // también se graba ~1,2 s DESPUÉS del golpe final: la repetición muestra el remate completo (la caída), no solo el impacto
    if ((this.phase === 'fight' || (this.phase === 'ko' && this.pt < 1.2 && !this.replay && !this.replayDone)) && dt > 0 && !S.noReplay && (this.snapK = (this.snapK || 0) + 1) % 2 === 0) {
      this.snapNow();
    }
  };
  Match.prototype.snapNow = function () {
    var ft = this.phase === 'ko' ? this.fightT + 0.001 + (this.pt || 0) : this.fightT;
    {
      this.snaps.push({ t: ft, f: this.f.map(function (f) { return { x: f.x, y: f.y, face: f.face, rot: f.rot, rotPivot: f.rotPivot, pose: D.mixPose(f.pose, f.pose, 0), flash: f.flash,
        trail: f.trail.map(function (q) { return { tx: q.tx, ty: q.ty, mx: q.mx, my: q.my, age: q.age }; }), move: f.move, disarmT: f.disarmT, hp: f.hp, guard: f.guard, spirit: f.spirit, stance: f.stance, onGround: f.onGround }; }) });
      while (this.phase !== 'ko' && this.snaps.length > 2 && ft - this.snaps[0].t > 1.4) this.snaps.shift();   // tras el golpe final no se borra el comienzo
      this.clipTick = (this.clipTick || 0) + 1;
      if (CLIP_OK && D.Portal.name === 'none' && S.gfx > 0 && !this.opts.cinema && !this.opts.online) { this.clipSnaps.push(this.snaps[this.snaps.length - 1]); while (this.clipSnaps.length > 2 && ft - this.clipSnaps[0].t > 10) this.clipSnaps.shift(); }
    }
  };

  // ---------- concentración, paredes, precipicio, rayos, puente ----------
  Match.prototype.environment = function (dt) {
    var self = this, th = this.scene.theme;
    this.f.forEach(function (f) {
      if (f.fallT > 0) {
        f.fallT -= dt;
        if (f.fallT > 0.55 || f.state === 'dead') f.y = G + Math.min(1, (1 - (f.fallT - 0.55) / 0.45)) * 260;
        else if (!f.climbed) { f.climbed = true; f.x = D.ARENA_R - 110; f.y = G - 10; f.vy = -700; f.onGround = false; f.setState('jump'); }
        if (f.fallT <= 0) { f.fallT = f.state === 'dead' ? 0.0001 : 0; f.climbed = false; }
      }
    });
    if (this.phase !== 'fight') return;
    this.f.forEach(function (f, i) {
      var o = self.f[1 - i];
      // concentración: con la barra llena, el tiempo se frena cuando el rival ataca
      if (f.isPlayer && f.focus >= 100 && o.state === 'attack' && o.st < 0.06 && !self.slow) {
        f.focus = 0; self.slowmo(0.3, 0.75); self.focusFx = 0.75;
        self.popup(f, T('CONCENTRACIÓN', 'FOCUS'), '#9fd3c7', 1.0); D.Audio.play('perfect');
      }
      // golpe contra la pared / caída al vacío
      if (self.phase !== 'fight') return;   // si el otro ya cayó este cuadro, no hay doble KO
      var atEdge = f.x <= D.ARENA_L + 1 || f.x >= D.ARENA_R - 1;
      var flung = (f.state === 'hit' || f.state === 'stagger' || f.state === 'broken') && Math.abs(f.vx) > 200;
      if (atEdge && flung && !f.edgeHit) {
        f.edgeHit = true;
        var right = f.x >= D.ARENA_R - 1;
        if (th.cliff && right && !self.bridgeBroken) {
          f.fallT = 1.0; f.vx = 0; f.hp -= 18 * (f === self.f[0] && self.mode === 'story' ? self.diff.rivalDmg : 1); f.flash = 0.1;
          self.popup(f, T('¡AL VACÍO!', 'INTO THE VOID!'), D.CRIMSON, 1.3); D.Audio.play('roll'); self.shake(5, 0.3);
          if (f.hp <= 0) { f.hp = 0; self.ko(o, f, o.move || o.C.moves.heavy, f.x, f.y - 80); }
        } else {
          f.hp -= 4; if (f.time - (f.lastSplat || -9) > 1.5) { f.stun = (f.stun || 0) + 0.3; f.lastSplat = f.time; } f.vx = (right ? -1 : 1) * 160;
          self.popup(f, T('¡CONTRA LA PARED!', 'WALL SPLAT!'), 'rgba(239,228,204,0.85)', 0.9);
          self.dust(f.x, 10); self.shake(4, 0.2); D.Audio.play('hit', false);
          if (f.hp <= 0) { f.hp = 0; self.ko(o, f, o.move || o.C.moves.heavy, f.x, f.y - 80); }
        }
      }
      if (!flung) f.edgeHit = false;
    });
    // rayos que caen en la tormenta (se avisan con un círculo)
    if (th.strikes) {
      this.strikeCd = (this.strikeCd === undefined ? 6 : this.strikeCd) - dt;
      if (this.lock) this.strikeCd = Math.max(this.strikeCd, 1);
      if (this.strikeCd <= 0 && !this.strike) {
        var tgt = this.f[Math.random() < 0.5 ? 0 : 1];
        this.strike = { x: clamp(tgt.x + (Math.random() - 0.5) * 120, D.ARENA_L + 40, D.ARENA_R - 40), t: 0 };
        this.strikeCd = 7 + Math.random() * 6;
      }
      if (this.strike) {
        this.strike.t += dt;
        if (this.strike.t >= 1.1 && !this.strike.hit) {
          this.strike.hit = true; this.scene.flashT = 1; this.flash = 0.4; this.shake(6, 0.3); D.Audio.play('thunder'); D.Audio.play('hit', true);
          addDecal(this, { x: this.strike.x, w: 30, h: 6, a: 0.9, scorch: true });
          var sx = this.strike.x;
          this.f.forEach(function (f) { if (self.phase !== 'fight' || self.lock) return; if (Math.abs(f.x - sx) < 48 && f.onGround && !f.invulnerable() && f.state !== 'dead') { f.hp -= 12 * (f === self.f[0] && self.mode === 'story' ? self.diff.rivalDmg : 1); f.flash = 0.15; f.takeHit(0.4, f.x < sx ? -1 : 1, 220); self.popup(f, T('¡RAYO!', 'LIGHTNING!'), '#cfe0ff', 1.0); if (f.hp <= 0) { f.hp = 0; self.ko(self.f[0] === f ? self.f[1] : self.f[0], f, { strike: 'strikeH', heavy: true }, f.x, f.y - 80); } } });
        }
        if (this.strike && this.strike.t > 1.5) this.strike = null;
      }
    }
    // el puente se rompe a mitad del duelo
    if (th.bridge && !this.bridgeBroken && (this.f[0].hp < this.f[0].C.hp * 0.55 || this.f[1].hp < this.f[1].C.hp * 0.55)) {
      this.bridgeBroken = true; this.bridgeAt = this.pt; this.scene.breakBridge();
      var bA = this.f[0], bB = this.f[1]; if (Math.abs(bA.x - bB.x) < 70) { var mid = clamp((bA.x + bB.x) / 2, D.ARENA_L + 40, D.ARENA_R - 40), sg = bA.x <= bB.x ? -1 : 1; bA.x = mid + sg * 40; bB.x = mid - sg * 40; }
      this.flash = 0.8; this.shake(8, 0.6); this.slowmo(0.4, 0.6);
      D.Audio.play('thunder'); D.Audio.play('broken');
      this.lock = null; this.barsTarget = 22;
      this.f.forEach(function (f) { if (f.state !== 'dead') { f.y = G - 140; f.vy = 120; f.onGround = false; if (f.state !== 'broken' && f.state !== 'hit' && f.state !== 'stagger') f.setState('jump'); } });
      this.popups.push({ x: (this.f[0].x + this.f[1].x) / 2, y: G - 220, text: T('¡EL PUENTE CEDE!', 'THE BRIDGE GIVES WAY!'), color: D.CRIMSON, t: 0, dur: 1.6 });
    }
    if (this.focusFx) this.focusFx = Math.max(0, this.focusFx - dt);
  };

  // ---------- entrenamiento: muñeco ----------
  var DUMMY = ['idle', 'block', 'attack'];
  Match.prototype.dummyAI = function (dt) {
    var tapD = I.peekTaps().some(function (tp) { return tp.x > W / 2 - 160 && tp.x < W / 2 + 160 && tp.y > 92 && tp.y < 142; });
    if (I.pressed('KeyT') || tapD) { if (tapD) I.takeTaps(); this.dummy = DUMMY[(DUMMY.indexOf(this.dummy) + 1) % 3]; D.Audio.play('click'); }
    if (this.dummy === 'block') return { dir: 0, block: true };
    if (this.dummy === 'attack') { this.dummyCd = (this.dummyCd || 1.5) - dt; if (this.dummyCd <= 0 && this.f[1].can()) { this.dummyCd = 1.6; return { dir: 0, light: true }; } }
    var d = this.f[0].x - this.f[1].x; return { dir: Math.abs(d) > 200 ? (d > 0 ? 1 : -1) : 0 };
  };

  // ---------- ambiente vivo: ráfagas, huellas, pétalos cortados ----------
  Match.prototype.ambient = function (dt) {
    var sc = this.scene, th = sc.theme, self = this;
    if (dt <= 0) return;
    if (th.gusts && this.phase === 'fight') {
      this.gustCd = (this.gustCd === undefined ? 9 + Math.random() * 6 : this.gustCd) - dt;
      if (this.gustCd <= 0 && !this.gust) {
        this.gustCd = 12 + Math.random() * 8; this.gust = { t: 0, dur: 1.6, dir: Math.random() < 0.5 ? -1 : 1 };
        D.Audio.wind(0.7, 0.2);
        sc.lanternOut = th.dark ? 1.8 : 4;
        this.popups.push({ x: (this.f[0].x + this.f[1].x) / 2, y: G - 230, text: T('RÁFAGA', 'GUST'), color: 'rgba(239,228,204,0.7)', t: 0, dur: 1.1 });
      }
      if (this.gust) this.f.concat(this.extras).forEach(function (f) { if (f.state !== 'dead' && f.state !== 'lock') f.x = clamp(f.x + 45 * self.gust.dir * dt, D.ARENA_L, D.ARENA_R); });
    }
    if (sc.lanternOut > 0) sc.lanternOut -= dt;
    // huellas en la nieve
    if (th.footprints) this.f.concat(this.extras).forEach(function (f) {
      var k = Math.floor(f.walkPh / Math.PI);
      if (f.state === 'walk' && k !== f.lastPrint) { f.lastPrint = k; sc.footprint(f.x + (k % 2 ? 7 : -7) * f.face); }
    });
    sc.prints.forEach(function (p) { p.a = Math.max(0.12, p.a - dt * 0.01); });
    // pétalos que el filo corta en dos
    if (th.weather === 'petals') this.f.forEach(function (f) {
      if (f.state !== 'attack' || f.st < f.move.s || f.st > f.move.s + f.move.a + 0.03) return;
      var b = f.bladeWorld(), tp = worldToScreen(self.cam, b.tip[0], b.tip[1]), md = worldToScreen(self.cam, b.mid[0], b.mid[1]);
      var add = [];
      sc.petals.forEach(function (p) {
        if (p.half || !p.front) return;
        for (var q = 0; q <= 1; q += 0.5) { var px = lerp(md[0], tp[0], q), py = lerp(md[1], tp[1], q);
          if (Math.abs(px - p.x) < 14 && Math.abs(py - p.y) < 14) { p.half = true; p.s *= 0.7; p.vr = 8; add.push(Object.assign({}, p, { x: p.x + 5, vr: -8, vy: p.vy + 40 })); break; } }
      });
      if (add.length) { sc.petals.push.apply(sc.petals, add); if (sc.petals.length > 150) sc.petals.splice(sc.baseCount || 0, sc.petals.length - 150); }
    });
  };

  // el aprendiz: se acerca, tira un corte de vez en cuando y huye si está herido
  Match.prototype.apprenticeAI = function (ap, dt) {
    var p = this.f[0], c = { dir: 0 }, dx = p.x - ap.x, dist = Math.abs(dx), tw = dx > 0 ? 1 : -1;
    if (ap.state === 'dead' || p.state === 'dead') return c;
    if (ap.state === 'intro') ap.setState('idle');
    this.apCd -= dt;
    if (ap.hp < ap.C.hp * 0.3) { ap.fleeT = (ap.fleeT || 0) + dt; if (ap.fleeT < 5) { c.dir = -tw; return c; } }
    if (!ap.can()) return c;
    // quedarse del lado de su maestro (nunca a la espalda de Akari)
    var k = this.f[1], side = k.x > p.x ? 1 : -1, want = p.x + side * 105;
    if (Math.abs(ap.x - want) > 30) { c.dir = ap.x < want ? 1 : -1; return c; }
    if (this.apCd <= 0 && p.facing(ap)) { this.apCd = 2.2 + Math.random() * 1.6; if (Math.random() < 0.25 && dist > 90) ap.startMove('thrust'); else c.light = true; }
    return c;
  };

  // reflejos en los charcos (tormenta)
  Match.prototype.drawPuddles = function (g, moonWX) {
    var th = this.scene.theme; if (!th.puddles || (th.bridge && !this.scene.broken)) return;
    var P = [230, 520, 830, 1080], self = this;
    P.forEach(function (px) {
      g.fillStyle = 'rgba(150,170,200,0.12)'; g.beginPath(); g.ellipse(px, G + 5, 60, 4, 0, 0, Math.PI * 2); g.fill();
      self.f.forEach(function (f) {
        var near = P.reduce(function (b, q) { return Math.abs(q - f.x) < Math.abs(b - f.x) ? q : b; }, P[0]);
        if (near !== px || Math.abs(f.x - px) > 90 || f.sliced || f.y < G - 40 || S.lowFx) return;
        g.save(); g.beginPath(); g.ellipse(px, G + 5, 60, 4, 0, 0, Math.PI * 2); g.clip();
        g.translate(0, 2 * G + 6); g.scale(1, -1); g.globalAlpha = 0.28; f.draw(g, moonWX); g.restore();
      });
    });
  };

  // ---------- forcejeo: espadas trabadas, machaca para ganar ----------
  Match.prototype.startLock = function (a, b) {
    this.lock = { t: 0, m: 0, a: a, b: b };
    var mx = clamp((a.x + b.x) / 2, D.ARENA_L + 58, D.ARENA_R - 58), sgL = a.x <= b.x ? 1 : -1;
    a.x = mx - 50 * sgL; b.x = mx + 50 * sgL;
    [a, b].forEach(function (f) { f.setState('lock'); f.vx = 0; f.face = (f === a ? b : a).x > f.x ? 1 : -1; });
    this.barsTarget = 56; D.Audio.play('clang', true); D.Audio.play('drum', 0, 100, 0.7);
    this.popups.push({ x: mx, y: G - 190, text: T('¡FORCEJEO!', 'BLADE LOCK!'), color: D.CRIMSON, t: 0, dur: 1.2 });
  };
  Match.prototype.updateLock = function (rdt) {
    var L = this.lock, a = this.f[0], b = this.f[1];
    L.t += rdt;
    var mapA = this.p1Set() === 'solo' ? KEYS.solo : KEYS.p1;
    if (this.opts.cpu1) L.m += rdt * (1.15 + 0.5 * this.diff.aggro + Math.cos(L.t * 6) * 0.4) * 0.085 * 3.5;
    else if (anyPressed(mapA.light) || anyPressed(mapA.heavy) || (Touch.active && (Touch.pressed.light || Touch.pressed.heavy)) || padHit(0)) L.m += 0.085;
    if (this.mode === 'versus' && !this.opts.cpu2) { if (this.opts.online === 'host' ? NETIN.hit() : (anyPressed(KEYS.p2.light) || anyPressed(KEYS.p2.heavy) || padHit(1))) L.m -= 0.085; }
    else L.m -= rdt * (1.15 + 0.5 * this.diff.aggro + Math.sin(L.t * 7) * 0.4) * 0.085 * 3.5;
    if (Math.random() < rdt * 20) this.sparkBurst((a.x + b.x) / 2, G - 100, 2, 0.6);
    var pushX = L.m * 10;
    a.x = clamp(a.x + pushX * 0.02, D.ARENA_L, D.ARENA_R); b.x = clamp(b.x + pushX * 0.02, D.ARENA_L, D.ARENA_R);
    if (L.t > 3 && Math.abs(L.m) < 0.15) {
      // empate: se separan sin castigo
      this.lock = null; this.barsTarget = 22; this.clashLog = [];
      [a, b].forEach(function (f) { f.setState('idle'); f.vx = (f.x < (a.x + b.x) / 2 ? -1 : 1) * 260; });
      this.sparkBurst((a.x + b.x) / 2, G - 100, 16, 1); D.Audio.play('clang', true);
      return;
    }
    if (Math.abs(L.m) >= 1 || L.t > 3) {
      var win = L.m >= 0 ? a : b, lose = win === a ? b : a;
      this.lock = null; this.barsTarget = 22; this.clashLog = [];
      win.setState('idle'); win.spirit = Math.min(100, win.spirit + 20);
      lose.guard -= 45; lose.guardDelay = 1.5; lose.vx = -lose.face * 300;
      if (lose.guard <= 0) this.breakGuard(lose); else { lose.stun = 0.75; lose.setState('stagger'); }
      this.sparkBurst((a.x + b.x) / 2, G - 100, 26, 1.4); this.shake(5, 0.2); this.flash = 0.2;
      D.Audio.play('parry');
      this.popup(win, T('¡GANA EL FORCEJEO!', 'WINS THE LOCK!'), D.BONE, 1.1);
      if (win === this.f[0] && this.mode === 'story') achieve('lock');
    }
  };
  Match.prototype.drawLock = function (g) {
    var L = this.lock; if (!L) return;
    var w = 260, x = W / 2 - w / 2, y = 126, k = (L.m + 1) / 2;
    panel(g, x - 14, y - 30, w + 28, 58, { flat: true });
    g.fillStyle = 'rgba(239,228,204,0.18)'; g.fillRect(x, y, w, 8);
    g.fillStyle = D.CRIMSON; g.fillRect(x, y, w * k, 8);
    g.fillStyle = '#fff6e6'; g.fillRect(x + w * k - 2, y - 5, 4, 18);
    spaced(g, this.mode === 'story' ? (isTouchDevice() ? T('¡MACHACA GOLPE!', 'MASH STRIKE!') : T('¡MACHACA ', 'MASH ') + bindLabel(this.p1Set(), 'light') + '!') : T('¡MACHAQUEN!  ', 'MASH!  ') + bindLabel('p1', 'light') + '  ·  ' + bindLabel('p2', 'light'), W / 2, y - 12, 10, D.BONE, 3);
  };

  // ---------- desenvaine: reaccionar primero al empezar ----------
  Match.prototype.updateStandoff = function (rdt) {
    var S0 = this.standoff, mapA = this.p1Set() === 'solo' ? KEYS.solo : KEYS.p1;
    S0.t += rdt;
    var pA = anyPressed(mapA.light) || anyPressed(mapA.heavy) || (Touch.active && (Touch.pressed.light || Touch.pressed.heavy)) || (isTouchDevice() && !this.opts.online && S0.cued && I.takeTaps().length > 0) || padHit(0);
    if (!S0.cued && isTouchDevice()) I.takeTaps();  // antes de la señal, tocar la pantalla (p. ej. para ver los botones) no cuenta
    var pB = this.mode === 'versus' && (this.opts.online === 'host' ? NETIN.hit() : (anyPressed(KEYS.p2.light) || anyPressed(KEYS.p2.heavy) || padHit(1)));
    var a = this.f[0], b = this.f[1], self = this;
    function finish(winner, early) {
      self.phase = 'fight'; self.barsTarget = 22; if (!self.opts.cinema) D.Portal.gameplayStart(); self.inputSkip = 2;
      if (self.assistNote) { self.assistNote = false; toast(T('AYUDA: EL RIVAL LLEGA CANSADO', 'HELP: THE RIVAL ARRIVES TIRED'), T('−15 % de vida tras 3 derrotas seguidas', '−15% health after 3 losses in a row')); }
      if (!winner) return;
      var loser = winner === a ? b : a;
      if (early) { winner.guard = Math.max(0, winner.guard - 30); self.popup(winner, T('¡PRECIPITADO!', 'TOO EARLY!'), 'rgba(239,228,204,0.8)', 1.1); return; }
      winner.spirit = Math.min(100, winner.spirit + 30);
      if (winner === a && a.isPlayer && !a.isAI && !self.opts.cinema) { S.stats.edges = (S.stats.edges || 0) + 1; if (S.stats.edges >= 10) achieve('edge10'); }
      loser.hp = Math.max(1, loser.hp - 8); loser.flash = 0.1;
      self.cut = { x: loser.x, y: G - 90, ang: winner.face > 0 ? 0.25 : Math.PI - 0.25, t: 0 };
      self.flash = 0.6; D.Audio.play('shing'); self.bleed(loser.x, G - 90, winner.face, 10, false);
      self.popup(winner, T('¡MÁS RÁPIDA!', 'QUICKER!'), D.CRIMSON, 1.4);   // «Primer filo» ya es el nombre del logro de la primera victoria
    }
    if (pA && pB) return finish(null);
    if (!S0.cued) {
      // en los 2 primeros duelos no se castiga el adelanto: solo se recuerda esperar
      if (pA && ((S.stats && S.stats.fights) || 0) < 3 && this.mode === 'story') { this.popup(a, T('¡AÚN NO!', 'NOT YET!'), 'rgba(239,228,204,0.85)', 0.9); pA = false; }
      if (pA) { a.hp = Math.max(1, a.hp - 6); return finish(a, true); }
      if (pB) { if (this.mode === 'versus') b.hp = Math.max(1, b.hp - 6); return finish(b, true); }
      if (S0.t >= S0.cue) { S0.cued = true; S0.cueT = S0.t; D.Audio.play('glint'); this.flash = 0.25; }
      return;
    }
    var since = S0.t - S0.cueT;
    if (pA) return finish(a);
    if (pB) return finish(b);
    if (this.opts.cpu1 && this.opts.cpu2 && since > S0.aiReact) return finish(Math.random() < 0.5 ? a : b);
    if ((this.mode === 'story' || this.opts.cpu2) && since > S0.aiReact) return finish(b);
    if (this.opts.cpu1 && !this.opts.cpu2 && since > S0.aiReact) return finish(a);
    if (this.mode === 'versus' && since > 0.9) return finish(null);
  };
  Match.prototype.drawStandoff = function (g) {
    var S0 = this.standoff; if (!S0 || this.phase !== 'standoff') return;
    g.save(); g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 12;
    if (!S0.cued) { var a = 0.75 + Math.sin(S0.t * 6) * 0.2; for (var sq = 0; sq < 2; sq++) spaced(g, T('ESPERA LA SEÑAL…', 'WAIT FOR THE SIGNAL…'), W / 2, 170, 12, 'rgba(239,228,204,' + a + ')', 4); if (!this.opts.cinema && !this.opts.cpu1) spaced(g, isTouchDevice() ? T('TOCA CUANDO VEAS «¡AHORA!»: EL PRIMERO EN CORTAR GANA VENTAJA', 'TAP WHEN YOU SEE “NOW!”: FIRST TO CUT GETS THE EDGE') : T('PULSA ', 'PRESS ') + bindLabel(this.p1Set(), 'light') + T(' CUANDO VEAS «¡AHORA!»: EL PRIMERO EN CORTAR GANA VENTAJA', ' WHEN YOU SEE “NOW!”: FIRST TO CUT GETS THE EDGE'), W / 2, 196, 9, 'rgba(239,228,204,0.78)', 2.5); g.restore(); return; }
    g.restore();
    serif(g, T('¡Ahora!', 'Now!'), W / 2, 170, 54, '#fff6e6', true);
    goldRule(g, W / 2 - 120, 195, 240, 'both', 0.7); diamond(g, W / 2, 195.5, 6, GOLD_HI);
    if (!this.opts.cinema && !this.opts.cpu1) spaced(g, isTouchDevice() ? T('¡TOCA!', 'TAP!') : T('PULSA ', 'PRESS ') + bindLabel(this.p1Set(), 'light'), W / 2, 208, 11, '#fff6e6', 4);
  };

  // ---------- picada: golpe al aterrizar ----------
  Match.prototype.plungeLand = function (f, opp) {
    this.dust(f.x, 14); this.shake(4, 0.2);
    var d = Math.abs(opp.x - f.x);
    if (!f.hitDone && d < 110 && opp.onGround && this.phase === 'fight') { this.tryHit(f, opp, f.move); }
    f.hitDone = true;
  };

  // ---------- desarme ----------
  Match.prototype.rearm = function (f) {
    this.dropped = this.dropped.filter(function (d) { return d.owner !== f; });
    D.Audio.play('glint');
  };

  // ---------- en línea: el anfitrión manda el estado, el invitado lo dibuja ----------
  var NETLOG = null;
  (function () { var play0 = D.Audio.play; D.Audio.play = function (n, a, b, c) { if (NETLOG && NETLOG.length < 80) NETLOG.push(['a', n, a, b, c]); return play0.apply(this, arguments); }; })();
  var NETIN = {
    held: { dir: 0 }, acc: {}, hitAcc: false, at: 0,
    feed: function (c) { var d = Number(c.dir); this.at = App.time; this.held = { dir: d > 0 ? 1 : d < 0 ? -1 : 0, block: !!c.block, heavyHeld: !!c.heavyHeld }; var a = this.acc; ['light', 'heavy', 'jump', 'roll', 'special', 'blockP', 'leftP', 'rightP', 'stance'].forEach(function (k) { if (c[k] === true) a[k] = true; }); if (c.light === true || c.heavy === true) this.hitAcc = true; },
    clear: function () { this.held = { dir: 0 }; this.acc = {}; this.hitAcc = false; },
    take: function () { if (App.time - this.at > 0.25) this.held = { dir: 0 }; var o = Object.assign({}, this.held, this.acc); this.acc = {}; return o; },
    hit: function () { var h = this.hitAcc; this.hitAcc = false; return h; }
  };
  var NET_F = ['x', 'y', 'face', 'rot', 'rotPivot', 'pose', 'flash', 'moveId', 'st', 'state', 'hp', 'guard', 'spirit', 'stance', 'stamina', 'focus', 'disarmT', 'glint', 'glintKind', 'fallT'];
  function r2(v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : v; }
  Match.prototype.netSend = function () {
    var self = this, snap = { t: 's', ph: this.phase, pt: r2(this.pt), ft: r2(this.fightT), fl: r2(this.flash), sk: r2(this.shakeA), w: this.winner ? this.f.indexOf(this.winner) : -1, ev: this.netEv };
    if (this.standoff) snap.so = { t: r2(this.standoff.t), cued: !!this.standoff.cued };
    snap.lk = this.lock ? { t: r2(this.lock.t), m: r2(this.lock.m) } : null;
    snap.f = this.f.map(function (f) {
      var o = {}; NET_F.forEach(function (k) { var v = f[k]; if (k === 'pose' && v) { var pv = {}; for (var j in v) pv[j] = Array.isArray(v[j]) ? v[j].map(r2) : r2(v[j]); v = pv; } o[k] = r2(v); });
      o.trail = f.trail.map(function (q) { return [Math.round(q.tx), Math.round(q.ty), Math.round(q.mx), Math.round(q.my), r2(q.age)]; });
      return o;
    });
    D.Net.send(snap); this.netEv = [];
  };
  // copia lo que manda el anfitrión solo si tiene la forma correcta (un rival tramposo no puede romper nada)
  function netFighter(f, fs) {
    if (!fs || typeof fs !== 'object') return;
    NET_F.forEach(function (k) {
      var v = fs[k]; if (v === undefined) return;
      if (k === 'moveId') { if (v === null || (typeof v === 'string' && Object.prototype.hasOwnProperty.call(f.C.moves, v))) { f.moveId = v; f.move = v ? f.C.moves[v] : f.move; } return; }
      if (k === 'pose') { if (v && typeof v === 'object' && !Array.isArray(v)) { var ok = true, np = {}; for (var pk in f.pose) { var a = v[pk]; if (typeof f.pose[pk] === 'number') { if (!isFinite(a)) { ok = false; break; } np[pk] = clamp(+a, -20, 20); continue; } if (!Array.isArray(a) || a.length < 2 || !isFinite(a[0]) || !isFinite(a[1])) { ok = false; break; } np[pk] = [clamp(+a[0], -400, 400), clamp(+a[1], -400, 400)]; } if (ok) f.pose = np; } return; }
      if (k === 'state' || k === 'glintKind') { if (typeof v === 'string' && /^[a-z]{1,14}$/i.test(v)) f[k] = v; return; }
      if (typeof f[k] === 'number' || typeof v === 'number') { if (isFinite(v)) f[k] = clamp(+v, -1e5, 1e5); return; }
      if (typeof v === 'boolean') f[k] = v;
    });
    f.trail = (Array.isArray(fs.trail) ? fs.trail.slice(0, 24) : []).filter(function (q) { return Array.isArray(q) && q.length >= 5 && q.every(isFinite); }).map(function (q) { return { tx: +q[0], ty: +q[1], mx: +q[2], my: +q[3], age: clamp(+q[4], 0, 5) }; });
  }
  function validSnap(sn) {
    if (!sn || !Array.isArray(sn.f) || sn.f.length !== 2 || typeof sn.ph !== 'string' || ['intro', 'standoff', 'fight', 'ko'].indexOf(sn.ph) < 0) return false;
    for (var i = 0; i < 2; i++) { var f = sn.f[i]; if (!f || !isFinite(f.x) || !isFinite(f.y) || !f.pose || typeof f.pose !== 'object' || !Array.isArray(f.trail)) return false; }
    if (sn.ev && !Array.isArray(sn.ev)) return false;
    return isFinite(sn.pt);
  }
  Match.prototype.updateGuest = function (rdt) {
    var self = this, q = this.netQ || [], sn = q.length ? q[q.length - 1] : null;
    if (sn || !this.lastSnap) this.lastSnap = App.time;
    else if (App.time - this.lastSnap > 6 && !this.netLost) { this.netLost = true; toast(T('TU RIVAL NO RESPONDE', 'YOUR RIVAL IS NOT RESPONDING')); leaveOnline(); go('title'); return; }
    if (q.length > 1) { var evs = []; q.forEach(function (x) { if (Array.isArray(x.ev)) evs = evs.concat(x.ev); }); sn.ev = evs.slice(-120); }
    this.netQ = [];
    var ci = App.overlay ? { dir: 0 } : readKeys(KEYS.solo, true, 0), acc = this.inAcc || (this.inAcc = {});
    for (var ck in ci) { if (typeof ci[ck] === 'boolean') acc[ck] = acc[ck] || ci[ck]; else acc[ck] = ci[ck]; }
    this.inT = (this.inT || 0) + rdt;
    if (this.inT >= 0.025) { this.inT = 0; D.Net.send({ t: 'i', c: acc }); this.inAcc = {}; }
    this.realT += rdt;
    if (sn && validSnap(sn)) {
      if (sn.ph !== this.phase) { this.phase = sn.ph; if (sn.ph === 'fight') { this.barsTarget = 22; D.Portal.gameplayStart(); } else if (sn.ph === 'ko') D.Portal.gameplayStop(); }
      var nn = function (v, lo, hi) { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
      this.pt = nn(sn.pt, 0, 999); this.fightT = nn(sn.ft, 0, 999); this.flash = Math.max(this.flash, nn(sn.fl, 0, 1)); if (sn.sk) this.shake(nn(sn.sk, 0, 30), 0.1);
      this.winner = sn.w >= 0 ? this.f[sn.w] : null;
      if (sn.ph === 'ko' && sn.w >= 0 && !this.guestPaid) { this.guestPaid = true; if (sn.w === 1) { addCoins(12); S.league = (S.league || 0) + 20; toast(T('LIGA  ·  +20', 'LEAGUE  ·  +20'), leagueName()); } else S.league = Math.max(0, (S.league || 0) - 10); saveSettings(); }
      if (sn.so && typeof sn.so === 'object') { this.standoff = this.standoff || {}; ['t', 'cued'].forEach(function (k) { if (typeof sn.so[k] === 'number' || typeof sn.so[k] === 'boolean') this.standoff[k] = sn.so[k]; }, this); }
      this.lock = sn.lk ? { t: sn.lk.t, m: sn.lk.m, a: this.f[0], b: this.f[1] } : null;
      sn.f.forEach(function (fs, i) { netFighter(self.f[i], fs); });
      var nA = 0, nS = 0, nP = 0, num = function (v, a, b) { return isFinite(v) ? clamp(+v, a, b) : undefined; };
      (sn.ev || []).slice(-60).forEach(function (e) { if (!Array.isArray(e)) return;
        if (e[0] === 'a' && typeof e[1] === 'string' && /^[a-z]{2,14}$/i.test(e[1]) && nA++ < 12) D.Audio.play(e[1], typeof e[2] === 'boolean' ? e[2] : num(e[2], 0, 4), num(e[3], 20, 4000), num(e[4], 0, 1.5));
        else if (e[0] === 's' && isFinite(e[1]) && isFinite(e[2]) && nS++ < 8) Match.prototype.sparkBurst.call(self, clamp(+e[1], -500, 2000), clamp(+e[2], -300, 900), clamp(e[3] | 0, 0, 30), clamp(+e[4] || 1, 0, 3));
        else if (e[0] === 'p' && (e[1] === 0 || e[1] === 1) && nP++ < 4) { var ptx = popText(e[2]); if (ptx) Match.prototype.popup.call(self, self.f[e[1]], ptx, typeof e[3] === 'string' && /^(#[0-9a-f]{3,8}|rgba?\([0-9., ]{5,40}\))$/i.test(e[3]) ? e[3] : D.BONE, num(e[4], 0.3, 2.5), !!e[5]); }
      });
    }
    this.flash = Math.max(0, this.flash - rdt * 3); this.shakeT = Math.max(0, this.shakeT - rdt); if (this.shakeT <= 0) this.shakeA = 0;
    this.bars = lerp(this.bars, this.barsTarget, 1 - Math.pow(0.001, rdt));
    var wind = windOf(this.scene.t);
    this.f.forEach(function (f) { f.updateCloth(rdt, wind); });
    this.scene.update(rdt, wind); this.updateParticles(rdt); this.updateCamera(rdt);
    this.popups = this.popups.filter(function (p) { p.t += rdt; return p.t < p.dur; });
    if (this.phase === 'ko' && this.pt > 2.6 && !App.overlay) openOverlay('result');
  };
  Match.prototype.p1Set = function () { if (this.opts.online || (this.mode === 'versus' && this.opts.cpu2 && !this.opts.cpu1)) return 'solo'; return this.opts.coop || this.mode !== 'story' ? 'p1' : 'solo'; };
  Match.prototype.separate = function () {
    var p0 = this.f[0];
    var kk = this.f[1];
    this.extras.forEach(function (ap) {
      if (ap.state !== 'dead' && kk.state !== 'dead' && Math.abs(ap.x - kk.x) < 46) ap.x = clamp(kk.x + (ap.x >= kk.x ? 1 : -1) * 46, D.ARENA_L, D.ARENA_R);
      if (ap.state === 'dead' || ap.state === 'roll' || p0.state === 'roll' || Math.abs(ap.y - p0.y) > 70) return;
      var d = ap.x - p0.x, md = 70; if (Math.abs(d) < md) { ap.x = clamp(p0.x + (d >= 0 ? 1 : -1) * md, D.ARENA_L, D.ARENA_R); }
    });
    var rv = this.f[1];
    this.allies.forEach(function (al) {
      if (al.state === 'dead' || al.state === 'roll' || rv.state === 'roll' || rv.state === 'dead' || Math.abs(al.y - rv.y) > 70) return;
      var d = al.x - rv.x, md = 80; if (Math.abs(d) < md) al.x = clamp(rv.x + (d >= 0 ? 1 : -1) * md, D.ARENA_L, D.ARENA_R);
      var d2 = al.x - p0.x; if (p0.state !== 'dead' && Math.abs(d2) < 22 && Math.abs(al.y - p0.y) < 70) { var push = (22 - Math.abs(d2)) / 2 * (d2 >= 0 ? 1 : -1); al.x = clamp(al.x + push, D.ARENA_L, D.ARENA_R); p0.x = clamp(p0.x - push, D.ARENA_L, D.ARENA_R); }
    });
    var a = this.f[0], b = this.f[1];
    if (a.state === 'roll' || b.state === 'roll' || a.state === 'dead' || b.state === 'dead') return;
    if (a.sliced || b.sliced) return;
    if (a.state === 'attack' && a.move.dash) return;
    if (b.state === 'attack' && b.move.dash) return;
    if (Math.abs(a.y - b.y) > 70) return;
    var minD = 86 * (a.C.scale + b.C.scale) / 2, dx = b.x - a.x, d = Math.abs(dx);
    if (d < minD) {
      var s = dx >= 0 ? 1 : -1, push = minD - d;
      // se frena el que empuja; si ninguno empuja, se reparten
      var wa = Math.max(0, a.vx * s), wb = Math.max(0, -b.vx * s), tot = wa + wb;
      var ka = tot > 0 ? wa / tot : 0.5, kb = 1 - ka;
      a.x -= s * push * ka; b.x += s * push * kb;
      // contra la pared: el otro cede
      if (a.x < D.ARENA_L) { b.x += D.ARENA_L - a.x; a.x = D.ARENA_L; }
      if (a.x > D.ARENA_R) { b.x -= a.x - D.ARENA_R; a.x = D.ARENA_R; }
      if (b.x < D.ARENA_L) { a.x += D.ARENA_L - b.x; b.x = D.ARENA_L; }
      if (b.x > D.ARENA_R) { a.x -= b.x - D.ARENA_R; b.x = D.ARENA_R; }
      if (s * a.vx > 0) a.vx = 0;
      if (s * b.vx < 0) b.vx = 0;
    }
  };

  // ---------- golpes ----------
  Match.prototype.tryHit = function (att, def, m) {
    if (!att.hitDone && att === this.f[0] && this.extras.length && def === this.f[1]) {
      this.tryHitOne(att, def, m);
      for (var ei = 0; ei < this.extras.length && !att.hitDone; ei++) if (this.extras[ei].state !== 'dead') this.tryHitOne(att, this.extras[ei], m);
      return;
    }
    if (att.isExtra && att.hitDone) return;
    this.tryHitOne(att, def, m);
  };
  Match.prototype.tryHitOne = function (att, def, m) {
    if (att.hitDone || def.state === 'dead' || this.phase !== 'fight' || att.fallT > 0 || this.lock) return;
    var dx = (def.x - att.x) * att.face;
    var inRange;
    if (m.ranged) inRange = dx > -20 && dx < m.ranged;
    else if (m.dash) inRange = dx > -36 && dx < 46;
    else inRange = (dx > -18 && dx < 44 * def.C.scale) || this.bladeTouches(att, def);
    if (!inRange) return;
    if (m.low && def.y < G - 24) { if (this.tut && this.tut.step === 4 && def === this.f[0] && !att.hitDone) { att.hitDone = true; this.tutDone(); } return; }            // lo saltó
    if (def.y < G - 120) return;
    if (def.invulnerable()) {
      if (def.state === 'roll' && !att.dodgedOnce) {
        att.dodgedOnce = true; att.hitDone = true;
        if (this.tut && this.tut.step === 4 && def === this.f[0]) this.tutDone();
        if (def.st < 0.16) {                         // esquiva perfecta
          def.spirit = Math.min(100, def.spirit + 15); def.stats.perfect++; def.focus = Math.min(100, def.focus + 34);
          this.slowmo(0.45, 0.3); D.Audio.play('perfect');
          this.popup(def, T('Esquiva perfecta', 'Perfect dodge'), D.BONE);
        }
      }
      return;
    }
    // choque de espadas: los dos golpes salen a la vez
    if (def.state === 'attack' && !m.unblockable && !def.move.unblockable && def.facing(att) &&
        def.st >= def.move.s * 0.82 && def.st < def.move.s + def.move.a + 0.02 && !def.hitDone && !(def.move.armor && def.st < def.move.s) && !(def.C.poise && def.st < def.move.s) && !(def.charge > 0 && def.st < def.move.s)) {
      return this.clash(att, def);
    }
    att.hitDone = true; att.dodgedOnce = false;
    if (!this.birdsGone) { this.birdsGone = true; this.scene.scareBirds(); }
    if (this.tut && att === this.f[0]) { if (this.tut.step === 0 && (att.moveId === 'light3' || ++this.tut.count >= 3)) this.tutDone(); if (this.tut.step === 1 && att.moveId === 'heavy') this.tutDone(); }
    var b = att.bladeWorld(), px = (b.tip[0] + b.mid[0]) / 2, py = clamp((b.tip[1] + b.mid[1]) / 2, def.y - 140 * def.C.scale, def.y - 30);
    px = clamp(px, Math.min(att.x, def.x) - 20, Math.max(att.x, def.x) + 20);
    var facing = def.facing(att);
    if (facing && (m.low ? def.canBlockMove(m) : (!m.unblockable && def.canBlockMove(m)))) {
      if (def.inParryWindow()) return this.parry(att, def, m, px, py);
      return this.block(att, def, m, px, py);
    }
    this.hit(att, def, m, px, py);
  };

  // ¿la hoja (donde se ve) toca el cuerpo del rival?
  Match.prototype.bladeTouches = function (att, def) {
    var sc = def.C.scale, x0 = def.x - 24 * sc, x1 = def.x + 24 * sc, y0 = def.y - 150 * sc, y1 = def.y + 4;
    var b = att.bladeWorld(), pts = [];
    for (var t = 0.15; t <= 1.001; t += 0.085) pts.push([b.h[0] + Math.cos(b.ang) * b.len * t, b.h[1] + Math.sin(b.ang) * b.len * t]);
    // también el barrido desde la posición anterior de la punta
    var tr = att.trail;
    if (tr.length) { var l = tr[tr.length - 1]; for (var k = 0; k <= 4; k++) pts.push([lerp(l.tx, b.tip[0], k / 4), lerp(l.ty, b.tip[1], k / 4)]); }
    for (var i = 0; i < pts.length; i++) if (pts[i][0] > x0 && pts[i][0] < x1 && pts[i][1] > y0 && pts[i][1] < y1) return true;
    return false;
  };

  Match.prototype.clash = function (a, b) {
    a.hitDone = b.hitDone = true;
    var now = this.fightT;
    this.clashLog = this.clashLog.filter(function (t0) { return now - t0 < 2.5; }); this.clashLog.push(now);
    if (this.clashLog.length >= 2 && this.phase === 'fight' && !this.tut && !a.isExtra && !b.isExtra && !a.isAlly && !b.isAlly) { this.startLock(a, b); return; }
    var mx = (a.x + b.x) / 2, my = G - 95;
    [a, b].forEach(function (f) {
      f.stun = 0.2; f.setState('blockstun'); f.vx = (f.x < mx ? -1 : 1) * 260;
      f.spirit = Math.min(100, f.spirit + 6); f.trail = [];
    });
    this.sparkBurst(mx, my, 36, 1.5);
    this.freeze = 0.06; this.slowmo(0.6, 0.15); this.shake(4, 0.15); this.flash = 0.15;
    D.Audio.play('clang', true); D.Audio.play('parry');
    this.popups.push({ x: mx, y: my - 50, text: T('¡CHOQUE!', 'CLASH!'), color: D.BONE, t: 0, dur: 0.9 });
  };

  Match.prototype.parry = function (att, def, m, px, py) {
    weaponFx(this, att);
    if (this.tut && this.tut.step === 3 && def === this.f[0]) this.tutDone();
    att.guard -= m.g * 1.3 + 14; att.guardDelay = 1.6;
    def.guard = Math.min(def.C.guard, def.guard + 8); def.spirit = Math.min(100, def.spirit + 22); def.stats.parries++; if (def.isPlayer) buzz([16, 40, 16]);
    var perfect = def.blockPressT < 0.08;
    def.parryRow = def.lastParryT !== undefined && this.fightT - def.lastParryT < 6 ? (def.parryRow || 0) + 1 : 1; def.lastParryT = this.fightT;
    def.parryFlash = 0.22; def.lastBlockPress = -9; def.parryOk = true;
    def.counterT = 0.65; if (!att.isExtra) def.focus = Math.min(100, def.focus + 34);
    var rowStun = 0; if (def.C.parryPush) { att.vx = -att.face * 560; this.popup(def, T('¡VENDAVAL!', 'GALE!'), D.BONE, 0.9); }
    if (def.state !== 'block') def.setState('block');
    this.sparkBurst(px, py, 30, 1.4);
    this.freeze = 0.07; this.slowmo(0.5, 0.22); this.shake(4, 0.18); this.flash = 0.2;
    D.Audio.play('parry');
    if (perfect) { this.slowmo(0.3, 0.35); this.goldF = 0.45; D.Audio.play('perfect'); this.popup(def, T('PARRY PERFECTO', 'PERFECT PARRY'), '#f3d98f', 1.1); }
    else this.popup(def, 'PARRY', D.BONE);
    if (def.parryRow >= 3 && att.state !== 'dead') {
      // tres parrys seguidos: contraataque, el rival queda abierto
      def.parryRow = 0; rowStun = 0.9; att.stun = 0.9; att.setState('stagger'); att.vx = -att.face * 220; def.spirit = Math.min(100, def.spirit + 30);
      this.popup(att, T('¡CONTRAATAQUE!', 'COUNTER!'), ACC, 1.3); this.shake(6, 0.25); if (def.isPlayer) buzz([30, 30, 60]);
    }
    if (perfect && m.heavy && !this.tut && att.disarmT <= 0) {
      // parry perfecto a un pesado: la espada sale volando
      att.disarmT = 1.9;
      this.dropped.push({ owner: att, x: att.x + att.face * 30, y: G - 160, vx: -att.face * 90 + (Math.random() - 0.5) * 60, vy: -300, a: 0, va: 11, stuck: false, len: att.C.blade * att.C.scale });
      this.popup(att, T('¡DESARMADO!', 'DISARMED!'), D.CRIMSON, 1.4);
      if (def === this.f[0] && this.mode === 'story') achieve('disarm');
      this.slowmo(0.35, 0.35);
    }
    if (att.guard <= 0) this.breakGuard(att);
    else { att.stun = Math.max(rowStun, (m.heavy ? 0.8 : 0.6) + (def.C.parryPush ? 0.2 : 0)); att.setState('stagger'); if (!def.C.parryPush && !rowStun) att.vx = -att.face * 140; }
  };

  Match.prototype.block = function (att, def, m, px, py) {
    weaponFx(this, att);
    if (this.tut && this.tut.step === 2 && def === this.f[0] && ++this.tut.count >= 2) this.tutDone();
    def.guard -= Math.max(m.g, m.low ? 12 : 0) * 1.1 * (def.disarmT > 0 ? 2 : 1); def.guardDelay = 1.2; def.stats.blocks++;
    if (def.isPlayer) buzz(m.heavy ? 18 : 8);
    def.stun = m.heavy ? 0.24 : 0.13; def.setState('blockstun'); def.vx = att.face * (m.knock || 100) * 0.55;
    att.vx = -att.face * 60;
    // golpear una guardia firme te hace rebotar: machacar no sirve
    if (!m.heavy && !m.special && def.C.poise) { att.stun = 0.22; att.setState('blockstun'); att.vx = -att.face * 160; att.trail = []; }
    this.sparkBurst(px, py, m.heavy ? 16 : 9, m.heavy ? 1 : 0.7);
    this.freeze = m.heavy ? 0.03 : 0.015; this.shake(m.heavy ? 3 : 1.5);
    D.Audio.play('clang', m.heavy);
    this.popup(def, T('BLOQUEA', 'BLOCKED'), 'rgba(239,228,204,0.8)', 0.8);
    if (def.guard <= 0) this.breakGuard(def);
  };

  Match.prototype.breakGuard = function (f) {
    var pl0 = this.f[0]; if (f !== pl0 && pl0.isPlayer && !pl0.isAI && !this.opts.cinema && S.stats) S.stats.guardBreaks = (S.stats.guardBreaks || 0) + 1;
    f.guard = 0; f.setState('broken'); f.vx = -f.face * 160;
    D.Audio.play('broken'); this.shake(6, 0.3); this.slowmo(0.55, 0.3);
    this.popup(f, T('GUARDIA ROTA', 'GUARD BROKEN'), D.CRIMSON);
  };

  // vibración del celular según lo que pasa (corta al bloquear, fuerte con el pesado, doble en el parry)
  function buzz(p, force) {
    if (!I.usedTouch || S.noRumble || !navigator.vibrate || window.top !== window || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    if (!force && App.time - (App.vibT || 0) < 0.1) return; App.vibT = App.time; var vk = [0.6, 1, 1.6][S.vibK === undefined ? 1 : S.vibK] || 1;
    if (vk !== 1) p = Array.isArray(p) ? p.map(function (v, i) { return i % 2 ? v : Math.round(v * vk); }) : Math.round(p * vk);
    try { navigator.vibrate(p); } catch (e) {}
  }
  Match.prototype.hit = function (att, def, m, px, py) {
    weaponFx(this, att);
    // marca del corte en la ropa del rival (se borra sola)
    if (!m.shove && def.state !== 'dead' && px !== undefined) { def.cuts = (def.cuts || []).filter(function (c0) { return c0.t < 7; }); if (def.cuts.length < 5) def.cuts.push({ dx: (px - def.x) * def.face, dy: def.y - py, a: (att.face > 0 ? -0.5 : 0.5) + (Math.random() - 0.5) * 0.6, len: m.heavy || m.special ? 30 : 18, t: 0 }); }
    if (def.isPlayer || att.isPlayer) buzz(def.isPlayer ? ((m.heavy || m.special) ? 40 : 22) : 10);
    if (def.isPlayer) D.Pad.rumble(def === this.f[0] ? 0 : 1, (m.heavy || m.special) ? 0.9 : 0.45, (m.heavy || m.special) ? 180 : 100);
    if (att.isPlayer) D.Pad.rumble(att === this.f[0] ? 0 : 1, 0.25, 60);
    if ((m.heavy || m.special || m.finisher) && !m.shove) { if (!S.calm) this.camKick = (att.face > 0 ? 1 : -1) * (m.special ? 0.04 : 0.026); if (this.slashes.length < 6) this.slashes.push({ x: px || def.x, y: py || def.y - 80, ang: (att.face > 0 ? -0.5 : 0.5) + (Math.random() - 0.5) * 0.5, len: m.special ? 230 : 160, t: 0, seed: Math.floor(Math.random() * 999) }); }
    if (m.shove) {
      var wasBlocking = def.state === 'block' || def.state === 'blockstun';
      if (def.state === 'broken' || (def.state === 'attack' && def.move.armor && def.st < def.move.s)) { def.vx = att.face * m.knock * 0.5; D.Audio.play('armor'); return; }
      def.guard -= m.g; def.guardDelay = 1.3; def.vx = att.face * m.knock;
      D.Audio.play('armor'); this.shake(3, 0.15); this.dust(def.x, 8);
      if (def.guard <= 0) this.breakGuard(def);
      else if (def.state !== 'broken' && def.state !== 'dead') { def.stun = wasBlocking ? 0.4 : 0.3; def.setState(wasBlocking ? 'stagger' : 'hit'); }
      this.popup(def, T('EMPUJÓN', 'SHOVE'), 'rgba(239,228,204,0.85)', 0.8);
      return;
    }
    var dmg = (def.C.defense || 1) * m.dmg * (this.mode === 'story' ? ((att === this.f[1] || att.isExtra) ? this.diff.rivalDmg * (this.opts.road ? 1 : (this.chap.dmg || 1)) * (S.diff === 0 && this.ch >= 3 ? 0.8 : 1) : this.diff.playerDmg) : 1), broken = def.state === 'broken', finisher = broken && (m.heavy || m.special);
    // machacar golpes rápidos rinde cada vez menos: desde el 4.º seguido (cada uno a <2 s del anterior), −20 % por golpe (mínimo 30 %)
    if (def.isAI && !att.isAI && !m.heavy && !m.special && !finisher) { var nowC = this.fightT || 0; att.chainN = (nowC - (att.chainT === undefined ? -9 : att.chainT) < 2) ? (att.chainN || 0) + 1 : 1; att.chainT = nowC; dmg *= Math.max(0.3, 1 - 0.2 * Math.max(0, att.chainN - 3)); }
    if (broken) dmg *= 1.5;
    if (finisher) dmg = 34;
    if (this.opts.training) { if (def === this.f[1] && def.hp - dmg < 200) def.hp = 999; if (def === this.f[0] && def.hp - dmg < def.C.hp * 0.15) { def.hp = def.C.hp; this.popup(def, T('VIDA LLENA', 'HEALTH REFILLED'), D.BONE, 1); } }
    if (m.heavy && att.chargeMul > 1) { dmg *= att.chargeMul; if (att.chargeMul > 1.6) this.popup(att, T('CARGADO', 'CHARGED'), D.BONE, 0.8); }
    if (att.counterT > 0 && !finisher) { att.focus = Math.min(100, att.focus + 20); dmg *= 1.8 * (att.C.counterMul || 1); att.counterT = 0; att.stats.counters++; this.popup(att, T('¡CONTRAATAQUE!', 'COUNTER!'), D.CRIMSON, 1.1); this.slowmo(0.45, 0.2); }
    if (def.disarmT > 0) dmg *= 1.4;
    dmg = Math.min(dmg, m.dmg * 2.2 * (this.mode === 'story' ? ((att === this.f[1] || att.isExtra) ? this.diff.rivalDmg : this.diff.playerDmg) : 1));
    if (finisher) dmg = 34;
    if (this.opts.oneHit) dmg = this.opts.road ? (def === this.f[0] ? def.C.hp / 4 + 0.5 : def.C.hp / 2 + 0.5) : def.hp + 1;
    if (this.tutorialMatch && def === this.f[0]) dmg *= this.tut && this.tut.step < 5 ? 0.3 : 0.55;   // en el tutorial Tetsuo pega flojo: es para aprender
    var armored = def.state === 'attack' && def.st < def.move.s && !m.heavy && !m.special && (def.move.armor || (def.C.poise && def.st >= def.move.s * 0.5));
    // aguante: los grandes absorben algunos golpes rápidos seguidos sin frenarse
    if (!armored && def.C.poise && !m.heavy && !m.special && !broken && (def.state === 'idle' || def.state === 'walk' || def.state === 'hit')) {
      if (def.time - (def.lastPoiseT || -9) > 1.4) def.poiseCount = 0;
      def.lastPoiseT = def.time;
      if ((def.poiseCount || 0) < def.C.poise) { def.poiseCount = (def.poiseCount || 0) + 1; armored = true; }
      else def.poiseCount = 0;
    }
    def.lastHurtT = def.time; def.hp -= dmg; this.lastDmg = dmg;
    if (m.pull) def.vx = -att.face * 420;
    if (att.C.drain && att.hp > 0) att.hp = Math.min(att.C.hp, att.hp + dmg * att.C.drain); def.guard -= m.g * 0.4; def.guardDelay = 1.0; def.flash = 0.08; def.hurtT = 0.35;
    att.combo = (App.time - (att.lastHitT || -9) < 1.3) ? (att.combo || 0) + 1 : 1; att.lastHitT = App.time;
    this.popup(def, '-' + Math.round(dmg), heavyCol(m), 0.9, true);
    att.spirit = Math.min(100, att.spirit + 9); def.spirit = Math.min(100, def.spirit + 4); att.stats.hits++; if (m.heavy) att.stats.heavyHits = (att.stats.heavyHits || 0) + 1;
    var heavy = m.heavy || m.special || finisher;
    this.bleed(px, py, att.face, heavy ? 26 : 14, heavy);
    if (this.tut && this.tut.step < 5) {
      if (def === this.f[0]) def.hp = Math.max(def.hp, def.C.hp * 0.4);
      else if (def.hp < def.C.hp * 0.3) { this.tut.step = 4; this.tut.doneT = 0.99; def.hp = Math.max(def.hp, 1); }
    }
    if (heavy) { this.scene.flatten(def.x); this.scene.cutBamboo(def.x); }
    if (def.isAlly && def.hp <= 0) { def.hp = 0; def.setState('dead'); this.popup(def, T('¡CAE TU ALIADO!', 'YOUR ALLY FALLS!'), D.CRIMSON, 1.3); return; }
    if (def.isExtra && def.hp <= 0) { def.hp = 0; def.setState('dead'); this.popup(def, T('¡TARO CAE!', 'TARO FALLS!'), D.BONE, 1.2); this.scene.flatten(def.x); return; }
    if (this.opts.training && def.hp <= 0) def.hp = 1;
    if (def.hp <= 0) { def.hp = 0; return this.ko(att, def, m, px, py); }
    // anti-encierro: si le meten muchos golpes seguidos, el grande aguanta y responde
    if ((def.C.poise || def.isAI) && !broken) {
      if (def.time - (def.lastTakenT || -9) > 1.1) def.taken = 0;
      def.lastTakenT = def.time; def.taken = (def.taken || 0) + 1;
      if (def.taken >= 4) { def.armorT = 1.3; def.taken = 0; this.popup(def, T('SE SACUDE', 'SHRUGS IT OFF'), D.BONE); if (this.ai && def === this.f[1]) { this.ai.cd = 0; this.ai.forceHeavy = true; } }
      if (def.armorT > 0 && !m.special && !finisher) armored = true;
    }
    if (armored) { def.flinch = 0.18; D.Audio.play('armor'); def.vx += att.face * 12; if (def.state === 'attack' && def.move && def.move.armor && def.st < def.move.s) this.popup(def, T('NO SE INMUTA', 'UNFAZED'), D.BONE); }   // solo si de verdad está atacando con armadura
    else def.takeHit(m.stun, att.face, m.knock || 100);
    this.freeze = heavy ? 0.085 : 0.035; this.shake(heavy ? 5.5 : 2.5); this.zoomKick = Math.max(this.zoomKick || 0, heavy ? 0.022 : 0.01);
    D.Audio.play('hit', heavy);
    if (finisher) {
      this.cine = { t: 0, dur: 1.0, kind: 'finisher', focus: def };
      this.slowmo(0.25, 0.8); this.flash = 1; this.barsTarget = 64;
      this.cut = { x: px, y: py, ang: att.face > 0 ? 0.32 : Math.PI - 0.32, t: 0 };
      D.Audio.play('shing'); D.Audio.play('drum', 0, 120, 0.9);
      this.popup(def, T('REMATE', 'FINISHER'), D.CRIMSON, 1.6);
      def.guard = def.C.guard * 0.5; def.setState('hit'); def.stun = 0.9; def.vx = att.face * 260;
    }
  };

  Match.prototype.ko = function (att, def, m, px, py) {
    // en el tutorial nadie pierde: si Akari cae, se levanta con algo de vida y sigue (nunca una «Derrota» como primera experiencia)
    if (this.tutorialMatch && def === this.f[0] && this.phase === 'fight') { def.hp = Math.round(def.C.hp * 0.45); def.flash = 0.1; if (att && att.hp > 0) { att.vx = -att.face * 260; att.stun = Math.max(att.stun || 0, 0.8); } this.popup(def, T('¡DE PIE OTRA VEZ!', 'BACK ON YOUR FEET!'), D.BONE, 1.2); return; }
    // remate de cine: manchas de tinta que enmarcan la pantalla
    if (this.phase === 'fight' && !S.calm && !this.opts.cinema) { var bl = [], rr = Math.random, sdir = att && att.face ? att.face : 1; for (var bi = 0; bi < 8; bi++) { var lf = bi % 2 === 0, bx = lf ? 10 + rr() * 80 : W - 10 - rr() * 80, by = H * 0.38 + rr() * H * 0.42; bl.push({ x: bx, y: by, r: 10 + rr() * 26, d: rr() * 0.25, sd: rr() * 1000, dir: sdir }); } this.inkSplash = { t: 0, blobs: bl }; }   // salpicaduras irregulares solo a los costados (nunca sobre las barras ni el HUD)
    if (this.phase === 'fight' && (def.isPlayer || att.isPlayer)) buzz(def.isPlayer ? [90, 60, 160] : [40, 50, 90], true);
    if (this.phase === 'ko') return;
    this.popups = [];   // el cuadro congelado del KO sale limpio, sin avisos viejos
    this.phase = 'ko'; this.pt = 0; this.winner = att.isAlly ? this.f[0] : (this.extras && this.extras.indexOf(att) >= 0 ? this.f[1] : att);
    if (this.winner === this.f[0] && this.f[0].isPlayer && !this.opts.cinema) { var vf = VFX[S.cos.vfx | 0]; if (vf && vf.v && unlocked(vf, 'v' + (S.cos.vfx | 0))) victoryFx(this, vf.v); }
    var tilt = m.strike === 'strikeL2' ? -0.5 : m.strike === 'strikeL1' ? 0.14 : m.strike === 'strikeH' ? 1.3 : m.strike === 'strikeSweep' ? 0.05 : 0.02;
    var ang = (att.face > 0 ? 0 : Math.PI) + tilt * att.face;
    if (m.strike === 'strikeH') py = def.y - 90 * def.C.scale;
    this.koMove = m;
    this.snapNow();
    this.koByPlayer = att === this.f[0]; this.koCharged = att === this.f[0] && att.chargeMul > 1.3;
    this.scene.flatten(def.x); this.scene.cutBamboo(def.x);
    this.extras.forEach(function (ap) { if (ap.state !== 'dead') { ap.setState('idle'); ap.vx = 0; } });
    def.setState('dead'); def.flash = 0.02;
    this.cine = { t: 0, dur: 2.2, kind: 'ko', focus: def };
    var firstK = att === this.f[0] && this.mode === 'story' && !this.tutorialMatch && !((S.stats && S.stats.wins) || 0); this.slowmo(firstK ? 0.2 : 0.28, firstK ? 1.8 : 1.0); this.flash = 0.7; this.barsTarget = 70; this.freeze = firstK ? 0.45 : 0.3;
    this.cut = { x: px, y: py, ang: ang, t: 0 };
    D.Audio.play('shing'); D.Audio.play('hit', true); D.Audio.play('drum', 0.05, 140, 1); D.Audio.wind(0.06, 0.1);
    if (goreOn()) this.slice(def, att, ang);
    else this.sparkBurst(px, py, 40, 1.5);
    this.bleed(px, py, att.face, 60, true);
    this.scene.burstPetals(24, W / 2, H / 2);
    D.Portal.gameplayStop();
  };

  // Partir al vencido a lo largo del corte
  Match.prototype.slice = function (def, att, ang) {
    var n = def.toWorld(def.pose.neck), h = def.toWorld(def.pose.hip);
    var P = { x: (n[0] + h[0]) / 2 + (Math.random() - 0.5) * 6, y: lerp(n[1], h[1], 0.45) };
    var dxl = Math.cos(ang), dyl = Math.sin(ang), nx = -dyl, ny = dxl;
    var hd = def.toWorld(def.pose.head), side = ((hd[0] - P.x) * nx + (hd[1] - P.y) * ny) > 0 ? 1 : -1;
    def.sliced = {
      P: P, dx: dxl, dy: dyl, nx: nx * side, ny: ny * side,
      up: { ox: 0, oy: 0, a: 0, vx: att.face * 30 + dxl * 20 * att.face, vy: -40, va: att.face * 0.9, rest: false },
      low: { a: 0, t: 0 }
    };
    def.rot = 0;
  };

  Match.prototype.updatePieces = function (dt) {
    var self = this;
    this.f.forEach(function (f) {
      var s = f.sliced; if (!s) return;
      var u = s.up;
      if (!u.rest) {
        u.vy += 900 * dt; u.ox += u.vx * dt; u.oy += u.vy * dt; u.a += u.va * dt;
        if (s.P.y + u.oy > G - 16) {
          u.oy = G - 16 - s.P.y; u.rest = true; u.vx = 0;
          self.dust(s.P.x + u.ox, 8); D.Audio.play('land');
          if (goreOn()) addDecal(self, { x: s.P.x + u.ox, w: 46, h: 6, a: 0.9 });
        }
      }
      s.low.t += dt;
      s.low.a = -f.face * D.easeIn(clamp((s.low.t - 0.25) / 0.7, 0, 1)) * 1.4;
      // gotea sangre del corte
      if (goreOn() && Math.random() < dt * 30 && s.low.t < 3.5) {
        var dir = Math.random() < 0.5 ? 1 : -1;
        self.blood.push({ x: s.P.x + u.ox * (dir > 0 ? 1 : 0), y: s.P.y + u.oy * (dir > 0 ? 1 : 0), vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 120, l: 1.2, s: 1.5 + Math.random() * 2.5, mist: false });
      }
    });
  };

  // ---------- tutorial ----------
  var TUT = [
    { es: 'Golpe rápido', en: 'Quick strike', act: 'light', k2: { es: '3 seguidos = combo', en: '3 in a row = combo' } },
    { es: 'Golpe pesado', en: 'Heavy strike', act: 'heavy', k2: { es: 'lento pero fuerte', en: 'slow but strong' } },
    { es: 'Bloquear', en: 'Block', act: 'block', k2: { es: 'mantén pulsado cuando ataque', en: 'hold it when he attacks' } },
    { es: 'Parry', en: 'Parry', act: 'block', k2: { es: 'tócalo JUSTO cuando el golpe llega', en: 'tap it RIGHT as the blow lands' } },
    { es: 'Destello rojo: no se puede bloquear', en: 'Red flash: unblockable', act: 'roll', k2: { es: 'rueda para esquivar (o salta)', en: 'roll to dodge (or jump)' } },
    { es: 'Rompe su guardia y remata', en: 'Break his guard and finish him', act: 'heavy', k2: { es: 'ahora va en serio', en: 'now it is for real' } }
  ];
  Match.prototype.tutDone = function () {
    var t = this.tut; if (!t || t.doneT >= 0) return;
    t.doneT = 0; D.Audio.play('spiritFull');
  };
  Match.prototype.updateTutorial = function (rdt) {
    if (this.tutFin && !this.tutFin.done && this.ai && (this.f[1].stats.blocks || 0) >= this.tutFin.b0 + 2) { this.tutFin.done = true; this.ai.cfg.block = this.tutFin.blk; }   // tras parar 2 golpes, pelea normal (intercambio de ~15 s, no 3 s de machaque)
    var t = this.tut; if (!t || this.phase !== 'fight') return;
    t.t += rdt;
    // saltar con Enter; si alguien se traba, el paso avanza solo
    if (t.step < 5 && (I.pressed('Enter') || I.pressed('NumpadEnter'))) { t.step = 4; t.doneT = 0.99; }
    // ¿el jugador intentó algo en este paso? (atacar, bloquear o rodar). Solo entonces el paso puede avanzar solo
    var pf = this.f[0]; if (pf.state === 'attack' || pf.state === 'block' || pf.state === 'roll' || pf.state === 'blockstun') { t.tried = true; t.lastAct = t.t; }
    t.nudge = t.step < 5 && t.doneT < 0 && t.t - (t.lastAct || 0) > 8;   // 8 s sin tocar nada: la tecla del paso parpadea en grande
    if (t.step < 5 && t.doneT < 0 && t.t > 16 && t.tried) { t.moveOn = 2.6; this.tutDone(); }   // el aviso va DENTRO del panel, en la línea de ayuda (nada encimado)
    if (t.moveOn > 0) t.moveOn -= rdt;
    if (t.doneT >= 0) {
      t.doneT += rdt;
      if (t.doneT > 1.0) { t.step++; t.doneT = -1; t.count = 0; t.t = 0; t.cd = 1.2; t.tried = false; t.lastAct = 0;
        if (t.step === 5) { try { localStorage.setItem('usc.tutDone', '1'); } catch (e) {} achieve('tutorial'); this.f[1].hp = Math.round(this.f[1].C.hp * 0.5); this.f[0].hp = this.f[0].C.hp; if (this.ai && this.ai.cfg) { var tc = this.ai.cfg; this.tutFin = { b0: this.f[1].stats.blocks || 0, blk: tc.block, par: tc.parry }; tc.block = 0.85; tc.meditate = false; tc.aggro *= 0.55; tc.parry *= 0.4; tc.react = tc.react.map(function (v) { return v + 0.1; }); } } }
    }
    if (t.step === 5 && t.t > 3.5) this.tut = null;
    if (this.f[0].hp < this.f[0].C.hp * 0.4 && t && t.step < 5) this.f[0].hp = this.f[0].C.hp * 0.4;
  };
  Match.prototype.tutorialAI = function (dt) {
    var me = this.f[1], opp = this.f[0], t = this.tut, c = { dir: 0 };
    var dist = Math.abs(opp.x - me.x), toward = opp.x > me.x ? 1 : -1;
    if (t.step < 2 || t.doneT >= 0) { if (dist > 135) c.dir = toward; return c; }
    t.cd -= dt;
    if (!me.can()) return c;
    if (dist > 125) { c.dir = toward; return c; }
    if (t.cd <= 0) {
      t.cd = t.step === 2 ? 2.0 : 2.6;
      if (t.step === 2) c.light = true;
      else if (t.step === 3) c.heavy = true;
      else if (t.step === 4) me.startMove('sweep');
    }
    return c;
  };
  Match.prototype.drawTutorial = function (g) {
    var t = this.tut;
    // paso final sin panel: una línea corta y fija hasta ganar, para que el jugador nuevo sepa qué hacer
    if (!t && this.tutorialMatch && this.phase === 'fight' && !App.overlay && !this.lock) { this.tutHintT = (this.tutHintT || 0) + App.dt; g.save(); g.globalAlpha = clamp(this.tutHintT * 2, 0, 1); inkHalo(g, W / 2, 132, 520, 64, 0.6); serif(g, T('Acércate y termínalo', 'Close in and finish him'), W / 2, 128, 22, D.BONE, true); spaced(g, T('PASO 6 / 6', 'STEP 6 / 6'), W / 2, 152, 8.5, 'rgba(239,228,204,0.6)', 3); g.restore(); return; }
    if (!t || this.phase !== 'fight' || App.overlay) return;
    var d = TUT[t.step]; if (!d) return;
    var a = clamp(t.t * 3, 0, 1) * (t.step === 5 ? clamp((3.5 - t.t) / 0.5, 0, 1) : 1);
    g.save(); g.globalAlpha = a;
    panel(g, W / 2 - 250, 106, 500, t.step < 5 ? 102 : 80);
    spaced(g, (T('PASO ', 'STEP ') + (t.step + 1) + ' / 6'), W / 2, 124, 9, 'rgba(239,228,204,0.5)', 3);
    var title = L(d), keys = isTouchDevice() ? (BTN_LABEL[d.act] ? [T(BTN_LABEL[d.act][0], BTN_LABEL[d.act][1])] : []) : KEYS.solo[d.act].filter(function (x) { return x; }).map(keyName);
    g.font = 'italic 600 22px ' + D.SERIF;
    var tw = g.measureText(title).width, kcw = isTouchDevice() ? 110 : 62, kw = keys.length * kcw, tot = tw + (keys.length ? kw + 14 : 0), x = W / 2 - tot / 2;
    serif(g, title, x + tw / 2, 148, 22, D.BONE);
    keys.forEach(function (k, i) { var kx = x + tw + 14 + i * kcw + kcw / 2 - 3; if (t.nudge) { var pz = 1 + 0.25 * Math.abs(Math.sin(App.time * 5)); g.save(); g.translate(kx, 148); g.scale(pz, pz); keyChip(g, k, 0, 0, 30); g.restore(); } else keyChip(g, k, kx, 148, 30); });
    spaced(g, L(d.k2).toUpperCase(), W / 2, 172, 9, 'rgba(239,228,204,0.7)', 2.5);
    if (t.moveOn > 0 && t.step < 5) spaced(g, T('SIGAMOS   ·   LO PRACTICARÁS EN LOS DUELOS', 'MOVING ON   ·   YOU WILL PRACTICE IT IN DUELS'), W / 2, 195, 8.5, '#e0a3a8', 2.5);
    else if (t.step < 5) {
      spaced(g, (t.step < 2 ? T('TETSUO NO ATACA: PRACTICA TRANQUILO   ·   ', 'TETSUO WILL NOT ATTACK: PRACTICE   ·   ') : '') + (isTouchDevice() ? T('TOCA PARA SALTAR EL TUTORIAL', 'TAP TO SKIP THE TUTORIAL') : T('ENTER  SALTAR EL TUTORIAL', 'ENTER  SKIP THE TUTORIAL')), W / 2, 195, 8.5, 'rgba(239,228,204,0.7)', 2.5);
    }
    if (t.doneT >= 0) {
      var k = clamp(t.doneT * 4, 0, 1);
      g.globalAlpha = k; g.strokeStyle = '#9ad17a'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(W / 2 + 200, 146); g.lineTo(W / 2 + 208, 155); g.lineTo(W / 2 + 222, 136); g.stroke();
    }
    g.restore();
  };
  function keyChip(g, k, x, y, h) {
    g.save(); g.font = '700 ' + (k.length > 2 ? 11 : 14) + 'px ' + D.SANS;
    var w = Math.max(h, g.measureText(k).width + 14);
    if (k.length > 2) { g.fillStyle = D.BONE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, x, y + 1); g.fillStyle = ACC; g.fillRect(x - 12, y + 11, 24, 1.5); g.restore(); return; }
    g.fillStyle = 'rgba(239,228,204,0.08)'; g.strokeStyle = 'rgba(239,228,204,0.6)'; g.lineWidth = 1;
    g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke();
    g.fillStyle = D.BONE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, x, y + 1);
    g.restore();
    return w;
  }

  // ---------- partículas ----------
  // chispas y acero según el arma: lanza fría, hacha y maza cálidas, abanico y hoz claras
  var WTINT = { spear: 'rgba(205,225,255,', naginata: 'rgba(205,225,255,', axe: 'rgba(255,186,120,', staff: 'rgba(255,214,160,', fan: 'rgba(255,246,232,', sickle: 'rgba(225,240,255,', twin: 'rgba(255,240,210,' };
  var WPITCH = { spear: 1.12, naginata: 1.08, axe: 0.72, staff: 0.85, fan: 1.25, sickle: 1.18, twin: 1.1 };
  function weaponFx(M, att) { var w = att && att.C && att.C.weapon; M.sparkTint = WTINT[w] || null; D.Audio.wp = WPITCH[w] || 1; }
  Match.prototype.sparkBurst = function (x, y, n, power) {
    if (S.lowFx) n = Math.ceil(n * 0.5);
    var tint = this.sparkTint || 'rgba(255,236,200,';
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 420) * power;
      this.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, l: 0.25 + Math.random() * 0.35, c: tint });
    }
  };
  Match.prototype.bleed = function (x, y, dir, n, big) {
    if (!goreOn()) { this.sparkBurst(x, y, Math.round(n * 0.5), big ? 1.1 : 0.8); this.splash(x, y, dir, big ? 16 : 8);
      // sin sangre: una salpicadura de tinta queda en el suelo y se desvanece
      addDecal(this, { x: x + dir * (14 + Math.random() * 34), w: big ? 20 : 12, h: big ? 3.6 : 2.6, a: 0.85, ink: true, red: false, t0: this.realT || 0, sd: Math.random() * 10 });
      return; }
    for (var i = 0; i < n; i++) {
      var a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.5 - 0.35 * dir * 0, v = 120 + Math.random() * (big ? 520 : 340);
      this.blood.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 - Math.random() * 120, l: 1.6, s: 1.5 + Math.random() * (big ? 4 : 3), mist: false });
    }
    for (i = 0; i < (big ? 8 : 4); i++) this.blood.push({ x: x, y: y, vx: dir * (40 + Math.random() * 120), vy: -30 - Math.random() * 60, l: 0.5, s: 8 + Math.random() * 12, mist: true });
    this.splash(x, y, dir, big ? 16 : 8);
  };
  // la lluvia salpica con cada corte
  Match.prototype.splash = function (x, y, dir, n) {
    if (this.scene.theme.weather !== 'rain') return;
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; var v = 150 + Math.random() * 320;
      this.blood.push({ x: x, y: y, vx: Math.cos(a) * v + dir * 80, vy: Math.sin(a) * v, l: 0.9, s: 1 + Math.random() * 1.6, water: true }); }
  };
  Match.prototype.wave = function (f, m) {
    this.waves.push({ x: f.x + f.face * 30, dir: f.face, range: m.ranged, t: 0, quake: !!m.quake, chain: f.C.weapon === 'sickle', y0: f.y - 80 * f.C.scale });
    if (m.quake) { this.shake(8, 0.4); this.dust(f.x + f.face * 60, 14); D.Audio.play('drum', 0, 70, 1); D.Audio.play('thunder'); }
    else D.Audio.play('swing', true);
  };
  Match.prototype.updateParticles = function (dt) {
    var self = this;
    this.waves = this.waves.filter(function (w) { w.t += dt; if (w.quake && Math.random() < 0.6) self.dust(w.x + w.dir * w.range * Math.min(1, w.t / 0.3), 2); return w.t < 0.45; });
    this.embers = this.embers || [];
    var hero = this.f[0];
    if ((S.streak || 0) >= 3 && this.mode === 'story' && !App.run && hero.state !== 'dead' && !S.lowFx && Math.random() < Math.min(0.5, 0.08 * S.streak) * dt * 60 && this.embers.length < 40)
      this.embers.push({ x: hero.x + (Math.random() - 0.5) * 30, y: hero.y - 20 - Math.random() * 60, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 50, l: 1 + Math.random() });
    this.slashes = this.slashes.filter(function (sl) { sl.t += dt; return sl.t < 0.55; });
    this.embers = this.embers.filter(function (e) { e.x += e.vx * dt; e.y += e.vy * dt; e.l -= dt; return e.l > 0; });
    this.sparks = this.sparks.filter(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 600 * dt; s.vx *= 0.98; s.l -= dt; return s.l > 0; });
    this.blood = this.blood.filter(function (b) {
      b.l -= dt;
      if (b.mist) { b.x += b.vx * dt; b.y += b.vy * dt; b.s += 20 * dt; return b.l > 0; }
      b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y >= G) {
        if (!b.water) addDecal(self, { x: b.x, w: b.s * (2 + Math.random() * 3), h: b.s * 0.7, a: 0.85 });
        return false;
      }
      return b.l > 0;
    });
    this.dustP = this.dustP.filter(function (d) { d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; return d.l > 0; });
    this.dropped.forEach(function (d) {
      if (d.stuck) return;
      d.vy += 1200 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
      if (d.y > G - 46 && d.vy > 0) { d.stuck = true; d.y = G - 44; d.a = -1.75 + (Math.random() - 0.5) * 0.4; D.Audio.play('armor'); }
    });
    if (this.cut) this.cut.t += dt > 0 ? Math.max(dt, 0.004) : 0.004;
  };

  function heavyCol(m) { return m.heavy || m.special ? '#ff5a5f' : '#f2b0a8'; }
  Match.prototype.popup = function (f, text, color, dur, big) {
    // el mismo aviso no se repite si aún está vivo hace menos de 1 s
    if (!/^-\d/.test(String(text))) for (var pi0 = 0; pi0 < this.popups.length; pi0++) { var q0 = this.popups[pi0]; if (q0.text === text && q0.f === f && q0.t < 1) return; }
    // como mucho 2 avisos de palabras por luchador: al llegar uno nuevo se va el más viejo (nunca 5 encimados)
    if (!/^-\d/.test(String(text))) { var mine = this.popups.filter(function (q) { return q.f === f && !/^-\d/.test(String(q.text)) && q.t < q.dur; }); while (mine.length >= 2) { var old = mine.shift(), oi = this.popups.indexOf(old); if (oi >= 0) this.popups.splice(oi, 1); } }
    var hd = f.toWorld(f.pose.head);
    // los avisos hacen cola: si hay otro vivo cerca, el nuevo va arriba con separación (nunca encimados)
    var x0 = hd[0] + (Math.random() - 0.5) * 10, y0 = hd[1] - 40;
    var hidN = !S.dmgNums; this.popups.forEach(function (p) { if (hidN && /^-\d/.test(String(p.text))) return; if (p.t < p.dur * 0.85 && Math.abs(p.x - x0) < 190 && p.y < y0 + 30) y0 = Math.min(y0, p.y - (p.big || big ? 36 : 28)); });
    y0 = Math.max(y0, hd[1] - 150);
    if (this.tut) y0 = Math.max(y0, 226);   // en el tutorial los avisos nacen debajo del panel del paso (en alemán quedaban tapados)
    this.popups.push({ x: x0, y: y0, text: text, color: color, t: 0, dur: dur || 1.1, big: big, f: f });
  };

  // ---------- cámara ----------
  Match.prototype.updateCamera = function (rdt) {
    if (this.opts.attract && this.phase !== 'ko') this.barsTarget = 58;   // demo: franjas de cine todo el tiempo
    // tensión: los dos con poca vida → late el corazón
    if (this.phase === 'fight' && !this.replay && this.f[0].hp < this.f[0].C.hp * 0.3 && this.f[1].hp < this.f[1].C.hp * 0.3) { this.tenseT = (this.tenseT || 0) - rdt; if (this.tenseT <= 0) { this.tenseT = 1.3; D.Audio.play('heartbeat'); } }
    // clima en vivo: a veces empieza a llover a mitad del duelo
    if (!this.rainDone && this.phase === 'fight' && !this.replay && this.fightT > 18) { this.rainDone = true; var th0 = this.scene && this.scene.theme;
      if (th0 && th0.weather === 'petals' && !th0.dark && !this.opts.online && !this.opts.training && !this.tutorialMatch && !this.opts.cinema && Math.random() < 0.35) { this.rainTheme0 = th0; this.scene.theme = Object.assign({}, th0, { weather: 'rain' }); D.Audio.play('thunder'); } }
    var a = this.f[0], b = this.f[1], cam = this.cam;
    var lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x);
    this.allies.forEach(function (al) { if (al.state !== 'dead') { lo = Math.min(lo, al.x); hi = Math.max(hi, al.x); } });
    var tx = (lo + hi) / 2, dist = hi - lo, tz = clamp(1.3 - dist / 950, 0.86, 1.24);
    if (this.replay) {
      var fr = this.replay.ghosts;
      tx = (fr[0].x + fr[1].x) / 2; tz = this.replay.clip ? clamp(1.3 - Math.abs(fr[0].x - fr[1].x) / 950, 1.0, 1.24) : 1.55;
    } else if (this.cine) {
      var fo = this.cine.focus;
      tx = lerp(tx, fo.x, 0.6); tz = this.cine.kind === 'ko' ? 1.55 : this.cine.kind === 'phase2' ? 1.45 : 1.32;
    } else if (this.phase === 'intro') { tz = lerp(1.2, 1.12, clamp(this.pt / 3, 0, 1)); }
    else if (this.phase === 'fight' && this.f[0].hp < this.f[0].C.hp * 0.3 && this.f[1].hp < this.f[1].C.hp * 0.3 && dist < 520) tz = Math.min(1.34, tz + 0.12);
    // golpe que conecta: un micro-zoom que se suelta enseguida (el bloqueo no lo tiene)
    if (this.zoomKick > 0.0005) { tz += this.zoomKick * 1.6; this.zoomKick *= Math.exp(-rdt * 9); } else this.zoomKick = 0;
    var k = 1 - Math.pow(this.cine ? 0.02 : 0.004, rdt);
    cam.x = lerp(cam.x, tx, k); cam.zoom = lerp(cam.zoom, tz, k);
    var hw = W / 2 / cam.zoom;
    cam.x = clamp(cam.x, -260 + hw, 1400 - hw);
    this.camKick *= Math.pow(0.004, rdt); var koTilt = this.cine && this.cine.kind === 'ko' && !S.calm ? 0.035 * (this.cine.focus.face || 1) * Math.min(1, this.cine.t / 0.5) : 0; cam.rot = (Math.abs(this.camKick) > 0.0005 ? this.camKick : 0) + koTilt;
    var sh = this.shakeA * (this.shakeT > 0 ? 1 : 0);
    cam.sx = (Math.random() - 0.5) * sh * 2; cam.sy = (Math.random() - 0.5) * sh * 2;
  };

  // ---------- fases ----------
  Match.prototype.updateIntro = function (rdt) {
    var t = this.pt, a = this.f[0], b = this.f[1];
    var skip = (I.anyKeyPressed() || (isTouchDevice() && I.takeTaps().length > 0)) && t > 0.3 && t < 2.3;
    if (skip) this.pt = t = 2.3;
    if (t < 2.0) {
      a.vx = 85; b.vx = -85;
      a.x = Math.min(a.x, 330); b.x = Math.max(b.x, 870);
      a.walkPh += rdt * 4; b.walkPh += rdt * 4;
    } else { a.vx = b.vx = 0; }
    // entradas propias de cada luchador
    var self = this;
    [[a, 330], [b, 870]].forEach(function (pair) {
      var f = pair[0], fx = pair[1], en = f.C.entrance;
      if (en === 'drop') {
        f.vx = 0; f.x = fx;
        if (t < 1.5) { var dk = 1 - t / 1.5; f.y = G - 420 * dk * dk; } else if (!f.dropped) { f.dropped = true; f.y = G; self.dust(fx, 12); self.shake(4, 0.2); D.Audio.play('land'); self.sparkBurst(fx, G - 40, 14, 0.8); }
      } else if (en === 'stomp') {
        if (t < 2.0) { f.vx *= 0.6; f.stompT = (f.stompT || 0) + rdt; if (f.stompT > 0.55) { f.stompT = 0; self.shake(2.5, 0.12); self.dust(f.x, 5); D.Audio.play('drum', 0, 60, 0.5); } }
        if (t >= 2.3 && !f.slammed) { f.slammed = true; self.shake(7, 0.4); self.dust(fx + f.face * 50, 16); D.Audio.play('thunder'); }
      } else if (en === 'fan') {
        if (t >= 2.25 && !f.fanned) { f.fanned = true; for (var pi = 0; pi < 3; pi++) self.sparkBurst(fx + f.face * 30, G - 100 + pi * 20, 10, 0.6); D.Audio.play('glint'); self.popup(f, T('el abanico se abre', 'the fan opens'), 'rgba(239,228,204,0.8)', 1.0); }
      }
    });
    if (t >= 2.3 && !this.drew) {
      this.drew = true; a.x = 330; b.x = 870;
      a.setState('idle'); b.setState('idle');
      D.Audio.play('shing'); D.Audio.play('drum', 0, 130, 0.9);
      this.flash = 0.35;
    }
    if (t >= 3.3) {
      if (this.tut || this.opts.attract) { this.phase = 'fight'; this.barsTarget = this.opts.attract ? 70 : 22; if (!this.opts.attract) D.Portal.gameplayStart(); return; }
      this.phase = 'standoff';
      this.standoff = { t: 0, cue: 0.6 + Math.random() * 1.0, cued: false, aiReact: (this.isBoss ? 0.24 + Math.random() * 0.06 : 0.32 + Math.random() * 0.22) + (this.diff ? this.diff.react * 2 : 0) };   // los jefes desenvainan rápido (0,24–0,30 s)
    }
  };
  // tercera fase: los jefes de los capítulos IV a VI se levantan una última vez al 25 %
  Match.prototype.checkPhase3 = function () {
    var b = this.f[1];
    if (!this.phase2 || this.phase3 || this.ch < 3 || this.ch >= MAIN || this.opts.road || this.opts.run || this.opts.custom || this.phase !== 'fight' || this.cine || b.hp > b.C.hp * 0.25 || b.hp <= 0 || b.state === 'hit' || b.state === 'broken') return;
    this.phase3 = true; this.cine = { t: 0, dur: 1.2, kind: 'phase2', focus: b }; this.barsTarget = 64;
    if (!this.slow) this.slowmo(0.3, 0.7); this.flash = 0.8; this.shake(8, 0.5); buzz([80, 40, 160]);
    D.Audio.play('drum', 0, 70, 1); D.Audio.play('thunder');
    var P3L = { ilun: ['Una última lección, Akari.', 'One last lesson, Akari.'], kesh: ['La niebla no se rinde.', 'The mist does not yield.'], sombra: ['Si me cortas, te cortas.', 'Cut me and you cut yourself.'] }, p3l = P3L[b.C.id];
    this.popup(b, p3l ? T(p3l[0], p3l[1]).toUpperCase() : T('¡ÚLTIMO ALIENTO!', 'LAST BREATH!'), ACC, 2);
    var easy3 = (S.diff | 0) === 0; b.guard = b.C.guard; if (!easy3) { b.spirit = 100; b.hp = Math.min(b.C.hp * 0.32, b.hp + b.C.hp * 0.07); }
    if (this.ai && !easy3) { var cf = this.ai.cfg; cf.aggro *= 1.12; cf.react = cf.react.map(function (v) { return Math.max(0.12, v - 0.025); }); }
  };
  Match.prototype.checkPhase2 = function () {
    var b = this.f[1];
    // todos los jefes de la historia tienen una segunda fase (los marcados con phase2, más dura)
    if (this.mode !== 'story' || this.opts.road || this.opts.run || this.opts.custom || this.opts.training || this.tutorialMatch || this.phase2 || (this.bridgeAt && this.pt - this.bridgeAt < 1.6) || this.phase !== 'fight' || b.hp > b.C.hp * 0.5 || b.hp <= 0 || this.cine || b.state === 'hit' || b.state === 'broken') return;
    var hard = !!this.chap.phase2;
    this.phase2 = true; b.phase2 = true; this.p2T = 0;
    this.cine = { t: 0, dur: 1.2, kind: 'phase2', focus: b }; this.barsTarget = 60;
    if (!this.slow) this.slowmo(0.35, 0.6); this.flash = 0.7; this.shake(6, 0.4);
    this.scene.burstPetals && this.scene.burstPetals(36, b.x, G - 120);
    if (this.scene.theme.lightning) { this.scene.nextBolt = 0.2; }
    buzz([60, 40, 120]);
    D.Audio.play('drum', 0, 90, 0.9); D.Audio.play('shing');
    // cada jefe tiene su frase al pasar a la segunda fase (antes todos gritaban lo mismo)
    var P2L = { gorran: ['La montaña despierta.', 'The mountain wakes.'], sefa: ['Ahora bailo en serio.', 'Now I dance for real.'], ilsa: ['¡Que caiga el puente!', 'Let the bridge fall!'], ilun: ['Esto no estaba en tus lecciones.', 'This was never in your lessons.'], kesh: ['Taro, no apartes la mirada.', "Taro, don't look away."], sombra: ['Tengo tu miedo. Tengo tu espada.', 'I have your fear. I have your sword.'] }, p2l = !this.opts.road && P2L[b.C.id];
    this.popup(b, p2l ? T(p2l[0], p2l[1]).toUpperCase() : T('YA NO ME CONTENGO', 'NO MORE HOLDING BACK'), D.CRIMSON, 2);
    b.guard = Math.max(b.guard, b.C.guard * 0.6); b.spirit = 100;
    if (this.ai) { var cf = this.ai.cfg, kx = hard ? 1 : 0.4; cf.aggro *= 1 + 0.15 * kx; cf.parry += 0.08 * this.diff.parry * kx; cf.react = cf.react.map(function (v) { return Math.max(0.12, v - 0.04 * kx); }); }
  };
  // color que toma el escenario en la segunda fase de cada jefe
  var P2_TINT = { storm: 'rgba(40,40,90,', dusk: 'rgba(170,40,10,', roof: 'rgba(150,20,30,', moon: 'rgba(150,20,30,', sunset: 'rgba(170,40,10,', bridge: 'rgba(40,40,90,', snow: 'rgba(70,110,200,', fog: 'rgba(60,70,60,', fire: 'rgba(200,60,10,', dark: 'rgba(40,0,30,' };
  // marcas del suelo con tope: al llenarse se van las más viejas (nunca dejan de salir nuevas)
  function addDecal(M, d) { if (M.decals.length >= 160) M.decals.shift(); M.decals.push(d); }
  function takePhoto(M) {
    try {
      var c = document.createElement('canvas'), pwid = Math.min(800, canvas.width), phei = Math.round(pwid * canvas.height / canvas.width); c.width = pwid; c.height = phei;
      var pcx = c.getContext('2d'); pcx.imageSmoothingQuality = 'high'; pcx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, pwid, phei);
      var who = M.f[0].C.id + ':' + M.f[1].C.id, won = M.winner === M.f[0];
      var later = window.requestIdleCallback || function (f) { return setTimeout(f, 400); };
      setTimeout(function () { later(function () { try {
        var url = c.toDataURL('image/jpeg', 0.82); if (!url || url.length < 200) return;
        var ph = loadPhotos(); ph.unshift({ img: url, who: who, d: Date.now(), win: won });
        while (ph.length > 6) ph.pop();
        for (var tries = 0; tries < 6; tries++) { try { localStorage.setItem('usc.photos', JSON.stringify(ph)); break; } catch (eq) { if (ph.length <= 1) break; ph.pop(); } }
        PH_CACHE = {}; PH_LIST = null;
      } catch (e) {} }, { timeout: 1500 }); }, 2600);
    } catch (e) {}
  }
  function loadPhotos() { try { var a = JSON.parse(localStorage.getItem('usc.photos') || '[]'); return Array.isArray(a) ? a.filter(function (p) { return p && typeof p.img === 'string' && p.img.indexOf('data:image/') === 0 && p.img.length < 900000 && typeof p.who === 'string'; }).slice(0, 6) : []; } catch (e) { return []; } }
  var PH_CACHE = {}, PH_LIST = null;
  var FRAMED = (function () { try { return window.top !== window; } catch (e) { return true; } })();
  if (!FRAMED && typeof window !== 'undefined' && window.addEventListener) {
    var autoFs = function () {
      if (autoFs.done || S.noAutoFs || document.fullscreenElement || !isTouchDevice()) return; autoFs.done = true;
      try {
        var el = document.documentElement, pr = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null;
        var lock = function () { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} };
        if (pr && pr.then) pr.then(lock, function () {}); else lock();
      } catch (e) {}
    };
    window.addEventListener('touchend', autoFs, { passive: true });
    // Atrás de Android saca la pantalla completa: al siguiente toque se vuelve a pedir (si el ajuste lo permite)
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && !S.noAutoFs) autoFs.done = false; });
    // y el botón Atrás funciona como «Volver» del juego (una tecla Escape) en vez de salir.
    // Chrome se salta las entradas de historial creadas sin un toque del jugador, así que solo se agregan DENTRO de un toque o tecla,
    // y se guardan dos (si el jugador pulsa Atrás dos veces seguidas sin tocar, la segunda también hace «Volver»).
    // En el menú principal: el primer Atrás avisa «otra vez para salir» y el segundo sí sale.
    if (window.history && history.pushState) {   // (isTouchDevice aún no sirve aquí al cargar: se pregunta en cada toque)
      var BN = { depth: 0, ignore: 0 };
      var bnTop = function (e) { if (!frame.ld || (e && e.isTrusted === false) || !isTouchDevice()) return; var want = App.screen === 'title' && !App.overlay ? 1 : 2; while (BN.depth < want) { try { history.pushState({ sk: BN.depth + 1 }, ''); BN.depth++; } catch (e) { return; } } };
      ['pointerup', 'touchend', 'keydown'].forEach(function (ev) { window.addEventListener(ev, bnTop, { capture: true, passive: true }); });
      window.addEventListener('popstate', function () {
        if (BN.ignore > 0) { BN.ignore--; return; }
        BN.depth = Math.max(0, BN.depth - 1);
        if (App.screen === 'title' && !App.overlay && !App.textOpen) {
          if (BN.depth > 0) { BN.ignore++; try { history.go(-BN.depth); } catch (e) {} BN.depth = 0; }
          toast(T('PULSA ATRÁS OTRA VEZ PARA SALIR', 'PRESS BACK AGAIN TO EXIT'));
          return;
        }
        var tgt = App.textOpen && document.activeElement && document.activeElement.tagName ? document.activeElement : window;
        try { tgt.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', code: 'Escape' })); }, 60); } catch (e) {}
      });
    }
  }
  var CLIP_OK = !FRAMED && typeof window !== 'undefined' && !!window.MediaRecorder && !!(canvas && canvas.captureStream);
  function makeGhosts(M) {
    return M.f.map(function (f) {
      var gh = Object.create(f); gh.sliced = null; gh.glint = 0; gh.state = 'idle';
      ['scarf', 'coat', 'cape', 'cape2'].forEach(function (k) { var c0 = f[k]; if (!c0 || !c0.p) return; var c1 = Object.create(Object.getPrototypeOf(c0)); for (var q in c0) if (Object.prototype.hasOwnProperty.call(c0, q)) c1[q] = c0[q]; c1.p = c0.p.map(function (pt) { return Object.assign({}, pt); }); c1.init = false; gh[k] = c1; });
      return gh; });
  }
  function startClip(M) {
    if (!CLIP_OK || !M.clipSnaps || M.clipSnaps.length < 30) return;
    try {
      var mime = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4', 'video/webm;codecs=vp9'].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
      var rec = new MediaRecorder(canvas.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 3000000 } : undefined), chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        var blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'shadow-katana-' + Date.now() + (/mp4/.test(rec.mimeType) ? '.mp4' : '.webm');
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        toast(T('CLIP GUARDADO', 'CLIP SAVED'), T('revisa tus descargas', 'check your downloads'));
      };
      rec.start(200); App.rec = rec;
      M.replay = { t: 0, frames: M.clipSnaps.slice(), ghosts: makeGhosts(M), speed: 1, clip: true, rec: rec };
      App.overlay = null; M.barsTarget = 40; M.noHud = true;
    } catch (e) {}
  }
  function endClip() { var r = App.rec; App.rec = null; try { if (r && r.state !== 'inactive') r.stop(); } catch (e) {} if (App.M) App.M.noHud = false; App.overlay = 'result'; App.overlayT = 1; }
  function dropClip() { var r = App.rec; App.rec = null; if (r) { r.onstop = null; try { if (r.state !== 'inactive') r.stop(); } catch (e) {} } }
  Match.prototype.updateKO = function (rdt) {
    if (!this.unlockChecked && this.pt > 0.4) {
      this.unlockChecked = true;
      if (this.mode === 'versus' && this.opts.cpu2 && !this.opts.cpu1 && !this.opts.run && this.winner === this.f[0]) S.vsWins = (S.vsWins || 0) + 1;
      if (this.winner === this.f[0] && S.diff === 0 && !S.diffChosen && !S.diffTip && !this.opts.training && !this.tutorialMatch && !this.opts.cpu1 && !this.opts.cinema) {
        S.easyWins = (S.easyWins || 0) + 1;
        if (S.easyWins >= 3) { S.diffTip = true; toast(T('¿MUY FÁCIL?', 'TOO EASY?'), T('sube a Samurái en Ajustes › Juego', 'try Samurai in Settings › Game')); }
      }
      // monedas por ganar (para la tienda)
      if (this.winner === this.f[0] && !this.opts.training && !this.tutorialMatch && !this.opts.cinema && !this.opts.cpu1 && !this.opts.online && !this.opts.custom && !this.opts.coop && (this.fightT > 5 || this.opts.oneHit)) {
        var isRun = !!(App.run || this.opts.run);
        var gain = isRun ? (App.run && App.run.type === 'daily' ? 30 : App.run && (App.run.type === 'survival' || App.run.type === 'ghost') ? 4 : 6) : this.mode === 'story' ? (this.opts.road ? (this.opts.lv === LV_N - 2 ? 25 : 10 + (this.opts.lv || 0) * 2) : 40 + this.ch * 10) : this.opts.run ? (this.opts.run === 'daily' || (App.run && App.run.type === 'daily') ? 30 : 6) : this.opts.cpu2 ? 8 : 0;
        var cleared = this.mode === 'story' && !this.opts.road && !isRun && S.beaten && S.beaten[this.chap.rival] > 0;
        if (S.rmDay !== todayKey()) { S.rmDay = todayKey(); S.rmWins = 0; }
        if (this.rematch) { S.rmWins = (S.rmWins || 0) + 1; gain = S.rmWins > 3 ? 0 : Math.round(gain * 0.25); } else if (cleared) gain = Math.round(gain * 0.25);
        if (App.run && App.run.type === 'daily') { S.dailyPaid = S.dailyPaid || {}; if (S.dailyPaid[App.run.key]) gain = 0; else S.dailyPaid[App.run.key] = 1; }
        if (this.f[0].hp >= this.f[0].C.hp - 0.01 && !this.opts.oneHit) gain = Math.round(gain * 1.5);
        addCoins(gain);
        if (this.mode === 'versus' && this.opts.cpu2 && !App.run) checkDch(this, true);
      } else if (this.opts.online && this.winner && this.winner === this.f[this.opts.online === 'host' ? 0 : 1]) { addCoins(12); S.league = (S.league || 0) + 20; toast(T('LIGA  ·  +20', 'LEAGUE  ·  +20'), leagueName()); }
      else if (this.opts.online && this.winner) S.league = Math.max(0, (S.league || 0) - 10);
      checkUnlocks(); saveSettings();
    }
    if (!this.photoTaken && this.pt > 0.45 && !this.replay && !this.opts.training && !this.opts.cinema && !this.tutorialMatch && !(App.run && App.run.type === 'tower' && (this.winner !== this.f[0] || !App.run.wins || App.run.wins % 10 !== 0))) { this.photoTaken = true; takePhoto(this); }
    if (!this.usageSaved && this.ai && this.ai.oppUse && !this.opts.ghost && !this.opts.custom) {
      this.usageSaved = true; S.usage = S.usage || { light: 0, heavy: 0, special: 0 };
      if (!this.opts.coop && !this.opts.cinema) ['light', 'heavy', 'special'].forEach(function (k) { S.usage[k] = Math.min(400, (S.usage[k] || 0) + (this.ai.oppUse[k] || 0)); }, this);
    }
    if (!this.runNoted && App.run) { this.runNoted = true; runResult(this, this.winner === this.f[0]); }
    if (!this.progNoted && this.mode === 'story' && !this.tutorialMatch && !this.opts.cinema && !this.opts.training && !this.opts.custom) { this.progNoted = true; afterFight(this, this.winner === this.f[0]); }
    if (!this.unlocked && this.opts.road && this.mode === 'story' && this.winner === this.f[0] && !this.opts.run) {
      this.unlocked = true; S.levels = S.levels || {}; var lb = levelsDone(this.ch);
      S.levels[this.ch] = Math.max(lb, (this.opts.lv || 0) + 1); this.newLevel = S.levels[this.ch] > lb;
      if (this.f[0].hp >= this.f[0].C.hp - 0.01 && !S.secret && !this.opts.oneHit && (this.opts.lv || 0) >= 2) { S.secret = true; this.newSecret = true; }
      S.beaten = S.beaten || {}; S.beaten[this.opts.road] = (S.beaten[this.opts.road] || 0) + 1; S.met = S.met || {}; S.met[this.opts.road] = 1;
      saveSettings();
    }
    if (!this.unlocked && !this.opts.road && this.mode === 'story' && this.winner === this.f[0] && !this.tutorialMatch && !this.opts.run && !this.opts.custom) {
      S.levels = S.levels || {}; S.levels[this.ch] = LV_N;
      this.unlocked = true;
      var before = S.progress || 0;
      if (this.ch < MAIN) S.progress = Math.max(before, Math.min(MAIN - 1, this.ch + 1));
      if (this.f[0].hp >= this.f[0].C.hp - 0.01 && !S.secret) { S.secret = true; this.newSecret = true; }
      if (this.rematch) { S.rematchWon = S.rematchWon || {}; S.rematchWon[this.ch] = true; }
      if (this.chap.secret) S.secretWon = true;
      S.beaten = S.beaten || {}; S.beaten[this.chap.rival] = (S.beaten[this.chap.rival] || 0) + 1;
      if (this.chap.apprentice) S.beaten[this.chap.apprentice] = (S.beaten[this.chap.apprentice] || 0) + 1;
      this.newUnlock = S.progress > before;
      if (this.ch === MAIN - 1) S.done = true;
      var bk = S.diff + ':' + this.ch, bt = S.best[bk]; if (!bt || this.fightT < bt) S.best[bk] = Math.round(this.fightT * 10) / 10;
      saveSettings();
    }
    // repetición del golpe final desde otro ángulo
    if (!this.replay && !this.replayDone && !S.noReplay && this.pt > 1.9 && this.pt > 1.25 && this.snaps.length > 8 && this.snaps[this.snaps.length - 1].t - this.snaps[0].t > 0.5) {
      var self = this;
      this.replay = { t: 0, frames: this.snaps.slice(), ghosts: makeGhosts(this) };
      this.barsTarget = 80;
    }
    if (this.replay) {
      var R = this.replay;
      R.t += rdt; this.replayShift = (this.replayShift || 0) + rdt;
      var spd = R.speed || 0.42, t0r = R.frames[0].t, tr = t0r + R.t * spd, idx = 0;
      while (idx < R.frames.length - 1 && R.frames[idx + 1].t <= tr) idx++;
      var fr = R.frames[idx].f;
      R.ghosts.forEach(function (gh, i) { var sn = fr[i]; for (var k in sn) gh[k] = sn[k]; gh.updateCloth(rdt * Math.max(0.65, spd), -400); });
      var skipTap = R.t > 0.4 && I.takeTaps().length > 0;
      if (R.clip && (idx >= R.frames.length - 1 || (R.t > 0.6 && (I.pressed('Escape') || skipTap)))) { this.replay = null; this.barsTarget = 70; endClip(); return; }
      if (R.clip) return;
      // al terminar, la última imagen se sostiene 0,8 s (se ve el remate entero) y recién entonces vuelve
      var endR = idx >= R.frames.length - 1; if (endR) R.hold = (R.hold || 0) + rdt;
      if ((endR && R.hold > 0.8) || (R.t > 0.4 && I.anyKeyPressed()) || skipTap) { this.replay = null; this.replayDone = true; this.replayDoneAt = this.pt; this.barsTarget = 70; this.flash = 0.5; D.Audio.play('shing'); }
      return;
    }
    var tk = this.pt - (this.replayShift || 0);
    if (tk > 1.6 && this.winner.state !== 'victory' && this.winner.state !== 'dead') { this.winner.setState('victory'); D.Audio.wind(0.3, 1.5); }
    if (tk > 3.0 && !App.overlay && (this.replayDoneAt === undefined || this.pt - this.replayDoneAt > 1.3)) { openOverlay('result'); }   // tras la repetición, un respiro antes de los resultados (no de golpe)
  };

  // ---------- dibujo de la partida ----------
  Match.prototype.drawInk = function (g) {
    var isx = this.inkSplash, a = this.inkLayer;
    g.save();
    isx.blobs.forEach(function (b, i) {
      var k = clamp((isx.t - b.d) / 0.12, 0, 1); if (k <= 0) return;
      g.globalAlpha = a * 0.85; g.fillStyle = goreOn() && i % 5 === 0 ? 'rgba(120,14,22,1)' : 'rgba(8,5,9,1)';
      // mancha de borde deshilachado (no un círculo perfecto) y gotas alargadas en la dirección del corte
      var rn = D.rng(b.sd | 0), np = 16; g.beginPath();
      for (var pj = 0; pj <= np; pj++) { var pa = pj / np * Math.PI * 2, prr = b.r * k * (0.65 + rn() * 0.55) * (1 + 0.35 * Math.max(0, Math.cos(pa) * b.dir)); var ppx = b.x + Math.cos(pa) * prr, ppy = b.y + Math.sin(pa) * prr * 0.8; if (pj) g.lineTo(ppx, ppy); else g.moveTo(ppx, ppy); }
      g.closePath(); g.fill();
      for (var j = 0; j < 4; j++) { var dd = b.r * (1.4 + j * 0.55) * k, dy = (rn() - 0.5) * b.r * 0.9; g.save(); g.translate(b.x + b.dir * dd, b.y + dy); g.rotate((rn() - 0.5) * 0.4); g.beginPath(); g.ellipse(0, 0, b.r * (0.32 - j * 0.06), b.r * (0.11 - j * 0.02), 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    });
    g.restore();
    if (this.phase === 'fight' || this.phase === 'ko') this.drawHUD(g);
  };
  Match.prototype.draw = function (g) {
    var cam = this.cam, self = this;
    this.scene.drawBack(g, cam);
    if (this.inkSplash) { var isx = this.inkSplash; isx.t += App.dt; var ia = Math.min(1, isx.t < 0.15 ? isx.t / 0.15 : Math.max(0, 1 - (isx.t - 1.6) / 0.8)); if (ia <= 0 && isx.t > 1) this.inkSplash = null; else { this.inkLayer = ia; } }
    if (this.phase2 && !this.opts.road) { this.p2T = (this.p2T || 0) + App.dt; var tint = P2_TINT[this.scene.themeId] || P2_TINT.moon; g.fillStyle = tint + (Math.min(1, this.p2T / 1.5) * (0.22 + Math.sin(App.time * 1.7) * 0.04)) + ')'; g.fillRect(0, 0, W, H); }
    if (S.contrast) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, W, H); }
    g.save();
    g.translate(W / 2 + cam.sx, cam.fy + cam.sy); if (cam.rot) g.rotate(cam.rot); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.fy);
    this.scene.drawGround(g);
    // manchas en el suelo
    if (this.strike && !this.strike.hit) {
      var sk = this.strike.t / 1.1;
      g.strokeStyle = 'rgba(200,220,255,' + (0.3 + sk * 0.6) + ')'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(this.strike.x, G + 1, 48 * (1.2 - sk * 0.2), 8, 0, 0, Math.PI * 2); g.stroke();
    }
    var rT = this.realT || 0;
    this.decals.forEach(function (d) {
      if (d.ink) { var ia = d.a * clamp(1 - (rT - d.t0 - 4) / 3, 0, 1); if (ia <= 0) return; g.fillStyle = d.red ? (S.cb ? 'rgba(170,96,34,' : 'rgba(130,20,30,') + ia + ')' : 'rgba(8,6,10,' + ia + ')';
        g.beginPath(); g.ellipse(d.x, G + 1, d.w, d.h, 0, Math.PI, 0); g.fill();
        for (var di = 0; di < 3; di++) { var ox = Math.sin(d.sd + di * 2.1) * d.w * 1.6, rr = 1 + ((d.sd * 7 + di * 3) % 3) * 0.6; g.beginPath(); g.ellipse(d.x + ox, G, rr * 1.6, rr * 0.6, 0, Math.PI, 0); g.fill(); }
        return; }
      g.fillStyle = d.scorch ? 'rgba(10,10,14,' + d.a + ')' : 'rgba(92,8,14,' + d.a + ')';
      g.beginPath(); g.ellipse(d.x, G + 1, d.w, d.h, 0, Math.PI, 0); g.fill();
    });
    if (this.decals.length > 40 && Math.random() < 0.02) this.decals = this.decals.filter(function (d) { return !d.ink || rT - d.t0 < 7; });
    this.dustP.forEach(function (d) { g.fillStyle = 'rgba(30,26,36,' + d.l + ')'; g.beginPath(); g.arc(d.x, d.y, d.s, 0, Math.PI * 2); g.fill(); });
    var moonWX = cam.x + (this.scene.moonX - W / 2) / cam.zoom;
    // el que ataca se dibuja encima
    var order = this.f.slice().sort(function (p, q) { return (p.state === 'attack' ? 1 : 0) - (q.state === 'attack' ? 1 : 0); });
    this.dropped.forEach(function (d) {
      g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.fillStyle = D.INK;
      g.fillRect(-4, -2, 18, 4); g.beginPath(); g.moveTo(14, -3); g.quadraticCurveTo(d.len * 0.5, -8, d.len, 0); g.quadraticCurveTo(d.len * 0.5, 3, 14, 3); g.fill();
      g.restore();
    });
    var oldRim = D.RIM; D.RIM = S.contrast ? 'rgba(255,255,255,0.95)' : (S.gfx === 0 ? 'rgba(0,0,0,0)' : this.scene.theme.rim);
    if (this.replay) { this.extras.concat(this.allies).forEach(function (ap) { ap.draw(g, moonWX); }); this.replay.ghosts.forEach(function (gh) { gh.draw(g, moonWX); }); }
    else {
      this.extras.forEach(function (ap) { ap.draw(g, moonWX); });
      this.allies.forEach(function (al) { al.draw(g, moonWX); });
      order.forEach(function (f) { if (f.sliced) self.drawSliced(g, f, moonWX); else f.draw(g, moonWX); });
      // marcas de corte
      this.f.forEach(function (f) { if (!f.cuts || !f.cuts.length || f.sliced) return; g.save(); g.lineCap = 'round'; f.cuts.forEach(function (c0) { var ca = clamp(1 - (c0.t - 4) / 3, 0, 1) * 0.8; if (ca <= 0) return; var cx0 = f.x + c0.dx * f.face, cy0 = f.y - c0.dy; g.strokeStyle = 'rgba(255,240,225,' + ca + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx0 - Math.cos(c0.a) * c0.len / 2, cy0 - Math.sin(c0.a) * c0.len / 2); g.lineTo(cx0 + Math.cos(c0.a) * c0.len / 2, cy0 + Math.sin(c0.a) * c0.len / 2); g.stroke(); }); g.restore(); });
      this.drawPuddles(g, moonWX);
    }
    D.RIM = oldRim;
    // sangre y chispas
    this.blood.forEach(function (b) {
      if (b.mist) { g.fillStyle = 'rgba(140,10,20,' + clamp(b.l, 0, 0.5) * 0.5 + ')'; g.beginPath(); g.arc(b.x, b.y, b.s, 0, Math.PI * 2); g.fill(); }
      else {
        g.fillStyle = b.water ? 'rgba(180,200,230,0.75)' : '#9c0f1a';
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), st = clamp(sp / 300, 1, 3);
        g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx));
        g.beginPath(); g.ellipse(0, 0, b.s * st, b.s * 0.75, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
    });
    if (this.waves && this.waves.length) this.waves.forEach(function (w) {
      var k = Math.min(1, w.t / 0.3), fade = w.t < 0.3 ? 1 : Math.max(0, 1 - (w.t - 0.3) / 0.15), wx = w.x + w.dir * w.range * k;
      g.save();
      if (w.chain) {
        var cx2 = w.x + w.dir * w.range * Math.sin(Math.min(1, w.t / 0.3) * Math.PI) * 0.95;
        g.strokeStyle = 'rgba(10,8,12,' + fade + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w.x, w.y0); g.quadraticCurveTo((w.x + cx2) / 2, w.y0 + 14, cx2, w.y0 - 4); g.stroke();
        g.fillStyle = 'rgba(10,8,12,' + fade + ')'; g.beginPath(); g.arc(cx2, w.y0 - 4, 5, 0, 7); g.fill();
        g.strokeStyle = 'rgba(239,228,204,' + 0.7 * fade + ')'; g.lineWidth = 1; g.beginPath(); g.arc(cx2 + w.dir * 4, w.y0 - 6, 7, -1.2, 1.2); g.stroke();
      } else if (w.quake) {
        g.strokeStyle = 'rgba(20,14,10,' + 0.9 * fade + ')'; g.lineWidth = 4; g.beginPath(); g.moveTo(w.x, G + 2);
        for (var q = 1; q <= 10; q++) { var qx = w.x + w.dir * w.range * k * q / 10; g.lineTo(qx, G + 2 + (q % 2 ? -5 : 4)); } g.stroke();
        g.fillStyle = 'rgba(239,228,204,' + 0.25 * fade + ')'; g.beginPath(); g.ellipse(wx, G - 10, 30, 22, 0, Math.PI, 0); g.fill();
      } else {
        g.translate(wx, G - 90); g.scale(w.dir, 1);
        g.strokeStyle = 'rgba(239,228,204,' + 0.85 * fade + ')'; g.lineWidth = 4; g.beginPath(); g.arc(-30, 0, 46, -0.9, 0.9); g.stroke();
        g.strokeStyle = 'rgba(196,36,47,' + 0.7 * fade + ')'; g.lineWidth = 2; g.beginPath(); g.arc(-40, 0, 38, -0.8, 0.8); g.stroke();
      }
      g.restore();
    });
    if (this.slashes && this.slashes.length) this.slashes.forEach(function (sl) {
      var pr = Math.min(1, sl.t / 0.08), fa = sl.t < 0.2 ? 1 : Math.max(0, 1 - (sl.t - 0.2) / 0.35);
      g.save(); g.translate(sl.x, sl.y); g.rotate(sl.ang);
      brush(g, -sl.len / 2, 0, sl.len, 9, pr, sl.seed, goreOn() ? D.CRIMSON : 'rgba(239,228,204,1)', 0.75 * fa);
      g.restore();
    });
    if (this.embers && this.embers.length) { g.fillStyle = '#e0603a'; this.embers.forEach(function (e) { g.globalAlpha = clamp(e.l, 0, 1) * 0.85; g.fillRect(e.x, e.y, 2.2, 2.2); }); g.globalAlpha = 1; }
    this.sparks.forEach(function (s) {
      g.strokeStyle = (s.c || 'rgba(255,236,200,') + clamp(s.l * 3, 0, 1) + ')'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.018, s.y - s.vy * 0.018); g.stroke();
    });
    // textos flotantes
    if (!this.scene.theme.dark) this.drawPopups(g);
    g.restore();
    if (this.scene.theme.dark) this.drawDarkness(g);
    this.scene.drawFront(g);
    this.drawFrontRest(g);
  };
  Match.prototype.drawPopups = function (g) {
    if (this.opts.attract) return;   // el demo es un tráiler: sin avisos encima
    var tutTop = this.tut && this.phase === 'fight' && !App.overlay ? 222 : -1e9;   // en el tutorial, nada encima del panel del paso
    this.popups.forEach(function (p) {
      if (!S.dmgNums && /^-\d/.test(String(p.text))) return;
      if (p.y - p.t * (p.big ? 26 : 16) < tutTop) return;
      var a = p.t < 0.15 ? p.t / 0.15 : 1 - clamp((p.t - p.dur * 0.6) / (p.dur * 0.4), 0, 1);
      g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (p.big) { g.save(); g.font = 'italic 700 ' + (20 + (1 - clamp(p.t * 6, 0, 1)) * 8) + 'px ' + D.SERIF; g.textAlign = 'center'; g.fillStyle = 'rgba(5,4,10,0.85)'; g.fillText(p.text, p.x + 1.5, p.y - p.t * 26 + 1.5); g.fillStyle = p.color; g.fillText(p.text, p.x, p.y - p.t * 26); g.restore(); }
      else { spaced(g, p.text, p.x + 1, p.y - p.t * 16 + 1, 13, 'rgba(5,4,10,0.85)', 4); spaced(g, p.text, p.x, p.y - p.t * 16, 13, p.color, 4); }
      g.globalAlpha = 1;
    });
  };
  Match.prototype.drawFrontRest = function (g) {
    var cam = this.cam, self = this;

    // línea de corte a pantalla completa
    if (this.cut && this.cut.t < (this.phase === 'ko' ? 2.6 : 0.9)) {
      var c = this.cut, k = c.t, grow = clamp(k / 0.06, 0, 1), fade = 1 - clamp((k - 1.3) / 1, 0, 1);
      var sp = worldToScreen(cam, c.x, c.y);
      g.save(); g.globalAlpha = fade; g.translate(sp[0], sp[1]); g.rotate(c.ang);
      var L = 1300 * grow;
      g.fillStyle = '#fffaf0';
      g.beginPath(); g.moveTo(-L, -0.3); g.lineTo(L, -1.8); g.lineTo(L, 1.8); g.lineTo(-L, 0.3); g.fill();
      g.fillStyle = 'rgba(255,250,240,0.16)'; g.fillRect(-L, -7, L * 2, 14);
      g.restore();
    }
    if (this.flash > 0) { g.fillStyle = 'rgba(255,250,240,' + this.flash * (S.noFlash ? 0.12 : 0.85) + ')'; g.fillRect(0, 0, W, H); }
    if (this.focusFx > 0) { g.fillStyle = 'rgba(60,110,110,' + Math.min(0.22, this.focusFx * 0.3) + ')'; g.fillRect(0, 0, W, H); }
    // viñeta y franjas de cine
    if (S.gfx > 0) vig(g, 0.55);
    g.fillStyle = '#050508'; g.fillRect(0, 0, W, this.bars); g.fillRect(0, H - this.bars, W, this.bars);

    if (this.noHud) { if (this.opts.attract) { var pa3 = 0.3 + Math.sin(this.realT * 2) * 0.12; spaced(g, isTouchDevice() ? T('TOCA PARA JUGAR', 'TAP TO PLAY') : T('PULSA CUALQUIER TECLA', 'PRESS ANY KEY'), W / 2, H - Math.max(16, this.bars / 2), 9, 'rgba(239,228,204,' + pa3 + ')', 4); } }
    else if (this.phase === 'intro') this.drawIntro(g);
    else if (this.phase === 'standoff') { this.drawHUD(g); this.drawStandoff(g); }
    else if (this.inkSplash && this.inkLayer > 0) this.drawInk(g);
    else if ((this.phase === 'fight' || this.phase === 'ko') && !this.replay) this.drawHUD(g);
    if (this.replay) {
      g.fillStyle = 'rgba(40,20,10,0.18)'; g.fillRect(0, 0, W, H);
      spaced(g, T('REPETICIÓN', 'REPLAY'), W / 2 + 10, H - this.bars - 30, 11, D.BONE, 4);
      g.fillStyle = D.CRIMSON; g.beginPath(); g.arc(W / 2 - 66, H - this.bars - 30, 4 + Math.sin(App.time * 6), 0, Math.PI * 2); g.fill();
    }
    // momento final: los dos con poca vida → los bordes se oscurecen despacio (contener la respiración)
    var tenseOn = this.phase === 'fight' && !this.replay && this.f[0].hp < this.f[0].C.hp * 0.3 && this.f[1].hp < this.f[1].C.hp * 0.3;
    this.tenseK = clamp((this.tenseK || 0) + (tenseOn ? 1 : -2) * (App.dt || 0.016) / 0.8, 0, 1);
    if (this.tenseK > 0.01) { g.save(); g.globalAlpha = Math.min(1, 2 * this.tenseK * (0.75 + Math.sin(this.realT * 3.2) * 0.12)); vig(g, 0.55); g.restore(); }
    // KO como pintura: la escena pierde el color, el kanji queda en carmesí y el color vuelve despacio
    if (this.phase === 'ko' && !this.replay && !this.replayDone && !App.overlay) { var kp = this.pt - (this.replayShift || 0), dz = kp < 0.25 ? kp / 0.25 : kp < 1.2 ? 1 : Math.max(0, 1 - (kp - 1.2) / 0.6);
      if (dz > 0.01) { g.save(); if (isTouchDevice() || S.gfx < 2 || S.lowFx) { g.globalAlpha = dz * 0.32; g.fillStyle = '#16151a'; } else { g.globalCompositeOperation = 'saturation'; g.globalAlpha = dz * 0.88; g.fillStyle = '#7f7f7f'; } g.fillRect(0, 0, W, H); g.restore(); } }
    if (this.phase === 'ko' && this.pt - (this.replayShift || 0) > 1.2 && !App.overlay && !this.replay) {
      var ta = clamp((this.pt - (this.replayShift || 0) - 1.2) / 0.8, 0, 1);
      g.globalAlpha = ta;
      var win = this.winner === this.f[0];
      var rn = cap(this.f[1].C.name), title = this.mode === 'story' ? (win ? rn + T(' cae.', ' falls.') : T('Caíste.', 'You fell.')) : T('Gana ', 'Winner: ') + cap(this.winner.C.name);
      // 斬 (cortar) a pincel, estampado detrás del texto
      var zk = D.easeOut(clamp((this.pt - (this.replayShift || 0) - 1.2) / 0.35, 0, 1));
      var rvK = clamp((this.pt - (this.replayShift || 0) - 1.2) / 0.6, 0, 1); if (rvK > 0 && !this.inkSnd) { this.inkSnd = true; D.Audio.play('ink'); }
      g.save(); g.globalAlpha = ta * 0.42; g.translate(W / 2, 150); g.scale(1.25 - 0.25 * zk, 1.25 - 0.25 * zk); g.beginPath(); g.rect(-140, -125, 280, 250 * D.easeOut(rvK)); g.clip(); g.font = '200px ' + D.BRUSH; g.fillStyle = '#b3242f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(win || this.mode !== 'story' ? '斬' : '敗', 0, 6); g.restore();
      goldText(g, title, W / 2, 150, 58, { align: 'center', weight: 'italic 600', blur: 14 });
      g.fillStyle = ACC; g.fillRect(W / 2 - 24, 186, 48, 1.5);
      g.globalAlpha = 1;
    }
  };

  // oscuridad: solo se ve cerca del farol que se balancea y con los relámpagos
  Match.prototype.drawDarkness = function (g) {
    var cam = this.cam, lx = 600 + Math.sin(this.realT * 0.8) * 120, ly = G - 210;
    var sp = worldToScreen(cam, lx, ly), r = 230 * cam.zoom;
    var a = 0.9 * (1 - Math.min(1, this.scene.flashT * 1.3));
    if (this.scene.lanternOut > 0) r *= 0.25;
    var gr = DARKGRAD || (DARKGRAD = (function () { var q = g.createRadialGradient(0, 0, 0.15, 0, 0, 1); q.addColorStop(0, 'rgba(2,2,4,0)'); q.addColorStop(1, 'rgba(2,2,4,1)'); return q; })());
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(2,2,4,1)';
    g.translate(sp[0], sp[1] + 60); g.scale(r, r); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
    g.restore();
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(2,2,4,1)';
    var x0d = sp[0] - r, y0d = sp[1] + 60 - r;
    g.fillRect(0, 0, W, Math.max(0, y0d)); g.fillRect(0, y0d + 2 * r, W, H); g.fillRect(0, y0d, Math.max(0, x0d), 2 * r); g.fillRect(x0d + 2 * r, y0d, W, 2 * r);
    g.restore();
    // el farol
    g.fillStyle = 'rgba(255,200,120,0.9)'; g.beginPath(); g.ellipse(sp[0], sp[1], 8 * cam.zoom, 11 * cam.zoom, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(20,18,24,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sp[0], sp[1] - 11 * cam.zoom); g.lineTo(sp[0], 0); g.stroke();
    // máscaras y avisos de ataque siempre visibles
    g.save(); g.translate(W / 2 + cam.sx, cam.fy + cam.sy); if (cam.rot) g.rotate(cam.rot); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.fy);
    (this.replay ? this.replay.ghosts : this.f).forEach(function (f) { f.drawMask(g); f.drawGlint(g); });
    var p0 = this.replay ? this.replay.ghosts[0] : this.f[0]; if (!p0.sliced && p0.scarf) { g.globalAlpha = 0.6; p0.scarf.draw(g, 7, 2, D.CRIMSON); g.globalAlpha = 1; }
    this.drawPopups(g);
    g.restore();
  };

  Match.prototype.drawSliced = function (g, f, moonWX) {
    var s = f.sliced, P = s.P, L = 600;
    [['low', -1], ['up', 1]].forEach(function (pc) {
      var side = pc[1];
      g.save();
      if (pc[0] === 'up') { g.translate(P.x + s.up.ox, P.y + s.up.oy); g.rotate(s.up.a); g.translate(-P.x, -P.y); }
      else { g.translate(f.x, G); g.rotate(s.low.a); g.translate(-f.x, -G); }
      g.beginPath();
      g.moveTo(P.x - s.dx * L, P.y - s.dy * L); g.lineTo(P.x + s.dx * L, P.y + s.dy * L);
      g.lineTo(P.x + s.dx * L + s.nx * L * side, P.y + s.dy * L + s.ny * L * side);
      g.lineTo(P.x - s.dx * L + s.nx * L * side, P.y - s.dy * L + s.ny * L * side);
      g.closePath(); g.clip();
      f.draw(g, moonWX);
      // borde del corte
      g.strokeStyle = '#8e0b16'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(P.x - s.dx * 40, P.y - s.dy * 40); g.lineTo(P.x + s.dx * 40, P.y + s.dy * 40); g.stroke();
      g.restore();
    });
  };

  Match.prototype.drawIntro = function (g) {
    var t = this.pt, a = clamp(t / 0.8, 0, 1) * clamp((2.3 - t) / 0.35, 0, 1);
    var cam = this.cam;
    if (a > 0) {
      g.globalAlpha = a;
      var RN = ['I', 'II', 'III', 'IV', 'V', 'VI', '✦'];
      spaced(g, this.opts.training ? T('ENTRENAMIENTO', 'TRAINING') : this.tutorialMatch ? T('TUTORIAL', 'TUTORIAL') : App.run && App.run.banner ? App.run.banner() : App.run && App.run.type === 'tourney' ? T('TORNEO LOCAL', 'LOCAL TOURNEY') : (this.mode === 'versus' ? T('DUELO  ·  ', 'DUEL  ·  ') + (STAGE_NAMES()[this.opts && this.opts.stage] || L(this.chap)) : (this.rematch ? T('REVANCHA  ·  ', 'REMATCH  ·  ') : '') + (this.chap.secret ? T('CAPÍTULO OCULTO', 'HIDDEN CHAPTER') : chLbl(RN[this.ch])) + '  ·  ' + (this.opts.lv !== undefined && hasRoad(this.ch) ? (this.opts.lv === LV_N - 1 ? T('JEFE', 'BOSS') : this.opts.lv === LV_N - 2 ? L(levelInfo(this.ch, this.opts.lv).trial) : T('DUELO ', 'DUEL ') + (this.opts.lv + 1) + ' / ' + LV_N) : L(this.chap))).toUpperCase(), W / 2, 34, 13, 'rgba(239,228,204,0.85)', 3.2);
      if (this.mode === 'story' && t > 0.9 && this.opts.road && this.opts.oneHit) { g.globalAlpha = a * clamp((t - 0.9) / 0.4, 0, 1); spaced(g, T('EL RIVAL CAE CON 2 CORTES  ·  TÚ AGUANTAS 4', 'THE RIVAL FALLS IN 2 CUTS  ·  YOU CAN TAKE 4'), W / 2, 150, 10, '#ffd9c8', 3, true); g.globalAlpha = a; }
      if (this.mode === 'story' && t > 0.9 && !this.opts.training && !this.tutorialMatch && !App.run) { g.globalAlpha = a * clamp((t - 0.9) / 0.4, 0, 1); var qtx = quoteL(L(this.opts.road ? (this.f[1].C.quote || this.chap.quote) : this.chap.quote));
        var rid0 = this.f[1].C.id, bt0 = S.beaten && S.beaten[rid0];
        var nemN = (S.lostTo && S.lostTo[rid0]) || 0; this.nemesis = nemN >= 3 && !this.tutorialMatch;
        if (this.nemesis) { g.save(); g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 10; for (var nmi = 0; nmi < 2; nmi++) spaced(g, T('TU NÉMESIS', 'YOUR NEMESIS'), W / 2, 90, 10, '#e0505a', 5); g.restore(); }
        if (this.nemesis) { var NQ = [['Ya conozco cada uno de tus pasos.', 'I already know every one of your steps.'], ['Tres veces caíste ante mí. Habrá una cuarta.', 'Three times you fell before me. There will be a fourth.'], ['Tu sombra me teme. Tú todavía no.', 'Your shadow fears me. You do not, yet.']]; var nq = NQ[(nemN + rid0.length) % NQ.length]; qtx = quoteL(T(nq[0], nq[1])); }
        else if (bt0 && !this.tutorialMatch) { var RQ = [['¿Otra vez tú? Esta vez no habrá suerte.', 'You again? No luck this time.'], ['Recuerdo tu filo. Hoy lo romperé.', 'I remember your edge. Today I break it.'], ['Me ganaste una vez. Una.', 'You beat me once. Once.'], ['He entrenado solo para este momento.', 'I trained only for this moment.']]; var RQ2 = (+bt0 || 1) > 1 ? RQ.filter(function (q0, qi) { return qi !== 2; }) : RQ, rq = RQ2[(rid0.length + (S.stats.fights || 0)) % RQ2.length]; qtx = quoteL(T(rq[0], rq[1])); } g.font = 'italic 600 22px ' + D.SERIF; var qw = g.measureText(qtx).width; inkHalo(g, W / 2, 120, qw + 140, 64, 0.6); g.save(); g.shadowColor = 'rgba(0,0,0,0.95)'; for (var qs = 0; qs < (S.gfx > 0 ? 3 : 1); qs++) { g.shadowBlur = [14, 6, 2][qs]; serif(g, qtx, W / 2, 120, 22, qs === 0 ? 'rgba(5,5,9,0.9)' : D.BONE, true); } serif(g, qtx, W / 2, 120, 22, D.BONE, true); g.restore(); g.globalAlpha = a; }
      // duelo de miradas: una sola hoja cae entre los dos antes de empezar
      if (t > 0.6 && t < 4.2 && !this.tutorialMatch) { var lt = t - 0.6, lx = W / 2 + Math.sin(lt * 1.6) * 46, ly = 150 + lt * 95, la = Math.min(1, lt * 2, (4.2 - t) * 2) * a; g.save(); g.globalAlpha = la * 0.9; g.translate(lx, ly); g.rotate(Math.sin(lt * 2.4) * 0.9); g.fillStyle = 'rgba(214,88,70,1)'; g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(80,20,16,0.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-7, 0); g.lineTo(8, 0); g.stroke(); g.restore(); }
      var self = this;
      this.f.forEach(function (f) {
        var p = worldToScreen(cam, f.x, G);
        var nx = clamp(p[0], 150, W - 150);  // que el nombre y el apodo no se salgan por los bordes
        serif(g, f.C.name, nx, Math.min(H - 52, p[1] + 34), 24, D.BONE);
        g.fillStyle = D.CRIMSON; g.fillRect(nx - 14, Math.min(H - 52, p[1] + 34) + 15, 28, 1.5);
        spaced(g, L(f.C.sub).toUpperCase(), nx, Math.min(H - 52, p[1] + 34) + 28, 10, 'rgba(239,228,204,0.65)', 3);
      });
      // entrada del jefe: su nombre pintado a pincel, grande, con el kanji del capítulo detrás
      if (this.mode === 'story' && !this.opts.road && !this.opts.run && !this.opts.custom && !this.tutorialMatch && !this.opts.training && t > 0.25 && t < 2.3) {
        var bkA = Math.min(1, (t - 0.25) / 0.3, (2.3 - t) / 0.35) * a, bkR = D.easeOut(clamp((t - 0.3) / 0.75, 0, 1)), BK = ['月', '夕', '嵐', '雪', '霧', '炎', '闇'][this.ch];
        g.save(); g.globalAlpha = bkA;
        if (BK) { g.save(); g.globalAlpha = bkA * 0.22; g.font = '230px ' + D.BRUSH; g.fillStyle = S.cb ? '#d9822b' : '#b3242f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BK, W / 2, 238); g.restore(); }
        g.save(); g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 8; for (var gq = 0; gq < 2; gq++) spaced(g, T('GUARDIÁN DEL CAPÍTULO', 'CHAPTER GUARDIAN'), W / 2, 186, 9, '#fff6e6', 5); g.restore();
        g.beginPath(); g.rect(W / 2 - 300, 190, 600 * bkR, 110); g.clip();
        goldText(g, cap(this.f[1].C.name), W / 2, 246, 78, { align: 'center', weight: 'italic 600', blur: 16 });
        g.restore();
      }
      g.globalAlpha = 1;
    }
    if (t > 2.3) {
      var k = clamp((t - 2.3) / 0.2, 0, 1) * clamp((3.3 - t) / 0.3, 0, 1);
      g.globalAlpha = k;
      inkHalo(g, W / 2, 168, 560, 140, 0.8); inkHalo(g, W / 2, 170, 320, 84, 0.55); goldText(g, T('En guardia', 'En garde'), W / 2, 170, 58 + (1 - k) * 10, { align: 'center', blur: 10 });
      goldRule(g, W / 2 - 110, 206, 220, 'both', 0.85); diamond(g, W / 2, 206.5, 6, GOLD_HI);
      g.globalAlpha = 1;
    }
    if (t < 2.3) spaced(g, isTouchDevice() ? T('TOCA PARA SALTAR', 'TAP TO SKIP') : T('PULSA UNA TECLA PARA SALTAR', 'PRESS ANY KEY TO SKIP'), W / 2, H - 34, 10, 'rgba(239,228,204,0.45)', 3);
  };

  // ---------- gestos en línea: sin texto libre, solo cuatro gestos fijos ----------
  var GESTS = [['moon', 'Reverencia', 'Bow'], ['swords', 'Saludo', 'Salute'], ['crown', 'Bien jugado', 'Well played'], ['seal', '¡Otra!', 'Again!']];
  function addGesture(M, fi, k) { if (!M || !(k >= 0 && k < GESTS.length) || (fi !== 0 && fi !== 1)) return; M.gests = (M.gests || []).filter(function (x) { return x.fi !== fi; }); M.gests.push({ fi: fi, k: k, t: 0 }); D.Audio.play('click'); }
  Match.prototype.gestureUI = function (g) {
    var self = this, me = this.opts.online === 'host' ? 0 : 1;
    // mostrar los gestos sobre la cabeza de cada luchador
    (this.gests || []).forEach(function (gs) {
      gs.t += App.dt; var f = self.f[gs.fi]; if (!f) return; var p = worldToScreen(self.cam, f.x, f.y - 205 * f.C.scale), a = gs.t < 0.15 ? gs.t / 0.15 : Math.max(0, 1 - (gs.t - 1.6) / 0.4);
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(12,10,16,0.88)'; g.beginPath(); g.arc(p[0], p[1], 26, 0, 7); g.fill(); g.strokeStyle = 'rgba(239,228,204,0.8)'; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.moveTo(p[0] - 6, p[1] + 24); g.lineTo(p[0], p[1] + 34); g.lineTo(p[0] + 6, p[1] + 24); g.fill();
      inkIcon(g, GESTS[gs.k][0], p[0], p[1] - 3, 30, '#fff6e6'); spaced(g, T(GESTS[gs.k][1], GESTS[gs.k][2]).toUpperCase(), p[0], p[1] + 46, 8, '#fff6e6', 2, true); g.restore();
    });
    this.gests = (this.gests || []).filter(function (gs) { return gs.t < 2; });
    if (App.overlay) return;
    var send = function (k) { if (App.time - (self.gestAt || -9) < 1.5) return; self.gestAt = App.time; addGesture(self, me, k); D.Net.send({ t: 'g', k: k }); self.gMenu = false; };
    for (var gk = 0; gk < GESTS.length; gk++) if (I.pressed('Digit' + (gk + 1))) send(gk);
    if (!isTouchDevice()) { spaced(g, T('1-4  GESTOS', '1-4  GESTURES'), W / 2, H - 30, 7.5, 'rgba(239,228,204,0.4)', 2); return; }
    // en el celular: botón de gestos junto a la pausa y una fila de cuatro opciones
    var gb = { x: W / 2 + 58, y: 30, w: 44, h: 40 };
    g.fillStyle = 'rgba(5,5,9,0.55)'; g.beginPath(); g.arc(gb.x + 22, gb.y + 20, 17, 0, 7); g.fill(); inkIcon(g, 'moon', gb.x + 22, gb.y + 19, 20, 'rgba(239,228,204,0.8)');
    var opts = GESTS.map(function (x, i) { return { r: { x: W / 2 - 2 * 74 + i * 74 + 4, y: 78, w: 66, h: 60 }, k: i }; });
    if (this.gMenu) opts.forEach(function (o) { g.fillStyle = 'rgba(12,10,16,0.9)'; rrect(g, o.r.x, o.r.y, o.r.w, o.r.h, 8); g.fill(); inkIcon(g, GESTS[o.k][0], o.r.x + o.r.w / 2, o.r.y + 24, 26, '#fff6e6'); spaced(g, T(GESTS[o.k][1], GESTS[o.k][2]).toUpperCase(), o.r.x + o.r.w / 2, o.r.y + 50, 6.5, 'rgba(239,228,204,0.8)', 1); });
    this.gUI = { gb: gb, opts: opts, send: send };
  };
  Match.prototype.drawHUD = function (g) {
    if (this.opts.online) this.gestureUI(g);
    if (this.goldF > 0 && !S.noFlash) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,214,140,' + (this.goldF * 0.35) + ')'; g.fillRect(0, 0, W, H); g.restore(); }
    if (App.overlay === 'result' || App.overlay === 'pause') return;
    var self = this, hudF = this.replay ? this.replay.ghosts : this.f;
    // sombra arriba para que las barras se lean en cielos claros (nieve)
    var hg = HUDGRAD || (HUDGRAD = g.createLinearGradient(0, 20, 0, 120)); if (!hg.ok) { hg.addColorStop(0, 'rgba(5,5,9,0.55)'); hg.addColorStop(1, 'rgba(5,5,9,0)'); hg.ok = 1; }
    g.fillStyle = hg; g.fillRect(0, 20, W, 100);
    hudF.forEach(function (f, i) {
      var right = i === 1, x0 = right ? W - 34 : 34, wBar = 290;
      var sx = right ? x0 - wBar : x0;
      g.textBaseline = 'middle';
      // sello (hanko) con la inicial y el nombre
      var sealX = right ? x0 - 11 : x0 + 11;
      var mine = f.isPlayer && i === 0;
      if (!(mine ? (seal(g, sealX, 42, 24, right ? 0.06 : -0.06), true) : hanko(g, sealX, 42, 24, right ? 0.06 : -0.06, charKanji(f.C.id), true))) {
        g.save(); g.translate(sealX, 42); g.fillStyle = 'rgba(30,24,32,0.95)'; g.fillRect(-11, -11, 22, 22); g.fillStyle = '#fff6e6'; g.font = 'italic 700 14px ' + D.SERIF; g.textAlign = 'center'; g.fillText(f.C.name.charAt(0), 0, 1); g.restore(); }
      g.font = 'italic 700 21px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = right ? 'right' : 'left';
      goldText(g, f.C.name, right ? x0 - 30 : x0 + 30, 43, 21, { align: right ? 'right' : 'left', blur: 6 });
      // vida (con rastro carmesí del daño reciente)
      f.hpGhost = f.hpGhost === undefined ? f.hp : Math.max(f.hp, f.hpGhost - f.C.hp * 0.35 * (App.overlay ? 0 : App.dt));
      f.hurtT = Math.max(0, (f.hurtT || 0) - App.dt);

      // contador de golpes: solo desde 5 seguidos, pequeño y en tinta (nada de arcade)
      if (f.combo >= 5 && App.time - f.lastHitT < 1.3) {
        var ck = 1 - (App.time - f.lastHitT) / 1.3;
        g.save(); g.globalAlpha = Math.min(1, ck * 2) * 0.85;
        g.font = 'italic 600 19px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.9)'; g.textAlign = right ? 'right' : 'left'; g.textBaseline = 'alphabetic';
        var cTxt = f.combo + ' ' + (S.xl === 'de' && S.lang !== 'es' ? T('golpes', 'hits') : T('golpes', 'hits').toLowerCase()); g.fillText(cTxt, x0, 126);
        var cw0 = g.measureText(cTxt).width; g.fillStyle = ACC; g.fillRect(right ? x0 - cw0 : x0, 131, Math.min(cw0, 22), 1.5);
        g.restore();
      }
      var hpK = f.hp / f.C.hp, ghK = f.hpGhost / f.C.hp;
      // barra de vida en pincelada: fondo de tinta, rastro carmesí del daño y vida en hueso
      // barra de vida enmarcada en oro: laca del daño reciente y vida en marfil
      var lowHp = hpK < 0.3, hpCol = lowHp ? 'rgba(255,' + Math.round(200 + Math.sin(App.time * 8) * 30) + ',' + Math.round(170 + Math.sin(App.time * 8) * 40) + ',1)' : (HPGRAD || (HPGRAD = (function () { var hg2 = g.createLinearGradient(0, 57, 0, 71); hg2.addColorStop(0, '#fffaf0'); hg2.addColorStop(0.5, '#f1e3c4'); hg2.addColorStop(1, '#c9ab70'); return hg2; })()));
      g.save(); if (right) { g.translate(x0, 0); g.scale(-1, 1); } else g.translate(x0, 0);
      // sin cajas: un trazo de tinta oscura y la vida pintada encima en marfil
      brushBar(g, wBar + 6, 64, 17, i * 3); g.fillStyle = 'rgba(5,5,9,0.62)'; g.fill();
      brushBar(g, wBar, 64, 10, i * 3 + 1); g.fillStyle = 'rgba(239,228,204,0.07)'; g.fill();
      if (ghK > 0.002) { brushBar(g, wBar * ghK, 64, 10, i * 3 + 1); g.fillStyle = '#b3242f'; g.fill(); }
      if (hpK > 0.002) { brushBar(g, wBar * hpK, 64, 10, i * 3 + 1); g.fillStyle = hpCol; g.fill(); }
      if (f.hurtT > 0 && hpK > 0.002) { brushBar(g, wBar * hpK, 64, 10, i * 3 + 1); g.fillStyle = 'rgba(255,255,255,' + Math.min(1, f.hurtT * 2.2) + ')'; g.fill(); }
      diamond(g, -2, 64, 8, lowHp ? '#e0505a' : GOLD_HI);
      g.restore();
      // guardia
      var stl = ['MEDIA', 'ALTA', 'BAJA'], ste = [T('MEDIA', 'MID'), T('ALTA', 'HIGH'), T('BAJA', 'LOW')];
      if (f.stance) f.stanceSeen = true;   // la postura solo se muestra cuando se usó por primera vez (antes era un «MID ■» sin explicar)
      if (f.stanceSeen) spaced(g, (S.lang === 'es' ? stl : ste)[f.stance] + (f.stance === 1 ? ' ▲' : f.stance === 2 ? ' ▼' : ' ■'), right ? x0 - 8 : x0 + 8, 102, 8, 'rgba(239,228,204,0.55)', 2, false, right ? 'right' : 'left');
      if (f.focus > 0) { var fcx = right ? x0 - 78 : x0 + 78; g.strokeStyle = 'rgba(159,211,199,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(fcx, 88, 5, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = f.focus >= 100 ? '#9fd3c7' : 'rgba(159,211,199,0.8)'; g.beginPath(); g.arc(fcx, 88, 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f.focus / 100); g.stroke(); }
      if (f.isPlayer && f.stamina < 99.5) { var swd = wBar * 0.5, ssx = right ? x0 - swd : x0; g.fillStyle = 'rgba(239,228,204,0.1)'; g.fillRect(ssx, 83, swd, 2); g.fillStyle = f.stamina < 25 ? '#e07a5f' : 'rgba(160,200,190,0.8)'; g.fillRect(right ? ssx + swd * (1 - f.stamina / 100) : ssx, 83, swd * f.stamina / 100, 2); }
      var gk = clamp(f.guard / f.C.guard, 0, 1), gw = wBar * 0.72, gsx = right ? x0 - gw : x0;
      var low = gk < 0.3, br = f.state === 'broken';
      g.save(); if (right) { g.translate(x0, 0); g.scale(-1, 1); } else g.translate(x0, 0);
      brushBar(g, gw + 4, 78, 7, i * 5 + 2); g.fillStyle = 'rgba(5,5,9,0.55)'; g.fill();
      var gkk = br ? 1 : gk; if (gkk > 0.002) { brushBar(g, gw * gkk, 78, 3.5, i * 5 + 3); g.fillStyle = br ? 'rgba(196,36,47,' + (0.5 + Math.sin(App.time * 18) * 0.5) + ')' : low ? '#e07a5f' : 'rgba(176,212,222,0.9)'; g.fill(); }
      g.restore();
      // espíritu (rombos)
      var sk = f.spirit / 100;
      for (var d = 0; d < 4; d++) {
        var fill = clamp(sk * 4 - d, 0, 1), cx = right ? x0 - 6 - d * 16 : x0 + 6 + d * 16, cy = 88;
        g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4);
        g.strokeStyle = 'rgba(239,228,204,0.6)'; g.lineWidth = 1; g.strokeRect(-4, -4, 8, 8);
        if (fill > 0) { g.fillStyle = sk >= 1 ? 'rgba(196,36,47,' + (0.75 + Math.sin(App.time * 6) * 0.25) + ')' : 'rgba(196,36,47,' + fill * 0.85 + ')'; g.fillRect(-4, -4, 8, 8); }
        g.restore();
      }
      if (sk >= 1) {
        g.textAlign = right ? 'right' : 'left';
        spaced(g, T('ESPECIAL', 'SPECIAL') + (Touch.active || isTouchDevice() || (right ? (self.mode === 'story' || self.opts.cpu2 || self.opts.online) : self.opts.cpu1) ? '' : ' · ' + bindLabel(right ? 'p2' : self.p1Set(), 'special')), right ? x0 - 96 : x0 + 92, 88, 9, 'rgba(239,228,204,0.8)', 2, false, right ? 'right' : 'left');
      }
    });
    if (this.opts.training && !App.overlay) {
      var dn = { idle: T('QUIETO', 'IDLE'), block: T('BLOQUEA', 'BLOCKS'), attack: T('ATACA', 'ATTACKS') }[this.dummy];
      inkHalo(g, W / 2, 124, 520, 78, 0.6);
      spaced(g, this.f[1].C.name + ': ' + dn + (I.usedTouch ? T('   ·   TOCA PARA CAMBIAR', '   ·   TAP TO CHANGE') : T('   ·   T CAMBIA', '   ·   T SWITCH')), W / 2, 113, 9, D.BONE, 2.5);
      var lastDmg = this.lastDmg || 0;
      spaced(g, T('ÚLTIMO GOLPE ', 'LAST HIT ') + Math.round(lastDmg) + T('   ·   COMBO ', '   ·   COMBO ') + (this.f[0].combo || 0), W / 2, 134, 9, 'rgba(239,228,204,0.7)', 2.5);
    }
    if (App.run && App.run.banner) spaced(g, App.run.banner(), W / 2, 34, 10, 'rgba(239,228,204,0.75)', 3);
    this.allies.forEach(function (al) {
      var x1 = 34, w = 120;
      g.font = 'italic 600 13px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.75)'; g.textAlign = 'left'; g.fillText(al.C.name + ' · P2', x1, 152);
      g.fillStyle = 'rgba(239,228,204,0.12)'; g.fillRect(x1, 160, w, 4);
      g.fillStyle = al.state === 'dead' ? 'rgba(239,228,204,0.2)' : D.BONE; g.fillRect(x1, 160, w * Math.max(0, al.hp / al.C.hp), 4);
    });
    this.extras.forEach(function (ap) {
      var x1 = W - 34, w = 120;
      g.font = 'italic 600 13px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.75)'; g.textAlign = 'right'; g.fillText(ap.C.name, x1, 124);
      g.fillStyle = 'rgba(239,228,204,0.12)'; g.fillRect(x1 - w, 132, w, 4);
      g.fillStyle = ap.state === 'dead' ? 'rgba(239,228,204,0.2)' : D.BONE; var k = Math.max(0, ap.hp / ap.C.hp); g.fillRect(x1 - w * k, 132, w * k, 4);
    });
    if (isTouchDevice()) { if (Touch.active && !this.replay && (this.phase === 'fight' || this.phase === 'standoff') && !App.overlay) drawTouch(g); }
    else this.drawKeyBar(g);
    this.drawLock(g);
    this.drawTutorial(g);
  };

  function keyBarOn() { return S.keyHints === true || (S.keyHints !== false && ((S.stats && S.stats.wins) || 0) < 3); }
  Match.prototype.drawKeyBar = function (g) {
    if (this.phase !== 'fight' || !keyBarOn()) return;
    var y = H - 11, self = this;
    function row(items, cx) {
      g.save(); g.font = '600 9px ' + D.SANS; g.textBaseline = 'middle';
      var parts = items.map(function (it) { return { k: it[0], l: it[1].toUpperCase(), kw: Math.max(14, g.measureText(it[0]).width + 8), lw: 0 }; });
      g.font = '600 8.5px ' + D.SANS;
      parts.forEach(function (p) { p.lw = p.l.length * 6.3; });
      var tot = parts.reduce(function (a, p) { return a + p.kw + 5 + p.lw + 16; }, -16), x = cx - tot / 2;
      parts.forEach(function (p) {
        g.strokeStyle = 'rgba(239,228,204,0.45)'; g.lineWidth = 1; g.strokeRect(x, y - 6.5, p.kw, 13);
        g.font = '700 9px ' + D.SANS; g.fillStyle = 'rgba(239,228,204,0.85)'; g.textAlign = 'center'; g.fillText(p.k, x + p.kw / 2, y + 0.5);
        x += p.kw + 5;
        spaced(g, p.l, x, y + 0.5, 8, 'rgba(239,228,204,0.55)', 1.2, false, 'left');
        x += p.lw + 16;
      });
      g.restore();
    }
    if (this.opts.cpu1 && this.opts.cpu2) return;
    if (this.mode === 'story' || this.opts.cpu2 || this.opts.online || this.opts.cpu1) {
      var self0 = this, kset = this.opts.cpu1 && !this.opts.cpu2 ? 'p2' : this.p1Set(), b = function (a) { return bindLabel(kset, a); };
      row([[b('left') + ' ' + b('right'), T('mover', 'move')], [b('jump'), T('saltar', 'jump')], [b('light'), T('golpe', 'strike')], [b('heavy'), T('pesado', 'heavy')], [b('block'), T('bloquear · parry', 'block · parry')], [b('roll'), T('rodar', 'roll')], [b('special'), T('especial', 'special')], ['ESC', T('pausa', 'pause')]], W / 2);
    } else {
      ['p1', 'p2'].forEach(function (set, i) {
        var b = function (a) { return bindLabel(set, a); };
        row([[b('left') + ' ' + b('right'), ''], [b('jump'), ''], [b('light'), T('rápido', 'quick')], [b('heavy'), T('pesado', 'heavy')], [b('block'), T('bloq.', 'block')], [b('roll'), T('rodar', 'roll')]], W * (i ? 0.75 : 0.25));
      });
    }
  };

  // ---------- utilidades de dibujo ----------
  function worldToScreen(cam, x, y) { return [W / 2 + (x - cam.x) * cam.zoom + cam.sx, cam.fy + (y - cam.fy) * cam.zoom + cam.sy]; }
  // aguada de tinta ovalada detrás de un texto (para que se lea sobre la luna)
  function inkHalo(g, cx, cy, w, h, a) { g.save(); g.translate(cx, cy); g.scale(w / 2, h / 2); var rg = g.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, 'rgba(6,5,9,' + a + ')'); rg.addColorStop(0.6, 'rgba(6,5,9,' + a * 0.55 + ')'); rg.addColorStop(1, 'rgba(6,5,9,0)'); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore(); }
  function serif(g, text, x, y, size, color, shadow) {
    g.save(); g.font = 'italic 600 ' + size + 'px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (shadow) { g.shadowColor = 'rgba(5,4,10,0.9)'; g.shadowBlur = 18; }
    g.fillStyle = color; g.fillText(text, x, y); g.restore();
  }
  // texto con letras separadas: se mide una sola vez y se dibuja de un trazo si el navegador lo permite
  var SP_W = new Map(), SP_LS = null;
  // las letras (Cormorant, Manrope y el kanji a pincel) llegan después: al cargar se borran las medidas guardadas
  try { if (typeof document !== 'undefined' && document.fonts && document.fonts.load) { Promise.all(['600 40px "SK Cifras"', 'italic 600 40px "Cormorant Garamond"', '500 40px "Cormorant Garamond"', 'italic 700 40px "Cormorant Garamond"', '600 12px Manrope', '700 12px Manrope', '40px "Yuji Boku"'].map(function (f) { return document.fonts.load(f, f.indexOf('Yuji') >= 0 ? '影の刀' : 'Shadow'); })).then(function () { SP_W.clear(); if (typeof GTC !== 'undefined') GTC.clear(); try { var wc = document.createElement('canvas').getContext('2d'); ['600 10px ' + D.SANS, '700 12px ' + D.SANS, 'italic 600 20px ' + D.SERIF, '500 20px ' + D.SERIF].forEach(function (f) { wc.font = f; wc.measureText('◈✦×■▲▼◆‹›⇄·—'); wc.fillText('◈✦×■', 0, 0); }); } catch (e) {} }, function () {}); document.fonts.ready.then(function () { SP_W.clear(); if (typeof GTC !== 'undefined') GTC.clear(); if (typeof HANKO !== 'undefined') HANKO.clear(); }, function () {}); } } catch (e) {}
  // tamaño real de la letra pequeña: 8 · 9 · 10,5; en táctil más grande (en celulares chicos, más aún); con «texto grande», más
  function finalSize(size) {
    if (size < 12) size = size < 8.25 ? 8 : size < 9.75 ? 9 : 10.5;
    if (isTouchDevice() && size < 12) size = Math.min(scale < 0.8 ? 13.5 : 12, Math.max(size * (scale < 0.8 ? 1.4 : 1.25), 10.5));
    if (S.bigText && size < 13.5) size = Math.min(13.5, size * 1.3);
    return size;
  }
  function spaced(g, text, x, y, size, color, track, shadow, align) {
    text = String(text); if (g.globalAlpha < 0.01) return;
    // escala única de letra pequeña: 8 · 9 · 10,5 (consistencia en todas las pantallas)
    if (track && CJK.test(text)) track = Math.min(track, 1.2);   // el japonés no se espacia como las mayúsculas latinas
    if (!spaced.raw) size = finalSize(size);
    g.save(); g.font = '600 ' + size + 'px ' + D.SANS; g.fillStyle = color; g.textBaseline = 'middle';
    if (shadow) { g.shadowColor = 'rgba(5,4,10,0.9)'; g.shadowBlur = 8; }
    if (SP_LS === null) SP_LS = 'letterSpacing' in g;
    var key = size + '|' + track + '|' + text, tot = SP_W.get(key);
    if (tot === undefined) {
      tot = 0; for (var i = 0; i < text.length; i++) tot += g.measureText(text[i]).width + track; tot -= track;
      if (SP_W.size > 3000) SP_W.clear(); SP_W.set(key, tot);
    }
    var cx = align === 'right' ? x - tot : align === 'left' ? x : x - tot / 2;
    g.textAlign = 'left';
    if (SP_LS) { g.letterSpacing = track + 'px'; g.fillText(text, cx, y); }
    else { var adv = SP_W.get('a|' + key); if (!adv) { adv = []; for (var j0 = 0; j0 < text.length; j0++) adv.push(g.measureText(text[j0]).width + track); SP_W.set('a|' + key, adv); } for (var j = 0; j < text.length; j++) { g.fillText(text[j], cx, y); cx += adv[j]; } }
    g.restore();
  }
  D.spaced = spaced; D.serif = serif;

  // ensō: círculo zen de un solo trazo de pincel (grueso al empezar, se adelgaza al cerrar)
  function enso(g, x, y, r, col, w, a0) { g.save(); g.strokeStyle = col; g.lineCap = 'round'; for (var ei = 0; ei < 4; ei++) { g.lineWidth = w * (1 - ei * 0.22); g.beginPath(); g.arc(x, y, r - ei * 0.5, a0 + ei * 0.3, a0 + Math.PI * 1.84 - ei * 0.12); g.stroke(); } g.restore(); }
  function drawTouch(g) {
    // palanca: base y dedo
    var st = Touch.stick;
    g.save();
    var R0 = STICK.r, kx = STICK.x, ky = STICK.y;
    g.globalAlpha = 0.75; g.fillStyle = 'rgba(8,7,12,0.72)'; g.beginPath(); g.arc(kx, ky, R0, 0, Math.PI * 2); g.fill();
    enso(g, kx, ky, R0 - 2, 'rgba(239,228,204,0.8)', 4, -2.1);
    // flechas guía dentro del círculo
    g.globalAlpha = 0.55; g.strokeStyle = D.BONE; g.lineWidth = 3; g.lineCap = 'round';
    [[-1, 0], [1, 0], [0, -1]].forEach(function (d) { var ax = kx + d[0] * R0 * 0.62, ay = ky + d[1] * R0 * 0.62; g.beginPath(); if (d[1]) { g.moveTo(ax - 8, ay + 5); g.lineTo(ax, ay - 4); g.lineTo(ax + 8, ay + 5); } else { g.moveTo(ax - d[0] * 6, ay - 8); g.lineTo(ax + d[0] * 4, ay); g.lineTo(ax - d[0] * 6, ay + 8); } g.stroke(); });
    var tx = kx, ty = ky;
    if (st.id !== null) { var ddx = st.x - kx, ddy = st.y - ky, dl = Math.sqrt(ddx * ddx + ddy * ddy) || 1, cl = Math.min(dl, R0 * 0.7); tx = kx + ddx / dl * cl; ty = ky + ddy / dl * cl; }
    g.globalAlpha = st.id !== null ? 0.9 : 0.55; g.fillStyle = st.id !== null ? '#a81f29' : D.BONE; g.beginPath(); g.arc(tx, ty, 24, 0, Math.PI * 2); g.fill(); g.strokeStyle = GOLD_HI; g.lineWidth = 1.5; g.stroke();
    g.globalAlpha = 0.8; spaced(g, T('MOVER · ARRIBA SALTA', 'MOVE · UP JUMPS'), kx, ky + R0 + 17, 12.5, D.BONE, 1.6, true);
    g.restore();
    TOUCH_BTNS.forEach(function (b) {
      if (b.id === 'left' || b.id === 'right') return;
      var on = Touch.held[b.id];
      if (BTN_LABEL[b.id]) { g.save(); g.globalAlpha = on ? 0.95 : 0.7; spaced(g, S.lang === 'es' ? BTN_LABEL[b.id][0] : T(BTN_LABEL[b.id][0], BTN_LABEL[b.id][1]), b.x, b.y + b.r + 12, 13, D.BONE, 1.4, true); g.restore(); }
      g.save(); g.globalAlpha = on ? 0.9 : 0.7;
      g.fillStyle = on ? 'rgba(150,26,36,0.88)' : 'rgba(8,7,12,0.72)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
      enso(g, b.x, b.y, b.r - 1.5, b.id === 'special' ? '#d0434c' : on ? GOLD_HI : 'rgba(239,228,204,0.8)', 3.2, -1.9 + (b.x * 0.013) % 1.2);
      g.translate(b.x, b.y); g.strokeStyle = D.BONE; g.fillStyle = D.BONE; g.lineCap = 'round'; g.lineWidth = 2.5;
      var r = b.r * 0.42;
      switch (b.icon) {
        case 'left': g.beginPath(); g.moveTo(r * 0.5, -r); g.lineTo(-r * 0.6, 0); g.lineTo(r * 0.5, r); g.stroke(); break;
        case 'right': g.beginPath(); g.moveTo(-r * 0.5, -r); g.lineTo(r * 0.6, 0); g.lineTo(-r * 0.5, r); g.stroke(); break;
        case 'jump': g.beginPath(); g.moveTo(-r, r * 0.4); g.lineTo(0, -r * 0.6); g.lineTo(r, r * 0.4); g.stroke(); break;
        case 'light': g.lineWidth = 2; g.beginPath(); g.moveTo(-r, r); g.lineTo(r, -r); g.stroke(); break;
        case 'heavy': g.lineWidth = 5; g.beginPath(); g.moveTo(-r, r); g.lineTo(r, -r); g.stroke(); break;
        case 'block': g.lineWidth = 3; g.beginPath(); g.moveTo(0, -r * 1.1); g.lineTo(0, r * 1.1); g.moveTo(-r * 0.6, r * 0.5); g.lineTo(r * 0.6, r * 0.5); g.stroke(); break;
        case 'roll': g.beginPath(); g.arc(0, 0, r * 0.85, -2.6, 1.6); g.stroke(); g.beginPath(); g.moveTo(r * 0.1, r * 1.05); g.lineTo(-r * 0.45, r * 0.75); g.lineTo(r * 0.05, r * 0.4); g.stroke(); break;
        case 'special': g.fillStyle = D.CRIMSON; g.rotate(Math.PI / 4); g.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2); break;
        case 'stance': g.beginPath(); g.moveTo(0, -r); g.lineTo(-r * 0.6, -r * 0.2); g.lineTo(r * 0.6, -r * 0.2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, r); g.lineTo(-r * 0.6, r * 0.2); g.lineTo(r * 0.6, r * 0.2); g.closePath(); g.fill(); break;
      }
      g.restore();
    });
  }

  // ---------- progreso: estadísticas, logros, retos, medallas, rango, armería, técnicas, pergamino ----------
  S.stats = S.stats || {}; S.ach = S.ach || {}; S.chal = S.chal || {}; S.medals = S.medals || {}; S.techs = S.techs || {}; S.cos = S.cos || { scarf: 0, blade: 0 };
  App.toasts = [];
  function toast(text, sub) { App.toasts.push({ text: text, sub: sub || '', t: 0 }); }
  // los 40 logros (la misma lista que en Y8: su título en inglés es el título exacto de Y8 y el id es la clave)
  var ACH = [
    { id: 'first', es: 'Primer filo', en: 'First Edge', d: { es: 'Gana tu primer duelo', en: 'Win your first duel' } },
    { id: 'tutorial', es: 'Aprende el camino', en: 'Learn the Way', d: { es: 'Termina el tutorial', en: 'Finish the tutorial' } },
    { id: 'gorran', es: 'La luna quieta cae', en: 'The Still Moon Falls', d: { es: 'Vence a Tetsuo', en: 'Defeat Tetsuo' } },
    { id: 'sefa', es: 'La garza no vuela', en: 'The Heron Grounded', d: { es: 'Vence a Sayo', en: 'Defeat Sayo' } },
    { id: 'ilsa', es: 'Ojo de la tormenta', en: 'Eye of the Storm', d: { es: 'Vence a Rin', en: 'Defeat Rin' } },
    { id: 'ilun', es: 'La alumna supera', en: 'The Student Surpasses the Master', d: { es: 'Vence a la maestra Kaede', en: 'Defeat Master Kaede' } },
    { id: 'kesh', es: 'Niebla disipada', en: 'Mist Cleared', d: { es: 'Vence a Kiri y su aprendiz', en: 'Defeat Kiri and his apprentice' } },
    { id: 'sombra', es: 'Sin sombra', en: 'Shadowless', d: { es: 'Vence a tu propia sombra', en: 'Defeat your own shadow' } },
    { id: 'story', es: 'Fin del primer camino', en: 'The First Road Ends', d: { es: 'Termina la historia', en: 'Finish the story' } },
    { id: 'ending', es: 'Seis lunas sin caer', en: 'Six Moons Unfallen', d: { es: 'Ve el final verdadero', en: 'See the true ending' } },
    { id: 'oru', es: 'Lo que no se ve', en: 'The Unseen', d: { es: 'Vence a Kage en la oscuridad', en: 'Defeat Kage in the dark' } },
    { id: 'allpaths', es: 'Todos los senderos', en: 'Every Path Walked', d: { es: 'Gana todos los duelos de cada mapa', en: 'Clear all duels on every chapter map' } },
    { id: 'parry1', es: 'En el momento justo', en: 'Perfect Timing', d: { es: 'Haz tu primer parry', en: 'Land your first parry' } },
    { id: 'parry100', es: 'Danza de acero', en: 'Steel Dance', d: { es: '100 parrys en total', en: '100 parries in total' } },
    { id: 'hits1000', es: 'Mil cortes', en: 'A Thousand Cuts', d: { es: '1000 golpes en total', en: '1,000 hits in total' } },
    { id: 'counter10', es: 'Respuesta afilada', en: 'Sharp Reply', d: { es: '10 contraataques en total', en: '10 counterattacks in total' } },
    { id: 'disarm', es: 'Manos vacías', en: 'Empty Hands', d: { es: 'Desarma a un rival', en: 'Disarm a rival' } },
    { id: 'lock', es: 'Fuerza de voluntad', en: 'Willpower', d: { es: 'Gana un forcejeo', en: 'Win a blade lock' } },
    { id: 'guard25', es: 'Rompeguardias', en: 'Guard Breaker', d: { es: 'Rompe la guardia del rival 25 veces', en: "Break a rival's guard 25 times" } },
    { id: 'dodge25', es: 'Paso fantasma', en: 'Ghost Step', d: { es: '25 esquivas perfectas', en: '25 perfect dodges' } },
    { id: 'edge10', es: 'La hoja más rápida', en: 'Quicker Blade', d: { es: 'Gana el desenvaine 10 veces', en: 'Win the first draw 10 times' } },
    { id: 'specialwin', es: 'Golpe final', en: 'Finishing Blow', d: { es: 'Gana con un ataque especial', en: 'Win with a special attack' } },
    { id: 'stances', es: 'Alta y baja', en: 'High and Low', d: { es: 'Gana un duelo usando las tres posturas', en: 'Win a duel using all three stances' } },
    { id: 'flawless', es: 'Flor que no cae', en: 'Unfallen Flower', d: { es: 'Gana sin recibir daño', en: 'Win without taking damage' } },
    { id: 'bossfast', es: 'Rayo', en: 'Lightning', d: { es: 'Vence a un jefe en menos de 45 segundos', en: 'Beat a boss in under 45 seconds' } },
    { id: 'bossflawless', es: 'Jefe intocable', en: 'Untouchable Boss', d: { es: 'Vence a un jefe sin recibir daño', en: 'Beat a boss without taking damage' } },
    { id: 'parry5', es: 'Maestra del parry', en: 'Parry Master', d: { es: '5 parrys en un solo duelo', en: '5 parries in a single duel' } },
    { id: 'bridge', es: 'Cuerda rota', en: 'Broken Rope', d: { es: 'Gana después de que caiga el puente', en: 'Win after the bridge falls' } },
    { id: 'clutch', es: 'Al borde del abismo', en: 'Back from the Edge', d: { es: 'Gana con menos del 10 % de vida', en: 'Win with less than 10% health' } },
    { id: 'legend', es: 'Leyenda', en: 'Legend', d: { es: 'Gana un duelo en Leyenda', en: 'Win a duel on Legend difficulty' } },
    { id: 'truelegend', es: 'Leyenda verdadera', en: 'True Legend', d: { es: 'Vence a todos los jefes en Leyenda', en: 'Beat every boss on Legend' } },
    { id: 'arcade', es: 'Seis lunas', en: 'Six Moons', d: { es: 'Completa el modo Arcade', en: 'Complete Arcade mode' } },
    { id: 'survival10', es: 'Raíz profunda', en: 'Deep Root', d: { es: 'Llega a la oleada 10 en Supervivencia', en: 'Reach wave 10 in Survival' } },
    { id: 'tower20', es: 'Cima de la torre', en: 'Top of the Tower', d: { es: 'Llega al piso 20 de la Torre', en: 'Reach floor 20 of the Tower' } },
    { id: 'tourney', es: 'Campeona', en: 'Champion', d: { es: 'Gana un torneo local', en: 'Win a local tourney' } },
    { id: 'daily', es: 'Hoja del día', en: 'Daily Blade', d: { es: 'Completa el desafío del día', en: 'Complete the daily challenge' } },
    { id: 'mirror', es: 'Frente al espejo', en: 'Face Your Mirror', d: { es: 'Vence a tu sombra en el modo Espejo', en: 'Beat your shadow in Mirror mode' } },
    { id: 'days7', es: 'Siete lunas', en: 'Seven Moons', d: { es: 'Juega 7 días distintos', en: 'Play 7 different days' } },
    { id: 'buy', es: 'Vestida para la guerra', en: 'Dressed for War', d: { es: 'Compra tu primer objeto en la tienda', en: 'Buy your first item in the shop' } },
    { id: 'wins100', es: 'Veterana', en: 'Veteran', d: { es: 'Gana 100 duelos', en: 'Win 100 duels' } }
  ];
  // días distintos jugados (para «Siete lunas»): se cuenta al abrir el juego
  function countDay() { var tk = todayKey(); if (S.lastDay !== tk) { S.lastDay = tk; S.daysN = (S.daysN || 0) + 1; if (S.daysN >= 7) achieve('days7'); } }
  function achieve(id) {
    if (S.ach[id]) return; var a = ACH.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    var rb = rankIdx(); S.ach[id] = Date.now();
    if (D.Portal && D.Portal.award) D.Portal.award(id, a.en);   // Y8: el mismo logro en su sistema (si no hay SDK o falla, no pasa nada)
    // en pleno duelo no se interrumpe: el logro se guarda y se estampa como sello en los resultados
    if (App.screen === 'fight' && App.M && (App.M.phase === 'fight' || App.M.phase === 'ko') && App.overlay !== 'result' && !App.M.opts.cinema) (App.M.achQ = App.M.achQ || []).push(L(a)); else toast(T('LOGRO  ·  ', 'ACHIEVEMENT  ·  ') + L(a).toUpperCase(), L(a.d));
    if (!App.inAfter && rankIdx() > rb) toast(T('NUEVO RANGO  ·  ', 'NEW RANK  ·  ') + L(RANKS[rankIdx()]).toUpperCase());
    saveSettings();
  }
  D.achieve = achieve;
  // logros para partidas guardadas de antes (sin avisos)
  (function backfill() {
    var bt = S.beaten || {}, prog = S.progress || 0, ids = ['gorran', 'sefa', 'ilsa', 'ilun', 'kesh', 'sombra'];
    ids.forEach(function (id, i) { if ((bt[id] || i < prog || (S.done && i === 5)) && !S.ach[id]) S.ach[id] = 1; });
    if ((prog > 0 || S.done) && !S.ach.first) S.ach.first = 1;
    if (S.secretWon && !S.ach.oru) S.ach.oru = 1;
    if (S.records && S.records.arcade >= 6 && !S.ach.arcade) S.ach.arcade = 1;
    try { if (localStorage.getItem('usc.tutDone') && !S.ach.tutorial) S.ach.tutorial = 1; } catch (e) {}
    if (S.stats && S.stats.wins >= 100 && !S.ach.wins100) S.ach.wins100 = 1;
    if (S.done && !S.ach.story) S.ach.story = 1; if (S.stats && S.stats.parries >= 1 && !S.ach.parry1) S.ach.parry1 = 1; if (S.stats && S.stats.perfect >= 25 && !S.ach.dodge25) S.ach.dodge25 = 1;
  })();
  try { countDay(); } catch (e) {}
  var CHAL = [
    { id: 'parry10', es: 'Gana haciendo 10 parrys', en: 'Win with 10 parries', t: function (M, s) { return s.parries >= 10; } },
    { id: 'noblock', es: 'Gana sin bloquear ni una vez', en: 'Win without blocking once', t: function (M, s) { return s.blocking === 0 && s.blocks === 0; } },
    { id: 'noroll', es: 'Gana sin rodar', en: 'Win without rolling', t: function (M, s) { return s.rolls === 0; } },
    { id: 'fast', es: 'Gana en menos de 20 s', en: 'Win in under 20 s', t: function (M) { return M.fightT < 20; } },
    { id: 'heavyonly', es: 'Gana solo con golpes pesados', en: 'Win with heavy strikes only', t: function (M, s) { return s.lights === 0 && s.heavies > 0; } },
    { id: 'charged', es: 'Remata con un golpe cargado', en: 'Finish with a charged strike', t: function (M) { return !!M.koCharged; } },
    { id: 'low', es: 'Gana sin salir de la postura baja', en: 'Win without leaving low stance', t: function (M) { return !!M.allLow; } },
    { id: 'counter3', es: 'Gana con 3 contraataques', en: 'Win with 3 counters', t: function (M, s) { return s.counters >= 3; } },
    { id: 'special2', es: 'Usa dos especiales en un duelo', en: 'Use two specials in one duel', t: function (M, s) { return s.specials >= 2; } },
    { id: 'flawless', es: 'Gana sin recibir daño', en: 'Win without taking damage', t: function (M) { return M.f[0].hp >= M.f[0].C.hp - 0.01; } }
  ];
  var RANKS = [{ es: 'Ceniza', en: 'Ash', at: 0 }, { es: 'Hierro', en: 'Iron', at: 25 }, { es: 'Acero', en: 'Steel', at: 60 }, { es: 'Luna', en: 'Moon', at: 120 }];
  function MEDAL_NAMES() { return { flawless: T('SIN DAÑO', 'FLAWLESS'), parry: T('MAESTRO DEL PARRY', 'PARRY MASTER'), fast: T('RAYO', 'LIGHTNING') }; }
  function honor() { return (S.stats.wins || 0) + 3 * Object.keys(S.chal).length + 2 * Object.keys(S.ach).length; }
  var RANK_C = { at: -1, v: 0 };
  function rankIdx() { if (RANK_C.at === App.time) return RANK_C.v; var h = honor(), r = 0; RANKS.forEach(function (k, i) { if (h >= k.at) r = i; }); RANK_C.at = App.time; RANK_C.v = r; return r; }
  var SCARVES = [
    { c: '#c4242f', es: 'Carmesí', en: 'Crimson', need: null },
    { c: '#3b3f9e', es: 'Índigo', en: 'Indigo', need: { rank: 1 } },
    { c: '#2f8f6f', es: 'Jade', en: 'Jade', need: { ach: 'parry100' } },
    { c: '#c9a227', es: 'Oro', en: 'Gold', need: { ach: 'arcade' } },
    { c: '#e9e4d6', es: 'Hueso', en: 'Bone', need: { ach: 'flawless' } },
    { c: '#151018', es: 'Sombra', en: 'Shadow', need: { ach: 'sombra' } },
    { c: '#6a3a8a', es: 'Violeta', en: 'Violet', price: 150 }, { c: '#5aa0c8', es: 'Celeste', en: 'Sky', price: 150 },
    { c: '#e0603a', es: 'Brasa', en: 'Ember', price: 220 }, { c: '#d8c48a', es: 'Arena', en: 'Sand', price: 220 }
  ];
  SCARVES.forEach(function (c, i) { if (c.need && !c.price) c.price = 400 + i * 40; });
  var BLADES = [
    { es: 'Clásica', en: 'Classic', len: 1, edge: null, need: null },
    { es: 'Larga', en: 'Long', len: 1.06, edge: null, need: { ach: 'ilsa' } },
    { es: 'Corta', en: 'Short', len: 0.94, edge: null, need: { ach: 'sefa' } },
    { es: 'Filo carmesí', en: 'Crimson edge', len: 1, edge: '#c4242f', need: { ach: 'legend' } },
    { es: 'Filo lunar', en: 'Lunar edge', len: 1, edge: '#bcd4ff', need: { rank: 3 } }
    , { es: 'Filo dorado', en: 'Golden edge', len: 1, edge: '#d8b040', price: 300 }, { es: 'Filo de jade', en: 'Jade edge', len: 1, edge: '#3a9a80', price: 300 },
    { es: 'Muy larga', en: 'Very long', len: 1.1, edge: null, price: 450 }
  ];
  // estelas del golpe (color del rastro de la hoja)
  var TRAILS = [{ es: 'Estela de luna', en: 'Moonlight trail', t: null }, { es: 'Estela de brasa', en: 'Ember trail', t: 'rgba(255,140,60,', price: 250 }, { es: 'Estela de jade', en: 'Jade trail', t: 'rgba(90,220,170,', price: 250 }, { es: 'Estela celeste', en: 'Sky trail', t: 'rgba(120,190,255,', price: 250 }, { es: 'Estela carmesí', en: 'Crimson trail', t: 'rgba(230,50,60,', price: 400 }];
  BLADES.forEach(function (b, i) { if (b.need && !b.price) b.price = 350 + i * 50; });
  // trajes (adorno de la cabeza), efecto de victoria y música del menú
  var OUTFITS = [{ es: 'Capucha', en: 'Hood', d: null }, { es: 'Cinta', en: 'Headband', d: 'headband', price: 180 }, { es: 'Coleta', en: 'Ponytail', d: 'ponytail', price: 180 }, { es: 'Vendas', en: 'Bandages', d: 'bandage', price: 150 },
    { es: 'Pluma', en: 'Feather', d: 'feather', price: 260 }, { es: 'Moño', en: 'Topknot', d: 'topknot', price: 220 }, { es: 'Kasa de paja', en: 'Straw kasa', d: 'kasa', price: 360 }, { es: 'Kabuto', en: 'Kabuto', d: 'kabuto', price: 650 }, { es: 'Máscara oni', en: 'Oni mask', d: 'oni', need: { ach: 'legend' } }];
  var VFX = [{ es: 'Silencio', en: 'Silence', v: null }, { es: 'Lluvia de pétalos', en: 'Petal storm', v: 'petals', price: 200 }, { es: 'Cuervos', en: 'Crows', v: 'crows', price: 240 }, { es: 'Brasas', en: 'Embers', v: 'embers', price: 240 }];
  var MMUSIC = [{ es: 'Luna', en: 'Moon', v: null }, { es: 'Atardecer', en: 'Sunset', v: 'sunset', price: 100 }, { es: 'Nieve', en: 'Snow', v: 'snow', price: 100 }, { es: 'Niebla', en: 'Fog', v: 'fog', price: 120 }, { es: 'Fuego', en: 'Fire', v: 'fire', price: 150 }, { es: 'Oscuridad', en: 'Darkness', v: 'dark', price: 150 }];
  function rarity(it) { var p = it.price || 0; return it.need && !it.price ? [T('LEGENDARIO', 'LEGENDARY'), '#e0b25a'] : p >= 500 ? [T('ÉPICO', 'EPIC'), '#b48ae0'] : p >= 250 ? [T('RARO', 'RARE'), '#6fb0e0'] : [T('COMÚN', 'COMMON'), 'rgba(239,228,204,0.6)']; }
  // colecciones: completar un grupo da un premio una vez
  function checkSets() { S.sets = S.sets || {}; [['s', SCARVES, T('BUFANDAS', 'SCARVES')], ['b', BLADES, T('HOJAS', 'BLADES')], ['o', OUTFITS, T('TRAJES', 'OUTFITS')]].forEach(function (st) { if (S.sets[st[0]]) return; if (st[1].every(function (it, i) { return unlocked(it, st[0] + i); })) { S.sets[st[0]] = 1; addCoins(300, 'gift'); toast(T('COLECCIÓN COMPLETA  ·  ', 'SET COMPLETE  ·  ') + st[2], '+300 ◈'); } }); }
  function owned(key) { return !!(S.owned && S.owned[key]); }
  function coins() { return Math.max(0, S.coins | 0); }
  // liga en línea: bronce, plata, oro y jade según los puntos de duelos en línea
  function leagueName() { var p0 = S.league || 0; return (p0 >= 500 ? T('Jade', 'Jade') : p0 >= 250 ? T('Oro', 'Gold') : p0 >= 100 ? T('Plata', 'Silver') : T('Bronce', 'Bronze')) + '  ·  ' + p0 + T(' pts', ' pts'); }
  function addCoins(n, why) { if (!(n > 0)) return 0; var mul = why === 'gift' ? 1 : coinMul(); n = Math.round(n * mul); earnC(n); if (App.coinPop && App.M && (App.M.phase === 'ko' || App.overlay === 'result') && why !== 'gift') { App.coinPop.n += n; App.coinPop.mul = Math.max(App.coinPop.mul || 1, mul); } else App.coinPop = { n: n, t: 0, mul: mul }; return n; }
  // ---------- VOLVER CADA DÍA: racha de 7 días, retos de hoy, fin de semana y luna llena ----------
  var DAILY7 = [10, 15, 20, 25, 30, 40, 100];
  function dayNum(k) { return Math.floor(Date.UTC(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100) / 864e5); }
  function isWeekend() { var d = new Date().getDay(); return d === 0 || d === 6; }
  function moonPhase() { var lp = 2551442.8, nm = 947182440; return (((Date.now() / 1000 - nm) % lp) + lp) % lp / lp; }
  function fullMoon() { return Math.abs(moonPhase() - 0.5) < 0.034; }
  function coinMul() { return (isWeekend() ? 2 : 1) * (fullMoon() ? 1.5 : 1); }
  var DCH = [
    { id: 'parry2', es: 'Gana con 2 parrys o más', en: 'Win with 2+ parries', ok: function (M, w) { return w && M.f[0].stats.parries >= 2; } },
    { id: 'fast', es: 'Gana en menos de 25 segundos', en: 'Win in under 25 seconds', ok: function (M, w) { return w && M.fightT < 25; } },
    { id: 'noblock', es: 'Gana sin bloquear ni una vez', en: 'Win without blocking once', ok: function (M, w) { return w && M.f[0].stats.blocks === 0; } },
    { id: 'flaw', es: 'Gana sin recibir daño', en: 'Win without taking damage', ok: function (M, w) { return w && M.f[0].hp >= M.f[0].C.hp - 0.01; } },
    { id: 'wins3', es: 'Gana 3 duelos', en: 'Win 3 duels', n: 3, ok: function (M, w) { return w; } },
    { id: 'heavy3', es: 'Acierta 3 golpes pesados en un duelo', en: 'Land 3 heavy strikes in one duel', ok: function (M, w) { return (M.f[0].stats.heavyHits || 0) >= 3; } },
    { id: 'roll4', es: 'Rueda 4 veces y gana', en: 'Roll 4 times and win', ok: function (M, w) { return w && M.f[0].stats.rolls >= 4; } }
  ];
  function dayLbl(n) { return S.lang !== 'es' && S.xl === 'ja' ? n + '日目' : T('DÍA ', 'DAY ') + n; }
  function todayDch() { var k = todayKey(); if (S.dch && k < S.dch.day) return []; if (!S.dch || S.dch.day !== k) S.dch = { day: k, done: {}, cnt: {} }; var r = D.rng(k), pool = DCH.slice(), out = []; while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
  function checkDch(M, won) {
    if (!M || M.opts.cinema || M.opts.cpu1 || M.opts.coop || M.opts.training || M.opts.oneHit || M.fightT < 5 || M.tutorialMatch || ((S.stats && S.stats.fights) || 0) < 3) return;
    todayDch().forEach(function (c) {
      if (S.dch.done[c.id] || !c.ok(M, won)) return;
      if (c.n) { S.dch.cnt[c.id] = (S.dch.cnt[c.id] || 0) + 1; if (S.dch.cnt[c.id] < c.n) return; }
      S.dch.done[c.id] = true; var got = addCoins(25, 'dch'); toast(T('RETO DE HOY CUMPLIDO', "TODAY'S CHALLENGE DONE"), T(c.es, c.en) + '  ·  +' + got + ' ◈');
    });
  }
  function loginState() { var td = dayNum(todayKey()); S.login = S.login || { last: 0, streak: 0, claimed: 0 }; var L0 = S.login, st = L0.last === td || L0.last === td - 1 ? L0.streak : 0; return { today: td, claimed: L0.claimed === td || L0.claimed > td, streak: st, idx: L0.claimed === td ? (st - 1) % 7 : st % 7 }; }
  function claimDaily() {
    var ls = loginState(); if (ls.claimed) return;
    S.login.streak = ls.streak + 1; S.login.last = ls.today; S.login.claimed = ls.today;
    var gift = DAILY7[(S.login.streak - 1) % 7]; addCoins(gift, 'gift');
    var mk = Math.floor(todayKey() / 100); if (!S.month || S.month.m !== mk) S.month = { m: mk, days: 0, got: {} }; S.month.days++;
    [[7, 50], [14, 100], [21, 150]].forEach(function (ms) { if (S.month.days >= ms[0] && !S.month.got[ms[0]]) { S.month.got[ms[0]] = true; addCoins(ms[1], 'gift'); toast(T('CAMINO DEL MES', 'MONTHLY PATH') + '  ·  ' + ms[0] + T(' DÍAS', ' DAYS'), '+' + ms[1] + ' ◈'); } });
    D.Audio.play('taiko'); saveSettings();
  }
  function buy(key, price, after) {
    if (owned(key)) { after(); return; }
    if (coins() < price) { D.Audio.play('broken'); toast(T('TE FALTAN MONEDAS', 'NOT ENOUGH COINS'), T('tienes ', 'you have ') + coins() + ' · ' + T('cuesta ', 'costs ') + price); return; }
    App.toasts = App.toasts.filter(function (t0) { return !/^¿/.test(t0.text); });
    spendC(price); S.owned = S.owned || {}; S.owned[key] = 1; achieve('buy'); if (S.exSeen) S.exSeen.armory = (S.exSeen.armory || 0) + 1; D.Audio.play('spiritFull'); toast(T('¡COMPRADO!', 'BOUGHT!')); after(); checkSets(); saveSettings();
  }
  function unlocked(it, key) { if (key && owned(key)) return true; if (!it.need) return !it.price; if (it.need.ach) return !!S.ach[it.need.ach]; if (it.need.rank !== undefined) return rankIdx() >= it.need.rank; return false; }
  function needText(it) { if (!it.need) return ''; if (it.need.ach) { var a = ACH.filter(function (x) { return x.id === it.need.ach; })[0]; return T('logro: ', 'achievement: ') + L(a); } return T('rango ', 'rank ') + L(RANKS[it.need.rank]); }
  function applyCos(f) { if (f.C.id !== 'nima') return; var si = S.cos.scarf | 0, bi = S.cos.blade | 0, ti = S.cos.trail | 0, sc = SCARVES[si] || SCARVES[0], bl = BLADES[bi] || BLADES[0], tr = TRAILS[ti] || TRAILS[0]; if (unlocked(sc, 's' + si)) f.cosScarf = sc.c; if (unlocked(bl, 'b' + bi)) f.cosBlade = bl; if (unlocked(tr, 't' + ti)) f.cosTrail = tr.t; var oi = S.cos.outfit | 0, ou = OUTFITS[oi] || OUTFITS[0]; if (ou.d && unlocked(ou, 'o' + oi)) f.cosDeco = ou.d; }
  // cómo se hace cada técnica con los botones de la pantalla
  var TECH_TOUCH = {
    steps: ['en celular: usa RODAR para esquivar rápido', 'on phones: use ROLL for a quick dodge'], shoves: ['BLOQUEAR + GOLPE', 'BLOCK + STRIKE'], charges: ['mantén FUERTE', 'hold HEAVY'],
    feints: ['BLOQUEAR durante FUERTE', 'BLOCK during HEAVY'], walls: ['SALTAR junto a la pared', 'JUMP next to a wall'], plunges: ['FUERTE en el aire', 'HEAVY in the air'],
    parries: ['toca BLOQUEAR justo al impacto', 'tap BLOCK right on impact'], counters: ['GOLPE justo después de un parry', 'STRIKE right after a parry']
  };
  function TECHS_LIST() { return [
    ['lights', T('Combo rápido', 'Quick combo'), 'light', T('tres seguidos', 'three in a row')],
    ['heavies', T('Golpe pesado', 'Heavy strike'), 'heavy', ''],
    ['blocks', T('Bloqueo', 'Block'), 'block', T('mantener', 'hold')],
    ['parries', T('Parry', 'Parry'), 'block', T('tocar justo al impacto', 'tap right on impact')],
    ['counters', T('Contraataque', 'Counter'), 'light', T('justo después de un parry', 'right after a parry')],
    ['rolls', T('Rodar', 'Roll'), 'roll', ''],
    ['perfect', T('Esquiva perfecta', 'Perfect dodge'), 'roll', T('rodar en el último instante', 'roll at the last instant')],
    ['shoves', T('Empujón', 'Shove'), 'light', T('bloquear + golpe rápido', 'block + quick strike')],
    ['charges', T('Golpe cargado', 'Charged strike'), 'heavy', T('mantener pulsado', 'hold it down')],
    ['plunges', T('Picada', 'Plunge'), 'heavy', T('en el aire', 'in the air')],
    ['feints', T('Finta', 'Feint'), 'block', T('durante un pesado', 'during a heavy')],
    ['stances', T('Posturas', 'Stances'), 'stance', T('alta · media · baja', 'high · mid · low')],
    ['steps', T('Paso rápido', 'Sidestep'), 'left', T('doble toque', 'double tap')],
    ['walls', T('Rebote en la pared', 'Wall jump'), 'jump', T('junto a la pared', 'next to a wall')],
    ['specials', T('Especial', 'Special'), 'special', T('espíritu lleno', 'full spirit')]
  ]; }
  var STORY = [
    { es: 'Akari despertó con la luna llena y una espada que no recordaba haber afilado. En el paso de la montaña, Tetsuo no la dejó pasar. Ella aprendió que nada inamovible lo es para siempre.', en: 'Akari woke under a full moon with a sword she did not remember sharpening. At the mountain pass, Tetsuo would not let her through. She learned that nothing immovable stays that way forever.' },
    { es: 'Al atardecer, Sayo bailó entre las brasas. Cada corte era una pregunta. Akari respondió sin mirar dónde caería la siguiente hoja.', en: 'At dusk, Sayo danced among the embers. Every cut was a question. Akari answered without looking where the next leaf would fall.' },
    { es: 'Sobre el puente, la tormenta y la lanza de Rin. Cuando las cuerdas cedieron, solo quedó el río y el sonido del acero bajo la lluvia.', en: "On the bridge, the storm and Rin's spear. When the ropes gave way, only the river remained, and the sound of steel in the rain." },
    { es: 'En la nieve, la maestra Kaede la esperaba sin moverse. «Te enseñé todo», dijo. Akari le mostró lo único que no le había enseñado: cómo perder el miedo.', en: 'In the snow, master Kaede waited without moving. "I taught you everything," she said. Akari showed her the one thing she had not taught: how to let go of fear.' },
    { es: 'En la niebla, Kiri peleó con su aprendiz mirando. Taro aprendió ese día más de lo que su maestro quería.', en: 'In the mist, Kiri fought while his apprentice watched. That day Taro learned more than his master intended.' },
    { es: 'El templo ardía y la sombra tenía su misma bufanda. Akari cortó lo único que la seguía a todas partes. Y por primera vez, caminó sola.', en: 'The temple burned and the shadow wore her very scarf. Akari cut the one thing that followed her everywhere. And for the first time, she walked alone.' },
    { es: 'Dicen que Kage nunca existió. Pero la máscara quedó en el suelo, partida en dos.', en: 'They say Kage never existed. But the mask was left on the ground, split in two.' }
  ];
  // cuenta, medallas, retos y logros al final de cada duelo
  function afterFight(M, won) {
    var p = M.f[0], st = p.stats, ss = S.stats, rankBefore = rankIdx(); App.inAfter = true;
    var fair = !M.opts.coop && !M.opts.oneHit && M.fightT > 5;
    if (won && M.mode === 'story' && !M.tutorialMatch && !M.opts.training && !(ss.wins || 0)) M.firstWin = true;
    ss.fights = (ss.fights || 0) + 1; if (!M.opts.cpu1 && !M.opts.cinema) { S.favs = S.favs || {}; S.favs[p.C.id] = (S.favs[p.C.id] || 0) + 1; } if (won) ss.wins = (ss.wins || 0) + 1; else { ss.losses = (ss.losses || 0) + 1; if (!M.opts.cpu1 && !M.opts.online && M.f[1] && M.f[1].C && !M.tutorialMatch) { S.lostTo = S.lostTo || {}; S.lostTo[M.f[1].C.id] = (S.lostTo[M.f[1].C.id] || 0) + 1; } }
    ['hits', 'parries', 'blocks', 'perfect', 'counters', 'rolls', 'heavies', 'lights', 'specials', 'shoves', 'charges', 'plunges', 'feints', 'stances', 'steps', 'walls'].forEach(function (k) { ss[k] = (ss[k] || 0) + (st[k] || 0); if (st[k]) S.techs[k] = true; });
    if (!M.opts.run && !M.opts.coop) { if (won) { S.streak = (S.streak || 0) + 1; S.bestStreak = Math.max(S.bestStreak || 0, S.streak); if (S.streak === 3 || S.streak === 5 || S.streak === 10) toast(T('RACHA DE ', 'WIN STREAK OF ') + S.streak, T('tu bufanda arde', 'your scarf burns')); } else S.streak = 0; }
    ss.time = (ss.time || 0) + M.fightT; if (M.koByPlayer) ss.finishers = (ss.finishers || 0) + 1;
    if (won && fair && !M.opts.training && !M.opts.cinema && !M.opts.cpu1 && !M.tutorialMatch) { var wk = weekKey(); if (!S.week || S.week.k < wk) S.week = { k: wk, n: 0, paid: false }; if (S.week.k === wk) { S.week.n++; if (S.week.n >= WEEK_GOAL && !S.week.paid) { S.week.paid = true; var wg = addCoins(WEEK_PAY, 'gift'); toast(T('RETO DE LA SEMANA CUMPLIDO', 'WEEKLY CHALLENGE DONE'), '+' + wg + ' ◈'); } } }
    M.medals = [];
    if (won && M.mode === 'story' && !M.opts.training) {
      if (fair) {
      var mids = [];
      if (p.hp >= p.C.hp - 0.01) mids.push('flawless');
      if (st.parries >= 5) mids.push('parry');
      var fastT = M.isBoss ? 45 : 30;   // los jefes duran más: su «Rayo» es en menos de 45 s
      if (M.fightT < fastT) mids.push('fast');
      var MD = { flawless: ['sin recibir daño', 'no damage taken'], parry: ['5 parrys o más', '5 or more parries'], fast: fastT === 45 ? ['menos de 45 s', 'under 45 s'] : ['menos de 30 s', 'under 30 s'] };
      M.medals = mids.map(function (id) { return id === 'flawless' ? MEDAL_NAMES()[id] : MEDAL_NAMES()[id] + ' (' + T(MD[id][0], MD[id][1]) + ')'; });
      var mk = M.f[1].C.id; S.medals[mk] = S.medals[mk] || {}; mids.forEach(function (x) { S.medals[mk][x] = 1; });
      var newC = CHAL.filter(function (c) { return !S.chal[c.id] && c.t(M, st); });
      newC.forEach(function (c) { S.chal[c.id] = 1; });
      if (newC.length === 1) toast(T('RETO CUMPLIDO  ·  ', 'CHALLENGE  ·  ') + L(newC[0]).toUpperCase());
      else if (newC.length > 1) toast(newC.length + T(' RETOS CUMPLIDOS', ' CHALLENGES DONE'), newC.map(function (c) { return L(c); }).join(' · '));
      if (p.hp >= p.C.hp - 0.01) achieve('flawless');
      if ((st.parries || 0) >= 5) achieve('parry5'); if (M.isBoss && M.ch === MAIN - 1) achieve('story');
      if (M.isBoss && S.diff === 2) { S.legendBeat = S.legendBeat || {}; S.legendBeat[M.ch] = 1; if ([0, 1, 2, 3, 4, 5].every(function (c0) { return S.legendBeat[c0]; })) achieve('truelegend'); }
      if (M.isBoss && p.hp >= p.C.hp - 0.01) achieve('bossflawless'); if (M.isBoss && M.fightT < 45) achieve('bossfast'); if (p.hp > 0 && p.hp < p.C.hp * 0.1) achieve('clutch');
      }
      achieve('first'); if (!M.opts.ghost && !M.opts.road) achieve(M.chap.rival === 'pim' ? 'kesh' : M.chap.rival);
      if (S.diff === 2 && !M.opts.run) achieve('legend');
      if (M.bridgeBroken) achieve('bridge');
    }
    if (ss.parries >= 100) achieve('parry100'); if (ss.hits >= 1000) achieve('hits1000'); if (ss.counters >= 10) achieve('counter10');
    if (App.run && App.run.type === 'arcade' && App.run.over && won) achieve('arcade');
    if (App.run && App.run.type === 'survival' && App.run.wins >= 9) achieve('survival10');
    if (won && (ss.wins || 0) >= 100) achieve('wins100');
    if (won && App.run && App.run.type === 'tower' && (App.run.wins || 0) >= 19) achieve('tower20');
    if (won && App.run && App.run.type === 'daily') achieve('daily');
    if (won && (M.opts.ghost || (App.run && App.run.type === 'ghost'))) achieve('mirror');
    if ((ss.parries || 0) >= 1) achieve('parry1'); if ((ss.perfect || 0) >= 25) achieve('dodge25'); if ((ss.guardBreaks || 0) >= 25) achieve('guard25');
    if (won && !M.opts.cinema && !M.opts.cpu1 && M.koByPlayer && M.koMove && M.koMove.special) achieve('specialwin');
    if (won && M.stUsed && M.stUsed[0] && M.stUsed[1] && M.stUsed[2]) achieve('stances');
    if (S.levels && [0, 1, 2, 3, 4, 5].every(function (c0) { return (S.levels[c0] || 0) >= 10; })) achieve('allpaths');
    checkDch(M, won);
    if (M.mode === 'story' && !won && !M.opts.cinema && !M.tutorialMatch && !App.run && !M.opts.run && !M.opts.custom) S.storyLost = true;
    if (M.mode === 'story' && !M.opts.cinema && !M.opts.training && !M.tutorialMatch && !App.run && !M.opts.run && !M.opts.custom) { var lk0 = M.ch + ':' + (M.opts.lv || 0); if (won) { S.loseRow = 0; S.loseAt = null; } else { S.loseRow = S.loseAt === lk0 ? (S.loseRow || 0) + 1 : 1; S.loseAt = lk0; } }
    if (M.mode === 'story' && !M.opts.cinema) { S.lastRival = M.f[1].C.id; S.lastDay = todayKey(); }
    App.inAfter = false;
    if (rankIdx() > rankBefore) toast(T('NUEVO RANGO  ·  ', 'NEW RANK  ·  ') + L(RANKS[rankIdx()]).toUpperCase());
    saveSettings();
  }

  // ---------- modos: arcade, supervivencia, contrarreloj, diario, maestro, un golpe, espejo, torneo ----------
  var STAGES = ['moon', 'sunset', 'storm', 'snow', 'fog', 'fire', 'roof', 'dusk', 'bridge'];
  function chOf(rival) { for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].rival === rival) return i; return 0; }
  function weekKey() { var d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  var WEEK_GOAL = 15, WEEK_PAY = 150;
  function weekN() { return S.week && S.week.k === weekKey() ? S.week.n : 0; }
  // títulos que se ganan jugando (el más alto se muestra bajo tu nombre)
  function myTitle() { var st = S.stats || {}, fl = false; for (var mk0 in (S.medals || {})) if (S.medals[mk0] && S.medals[mk0].flawless) fl = true;
    if (S.done) return T('Fin del camino', 'End of the road');
    if ((st.parries || 0) >= 100) return T('La que no parpadea', 'The unblinking');
    if (fl && (st.wins || 0) >= 20) return T('Sin un rasguño', 'Without a scratch');
    if ((st.wins || 0) >= 50) return T('Filo veterano', 'Veteran edge');
    if ((st.wins || 0) >= 10) return T('Filo despierto', 'Awakened edge');
    return T('Recién llegada', 'Newcomer'); }
  function todayKey() { if (todayKey.at !== undefined && Math.abs(App.time - todayKey.at) < 1) return todayKey.v; todayKey.at = App.time; var d = new Date(); return (todayKey.v = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); }
  var DAILY_MODS = [
    { k: 'oneHit', es: 'un solo golpe mata', en: 'one hit kills' },
    { k: 'noRoll', es: 'prohibido rodar', en: 'no rolling' },
    { k: 'fast', es: 'todo va más rápido', en: 'everything is faster' },
    { k: 'lowGrav', es: 'gravedad de luna', en: 'moon gravity' },
    { k: 'master', es: 'rival maestro', en: 'master rival' }
  ];
  function runOpts(R, extra) { var o = { run: true }; for (var k in (R.mods || {})) o[k] = R.mods[k]; for (k in (extra || {})) o[k] = extra[k]; return o; }
  function startRun(type) {
    S.records = S.records || {};
    var R = App.run = { type: type, i: 0, total: 0, wins: 0, mods: {}, prevBest: (S.records && S.records[type]) || 0 };
    if (type === 'arcade' || type === 'master' || type === 'time') {
      R.list = []; for (var i = 0; i < MAIN; i++) R.list.push(i);
      if (type === 'master') R.mods.master = true;
      R.banner = function () { return ({ arcade: T('ARCADE', 'ARCADE'), master: T('MAESTRO', 'MASTER'), time: T('CONTRARRELOJ', 'TIME ATTACK') })[type] + '  ·  ' + T('DUELO ', 'DUEL ') + (R.i + 1) + ' / ' + R.list.length + (type === 'time' ? '  ·  ' + (R.total + (App.M && (App.M.phase === 'fight' || (App.M.phase === 'ko' && !App.M.runNoted)) ? App.M.fightT : 0)).toFixed(1) + 's' : ''); };
      return startMatch('story', false, R.list[0], runOpts(R));
    }
    if (type === 'tower') {
      R.banner = function () { var fl = R.wins + 1; return T('TORRE  ·  PISO ', 'TOWER  ·  FLOOR ') + fl + ' / 50' + (fl % 10 === 0 ? '  ·  ' + T('GUARDIÁN', 'GUARDIAN') : ''); };
      return nextRandom(R, 0);
    }
    if (type === 'survival' || type === 'onehit') {
      if (type === 'onehit') R.mods.oneHit = true;
      R.banner = function () { return (type === 'survival' ? T('SUPERVIVENCIA  ·  OLEADA ', 'SURVIVAL  ·  WAVE ') : T('UN GOLPE  ·  RACHA ', 'ONE HIT  ·  STREAK ')) + (R.wins + (type === 'survival' ? 1 : 0)); };
      return nextRandom(R, 0);
    }
    if (type === 'daily') {
      var key = todayKey(), rr = D.rng(key), ch = Math.floor(rr() * MAIN), mod = DAILY_MODS[Math.floor(rr() * DAILY_MODS.length)];
      R.mods[mod.k] = true; R.mod = mod; R.key = key;
      R.banner = function () { return T('DESAFÍO DEL DÍA  ·  ', 'DAILY CHALLENGE  ·  ') + L(mod).toUpperCase(); };
      return startMatch('story', false, ch, runOpts(R, { stage: STAGES[Math.floor(rr() * STAGES.length)] }));
    }
    if (type === 'ghost') {
      R.banner = function () { return T('ESPEJO  ·  TU FANTASMA', 'MIRROR  ·  YOUR GHOST'); };
      return startMatch('story', false, chOf('sombra'), runOpts(R, { ghost: true, stage: 'roof' }));
    }
    if (type === 'coop') {
      R.list = []; for (var j = 0; j < MAIN; j++) R.list.push(j);
      R.mods.coop = true;
      R.banner = function () { return T('HISTORIA A DOS  ·  DUELO ', 'TWO-PLAYER STORY  ·  DUEL ') + (R.i + 1) + ' / ' + R.list.length; };
      return startMatch('story', false, 0, runOpts(R));
    }
    if (type === 'training') {
      R.banner = function () { return T('ENTRENAMIENTO', 'TRAINING'); };
      return startMatch('story', false, 0, runOpts(R, { training: true, stage: 'moon' }));
    }
  }
  function nextRandom(R, heal) {
    // los rivales crecen con el piso/oleada: al principio solo los de los primeros capítulos (nada de jefes finales en el piso 2)
    var tw = R.type === 'tower', fl = R.wins + 1, guard = tw && fl % 10 === 0, top = Math.min(MAIN - 1, tw ? Math.floor(fl / 10) + 1 : Math.floor(R.wins / 2) + 1);
    var pool = []; for (var i = 0; i <= top; i++) pool.push(i); if (S.secret && top >= MAIN - 1) pool.push(CHAPTERS.length - 1);
    var ch = pool[Math.floor(Math.random() * pool.length)];
    if (guard) ch = Math.min(MAIN - 1, fl / 10 - 1 + (fl === 50 ? 1 : 0));
    var o = runOpts(R, { stage: STAGES[Math.floor(Math.random() * STAGES.length)], waveMul: R.type === 'survival' ? 0.85 + R.wins * 0.2 : tw ? 0.8 + R.wins * 0.05 + (guard ? 0.35 : 0) : 1 });
    if (R.hp) o.startHp = R.hp;
    startMatch('story', false, ch, o);
  }
  // se llama cuando termina un duelo dentro de un modo
  function runResult(M, won) {
    var R = App.run; if (!R || R.over) return;
    R.lastWon = won; R.total += M.fightT;
    var rec = S.records;
    if (R.type === 'arcade' || R.type === 'master' || R.type === 'time' || R.type === 'coop') {
      if (won) { R.wins++; R.hp = R.type === 'time' ? 0 : Math.min(M.f[0].C.hp, M.f[0].hp + M.f[0].C.hp * 0.4); }
      R.over = !won || R.i >= R.list.length - 1;
      if (R.type !== 'time') { rec[R.type] = Math.max(rec[R.type] || 0, R.wins); if (R.over && R.wins > R.prevBest) R.newRecord = true; }
      if ((R.type === 'arcade' || R.type === 'master') && won && R.over && !S.endingSeen) R.ending = true;
      if (R.type === 'time' && won && R.over) { R.done = true; if (!rec.time || R.total < rec.time) { rec.time = Math.round(R.total * 10) / 10; R.newRecord = true; } }
    } else if (R.type === 'survival' || R.type === 'onehit' || R.type === 'tower') {
      if (won) { R.wins++; R.hp = R.type === 'survival' ? Math.min(M.f[0].C.hp, M.f[0].hp + M.f[0].C.hp * 0.45) : R.type === 'tower' ? (R.wins % 10 === 0 ? M.f[0].C.hp : Math.min(M.f[0].C.hp, M.f[0].hp + M.f[0].C.hp * 0.35)) : 0; }
      R.over = !won || (R.type === 'tower' && R.wins >= 50); if (R.type === 'tower' && R.wins >= 50) R.done = true;
      if ((rec[R.type] || 0) < R.wins) rec[R.type] = R.wins;
      if (R.over && R.wins > R.prevBest) R.newRecord = true;
    } else if (R.type === 'daily') {
      R.over = true; S.daily = S.daily || {};
      if (won) { var cur = S.daily[R.key]; if (!cur || M.fightT < cur) { S.daily[R.key] = Math.round(M.fightT * 10) / 10; R.newRecord = true; } }
    } else if (R.type === 'tourney') {
      var mt = R.matches[R.round];
      mt.winner = (won !== !!mt.swap) ? mt.a : mt.b; R.lastIdx = R.round;
      R.round++;
      if (R.round === 2) R.matches.push({ a: R.matches[0].winner, b: R.matches[1].winner });
      // si en el siguiente combate no queda ninguna persona, se resuelve al instante
      while (R.round < 3) {
        var nm = R.matches[R.round];
        if (!nm || !(R.cpu[nm.a] && R.cpu[nm.b])) break;
        nm.winner = Math.random() < 0.5 ? nm.a : nm.b; nm.auto = true; R.round++;
        if (R.round === 2) R.matches.push({ a: R.matches[0].winner, b: R.matches[1].winner });
      }
      R.over = R.round >= 3;
      if (R.over) { R.champion = R.matches[2].winner; if (R.cpu && !R.cpu[R.champion]) achieve('tourney'); }
    } else R.over = true;
    saveSettings();
  }
  function adBreak(fn) { if (D.Portal.name === 'none') return fn(); if (App.adBusy) return; App.adBusy = true; var done = false, fin = function () { if (done) return; done = true; App.adBusy = false; fn(); }; var guard = function () { if (done) return; if (D.Audio.adOn && D.Audio.adOn() && Date.now() - t0 < 120000) setTimeout(guard, 5000); else fin(); }, t0 = Date.now(); setTimeout(guard, 30000); D.Portal.commercialBreak().then(fin, fin); }
  function runContinue() {
    var R = App.run;
    if (!R || R.over || R.busy) return;
    R.busy = true;
    adBreak(function () {
      R.busy = false;
      if (R.type === 'arcade' || R.type === 'master' || R.type === 'time' || R.type === 'coop') { R.i++; startMatch('story', false, R.list[R.i], runOpts(R, { startHp: R.type === 'time' ? 0 : R.hp })); }
      else if (R.type === 'survival' || R.type === 'onehit' || R.type === 'tower') nextRandom(R);
      else if (R.type === 'tourney') go('bracket');
    });
  }
  // torneo local de 4 (por turnos, en el mismo teclado)
  var ROSTER = ['nima', 'gorran', 'sefa', 'ilsa', 'ilun', 'kesh', 'sombra'];
  function startTourney() {
    var R = App.run = { type: 'tourney', cpu: [false, true, true, true], names: [], round: 0, matches: [{ a: 0, b: 1 }, { a: 2, b: 3 }], mods: {},
      banner: function () { var m = R.matches[Math.min(R.round, R.matches.length - 1)]; return T('TORNEO  ·  ', 'TOURNEY  ·  ') + R.names[m.a] + '  VS  ' + R.names[m.b]; } };
    tourneyNames(); R.figs = {}; tourneyCpuFigs();
    go('bracket');
  }
  // cada máquina recibe un luchador al empezar (distinto de los demás) y lo conserva todo el torneo
  function tourneyCpuFigs() { var R = App.run, TR = vsRoster(); [0, 1, 2, 3].forEach(function (i) { if (R.cpu[i] && !R.figs[i]) { var used = Object.keys(R.figs).map(function (k) { return R.figs[k]; }), free = TR.filter(function (id) { return used.indexOf(id) < 0; }); R.figs[i] = (free.length ? free : TR)[Math.floor(Math.random() * (free.length || TR.length))]; } }); }
  function tourneyNames() { var R = App.run; R.names = [0, 1, 2, 3].map(function (i) { return R.cpu[i] ? 'CPU ' + (i + 1) : T('Jugador ', 'Player ') + (i + 1); }); }
  function startTourneyMatch() {
    var R = App.run, m = R.matches[R.round], TR = vsRoster(); R.figs = R.figs || {};
    // antes de cada combate, cada persona elige su luchador (empieza en el que usó la última vez)
    if (!R.pickDone) { var q = [m.a, m.b].filter(function (i) { return !R.cpu[i]; }); if (q.length) { R.pick = { queue: q, sel: Math.max(0, TR.indexOf(R.figs[q[0]])), t: 0 }; return; } }
    R.pickDone = false; tourneyCpuFigs();
    // una máquina no lleva el mismo luchador que su rival persona
    [[m.a, m.b], [m.b, m.a]].forEach(function (pr) { if (R.cpu[pr[0]] && !R.cpu[pr[1]] && R.figs[pr[0]] === R.figs[pr[1]]) { var fr = TR.filter(function (id) { return id !== R.figs[pr[1]]; }); if (fr.length) R.figs[pr[0]] = fr[Math.floor(Math.random() * fr.length)]; } });
    m.pa = R.figs[m.a]; m.pb = R.figs[m.b];
    m.swap = R.cpu[m.a] && !R.cpu[m.b];
    var ha = m.swap ? m.b : m.a, hb = m.swap ? m.a : m.b, fa = m.swap ? m.pb : m.pa, fb = m.swap ? m.pa : m.pb;
    startMatch('versus', false, 0, { run: true, p1: fa, p2: fb, cpu1: R.cpu[ha], cpu2: R.cpu[hb], cinema: R.cpu[ha] && R.cpu[hb], stage: STAGES[Math.floor(Math.random() * STAGES.length)] });
  }

  // ---------- menús ----------
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
  function onOff(v) { return v ? T('Sí', 'On') : T('No', 'Off'); }
  // copia de seguridad que dejó un error grave: se ofrece «Recuperar partida» si la partida actual está vacía
  var BAK = { v: undefined };
  function bakSave() { if (BAK.v === undefined) { BAK.v = null; try { var raw = localStorage.getItem('usc.settings.bak'); if (raw && raw.length > 2 && !((S.progress || 0) > 0) && !((S.stats && S.stats.fights) || 0)) { var o = JSON.parse(raw); if (o && typeof o === 'object' && ((+o.progress || 0) > 0 || (o.stats && o.stats.fights > 0))) BAK.v = o; } } catch (e) {} } return BAK.v; }
  function menuItems() {
    if (App.screen === 'online') {
      var ro = vsRoster(), mine = ro[ON.me % ro.length];
      var who = { label: T('Tu luchador: ', 'Your fighter: ') + cap(D.CHARS[mine].name), desc: '', act: function () { ON.me = (ON.me + 1) % ro.length; } };
      if (!D.Net.supported) return [{ label: T('Este navegador no permite duelos en línea', 'This browser does not support online duels'), desc: '', act: function () {} }, { label: T('Volver', 'Back'), desc: '', act: function () { go('modes'); } }];
      if (ON.step === 'manual') return [who,
        { label: T('Crear sala', 'Create room'), desc: T('te da un código de invitación para tu amigo', 'gives you an invite code for your friend'), act: function () { ON.step = 'hosting'; ON.code = ''; ON.msg = T('preparando…', 'preparing…'); D.Net.on(onlineMsg); D.Net.host().then(function (c) { ON.code = c; ON.msg = T('copia el código y mándaselo', 'copy the code and send it'); }).catch(function () { ON.msg = T('no se pudo crear la sala', 'could not create the room'); }); } },
        { label: T('Unirme con un código', 'Join with a code'), desc: T('pega la invitación de tu amigo', "paste your friend's invite"), act: function () { askCode(function (v) { ON.step = 'joining'; ON.code = ''; ON.msg = T('preparando…', 'preparing…'); D.Net.on(onlineMsg); D.Net.join(v).then(function (c) { ON.code = c; ON.msg = T('copia tu respuesta y mándasela', 'copy your answer and send it back'); }).catch(function () { ON.step = 'menu'; toast(T('CÓDIGO NO VÁLIDO', 'INVALID CODE')); }); }); } },
        { label: T('Volver', 'Back'), desc: '', act: function () { ON.step = 'menu'; } }];
      var its2 = [who];
      if (ON.code) its2.push({ label: (ON.step === 'hosting' ? T('Copiar invitación', 'Copy invite') : T('Copiar respuesta', 'Copy answer')), desc: ON.code.slice(0, 26) + '…', act: function () { copyText(ON.code); } });
      if (ON.step === 'hosting' && ON.code) its2.push({ label: T('Pegar la respuesta de tu amigo', "Paste your friend's answer"), desc: '', act: function () { askCode(function (v) { D.Net.accept(v).then(function () { ON.msg = T('conectando…', 'connecting…'); }).catch(function () { toast(T('CÓDIGO NO VÁLIDO', 'INVALID CODE')); }); }); } });
      its2.push({ label: T('Cancelar', 'Cancel'), desc: '', act: function () { D.Net.close(); ON.step = 'menu'; } });
      return its2;
    }
    if (App.screen === 'editor') {
      var rs = vsRoster().filter(function (id) { return id !== 'nima'; }); if (!rs.length) rs = ['gorran'];
      var cyc = function (k, n) { return function () { ED.c[k] = (ED.c[k] + 1) % n; }; };
      var lv = function (v) { return [T('bajo', 'low'), T('medio', 'medium'), T('alto', 'high'), T('extremo', 'extreme')][v]; };
      return [
        { label: T('Rival: ', 'Rival: ') + cap(D.CHARS[ED.override || rs[ED.c.ch % rs.length]].name), desc: T('arma y estilo de base (vence rivales para tener más)', 'base weapon and style (beat rivals to get more)'), act: function () { if (ED.override) ED.override = null; else ED.c.ch = (ED.c.ch + 1) % rs.length; } },
        { label: T('Escenario: ', 'Stage: ') + STAGE_NAMES()[STAGES[ED.c.st % STAGES.length]], desc: '', act: cyc('st', STAGES.length) },
        { label: T('Ritmo: ', 'Tempo: ') + [T('lento', 'slow'), T('normal', 'normal'), T('rápido', 'fast'), T('relámpago', 'lightning')][ED.c.sp], desc: T('qué tan rápido arranca sus golpes', 'how fast it starts its strikes'), act: cyc('sp', 4) },
        { label: T('Agresividad: ', 'Aggression: ') + lv(ED.c.ag), desc: '', act: cyc('ag', 4) },
        { label: T('Defensa: ', 'Defense: ') + lv(ED.c.df), desc: T('bloqueos, parrys y reflejos', 'blocks, parries and reflexes'), act: cyc('df', 4) },
        { label: T('Vida: ', 'Health: ') + lv(ED.c.hp), desc: '', act: cyc('hp', 4) },
        { label: T('Copiar mi estilo: ', 'Copy my style: ') + onOff(ED.c.my), desc: T('pelea como tú (tu fantasma)', 'fights like you (your ghost)'), act: function () { ED.c.my = 1 - ED.c.my; ED.mirror = null; } },
        { label: T('Código: ', 'Code: ') + edCode(), desc: isTouchDevice() ? T('toca para copiarlo y compartirlo', 'tap to copy and share it') : T('ENTER para copiarlo y compartirlo', 'ENTER to copy and share it'), act: function () { copyText(edCode()); } },
        { label: T('Escribir un código', 'Enter a code'), desc: T('pelea contra el rival de un amigo', "fight a friend's rival"), act: function () { if (I.usedTouch) textBox({ title: T('Código del rival', 'Rival code'), max: 200, paste: true, cb: function (v) { if (v && v.trim()) edLoad(v.trim()); } }); else { ED.typing = true; ED.buf = ''; } } },
        { label: T('¡Pelear!', 'Fight!'), desc: '', act: function () { var c = edCfg(); App.run = null; startMatch('story', false, chOf(c.rival), { custom: c, stage: c.stage, p2: c.rival }); } },
        { label: T('Volver', 'Back'), desc: '', act: function () { go('modes'); } }
      ];
    }
    if (App.screen === 'title') return titleItems();
    if (App.overlay === 'pause' && App.M && App.M.opts.online) return [
      { label: T('Seguir', 'Resume'), act: resume },
      { label: T('Salir del duelo', 'Leave the duel'), act: function () { leaveOnline(); go('title'); } }
    ];
    if (App.overlay === 'pause') return [
      { label: T('Seguir', 'Resume'), act: resume },
      (App.run && App.run.type !== 'training' && App.run.type !== 'tourney') ? null : { label: T('Reiniciar duelo', 'Restart duel'), act: function () { if (App.M.mode === 'story' && !App.run && !App.M.opts.custom && App.M.phase === 'fight') { S.streak = 0; saveSettings(); } D.forceTutorial = App.M.tutorialMatch; startMatch(App.M.mode, true); } },
      { label: T('Modo foto', 'Photo mode'), act: function () { var c = App.M.cam; c.rot = 0; App.M.camKick = 0; App.M.flash = 0; PHOTO.save = { x: c.x, zoom: c.zoom, fy: c.fy }; PHOTO.hud = false; App.overlay = 'photo'; } },
      D.Portal.name === 'poki' ? null : { label: T('Sangre: ', 'Blood: ') + onOff(goreOn()), act: function () { setGore(!goreOn()); } },
      { label: T('Sonido: ', 'Sound: ') + onOff(D.Audio.on), act: function () { D.Audio.toggle(); } },
      canReport() ? { label: T('Reportar un error', 'Report a bug'), act: function () { openReport(); } } : null,
      { label: T('Menú principal', 'Main menu'), act: function () { if (App.M.mode === 'story' && !App.run && !App.M.opts.custom && App.M.phase === 'fight') { S.streak = 0; saveSettings(); } App.run = null; go('title'); } }
    ].filter(Boolean);
    if (App.overlay === 'result' && App.run) {
      var R0 = App.run, its = [];
      if (R0.ending) its.push({ label: T('Final secreto', 'Secret ending'), act: function () { S.endingSeen = true; achieve('ending'); saveSettings(); App.run = null; ENDING.t = 0; go('ending'); } });
      if (!R0.over) its.push({ label: R0.type === 'tourney' ? T('Siguiente combate', 'Next match') : R0.type === 'tower' ? T('Subir al piso ', 'Climb to floor ') + (R0.wins + 1) : R0.type === 'survival' ? T('Siguiente oleada', 'Next wave') : T('Siguiente duelo', 'Next duel'), act: runContinue });
      else if (R0.type !== 'tourney') its.push({ label: T('Otra vez', 'Again'), act: function () { var t = App.run.type; startRun(t); } });
      else its.push({ label: T('Nuevo torneo', 'New tourney'), act: startTourney });
      its.push({ label: T('Modos', 'Modes'), act: function () { App.run = null; go('modes'); } });
      its.push({ label: T('Menú principal', 'Main menu'), act: function () { App.run = null; go('title'); } });
      return its;
    }
    if (App.overlay === 'result' && App.M && App.M.opts.online) {
      var oi = [];
      if (D.Net.role === 'host') oi.push({ label: T('Revancha', 'Rematch'), act: function () { onlineStart(); } });
      else oi.push({ label: T('Esperando revancha del anfitrión…', 'Waiting for the host to accept…'), act: function () {} });
      oi.push({ label: T('Salir', 'Leave'), act: function () { leaveOnline(); go('title'); } });
      return oi;
    }
    if (App.overlay === 'result') {
      var M0 = App.M, items = [];
      var won = M0.winner === M0.f[0];
      // tras el tutorial, lo primero es empezar la historia (no una revancha)
      if (M0.tutorialMatch && won) return [
        { label: T('Comenzar la historia  ›', 'Begin the story  ›'), act: function () { App.run = null; var go2 = function () { startLevel(0, levelsDone(0) < LV_N ? levelsDone(0) : 0); }; if (!taleSeen(0, 'intro')) playTale(0, 'intro', go2); else go2(); } },
        { label: T('Repetir el tutorial', 'Replay the tutorial'), act: function () { D.forceTutorial = true; startMatch('story', false, 0); } },
        { label: T('Menú principal', 'Main menu'), act: function () { App.run = null; go('title'); } }
      ];
      if (M0.mode === 'story' && won && !M0.tutorialMatch && M0.ch === MAIN - 1 && !M0.opts.run && !M0.opts.custom && !M0.opts.road) items.push({ label: T('Créditos', 'Credits'), act: function () { CRED.t = 0; CRED.stop = 0; var toEnd = function () { S.endingSeen = true; if (!S.storyLost) achieve('ending'); saveSettings(); ENDING.t = 0; ENDING.next = 'credits'; go('ending'); }; if (!taleSeen(MAIN - 1, 'outro')) playTale(MAIN - 1, 'outro', toEnd); else toEnd(); } });   // al terminar la historia: epílogo, uno de los 3 finales y créditos
      if (M0.mode === 'story' && won && M0.opts.lv !== undefined && M0.opts.lv < LV_N - 1 && hasRoad(M0.ch)) {
        var nxl = M0.opts.lv + 1;
        items.push({ label: nxl === LV_N - 1 ? T('Enfrentar al jefe', 'Face the boss') : T('Siguiente duelo', 'Next duel'), act: function () { var c0 = App.M.ch; adBreak(function () { startLevel(c0, nxl); }); } });
      }
      if (M0.mode === 'story' && won && !M0.tutorialMatch && M0.ch < MAIN - 1 && !M0.opts.custom && !M0.opts.road)
        items.push({ label: T('Siguiente capítulo', 'Next chapter'), act: function () { var c0 = App.M.ch, n = c0 + 1; if (hasRoad(n)) { LV.ch = n; LV.idx = Math.min(levelsDone(n), LV_N - 1); var toMap = function () { if (!taleSeen(n, 'intro')) playTale(n, 'intro', function () { go('levels'); }); else go('levels'); }; if (!taleSeen(c0, 'outro')) playTale(c0, 'outro', toMap); else toMap(); } else adBreak(function () { startMatch('story', false, n); }); } });
      // primeras victorias de historia: menos opciones (seguir o menú); la revancha de un duelo ganado y el clip llegan después
      var fewOpts = won && M0.mode === 'story' && !App.run && ((S.stats && S.stats.wins) || 0) < 5;
      if (!fewOpts) items.push({ label: T('Revancha', 'Rematch'), act: function () { var md = App.M.mode, mo = App.M.opts, mc = App.M.ch; adBreak(function () { startMatch(md, true, mc, mo); }); } });
      if (M0.mode === 'story' && hasRoad(M0.ch) && !M0.opts.run && !M0.tutorialMatch) items.push({ label: T('Mapa del capítulo', 'Chapter map'), act: function () { var Mm0 = App.M; LV.ch = Mm0.ch; var nxL = Mm0.opts.lv !== undefined ? Mm0.opts.lv + (Mm0.winner === Mm0.f[0] ? 1 : 0) : levelsDone(LV.ch); LV.idx = Math.max(0, Math.min(nxL, levelsDone(LV.ch), LV_N - 1)); go('levels'); } });
      else if (M0.mode === 'story') items.push({ label: T('Capítulos', 'Chapters'), act: function () { go('chapters'); } });
      if (M0.mode === 'versus' && !M0.opts.run && !M0.opts.online && !M0.opts.cinema) items.push({ label: T('Cambiar luchadores', 'Change fighters'), act: function () { go('vs'); } });
      if (App.run && App.run.type === 'daily' && D.Portal.name !== 'poki') items.push({ label: T('Clasificación del día', 'Daily ranking'), act: function () { App.run = null; openDailyBoard(); } });
      if (!fewOpts && CLIP_OK && D.Portal.name === 'none' && M0.clipSnaps && M0.clipSnaps.length > 30) items.push({ label: T('Guardar clip (10 s)', 'Save clip (10 s)'), act: function () { startClip(App.M); } });
      items.push({ label: T('Menú principal', 'Main menu'), act: function () { go('title'); } });
      return items;
    }
    return [];
  }

  // Pincelada de tinta seca (hecha con cerdas sueltas, siempre igual para la misma semilla)
  // las pinceladas completas se dibujan una vez y se reutilizan (la interfaz pinta decenas por cuadro)
  var BRC = new Map();
  function brush(g, x, y, w, h, prog, seed, color, alpha) {
    if (prog <= 0 || w <= 0) return;
    if (prog >= 1 && w < 1400 && h < 140 && g.getTransform && typeof document !== 'undefined') {
      var tf = g.getTransform();
      if (tf && Math.abs(tf.b) < 1e-6 && Math.abs(tf.c) < 1e-6 && tf.a > 0) {
        var sk = Math.round(tf.a * 4) / 4, wr = Math.round(w), key = wr + '|' + Math.round(h) + '|' + seed + '|' + color + '|' + (alpha === undefined ? 1 : alpha) + '|' + sk, c = BRC.get(key);
        if (!c) {
          var pad = 8; c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((wr + 2 * pad + 12) * sk)); c.height = Math.max(1, Math.ceil((h + 2 * pad) * sk));
          var cg = c.getContext('2d'); if (!cg || !cg.scale) c = null;
          else { cg.scale(sk, sk); brushDraw(cg, pad, pad + h / 2, wr, h, 1, seed, color, alpha); c.pad = pad; c.sk = sk; if (BRC.size > 400) BRC.clear(); BRC.set(key, c); }
        }
        if (c) { g.drawImage(c, x - c.pad, y - h / 2 - c.pad, c.width / c.sk, c.height / c.sk); return; }
      }
    }
    brushDraw(g, x, y, w, h, prog, seed, color, alpha);
  }
  function brushDraw(g, x, y, w, h, prog, seed, color, alpha) {
    var r = D.rng(seed), n = Math.max(8, Math.round(h / 2.2));
    var a0 = g.globalAlpha; g.save(); g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var yy = y - h / 2 + (i + 0.5) * h / n + (r() - 0.5) * 1.6;
      var edge = Math.abs(i / (n - 1) - 0.5) * 2;                 // bordes más rotos
      var st = x + r() * 10 * (0.4 + edge), len = w * prog * (0.78 + r() * 0.22 - edge * 0.12);
      var al = (0.55 + r() * 0.45) * (1 - edge * 0.35) * (alpha === undefined ? 1 : alpha);
      g.strokeStyle = color; g.globalAlpha = a0 * al; g.lineWidth = h / n * 1.9;
      var gapAt = r() < 0.25 ? 0.3 + r() * 0.5 : -1;
      g.beginPath(); g.moveTo(st, yy);
      if (gapAt > 0) {
        g.lineTo(st + len * gapAt, yy + (r() - 0.5) * 1.5);
        g.moveTo(st + len * (gapAt + 0.04 + r() * 0.06), yy + (r() - 0.5) * 1.5);
      }
      g.quadraticCurveTo(st + len * 0.5, yy + (r() - 0.5) * 3, st + len, yy + (r() - 0.5) * 2);
      g.stroke();
    }
    g.restore();
  }
  D.brush = brush;

  // =====================================================================
  // Estilo premium: laca carmesí, hilo de oro, marfil y sello
  // =====================================================================
  // paleta: tinta, marfil y un solo acento carmesí
  var GOLD = 'rgba(239,228,204,0.7)', GOLD_HI = '#f6ecd8', HPGRAD = null;
  // color de acento del menú (se desbloquean más en el Perfil)
  var UI_THEMES = [{ c: '#c42d38', es: 'Laca', en: 'Lacquer' }, { c: '#3fa585', es: 'Jade', en: 'Jade', need: function () { return honor() >= 60; }, hes: '60 de honor', hen: '60 honor' }, { c: '#6f86d6', es: 'Añil', en: 'Indigo', need: function () { return (S.stats.wins || 0) >= 30; }, hes: '30 victorias', hen: '30 wins' }];
  var ACC = '#c42d38';
  function applyTheme() { var t = UI_THEMES[S.uiTheme | 0] || UI_THEMES[0]; ACC = (!t.need || t.need()) ? t.c : UI_THEMES[0].c; if (S.cb) ACC = '#e8913a'; if (D.CRIMSON0 === undefined) D.CRIMSON0 = D.CRIMSON; D.CRIMSON = S.cb ? '#d9822b' : D.CRIMSON0; if (typeof BRUSHC !== 'undefined' && BRUSHC.clear) BRUSHC.clear(); }
  var SEAL_REQ = [0, 15, 40, 80, 150];
  // forma de barra del HUD: recta por fuera, sesgada hacia el centro (coordenadas locales 0..w)
  // barra de vida como trazo de pincel: bordes que ondulan y punta deshilachada
  function brushBar(g, w, cy, h, sd) { var n = Math.max(4, Math.round(w / 22)), i, y0 = cy - h / 2, y1 = cy + h / 2; g.beginPath(); g.moveTo(-2, cy - h * 0.3);
    for (i = 0; i <= n; i++) g.lineTo(w * i / n, y0 + Math.sin(i * 1.7 + sd) * 0.7);
    if (w > 6) { g.lineTo(w + 2.5, cy - h * 0.22); g.lineTo(w - 1, cy - h * 0.02); g.lineTo(w + 3.5, cy + h * 0.18); g.lineTo(w - 0.5, cy + h * 0.38); }
    for (i = n; i >= 0; i--) g.lineTo(w * i / n, y1 + Math.sin(i * 2.3 + sd) * 0.7);
    g.lineTo(-4, cy + h * 0.25); g.closePath(); }
  function hudBar(g, w, cy, h, out) { var sl = h * 0.7, y = cy - h / 2, x0 = -out; g.beginPath(); g.moveTo(x0, y); g.lineTo(w, y); g.lineTo(w - sl, y + h); g.lineTo(x0, y + h); g.closePath(); }
  function chamfer(g, x, y, w, h, c) { g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x + c, y + h); g.lineTo(x, y + h - c); g.lineTo(x, y + c); g.closePath(); }
  function diamond(g, x, y, s, col) { if (!diamond.on) return; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = col; g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }
  // hilo de oro que se desvanece a los lados (o a un lado)
  var GRC = {};
  function goldRule(g, x, y, w, fade, a) {
    if (w <= 0) return;
    var al0 = a === undefined ? 0.75 : a, gk = (fade || 'both') + Math.round(al0 * 100);
    if (typeof document !== 'undefined') { var sc = GRC[gk]; if (!sc) { sc = document.createElement('canvas'); sc.width = 256; sc.height = 1; var sg = sc.getContext('2d'); if (sg && sg.createLinearGradient) { var g0 = sg.createLinearGradient(0, 0, 256, 0), c0 = 'rgba(239,228,204,' + al0 + ')', c1 = 'rgba(239,228,204,0)'; if (fade === 'right') { g0.addColorStop(0, c0); g0.addColorStop(1, c1); } else if (fade === 'left') { g0.addColorStop(0, c1); g0.addColorStop(1, c0); } else { g0.addColorStop(0, c1); g0.addColorStop(0.5, c0); g0.addColorStop(1, c1); } sg.fillStyle = g0; sg.fillRect(0, 0, 256, 1); GRC[gk] = sc; } else sc = null; } if (sc) { g.drawImage(sc, x, y, w, 1); return; } }
    var gr = g.createLinearGradient(x, 0, x + w, 0), al = a === undefined ? 0.75 : a;
    if (fade === 'right') { gr.addColorStop(0, 'rgba(239,228,204,' + al + ')'); gr.addColorStop(1, 'rgba(239,228,204,0)'); }
    else if (fade === 'left') { gr.addColorStop(0, 'rgba(239,228,204,0)'); gr.addColorStop(1, 'rgba(239,228,204,' + al + ')'); }
    else { gr.addColorStop(0, 'rgba(239,228,204,0)'); gr.addColorStop(0.5, 'rgba(239,228,204,' + al + ')'); gr.addColorStop(1, 'rgba(239,228,204,0)'); }
    g.fillStyle = gr; g.fillRect(x, y, w, 1);
  }
  // brillo que cruza una placa cada pocos segundos
  function shine(g, x, y, w, h, period, phase) {
    if (S.gfx === 0) return;
    var t = (((App.time + (phase || 0)) % period) + period) % period / 0.7; if (t > 1) return;
    var sx = x - 40 + (w + 80) * t, gr = g.createLinearGradient(sx - 30, 0, sx + 30, 0);
    gr.addColorStop(0, 'rgba(255,240,215,0)'); gr.addColorStop(0.5, 'rgba(255,240,215,0.22)'); gr.addColorStop(1, 'rgba(255,240,215,0)');
    g.save(); rrect(g, x, y, w, h, Math.min(6, h / 2)); g.clip(); g.fillStyle = gr; g.fillRect(sx - 30, y, 60, h); g.restore();
  }
  // placa (botón): kind = 'primary' | 'hot' | 'ghost' | 'hover' | 'off'; cy = centro vertical
  function plate(g, x, cy, w, h, kind, k, noDia) {
    var y = cy - h / 2, a = k === undefined ? 1 : k; if (a <= 0 || w <= 0) return;
    var pri = kind === 'primary' || kind === 'hot', c = Math.min(6, h / 2);
    g.save(); g.globalAlpha *= a;
    if (noDia) {
      // opciones en fila (segmentos): solo texto; la elegida lleva una rayita roja debajo
      if (pri) { g.fillStyle = ACC; g.fillRect(x + w * 0.22, y + h - 3, w * 0.56, 2); }
      else if (kind === 'hover') { g.fillStyle = 'rgba(239,228,204,0.35)'; g.fillRect(x + w * 0.35, y + h - 3, w * 0.3, 1); }
      g.restore(); return;
    }
    // sin cajas: el principal es una pincelada carmesí; los demás, texto con una línea de tinta
    if (pri) { var bs = brushSprite(w, h, kind === 'hot' ? 1 : 0); if (bs) g.drawImage(bs, x - bs.px, y - bs.py, bs.cw, bs.ch); else { g.fillStyle = ACC; g.fillRect(x, y, w, h); } }
    else if (kind === 'hover') { var wg = g.createLinearGradient(x, 0, x + w, 0); wg.addColorStop(0, 'rgba(255,250,240,0)'); wg.addColorStop(0.5, 'rgba(255,250,240,0.07)'); wg.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = wg; g.fillRect(x, y, w, h); g.fillStyle = ACC; g.fillRect(x + w / 2 - 14, y + h - 2, 28, 1.5); }
    else if (kind !== 'off') { g.fillStyle = 'rgba(239,228,204,0.16)'; g.fillRect(x + w * 0.3, y + h - 1, w * 0.4, 1); }
    g.restore();
  }
  // pincelada carmesí (se pinta una vez y se reutiliza)
  var BRUSHC = new Map();
  function brushSprite(w, h, hot) {
    if (typeof document === 'undefined' || w < 4 || h < 4) return null;
    w = Math.round(w); h = Math.round(h); var key = w + '|' + h + '|' + hot + '|' + ACC, c = BRUSHC.get(key); if (c) return c;
    if (BRUSHC.size > 60) BRUSHC.clear();
    var px = 10, py = 4, cw = w + px * 2, ch = h + py * 2, sc = 2; c = document.createElement('canvas'); c.width = cw * sc; c.height = ch * sc;
    var x = c.getContext('2d'); x.scale(sc, sc); x.translate(px, py);
    var r = D.rng(w * 7 + h * 13), top = [], bot = [], n = Math.max(6, Math.round(w / 18)), i;
    for (i = 0; i <= n; i++) { var t = i / n; top.push([w * t, (r() - 0.5) * 2.2 + (t < 0.05 ? 2 : 0)]); bot.push([w * (1 - t), h + (r() - 0.5) * 2.2]); }
    x.beginPath(); x.moveTo(-4 + r() * 3, h * 0.2);
    top.forEach(function (q) { x.lineTo(q[0], q[1]); });
    x.lineTo(w + 6, h * 0.25); x.lineTo(w + 2 + r() * 5, h * 0.55); x.lineTo(w + 7, h * 0.8);
    bot.forEach(function (q) { x.lineTo(q[0], q[1]); });
    x.lineTo(-2, h * 0.85); x.lineTo(-6 + r() * 3, h * 0.5); x.closePath();
    var gq = x.createLinearGradient(0, 0, w, 0); if (S.cb) { gq.addColorStop(0, hot ? 'rgba(236,150,64,0.98)' : 'rgba(214,128,48,0.92)'); gq.addColorStop(0.7, 'rgba(184,104,36,0.88)'); gq.addColorStop(1, 'rgba(150,80,26,0.75)'); } else { gq.addColorStop(0, hot ? 'rgba(206,52,62,0.98)' : 'rgba(186,40,50,0.92)'); gq.addColorStop(0.7, hot ? 'rgba(170,34,44,0.95)' : 'rgba(150,28,38,0.86)'); gq.addColorStop(1, 'rgba(120,20,30,0.75)'); }
    x.fillStyle = gq; x.fill();
    // pincel seco: vetas claras a lo largo
    x.globalCompositeOperation = 'destination-out';
    for (i = 0; i < 9; i++) { x.globalAlpha = 0.12 + r() * 0.25; var yy = r() * h, x0 = r() * w * 0.4; x.fillRect(x0 + w * 0.5 * r(), yy, w * (0.2 + r() * 0.5), 0.6 + r() * 0.8); }
    for (i = 0; i < 10; i++) { x.globalAlpha = 0.5 + r() * 0.5; x.fillRect(w + 2 - r() * 10, r() * h, 4 + r() * 8, 0.7 + r()); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    c.px = px; c.py = py; c.cw = cw; c.ch = ch; BRUSHC.set(key, c); return c;
  }
  // botón con texto espaciado (reemplaza las pinceladas)
  function btn(g, r, label, hot, primary, size) {
    plate(g, r.x, r.y + r.h / 2, r.w, r.h, primary ? (hot ? 'hot' : 'primary') : hot ? 'hover' : 'ghost');
    spaced(g, label, r.x + r.w / 2, r.y + r.h / 2 + 0.5, size || 10, primary || hot ? '#fff8ec' : 'rgba(246,236,216,0.88)', 3);
  }
  // panel de vidrio oscuro con marco de oro y esquinas
  function panel(g, x, y, w, h, opt) {
    opt = opt || {}; var a = opt.a === undefined ? 1 : opt.a; if (a <= 0) return;
    g.save(); g.globalAlpha *= a;
    // sin cajas: una aguada de tinta con bordes que se funden
    var ws = washSprite(w, h, !!opt.hot); if (ws) g.drawImage(ws, x - ws.pd, y - ws.pd, w + ws.pd * 2, h + ws.pd * 2); else { g.fillStyle = 'rgba(12,11,15,0.6)'; g.fillRect(x, y, w, h); }
    if (opt.hot) { g.fillStyle = ACC; g.fillRect(x + 6, y + h - 4, 22, 1.5); }
    g.restore();
  }
  var WASHC = new Map();
  function washSprite(w, h, hot) {
    if (typeof document === 'undefined' || w < 4 || h < 4) return null;
    w = Math.round(w); h = Math.round(h); var key = w + '|' + h + '|' + hot, c = WASHC.get(key); if (c) return c;
    if (WASHC.size > 80) WASHC.clear();
    // margen amplio y desenfoque que cabe en él (el desenfoque va en píxeles del lienzo a media resolución): sin bordes rectos
    var pd = 44, cw = w + pd * 2, ch = h + pd * 2; c = document.createElement('canvas'); c.width = Math.ceil(cw / 2); c.height = Math.ceil(ch / 2);
    var x = c.getContext('2d'); x.scale(0.5, 0.5);
    x.filter = 'blur(' + pd * 0.16 + 'px)';
    if (hot) { var hg = x.createLinearGradient(pd, 0, pd + w, 0); hg.addColorStop(0, 'rgba(8,7,10,0.9)'); hg.addColorStop(0.55, 'rgba(8,7,10,0.7)'); hg.addColorStop(1, 'rgba(8,7,10,0)'); x.fillStyle = hg; }
    else x.fillStyle = 'rgba(10,9,13,0.72)';
    x.fillRect(pd, pd, w, h); x.filter = 'none';
    c.pd = pd; WASHC.set(key, c); return c;
  }
  function corners(g, x, y, w, h, col) {
    var L = Math.min(14, w / 4, h / 4), o = 4; g.save(); g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(x + o, y + o + L); g.lineTo(x + o, y + o); g.lineTo(x + o + L, y + o);
    g.moveTo(x + w - o - L, y + o); g.lineTo(x + w - o, y + o); g.lineTo(x + w - o, y + o + L);
    g.moveTo(x + w - o, y + h - o - L); g.lineTo(x + w - o, y + h - o); g.lineTo(x + w - o - L, y + h - o);
    g.moveTo(x + o + L, y + h - o); g.lineTo(x + o, y + h - o); g.lineTo(x + o, y + h - o - L); g.stroke(); g.restore();
  }
  // barra de selección: laca que se desvanece a la derecha, hilos de oro y rombo
  function selBar(g, x, cy, w, h, k, alpha) {
    if (k <= 0) return; var y = cy - h / 2, ww = w * k;
    g.save(); g.globalAlpha *= alpha === undefined ? 1 : alpha;
    // brillo de tinta sin bordes (nada de banda rectangular)
    g.save(); g.translate(x + ww * 0.22, cy); g.scale(Math.max(1, ww * 0.62), h * 0.62); var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(255,250,240,0.075)'); gr.addColorStop(0.55, 'rgba(255,250,240,0.03)'); gr.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = ACC; g.fillRect(x - 8, cy - 1, 16 * k, 2);
    g.restore();
  }
  // sello rojo (hanko) con una luna creciente
  // sello rojo (hanko); v = dibujo: 0 luna, 1 espada, 2 ola, 3 flor, 4 montaña
  var SEAL_KANJI = ['月', '刀', '嵐', '雪', '影'], SEAL_NAMES = [['Luna', 'Moon'], ['Espada', 'Sword'], ['Tormenta', 'Storm'], ['Nieve', 'Snow'], ['Sombra', 'Shadow']], HANKO = new Map(), HLOAD = {};
  function hankoSprite(v, s, txt, dark) {
    if (typeof document === 'undefined') return null;
    var glyph = txt || SEAL_KANJI[v], latin = /^[A-Za-zÀ-ÿ]$/.test(glyph);
    var key = glyph + '|' + Math.round(s) + '|' + (dark ? 1 : 0), c = HANKO.get(key); if (c) return c;
    var fontK = latin ? 'italic 700 ' + Math.round(s * 0.58) + 'px ' + D.SERIF : Math.round(s * 0.62) + 'px ' + D.BRUSH, fontOk = !document.fonts || !document.fonts.check || document.fonts.check(fontK, glyph); if (!fontOk && document.fonts.load && !HLOAD[fontK]) { HLOAD[fontK] = 1; try { document.fonts.load(fontK, SEAL_KANJI.join('')).then(function () { HANKO.clear(); }, function () {}); } catch (e) {} }   // se pide UNA vez por fuente (antes: cada cuadro, sin .catch)
    var pad = Math.ceil(s * 0.18), sz = Math.ceil(s + pad * 2), sc = 2; c = document.createElement('canvas'); c.width = c.height = sz * sc;
    var x = c.getContext('2d'); x.scale(sc, sc); x.translate(sz / 2, sz / 2);
    var r = D.rng(9173 + glyph.charCodeAt(0) * 31), h = s / 2, pts = [], n = 7;
    // borde de tinta irregular
    [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]].forEach(function (e) { for (var i = 0; i < n; i++) { var t = i / n; pts.push([e[0] + (e[2] - e[0]) * t + (r() - 0.5) * s * 0.035, e[1] + (e[3] - e[1]) * t + (r() - 0.5) * s * 0.035]); } });
    x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath();
    var gr = x.createLinearGradient(-h, -h, h, h); if (dark) { gr.addColorStop(0, '#2c2532'); gr.addColorStop(1, '#141118'); } else { gr.addColorStop(0, '#c4302f'); gr.addColorStop(1, '#9c1d24'); } x.fillStyle = gr; x.fill();
    // marco tallado, con cortes como un sello gastado
    x.strokeStyle = '#f6e4d2'; x.lineWidth = Math.max(1, s * 0.04); if (x.setLineDash) x.setLineDash([s * 0.9, s * 0.04, s * 0.5, s * 0.03, s * 1.3, s * 0.05]);
    var m = s * 0.12; x.strokeRect(-h + m, -h + m, s - m * 2, s - m * 2); if (x.setLineDash) x.setLineDash([]);
    // kanji tallado a pincel
    x.fillStyle = '#f8e8d6'; x.font = fontK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, 0, latin ? s * 0.05 : s * 0.03);
    // poros de la tinta
    x.globalCompositeOperation = 'destination-out';
    for (var k = 0; k < 22; k++) { x.globalAlpha = 0.25 + r() * 0.5; x.beginPath(); x.arc((r() - 0.5) * s, (r() - 0.5) * s, s * (0.006 + r() * 0.018), 0, 7); x.fill(); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    c.sz = sz; HANKO.set(key, c); return c;   // se guarda aunque falte la fuente (con la de respaldo); al llegar la fuente se rehace
  }
  // cada luchador tiene su kanji de sello (nunca una letra en un cuadrito)
  var CHAR_KJ = { nima: '影', gorran: '月', sefa: '夕', ilsa: '嵐', ilun: '雪', kesh: '霧', sombra: '炎', kage: '闇' };
  function charKanji(id) { if (CHAR_KJ[id]) return CHAR_KJ[id]; var pool = '刀斬勝月夕嵐雪霧炎闇影', h = 0; String(id || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return pool.charAt(h % pool.length); }
  function hanko(g, cx, cy, s, rot, txt, dark) { var hs = hankoSprite(0, s, txt, dark); if (!hs) return false; g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.drawImage(hs, -hs.sz / 2, -hs.sz / 2, hs.sz, hs.sz); g.restore(); return true; }
  function seal(g, cx, cy, s, rot, v) {
    if (v === undefined) v = S.sealId | 0;
    var hs = hankoSprite(v, s);
    if (hs) { g.save(); g.translate(cx, cy); g.rotate(rot === undefined ? -0.05 : rot); g.drawImage(hs, -hs.sz / 2, -hs.sz / 2, hs.sz, hs.sz); g.restore(); return; }
    g.save(); g.translate(cx, cy); g.rotate(rot === undefined ? -0.05 : rot);
    g.fillStyle = '#a81f29'; rrect(g, -s / 2, -s / 2, s, s, s * 0.14); g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(255,228,206,0.8)'; g.lineWidth = Math.max(1, s * 0.05); rrect(g, -s / 2 + s * 0.12, -s / 2 + s * 0.12, s * 0.76, s * 0.76, s * 0.08); g.stroke();
    var ink = 'rgba(255,236,218,0.95)'; g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round';
    if (v === 1) { g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(-s * 0.22, s * 0.22); g.lineTo(s * 0.22, -s * 0.22); g.moveTo(-s * 0.2, s * 0.06); g.lineTo(-s * 0.06, s * 0.2); g.stroke(); }
    else if (v === 2) { g.lineWidth = s * 0.06; g.beginPath(); g.arc(-s * 0.1, s * 0.08, s * 0.14, Math.PI, 0); g.arc(s * 0.12, s * 0.08, s * 0.1, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(-s * 0.26, s * 0.2); g.lineTo(s * 0.26, s * 0.2); g.stroke(); }
    else if (v === 3) { for (var pi = 0; pi < 5; pi++) { var pa = pi / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(Math.cos(pa) * s * 0.13, Math.sin(pa) * s * 0.13, s * 0.09, 0, 7); g.fill(); } g.fillStyle = '#a81f29'; g.beginPath(); g.arc(0, 0, s * 0.05, 0, 7); g.fill(); }
    else if (v === 4) { g.beginPath(); g.moveTo(-s * 0.26, s * 0.2); g.lineTo(-s * 0.04, -s * 0.2); g.lineTo(s * 0.08, -s * 0.02); g.lineTo(s * 0.14, -s * 0.1); g.lineTo(s * 0.26, s * 0.2); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(0, 0, s * 0.24, 0, Math.PI * 2); g.fill(); g.fillStyle = '#a81f29'; g.beginPath(); g.arc(s * 0.1, -s * 0.06, s * 0.21, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  // texto marfil con un leve degradado dorado
  // los títulos grandes con sombra se pintan una vez en un lienzo aparte y luego solo se copian (mucho más liviano)
  var GTC = new Map();
  function goldText(g, text, x, y, size, opt) {
    opt = opt || {}; size = Math.round(size);
    var blur = S.gfx > 0 && opt.shadow !== false ? (S.gfx > 1 ? opt.blur || 14 : 6) : 0;
    if (typeof document !== 'undefined' && g.getTransform && size >= 18) {
      var tf = g.getTransform();
      if (tf && Math.abs(tf.b) < 1e-6 && Math.abs(tf.c) < 1e-6 && tf.a > 0) {
        var sk = Math.round(tf.a * 4) / 4, wt = opt.weight || 'italic 700', key = text + '|' + size + '|' + wt + '|' + blur + '|' + sk, c = GTC.get(key);
        if (c && c.cg && c.cg.isContextLost && c.cg.isContextLost()) { GTC.delete(key); c = null; }
        if (!c) {
          var cv = document.createElement('canvas'), cg = cv.getContext('2d');
          if (cg && cg.scale) {
            cg.font = wt + ' ' + size + 'px ' + D.SERIF; var tw = cg.measureText(text).width, pad = Math.ceil(blur * 2 + size * 0.35), hh = Math.ceil(size * 1.5);
            cv.width = Math.max(1, Math.ceil((tw + pad * 2) * sk)); cv.height = Math.max(1, Math.ceil((hh + pad * 2) * sk));
            cg.scale(sk, sk); cg.font = wt + ' ' + size + 'px ' + D.SERIF; cg.textAlign = 'left'; cg.textBaseline = 'middle';
            if (blur) { cg.shadowColor = 'rgba(0,0,0,0.85)'; cg.shadowBlur = blur * sk; cg.shadowOffsetY = 2 * sk; }
            cg.fillStyle = '#f6ecd8'; cg.fillText(text, pad, pad + hh / 2);
            c = { cv: cv, cg: cg, tw: tw, pad: pad, hh: hh, sk: sk }; if (GTC.size > 60) GTC.clear(); GTC.set(key, c);
          }
        }
        if (c) {
          var al = opt.align || 'left', bs = opt.base || 'middle', ax = al === 'center' ? c.tw / 2 : al === 'right' ? c.tw : 0, ay = bs === 'alphabetic' ? -size * 0.33 : 0;
          g.drawImage(c.cv, x - ax - c.pad, y + ay - c.pad - c.hh / 2, c.cv.width / c.sk, c.cv.height / c.sk); return;
        }
      }
    }
    g.save(); g.font = (opt.weight || 'italic 700') + ' ' + size + 'px ' + D.SERIF; g.textAlign = opt.align || 'left'; g.textBaseline = opt.base || 'middle';
    var gr = '#f6ecd8';
    if (S.gfx > 0 && opt.shadow !== false) { g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = S.gfx > 1 ? opt.blur || 14 : 6; g.shadowOffsetY = 2; }
    g.fillStyle = gr; g.fillText(text, x, y); g.restore();
  }
  // grano de papel muy suave (se crea una sola vez)
  var GRAIN = null;
  function grain(g, a) {
    if (S.gfx < 2 || S.lowFx || typeof document === 'undefined' || isTouchDevice()) return;
    if (GRAIN === null) { GRAIN = false; try { var c = document.createElement('canvas'); c.width = c.height = 128; var cg = c.getContext('2d'), id = cg.createImageData(128, 128), r = D.rng(7); for (var i = 0; i < id.data.length; i += 4) { var v = 128 + (r() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } cg.putImageData(id, 0, 0); GRAIN = g.createPattern(c, 'repeat'); } catch (e) { GRAIN = false; } }
    if (!GRAIN) return; g.save(); g.globalAlpha = a || 0.035; g.globalCompositeOperation = 'overlay'; g.fillStyle = GRAIN; g.fillRect(0, 0, W, H); g.restore();
  }
  // texto espaciado que se achica si no cabe en maxW
  function spacedFit(g, text, x, y, size, color, track, maxW, align) {
    if (track && CJK.test(text)) track = Math.min(track, 1.2);
    var sz = finalSize(size); g.save(); g.font = '600 ' + sz + 'px ' + D.SANS; var tw = g.measureText(text).width + track * Math.max(0, text.length - 1); g.restore();
    if (tw > maxW && tw > 0) { var f = maxW / tw; spaced.raw = true; try { spaced(g, text, x, y, Math.max(5.5, sz * f), color, track * f, false, align); } finally { spaced.raw = false; } return; }
    spaced(g, text, x, y, size, color, track, false, align);
  }
  // franjas de cine con hilo de oro
  function cineBars(g, hb) { g.fillStyle = '#050508'; g.fillRect(0, 0, W, hb); g.fillRect(0, H - hb, W, hb); goldRule(g, 0, hb, W, 'both', 0.3); goldRule(g, 0, H - hb - 1, W, 'both', 0.3); }

  function drawMenu(g, items, x, y, gap, align) {
    App.buttons = [];
    var m = I.mouse();
    if (App.lastIdx !== App.menuIdx) { App.lastIdx = App.menuIdx; App.selT = 0; }
    App.selT = (App.selT || 0) + App.dt;
    var selK = D.easeOut(clamp(App.selT / 0.2, 0, 1)), hasDesc = false;
    var cw = 260; if (align !== 'left') { g.save(); g.font = 'italic 600 27px ' + D.SERIF; items.forEach(function (it) { cw = Math.max(cw, g.measureText(it.label).width + 70); }); g.restore(); cw = Math.min(cw, W - 80); }
    items.forEach(function (it, i) {
      var yy = y + i * gap, w = align === 'left' ? 440 : cw, bx = align === 'left' ? x - 36 : x - w / 2;
      var rect = { x: bx, y: yy - gap / 2, w: w, h: gap + (hasDesc && i === App.menuIdx ? 22 * selK : 0), i: i };
      App.buttons.push(rect);
      if (m && App.mouseMoved && m.x > rect.x && m.x < rect.x + rect.w && m.y > rect.y && m.y < rect.y + rect.h && App.menuIdx !== i) { App.menuIdx = i; D.Audio.play('click'); }
      var on = i === App.menuIdx, k = on ? D.easeOut(App.selT / 0.2) : 0;
      g.save(); g.textBaseline = 'middle';
      var size = on ? 31 + 2 * k : 27;
      g.font = (on ? 'italic 600 ' : '500 ') + size + 'px ' + D.SERIF;
      var tw = g.measureText(it.label).width;
      if (align === 'left') {
        // estilo cine: número, rayita roja y la opción elegida en cursiva
        if (on) { g.fillStyle = ACC; g.fillRect(x - 32, yy + 1, 18 * k, 2); }
        g.save(); g.font = (on ? 'italic 700 ' : '600 ') + '10px ' + D.SANS; g.fillStyle = on ? '#d9434d' : 'rgba(244,234,214,0.3)'; g.textAlign = 'left'; g.fillText(('0' + (i + 1)).slice(-2), x, yy + 3); g.restore();
        // botón principal (el tutorial del jugador nuevo): pincelada carmesí detrás, siempre visible
        if (it.primary) { g.save(); g.globalAlpha *= on ? 0.95 : 0.6; brush(g, x - 22, yy + 1, tw + 74, 40, 1, 77, D.CRIMSON, 0.85 + 0.1 * Math.sin(App.time * 3)); g.restore(); }
        g.textAlign = 'left'; g.fillStyle = on || it.primary ? '#fff8ec' : 'rgba(244,234,214,0.46)';
        if (on && S.gfx > 0) { g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 12; }
        g.fillText(it.label, x + 34 + k * 4, yy); g.shadowBlur = 0;
        if (on && it.desc) spaced(g, it.desc.toUpperCase(), x + 34 + tw + 26, yy + 3, 9, 'rgba(244,234,214,' + 0.6 * k + ')', 3.4, false, 'left');
      } else {
        // centrado (pausa y resultados): la elegida entre dos rayitas rojas
        if (on) { g.fillStyle = ACC; g.fillRect(x - tw / 2 - 40, yy + 1, 20 * k, 2); g.fillRect(x + tw / 2 + 20 + 20 * (1 - k), yy + 1, 20 * k, 2); }
        g.textAlign = 'center'; g.fillStyle = on ? '#fff8ec' : 'rgba(244,234,214,0.5)';
        if (on && S.gfx > 0) { g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 12; }
        g.fillText(it.label, x, yy); g.shadowBlur = 0;
      }
      g.restore();
    });
  }

  function menuInput(items) {
    if (App.adBusy) return;
    if (App.overlay && App.overlayT < 0.35) { I.takeTaps(); return; }
    if (App.overlay && App.overlayT < 0.5) I.takeTaps();
    if (!items.length) return;
    var n = items.length;
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) { App.menuIdx = (App.menuIdx + 1) % n; D.Audio.play('click'); }
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) { App.menuIdx = (App.menuIdx - 1 + n) % n; D.Audio.play('click'); }
    App.menuIdx = clamp(App.menuIdx, 0, n - 1);
    var go2 = I.pressed('Enter') || I.pressed('Space') || I.pressed('NumpadEnter');
    I.takeTaps().forEach(function (tp) {
      App.buttons.forEach(function (b) { if (tp.x > b.x && tp.x < b.x + b.w && tp.y > b.y && tp.y < b.y + b.h) { App.menuIdx = b.i; go2 = true; } });
    });
    if (go2) { D.Audio.play(App.screen === 'title' ? 'taiko' : 'kotoOk'); items[App.menuIdx].act(); }
  }

  function go(screen) {
    // logros ganados en el duelo que no llegaron a estamparse en los resultados: avisarlos al salir
    if (App.screen === 'title' && screen !== 'title') { App.leftTitle = true; App.cutDone = true; }   // «Hoy» solo al abrir; nunca volver a «pulsa una tecla»
    flushAch();
    App.transRate = 1.8;
    transition(function () {
      D.Portal.gameplayStop();
      dropClip(); I.takeTaps(); App.memo = App.memo || {}; App.memo[App.screen] = App.menuIdx;
      if (App.M && App.M.rainTheme0 && App.M.scene) { App.M.scene.theme = App.M.rainTheme0; App.M.rainTheme0 = null; }   // al salir del duelo, el escenario (que es el mismo del menú) vuelve a su clima
      var prevScreen = App.screen;
      if (prevScreen === 'dailyboard' && screen !== 'dailyboard' && D.Lobby) { D.Lobby.stopDaily(); if (!ON.lobbyOn) D.Lobby.close(); }
      if (prevScreen === 'online' && screen !== 'online' && D.Lobby && D.Net.status !== 'open') { D.Lobby.close(); D.Net.close(); ON.lobbyOn = false; ON.step = 'menu'; ON.qTok = (ON.qTok || 0) + 1; }
      App.screen = screen; App.overlay = null; App.menuIdx = App.memo[screen] || 0; App.M = null; App.enterT = 0;
      if (screen === 'chapters') CH.idx = prevScreen === 'levels' ? LV.ch : Math.min(S.progress || 0, MAIN - 1);
      D.Audio.wind(0.28, 1);
    }, 0, App.screen !== 'fight' && screen !== 'fight' ? 'fade' : 'ink');
  }
  function flushAch() { var Mx = App.screen === 'fight' && App.M; if (Mx && Mx.achQ && Mx.achQ.length > (Mx.achShown || 0)) { Mx.achQ.slice(Mx.achShown || 0).forEach(function (nm) { toast(T('LOGRO  ·  ', 'ACHIEVEMENT  ·  ') + String(nm).toUpperCase()); }); Mx.achShown = Mx.achQ.length; } }
  function startMatch(mode, quick, ch, opts) {
    flushAch();
    if (ch === undefined) ch = App.M ? App.M.ch : 0;
    if (opts === undefined && App.M && quick) opts = App.M.opts;
    if (!opts || !opts.run) App.run = null;
    if (mode === 'story' && opts && !opts.run && !opts.custom && !App.run) opts = Object.assign({}, opts, { assist: (S.loseRow || 0) >= 3 && S.loseAt === ch + ':' + (opts.lv || 0) });
    if (mode === 'versus' && opts && opts.p1 && !opts.cinema) { S.favs = S.favs || {}; S.favs[opts.p1] = (S.favs[opts.p1] || 0) + 1; }
    dropClip();
    var fn = function () { App.M = new Match(mode, ch, opts); App.screen = 'fight'; App.overlay = null; App.menuIdx = 0; D.Audio.wind(0.28, 1); };
    if (quick) { D.Portal.gameplayStop(); fn(); } else { transition(fn, D.forceTutorial ? 0 : 0.55); App.transPhrase = mode === 'story' && opts && !opts.road && !opts.run && !opts.custom && !opts.training && !D.forceTutorial && ch < MAIN ? BOSSPH[ch] : null; }
  }
  // antes de cada jefe, una frase fija de su capítulo (no una al azar)
  var BOSSPH = [['Nadie es inamovible para siempre.', 'No one stays immovable forever.'], ['Una hoja que cae nunca avisa.', 'A falling leaf never warns.'], ['El puente solo aguanta a una.', 'The bridge holds only one.'], ['El alumno es la última lección del maestro.', "The student is the master's last lesson."], ['La niebla esconde, pero no protege.', 'Mist hides, but it does not protect.'], ['Tu sombra conoce tus costumbres.', 'Your shadow knows your habits.']];
  function openOverlay(name) { App.overlay = name; App.overlayT = 0; App.menuIdx = 0; if (name === 'pause' && !(App.M && App.M.opts.online)) D.Portal.gameplayStop(); }
  function resume() { try { var rps = I.pointers(); for (var rid in rps) rps[rid].stale = 1; } catch (e) {} App.overlay = null; if (App.M && App.M.phase === 'fight' && !App.M.opts.cinema) D.Portal.gameplayStart(); }
  function transition(fn, hold, kind) { if (App.transFn && !App.transDone) return; App.transPhrase = null; App.keyQ = []; App.transKind = kind || 'ink'; if (hold) App.transRate = 1; phraseIdx = (phraseIdx + 1 + Math.floor(Math.random() * 3)) % PHRASES.length; App.trans = 0; App.transFn = fn; App.transDone = false; App.transHold = hold || 0; }

  // Transición: pinceladas de tinta que tapan y destapan la pantalla
  var PHRASES = [['La luna no tiene prisa.', 'The moon is never in a hurry.'], ['Quien bloquea siempre, nunca gana.', 'He who always blocks never wins.'], ['El acero recuerda cada error.', 'Steel remembers every mistake.'],
    ['Un parry a tiempo vale tres golpes.', 'A timely parry is worth three strikes.'], ['Respira. Luego corta.', 'Breathe. Then cut.'], ['La niebla esconde, pero no protege.', 'Mist hides, but it does not protect.'],
    ['Nadie es inamovible para siempre.', 'No one stays immovable forever.'], ['Tu sombra conoce tus costumbres.', 'Your shadow knows your habits.'], ['Rodar no es huir: es elegir el momento.', 'Rolling is not fleeing: it is choosing the moment.']];
  var phraseIdx = Math.floor(Math.random() * 9);
  // transición: una sola pincelada de tinta con el borde de avance deshilachado e inclinado (antes: escalera de 8 bloques)
  function drawInkWipe(g, t) {
    var nz = function (y) { return Math.sin(y * 0.05) * 0.5 + Math.sin(y * 0.13 + 1.7) * 0.3 + Math.sin(y * 0.31 + 4) * 0.2; };
    var edgeX = function (base, y) { return base + (y / H) * 90 + nz(y) * 26; };
    var inP = t < 0.35, k = inP ? D.easeOut(clamp(t / 0.35, 0, 1)) : D.easeIn(clamp((t - 0.35) / 0.35, 0, 1));
    var base = -140 + (W + 260) * k, y;
    g.save(); g.fillStyle = '#050509';
    // cuerpo de la tinta
    g.beginPath();
    if (inP) { g.moveTo(-60, -20); for (y = -20; y <= H + 20; y += 10) g.lineTo(edgeX(base, y), y); g.lineTo(-60, H + 20); }
    else { g.moveTo(W + 60, -20); for (y = -20; y <= H + 20; y += 10) g.lineTo(edgeX(base, y), y); g.lineTo(W + 60, H + 20); }
    g.closePath(); g.fill();
    // pelos del pincel: trazos finos que se adelantan al borde
    for (var hb = 0; hb < 14; hb++) { var hy = (hb + 0.5) / 14 * H + nz(hb * 37) * 14, hl = 30 + ((hb * 53) % 40); g.globalAlpha = 0.55 - (hb % 3) * 0.12; var ex = edgeX(base, hy); g.fillRect(inP ? ex - 4 : ex - hl + 4, hy - 1.5 - (hb % 2), hl, 2 + (hb % 3)); }
    g.restore();
  }

  // título: los dos en guardia; Akari practica cortes al aire
  var titleF = [new D.Fighter('nima', 600, 1, 0), new D.Fighter('gorran', 880, -1, 1)];
  var titleCam = { x: 600, zoom: 1.0, fy: G - 100, sx: 0, sy: 0 };
  var titleDummy = { tryHit: function () {}, dust: function () {} };
  var practiceT = 2.5, practiceSeq = 0;

  var PLX = { x: 0, y: 0 };
  function drawTitle(g) {
    var dt = App.dt;
    var wind = windOf(scene.t);
    scene.update(dt, wind);
    // paralaje: la escena sigue un poco al ratón o al dedo
    var pm = I.mouse(); if (!pm) { var pps = I.pointers(); for (var pk0 in pps) { pm = pps[pk0]; break; } }
    var pxT = pm ? clamp((pm.x - W / 2) / (W / 2), -1, 1) : 0, pyT = pm ? clamp((pm.y - H / 2) / (H / 2), -1, 1) : 0;
    PLX.x += (pxT - PLX.x) * Math.min(1, dt * 3); PLX.y += (pyT - PLX.y) * Math.min(1, dt * 3);
    titleCam.x = 600 + Math.sin(App.time * 0.12) * 30 + PLX.x * 26; titleCam.zoom = 1.04 + Math.sin(App.time * 0.09) * 0.03;
    // práctica de Akari
    practiceT -= dt;
    var cN = { dir: 0 };
    if (practiceT <= 0) {
      var seq = [['light'], ['light', 'light', 'light'], ['heavy'], ['roll'], ['light', 'light']][practiceSeq % 5];
      practiceSeq++; practiceT = 2.6 + Math.random();
      titleF[0].practice = seq.slice();
    }
    if (titleF[0].practice && titleF[0].practice.length && (titleF[0].state === 'idle' || (titleF[0].state === 'attack' && titleF[0].st > titleF[0].move.s + titleF[0].move.a))) {
      var a = titleF[0].practice.shift(); cN[a] = true; if (a === 'roll') cN.dir = Math.random() < 0.5 ? 1 : -1;
    }
    titleF[0].update(dt, cN, titleF[1], titleDummy);
    titleF[0].x = clamp(titleF[0].x, 520, 700);
    titleF[1].update(dt, { dir: 0 }, titleF[0], titleDummy);
    titleF.forEach(function (f) { f.updateCloth(dt, wind); });

    scene.drawBack(g, titleCam);
    g.save(); g.translate(W / 2, titleCam.fy); g.scale(titleCam.zoom, titleCam.zoom); g.translate(-titleCam.x, -titleCam.fy);
    scene.drawGround(g);
    var mwx = titleCam.x + (scene.moonX - W / 2) / titleCam.zoom;
    titleF.forEach(function (f) { f.draw(g, mwx); });
    g.restore();
    scene.drawFront(g);
    vig(g, 0.6);
    var pg = drawTitle.pg || (drawTitle.pg = g.createLinearGradient(0, 0, 600, 0));
    if (!pg.ok) { pg.ok = 1; pg.addColorStop(0, 'rgba(4,4,8,0.92)'); pg.addColorStop(0.62, 'rgba(4,4,8,0.5)'); pg.addColorStop(1, 'rgba(4,4,8,0)'); }
    g.fillStyle = pg; g.fillRect(0, 0, 600, H);
    var pb = drawTitle.pb || (drawTitle.pb = g.createLinearGradient(0, H * 0.62, 0, H));
    if (!pb.ok) { pb.ok = 1; pb.addColorStop(0, 'rgba(4,4,8,0)'); pb.addColorStop(1, 'rgba(4,4,8,0.85)'); }
    g.fillStyle = pb; g.fillRect(0, H * 0.62, W, H * 0.38);
    // franjas de cine con hilo de oro y grano de papel
    grain(g, 0.04);
    cineBars(g, 26);
    if (App.cleanBg) return;  // solo el fondo (para maquetas y portadas)

    // logo estilo cine: «Shadow / Katana» grande en cursiva, línea roja y lema espaciado
    var intro = D.easeOut(clamp(App.time / 1.2, 0, 1));
    // la primera vez el título se pinta de izquierda a derecha, como una pincelada
    var rv1 = D.easeOut(clamp(App.time / 0.95, 0, 1)), rv2 = D.easeOut(clamp((App.time - 0.28) / 0.95, 0, 1));
    g.save(); g.globalAlpha = intro; if (rv1 < 1) { g.beginPath(); g.rect(0, 20, 40 + 420 * rv1, 110); g.clip(); }
    goldText(g, 'Shadow', 64 - (1 - intro) * 16, 118, 86, { base: 'alphabetic', weight: 'italic 600', blur: 18 });
    g.restore();
    g.save(); g.globalAlpha = intro; if (rv2 < 1) { g.beginPath(); g.rect(0, 128, 40 + 420 * rv2, 90); g.clip(); }
    goldText(g, 'Katana', 64 - (1 - intro) * 8, 192, 86, { base: 'alphabetic', weight: 'italic 600', blur: 18 });
    g.restore();
    if (App.time < 1.5) { var pf2 = App.time < 1.23 ? rv2 : 1, bsx = 40 + 420 * pf2, bsa = Math.max(0, 1 - Math.max(0, App.time - 1.0) / 0.5); if (bsa > 0 && pf2 > 0.02 && pf2 < 1) { g.save(); g.globalAlpha = bsa * 0.8; g.fillStyle = ACC; g.beginPath(); g.ellipse(bsx, 176, 5, 26, 0.35, 0, 7); g.fill(); g.restore(); } }
    g.fillStyle = ACC; g.fillRect(64, 218, 40 * intro, 1.5);
    spaced(g, T('DUELOS DE ACERO BAJO LA LUNA', 'STEEL DUELS UNDER THE MOON'), 118, 219, 10, 'rgba(244,234,214,' + 0.8 * intro + ')', 6.4, false, 'left');
    // a la derecha, en vertical: 影の刀 (katana de sombra) a pincel y el nombre letra por letra
    var kA = D.easeOut(clamp((App.time - 0.5) / 1.2, 0, 1));
    g.save(); g.globalAlpha = kA; g.textAlign = 'center'; g.textBaseline = 'top';
    g.font = '58px ' + D.BRUSH; g.fillStyle = 'rgba(196,45,56,0.9)';
    ['影', 'の', '刀'].forEach(function (c, ci) { var rv = D.easeOut(clamp((App.time - 0.4 - ci * 0.45) / 0.6, 0, 1)); if (rv <= 0) return; g.save(); g.beginPath(); g.rect(W - 110, 60 + ci * 66, 80, 70 * rv); g.clip(); g.fillText(c, W - 70, 64 + ci * 66); g.restore(); });
    g.font = '600 12px ' + D.SERIF; g.fillStyle = 'rgba(244,234,214,0.5)'; 'SHADOW·KATANA'.split('').forEach(function (c, ci) { g.fillText(c, W - 122, 66 + ci * 18); });
    g.restore();
    var rkT = T('RANGO ', 'RANK ') + L(RANKS[rankIdx()]).toUpperCase() + '  ·  ' + honor() + T(' HONOR', ' HONOR');
    if (App.cover) return;
    var rkR = { x: W - 420, y: 26, w: 280, h: 34 }, rkH = inRect(I.mouse(), rkR);
    spaced(g, rkT, W - 150, 42, 9, rkH ? '#fff8ec' : 'rgba(244,234,214,0.6)', 3.4, false, 'right');
    if (menuReady() && !App.transFn && I.peekTaps().some(function (tp) { return inRect(tp, rkR); })) { I.takeTaps(); D.Audio.play('click'); PF.row = 0; go('profile'); }

    var dk = dawnK(); if (dk > 0) { var dg = DAWNG || (DAWNG = (function () { var d0 = g.createLinearGradient(0, 0, 0, H); d0.addColorStop(0, 'rgba(120,150,200,0.25)'); d0.addColorStop(0.6, 'rgba(240,170,150,0.18)'); d0.addColorStop(1, 'rgba(5,5,9,0)'); return d0; })()); g.save(); g.globalAlpha = dk; g.fillStyle = dg; g.fillRect(0, 26, W, H - 52); g.restore(); }
    // una vez al día: la recompensa diaria y el aviso del rival de ayer
    if (!App.todayShown && !App.leftTitle && !App.transFn && App.time > 2 && S.introSeen && ((S.stats && S.stats.fights) || 0) > 0) {
      App.todayShown = true;
      if (S.lastRival && S.lastDay && S.lastDay < todayKey() && D.CHARS[S.lastRival]) toast(T('TU RIVAL DE AYER TE ESPERA', "YESTERDAY'S RIVAL AWAITS"), D.CHARS[S.lastRival].name);
      if (!loginState().claimed) { App.todayFrom = 'title'; go('today'); }
    }
    // primera vez en la sesión: solo el logo; al tocar, un corte de katana parte la pantalla y entra el menú
    if (!App.cutDone) {
      var pa0 = noPressGate() ? 0 : 0.55 + 0.35 * Math.sin(App.time * 3); spaced(g, isTouchDevice() ? T('TOCA PARA EMPEZAR', 'TAP TO START') : T('PULSA CUALQUIER TECLA', 'PRESS ANY KEY'), 64, H - 120, 11, 'rgba(246,236,216,' + (pa0 * clamp(App.time - 0.8, 0, 1)) + ')', 4, false, 'left');
      var anyIn = App.time > 0.9 && !App.transFn && (I.takeTaps().length > 0 || I.anyKeyPressed() || I.mousePressed(0) || padHit(0) || (noPressGate() && App.time > 1.6));
      if (anyIn) { App.cutDone = true; App.cutAt = App.time; App.enterT = 0; D.Audio.play('shing'); I.endFrame(); }
    } else {
      var tItems = menuItems(), tGap = isTouchDevice() ? 46 : 38; drawMenu(g, tItems, 64, H - 52 - (tItems.length - 1) * tGap, tGap, 'left');
    }
    if (App.cutAt !== undefined && App.time - App.cutAt < 0.95) {
      var ck2 = App.time - App.cutAt, grow = D.easeOut(clamp(ck2 / 0.2, 0, 1)), fa2 = clamp(1 - (ck2 - 0.45) / 0.45, 0, 1);
      g.save(); g.globalAlpha = fa2; g.strokeStyle = '#fff8ec'; g.lineCap = 'round'; g.shadowColor = 'rgba(255,240,220,0.9)'; g.shadowBlur = 16; g.lineWidth = 2.5;
      var x1c = W * 0.08, y1c = H * 0.92, x2c = W * 0.92, y2c = H * 0.1; g.beginPath(); g.moveTo(x1c, y1c); g.lineTo(x1c + (x2c - x1c) * grow, y1c + (y2c - y1c) * grow); g.stroke();
      g.lineWidth = 7; g.globalAlpha = fa2 * 0.25; g.beginPath(); g.moveTo(x1c, y1c); g.lineTo(x1c + (x2c - x1c) * grow, y1c + (y2c - y1c) * grow); g.stroke();
      var fl2 = ck2 > 0.18 && ck2 < 0.4 ? (1 - (ck2 - 0.18) / 0.22) : 0; g.globalAlpha = Math.max(fl2 * 0.35, fa2 * 0.08); g.fillStyle = '#fff8ec'; g.fillRect(0, 0, W, H); g.restore();
    }
    // frase del día del maestro
    var dph = PHRASES[todayKey() % PHRASES.length];
    g.save(); g.globalAlpha = 0.72 * D.easeOut(clamp((App.time - 1) / 1.2, 0, 1)); g.font = 'italic 500 19px ' + D.SERIF; g.fillStyle = D.BONE; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(quoteL((S.lang === 'es' ? dph[0] : D.translate(dph[1], S.xl))), W - 150, H - 66); g.restore();
    spaced(g, T('FRASE DEL DÍA', 'SAYING OF THE DAY'), W - 150, H - 46, 8.5, 'rgba(244,234,214,0.4)', 3.4, false, 'right');
    if (!isTouchDevice() && App.cutDone) spaced(g, T('↑ ↓  ELEGIR   ·   ENTER  ACEPTAR', '↑ ↓  SELECT   ·   ENTER  CONFIRM'), W / 2, H - 12, 8, 'rgba(239,228,204,0.32)', 2.6);
    spaced(g, 'V1.0', W - 24, H - 12, 8, 'rgba(239,228,204,0.28)', 2.4, false, 'right');
  }

  // =====================================================================
  // Menús premium: fondo vivo, pestañas, paneles ilustrados, tarjetas
  // =====================================================================
  var UI = { modeTab: 0, modeIdx: 0, exIdx: 0, setTab: 0, setRow: 0, drag: null, artFigs: {}, artT: 0 };
  function ease(t) { return D.easeOut(clamp(t, 0, 1)); }
  function enterK(delay) { return ease(((App.enterT || 0) - (delay || 0)) / 0.38); }
  function inRect(p, r) { return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function hoverRect(r) { var m = I.mouse(); return !!(m && App.mouseMoved && inRect(m, r)); }
  function menuReady() { return !App.transFn || App.transDone; }
  var MENU_GRAD = null;
  // desplazar con el dedo o la rueda del ratón: devuelve el nuevo desplazamiento (px)
  var DRAGS = {};
  function dragScroll(key, cur, max) {
    var ps = I.pointers(), d = DRAGS[key], hit = null;
    for (var pk in ps) { var p = ps[pk]; if (p.type === 'touch' && p.moved && Math.abs(p.y - p.sy) > Math.abs(p.x - p.sx) * 0.7) { hit = { id: pk, p: p }; break; } }
    if (hit) { if (!d || d.id !== hit.id) d = DRAGS[key] = { id: hit.id, s0: cur, y0: hit.p.sy }; cur = d.s0 + (d.y0 - hit.p.y); }
    else if (d) delete DRAGS[key];
    var wh = I.takeWheel ? I.takeWheel() : 0; if (wh) cur += wh * 0.6;
    return clamp(cur, 0, Math.max(0, max));
  }
  // viento de los menús y la pelea (pétalos, ropa, pasto)
  function windOf(t) { return -(260 + (Math.sin(t * 0.7) * 0.5 + 0.8) * 260); }
  function drawMenuBg(g, title, crumb, back) {
    var wind = windOf(scene.t);
    scene.update(App.dt, wind);
    titleCam.x = 600 + Math.sin(App.time * 0.1) * 40; titleCam.zoom = 1.06 + Math.sin(App.time * 0.07) * 0.03;
    scene.drawBack(g, titleCam);
    g.save(); g.translate(W / 2, titleCam.fy); g.scale(titleCam.zoom, titleCam.zoom); g.translate(-titleCam.x, -titleCam.fy); scene.drawGround(g); g.restore();
    scene.drawFront(g);
    if (!MENU_GRAD) { MENU_GRAD = g.createLinearGradient(0, 0, W, 0); MENU_GRAD.addColorStop(0, 'rgba(5,5,9,0.94)'); MENU_GRAD.addColorStop(0.55, 'rgba(5,5,9,0.78)'); MENU_GRAD.addColorStop(1, 'rgba(5,5,9,0.55)'); }
    g.fillStyle = MENU_GRAD; g.fillRect(0, 0, W, H);
    grain(g, 0.04);
    cineBars(g, 26);
    var k = enterK(0);
    g.save(); g.globalAlpha = k;
    goldText(g, title, 62 - (1 - k) * 20, 58, 48, { weight: 'italic 600', blur: 12 });
    g.fillStyle = ACC; g.fillRect(64, 94, 30 * k, 1.5);
    if (crumb) spaced(g, crumb.toUpperCase(), 108, 95, 8.5, 'rgba(244,234,214,0.5)', 4, false, 'left');
    g.restore();
    // un solo «Volver» (arriba a la derecha) en todas las pantallas, también en celular
    if (back) {
      var br = { x: W - 158, y: 40, w: 128, h: 40 }, hb = inRect(I.mouse(), br);
      spaced(g, '‹   ' + T('VOLVER', 'BACK'), W - 40, 60, 9.5, hb ? '#fff8ec' : 'rgba(244,234,214,0.7)', 4, false, 'right');
      g.fillStyle = hb ? ACC : 'rgba(244,234,214,0.25)'; g.fillRect(W - 40 - (hb ? 90 : 26), 72, hb ? 90 : 26, 1.5);
      var brT = { x: br.x - 14, y: br.y - 14, w: br.w + 28, h: br.h + 28 };
      if (menuReady() && !App.transFn && (App.enterT || 0) > 0.35 && I.peekTaps().some(function (tp) { return inRect(tp, brT); })) { I.takeTaps(); D.Audio.play('click'); if (back === 'settings-ctl') { CTL.capture = false; go('settings'); } else if (back === 'online-lobby') { ON.step = 'menu'; App.menuIdx = 0; } else go(back); }
    }
  }
  var CJK = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/, NOSTART = '。、」』）！？・ー〜…』,.!?)';
  function wrapText(g, text, maxW) {
    if (CJK.test(text)) {
      // japonés: se corta por carácter, sin dejar puntuación al inicio de una línea (kinsoku)
      var ch = Array.from(text), lns = [], cur = '';
      ch.forEach(function (c) { var t3 = cur + c; if (g.measureText(t3).width > maxW && cur && NOSTART.indexOf(c) < 0) { lns.push(cur.replace(/\s+$/, '')); cur = c === ' ' ? '' : c; } else cur = t3; });
      if (cur) lns.push(cur); return lns;
    }
    var parts = /\s/.test(text) ? text.split(' ') : text.split(''), sep = /\s/.test(text) ? ' ' : '', lines = [], line = '';
    parts.forEach(function (w0) { var t2 = line ? line + sep + w0 : w0; if (g.measureText(t2).width > maxW && line) { lines.push(line); line = w0; } else line = t2; });
    if (line) lines.push(line); return lines;
  }
  function hintBar(g, text) { if (isTouchDevice()) return; spaced(g, text, W / 2, H - 13, 8.5, 'rgba(239,228,204,0.5)', 2.4); }
  // pestañas con pincelada bajo la activa
  var TABHL = {};
  // dt de animación de la interfaz (independiente de los cuadros por segundo)
  function uiDt(st) { var d = Math.min(0.05, Math.max(0, App.time - (st.lt === undefined ? App.time : st.lt))); st.lt = App.time; return d; }
  function drawTabs(g, tabs, cur, x, y, onPick) {
    var m = I.mouse(), xx = x, rects = [];
    g.font = '700 11px ' + D.SANS;
    tabs.forEach(function (t, i) { var tw = g.measureText(t.toUpperCase()).width + t.length * 3 + 26; rects.push({ x: xx - 10, y: y - 18, w: tw, h: 36, i: i, tx: xx }); xx += tw + 18; });
    // la raya roja se desliza hasta la pestaña elegida
    var hk = x + ',' + y, hs = TABHL[hk] || (TABHL[hk] = {}), tr = rects[cur];
    if (tr) {
      var td = uiDt(hs), tx0 = tr.tx - 8, tw0 = tr.w - 6;
      if (hs.x === undefined || hs.n !== tabs.length) { hs.x = tx0; hs.w = tw0; hs.n = tabs.length; }
      var kf = Math.min(1, td * 14); hs.x += (tx0 - hs.x) * kf; hs.w += (tw0 - hs.w) * kf;
      goldRule(g, x - 12, y + 16, Math.max(0, (rects[rects.length - 1].tx + rects[rects.length - 1].w) - x), 'right', 0.18);
      g.fillStyle = ACC; g.fillRect(hs.x, y + 14, hs.w, 2);
    }
    rects.forEach(function (r, i) {
      var on = i === cur, hov = inRect(m, r);
      spaced(g, tabs[i].toUpperCase(), r.tx, y + (on ? -1 : 0), 11, on ? '#fff6e6' : hov ? 'rgba(239,228,204,0.85)' : 'rgba(239,228,204,0.45)', 3, false, 'left');
    });
    return rects;
  }
  // ---------- íconos de tinta dibujados a mano ----------
  function inkIcon(g, name, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s / 40, s / 40);
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 3.2;
    var L2 = function (pts, w) { g.lineWidth = w || 3.2; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    var C = function (cx, cy, r, a0, a1, w) { g.lineWidth = w || 3.2; g.beginPath(); g.arc(cx, cy, r, a0 || 0, a1 === undefined ? Math.PI * 2 : a1); g.stroke(); };
    switch (name) {
      case 'mask': C(0, 0, 16, 0.3, Math.PI * 2 + 0.1, 3.6); L2([-9, -3, -3, -1], 3); L2([9, -3, 3, -1], 3); L2([-5, 9, 5, 9], 2.4); break;
      case 'seal': C(0, -4, 12, 0, Math.PI * 2, 3.4); L2([-6, 6, -9, 19, -3, 15, 0, 20], 2.6); L2([6, 6, 9, 19, 3, 15], 2.6); g.font = 'italic 700 13px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦', 0, -4); break;
      case 'swords': L2([-15, 15, 14, -14], 3); L2([15, 15, -14, -14], 3); L2([-10, 6, -6, 10], 4.5); L2([10, 6, 6, 10], 4.5); break;
      case 'armory': L2([-14, 16, 13, -15], 3); L2([-10, 8, -4, 14], 4.6); g.strokeStyle = D.CRIMSON; L2([4, -8, 10, 2, 6, 12, 14, 18], 3.4); break;
      case 'book': L2([0, -12, 0, 14], 2.4); L2([0, -12, -16, -15, -16, 11, 0, 14], 3); L2([0, -12, 16, -15, 16, 11, 0, 14], 3); L2([-11, -6, -4, -5], 1.6); L2([-11, 0, -4, 1], 1.6); L2([4, -5, 11, -6], 1.6); break;
      case 'scroll': L2([-14, -12, 14, -12], 3); L2([-14, 12, 14, 12], 3); L2([-11, -12, -11, 12], 2.2); L2([11, -12, 11, 12], 2.2); C(-16, -12, 3, 0, Math.PI * 2, 2.6); C(16, 12, 3, 0, Math.PI * 2, 2.6); L2([-6, -4, 6, -4], 1.6); L2([-6, 2, 4, 2], 1.6); break;
      case 'stats': L2([-14, 14, -14, 2], 5); L2([-4, 14, -4, -6], 5); L2([6, 14, 6, -1], 5); L2([16, 14, 16, -14], 5); L2([-18, 17, 19, 17], 2); break;
      case 'crown': L2([-15, 10, -13, -8, -5, 2, 0, -12, 5, 2, 13, -8, 15, 10, -15, 10], 3); C(0, -14, 1.8, 0, 7, 2); break;
      case 'photo': g.lineWidth = 3; g.strokeRect(-16, -12, 32, 24); C(4, -2, 6, 0, 7, 2.4); L2([-16, 9, -6, 1, 2, 8], 2.2); break;
      case 'brush': L2([-14, 14, 8, -8], 4); L2([8, -8, 14, -14], 2.4); g.strokeStyle = D.CRIMSON; L2([-16, 17, -11, 12], 5); break;
      case 'lock': L2([-9, -2, -9, -9], 3); C(0, -9, 9, Math.PI, 0, 3); L2([9, -9, 9, -2], 3); g.lineWidth = 3; g.strokeRect(-12, -2, 24, 18); break;
      case 'moon': C(0, 0, 14, 0, 7, 3); g.globalAlpha = 0.35; g.beginPath(); g.arc(5, -3, 11, 0, 7); g.fill(); break;
    }
    g.restore();
  }
  // ---------- ilustraciones vivas de cada modo (pequeñas pinturas con los propios luchadores) ----------
  var MODE_ART = {
    arcade: { th: 'moon', figs: [['nima', 470, 1, 1], ['gorran', 700, -1, 0.7], ['sefa', 800, -1, 0.45], ['ilsa', 880, -1, 0.3]] },
    tower: { th: 'snow', figs: [['nima', 520, 1, 1], ['kesh', 760, -1, 0.9], ['ilsa', 900, -1, 0.45], ['sombra', 1010, -1, 0.25]], brushes: true },
    survival: { th: 'fog', figs: [['kesh', 380, 1, 0.5], ['nima', 600, 1, 1], ['pim', 790, -1, 0.6], ['gorran', 880, -1, 0.35]] },
    time: { th: 'sunset', figs: [['nima', 560, 1, 1], ['sefa', 720, -1, 0.8]], enso: true },
    master: { th: 'fire', figs: [['nima', 470, 1, 1], ['sombra', 700, -1, 1]] },
    onehit: { th: 'snow', figs: [['nima', 480, 1, 1], ['ilun', 740, 1, 1]], slash: true },
    daily: { th: 'dusk', figs: [['nima', 520, 1, 1], ['ilsa', 700, -1, 1]], sun: true },
    ghost: { th: 'roof', figs: [['nima', 500, 1, 1], ['sombra', 700, -1, 1]] },
    editor: { th: 'dark', figs: [['oru', 620, -1, 1]], brushes: true },
    coop: { th: 'moon', figs: [['nima', 440, 1, 1], ['nima', 540, 1, 0.9], ['gorran', 740, -1, 1]] },
    tourney: { th: 'sunset', figs: [['nima', 420, 1, 0.8], ['gorran', 560, -1, 0.8], ['sefa', 680, 1, 0.8], ['ilsa', 820, -1, 0.8]] },
    vs: { th: 'storm', figs: [['nima', 500, 1, 1], ['gorran', 700, -1, 1]] },
    online: { th: 'moon', figs: [['nima', 440, 1, 1], ['ilun', 780, -1, 1]], line: true },
    training: { th: 'moon', figs: [['nima', 500, 1, 1], ['gorran', 700, -1, 1]] },
    dailyboard: { th: 'sunset', figs: [['nima', 520, 1, 1], ['hayate', 690, -1, 0.85], ['mai', 790, -1, 0.7]], enso: true },
    tutorial: { th: 'snow', figs: [['ilun', 470, 1, 0.9], ['nima', 640, -1, 1]] },
    today: { th: 'fire', figs: [['nima', 480, 1, 1], ['hayate', 700, -1, 1]], enso: true }
  };
  var ART_SKY = {};
  // noBody: sin luna/sol propios (cuando va encima de un fondo que ya tiene su luna: nada de dos lunas)
  function artSky(th, w, h, noBody) {
    var k = th + w + 'x' + h + (noBody ? 'n' : ''); if (ART_SKY[k]) return ART_SKY[k];
    var T0 = D.THEMES[th] || D.THEMES.moon, c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T0.sky ? T0.sky[0] : '#1a1626'); gr.addColorStop(1, T0.sky ? T0.sky[T0.sky.length - 1] : '#2e2438'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    var mx = w * 0.68, my = h * 0.36, mr = h * 0.22;
    if (!noBody) { var mg = x.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 2.6); mg.addColorStop(0, 'rgba(255,240,210,0.28)'); mg.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = mg; x.fillRect(0, 0, w, h);
    x.fillStyle = (T0.bodyC && T0.bodyC[0]) || '#efe4cc'; x.globalAlpha = (th === 'dark' || T0.body === 'none') ? 0.06 : 0.92; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); x.globalAlpha = 1; }
    (T0.ridges || ['#2a2235', '#1a1622']).forEach(function (rc, i) {
      x.fillStyle = rc; x.beginPath(); x.moveTo(0, h); var base = h * (0.6 + i * 0.1), rr = D.rng(70 + i);
      for (var px = 0; px <= w; px += 12) x.lineTo(px, base - Math.abs(Math.sin(px * 0.013 + i * 2)) * h * (0.16 - i * 0.04) - rr() * 5);
      x.lineTo(w, h); x.fill();
    });
    x.fillStyle = T0.ground || '#08070c'; x.fillRect(0, h * 0.84, w, h * 0.16);
    return (ART_SKY[k] = c);
  }
  function artFig(key, i, d) {
    var k = key + ':' + i;
    if (!UI.artFigs[k]) { var f = new D.Fighter(d[0], d[1], d[2], 0); f.state = 'idle'; f.practT = 1 + Math.random() * 2; UI.artFigs[k] = f; }
    return UI.artFigs[k];
  }
  // la ilustración del modo se pinta aparte y se le borran los bordes con una máscara (se funde con lo que haya detrás, sin marco)
  var MART = null;
  function drawModeArt(g, key, x, y, w, h) {
    var tf = typeof document !== 'undefined' && g.getTransform ? g.getTransform() : null;
    if (!tf || w < 100 || w > 700 || Math.abs(tf.b) > 1e-6 || Math.abs(tf.c) > 1e-6) {
      drawModeArt0(g, key, x, y, w, h);
      // grande (fondo) o sin transformación simple: fundido a la oscuridad, más barato
      [[x, 0, x + 40, 0, x, y, 40, h], [x + w, 0, x + w - 40, 0, x + w - 40, y, 40, h], [0, y + h, 0, y + h - 50, x, y + h - 50, w, 50], [0, y, 0, y + 30, x, y, w, 30]].forEach(function (e) { var eg = g.createLinearGradient(e[0], e[1], e[2], e[3]); eg.addColorStop(0, 'rgba(6,6,10,0.95)'); eg.addColorStop(1, 'rgba(6,6,10,0)'); g.fillStyle = eg; g.fillRect(e[4], e[5], e[6], e[7]); });
      return;
    }
    var sk = Math.min(2, tf.a), cw = Math.ceil(w * sk), ch = Math.ceil(h * sk);
    if (!MART) MART = document.createElement('canvas');
    if (MART.width !== cw || MART.height !== ch) { MART.width = cw; MART.height = ch; }
    var c2 = MART.getContext('2d'); c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, cw, ch);
    c2.setTransform(sk, 0, 0, sk, -x * sk, -y * sk); drawModeArt0(c2, key, x, y, w, h);
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'destination-in';
    var fx = Math.min(70, w * 0.16) * sk, fy = Math.min(46, h * 0.22) * sk;
    var gx = c2.createLinearGradient(0, 0, cw, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(fx / cw, 'rgba(0,0,0,1)'); gx.addColorStop(1 - fx / cw, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); c2.fillStyle = gx; c2.fillRect(0, 0, cw, ch);
    var gy = c2.createLinearGradient(0, 0, 0, ch); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(fy / ch, 'rgba(0,0,0,1)'); gy.addColorStop(1 - fy * 1.3 / ch, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); c2.fillStyle = gy; c2.fillRect(0, 0, cw, ch);
    c2.globalCompositeOperation = 'source-over';
    g.drawImage(MART, x, y, w, h);
  }
  function drawModeArt0(g, key, x, y, w, h) {
    var A = MODE_ART[key] || MODE_ART.arcade, dt = App.dt;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(artSky(A.th, w, h, App.screen === 'modes'), x, y);
    if (A.th === 'snow') { g.fillStyle = 'rgba(12,13,22,0.38)'; g.fillRect(x, y, w, h); }   // la nieve es muy clara: un velo para que no parezca un recuadro gris
    if (A.sun) { g.strokeStyle = 'rgba(176,28,36,0.85)'; g.lineWidth = 3; g.beginPath(); g.arc(x + w * 0.68, y + h * 0.36, h * 0.27, 0, 7); g.stroke(); }
    if (A.enso) { g.save(); g.translate(x + w * 0.68, y + h * 0.36); g.rotate(App.time * 0.6); brush(g, -h * 0.26, 0, h * 0.52, 6, 1, 9, 'rgba(239,228,204,0.8)', 0.8); g.restore(); }
    if (A.line) { g.save(); g.globalAlpha *= 0.7 + Math.sin(App.time * 3) * 0.2; brush(g, x + w * 0.3, y + h * 0.55, w * 0.4, 4, 1, 31, D.CRIMSON, 1); g.restore(); }
    var sc = h / 330, gy = y + h * 0.86;
    var figs = A.figs.map(function (d, i) { return [artFig(key, i, d), d]; });
    figs.forEach(function (fd) {
      var f = fd[0], d = fd[1], opp = figs.length > 1 ? figs[figs.length - 1 - figs.indexOf(fd)][0] : f, c = { dir: 0 };
      f.practT -= dt;
      // pose fija de la escena (5.º dato): camina, arrodillada, en guardia, quieta, golpe fuerte o tambaleo; sin dato, ataques al azar
      var pz = d[4];
      if (pz === 'walk') { if (f.state !== 'intro') f.setState('intro'); f.vx = 70 * d[2]; }
      else if (pz === 'kneel') { if (f.state !== 'meditate') f.setState('meditate'); }
      else if (pz === 'guard') { if (f.state !== 'lock') f.setState('lock'); }
      else if (pz === 'stagger') { if (f.state !== 'stagger') f.setState('stagger'); f.stun = 99; }
      else if (pz === 'strike') { if (f.practT <= 0 && (f.state === 'idle' || f.state === 'walk')) { f.practT = 1.5 + Math.random() * 0.6; c.heavy = true; } }
      else if (pz !== 'still' && f.practT <= 0 && (f.state === 'idle' || f.state === 'walk')) { f.practT = 0.7 + Math.random() * 1.1; var act = ['light', 'heavy', 'light', 'block', 'light'][Math.floor(Math.random() * 5)]; c[act] = true; if (act === 'block') { c.block = true; f.blockT = 0.5; } }
      if (f.blockT > 0) { f.blockT -= dt; c.block = true; }
      f.x = d[1]; f.update(dt, c, opp, titleDummy); f.x = d[1]; f.face = d[2]; f.updateCloth(dt, -350);
    });
    if (A.dummy) { g.save(); g.translate(x + w / 2, gy); g.scale(sc, sc); g.translate(-600, -G); g.strokeStyle = '#08070c'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(A.dummy, G); g.lineTo(A.dummy, G - 150); g.moveTo(A.dummy - 36, G - 110); g.lineTo(A.dummy + 36, G - 110); g.stroke(); g.fillStyle = '#08070c'; g.beginPath(); g.arc(A.dummy, G - 168, 18, 0, 7); g.fill(); g.restore(); }
    figs.forEach(function (fd) {
      var f = fd[0], d = fd[1];
      g.save(); g.globalAlpha = d[3]; g.translate(x + w / 2, gy); g.scale(sc * (0.75 + d[3] * 0.25), sc * (0.75 + d[3] * 0.25)); g.translate(-600, -G);
      f.draw(g, 900); g.restore();
    });
    if (A.slash) brush(g, x + w * 0.12, y + h * 0.5, w * 0.76, 7, clamp((App.time % 3) / 0.25, 0, 1), 5, D.CRIMSON, 0.9 * clamp(3 - (App.time % 3) * 1.2, 0, 1));
    if (A.brushes) { brush(g, x + 30, y + h * 0.3, w * 0.35, 10, 1, 3, D.CRIMSON, 0.7); brush(g, x + 50, y + h * 0.42, w * 0.25, 6, 1, 4, 'rgba(239,228,204,0.6)', 0.7); }
    g.restore();

  }

  // ---------- MENÚ PRINCIPAL: cinco opciones con aire ----------
  // ---------- intro de la primera vez: duelo en silencio, un corte, el título y «toca para empezar» ----------
  var FI = { t0: null, cut: false, stamp: false };
  // Poki y CrazyGames: sin pantalla de «pulsa cualquier tecla» (cuenta como un clic extra antes de jugar)
  function noPressGate() { return D.Portal && (D.Portal.name === 'poki' || D.Portal.name === 'crazygames'); }
  function drawFirstIntro(g) {
    if (FI.t0 === null) FI.t0 = App.time;
    var t = App.time - FI.t0, dt = App.dt, wind = windOf(scene.t);
    scene.update(dt, wind);
    var zk = D.easeInOut ? D.easeInOut(clamp((t - 0.6) / 2, 0, 1)) : clamp((t - 0.6) / 2, 0, 1);
    titleCam.x = 740 - zk * 30; titleCam.zoom = 1.05 + zk * 0.22 - clamp((t - 2.7) / 1.2, 0, 1) * 0.22; titleCam.sy = 0;
    var slow = t > 2.2 && t < 2.9 ? 0.25 : 1;
    titleF.forEach(function (f) { f.update(dt * slow, { dir: 0 }, f === titleF[0] ? titleF[1] : titleF[0], titleDummy); f.updateCloth(dt * slow, wind); });
    if (t > 2.3 && !FI.cut) { FI.cut = true; var cN = { light: true, dir: 0 }; titleF[0].update(0.001, cN, titleF[1], titleDummy); D.Audio.play('shing'); }
    scene.drawBack(g, titleCam);
    g.save(); g.translate(W / 2, titleCam.fy); g.scale(titleCam.zoom, titleCam.zoom); g.translate(-titleCam.x, -titleCam.fy);
    scene.drawGround(g); var mwx = titleCam.x + (scene.moonX - W / 2) / titleCam.zoom; titleF.forEach(function (f) { f.draw(g, mwx); });
    g.restore(); scene.drawFront(g);
    vig(g, 0.6);
    // oscuridad del comienzo
    var dk0 = 1 - clamp((t - 0.2) / 1.4, 0, 1) * 0.75 - clamp((t - 2.9) / 0.6, 0, 1) * 0.0; g.fillStyle = 'rgba(5,5,9,' + dk0 + ')'; g.fillRect(0, 0, W, H);
    // el corte: una línea blanca que cruza y un destello
    if (t > 2.3 && t < 3.1) { var ck = clamp((t - 2.3) / 0.18, 0, 1), fa = 1 - clamp((t - 2.6) / 0.5, 0, 1); g.save(); g.globalAlpha = fa; g.strokeStyle = '#fff8ec'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.18, H * 0.66); g.lineTo(W * 0.18 + W * 0.64 * ck, H * 0.66 - H * 0.3 * ck); g.stroke(); g.restore(); }
    if (t > 2.45 && t < 2.8) { g.fillStyle = 'rgba(255,248,236,' + (0.55 * (1 - (t - 2.45) / 0.35)) + ')'; g.fillRect(0, 0, W, H); }
    cineBars(g, 26 + (1 - clamp((t - 3) / 1, 0, 1)) * 40);
    // título y sello
    if (t > 3.2) {
      var la = D.easeOut(clamp((t - 3.2) / 0.9, 0, 1));
      g.save(); g.globalAlpha = la; g.fillStyle = 'rgba(5,5,9,0.35)'; g.fillRect(0, 0, W, H);
      goldText(g, 'Shadow Katana', W / 2, H / 2 - 60, 84, { align: 'center', base: 'alphabetic', weight: 'italic 600', blur: 20 });
      g.fillStyle = ACC; g.fillRect(W / 2 - 20, H / 2 - 34, 40 * la, 1.5);
      g.restore();
      if (t > 3.9) { if (!FI.stamp) { FI.stamp = true; D.Audio.play('taiko'); } var sk = 1 + Math.max(0, 1 - (t - 3.9) / 0.18) * 1.2 + (t > 5 ? Math.sin(t * 3.2) * 0.04 : 0); seal(g, W / 2 + 300, H / 2 - 96, 30 * sk, -0.08); }
    }
    if (t > 5 && !noPressGate()) { var pa = 0.62 + 0.3 * Math.sin((t - 5) * 3); spaced(g, isTouchDevice() ? T('TOCA PARA EMPEZAR', 'TAP TO START') : T('PULSA CUALQUIER TECLA', 'PRESS ANY KEY'), W / 2, H - 60, 11, 'rgba(246,236,216,' + pa + ')', 4); }
    else if (t > 0.8 && !noPressGate()) spaced(g, isTouchDevice() ? T('TOCA PARA SALTAR', 'TAP TO SKIP') : T('PULSA UNA TECLA PARA SALTAR', 'PRESS ANY KEY TO SKIP'), W - 30, H - 13, 8, 'rgba(239,228,204,0.4)', 2.4, false, 'right');
    var any = I.takeTaps().length > 0 || (I.anyKeyPressed && I.anyKeyPressed()) || I.mousePressed(0) || padHit(0) || (noPressGate() && t > 6.2);
    if (any && t > 0.5 && !App.transFn) {
      if (t < 5) { FI.t0 = App.time - 5; FI.cut = FI.stamp = true; }
      else { S.introSeen = 1; saveSettings(); App.keyQ = []; I.endFrame(); D.Audio.play('glint'); titleF[0].x = 600; titleF[1].x = 880; App.transRate = 1.4; transition(function () { App.screen = 'title'; App.menuIdx = 0; App.enterT = 0; App.keyQ = []; App.time = Math.max(App.time, 1.3); }, 0, 'fade'); }
    }
  }
  // ?cover=1: título limpio para hacer portadas (sin menú ni textos chicos; no guarda nada)
  App.cover = typeof location !== 'undefined' && /[?&]cover=1/.test(location.search);
  if (App.cover) { App.todayShown = true; App.time = 6; if (/[?&]l=es/.test(location.search)) S.lang = 'es'; if (/[?&]l=en/.test(location.search)) S.lang = 'en'; }
  if (!S.introSeen && ((S.stats && S.stats.fights) || S.progress)) S.introSeen = 1;
  if (!S.introSeen && !App.cover) { App.screen = 'intro'; titleF[0].x = 655; titleF[1].x = 830; }
  // el corte de katana del título: solo para quien vuelve (el jugador nuevo ya tuvo su pantalla de inicio)
  App.cutDone = !S.introSeen || App.cover || !!(typeof location !== 'undefined' && /[?&](cover|nocut)=1/.test(location.search));
  // siguiente duelo de la historia (para «Continuar»)
  function nextDuel() { var ch = Math.min(S.progress || 0, MAIN - 1), d0 = levelsDone(ch); if (!(S.progress || 0) && !d0) return null; if (d0 >= LV_N) { if (ch >= MAIN - 1 || ch + 1 > (S.progress || 0) || !hasRoad(ch + 1)) return null; ch++; d0 = levelsDone(ch); } if (!hasRoad(ch)) return null; return { ch: ch, lv: Math.min(d0, LV_N - 1) }; }
  function titleItems() {
    var nd = nextDuel(), RN = ['I', 'II', 'III', 'IV', 'V', 'VI'], tutNew = false; try { tutNew = !localStorage.getItem('usc.tutDone') && !((S.stats && S.stats.fights) || 0) && !S.progress; } catch (e) {}
    var lvTxt = nd ? (nd.lv === LV_N - 1 ? T(' · jefe', ' · boss') : nd.lv === LV_N - 2 ? T(' · prueba', ' · trial') : T(' · duelo ', ' · duel ') + (nd.lv + 1) + ' / ' + LV_N) : '';
    return [
      bakSave() ? { label: T('Recuperar partida', 'Recover saved game'), desc: T('hay una copia de tu progreso', 'a copy of your progress was found'), act: function () { var bk = bakSave(); if (!bk) return; mergeSave(bk); cleanSave(); saveSettings(); try { localStorage.removeItem('usc.settings.bak'); } catch (e) {} BAK.v = null; toast(T('PARTIDA RECUPERADA', 'GAME RECOVERED'), T('tu progreso volvió', 'your progress is back')); } } : null,
      tutNew ? { primary: true, label: T('Aprender a pelear', 'Learn to fight'), desc: T('un minuto, sin presión', 'one minute, no pressure'), act: function () { D.forceTutorial = true; startMatch('story', false, 0); } } : null,
      nd ? { label: T('Continuar', 'Continue'), desc: (S.lang !== 'es' && S.xl === 'ja' ? '第' + RN[nd.ch] + '章' : T('cap. ', 'ch. ') + RN[nd.ch]) + lvTxt, act: function () { var go2 = function () { startLevel(nd.ch, nd.lv); }, go1 = function () { if (!taleSeen(nd.ch, 'intro') && levelsDone(nd.ch) === 0) playTale(nd.ch, 'intro', go2); else go2(); }; if (nd.ch > 0 && levelsDone(nd.ch) === 0 && !taleSeen(nd.ch - 1, 'outro') && TALES[nd.ch - 1] && TALES[nd.ch - 1].outro) playTale(nd.ch - 1, 'outro', go1); else go1(); } } : null,
      { label: T('Historia', 'Story'), desc: T('seis capítulos, sesenta duelos', 'six chapters, sixty duels'), act: function () { go('chapters'); } },
      { label: T('Modos', 'Modes'), desc: T('arcade · desafíos · con amigos · práctica', 'arcade · challenges · with friends · practice'), act: function () { go('modes'); } },
      { label: T('Duelo', 'Duel'), desc: isTouchDevice() ? T('contra la máquina, con cualquier luchador', 'against the machine, with any fighter') : T('contra la máquina o dos en el mismo teclado', 'against the machine or two on one keyboard'), act: function () { App.vsFrom = 'title'; go('vs'); } },
      { label: T('Extras', 'Extras'), desc: T('galería · logros · armería · fotos', 'gallery · achievements · armory · photos'), act: function () { go('extras'); } },
      { label: T('Ajustes', 'Settings'), desc: T('sonido · imagen · idioma', 'sound · display · language'), act: function () { go('settings'); } }
    ].filter(Boolean);
  }

  // ---------- MODOS ----------
  var MT_C = { t: -9, v: null, lang: null };
  function modeTabs() { if (MT_C.v && App.time - MT_C.t < 0.25 && MT_C.lang === S.lang + S.xl) return MT_C.v; MT_C.t = App.time; MT_C.lang = S.lang + S.xl; return (MT_C.v = modeTabs1()); }
  function modeTabs1() { return modeTabs0().filter(Boolean).map(function (t) { t.items = t.items.filter(Boolean); return t; }); }
  function modeTabs0() {
    var rc = S.records || {}, dk = S.daily && S.daily[todayKey()];
    return [
      { name: T('Solo', 'Solo'), items: [
        { key: 'arcade', label: T('Arcade', 'Arcade'), desc: T('Los seis duelos de la historia, uno tras otro, con la vida que te quede.', 'All six story duels, one after another, with whatever health you have left.'), rec: T('récord', 'best') + '  ' + (rc.arcade || 0) + ' / 6', act: function () { startRun('arcade'); } },
        { key: 'tower', label: T('Torre', 'Tower'), desc: T('Cincuenta pisos. Cada diez espera un guardián. Recuperas vida entre pisos y toda al vencer a un guardián.', 'Fifty floors. A guardian waits every ten. You recover health between floors, and all of it after a guardian.'), rec: T('récord', 'best') + '  ' + (rc.tower || 0) + ' / 50', act: function () { startRun('tower'); } },
        { key: 'survival', label: T('Supervivencia', 'Survival'), desc: T('Oleadas sin fin de rivales cada vez más fuertes. Recuperas algo de vida entre duelos.', 'Endless waves of ever stronger rivals. You recover some health between duels.'), rec: T('récord', 'best') + '  ' + (rc.survival || 0) + T(' oleadas', ' waves'), act: function () { startRun('survival'); } },
        { key: 'time', label: T('Contrarreloj', 'Time attack'), desc: T('Todos los duelos contra el reloj. Cada segundo cuenta.', 'Every duel against the clock. Every second counts.'), rec: T('récord', 'best') + '  ' + (rc.time ? rc.time + 's' : '—'), act: function () { startRun('time'); } },
        { key: 'master', label: T('Modo maestro', 'Master mode'), desc: T('Los rivales a su máximo: más vida, más rápidos y sin piedad.', 'Rivals at their peak: more health, faster and merciless.'), rec: T('récord', 'best') + '  ' + (rc.master || 0) + ' / 6', act: function () { startRun('master'); } },
        { key: 'onehit', label: T('Un golpe', 'One hit'), desc: T('Un solo corte decide cada duelo. ¿Cuántos seguidos aguantas?', 'A single cut decides every duel. How many in a row can you last?'), rec: T('racha', 'streak') + '  ' + (rc.onehit || 0), act: function () { startRun('onehit'); } }
      ] },
      { name: T('Desafíos', 'Challenges'), items: [
        { key: 'today', label: T('Retos de hoy', "Today's challenges"), desc: T('Tres retos nuevos cada día, la racha de 7 días y el camino del mes.', 'Three new challenges every day, the 7-day streak and the month path.'), rec: (function () { var d0 = todayDch().filter(function (c) { return S.dch.done[c.id]; }).length; return d0 + ' / 3'; })(), act: function () { App.todayFrom = 'modes'; go('today'); } },
        { key: 'daily', label: T('Desafío del día', 'Daily challenge'), desc: T('Un rival, un escenario y una regla rara. Cambia cada día.', 'One rival, one stage and a strange rule. New every day.'), rec: dk ? T('hoy', 'today') + '  ' + dk + 's' : T('sin jugar hoy', 'not played today'), act: function () { startRun('daily'); } },
        D.Portal.name === 'poki' ? null : { key: 'dailyboard', label: T('Clasificación del día', 'Daily ranking'), desc: T('Los tiempos de todos en el desafío de hoy (sin nombres, solo un número).', "Everyone's times in today's challenge (no names, just a number)."), rec: '', act: function () { openDailyBoard(); } },
        { key: 'ghost', label: T('Espejo', 'Mirror'), desc: T('Tu sombra aprendió tus costumbres. Pelea contra tu propio estilo.', 'Your shadow learned your habits. Fight your own style.'), rec: '', act: function () { startRun('ghost'); } },
        { key: 'editor', label: T('Editor de rivales', 'Rival editor'), desc: T('Elige arma, ritmo y escenario, y comparte tu rival con un código.', 'Pick weapon, tempo and stage, and share your rival with a code.'), rec: '', act: function () { ED.typing = false; go('editor'); } }
      ] },
      D.Portal.name === 'poki' ? null : { name: T('En línea', 'Online'), items: [
        D.Portal.name === 'poki' ? null : { key: 'online', label: T('Duelo en línea', 'Online duel'), desc: T('Busca un duelo rápido, entra a la sala de alguien o crea la tuya (con candado si quieres).', "Find a quick duel, join someone's room or make your own (locked if you like)."), rec: '', act: function () { ON.step = 'menu'; go('online'); } }
      ] },
      { name: D.Portal.name === 'poki' ? T('Con amigos', 'With friends') : T('Local', 'Local'), items: [
        { key: 'vs', label: T('Duelo', 'Duel'), desc: isTouchDevice() ? T('Contra la CPU: elige luchadores y escenario.', 'Against the CPU: pick fighters and stage.') : T('Contra la CPU o un amigo en el mismo teclado: elijan luchadores y escenario.', 'Against the CPU or a friend on one keyboard: pick fighters and stage.'), rec: '', act: function () { App.vsFrom = 'modes'; go('vs'); } },
        isTouchDevice() ? null : { key: 'coop', label: T('Historia a dos', 'Two-player story'), desc: T('Juntos contra jefes más duros. Jugador 2 con las flechas.', 'Together against tougher bosses. Player 2 on the arrow keys.'), rec: '', act: function () { startRun('coop'); } },
        { key: 'tourney', label: T('Torneo local', 'Local tourney'), desc: T('Cuatro jugadores por turnos, con cuadro de eliminación.', 'Four players taking turns, with a knockout bracket.'), rec: '', act: startTourney },
      ] },
      { name: T('Práctica', 'Practice'), items: [
        { key: 'training', label: T('Entrenamiento', 'Training'), desc: T('Tetsuo te presta su paciencia: prueba combos, parrys y posturas sin perder.', 'Tetsuo lends you his patience: try combos, parries and stances without losing.'), rec: '', act: function () { startRun('training'); } },
        { key: 'tutorial', label: T('Tutorial', 'Tutorial'), desc: T('Aprende a pelear en un minuto contra Tetsuo, que no ataca hasta que estés lista.', 'Learn to fight in a minute against Tetsuo, who waits until you are ready.'), rec: '', act: function () { D.forceTutorial = true; startMatch('story', false, 0); } }
      ] }
    ];
  }
  function drawModesScreen(g) {
    var tabs = modeTabs(); UI.modeTab = clamp(UI.modeTab, 0, tabs.length - 1);
    var tab = tabs[UI.modeTab]; UI.modeIdx = clamp(UI.modeIdx, 0, tab.items.length - 1);
    drawMenuBg(g, T('Modos', 'Modes'), T('MENÚ  ›  MODOS', 'MENU  ›  MODES'), 'title');
    var tk = enterK(0.05);
    g.save(); g.globalAlpha = tk;
    var tabRects = drawTabs(g, tabs.map(function (t) { return t.name; }), UI.modeTab, 62, 116);
    g.restore();
    // lista
    var m = I.mouse(), rows = [], ready = menuReady();
    var HL = UI.hl || (UI.hl = {}), hdt = uiDt(HL), tgtY = 170 + UI.modeIdx * 62;
    if (HL.tab !== UI.modeTab || HL.y === undefined) { HL.tab = UI.modeTab; HL.y = tgtY; HL.tabAt = App.time; }
    var dy0 = tgtY - HL.y; HL.y += dy0 * Math.min(1, hdt * 15);
    var selK = App.selK = ease((App.time - (UI.selAt || 0)) / 0.22), stretch = Math.min(18, Math.abs(dy0) * 0.25);
    // la mancha roja se desliza de una opción a la otra (y se estira un poco al moverse)
    g.save(); g.globalAlpha = enterK(0.1 + UI.modeIdx * 0.05) * ease((App.time - HL.tabAt - UI.modeIdx * 0.04) / 0.22);
    selBar(g, 54, HL.y + 2, 360, 50 + stretch, 0.55 + 0.45 * selK);
    g.restore();
    tab.items.forEach(function (it, i) {
      var tabK = ease((App.time - HL.tabAt - i * 0.04) / 0.22);
      var k = enterK(0.1 + i * 0.05) * tabK, y = 170 + i * 62, on = i === UI.modeIdx, r = { x: 50, y: y - 24, w: 360, h: 56, i: i }; rows.push(r);
      if (ready && m && App.mouseMoved && inRect(m, r) && !on) { UI.modeIdx = i; D.Audio.play('click'); }
      var sh = on ? 8 * selK : 0, fs = on ? 22 + 4 * selK : 22;
      g.save(); g.globalAlpha = k; g.translate((1 - k) * -24, 0);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'italic 600 ' + fs.toFixed(1) + 'px ' + D.SERIF; g.fillStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.7)';
      g.fillText(it.label, 72 + sh, y - 4);
      if (it.rec) spaced(g, it.rec.toUpperCase(), 74 + sh, y + 19, 8, on ? 'rgba(255,236,220,0.8)' : 'rgba(239,228,204,0.38)', 2.2, false, 'left');
      g.restore();
    });
    // panel de detalle
    var it = tab.items[UI.modeIdx], pk = ease(((App.time - (UI.selAt || 0)) / 0.3)) * enterK(0.15), px = 452, py = 156, pw = 448, ph = 196;
    g.save(); g.globalAlpha = Math.max(0.15, pk); g.translate((1 - pk) * 18, 0);
    drawModeArt(g, it.key, px, py, pw, ph);
    g.restore();
    g.save(); g.globalAlpha = pk;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; var tfs = 30; g.font = 'italic 700 30px ' + D.SERIF;
    while (tfs > 18 && g.measureText(it.label).width > pw - (it.rec ? 166 : 0)) { tfs -= 2; g.font = 'italic 700 ' + tfs + 'px ' + D.SERIF; }
    g.fillStyle = '#fff6e6'; g.fillText(it.label, px, py + ph + 48);
    g.font = 'italic 400 15px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.82)';
    wrapText(g, it.desc, pw).slice(0, 3).forEach(function (ln, li) { g.fillText(ln, px, py + ph + 76 + li * 20); });
    if (it.rec) { g.fillStyle = 'rgba(176,28,36,0.9)'; g.fillRect(px + pw - 150, py + ph + 54, 150, 1.5); spaced(g, it.rec.toUpperCase(), px + pw - 75, py + ph + 40, 8.5, '#e8d49a', 2.4); }
    g.restore();
    var playR = { x: px + pw - 150, y: H - 76, w: 150, h: 36 };
    var hovP = inRect(m, playR);
    btn(g, playR, T('JUGAR  ›', 'PLAY  ›'), hovP, true, 11);
    hintBar(g, T('← →  CATEGORÍA   ·   ↑ ↓  MODO   ·   ENTER  JUGAR   ·   ESC  VOLVER', '← →  CATEGORY   ·   ↑ ↓  MODE   ·   ENTER  PLAY   ·   ESC  BACK'));
    if (!ready) return;
    var n = tab.items.length, sel0 = UI.modeIdx, tab0 = UI.modeTab;
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) UI.modeIdx = (UI.modeIdx + 1) % n;
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) UI.modeIdx = (UI.modeIdx - 1 + n) % n;
    if (I.pressed('ArrowRight') || I.pressed('KeyD') || I.pressed('KeyE') || I.pressed('Tab')) { UI.modeTab = (UI.modeTab + 1) % tabs.length; UI.modeIdx = 0; }
    if (I.pressed('ArrowLeft') || I.pressed('KeyA') || I.pressed('KeyQ')) { UI.modeTab = (UI.modeTab - 1 + tabs.length) % tabs.length; UI.modeIdx = 0; }
    var goNow = I.pressed('Enter') || I.pressed('Space') || I.pressed('NumpadEnter');
    I.takeTaps().forEach(function (tp) {
      tabRects.forEach(function (r) { if (inRect(tp, r)) { UI.modeTab = r.i; UI.modeIdx = 0; } });
      rows.forEach(function (r) { if (inRect(tp, r)) { if (UI.modeIdx === r.i && UI.modeTab === tab0) goNow = true; UI.modeIdx = r.i; } });
      if (inRect(tp, playR) || inRect(tp, { x: px, y: py, w: pw, h: ph })) goNow = true;
    });
    if (sel0 !== UI.modeIdx || tab0 !== UI.modeTab) { D.Audio.play('click'); UI.selAt = App.time; }
    if (goNow) { var tb = modeTabs()[UI.modeTab]; D.Audio.play('glint'); tb.items[clamp(UI.modeIdx, 0, tb.items.length - 1)].act(); return; }
    if (I.pressed('Escape') || I.pressed('Backspace')) go('title');
  }



  // ---------- HOY: recompensa diaria, retos de hoy, camino del mes ----------
  function drawToday(g) {
    drawMenuBg(g, T('Hoy', 'Today'), T('MENÚ  ›  HOY', 'MENU  ›  TODAY'), App.todayFrom || 'title');
    var ls = loginState(), m = I.mouse(), k = enterK(0.08), ready = menuReady();
    g.save(); g.globalAlpha = k;
    // racha de 7 días
    spaced(g, T('RACHA DE 7 DÍAS', '7-DAY STREAK') + '  ·  ' + dayLbl(ls.idx + 1) + ' / 7', 64, 130, 9, 'rgba(244,234,214,0.6)', 4, false, 'left');
    for (var di = 0; di < 7; di++) {
      var dx = 64 + di * 112, got = di < ls.idx || (ls.claimed && di === ls.idx), cur = di === ls.idx && !ls.claimed;
      g.font = (cur ? 'italic 700 ' : '600 ') + (di === 6 ? 30 : 26) + 'px ' + D.SANS; g.fillStyle = got ? 'rgba(244,234,214,0.35)' : cur ? '#fff8ec' : 'rgba(244,234,214,0.6)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(DAILY7[di] + '', dx, 182);
      spaced(g, (di === 6 ? T('GRAN PREMIO', 'BIG PRIZE') : dayLbl(di + 1)) + '  ◈', dx + 1, 200, 7.5, 'rgba(244,234,214,0.45)', 2.4, false, 'left');
      if (got) seal(g, dx + 66, 168, 22, -0.1); if (cur) { g.fillStyle = ACC; g.fillRect(dx, 210, 30, 2); }
    }
    var clR = { x: 64, y: 226, w: 220, h: 40 }, clH = inRect(m, clR);
    if (!ls.claimed) { plate(g, clR.x, clR.y + 20, clR.w, clR.h, clH ? 'hot' : 'primary'); spaced(g, T('RECOGER  ', 'CLAIM  ') + DAILY7[ls.idx] + ' ◈', clR.x + clR.w / 2, clR.y + 20, 10, '#fff8ec', 4); }
    else spaced(g, T('VUELVE MAÑANA PARA EL DÍA ', 'COME BACK TOMORROW FOR DAY ') + ((ls.idx + 1) % 7 + 1), 64, 246, 8.5, 'rgba(244,234,214,0.5)', 3, false, 'left');
    // retos de hoy
    spaced(g, T('RETOS DE HOY  ·  +25 ◈ CADA UNO', "TODAY'S CHALLENGES  ·  +25 ◈ EACH"), 64, 300, 9, 'rgba(244,234,214,0.6)', 4, false, 'left');
    todayDch().forEach(function (c, ci) {
      var cy = 336 + ci * 34, ok = !!S.dch.done[c.id];
      g.font = (ok ? '500 ' : 'italic 600 ') + '21px ' + D.SERIF; g.fillStyle = ok ? 'rgba(244,234,214,0.4)' : '#f6ecd8'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(T(c.es, c.en) + (c.n && !ok ? '  (' + (S.dch.cnt[c.id] || 0) + '/' + c.n + ')' : ''), 92, cy);
      if (ok) { g.strokeStyle = ACC; g.lineWidth = 2; g.beginPath(); g.moveTo(66, cy); g.lineTo(72, cy + 6); g.lineTo(82, cy - 6); g.stroke(); } else { g.fillStyle = 'rgba(244,234,214,0.3)'; g.fillRect(66, cy, 14, 1.5); }
    });
    // camino del mes y bonos
    var mk = Math.floor(todayKey() / 100), md = S.month && S.month.m === mk ? S.month.days : 0, bx = W - 330;
    spaced(g, T('CAMINO DEL MES', 'MONTHLY PATH'), bx, 300, 9, 'rgba(244,234,214,0.6)', 4, false, 'left');
    g.fillStyle = 'rgba(244,234,214,0.12)'; g.fillRect(bx, 334, 260, 2); g.fillStyle = ACC; g.fillRect(bx, 334, 260 * Math.min(1, md / 21), 2);
    [[7, 50], [14, 100], [21, 150]].forEach(function (ms) { var mx2 = bx + 260 * ms[0] / 21; g.fillStyle = md >= ms[0] ? ACC : 'rgba(244,234,214,0.35)'; g.beginPath(); g.arc(mx2, 335, 4, 0, 7); g.fill(); spaced(g, ms[0] + T(' D', ' D'), mx2, 352, 7.5, 'rgba(244,234,214,0.55)', 2); spaced(g, '+' + ms[1], mx2, 366, 7.5, 'rgba(232,212,154,0.75)', 2); });
    spaced(g, md + (md === 1 ? T(' DÍA ESTE MES', ' DAY THIS MONTH') : T(' DÍAS ESTE MES', ' DAYS THIS MONTH')), bx, 318, 7.5, 'rgba(244,234,214,0.45)', 2.4, false, 'left');
    var bon = []; if (isWeekend()) bon.push(T('Fin de semana: monedas ×2', 'Weekend: coins ×2')); if (fullMoon()) bon.push(T('Luna llena: monedas ×1,5', 'Full moon: coins ×1.5'));
    g.font = 'italic 500 18px ' + D.SERIF; g.fillStyle = 'rgba(232,212,154,0.9)'; g.textAlign = 'left'; bon.forEach(function (b, bi) { g.fillText(b, bx, 402 + bi * 24); });
    if (!bon.length) { g.fillStyle = 'rgba(244,234,214,0.45)'; g.fillText(T('Sábado y domingo: monedas ×2', 'Saturday and Sunday: coins ×2'), bx, 402); }
    var wn = weekN(), wy = 448 + Math.max(0, bon.length - 1) * 24;
    spaced(g, T('RETO DE LA SEMANA', 'WEEKLY CHALLENGE') + '  ·  +' + WEEK_PAY + ' ◈', bx, wy, 9, 'rgba(244,234,214,0.6)', 4, false, 'left');
    g.font = 'italic 600 19px ' + D.SERIF; g.fillStyle = wn >= WEEK_GOAL ? 'rgba(232,212,154,0.95)' : '#f6ecd8'; g.textAlign = 'left'; g.fillText(T('Gana 15 duelos', 'Win 15 duels') + '  (' + Math.min(wn, WEEK_GOAL) + '/' + WEEK_GOAL + ')', bx, wy + 24);
    g.fillStyle = 'rgba(244,234,214,0.12)'; g.fillRect(bx, wy + 38, 260, 2); g.fillStyle = ACC; g.fillRect(bx, wy + 38, 260 * Math.min(1, wn / WEEK_GOAL), 2);
    g.restore();
    hintBar(g, ls.claimed ? T('ESC  VOLVER', 'ESC  BACK') : T('ENTER  RECOGER   ·   ESC  VOLVER', 'ENTER  CLAIM   ·   ESC  BACK'));
    if (!ready) return;
    var tap = I.takeTaps().some(function (tp) { return inRect(tp, clR); });
    if (!ls.claimed && (tap || I.pressed('Enter') || I.pressed('Space'))) claimDaily();
    if (I.pressed('Escape') || I.pressed('Backspace')) go(App.todayFrom || 'title');
  }

  function victoryFx(M, v) {
    var sc = M.scene;
    if (v === 'petals') { for (var i = 0; i < 60; i++) { var pt = sc.newPetal(true); pt.vy = (pt.vy || 20) + 30; sc.petals.push(pt); } }
    else if (v === 'crows') { (sc.birds || []).forEach(function (b) { b.fly = true; }); for (var j = 0; j < 30; j++) M.sparks.push({ x: M.f[0].x + (Math.random() - 0.5) * 400, y: G - 260 - Math.random() * 120, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 200, l: 0.9, c: 'rgba(20,16,26,' }); }
    else if (v === 'embers') { M.embers = M.embers || []; for (var k = 0; k < 70; k++) M.embers.push({ x: M.f[0].x + (Math.random() - 0.5) * 300, y: G - Math.random() * 40, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 140, l: 1.5 + Math.random() * 1.5 }); }
  }
  function openChest() {
    if (coins() < 120) { D.Audio.play('broken'); toast(T('TE FALTAN MONEDAS', 'NOT ENOUGH COINS'), T('tienes ', 'you have ') + coins() + ' · ' + T('cuesta ', 'costs ') + 120); return; }
    if (LS.confirmKey !== 'chest' || App.time - (LS.confirmAt || 0) > 4) { LS.confirmKey = 'chest'; LS.confirmAt = App.time; D.Audio.play('click'); toast(T('¿ABRIR EL COFRE?  ·  ◈ 120', 'OPEN THE CHEST?  ·  ◈ 120'), isTouchDevice() ? T('toca otra vez para confirmar', 'tap again to confirm') : T('ENTER otra vez para confirmar', 'ENTER again to confirm')); return; }
    LS.confirmKey = null; App.toasts = App.toasts.filter(function (t0) { return !/^¿/.test(t0.text); }); spendC(120);
    var pool = []; [['s', SCARVES], ['b', BLADES], ['t', TRAILS], ['o', OUTFITS], ['v', VFX], ['m', MMUSIC]].forEach(function (gp) { gp[1].forEach(function (it, i) { if (it.price && !unlocked(it, gp[0] + i)) pool.push([gp[0] + i, it]); }); });
    if (pool.length && Math.random() < 0.45) { var pick = pool[Math.floor(Math.random() * pool.length)]; S.owned = S.owned || {}; S.owned[pick[0]] = 1; D.Audio.play('taiko'); toast(T('¡DEL COFRE!  ·  ', 'FROM THE CHEST!  ·  ') + L(pick[1]).toUpperCase(), rarity(pick[1])[0]); checkSets(); }
    else { var cn = pool.length ? 60 + Math.floor(Math.random() * 191) : 40 + Math.floor(Math.random() * 121); earnC(cn); D.Audio.play('spiritFull'); toast(T('¡DEL COFRE!', 'FROM THE CHEST!'), '+' + cn + ' ◈'); }
    saveSettings();
  }
  // probador: Akari con el objeto elegido puesto, en movimiento
  var PV = { f: null, t: 0 };
  function drawFitting(g, r0, bx, by) {
    if (!PV.f) PV.f = new D.Fighter('nima', 600, 1, 0);
    var f = PV.f, k = r0.pv.k, i = r0.pv.i, pk0 = k + i;
    if (PV.key !== pk0) { PV.key = pk0; f.cosScarf = null; f.cosBlade = null; f.cosTrail = null; f.cosDeco = null; applyCos(f); }
    if (k === 's') f.cosScarf = SCARVES[i].c; else if (k === 'b') f.cosBlade = BLADES[i]; else if (k === 't') f.cosTrail = TRAILS[i].t; else if (k === 'o') f.cosDeco = OUTFITS[i].d;
    PV.t -= App.dt; var c0 = { dir: 0 }; if (PV.t <= 0) { PV.t = 1.6; c0.light = true; }
    PV.opp = PV.opp || { x: 0, C: f.C, state: 'idle' }; PV.opp.x = f.x + 120; f.update(App.dt, c0, PV.opp, titleDummy); f.x = 600; f.updateCloth(App.dt, -300);
    g.save(); g.translate(bx - 10, by + 64); g.scale(0.74, 0.74); g.translate(-600, -G); f.draw(g, 900); g.restore();
  }

  // campo de texto propio (en los portales el «prompt» del navegador suele estar bloqueado)
  function textBox(o) {
    if (typeof document === 'undefined') return;
    var old = document.getElementById('tbox'); if (old) old.remove();
    var wrap = document.createElement('div'); wrap.id = 'tbox';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:20;background:rgba(5,5,9,.78);display:flex;align-items:center;justify-content:center;font-family:Manrope,sans-serif';
    var card = document.createElement('div'); card.style.cssText = 'width:min(440px,86vw);padding:34px 40px 26px;border:none;background:radial-gradient(ellipse 60% 70% at 50% 50%,rgba(16,14,20,.95) 55%,rgba(10,9,13,0) 100%);color:#f4ead6';
    var h = document.createElement('div'); h.textContent = o.title || ''; h.style.cssText = 'font:italic 600 24px "Cormorant Garamond",Georgia,serif;margin-bottom:14px';
    var inp = document.createElement('input'); inp.type = 'text'; inp.value = o.value || ''; inp.maxLength = o.max || 64; inp.readOnly = !!o.readonly; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;font:600 16px Manrope,sans-serif;color:#fff8ec;background:rgba(255,255,255,.035);border:none;border-bottom:1px solid rgba(239,228,204,.4);outline:none';
    var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:14px';
    var mk = function (txt, pri) { var b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'padding:9px 16px;font:700 11px Manrope,sans-serif;letter-spacing:3px;color:#fff8ec;cursor:pointer;border:none;' + (pri ? 'background:linear-gradient(90deg,rgba(198,44,54,.95),rgba(160,30,40,.85) 75%,rgba(130,22,32,.4));clip-path:polygon(2% 8%,99% 0,97% 46%,100% 92%,1% 100%,0 50%)' : 'background:transparent;border-bottom:1px solid rgba(239,228,204,.3)'); return b; };
    var close = function () { if (!wrap.parentNode) return; wrap.remove(); App.textOpen = false; try { canvas.focus(); } catch (e) {} };
    var ok = function () { var v = inp.value; close(); if (o.cb && !o.readonly) o.cb(v); };
    if (!o.readonly && navigator.clipboard && navigator.clipboard.readText && o.paste) { var pb = mk(T('PEGAR', 'PASTE')); pb.onclick = function () { navigator.clipboard.readText().then(function (t) { inp.value = String(t || '').trim().slice(0, inp.maxLength); inp.focus(); }, function () {}); }; row.appendChild(pb); }
    if (o.readonly && navigator.clipboard && navigator.clipboard.writeText) { var cb0 = mk(T('COPIAR', 'COPY'), true); cb0.onclick = function () { navigator.clipboard.writeText(inp.value).then(function () { toast(T('CÓDIGO COPIADO', 'CODE COPIED')); close(); }, function () { inp.select(); }); }; row.appendChild(cb0); }
    var cn = mk(o.readonly ? T('LISTO', 'DONE') : T('CANCELAR', 'CANCEL')); cn.onclick = close; row.appendChild(cn);
    if (!o.readonly) { var okb = mk(T('ACEPTAR', 'OK'), true); okb.onclick = ok; row.appendChild(okb); }
    inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); if (o.readonly) close(); else ok(); } else if (e.key === 'Escape') { e.preventDefault(); close(); } });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown'].forEach(function (ev) { wrap.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    card.appendChild(h); card.appendChild(inp); card.appendChild(row); wrap.appendChild(card); document.body.appendChild(wrap); App.textOpen = true;
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 30);
  }

  // ---------- «Reportar un error»: cuadro propio, sin nombre ni correo; no se guarda nada del mensaje ----------
  var REPORT_URL = 'https://mirage-pro.manuchoofficial0829.workers.dev/juego/reporte';
  function canReport() { return D.Portal.name !== 'poki' && D.Portal.name !== 'crazygames' && typeof fetch === 'function'; }
  function gameVersion() { try { var sc = document.querySelector('script[src*="game.js"]'), m = sc && /[?&]v=(\d+)/.exec(sc.getAttribute('src')); return ('1.0' + (m ? ' (' + m[1] + ')' : '')).slice(0, 20); } catch (e) { return '1.0'; } }
  function deviceInfo() {
    var ua = navigator.userAgent || '', os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Otro';
    var br = 'Otro', m;
    if ((m = /Edg\/(\d+)/.exec(ua))) br = 'Edge ' + m[1]; else if ((m = /SamsungBrowser\/(\d+)/.exec(ua))) br = 'Samsung ' + m[1]; else if ((m = /OPR\/(\d+)/.exec(ua))) br = 'Opera ' + m[1]; else if ((m = /Firefox\/(\d+)/.exec(ua))) br = 'Firefox ' + m[1]; else if ((m = /(?:Chrome|CriOS)\/(\d+)/.exec(ua))) br = 'Chrome ' + m[1]; else if ((m = /Version\/(\d+).*Safari/.exec(ua))) br = 'Safari ' + m[1];
    return (os + ' · ' + br + ' · ' + window.innerWidth + 'x' + window.innerHeight + ' · ' + (isTouchDevice() ? 'táctil' : 'teclado') + ' · gfx ' + S.gfx).slice(0, 200);
  }
  function whereAmI() {
    var M = App.M, RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    if (App.screen === 'fight' && M) { if (App.run) return ('Modo ' + App.run.type).slice(0, 80); if (M.mode === 'story') return ('Cap. ' + (RN[M.ch] || M.ch) + ' · duelo ' + ((M.opts.lv || 0) + 1)).slice(0, 80); return (M.opts.online ? 'Duelo en línea' : 'Duelo').slice(0, 80); }
    var nm = { title: 'Menú', settings: 'Ajustes', modes: 'Modos', chapters: 'Historia', levels: 'Mapa del capítulo', extras: 'Extras', armory: 'Tienda', profile: 'Perfil', today: 'Hoy', vs: 'Duelo', online: 'En línea' }[App.screen];
    return (nm || App.screen || 'Menú').slice(0, 80);
  }
  function openReport() {
    if (!canReport() || typeof document === 'undefined') return;
    if (App.screen === 'fight' && App.M && !App.overlay && App.M.phase === 'fight' && !App.M.opts.online) openOverlay('pause');
    var old = document.getElementById('tbox'); if (old) old.remove();
    var wrap = document.createElement('div'); wrap.id = 'tbox';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:20;background:rgba(5,5,9,.8);display:flex;align-items:center;justify-content:center;font-family:Manrope,sans-serif';
    var card = document.createElement('div'); card.style.cssText = 'width:min(480px,88vw);padding:34px 40px 26px;border:none;background:radial-gradient(ellipse 60% 70% at 50% 50%,rgba(16,14,20,.95) 55%,rgba(10,9,13,0) 100%);color:#f4ead6';
    var h = document.createElement('div'); h.textContent = T('Reportar un error', 'Report a bug'); h.style.cssText = 'font:italic 600 26px "Cormorant Garamond",Georgia,serif';
    var bar = document.createElement('div'); bar.style.cssText = 'width:30px;height:1.5px;background:#c42d38;margin:6px 0 10px';
    var p = document.createElement('div'); p.textContent = T('Cuéntanos qué pasó. No pedimos tu nombre ni tu correo.', "Tell us what happened. We don't ask for your name or email."); p.style.cssText = 'font:italic 500 16px "Cormorant Garamond",Georgia,serif;color:rgba(244,234,214,.75);margin-bottom:12px';
    var ta = document.createElement('textarea'); ta.maxLength = 1000; ta.rows = 5; ta.spellcheck = true;
    ta.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;font:500 15px Manrope,sans-serif;color:#fff8ec;background:rgba(255,255,255,.035);border:none;border-bottom:1px solid rgba(239,228,204,.4);outline:none;resize:vertical';
    var info = document.createElement('div'); info.style.cssText = 'display:flex;justify-content:space-between;margin-top:6px;font:600 11px Manrope,sans-serif;letter-spacing:1px;color:rgba(244,234,214,.5)';
    var msg = document.createElement('span'), cnt = document.createElement('span'); cnt.textContent = '0 / 1000'; info.appendChild(msg); info.appendChild(cnt);
    var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:14px';
    var mk = function (txt, pri) { var b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'padding:9px 16px;font:700 11px Manrope,sans-serif;letter-spacing:3px;color:#fff8ec;cursor:pointer;border:none;' + (pri ? 'background:linear-gradient(90deg,rgba(198,44,54,.95),rgba(160,30,40,.85) 75%,rgba(130,22,32,.4));clip-path:polygon(2% 8%,99% 0,97% 46%,100% 92%,1% 100%,0 50%)' : 'background:transparent;border-bottom:1px solid rgba(239,228,204,.3)'); return b; };
    var close = function () { if (!wrap.parentNode) return; wrap.remove(); App.textOpen = false; try { canvas.focus(); } catch (e) {} };
    var cn = mk(T('CANCELAR', 'CANCEL')), sb = mk(T('ENVIAR', 'SEND'), true), busy = false;
    ta.addEventListener('input', function () { cnt.textContent = ta.value.length + ' / 1000'; });
    cn.onclick = close;
    sb.onclick = function () {
      if (busy) return; var t = ta.value.trim();
      if (t.length < 3) { msg.textContent = T('Escribe al menos 3 letras.', 'Write at least 3 characters.'); return; }
      busy = true; sb.textContent = T('ENVIANDO…', 'SENDING…'); msg.textContent = '';
      var body = JSON.stringify({ j: 'shadow-katana', t: t.slice(0, 1000), v: gameVersion(), d: deviceInfo(), l: String(curLang() || 'es').slice(0, 10), n: whereAmI() });
      fetch(REPORT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, credentials: 'omit', mode: 'cors', cache: 'no-store' }).then(function (r) {
        busy = false; sb.textContent = T('ENVIAR', 'SEND');
        if (r.ok) { close(); toast(T('¡Gracias! Lo vamos a revisar.', 'Thanks! We\'ll look into it.')); }
        else if (r.status === 429) msg.textContent = T('Espera un minuto antes de mandar otro.', 'Wait a minute before sending another.');
        else msg.textContent = T('No se pudo enviar. Revisa tu internet e inténtalo otra vez.', 'Could not send. Check your internet and try again.');
      }, function () { busy = false; sb.textContent = T('ENVIAR', 'SEND'); msg.textContent = T('No se pudo enviar. Revisa tu internet e inténtalo otra vez.', 'Could not send. Check your internet and try again.'); });
    };
    ta.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Enter' && !e.shiftKey && isTouchDevice()) { e.preventDefault(); sb.onclick(); } });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown'].forEach(function (ev) { wrap.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    row.appendChild(cn); row.appendChild(sb);
    // celular: el teclado tapa casi todo en horizontal. Con el foco, el cuadro se compacta, sube y se ajusta al alto visible; la tecla verde (Enter) envía
    if (isTouchDevice()) {
      ta.setAttribute('enterkeyhint', 'send');
      var vv = window.visualViewport, fitVV = function () { if (!vv || !wrap.parentNode) return; wrap.style.inset = 'auto'; wrap.style.left = '0'; wrap.style.right = '0'; wrap.style.top = vv.offsetTop + 'px'; wrap.style.height = vv.height + 'px'; };
      var compact = function (on) { [h, bar, p].forEach(function (el) { el.style.display = on ? 'none' : ''; }); ta.rows = on ? 2 : 5; card.style.padding = on ? '6px 18px 4px' : '34px 40px 26px'; wrap.style.alignItems = on ? 'flex-start' : 'center'; info.style.marginTop = on ? '2px' : '6px'; row.style.marginTop = on ? '4px' : '14px'; fitVV(); };
      ta.addEventListener('focus', function () { compact(true); });
      ta.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== ta) compact(false); }, 120); });
      if (vv) { vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); var close0 = close; close = function () { vv.removeEventListener('resize', fitVV); vv.removeEventListener('scroll', fitVV); close0(); }; cn.onclick = close; }
    }
    [h, bar, p, ta, info, row].forEach(function (el) { card.appendChild(el); }); wrap.appendChild(card); document.body.appendChild(wrap); App.textOpen = true;
    setTimeout(function () { try { ta.focus(); } catch (e) {} }, 30);
  }
  // ---------- PERFIL: nombre, sello, rango, tiempo jugado, luchador favorito ----------
  var PF = { row: 0, col: 0 };
  function myName() { if (S.pname) return S.pname; var id = D.Lobby && D.Lobby.devId; return id ? swordName(id) : T('Espadachín', 'Swordfighter'); }
  function favFighter() { var u = S.favs || {}, best = null, bn = 0; for (var k in u) if (u[k] > bn && D.CHARS[k]) { bn = u[k]; best = k; } return best ? D.CHARS[best].name : '—'; }
  function fmtTime(sec) { sec = Math.floor(sec || 0); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? h + ' h ' + m + ' min' : m + ' min'; }
  function renameMe() { textBox({ title: T('Tu nombre de espadachín', 'Your swordfighter name'), value: S.pname || '', max: 16, cb: function (v) { try { v = String(v).normalize('NFC').replace(/[\p{C}\p{M}]/gu, ''); } catch (e) { v = String(v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ''); } v = Array.from(v.replace(/[<>]/g, '').trim()).slice(0, 16).join(''); S.pname = v || null; saveSettings(); } }); }
  function drawProfile(g) {
    drawMenuBg(g, T('Perfil', 'Profile'), T('MENÚ  ›  EXTRAS  ›  PERFIL', 'MENU  ›  EXTRAS  ›  PROFILE'), 'extras');
    var m = I.mouse(), ready = menuReady(), k = enterK(0.08), hits = [];
    g.save(); g.globalAlpha = k;
    // retrato: tu luchador favorito en tinta, detrás del sello
    var favId = (function () { var u = S.favs || {}, b = 'nima', bn = 0; for (var kf in u) if (u[kf] > bn && D.CHARS[kf]) { bn = u[kf]; b = kf; } return b; })();
    var pf = artFig('pf', favId, [favId, 600, 1, 1]); pf.update(App.dt, { dir: 0 }, pf, titleDummy); pf.x = 600; pf.face = 1; if (pf.updateCloth) pf.updateCloth(App.dt, -350);
    g.save(); g.translate(170, 300); g.scale(0.95, 0.95); g.translate(-600, -G); pf.draw(g, 900); g.restore();
    g.fillStyle = 'rgba(239,228,204,0.12)'; g.fillRect(90, 301, 170, 1);
    g.save(); g.font = '230px ' + D.BRUSH; g.fillStyle = 'rgba(244,234,214,0.045)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SEAL_KANJI[S.sealId | 0], 180, 236); g.restore();
    seal(g, 252, 276, 52, -0.1);
    var nmS = 30; g.font = 'italic 600 30px ' + D.SERIF; var nmW = g.measureText(myName()).width; if (nmW > 270) nmS = Math.max(16, Math.floor(30 * 270 / nmW)); goldText(g, myName(), 180, 338, nmS, { align: 'center', weight: 'italic 600', blur: 8 });
    g.fillStyle = ACC; g.globalAlpha *= 0.8; g.fillRect(166, 354, 28, 1.5); g.globalAlpha = k;
    serif(g, quoteL(myTitle()), 180, 374, 15, 'rgba(232,212,154,0.9)', true);
    spaced(g, T('RANGO ', 'RANK ') + L(RANKS[rankIdx()]).toUpperCase() + '  ·  ' + honor() + T(' HONOR', ' HONOR'), 180, 396, 8.5, 'rgba(244,234,214,0.6)', 3);
    var nmR = { x: 100, y: 408, w: 160, h: 28 }, nmOn = PF.row === 2; hits.push({ r: nmR, row: 2, col: 0 });
    spaced(g, T('CAMBIAR NOMBRE', 'RENAME'), 180, 422, 8.5, nmOn || inRect(m, nmR) ? '#fff8ec' : 'rgba(244,234,214,0.5)', 3); if (nmOn) { g.fillStyle = ACC; g.fillRect(160, 434, 40, 1.5); }
    var st = [[fmtTime(S.playT), T('TIEMPO JUGADO', 'TIME PLAYED')], [S.stats.wins || 0, T('VICTORIAS', 'WINS')], [S.stats.fights || 0, T('DUELOS', 'DUELS')], [S.bestStreak || 0, T('MEJOR RACHA', 'BEST STREAK')], [favFighter(), T('FAVORITO', 'FAVORITE')], [coins() + ' ◈', T('MONEDAS', 'COINS')]];
    st.forEach(function (it, i) { var sx = 360 + (i % 3) * 190, sy = 150 + Math.floor(i / 3) * 70; g.font = '600 24px ' + D.SANS; g.fillStyle = '#f6ecd8'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(String(it[0]), sx, sy); spaced(g, it[1], sx + 1, sy + 18, 8, 'rgba(244,234,214,0.45)', 2.8, false, 'left'); });
    // sello
    spaced(g, T('SELLO', 'SEAL'), 360, 296, 9, PF.row === 0 ? '#fff8ec' : 'rgba(244,234,214,0.55)', 4, false, 'left');
    for (var si = 0; si < 5; si++) { var ok = honor() >= SEAL_REQ[si], sx2 = 380 + si * 74, sel = (S.sealId | 0) === si, foc = PF.row === 0 && PF.col === si, r0 = { x: sx2 - 30, y: 312, w: 60, h: 70 }; hits.push({ r: r0, row: 0, col: si });
      g.save(); g.globalAlpha *= ok ? (sel || foc ? 1 : 0.8) : 0.28; seal(g, sx2, 336, sel ? 40 : foc ? 37 : 34, sel ? -0.08 : -0.04, si); g.restore();
      spacedFit(g, ok ? T(SEAL_NAMES[si][0], SEAL_NAMES[si][1]).toUpperCase() : SEAL_REQ[si] + T(' HONOR', ' HONOR'), sx2, 372, 7, ok ? (sel || foc ? 'rgba(255,248,236,0.85)' : 'rgba(244,234,214,0.45)') : 'rgba(244,234,214,0.35)', 1.8, 66);   // cabe en su sello (en francés se pisaban)
      if (sel) { g.fillStyle = ACC; g.fillRect(sx2 - 12, 380, 24, 2); } else if (foc) { g.fillStyle = 'rgba(244,234,214,0.55)'; g.fillRect(sx2 - 8, 380, 16, 1); } }
    // color del menú
    spaced(g, T('COLOR DEL MENÚ', 'MENU COLOR'), 360, 410, 9, PF.row === 1 ? '#fff8ec' : 'rgba(244,234,214,0.55)', 4, false, 'left');
    UI_THEMES.forEach(function (th, ti) { var ok = !th.need || th.need(), tx = 396 + ti * 130, sel = (S.uiTheme | 0) === ti, foc = PF.row === 1 && PF.col === ti, r1 = { x: tx - 40, y: 424, w: 120, h: 56 }; hits.push({ r: r1, row: 1, col: ti });
      g.save(); g.globalAlpha *= ok ? 1 : 0.35; g.fillStyle = th.c; g.beginPath(); g.arc(tx, 446, sel ? 12 : 10, 0, 7); g.fill(); if (sel) { g.strokeStyle = '#f6ecd8'; g.lineWidth = 1.5; g.beginPath(); g.arc(tx, 446, 16, 0, 7); g.stroke(); } g.restore();
      g.font = 'italic 600 17px ' + D.SERIF; g.fillStyle = ok ? (sel || foc ? '#fff8ec' : 'rgba(244,234,214,0.6)') : 'rgba(244,234,214,0.35)'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(T(th.es, th.en), tx + 24, 444);
      if (!ok) spaced(g, T(th.hes, th.hen).toUpperCase(), tx + 25, 462, 7, 'rgba(244,234,214,0.4)', 1.5, false, 'left');
      if (foc) { g.fillStyle = 'rgba(244,234,214,0.5)'; g.fillRect(tx - 12, 470, 24, 1); } });
    g.restore();
    hintBar(g, T('↑ ↓  FILA   ·   ← →  ELEGIR   ·   ENTER  USAR   ·   ESC  VOLVER', '↑ ↓  ROW   ·   ← →  PICK   ·   ENTER  USE   ·   ESC  BACK'));
    if (!ready) return;
    var maxC = [4, UI_THEMES.length - 1, 0];
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) { PF.row = (PF.row + 1) % 3; PF.col = PF.row === 0 ? S.sealId | 0 : PF.row === 1 ? S.uiTheme | 0 : 0; D.Audio.play('click'); }
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) { PF.row = (PF.row + 2) % 3; PF.col = PF.row === 0 ? S.sealId | 0 : PF.row === 1 ? S.uiTheme | 0 : 0; D.Audio.play('click'); }
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) { PF.col = Math.min(maxC[PF.row], PF.col + 1); D.Audio.play('click'); }
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) { PF.col = Math.max(0, PF.col - 1); D.Audio.play('click'); }
    var use = I.pressed('Enter') || I.pressed('Space');
    I.takeTaps().forEach(function (tp) { hits.forEach(function (h) { if (inRect(tp, h.r)) { PF.row = h.row; PF.col = h.col; use = true; } }); });
    if (use) {
      if (PF.row === 0) { if (honor() >= SEAL_REQ[PF.col]) { S.sealId = PF.col; saveSettings(); D.Audio.play('taiko'); } else { D.Audio.play('armor'); toast(T('SELLO BLOQUEADO', 'SEAL LOCKED'), T('necesitas ', 'you need ') + SEAL_REQ[PF.col] + T(' de honor', ' honor')); } }
      else if (PF.row === 1) { var th = UI_THEMES[PF.col]; if (!th.need || th.need()) { S.uiTheme = PF.col; applyTheme(); saveSettings(); D.Audio.play('glint'); } else { D.Audio.play('armor'); toast(T('COLOR BLOQUEADO', 'COLOR LOCKED'), T(th.hes, th.hen)); } }
      else renameMe();
    }
    if (I.pressed('Escape') || I.pressed('Backspace')) go('extras');
  }
  // ---------- EXTRAS: cuadrícula de tarjetas con progreso ----------
  function extraCards() {
    var met = Object.keys(S.met || {}).length, unl = SCARVES.filter(function (c, i) { return unlocked(c, 's' + i); }).length + BLADES.filter(function (b, i) { return unlocked(b, 'b' + i); }).length + TRAILS.filter(function (t, i) { return unlocked(t, 't' + i); }).length, tot = SCARVES.length + BLADES.length + TRAILS.length;
    var beaten = CHAPTERS.filter(function (c) { return S.beaten && S.beaten[c.rival]; }).length, phn = (PH_LIST || (PH_LIST = loadPhotos())).length;
    return [
      { icon: 'moon', label: T('Perfil', 'Profile'), sub: myName(), act: function () { PF.row = 0; go('profile'); } },
      { icon: 'mask', label: T('Galería', 'Gallery'), sub: T('rivales', 'rivals'), n: met, of: GAL_LIST.length, act: function () { go('gallery'); } },
      { icon: 'seal', label: T('Logros', 'Achievements'), n: Object.keys(S.ach).length, of: ACH.length, act: function () { LS.idx = 0; go('achievements'); } },
      { icon: 'swords', label: T('Retos', 'Challenges'), n: Object.keys(S.chal).length, of: CHAL.length, act: function () { LS.idx = 0; go('challenges'); } },
      { icon: 'armory', label: T('Tienda', 'Shop') + '  ◈' + coins(), n: unl, of: tot, act: function () { LS.idx = 0; go('armory'); } },
      { icon: 'book', label: T('Técnicas', 'Techniques'), n: Object.keys(S.techs || {}).length, of: TECHS_LIST().length, act: function () { LS.idx = 0; go('techs'); } },
      { icon: 'scroll', label: T('Pergamino', 'Scroll'), n: beaten, of: CHAPTERS.length, act: function () { LS.idx = 0; go('scroll'); } },
      { icon: 'stats', label: T('Estadísticas', 'Statistics'), sub: (S.stats.wins || 0) + ((S.stats.wins || 0) === 1 ? T(' victoria', ' win') : T(' victorias', ' wins')), act: function () { LS.idx = 0; go('stats'); } },
      { icon: 'crown', label: T('Récords', 'Records'), sub: T('mejor racha ', 'best streak ') + (S.bestStreak || 0), act: function () { LS.idx = 0; go('records'); } },
      { icon: 'photo', label: T('Fotos', 'Photos'), n: phn, of: 6, newT: (PH_LIST && PH_LIST[0] && PH_LIST[0].d) || 0, act: function () { PHS.idx = 0; PHS.big = false; go('photos'); } },
      { icon: 'brush', label: T('Créditos', 'Credits'), locked: !S.done, sub: S.done ? T('gracias por jugar', 'thanks for playing') : T('termina la historia', 'finish the story'), act: function () { CRED.t = 0; CRED.stop = 0; App.credFrom = 'extras'; go('credits'); } }
    ];
  }
  function drawExtrasScreen(g) {
    var cards = extraCards(); UI.exIdx = clamp(UI.exIdx, 0, cards.length - 1);
    // punto rojo en lo que ganaste desde la última vez que lo abriste
    if (!S.exSeen) { S.exSeen = {}; cards.forEach(function (c0) { if (c0.n !== undefined) S.exSeen[c0.icon] = c0.n; }); }
    drawMenuBg(g, T('Extras', 'Extras'), T('MENÚ  ›  EXTRAS', 'MENU  ›  EXTRAS'), 'title');
    var cols = 5, cw = 152, ch = 168, gx = 16, x0 = (W - (cols * cw + (cols - 1) * gx)) / 2, y0 = 118, m = I.mouse(), ready = menuReady(), rects = [];
    var rowsN = Math.ceil(cards.length / cols), maxS = Math.max(0, y0 + rowsN * (ch + 20) - (H - 34)), selRow = Math.floor(UI.exIdx / cols);
    if (UI.exSel !== UI.exIdx) { UI.exSel = UI.exIdx; var syT = y0 + selRow * (ch + 20); if (syT - (UI.exScroll || 0) < y0) UI.exScrollT = syT - y0; else if (syT + ch - (UI.exScroll || 0) > H - 34) UI.exScrollT = syT + ch - (H - 34); }
    var sc0 = UI.exScroll || 0, sc1 = dragScroll('extras', sc0, maxS);
    if (sc1 !== sc0) UI.exScrollT = undefined;
    if (UI.exScrollT !== undefined) { sc1 = sc0 + (clamp(UI.exScrollT, 0, maxS) - sc0) * Math.min(1, App.dt * 12); if (Math.abs(sc1 - UI.exScrollT) < 0.5) UI.exScrollT = undefined; }
    UI.exScroll = sc1;
    g.save(); g.beginPath(); g.rect(0, y0 - 14, W, H - 26 - (y0 - 14)); g.clip(); g.translate(0, -UI.exScroll);
    cards.forEach(function (c, i) {
      var col = i % cols, row = Math.floor(i / cols), x = x0 + col * (cw + gx), y = y0 + row * (ch + 20), on = i === UI.exIdx;
      var k = enterK(0.06 + i * 0.035), r = { x: x, y: y, w: cw, h: ch, i: i }; rects.push(r);
      if (ready && m && App.mouseMoved && inRect(m, { x: r.x, y: r.y - (UI.exScroll || 0), w: r.w, h: r.h }) && !on) { UI.exIdx = i; D.Audio.play('click'); UI.selAt = App.time; }
      var lift = on ? -6 * ease((App.time - (UI.selAt || 0)) / 0.2) : 0;
      g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 26 + lift);
      if (on) { var hzg = g.createRadialGradient(x + cw / 2, y + 70, 4, x + cw / 2, y + 70, cw * 0.75); hzg.addColorStop(0, 'rgba(255,245,230,0.09)'); hzg.addColorStop(1, 'rgba(255,245,230,0)'); g.fillStyle = hzg; g.fillRect(x - 20, y - 10, cw + 40, ch + 20); g.fillStyle = ACC; g.fillRect(x + cw / 2 - 16, y + 132, 32, 2); }
      if (on) { g.save(); g.globalAlpha *= 0.25; g.fillStyle = D.CRIMSON; g.beginPath(); g.arc(x + cw / 2, y + 66, 38, 0, 7); g.fill(); g.restore(); }
      var EXK = { moon: '己', mask: '面', seal: '印', swords: '試', armory: '店', book: '技', scroll: '巻', stats: '数', crown: '冠', photo: '写', brush: '筆', lock: '封' }, exk = EXK[c.locked ? 'lock' : c.icon];
      if (exk) { g.save(); g.font = (on ? 62 : 54) + 'px ' + D.BRUSH; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c.locked ? 'rgba(239,228,204,0.28)' : on ? '#fff6e6' : 'rgba(239,228,204,0.82)'; if (on && !c.locked) { g.shadowColor = 'rgba(176,28,36,0.55)'; g.shadowBlur = 18; } g.fillText(exk, x + cw / 2, y + 64); g.restore(); }
      else inkIcon(g, c.locked ? 'lock' : c.icon, x + cw / 2, y + 66, on ? 50 : 44, c.locked ? 'rgba(239,228,204,0.35)' : (on ? '#fff6e6' : D.BONE));
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 600 ' + (c.label.length > 12 ? 16 : 18) + 'px ' + D.SERIF; g.fillStyle = c.locked ? 'rgba(239,228,204,0.4)' : '#fff6e6';
      g.fillText(c.label, x + cw / 2, y + 116);
      if (c.newT ? c.newT > (S.exSeen.photoT || 0) : (c.n !== undefined && c.n > (S.exSeen[c.icon] || 0))) { g.fillStyle = ACC; g.beginPath(); g.arc(x + cw - 24, y + 24, 4.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x + cw - 24, y + 24, 1.6, 0, 7); g.fill(); }
      if (c.of) {
        var p = clamp(c.n / c.of, 0, 1);
        g.fillStyle = 'rgba(239,228,204,0.1)'; g.fillRect(x + 22, y + 141, cw - 44, 1); g.fillStyle = p >= 1 ? GOLD : ACC; g.fillRect(x + 22, y + 140, (cw - 44) * p, 2.5); 
        spaced(g, c.n + ' / ' + c.of, x + cw / 2, y + 154, 8, 'rgba(239,228,204,0.6)', 2);
      } else if (c.sub) spacedFit(g, c.sub.toUpperCase(), x + cw / 2, y + 146, 7.5, 'rgba(239,228,204,0.55)', 1.8, cw - 18);
      g.restore();
    });
    g.restore();
    // las cajas se tocan donde se ven (con el desplazamiento aplicado)
    rects.forEach(function (r) { r.y -= UI.exScroll; });
    if (maxS > 0) { var thumbH = Math.max(30, (H - 160) * (H - 160) / (H - 160 + maxS)), thumbY = y0 + (H - 160 - thumbH) * (UI.exScroll / maxS); g.fillStyle = 'rgba(239,228,204,0.12)'; g.fillRect(W - 14, y0, 3, H - 160); g.fillStyle = 'rgba(239,228,204,0.55)'; g.fillRect(W - 14, thumbY, 3, thumbH); }
    hintBar(g, T('← → ↑ ↓  ELEGIR   ·   ENTER  ABRIR   ·   ESC  VOLVER', '← → ↑ ↓  SELECT   ·   ENTER  OPEN   ·   ESC  BACK'));
    if (!ready) return;
    var i0 = UI.exIdx, n = cards.length;
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) UI.exIdx = (UI.exIdx + 1) % n;
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) UI.exIdx = (UI.exIdx - 1 + n) % n;
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) UI.exIdx = (UI.exIdx + cols) % n;
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) UI.exIdx = (UI.exIdx - cols + n) % n;
    var goNow = I.pressed('Enter') || I.pressed('Space');
    I.takeTaps().forEach(function (tp) { rects.forEach(function (r) { if (inRect(tp, r)) { goNow = true; UI.exIdx = r.i; } }); });
    if (i0 !== UI.exIdx) { D.Audio.play('click'); UI.selAt = App.time; }
    if (goNow) { var c = cards[UI.exIdx]; if (c.n !== undefined) S.exSeen[c.icon] = c.n; if (c.newT) S.exSeen.photoT = c.newT; if (c.locked) { D.Audio.play('broken'); toast(c.label.toUpperCase(), c.sub); } else { D.Audio.play('glint'); c.act(); } return; }
    if (I.pressed('Escape') || I.pressed('Backspace')) go('title');
  }

  // ---------- AJUSTES por pestañas, con interruptores y deslizadores ----------
  function setTabs() { return setTabs0().filter(Boolean).map(function (t) { t.rows = t.rows.filter(Boolean); return t; }); }
  function setTabs0() {
    var diffInfo = [T('Rivales lentos y perdonan errores. Para aprender sin frustrarse.', 'Slow, forgiving rivals. To learn without frustration.'),
      T('El duelo como fue pensado: rápido, justo y exigente.', 'The duel as intended: fast, fair and demanding.'),
      T('Rivales que leen tus costumbres y castigan cada error.', 'Rivals that read your habits and punish every mistake.')];
    return [
      { name: T('Juego', 'Game'), rows: [
        { type: 'seg', label: T('Dificultad', 'Difficulty'), opts: DIFFS.map(function (d) { return L(d); }), get: function () { return S.diff; }, set: function (v) { S.diff = v; S.diffChosen = true; }, info: function () { return diffInfo[S.diff]; } },
        D.Portal.name === 'poki' ? null : { type: 'sw', label: T('Sangre y cortes', 'Blood and severing'), desc: T('el remate parte al rival', 'finishers cut the rival apart'), get: function () { return goreOn(); }, set: function (v) { setGore(v); } },
        { type: 'sw', label: T('Vibración', 'Vibration'), desc: T('en el mando y en el celular', 'on controllers and phones'), get: function () { return !S.noRumble; }, set: function (v) { S.noRumble = !v; } },
        isTouchDevice() ? null : { type: 'sw', label: T('Teclas en el duelo', 'Keys during duels'), desc: T('la barra de ayuda de abajo (se oculta sola tras 3 victorias)', 'the help bar at the bottom (hides itself after 3 wins)'), get: function () { return keyBarOn(); }, set: function (v) { S.keyHints = !!v; } },
        { type: 'sw', label: T('Números de daño', 'Damage numbers'), desc: T('las cifras que saltan con cada golpe', 'the numbers that pop on every hit'), get: function () { return !!S.dmgNums; }, set: function (v) { S.dmgNums = !!v; } },
        { type: 'sw', label: T('Repetición del golpe final', 'Final blow replay'), desc: T('el último corte otra vez, en cámara lenta', 'the last cut again, in slow motion'), get: function () { return !S.noReplay; }, set: function (v) { S.noReplay = !v; } }
      ] },
      { name: T('Sonido', 'Sound'), rows: [
        { type: 'sw', label: T('Sonido', 'Sound'), desc: T('apaga o prende todo el audio', 'turn all audio on or off'), get: function () { return D.Audio.on; }, set: function (v) { if (v !== D.Audio.on) D.Audio.toggle(); } },
        { type: 'sl', label: T('Efectos', 'Effects'), desc: T('acero, golpes y pasos', 'steel, hits and steps'), get: function () { return S.volSfx === undefined ? 1 : S.volSfx; }, set: function (v) { S.volSfx = v; D.Audio.setVol(v); } },
        { type: 'sl', label: T('Ambiente', 'Ambience'), desc: T('viento, lluvia, grillos y fuego', 'wind, rain, crickets and fire'), get: function () { return S.volAmb === undefined ? 1 : S.volAmb; }, set: function (v) { S.volAmb = v; if (D.Audio.setAmb) D.Audio.setAmb(v); } },
        { type: 'sw', label: T('Latido con poca vida', 'Heartbeat at low health'), desc: T('el corazón suena cuando estás por caer', 'your heart pounds when you are about to fall'), get: function () { return !S.noHeart; }, set: function (v) { S.noHeart = !v; } },
        { type: 'sl', label: T('Música', 'Music'), desc: T('tambores, flauta y cuerdas', 'drums, flute and strings'), get: function () { return D.Music.on ? (S.volMusic === undefined ? 1 : S.volMusic) : 0; }, set: function (v) { S.volMusic = v; if ((v > 0) !== D.Music.on) D.Music.toggle(); D.Music.setVol(v); } }
      ] },
      { name: T('Imagen', 'Display'), rows: [
        { type: 'seg', label: T('Gráficos', 'Graphics') + (S.autoFx || (S.autoGfx && !S.gfxManual) ? (S.gfx === 1 && !S.autoFx ? T(' · auto (medio)', ' · auto (medium)') : T(' · auto (bajo)', ' · auto (low)')) : ''), opts: [T('Bajo', 'Low'), T('Medio', 'Medium'), T('Alto', 'High')], get: function () { return S.gfx; }, set: function (v) { S.gfx = v; S.autoFx = false; S.gfxManual = 1; S.lowFx = v < 2; resize(); }, info: function () { return [T('Lo más liviano: para celulares de 1 GB de RAM y equipos muy viejos.', 'Lightest: for 1 GB RAM phones and very old computers.'), T('Buen equilibrio: casi todo el detalle, más fluido en celulares.', 'Balanced: most of the detail, smoother on phones.'), T('Lo máximo: toda la resolución, luz, lluvia, niebla y reflejos.', 'Maximum: full resolution, light, rain, mist and reflections.')][S.gfx]; } },
        { type: 'seg', label: T('Cuadros por segundo', 'Frames per second'), opts: ['30', '60', '120', T('Sin límite', 'Unlimited')], get: function () { return [30, 60, 120, 0].indexOf(S.fps); }, set: function (v) { S.fps = [30, 60, 120, 0][v]; App.qw = null; }, info: function () { return [T('Ahorra batería y calor en celulares viejos.', 'Saves battery and heat on old phones.'), T('Fluido y estable: lo recomendado.', 'Smooth and steady: recommended.'), T('Para pantallas de 120 Hz.', 'For 120 Hz screens.'), T('Lo que dé tu pantalla y tu equipo.', 'As fast as your screen and device allow.')][[30, 60, 120, 0].indexOf(S.fps)]; } },
        { type: 'seg', label: T('Velocidad del juego', 'Game speed'), opts: [T('Normal', 'Normal'), T('Lenta', 'Slow')], get: function () { return S.slowGame ? 1 : 0; }, set: function (v) { S.slowGame = v === 1; }, info: function () { return S.slowGame ? T('85 %: para aprender los tiempos (no aplica en línea)', '85%: to learn the timing (not online)') : T('la velocidad original del duelo', 'the original duel speed'); } },
        { type: 'sw', label: T('Mostrar FPS', 'Show FPS'), desc: T('cuadros por segundo en una esquina', 'frames per second in a corner'), get: function () { return !!S.showFps; }, set: function (v) { S.showFps = v; } },
        FRAMED || !(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) ? null : { type: 'sw', label: T('Pantalla completa', 'Fullscreen'), desc: T('ocupa toda la pantalla', 'fill the whole screen'), get: function () { return !!document.fullscreenElement; }, set: function (v) { S.noAutoFs = !v; try { var pr = v ? document.documentElement.requestFullscreen() : document.exitFullscreen(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} } }
      ] },
      { name: T('Accesibilidad', 'Accessibility'), rows: [
        { type: 'sw', label: T('Texto grande', 'Large text'), desc: T('letras pequeñas más fáciles de leer', 'small lettering easier to read'), get: function () { return !!S.bigText; }, set: function (v) { S.bigText = v; SP_W.clear(); } },
        { type: 'sw', label: T('Colores para daltonismo', 'Color-blind colors'), desc: T('cambia el carmesí por un naranja que se distingue mejor', 'swaps crimson for an orange that stands out better'), get: function () { return !!S.cb; }, set: function (v) { S.cb = !!v; applyTheme(); } },
        { type: 'sw', label: T('Destellos', 'Flashes'), desc: T('apágalos si te molestan las luces', 'turn off if flashing light bothers you'), get: function () { return !S.noFlash; }, set: function (v) { S.noFlash = !v; } },
        { type: 'sw', label: T('Movimiento de cámara', 'Camera motion'), desc: T('sacudidas e inclinación en los golpes', 'shake and tilt on hits'), get: function () { return !S.calm; }, set: function (v) { S.calm = !v; } },
        { type: 'sw', label: T('Alto contraste', 'High contrast'), desc: T('siluetas más claras sobre fondos oscuros', 'clearer silhouettes on dark backgrounds'), get: function () { return !!S.contrast; }, set: function (v) { S.contrast = v; } },
        { type: 'sw', label: T('Avisos con forma', 'Shape cues'), desc: T('un «!» sobre ataques imbloqueables (daltonismo)', 'a "!" above unblockable attacks (color blindness)'), get: function () { return S.cues !== false; }, set: function (v) { S.cues = v; } }
      ] },
      canReport() ? { name: T('Ayuda', 'Help'), rows: [
        { type: 'btn', label: T('Reportar un error', 'Report a bug'), desc: T('mándanos un problema que encontraste', 'send us a problem you found'), act: function () { openReport(); } }
      ] } : null,
      { name: T('Idioma', 'Language'), lang: true, rows: ['es', 'en', 'pt', 'fr', 'de', 'ja'].map(function (k) { return { type: 'lang', key: k }; }) },
      isTouchDevice() ? { name: T('Controles', 'Controls'), touchPreview: false, rows: [
        { type: 'seg', label: T('Celular: lado para moverse', 'Phone: move side'), opts: [T('Izquierda', 'Left'), T('Derecha', 'Right')], get: function () { return S.touchSwap ? 1 : 0; }, set: function (v) { S.touchSwap = v === 1; S.touchLayout = null; layoutTouch(); }, info: function () { return S.touchSwap ? T('te mueves con la derecha y peleas con la izquierda', 'move with your right hand, fight with your left') : T('te mueves con la izquierda y peleas con la derecha', 'move with your left hand, fight with your right'); } },
        { type: 'seg', label: T('Fuerza de la vibración', 'Vibration strength'), opts: [T('Suave', 'Soft'), T('Normal', 'Normal'), T('Fuerte', 'Strong')], get: function () { return S.vibK === undefined ? 1 : S.vibK; }, set: function (v) { S.vibK = v; buzz(v === 2 ? [60, 40, 60] : 40, true); } },
        { type: 'btn', label: T('Personalizar botones', 'Customize buttons'), desc: T('mueve y agranda cada botón a tu gusto', 'move and resize every button'), act: function () { teOpen(); } },
        { type: 'seg', label: T('Celular: tamaño de botones', 'Phone: button size'), opts: [T('Normal', 'Normal'), T('Grande', 'Large')], get: function () { return S.touchBig ? 1 : 0; }, set: function (v) { S.touchBig = v === 1; S.touchLayout = null; layoutTouch(); }, info: function () { return T('el dibujo de abajo muestra cómo queda', 'the drawing below shows how it looks'); } },
      ] } : { name: T('Controles', 'Controls'), keysPreview: true, rows: [
        { type: 'btn', label: T('Cambiar teclas y ratón', 'Change keys and mouse'), desc: T('cambia cualquier acción, para 1 o 2 jugadores', 'rebind any action, for 1 or 2 players'), act: function () { go('controls'); } }
      ] }
    ];
  }
  var COARSE = null;
  function isTouchDevice() { if (I.usedTouch) return true; if (COARSE === null) { try { var mq = window.matchMedia && window.matchMedia('(pointer: coarse)'); COARSE = !!(mq && mq.matches); if (mq && mq.addEventListener) mq.addEventListener('change', function () { COARSE = null; }); } catch (e) { COARSE = false; } } return COARSE; }
  function curLang() { return S.lang === 'es' ? 'es' : (S.xl || 'en'); }
  function setLang(k) { S.lang = k === 'es' ? 'es' : 'en'; S.xl = (k === 'es' || k === 'en') ? null : k; saveSettings(); langDom(); try { flushSprites(); } catch (e) {} }
  function drawSwitch(g, x, y, on, k) {
    // sin interruptor de celular: dos palabras y una pincelada bajo la elegida
    spaced(g, T('NO', 'OFF'), x - 34, y, 9, on ? 'rgba(239,228,204,0.3)' : '#fff6e6', 2.5);
    spaced(g, T('SÍ', 'ON'), x, y, 9, on ? '#fff6e6' : 'rgba(239,228,204,0.3)', 2.5);
    g.fillStyle = ACC; g.fillRect((on ? x : x - 34) - 10, y + 9, 20, 1.5);
  }
  function drawSettingsScreen(g) {
    var tabs = setTabs(); UI.setTab = clamp(UI.setTab, 0, tabs.length - 1);
    var tab = tabs[UI.setTab], rows = tab.rows; UI.setRow = clamp(UI.setRow, 0, rows.length - 1);
    drawMenuBg(g, T('Ajustes', 'Settings'), T('MENÚ  ›  AJUSTES', 'MENU  ›  SETTINGS'), 'title');
    var ready = menuReady(), m = I.mouse();
    g.save(); g.globalAlpha = enterK(0.05); var tabRects = drawTabs(g, tabs.map(function (t) { return t.name; }), UI.setTab, 62, 116); g.restore();
    var px = 62, pw = W - 124, rects = [], slRects = [];
    if (tab.lang) {
      var names = { es: ['Español', 'ES'], en: ['English', 'EN'], pt: ['Português', 'PT'], fr: ['Français', 'FR'], de: ['Deutsch', 'DE'], ja: ['日本語', 'JA'] };
      rows.forEach(function (r, i) {
        var col = i % 3, row = Math.floor(i / 3), w = (pw - 32) / 3, x = px + col * (w + 16), y = 160 + row * 120, on = i === UI.setRow, act = curLang() === r.key;
        var rr = { x: x, y: y, w: w, h: 100, i: i }; rects.push(rr);
        if (ready && m && App.mouseMoved && inRect(m, rr) && !on) { UI.setRow = i; D.Audio.play('click'); }
        g.save(); g.globalAlpha = enterK(0.1 + i * 0.04);
        panel(g, x, y, w, 100, { hot: on, flat: true, noCorners: !on && !act });
        if (act) { g.fillStyle = ACC; g.fillRect(x + w * 0.32, y + 96, w * 0.36, 2); }
        serif(g, names[r.key][0], x + w / 2, y + 44, 26, '#fff6e6');
        spaced(g, act ? T('EN USO', 'IN USE') : names[r.key][1], x + w / 2, y + 76, 8.5, act ? GOLD_HI : 'rgba(239,228,204,0.45)', 3);
        g.restore();
      });
    } else {
      rows.forEach(function (r, i) {
        var rhS = Math.min(70, (H - 196) / Math.max(1, rows.length)), y = 178 + i * rhS, on = i === UI.setRow, rr = { x: px - 10, y: y - rhS / 2 + 5, w: pw + 20, h: rhS - 8, i: i }; rects.push(rr);
        if (ready && m && App.mouseMoved && inRect(m, rr) && !on) { UI.setRow = i; D.Audio.play('click'); }
        g.save(); g.globalAlpha = enterK(0.1 + i * 0.05);
        if (on) selBar(g, px - 10, y + 1, pw + 20, rhS - 8, 1, 0.55); else goldRule(g, px - 10, y + rhS / 2 - 4, pw + 20, 'both', 0.12);
        g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'italic 600 22px ' + D.SERIF; g.fillStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.78)'; g.fillText(r.label, px + 8, y - 8);
        var dsc = r.info ? r.info() : r.desc; if (dsc && typeof dsc === 'string') dsc = dsc.charAt(0).toUpperCase() + dsc.slice(1);   // todas las descripciones empiezan igual
        if (dsc) { var dTo = isTouchDevice(), dFs = S.bigText ? (dTo && scale < 0.8 ? 19 : 16) : dTo ? (scale < 0.8 ? 18.5 : 16) : 13, dW = '500 '; g.font = 'italic ' + dW + dFs + 'px ' + D.SERIF; var dAv = pw - (r.type === 'sw' ? 80 : r.type === 'sl' ? 290 : 330); while (dFs > 13 && g.measureText(dsc).width > dAv) { dFs -= 0.5; g.font = 'italic ' + dW + dFs + 'px ' + D.SERIF; } g.fillStyle = dTo ? 'rgba(239,228,204,0.84)' : 'rgba(239,228,204,0.6)'; g.fillText(dsc, px + 8, y + 15); }   // en celular: más grande y más claro (en el g30 real se veía diminuto), sin chocar con el control de la derecha
        var cx = px + pw - 6;
        if (r.type === 'sw') drawSwitch(g, cx - 12, y, r.get());
        else if (r.type === 'sl') {
          var v = r.get(), sx = cx - 260, sw = 230; slRects.push({ x: sx - 6, y: y - 16, w: sw + 12, h: 32, r: r, sx: sx, sw: sw });
          g.fillStyle = 'rgba(239,228,204,0.18)'; g.fillRect(sx, y - 1.5, sw, 3);
          var slg = g.createLinearGradient(sx, 0, sx + sw, 0); slg.addColorStop(0, '#7d141c'); slg.addColorStop(1, '#d0434c'); g.fillStyle = slg; g.fillRect(sx, y - 2.5, sw * v, 5);
          for (var sti = 1; sti < 10; sti++) { g.fillStyle = 'rgba(239,228,204,' + (sti / 10 <= v ? 0.5 : 0.25) + ')'; g.fillRect(sx + sw * sti / 10, y + 6, 1, 4); }
          g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(sx + sw * v, y, 8, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke();
          spaced(g, Math.round(v * 10) + '', cx, y, 11, '#fff6e6', 1, false, 'right');
        } else if (r.type === 'seg') {
          var cur = r.get(), xs = cx; g.font = '700 10px ' + D.SANS;
          for (var j = r.opts.length - 1; j >= 0; j--) {
            var lab = r.opts[j].toUpperCase(), tw = g.measureText(lab).width + lab.length * 2.4 + 26, sr = { x: xs - tw, y: y - 15, w: tw, h: 30, r: r, v: j };
            slRects.push(sr);
            plate(g, sr.x, y, sr.w, sr.h, j === cur ? 'primary' : 'ghost', 1, true);
            spaced(g, lab, sr.x + tw / 2, y, 10, j === cur ? '#fff6e6' : 'rgba(239,228,204,0.6)', 2.4);
            xs -= tw + 6;
          }
        } else if (r.type === 'btn') { btn(g, { x: cx - 124, y: y - 15, w: 120, h: 30 }, T('ABRIR  ›', 'OPEN  ›'), on, false); }
        g.restore();
      });
    }
    if (tab.keysPreview) {
      var acts = [['left', T('Izquierda', 'Left')], ['right', T('Derecha', 'Right')], ['jump', T('Saltar', 'Jump')], ['block', T('Bloquear', 'Block')], ['light', T('Golpe', 'Strike')], ['heavy', T('Fuerte', 'Heavy')], ['roll', T('Rodar', 'Roll')], ['special', T('Especial', 'Special')], ['stance', T('Postura', 'Stance')]];
      var kx0 = 62, ky0 = 260, kcw = (W - 124) / 3;
      g.save(); g.globalAlpha = enterK(0.2);
      acts.forEach(function (a, ai) {
        var cx = kx0 + (ai % 3) * kcw, cy = ky0 + Math.floor(ai / 3) * 62;
        panel(g, cx, cy, kcw - 14, 50, { flat: true, noCorners: true });
        g.font = 'italic 600 17px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(a[1], cx + 14, cy + 25);
        var keys = (KEYS.solo[a[0]] || []).filter(function (x) { return x; }).map(keyName), kx = cx + kcw - 26;
        keys.slice(0, 2).reverse().forEach(function (kn) {
          g.font = '700 11px ' + D.SANS; var kw = Math.max(30, g.measureText(kn).width + 16); kx -= kw;
          g.fillStyle = 'rgba(239,228,204,0.75)'; g.fillRect(kx, cy + 12, kw, 26); g.fillStyle = '#1a1520'; g.fillRect(kx + 1, cy + 13, kw - 2, 24);
          g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.fillText(kn, kx + kw / 2, cy + 25); kx -= 6;
        });
      });
      spaced(g, T('CON MANDO TAMBIÉN: X GOLPE · Y FUERTE · A SALTO · B RODAR · RB BLOQUEO · RT ESPECIAL', 'GAMEPAD TOO: X STRIKE · Y HEAVY · A JUMP · B ROLL · RB BLOCK · RT SPECIAL'), W / 2, ky0 + 196, 8, 'rgba(239,228,204,0.55)', 2);
      g.restore();
    }
    if (tab.touchPreview) {
      // vista previa del celular
      var pw0 = 260, ph0 = pw0 * 540 / W, pX = W / 2 - pw0 / 2, pY = 372, k0 = pw0 / W;
      g.save(); g.globalAlpha = enterK(0.2);
      panel(g, pX - 10, pY - 10, pw0 + 20, ph0 + 20, { flat: true });
      g.fillStyle = 'rgba(239,228,204,0.06)'; g.fillRect(pX, pY, pw0, ph0);
      g.strokeStyle = D.BONE; g.lineWidth = 1.5; g.beginPath(); g.arc(pX + STICK.x * k0, pY + STICK.y * k0, STICK.r * k0, 0, 7); g.stroke();
      g.fillStyle = D.BONE; g.beginPath(); g.arc(pX + STICK.x * k0, pY + STICK.y * k0, 24 * k0, 0, 7); g.fill();
      TOUCH_BTNS.forEach(function (b) { if (b.id === 'left' || b.id === 'right') return; g.strokeStyle = b.id === 'special' ? D.CRIMSON : D.BONE; g.beginPath(); g.arc(pX + b.x * k0, pY + b.y * k0, b.r * k0, 0, 7); g.stroke(); });
      g.restore();
    }
    hintBar(g, T('Q E  PESTAÑA   ·   ↑ ↓  ELEGIR   ·   ← →  CAMBIAR   ·   ESC  VOLVER', 'Q E  TAB   ·   ↑ ↓  SELECT   ·   ← →  CHANGE   ·   ESC  BACK'));
    if (!ready) return;
    var changed = false, r0 = rows[UI.setRow];
    var adj = function (d) {
      if (!r0) return;
      if (r0.type === 'sw') { var want = d === 0 ? !r0.get() : d > 0; if (want !== r0.get()) { r0.set(want); changed = true; } }
      else if (r0.type === 'sl') { var nv = d === 0 ? (r0.get() >= 1 ? 0 : Math.round((r0.get() + 0.1) * 10) / 10) : clamp(Math.round((r0.get() + d * 0.1) * 10) / 10, 0, 1); if (nv !== r0.get()) { r0.set(nv); changed = true; } }
      else if (r0.type === 'seg') { var ns = d === 0 ? (r0.get() + 1) % r0.opts.length : clamp(r0.get() + d, 0, r0.opts.length - 1); if (ns !== r0.get()) { r0.set(ns); changed = true; } }
    };
    var n = rows.length, i0 = UI.setRow, t0 = UI.setTab;
    if (tab.lang) {
      if (I.pressed('ArrowRight') || I.pressed('KeyD')) UI.setRow = (UI.setRow + 1) % n;
      if (I.pressed('ArrowLeft') || I.pressed('KeyA')) UI.setRow = (UI.setRow - 1 + n) % n;
      if (I.pressed('ArrowDown') || I.pressed('KeyS')) UI.setRow = (UI.setRow + 3) % n;
      if (I.pressed('ArrowUp') || I.pressed('KeyW')) UI.setRow = (UI.setRow - 3 + n) % n;
    } else {
      if (I.pressed('ArrowDown') || I.pressed('KeyS')) UI.setRow = (UI.setRow + 1) % n;
      if (I.pressed('ArrowUp') || I.pressed('KeyW')) UI.setRow = (UI.setRow - 1 + n) % n;
      if (I.pressed('ArrowRight') || I.pressed('KeyD')) adj(1);
      if (I.pressed('ArrowLeft') || I.pressed('KeyA')) adj(-1);
    }
    var dTab = I.presses('KeyE') + I.presses('Tab') + I.presses('PageDown') - I.presses('KeyQ') - I.presses('PageUp');
    // búsqueda rápida: una letra salta a la primera opción que empieza con ella (en cualquier pestaña)
    I.pressedCodes().forEach(function (code) { var mt = /^Key([BCF-PRT-VX-Z])$/.exec(code); if (!mt) return; var tl = setTabs(), L0 = mt[1].toLowerCase(), found = null; for (var ti = 0; ti < tl.length && !found; ti++) { var tix = (UI.setTab + 1 + ti) % tl.length; tl[tix].rows.forEach(function (rw, ri) { if (!found && rw.label && rw.label.toLowerCase().normalize('NFD').charAt(0) === L0) found = [tix, ri]; }); } if (found) { UI.setTab = found[0]; UI.setRow = found[1]; D.Audio.play('click'); } });
    if (dTab) { UI.setTab = ((UI.setTab + dTab) % tabs.length + tabs.length) % tabs.length; UI.setRow = 0; }
    var enter = I.pressed('Enter') || I.pressed('Space');
    // arrastre de deslizadores con ratón o dedo
    var ps = I.pointers();
    for (var pid in ps) { var p = ps[pid]; if (p.type === 'mouse' && !I.mouseDown(0)) continue; slRects.forEach(function (sr) { if (sr.sw && inRect(p, sr)) { var nv = clamp(Math.round((p.x - sr.sx) / sr.sw * 10) / 10, 0, 1); if (nv !== sr.r.get()) { sr.r.set(nv); changed = true; } } }); }
    I.takeTaps().forEach(function (tp) {
      tabRects.forEach(function (r) { if (inRect(tp, r)) { UI.setTab = r.i; UI.setRow = 0; } });
      var hitSeg = false;
      slRects.forEach(function (sr) { if (sr.v !== undefined && inRect(tp, sr)) { sr.r.set(sr.v); changed = true; hitSeg = true; } });
      rects.forEach(function (r) { if (inRect(tp, r)) { UI.setRow = r.i; var rw = rows[r.i]; if (tab.lang) enter = true; else if (rw && rw.type === 'sw') { rw.set(!rw.get()); changed = true; } else if (rw && rw.type === 'btn') enter = true; } });
    });
    if (enter) {
      var rw = rows[UI.setRow];
      if (tab.lang) { setLang(rw.key); D.Audio.play('glint'); }
      else if (rw.type === 'btn') { D.Audio.play('glint'); rw.act(); return; }
      else adj(0);
    }
    if (changed) { D.Audio.play('click'); saveSettings(); }
    if (i0 !== UI.setRow || t0 !== UI.setTab) D.Audio.play('click');
    if (I.pressed('Escape') || I.pressed('Backspace')) go('title');
  }


  // ---------- mapa de la temporada: el camino de 10 duelos ----------
  var LV = { ch: 0, idx: 0, selAt: 0 };
  var WEAPON_NAMES = { katana: ['Katana', 'Katana'], tanto: ['Tantō', 'Tantō'], twin: ['Dos hojas', 'Twin blades'], nodachi: ['Nodachi', 'Nodachi'], staff: ['Bastón', 'Staff'], naginata: ['Naginata', 'Naginata'], spear: ['Lanza', 'Spear'], sickle: ['Hoz con cadena', 'Chain sickle'], axe: ['Hacha', 'Axe'], fan: ['Abanico de acero', 'Steel fan'] };
  var STYLE_NAMES = { rush: ['ataca sin parar', 'relentless'], aggro: ['golpes pesados', 'heavy hitter'], defensive: ['defensivo', 'defensive'], balanced: ['equilibrado', 'balanced'], zoner: ['a distancia', 'keeps distance'], counter: ['contraataca', 'counter-puncher'], jumper: ['salta y cae encima', 'leaps from above'], pressure: ['te encierra con la guardia', 'crowds your guard'], berserk: ['se enfurece herido', 'fiercer when hurt'], trickster: ['finge y engaña', 'feints and tricks'] };
  var FSKY = {};
  // Android puede vaciar los lienzos guardados en memoria al salir de pantalla completa o al volver a la app
  // (en el emulador desapareció «Shadow Katana» del menú). En esos momentos se rehacen todos desde cero.
  function flushSprites() { [BRC, BRUSHC, WASHC, GTC, SP_W, HANKO].forEach(function (m) { m.clear(); }); [GRC, ART_SKY, FSKY, VSPR].forEach(function (o) { for (var k in o) delete o[k]; }); if (D.Scene && D.Scene.flushAll) D.Scene.flushAll(); GRAIN = null; }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('fullscreenchange', function () { flushSprites(); setTimeout(flushSprites, 400); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) flushSprites(); });
    if (canvas && canvas.addEventListener) canvas.addEventListener('contextrestored', flushSprites);
  }
  function fadedSky(th, w, h) {
    var k = th + '|' + w + '|' + h; if (FSKY[k]) return FSKY[k];
    var src = artSky(th, w, h, true); if (typeof document === 'undefined') return src;
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height; var x = c.getContext('2d'), sw = c.width / w;
    x.drawImage(src, 0, 0); x.fillStyle = 'rgba(5,5,9,0.25)'; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';
    var fx = Math.min(0.45, 150 * sw / c.width), fy = Math.min(0.45, 90 * sw / c.height);   // bordes que se funden de verdad (antes la franja se veía rectangular)
    var gx = x.createLinearGradient(0, 0, c.width, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(fx, '#000'); gx.addColorStop(1 - fx, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gx; x.fillRect(0, 0, c.width, c.height);
    var gy = x.createLinearGradient(0, 0, 0, c.height); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(fy, '#000'); gy.addColorStop(1 - fy, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gy; x.fillRect(0, 0, c.width, c.height);
    if (Object.keys(FSKY).length > 12) FSKY = {};
    return (FSKY[k] = c);
  }
  function drawLevels(g) {
    var ch = LV.ch, chap = CHAPTERS[ch], done = levelsDone(ch), RNs = ['I', 'II', 'III', 'IV', 'V', 'VI', '✦'];
    drawMenuBg(g, RNs[ch] + '  ·  ' + L(chap), T('MENÚ  ›  HISTORIA  ›  CAPÍTULO ', 'MENU  ›  STORY  ›  CHAPTER ') + RNs[ch], 'chapters');
    var bx = 62, bw = W - 124, by = 104, bh = 196, m = I.mouse(), ready = menuReady();
    g.save(); g.globalAlpha = enterK(0.05);
    g.drawImage(fadedSky(chap.theme, Math.round(bw), bh), bx, by);   // el paisaje se funde por los cuatro lados: sin panel
    // camino
    var nodes = [];
    for (var i = 0; i < LV_N; i++) nodes.push({ x: bx + 50 + i * (bw - 100) / (LV_N - 1), y: by + bh * 0.56 + Math.sin(i * 1.25 + ch) * bh * 0.2, i: i });
    // el camino recorrido se pinta a pincel al entrar (tramo a tramo, con punta que se adelgaza)
    var pathK = clamp(((App.enterT || 0) - 0.15) / 0.9, 0, 1) * Math.max(1, done);
    for (i = 1; i < LV_N; i++) { var a0 = nodes[i - 1], a1 = nodes[i];
      if (i <= done) { var segK = clamp(pathK - (i - 1), 0, 1); if (segK <= 0) continue; g.setLineDash([]); g.strokeStyle = S.cb ? 'rgba(214,128,48,0.9)' : 'rgba(196,36,47,0.9)'; g.lineCap = 'round';
        var ex = a0.x + (a1.x - a0.x) * segK, ey = a0.y + (a1.y - a0.y) * segK; g.lineWidth = 4.5; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(ex, ey); g.stroke(); if (segK < 1) { g.lineWidth = 2; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + (a1.x - a0.x) * 0.03, ey + (a1.y - a0.y) * 0.03); g.stroke(); } }
      else { g.strokeStyle = 'rgba(239,228,204,0.28)'; g.lineWidth = 2; g.setLineDash([5, 7]); g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.stroke(); } }
    g.setLineDash([]); g.lineCap = 'butt';
    g.setLineDash([]);
    nodes.forEach(function (nd) {
      var info = levelInfo(ch, nd.i), boss = info.type === 'boss', open = nd.i <= done, clear = nd.i < done, on = nd.i === LV.idx, r = boss ? 26 : info.type === 'trial' ? 20 : 17;
      nd.r = r; if (ready && m && App.mouseMoved && Math.hypot(m.x - nd.x, m.y - nd.y) < r + 8 && !on) { LV.idx = nd.i; LV.selAt = App.time; D.Audio.play('click'); }
      if (on) { g.fillStyle = 'rgba(255,246,230,0.16)'; g.beginPath(); g.arc(nd.x, nd.y, r + 9 + Math.sin(App.time * 4) * 2, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,246,230,0.55)'; g.lineWidth = 1; g.stroke(); }
      // sin iconos de app: vencidos = sello 勝; abiertos = círculo de tinta; cerrados = punto de tinta
      if (clear && hanko(g, nd.x, nd.y, r * (on ? 1.9 : 1.7), ((nd.i * 37) % 9 - 4) * 0.03, boss ? '斬' : '勝')) { if (on) { g.strokeStyle = 'rgba(255,246,230,0.6)'; g.lineWidth = 1; g.beginPath(); g.arc(nd.x, nd.y, r + 6, 0, 7); g.stroke(); } }
      else { g.fillStyle = open ? 'rgba(12,10,16,0.92)' : 'rgba(5,5,9,0.85)'; g.beginPath(); g.arc(nd.x, nd.y, open ? r : r * 0.45, 0, 7); g.fill();
        g.strokeStyle = on ? GOLD_HI : open ? 'rgba(239,228,204,0.85)' : 'rgba(239,228,204,0.3)'; g.lineWidth = on ? 2.5 : 1.2; g.stroke(); }
      if (!open || clear) { /* nada más */ }
      else { g.fillStyle = '#fff6e6'; g.font = 'italic 700 ' + (boss ? 18 : 14) + 'px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(boss ? '✦' : info.type === 'trial' ? '!' : String(nd.i + 1), nd.x, nd.y + 1); }
      spaced(g, boss ? T('JEFE', 'BOSS') : info.type === 'trial' ? T('PRUEBA', 'TRIAL') : String(nd.i + 1), nd.x, nd.y - r - 12, 7.5, open ? 'rgba(255,246,230,0.85)' : 'rgba(239,228,204,0.4)', 2, true);
    });
    g.restore();
    // detalle del rival elegido
    var sel = levelInfo(ch, LV.idx), C = D.CHARS[sel.id], openS = LV.idx <= done, dk = ease((App.time - LV.selAt) / 0.3) * enterK(0.2);
    var f = artFig('lv', sel.id, [sel.id, 600, 1, 1]), cc = { dir: 0 }, dt = App.dt;
    f.practT -= dt; if (openS && f.practT <= 0 && (f.state === 'idle' || f.state === 'walk')) { f.practT = 1.3 + Math.random() * 1.5; cc[['light', 'heavy'][Math.floor(Math.random() * 2)]] = true; }
    f.update(dt, cc, f, titleDummy); f.x = 600; f.face = 1; f.updateCloth(dt, -350);
    g.save(); g.globalAlpha = dk;
    var gy = H - 34, scf = Math.min(1.25, 1.18 / Math.max(0.85, C.scale));
    // un halo de luna detrás del rival: la silueta negra se recorta en vez de perderse en el fondo
    var hcy = (by + bh + 4 + gy) / 2 + 10, hry = Math.max(40, (gy - (by + bh + 4)) / 2 - 4); g.save(); g.translate(176, hcy); g.scale(1, hry / 160); var rhl = g.createRadialGradient(0, 0, 4, 0, 0, 160); rhl.addColorStop(0, 'rgba(239,228,204,' + (openS ? 0.2 : 0.08) + ')'); rhl.addColorStop(0.6, 'rgba(239,228,204,' + (openS ? 0.07 : 0.03) + ')'); rhl.addColorStop(1, 'rgba(239,228,204,0)'); g.fillStyle = rhl; g.beginPath(); g.arc(0, 0, 160, 0, 7); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(0, by + bh + 4, 310, H); g.clip(); g.translate(176, gy); g.scale(scf, scf); g.translate(-600, -G);
    var rim0 = D.RIM; if (!openS) { D.RIM = 'rgba(0,0,0,0)'; g.globalAlpha *= 0.8; } f.draw(g, 900); D.RIM = rim0; g.restore();
    if (!openS) inkIcon(g, 'lock', 176, gy - 90, 36, '#fff6e6');
    var tx = 320;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = 'italic 700 32px ' + D.SERIF; g.fillStyle = openS ? '#fff6e6' : 'rgba(239,228,204,0.5)';
    g.fillText(openS ? C.name : '???', tx, 352);
    spaced(g, (sel.type === 'boss' ? T('JEFE DEL CAPÍTULO  ·  ', 'CHAPTER BOSS  ·  ') : sel.type === 'trial' ? L(sel.trial).toUpperCase() + '  ·  ' : '') + (openS ? L(C.sub).toUpperCase() : ''), tx + 2, 374, 9, sel.type === 'boss' ? D.CRIMSON : 'rgba(239,228,204,0.7)', 2.5, false, 'left');
    g.font = 'italic 400 16px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.85)';
    var qtx2 = openS ? quoteL(L(C.quote || (sel.type === 'boss' ? chap.quote : { es: '', en: '' }))) : T('Vence el duelo anterior para conocer a este rival.', 'Beat the previous duel to meet this rival.');
    if (sel.type === 'boss' && openS) qtx2 = quoteL(L(chap.quote));
    wrapText(g, qtx2, W - tx - 70).slice(0, 2).forEach(function (ln, li) { g.fillText(ln, tx, 404 + li * 21); });
    if (openS && C.wkey) spaced(g, T('ARMA: ', 'WEAPON: ') + L({ es: WEAPON_NAMES[C.wkey][0], en: WEAPON_NAMES[C.wkey][1] }).toUpperCase() + '   ·   ' + T('ESTILO: ', 'STYLE: ') + L({ es: (STYLE_NAMES[C.style] || STYLE_NAMES.balanced)[0], en: (STYLE_NAMES[C.style] || STYLE_NAMES.balanced)[1] }).toUpperCase(), tx + 2, 456, 8.5, 'rgba(239,228,204,0.6)', 2, false, 'left');
    else if (openS && C.trait) spaced(g, L(C.trait).toUpperCase(), tx + 2, 456, 8.5, 'rgba(239,228,204,0.6)', 2, false, 'left');
    // dificultad
    var pips = Math.min(5, 1 + Math.floor((LV.idx + ch * 2) / 3));
    for (var pp = 0; pp < 5; pp++) { g.fillStyle = pp < pips ? D.CRIMSON : 'rgba(239,228,204,0.18)'; g.save(); g.translate(tx + 8 + pp * 16, 480); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore(); }
    g.restore();
    var fr = { x: W - 220, y: H - 82, w: 170, h: 40 }, fh = inRect(m, fr);
    plate(g, fr.x + 6, fr.y + 20, fr.w - 12, 36, !openS ? 'off' : fh ? 'hot' : 'primary');
    spaced(g, openS ? (LV.idx < done ? T('REPETIR  ›', 'REPLAY  ›') : T('PELEAR  ›', 'FIGHT  ›')) : T('BLOQUEADO', 'LOCKED'), fr.x + fr.w / 2, fr.y + 20, 11, openS ? '#fff6e6' : 'rgba(239,228,204,0.45)', 3.5);
    spaced(g, done + ' / ' + LV_N, bx + bw - 12, by + bh - 14, 9, 'rgba(255,246,230,0.85)', 2, true, 'right');
    hintBar(g, T('← →  ELEGIR DUELO   ·   ENTER  PELEAR   ·   ESC  VOLVER', '← →  SELECT DUEL   ·   ENTER  FIGHT   ·   ESC  BACK'));
    if (!ready) return;
    var i0 = LV.idx;
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) LV.idx = Math.min(LV_N - 1, LV.idx + 1);
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) LV.idx = Math.max(0, LV.idx - 1);
    var goF = I.pressed('Enter') || I.pressed('Space');
    I.takeTaps().forEach(function (tp) {
      if (inRect(tp, fr)) { goF = true; return; }
      nodes.forEach(function (nd) { if (Math.hypot(tp.x - nd.x, tp.y - nd.y) < nd.r + (tp.type === 'mouse' ? 10 : 20)) { if (LV.idx === nd.i || tp.type === 'mouse') goF = true; LV.idx = nd.i; } });
    });
    if (i0 !== LV.idx) { LV.selAt = App.time; D.Audio.play('click'); }
    if (goF) { if (LV.idx > done) { D.Audio.play('armor'); toast(T('PRIMERO VENCE EL DUELO ANTERIOR', 'BEAT THE PREVIOUS DUEL FIRST')); } else { D.Audio.play('glint'); startLevel(ch, LV.idx); } return; }
    if (I.pressed('Escape') || I.pressed('Backspace')) go('chapters');
  }

  // ---------- pantalla de modos ----------
  function drawModes(g, title) {
    drawMenuBg(g, title || T('Modos', 'Modes'), T('MENÚ  ›  MODOS', 'MENU  ›  MODES'), App.screen === 'online' ? 'online-lobby' : 'modes');
    var its0 = menuItems(); drawMenu(g, its0, 66, 132, its0.length > 9 ? 31 : 36, 'left');
    if (I.pressed('Escape') && menuReady()) go(App.screen === 'online' || App.screen === 'editor' ? 'modes' : 'title');
  }

  // ---------- listas de extras (logros, retos, armería, técnicas, pergamino, estadísticas) ----------
  var LS = { idx: 0, scroll: 0 };
  var PHS = { idx: 0, big: false };
  function photoImg(p, i) { var k = p.d + ':' + i; if (!PH_CACHE[k]) { var im = new Image(); im.src = p.img; PH_CACHE[k] = im; } return PH_CACHE[k]; }
  function drawPhotos(g) {
    var ph = PH_LIST || (PH_LIST = loadPhotos());
    drawMenuBg(g, T('Fotos', 'Photos'), T('MENÚ  ›  EXTRAS', 'MENU  ›  EXTRAS'), PHS.big ? null : 'extras');
    if (!ph.length) serif(g, T('Aún no hay fotos: cada remate deja una.', 'No photos yet: every finisher leaves one.'), W / 2, 270, 18, 'rgba(239,228,204,0.6)', true);
    var taps = !menuReady() ? [] : I.takeTaps();
    if (PHS.idx >= ph.length) PHS.idx = Math.max(0, ph.length - 1);
    if (PHS.big && ph[PHS.idx]) {
      var im = photoImg(ph[PHS.idx], PHS.idx); var pox = Math.round(W / 2 - 360); if (im.complete) g.drawImage(im, pox, 92, 720, 405);
      g.strokeStyle = 'rgba(239,228,204,0.7)'; g.lineWidth = 1.5; g.strokeRect(pox, 92, 720, 405);
      if (I.pressed('Escape') || I.pressed('Enter') || taps.length) { PHS.big = false; D.Audio.play('click'); }
    } else {
      ph.forEach(function (p, i) {
        var x = Math.round(W / 2 - 384) + (i % 4) * 196, y = 120 + Math.floor(i / 4) * 150, on = i === PHS.idx;
        var im = photoImg(p, i); if (im.complete) g.drawImage(im, x, y, 176, 99);
        g.strokeStyle = on ? GOLD_HI : 'rgba(239,228,204,0.3)'; g.lineWidth = on ? 2 : 1; g.strokeRect(x, y, 176, 99);
        var who = p.who.split(':').map(function (id) { return D.CHARS[id] && Object.prototype.hasOwnProperty.call(D.CHARS, id) ? D.CHARS[id].name : '?'; }); spaced(g, (cap(who[0]) + ' · ' + cap(who[1] || '?')).toUpperCase(), x + 88, y + 114, 8, on ? D.BONE : 'rgba(239,228,204,0.45)', 2);
        taps.forEach(function (tp) { if (tp.x > x && tp.x < x + 176 && tp.y > y && tp.y < y + 99) { PHS.idx = i; PHS.big = true; } });
      });
      if (I.pressed('ArrowRight') || I.pressed('KeyD')) PHS.idx = Math.min(ph.length - 1, PHS.idx + 1);
      if (I.pressed('ArrowLeft') || I.pressed('KeyA')) PHS.idx = Math.max(0, PHS.idx - 1);
      if (I.pressed('ArrowDown') || I.pressed('KeyS')) PHS.idx = Math.min(ph.length - 1, PHS.idx + 4);
      if (I.pressed('ArrowUp') || I.pressed('KeyW')) PHS.idx = Math.max(0, PHS.idx - 4);
      if (I.pressed('Enter') && ph.length) { PHS.big = true; D.Audio.play('click'); }
      if (I.pressed('Escape') || I.pressed('Backspace')) { go('extras'); return; }
      if (taps.some(function (tp) { return tp.y > H - 40; })) { go('extras'); return; }
    }
    if (!isTouchDevice()) spaced(g, T('← → ELEGIR   ·   ENTER  VER   ·   ESC  VOLVER', '← → SELECT   ·   ENTER  VIEW   ·   ESC  BACK'), W / 2, H - 13, 8.5, 'rgba(239,228,204,0.55)', 2.4);
  }
  var PHOTO = { hud: false, save: null, snap: false, flash: 0 };
  var ON = { step: 'menu', code: '', msg: '', me: 0, other: null };
  function copyText(t) {
    var fallback = function () { textBox({ title: T('Copia este código', 'Copy this code'), value: t, readonly: true }); };
    try { navigator.clipboard.writeText(t).then(function () { toast(T('CÓDIGO COPIADO', 'CODE COPIED'), t.length < 16 ? t : ''); }, fallback); } catch (e) { fallback(); }
  }
  function askCode(fn) { textBox({ title: T('Pega el código', 'Paste the code'), max: 8000, paste: true, cb: function (v) { if (v && v.trim()) fn(v.trim()); } }); }

  function onlineStart() {
    var ro = vsRoster(), st = STAGES[Math.floor(Math.random() * STAGES.length)];
    var o = { p1: ro[ON.me % ro.length], p2: ON.other || 'gorran', stage: st };
    D.Net.send({ t: 'start', p1: o.p1, p2: o.p2, stage: st });
    App.run = null; startMatch('versus', true, 0, { online: 'host', p1: o.p1, p2: o.p2, stage: st });
  }
  var NET_VER = 2;
  // ---------- clasificación del desafío del día ----------
  var DB = { list: null, state: 'idle', day: 0 };
  D.openDailyBoard = function () { openDailyBoard(); };
  function openDailyBoard() {
    if (D.Portal.name === 'poki') return;   // en Poki no se abren conexiones a servidores públicos
    DB = { list: null, state: 'loading', day: todayKey() };
    var mine = S.daily && S.daily[DB.day] ? { s: S.daily[DB.day], f: 'nima' } : null;
    if (!D.Lobby || !D.Lobby.supported) DB.state = 'nocrypto';
    else D.Lobby.daily(DB.day, mine, function (l) { if (DB.day !== todayKey() && DB.day) return; DB.list = l; DB.state = l ? 'ok' : 'off'; });
    setTimeout(function () { if (DB.state === 'loading') DB.state = 'off'; }, 9000);
    go('dailyboard');
  }
  function swordName(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 10000; return T('Espadachín #', 'Swordfighter #') + ('000' + h).slice(-4); }
  function drawDailyBoard(g) {
    drawMenuBg(g, T('Desafío del día', 'Daily challenge'), T('MENÚ  ›  MODOS', 'MENU  ›  MODES'), 'modes');
    var mine = S.daily && S.daily[DB.day];
    spaced(g, (T('TU MEJOR TIEMPO HOY: ', 'YOUR BEST TIME TODAY: ') + (mine ? mine.toFixed(1) + 's' : '—')).toUpperCase(), 62, 108, 9, '#e8d49a', 2.4, false, 'left');
    if (DB.state === 'loading') { g.save(); g.translate(W / 2, H / 2); g.rotate(App.time * 2.4); g.strokeStyle = D.CRIMSON; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 1.4); g.stroke(); g.restore(); spaced(g, T('BUSCANDO LA TABLA…', 'FETCHING THE BOARD…'), W / 2, H / 2 + 46, 9, 'rgba(239,228,204,0.7)', 2.4); }
    else if (DB.state !== 'ok') serif(g, DB.state === 'nocrypto' ? T('La tabla necesita una página segura (https)', 'The board needs a secure page (https)') : T('Sin conexión ahora mismo', 'Offline right now'), W / 2, H / 2, 20, 'rgba(239,228,204,0.8)');
    else {
      var l = DB.list || [], myIdx = -1; l.forEach(function (e, i) { if (e.me) myIdx = i; });
      var show = l.slice(0, 8); if (myIdx >= 8) show.push(l[myIdx]);
      spaced(g, l.length + ' ' + T('ESPADACHINES HOY', 'SWORDFIGHTERS TODAY') + (myIdx >= 0 ? '   ·   ' + T('TU PUESTO: ', 'YOUR PLACE: ') + (myIdx + 1) : ''), W - 62, 108, 9, 'rgba(239,228,204,0.7)', 2.4, false, 'right');
      if (!l.length) serif(g, T('Nadie ha jugado hoy. ¡Sé el primero!', 'Nobody has played today. Be the first!'), W / 2, H / 2, 20, 'rgba(239,228,204,0.85)');
      show.forEach(function (e, i) {
        var rank = l.indexOf(e) + 1, y = 140 + i * 40, k = enterK(0.05 + i * 0.04);
        g.save(); g.globalAlpha = k; g.translate((1 - k) * -20, 0);
        g.fillStyle = e.me ? 'rgba(176,28,36,0.35)' : 'rgba(12,10,16,0.65)'; g.fillRect(62, y, W - 124, 34);
        if (rank <= 3) inkIcon(g, 'crown', 86, y + 17, 20, ['#e8c860', '#d0d0d8', '#c08050'][rank - 1]); else spaced(g, '#' + rank, 86, y + 17, 10, 'rgba(239,228,204,0.7)', 1);
        g.font = 'italic 600 18px ' + D.SERIF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(e.me ? T('Tú', 'You') : swordName(e.id), 118, y + 17);
        spaced(g, (D.CHARS[e.f] ? D.CHARS[e.f].name : ''), W / 2, y + 17, 8.5, 'rgba(239,228,204,0.55)', 2);
        spaced(g, e.s.toFixed(1) + 's', W - 84, y + 17, 11, e.me ? '#fff6e6' : '#e8d49a', 2, false, 'right');
        g.restore();
      });
    }
    hintBar(g, T('ESC  VOLVER', 'ESC  BACK'));
    if (menuReady() && (I.pressed('Escape') || I.pressed('Enter'))) go('modes');
  }
  // ---------- editor de controles táctiles: arrastrar cada botón y cambiarle el tamaño ----------
  var TE = { sel: 'light', drag: null, work: null };
  function teItems() { return [{ id: 'stick', o: STICK }].concat(TOUCH_BTNS.filter(function (b) { return b.id !== 'left' && b.id !== 'right'; }).map(function (b) { return { id: b.id, o: b }; })); }
  function teOpen() { TE.reset = false; TE.work = {}; teItems().forEach(function (it) { TE.work[it.id] = { x: it.o.x, y: it.o.y, r: it.o.r }; }); TE.sel = 'light'; TE.drag = null; go('touchedit'); }
  D.teOpen = function () { teOpen(); };
  function teApply(save) {
    if (save) { S.touchLayout = {}; Object.keys(TE.work).forEach(function (id) { var w = TE.work[id]; S.touchLayout[id] = { fx: w.x / W, y: Math.round(w.y), r: Math.round(w.r) }; }); saveSettings(); }
    layoutTouch();
  }
  function drawTouchEdit(g) {
    scene.update(App.dt, -300); scene.drawBack(g, titleCam);
    g.fillStyle = 'rgba(70,70,76,0.82)'; g.fillRect(0, 0, W, H);
    // suelo de referencia y siluetas para ver qué tapan los botones
    g.fillStyle = 'rgba(20,20,24,0.6)'; g.fillRect(0, G - 2, W, H - G + 2);
    g.save(); g.globalAlpha = 0.35; g.fillStyle = '#111'; [W * 0.34, W * 0.66].forEach(function (fx) { g.fillRect(fx - 14, G - 150, 28, 150); g.beginPath(); g.arc(fx, G - 165, 15, 0, 7); g.fill(); }); g.restore();
    var items = teItems(), m = I.mouse();
    items.forEach(function (it) {
      var w = TE.work[it.id], on = TE.sel === it.id, lbl = it.id === 'stick' ? T('MOVER', 'MOVE') : T(BTN_LABEL[it.id][0], BTN_LABEL[it.id][1]);
      g.fillStyle = on ? 'rgba(176,28,36,0.55)' : 'rgba(10,10,14,0.6)'; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.fill();
      g.strokeStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.7)'; g.lineWidth = on ? 3 : 1.5; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke();
      if (on) { g.setLineDash([5, 5]); g.beginPath(); g.arc(w.x, w.y, w.r + 8, 0, 7); g.stroke(); g.setLineDash([]); }
      spaced(g, lbl, w.x, w.y, Math.max(8, Math.min(11, w.r / 4)), '#fff6e6', 1.5);
    });
    // barra superior: tamaño, restablecer, cancelar, guardar
    g.fillStyle = 'rgba(5,5,9,0.85)'; g.fillRect(0, 0, W, 70);
    spaced(g, T('ARRASTRA CADA BOTÓN · TOCA UNO PARA CAMBIAR SU TAMAÑO', 'DRAG EACH BUTTON · TAP ONE TO RESIZE IT'), W / 2, 16, 8.5, 'rgba(239,228,204,0.7)', 2.2);
    var cx = W / 2, bts = [
      { id: 'minus', r: { x: cx - 210, y: 28, w: 54, h: 34 }, l: '−' }, { id: 'plus', r: { x: cx - 100, y: 28, w: 54, h: 34 }, l: '+' },
      { id: 'reset', r: { x: cx + 10, y: 28, w: 120, h: 34 }, l: T('RESTABLECER', 'RESET') }, { id: 'cancel', r: { x: cx + 140, y: 28, w: 110, h: 34 }, l: T('CANCELAR', 'CANCEL') },
      { id: 'save', r: { x: cx + 260, y: 28, w: 110, h: 34 }, l: T('GUARDAR', 'SAVE') }];
    spaced(g, T('TAMAÑO', 'SIZE'), cx - 128, 45, 8, 'rgba(239,228,204,0.7)', 2);
    bts.forEach(function (b) { var hot = inRect(m, b.r); plate(g, b.r.x, b.r.y + b.r.h / 2, b.r.w, b.r.h, b.id === 'save' ? (hot ? 'hot' : 'primary') : hot ? 'hover' : 'ghost', 1, true); g.font = '700 ' + (b.l.length < 2 ? 20 : 11) + 'px ' + D.SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(b.l, b.r.x + b.r.w / 2, b.r.y + b.r.h / 2 + 1); });
    if (!menuReady()) return;
    // arrastrar con el dedo o el ratón
    var ps = I.pointers(), act = null;
    for (var pk in ps) { var p = ps[pk]; if (p.type === 'touch' || (p.type === 'mouse' && I.mouseDown && I.mouseDown(0))) { act = { id: pk, p: p }; break; } }
    if (act && act.p.y > 74) {
      if (!TE.drag || TE.drag.pid !== act.id) { var best = null, bd = 1e9; items.forEach(function (it) { var w = TE.work[it.id], dx = act.p.x - w.x, dy = act.p.y - w.y, d2 = dx * dx + dy * dy; if (d2 < (w.r + 24) * (w.r + 24) && d2 < bd) { bd = d2; best = it.id; } }); TE.drag = best ? { pid: act.id, id: best, ox: TE.work[best].x - act.p.x, oy: TE.work[best].y - act.p.y } : { pid: act.id, id: null }; if (best) TE.sel = best; }
      if (TE.drag.id) { var w0 = TE.work[TE.drag.id]; w0.x = clamp(act.p.x + TE.drag.ox, w0.r, W - w0.r); w0.y = clamp(act.p.y + TE.drag.oy, 80 + w0.r, H - w0.r); }
    } else TE.drag = null;
    var taps = I.takeTaps();
    taps.forEach(function (tp) {
      bts.forEach(function (b) {
        if (!inRect(tp, b.r)) return; D.Audio.play('click');
        var w = TE.work[TE.sel];
        if (b.id === 'minus' && w) w.r = Math.max(22, w.r - 4);
        else if (b.id === 'plus' && w) w.r = Math.min(TE.sel === 'stick' ? 110 : 80, w.r + 4);
        else if (b.id === 'reset') { var keep = [S.touchLayout, S.touchSwap, S.touchBig]; S.touchLayout = null; S.touchSwap = false; S.touchBig = false; layoutTouch(); TE.work = {}; teItems().forEach(function (it) { TE.work[it.id] = { x: it.o.x, y: it.o.y, r: it.o.r }; }); S.touchLayout = keep[0]; S.touchSwap = keep[1]; S.touchBig = keep[2]; layoutTouch(); TE.reset = true; }
        else if (b.id === 'cancel') { teLeave(); }
        else if (b.id === 'save') { if (TE.reset) { S.touchSwap = false; S.touchBig = false; } teApply(true); toast(T('CONTROLES GUARDADOS', 'CONTROLS SAVED')); teLeave(); }
      });
    });
    if (I.pressed('Escape')) teLeave();
  }
  function teLeave() { TE.reset = false; layoutTouch(); UI.setTab = setTabs().length - 1; go('settings'); }
  // ---------- escenas de historia (pergaminos entre temporadas) ----------
  // cada panel: escenario, luchadores ([id, x, mirada, tamaño]) y su texto
  var TALES = [
    { th: 'moon', intro: [
      { figs: [['nima', 560, 1, 1, 'walk']], es: 'Dicen que en el valle hay una espada por cada luna. Akari no busca ninguna: busca el camino de vuelta a casa.', en: 'They say there is a sword in the valley for every moon. Akari seeks none of them: she seeks the road back home.' },
      { figs: [['nima', 600, 1, 1, 'walk'], ['sombra', 300, 1, 0.22, 'walk']], es: 'Se fue del valle la noche en que tuvo miedo. Desde entonces, algo con su misma bufanda camina detrás de ella.', en: 'She left the valley the night she was afraid. Since then, something wearing her scarf has walked behind her.' },
      { figs: [['nima', 420, 1, 0.9, 'guard'], ['genji', 700, -1, 0.75, 'still'], ['toku', 800, -1, 0.65, 'strike']], es: 'Pero el paso de la montaña tiene dueño. Ocho espadas esperan en el sendero.', en: 'But the mountain pass has an owner. Eight blades wait along the trail.' },
      { figs: [['gorran', 600, -1, 1.1, 'still']], es: 'Y al final, Tetsuo. No se ha movido en veinte inviernos. Esta noche, la luna quiere verlo moverse.', en: 'And at the end, Tetsuo. He has not moved in twenty winters. Tonight, the moon wants to see him move.' }],
      outro: [{ figs: [['gorran', 900, -1, 1, 'kneel'], ['nima', 600, 1, 1, 'walk']], es: 'Tetsuo se hace a un lado por primera vez. —El paso es tuyo —dice—. Lo que viene después, no.', en: 'Tetsuo steps aside for the first time. "The pass is yours," he says. "What comes after is not."' }] },
    { th: 'sunset', intro: [
      { figs: [['nima', 520, 1, 1, 'walk']], es: 'Al otro lado del paso, el cielo arde de rojo. Los caminos se llenan de bandidos, herreros y tamborileros.', en: 'Beyond the pass, the sky burns red. The roads fill with bandits, smiths and drummers.' },
      { figs: [['sefa', 600, -1, 1]], es: 'Sayo baila en el puerto. Nadie la ha visto pisar dos veces el mismo lugar.', en: 'Sayo dances at the harbor. No one has ever seen her step on the same spot twice.' },
      { figs: [['nima', 480, 1, 1, 'guard'], ['sefa', 720, -1, 0.9]], es: 'Akari aprieta la empuñadura. Una hoja que cae nunca avisa.', en: 'Akari grips the hilt. A falling leaf never warns you.' }],
      outro: [{ figs: [['sefa', 680, -1, 1, 'still'], ['nima', 480, 1, 1, 'still']], es: 'Sayo envaina la espada y sonríe. —Bailas mejor de lo que crees, errante.', en: 'Sayo sheathes her sword and smiles. "You dance better than you think, wanderer."' }] },
    { th: 'bridge', intro: [
      { figs: [['nima', 540, 1, 1, 'walk']], es: 'La tormenta llega antes que Akari. El puente cruje bajo la lluvia.', en: 'The storm arrives before Akari does. The bridge creaks under the rain.' },
      { figs: [['ilsa', 620, -1, 1.05, 'strike']], es: 'Rin lo ha cruzado mil veces. Su lanza mide dos pasos más que el valor de cualquiera.', en: "Rin has crossed it a thousand times. Her spear is two steps longer than anyone's courage." },
      { figs: [['nima', 460, 1, 1, 'guard'], ['ilsa', 740, -1, 1, 'guard']], es: 'Si el puente se rompe, solo una de las dos llegará al otro lado.', en: 'If the bridge breaks, only one of them will reach the other side.' }],
      outro: [{ figs: [['ilsa', 700, -1, 1, 'kneel'], ['nima', 480, 1, 1, 'walk']], es: 'El trueno se aleja. Rin, con las manos vacías, señala el norte desde la cuerda rota: —Allí, la nieve guarda a tu maestra.', en: 'The thunder fades. Empty-handed, Rin points north from the broken rope: "There, the snow keeps your master."' }] },
    { th: 'snow', intro: [
      { figs: [['nima', 540, 1, 1, 'walk']], es: 'En la nieve callada, cada paso suena como un grito.', en: 'In the silent snow, every step sounds like a shout.' },
      { figs: [['ilun', 620, -1, 1, 'still']], es: 'Kaede le enseñó a sostener la espada. Ahora quiere saber si aprendió a soltarla.', en: 'Kaede taught her to hold the sword. Now she wants to know if she learned to let go.' },
      { figs: [['nima', 470, 1, 1, 'strike'], ['ilun', 730, -1, 1, 'strike']], es: 'Ninguna de las dos va a contenerse.', en: 'Neither of them will hold back.' }],
      outro: [{ figs: [['ilun', 700, -1, 1, 'still'], ['nima', 480, 1, 1, 'kneel']], es: 'Kaede sonríe por primera vez en años. —Ya no soy tu maestra. Ve.', en: 'Kaede smiles for the first time in years. "I am no longer your master. Go."' }] },
    { th: 'fog', intro: [
      { figs: [['nima', 540, 1, 1, 'walk']], es: 'La niebla se traga el camino. Se oyen pasos que no son de nadie.', en: 'The mist swallows the road. Footsteps echo, and they belong to no one.' },
      { figs: [['kesh', 640, -1, 1, 'still'], ['pim', 800, -1, 0.7, 'kneel']], es: 'Kiri entrena a su aprendiz Taro dejándolo mirar cómo caen los demás.', en: 'Kiri trains his apprentice Taro by letting him watch others fall.' },
      { figs: [['nima', 470, 1, 1, 'guard'], ['kesh', 730, -1, 1, 'strike'], ['pim', 880, -1, 0.7, 'kneel']], es: 'Esta vez, el aprendiz va a mirar otra cosa.', en: 'This time, the apprentice will see something else.' }],
      outro: [{ figs: [['pim', 640, -1, 1, 'kneel'], ['nima', 440, 1, 1, 'still']], es: 'Taro recoge la espada de su maestro. No la levanta contra Akari. —Hoy miré otra cosa —dice.', en: 'Taro picks up his master\'s sword. He does not raise it against Akari. "Today I watched something else," he says.' },
        { figs: [['nima', 520, 1, 1, 'walk']], es: 'La niebla se abre. Al fondo, un templo arde sin que nadie lo haya encendido.', en: 'The mist parts. Far ahead, a temple burns though no one lit it.' }] },
    { th: 'fire', intro: [
      { figs: [['nima', 540, 1, 1, 'walk']], es: 'En el templo en llamas espera alguien con su misma bufanda y su misma espada.', en: 'In the burning temple waits someone wearing her scarf and carrying her sword.' },
      { figs: [['sombra', 620, -1, 1, 'still']], es: 'Yami nació de su miedo. Conoce cada golpe, porque son los suyos.', en: 'Yami was born from her fear. It knows every strike, because they are her own.' },
      { figs: [['nima', 470, 1, 1, 'guard'], ['sombra', 730, -1, 1, 'guard']], es: 'Para volver a casa, Akari tiene que vencerse a sí misma.', en: 'To go home, Akari must defeat herself.' }],
      outro: [{ th: 'moon', figs: [['nima', 560, 1, 1, 'walk']], es: 'El fuego se apaga. La luna vuelve a estar quieta. Akari, por fin, camina hacia casa.', en: 'The fire dies. The moon is still again. At last, Akari walks home.' }] }
  ];
  var TALE = { ch: 0, kind: 'intro', i: 0, t: 0, after: null, theme: 'moon' };
  function taleSeen(ch, kind) { return !!(S.tales && S.tales[ch + kind]); }
  function playTale(ch, kind, after) {
    var tl = TALES[ch]; if (!tl || !tl[kind]) { after(); return; }
    S.tales = S.tales || {}; S.tales[ch + kind] = 1; saveSettings();
    TALE = { ch: ch, kind: kind, i: 0, t: 0, after: after, theme: tl.th };
    go('tale');
  }
  D.playTale = function (ch, kind) { playTale(ch, kind || 'intro', function () { go('title'); }); };
  // el clima de cada capítulo en su escena: pétalos, hojas, lluvia con relámpagos y puente, nieve, niebla, brasas, ceniza
  function taleWeather(g, th, t, w, h) {
    var rnd = function (i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, i, x, y, q = S.lowFx || S.gfx === 0 ? 0.45 : 1;   // con gráficos bajos, la mitad de partículas
    g.save();
    if (th === 'bridge' || th === 'storm') {
      // puente colgante: dos cuerdas y tablas, en silueta
      // el tablero pasa justo bajo los pies (0,86 de alto) y la cuerda de mano por delante, a la altura de la cintura
      g.strokeStyle = 'rgba(8,7,12,0.95)'; var y0 = h * 0.8, yc = h * 0.95, yAt = function (u) { return (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y0; };
      g.lineWidth = 2.5; for (var rp = 0; rp < 2; rp++) { var off = rp ? 4 : -48; g.beginPath(); g.moveTo(-10, y0 + off); g.quadraticCurveTo(w / 2, yc + off, w + 10, y0 + off); g.stroke(); }
      g.lineWidth = 3; for (i = 0; i <= 46; i++) { var u = i / 46; x = u * w; var yy = yAt(u); g.beginPath(); g.moveTo(x, yy + 2); g.lineTo(x + 7, yy + 2); g.stroke(); if (i % 6 === 0) { g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, yy - 48); g.lineTo(x, yy + 2); g.stroke(); g.lineWidth = 3; } }
      g.strokeStyle = 'rgba(200,210,230,0.32)'; g.lineWidth = 1;
      g.beginPath(); for (i = 0; i < 140 * q; i++) { x = (rnd(i, 1) * (w + 200) - t * 160 * (0.8 + rnd(i, 3) * 0.4)) % (w + 200); if (x < 0) x += w + 200; y = (rnd(i, 2) * h + t * 900 * (0.7 + rnd(i, 4) * 0.5)) % h; g.moveTo(x, y); g.lineTo(x - 5, y + 18); } g.stroke();
      var fl = (t % 5.3), flN = Math.floor(t / 5.3); if (fl < 0.12 && taleWeather.thN !== flN && App.screen === 'tale') { taleWeather.thN = flN; try { D.Audio.play('thunder'); } catch (e) {} }   // el relámpago de la escena suena
      if (fl < 0.12 || (fl > 0.22 && fl < 0.3)) { g.fillStyle = 'rgba(220,225,255,' + (fl < 0.12 ? 0.22 : 0.12) + ')'; g.fillRect(0, 0, w, h); }
    } else if (th === 'snow') {
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (i = 0; i < 90 * q; i++) { var r0 = 1 + rnd(i, 5) * 2.2; y = (rnd(i, 2) * h + t * (20 + r0 * 14)) % h; x = (rnd(i, 1) * w + Math.sin(t * 0.8 + i) * 14) % w; g.beginPath(); g.arc(x, y, r0, 0, 7); g.fill(); }
    } else if (th === 'fog') {
      for (i = 0; i < (q < 1 ? 3 : 5); i++) { y = h * (0.35 + i * 0.13); x = ((t * (12 + i * 5) + i * 230) % (w + 600)) - 300; var fg = g.createRadialGradient(x, y, 10, x, y, 320); fg.addColorStop(0, 'rgba(215,220,228,0.16)'); fg.addColorStop(1, 'rgba(215,220,228,0)'); g.fillStyle = fg; g.fillRect(x - 320, y - 320, 640, 640); }
    } else if (th === 'fire' || th === 'dark') {
      for (i = 0; i < 90 * q; i++) { y = h - ((rnd(i, 2) * h + t * (30 + rnd(i, 3) * 50)) % h); x = (rnd(i, 1) * w + Math.sin(t * 1.3 + i) * 18) % w; var ea = 0.35 + 0.5 * Math.abs(Math.sin(t * 3 + i)); g.fillStyle = th === 'fire' ? 'rgba(255,' + (120 + (i % 5) * 20) + ',60,' + ea + ')' : 'rgba(160,150,150,' + ea * 0.6 + ')'; var es = 1.8 + rnd(i, 6) * 2; g.fillRect(x, y, es, es); }
    } else {
      // pétalos (luna) u hojas (atardecer) que caen girando
      var col = th === 'sunset' || th === 'dusk' ? 'rgba(214,96,58,0.8)' : 'rgba(232,150,160,0.8)';
      for (i = 0; i < 26 * q; i++) { y = (rnd(i, 2) * h + t * (22 + rnd(i, 3) * 20)) % h; x = (rnd(i, 1) * w + t * 18 + Math.sin(t + i) * 22) % w; g.save(); g.translate(x, y); g.rotate(t * (1 + rnd(i, 4)) + i); g.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(t * 2 + i))); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 4, 2.4, 0, 0, 7); g.fill(); g.restore(); }
    }
    g.restore();
  }
  function drawTale(g) {
    var tl = TALES[TALE.ch], pans = tl[TALE.kind], p = pans[TALE.i];
    TALE.t += App.dt;
    var key = 'tale' + TALE.ch + TALE.kind + TALE.i;
    var pth = p.th || tl.th; TALE.theme = pth;   // un panel puede tener su propio cielo (el epílogo VI vuelve a la luna)
    if (!MODE_ART[key]) MODE_ART[key] = { th: pth, figs: p.figs, enso: TALE.kind === 'outro' };
    var fk = ease(TALE.t / 0.6);
    g.fillStyle = '#07060b'; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = fk; drawModeArt(g, key, 0, 0, W, Math.round(H * 0.74)); taleWeather(g, pth === 'moon' && tl.th === 'fire' ? 'moon' : pth, TALE.t, W, Math.round(H * 0.74)); g.restore();
    // papel de pergamino: viñeta y bordes de tinta
    vig(g, 0.75);
    g.fillStyle = '#050508'; g.fillRect(0, 0, W, 30); g.fillRect(0, H - 30, W, 30);
    goldRule(g, 40, 30, W - 80, 'both', 0.55); goldRule(g, 40, H - 30, W - 80, 'both', 0.55); diamond(g, W / 2, 30.5, 6, GOLD_HI); diamond(g, W / 2, H - 29.5, 6, GOLD_HI);
    var RN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    var thg = TALE.hg || (TALE.hg = (function () { var h0 = g.createLinearGradient(0, 26, 0, 96); h0.addColorStop(0, 'rgba(5,5,9,0.85)'); h0.addColorStop(1, 'rgba(5,5,9,0)'); return h0; })()); g.fillStyle = thg; g.fillRect(0, 26, W, 70);
    spaced(g, (chLbl(RN[TALE.ch]) + SEP() + (TALE.kind === 'outro' ? T('EPÍLOGO', 'EPILOGUE') : L(CHAPTERS[TALE.ch]))).toUpperCase(), W / 2, 50, 11, 'rgba(239,228,204,0.85)', 3.2);
    // texto que aparece letra por letra sobre una franja oscura
    var txt = L(p), shown = Math.min(txt.length, Math.floor(TALE.t * 60)), done = shown >= txt.length; if (done) shown = txt.length + 99;
    g.font = 'italic 600 24px ' + D.SERIF;
    var lines = wrapText(g, txt, Math.min(820, W - 160)), lh = 32, by = H - 70 - lines.length * lh;
    var tbg = g.createLinearGradient(0, by - 90, 0, by + 10); tbg.addColorStop(0, 'rgba(5,5,9,0)'); tbg.addColorStop(1, 'rgba(5,5,9,0.82)'); g.fillStyle = tbg; g.fillRect(0, by - 90, W, 100); g.fillStyle = 'rgba(5,5,9,0.82)'; g.fillRect(0, by + 10, W, H - by - 10);
    g.fillStyle = D.CRIMSON; g.fillRect(W / 2 - 30, by - 22, 60, 2);
    var left = shown, sepL = /\s/.test(txt) ? 1 : 0;
    lines.forEach(function (ln, li) { var part = ln.slice(0, Math.max(0, left)); left -= ln.length + sepL; var lw = g.measureText(ln).width; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(part, W / 2 - lw / 2, by + li * lh); });
    // puntos de avance y saltar
    pans.forEach(function (_, di) { g.fillStyle = di === TALE.i ? D.CRIMSON : 'rgba(239,228,204,0.35)'; g.beginPath(); g.arc(W / 2 - (pans.length - 1) * 9 + di * 18, H - 44, di === TALE.i ? 4 : 3, 0, 7); g.fill(); });
    if (done) spaced(g, isTouchDevice() ? T('TOCA PARA SEGUIR', 'TAP TO CONTINUE') : T('ENTER  SEGUIR', 'ENTER  CONTINUE'), W / 2, H - 15, 8.5, 'rgba(239,228,204,' + (0.5 + Math.sin(App.time * 4) * 0.3) + ')', 2.6);
    var sk = { x: W - 150, y: 40, w: 120, h: 34 }, hs = inRect(I.mouse(), sk);
    btn(g, { x: sk.x, y: sk.y + 4, w: sk.w, h: 26 }, T('SALTAR  ›', 'SKIP  ›'), hs, false, 9.5);
    if (!menuReady()) return;
    var taps = I.takeTaps(), skip = I.pressed('Escape') || taps.some(function (tp) { return inRect(tp, sk); });
    var adv = I.pressed('Enter') || I.pressed('Space') || (taps.length && !skip);
    var end = function () { var fn = TALE.after; TALE.after = null; if (fn) fn(); else go('title'); };
    if (skip) { D.Audio.play('click'); end(); return; }
    if (adv) {
      if (!done) TALE.t = 999;
      else if (TALE.i < pans.length - 1) { TALE.i++; TALE.t = 0; D.Audio.play('glint'); }
      else { D.Audio.play('shing'); end(); }
    }
  }
  // ---------- pantalla del duelo en línea (sala de espera) ----------
  function drawPadlock(g, cx, cy, s, open, col) {
    g.save(); g.translate(cx, cy); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.16; g.lineCap = 'round';
    g.beginPath(); if (open) { g.arc(-s * 0.05, -s * 0.28, s * 0.3, Math.PI, Math.PI * 1.9); } else { g.arc(0, -s * 0.28, s * 0.3, Math.PI, 0); g.lineTo(s * 0.3, -s * 0.05); g.moveTo(-s * 0.3, -s * 0.28); g.lineTo(-s * 0.3, -s * 0.05); }
    g.stroke(); rrect(g, -s * 0.45, -s * 0.08, s * 0.9, s * 0.62, s * 0.1); g.fill();
    g.fillStyle = 'rgba(5,5,9,0.85)'; g.beginPath(); g.arc(0, s * 0.18, s * 0.08, 0, 7); g.fill(); g.restore();
  }
  function onlBtn(g, r, label, sub, hot, primary, icon) {
    var on = hot;
    plate(g, r.x, r.y + r.h / 2, r.w, r.h - 6, primary ? (on ? 'hot' : 'primary') : on ? 'hover' : 'ghost');
    var tx = r.x + (icon ? 54 : 22);
    if (icon === 'swords') inkIcon(g, 'swords', r.x + 24, r.y + r.h / 2 - 13, 26, '#fff6e6');
    else if (icon === 'open') drawPadlock(g, r.x + 30, r.y + r.h / 2, 22, true, '#fff6e6');
    else if (icon === 'lock') drawPadlock(g, r.x + 30, r.y + r.h / 2, 22, false, '#fff6e6');
    g.save(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'italic 700 ' + (primary ? 24 : 18) + 'px ' + D.SERIF;
    g.fillStyle = primary || on ? '#fff6e6' : 'rgba(239,228,204,0.85)'; g.fillText(label, tx, r.y + r.h / 2 - (sub ? 8 : 0)); g.restore();
    if (sub) spacedFit(g, sub.toUpperCase(), tx + 1, r.y + r.h / 2 + 14, 7.5, primary || on ? 'rgba(255,236,220,0.85)' : 'rgba(239,228,204,0.55)', 1.8, r.x + r.w - 16 - tx, 'left');
  }
  function onlOpenPad(r0) { ON.pad = { room: r0, d: '' }; ON.focus = 0; }
  function drawOnline(g) {
    drawMenuBg(g, T('Duelo en línea', 'Online duel'), T('MENÚ  ›  MODOS', 'MENU  ›  MODES'), 'modes');
    if (D.Lobby && !ON.lobbyOn) { ON.lobbyOn = true; D.Net.on(onlineMsg); D.Lobby.open(function (l) { ON.rooms = l; }, lobbyState); }
    var els = [], m = I.mouse(), ready = menuReady(), k0 = enterK(0.05);
    var ro = vsRoster(), fid = ro[ON.me % ro.length], C = D.CHARS[fid], rl = ON.rooms || [];
    var modal = ON.pad || ON.step === 'lobbyhost' || ON.step === 'lobbyjoin';
    // estado de conexión
    var live = D.Lobby && D.Lobby.ready;
    g.fillStyle = live ? 'rgba(120,200,140,' + (0.6 + 0.4 * Math.sin(App.time * 4)) + ')' : 'rgba(224,160,60,0.9)'; g.beginPath(); g.arc(64, 108, 4, 0, 7); g.fill();
    spaced(g, T('LIGA', 'LEAGUE') + ':  ' + leagueName().toUpperCase(), W - 40, 108, 8.5, 'rgba(232,212,154,0.8)', 3, false, 'right');
    spaced(g, live ? T('EN LÍNEA', 'ONLINE') + '   ·   ' + rl.length + ' ' + (rl.length === 1 ? T('SALA', 'ROOM') : T('SALAS', 'ROOMS')) : T('CONECTANDO…', 'CONNECTING…'), 76, 108, 8.5, 'rgba(239,228,204,0.7)', 2.4, false, 'left');
    // ----- columna izquierda: tu luchador y acciones -----
    var lx = 56, lw = 380;
    g.save(); g.globalAlpha = k0; g.translate((1 - k0) * -24, 0);
    var key = 'onl_' + fid; if (!MODE_ART[key]) MODE_ART[key] = { th: 'moon', figs: [[fid, 600, 1, 1]] };
    drawModeArt(g, key, lx, 130, lw, 150);
    g.fillStyle = 'rgba(5,5,9,0.55)'; g.fillRect(lx, 244, lw, 36);
    g.font = 'italic 700 22px ' + D.SERIF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(cap(C.name), lx + 14, 262);
    spaced(g, (T('TU LUCHADOR  ·  ', 'YOUR FIGHTER  ·  ') + L(C.sub)).toUpperCase(), lx + lw - 12, 263, 7.5, 'rgba(239,228,204,0.7)', 2, false, 'right');
    [[-1, lx - 2], [1, lx + lw + 2]].forEach(function (d) {
      var ar = { x: d[1] - 26, y: 176, w: 52, h: 64 };
      els.push({ r: ar, id: 'arrow' + d[0], act: function () { ON.me = (ON.me + d[0] + ro.length * 10) % ro.length; D.Audio.play('click'); } });
    });
    var bq = { x: lx, y: 298, w: lw, h: 62 }, bo = { x: lx, y: 372, w: lw / 2 - 6, h: 52 }, bl = { x: lx + lw / 2 + 6, y: 372, w: lw / 2 - 6, h: 52 };
    els.push({ r: bq, id: 'quick', act: quickDuel }, { r: bo, id: 'open', act: function () { hostLobby(false); } }, { r: bl, id: 'lock', act: function () { hostLobby(true); } });
    var chatR = { x: lx, y: 430, w: lw, h: 34 };
    els.push({ r: chatR, id: 'chat', act: function () { ON.step = 'manual'; App.menuIdx = 0; } });
    g.restore();
    // ----- columna derecha: salas -----
    var rx = Math.max(lx + lw + 40, W - 56 - 440), rw = W - 56 - rx, ry = 130;
    var k1 = enterK(0.12);
    g.save(); g.globalAlpha = k1; g.translate((1 - k1) * 24, 0);
    spaced(g, T('SALAS ABIERTAS AHORA', 'ROOMS RIGHT NOW'), rx, ry - 4, 9, 'rgba(239,228,204,0.75)', 3, false, 'left');
    g.fillStyle = 'rgba(239,228,204,0.18)'; g.fillRect(rx, ry + 8, rw, 1);
    var cards = rl.slice(0, 4);
    if (!cards.length) {
      var ecx = rx + rw / 2, ecy = ry + 120;
      g.save(); g.translate(ecx, ecy); g.rotate(App.time * 0.5); g.strokeStyle = 'rgba(239,228,204,0.35)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 40, 0.3, Math.PI * 1.8); g.stroke(); g.restore();
      inkIcon(g, 'swords', ecx - 16, ecy - 16, 32, 'rgba(239,228,204,0.5)');
      g.font = 'italic 600 20px ' + D.SERIF; g.textAlign = 'center'; g.fillStyle = 'rgba(239,228,204,0.85)'; g.fillText(live ? T('Nadie espera ahora', 'Nobody is waiting') : T('Buscando salas…', 'Looking for rooms…'), ecx, ecy + 72);
      spaced(g, T('CREA UNA SALA Y APARECERÁS AQUÍ PARA LOS DEMÁS', 'CREATE A ROOM AND YOU WILL SHOW UP HERE'), ecx, ecy + 98, 7.5, 'rgba(239,228,204,0.5)', 2);
    }
    cards.forEach(function (r0, i) {
      var ck = ease((App.time - (r0.seenAt || (r0.seenAt = App.time))) / 0.35);
      var cr = { x: rx, y: ry + 20 + i * 74, w: rw, h: 64 };
      var idx = els.length; els.push({ r: cr, id: 'room' + r0.id, act: function () { joinRoom(r0); } });
      var hot = !modal && ON.focus === idx;
      g.save(); g.globalAlpha *= ck; g.translate((1 - ck) * 30, 0);
      panel(g, cr.x, cr.y, cr.w, cr.h, { hot: hot, flat: true, noCorners: !hot });
      if (hot) { g.fillStyle = ACC; g.fillRect(cr.x + 10, cr.y + cr.h - 5, 22, 1.5); }
      var rf = D.CHARS[r0.f] ? r0.f : 'nima', ak = 'onlr_' + rf; if (!MODE_ART[ak]) MODE_ART[ak] = { th: 'moon', figs: [[rf, 600, -1, 1]] };
      drawModeArt(g, ak, cr.x + 10, cr.y + 8, 72, 48);
      g.font = 'italic 700 19px ' + D.SERIF; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6';
      g.fillText(T('Sala de ', 'Room of ') + cap(D.CHARS[rf].name), cr.x + 100, cr.y + 24);
      spaced(g, '#' + r0.n, cr.x + 101, cr.y + 46, 8, 'rgba(239,228,204,0.5)', 2, false, 'left');
      var chipX = cr.x + 150;
      if (r0.lk) { drawPadlock(g, chipX, cr.y + 46, 12, false, '#e05a5a'); spaced(g, T('CON CANDADO', 'PRIVATE'), chipX + 12, cr.y + 46, 7.5, '#e9a0a0', 2, false, 'left'); }
      else { g.fillStyle = 'rgba(120,200,140,0.9)'; g.beginPath(); g.arc(chipX, cr.y + 46, 3.5, 0, 7); g.fill(); spaced(g, T('ABIERTA', 'OPEN'), chipX + 10, cr.y + 46, 7.5, 'rgba(160,220,175,0.95)', 2, false, 'left'); }
      spaced(g, T('ENTRAR  ›', 'JOIN  ›'), cr.x + cr.w - 16, cr.y + 32, 10, hot ? '#fff6e6' : 'rgba(239,228,204,0.6)', 3, false, 'right');
      g.restore();
    });
    if (rl.length > 4) spaced(g, '+ ' + (rl.length - 4) + T(' SALAS MÁS · USA DUELO RÁPIDO', ' MORE ROOMS · USE QUICK DUEL'), rx + rw / 2, ry + 20 + 4 * 74 + 6, 7.5, 'rgba(239,228,204,0.5)', 2);
    g.restore();
    // ----- ventana encima: esperando / conectando / teclado de código -----
    var mels = [];
    if (modal) {
      var mk = ease((App.time - (ON.modalAt || (ON.modalAt = App.time))) / 0.25);
      g.fillStyle = 'rgba(3,3,6,' + 0.72 * mk + ')'; g.fillRect(0, 0, W, H);
      var pw = 440, ph = ON.pad ? 366 : 250, px = W / 2 - pw / 2, py = H / 2 - ph / 2 + (1 - mk) * 20;
      g.save(); g.globalAlpha = mk;
      panel(g, px, py, pw, ph);
      goldRule(g, px + 24, py + 17, 120, 'right', 0.8); diamond(g, px + 24, py + 17.5, 5, GOLD_HI);
      var digits = function (str, y, size) {
        for (var di = 0; di < 6; di++) {
          var bx = W / 2 - 3 * (size + 8) + di * (size + 8) + (di >= 3 ? 8 : -4), ch = str[di] || '';
          g.fillStyle = ch ? 'rgba(176,28,36,0.35)' : 'rgba(239,228,204,0.06)'; rrect(g, bx, y, size, size * 1.25, 6); g.fill();
          g.strokeStyle = di === str.length && ON.pad ? 'rgba(255,236,220,' + (0.5 + 0.5 * Math.sin(App.time * 8)) + ')' : 'rgba(239,228,204,0.3)'; rrect(g, bx + 0.5, y + 0.5, size - 1, size * 1.25 - 1, 6); g.stroke();
          if (ch) { g.font = '700 ' + (size * 0.6 | 0) + 'px ' + D.SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(ch, bx + size / 2, y + size * 0.65); }
        }
      };
      if (ON.pad) {
        var pr0 = ON.pad.room;
        g.font = 'italic 700 22px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6';
        g.fillText(T('Código de la sala de ', 'Code for the room of ') + cap((D.CHARS[pr0.f] || D.CHARS.nima).name), W / 2, py + 44);
        digits(ON.pad.d, py + 66, 40);
        var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
        keys.forEach(function (kc, ki) {
          var kr = { x: W / 2 - 130 + (ki % 3) * 90, y: py + 132 + Math.floor(ki / 3) * 44, w: 80, h: 38 };
          mels.push({ r: kr, id: 'k' + kc, act: function () {
            if (kc === '⌫') ON.pad.d = ON.pad.d.slice(0, -1);
            else if (kc === '✓') { if (ON.pad.d.length === 6) { var rr0 = ON.pad.room, code = ON.pad.d; ON.pad = null; ON.modalAt = 0; doJoinRoom(rr0, code); } else D.Audio.play('armor'); }
            else if (ON.pad.d.length < 6) ON.pad.d += kc;
            D.Audio.play('click');
          } });
        });
        mels.push({ r: { x: W / 2 - 60, y: py + ph - 34, w: 120, h: 26 }, id: 'cancel', act: function () { ON.pad = null; ON.modalAt = 0; } });
      } else {
        var hostStep = ON.step === 'lobbyhost';
        g.save(); g.translate(W / 2, py + 62); g.rotate(App.time * 2.4); g.strokeStyle = D.CRIMSON; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 1.4); g.stroke(); g.restore();
        g.save(); g.translate(W / 2, py + 62); g.rotate(-App.time * 1.3); g.strokeStyle = 'rgba(239,228,204,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 0.8); g.stroke(); g.restore();
        g.font = 'italic 700 24px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6';
        g.fillText(hostStep ? T('Esperando rival…', 'Waiting for a rival…') : T('Conectando…', 'Connecting…'), W / 2, py + 112);
        if (hostStep && ON.lockCode) { digits(ON.lockCode, py + 132, 38); spaced(g, T('DÍSELE ESTE CÓDIGO A TU AMIGO', 'TELL YOUR FRIEND THIS CODE'), W / 2, py + 194, 8, 'rgba(239,228,204,0.7)', 2.4); }
        else spaced(g, (ON.msg || (hostStep ? T('tu sala ya aparece en la lista de los demás', "your room now shows in everyone's list") : '')).toUpperCase(), W / 2, py + 146, 8, 'rgba(239,228,204,0.7)', 2.2);
        mels.push({ r: { x: W / 2 - 70, y: py + ph - 44, w: 140, h: 32 }, id: 'cancel', act: function () { D.Lobby.cancel(); D.Net.close(); ON.step = 'menu'; ON.msg = ''; ON.lockCode = ''; ON.modalAt = 0; } });
      }
      g.restore();
    } else ON.modalAt = 0;
    var act = modal ? mels : els;
    // foco: ratón encima, flechas, toque
    if (ON.focus === undefined || ON.focus >= act.length || ON.focusModal !== !!modal) { ON.focus = modal ? (ON.pad ? 0 : act.length - 1) : 2; ON.focusModal = !!modal; }
    if (ready && m && App.mouseMoved) act.forEach(function (e, i) { if (inRect(m, e.r)) ON.focus = i; });
    // dibujar botones (después del foco)
    if (!modal) {
      g.save(); g.globalAlpha = k0; g.translate((1 - k0) * -24, 0);
      onlBtn(g, bq, T('Duelo rápido', 'Quick duel'), T('te junta con quien esté esperando', 'pairs you with whoever is waiting'), ON.focus === 2, true, 'swords');
      onlBtn(g, bo, T('Sala abierta', 'Open room'), T('cualquiera entra', 'anyone can join'), ON.focus === 3, false, 'open');
      onlBtn(g, bl, T('Con candado', 'Private room'), T('código de 6 números', '6-digit code'), ON.focus === 4, false, 'lock');
      spaced(g, T('¿TU AMIGO NO APARECE?  USA CÓDIGO POR CHAT  ›', "FRIEND NOT SHOWING?  USE A CHAT CODE  ›"), lx + lw / 2, chatR.y + 17, 7.5, ON.focus === 5 ? '#fff6e6' : 'rgba(239,228,204,0.45)', 2);
      [[-1, lx - 2, 0], [1, lx + lw + 2, 1]].forEach(function (d) { var hot = ON.focus === d[2]; g.font = '700 26px ' + D.SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hot ? '#fff6e6' : 'rgba(239,228,204,0.55)'; g.fillText(d[0] < 0 ? '‹' : '›', d[1], 206); });
      g.restore();
    } else {
      mels.forEach(function (e, i) {
        var hot = ON.focus === i, isK = e.id[0] === 'k';
        g.save(); g.globalAlpha = 1;
        if (isK) { g.fillStyle = hot ? 'rgba(176,28,36,0.9)' : 'rgba(239,228,204,0.08)'; rrect(g, e.r.x, e.r.y, e.r.w, e.r.h, 6); g.fill(); g.font = '700 18px ' + D.SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e6'; g.fillText(e.id.slice(1), e.r.x + e.r.w / 2, e.r.y + e.r.h / 2 + 1); }
        else btn(g, { x: e.r.x, y: e.r.y + 2, w: e.r.w, h: e.r.h - 4 }, T('CANCELAR', 'CANCEL'), hot, false);
        g.restore();
      });
    }
    if (!ready) return;
    // entrada
    var taps = I.takeTaps();
    taps.forEach(function (tp) { act.forEach(function (e, i) { if (inRect(tp, e.r)) { ON.focus = i; e.act(); } }); });
    var cur = act[ON.focus];
    var move = function (dx, dy) {
      if (!cur) { ON.focus = 0; return; }
      var cx = cur.r.x + cur.r.w / 2, cy = cur.r.y + cur.r.h / 2, best = -1, bd = 1e9;
      act.forEach(function (e, i) { if (i === ON.focus) return; var ex = e.r.x + e.r.w / 2 - cx, ey = e.r.y + e.r.h / 2 - cy; if (ex * dx + ey * dy <= 4) return; var d0 = Math.abs(ex) * (dy ? 3 : 1) + Math.abs(ey) * (dx ? 3 : 1); if (d0 < bd) { bd = d0; best = i; } });
      if (best >= 0) { ON.focus = best; D.Audio.play('click'); }
    };
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) move(0, -1);
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) move(0, 1);
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) move(-1, 0);
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) move(1, 0);
    if (!modal && (I.pressed('KeyQ') || I.pressed('KeyE'))) { ON.me = (ON.me + (I.pressed('KeyQ') ? -1 : 1) + ro.length) % ro.length; D.Audio.play('click'); }
    if (ON.pad) {
      for (var dg = 0; dg < 10; dg++) if ((I.pressed('Digit' + dg) || I.pressed('Numpad' + dg)) && ON.pad.d.length < 6) { ON.pad.d += dg; D.Audio.play('click'); }
      if (I.pressed('Backspace')) ON.pad.d = ON.pad.d.slice(0, -1);
    }
    if ((I.pressed('Enter') || I.pressed('Space')) && act[ON.focus]) { if (ON.pad && ON.pad.d.length === 6 && I.pressed('Enter')) { var r1 = ON.pad.room, c1 = ON.pad.d; ON.pad = null; ON.modalAt = 0; doJoinRoom(r1, c1); } else act[ON.focus].act(); }
    if (I.pressed('Escape')) { if (ON.pad) { ON.pad = null; ON.modalAt = 0; } else if (modal) { D.Lobby.cancel(); D.Net.close(); ON.step = 'menu'; ON.msg = ''; ON.lockCode = ''; } else go('modes'); }
  }
  function lobbyState(s, x) {
    if (s === 'online') { if (ON.step === 'lobbyhost' || ON.step === 'lobbyjoin') return; ON.msg = ''; }
    else if (s === 'offline') ON.msg = T('sin conexión, reintentando…', 'offline, retrying…');
    else if (s === 'nocrypto') ON.msg = T('las salas necesitan una página segura (https)', 'rooms need a secure page (https)');
    else if (s === 'code') ON.lockCode = x;
    else if (s === 'pairing') ON.msg = T('¡alguien entró! conectando…', 'someone joined! connecting…');
    else if (s === 'waiting') ON.msg = T('esperando rival…', 'waiting for a rival…');
    else if (s === 'toomany') { toast(T('DEMASIADOS CÓDIGOS EQUIVOCADOS', 'TOO MANY WRONG CODES'), T('crea una sala nueva', 'create a new room')); }
    else if (s === 'badcode') { toast(T('CÓDIGO INCORRECTO', 'WRONG CODE')); ON.step = 'menu'; ON.msg = ''; }
    else if (s === 'busy') { toast(T('ESA SALA YA ESTÁ PELEANDO', 'THAT ROOM IS ALREADY FIGHTING')); ON.step = 'menu'; ON.msg = ''; }
    else if (s === 'timeout' || s === 'error') { toast(T('NO SE PUDO CONECTAR', 'COULD NOT CONNECT'), T('prueba otra sala', 'try another room')); ON.step = 'menu'; ON.msg = ''; }
  }
  function myFighter() { var ro = vsRoster(); return ro[ON.me % ro.length]; }
  function hostLobby(locked) {
    D.Net.on(onlineMsg); var h = D.Lobby.host(myFighter(), locked);
    ON.step = 'lobbyhost'; ON.lockCode = h.code; ON.msg = T('tu sala aparece en la lista de los demás', 'your room shows up in everyone\'s list'); App.menuIdx = 0;
  }
  function doJoinRoom(r0, code) { D.Net.on(onlineMsg); if (D.Lobby.join(r0, code)) { ON.step = 'lobbyjoin'; ON.lockCode = ''; ON.msg = T('tocando la puerta…', 'knocking…'); App.menuIdx = 0; } }
  function joinRoom(r0) { if (r0.lk) onlOpenPad(r0); else doJoinRoom(r0, ''); }
  function quickDuel() {
    var tok = ON.qTok = (ON.qTok || 0) + 1;
    ON.step = 'lobbyjoin'; ON.lockCode = ''; ON.msg = T('buscando rival…', 'looking for a rival…'); App.menuIdx = 0;
    var tries = 0;
    (function look() {
      if (ON.step !== 'lobbyjoin' || ON.qTok !== tok) return;
      var open = (D.Lobby.rooms() || []).filter(function (r0) { return !r0.lk; });
      if (open.length) joinRoom(open[Math.floor(Math.random() * open.length)]);
      else if (++tries < 3 || !D.Lobby.ready) setTimeout(look, 1000);
      else {
        hostLobby(false); toast(T('NADIE ESPERABA', 'NOBODY WAS WAITING'), T('creamos tu sala: el próximo que busque te encuentra', 'we made your room: the next player who searches finds you'));
        (function watch() {
          if (ON.step !== 'lobbyhost' || ON.qTok !== tok || D.Net.status === 'open') return;
          var cand = (D.Lobby.rooms() || []).filter(function (r0) { return !r0.lk && r0.id < D.Lobby.id; }), other = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
          if (other && D.Net.status !== 'waiting') { joinRoom(other); return; }
          setTimeout(watch, 1500);
        })();
      }
    })();
  }
  function closeLobby() { if (D.Lobby) D.Lobby.close(); ON.lobbyOn = false; ON.qTok = (ON.qTok || 0) + 1; }
  function leaveOnline() { closeLobby(); D.Net.send({ t: 'bye' }); D.Net.close(); ON.step = 'menu'; ON.code = ''; ON.msg = ''; ON.gotHi = false; }
  function onlineMsg(m) {
    if (!m || typeof m.t !== 'string') return;
    var okCh = function (c) { return typeof c === 'string' && Object.prototype.hasOwnProperty.call(D.CHARS, c); };
    if (m.t === '_open') { if (D.Lobby) D.Lobby.connected(); ON.msg = T('¡conectado!', 'connected!'); var ro = vsRoster(); D.Net.send({ t: 'hi', ch: ro[ON.me % ro.length], v: NET_VER }); }
    else if (m.t === '_close') { closeLobby(); if (App.screen === 'fight' && App.M && App.M.opts.online) { toast(T('CONEXIÓN PERDIDA', 'CONNECTION LOST')); go('title'); } ON.step = 'menu'; ON.code = ''; ON.msg = ''; ON.gotHi = false; }
    else if (m.t === 'hi') { if (m.v !== NET_VER) { toast(T('VERSIONES DISTINTAS', 'DIFFERENT VERSIONS'), T('actualicen el juego los dos', 'both of you, refresh the game')); D.Net.close(); return; } if (ON.gotHi) return; ON.gotHi = true; ON.other = okCh(m.ch) ? m.ch : 'gorran'; if (D.Net.role === 'host') onlineStart(); }
    else if (m.t === 'start' && D.Net.role === 'guest' && (App.screen === 'online' || (App.screen === 'fight' && App.M && App.M.opts.online))) { App.run = null; startMatch('versus', true, 0, { online: 'guest', p1: okCh(m.p1) ? m.p1 : 'nima', p2: okCh(m.p2) ? m.p2 : 'gorran', stage: STAGES.indexOf(m.stage) >= 0 ? m.stage : 'moon' }); }
    else if (m.t === 'bye') { closeLobby(); if (App.screen === 'fight' && App.M && App.M.opts.online) { toast(T('TU RIVAL SE FUE', 'YOUR RIVAL LEFT')); go('title'); } D.Net.close(); ON.step = 'menu'; ON.code = ''; ON.msg = ''; }
    else if (m.t === 's' && App.M && App.M.opts.online === 'guest') { App.M.netQ = App.M.netQ || []; App.M.netQ.push(m); if (App.M.netQ.length > 8) App.M.netQ.shift(); }
    else if (m.t === 'i' && App.M && App.M.opts.online === 'host') NETIN.feed(m.c || {});
    else if (m.t === 'g' && App.M && App.M.opts.online && Number.isInteger(m.k) && App.time - (App.M.gestIn || -9) > 1) { App.M.gestIn = App.time; addGesture(App.M, App.M.opts.online === 'host' ? 1 : 0, m.k); }
  }
  // ---------- editor de rivales con código para compartir ----------
  var ED = { c: { ch: 0, st: 0, sp: 1, ag: 1, df: 1, hp: 1, my: 0 }, typing: false, buf: '' };
  var B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var ED_CHARS = ['gorran', 'sefa', 'ilsa', 'ilun', 'kesh', 'pim', 'sombra', 'oru', 'hayate', 'mai', 'daigo'];
  function edCfg() {
    var rs = vsRoster().filter(function (id) { return id !== 'nima'; }); if (!rs.length) rs = ['gorran'];
    var c = ED.c, u = S.usage || {}, tot = (u.light || 0) + (u.heavy || 0) + (u.special || 0) || 1;
    return { rival: ED.override || rs[c.ch % rs.length], stage: STAGES[c.st % STAGES.length], sp: c.sp, ag: c.ag, df: c.df, hp: c.hp,
      mirror: c.my ? (ED.mirror || [Math.round((u.light || 0) / tot * 15), Math.round((u.heavy || 0) / tot * 15), Math.round((u.special || 0) / tot * 15)]) : null };
  }
  function edCode() {
    var c = edCfg(), mi = c.mirror || [0, 0, 0];
    var v = [ED_CHARS.indexOf(c.rival) & 15, STAGES.indexOf(c.stage) & 15, c.sp, c.ag, c.df, c.hp, c.mirror ? 1 : 0, mi[0], mi[1], mi[2]];
    var bits = [4, 4, 2, 2, 2, 2, 1, 4, 4, 4], n = 0, sum = 0;
    v.forEach(function (x, i) { n = n * Math.pow(2, bits[i]) + x; sum += x * (i + 3); });
    n = n * 32 + (sum % 32);
    var out = ''; for (var i = 0; i < 7; i++) { out = B32[n % 32] + out; n = Math.floor(n / 32); }
    return out.slice(0, 3) + '-' + out.slice(3);
  }
  function edLoad(code) {
    var s0 = String(code).toUpperCase().replace(/[^A-Z0-9]/g, ''), n = 0;
    if (s0.length !== 7) { toast(T('CÓDIGO NO VÁLIDO', 'INVALID CODE')); return false; }
    for (var i = 0; i < 7; i++) { var d = B32.indexOf(s0[i]); if (d < 0) { toast(T('CÓDIGO NO VÁLIDO', 'INVALID CODE')); return false; } n = n * 32 + d; }
    var chk = n % 32; n = Math.floor(n / 32);
    var bits = [4, 4, 2, 2, 2, 2, 1, 4, 4, 4], v = [];
    for (var j = bits.length - 1; j >= 0; j--) { var p2 = Math.pow(2, bits[j]); v[j] = n % p2; n = Math.floor(n / p2); }
    var sum = 0; v.forEach(function (x, i) { sum += x * (i + 3); });
    if (sum % 32 !== chk || !ED_CHARS[v[0]] || !STAGES[v[1]]) { toast(T('CÓDIGO NO VÁLIDO', 'INVALID CODE')); return false; }
    if (!isUnlocked(ED_CHARS[v[0]])) { toast(T('ESE RIVAL AÚN NO LO CONOCES', 'YOU HAVE NOT MET THAT RIVAL YET'), T('sigue la historia para desbloquearlo', 'keep playing the story to unlock it')); return false; }
    ED.override = ED_CHARS[v[0]]; ED.c.st = v[1]; ED.c.sp = v[2]; ED.c.ag = v[3]; ED.c.df = v[4]; ED.c.hp = v[5]; ED.c.my = v[6]; ED.mirror = v[6] ? [v[7], v[8], v[9]] : null;
    toast(T('RIVAL CARGADO', 'RIVAL LOADED'), cap(D.CHARS[ED.override].name)); return true;
  }
  function savePng() {
    if (D.Portal.name !== 'none' || FRAMED) return;   // en portales la foto queda en la galería del juego
    try { canvas.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'shadow-katana-' + Date.now() + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png'); } catch (e) {}
  }

  var CRED = { t: 0 };
  function drawCredits(g, rdt) {
    CRED.t += rdt;
    scene.update(rdt, -300); scene.drawBack(g, titleCam);
    g.fillStyle = 'rgba(5,5,9,0.7)'; g.fillRect(0, 0, W, H);
    var L0 = [['t', 'Shadow Katana'], ['s', T('UN JUEGO DE DUELOS A LA LUZ DE LA LUNA', 'A GAME OF DUELS BY MOONLIGHT')], ['g'], ['h', T('IDEA Y DIRECCIÓN', 'IDEA AND DIRECTION')], ['n', 'Ale'], ['g'],
      ['h', T('ARTE, CÓDIGO Y MÚSICA', 'ART, CODE AND MUSIC')], ['n', T('hechos a mano, trazo a trazo', 'made by hand, stroke by stroke')], ['g'],
      ['h', T('LOS RIVALES', 'THE RIVALS')], ['n', 'Tetsuo  ·  Sayo  ·  Rin  ·  Kaede'], ['n', 'Kiri & Taro  ·  Yami' + (S.secretWon ? '  ·  Kage' : '')], ['n', 'Hayate  ·  Mai  ·  Daigo'], ['n', T('y 48 espadas en el camino', 'and 48 blades along the road')], ['g'],
      ['h', T('MÚSICA', 'MUSIC')], ['n', '«Shinrin-Yoku»  ·  Patrick de Arteaga'], ['n', '«Samurai»  ·  Tad'], ['n', 'CC BY 4.0'], ['g'],
      ['h', T('SONIDOS', 'SOUNDS')], ['n', 'BigSoundBank  ·  Joseph Sardin'], ['n', 'OpenGameArt  ·  artisticdude  ·  StarNinjas'], ['g'],
      ['h', T('Y AKARI', 'AND AKARI')], ['n', T('que aprendió a caminar sola', 'who learned to walk alone')], ['g'], ['g'], ['t', T('Gracias por jugar', 'Thank you for playing')]];
    var y = H + 20 - Math.min(CRED.t * 38, CRED.stop || 1e9);
    L0.forEach(function (l) {
      if (l[0] === 't') { serif(g, l[1], W / 2, y, 40, '#fff6e6'); y += 60; }
      else if (l[0] === 's') { spaced(g, l[1], W / 2, y, 10, D.CRIMSON, 4); y += 40; }
      else if (l[0] === 'h') { spaced(g, l[1], W / 2, y, 9, 'rgba(239,228,204,0.55)', 4); y += 28; }
      else if (l[0] === 'n') { serif(g, l[1], W / 2, y, 22, D.BONE, true); y += 34; }
      else y += 30;
    });
    if (!CRED.stop && y < H / 2 + 20) CRED.stop = CRED.t * 38;
    var done = !!CRED.stop && CRED.t * 38 - CRED.stop > 140;
    if (!App.transFn && ((done && CRED.t > 3) || (CRED.t > 1.5 && (I.pressed('Enter') || I.pressed('Escape') || I.takeTaps().length)))) { var cf = App.credFrom; App.credFrom = null; go(cf === 'extras' ? 'extras' : 'title'); }
  }
  var ENDING = { t: 0 };
  function drawEnding(g, rdt) {
    ENDING.t += rdt;
    scene.update(rdt, -200); scene.drawBack(g, titleCam);
    g.fillStyle = 'rgba(5,5,9,' + Math.min(0.8, ENDING.t * 0.2) + ')'; g.fillRect(0, 0, W, H);
    // tres finales según cómo jugaste: verdadero (sin perder), sereno (muchos parrys) o terco (caíste y volviste)
    var eKind = !S.storyLost ? 'true' : ((S.stats && S.stats.parries) || 0) >= 100 ? 'calm' : 'stubborn';
    var lines = (eKind === 'true' ? [T('Seis lunas. Ni una caída.', 'Six moons. Not a single fall.'), T('Akari dejó la espada sobre la ceniza del templo', 'Akari laid her sword upon the temple ashes'), T('y por primera vez la luna no la siguió.', 'and for the first time the moon did not follow her.')]
      : eKind === 'calm' ? [T('Seis lunas. Mil filos detenidos.', 'Six moons. A thousand edges stopped.'), T('Akari no ganó por golpear más fuerte,', 'Akari did not win by striking harder,'), T('sino por esperar el instante exacto.', 'but by waiting for the exact instant.')]
      : [T('Seis lunas. Muchas caídas. Ninguna rendición.', 'Six moons. Many falls. No surrender.'), T('Akari se levantó cada vez', 'Akari got up every single time'), T('hasta que la luna se cansó de verla caer.', 'until the moon grew tired of watching her fall.')]).concat([ T('Dicen que en el paso de la montaña', 'They say that at the mountain pass'), T('todavía se oye el acero cuando no hay viento.', 'steel can still be heard when there is no wind.')]);
    lines.forEach(function (ln, i) { var a = clamp((ENDING.t - 1 - i * 2.2) / 1.2, 0, 1); if (a > 0) { g.globalAlpha = a; serif(g, ln, W / 2, 150 + i * 52, i === 0 ? 30 : 21, i === 0 ? '#fff6e6' : D.BONE, i > 0); } });
    g.globalAlpha = 1;
    if (ENDING.t > 13) spaced(g, '— ' + T('FIN', 'THE END') + ' —', W / 2, 450, 12, D.CRIMSON, 5);
    if (ENDING.t > 14.5 && !S.storyLost) { g.save(); g.globalAlpha = clamp((ENDING.t - 14.5) / 1.2, 0, 1); g.font = 'italic 500 18px ' + D.SERIF; g.fillStyle = '#e8d49a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('Final verdadero: llegaste sin perder ni un duelo. La luna te recordará.', 'True ending: you came this far without losing a duel. The moon will remember you.'), W / 2, 486); g.restore(); if (!S.trueEnd) { S.trueEnd = 1; saveSettings(); } }
    else if (ENDING.t > 14.5) { g.save(); g.globalAlpha = clamp((ENDING.t - 14.5) / 1.2, 0, 1) * 0.85; g.font = 'italic 500 17px ' + D.SERIF; g.fillStyle = '#e8d49a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('Otro final espera a quien llegue sin perder un solo duelo.', 'Another ending awaits whoever arrives without losing a single duel.'), W / 2, 486); g.restore(); }
    var etaps = I.takeTaps().length;
    if (!App.transFn && ENDING.t > 2 && (I.pressed('Enter') || I.pressed('Escape') || etaps)) { ENDING.t = 0; var enx = ENDING.next; ENDING.next = null; if (enx === 'credits') { CRED.t = 0; CRED.stop = 0; } go(enx || 'title'); }
  }
  var LIST_SCREENS = {
    achievements: function () { return { title: T('Logros', 'Achievements'), rows: ACH.map(function (a) { return { label: L(a), desc: L(a.d), ok: !!S.ach[a.id] }; }) }; },
    challenges: function () { return { title: T('Retos', 'Challenges'), rows: CHAL.map(function (c) { return { label: L(c), desc: T('en cualquier duelo de historia', 'in any story duel'), ok: !!S.chal[c.id] }; }) }; },
    armory: function () {
      var memoK = todayKey() + '|' + coins() + '|' + JSON.stringify(S.cos || {}) + '|' + Object.keys(S.owned || {}).length + '|' + (LS.confirmKey || '') + '|' + S.lang + '|' + (S.adDay ? S.adDay.n : 0);
      if (LS.armMemo && LS.armMemo.k === memoK && App.time - LS.armMemo.t < 2) return LS.armMemo.v;
      var tch = isTouchDevice(), useTxt = tch ? T('toca de nuevo para usar', 'tap again to equip') : T('ENTER para usar', 'ENTER to equip');
      var row = function (it, i, key, cur, set, extra) {
        var unl = unlocked(it, key), eq = cur === i;
        var rr = rarity(it), desc = rr[0] + '  ·  ' + (unl ? (eq ? T('en uso', 'equipped') : useTxt) : '') + (unl ? '' : (it.price ? '◈ ' + it.price + '  ·  ' + (tch ? T('toca para comprar', 'tap to buy') : T('ENTER para comprar', 'ENTER to buy')) + (it.need ? '  ·  ' + T('o ', 'or ') + needText(it) : '') : needText(it)));
        return Object.assign({ label: L(it), desc: desc, ok: eq, pv: { k: key.charAt(0), i: i }, rar: rr[1], locked: !unl && !it.price, price: !unl && it.price ? it.price : 0, act: function () {
          if (unlocked(it, key)) { set(i); saveSettings(); return true; }
          if (!it.price) return false;
          if (coins() < it.price) { buy(key, it.price, function () {}); return false; }
          if (LS.confirmKey !== key || App.time - (LS.confirmAt || 0) > 4) { LS.confirmKey = key; LS.confirmAt = App.time; D.Audio.play('click'); toast(T('¿COMPRAR? ', 'BUY? ') + L(it).toUpperCase() + '  ·  ◈ ' + it.price, tch ? T('toca otra vez para confirmar', 'tap again to confirm') : T('ENTER otra vez para confirmar', 'ENTER again to confirm')); return false; }
          LS.confirmKey = null; buy(key, it.price, function () { set(i); saveSettings(); }); return false;
        } }, extra || {});
      };
      // en la tienda, de lo más barato a lo más caro (los índices guardados no cambian)
      var byPrice = function (arr) { return { forEach: function (fn) { arr.map(function (it, i) { return i; }).sort(function (a, b) { return (a === 0 ? -1 : b === 0 ? 1 : 0) || ((arr[a].price || 0) - (arr[b].price || 0)) || a - b; }).forEach(function (i) { fn(arr[i], i); }); } }; };
      var rows = [{ head: T('BUFANDA', 'SCARF') + '   ·   ◈ ' + coins() }];
      byPrice(SCARVES).forEach(function (c, i) { rows.push(row(c, i, 's' + i, S.cos.scarf | 0, function (v) { S.cos.scarf = v; }, { swatch: c.c })); });
      rows.push({ head: T('HOJA', 'BLADE') });
      byPrice(BLADES).forEach(function (b, i) { rows.push(row(b, i, 'b' + i, S.cos.blade | 0, function (v) { S.cos.blade = v; }, b.edge ? { swatch: b.edge } : {})); });
      rows.push({ head: T('ESTELA DEL CORTE', 'STRIKE TRAIL') });
      byPrice(TRAILS).forEach(function (t, i) { rows.push(row(t, i, 't' + i, S.cos.trail | 0, function (v) { S.cos.trail = v; }, t.t ? { swatch: t.t + '1)' } : { swatch: '#fff8e8' })); });
      rows.push({ head: T('TRAJE', 'OUTFIT') });
      byPrice(OUTFITS).forEach(function (o, i) { rows.push(row(o, i, 'o' + i, S.cos.outfit | 0, function (v) { S.cos.outfit = v; })); });
      rows.push({ head: T('EFECTO DE VICTORIA', 'VICTORY EFFECT') });
      byPrice(VFX).forEach(function (o, i) { rows.push(row(o, i, 'v' + i, S.cos.vfx | 0, function (v) { S.cos.vfx = v; })); });
      rows.push({ head: T('MÚSICA DEL MENÚ', 'MENU MUSIC') });
      byPrice(MMUSIC).forEach(function (o, i) { rows.push(row(o, i, 'm' + i, S.cos.mm | 0, function (v) { S.cos.mm = v; })); });
      // anuncio con premio (reglas de Poki): fila propia con 🎬, botón «🎬 Ver anuncio», sin icono de categoría;
      // en Poki sin tope visible ni aviso si no hay anuncio; en los demás, 3 al día
      if (D.Portal.hasRewarded && D.Portal.hasRewarded()) { var isPk = D.Portal.name === 'poki', adN = isPk ? 0 : S.adDay && S.adDay.d >= todayKey() ? (S.adDay.d > todayKey() ? 3 : S.adDay.n) : 0; rows.push({ head: T('MONEDAS GRATIS', 'FREE COINS') }); rows.push({ ad: true, label: '+30 ◈', desc: adN >= 3 ? T('ya viste 3 hoy · vuelve mañana', 'you watched 3 today · come back tomorrow') : T('Mira un anuncio corto y gana 30 monedas. Es opcional.', 'Watch a short ad and earn 30 coins. It is optional.'), locked: adN >= 3, act: function () { if (adN >= 3 || App.adBusy) return false; App.adBusy = true; D.Portal.rewardedBreak().then(function (ok) { App.adBusy = false; if (ok) { if (!isPk) S.adDay = { d: todayKey(), n: adN + 1 }; addCoins(30, 'gift'); LS.burst = { t: App.time }; D.Audio.play('perfect'); D.Audio.play('glint'); saveSettings(); LS.armMemo = null; } else if (!isPk) toast(T('NO HAY ANUNCIO AHORA', 'NO AD RIGHT NOW'), T('prueba más tarde', 'try again later')); }); return false; } }); }
      rows.push({ head: T('COFRE', 'CHEST') });
      rows.push({ label: T('Cofre de la luna', 'Moon chest'), desc: T('◈ 120  ·  un objeto que no tengas o entre 60 y 250 monedas', '◈ 120  ·  an item you don\'t own or 60–250 coins'), price: 120, rar: '#e0b25a', act: function () { openChest(); return false; } });
      var armV = { title: T('Tienda', 'Shop') + '  ◈ ' + coins(), rows: rows }; LS.armMemo = { k: memoK, t: App.time, v: armV }; return armV;
    },
    techs: function () { var tch = isTouchDevice(); return { title: T('Técnicas', 'Techniques'), rows: TECHS_LIST().map(function (t) { var key = tch ? (t[2] === 'left' ? T('JOYSTICK', 'JOYSTICK') : BTN_LABEL[t[2]] ? T(BTN_LABEL[t[2]][0], BTN_LABEL[t[2]][1]) : '') : bindLabel('solo', t[2]); var tip = tch ? (TECH_TOUCH[t[0]] ? T(TECH_TOUCH[t[0]][0], TECH_TOUCH[t[0]][1]) : t[3]) : t[3]; return { label: t[1], desc: key + (tip ? '  ·  ' + tip : ''), ok: !!S.techs[t[0]] }; }) }; },
    scroll: function () {
      return { title: T('Pergamino', 'Scroll'), rows: CHAPTERS.map(function (c, i) {
        var known = S.beaten && S.beaten[c.rival];
        var canTale = !c.secret && TALES[i] && (taleSeen(i, 'intro') || known);
        return { label: (c.secret ? '?' : ['I', 'II', 'III', 'IV', 'V', 'VI'][i]) + '  ·  ' + (known ? L(c) : '???'), desc: known ? L(STORY[i]) : T('vence este capítulo para leerlo', 'beat this chapter to read it'), long: !!known, ok: !!known, act: canTale ? function () { var back = function () { go('scroll'); }; playTale(i, 'intro', known ? function () { playTale(i, 'outro', back); } : back); } : null };
      }) };
    },
    records: function () {
      var r = S.records || {}, rows = [[T('Arcade', 'Arcade'), (r.arcade || 0) + ' / 6'], [T('Maestro', 'Master'), (r.master || 0) + ' / 6'], [T('Supervivencia', 'Survival'), (r.survival || 0) + T(' oleadas', ' waves')],
        [T('Un golpe', 'One hit'), (r.onehit || 0) + T(' seguidas', ' in a row')], [T('Contrarreloj', 'Time attack'), r.time ? r.time + 's' : '—'], [T('Desafío de hoy', "Today's challenge"), (S.daily && S.daily[todayKey()]) ? S.daily[todayKey()] + 's' : '—'],
        [T('Mejor racha', 'Best streak'), S.bestStreak || 0]];
      CHAPTERS.forEach(function (c, i) { var b = S.best[S.diff + ':' + i]; if (b) rows.push([(c.secret ? '✦' : ROMAN[i]) + '  ·  ' + L(c), b + 's']); });
      return { title: T('Récords', 'Records'), rows: rows.map(function (x) { return { label: x[0], desc: String(x[1]), stat: true }; }) };
    },
    stats: function () {
      var t = S.stats, rows = [[T('Duelos', 'Duels'), t.fights], [T('Victorias', 'Wins'), t.wins], [T('Derrotas', 'Losses'), t.losses], [T('Golpes', 'Hits'), t.hits], [T('Parrys', 'Parries'), t.parries], [T('Bloqueos', 'Blocks'), t.blocks],
        [T('Esquivas perfectas', 'Perfect dodges'), t.perfect], [T('Contraataques', 'Counters'), t.counters], [T('Remates', 'Finishers'), t.finishers], [T('Tiempo peleando', 'Time fighting'), Math.round((t.time || 0) / 60) + (isJa() ? '分' : ' min')],
        [T('Rango', 'Rank'), L(RANKS[rankIdx()]) + ' · ' + honor()]];
      return { title: T('Estadísticas', 'Statistics'), rows: rows.map(function (r) { return { label: r[0], desc: String(r[1] || 0), stat: true }; }) };
    }
  };
  // ---------- pantallas de Extras en tarjetas con ícono, animación y panel de detalle ----------
  var LIST_ICON = { achievements: 'seal', challenges: 'swords', techs: 'book', scroll: 'scroll', stats: 'stats', records: 'crown', armory: 'armory' };
  function drawList(g, name) {
    var LL = LIST_SCREENS[name](), all = LL.rows, items = [], kind = null;
    all.forEach(function (r) { if (r.head) { kind = r.head; return; } r.kind = kind; items.push(r); });
    drawMenuBg(g, LL.title, T('MENÚ  ›  EXTRAS', 'MENU  ›  EXTRAS'), 'extras');
    if (LS.idx >= items.length) LS.idx = 0;
    var isStat = name === 'stats' || name === 'records';
    var done0 = items.filter(function (r) { return r.ok && !r.stat; }).length;
    if (!isStat && name !== 'armory') { g.fillStyle = 'rgba(239,228,204,0.16)'; g.fillRect(62, 98, 220, 3); g.fillStyle = ACC; g.fillRect(62, 98, 220 * done0 / Math.max(1, items.length), 3); spaced(g, done0 + ' / ' + items.length, 294, 99, 9, 'rgba(239,228,204,0.65)', 2, false, 'left'); }
    var areaX = 62, areaW = Math.round(W * 0.6) - 62, cols = isStat ? 3 : 2, gx = 12, cwd = (areaW - (cols - 1) * gx) / cols, chg = isStat ? 84 : 64, top = 122;
    var visRows = Math.floor((H - top - 40) / (chg + 10)), rowSel = Math.floor(LS.idx / cols);
    var totalRows0 = Math.ceil(items.length / cols), rowPx = chg + 10;
    LS.scroll = LS.scroll || 0;
    var dpx = dragScroll('list', LS.scroll * rowPx, (totalRows0 - visRows) * rowPx), drow = Math.round(dpx / rowPx);
    if (drow !== LS.scroll) { LS.scroll = drow; if (rowSel < LS.scroll) LS.idx = Math.min(items.length - 1, LS.scroll * cols); else if (rowSel >= LS.scroll + visRows) LS.idx = Math.min(items.length - 1, (LS.scroll + visRows - 1) * cols); rowSel = Math.floor(LS.idx / cols); }
    if (rowSel < LS.scroll) LS.scroll = rowSel; if (rowSel >= LS.scroll + visRows) LS.scroll = rowSel - visRows + 1;
    var m = I.mouse(), ready = menuReady(), rects = [];
    items.forEach(function (r, i) {
      var row = Math.floor(i / cols) - LS.scroll; if (row < 0 || row >= visRows) return;
      var col = i % cols, x = areaX + col * (cwd + gx), y = top + row * (chg + 10), on = i === LS.idx, rc = { x: x, y: y, w: cwd, h: chg, i: i }; rects.push(rc);
      if (ready && m && App.mouseMoved && inRect(m, rc) && !on) { LS.idx = i; LS.selAt = App.time; D.Audio.play('click'); }
      var k = enterK(0.05 + (row * cols + col) * 0.03);
      g.save(); g.globalAlpha = k; g.translate((1 - k) * -18, 0);
      panel(g, x, y, cwd, chg, { hot: on, flat: true, noCorners: !on });
      if (on) { g.fillStyle = '#b3242f'; g.fillRect(x + 1, y + 1, 3, chg - 2); }
      if (isStat) {
        spaced(g, String(r.label).toUpperCase(), x + 16, y + 20, 8, 'rgba(239,228,204,0.6)', 2, false, 'left');
        g.font = 'italic 700 ' + (String(r.desc).length > 10 ? 20 : 28) + 'px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(r.desc, x + 16, y + 54);
      } else {
        var ix = x + 32, iy = y + chg / 2, ic = r.locked ? 'lock' : (name === 'armory' ? (r.kind && /HOJA|BLADE/i.test(r.kind) ? 'swords' : 'armory') : LIST_ICON[name]);
        if (r.ad) { g.font = '26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('🎬', ix, iy + (on ? Math.sin(App.time * 3) * 1.5 : 0)); }
        else if (r.swatch) { g.fillStyle = r.swatch; g.beginPath(); g.arc(ix, iy, 16, 0, 7); g.fill(); g.strokeStyle = 'rgba(239,228,204,0.6)'; g.lineWidth = 1.5; g.stroke(); }
        else if ((name === 'achievements' || name === 'challenges') && hanko(g, ix, iy, 30, ((i * 37) % 9 - 4) * 0.025, '月刀嵐雪影斬勝夕霧炎闇'.charAt(i % 11), !r.ok)) { if (!r.ok) { g.fillStyle = 'rgba(5,5,9,0.45)'; g.beginPath(); g.arc(ix, iy, 20, 0, 7); g.fill(); } }
        else { if (r.ok) { g.fillStyle = 'rgba(176,28,36,0.35)'; g.beginPath(); g.arc(ix, iy, 19, 0, 7); g.fill(); } inkIcon(g, ic, ix, iy + (on ? Math.sin(App.time * 3) * 1.5 : 0), 30, r.locked || !r.ok && name !== 'scroll' ? 'rgba(239,228,204,0.45)' : '#fff6e6'); }
        g.font = 'italic 600 ' + (r.label.length > 22 ? 14 : 16) + 'px ' + D.SERIF; g.fillStyle = r.locked ? 'rgba(239,228,204,0.4)' : (on ? '#fff6e6' : 'rgba(239,228,204,0.85)'); g.textAlign = 'left'; g.textBaseline = 'middle';
        var lab = r.label; while (g.measureText(lab).width > cwd - 74 && lab.length > 4) lab = lab.slice(0, -2) + '…';
        g.fillText(lab, x + 58, y + chg / 2 - (r.long ? 0 : 8));
        if (!r.long) { var sub = r.ad ? (r.locked ? T('VUELVE MAÑANA', 'COME BACK TOMORROW') : T('🎬 VER ANUNCIO', '🎬 WATCH AD')) : r.ok ? (name === 'armory' ? T('EN USO', 'EQUIPPED') : T('CONSEGUIDO', 'DONE')) : r.locked ? T('BLOQUEADO', 'LOCKED') : (name === 'techs' ? T('POR APRENDER', 'TO LEARN') : name === 'armory' ? (r.price ? '◈ ' + r.price : T('DISPONIBLE', 'AVAILABLE')) : T('PENDIENTE', 'PENDING')); spaced(g, sub, x + 58, y + chg / 2 + 12, 7.5, r.ok ? '#d8c48a' : 'rgba(239,228,204,0.45)', 2, false, 'left'); }
      }
      g.restore();
    });
    // estallido de monedas al cobrar el anuncio con premio
    if (LS.burst && App.time - LS.burst.t < 1.5) { var bt = App.time - LS.burst.t, adRc = rects.filter(function (rc) { return items[rc.i] && items[rc.i].ad; })[0]; if (adRc) { var bcx = adRc.x + 32, bcy = adRc.y + adRc.h / 2; g.save(); for (var bi = 0; bi < 16; bi++) { var ba = bi * 2.4, bv = 70 + (bi % 5) * 22, bxp = bcx + Math.cos(ba) * bv * bt, byp = bcy + Math.sin(ba) * bv * bt * 0.7 - 60 * bt + 120 * bt * bt; g.globalAlpha = Math.max(0, 1 - bt / 1.5); g.font = '700 ' + (14 + (bi % 3) * 3) + 'px ' + D.SANS; g.fillStyle = bi % 4 ? '#e8c46a' : '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('◈', bxp, byp); } g.globalAlpha = Math.max(0, 1 - bt / 1.5); g.font = 'italic 700 30px ' + D.SERIF; g.fillStyle = '#ffe9b0'; g.fillText('+30 ◈', bcx + 90, bcy - 10 - bt * 40); g.restore(); } }
    // flechas de scroll
    var totalRows = Math.ceil(items.length / cols);
    LS.arrows = [];
    if (LS.scroll > 0) { var upR = { x: areaX + areaW / 2 - 70, y: top - 24, w: 140, h: 26 }; LS.arrows.push({ r: upR, d: -1 }); plate(g, upR.x, upR.y + 13, upR.w, 22, inRect(I.mouse(), upR) ? 'hover' : 'ghost'); spaced(g, '▲  ' + T('MÁS', 'MORE'), areaX + areaW / 2, top - 11, 9, 'rgba(239,228,204,0.8)', 2); }
    if (LS.scroll + visRows < totalRows) { var dnY = top + visRows * (chg + 10) + 6, dnR = { x: areaX + areaW / 2 - 70, y: dnY - 13, w: 140, h: 26 }; LS.arrows.push({ r: dnR, d: 1 }); plate(g, dnR.x, dnY, dnR.w, 22, inRect(I.mouse(), dnR) ? 'hover' : 'ghost'); spaced(g, '▼  ' + T('MÁS', 'MORE'), areaX + areaW / 2, dnY, 9, 'rgba(239,228,204,0.8)', 2); }
    // panel de detalle
    var r0 = items[LS.idx];
    if (r0) {
      var px = Math.round(W * 0.6) + 24, pw = W - 40 - px, py = 122, ph = H - py - 46, dk = ease((App.time - (LS.selAt || 0)) / 0.3) * enterK(0.2);
      g.save(); g.globalAlpha = dk;
      panel(g, px, py, pw, ph);
      var bx = px + pw / 2, by = py + 64;
      if (r0.kind && name === 'armory') spaced(g, String(r0.kind).split('   ')[0], bx, py + 18, 8, 'rgba(244,234,214,0.5)', 3);
      g.save(); g.globalAlpha *= 0.3; g.fillStyle = r0.ok ? D.CRIMSON : 'rgba(239,228,204,0.4)'; g.beginPath(); g.arc(bx, by, 40 + Math.sin(App.time * 2) * 3, 0, 7); g.fill(); g.restore();
      if (isStat) { g.font = 'italic 700 40px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r0.desc, bx, by); }
      else if (name === 'armory' && r0.pv && 'sbto'.indexOf(r0.pv.k) >= 0) drawFitting(g, r0, bx, by);
      else if (name === 'armory' && r0.pv && r0.pv.k === 'm') { App.musPrev = MMUSIC[r0.pv.i] && MMUSIC[r0.pv.i].v || 'moon'; App.musPrevAt = App.time; g.save(); g.translate(bx, by); inkIcon(g, 'moon', 0, 0, 52, '#fff6e6'); g.restore(); spaced(g, T('ESCUCHANDO', 'LISTENING') + ' ♪', bx, by + 46, 8, 'rgba(232,212,154,0.8)', 3); }
      else if (r0.ad) { g.font = '54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('🎬', bx, by); }
      else if (r0.swatch) { g.fillStyle = r0.swatch; g.beginPath(); g.arc(bx, by, 30, 0, 7); g.fill(); }
      else { g.save(); g.translate(bx, by); g.rotate(Math.sin(App.time * 1.5) * 0.06); inkIcon(g, r0.locked ? 'lock' : (name === 'armory' ? 'armory' : LIST_ICON[name] || 'seal'), 0, 0, 58, '#fff6e6'); g.restore(); }
      g.font = 'italic 700 22px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var fitO = name === 'armory' && r0.pv && 'sbto'.indexOf(r0.pv.k) >= 0 ? 26 : 0;
      wrapText(g, String(r0.label), pw - 30).slice(0, 2).forEach(function (ln, li) { g.fillText(ln, bx, py + 130 + fitO + li * 26); });
      g.font = 'italic 400 14px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.8)';
      var dtx = isStat ? '' : String(r0.desc || '');
      wrapText(g, dtx, pw - 34).slice(0, fitO ? 7 : 9).forEach(function (ln, li) { g.fillText(ln, bx, py + 182 + fitO * 0.7 + li * 19); });
      if (!isStat) { var stt = r0.ad ? (r0.locked ? T('VUELVE MAÑANA', 'COME BACK TOMORROW') : T('🎬 VER ANUNCIO', '🎬 WATCH AD')) : r0.ok ? (name === 'armory' ? T('EN USO', 'EQUIPPED') : T('CONSEGUIDO', 'DONE')) : r0.locked ? T('BLOQUEADO', 'LOCKED') : (r0.act ? (r0.price ? T('COMPRAR  ◈ ', 'BUY  ◈ ') + r0.price : isTouchDevice() ? T('TOCA PARA USAR', 'TAP TO EQUIP') : T('ENTER PARA USAR', 'ENTER TO EQUIP')) : T('PENDIENTE', 'PENDING')); plate(g, bx - 85, py + ph - 32, 170, 28, r0.ok ? 'primary' : r0.act ? 'hover' : 'off'); LS.useR = { x: bx - 95, y: py + ph - 52, w: 190, h: 42 }; spacedFit(g, stt, bx, py + ph - 32, 8.5, r0.ok || r0.act ? '#fff8ec' : 'rgba(239,228,204,0.6)', 2.4, 150); }
      g.restore();
    }
    hintBar(g, isStat ? T('← → ↑ ↓  ELEGIR   ·   ESC  VOLVER', '← → ↑ ↓  SELECT   ·   ESC  BACK') : T('← → ↑ ↓  ELEGIR   ·   ENTER  USAR   ·   ESC  VOLVER', '← → ↑ ↓  SELECT   ·   ENTER  USE   ·   ESC  BACK'));
    if (!ready) return;
    var n = items.length, i0 = LS.idx;
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) LS.idx = Math.min(n - 1, LS.idx + 1);
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) LS.idx = Math.max(0, LS.idx - 1);
    if (I.pressed('ArrowDown') || I.pressed('KeyS')) LS.idx = Math.min(n - 1, LS.idx + cols);
    if (I.pressed('ArrowUp') || I.pressed('KeyW')) LS.idx = Math.max(0, LS.idx - cols);
    if (i0 !== LS.idx) { LS.selAt = App.time; D.Audio.play('click'); }
    var use = I.pressed('Enter') || I.pressed('Space');
    if (LS.useR && !isStat && I.peekTaps().some(function (tp) { return inRect(tp, LS.useR); })) { I.takeTaps(); use = true; }
    I.takeTaps().forEach(function (tp) { (LS.arrows || []).forEach(function (ar) { if (inRect(tp, ar.r)) { LS.idx = clamp(LS.idx + ar.d * visRows * cols, 0, items.length - 1); LS.selAt = App.time; D.Audio.play('click'); } }); rects.forEach(function (rc) { if (inRect(tp, rc)) { if (LS.idx === rc.i || tp.type === 'mouse') use = true; if (LS.idx !== rc.i) LS.selAt = App.time; LS.idx = rc.i; } }); });
    var cur = items[LS.idx];
    if (use && cur && cur.act) { if (cur.locked) D.Audio.play('broken'); else if (cur.act() !== false) D.Audio.play('glint'); }
    if (I.pressed('Escape') || I.pressed('Backspace')) go('extras');
  }


  // ---------- duelo: elegir luchadores y escenario ----------
  var VS = { a: 0, b: 1, st: 0 };

  function vsRoster() { return ALL_FIGHTERS.filter(isUnlocked); }
  var VS_FIGS = {};
  function vsFig(id, side) { var k = (side || 0) + ':' + id; return VS_FIGS[k] || (VS_FIGS[k] = new D.Fighter(id, 0, 1, 0)); }
  function drawVs(g) {
    var roster = ALL_FIGHTERS, n = roster.length, st = STAGES.slice(); if (S.secret) st.push('dark');
    var th = D.THEMES[st[VS.st % st.length]];
    var gkey = th.sky.join(), gr = VS.bg && VS.bgKey === gkey ? VS.bg : null; if (!gr) { gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.6, th.sky[2]); gr.addColorStop(1, th.sky[3]); VS.bg = gr; VS.bgKey = gkey; }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // el astro del escenario detrás del «VS»
    if (th.body !== 'none') { g.save(); var hlo = g.createRadialGradient(W / 2, 250, 60, W / 2, 250, 260); hlo.addColorStop(0, th.halo); hlo.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hlo; g.fillRect(W / 2 - 260, 0, 520, 510); var mg = g.createRadialGradient(W / 2 - 30, 240, 10, W / 2, 262, 124); mg.addColorStop(0, th.bodyC[0]); mg.addColorStop(0.92, th.bodyC[th.bodyC.length > 1 ? 1 : 0]); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.78; g.fillStyle = mg; g.beginPath(); g.arc(W / 2, 262, 124, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = 'rgba(5,5,9,0.45)'; g.fillRect(0, 0, W, H);
    g.fillStyle = th.ground; g.fillRect(0, 440, W, 100); var gfd = g.createLinearGradient(0, 400, 0, 440); gfd.addColorStop(0, 'rgba(0,0,0,0)'); gfd.addColorStop(1, th.ground); g.fillStyle = gfd; g.fillRect(0, 400, W, 40);   // el suelo se funde, sin banda
    var vgL = VS.vg || (VS.vg = (function () { var v0 = g.createLinearGradient(0, 0, 0, H); v0.addColorStop(0, 'rgba(4,4,8,0.7)'); v0.addColorStop(0.3, 'rgba(4,4,8,0)'); v0.addColorStop(0.75, 'rgba(4,4,8,0)'); v0.addColorStop(1, 'rgba(4,4,8,0.8)'); return v0; })()); g.fillStyle = vgL; g.fillRect(0, 0, W, H);
    grain(g, 0.04); cineBars(g, 26);
    goldText(g, T('Duelo', 'Duel'), W / 2, 50, 50, { align: 'center', weight: 'italic 600', blur: 14 });
    g.fillStyle = ACC; g.fillRect(W / 2 - 16, 76, 32, 1.5);
    if (VS.cpu === undefined) VS.cpu = true;
    // tira con todo el plantel: los bloqueados con candado
    var chipW = 38, sx0 = W / 2 - (n * chipW) / 2, chips = [];
    roster.forEach(function (id, i) {
      var cx = sx0 + i * chipW + chipW / 2, cy = 96, lk = !isUnlocked(id), selA = VS.a % n === i, selB = VS.b % n === i;
      chips.push({ x: cx - 17, y: cy - 17, w: 34, h: 34, i: i });
      if (lk) { g.fillStyle = 'rgba(239,228,204,0.25)'; g.beginPath(); g.arc(cx, cy, 2, 0, 7); g.fill(); }
      else { g.font = (selA || selB ? 'italic 700 22px ' : 'italic 600 17px ') + D.SERIF; g.fillStyle = selA || selB ? '#fff8ec' : 'rgba(244,234,214,0.5)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (selA || selB ? 26 : 21) + 'px ' + D.BRUSH; g.fillText(charKanji(id), cx, cy + 1); }   // cada luchador con su kanji a pincel
      if (selA) { g.fillStyle = ACC; g.fillRect(cx - 9, cy + 15, 18, 2); spaced(g, 'P1', cx, cy + 27, 7, '#e0505a', 1); } else if (selB) { g.fillStyle = 'rgba(244,234,214,0.8)'; g.fillRect(cx - 9, cy + 15, 18, 2); spaced(g, VS.cpu ? 'CPU' : 'P2', cx, cy + 27, 7, D.BONE, 1); }
    });
    var tdv = isTouchDevice();
    [['a', W * 0.26, 1, tdv ? (VS.side ? 'P1' : 'P1  ·  ' + T('ELIGIENDO', 'PICKING')) : 'P1 · A D'], ['b', W * 0.74, -1, (VS.cpu ? 'CPU' : 'P2') + (tdv ? (VS.side ? '  ·  ' + T('ELIGIENDO', 'PICKING') : '') : ' · ← →')]].forEach(function (side) {
      var id = roster[VS[side[0]] % n], f = vsFig(id, side[0]), C = D.CHARS[id], lk = !isUnlocked(id);
      f.face = side[2];
      f.update(App.dt, { dir: 0 }, { x: f.x + side[2] * 100, C: C }, { tryHit: function () {}, dust: function () {} }); f.updateCloth(App.dt, -380);
      var sc2 = 1.25 / Math.max(0.9, C.scale) * (C.scale > 1.2 ? 0.92 : 1);
      g.save(); g.beginPath(); if (side[2] > 0) g.rect(0, 0, W / 2 - 118, H); else g.rect(W / 2 + 118, 0, W / 2, H); g.clip();
      g.translate(side[1], 420); g.scale(sc2, sc2); g.translate(-f.x, -f.y);
      var rim0 = D.RIM; if (lk) { D.RIM = 'rgba(0,0,0,0)'; g.globalAlpha = 0.85; }
      f.draw(g, f.x + 200 * side[2]); D.RIM = rim0; g.restore();
      if (lk) {
        inkIcon(g, 'lock', side[1], 300, 40, '#fff6e6');
        serif(g, C.name, side[1], 452, 24, 'rgba(239,228,204,0.55)');
        g.font = 'italic 400 13px ' + D.SERIF; g.fillStyle = 'rgba(255,236,220,0.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
        wrapText(g, '🔒 ' + L(UNLOCK[id]), 250).slice(0, 2).forEach(function (ln, li) { g.fillText(ln, side[1], 478 + li * 16); });
      } else {
        serif(g, C.name, side[1], 452, 24, '#fff6e6');
        spaced(g, L(C.sub).toUpperCase(), side[1], 474, 9, 'rgba(239,228,204,0.6)', 3);
        if (C.trait) { g.font = 'italic 400 12px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.75)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L(C.trait), side[1], 494); }
      }
      spaced(g, '◀  ' + side[3] + '  ▶', side[1], 140, 9, 'rgba(239,228,204,0.7)', 2.5);
    });
    var stName = STAGE_NAMES()[st[VS.st % st.length]];
    inkHalo(g, W / 2, 262, 260, 140, 0.55); goldText(g, 'vs', W / 2, 262, 96, { align: 'center', weight: 'italic 600', blur: 24 });
    g.fillStyle = 'rgba(244,234,214,0.25)'; g.fillRect(W / 2 - 96, 268, 40, 1); g.fillRect(W / 2 + 56, 268, 40, 1);
    goldText(g, '‹   ' + stName + '   ›', W / 2, 346, 22, { align: 'center', weight: 'italic 500', blur: 8 });
    spaced(g, isTouchDevice() ? T('ESCENARIO  ·  TOCA PARA CAMBIAR', 'STAGE  ·  TAP TO CHANGE') : T('ESCENARIO  ·  W S / ↑ ↓', 'STAGE  ·  W S / ↑ ↓'), W / 2, 368, 8, 'rgba(239,228,204,0.5)', 3);
    hintBar(g, T('ENTER  PELEAR   ·   TAB  RIVAL   ·   C  MODO CINE   ·   ESC  VOLVER', 'ENTER  FIGHT   ·   TAB  RIVAL   ·   C  CINEMA MODE   ·   ESC  BACK'));
    var cpr = { x: W / 2 - 100, y: 128, w: 200, h: 32 }, cph = inRect(I.mouse(), cpr);
    spaced(g, (VS.cpu ? T('RIVAL: MÁQUINA', 'RIVAL: CPU') : T('RIVAL: JUGADOR 2', 'RIVAL: PLAYER 2')) + '   ⇄', W / 2, cpr.y + 16, 8.5, cph ? '#fff8ec' : 'rgba(244,234,214,0.7)', 3); g.fillStyle = cph ? ACC : 'rgba(244,234,214,0.2)'; g.fillRect(W / 2 - 20, cpr.y + 28, 40, 1);
    VS.cpuR = cpr;
    var locked = !isUnlocked(roster[VS.a % n]) || !isUnlocked(roster[VS.b % n]);
    var fbr = { x: W / 2 - 110, y: 430, w: 220, h: 50 }, fbh = inRect(I.mouse(), fbr);
    plate(g, W / 2 - 100, 455, 200, 42, locked ? 'off' : fbh ? 'hot' : 'primary');
    spaced(g, locked ? T('BLOQUEADO', 'LOCKED') : T('PELEAR  ›', 'FIGHT  ›'), W / 2, 455, 12, locked ? 'rgba(239,228,204,0.5)' : '#fff6e6', 5);
    var bkr = { x: 16, y: 30, w: 150, h: 56 };
    var bkh = inRect(I.mouse(), bkr); spaced(g, '‹   ' + T('VOLVER', 'BACK'), 40, 56, 9.5, bkh ? '#fff8ec' : 'rgba(244,234,214,0.7)', 4, false, 'left'); g.fillStyle = bkh ? ACC : 'rgba(244,234,214,0.25)'; g.fillRect(40, 68, bkh ? 90 : 26, 1.5);
    if (!menuReady()) return;
    var a0 = VS.a, b0 = VS.b;
    if (I.pressed('KeyD')) VS.a = (VS.a + 1) % n;
    if (I.pressed('KeyA')) VS.a = (VS.a - 1 + n) % n;
    if (I.pressed('ArrowRight')) VS.b = (VS.b + 1) % n;
    if (I.pressed('ArrowLeft')) VS.b = (VS.b - 1 + n) % n;
    if (I.pressed('KeyS') || I.pressed('ArrowDown')) { VS.st = (VS.st + 1) % st.length; D.Audio.play('click'); }
    if (I.pressed('KeyW') || I.pressed('ArrowUp')) { VS.st = (VS.st - 1 + st.length) % st.length; D.Audio.play('click'); }
    var goNow = I.pressed('Enter') || I.pressed('Space');
    if (I.pressed('Tab')) { VS.cpu = !VS.cpu; D.Audio.play('click'); }
    if (isTouchDevice() && !D.Pad.connected) VS.cpu = true;
    var chipSide = 0;
    I.takeTaps().forEach(function (tp) {
      var chip = null; chips.forEach(function (c) { if (inRect(tp, c)) chip = c; });
      if (chip) { if (VS.side) VS.b = chip.i; else VS.a = chip.i; chipSide++; }
      else if (inRect(tp, cpr)) { if (isTouchDevice() && !D.Pad.connected) toast(T('EN EL CELULAR SE PELEA CONTRA LA MÁQUINA', 'ON PHONES YOU FIGHT THE MACHINE'), T('conecta un mando para jugar de a dos', 'connect a controller to play two players')); else VS.cpu = !VS.cpu; }
      else if (tp.y > 122 && tp.y < 158 && Math.abs(tp.x - W / 2) > 110) { var sd = tp.x < W / 2 ? 'a' : 'b', cxs = tp.x < W / 2 ? W * 0.26 : W * 0.74; VS.side = sd === 'b' ? 1 : 0; VS[sd] = (VS[sd] + (tp.x < cxs ? -1 : 1) + n) % n; }
      else if (inRect(tp, bkr)) go(App.vsFrom === 'modes' ? 'modes' : 'title');
      else if (inRect(tp, fbr)) goNow = true;
      else if (tp.y > 325 && tp.y < 385 && Math.abs(tp.x - W / 2) < 150) VS.st = (VS.st + (tp.x < W / 2 - 40 ? -1 : 1) + st.length) % st.length;
      else if (tp.y > 400 && Math.abs(tp.x - W / 2) > 120) { VS.side = tp.x < W / 2 ? 0 : 1; }
      D.Audio.play('click');
    });
    if (a0 !== VS.a || b0 !== VS.b) D.Audio.play('click');
    if (I.pressed('Escape')) { go(App.vsFrom === 'modes' ? 'modes' : 'title'); return; }
    var pa = roster[VS.a % n], pb = roster[VS.b % n];
    if ((goNow || I.pressed('KeyC')) && locked) { D.Audio.play('armor'); var lid = !isUnlocked(pa) ? pa : pb; toast(D.CHARS[lid].name + T(' ESTÁ BLOQUEADO', ' IS LOCKED'), L(UNLOCK[lid])); return; }
    if (I.pressed('KeyC')) { App.run = null; startMatch('versus', false, 0, { p1: pa, p2: pb, stage: st[VS.st % st.length], cinema: true }); return; }
    if (goNow) { App.run = null; startMatch('versus', false, 0, { p1: pa, p2: pb, stage: st[VS.st % st.length], cpu2: !!VS.cpu }); }
  }
  function drawBracket(g) {
    var R = App.run;
    scene.update(App.dt, -420); scene.drawBack(g, titleCam);
    g.fillStyle = 'rgba(5,5,9,0.82)'; g.fillRect(0, 0, W, H);
    cineBars(g, 26);
    g.save(); g.globalAlpha = 0.1; g.font = '260px ' + D.BRUSH; g.fillStyle = '#c42d38'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('勝', W / 2, H / 2 + 20); g.restore();   // el kanji de la victoria, tenue, detrás del cuadro
    g.font = 'italic 700 34px ' + D.SERIF; var tnw = g.measureText(T('Torneo', 'Tourney')).width;
    goldText(g, T('Torneo', 'Tourney'), W / 2, 60, 34, { align: 'center' });
    goldRule(g, W / 2 - tnw / 2 - 90, 84, tnw + 180, 'both', 0.8); diamond(g, W / 2, 84.5, 6, GOLD_HI);
    if (!R) return;
    var m = R.matches;
    // con quién pelea cada jugador (si ya se sabe)
    var figOf = function (idx) { if (R.figs && R.figs[idx]) return R.figs[idx]; for (var mi = 0; mi < m.length; mi++) { var mm = m[mi]; if (mm.a === idx && mm.pa) return mm.pa; if (mm.b === idx && mm.pb) return mm.pb; } return null; };
    var ox = Math.round(W / 2 - 490);
    g.save(); g.translate(ox, 0);
    // cada nombre sin caja: aguada de tinta, nombre en cursiva y, si ya se sabe, el sello con el kanji de su luchador
    function box(x, y, idx, won, lost) {
      inkHalo(g, x, y, 230, 56, won ? 0.7 : 0.5);
      var fg = idx === undefined ? null : figOf(idx);
      if (idx === undefined) { brush(g, x - 22, y, 44, 2.5, 1, 7 + x % 5, 'rgba(239,228,204,0.25)', 1); return; }
      g.font = 'italic 600 17px ' + D.SERIF; g.fillStyle = lost ? 'rgba(239,228,204,0.32)' : '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(R.names[idx], x, y - (fg ? 5 : 0));
      if (fg && D.CHARS[fg]) { spaced(g, D.CHARS[fg].name, x, y + 11, 7.5, lost ? 'rgba(239,228,204,0.3)' : 'rgba(239,228,204,0.65)', 2); if (!lost) hanko(g, x - 78, y, 20, -0.08, charKanji(fg), !won); }
      if (won) brush(g, x - 22, y + 21, 44, 3, 1, 3 + x % 7, ACC, 0.95);
      if (lost) { g.save(); g.globalAlpha *= 0.55; brush(g, x - 46, y - 2, 92, 2.5, 1, 11 + y % 7, 'rgba(176,28,36,0.8)', 1); g.restore(); }   // tachado a pincel
    }
    // líneas del cuadro: trazos de pincel que unen cada pareja con su siguiente ronda; el camino del ganador va en carmesí
    function bl(x1, y1, x2, y2, hot, sd) { var dx = x2 - x1, dy = y2 - y1, ln = Math.sqrt(dx * dx + dy * dy); if (ln < 1) return; g.save(); g.translate(x1, y1); g.rotate(Math.atan2(dy, dx)); brush(g, 0, 0, ln, hot ? 3.2 : 2.2, 1, sd, hot ? ACC : 'rgba(239,228,204,0.42)', 1); g.restore(); }
    function join(xa, ya, yb, xm, xt, yt, wA, wB, sd) {
      bl(xa, ya, xm, ya, wA, sd); bl(xa, yb, xm, yb, wB, sd + 1);
      bl(xm, ya, xm, yt, wA, sd + 2); bl(xm, yb, xm, yt, wB, sd + 3);
      bl(xm, yt, xt, yt, wA || wB, sd + 4);
    }
    var w0 = m[0].winner, w1 = m[1].winner, ff = m[2] || {};
    join(312, 170, 230, 360, 412, 250, w0 !== undefined && w0 === m[0].a, w0 !== undefined && w0 === m[0].b, 20);
    join(312, 330, 390, 360, 412, 310, w1 !== undefined && w1 === m[1].a, w1 !== undefined && w1 === m[1].b, 30);
    join(592, 250, 310, 630, 672, 280, ff.winner !== undefined && ff.winner === ff.a, ff.winner !== undefined && ff.winner === ff.b, 40);
    box(220, 170, m[0].a, m[0].winner === m[0].a, m[0].winner !== undefined && m[0].winner !== m[0].a); box(220, 230, m[0].b, m[0].winner === m[0].b, m[0].winner !== undefined && m[0].winner !== m[0].b);
    box(220, 330, m[1].a, m[1].winner === m[1].a, m[1].winner !== undefined && m[1].winner !== m[1].a); box(220, 390, m[1].b, m[1].winner === m[1].b, m[1].winner !== undefined && m[1].winner !== m[1].b);
    var f2 = m[2] || { a: m[0].winner, b: m[1].winner };
    box(500, 250, f2.a, f2.winner === f2.a && f2.winner !== undefined, f2.winner !== undefined && f2.winner !== f2.a);
    box(500, 310, f2.b, f2.winner === f2.b && f2.winner !== undefined, f2.winner !== undefined && f2.winner !== f2.b);
    box(760, 280, R.champion, R.champion !== undefined, false);
    spaced(g, T('SEMIFINALES', 'SEMIFINALS'), 220, 130, 9, 'rgba(239,228,204,0.55)', 3); spaced(g, 'FINAL', 500, 210, 9, 'rgba(239,228,204,0.55)', 3); spaced(g, T('CAMPEÓN', 'CHAMPION'), 760, 240, 9, '#e0505a', 3);
    if (R.champion !== undefined) seal(g, 760 + 108, 280, 26, -0.08);
    g.restore();
    var cur = !R.over ? m[R.round] : null, mm0 = I.mouse();
    if (cur) spaced(g, T('SIGUIENTE: ', 'NEXT: ') + R.names[cur.a].toUpperCase() + '  VS  ' + R.names[cur.b].toUpperCase(), W / 2, 438, 10, D.BONE, 2.5);
    var stR = cur ? { x: W / 2 - 100, y: 458, w: 200, h: 38 } : null;
    if (stR) btn(g, stR, T('EMPEZAR  ›', 'START  ›'), inRect(mm0, stR), true, 11);
    var bkR = { x: 30, y: 42, w: 120, h: 32 }, bkT = { x: 16, y: 30, w: 150, h: 56 };
    btn(g, bkR, '‹  ' + (R.over ? T('MENÚ', 'MENU') : T('SALIR', 'QUIT')), inRect(mm0, bkT), false, 9.5);
    if (R.round === 0 && !R.over) spaced(g, isTouchDevice() ? T('TOCA UN NOMBRE: PERSONA O MÁQUINA (CPU)', 'TAP A NAME: HUMAN OR MACHINE (CPU)') : T('TECLAS 1-4 O TOCA UN NOMBRE: PERSONA O MÁQUINA (CPU)', 'KEYS 1-4 OR TAP A NAME: HUMAN OR MACHINE (CPU)'), W / 2, 104, 8, 'rgba(255,246,230,0.7)', 2);
    if (!isTouchDevice()) spaced(g, R.over ? T('ESC  MENÚ', 'ESC  MENU') : T('ENTER  EMPEZAR   ·   ESC  SALIR', 'ENTER  START   ·   ESC  QUIT'), W / 2, H - 13, 8.5, 'rgba(239,228,204,0.55)', 2.4);
    if (R.pick) { drawTourneyPick(g, R); return; }
    if (!menuReady()) return;
    var taps = I.takeTaps(), goStart = false, goBack = false;
    taps = taps.filter(function (tp) { if (inRect(tp, bkT)) { goBack = true; return false; } if (stR && inRect(tp, { x: stR.x - 10, y: stR.y - 8, w: stR.w + 20, h: stR.h + 16 })) { goStart = true; return false; } return true; });
    if (I.pressed('Escape') || goBack) { D.Audio.play('click'); App.run = null; go('modes'); return; }
    if (R.round === 0 && !R.over) {
      var slots = [[220, 170], [220, 230], [220, 330], [220, 390]], tog = -1;
      [0, 1, 2, 3].forEach(function (k) { if (I.pressed('Digit' + (k + 1))) tog = k; });
      taps = taps.filter(function (tp) { var hit = false; slots.forEach(function (sl, k) { if (Math.abs(tp.x - ox - sl[0]) < 90 && Math.abs(tp.y - sl[1]) < 18) { tog = k; hit = true; } }); return !hit; });
      if (tog > 0 && isTouchDevice() && !D.Pad.connected) { toast(T('EN EL CELULAR SOLO TÚ ERES PERSONA', 'ON PHONES ONLY YOU ARE HUMAN'), T('los demás son la máquina', 'the rest are the machine')); tog = -1; }
      if (tog >= 0) { R.cpu[tog] = !R.cpu[tog]; if (R.figs) { if (R.cpu[tog]) tourneyCpuFigs(); else delete R.figs[tog]; } tourneyNames(); D.Audio.play('click'); }
    }
    if (cur && (I.pressed('Enter') || I.pressed('Space') || goStart)) { D.Audio.play('glint'); startTourneyMatch(); }
  }

  // selector de luchador del torneo: sobre el cuadro, sin cajas (kanji grande a pincel, nombre, flechas y la fila de todos)
  function drawTourneyPick(g, R) {
    var TR = vsRoster(), P = R.pick, who = P.queue[0], n = TR.length; P.t += App.dt; P.sel = ((P.sel % n) + n) % n;
    var id = TR[P.sel], C = D.CHARS[id], k = ease(P.t / 0.35), cy = 262;
    g.save(); g.globalAlpha = 0.95 * k; g.fillStyle = '#060509'; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalAlpha = k;
    spaced(g, T('ELIGE TU LUCHADOR', 'CHOOSE YOUR FIGHTER'), W / 2, 128, 10, 'rgba(239,228,204,0.7)', 3.4);
    g.font = 'italic 600 26px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(R.names[who], W / 2, 160);
    g.fillStyle = ACC; g.fillRect(W / 2 - 16, 180, 32, 1.5);
    inkHalo(g, W / 2, cy, 360, 200, 0.6);
    var bob = Math.sin(App.time * 2) * 2;
    g.save(); g.font = '150px ' + D.BRUSH; g.fillStyle = '#c42d38'; g.globalAlpha *= 0.92; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(176,28,36,0.45)'; g.shadowBlur = 24; g.fillText(charKanji(id), W / 2, cy - 6 + bob); g.restore();
    g.font = 'italic 700 34px ' + D.SERIF; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.fillText(cap(C.name), W / 2, cy + 92);
    var sub = C.sub ? L(C.sub) : ''; if (C.trait) sub += (sub ? '  ·  ' : '') + L(C.trait); if (sub) spaced(g, sub.toUpperCase(), W / 2, cy + 120, 8.5, 'rgba(239,228,204,0.6)', 2.6);
    var lA = { x: W / 2 - 250, y: cy - 50, w: 90, h: 100 }, rA = { x: W / 2 + 160, y: cy - 50, w: 90, h: 100 }, m = I.mouse();
    [[lA, '‹'], [rA, '›']].forEach(function (a) { var hv = m && inRect(m, a[0]); g.font = 'italic 500 ' + (hv ? 64 : 56) + 'px ' + D.SERIF; g.fillStyle = hv ? '#fff6e6' : 'rgba(239,228,204,0.6)'; g.fillText(a[1], a[0].x + a[0].w / 2, cy); });
    // la fila con todos los luchadores (toca uno para elegirlo)
    var cw = Math.min(46, (W - 200) / n), x0 = W / 2 - (n - 1) * cw / 2, rowY = cy + 160, cells = [];
    TR.forEach(function (fid, i) { var cx = x0 + i * cw, on = i === P.sel; cells.push({ x: cx - cw / 2, y: rowY - 22, w: cw, h: 44, i: i }); g.font = (on ? 26 : 20) + 'px ' + D.BRUSH; g.fillStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.42)'; g.fillText(charKanji(fid), cx, rowY); if (on) { g.fillStyle = ACC; g.fillRect(cx - 9, rowY + 18, 18, 2); } });
    var okR = { x: W / 2 - 90, y: H - 74, w: 180, h: 38 };
    btn(g, okR, T('ELEGIR  ›', 'CHOOSE  ›'), m && inRect(m, okR), true, 11);
    if (!isTouchDevice()) spaced(g, T('← →  CAMBIAR   ·   ENTER  ELEGIR   ·   ESC  VOLVER', '← →  CHANGE   ·   ENTER  CHOOSE   ·   ESC  BACK'), W / 2, H - 13, 8.5, 'rgba(239,228,204,0.55)', 2.4);
    g.restore();
    if (P.t < 0.25) { I.takeTaps(); return; }
    var d = 0, ok = false, back = false;
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) d = -1; if (I.pressed('ArrowRight') || I.pressed('KeyD')) d = 1;
    if (I.pressed('Enter') || I.pressed('Space') || I.pressed('KeyJ')) ok = true; if (I.pressed('Escape') || I.pressed('Backspace')) back = true;
    if (padHit && padHit(0)) ok = true;
    I.takeTaps().forEach(function (tp) {
      if (inRect(tp, { x: lA.x - 20, y: lA.y - 20, w: lA.w + 40, h: lA.h + 40 })) d = -1;
      else if (inRect(tp, { x: rA.x - 20, y: rA.y - 20, w: rA.w + 40, h: rA.h + 40 })) d = 1;
      else if (inRect(tp, { x: okR.x - 10, y: okR.y - 8, w: okR.w + 20, h: okR.h + 16 })) ok = true;
      else cells.forEach(function (c) { if (inRect(tp, c)) { P.sel = c.i; D.Audio.play('click'); } });
    });
    if (d) { P.sel = (P.sel + d + n) % n; D.Audio.play('click'); }
    if (back) { R.pick = null; D.Audio.play('click'); return; }
    if (ok) {
      R.figs[who] = TR[P.sel]; P.queue.shift(); D.Audio.play('glint');
      if (P.queue.length) { P.sel = Math.max(0, TR.indexOf(R.figs[P.queue[0]])); P.t = 0; }
      else { R.pick = null; R.pickDone = true; startTourneyMatch(); }
    }
  }

  // ---------- galería de rivales ----------
  var GAL = { idx: 0, figs: {} };
  var GAL_LIST = ['gorran', 'sefa', 'ilsa', 'hayate', 'mai', 'daigo', 'ilun', 'kesh', 'pim', 'sombra', 'oru'];
  var BIOS = {
    gorran: { es: 'Guarda un paso de montaña desde hace veinte inviernos. Nunca se ha movido de su sitio… hasta hoy.', en: 'He has guarded a mountain pass for twenty winters. He has never moved from his spot… until today.' },
    sefa: { es: 'Bailarina antes que espadachina. Pelea como cae una hoja: nunca donde la esperas.', en: 'A dancer before a swordswoman. She fights like a falling leaf: never where you expect.' },
    ilsa: { es: 'Cruzó el puente de la tormenta mil veces. Su lanza mide dos pasos más que tu valor.', en: 'She has crossed the storm bridge a thousand times. Her spear is two steps longer than your courage.' },
    ilun: { es: 'Te enseñó a sostener la espada. Ahora quiere saber si aprendiste a soltarla.', en: 'She taught you to hold the sword. Now she wants to know if you learned to let go.' },
    kesh: { es: 'Maestro de la niebla. Entrena a su aprendiz dejándolo mirar cómo caen los demás.', en: 'Master of the mist. He trains his apprentice by letting him watch others fall.' },
    pim: { es: 'Aprendiz de Kiri. Valiente cuando su maestro mira, rápido para correr cuando no.', en: "Kiri's apprentice. Brave while his master watches, quick to run when he doesn't." },
    sombra: { es: 'Nació del miedo de Akari. Conoce cada uno de tus golpes, porque son los suyos.', en: "Born from Akari's fear. It knows every strike you make, because they are its own." },
    hayate: { es: 'Llegó al valle con dos hojas cortas y ninguna prisa. Pelea como el viento entre los árboles: de todos lados a la vez.', en: 'He came to the valley with two short blades and no hurry. He fights like wind through trees: from every side at once.' },
    mai: { es: 'Bailaba en la corte hasta que el abanico se volvió de acero. Cada vuelta suya es una pregunta que no quieres responder.', en: 'She danced at court until her fan turned to steel. Each of her turns is a question you do not want to answer.' },
    daigo: { es: 'Leñador del norte. Dicen que una vez partió una montaña por la mitad solo para cruzar más rápido.', en: 'A woodcutter from the north. They say he once split a mountain in half just to cross it faster.' },
    oru: { es: 'Nadie ha visto su cara. Solo su máscara, y casi siempre demasiado tarde.', en: 'No one has seen her face. Only the mask, and almost always too late.' }
  };
  function drawGallery(g) {
    drawMenuBg(g, T('Galería', 'Gallery'), T('MENÚ  ›  EXTRAS', 'MENU  ›  EXTRAS'), 'extras');
    var id = GAL_LIST[GAL.idx], C = D.CHARS[id], met = (S.met && S.met[id]) || (UNLOCK[id] && isUnlocked(id)) || id === 'sefa' || id === 'ilsa' || id === 'gorran';
    var f = GAL.figs[id] || (GAL.figs[id] = new D.Fighter(id, 0, 1, 0));
    f.update(App.dt, { dir: 0 }, { x: 500, C: C }, { tryHit: function () {}, dust: function () {} });
    f.updateCloth(App.dt, -380);
    // pedestal y silueta
    g.fillStyle = 'rgba(239,228,204,0.06)'; g.beginPath(); g.ellipse(270, 430, 120, 14, 0, 0, Math.PI * 2); g.fill();
    var gsc = 1.55 / C.scale; g.save(); g.translate(270, 432); g.scale(gsc, gsc); g.translate(-f.x, -f.y);
    var oldR = D.RIM; D.RIM = met ? 'rgba(239,228,204,0.85)' : 'rgba(239,228,204,0.15)';
    f.draw(g, f.x + 300); D.RIM = oldR;
    g.restore();
    // ficha
    var x = 470;
    serif(g, met ? C.name : '???', x + 140, 132, 34, '#fff6e6');
    spaced(g, met ? L(C.sub).toUpperCase() : T('AÚN NO LO CONOCES', 'NOT MET YET'), x + 140, 162, 10, 'rgba(239,228,204,0.6)', 3);
    if (!met && UNLOCK[id]) { g.font = 'italic 400 15px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.7)'; g.textAlign = 'left'; g.textBaseline = 'top'; drawPadlock(g, x + 10, 206, 16, false, 'rgba(239,228,204,0.6)'); g.fillText(L(UNLOCK[id]), x + 28, 198); }
    goldRule(g, x + 110, 176, 160, 'right', 0.8); diamond(g, x + 110, 176.5, 5, GOLD_HI);
    if (met) {
      g.font = 'italic 400 16px ' + D.SERIF; g.fillStyle = 'rgba(239,228,204,0.85)'; g.textAlign = 'left'; g.textBaseline = 'top';
      var ly = 196; wrapText(g, L(BIOS[id]), 300).forEach(function (ln) { g.fillText(ln, x, ly); ly += 22; });
      var stats = [[T('VIDA', 'HEALTH'), C.hp / 240], [T('VELOCIDAD', 'SPEED'), C.speed / 280], [T('ALCANCE', 'REACH'), (C.blade * C.scale) / 175], [T('GUARDIA', 'GUARD'), C.guard / 135]];
      stats.forEach(function (st, i) {
        var yy = 318 + i * 26;
        spaced(g, st[0], x, yy, 9, 'rgba(239,228,204,0.6)', 2.5, false, 'left');
        g.fillStyle = 'rgba(239,228,204,0.16)'; g.fillRect(x + 110, yy - 2, 180, 4);
        var gsg = g.createLinearGradient(x + 110, 0, x + 290, 0); gsg.addColorStop(0, '#c9ab70'); gsg.addColorStop(1, '#fffaf0'); g.fillStyle = gsg; g.fillRect(x + 110, yy - 2.5, 180 * clamp(st[1], 0.05, 1), 5);
      });
      var nb = (S.beaten && S.beaten[id]) || 0;
      spaced(g, T('VENCIDO ', 'DEFEATED ') + nb + T(nb === 1 ? ' VEZ' : ' VECES', nb === 1 ? ' TIME' : ' TIMES'), x, 432, 10, nb ? D.CRIMSON : 'rgba(239,228,204,0.4)', 3, false, 'left');
    }
    spaced(g, (GAL.idx + 1) + ' / ' + GAL_LIST.length, 270, 470, 10, 'rgba(239,228,204,0.5)', 3);
    hintBar(g, T('← →  CAMBIAR   ·   ESC  VOLVER', '← →  BROWSE   ·   ESC  BACK'));
    if (!menuReady()) return;
    var n = GAL_LIST.length;
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) { GAL.idx = (GAL.idx + 1) % n; D.Audio.play('click'); }
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) { GAL.idx = (GAL.idx - 1 + n) % n; D.Audio.play('click'); }
    if (I.pressed('Escape')) { go('extras'); return; }
    I.takeTaps().forEach(function (tp) {
      if (tp.x < W / 2) GAL.idx = (GAL.idx - 1 + n) % n; else GAL.idx = (GAL.idx + 1) % n;
      D.Audio.play('click');
    });
  }

  // ---------- elegir capítulo ----------
  var CH = { idx: 0 };
  function drawChapters(g) {
    drawMenuBg(g, T('Historia', 'Story'), T('MENÚ  ›  HISTORIA', 'MENU  ›  STORY'), 'title');
    // adelanto de los episodios extra (de pago; en Poki no se muestra)
    if (D.Portal.name !== 'poki') { var epR = { x: W - 520, y: 46, w: 330, h: 28 }, epH = inRect(I.mouse(), epR); spaced(g, T('EPISODIO VII  ·  PRÓXIMAMENTE', 'EPISODE VII  ·  COMING SOON'), W - 200, 60, 8.5, epH ? '#fff8ec' : 'rgba(232,212,154,0.7)', 3.4, false, 'right'); if (menuReady() && I.peekTaps().some(function (tp) { return inRect(tp, epR); })) { I.takeTaps(); toast(T('EPISODIO VII · EL PUERTO DE LAS LINTERNAS', 'EPISODE VII · THE LANTERN HARBOR'), T('muy pronto · los capítulos I–VI siguen gratis', 'coming soon · chapters I–VI stay free')); } }
    var n = S.secret ? MAIN + 1 : MAIN, gap = 14, cw = Math.min(185, (W - 124 - (n - 1) * gap) / n), x0 = W / 2 - (n * cw + (n - 1) * gap) / 2, y0 = 122, chh = 290;
    var m = I.mouse(), RN = ['I', 'II', 'III', 'IV', 'V', 'VI', '✦'], ready = menuReady();
    var rects = [], dt = App.dt;
    if (CH.idx >= n) CH.idx = n - 1;
    CHAPTERS.slice(0, n).forEach(function (c, i) {
      var x = x0 + i * (cw + gap), locked = c.secret ? !S.secret : i > (S.progress || 0), on = i === CH.idx;
      var ek = enterK(0.05 + i * 0.05), lift = on ? 10 * ease((App.time - (CH.selAt || 0)) / 0.25) : 0;
      var y = y0 - lift + (1 - ek) * 30;
      rects.push({ x: x, y: y0 - 10, w: cw, h: chh + 10, i: i });
      if (ready && m && App.mouseMoved && m.x > x && m.x < x + cw && m.y > y0 && m.y < y0 + chh && CH.idx !== i) { CH.idx = i; CH.selAt = App.time; D.Audio.play('click'); }
      g.save(); g.globalAlpha = ek;
      // pintura del capítulo con su rival vivo
      g.save(); g.beginPath(); g.rect(x, y, cw, chh); g.clip();
      g.drawImage(artSky(c.theme, Math.round(cw), chh), x, y);
      var f = artFig('ch', i, [c.rival, 600, -1, 1]), cc = { dir: 0 };
      f.practT -= dt;
      if (on && !locked && f.practT <= 0 && (f.state === 'idle' || f.state === 'walk')) { f.practT = 1.4 + Math.random() * 1.6; cc[['light', 'heavy'][Math.floor(Math.random() * 2)]] = true; }
      f.update(dt, cc, f, titleDummy); f.x = 600; f.face = -1; f.updateCloth(dt, -350);
      var sc = chh / 430 * (on ? 1.06 : 1);
      g.translate(x + cw / 2, y + chh * 0.8); g.scale(sc, sc); g.translate(-600, -G);
      var rim0 = D.RIM; if (locked) { g.globalAlpha = ek * 0.5; D.RIM = 'rgba(0,0,0,0)'; }
      f.draw(g, 900);
      g.restore();
      D.RIM = rim0;
      if (locked) { var lkg = g.createLinearGradient(0, y, 0, y + chh); lkg.addColorStop(0, 'rgba(6,5,9,0.82)'); lkg.addColorStop(0.5, 'rgba(6,5,9,0.7)'); lkg.addColorStop(1, 'rgba(6,5,9,0.9)'); g.fillStyle = lkg; g.fillRect(x, y, cw, chh); }
      // marco y franja de información
      var bandG = g.createLinearGradient(0, y + chh - 110, 0, y + chh); bandG.addColorStop(0, 'rgba(5,5,9,0)'); bandG.addColorStop(0.45, 'rgba(5,5,9,0.72)'); bandG.addColorStop(1, 'rgba(5,5,9,0.9)'); g.fillStyle = bandG; g.fillRect(x, y + chh - 110, cw, 110);
      // pergamino colgante: varillas de madera arriba y abajo, sin marco
      [y - 5, y + chh + 1].forEach(function (ry) { g.fillStyle = on ? 'rgba(52,36,28,1)' : 'rgba(30,22,18,0.95)'; g.fillRect(x - 6, ry, cw + 12, 4); g.fillStyle = on ? 'rgba(239,228,204,0.7)' : 'rgba(239,228,204,0.25)'; g.fillRect(x - 9, ry, 3, 4); g.fillRect(x + cw + 6, ry, 3, 4); });

      if (on) { g.fillStyle = ACC; g.fillRect(x + cw / 2 - 18, y + chh + 14, 36, 2); }
      spaced(g, RN[i], x + cw / 2, y + 24, 13, on ? '#fff6e6' : 'rgba(239,228,204,0.7)', 3, true);
      // kanji a pincel de cada capítulo (luna, atardecer, tormenta, nieve, niebla, fuego, oscuridad)
      var KJ = ['月', '夕', '嵐', '雪', '霧', '炎', '闇'][i]; if (KJ) { g.save(); g.globalAlpha *= locked ? 0.22 : on ? 0.95 : 0.6; g.font = (on ? 46 : 40) + 'px ' + D.BRUSH; g.fillStyle = '#c42d38'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (S.gfx > 0) { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 8; } g.fillText(KJ, x + cw / 2, y + 62); g.restore(); }
      var beaten = c.secret ? S.secretWon : (i < (S.progress || 0) || (S.done && i === MAIN - 1));
      if (locked) {
        g.save(); g.fillStyle = 'rgba(239,228,204,0.35)'; g.fillRect(x + cw / 2 - 10, y + chh - 44, 20, 1); g.restore();
        spaced(g, c.secret ? '???' : T('BLOQUEADO', 'LOCKED'), x + cw / 2, y + chh - 26, 8, 'rgba(239,228,204,0.5)', 2.5);
      } else {
        var cfs = 17; g.font = 'italic 600 17px ' + D.SERIF; while (cfs > 10 && g.measureText(L(c)).width > cw - 12) { cfs--; g.font = 'italic 600 ' + cfs + 'px ' + D.SERIF; }
        serif(g, L(c), x + cw / 2, y + chh - 60, cfs, '#fff6e6');
        spaced(g, ('VS ' + D.CHARS[c.rival].name).toUpperCase(), x + cw / 2, y + chh - 36, 9, 'rgba(239,228,204,0.75)', 3);
        var bb = S.best[S.diff + ':' + i]; if (hasRoad(i)) { var ldn = levelsDone(i); g.fillStyle = 'rgba(239,228,204,0.15)'; g.fillRect(x + 16, y + chh - 20, cw - 32, 3); g.fillStyle = ldn >= LV_N ? '#d8c48a' : D.CRIMSON; g.fillRect(x + 16, y + chh - 20, (cw - 32) * ldn / LV_N, 3); spaced(g, ldn + ' / ' + LV_N, x + cw / 2, y + chh - 9, 7.5, 'rgba(239,228,204,0.6)', 2); } else if (bb) spaced(g, '◷ ' + bb + 's', x + cw / 2, y + chh - 16, 8, 'rgba(239,228,204,0.5)', 2);
        if (beaten) { if (!hanko(g, x + cw - 20, y + 22, 26, -0.12, '勝')) { g.fillStyle = 'rgba(176,28,36,0.92)'; g.fillRect(x + cw - 32, y + 10, 24, 24); } }
      }
      g.restore();
    });
    // detalle del capítulo elegido
    var cs = CHAPTERS[CH.idx], lockedS = cs.secret ? !S.secret : CH.idx > (S.progress || 0), beatenS = cs.secret ? S.secretWon : (CH.idx < (S.progress || 0) || (S.done && CH.idx === MAIN - 1));
    var dk = ease((App.time - (CH.selAt || 0)) / 0.3) * enterK(0.3);
    g.save(); g.globalAlpha = dk;
    if (lockedS) serif(g, cs.secret ? T('Algo se mueve en la oscuridad… gana un duelo sin recibir daño.', 'Something stirs in the dark… win a duel without taking damage.') : T('Vence el capítulo anterior para abrir este.', 'Beat the previous chapter to open this one.'), W / 2, y0 + chh + 34, 17, 'rgba(239,228,204,0.7)', true);
    else serif(g, quoteL(L(cs.quote)), W / 2, y0 + chh + 34, 18, D.BONE, true);
    if (!lockedS) {
      var pr = { x: W / 2 - 100, y: y0 + chh + 56, w: 200, h: 38 }, hp = inRect(m, pr);
      plate(g, pr.x + 6, pr.y + 19, pr.w - 12, 38, hp ? 'hot' : 'primary');
      spaced(g, T('PELEAR  ›', 'FIGHT  ›'), W / 2, pr.y + 19, 12, '#fff6e6', 4);
      CH.playR = pr;
      if (beatenS) { var rr = { x: W / 2 + 120, y: pr.y, w: 170, h: 38 }; CH.remR = rr; plate(g, rr.x + 6, rr.y + 19, rr.w - 12, 30, inRect(m, rr) ? 'hover' : 'ghost'); spaced(g, (isTouchDevice() ? T('REVANCHA', 'REMATCH') : T('REVANCHA (R)', 'REMATCH (R)')) + (S.rematchWon && S.rematchWon[CH.idx] ? ' ✓' : ''), rr.x + rr.w / 2, rr.y + 19, 9, '#fff6e6', 2.5); } else CH.remR = null;
    } else { CH.playR = null; CH.remR = null; }
    g.restore();
    if (CH.remR) hintBar(g, T('← →  ELEGIR   ·   ENTER  PELEAR   ·   R  REVANCHA   ·   ESC  VOLVER', '← →  SELECT   ·   ENTER  FIGHT   ·   R  REMATCH   ·   ESC  BACK'));
    else hintBar(g, T('← →  ELEGIR   ·   ENTER  PELEAR   ·   ESC  VOLVER', '← →  SELECT   ·   ENTER  FIGHT   ·   ESC  BACK'));
    if (!ready) return;
    var i0 = CH.idx;
    if (I.pressed('ArrowRight') || I.pressed('KeyD')) CH.idx = (CH.idx + 1) % n;
    if (I.pressed('ArrowLeft') || I.pressed('KeyA')) CH.idx = (CH.idx - 1 + n) % n;
    if (i0 !== CH.idx) { CH.selAt = App.time; D.Audio.play('click'); }
    if (I.pressed('Escape') || I.pressed('Backspace')) { go('title'); return; }
    var go2 = I.pressed('Enter') || I.pressed('Space') || I.pressed('NumpadEnter'), goRematch = I.pressed('KeyR');
    I.takeTaps().forEach(function (tp) {
      if (CH.playR && inRect(tp, CH.playR)) go2 = true;
      else if (CH.remR && inRect(tp, CH.remR)) goRematch = true;
      else rects.forEach(function (r) { if (inRect(tp, r)) { if (CH.idx === r.i || tp.type === 'mouse') go2 = true; if (CH.idx !== r.i) CH.selAt = App.time; CH.idx = r.i; } });
    });
    var cc2 = CHAPTERS[CH.idx], lk = cc2.secret ? !S.secret : CH.idx > (S.progress || 0), won2 = cc2.secret ? S.secretWon : (CH.idx < (S.progress || 0) || (S.done && CH.idx === MAIN - 1));
    if (goRematch) { if (won2) { D.Audio.play('glint'); startMatch('story', false, CH.idx, { rematch: true }); } else D.Audio.play('armor'); return; }
    if (go2) { if (lk) { D.Audio.play('armor'); return; } D.Audio.play('glint'); if (hasRoad(CH.idx)) { LV.ch = CH.idx; LV.idx = Math.min(levelsDone(CH.idx), LV_N - 1); var chI = CH.idx, toLv = function () { if (!taleSeen(chI, 'intro')) playTale(chI, 'intro', function () { go('levels'); }); else go('levels'); }; if (chI > 0 && levelsDone(chI) === 0 && !taleSeen(chI - 1, 'outro') && TALES[chI - 1] && TALES[chI - 1].outro) playTale(chI - 1, 'outro', toLv); else toLv(); } else startMatch('story', false, CH.idx, { rematch: false }); }
  }


  // ---------- pantalla de controles (cambiar teclas) ----------
  var CTL = { tab: 0, row: 0, col: 0, capture: false, capT: 0, flashMsg: '', flashT: 0 };
  var TABS = [
    { set: 'solo', es: '1 jugador', en: '1 player' },
    { set: 'p1', es: 'Jugador 1 · a dos', en: 'Player 1 · two-player' },
    { set: 'p2', es: 'Jugador 2 · a dos', en: 'Player 2 · two-player' }
  ];
  var ACT_NAMES = {
    left: { es: 'Izquierda', en: 'Left' }, right: { es: 'Derecha', en: 'Right' }, jump: { es: 'Saltar', en: 'Jump' },
    block: { es: 'Bloquear', en: 'Block', hes: 'toque a tiempo = parry', hen: 'timed tap = parry' }, light: { es: 'Golpe rápido', en: 'Quick strike' },
    heavy: { es: 'Golpe pesado', en: 'Heavy strike' }, roll: { es: 'Rodar / esquivar', en: 'Roll / dodge' }, special: { es: 'Especial', en: 'Special' },
    stance: { es: 'Cambiar postura', en: 'Switch stance', hes: 'alta · media · baja', hen: 'high · mid · low' }
  };
  var CTL_X0 = 130, CTL_COL = [600, 740], CTL_Y0 = 150, CTL_GAP = 31;

  function assignBind(set, action, slot, code) {
    if (code === 'KeyP') { toast(T('LA P ES PARA PAUSA', 'P IS FOR PAUSE'), T('elige otra tecla', 'pick another key')); return false; }
    var B = KEYS[set], prev = B[action][slot];
    if (code) {
      var sets = set === 'solo' ? ['solo'] : ['p1', 'p2'];
      sets.forEach(function (st) { ACTIONS.forEach(function (a) { for (var i = 0; i < 2; i++) if (KEYS[st][a][i] === code && !(st === set && a === action && i === slot)) KEYS[st][a][i] = st === set ? (prev || '') : ''; }); });
    }
    B[action][slot] = code;
    saveSettings();
  }

  function controlsInput() {
    var nRows = ACTIONS.length + 2;
    if (CTL.capture) {
      if (App.time - CTL.capT < 0.12) { I.takeTaps(); return; }
      var codes = I.pressedCodes(), set = TABS[CTL.tab].set, act = ACTIONS[CTL.row];
      if (codes.indexOf('Escape') >= 0) { CTL.capture = false; D.Audio.play('click'); return; }
      if (codes.indexOf('Backspace') >= 0 || codes.indexOf('Delete') >= 0) { assignBind(set, act, CTL.col, ''); CTL.capture = false; D.Audio.play('click'); return; }
      var code = codes.filter(function (c) { return c !== 'Escape'; })[0];
      for (var mb = 0; mb < 3 && !code; mb++) if (I.mousePressed(mb)) code = 'Mouse' + mb;
      if (I.takeTaps().some(function (tp) { return tp.type === 'touch'; })) { CTL.capture = false; D.Audio.play('click'); return; }
      if (code) { var okB = assignBind(set, act, CTL.col, code); CTL.capture = false; if (okB === false) { D.Audio.play('armor'); return; } D.Audio.play('glint'); CTL.flashMsg = L(ACT_NAMES[act]).split('  ')[0] + ' = ' + keyName(code); CTL.flashT = 1.6; }
      return;
    }
    if (I.pressed('Escape')) { go('settings'); return; }
    if (I.pressed('ArrowDown')) { CTL.row = (CTL.row + 1) % nRows; D.Audio.play('click'); }
    if (I.pressed('ArrowUp')) { CTL.row = (CTL.row - 1 + nRows) % nRows; D.Audio.play('click'); }
    if (I.pressed('ArrowLeft') || I.pressed('ArrowRight')) { CTL.col = 1 - CTL.col; D.Audio.play('click'); }
    if (I.pressed('Tab') || I.pressed('KeyQ') || I.pressed('KeyE')) { CTL.tab = (CTL.tab + (I.pressed('KeyQ') ? 2 : 1)) % 3; D.Audio.play('click'); }
    var activate = I.pressed('Enter') || I.pressed('Space') || I.pressed('NumpadEnter');
    if ((I.pressed('Backspace') || I.pressed('Delete')) && CTL.row < ACTIONS.length) { assignBind(TABS[CTL.tab].set, ACTIONS[CTL.row], CTL.col, ''); D.Audio.play('click'); }
    // ratón / toque
    var m = I.mouse();
    if (m && App.mouseMoved) hitCtl(m, false);
    I.takeTaps().forEach(function (tp) { if (hitCtl(tp, true)) activate = true; });
    if (activate) {
      D.Audio.play('click');
      if (CTL.row < ACTIONS.length) { CTL.capture = true; CTL.capT = App.time; }
      else if (CTL.row === ACTIONS.length && !(CTL.confirmAt && App.time - CTL.confirmAt < 3)) { CTL.confirmAt = App.time; D.Audio.play('click'); }
      else if (CTL.row === ACTIONS.length) { CTL.confirmAt = 0; var set = TABS[CTL.tab].set; KEYS[set] = cloneBinds(DEFAULT_BINDS)[set]; S.binds = KEYS; saveSettings(); CTL.flashMsg = T('Teclas restauradas', 'Keys restored'); CTL.flashT = 1.6; }
      else go('settings');
    }
  }
  function hitCtl(p, click) {
    // pestañas
    for (var t = 0; t < 3; t++) { var tx = 230 + t * 250; if (p.y > 92 && p.y < 120 && Math.abs(p.x - tx) < 115) { if (click) { CTL.tab = t; D.Audio.play('click'); } return false; } }
    for (var r = 0; r < ACTIONS.length; r++) {
      var y = CTL_Y0 + r * CTL_GAP + 6;
      for (var c = 0; c < 2; c++) if (Math.abs(p.x - CTL_COL[c]) < 60 && Math.abs(p.y - y) < CTL_GAP / 2) { CTL.row = r; CTL.col = c; return click; }
    }
    var yb = CTL_Y0 + ACTIONS.length * CTL_GAP + 22;
    var bR = CTL.btR || [];
    if (bR[0] ? inRect(p, bR[0]) : (p.y > yb - 16 && p.y < yb + 16 && p.x > CTL_X0 && p.x < CTL_X0 + 240)) { CTL.row = ACTIONS.length; return click; }
    if (bR[1] ? inRect(p, bR[1]) : (p.y > yb - 16 && p.y < yb + 16 && p.x > CTL_X0 + 300 && p.x < CTL_X0 + 500)) { CTL.row = ACTIONS.length + 1; return click; }
    return false;
  }

  // tecla dibujada como tecla de verdad: borde, sombra abajo y brillo arriba
  function keyCap(g, cx, y, w, label, st, k) {
    var h = 24, x = cx - w / 2, top = y - h / 2 - (st === 'sel' ? 1 : 0);
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.55)'; rrect(g, x, top + 3, w, h, 5); g.fill();
    g.fillStyle = st === 'cap' ? 'rgba(176,28,36,' + (0.55 + Math.sin(App.time * 9) * 0.25) + ')' : st === 'sel' ? 'rgba(176,28,36,0.95)' : 'rgba(30,26,34,0.92)';
    rrect(g, x, top, w, h, 5); g.fill();
    g.strokeStyle = st === 'sel' || st === 'cap' ? 'rgba(255,246,230,0.95)' : 'rgba(239,228,204,0.35)'; g.lineWidth = 1; rrect(g, x + 0.5, top + 0.5, w - 1, h - 1, 5); g.stroke();
    g.fillStyle = 'rgba(255,255,255,' + (st ? 0.14 : 0.05) + ')'; rrect(g, x + 3, top + 2, w - 6, 5, 3); g.fill();
    g.font = '700 ' + (label.length > 7 ? 10.5 : 12) + 'px ' + D.SANS; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = label === '—' ? 'rgba(239,228,204,0.3)' : '#fff6e6'; g.globalAlpha *= k;
    g.fillText(label, cx, top + h / 2 + 1);
    g.restore();
  }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function drawControls(g) {
    drawMenuBg(g, T('Controles', 'Controls'), T('MENÚ  ›  AJUSTES', 'MENU  ›  SETTINGS'), 'settings-ctl');
    var cdt = uiDt(CTL);
    // pestañas con raya que se desliza
    var txT = 230 + CTL.tab * 250; if (CTL.tabX === undefined) CTL.tabX = txT; CTL.tabX += (txT - CTL.tabX) * Math.min(1, cdt * 14);
    TABS.forEach(function (tb, i) {
      var tx = 230 + i * 250, on = i === CTL.tab;
      spaced(g, L(tb).toUpperCase(), tx, 104 + (on ? -1 : 0), 10, on ? '#fff6e6' : 'rgba(239,228,204,0.4)', 2.5);
    });
    g.fillStyle = ACC; g.fillRect(CTL.tabX - 62, 117, 124, 3); g.fillStyle = GOLD_HI; g.fillRect(CTL.tabX - 62, 117, 124, 1); diamond(g, CTL.tabX, 118.5, 6, GOLD_HI);
    var set = TABS[CTL.tab].set;
    spaced(g, T('PRINCIPAL', 'PRIMARY'), CTL_COL[0], 132, 8, 'rgba(239,228,204,0.45)', 2.5);
    spaced(g, T('ALTERNATIVA', 'ALTERNATE'), CTL_COL[1], 132, 8, 'rgba(239,228,204,0.45)', 2.5);
    // franja de la fila elegida: se desliza de una fila a otra
    var tgt = CTL.row < ACTIONS.length ? CTL_Y0 + CTL.row * CTL_GAP + 6 : null;
    if (tgt !== null) {
      if (CTL.hlY === undefined) CTL.hlY = tgt; CTL.hlY += (tgt - CTL.hlY) * Math.min(1, cdt * 16);
      selBar(g, CTL_X0 - 24, CTL.hlY, CTL_COL[1] + 80 - CTL_X0 + 24, CTL_GAP - 6, 1, 0.5);
    }
    ACTIONS.forEach(function (a, r) {
      var k = enterK(0.06 + r * 0.03), y = CTL_Y0 + r * CTL_GAP + 6, on = r === CTL.row;
      g.save(); g.globalAlpha = k; g.translate((1 - k) * -20, 0);
      // separador fino
      goldRule(g, CTL_X0 - 24, y + CTL_GAP / 2 - 1, CTL_COL[1] + 80 - CTL_X0 + 24, 'both', 0.14);
      var nm = ACT_NAMES[a], lbl = L(nm);
      g.font = 'italic 500 18px ' + D.SERIF; g.fillStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.75)'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(lbl, CTL_X0 + (on ? 6 : 0), y);
      if (nm.hes) { var lw = g.measureText(lbl).width; spaced(g, T(nm.hes, nm.hen).toUpperCase(), CTL_X0 + (on ? 6 : 0) + lw + 16, y + 1, 7.5, on ? 'rgba(239,228,204,0.7)' : 'rgba(239,228,204,0.38)', 2, false, 'left'); }
      for (var c = 0; c < 2; c++) {
        var code = KEYS[set][a][c], sel = on && c === CTL.col, cap = sel && CTL.capture;
        keyCap(g, CTL_COL[c], y, 104, cap ? T('pulsa…', 'press…') : (code ? keyName(code) : '—'), cap ? 'cap' : sel ? 'sel' : '', 1);
      }
      g.restore();
    });
    var yb = CTL_Y0 + ACTIONS.length * CTL_GAP + 22;
    [[CTL.confirmAt && App.time - CTL.confirmAt < 3 ? T('¿Seguro? otra vez', 'Sure? once more') : T('Restaurar teclas', 'Restore defaults'), CTL_X0], [T('Volver', 'Back'), CTL_X0 + 320]].forEach(function (bt, i) {
      var on = CTL.row === ACTIONS.length + i;
      g.font = 'italic 600 ' + (on ? 21 : 19) + 'px ' + D.SERIF;
      var tw = g.measureText(bt[0]).width;
      plate(g, bt[1] - 14, yb, tw + 28, 34, on ? 'primary' : 'ghost'); CTL.btR = CTL.btR || []; CTL.btR[i] = { x: bt[1] - 18, y: yb - 20, w: tw + 36, h: 40 };
      g.fillStyle = on ? '#fff6e6' : 'rgba(239,228,204,0.7)'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(bt[0], bt[1], yb);
    });
    var help = CTL.capture ? T('PULSA UNA TECLA O BOTÓN DEL RATÓN   ·   ESC CANCELA   ·   RETROCESO BORRA', 'PRESS A KEY OR MOUSE BUTTON   ·   ESC CANCELS   ·   BACKSPACE CLEARS')
      : T('↑ ↓ ← →  ELEGIR   ·   ENTER  CAMBIAR   ·   TAB  PESTAÑA   ·   ESC  VOLVER', '↑ ↓ ← →  SELECT   ·   ENTER  CHANGE   ·   TAB  NEXT TAB   ·   ESC  BACK');
    if (!isTouchDevice()) spaced(g, help, W / 2, H - 13, 8.5, 'rgba(239,228,204,0.55)', 2.2);
    if (CTL.flashT > 0) { CTL.flashT -= App.dt; g.globalAlpha = Math.min(1, CTL.flashT * 2); spaced(g, CTL.flashMsg.toUpperCase(), W / 2, H - 44, 10, D.BONE, 3); g.globalAlpha = 1; }
    if (menuReady()) controlsInput();
  }

  function drawOverlay(g) {
    App.overlayT += App.dt;
    var a = clamp(App.overlayT * 4, 0, 1);
    g.fillStyle = 'rgba(5,5,9,' + 0.72 * a + ')'; g.fillRect(0, 0, W, H);
    g.globalAlpha = a;
    if (App.overlay === 'pause') {
      g.fillStyle = 'rgba(5,5,9,' + 0.5 * a + ')'; g.fillRect(0, 0, W, H);
      // cabe entero en pantallas bajas: el espacio entre opciones se ajusta a cuántas hay
      var pIt = menuItems(), pGap = Math.min(44, (H - 92 - 196) / Math.max(1, pIt.length - 1));
      goldText(g, T('Pausa', 'Paused'), W / 2, 108, 56, { align: 'center', weight: 'italic 600', blur: 14 });
      g.fillStyle = ACC; g.fillRect(W / 2 - 14, 140, 28, 2);
      drawMenu(g, pIt, W / 2, 196, pGap, 'center');
      // guardado visible, en su propio sitio (arriba a la derecha)
      if (S.savedAt) { var sm = Math.floor((Date.now() - S.savedAt) / 60000); spaced(g, '◆  ' + (sm < 1 ? T('GUARDADO HACE UN MOMENTO', 'SAVED A MOMENT AGO') : T('GUARDADO HACE ', 'SAVED ') + sm + T(' MIN', ' MIN AGO')), W - 40, 48, 7.5, 'rgba(239,228,204,0.45)', 2.5, false, 'right'); }
    } else if (App.overlay === 'result') {
      // final de película: título grande a la izquierda, una frase, cifras grandes y el menú numerado
      var rg = RESG || (RESG = (function () { var r0 = g.createLinearGradient(0, 0, 620, 0); r0.addColorStop(0, 'rgba(4,4,8,0.86)'); r0.addColorStop(0.7, 'rgba(4,4,8,0.45)'); r0.addColorStop(1, 'rgba(4,4,8,0)'); return r0; })());
      g.fillStyle = rg; g.fillRect(0, 0, 620, H);
      var M = App.M, win = M.winner === M.f[0], rk = D.easeOut(clamp(App.overlayT / 0.6, 0, 1));
      var pvK = clamp((App.overlayT || 0) / 0.8, 0, 1); if (pvK > 0 && pvK < 1 && !App.resInk) { App.resInk = true; D.Audio.play('ink'); } if (pvK <= 0) App.resInk = false;
      g.save(); g.globalAlpha = 0.16 * rk; g.beginPath(); g.rect(W - 450, H / 2 + 10 - 220, 440, 440 * D.easeOut(pvK)); g.clip(); g.font = '380px ' + D.BRUSH; g.fillStyle = win || M.mode !== 'story' ? '#c42d38' : '#f4ead6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(win || M.mode !== 'story' ? '勝' : '敗', W - 230 + (1 - rk) * 40, H / 2 + 10); g.restore();
      var title = M.mode === 'story' ? (win ? T('Victoria', 'Victory') : T('Derrota', 'Defeat')) : T('Gana ', 'Winner: ') + cap((win ? M.f[0] : M.f[1]).C.name);
      if (win || M.mode !== 'story') goldText(g, title, 64 - (1 - rk) * 20, 86, 76, { weight: 'italic 600', blur: 18 }); else { g.save(); g.font = 'italic 600 76px ' + D.SERIF; g.fillStyle = 'rgba(214,204,186,0.78)'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 64 - (1 - rk) * 20, 86); g.restore(); }
      // capítulo terminado: rótulo encima del título y el kanji del capítulo a pincel, grande y tenue
      if (win && M.mode === 'story' && !App.run && !M.tutorialMatch && !M.opts.custom && !M.opts.training && !M.opts.road && M.opts.lv === LV_N - 1) {
        var RNc = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
        g.save(); g.globalAlpha = rk; spaced(g, (chLbl(RNc[M.ch] || '') + (isJa() ? '・' + T('COMPLETADO', 'COMPLETE') : T('  ·  COMPLETADO', '  ·  COMPLETE'))), 66, 38, 11, '#e0505a', 3.4, true, 'left'); g.restore();
      }
      // logros ganados en el duelo: un sello por logro, uno tras otro, con su sonido
      if (M.achQ && M.achQ.length) { M.achShown = M.achShown || 0; M.achQ.slice(0, 4).forEach(function (nm, ai) { var at = App.overlayT - 1.1 - ai * 0.55; if (at <= 0) return; if (M.achShown <= ai) { M.achShown = ai + 1; D.Audio.play('taiko'); } var ax = W - 90 - ai * 128, ay = H - 150, skA = at < 0.16 ? 2 - (at / 0.16) : 1; g.save(); g.globalAlpha = Math.min(1, at * 6); hanko(g, ax, ay, 40 * skA, -0.1 + ai * 0.05, '勝'); g.restore(); g.save(); g.globalAlpha = Math.min(1, at * 4); g.font = 'italic 500 14px ' + D.SERIF; g.fillStyle = 'rgba(244,234,214,0.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; var nmW = wrapText(g, nm, 118).slice(0, 2); nmW.forEach(function (ln, li) { g.fillText(ln, ax, ay + 38 + li * 16); }); g.restore(); }); spaced(g, T('LOGROS', 'ACHIEVEMENTS'), W - 90 - (Math.min(4, M.achQ.length) - 1) * 64, H - 196, 8, 'rgba(244,234,214,0.5)', 3); }
      if (M.firstWin) { var stT = App.overlayT - 0.7; if (stT > 0) { if (!M.stamped) { M.stamped = true; D.Audio.play('taiko'); D.Audio.play('ink'); } var sk3 = stT < 0.18 ? 2.2 - 1.2 * (stT / 0.18) : 1; g.save(); g.globalAlpha = Math.min(1, stT * 6); seal(g, 400, 92, 64 * sk3, -0.12); g.restore(); if (stT < 0.5) { g.save(); g.globalAlpha = (0.5 - stT) * 0.6; g.strokeStyle = ACC; g.lineWidth = 2; g.beginPath(); g.arc(400, 92, 40 + stT * 120, 0, 7); g.stroke(); g.restore(); } spaced(g, T('PRIMER SELLO', 'FIRST SEAL'), 448, 92, 8, 'rgba(244,234,214,0.65)', 3, false, 'left'); } }
      // una sola frase (lo más importante que pasó)
      var msg = '', sent = function (t0) { t0 = t0.toLowerCase(); var i0 = /^[¡¿«]/.test(t0) ? 1 : 0; t0 = t0.slice(0, i0) + t0.charAt(i0).toUpperCase() + t0.slice(i0 + 1); return t0.replace(/([.!?…]\s+)([a-záéíóúñ])/g, function (m0, a0, b0) { return a0 + b0.toUpperCase(); }); };
      if (App.run) {
        var R1 = App.run;
        if (R1.type === 'tourney') msg = R1.over ? T('¡Campeón: ', 'Champion: ') + R1.names[R1.champion] + '!' : T('Gana ', 'Winner: ') + R1.names[R1.matches[R1.lastIdx !== undefined ? R1.lastIdx : R1.round - 1].winner];
        else if (R1.over) msg = (R1.newRecord ? T('¡Nuevo récord! ', 'New record! ') : '') + (R1.type === 'time' && R1.done ? T('Tiempo total ', 'Total time ') + R1.total.toFixed(1) + ' s' : T('Victorias: ', 'Wins: ') + R1.wins);
        else { var hpP = R1.hp && M.f[0].C.hp ? Math.round(100 * R1.hp / M.f[0].C.hp) + ' %' : ''; msg = (R1.type === 'tower' ? T('Piso ', 'Floor ') + R1.wins + ' / 50 ' + T('superado', 'cleared') : R1.type === 'survival' ? T('Oleada ', 'Wave ') + R1.wins + T(' superada', ' cleared') : R1.type === 'onehit' ? T('Racha de ', 'Streak of ') + R1.wins : T('Victorias: ', 'Wins: ') + R1.wins) + (hpP ? T('  ·  vida ', '  ·  health ') + hpP : ''); }
      } else if (M.mode === 'story' && win && M.ch === MAIN - 1 && !M.tutorialMatch && !M.opts.road) msg = sent(T('Fin del primer camino.', 'The first road ends.'));
      else if (M.newSecret) msg = sent(T('SIN UN RASGUÑO… ALGO SE MUEVE EN LA OSCURIDAD.', 'NOT A SCRATCH… SOMETHING STIRS IN THE DARK.'));
      else if (M.mode === 'story' && win && M.newLevel) msg = sent(M.opts.lv === LV_N - 2 ? T('¡EL JEFE TE ESPERA!', 'THE BOSS AWAITS!') : T('SIGUIENTE DUELO DESBLOQUEADO', 'NEXT DUEL UNLOCKED'));
      else if (M.mode === 'story' && win && !M.tutorialMatch && M.newUnlock) msg = sent(T('NUEVO CAPÍTULO DESBLOQUEADO', 'NEW CHAPTER UNLOCKED'));
      else if (!win && M.mode === 'story') { var ps0 = M.f[0].stats; var bK = isTouchDevice() ? T('BLOQUEO', 'BLOCK') : bindLabel('solo', 'block'), rK = isTouchDevice() ? T('RODAR', 'ROLL') : bindLabel('solo', 'roll'); msg = ps0.blocks === 0 ? T('Consejo: mantén ', 'Tip: hold ') + bK + T(' cuando el rival se prepare (destello blanco). Si el destello es rojo, rueda con ', ' when the rival winds up (white flash). If the flash is red, roll with ') + rK + '.' : ps0.parries === 0 ? T('Consejo: toca ', 'Tip: tap ') + bK + T(' justo cuando el golpe llega para un parry.', ' right as the blow lands to parry.') : ps0.rolls === 0 ? T('Consejo: rueda para salir de las esquinas.', 'Tip: roll to escape the corners.') : T('Consejo: castiga justo después de su golpe pesado.', 'Tip: punish right after their heavy strike.'); if ((S.loseRow || 0) === 2) msg += ' ' + T('Si pierdes otra vez, llegará cansado.', 'Lose again and they will arrive tired.').trim(); else if ((S.loseRow || 0) >= 3) msg += ' ' + T('Ya llega cansado: −15 % de vida.', 'They already arrive tired: −15% health.').trim(); }
      // al vencer a un jefe: una línea del rival vencido (el aviso de capítulo nuevo pasa a la línea de abajo)
      var BQ = [['La montaña se movió. Fui yo.', 'The mountain moved. It was me.'], ['Bailaste mejor que yo. Las brasas lo saben.', 'You danced better than me. The embers know.'], ['El río se lleva mi lanza. Quédate con el puente.', 'The river takes my spear. Keep the bridge.'], ['Eso no te lo enseñé yo.', 'I did not teach you that.'], ['Taro, mira bien: así se pierde con honor.', 'Taro, watch closely: this is how one loses with honor.'], ['Entonces ya no me necesitas.', 'Then you no longer need me.'], ['La máscara era lo único real.', 'The mask was the only real thing.']];
      var bossW = !M.newSecret && M.mode === 'story' && win && !M.tutorialMatch && !M.opts.road && !App.run && !M.opts.custom && !M.opts.training && BQ[M.ch];
      if (M.firstWin && !bossW && !M.newSecret) msg = '«' + T('Tu primer corte. El camino empieza aquí.', 'Your first cut. The road begins here.') + '»   — ' + T('el maestro', 'the master');
      if (M.newSecret && M.newUnlock) M.unlockNote = true;
      if (bossW) { M.unlockNote = !!M.newUnlock; msg = quoteL(T(BQ[M.ch][0], BQ[M.ch][1])) + '   — ' + cap(M.f[1].C.name); if (M.ch === MAIN - 1) msg += '      ' + T('Fin del primer camino.', 'The first road ends.'); }
      if (!msg && win && M.mode === 'story' && M.f[1].C.quote) msg = '«' + L(M.f[1].C.quote) + '»   — ' + cap(M.f[1].C.name);   // nunca una raya sin frase
      if (msg) { g.fillStyle = ACC; g.fillRect(64, 142, 40 * rk, 1.5); g.save(); g.globalAlpha = rk; g.font = 'italic 500 20px ' + D.SERIF; g.fillStyle = bossW ? '#f4ead6' : '#f0c9c0'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(msg, 118, 143); g.restore(); }
      // cifras grandes
      var p = M.f[0], st = p.stats, nums = [[st.hits, T('GOLPES', 'HITS')], [st.parries, T('PARRYS', 'PARRIES')], [st.blocks, T('BLOQUEOS', 'BLOCKS')], [Math.round(M.fightT) + (S.lang !== 'es' && S.xl === 'ja' ? '秒' : 's'), T('TIEMPO', 'TIME')]];
      if (win) nums = nums.filter(function (n0, ni) { return ni === 0 || ni === 3 || +n0[0] > 0; });   // en una victoria no se muestran columnas en 0 (nada de «0 PARRY»)
      if (!win && !st.hits && !st.parries && !st.blocks) nums = [nums[3]];   // nada de ceros tristes: solo el tiempo
      g.save(); g.globalAlpha = D.easeOut(clamp((App.overlayT - 0.15) / 0.5, 0, 1));
      var tchR = isTouchDevice(), nsw = nums.length * (tchR ? 132 : 96); inkHalo(g, 64 + nsw / 2 - 20, 208, nsw + 120, 96, 0.5);   // aguada detrás de las cifras: se leen también sobre la nieve
      nums.forEach(function (nu, ni) { var nx = 64 + ni * (tchR ? 132 : 96); g.font = '600 ' + (tchR ? 34 : 30) + 'px ' + D.SANS; g.fillStyle = '#f6ecd8'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(String(nu[0]), nx, 206); spaced(g, nu[1], nx + 1, tchR ? 226 : 222, tchR ? 12.5 : 10, 'rgba(244,234,214,0.78)', tchR ? 1.8 : 2.4, true, 'left'); });
      // monedas, medallas y racha en una línea discreta
      var extra = [];
      if (App.coinPop && App.coinPop.n) extra.push('+' + App.coinPop.n + ' ◈ ' + T('monedas', 'coins') + (App.coinPop.mul > 1 ? ' (×' + App.coinPop.mul + ')' : ''));
      if (M.unlockNote) extra.push(sent(T('NUEVO CAPÍTULO DESBLOQUEADO', 'NEW CHAPTER UNLOCKED')));
      if (M.medals && M.medals.length) extra = extra.concat(M.medals.map(function (md) { return sent(md); }));
      if (M.mode === 'story' && !App.run && (S.streak || 0) >= 2 && win) extra.push(T('racha ×', 'streak ×') + S.streak);
      if (extra.length) { g.font = 'italic 500 ' + (isTouchDevice() ? 20 : 16) + 'px ' + D.SERIF; g.fillStyle = 'rgba(232,212,154,0.9)'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(extra.join('   ·   '), 64, 252); }
      g.restore();
      var rItems = menuItems(), rGap = isTouchDevice() ? 46 : 38; drawMenu(g, rItems, 64, H - 52 - (rItems.length - 1) * rGap, rGap, 'left');
      if (!App.run && !isTouchDevice() && !M.tutorialMatch && !(M.opts.online && D.Net.role !== 'host')) spaced(g, T('R  ·  REVANCHA AL INSTANTE', 'R  ·  INSTANT REMATCH'), W - 40, H - 40, 8.5, 'rgba(239,228,204,0.4)', 3, false, 'right');
    }
    g.globalAlpha = 1;
  }

  // ---------- bucle ----------
  var last = performance.now();
  var lastMouse = null;
  var FRAME_ERRS = 0, RESETS = [];
  var lastF = 0, FPSC = { n: 0, t: 0, v: 0 };
  // instalar como app y jugar sin internet (solo fuera de los portales)
  try { if (!FRAMED && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
  // ahorro de batería: con menos de 20 % y sin cargar, gráficos bajos y 30 FPS hasta que cargues
  try { if (navigator.getBattery) navigator.getBattery().then(function (b) { var chk = function () { if (b.level < 0.2 && !b.charging && !App.saver && (S.gfx > 0 || S.fps !== 30)) { App.saver = { gfx: S.gfx, fps: S.fps }; S.gfx = 0; S.fps = 30; resize(); toast(T('AHORRO DE BATERÍA', 'BATTERY SAVER'), T('gráficos bajos y 30 FPS hasta que cargues', 'low graphics and 30 FPS until you charge')); } else if (App.saver && (b.charging || b.level > 0.3)) { S.gfx = App.saver.gfx; S.fps = App.saver.fps; App.saver = null; resize(); } }; chk(); b.addEventListener('levelchange', chk); b.addEventListener('chargingchange', chk); }, function () {}); } catch (e) {}
  // mando conectado
  try { window.addEventListener('gamepaddisconnected', function () { if (App.screen === 'fight' && App.M && !App.overlay && App.M.phase === 'fight' && !App.M.opts.online) openOverlay('pause'); }); } catch (e) {}
  try { window.addEventListener('gamepadconnected', function () { toast(T('MANDO CONECTADO', 'CONTROLLER CONNECTED'), T('ya puedes jugar con el mando', 'you can play with the controller now')); }); } catch (e) {}
  applyTheme();
  if (S.volAmb !== undefined && D.Audio.setAmb) D.Audio.setAmb(S.volAmb);
  var PORTRAIT_MQ = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(orientation: portrait) and (pointer: coarse)') : null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (window.innerWidth === 0 || window.innerHeight === 0) return;   // iframe del portal en 0×0: no avanzar el juego sin que se vea
    if (App.textOpen) { try { I.takeTaps(); I.endFrame(); } catch (e) {} }
    if (PORTRAIT_MQ && PORTRAIT_MQ.matches && frame.ld && (!App.M || App.screen !== 'fight' || App.overlay)) { if ((frame.pk = (frame.pk || 0) + 1) % 15) return; }
    // la pantalla de carga se va cuando las letras ya están listas (sin parpadeo), con un tope de 2,5 s
    if (!frame.ld) { if (frame.ld0 === undefined) { frame.ld0 = Date.now(); frame.fok = App.cover || !(typeof document !== 'undefined' && document.fonts && document.fonts.ready); if (!frame.fok) document.fonts.ready.then(function () { frame.fok = true; }, function () { frame.fok = true; }); }
      if (frame.fok || Date.now() - frame.ld0 > 2500) { frame.ld = 1; GTC.clear && GTC.clear(); var ldE = typeof document !== 'undefined' && document.getElementById('load'); if (ldE && ldE.style && typeof setTimeout === 'function') { ldE.style.opacity = '0'; setTimeout(function () { if (ldE.parentNode) ldE.parentNode.removeChild(ldE); }, 600); } } }
    if (S.fps) { var fI = 1000 / S.fps; if (now < lastF - 2) return; lastF = Math.max(lastF + fI, now - fI * 0.5); }
    var w0 = typeof performance !== 'undefined' ? performance.now() : 0;
    try { frameBody(now); FRAME_ERRS = Math.max(0, FRAME_ERRS - 0.02); if (w0) App.workMs = performance.now() - w0; }
    catch (err) {
      FRAME_ERRS++; try { I.endFrame(); } catch (e) {}
      if (window.console) console.error(err);
      if (FRAME_ERRS > 5) {
        // si se cae una y otra vez (por ejemplo, un guardado dañado), se guarda una copia y se empieza limpio
        var nowE = Date.now(); RESETS = RESETS.filter(function (t0) { return nowE - t0 < 20000; }); RESETS.push(nowE);
        // nunca perder el progreso: 1.º solo se reinician los ajustes visuales y controles; 2.º se guarda una copia (sin pisar
        // una copia que ya tenga datos) y se empieza limpio; en portales nunca se recarga (la nube podría hacer un bucle)
        if (RESETS.length >= 4) {
          RESETS = []; var stg = 0; try { stg = +sessionStorage.getItem('usc.crash') || 0; sessionStorage.setItem('usc.crash', String(stg + 1)); } catch (e) {}
          var inPortal = FRAMED || D.Portal.name !== 'none', VIS = ['gfx', 'gfxManual', 'autoGfx', 'autoFx', 'fxFail', 'fps', 'uiTheme', 'bigText', 'contrast', 'binds', 'touchL', 'sealId'];
          if (stg === 0 || inPortal) { VIS.forEach(function (k) { delete S[k]; }); S.gfx = 1; S.fps = 0; S.binds = cloneBinds(DEFAULT_BINDS); KEYS = S.binds; S.lowFx = true; try { saveSettings(); } catch (e) {} if (!inPortal) { location.reload(); return; } }
          else if (stg === 1) { try { var curS = localStorage.getItem('usc.settings'), oldB = localStorage.getItem('usc.settings.bak'); if (curS && curS.length > 2 && !(oldB && oldB.length > 2)) localStorage.setItem('usc.settings.bak', curS); localStorage.removeItem('usc.settings'); localStorage.removeItem('usc.photos'); } catch (e) {} location.reload(); return; }
        }
      }
      if (FRAME_ERRS > 5) { FRAME_ERRS = 0; try { dropClip(); App.transFn = null; App.overlay = null; App.M = null; App.run = null; App.screen = 'title'; ctx.setTransform(1, 0, 0, 1, 0, 0); } catch (e) {} }
    }
  }
  function pauseTap(M) { var hit = I.peekTaps().some(function (tp) { return (tp.type === 'touch' || isTouchDevice()) && Math.abs(tp.x - W / 2) < 72 && tp.y < 100 && M.phase !== 'ko' && M.phase !== 'intro' && (M.phase !== 'fight' || M.fightT > 0.6); }); if (hit) { I.takeTaps(); I.endFrame(); } return hit; }
  function frameBody(now) {
    if (!frame.ld) { last = now; try { I.takeTaps(); I.endFrame(); } catch (e) {} return; }
    var rdt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; App.dt = rdt || App.dt;
    // modo ligero automático si el equipo no da
    // calidad automática: mide los primeros 5 s de cada duelo; si va a menos de 50 cps, apaga en silencio los efectos caros
    if (App.screen === 'fight' && App.M && App.M.phase === 'fight' && !App.overlay && !document.hidden && S.fps !== 30 && !S.gfxManual && !App.M.opts.cinema && !App.M.opts.online) { var Mq = App.M; if (Mq.fightT < 5) { Mq.fpsN = (Mq.fpsN || 0) + 1; Mq.fpsT = (Mq.fpsT || 0) + rdt; } else if (!Mq.fpsChecked) { Mq.fpsChecked = true; var fpsM = Mq.fpsT > 1 ? Mq.fpsN / Mq.fpsT : 60; if (fpsM < 50 && !S.lowFx) { S.lowFx = true; S.autoFx = true; S.fxFail = (S.fxFail || 0) + 1; saveSettings(); } else if (fpsM >= 58 && !S.autoFx && S.fxFail) { S.fxFail = Math.max(0, S.fxFail - 1); saveSettings(); } else if (fpsM >= 58 && S.autoFx && (S.fxFail || 0) < 2) { S.autoFx = false; S.lowFx = S.gfx < 2; saveSettings(); } } }
    // calidad automática: cuenta cuadros por segundo en ventanas de 1 s; baja solo tras 5 s SEGUIDOS de verdad lentos
    // (ignora los primeros 6 s, las transiciones y las pestañas ocultas) y vuelve a subir tras 25 s fluidos
    if (!S.gfxManual && !App.saver && S.fps !== 30) {
      var QW = App.qw || (App.qw = { n: 0, t: 0, bad: 0, good: 0, flips: 0 });
      var qSkip = document.hidden || App.time < 6 || App.transFn || App.textOpen || (PORTRAIT_MQ && PORTRAIT_MQ.matches) || (App.screen === 'fight' && App.M && (App.M.opts.cinema || App.M.opts.online || App.M.phase !== 'fight'));
      if (qSkip) { QW.n = 0; QW.t = 0; }
      else {
        var qdt = (now - (QW.last || now)); QW.n++; QW.t += qdt / 1000; QW.work = (QW.work || 0) + (App.workMs || 0);
        if (Math.abs(qdt - 33.33) < 3 || Math.abs(qdt - 20) < 2.5) QW.even = (QW.even || 0) + 1;   // ritmo parejo de 30 o 50 Hz (ahorro de energía), no lentitud
        if (QW.t >= 1) {
          var qf = QW.n / QW.t, qWork = QW.work / Math.max(1, QW.n), qEven = (QW.even || 0) / Math.max(1, QW.n); QW.n = 0; QW.t = 0; QW.work = 0; QW.even = 0;
          if (qf < 40 && qEven < 0.85 && qWork > 6) { QW.bad++; QW.good = 0; } else if (qf >= 50) { QW.good++; QW.bad = Math.max(0, QW.bad - 1); } else { QW.bad = 0; QW.good = 0; }
          if (QW.bad >= 5 && S.gfx > 0 && QW.flips < 3) { if (App.autoBase === undefined) App.autoBase = S.gfx; QW.bad = 0; QW.good = 0; QW.flips++; S.gfx--; S.lowFx = S.gfx < 2; S.autoGfx = (S.autoGfx || 0) + 1; saveSettings(); resize(); }
          else if (QW.good >= 25 && (S.autoGfx || 0) > 0 && S.gfx < 2 && QW.flips < 3) { QW.good = 0; QW.flips++; S.gfx++; S.autoGfx--; S.lowFx = S.gfx < 2 || !!S.autoFx; saveSettings(); resize(); }
        }
      }
      QW.last = now;
    }
    App.time += rdt;
    var m = I.mouse();
    App.mouseMoved = m && (!lastMouse || m.x !== lastMouse.x || m.y !== lastMouse.y);
    if (m) lastMouse = { x: m.x, y: m.y };
    if (I.setDeferTaps) I.setDeferTaps(App.screen !== 'fight');
    updateTouch();
    D.Pad.poll();
    var padCap = App.screen === 'controls' && CTL.capture && D.Pad.connected && (D.Pad.pressed(0, 'b') || D.Pad.pressed(0, 'start'));
    if (padCap) { CTL.capture = false; D.Audio.play('click'); }
    if (App.textOpen) { /* escribiendo: el mando no toca el juego */ }
    else if (D.Pad.connected && (App.screen !== 'fight' || App.overlay)) {
      if (!(App.screen === 'controls' && (CTL.capture || padCap))) [['up', 'ArrowUp'], ['down', 'ArrowDown'], ['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['a', 'Enter'], ['b', 'Escape'], ['lb', 'KeyQ'], ['rb', 'KeyE'], ['y', 'KeyC'], ['start', App.overlay === 'pause' ? 'Escape' : 'Enter']].forEach(function (m) { if (App.screen === 'vs' && (m[0] === 'left' || m[0] === 'right')) return; if (D.Pad.pressed(0, m[0])) I.press(m[1]); });
      if (App.screen === 'vs') { [0, 1].forEach(function (pi) { var n0 = ALL_FIGHTERS.length; if (D.Pad.pressed(pi, 'right')) { if (pi) VS.b = (VS.b + 1) % n0; else VS.a = (VS.a + 1) % n0; D.Audio.play('click'); } if (D.Pad.pressed(pi, 'left')) { if (pi) VS.b = (VS.b - 1 + n0) % n0; else VS.a = (VS.a - 1 + n0) % n0; D.Audio.play('click'); } }); }
    } else if (D.Pad.connected && App.screen === 'fight' && (D.Pad.pressed(0, 'start') || D.Pad.pressed(1, 'start'))) I.press('Escape');
    else if (D.Pad.connected && App.screen === 'fight' && App.M && App.M.phase !== 'fight' && ['a', 'b', 'x', 'y'].some(function (k) { return D.Pad.pressed(0, k); })) I.press('Pad');
    // demostración: si nadie toca el menú, dos IA pelean solas
    var tpc = 0, pps = I.pointers(); for (var pk in pps) if (pps[pk].type !== 'mouse') tpc++;
    var anyInput = I.anyKeyPressed() || tpc > 0 || App.mouseMoved || I.mousePressed(0) || (D.Pad.connected && (D.Pad.pressed(0, 'a') || D.Pad.pressed(0, 'start')));
    if (App.screen === 'title' && !App.transFn) { App.idleT = anyInput ? 0 : (App.idleT || 0) + rdt; if (App.idleT > 25) { App.idleT = 0; var rv = [0, 1, 2, 3, 4, 5][Math.floor(Math.random() * 6)]; App.run = null; startMatch('versus', false, 0, { cinema: true, attract: true, p1: 'nima', p2: CHAPTERS[rv].rival, stage: CHAPTERS[rv].theme }); } }
    if (App.screen === 'fight' && App.M && App.M.opts.attract && !App.transFn) {
      if (anyInput || I.takeTaps().length) { I.takeTaps(); I.endFrame(); go('title'); }
      else if (App.M.phase === 'ko' && App.M.pt > 5) go('title');
      else if (App.overlay === 'result') go('title');
    }
    var Mm = App.screen === 'fight' ? App.M : null, inten = 0.18, silent = false;
    if (Mm) {
      if (Mm.phase === 'standoff' || (Mm.phase === 'intro' && Mm.pt > 2.2)) silent = true;
      else if (Mm.phase === 'fight') { inten = Mm.phase2 ? 0.75 : 0.45; if (Mm.f[0].hp < Mm.f[0].C.hp * 0.3 || Mm.f[1].hp < Mm.f[1].C.hp * 0.25) inten = 0.85; if (Mm.lock) inten = 1; }
      else if (Mm.phase === 'ko') inten = 0.15;
    }
    var mTheme = Mm ? (Mm.scene && Mm.scene.themeId) || 'moon' : (App.screen === 'levels' && CHAPTERS[LV.ch] ? CHAPTERS[LV.ch].theme : App.screen === 'tale' && TALE.theme ? TALE.theme : App.screen === 'armory' && App.musPrev && App.time - (App.musPrevAt || 0) < 0.3 ? App.musPrev : ((MMUSIC[S.cos && S.cos.mm | 0] || {}).v && unlocked(MMUSIC[S.cos.mm | 0], 'm' + (S.cos.mm | 0)) ? MMUSIC[S.cos.mm | 0].v : menuTheme()));
    // ambiente del escenario y música más baja mientras se lee la historia
    var ambTh = Mm && Mm.scene ? Mm.scene.theme : scene.theme, ambK = !ambTh ? null : ambTh.weather === 'rain' ? 'rain' : (Mm && Mm.scene && Mm.scene.themeId === 'fire') ? 'fire' : ambTh.stars ? 'crickets' : null;
    if (ambK !== App.ambK && D.Audio.amb && D.Audio.amb(ambK)) App.ambK = ambK;
    var duck = App.screen === 'tale' || !!(Mm && Mm.phase === 'intro' && Mm.pt > 0.9 && Mm.pt < 2.3) || !!(Mm && Mm.phase === 'ko' && Mm.pt < 1.6);
    if (duck !== !!App.duck) { App.duck = duck; D.Music.setVol((S.volMusic === undefined ? 1 : S.volMusic) * (duck ? (Mm && Mm.phase === 'ko' ? 0.06 : 0.4) : 1)); }
    D.Music.set({ intensity: inten, silent: silent || !!App.overlay && App.overlay === 'pause', rank: typeof rankIdx === 'function' ? rankIdx() : 0, menu: !Mm, theme: mTheme, boss: !!(Mm && Mm.mode === 'story' && !Mm.opts.road && !Mm.opts.run && !Mm.opts.custom && !Mm.tutorialMatch && !Mm.opts.training) });

    App.enterT = (App.enterT || 0) + rdt;
    var NAVK = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, Escape: 1, KeyQ: 1, KeyE: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, Tab: 1, Backspace: 1 };
    if (App.transFn && !App.transDone) { I.takeTaps(); App.keyQ = (App.keyQ || []).concat(I.pressedCodes().filter(function (k) { return NAVK[k]; })).slice(-3); if (App.keyQ.length) I.endFrame(); }
    else if (App.keyQ && App.keyQ.length && (!App.transFn || App.transDone) && App.screen !== 'fight') { I.press(App.keyQ.shift()); }
    else if (App.screen === 'fight') App.keyQ = [];
    if (App.transFn) {
      App.trans += rdt * (App.transHold ? 1 : (App.transRate || 1));
      if (!App.transDone && App.trans >= 0.35) { App.transDone = true; App.transFn(); }
      if (App.trans >= 0.7 + (App.transHold || 0)) App.transFn = null;
    }

    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;

    if (App.screen !== 'title' && App.screen !== 'intro' && !App.transFn) { App.leftTitle = true; App.cutDone = true; }
    if (App.screen === 'intro') drawFirstIntro(ctx);
    else if (App.screen === 'title') { drawTitle(ctx); if (menuReady() && App.cutDone) menuInput(menuItems()); }
    else if (App.screen === 'controls') drawControls(ctx);
    else if (App.screen === 'chapters') drawChapters(ctx);
    else if (App.screen === 'gallery') drawGallery(ctx);
    else if (App.screen === 'modes') drawModesScreen(ctx);
    else if (App.screen === 'online' && ['manual', 'hosting', 'joining'].indexOf(ON.step) < 0) drawOnline(ctx);
    else if (App.screen === 'online') {
      drawModes(ctx, T('Duelo en línea', 'Online duel'));
      if (ON.msg) spaced(ctx, ON.msg.toUpperCase() + (D.Net.status === 'open' ? '  ·  ' + T('CONECTADO', 'CONNECTED') : ''), W / 2, H - 40, 9, D.CRIMSON, 3);
      if (menuReady()) menuInput(menuItems());
    }
    else if (App.screen === 'editor') {
      drawModes(ctx, T('Editor de rivales', 'Rival editor'));
      if (ED.typing) {
        ctx.fillStyle = 'rgba(3,3,6,0.75)'; ctx.fillRect(0, 0, W, H);
        panel(ctx, W / 2 - 220, H / 2 - 60, 440, 150);
        var edOk = { x: W / 2 - 150, y: H / 2 + 50, w: 130, h: 30 }, edNo = { x: W / 2 + 20, y: H / 2 + 50, w: 130, h: 30 };
        btn(ctx, { x: edOk.x, y: edOk.y + 2, w: edOk.w, h: 26 }, T('ACEPTAR', 'ACCEPT'), false, true);
        btn(ctx, { x: edNo.x, y: edNo.y + 2, w: edNo.w, h: 26 }, T('CANCELAR', 'CANCEL'), false, false);
        spaced(ctx, T('ESCRIBE EL CÓDIGO', 'TYPE THE CODE'), W / 2, H / 2 - 32, 10, 'rgba(239,228,204,0.7)', 3);
        serif(ctx, (ED.buf || '') + (Math.floor(App.time * 2) % 2 ? '_' : ' '), W / 2, H / 2 + 6, 34, '#fff6e6');
        if (!isTouchDevice()) spaced(ctx, T('ENTER  ACEPTAR   ·   ESC  CANCELAR', 'ENTER  ACCEPT   ·   ESC  CANCEL'), W / 2, H / 2 + 42, 8, 'rgba(239,228,204,0.5)', 2);
        I.pressedCodes().forEach(function (c) {
          var m0 = /^Key([A-Z])$/.exec(c) || /^Digit([0-9])$/.exec(c);
          if (m0 && (ED.buf || '').replace(/-/g, '').length < 8) ED.buf = (ED.buf || '') + m0[1];
          if (c === 'Backspace') ED.buf = (ED.buf || '').slice(0, -1);
        });
        var edTaps = I.takeTaps(), edGo = I.pressed('Enter') || edTaps.some(function (tp) { return inRect(tp, edOk); });
        if (edGo && edLoad(ED.buf || '')) ED.typing = false;
        if (I.pressed('Escape') || edTaps.some(function (tp) { return inRect(tp, edNo); })) ED.typing = false;
      } else if (menuReady()) menuInput(menuItems());
    }
    else if (App.screen === 'settings') drawSettingsScreen(ctx);
    else if (App.screen === 'extras') drawExtrasScreen(ctx);
    else if (App.screen === 'profile') drawProfile(ctx);
    else if (App.screen === 'today') drawToday(ctx);
    else if (LIST_SCREENS[App.screen]) drawList(ctx, App.screen);
    else if (App.screen === 'tale') drawTale(ctx);
    else if (App.screen === 'touchedit') drawTouchEdit(ctx);
    else if (App.screen === 'dailyboard') drawDailyBoard(ctx);
    else if (App.screen === 'photos') drawPhotos(ctx);
    else if (App.screen === 'ending') drawEnding(ctx, rdt);
    else if (App.screen === 'credits') drawCredits(ctx, rdt);
    else if (App.screen === 'levels') drawLevels(ctx);
    else if (App.screen === 'vs') drawVs(ctx);
    else if (App.screen === 'bracket') drawBracket(ctx);
    else if (App.screen === 'fight' && App.M) {
      var M = App.M;
      var inHold = App.transFn && App.trans < 0.35 + (App.transHold || 0);
      if (inHold) { /* la partida espera a que se vea */ }
      else if (!App.overlay && M.replay && M.replay.clip) { if (I.pressed('Escape') || I.pressed('KeyP')) { M.replay = null; M.barsTarget = 70; dropClip(); M.noHud = false; App.overlay = 'result'; App.overlayT = 1; toast(T('CLIP CANCELADO', 'CLIP CANCELLED')); } else if (I.pressed('Enter')) { M.replay = null; M.barsTarget = 70; endClip(); } else M.update(rdt); }
      else if (!App.overlay) {
        if (!M.opts.attract && (((I.pressed('Escape') || I.pressed('KeyP')) && M.phase !== 'ko') || pauseTap(M))) openOverlay('pause');
        else M.update(S.slowGame && !M.opts.online && !App.run && !M.opts.run ? rdt * 0.85 : rdt);
        // tocar arriba a la derecha pausa en celular
        if (M.gUI && M.opts.online) { var gu = M.gUI, gTaps = I.peekTaps(), usedG = false; gTaps.forEach(function (tp) { if (inRect(tp, gu.gb)) { M.gMenu = !M.gMenu; usedG = true; } else if (M.gMenu) gu.opts.forEach(function (o) { if (inRect(tp, o.r)) { gu.send(o.k); usedG = true; } }); }); if (usedG) I.takeTaps(); }
        I.takeTaps().forEach(function (tp) { if ((tp.type === 'touch' || isTouchDevice()) && Math.abs(tp.x - W / 2) < 72 && tp.y < 100 && M.phase !== 'ko' && (M.phase !== 'fight' || M.fightT > 0.6) && M.phase !== 'intro') openOverlay('pause'); });
      } else if (App.overlay === 'photo') {
        var pc = M.cam, sp0 = 420 * rdt / pc.zoom;
        if (I.isDown('ArrowLeft') || I.isDown('KeyA')) pc.x -= sp0; if (I.isDown('ArrowRight') || I.isDown('KeyD')) pc.x += sp0;
        if (I.isDown('ArrowUp') || I.isDown('KeyW')) pc.zoom = Math.min(2.4, pc.zoom * (1 + rdt)); if (I.isDown('ArrowDown') || I.isDown('KeyS')) pc.zoom = Math.max(0.8, pc.zoom * (1 - rdt));
        if (I.isDown('KeyQ')) pc.fy -= 160 * rdt; if (I.isDown('KeyE')) pc.fy += 160 * rdt;
        pc.x = clamp(pc.x, -200, 1400); pc.fy = clamp(pc.fy, G - 260, G + 40);
        if (I.pressed('KeyH')) PHOTO.hud = !PHOTO.hud;
        var ptaps = I.takeTaps();
        // botones táctiles del modo foto (en computador también se pueden tocar con el ratón)
        var pb = [['◀', function () { pc.x -= 60; }], ['▶', function () { pc.x += 60; }], ['−', function () { pc.zoom = Math.max(0.8, pc.zoom / 1.15); }], ['+', function () { pc.zoom = Math.min(2.4, pc.zoom * 1.15); }], ['▲', function () { pc.fy -= 30; }], ['▼', function () { pc.fy += 30; }], ['HUD', function () { PHOTO.hud = !PHOTO.hud; }], ['◉', function () { PHOTO.snap = true; }], ['✕', function () { PHOTO.exit = true; }]];
        PHOTO.btns = pb.map(function (b0, i) { return { r: { x: W / 2 - pb.length * 29 + i * 58, y: H - 60, w: 50, h: 40 }, l: b0[0], f: b0[1] }; });
        ptaps.forEach(function (tp) { PHOTO.btns.forEach(function (b0) { if (inRect(tp, b0.r)) { b0.f(); D.Audio.play('click'); } }); });
        if (I.pressed('Enter') || I.pressed('Space')) PHOTO.snap = true;
        if (I.pressed('Escape') || PHOTO.exit) { PHOTO.exit = false; pc.x = PHOTO.save.x; pc.zoom = PHOTO.save.zoom; pc.fy = PHOTO.save.fy; App.overlay = 'pause'; App.overlayT = 1; }
      } else if (App.overlay === 'pause' && (I.pressed('Escape') || I.pressed('KeyP'))) resume();
      else if (App.overlay === 'pause' && M.opts.online) M.update(rdt);
      else if (App.overlay === 'result' && I.pressed('KeyR') && !App.run && !App.transFn && !M.tutorialMatch) { if (!M.opts.online) { var md2 = M.mode, mo2 = M.opts, mc2 = M.ch; adBreak(function () { startMatch(md2, true, mc2, mo2); }); } else if (D.Net.role === 'host') onlineStart(); }
      else if (App.overlay === 'result') M.update(rdt);
      if (App.M) {
        App.M.noHud = (App.overlay === 'photo' && !PHOTO.hud) || !!(App.M.replay && App.M.replay.clip) || !!App.M.opts.attract;
        if (App.overlay === 'photo') { var sc0 = App.M.cam.sx, sc1 = App.M.cam.sy; App.M.cam.sx = App.M.cam.sy = 0; App.M.draw(ctx); App.M.cam.sx = sc0; App.M.cam.sy = sc1; } else App.M.draw(ctx);
        if (App.overlay === 'photo') {
          if (PHOTO.snap) { PHOTO.snap = false; takePhoto(App.M); savePng(); D.Audio.play('shing'); PHOTO.flash = 1; }
          if (PHOTO.flash > 0) { ctx.fillStyle = 'rgba(255,250,240,' + PHOTO.flash * 0.6 + ')'; ctx.fillRect(0, 0, W, H); PHOTO.flash -= rdt * 3; }
          if (PHOTO.btns) PHOTO.btns.forEach(function (b0) { ctx.fillStyle = b0.l === '◉' ? 'rgba(176,28,36,0.85)' : 'rgba(5,5,9,0.7)'; rrect(ctx, b0.r.x, b0.r.y, b0.r.w, b0.r.h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(239,228,204,0.5)'; ctx.lineWidth = 1; rrect(ctx, b0.r.x + 0.5, b0.r.y + 0.5, b0.r.w - 1, b0.r.h - 1, 8); ctx.stroke(); ctx.font = '700 ' + (b0.l.length > 1 ? 11 : 18) + 'px ' + D.SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff6e6'; ctx.fillText(b0.l, b0.r.x + b0.r.w / 2, b0.r.y + b0.r.h / 2 + 1); });
          if (!isTouchDevice()) spaced(ctx, T('MODO FOTO   ·   ← → MOVER   ·   ↑ ↓ ZOOM   ·   Q E ALTURA   ·   H INTERFAZ   ·   ENTER GUARDAR   ·   ESC SALIR', 'PHOTO MODE   ·   ← → MOVE   ·   ↑ ↓ ZOOM   ·   Q E HEIGHT   ·   H HUD   ·   ENTER SAVE   ·   ESC EXIT'), W / 2, 14, 8, 'rgba(239,228,204,0.7)', 2);
        }
        if (Touch.active && App.M && App.M.phase === 'fight' && !App.M.opts.attract && !App.M.noHud) {
          g2pause(ctx);
        }
        if (App.overlay && App.overlay !== 'photo') { drawOverlay(ctx); if (menuReady()) menuInput(menuItems()); }
      }
    }
    if (isTouchDevice() && window.innerHeight > window.innerWidth * 1.05) {
      I.takeTaps(); if (App.screen === 'fight' && App.M && !App.overlay && App.M.phase !== 'ko' && !App.M.opts.online) openOverlay('pause');
      ctx.fillStyle = 'rgba(5,5,9,0.92)'; ctx.fillRect(0, 0, W, H);
    }
    if ((typeof document === 'undefined' || !document.hidden) && !(App.M && App.screen === 'fight' && App.M.opts.cinema)) S.playT = (S.playT || 0) + Math.min(rdt, 0.1);
    if (S.showFps) { FPSC.n++; if (now - FPSC.t >= 500) { FPSC.v = Math.round(FPSC.n * 1000 / (now - FPSC.t)); FPSC.n = 0; FPSC.t = now; } if (FPSC.v) spaced(ctx, FPSC.v + ' FPS', 14, 13, 9, 'rgba(239,228,204,0.8)', 2, false, 'left'); }
    if (App.transFn) { var hd = App.transHold || 0, tw = App.trans < 0.35 ? App.trans : App.trans < 0.35 + hd ? 0.349 : App.trans - hd; if (App.transKind === 'fade') { ctx.fillStyle = 'rgba(5,5,9,' + clamp(tw < 0.35 ? tw / 0.3 : 1 - (tw - 0.35) / 0.3, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); } else drawInkWipe(ctx, tw); if (hd && App.trans > 0.34 && App.trans < 0.36 + hd) { ctx.fillStyle = '#050509'; ctx.fillRect(0, 0, W, H); } if (hd && App.trans > 0.3 && App.trans < 0.4 + hd) { var pa = clamp(Math.min(App.trans - 0.3, 0.4 + hd - App.trans) / 0.15, 0, 1); ctx.globalAlpha = pa; var ph = App.transPhrase || PHRASES[phraseIdx]; serif(ctx, S.lang === 'es' ? ph[0] : D.translate(ph[1], S.xl), W / 2, H / 2, 24, D.BONE, true); brush(ctx, W / 2 - 50, H / 2 + 30, 100, 4, 1, 77, D.CRIMSON, 0.8); ctx.globalAlpha = 1; } }
    if (App.toasts.length && App.screen !== 'tale' && !(App.screen === 'fight' && App.M && (App.M.replay || (App.M.phase === 'ko' && !App.overlay)))) {   // tampoco encima de las escenas: los desbloqueos esperan a que termine el epílogo   // nada encima de la repetición ni del KO: espera a los resultados
      var ts0 = App.toasts[0], tdur = App.toasts.length > 2 ? 1.8 : 3;
      if (ts0.t === 0) D.Audio.play('spiritFull');
      ts0.t += rdt;
      var ta = ts0.t < 0.3 ? ts0.t / 0.3 : ts0.t > tdur - 0.4 ? Math.max(0, 1 - (ts0.t - tdur + 0.4) / 0.4) : 1;
      if (!ts0.w) { ctx.font = '600 ' + finalSize(10) + 'px ' + D.SANS; ts0.w = Math.min(W - 40, Math.max(440, ctx.measureText(ts0.text).width + ts0.text.length * 2.5 + 40, ts0.sub ? (ctx.font = '600 ' + finalSize(8) + 'px ' + D.SANS, ctx.measureText(ts0.sub.toUpperCase()).width + ts0.sub.length * 2 + 40) : 0)); }
      var ty0 = App.screen === 'fight' && !App.overlay ? (App.M && App.M.phase === 'ko' ? 236 : 150) : App.screen === 'fight' ? 28 : H - 92, tw0 = ts0.w;
      ctx.globalAlpha = ta; panel(ctx, W / 2 - tw0 / 2, ty0, tw0, ts0.sub ? 44 : 30, { flat: true, noCorners: true }); ctx.globalAlpha = ta;
      ctx.fillStyle = ACC; ctx.fillRect(W / 2 - 12, ty0 + (ts0.sub ? 44 : 30) - 2, 24 * Math.min(1, ts0.t / 0.4), 1.5);
      spaced(ctx, ts0.text, W / 2, ty0 + 14, 10, '#fff6e6', 2.5);
      if (ts0.sub) spaced(ctx, ts0.sub.toUpperCase(), W / 2, ty0 + 32, 8, 'rgba(239,228,204,0.65)', 2);
      ctx.globalAlpha = 1;
      if (ts0.t > tdur) App.toasts.shift();
    }
    I.endFrame();
  }
  function g2pause(g) {
    g.save(); g.globalAlpha = 0.5; g.fillStyle = D.BONE;
    g.fillRect(W / 2 - 8, 40, 5, 18); g.fillRect(W / 2 + 3, 40, 5, 18); g.restore();
  }

  resize();
  // une el guardado de la nube con el local sin perder progreso de ninguno de los dos
  // ganchos de depuración: solo en el banco de pruebas y en localhost (nunca en portales ni en la web publicada)
  var DEVHOST = (function () { try { return typeof location === 'undefined' || location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); } catch (e) { return false; } })();
  if (DEVHOST) D._mergeSave = function (cv) { mergeSave(cv); };
  function mergeSave(cv) {
    if (!cv || typeof cv !== 'object') return;
    S.progress = Math.max(S.progress || 0, Math.min(6, Math.floor(+cv.progress) || 0));
    ['done', 'secret', 'secretWon', 'endingSeen'].forEach(function (k) { if (cv[k]) S[k] = true; });
    ['ach', 'chal', 'techs', 'met', 'beaten', 'rematchWon', 'medals', 'daily', 'tales', 'seenChars'].forEach(function (k) { if (cv[k] && typeof cv[k] === 'object') { S[k] = S[k] || {}; for (var j in cv[k]) if (!S[k][j]) S[k][j] = cv[k][j]; } });
    S.records = S.records || {}; for (var rk in (cv.records || {})) { var a = S.records[rk], b = cv.records[rk]; S.records[rk] = rk === 'time' ? (a && b ? Math.min(a, b) : a || b) : Math.max(a || 0, b || 0); }
    S.best = S.best || {}; for (var bk in (cv.best || {})) { var x = S.best[bk], y = cv.best[bk]; S.best[bk] = x && y ? Math.min(x, y) : x || y; }
    S.stats = S.stats || {}; if (cv.stats && typeof cv.stats === 'object') for (var sk in cv.stats) S.stats[sk] = Math.max(+S.stats[sk] || 0, Math.floor(+cv.stats[sk]) || 0);
    S.bestStreak = Math.max(S.bestStreak || 0, cv.bestStreak || 0);
    S.levels = S.levels || {}; if (cv.levels && typeof cv.levels === 'object') for (var lk in cv.levels) if (/^[0-6]$/.test(lk)) S.levels[lk] = Math.max(S.levels[lk] || 0, +cv.levels[lk] || 0);
    ['owned', 'sets', 'favs'].forEach(function (k) { if (cv[k] && typeof cv[k] === 'object' && !Array.isArray(cv[k])) { S[k] = S[k] || {}; for (var j in cv[k]) if (/^[a-z0-9_]{1,24}$/i.test(j)) S[k][j] = k === 'favs' ? Math.max(S[k][j] || 0, +cv[k][j] || 0) : (S[k][j] || cv[k][j] ? 1 : 0); } });
    ['league', 'playT'].forEach(function (k) { if (isFinite(+cv[k])) S[k] = Math.max(+S[k] || 0, Math.floor(+cv[k])); });
    var cE = isFinite(+cv.earned) ? +cv.earned : (+cv.coins || 0), cS = isFinite(+cv.spent) ? +cv.spent : 0;
    if (cv.earnBy && typeof cv.earnBy === 'object') { ['earnBy', 'spentBy'].forEach(function (k) { S[k] = S[k] || {}; var o = cv[k] || {}; for (var d in o) if (/^[a-z0-9]{1,16}$/i.test(d) && isFinite(+o[d])) S[k][d] = Math.max(S[k][d] || 0, Math.floor(+o[d])); }); sumCoins(); }
    else if (cE - cS > (S.coins || 0)) { var dv0 = devId(); S.earnBy = S.earnBy || {}; S.earnBy[dv0] = (S.earnBy[dv0] || 0) + Math.floor(cE - cS - (S.coins || 0)); sumCoins(); }
    if (cv.dailyPaid && typeof cv.dailyPaid === 'object') { S.dailyPaid = S.dailyPaid || {}; for (var dp in cv.dailyPaid) S.dailyPaid[dp] = 1; }
    if (cv.lostTo && typeof cv.lostTo === 'object') { S.lostTo = S.lostTo || {}; for (var lt in cv.lostTo) if (/^[a-z0-9_]{1,24}$/i.test(lt) && isFinite(+cv.lostTo[lt])) S.lostTo[lt] = Math.max(S.lostTo[lt] || 0, Math.floor(+cv.lostTo[lt])); }
    if (cv.week && typeof cv.week === 'object' && isFinite(cv.week.k) && isFinite(cv.week.n) && +cv.week.k <= weekKey()) { if (!S.week || cv.week.k > S.week.k) S.week = { k: +cv.week.k, n: +cv.week.n, paid: !!cv.week.paid }; else if (cv.week.k === S.week.k) { S.week.n = Math.max(S.week.n, +cv.week.n); S.week.paid = S.week.paid || !!cv.week.paid; } }
    if (cv.dch && typeof cv.dch === 'object' && isFinite(cv.dch.day) && +cv.dch.day <= todayKey() && cv.dch.done && typeof cv.dch.done === 'object') { if (!S.dch || cv.dch.day > S.dch.day) S.dch = { day: +cv.dch.day, done: {}, cnt: {} }; if (cv.dch.day === S.dch.day) { for (var dd in cv.dch.done) S.dch.done[dd] = true; if (cv.dch.cnt && typeof cv.dch.cnt === 'object') for (var dc in cv.dch.cnt) if (isFinite(+cv.dch.cnt[dc])) S.dch.cnt[dc] = Math.max(S.dch.cnt[dc] || 0, +cv.dch.cnt[dc]); } }
    if (cv.adDay && isFinite(cv.adDay.d) && isFinite(cv.adDay.n) && +cv.adDay.d <= todayKey() && (!S.adDay || cv.adDay.d > S.adDay.d || (cv.adDay.d === S.adDay.d && cv.adDay.n > S.adDay.n))) S.adDay = { d: +cv.adDay.d, n: +cv.adDay.n };
    if (cv.login && typeof cv.login === 'object' && isFinite(cv.login.claimed) && (!S.login || cv.login.claimed > S.login.claimed)) S.login = { last: +cv.login.last || 0, streak: +cv.login.streak || 0, claimed: +cv.login.claimed || 0 };
    if (cv.storyLost) S.storyLost = true;
    if (cv.exSeen && typeof cv.exSeen === 'object') { S.exSeen = S.exSeen || {}; for (var ek in cv.exSeen) if (isFinite(+cv.exSeen[ek])) S.exSeen[ek] = Math.max(+S.exSeen[ek] || 0, +cv.exSeen[ek]); }
    if (cv.month && typeof cv.month === 'object' && isFinite(cv.month.m) && isFinite(cv.month.days) && +cv.month.m <= Math.floor(todayKey() / 100)) { if (!S.month || cv.month.m > S.month.m) S.month = { m: +cv.month.m, days: +cv.month.days, got: {} }; if (cv.month.m === S.month.m) { S.month.days = Math.max(S.month.days || 0, +cv.month.days); S.month.got = S.month.got || {}; for (var mg in (cv.month.got || {})) if (cv.month.got[mg]) S.month.got[mg] = true; } }
    cleanSave(); migrateLevels();
  }
  // carga diferida de las traducciones (si no vinieron ya en la página)
  if (!D.DICT_READY && GAME_SRC && typeof document !== 'undefined') { setTimeout(function () { try { var ls = document.createElement('script'); ls.src = GAME_SRC.replace(/game\.js/, 'lang.js'); ls.async = true; ls.onload = function () { try { SP_W.clear(); GTC.clear(); langDom(); } catch (e) {} }; document.body.appendChild(ls); } catch (e) {} }, 0); }
  D.Portal.init().then(function () {
    // Y8: los logros ya ganados antes (en este aparato) se suben una vez por sesión, de a uno y con calma
    if (D.Portal.name === 'y8') { var y8q = []; ACH.forEach(function (a0) { if (S.ach[a0.id]) y8q.push([a0.id, a0.en]); }); var y8n = function () { var it = y8q.shift(); if (!it) return; D.Portal.award(it[0], it[1]); setTimeout(y8n, 1500); }; setTimeout(y8n, 4000); }
    // si la nube del portal tiene una partida más nueva, se usa esa
    try { var cs = D.Portal.cloudGet('usc.settings'); if (cs) { mergeSave(JSON.parse(cs)); saveSettings(); } } catch (e) {}
    D.Portal.loadingStart(); D.Portal.loadingFinished();
    // en los portales, el jugador nuevo no pasa por «pulsa una tecla»: el menú sale al cargar, con «Aprender a pelear» ya marcado
    // (Ale prefiere que vea el menú antes de pelear; gameplayStart sale recién cuando empieza el duelo)
    if (D.Portal.name !== 'none' && App.screen === 'intro' && !App.M && !App.transFn) { App.screen = 'title'; App.cutDone = true; App.enterT = 0; App.menuIdx = 0; }
  });
  try { canvas.focus(); } catch (e) {}
  requestAnimationFrame(frame);
  // otra pestaña (o la versión de prueba) guardó: se junta con lo nuestro en vez de pisarlo
  try { window.addEventListener('storage', function (e) { if (e.key === 'usc.settings' && e.newValue) { try { mergeSave(JSON.parse(e.newValue)); } catch (er) {} } }); } catch (e) {}
  window.addEventListener('blur', function () { setTimeout(function () { if (document.hasFocus && document.hasFocus()) return; if (App.screen === 'fight' && App.M && !App.overlay && ((App.M.phase === 'fight' && App.M.fightT > 0.2) || App.M.phase === 'standoff') && !App.M.opts.cinema && !App.M.opts.online) openOverlay('pause'); }, 400); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && App.screen === 'fight' && App.M && !App.overlay && (App.M.phase === 'fight' || App.M.phase === 'standoff') && !App.M.opts.cinema) openOverlay('pause');
  });
  if (DEVHOST) { window.__usc = App; window.__usc.Match = Match; window.__usc.scene = scene; }
  App.edCode = edCode; App.edLoad = edLoad; App.ED = ED;
  App.ON = ON; App.onlineMsg = onlineMsg;
  App.startRun = startRun; App.runContinue = runContinue; App.startTourney = startTourney; App.startTourneyMatch = startTourneyMatch;
})();
