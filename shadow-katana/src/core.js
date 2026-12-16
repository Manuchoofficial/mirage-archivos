// Base: constantes, utilidades, teclado/táctil y sonido sintetizado.
var D = window.D = {};
// carpeta base del juego (para audio/): sale de dónde se cargó este archivo
D.BASE = (function () { try { var cs = document.currentScript && document.currentScript.src; return cs ? cs.replace(/src\/core\.js.*$/, '') : ''; } catch (e) { return ''; } })();

D.H = 540;
// ancho lógico según la pantalla: en celulares alargados el juego llena todo el ancho (sin franjas)
D.W = (function () {
  try {
    var a = Math.max(window.innerWidth, window.innerHeight) / Math.max(1, Math.min(window.innerWidth, window.innerHeight));
    var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    a = window.innerWidth / Math.max(1, window.innerHeight);
    if (touch && a < 1) a = Math.max(window.innerWidth, window.innerHeight) / Math.max(1, Math.min(window.innerWidth, window.innerHeight));
    return Math.round(540 * Math.max(16 / 9, Math.min(2.8, a || 16 / 9)) / 2) * 2;
  } catch (e) { return 960; }
})();
D.GROUND = 438;
D.ARENA_L = 70; D.ARENA_R = 1130;      // límites del campo de duelo (mundo)
D.INK = '#08070c'; D.BONE = '#efe4cc'; D.CRIMSON = '#c4242f'; D.RIM = 'rgba(239,228,204,0.85)';
D.SERIF = '"SK Cifras", "Cormorant Garamond", "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
D.BRUSH = '"Yuji Boku", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
D.SANS = 'Manrope, "Avenir Next", Futura, "Segoe UI", "Helvetica Neue", "Hiragino Sans", "Noto Sans JP", sans-serif';

D.lerp = function (a, b, t) { return a + (b - a) * t; };
D.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
D.ease = function (t) { t = D.clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
D.easeOut = function (t) { t = D.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
D.easeIn = function (t) { t = D.clamp(t, 0, 1); return t * t * t; };
D.rng = function (seed) {
  var s = seed >>> 0 || 1;
  return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; };
};
D.lerpAngle = function (a, b, t) { return a + (b - a) * t; };

// ---------------- Entrada ----------------
D.Input = (function () {
  var down = {}, pressed = {}, pointers = {}, taps = [], mouseBtn = {}, mousePressed = {}, deferTaps = false, wheelY = 0;
  // dos botones del ratón a la vez llegan como pointermove: se leen de e.buttons
  function syncMouse(e) { if (!e || e.pointerType !== 'mouse' || typeof e.buttons !== 'number') return; [[0, 1], [1, 4], [2, 2]].forEach(function (b) { var on = !!(e.buttons & b[1]); if (on && !mouseBtn[b[0]]) mousePressed[b[0]] = true; mouseBtn[b[0]] = on; }); }
  var toLogical = function (x, y) { return { x: x, y: y }; };
  var usedTouch = false;
  var BLOCK = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1, Tab: 1 };
  window.addEventListener('keydown', function (e) {
    if (BLOCK[e.code]) e.preventDefault();
    if (!down[e.code]) pressed[e.code] = (pressed[e.code] || 0) + 1;
    down[e.code] = true;
    try { D.Audio.unlock(); } catch (er) {}
  });
  window.addEventListener('keyup', function (e) { down[e.code] = false; });
  // el sonido se enciende también al soltar el dedo o con un clic (CrazyGames y iOS lo piden así)
  ['pointerup', 'touchend', 'click'].forEach(function (ev) { window.addEventListener(ev, function () { try { D.Audio.unlock(); } catch (er) {} }, { capture: true, passive: true }); });
  window.addEventListener('blur', function () { down = {}; pointers = {}; mouseBtn = {}; });
  // al cambiar de app o perder el dedo, nada queda pegado
  try { document.addEventListener('visibilitychange', function () { if (document.hidden) { down = {}; pointers = {}; mouseBtn = {}; } }); } catch (e) {}
  window.addEventListener('wheel', function (e) { if (e.target && e.target.tagName === 'CANVAS') { e.preventDefault(); wheelY += e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY; } }, { passive: false });
  return {
    bind: function (canvas, map) {
      toLogical = map;
      canvas.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { canvas.focus(); } catch (er) {}
        try { D.Audio.unlock(); } catch (er) {}
        if (e.pointerType === 'touch') usedTouch = true;
        var p = toLogical(e.clientX, e.clientY);
        // en menús táctiles el toque cuenta al soltar (así se puede deslizar sin elegir nada)
        var defer = e.pointerType === 'touch' && deferTaps;
        pointers[e.pointerId] = { x: p.x, y: p.y, type: e.pointerType, sx: p.x, sy: p.y, t0: Date.now(), moved: false, defer: defer };
        if (!defer) taps.push({ x: p.x, y: p.y, type: e.pointerType, button: e.button });
        if (e.pointerType === 'mouse') { mouseBtn[e.button] = true; mousePressed[e.button] = true; syncMouse(e); }
        try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      });
      canvas.addEventListener('pointermove', function (e) {
        syncMouse(e);
        var p = toLogical(e.clientX, e.clientY);
        var o = pointers[e.pointerId];
        if (o) { o.x = p.x; o.y = p.y; if (Math.abs(p.x - o.sx) + Math.abs(p.y - o.sy) > (o.type === 'touch' ? 26 : 14)) o.moved = true; }   // el dedo real se corre un poco al tocar: eso sigue siendo un toque
        else if (e.pointerType === 'mouse') pointers[e.pointerId] = { x: p.x, y: p.y, type: 'mouse', sx: p.x, sy: p.y, moved: false };
      });
      var end = function (e) {
        if (e.pointerType === 'mouse') { mouseBtn[e.button] = false; syncMouse(e); return; }
        var o = pointers[e.pointerId];
        if (o && o.defer && !o.moved && e.type === 'pointerup' && Date.now() - o.t0 < 1300) taps.push({ x: o.sx, y: o.sy, type: e.pointerType, button: 0 });
        delete pointers[e.pointerId];
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('lostpointercapture', function (e) { if (e.pointerType !== 'mouse') delete pointers[e.pointerId]; });
      canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      document.addEventListener('contextmenu', function (e) { var t = e.target; if (!(t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT'))) e.preventDefault(); });
    },
    isDown: function (c) { return !!down[c]; },
    pressed: function (c) { return !!pressed[c]; },
    presses: function (c) { return pressed[c] | 0; },
    anyKeyPressed: function () { for (var k in pressed) return true; return false; },
    pressedCodes: function () { return Object.keys(pressed); },
    mouseDown: function (b) { return !!mouseBtn[b]; },
    mousePressed: function (b) { return !!mousePressed[b]; },
    takeTaps: function () { var t = taps; taps = []; return t; },
    peekTaps: function () { return taps; },
    pointers: function () { return pointers; },
    setDeferTaps: function (v) { deferTaps = !!v; },
    takeWheel: function () { var w = wheelY; wheelY = 0; return w; },
    mouse: function () { for (var k in pointers) if (pointers[k].type === 'mouse') return pointers[k]; return null; },
    get usedTouch() { return usedTouch; },
    press: function (c) { pressed[c] = (pressed[c] | 0) + 1; },
    endFrame: function () { pressed = {}; mousePressed = {}; }
  };
})();

// ---------------- Sonido (todo sintetizado) ----------------
D.Audio = (function () {
  var ac = null, master, mbus = null, sfx, amb, noise, windGain, windBP, drumGain;
  var adPlaying = false, platMuted = false, muted = false, adMuted = false, hidden = false, lastPlay = {}, sfxVol = 1, unlockFailed = false;
  var on = true;
  try { on = localStorage.getItem('usc.sound') !== '0'; } catch (e) {}

  function unlock() {
    // iOS usa también el estado 'interrupted' (tras una llamada o Siri): se reanuda desde cualquier estado que no sea 'running'
    if (ac) { if (ac.state !== 'running' && ac.state !== 'closed' && on && (sfxVol > 0.001 || (D.Music && D.Music.on))) { try { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } catch (e) {} } return; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A || unlockFailed) return;
    try { ac = new A(); } catch (e) { unlockFailed = true; ac = null; return; }
    // limitador: evita que varios sonidos juntos saturen
    var comp = ac.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.25;   // suave: las grabaciones reales no se aplastan
    // segunda etapa: limitador duro (ningún pico pasa de ~-2 dB aunque suenen muchos golpes con la música)
    var lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
    comp.connect(lim); lim.connect(ac.destination);
    master = ac.createGain(); master.connect(comp);
    mbus = ac.createGain(); mbus.connect(lim);   // la música va aparte: sin compresor (solo el limitador de picos), suena abierta y en estéreo
    sfx = ac.createGain(); sfx.gain.value = 0.62 * sfxVol; sfx.connect(master);
    amb = ac.createGain(); amb.gain.value = 0.8; amb.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noise.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; d[i] = w; }
    // viento de fondo
    var src = ac.createBufferSource(); src.buffer = brown(); src.loop = true;
    windBP = ac.createBiquadFilter(); windBP.type = 'bandpass'; windBP.frequency.value = 450; windBP.Q.value = 0.7;
    windGain = ac.createGain(); windGain.gain.value = 0;
    src.connect(windBP); windBP.connect(windGain); windGain.connect(amb); src.start();
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 240;
    lfo.connect(lg); lg.connect(windBP.frequency); lfo.start();
    windGain.gain.setTargetAtTime(0.28 * ambVol, ac.currentTime, 1.5);
    apply();
    setTimeout(loadSamples, 300);
    if (D.Music) D.Music.start();
  }
  function brown() {
    var b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    return b;
  }
  function apply() {
    if (!ac) return;
    var aud = on && !adMuted && !platMuted && !hidden;
    master.gain.setTargetAtTime(aud ? 1 : 0, ac.currentTime, 0.04);
    if (mbus) mbus.gain.setTargetAtTime(aud ? 1 : 0, ac.currentTime, 0.04);
    // sin sonido, el audio se duerme para no gastar batería
    clearTimeout(apply.t); if (!aud) apply.t = setTimeout(function () { try { if (ac.state === 'running') ac.suspend(); } catch (e) {} }, 300); else { try { if (ac.state !== 'running' && ac.state !== 'closed') { var rp = ac.resume(); if (rp && rp.catch) rp.catch(function () {}); } } catch (e) {} }
  }
  // cada sonido varía un poco de tono y volumen para que nunca suene idéntico
  var VP = 1, VG = 1;
  var KOTO = [293.66, 311.13, 392.0, 440.0, 466.16], kotoStep = -1, kotoUp = false;
  function koto(f, vol, delay) { if (!ac) return; osc('triangle', f * 1.004, f, 0.55, vol, delay); osc('sine', f * 2, f * 2, 0.22, vol * 0.35, delay); nz(0.025, vol * 0.9, 'bandpass', f * 6, 2.5, delay); }
  function osc(type, f0, f1, dur, vol, delay, dest) {
    if (!ac) return;
    f0 *= VP; if (f1) f1 *= VP; vol = Math.max(0.0002, vol * VG);
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  function nz(dur, vol, type, freq, q, delay, f1) {
    if (!ac) return;
    freq *= VP; if (f1) f1 *= VP; vol *= VG;
    var t = ac.currentTime + (delay || 0), s = ac.createBufferSource(); s.buffer = noise;
    var f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 0.8;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.max(0, Math.min(Math.random(), (s.buffer ? s.buffer.duration : 1) - dur - 0.06))); s.stop(t + dur + 0.05);
  }
  // ---- SONIDOS REALES: todo efecto es una grabación (CC0: BigSoundBank, OpenGameArt). Nada inventado por código,
  // salvo el viento. Si una grabación aún no cargó, ese sonido queda en silencio (nunca uno sintetizado) ----
  var SMP = {}, SMP_FILES = { swL: [4, 'wav'], swH: [4, 'wav'], clash: [6, 'wav'], shing: [3, 'wav'], punch: [3, 'wav'], step: [3, 'wav'], fall: [2, 'wav'], heart: [1, 'wav'], cloth: [2, 'wav'], ring: [1, 'wav'], wood: [1, 'wav'], thunder: [1, 'mp3'], drum: [1, 'mp3'], bell: [1, 'mp3'], breath: [1, 'mp3'], amb_rain: [0, 'mp3'], amb_crickets: [0, 'mp3'], amb_fire: [0, 'mp3'] };
  function loadOne(g, url) { try { fetch(url).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (ab) { if (!ab) return; ac.decodeAudioData(ab, function (bf) { SMP[g].push(bf); if (g.indexOf('amb_') === 0 && ambKind === g.slice(4)) { var k0 = ambKind; ambKind = null; setAmbKind(k0); } }, function () {}); }).catch(function () {}); } catch (e) {} }
  function loadSamples() {
    if (!ac || loadSamples.done) return; loadSamples.done = true;
    Object.keys(SMP_FILES).forEach(function (g) {
      SMP[g] = []; var n = SMP_FILES[g][0], ext = SMP_FILES[g][1];
      if (!n) loadOne(g, D.BASE + 'audio/' + g + '.' + ext); else for (var i = 1; i <= n; i++) loadOne(g, D.BASE + 'audio/' + g + i + '.' + ext);
    });
  }
  function smp(g, gain, rate, delay) {
    var L = SMP[g]; if (!ac || !L || !L.length) return true;
    var src = ac.createBufferSource(), gn = ac.createGain(); src.buffer = L[Math.floor(Math.random() * L.length)];
    src.playbackRate.value = (rate || 1) * (0.95 + Math.random() * 0.1); gn.gain.value = (gain || 1) * (0.9 + Math.random() * 0.2);
    src.connect(gn); gn.connect(sfx); src.start(ac.currentTime + Math.max(0, delay || 0)); return true;
  }
  // cada sonido del juego → su grabación real (siempre devuelve true: el sintetizado ya no suena)
  var SREP = {
    ink: function () { return smp('cloth', 0.22, 1.3); },
    swing: function (heavy) { return smp(heavy ? 'swH' : 'swL', heavy ? 0.65 : 0.5, heavy ? 0.92 : 1.05); },
    clang: function (heavy) { return smp('clash', heavy ? 1.3 : 1, heavy ? 0.9 : 1.08); },
    parry: function () { smp('clash', 1.35, 1.22); return smp('ring', 0.35, 1.3); },
    hit: function (heavy) { smp(heavy ? 'swH' : 'swL', 0.35, 0.85); return smp('punch', heavy ? 1.4 : 1.05, heavy ? 0.82 : 1); },
    armor: function () { return smp('clash', 0.45, 0.7); },
    roll: function () { return smp('cloth', 0.45, 0.9); },
    step: function () { return smp('step', 0.22, 1.05); },
    jump: function () { return smp('cloth', 0.32, 1.25); },
    land: function () { return smp('fall', 0.3, 1.25); },
    glint: function (danger) { return smp('ring', danger ? 0.3 : 0.18, danger ? 0.95 : 1.4); },
    broken: function () { smp('ring', 0.5, 0.7); return smp('clash', 1.1, 0.6); },
    drum: function (delay, f0, vol) { return smp('drum', (vol || 0.8) * 0.9, (f0 || 110) / 110, delay || 0); },
    shing: function () { return smp('shing', 1.1, 1); },
    special: function () { smp('swH', 0.5, 0.8); return smp('shing', 0.9, 0.85); },
    spiritFull: function () { return smp('bell', 0.32, 1.5); },
    perfect: function () { smp('clash', 0.35, 1.4); return smp('bell', 0.3, 2); },
    click: function () { return smp('wood', 0.3, 1.1); },
    kotoOk: function () { smp('wood', 0.35, 1.25); return smp('bell', 0.1, 2.4); },
    kotoBack: function () { return smp('wood', 0.3, 0.85); },
    taiko: function () { return smp('drum', 0.9, 0.9); },
    thunder: function () { return smp('thunder', 0.9, 1); },
    breath: function () { return smp('breath', 0.45, 1); },
    heartbeat: function () { return smp('heart', 0.8, 1); }
  };
  var S = {
    // pincel sobre papel: un barrido suave y áspero (para los kanjis que se pintan)
    ink: function () { nz(0.42, 0.22, 'bandpass', 900, 0.8, 0, 2600); nz(0.25, 0.12, 'highpass', 3500, 0.5, 0.12); },
    swing: function (heavy) { nz(heavy ? 0.32 : 0.18, heavy ? 0.5 : 0.35, 'bandpass', heavy ? 600 : 1400, 1.2, 0, heavy ? 2400 : 4200); },
    // el acero suena distinto según el arma (D.Audio.wp: 1 normal, <1 grave, >1 agudo)
    clang: function (heavy) {
      var wp = D.Audio.wp || 1;
      [1180, 1770, 2650].forEach(function (f, i) { osc('triangle', f * wp, f * wp * 0.98, heavy ? 0.6 : 0.4, 0.09 / (i + 1)); });
      nz(0.06, 0.4, 'highpass', 2500, 0.7);
      if (heavy) osc('sine', 160, 60, 0.25, 0.4);
    },
    parry: function () {
      [2300, 3450, 4600, 6900].forEach(function (f, i) { osc('sine', f, f * 0.97, 1.3, 0.12 / (i + 1)); });
      nz(0.12, 0.5, 'highpass', 3500, 0.7);
      osc('sine', 220, 80, 0.3, 0.35);
    },
    hit: function (heavy) {
      // acierto: corte que silba en el aire + roce de tela + golpe sordo (muy distinto del acero del bloqueo)
      nz(heavy ? 0.16 : 0.11, heavy ? 0.42 : 0.3, 'bandpass', 3400, 1.4, 0, 700);
      nz(0.09, 0.22, 'bandpass', 950, 0.9, 0.03);
      osc('sine', heavy ? 120 : 170, 45, heavy ? 0.35 : 0.22, heavy ? 0.8 : 0.55);
      nz(heavy ? 0.22 : 0.14, 0.6, 'lowpass', heavy ? 1800 : 2600, 0.7);
      nz(0.08, 0.3, 'bandpass', 5000, 2);
    },
    armor: function () { osc('sine', 140, 70, 0.14, 0.35); nz(0.07, 0.18, 'lowpass', 1200, 0.7); },
    roll: function () { nz(0.28, 0.25, 'bandpass', 500, 0.8, 0, 1400); },
    step: function () { nz(0.05, 0.12, 'lowpass', 500, 0.7); },
    jump: function () { nz(0.12, 0.2, 'bandpass', 700, 1, 0, 1600); },
    land: function () { nz(0.08, 0.3, 'lowpass', 400, 0.7); },
    glint: function (danger) {
      if (danger) { osc('triangle', 880, 860, 0.35, 0.06); osc('sine', 1760, 1700, 0.4, 0.08); }
      else osc('sine', 3200, 3100, 0.25, 0.07);
    },
    broken: function () { osc('triangle', 330, 110, 0.5, 0.12); nz(0.3, 0.3, 'lowpass', 900, 1); osc('sine', 90, 40, 0.6, 0.5); },
    drum: function (delay, f0, vol) { osc('sine', f0 || 110, 38, 0.8, vol || 0.8, delay); nz(0.05, 0.25, 'lowpass', 900, 0.7, delay); },
    shing: function () {
      [2640, 3960, 5280].forEach(function (f, i) { osc('sine', f, f * 0.94, 1.8, 0.14 / (i + 1)); });
      nz(0.25, 0.5, 'highpass', 3000, 0.7);
    },
    special: function () { nz(0.5, 0.5, 'bandpass', 300, 1, 0, 5000); osc('sine', 440, 1760, 0.4, 0.1); },
    spiritFull: function () { [880, 1320, 1760].forEach(function (f, i) { osc('sine', f, 0, 0.4, 0.06, i * 0.06); }); },
    perfect: function () { osc('sine', 1600, 2400, 0.3, 0.1); nz(0.3, 0.3, 'highpass', 4000, 0.7); },
    // golpecito de madera (menús)
    // menú con sonido de koto: cada movimiento toca la siguiente nota de una escala japonesa (hirajoshi)
    click: function () { kotoStep = (kotoStep + 1) % 5; koto(KOTO[kotoStep] * (kotoUp ? 2 : 1), 0.055); if (kotoStep === 4) kotoUp = !kotoUp; },
    kotoOk: function () { koto(KOTO[0] * 2, 0.06); koto(KOTO[2] * 2, 0.05, 0.07); },
    kotoBack: function () { koto(KOTO[3], 0.05); },
    taiko: function () { osc('sine', 120, 52, 0.5, 0.5); nz(0.06, 0.22, 'lowpass', 700, 0.7); },
    thunder: function () { nz(1.6, 0.9, 'lowpass', 260, 0.8, 0.15); nz(0.25, 0.4, 'lowpass', 900, 0.7, 0.1); osc('sine', 55, 30, 1.2, 0.4, 0.15); },
    breath: function () { nz(0.7, 0.045, 'bandpass', 650, 0.7, 0, 380); nz(0.5, 0.03, 'bandpass', 900, 0.7, 0.75, 520); },
    heartbeat: function () { osc('sine', 60, 40, 0.15, 0.5); osc('sine', 55, 38, 0.15, 0.4, 0.18); }
  };
  var ambVol = 1, lastWind = 0.28;
  // ambiente del escenario: grillos de noche, lluvia, chasquidos del fuego
  var ambKind = null, ambRain = null;
  function setAmbKind(k) {
    if (!ac) { ambKind = undefined; return; }   // sin audio todavía: se vuelve a pedir cuando exista
    if (k === ambKind) return; ambKind = k;
    // fuera el ambiente anterior (con fundido)
    if (ambRain) { try { ambRain.g.gain.setTargetAtTime(0, ac.currentTime, 0.4); var old = ambRain; setTimeout(function () { try { old.s.stop(); } catch (e) {} }, 1500); } catch (e) {} ambRain = null; }
    // lluvia, grillos o fuego: grabaciones reales en bucle (si aún no cargaron, silencio)
    var L = SMP['amb_' + k], lvl = { rain: 0.32, crickets: 0.16, fire: 0.3 }[k];
    if (L && L.length && lvl) { var s = ac.createBufferSource(); s.buffer = L[0]; s.loop = true; var g = ac.createGain(); g.gain.value = 0; s.connect(g); g.connect(amb); s.start(); g.gain.setTargetAtTime(lvl * ambVol, ac.currentTime, 0.8); ambRain = { s: s, g: g, lvl: lvl }; }
  }
  document.addEventListener('visibilitychange', function () { hidden = document.hidden; apply(); });
  return {
    unlock: unlock,
    play: function (n, a, b, c) {
      if (!ac || !SREP[n]) return;
      // el mismo sonido no se apila más de una vez cada 60 ms
      var now = ac.currentTime;
      if (lastPlay[n] !== undefined && now - lastPlay[n] < 0.06) return;
      lastPlay[n] = now;
      VP = n === 'click' || n === 'ink' ? 1 : 0.96 + Math.random() * 0.08; VG = 0.88 + Math.random() * 0.2;
      try { if (SREP[n]) SREP[n](a, b, c); } finally { VP = 1; VG = 1; }   // solo grabaciones reales
    },
    ctx: function () { return ac; },
    sfxNode: function () { return master; },
    musicNode: function () { return mbus || master; },
    wind: function (v, tc) { lastWind = v; if (windGain) windGain.gain.setTargetAtTime(v * ambVol, ac.currentTime, tc || 0.3); },
    setAmb: function (v) { ambVol = v; if (windGain) windGain.gain.setTargetAtTime(lastWind * ambVol, ac.currentTime, 0.1); if (ambRain) ambRain.g.gain.setTargetAtTime((ambRain.lvl || 0.3) * ambVol, ac.currentTime, 0.2); },
    amb: function (k) { setAmbKind(k); return !!ac; },
    adMute: function (m, plat) { if (plat) platMuted = m; else { adMuted = m; adPlaying = m; } apply(); },   // el silencio que pide el portal no lo quita el fin de un anuncio
    adOn: function () { return adPlaying; },
    setVol: function (v) { sfxVol = v; if (sfx) sfx.gain.setTargetAtTime(0.62 * v, ac.currentTime, 0.05); },
    audible: function () { return on && !adMuted && !platMuted && !hidden; },
    get on() { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('usc.sound', on ? '1' : '0'); } catch (e) {} apply(); }
  };
})();

// ---------------- Música (sintetizada: tambores, bordón, cuerdas y flauta) ----------------
D.Music = (function () {
  var ac = null, out = null, timer = null, next = 0, step = 0, on = true;
  var P = { intensity: 0.2, rank: 0, silent: false, menu: true, theme: 'moon', boss: false };
  // cada temporada suena distinta: escala, tónica, tempo y cuánto tambor/cuerda/flauta lleva
  var MT = {
    moon:   { scale: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], root: 45, bpm: 78, drum: 1, pluck: 1, flute: 1 },
    sunset: { scale: [0, 1, 5, 7, 8, 12, 13, 17, 19, 20], root: 50, bpm: 84, drum: 1.1, pluck: 1.3, flute: 0.9 },
    bridge: { scale: [0, 2, 3, 7, 8, 12, 14, 15, 19, 20], root: 47, bpm: 92, drum: 1.4, pluck: 1.1, flute: 0.7 },
    snow:   { scale: [0, 2, 3, 7, 8, 12, 14, 15, 19, 20], root: 52, bpm: 68, drum: 0.5, pluck: 0.7, flute: 1.4 },
    fog:    { scale: [0, 1, 5, 7, 10, 12, 13, 17, 19, 22], root: 49, bpm: 72, drum: 0.7, pluck: 0.8, flute: 1.2 },
    fire:   { scale: [0, 1, 4, 5, 7, 8, 10, 12, 13, 16], root: 45, bpm: 96, drum: 1.6, pluck: 1.2, flute: 0.8 },
    dark:   { scale: [0, 1, 3, 6, 7, 10, 12, 13, 15, 18], root: 44, bpm: 74, drum: 0.9, pluck: 0.6, flute: 1.1 }
  };
  MT.storm = MT.bridge; MT.dusk = MT.sunset; MT.roof = MT.moon; MT.dojo = MT.snow;
  function tm() { return MT[P.theme] || MT.moon; }
  var droneOsc = [], droneTheme = null;
  try { on = localStorage.getItem('usc.music') !== '0'; } catch (e) {}
  var SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];       // pentatónica menor
  var ROOT = 45;                                           // La
  var phrase = [], phraseAt = 0, droneNodes = null, lastDeg = 4, BREATH = null, wasSilent = false, vol = 1;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // ---- MÚSICA REAL: dos piezas grabadas por músicos (CC BY 4.0, ver audio/CREDITOS.txt). La música generada por código ya no suena ----
  var TR = {}, trOut = null, trWant = null;
  function trackOf(name) {
    if (TR[name]) return TR[name];
    try {
      var el = new Audio(D.BASE + 'audio/m_' + name + '.mp3'); el.loop = true; el.preload = 'auto';
      var src = ac.createMediaElementSource(el), g = ac.createGain(); g.gain.value = 0; src.connect(g); g.connect(trOut);
      TR[name] = { el: el, g: g };
    } catch (e) { TR[name] = { el: null, g: null }; }
    return TR[name];
  }
  function updTrack() {
    if (!ac || !trOut) return;
    var want = on && !P.silent ? (P.menu ? 'menu' : 'fight') : null, lvl = (want === 'fight' ? 0.14 : 0.2) * vol;   // la música va de fondo: en el duelo, más baja para que se oigan los golpes
    if (want) { var t = trackOf(want); if (t.el && t.el.paused) { var pr = t.el.play(); if (pr && pr.catch) pr.catch(function () {}); } if (t.g) t.g.gain.setTargetAtTime(lvl, ac.currentTime, want === trWant ? 0.15 : 0.8); }
    Object.keys(TR).forEach(function (k) { var t = TR[k]; if (k === want || !t.g) return; t.g.gain.setTargetAtTime(0, ac.currentTime, P.silent && k === trWant ? 0.12 : 0.6); clearTimeout(t.stopT); t.stopT = setTimeout(function () { var w2 = on && !P.silent ? (P.menu ? 'menu' : 'fight') : null; if (w2 !== k && t.el && !t.el.paused && !P.silent) t.el.pause(); }, 2500); });
    trWant = want;
  }
  function ensure() {
    if (ac) return true;
    ac = D.Audio.ctx(); if (!ac) return false;
    trOut = ac.createGain(); trOut.gain.value = 1; trOut.connect(D.Audio.musicNode ? D.Audio.musicNode() : D.Audio.sfxNode());
    out = ac.createGain(); out.gain.value = 0; out.connect(D.Audio.sfxNode());  // la salida de la música vieja (sintetizada) queda muda para siempre
    // (el bordón y los tambores sintetizados ya no se crean: la música son grabaciones reales)
    return true;
  }
  function note(type, m, t, dur, vol, attack) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(m), t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function flute(m, t, dur, vol) {
    var o = note('sine', m, t, dur, vol, 0.08);
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune); lfo.start(t + 0.15); lfo.stop(t + dur);
    if (!BREATH) { BREATH = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); var d = BREATH.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.3; }
    var b = ac.createBufferSource(); b.buffer = BREATH; var bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = hz(m) * 2; bf.Q.value = 3;
    var bg = ac.createGain(); bg.gain.setValueAtTime(vol * 0.5, t); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    b.connect(bf); bf.connect(bg); bg.connect(out); b.start(t); b.stop(t + 0.3);
  }
  function drum(t, f0, vol) {
    var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.65);
  }
  function newPhrase() {
    // frase de flauta: paseo por la escala, notas largas al final
    phrase = []; var deg = lastDeg, len = 4 + Math.floor(Math.random() * 4) + P.rank;
    var SCALE = tm().scale;
    for (var i = 0; i < len; i++) { deg = Math.max(2, Math.min(SCALE.length - 1, deg + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); phrase.push({ deg: deg, len: i === len - 1 ? 8 : [2, 2, 4, 1][Math.floor(Math.random() * (2 + Math.min(2, P.rank)))] }); }
    lastDeg = deg;
  }
  function tick() {
    return;   // ya no hay música generada por código: suenan las piezas reales (updTrack)
    if (!ac || ac.state !== 'running') return;
    if (!on || !D.Audio.audible()) { next = 0; return; }
    if (P.silent !== wasSilent) { wasSilent = P.silent; out.gain.setTargetAtTime(P.silent ? 0 : 0.34 * vol, ac.currentTime, P.silent ? 0.08 : 0.5); }
    var TM0 = tm(), SCALE = TM0.scale, ROOT = TM0.root;
    if (droneTheme !== P.theme + P.boss) { droneTheme = P.theme + P.boss; droneOsc.forEach(function (o, i) { o.frequency.setTargetAtTime(hz(ROOT - 12 + (i ? (P.boss ? 6 : 7) : 0)), ac.currentTime, 0.8); }); }
    var I0 = P.silent ? 0 : Math.min(1, P.intensity + (P.boss ? 0.15 : 0)), bpm = TM0.bpm + I0 * 30 + P.rank * 2 + (P.boss ? 12 : 0), sp = 60 / bpm / 4;
    var dTgt = P.silent ? 0 : Math.round((0.05 + I0 * 0.05) * 200) / 200; if (dTgt !== tick.dLast) { tick.dLast = dTgt; droneNodes.gain.setTargetAtTime(dTgt, ac.currentTime, 0.6); }
    while (next < ac.currentTime + 0.15) {
      if (next < ac.currentTime) next = ac.currentTime + 0.02;
      var s16 = step % 16, bar = Math.floor(step / 16);
      if (!P.silent) {
        // tambores: más densos con la intensidad
        var dk = TM0.drum;
        if (I0 > 0.25 && (s16 === 0 || s16 === 10)) drum(next, 95, Math.min(0.5, (0.22 + I0 * 0.18) * dk));
        if (I0 > 0.55 / dk && (s16 === 6 || s16 === 14)) drum(next, 130, Math.min(0.4, (0.16 + I0 * 0.14) * dk));
        if (I0 > 0.8 && s16 % 2 === 1 && Math.random() < 0.4 * dk) drum(next, 200, 0.12);
        // tema de jefe: redoble de taiko al final de cada compás
        if (P.boss && I0 > 0.3 && s16 >= 12 && Math.random() < 0.6) drum(next, 75 + s16 * 3, 0.18);
        // cuerdas punteadas
        if (s16 % 4 === 0 && Math.random() < (0.5 + I0 * 0.4) * TM0.pluck) note('triangle', ROOT + 12 + SCALE[[0, 2, 3, 1][(s16 / 4 + bar) % 4]], next, 0.5, 0.06 + I0 * 0.03);
        // flauta
        if (phraseAt <= 0) { if (!phrase.length) { if (Math.random() < (0.55 + P.rank * 0.1) * TM0.flute) newPhrase(); else phraseAt = 8; } if (phrase.length) { var nt = phrase.shift(); flute(ROOT + 24 + SCALE[nt.deg], next, nt.len * sp * 1.1, 0.06 + (P.menu ? 0.02 : 0)); phraseAt = nt.len; } }
        phraseAt--;
      }
      next += sp; step++;
    }
  }
  return {
    start: function () { ensure(); updTrack(); },
    now: function () { var r = {}; Object.keys(TR).forEach(function (k) { var t = TR[k]; r[k] = t.el ? { playing: !t.el.paused, t: Math.round(t.el.currentTime * 10) / 10, gain: t.g ? Math.round(t.g.gain.value * 100) / 100 : 0 } : null; }); return { want: trWant, tracks: r }; },   // para revisar qué pieza suena
    setVol: function (v) { vol = v; updTrack(); },
    set: function (o) { var ch = false; for (var k in o) { if (P[k] !== o[k] && (k === 'menu' || k === 'silent')) ch = true; P[k] = o[k]; } if (ch || (ac && trOut && trWant === null && on && !P.silent)) updTrack(); },
    get on() { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('usc.music', on ? '1' : '0'); } catch (e) {} updTrack(); }
  };
})();

// ---------------- Mando (Gamepad API) con vibración ----------------
D.Pad = (function () {
  var prev = [{}, {}], cur = [{}, {}], connected = false, slotOf = {};
  var MAP = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };
  function poll() {
    var pads = []; try { pads = (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) { pads = []; } var k = 0;
    connected = false;
    var seen = {}, bySlot = [null, null];
    for (var i = 0; i < pads.length; i++) { var q = pads[i]; if (!q) continue; seen[q.index] = 1; if (slotOf[q.index] === undefined) { var used = {}; for (var si in slotOf) used[slotOf[si]] = 1; if (!used[0]) slotOf[q.index] = 0; else if (!used[1]) slotOf[q.index] = 1; } if (slotOf[q.index] !== undefined) bySlot[slotOf[q.index]] = q; }
    for (var oi in slotOf) if (!seen[oi]) delete slotOf[oi];
    for (k = 0; k < 2; k++) {
      var p = bySlot[k]; prev[k] = cur[k]; if (!p) { cur[k] = {}; continue; } connected = true;
      var st = {};
      for (var n in MAP) { var b = p.buttons[MAP[n]]; st[n] = !!(b && (b.pressed || b.value > 0.5)); }
      var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (ax < -0.45) st.left = true; if (ax > 0.45) st.right = true; if (ay < -0.6) st.up = true; if (ay > 0.6) st.down = true;
      st.pad = p; cur[k] = st;
    }
  }
  return {
    poll: poll,
    get connected() { return connected; },
    held: function (i, n) { return !!(cur[i] && cur[i][n]); },
    pressed: function (i, n) { return !!(cur[i] && cur[i][n] && !(prev[i] && prev[i][n])); },
    rumble: function (i, strong, ms) {
      var p = cur[i] && cur[i].pad; if (!p || !p.vibrationActuator || !D.Settings || D.Settings.noRumble) return;
      try { var pr = p.vibrationActuator.playEffect('dual-rumble', { duration: ms || 120, strongMagnitude: strong, weakMagnitude: strong * 0.6 }); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    }
  };
})();
