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
  var Y8_IDS = { appId: '6b2180229bdb6eb7baa2119f', gameId: '301545' };
  var Y8_KEYS = {"first": "50559c8d5008b54d080f", "tutorial": "48e273bf98350b8686d2", "gorran": "ae89172dd1af09f2f6f5", "sefa": "c72c92fd027a19c54236", "ilsa": "412555f4f98fefa35259", "ilun": "b62463021a0f3ceededf", "kesh": "4d4dbb5a444c6da8430a", "sombra": "e4fb747d06b5393f5410", "ending": "d48086e388613b055d1f", "oru": "7bd958305864914de9c8", "allpaths": "a4d231a89ccc6f91220c", "parry100": "50d55985cc7233a2901f", "hits1000": "3caee37b7cd7f3092828", "counter10": "0362bfc0bfe341f62722", "disarm": "4d594058b1d155a99a75", "lock": "342fcb38cf40c50c890d", "edge10": "7c99ece4d231173805f8", "flawless": "b6a3eea96eea8d72ca7b", "bossfast": "591d02164e6e15d8e6f5", "bossflawless": "8fb4f33b3f0b0b14fe18", "bridge": "154f3ef751c9f58a27ed", "clutch": "885dc2176ff05d7f45cb", "legend": "1772f38ff192779d9c28", "arcade": "5d640eafeef5498c7343", "survival10": "8f487de512bcebda934a", "tourney": "be310ca624fd8690db41", "days7": "1d40c5f3a010c6cad5af", "buy": "9b637f3ffecc95a59a4b", "wins100": "8d605cc9e4e06b06227c", "story": "a6feca2a75f74b1346f8", "parry1": "8cccca3424f1569e80ea", "guard25": "80e6a27e36f444f86e6a", "dodge25": "e79af1802f7eea470de1", "specialwin": "d706635d7c160b47c1d7", "stances": "e8e012eef34d0ba7c742", "parry5": "e6e70df6620752cef7e9", "truelegend": "b0041d4dba66ecffd2cc", "tower20": "1022b7f663217989d501", "daily": "d20b6ef29ad8935d9dfc", "mirror": "adbf3111496f975ac4e9"};   // id del logro → «Unlock Key» que asignó Y8 (docs/y8-logros/y8-keys.json, los 40)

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
    // logros de Y8: título exacto y clave del portal (por defecto, la clave es el id del logro; si Y8 genera otra, va en Y8_KEYS)
    award: function (id, title) {
      try {
        if (name !== 'y8' || !y8sdk || !y8sdk.awardAchievement || !title) return;
        var pr = y8sdk.awardAchievement({ achievement: title, achievementKey: Y8_KEYS[id] || id, overwrite: false, allowDuplicates: false });
        if (pr && pr.catch) pr.catch(function () {});   // sin sesión de Y8, repetido (505) o sin crear (503): no pasa nada
      } catch (e) {}
    },
    happyTime: function () {
      try { if (name === 'crazygames') cg().game.happytime(); } catch (e) {}
    }
  };
  return P;
})();
