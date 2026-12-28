// Les jeux de la salle. Pour en ajouter un : une entrée ici, une image dans img/, une ligne dans rassembler.sh.
// page : fichier du jeu dans jeux/ ; lien : jeu publié ailleurs ; ancre : endroit où l'ouvrir ; defi : a un défi du jour.
window.JEUX = [
  { id: 'rixe-nations', nom: 'Rixe Nations', genre: 'Stratégie en temps réel', c: '#5b32b4', lien: 'https://claude.ai/artifact/USFw4BShji9TueXHxUziiX',
    t: 'Sept peuples échoués sur la même terre. Récolte, bâtis, négocie, puis va raser le QG d’en face.' },
  { id: 'phare', nom: 'Phare', genre: 'Puzzle', c: '#16255a', page: 'phare', defi: true,
    t: 'Pose les blocs, efface les lignes. Le défi du jour se termine par un quiz.' },
  { id: 'luciole', nom: 'Luciole', genre: 'Arcade', c: '#1f4a34', page: 'luciole',
    t: 'Ta lumière baisse à chaque seconde. Bois le nectar et fuis les yeux rouges.' },
  { id: 'rallye', nom: 'Rallye', genre: 'Course en 3D', c: '#c22318', page: 'atelier-de-jeux', ancre: 'rallye',
    t: 'Une spéciale, un copilote qui annonce les virages, un chrono à battre.' },
  { id: 'ciel', nom: 'Combat aérien', genre: 'Simulateur en 3D', c: '#1b679c', page: 'atelier-de-jeux', ancre: 'ciel',
    t: '1917, 1944 ou jets. Des vagues d’ennemis, et tes ailiers à côté de toi.' },
  { id: 'bataille', nom: 'Bataille', genre: 'Tactique en 3D', c: '#4f6b1e', page: 'atelier-de-jeux', ancre: 'bataille',
    t: 'Jusqu’à 2 000 soldats sur trois époques. Tes ordres, leur moral.' },
];
// Les défis qui changent chaque jour. L'Atelier en tire un seul par jour parmi ses trois jeux.
window.DEFIS = [
  { id: 'phare', nom: 'Phare', t: 'La même grille pour tous, puis le quiz.' },
  { id: 'atelier', nom: 'Atelier', page: 'atelier-de-jeux', t: 'Rallye, ciel ou bataille : le jour décide.' },
  { id: 'rixe-nations', nom: 'Rixe Nations', t: 'Une armée à battre, trois essais, un budget.' },
];
