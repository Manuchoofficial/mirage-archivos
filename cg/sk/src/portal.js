// Adaptador de portales: Poki, CrazyGames o ninguno (Y8 / local).
// El juego siempre llama a D.Portal.*; si no hay SDK, todo es "no hacer nada".
D.Portal = (function () {
  var name = 'none';
  var playing = false;
  var lastBreak = 0;

  function poki() { return window.PokiSDK; }
  function cg() { return window.CrazyGames && window.CrazyGames.SDK; }
  var y8sdk = null;
  // Y8: los IDs se ponen al publicar (ver docs/PORTALES.md)
  var Y8_IDS = { appId: '', gameId: '' };

  var P = {
    get name() { return name; },
    init: function () {
      try {
        if (poki()) {
          name = 'poki';
          return poki().init().catch(function () {}).then(function () {});
        }
        if (cg()) {
          name = 'crazygames';
          return Promise.resolve(cg().init()).then(function () {
            try { if (cg().game.settings && cg().game.settings.muteAudio) D.Audio.adMute(true, true); } catch (e) {}
            // el jugador puede silenciar desde el portal en cualquier momento: escuchar los cambios, no solo leerlo una vez
            try { if (cg().game.addSettingsChangeListener) cg().game.addSettingsChangeListener(function (st) { try { D.Audio.adMute(!!(st && st.muteAudio), true); } catch (e) {} }); } catch (e) {}
          }).catch(function () {});
        }
        // Y8: el SDK carga async y avisa con el evento y8sdk.ready (tope 5 s)
        if (Y8_IDS.gameId && (window.y8 || /y8\.com|y8\.games|id\.net/.test(document.referrer || '') || document.querySelector('script[src*="y8.min.js"]'))) {
          return new Promise(function (res) {
            var go = function () {
              if (go.done) return; go.done = true; clearTimeout(go.t);
              try {
                if (!window.y8) return res();
                name = 'y8'; y8sdk = window.y8.sdk();
                Promise.resolve(y8sdk.init({ appId: Y8_IDS.appId, autoLogin: false }, { gameId: Y8_IDS.gameId, preloadAdBreaks: 'auto' })).catch(function () { name = 'none'; }).then(res);
              } catch (e) { name = 'none'; res(); }
            };
            if (window.y8) return go();
            window.addEventListener('y8sdk.ready', go, { once: true });
            go.t = setTimeout(go, 5000);
          });
        }
      } catch (e) {}
      return Promise.resolve();
    },
    loadingStart: function () {
      try { if (name === 'crazygames') cg().game.loadingStart(); } catch (e) {}
    },
    loadingFinished: function () {
      try {
        if (name === 'poki') poki().gameLoadingFinished();
        if (name === 'crazygames') cg().game.loadingStop();
      } catch (e) {}
    },
    gameplayStart: function () {
      if (playing) return;
      playing = true;
      try {
        if (name === 'poki') poki().gameplayStart();
        if (name === 'crazygames') cg().game.gameplayStart();
      } catch (e) {}
    },
    gameplayStop: function () {
      if (!playing) return;
      playing = false;
      try {
        if (name === 'poki') poki().gameplayStop();
        if (name === 'crazygames') cg().game.gameplayStop();
      } catch (e) {}
    },
    // Pausa natural (entre niveles). Silencia el juego mientras sale el anuncio.
    // Devuelve una promesa que se resuelve cuando se puede seguir jugando.
    commercialBreak: function () {
      var now = Date.now();
      // Poki y CrazyGames controlan ellos mismos la frecuencia de anuncios.
      if (name === 'none' || (name === 'y8' && now - lastBreak < 180000)) return Promise.resolve();
      lastBreak = now;
      return new Promise(function (resolve) {
        var done = function () { D.Audio.adMute(false); resolve(); };
        try {
          if (name === 'poki') {
            poki().commercialBreak(function () { D.Audio.adMute(true); }).then(done, done);
          } else if (name === 'crazygames') {
            cg().ad.requestAd('midgame', {
              adStarted: function () { D.Audio.adMute(true); },
              adFinished: done,
              adError: done
            });
          } else if (name === 'y8') {
            y8sdk.showAd({
              type: 'next',
              beforeAd: function () { D.Audio.adMute(true); },
              afterAd: done,
              adBreakDone: done
            }).catch(done);
          } else done();
        } catch (e) { done(); }
      });
    },
    // anuncio con premio (solo si el jugador lo pide): devuelve una promesa con true si lo vio completo
    hasRewarded: function () { return name === 'poki' || name === 'crazygames'; },
    rewardedBreak: function () {
      return new Promise(function (resolve) {
        var fin = false, done = function (ok) { if (fin) return; fin = true; clearTimeout(to); D.Audio.adMute(false); resolve(!!ok); }, to = setTimeout(function () { done(false); }, 90000);
        try {
          if (name === 'poki') poki().rewardedBreak(function () { D.Audio.adMute(true); }).then(function (ok) { done(ok); }, function () { done(false); });
          else if (name === 'crazygames') cg().ad.requestAd('rewarded', { adStarted: function () { D.Audio.adMute(true); }, adFinished: function () { done(true); }, adError: function () { done(false); } });
          else done(false);
        } catch (e) { done(false); }
      });
    },
    // guardado en la nube: CrazyGames lo sincroniza si el jugador tiene cuenta
    cloudGet: function (k) { try { if (name === 'crazygames' && cg().data) return cg().data.getItem(k); } catch (e) {} return null; },
    cloudSet: function (k, v) { try { if (name === 'crazygames' && cg().data) cg().data.setItem(k, v); } catch (e) {} },
    happyTime: function () {
      try { if (name === 'crazygames') cg().game.happytime(); } catch (e) {}
    }
  };
  return P;
})();
