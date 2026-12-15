// Escenario: cielo con luna, montañas con paralaje, suelo de tinta, árbol, nubes, pétalos.
D.Scene = (function () {
  var W = D.W, H = D.H, G = D.GROUND;
  // resolución de los fondos: 2x en pantallas grandes, 1x en celulares para ahorrar memoria
  // escala de los fondos pre-pintados: la que de verdad pide la pantalla (nítido), con tope en celulares por memoria
  var RS0 = (function () { var dpr = window.devicePixelRatio || 1, need = ((window.innerHeight || 540) * dpr) / 540, small = Math.min(window.innerWidth || 960, window.innerHeight || 540) < 600 || /iPad|iPhone/.test(navigator.userAgent || ''); return Math.max(1, Math.min(small ? 1.4 : 2, Math.round(need * 4) / 4)); })(), RS = RS0;
  var WORLD_X0 = -420, WORLD_W = 1960;           // ancho del suelo pre-dibujado
  var FG_Y0 = G - 300, FG_H = 300 + 200;

  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w * RS); c.height = Math.ceil(h * RS); return c; }

  // Temas: cielo, astro, montañas, suelo, borde de luz de las siluetas y clima
  var THEMES = D.THEMES = {
    moon: { sky: ['#0d1020', '#22243f', '#5a3a4e', '#8a4a45'], body: 'moon', bodyC: ['#fbf3df', '#e2cfae'], halo: 'rgba(239,220,190,0.35)', bodyX: 560, bodyY: 245, bodyR: 175,
      ridges: ['#3a2f45', '#2a2235', '#1a1622'], fog: 'rgba(200,140,140,0.16)', ground: '#08070c', edge: 'rgba(239,228,204,0.22)', rim: 'rgba(239,228,204,0.85)',
      weather: 'petals', stars: true, lantern: true, cloud: [28, 22, 38], cloudLit: [239, 220, 195] },
    sunset: { sky: ['#2a0d1a', '#7a1f2b', '#d0452f', '#f59a45'], body: 'sun', bodyC: ['#fff2c8', '#ff9a3c'], halo: 'rgba(255,160,80,0.45)', bodyX: 520, bodyY: 300, bodyR: 150,
      ridges: ['#6e2430', '#4a1724', '#2a0c16'], fog: 'rgba(255,140,90,0.22)', ground: '#120508', edge: 'rgba(255,190,140,0.28)', rim: 'rgba(255,190,130,0.9)',
      weather: 'embers', stars: false, lantern: false, cloud: [70, 20, 30], cloudLit: [255, 170, 110] },
    storm: { sky: ['#05070c', '#141b28', '#26303f', '#3a4352'], body: 'none', halo: 'rgba(0,0,0,0)', bodyX: 560, bodyY: 200, bodyR: 0,
      ridges: ['#1f2733', '#161c26', '#0c1018'], fog: 'rgba(140,160,190,0.14)', ground: '#05060a', edge: 'rgba(170,190,220,0.25)', rim: 'rgba(170,195,230,0.75)',
      weather: 'rain', stars: false, lantern: true, lightning: true, cloud: [12, 16, 24], cloudLit: [120, 140, 170] },
    snow: { sky: ['#9aa3b5', '#c3c8d4', '#dcdde4', '#eceaee'], body: 'moon', bodyC: ['#ffffff', '#f1eee8'], halo: 'rgba(255,255,255,0.5)', bodyX: 600, bodyY: 210, bodyR: 120,
      ridges: ['#a6adbd', '#8c94a6', '#6f7789'], fog: 'rgba(255,255,255,0.35)', ground: '#e9e8ee', edge: 'rgba(120,125,145,0.6)', rim: 'rgba(90,100,130,0.0)',
      weather: 'snow', stars: false, lantern: false, snowGround: true, cloud: [180, 186, 200], cloudLit: [255, 255, 255] },
    dark: { sky: ['#020204', '#06060b', '#0b0b12', '#111119'], body: 'none', halo: 'rgba(0,0,0,0)', bodyX: 560, bodyY: 200, bodyR: 0,
      ridges: ['#0c0c13', '#09090f', '#060609'], fog: 'rgba(60,60,80,0.12)', ground: '#030305', edge: 'rgba(120,120,150,0.18)', rim: 'rgba(200,190,170,0.55)',
      weather: 'petals', stars: false, lantern: false, dark: true, lightning: true, cloud: [8, 8, 12], cloudLit: [40, 40, 60] }
  };
  THEMES.fog = { sky: ['#4b5552', '#6d7773', '#8d9590', '#a3aaa4'], body: 'sun', bodyC: ['#f3efe2', '#d9d4c4'], halo: 'rgba(240,236,220,0.35)', bodyX: 380, bodyY: 190, bodyR: 70,
    ridges: ['#7d8782', '#67716c', '#535c58'], fog: 'rgba(210,218,212,0.4)', ground: '#151816', edge: 'rgba(200,210,200,0.2)', rim: 'rgba(225,232,220,0.55)',
    weather: 'petals', stars: false, lantern: true, bamboo: true, mist: true, birds: true, gusts: true, cloud: [150, 160, 155], cloudLit: [230, 235, 225] };
  THEMES.fire = { sky: ['#1e0606', '#5a160b', '#b8401a', '#f08a3a'], body: 'none', halo: 'rgba(0,0,0,0)', bodyX: 560, bodyY: 200, bodyR: 0,
    ridges: ['#2a0b0a', '#1c0707', '#100404'], fog: 'rgba(255,120,60,0.25)', ground: '#0a0303', edge: 'rgba(255,150,90,0.3)', rim: 'rgba(255,160,90,0.85)',
    weather: 'embers', stars: false, lantern: false, temple: true, cloud: [40, 12, 10], cloudLit: [255, 120, 60] };
  THEMES.roof = Object.assign({}, THEMES.moon, { ridges: ['#2c2740', '#1f1b2e', '#15121f'], roof: true, lantern: false, birds: false, bodyX: 700, bodyY: 190, bodyR: 120 });
  THEMES.dusk = Object.assign({}, THEMES.sunset, { dayNight: true, birds: true });
  THEMES.moon.birds = true; THEMES.moon.gusts = true; THEMES.sunset.birds = true; THEMES.sunset.gusts = true; THEMES.dark.gusts = true;

  // la tormenta sobre el puente colgante: rayos, precipicio y puente que se rompe
  THEMES.bridge = Object.assign({}, THEMES.storm, { bridge: true, cliff: true, strikes: true, lantern: false });
  THEMES.storm.puddles = true; THEMES.bridge.puddles = true; THEMES.snow.footprints = true;

  function Scene(seed, themeId) {
    this.seed = seed || 11; this.themeId = themeId || 'moon';
    var T = this.theme = THEMES[themeId || 'moon'];
    var r = D.rng(this.seed);
    this.moonX = T.bodyX; this.moonY = T.bodyY; this.moonR = T.bodyR;
    this.sky = cv(W, H); paintSky(this.sky.getContext('2d'), r, this);
    this.ridges = [
      { c: cv(W + 700, 260), p: 0.12, base: 330, amp: 120, color: T.ridges[0], f: 0.006, oct: 3 },
      { c: cv(W + 700, 220), p: 0.25, base: 372, amp: 90, color: T.ridges[1], f: 0.011, oct: 5 },
      { c: cv(W + 700, 200), p: 0.42, base: 405, amp: 60, color: T.ridges[2], f: 0.02, oct: 7, fog: T.fog }
    ];
    var self = this;
    this.ridges.forEach(function (rd) { paintRidge(rd, r); });
    this.fg = cv(WORLD_W, FG_H);
    this.grass = [];
    if (T.bridge) {
      paintBridge(this.fg.getContext('2d'), r);
      this.fg2 = cv(WORLD_W, FG_H); this.grass2 = [];
      paintGround(this.fg2.getContext('2d'), D.rng(this.seed + 5), this.grass2, Object.assign({}, T, { river: true }));
      this.planks = [];
    } else if (T.roof) paintRoof(this.fg.getContext('2d'), r);
    else paintGround(this.fg.getContext('2d'), r, this.grass, T);
    if (T.dayNight) { this.sky2 = cv(W, H); var s2 = { theme: THEMES.moon, moonX: 620, moonY: 160, moonR: 90 }; paintSky(this.sky2.getContext('2d'), D.rng(this.seed + 9), s2); this.nightK = 0; }
    this.flashT = 0; this.nextBolt = 3 + r() * 4; this.bolt = null;
    this.bamboo = [];
    if (T.bamboo) for (var bi = 0; bi < 16; bi++) this.bamboo.push({ x: 60 + bi * 72 + r() * 30, h: 220 + r() * 160, w: 5 + r() * 4, ph: r() * 6, cut: 0, cutY: 0, fall: null });
    this.birds = [];
    if (T.birds) for (var bd = 0; bd < 7; bd++) this.birds.push({ x: 20 + r() * 90, y: G - 150 - r() * 70, vx: 0, vy: 0, fly: false, ph: r() * 6 });
    this.prints = []; this.flat = [];
    this.lanternOut = 0;
    this.clouds = [];
    for (var i = 0; i < (T.weather === 'rain' ? 9 : 5); i++) this.clouds.push(makeCloud(r, r() * W * 1.4, (T.weather === 'rain' ? 40 : 140) + r() * 170, 180 + r() * 280, 6 + r() * (T.weather === 'rain' ? 22 : 10), 6 + r() * 10, T));
    this.petals = [];
    this.pr = D.rng(this.seed * 7 + 3);
    for (i = 0; i < (T.weather === 'rain' ? 140 : T.weather === 'snow' ? 110 : 60); i++) this.petals.push(this.newPetal(true));
    this.baseCount = this.petals.length;
    this.t = 0;
  }

  function paintSky(g, r, s) {
    g.scale(RS, RS);
    var T = s.theme;
    var sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, T.sky[0]); sky.addColorStop(0.45, T.sky[1]); sky.addColorStop(0.78, T.sky[2]); sky.addColorStop(1, T.sky[3]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (var i = 0; i < (T.stars ? 150 : 0); i++) {
      var y = r() * H * 0.55;
      g.fillStyle = 'rgba(239,228,204,' + (0.15 + r() * 0.5) * (1 - y / (H * 0.6)) + ')';
      var sz = r() < 0.1 ? 1.6 : 1;
      g.fillRect(r() * W, y, sz, sz);
    }
    var mx = s.moonX, my = s.moonY, mr = s.moonR;
    if (T.temple) {
      // templo en llamas al fondo
      g.fillStyle = '#160505';
      var tx = 520, ty = 330;
      for (var lv = 0; lv < 3; lv++) {
        var w0 = 260 - lv * 70, h0 = 46 - lv * 6, yy = ty - lv * 62;
        g.fillRect(tx - w0 * 0.35, yy - h0, w0 * 0.7, h0);
        g.beginPath(); g.moveTo(tx - w0 / 2 - 20, yy - h0); g.quadraticCurveTo(tx, yy - h0 - 30, tx + w0 / 2 + 20, yy - h0); g.lineTo(tx + w0 / 2 - 10, yy - h0 - 14); g.lineTo(tx - w0 / 2 + 10, yy - h0 - 14); g.closePath(); g.fill();
      }
    }
    if (T.body === 'none') return;
    var halo = g.createRadialGradient(mx, my, mr * 0.9, mx, my, mr * 2.4);
    halo.addColorStop(0, T.halo); halo.addColorStop(1, T.halo.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    var mg = g.createRadialGradient(mx - 50, my - 60, 20, mx, my, mr);
    mg.addColorStop(0, T.bodyC[0]); mg.addColorStop(1, T.bodyC[1]);
    g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    if (T.body === 'sun') {
      // franjas de bruma cruzando el sol
      for (var b = 0; b < 4; b++) { g.fillStyle = 'rgba(160,40,40,' + (0.12 + b * 0.05) + ')'; g.fillRect(mx - mr, my + 30 + b * 26, mr * 2, 6 + b * 2); }
      return;
    }
    g.save(); g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.clip();
    for (i = 0; i < 34; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * mr * 0.85;
      var ex = mx + Math.cos(a) * d, ey = my + Math.sin(a) * d, er = 10 + r() * 40;
      var gr = g.createRadialGradient(ex, ey, 0, ex, ey, er);
      gr.addColorStop(0, 'rgba(160,125,105,' + (0.06 + r() * 0.07) + ')'); gr.addColorStop(1, 'rgba(160,125,105,0)');
      g.save(); g.translate(ex, ey); g.scale(1, 0.55 + r() * 0.4); g.translate(-ex, -ey);
      g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, er, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.restore();
  }

  function paintRidge(rd, r) {
    var g = rd.c.getContext('2d'); g.scale(RS, RS);
    var w = W + 700, top = rd.base - rd.amp - 20;
    rd.top = top; rd.w = w; rd.h = H - top;
    g.fillStyle = rd.color; g.beginPath(); g.moveTo(0, rd.h);
    var ph = r() * 100;
    for (var x = 0; x <= w; x += 4) {
      var y = 0, a = 1, f = rd.f;
      for (var o = 0; o < rd.oct; o++) { y += Math.abs(Math.sin(x * f + ph * (o + 1))) * a; a *= 0.5; f *= 2.1; }
      g.lineTo(x, rd.base - y * rd.amp * 0.6 - top);
    }
    g.lineTo(w, rd.h); g.closePath(); g.fill();
    if (rd.fog) {
      var fog = g.createLinearGradient(0, rd.h - 120, 0, rd.h);
      fog.addColorStop(0, rd.fog.replace(/[\d.]+\)$/, '0)')); fog.addColorStop(1, rd.fog);
      g.fillStyle = fog; g.fillRect(0, rd.h - 120, w, 120);
    }
  }

  function paintBridge(g, r) {
    g.scale(RS, RS); g.translate(-WORLD_X0, -FG_Y0);
    // rocas de los dos lados
    g.fillStyle = D.INK;
    g.beginPath(); g.moveTo(-300, G + 300); g.lineTo(-300, G - 10); g.lineTo(40, G - 4); g.lineTo(70, G + 40); g.lineTo(20, G + 300); g.fill();
    g.beginPath(); g.moveTo(1400, G + 300); g.lineTo(1400, G - 14); g.lineTo(1170, G - 4); g.lineTo(1140, G + 50); g.lineTo(1180, G + 300); g.fill();
    // tablones con huecos
    for (var x = 40; x < 1170; x += 13) {
      if (r() < 0.06) continue;
      g.fillStyle = r() < 0.5 ? '#0b0a0f' : '#100e14';
      g.fillRect(x, G - 1 + (r() - 0.5) * 2, 11, 7);
    }
    // cuerdas: pasamanos y tirantes
    g.strokeStyle = 'rgba(8,7,12,0.95)'; g.lineWidth = 2.2;
    [-58, -30].forEach(function (yo) {
      g.beginPath(); g.moveTo(40, G + yo); g.quadraticCurveTo(605, G + yo + 30, 1170, G + yo); g.stroke();
    });
    g.lineWidth = 1.2;
    for (x = 70; x < 1160; x += 46) { var sag = Math.sin((x - 40) / 1130 * Math.PI) * 22; g.beginPath(); g.moveTo(x, G + 2); g.lineTo(x, G - 58 + sag * 0.6 + 8); g.stroke(); }
    g.fillStyle = D.INK; g.fillRect(34, G - 72, 9, 72); g.fillRect(1166, G - 72, 9, 72);
    // niebla del abismo bajo el puente
    var fog = g.createLinearGradient(0, G + 10, 0, G + 200); fog.addColorStop(0, 'rgba(140,160,190,0.18)'); fog.addColorStop(1, 'rgba(140,160,190,0)');
    g.fillStyle = fog; g.fillRect(40, G + 8, 1130, 200);
  }

  function paintRoof(g, r) {
    g.scale(RS, RS); g.translate(-WORLD_X0, -FG_Y0);
    // tejado de tejas: borde superior y filas de tejas
    g.fillStyle = '#07060b'; g.fillRect(WORLD_X0, G, WORLD_W, 400);
    g.strokeStyle = 'rgba(200,190,220,0.14)'; g.lineWidth = 1;
    for (var row = 0; row < 8; row++) { var yy = G + 8 + row * 14; g.beginPath(); for (var x = WORLD_X0; x < WORLD_X0 + WORLD_W; x += 22) { g.moveTo(x, yy); g.quadraticCurveTo(x + 11, yy + 6, x + 22, yy); } g.stroke(); }
    g.fillStyle = '#0d0b12'; g.fillRect(WORLD_X0, G - 4, WORLD_W, 8);
    g.strokeStyle = 'rgba(239,228,204,0.25)'; g.beginPath(); g.moveTo(WORLD_X0, G - 4); g.lineTo(WORLD_X0 + WORLD_W, G - 4); g.stroke();
    // remates en las puntas del caballete
    [20, 1190].forEach(function (x) { g.fillStyle = '#07060b'; g.beginPath(); g.moveTo(x - 30, G - 4); g.quadraticCurveTo(x, G - 10, x + (x < 600 ? -40 : 40), G - 40); g.lineTo(x + (x < 600 ? -30 : 30), G - 4); g.fill(); });
    // tejados lejanos con farolillos
    for (var k = 0; k < 9; k++) {
      var bx = WORLD_X0 + 80 + k * 190 + r() * 40, by = G + 40 + r() * 30, bw = 140 + r() * 60;
      g.fillStyle = '#0a0910'; g.beginPath(); g.moveTo(bx - bw / 2, by); g.quadraticCurveTo(bx, by - 26, bx + bw / 2, by); g.lineTo(bx + bw / 2 - 10, by + 300); g.lineTo(bx - bw / 2 + 10, by + 300); g.fill();
      if (r() < 0.6) { g.fillStyle = 'rgba(255,170,90,0.8)'; g.fillRect(bx - 4 + r() * 30, by + 14, 6, 8); }
    }
  }

  function paintGround(g, r, grass, T) {
    g.scale(RS, RS);
    g.translate(-WORLD_X0, -FG_Y0);
    var x0 = WORLD_X0, x1 = WORLD_X0 + WORLD_W;
    g.fillStyle = T.ground; g.beginPath(); g.moveTo(x0, FG_Y0 + FG_H);
    var pts = [];
    for (var x = x0; x <= x1; x += 18) {
      var y = G + (r() - 0.5) * 5;
      if (x < 0) y -= (0 - x) * 0.18;               // loma a la izquierda
      if (x > 1250) y += (x - 1250) * 1.4;          // precipicio a la derecha
      pts.push([x, y]); g.lineTo(x, y);
    }
    g.lineTo(x1, FG_Y0 + FG_H); g.closePath(); g.fill();
    if (T.river) {
      g.fillStyle = 'rgba(120,140,170,0.22)'; g.fillRect(x0, G + 36, WORLD_W, 14);
      g.strokeStyle = 'rgba(190,210,240,0.35)'; g.lineWidth = 1;
      for (var rv = 0; rv < 60; rv++) { var rx = x0 + r() * WORLD_W, ry = G + 38 + r() * 10; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 10 + r() * 20, ry); g.stroke(); }
    }
    if (T.snowGround) { var sg = g.createLinearGradient(0, G, 0, G + 160); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(150,160,185,0.35)'); g.fillStyle = sg; g.fillRect(x0, G, WORLD_W, 160); }
    g.strokeStyle = T.edge; g.lineWidth = 1.2; g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.stroke();
    for (var i = 0; i < 14; i++) {
      var sx = x0 + 150 + r() * (WORLD_W - 300);
      g.fillStyle = T.snowGround ? '#cfd2dc' : T.ground; g.beginPath(); g.ellipse(sx, G + 2, 6 + r() * 16, 4 + r() * 7, 0, Math.PI, 0); g.fill();
    }
    // árbol doblado por el viento (lado izquierdo del campo)
    g.strokeStyle = D.INK; g.lineCap = 'round'; g.fillStyle = D.INK;
    // pino a pincel: más chico y pegado al borde, ramas finas y agujas en vez de manchas
    branch(g, r, -70, G - 4, -Math.PI / 2 - 0.18, 92, 13, 0);
    // farolillo de piedra a la derecha (detalle del lugar)
    var lx = 1215;
    if (T.lantern) {
    g.fillRect(lx - 4, G - 46, 8, 46); g.fillRect(lx - 16, G - 64, 32, 18);
    g.beginPath(); g.moveTo(lx - 22, G - 64); g.lineTo(lx, G - 80); g.lineTo(lx + 22, G - 64); g.fill();
    g.fillStyle = 'rgba(255,190,120,0.75)'; g.fillRect(lx - 8, G - 60, 16, 10);
    }
    for (i = 0; i < 46; i++) {
      var gx = x0 + 60 + r() * (WORLD_W - 120), n = 3 + Math.floor(r() * 4);
      for (var k = 0; k < n; k++) grass.push({ x: gx + (r() - 0.5) * 14, h: 10 + r() * 26, ph: r() * 6, w: 1 + r() * 1.6, lean: (r() - 0.5) * 6 });
    }
  }

  function branch(g, r, x, y, ang, len, w, depth) {
    var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(ang + 0.3) * len * 0.5, y + Math.sin(ang + 0.3) * len * 0.5, x2, y2); g.stroke();
    if (depth > 3 || w < 2) {
      // agujas: toques cortos de pincel en abanico
      var lw0 = g.lineWidth; g.lineWidth = 1.3;
      for (var k = 0; k < 9; k++) { var aa = ang - 0.9 + k * 0.22 + (r() - 0.5) * 0.2, ll = 7 + r() * 9; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + Math.cos(aa) * ll, y2 + Math.sin(aa) * ll * 0.7); g.stroke(); }
      g.lineWidth = lw0; return;
    }
    var n = depth < 1 ? 3 : 2;
    for (var i = 0; i < n; i++) branch(g, r, x2, y2, ang + 0.55 + (r() - 0.2) * 0.6 - i * 0.25, len * (0.62 + r() * 0.15), w * 0.62, depth + 1);
  }

  function makeCloud(r, x, y, w, h, v, T) {
    var cc = T.cloud.join(','), cl = T.cloudLit.join(',');
    // el lienzo cubre hasta donde llegan las elipses (centro ±0,25w + radio 0,55w): sin corte recto en los bordes
    var cw = w * 1.9 + 40, ch = h * 6 + 40, c = cv(cw, ch), g = c.getContext('2d'); g.scale(RS, RS);
    for (var k = 0; k < 7; k++) {
      var ox = cw / 2 + (r() - 0.5) * w * 0.5, oy = ch / 2 + (r() - 0.5) * h * 1.6, rw = w * (0.25 + r() * 0.3), rh = h * (0.8 + r() * 0.8);
      g.save(); g.translate(ox, oy); g.scale(rw / rh, 1);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, rh);
      gr.addColorStop(0, 'rgba(' + cc + ',0.55)'); gr.addColorStop(0.7, 'rgba(' + cc + ',0.35)'); gr.addColorStop(1, 'rgba(' + cc + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rh, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.globalCompositeOperation = 'source-atop';
    var lit = g.createLinearGradient(0, ch / 2, 0, ch / 2 + h * 2);
    lit.addColorStop(0, 'rgba(' + cl + ',0)'); lit.addColorStop(1, 'rgba(' + cl + ',0.35)');
    g.fillStyle = lit; g.fillRect(0, 0, cw, ch);
    return { x: x, y: y, v: v, w: cw, h: ch, img: c };
  }

  // Una escena por tema (los fondos pesan; se reutilizan entre peleas)
  var cache = {}, MIST = null, FLAME = null, GLOW = null;
  var cacheOrder = [];
  function freeScene(sc) {
    if (!sc) return;
    for (var k in sc) { var v = sc[k]; if (v && typeof v === 'object' && typeof v.getContext === 'function' && 'width' in v) { try { v.width = v.height = 0; } catch (e) {} } }
    for (var id in cache) if (cache[id] === sc) delete cache[id];
  }
  // el ancho lógico cambia al girar el celular o cambiar el tamaño de la ventana
  Scene.setW = function (w) { if (w === W) return; W = w; cacheOrder.slice().forEach(function (id) { freeScene(cache[id]); }); cacheOrder.length = 0; };
  // cambiar la calidad solo afecta a los escenarios que se armen después (no se rompe la pelea en curso)
  Scene.setLow = function (lv) { var nr = lv === 0 ? 1 : lv === 1 ? Math.min(1.25, RS0) : RS0; if (nr === RS) return; RS = nr; cacheOrder.slice().forEach(function (id) { if (id !== 'moon') { delete cache[id]; cacheOrder.splice(cacheOrder.indexOf(id), 1); } }); };
  Scene.get = function (themeId, seed) {
    var sc = cache[themeId];
    if (!sc) {
      sc = cache[themeId] = new Scene(seed, themeId);
      // no guardar más de 3 escenarios en memoria (celulares)
      cacheOrder.push(themeId);
      // nunca se libera la luna del menú (se usa siempre); de los demás quedan los 2 más recientes
      var others = cacheOrder.filter(function (id) { return id !== 'moon' && id !== Scene.pinned; });
      while (others.length > 2) { var oid = others.shift(); cacheOrder.splice(cacheOrder.indexOf(oid), 1); freeScene(cache[oid]); }
    } else { cacheOrder.splice(cacheOrder.indexOf(themeId), 1); cacheOrder.push(themeId); }
    if (THEMES[themeId]) sc.theme = THEMES[themeId];   // la lluvia que empezó a mitad de un duelo no se queda pegada al escenario
    sc.t = 0; sc.flashT = 0; sc.bolt = null; sc.nextBolt = 3; sc.broken = false; sc.planks = [];
    sc.prints = []; sc.flat = []; sc.lanternOut = 0; sc.nightK = 0;
    sc.bamboo.forEach(function (b) { b.cut = 0; b.fall = null; });
    var rr = D.rng(seed || 3); sc.birds.forEach(function (b) { b.x = 20 + rr() * 90; b.y = G - 150 - rr() * 70; b.fly = false; });
    sc.petals = sc.petals.slice(0, sc.baseCount || sc.petals.length);
    return sc;
  };

  Scene.prototype.newPetal = function (anywhere) {
    var r = this.pr, wt = this.theme.weather;
    if (wt === 'rain') return { x: r() * (W + 200), y: anywhere ? r() * H : -20 - r() * 100, s: 10 + r() * 14, vy: 700 + r() * 300, r: 0, vr: 0, ph: r() * 6, front: r() < 0.3 };
    if (wt === 'snow') return { x: anywhere ? r() * W : r() * (W + 200), y: anywhere ? r() * H : -10, s: 1 + r() * 2.6, vy: 25 + r() * 40, r: 0, vr: 0, ph: r() * 6, front: r() < 0.3 };
    if (wt === 'embers') return { x: anywhere ? r() * W : W + 20 + r() * 80, y: anywhere ? r() * H : 200 + r() * 340, s: 1 + r() * 2, vy: -20 - r() * 40, r: 0, vr: 0, ph: r() * 6, front: r() < 0.25 };
    return { x: anywhere ? r() * W : W + 20 + r() * 80, y: anywhere ? r() * H : 40 + r() * 420, s: 2 + r() * 3, r: r() * 6, vr: (r() - 0.5) * 6,
      vy: 10 + r() * 25, ph: r() * 6, front: r() < 0.22 };
  };

  Scene.prototype.update = function (dt, wind) {
    var self = this;
    this.t += dt; this.wind = wind;
    this.clouds.forEach(function (c) { c.x -= c.v * dt; if (c.x + c.w / 2 < -20) c.x = W + c.w / 2 + 20; });
    this.bamboo.forEach(function (b) { if (b.fall) { var fl = b.fall; fl.vy += 600 * dt; fl.y = Math.min(fl.y + fl.vy * dt, G - b.cutY - 10); if (fl.y < G - b.cutY - 12) fl.a += fl.va * dt; } });
    this.birds.forEach(function (b) { if (b.fly) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 20 * dt; } });
    this.flat.forEach(function (f) { f.t -= dt; });
    while (this.flat.length && this.flat[0].t <= 0) this.flat.shift();
    if (this.planks && this.planks.length) this.planks = this.planks.filter(function (p) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.l -= dt; return p.l > 0; });
    var wt = this.theme.weather;
    this.petals.forEach(function (p, i) {
      if (wt === 'rain') { p.x += wind * 0.25 * dt; p.y += p.vy * dt; }
      else if (wt === 'snow') { p.x += (wind * 0.08 + Math.sin(self.t + p.ph) * 14) * dt; p.y += p.vy * dt; }
      else { p.x += (wind * 0.32 + Math.sin(self.t * 2 + p.ph) * 20) * dt; p.y += (p.vy + Math.sin(self.t * 3 + p.ph) * 18) * dt; p.r += p.vr * dt; }
      if (p.x < -30 || p.y > H + 20 || p.y < -140) self.petals[i] = self.newPetal(false);
    });
    // relámpagos
    if (this.theme.lightning) {
      this.nextBolt -= dt; this.flashT = Math.max(0, this.flashT - dt * 3);
      if (this.nextBolt <= 0) {
        this.nextBolt = 4 + Math.random() * 6; this.flashT = 1;
        var bx = 100 + Math.random() * 760, pts = [[bx, 0]], y = 0;
        while (y < 300) { y += 20 + Math.random() * 30; bx += (Math.random() - 0.5) * 60; pts.push([bx, y]); }
        this.bolt = { pts: pts, t: 0.25 };
        D.Audio.play('thunder');
      }
      if (this.bolt) { this.bolt.t -= dt; if (this.bolt.t <= 0) this.bolt = null; }
    }
  };

  // Fondo en pantalla (cielo + montañas con paralaje)
  // si liberaron sus lienzos (cambio de tamaño o caché llena) mientras alguien la seguía usando, se rearma sola
  // Android puede vaciar los lienzos al volver a la app: se liberan todos y cada escenario se rehace solo al dibujarse (heal)
  Scene.flushAll = function () { cacheOrder.slice().forEach(function (id) { freeScene(cache[id]); }); cacheOrder.length = 0; MIST = null; FLAME = null; GLOW = null; };
  Scene.prototype.heal = function () {
    if (!this.sky || this.sky.width > 0) return;
    var keep = { t: this.t, nightK: this.nightK, broken: this.broken, planks: this.planks, prints: this.prints, flat: this.flat, lanternOut: this.lanternOut, wind: this.wind };
    var f = new Scene(this.seed, this.themeId);
    for (var k in f) if (Object.prototype.hasOwnProperty.call(f, k)) this[k] = f[k];
    for (var k2 in keep) if (keep[k2] !== undefined) this[k2] = keep[k2];
  };
  Scene.prototype.drawBack = function (ctx, cam) {
    this.heal();
    ctx.drawImage(this.sky, 0, 0, W, H);
    if (this.sky2 && this.nightK > 0) { ctx.globalAlpha = Math.min(1, this.nightK); ctx.drawImage(this.sky2, 0, 0, W, H); ctx.globalAlpha = 1; }
    var self = this;
    if (this.theme.temple) {
      // llamas vivas sobre el templo
      var tt = this.t;
      if (!GLOW) { GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 128; var gc = GLOW.getContext('2d'); var gg = gc.createRadialGradient(64, 64, 5, 64, 64, 64); gg.addColorStop(0, 'rgba(255,150,60,0.4)'); gg.addColorStop(1, 'rgba(255,120,40,0)'); gc.fillStyle = gg; gc.fillRect(0, 0, 128, 128);
        FLAME = document.createElement('canvas'); FLAME.width = 16; FLAME.height = 64; var fc = FLAME.getContext('2d'); var fgr = fc.createLinearGradient(0, 64, 0, 0); fgr.addColorStop(0, 'rgba(255,190,90,0.9)'); fgr.addColorStop(1, 'rgba(255,80,20,0)'); fc.fillStyle = fgr; fc.beginPath(); fc.moveTo(1, 64); fc.quadraticCurveTo(3, 25, 8, 0); fc.quadraticCurveTo(13, 25, 15, 64); fc.fill(); }
      ctx.globalAlpha = 0.85 + Math.sin(tt * 6) * 0.12; ctx.drawImage(GLOW, 260, -10, 520, 520); ctx.globalAlpha = 1;
      for (var fi = 0; fi < 22; fi++) {
        var fx = 520 + (fi - 11) * 13 + Math.sin(fi * 7.1) * 6, lvl = Math.abs(fi - 11) < 4 ? 2 : Math.abs(fi - 11) < 8 ? 1 : 0;
        var fy = 330 - lvl * 62 - 46 + lvl * 6, fh = 26 + Math.sin(tt * 9 + fi * 1.7) * 10 + (fi % 3) * 6;
        ctx.save(); ctx.translate(fx, fy); ctx.transform(1, 0, Math.sin(tt * 6 + fi) * 0.15, 1, 0, 0); ctx.drawImage(FLAME, -7, -fh, 14, fh); ctx.restore();
      }
    }
    if (this.bolt) {
      ctx.save(); ctx.strokeStyle = 'rgba(230,240,255,' + Math.min(1, this.bolt.t * 6) + ')'; ctx.lineWidth = 2.2; ctx.beginPath();
      this.bolt.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.restore();
    }
    // las nubes se vuelven casi transparentes al cruzar la luna (no parecen rayas ni «ojos» encima)
    var smx = this.moonX, smy = this.moonY, smr = this.moonR || 90, a0 = ctx.globalAlpha;
    this.clouds.forEach(function (c) { var ov = Math.max(0, Math.min(1, 1 - (Math.abs(c.x - smx) - c.w * 0.35) / smr)), vv = Math.max(0, Math.min(1, 1 - Math.abs(c.y - smy) / (smr * 1.15))); ctx.globalAlpha = a0 * (1 - 0.72 * ov * vv); ctx.drawImage(c.img, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h); });
    ctx.globalAlpha = a0;
    this.ridges.forEach(function (rd) {
      var off = -(cam.x - 600) * rd.p - 350;
      var z = 1 + (cam.zoom - 1) * rd.p;
      ctx.save();
      ctx.translate(W / 2, cam.fy); ctx.scale(z, z); ctx.translate(-W / 2, -cam.fy);
      ctx.drawImage(rd.c, off, rd.top, rd.w, rd.h);
      ctx.restore();
    });
    this.drawWeather(ctx, false);
  };

  // lluvia y nieve en lotes (un solo trazo por capa: mucho más liviano)
  Scene.prototype.drawWeather = function (ctx, front) {
    var self = this, wt = this.theme.weather;
    if (wt === 'rain') {
      var dx = -(this.wind || -400) * 0.012;
      ctx.strokeStyle = front ? 'rgba(170,190,220,0.5)' : 'rgba(170,190,220,0.25)'; ctx.lineWidth = front ? 1.4 : 1;
      ctx.beginPath();
      var lf = D.Settings && D.Settings.lowFx;
      this.petals.forEach(function (p, pi) { if (!!p.front === front && !(lf && pi % 2)) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx, p.y - p.s); } });
      ctx.stroke(); return;
    }
    if (wt === 'snow') {
      ctx.fillStyle = front ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      this.petals.forEach(function (p) { if (!!p.front === front) { var r = p.s * (front ? 1.6 : 1); ctx.moveTo(p.x + r, p.y); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); } });
      ctx.fill(); return;
    }
    var low0 = D.Settings && D.Settings.gfx === 0;
    this.petals.forEach(function (p, pi) { if (!!p.front === front && !(low0 && pi % 2)) self.petal(ctx, p, front ? 1 : 0.55); });
  };

  // Suelo en coordenadas del mundo (ya con la cámara aplicada)
  // pájaros que salen volando con el primer choque
  Scene.prototype.scareBirds = function () {
    this.birds.forEach(function (b) { if (!b.fly) { b.fly = true; b.vx = 120 + Math.random() * 140; b.vy = -60 - Math.random() * 80; } });
  };
  Scene.prototype.cutBamboo = function (x) {
    var hit = false;
    this.bamboo.forEach(function (b) { if (!b.cut && Math.abs(b.x - x) < 90) { b.cut = 1; b.cutY = G - 60 - Math.random() * 60; b.fall = { a: 0, va: (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random()), y: 0, vy: 0 }; hit = true; } });
    return hit;
  };
  Scene.prototype.footprint = function (x) { this.prints.push({ x: x, a: 0.5 }); if (this.prints.length > 120) this.prints.shift(); };
  Scene.prototype.flatten = function (x) { this.flat.push({ x: x, t: 3 }); if (this.flat.length > 10) this.flat.shift(); };

  Scene.prototype.breakBridge = function () {
    this.broken = true; this.planks = [];
    for (var i = 0; i < 40; i++) this.planks.push({ x: 300 + Math.random() * 600, y: G, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 200, a: Math.random() * 6, va: (Math.random() - 0.5) * 8, l: 2 });
  };
  Scene.prototype.drawGround = function (ctx) { this.heal();
    var useFg = this.broken && this.fg2 ? this.fg2 : this.fg, grass = this.broken && this.grass2 ? this.grass2 : this.grass;
    var self = this, tt = this.t;
    // bambú (detrás del suelo, delante de las montañas)
    this.bamboo.forEach(function (b) {
      var sway = Math.sin(tt * 1.3 + b.ph) * 4;
      ctx.strokeStyle = '#1d211f'; ctx.lineWidth = b.w; ctx.lineCap = 'butt';
      var top = b.cut ? b.cutY : G - b.h;
      ctx.beginPath(); ctx.moveTo(b.x, G); ctx.quadraticCurveTo(b.x + sway * 0.3, (G + top) / 2, b.x + sway * (b.cut ? 0.3 : 1), top); ctx.stroke();
      ctx.fillStyle = '#121513'; ctx.beginPath(); for (var yy = G - 40; yy > top; yy -= 38) ctx.rect(b.x - b.w / 2 - 1, yy, b.w + 2, 2); ctx.fill();
      if (!b.cut) { ctx.fillStyle = '#1a1e1c'; for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(b.x + sway + (k % 2 ? 10 : -10), top + 10 + k * 14, 14, 3, (k % 2 ? 0.5 : -0.5), 0, Math.PI * 2); ctx.fill(); } }
      if (b.fall) {
        var fl = b.fall;
        ctx.save(); ctx.translate(b.x, b.cutY + fl.y); ctx.rotate(fl.a); ctx.strokeStyle = '#1d211f'; ctx.lineWidth = b.w;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -(b.h - (G - b.cutY))); ctx.stroke(); ctx.restore();
      }
    });
    ctx.drawImage(useFg, WORLD_X0, FG_Y0, WORLD_W, FG_H);
    // huellas en la nieve
    if (this.prints.length) { var pa0 = ctx.globalAlpha; ctx.fillStyle = 'rgb(120,125,145)'; var byA = {}; this.prints.forEach(function (p) { var q = Math.round(p.a * 10) / 10; if (q > 0) (byA[q] = byA[q] || []).push(p.x); }); Object.keys(byA).forEach(function (q) { ctx.globalAlpha = pa0 * q; ctx.beginPath(); byA[q].forEach(function (x) { ctx.moveTo(x + 5, G + 2); ctx.ellipse(x, G + 2, 5, 1.6, 0, 0, Math.PI * 2); }); ctx.fill(); }); ctx.globalAlpha = pa0; }
    // luz del farolillo de piedra (se apaga con las ráfagas)
    if (this.theme.lantern && !this.theme.bridge && !this.theme.dark) {
      var on = this.lanternOut <= 0, fl2 = on ? 0.75 + Math.sin(tt * 9) * 0.08 : 0;
      if (on) { var lg = this.lanternG || (this.lanternG = (function () { var q = ctx.createRadialGradient(1215, G - 55, 2, 1215, G - 55, 70); q.addColorStop(0, 'rgba(255,190,120,0.35)'); q.addColorStop(1, 'rgba(255,190,120,0)'); return q; })()); var la0 = ctx.globalAlpha; ctx.globalAlpha = la0 * fl2; ctx.fillStyle = lg; ctx.fillRect(1145, G - 125, 140, 140); ctx.globalAlpha = la0; }
      ctx.fillStyle = on ? 'rgba(255,200,130,' + fl2 + ')' : 'rgba(20,18,24,1)'; ctx.fillRect(1207, G - 60, 16, 10);
    }
    // pájaros
    this.birds.forEach(function (b) {
      // posados no se dibujan (flotaban en el aire, sin rama); volando: dos alas curvas con grosor
      if (b.y < G - 600 || !b.fly) return;
      var fl3 = Math.sin(tt * 18 + b.ph) * 5;
      ctx.strokeStyle = D.INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(b.x - 9, b.y - fl3); ctx.quadraticCurveTo(b.x - 4, b.y - 3 - fl3 * 0.4, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 4, b.y - 3 - fl3 * 0.4, b.x + 9, b.y - fl3);
      ctx.stroke(); ctx.lineCap = 'butt';
    });
    if (this.planks && this.planks.length) {
      ctx.fillStyle = D.INK;
      this.planks.forEach(function (p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-6, -3, 12, 6); ctx.restore(); });
    }
    ctx.strokeStyle = D.INK; ctx.lineCap = 'round';
    var t = this.t, wind = this.wind || -400;
    var k = Math.abs(wind) / 500;
    if (this.theme.bridge && !this.broken) return;
    var flat = this.flat;
    var lowG = D.Settings && D.Settings.gfx === 0;
    // las hojas se agrupan por grosor: un solo trazo por grupo (cientos de trazos menos por cuadro)
    if (!grass.buckets) { grass.buckets = {}; grass.forEach(function (g, gi) { g.gi = gi; var bw = (Math.round(g.w * 2) / 2).toFixed(1); (grass.buckets[bw] = grass.buckets[bw] || []).push(g); }); }
    Object.keys(grass.buckets).forEach(function (bw) {
      ctx.lineWidth = +bw; ctx.beginPath();
      grass.buckets[bw].forEach(function (g) {
        if (lowG && g.gi % 2) return;
        var bend = (Math.sin(t * 2.2 + g.ph + g.x * 0.01) * 3 - 5) * k;
        for (var fi = 0; fi < flat.length; fi++) if (Math.abs(flat[fi].x - g.x) < 40) { bend = (g.x < flat[fi].x ? -1 : 1) * g.h * 0.8 * Math.min(1, flat[fi].t); }
        ctx.moveTo(g.x, G + 2); ctx.quadraticCurveTo(g.x + bend * 0.3 + g.lean * 0.5, G - g.h * 0.5, g.x + bend + g.lean, G - g.h);
      });
      ctx.stroke();
    });
  };

  Scene.prototype.drawFront = function (ctx) { this.heal();
    var self = this;
    this.drawWeather(ctx, true);
    if (this.theme.mist && !(D.Settings && D.Settings.lowFx)) {
      if (!MIST) { MIST = document.createElement('canvas'); MIST.width = MIST.height = 128; var mc = MIST.getContext('2d'); var mg = mc.createRadialGradient(64, 64, 2, 64, 64, 64); mg.addColorStop(0, 'rgba(210,218,212,0.22)'); mg.addColorStop(1, 'rgba(210,218,212,0)'); mc.fillStyle = mg; mc.fillRect(0, 0, 128, 128); }
      for (var m = 0; m < 3; m++) { var mx = ((this.t * (8 + m * 6) + m * 300) % (W + 600)) - 300; ctx.drawImage(MIST, mx - 320, 380 + m * 40 - 320, 640, 640); }
    }
    if (this.flashT > 0) { ctx.fillStyle = 'rgba(220,230,255,' + this.flashT * 0.35 * (D.Settings && D.Settings.noFlash ? 0.15 : 1) + ')'; ctx.fillRect(0, 0, W, H); }
  };

  Scene.prototype.petal = function (ctx, p, a) {
    var wt = this.theme.weather;
    if (wt === 'rain') { ctx.strokeStyle = 'rgba(170,190,220,' + (p.front ? 0.5 : 0.25) + ')'; ctx.lineWidth = p.front ? 1.4 : 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (this.wind || -400) * 0.012, p.y - p.s); ctx.stroke(); return; }
    if (wt === 'snow') { ctx.fillStyle = 'rgba(255,255,255,' + (p.front ? 0.95 : 0.7) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (p.front ? 1.6 : 1), 0, Math.PI * 2); ctx.fill(); return; }
    if (wt === 'embers') { var fl = 0.5 + Math.sin(this.t * 8 + p.ph) * 0.5; ctx.fillStyle = 'rgba(255,' + (140 + fl * 80 | 0) + ',60,' + (0.5 + fl * 0.5) * a + ')'; ctx.fillRect(p.x, p.y, p.s * (p.front ? 1.8 : 1.1), p.s * (p.front ? 1.8 : 1.1)); return; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.sin(this.t * 3 + p.ph)) * 0.7 + 0.3);
    ctx.fillStyle = p.front ? 'rgba(230,120,130,' + a + ')' : 'rgba(220,150,160,' + a * 0.7 + ')';
    var s = p.s * (p.front ? 1.6 : 1);
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  Scene.prototype.burstPetals = function (n, x, y) {
    for (var i = 0; i < n; i++) {
      var p = this.newPetal(true); p.x = x + (Math.random() - 0.5) * 80; p.y = y + (Math.random() - 0.5) * 60; p.front = Math.random() < 0.6;
      this.petals.push(p);
    }
    if (this.petals.length > 150) this.petals.splice(this.baseCount || 0, this.petals.length - 150);
  };

  return Scene;
})();
