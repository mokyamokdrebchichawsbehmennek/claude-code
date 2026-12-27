// Les shorts. Chaque « a » est une bataille du mode Arène : le même texte ouvre la même affiche dans le jeu (#/arene/…).
// Les effectifs sont réglés avec film.cent(affiche, 30), qui rejoue la bataille sans image et compte les victoires.
const GEANTS = 'mil-gardien.1_rep-gardien.1_roy-gardien.1_aby-gardien.1_mec-titan.1_syn-gardien.1_pas-gardien.1';
// Adresse du site, écrite sous le nom du jeu dans chaque vidéo (vide : rien). Exemple : 'rixe-nations.pages.dev'.
const ADRESSE = '';
// Bande-annonce : figurines agrandies par outils/kit/agrandir.sh, servies dans up/ à côté du jeu.
const PEUPLES = [['up/militaires.png', 'MILITAIRES', '#2f6da3'], ['up/reptiliens.png', 'REPTILIENS', '#a8452c'], ['up/royaume.png', 'ROYAUME', '#a14f73'], ['up/abysses.png', 'PEUPLE DES\nABYSSES', '#1f7a81'], ['up/mecanique.png', 'HORDE\nMÉCANIQUE', '#59616b'], ['up/syndicat.png', 'SYNDICAT DES\nPROFONDEURS', '#33713e', 330], ['up/passepartout.png', 'COMPAGNIE\nPASSEPARTOUT', '#8a5a28', 560]];
module.exports = [
  { id: 'bande-annonce', large: true, finesse: 2, musique: 'rixe', suite: [
    { genre: 'bande', a: 'chaos-devoreur.1_roy-chevalier.100~steppe', debut: 1.7, vitesse: 1.6, duree: 3.4, z: 0.92, haut: 190, vedette: 'chaos-devoreur', mots: [[0, '*100 chevaliers.*'], [1.7, 'Un seul *monstre.*']] },
    { genre: 'bande', a: 'chaos-devoreur.1_roy-chevalier.100~steppe', debut: 24, vitesse: 1.4, duree: 2.4, z: 1.35, mots: [[0, 'Ça se passe *mal.*']] },
    { genre: 'bande', ville: 4, duree: 4.4, mots: [[0, '*Bâtis* ta ville']] },
    { genre: 'bande', peuples: PEUPLES, duree: 4.9 },
    { genre: 'bande', a: 'roy-chevalier.10+roy-fantassin.14+roy-arbaletrier.10_rep-raptor.9+rep-krok.7+rep-archer.8+rep-saurien.8~automne', debut: 5, vitesse: 1.3, duree: 3.6, z: 1.2, mots: [[0, 'Commande ton *armée*']] },
    { genre: 'bande', a: 'mec-titan.3_syn-kamikaze.74~casse', debut: 7, vitesse: 1.6, duree: 3, z: 1.25, mots: [[0, 'Teste des *idées idiotes*']] },
    { genre: 'bande', a: 'syn-crocodile.10_rep-raptor.17~neige', debut: 5, vitesse: 1.4, duree: 3, z: 1.35, mots: [[0, 'Défie tes *amis*']] },
    { genre: 'bande', a: 'chaos-devoreur.1_roy-chevalier.100~steppe', debut: 46, vitesse: 1.2, duree: 2.6, z: 1.5, mots: [[0, 'Tu paries sur *qui ?*']] },
    { genre: 'bande', fin: [['up/devoreur.png', 330, 480], ['up/royaume.png', 1560, 430, true], ['up/reptiliens.png', 730, 330], ['up/mecanique.png', 1190, 360, true]], phrase: 'Jeu de stratégie *gratuit*, dans ton navigateur', duree: 4.6 } ] },
  { id: 'accueil-site', large: true, musique: 'conteur', suite: [{ genre: 'nu', a: 'roy-chevalier.10+roy-fantassin.14+roy-arbaletrier.10_rep-raptor.9+rep-krok.7+rep-archer.8+rep-saurien.8~automne', debut: 4, duree: 14, bas: 200 }] },
  { id: '01-devoreur-100-chevaliers', musique: 'devoreur', debutMusique: 8, suite: [
    { a: 'chaos-devoreur.1_roy-chevalier.100~steppe', titre: '*100 CHEVALIERS*\ncontre UN monstre', question: 'Tu paries sur *qui* ?', duree: 15, resultat: 2.4,
      verdict: (g, r) => g === 0 ? '100 chevaliers.\n*ZÉRO* survivant.' : 'Il en reste *' + r + '* !' },
    { genre: 'carton', titre: 'Et *TOI*, tu envoies\nquoi pour le tuer ?', centre: 'chaos-devoreur', appel: 'Écris ton armée :\n*je la filme demain*', duree: 3.2 } ] },
  { id: '02-combien-d-archers', musique: 'bousculade', suite: [
    { a: 'roy-gardien.1_aby-archer.5~marais', titre: 'Combien d\'*ARCHERS*\npour battre un *COLOSSE* ?', taille: 84, pose: 1.6, duree: 3.4, resultat: 0.9, verdict: () => '5 : *RATÉ*' },
    { affiche: false, a: 'roy-gardien.1_aby-archer.12~marais', titre: '*12* archers ?', sansPop: true, pose: 0.8, duree: 4, resultat: 0.9, verdict: () => '12 : *RATÉ*' },
    { affiche: false, a: 'roy-gardien.1_aby-archer.20~marais', titre: '*20* archers ?', sansPop: true, pose: 0.8, duree: 4.5, resultat: 1, verdict: () => '20 : *PRESQUE…*' },
    { affiche: false, a: 'roy-gardien.1_aby-archer.35~marais', titre: '*35* archers !', sansPop: true, pose: 0.9, duree: 6, resultat: 2, verdict: (g, r) => g ? 'Il est *TOMBÉ* !\n' + r + ' survivants' : 'Même 35, *non* !' },
    { genre: 'carton', titre: 'Tu avais dit\n*combien* ?', centre: 'roy-gardien', appel: 'Le plus proche\nchoisit le *prochain duel*', duree: 2.8 } ] },
  { id: '03-les-7-geants', musique: 'rixe', suite: [
    { a: GEANTS + '~steppe', titre: '7 géants, 7 peuples\n*UN SEUL* survivant', question: 'Choisis ton *GÉANT* !', pose: 2.2, duree: 17, resultat: 2.8, apres: () => 'dernier debout' },
    { genre: 'carton', titre: 'Ton géant a fini\n*à quelle place* ?', centre: 'mec-titan', appel: 'Abonne-toi :\nla *revanche* arrive', duree: 2.8 } ] },
  { id: '04-kamikazes-contre-titans', musique: 'sable', suite: [
    { a: 'mec-titan.3_syn-kamikaze.74~casse', titre: '*74* plongeurs kamikazes\ncontre *3* titans', taille: 84, question: 'Mauvaise idée… *non* ?', duree: 14, resultat: 2.4 },
    { genre: 'carton', titre: 'UN survivant\nsur *74*.', centre: 'syn-kamikaze', appel: 'Rejoue-la toi-même :\ncherche *Rixe Nations*', duree: 3 } ] },
  { id: '05-guerre-des-sept-match-1', musique: 'bousculade', debutMusique: 12, suite: [
    { a: 'roy-chevalier.8+roy-arbaletrier.10_rep-raptor.7+rep-krok.4+rep-archer.6', titre: 'LA GUERRE DES *SEPT*\nROYAUME ou REPTILIENS ?', taille: 78, question: 'Vote *avant* la fin !', pose: 1.9, duree: 14, resultat: 2.6 },
    { genre: 'carton', titre: 'DEMAIN\n*match n° 2*', duel: ['mec-brute', 'syn-crocodile'], noms: ['HORDE\nMÉCANIQUE', 'SYNDICAT DES\nPROFONDEURS'], appel: 'Le peuple le plus voté\nreçoit un *renfort*', duree: 3.6 } ] },
  { id: '06-guerre-des-sept-match-2', musique: 'rixe', debutMusique: 14, suite: [
    { a: 'mec-brute.8+mec-soldat.11_syn-crocodile.5+syn-harpon.9+syn-crabe.4~casse', titre: 'LA GUERRE DES *SEPT*\nROBOTS ou CROCODILES ?', taille: 78, question: 'Vote *avant* la fin !', pose: 1.9, duree: 14, resultat: 2.6 },
    { genre: 'carton', titre: 'DEMAIN\n*match n° 3*', duel: ['aby-requin', 'pas-chien'], noms: ['PEUPLE DES\nABYSSES', 'COMPAGNIE\nPASSEPARTOUT'], appel: 'Le peuple le plus voté\nreçoit un *renfort*', duree: 3.6 } ] },
  { id: '07-mets-pause', musique: 'rouages', debutMusique: 4, suite: [
    { genre: 'pause', duree: 13, titre: 'METS *PAUSE*\nc\'est ton champion', peuples: ['militaires', 'reptiliens', 'royaume', 'abysses', 'mecanique', 'syndicat', 'passepartout'],
      couleurs: { militaires: '#2f6da3', reptiliens: '#a8452c', royaume: '#a85a7c', abysses: '#26888f', mecanique: '#6c747d', syndicat: '#3d7c47', passepartout: '#8f602f' },
      verbes: ['ton pouvoir : arriver en retard', 'ton pouvoir : manger le butin', 'ton pouvoir : ne jamais dormir', 'ton pouvoir : crier très fort', 'ton pouvoir : fuir avec style', 'ton pouvoir : tout réparer au scotch', 'ton pouvoir : gagner par accident', 'ton pouvoir : faire peur aux poules', 'ton pouvoir : 200 % de confiance', 'ton pouvoir : viser à côté'] },
    { genre: 'carton', titre: 'Tu as eu *qui* ?', centre: 'pas-flute', appel: 'Capture en commentaire.\nLe plus drôle passe *en vidéo*', duree: 3 } ] },
  { id: '09-un-seul-bon-choix', musique: 'bousculade', debutMusique: 20, suite: [
    { genre: 'carton', titre: 'Même prix.\n*UN SEUL* choix gagne', portes: [['roy-archer', '12 archers'], ['roy-chevalier', '4 chevaliers'], ['roy-gardien', '1 colosse']], appel: '12 guerriers sauriens arrivent.\n*Choisis vite !*', duree: 3.4 },
    { affiche: false, a: 'roy-archer.12_rep-saurien.12', titre: '*12 archers*', sansPop: true, pose: 0.6, duree: 3.6, resultat: 0.9, verdict: () => '*RATÉ*' },
    { affiche: false, a: 'roy-chevalier.4_rep-saurien.12', titre: '*4 chevaliers*', sansPop: true, pose: 0.6, duree: 4.4, resultat: 0.9, verdict: () => '*RATÉ*' },
    { affiche: false, a: 'roy-gardien.1_rep-saurien.12', titre: '*1 colosse*', sansPop: true, pose: 0.7, duree: 6.5, resultat: 2, verdict: (g) => g === 0 ? 'Seul contre 12.\n*GAGNÉ !*' : '*RATÉ* aussi !' },
    { genre: 'carton', titre: 'Tu avais choisi\n*quoi* ?', centre: 'rep-saurien', appel: 'Dis-le *honnêtement*', duree: 2.4 } ] },
  { id: '10-le-roi-est-encercle', musique: 'sable', debutMusique: 6, suite: [
    { a: 'roy-commandant.1+roy-chevalier.6_rep-raptor.16~automne', titre: 'Le chef et *6 chevaliers.*\n*16 raptors* arrivent.', taille: 80, question: 'Ils *tiennent* ou pas ?', pose: 1.7, duree: 15, resultat: 2.4 },
    { genre: 'carton', titre: 'Avec *17 raptors*,\nils perdent.', centre: 'rep-raptor', appel: '20 batailles, *20 défaites*.\nTu ajoutes qui pour les sauver ?', duree: 3.6 } ] },
  { id: '08-une-ville-en-20-secondes', musique: 'chaudron', suite: [
    { genre: 'ville', titre: 'Je *ne touche à rien.*\nMa ville se bâtit seule', taille: 84, sous: 'temps de jeu', duree: 19, minutes: 3.7, carte: 4, depart: 'camp', mode: 'economie' },
    { genre: 'carton', titre: 'Et si tu\nla *défendais* ?', centre: 'mil-genie', appel: 'Jeu *gratuit*, dans le navigateur.\nCherche *Rixe Nations*', duree: 3 } ] },
].map((s) => ({ adresse: ADRESSE, ...s }));
