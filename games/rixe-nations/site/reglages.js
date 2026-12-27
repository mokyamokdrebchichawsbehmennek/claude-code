// Tout ce que tu changes sans toucher à la page : adresses, comptes, tournoi.
window.REGLAGES = {
  // Où se trouve le jeu. « jeu/ » = le dossier livré avec le site.
  jeu: 'jeu/',
  // Le jeu accepte-t-il les défis par lien (jeu/#/arene/…) ? Oui quand il est hébergé avec le site.
  defis: true,
  // Tes comptes : laisse vide tant qu'ils n'existent pas, le bouton n'apparaît pas.
  comptes: { TikTok: '', 'YouTube Shorts': '', Instagram: '', Discord: '', 'itch.io': '' },
  // Qui publie ce site (obligatoire en France) : ton nom ou ton pseudo avec l'hébergeur, et un contact.
  editeur: '',
  // Adresse où la presse et les créateurs peuvent t'écrire. Crée une adresse réservée au jeu : elle sera publique.
  contact: '',
  // Le Pack Fondateur. Tant que « lien » est vide, le site l'annonce sans bouton d'achat.
  // lienCode : la même adresse avec la réduction déjà appliquée ; {CODE} est remplacé par le code du partenaire.
  boutique: { lien: '', lienCode: '', prix: '5,99 €', remise: 20, part: 25 },
  // Les partenaires : CODE (3 à 16 lettres ou chiffres, sans accent) → nom affiché et peuple dont il est capitaine.
  // Crée le même code de réduction dans ta boutique. Exemple :
  //   LEA: { nom: 'Léa joue', peuple: 'abysses', lien: 'https://www.tiktok.com/@…' },
  partenaires: {
  },
  // Les fondateurs qui veulent apparaître sur le site : un prénom ou un pseudo par ligne.
  fondateurs: [],
  // La Guerre des Sept. gagnant : null tant que la vidéo n'est pas sortie, puis 0 (premier camp) ou 1 (second).
  tournoi: [
    { nom: 'Match 1', camps: ['royaume', 'reptiliens'], arene: 'roy-chevalier.8+roy-arbaletrier.10_rep-raptor.7+rep-krok.4+rep-archer.6', gagnant: null },
    { nom: 'Match 2', camps: ['mecanique', 'syndicat'], arene: 'mec-brute.8+mec-soldat.11_syn-crocodile.5+syn-harpon.9+syn-crabe.4~casse', gagnant: null },
    { nom: 'Match 3', camps: ['abysses', 'passepartout'], arene: 'aby-crabe.6+aby-requin.8+aby-archer.8_pas-colosse.3+pas-chien.8+pas-manivelle.7~automne', gagnant: null },
    { nom: 'Demi-finale 1', camps: [null, null], gagnant: null },
    { nom: 'Demi-finale 2', camps: [null, 'militaires'], gagnant: null },
    { nom: 'Finale', camps: [null, null], gagnant: null },
  ],
};
