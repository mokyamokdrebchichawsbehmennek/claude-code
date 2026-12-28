// Version portail : langue anglaise et liaison avec le SDK CrazyGames. Missions et titre viennent de portail/jeux/<jeu>.json. Sans SDK (essai local), le jeu marche pareil.
(function (A) {
  'use strict';
  A.anglais = true; A.idees = []; A.sources = [];
  const C = A.config; A.variantes = { [C.jeu]: C.missions };
  let sdk = null; const essaie = (f) => { try { if (sdk) f(sdk); } catch (e) { /* le portail ne doit jamais bloquer le jeu */ } };
  A.portail = { nom: 'crazygames', jeu: C.jeu, couleur: C.couleur, debut() { this.joue = true; essaie((s) => s.game.gameplayStart()); }, arret() { this.joue = false; essaie((s) => s.game.gameplayStop()); }, joie() { essaie((s) => s.game.happytime()); } };
  (async () => {
    try {
      const S = window.CrazyGames && window.CrazyGames.SDK; if (!S) return; await S.init(); sdk = S; if (A.portail.joue) essaie((s) => s.game.gameplayStart());
      const muet = (r) => { if (r && r.muteAudio) A.son.regle(false); else A.son.regle(A.garde.lit('son', true)); }; if (S.game.settings) muet(S.game.settings); if (S.game.addSettingsChangeListener) S.game.addSettingsChangeListener(muet);
    } catch (e) { sdk = null; }
  })();
})(window.Atelier);
