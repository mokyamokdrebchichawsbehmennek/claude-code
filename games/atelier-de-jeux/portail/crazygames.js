// Version portail : langue anglaise et liaison avec le SDK CrazyGames. Missions et titre viennent de portail/jeux/<jeu>.json. Sans SDK (essai local), le jeu marche pareil.
(function (A) {
  'use strict';
  A.anglais = true; A.idees = []; A.sources = [];
  const C = A.config; A.variantes = { [C.jeu]: C.missions };
  let sdk = null, coupees = false, prochaine = 0; const essaie = (f) => { try { if (sdk) f(sdk); } catch (e) { /* le portail ne doit jamais bloquer le jeu */ } };
  A.portail = { nom: 'crazygames', jeu: C.jeu, couleur: C.couleur, debut() { this.joue = true; essaie((s) => s.game.gameplayStart()); }, arret() { this.joue = false; essaie((s) => s.game.gameplayStop()); }, joie() { essaie((s) => s.game.happytime()); },
    // Publicités : éteintes tant que « pubs » n'est pas vrai dans portail/jeux/<jeu>.json (à activer pour la version complète).
    // Règles du portail : jamais pendant l'action, son coupé seulement quand la vidéo démarre, le jeu continue toujours, récompense seulement si la vidéo est finie.
    pub(type) {
      if (!sdk || !C.pubs || coupees) return Promise.resolve(false);
      return new Promise((ok) => {
        let fini = false, lancee = false; const voile = document.createElement('div'); voile.className = 'voile'; voile.innerHTML = '<div class="carte"><p>Loading video…</p></div>'; document.body.append(voile);
        const fin = (v) => { if (fini) return; fini = true; clearTimeout(garde); voile.remove(); if (lancee) A.son.regle(avant); ok(v); }, avant = A.son.actif, garde = setTimeout(() => { if (!lancee) fin(false); }, 8000);
        try { sdk.ad.requestAd(type, { adStarted() { lancee = true; A.son.regle(false); }, adFinished() { fin(true); }, adError(e) { const c = e && e.code || e; if (c === 'adsDisabled' || c === 'adblock') coupees = true; fin(false); } }); } catch (e) { fin(false); }
      });
    },
    // Une offre « continuer » au plus toutes les trois minutes, et jamais si les vidéos sont indisponibles.
    offre() { const t = Date.now(); if (!sdk || !C.pubs || coupees || t < prochaine) return false; prochaine = t + 180000; return true; } };
  (async () => {
    try {
      const S = window.CrazyGames && window.CrazyGames.SDK; if (!S) return; await S.init(); sdk = S; if (A.portail.joue) essaie((s) => s.game.gameplayStart());
      const muet = (r) => { if (r && r.muteAudio) A.son.regle(false); else A.son.regle(A.garde.lit('son', true)); }; if (S.game.settings) muet(S.game.settings); if (S.game.addSettingsChangeListener) S.game.addSettingsChangeListener(muet);
    } catch (e) { sdk = null; }
  })();
})(window.Atelier);
