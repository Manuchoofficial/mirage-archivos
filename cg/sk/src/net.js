// Duelo en línea sin servidor propio: conexión directa (WebRTC) entre dos navegadores.
// Los jugadores se pasan dos códigos (invitación y respuesta) por chat. El anfitrión simula
// la pelea y manda el estado; el invitado manda sus botones.
D.Net = (function () {
  var pc = null, dc = null, role = null, status = 'off', handler = null;
  var ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function pipe(bytes, Stream) { return new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(desc) {
    // quitar líneas que no hacen falta para acortar el código
    var sdp = desc.sdp.split('\r\n').filter(function (l) { return l && !/^a=(extmap|rtcp-fb|ssrc|msid|fmtp|rtpmap)/.test(l); }).join('\r\n') + '\r\n';
    var raw = new TextEncoder().encode(JSON.stringify({ t: desc.type, s: sdp }));
    if (window.CompressionStream) return pipe(raw, CompressionStream).then(function (z) { return 'FL1' + b64(z); });
    return Promise.resolve('FL0' + b64(raw));
  }
  function unpack(code) {
    code = String(code || '').replace(/\s+/g, '');
    var head = code.slice(0, 3), body = unb64(code.slice(3));
    var p = head === 'FL1' ? pipe(body, DecompressionStream) : head === 'FL0' ? Promise.resolve(body) : Promise.reject(new Error('code'));
    return p.then(function (b) { if (b.length > 20000) throw new Error('grande'); var o = JSON.parse(new TextDecoder().decode(b)); return { type: o.t, sdp: o.s }; });
  }
  function waitIce(p) {
    return new Promise(function (res) {
      if (p.iceGatheringState === 'complete') return res();
      p.addEventListener('icegatheringstatechange', function () { if (p.iceGatheringState === 'complete') res(); });
      setTimeout(res, 3000);
    });
  }
  function setup(ch) {
    dc = ch;
    ch.onopen = function () { status = 'open'; if (handler) handler({ t: '_open' }); };
    ch.onclose = function () { status = 'closed'; if (handler) handler({ t: '_close' }); };
    ch.onmessage = function (e) { try { var m = JSON.parse(e.data); if (handler) handler(m); } catch (er) {} };
  }
  function fresh() {
    close();
    pc = new RTCPeerConnection({ iceServers: ICE });
    pc.onconnectionstatechange = function () { if (pc && (pc.connectionState === 'failed')) { status = 'closed'; if (handler) handler({ t: '_close' }); } };
    return pc;
  }
  function close() { if (dc) { dc.onclose = dc.onmessage = dc.onopen = null; try { dc.close(); } catch (e) {} } if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) {} } pc = null; dc = null; status = 'off'; role = null; }
  return {
    supported: typeof RTCPeerConnection !== 'undefined',
    get status() { return status; },
    get role() { return role; },
    on: function (fn) { handler = fn; },
    host: function () {
      var p = fresh(); role = 'host'; status = 'waiting';
      setup(p.createDataChannel('fl', { ordered: true }));
      return p.createOffer().then(function (o) { return p.setLocalDescription(o); }).then(function () { return waitIce(p); }).then(function () { return pack(p.localDescription); });
    },
    join: function (code) {
      var p = fresh(); role = 'guest'; status = 'waiting';
      p.ondatachannel = function (e) { setup(e.channel); };
      return unpack(code).then(function (d) { return p.setRemoteDescription(d); }).then(function () { return p.createAnswer(); })
        .then(function (a) { return p.setLocalDescription(a); }).then(function () { return waitIce(p); }).then(function () { return pack(p.localDescription); });
    },
    accept: function (code) { return unpack(code).then(function (d) { return pc.setRemoteDescription(d); }); },
    send: function (o) { if (dc && dc.readyState === 'open') { try { dc.send(JSON.stringify(o)); } catch (e) {} } },
    close: close
  };
})();
