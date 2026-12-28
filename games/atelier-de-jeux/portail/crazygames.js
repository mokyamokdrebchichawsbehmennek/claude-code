// Version CrazyGames : missions, langue anglaise et liaison avec leur SDK. Sans SDK (essai local), le jeu marche pareil.
(function (A) {
  'use strict';
  A.anglais = true; A.idees = []; A.sources = [];
  A.variantes = { ciel: [['First Flight', 'ciel-8-1-0-0-1-0-0'], ['Canvas and Wire', 'ciel-6-0-0-0-1-0-2'], ['Golden Hour', 'ciel-21-2-1-0-1-0-0'], ['Frozen Fjords', 'ciel-14-1-0-1-1-0-1'], ['Red Canyon', 'ciel-9-2-0-1-1-1-2'], ['Island Battle', 'ciel-18-1-1-2-2-1-0'], ['Storm Front', 'ciel-11-2-2-1-1-1-1'], ['Lone Ace', 'ciel-27-0-1-0-0-1-0'], ['Last Stand', 'ciel-31-2-2-2-2-2-2']] };
  let sdk = null; const essaie = (f) => { try { if (sdk) f(sdk); } catch (e) { /* le portail ne doit jamais bloquer le jeu */ } };
  A.portail = { nom: 'crazygames', debut() { this.joue = true; essaie((s) => s.game.gameplayStart()); }, arret() { this.joue = false; essaie((s) => s.game.gameplayStop()); }, joie() { essaie((s) => s.game.happytime()); } };
  (async () => {
    try {
      const S = window.CrazyGames && window.CrazyGames.SDK; if (!S) return; await S.init(); sdk = S; if (A.portail.joue) essaie((s) => s.game.gameplayStart());
      const muet = (r) => { if (r && r.muteAudio) A.son.regle(false); else A.son.regle(A.garde.lit('son', true)); }; if (S.game.settings) muet(S.game.settings); if (S.game.addSettingsChangeListener) S.game.addSettingsChangeListener(muet);
    } catch (e) { sdk = null; }
  })();
})(window.Atelier);
