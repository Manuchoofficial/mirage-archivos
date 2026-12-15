// IA de los rivales: lee los ataques, bloquea, hace parry, rueda, combina, finta y usa ataques imbloqueables.
D.AI = function (me, opp, cfg) {
  this.me = me; this.opp = opp;
  this.cfg = Object.assign({
    react: [0.13, 0.22],    // tiempo de reacción
    parry: 0.14, block: 0.46, roll: 0.10,
    aggro: 1.0,             // más alto = ataca más seguido
    want: 110,              // distancia preferida
    patterns: { combo: 3, heavy: 2, feint: 1.2, sweep: 1.1, thrust: 0.8, bait: 1 }
  }, cfg || {});
  this.t = 0; this.cd = 1.0; this.plan = null;
  this.seenAttack = null; this.holdBlockUntil = 0; this.pressBlockAt = -1; this.rollAt = -1; this.rollDir = 0;
  this.spam = 0; this.lastOppMove = null; this.strafe = 0; this.strafeT = 0;
};

D.AI.prototype.rand = function (a, b) { return a + Math.random() * (b - a); };

D.AI.prototype.update = function (dt) {
  var me = this.me, opp = this.opp, c = { dir: 0, jump: false, block: false, blockP: false, light: false, heavy: false, roll: false, special: false };
  this.t += dt; this.cd -= dt; if (this.punishedT) { this.punishedT -= dt; if (this.punishedT <= 0) this.punishedT = 0; }
  if (me.state === 'dead' || me.state === 'victory' || me.state === 'intro' || opp.state === 'dead') return c;
  var dx = opp.x - me.x, dist = Math.abs(dx), toward = dx > 0 ? 1 : -1;
  var cfg = this.cfg;
  // el «machaque» se olvida si el rival deja de atacar
  if (this.spam && this.attackLog && this.attackLog.length && this.t - this.attackLog[this.attackLog.length - 1] > 1.5) this.spam = 0;

  // ---- 0) después de recibir un golpe: cubrirse, escapar o responder ----
  var wasStunned = this.prevState === 'hit' || this.prevState === 'blockstun' || this.prevState === 'stagger';
  if (wasStunned && me.can() && dist < 190) {
    var rr = Math.random();
    if (this.prevState === 'blockstun') {
      // tras parar un golpe: casi siempre devuelve
      if (rr < 0.72) { c.light = true; this.plan = { kind: 'combo' }; this.cd = this.rand(0.5, 0.9); this.prevState = me.state; return c; }
    } else {
      // si el rival viene machacando: al levantarse se cubre (62 %) o sale rodando (18 %), no contraataca a ciegas
      if (this.spam >= 1 && rr < 0.8) { if (rr < 0.62) { this.holdBlockUntil = this.t + this.rand(0.35, 0.6); this.blockFrom = this.t; } else { this.rollAt = this.t + 0.02; this.rollDir = -toward; } }
      else if (rr < 0.35) { this.holdBlockUntil = this.t + this.rand(0.3, 0.55); this.blockFrom = this.t; }
      else if (rr < 0.43) { this.rollAt = this.t + 0.02; this.rollDir = -toward; }
      else { c.light = true; this.plan = { kind: 'combo' }; this.cd = this.rand(0.5, 0.9); this.prevState = me.state; return c; }
    }
  }
  this.prevState = me.state;

  // ---- 1) leer el ataque del rival ----
  if (opp.state === 'attack') {
    var key = opp.moveId + '@' + (opp.moveSeq | 0);
    // (aunque esté aturdida, la IA anota los golpes del rival: así reconoce el machaque)
    if (this.seenAttack !== key && !(me.can() || me.state === 'block') && this.lastLogged !== key) { this.lastLogged = key; this.attackLog = (this.attackLog || []).filter(function (t0) { return this.t - t0 < 3; }, this); if (opp.moveId !== 'light2' && opp.moveId !== 'light3') this.attackLog.push(this.t); this.spam = Math.min(3, Math.max(0, this.attackLog.length - 3)); }
    if (this.seenAttack !== key && (me.can() || me.state === 'block')) {
      this.seenAttack = key; if (this.lastLogged === key && this.attackLog && this.attackLog.length) { this.attackLog.pop(); }
      // castiga el abuso: si el rival ataca sin parar, aprende a pararlo
      this.attackLog = (this.attackLog || []).filter(function (t0) { return this.t - t0 < 3; }, this);
      if (opp.moveId !== 'light2' && opp.moveId !== 'light3') this.attackLog.push(this.t);
      this.spam = Math.min(3, Math.max(0, this.attackLog.length - 4) + (opp.moveId === this.lastOppMove && opp.moveId !== 'light1' ? 1 : 0));
      this.lastOppMove = opp.moveId;
      this.oppUse = this.oppUse || { light: 0, heavy: 0, special: 0 };
      if (opp.move.heavy) this.oppUse.heavy++; else if (opp.move.special || opp.move.dash) this.oppUse.special++; else this.oppUse.light++;
      var m = opp.move, reach = (m.range || 60) + (m.dash || 0) + (m.lunge ? 40 : 0) + 60;
      if (dist < reach && me.can()) {
        var react = this.rand(cfg.react[0], cfg.react[1]);
        var hitIn = m.s - opp.st;                     // cuánto falta para que llegue
        var pParry = cfg.parry + this.spam * 0.07, pBlock = cfg.block + this.spam * 0.04, pRoll = cfg.roll;
        var chained = opp.moveId === 'light2' || opp.moveId === 'light3' || (opp.moveId === 'heavy' && this.spam > 0);
        if (chained) { pParry += 0.1; pBlock += 0.12; react = Math.max(0.1, react * 0.6); }
        if (m.heavy) { pParry += 0.06; pBlock += 0.08; }
        // topes al final: la IA nunca lo para todo (como mucho ~80 % entre parry y bloqueo)
        // aprende un poco el golpe repetido: tras 3 iguales, sube el bloqueo de ese golpe (con tope)
        this.seenMv = this.seenMv || {}; this.seenMv[opp.moveId] = (this.seenMv[opp.moveId] || 0) + 1; for (var smk in this.seenMv) if (smk !== opp.moveId) this.seenMv[smk] = Math.max(0, this.seenMv[smk] - 0.5);
        if (this.seenMv[opp.moveId] > 3) pBlock += Math.min(0.15, 0.04 * (this.seenMv[opp.moveId] - 3));
        pParry = Math.min(0.45, pParry); pBlock = Math.max(0, Math.min(0.8 - pParry, pBlock));
        // los jefes leen lo que se ve venir (golpes pesados o desde lejos): paran al menos el 25 %
        if (cfg.boss && (m.heavy || dist > 140) && pParry + pBlock < 0.25) pBlock = 0.25 - pParry;
        var r = Math.random();
        if (m.unblockable) {
          if (r < 0.65) { this.rollAt = this.t + Math.min(react, Math.max(0.02, hitIn - 0.12)); this.rollDir = -toward; }
        } else if (r < pParry && hitIn - 0.06 > react) {
          this.pressBlockAt = this.t + Math.max(0, hitIn - this.rand(0.04, 0.16)); this.holdBlockUntil = this.t + hitIn + m.a + 0.06; this.blockFrom = undefined;
        } else if (r < pParry + pBlock && hitIn > react * 0.7) {
          this.holdBlockUntil = this.t + hitIn + m.a + 0.12; this.blockFrom = this.t + Math.min(react, hitIn - 0.03);
        } else if (r < pParry + pBlock + pRoll) {
          this.rollAt = this.t + react; this.rollDir = -toward;
        }
      }
    }
  }

  // ---- 2) ejecutar la defensa planeada ----
  if (this.rollAt > 0 && this.t >= this.rollAt) { c.roll = true; c.dir = this.rollDir; this.rollAt = -1; this.cd = Math.max(this.cd, 0.3); return c; }
  if (this.pressBlockAt > 0 && this.t >= this.pressBlockAt) { c.blockP = true; c.block = true; this.pressBlockAt = -1; return c; }
  if (this.holdBlockUntil > this.t && (this.blockFrom === undefined || this.t >= this.blockFrom)) {
    c.block = true;
    // tras bloquear, a veces contraataca al instante
    return c;
  }
  // una defensa ya decidida espera su momento: no atacar mientras tanto
  if ((this.rollAt > 0 && this.t < this.rollAt) || (this.pressBlockAt > 0 && this.t < this.pressBlockAt) || (this.holdBlockUntil > this.t && this.blockFrom !== undefined && this.t < this.blockFrom)) return c;
  if (this.holdBlockUntil > 0 && this.t >= this.holdBlockUntil) {
    this.holdBlockUntil = 0; this.blockFrom = undefined;
    if (dist < 170 && Math.random() < 0.7) { c.light = true; this.plan = { kind: 'combo', step: 1 }; this.cd = 0.8; return c; }
  }

  // ---- 3) continuar el plan en curso (combos y fintas) ----
  if (me.state === 'attack' && this.plan) {
    if (this.plan.kind === 'combo' && me.move.next && me.C.moves[me.move.next] && me.st > me.move.s + me.move.a * 0.5) {
      if (this.plan.cont === undefined || this.plan.at !== me.moveId) { this.plan.at = me.moveId; this.plan.cont = Math.random() < 0.7; }
      if (this.plan.cont) c.light = true;
    }
    if (this.plan.kind === 'feint' && me.moveId === 'heavy' && me.st > me.move.s * 0.55) { me.feintInto('light1'); this.plan = { kind: 'combo' }; }
    return c;
  }

  // ---- respuesta tras sacudirse los golpes ----
  if (this.forceHeavy && me.can()) { this.forceHeavy = false; if (dist < 150) { c.heavy = true; this.plan = null; return c; } }

  // ---- 4) rival con la guardia rota: ir por el remate ----
  if (opp.state === 'broken' && me.can()) {
    if (dist > 105 + (cfg.want - 110) * 0.5) c.dir = toward; else c.heavy = true;
    return c;
  }

  // ---- adaptarse a la postura baja del rival ----
  if (opp.state === 'attack' && opp.move && opp.move.low && opp.moveSeq !== this.lowSeen) { this.lowSeen = opp.moveSeq; this.lowLog = (this.lowLog || []).filter(function (t0) { return this.t - t0 < 4; }, this); this.lowLog.push(this.t); }
  if (this.lowLog && this.lowLog.length >= 2 && me.stance !== 2 && me.can()) { me.stance = 2; this.lowUntil = this.t + 5; }
  if (me.stance === 2 && this.lowUntil && this.t > this.lowUntil && me.can()) { me.stance = 0; this.lowLog = []; }
  // ---- salirse de la marca del rayo ----
  var Mx = me.Mref;
  if (Mx && Mx.strike && !Mx.strike.hit && Mx.strike.t > 0.45 && Math.abs(me.x - Mx.strike.x) < 64 && me.can()) { c.dir = me.x < Mx.strike.x ? -1 : 1; return c; }

  // ---- meditar: si lo dejan solo, se cura ----
  if (me.state === 'meditate') { if (dist < 210 || opp.state === 'attack') c.block = true; return c; }
  if (cfg.meditate && (me.state === 'idle' || me.state === 'walk') && dist > 280 && me.hp < me.C.hp * 0.75 && me.time - (me.lastHurtT || -9) > 2.5 && Math.random() < dt * 0.9) {
    me.setState('meditate'); if (me.Mref) me.Mref.popup(me, D.T('MEDITA…', 'MEDITATES…'), 'rgba(239,228,204,0.8)', 1.2);
    return c;
  }
  // ---- empujón contra quien se queda bloqueando ----
  if (me.can() && (opp.state === 'block' || (cfg.pressure && opp.state === 'blockstun')) && (cfg.pressure || opp.st > 0.6) && dist < 115 && me.C.moves.shove && Math.random() < dt * (cfg.pressure ? 3 : 0.8)) { me.startMove('shove'); this.cd = this.rand(0.6, 1.0); return c; }
  // ---- en el aire: doble salto y picada ----
  if (me.state === 'jump') {
    if (me.C.airJumps && !me.djUsed && me.vy > -250 && Math.random() < dt * 6) c.jump = true;
    if (dist < 125 && !me.airUsed) { if (me.C.moves.plunge && Math.random() < 0.5) c.heavy = true; else c.light = true; }
    c.dir = toward; return c;
  }
  if (!me.can()) return c;
  // ---- algunos rivales saltan para entrar desde arriba ----
  if ((cfg.jumpy || me.C.airJumps) && me.onGround && (cfg.jumpy || this.cd <= 0) && dist > (cfg.jumpy ? 70 : 125) && dist < 260 && Math.random() < dt * (cfg.jumpy ? 4 : 0.5)) { c.jump = true; c.dir = toward; this.cd = this.rand(0.5, 0.9); return c; }
  // ---- si el rival machaca golpes rápidos, se cubre antes de que lleguen ----
  if (this.spam >= 2 && dist < 135 && !(opp.state === 'attack' && opp.move && opp.move.unblockable) && Math.random() < dt * (2.5 + cfg.block * 6)) { this.holdBlockUntil = this.t + this.rand(0.25, 0.45); this.blockFrom = this.t; c.block = true; return c; }
  // ---- los que pelean a distancia usan su alcance ----
  if (cfg.want >= 150 && this.cd <= 0) {
    var thR = me.C.moves.thrust, hvR = me.C.moves.heavy;
    if (thR && thR.ranged && dist > 95 && dist < thR.ranged - 10 && Math.random() < dt * 2.5) { me.startMove('thrust'); this.cd = this.rand(0.6, 1.1) / cfg.aggro; return c; }
    if (hvR && hvR.ranged && dist > 140 && dist < hvR.ranged - 10 && Math.random() < dt * 2) { c.heavy = true; this.cd = this.rand(0.6, 1.1) / cfg.aggro; return c; }
  }

  // ---- con poca vida, algunos huyen (hay que alcanzarlos) ----
  if (cfg.flee && !this.fleeDone && me.hp < me.C.hp * 0.15) {
    this.fleeT = (this.fleeT || 0) + dt;
    var cornered = me.x < D.ARENA_L + 40 || me.x > D.ARENA_R - 40;
    if (this.fleeT < 4.5 && !cornered) {
      if (!this.fleeSaid) { this.fleeSaid = true; if (me.Mref) me.Mref.popup(me, D.T('¡HUYE!', 'FLEES!'), 'rgba(239,228,204,0.85)', 1.0); }
      c.dir = -toward; if (dist < 140 && Math.random() < dt * 4) { c.roll = true; }
      return c;
    }
    this.fleeDone = true;
  }

  // ---- desarmado: alejarse hasta recuperar el arma ----
  if (me.disarmT > 0) { c.dir = dist < 220 ? -toward : 0; if (dist < 120 && Math.random() < dt * 3) { c.roll = true; c.dir = -toward; } return c; }


  // ---- castigar: el rival quedó vendido tras su golpe, o entra a su alcance ----
  var oppRecover = opp.state === 'attack' && opp.st > opp.move.s + opp.move.a && opp.move.r - (opp.st - opp.move.s - opp.move.a) > 0.12;
  if ((opp.state === 'stagger' || opp.state === 'blockstun') && dist < 210 && !this.punishedT) {
    this.punishedT = 0.5;
    if (Math.random() < 0.8) { if (opp.state === 'stagger') c.heavy = true; else { c.light = true; this.plan = { kind: 'combo' }; } this.cd = this.rand(0.4, 0.9); return c; }
  }
  if (oppRecover && dist < 200 && Math.random() < 0.7) { c.light = true; this.plan = { kind: 'combo' }; this.cd = this.rand(0.5, 1.0); return c; }
  var approaching = (opp.vx * toward) < -40;
  if (approaching && dist > cfg.want + 30 && dist < cfg.want + 105 && this.cd < 0.4 && Math.random() < dt * 6) { c.light = true; this.plan = Math.random() < 0.5 ? { kind: 'combo' } : null; this.cd = this.rand(0.6, 1.1); return c; }

  // ---- especial cuando tiene el espíritu lleno ----
  if (me.spirit >= 100 && dist < 170 && dist > 60 && Math.random() < dt * 1.5) { c.special = true; this.cd = this.rand(0.8, 1.3); return c; }

  // ---- 5) ofensiva ----
  if (this.cd <= 0) {
    if (dist > cfg.want + 25) { c.dir = toward; return c; }
    var P = cfg.patterns, opts = [];
    // si el rival bloquea mucho, busca romperlo: más pesados e imbloqueables
    if (opp.stance === 2) P = Object.assign({}, P, { heavy: (P.heavy || 1) * 2.2 });
    var blocker = Math.min(1, (opp.stats.blocks + opp.stats.parries * 2) / Math.max(4, this.t * 0.4));
    for (var k in P) opts.push([k, P[k] * ((k === 'sweep' || k === 'thrust' || k === 'heavy' || k === 'feint') ? 1 + blocker * 1.6 : 1)]);
    // la Sombra copia tu estilo: usa más lo que tú más usas
    if (cfg.mirror && this.oppUse) { var tot0 = this.oppUse.light + this.oppUse.heavy + this.oppUse.special + 1;
      opts.forEach(function (o) { if (o[0] === 'combo') o[1] *= 1 + 2 * this.oppUse.light / tot0; if (o[0] === 'heavy' || o[0] === 'feint') o[1] *= 1 + 3 * this.oppUse.heavy / tot0; if (o[0] === 'thrust') o[1] *= 1 + 4 * this.oppUse.special / tot0; }, this); }
    if (opp.state === 'jump') opts = [['combo', 2], ['heavy', 1]];
    var tot = opts.reduce(function (a, o) { return a + o[1]; }, 0), pick = Math.random() * tot, choice = 'combo';
    for (var i = 0; i < opts.length; i++) { pick -= opts[i][1]; if (pick <= 0) { choice = opts[i][0]; break; } }
    if (cfg.berserk && !this.rageSaid && me.hp < me.C.hp * 0.35) { this.rageSaid = true; me.rage = true; if (me.Mref) me.Mref.popup(me, D.T('¡FURIA!', 'RAGE!'), 'rgba(196,36,47,0.95)', 1.2); }
    this.cd = this.rand(0.55, 1.25) / (cfg.aggro * (cfg.berserk ? 1 + (1 - me.hp / me.C.hp) * 1.3 : 1));
    switch (choice) {
      case 'combo': c.light = true; this.plan = { kind: 'combo' }; break;
      case 'heavy': c.heavy = true; this.plan = null; break;
      case 'feint': c.heavy = true; this.plan = { kind: 'feint' }; break;
      case 'sweep': if (me.C.moves.sweep) { me.startMove('sweep'); this.plan = null; } else c.light = true; break;
      case 'thrust': if (me.C.moves.thrust && dist > 90) { me.startMove('thrust'); this.plan = null; } else c.heavy = true; break;
      case 'bait': this.cd = this.rand(0.5, 1.0); this.strafeT = 0.6; this.strafe = -toward; break;
    }
    return c;
  }

  // ---- 6) neutral: subir la guardia a ratos cuando el rival está cerca ----
  this.guardCd = (this.guardCd || 0) - dt;
  if (dist < 165 && this.guardCd <= 0 && Math.random() < dt * (0.35 + this.spam * 0.3) * (cfg.guardUp || 1)) {
    this.guardCd = 1.6;
    this.holdBlockUntil = this.t + this.rand(0.3, 0.6); this.blockFrom = this.t;
    c.block = true; return c;
  }
  // ---- 7) medir la distancia, amagar pasos ----
  this.strafeT -= dt;
  if (this.strafeT <= 0) {
    this.strafeT = this.rand(0.4, 1.0);
    var want = cfg.want;
    this.strafe = dist > want + 30 ? toward : dist < want - 30 ? -toward : (Math.random() < 0.5 ? 0 : (Math.random() < 0.5 ? 1 : -1));
  }
  c.dir = this.strafe;
  return c;
};
