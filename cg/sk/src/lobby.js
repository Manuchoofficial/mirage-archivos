// Sala de espera en línea: lista de salas, duelo rápido y salas con candado (código de 6 números).
// Usa un intermediario público MQTT (por WebSocket) solo para anunciar salas y pasar la oferta/respuesta
// de WebRTC; la pelea va directo entre los dos jugadores (D.Net).
// Seguridad: el anuncio solo lleva un id al azar, el luchador y si hay candado. Todo lo demás
// (oferta, respuesta, avisos) va cifrado de punta a punta (ECDH P-256 + AES-GCM). En salas con candado
// el código entra en la llave: nunca viaja por la red y quien no lo sabe no puede descifrar nada.
'use strict';
D.Lobby = (function () {
  var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  var ROOT = 'shadowkatana/v1/';   // salas atadas a su llave y tabla del día firmada
  var ID_RE = /^[a-z0-9]{8,12}$/, B64_RE = /^[A-Za-z0-9_-]{16,200}$/, MAX_ROOMS = 60;
  var enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null, dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  var SUB = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
  var ws = null, ready = false, bi = 0, buf = new Uint8Array(0), pingT = null, pid = 1;
  var myId = rid(10), clientId = 'skt' + rid(14), subs = {}, rooms = {}, onRooms = null, onState = null;
  var hosting = null, joining = null, beatT = null, wantOpen = false, retryT = null;
  // clasificación del desafío del día (anónima: un número al azar fijo por dispositivo)
  var board = null, DAY_RE = /^\d{8}$/;
  var devId = (function () { try { var v = localStorage.getItem('usc.pid'); if (!v || !/^[a-z0-9]{10}$/.test(v)) { v = rid(10); localStorage.setItem('usc.pid', v); } return v; } catch (e) { return rid(10); } })();

  function rnd(n) { var r = new Uint32Array(n), c = typeof crypto !== 'undefined' ? crypto : null; if (c && c.getRandomValues) c.getRandomValues(r); else for (var i = 0; i < n; i++) r[i] = Math.floor(Math.random() * 4294967296); return r; }
  function rid(n) { var s = '', a = 'abcdefghijkmnpqrstuvwxyz23456789', r = rnd(n); for (var i = 0; i < n; i++) s += a[r[i] % a.length]; return s; }
  function digits6() { return String(100000 + rnd(1)[0] % 900000); }
  function state(s, extra) { if (onState) onState(s, extra); }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  // ---------- cifrado ----------
  function b64u(b) { var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function ub64u(t) { if (typeof t !== 'string' || !/^[A-Za-z0-9_-]*$/.test(t) || t.length % 4 === 1) throw new Error('b64'); t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  // id corto a partir de una llave pública: quien no tiene la llave no puede usar ese id
  var B32 = 'abcdefghijkmnpqrstuvwxyz23456789';
  function idOf(pk) { var raw; try { raw = ub64u(pk); } catch (e) { return Promise.reject(e); } return SUB.digest('SHA-256', raw).then(function (h) { var u = new Uint8Array(h), s = ''; for (var i = 0; i < 10; i++) s += B32[u[i] % 32]; return s; }); }
  // llave de firma del dispositivo para la tabla del día (se guarda solo en este navegador)
  var signKP = null;
  function signKey() {
    if (signKP) return Promise.resolve(signKP);
    var saved = null; try { saved = JSON.parse(localStorage.getItem('usc.bk') || 'null'); } catch (e) {}
    var mk = function () { return SUB.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']).then(function (kp) { return Promise.all([SUB.exportKey('jwk', kp.privateKey), SUB.exportKey('raw', kp.publicKey)]).then(function (r) { try { localStorage.setItem('usc.bk', JSON.stringify({ k: r[0], p: b64u(r[1]) })); } catch (e) {} return (signKP = { priv: kp.privateKey, pk: b64u(r[1]) }); }); }); };
    if (saved && saved.k && saved.p) return SUB.importKey('jwk', saved.k, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']).then(function (k) { return (signKP = { priv: k, pk: saved.p }); }, mk);
    return mk();
  }
  function genPair() { return SUB.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); }
  function pubRaw(kp) { return SUB.exportKey('raw', kp.publicKey).then(b64u); }
  function importPub(s) { var raw; try { raw = ub64u(s); } catch (e) { return Promise.reject(e); } return SUB.importKey('raw', raw, { name: 'ECDH', namedCurve: 'P-256' }, false, []); }
  function deriveKey(priv, pub, code) {
    return SUB.deriveBits({ name: 'ECDH', public: pub }, priv, 256)
      .then(function (bits) { return SUB.importKey('raw', bits, 'HKDF', false, ['deriveKey']); })
      .then(function (hk) { return SUB.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('sk1:' + (code || '')), info: enc.encode('shadow-katana sala') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); });
  }
  function seal(key, obj) { var iv = new Uint8Array(rnd(3).buffer); return SUB.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(obj))).then(function (ct) { return b64u(iv) + '.' + b64u(ct); }); }
  function open(key, s) {
    if (typeof s !== 'string' || s.length > 8000) return Promise.reject();
    var p = s.split('.'); if (p.length !== 2) return Promise.reject();
    var iv0, ct0; try { iv0 = ub64u(p[0]); ct0 = ub64u(p[1]); } catch (e) { return Promise.reject(e); }
    return SUB.decrypt({ name: 'AES-GCM', iv: iv0 }, key, ct0).then(function (b) { var o = JSON.parse(dec.decode(b)); if (!o || typeof o !== 'object') throw 0; return o; });
  }

  // ---------- MQTT 3.1.1 mínimo (QoS 0) ----------
  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.prototype.slice.call(b)); }
  function packet(type, body) {
    var len = body.length, hdr = [type];
    do { var d = len % 128; len = Math.floor(len / 128); if (len > 0) d |= 128; hdr.push(d); } while (len > 0);
    var out = new Uint8Array(hdr.length + body.length); out.set(hdr); out.set(body, hdr.length); return out;
  }
  function send(p) { if (ws && ws.readyState === 1) { try { ws.send(p); } catch (e) {} } }
  function publish(topic, obj, retain) {
    var payload = obj === null ? [] : Array.prototype.slice.call(enc.encode(JSON.stringify(obj)));
    send(packet(0x30 | (retain ? 1 : 0), str(topic).concat(payload)));
  }
  function subscribe(topic) { if (subs[topic] && subs[topic] === ws) return; subs[topic] = ws; pid = (pid % 60000) + 1; send(packet(0x82, [pid >> 8, pid & 255].concat(str(topic), [0]))); }
  function unsubscribe(topic) { delete subs[topic]; pid = (pid % 60000) + 1; send(packet(0xA2, [pid >> 8, pid & 255].concat(str(topic)))); }

  function connect() {
    if (ws || !SUB || !enc) return;
    wantOpen = true;
    var url = BROKERS[bi % BROKERS.length];
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { ws = null; retry(); return; }
    ws.binaryType = 'arraybuffer'; ready = false; buf = new Uint8Array(0);
    var me = ws;
    ws.onopen = function () {
      // «última voluntad»: si se cae la conexión, el intermediario borra la sala anunciada.
      // El id de conexión es secreto y distinto del id público de la sala (nadie puede echarnos).
      send(packet(0x10, [].concat(str('MQTT'), [4, 0x02 | 0x04 | 0x20, 0, 30], str(clientId), str(ROOT + 'rooms/' + myId), [0, 0])));
    };
    ws.onmessage = function (e) { if (me === ws) feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = function () {
      if (me !== ws) return;
      ws = null; ready = false; clearInterval(pingT); subs = {};
      if (wantOpen) { bi++; retry(); state('offline'); }
    };
  }
  function retry() { clearTimeout(retryT); retryT = setTimeout(function () { if (wantOpen && !ws) connect(); }, 2500); }
  function feed(chunk) {
    if (buf.length + chunk.length > 65536) { buf = new Uint8Array(0); return; }
    var nb = new Uint8Array(buf.length + chunk.length); nb.set(buf); nb.set(chunk, buf.length); buf = nb;
    var off = 0;
    while (buf.length - off >= 2) {
      var mul = 1, len = 0, i = off + 1, d;
      do { if (i >= buf.length) { buf = buf.slice(off); return; } d = buf[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128 && i < off + 5);
      if (len > 16384) { buf = new Uint8Array(0); return; }
      if (buf.length < i + len) break;
      var pk0 = buf.subarray(i, i + len), ty0 = buf[off]; off = i + len;
      try { handle(ty0, pk0); } catch (e) {}
    }
    buf = buf.slice(off);
  }
  function handle(type, body) {
    var t = type & 0xF0;
    if (t === 0x20) { // CONNACK
      if (body[1] !== 0) { try { ws.close(); } catch (e) {} return; }
      ready = true; clearInterval(pingT); pingT = setInterval(function () { send(new Uint8Array([0xC0, 0])); }, 20000);
      subscribe(ROOT + 'rooms/+');
      if (hosting) { subscribe(ROOT + 's/' + myId + '/h'); announce(); }
      if (joining) { subscribe(ROOT + 's/' + joining.room + '/g/' + joining.gid); }
      if (board) boardGo();
      state('online');
    } else if (t === 0x30) {
      if (body.length < 2) return;
      var tl = (body[0] << 8) | body[1]; if (tl > 200 || body.length < 2 + tl) return;
      var topic = dec.decode(body.subarray(2, 2 + tl)), off = 2 + tl;
      if (type & 0x06) off += 2;
      var raw = body.subarray(off); if (raw.length > 8000) return;
      var msg = null; if (raw.length) { try { msg = JSON.parse(dec.decode(raw)); } catch (e) { return; } }
      if (msg !== null && (typeof msg !== 'object' || Array.isArray(msg))) return;
      route(topic, msg);
    }
  }

  // ---------- salas ----------
  function route(topic, m) {
    if (topic.indexOf(ROOT) !== 0) return;
    var rest = topic.slice(ROOT.length);
    if (rest.indexOf('rooms/') === 0) {
      var id = rest.slice(6); if (!ID_RE.test(id) || id === myId) return;
      if (!m) return;   // borrar desde afuera no se acepta: las salas viejas caducan solas
      if (m.v !== 3 || typeof m.t !== 'number' || typeof m.pk !== 'string' || !B64_RE.test(m.pk)) return;
      if (Math.abs(Date.now() - m.t) > 120000) return;
      if (!m.ok && !(own(rooms, id) && rooms[id].pk === m.pk)) { idOf(m.pk).then(function (h) { if (h === id) { m.ok = 1; route(topic, m); } }, function () {}); return; }
      if (!own(rooms, id) && Object.keys(rooms).length >= MAX_ROOMS) { var oldK = null, oldT = Infinity; for (var rk in rooms) if (rooms[rk].seen < oldT) { oldT = rooms[rk].seen; oldK = rk; } if (oldK) delete rooms[oldK]; }
      var f = typeof m.f === 'string' && D.CHARS && own(D.CHARS, m.f) ? m.f : 'nima';
      var r0 = own(rooms, id) ? rooms[id] : (rooms[id] = { id: id });
      r0.f = f; r0.n = Math.abs(m.n | 0) % 1000; r0.lk = !!m.lk; r0.pk = m.pk; r0.seen = Date.now();
      emit();
    } else if (board && rest.indexOf('daily/' + board.day + '/') === 0) {
      var who = rest.slice(('daily/' + board.day + '/').length); if (!/^[a-z0-9]{10}$/.test(who) || !m) return;
      if (typeof m.s !== 'number' || !(m.s >= 6 && m.s <= 900) || typeof m.pk !== 'string' || !B64_RE.test(m.pk) || typeof m.sg !== 'string' || !B64_RE.test(m.sg)) return;
      var bd = board, fx = typeof m.f === 'string' && D.CHARS && own(D.CHARS, m.f) ? m.f : 'nima';
      idOf(m.pk).then(function (h) {
        if (h !== who || board !== bd) return;
        return SUB.importKey('raw', ub64u(m.pk), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(function (vk) { return SUB.verify({ name: 'ECDSA', hash: 'SHA-256' }, vk, ub64u(m.sg), enc.encode(bd.day + '|' + m.s + '|' + fx)); }).then(function (ok) {
          if (!ok || board !== bd) return;
          var keys = Object.keys(bd.list); if (!own(bd.list, who) && keys.length >= 400) { var worst = keys.sort(function (a, b) { return bd.list[b].s - bd.list[a].s; })[0]; if (bd.list[worst].s <= m.s) return; delete bd.list[worst]; }
          bd.list[who] = { id: who, s: Math.round(m.s * 10) / 10, f: fx, me: !!(signKP && h === signKP.id) };
          if (signKP && signKP.id && bd.list[signKP.id]) bd.list[signKP.id].me = true;
        });
      }).catch(function () {});
    } else if (hosting && rest === 's/' + myId + '/h') hostMsg(m);
    else if (joining && rest === 's/' + joining.room + '/g/' + joining.gid) guestMsg(m);
  }
  function boardGo() {
    if (!board || !ready) return;
    subscribe(ROOT + 'daily/' + board.day + '/+');
    var bd0 = board;
    if (bd0.mine && bd0.mine.s >= 6) signKey().then(function (sk) { return (sk.id ? Promise.resolve(sk.id) : idOf(sk.pk)).then(function (id) { sk.id = id; if (board !== bd0) return; var f0 = bd0.mine.f, s0 = bd0.mine.s; if (bd0.list[id] && bd0.list[id].s <= s0) return; return SUB.sign({ name: 'ECDSA', hash: 'SHA-256' }, sk.priv, enc.encode(bd0.day + '|' + s0 + '|' + f0)).then(function (sg) { publish(ROOT + 'daily/' + bd0.day + '/' + id, { s: s0, f: f0, pk: sk.pk, sg: b64u(sg) }, true); bd0.list[id] = { id: id, s: Math.round(s0 * 10) / 10, f: f0, me: true }; }); }); }).catch(function () {});
    setTimeout(function () { if (!board) return; if (board.mine && signKP && signKP.id && (!board.list[signKP.id] || board.mine.s < board.list[signKP.id].s)) board.list[signKP.id] = { id: signKP.id, s: board.mine.s, f: board.mine.f, me: true }; var out = Object.keys(board.list).map(function (k) { return board.list[k]; }).sort(function (a, b) { return a.s - b.s; }); if (board.cb) board.cb(out); }, 2500);
  }
  function list() {
    var now = Date.now(), out = [];
    Object.keys(rooms).forEach(function (k) { if (now - rooms[k].seen > 18000) delete rooms[k]; else out.push(rooms[k]); });
    return out.sort(function (a, b) { return (a.lk - b.lk) || (b.seen - a.seen); });
  }
  function emit() { if (onRooms) onRooms(list()); }

  function announce() { if (hosting && ready && hosting.pk) publish(ROOT + 'rooms/' + myId, { v: 3, f: hosting.f, n: hosting.n, lk: !!hosting.code, pk: hosting.pk, t: Date.now() }, true); }
  function unannounce() { if (ready) publish(ROOT + 'rooms/' + myId, null, true); }

  function hostMsg(m) {
    if (!m || typeof m.g !== 'string' || !ID_RE.test(m.g) || !hosting || !hosting.kp) return;
    var h = hosting, back = ROOT + 's/' + myId + '/g/' + m.g;
    if (m.t === 'knock') {
      if (typeof m.pk !== 'string' || !B64_RE.test(m.pk)) return;
      var now = Date.now(); h.kn = h.kn || {}; h.win = h.win || [];
      if (now - (h.kn[m.g] || 0) < 1500) return; h.kn[m.g] = now;
      h.win = h.win.filter(function (t0) { return now - t0 < 1000; }); if (h.win.length >= 4) return; h.win.push(now);
      if (h.code && (h.fails || 0) >= 40) return;   // demasiados códigos equivocados: la sala ya no acepta más
      if (h.guest) return; // ya hay alguien entrando
      importPub(m.pk).then(function (gp) {
        return deriveKey(h.kp.privateKey, gp, h.code).then(function (key) {
          return open(key, m.x).then(function (hi) {
            if (hosting !== h || h.guest || !hi.hi) return;
            h.guest = { g: m.g, key: key };
            state('pairing');
            clearTimeout(h.pairT); h.pairT = setTimeout(function () { if (hosting === h && D.Net.status !== 'open') { h.guest = null; D.Net.close(); state('waiting'); } }, 9000);
            return D.Net.host().then(function (offer) { if (hosting === h && h.guest && h.guest.g === m.g) return seal(key, { t: 'offer', c: offer }).then(function (x) { publish(back, { t: 'e', x: x }); }); })
              .catch(function () { if (hosting === h) h.guest = null; state('error'); });
          }, function () {
            // no se pudo abrir: código equivocado. Se avisa cifrado con la llave sin código (nadie más puede fingirlo)
            if (!h.code) return;
            h.fails = (h.fails || 0) + 1; if (h.fails === 40) state('toomany');
            return deriveKey(h.kp.privateKey, gp, '').then(function (k0) { return seal(k0, { t: 'no' }); }).then(function (x) { publish(back, { t: 'e', x: x }); });
          });
        });
      }).catch(function () {});
    } else if (m.t === 'e' && h.guest && h.guest.g === m.g) {
      open(h.guest.key, m.x).then(function (a) { if (a.t === 'answer' && typeof a.c === 'string' && a.c.length < 6000 && hosting === h && !h.accepted) { h.accepted = true; return D.Net.accept(a.c); } })
        .catch(function () {});
    }
  }
  function guestMsg(m) {
    if (!m || m.t !== 'e' || !joining || !joining.key) return;
    var j = joining;
    open(j.key, m.x).then(function (o) {
      if (o.t === 'offer' && typeof o.c === 'string' && o.c.length < 6000 && !j.sent && joining === j) {
        j.sent = true;
        return D.Net.join(o.c).then(function (ans) { if (joining === j) return seal(j.key, { t: 'answer', c: ans }).then(function (x) { publish(ROOT + 's/' + j.room + '/h', { t: 'e', g: j.gid, x: x }); }); })
          .catch(function () { if (joining === j) { joining = null; state('error'); } });
      }
    }, function () {
      if (!j.key0) return;
      return open(j.key0, m.x).then(function (o) { if (o.t === 'no' && joining === j) { joining = null; state('badcode'); } });
    }).catch(function () {});
  }

  return {
    get id() { return myId; },
    get ready() { return ready; },
    get supported() { return !!(SUB && enc && typeof WebSocket !== 'undefined'); },
    open: function (cbRooms, cbState) { onRooms = cbRooms; onState = cbState; if (!this.supported) { state('nocrypto'); return; } connect(); emit(); },
    rooms: list,
    get devId() { return devId; },
    // pide la tabla del día; si se da «mine» ({s: segundos, f: luchador}) se publica si es mejor que lo guardado
    daily: function (day, mine, cb) {
      if (!this.supported || !DAY_RE.test(String(day))) { cb(null); return; }
      board = { day: String(day), mine: mine && mine.s > 0 ? mine : null, list: {}, cb: cb };
      try { if (localStorage.getItem('usc.bk')) signKey().then(function (sk) { return sk.id || idOf(sk.pk).then(function (id) { sk.id = id; }); }).catch(function () {}); } catch (e) {}
      if (!ws) { wantOpen = true; connect(); } else boardGo();
    },
    stopDaily: function () { if (board && ready) unsubscribe(ROOT + 'daily/' + board.day + '/+'); board = null; },
    host: function (fighter, locked) {
      this.cancel();
      var h = hosting = { f: fighter, n: 100 + rnd(1)[0] % 900, code: locked ? digits6() : '' };
      if (!SUB) return { n: h.n, code: h.code };
      genPair().then(function (kp) { if (hosting !== h) return; h.kp = kp; return pubRaw(kp).then(function (pk) { return idOf(pk).then(function (id) { if (hosting !== h) return; myId = id; h.pk = pk; if (ready) { subscribe(ROOT + 's/' + myId + '/h'); announce(); } }); }); }).catch(function () { state('error'); });
      clearInterval(beatT); beatT = setInterval(announce, 8000);
      return { n: h.n, code: h.code };
    },
    join: function (room, code) {
      this.cancel();
      if (!SUB || !room || !ID_RE.test(room.id) || typeof room.pk !== 'string') return false;
      var j = joining = { room: room.id, gid: rid(10), sent: false };
      idOf(room.pk).then(function (rid0) { if (rid0 !== room.id) throw new Error('llave falsa'); return genPair(); }).then(function (kp) {
        return Promise.all([pubRaw(kp), importPub(room.pk)]).then(function (r) {
          return Promise.all([deriveKey(kp.privateKey, r[1], code ? String(code) : ''), code ? deriveKey(kp.privateKey, r[1], '') : null]).then(function (ks) {
            if (joining !== j) return;
            j.key = ks[0]; j.key0 = ks[1];
            return seal(j.key, { hi: 1 }).then(function (x) {
              var go = function () { if (joining !== j) return; subscribe(ROOT + 's/' + room.id + '/g/' + j.gid); setTimeout(function () { if (joining === j) publish(ROOT + 's/' + room.id + '/h', { t: 'knock', g: j.gid, pk: r[0], x: x }); }, 300); };
              if (ready) go(); else { connect(); var w = setInterval(function () { if (joining !== j) clearInterval(w); else if (ready) { clearInterval(w); go(); } }, 300); }
            });
          });
        });
      }).catch(function () { if (joining === j) { joining = null; state('error'); } });
      setTimeout(function () { if (joining === j && D.Net.status !== 'open') { joining = null; D.Net.close(); state('timeout'); } }, 20000);
      return true;
    },
    // el rival ya está conectado: dejar de anunciar la sala y soltar el intermediario
    connected: function () { if (hosting) { clearInterval(beatT); unannounce(); clearTimeout(hosting.pairT); hosting = null; } joining = null; },
    cancel: function () {
      if (hosting) { clearInterval(beatT); unannounce(); if (ready) unsubscribe(ROOT + 's/' + myId + '/h'); clearTimeout(hosting.pairT); hosting = null; }
      if (joining) { if (ready) unsubscribe(ROOT + 's/' + joining.room + '/g/' + joining.gid); joining = null; }
    },
    close: function () { this.cancel(); wantOpen = false; clearInterval(pingT); clearTimeout(retryT); if (ws) { var w = ws; ws = null; try { w.send(new Uint8Array([0xE0, 0])); w.close(); } catch (e) {} } ready = false; subs = {}; rooms = {}; }
  };
})();
