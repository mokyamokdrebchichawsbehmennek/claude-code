---
name: createur-de-jeux
description: Crée ou améliore un jeu pour navigateur et téléphone à partir du moteur de l'Atelier de jeux (rallye, combat aérien, bataille) et des leçons tirées de Rixe Nations, Luciole et Phare. À utiliser quand on demande un nouveau jeu, un simulateur, un mini-jeu viral, un défi quotidien, ou d'améliorer, équilibrer, tester ou publier un jeu existant.
---

# Créateur de jeux

Point de départ : `games/atelier-de-jeux/`. Lire son `README.md`, puis `moteur.js` et le jeu le plus proche de la demande.

## Méthode

1. **Une phrase.** Ce que le joueur fait, ce qu'il risque, ce qu'il voudra montrer. Si la demande est claire, commencer sans poser de question.
2. **La simulation d'abord.** Écrire `cree(r, graine)` et `ia(sim)` sans toucher au DOM ni à Three.js. Un nouveau jeu est un fichier `jeux/<id>.js` qui appelle `Atelier.jeu({...})`, ajouté dans `index.html` et `outils/essais.js`.
3. **Mesurer avant de dessiner.** Rejouer des parties entières dans Node : elles finissent, se répètent à l'identique, et le niveau facile est gagnable.
4. **Afficher.** `vue(sim, canvas)` lit la simulation et ne la modifie jamais.
5. **Regarder.** Captures en 360 px de large et en 1100 px, à l'accueil, en jeu et à la fin. Corriger ce qu'on voit, pas ce qu'on suppose.
6. **Livrer.** Essais verts, notice à jour, artefact publié, travail enregistré sur la branche.

## Leçons à respecter

**Jeu**
- Des choix sans bonne réponse évidente, dont l'effet se voit. Montrer ce qui attend le joueur (éclaireurs, copilote) avant qu'il choisisse.
- Une partie courte (1 à 3 minutes), rejouable tout de suite. L'objectif chiffré vient de l'ordinateur : le pilote automatique fixe le temps ou le score à battre.
- Bouton « Jouer » visible sans défiler ; les réglages avancés viennent après.
- Un nouveau jeu apprend sa règle en jouant, en une ligne d'aide, pas en un mur de texte.

**Justice**
- Pas fixe, hasard à graine, jamais `Math.random()` dans la simulation (réservé aux effets).
- Mêler les camps dans les tableaux et alterner l'ordre de passage : sinon le premier servi gagne.
- Toute règle vaut pour les deux camps. Tester des armées en miroir : environ la moitié de victoires sur 60 parties ou plus. Cet essai a révélé deux règles appliquées à un seul camp.
- Changer un prix ou une unité oblige à recompter l'équilibre et les défis.

**Téléphone**
- L'action d'abord : boutons sous les pouces, 44 px au minimum, bandeau d'une ligne, marges `safe-area`.
- Capturer le pointeur sur chaque bouton, vider les touches quand la page perd le focus, mettre en pause quand elle est cachée.
- Le son démarre sur un geste. `localStorage` toujours dans un `try`, jamais indispensable.

**Vitesse**
- Rien n'est créé pendant la partie : tableaux typés, réserves de particules, `InstancedMesh` (un appel de dessin par type de figurine).
- Grille de voisinage pour la foule ; cibles recherchées à tour de rôle, pas toutes au même pas.
- Pas de filtre à chaque image. Qualité qui baisse seule si l'appareil peine, sans remonter.

**Image**
- Une direction artistique écrite, une lumière, une palette. Ce qui bouge est dessiné par le code.
- Une trace derrière un objet rapide est un ruban (`V.rubans.suit`), pas une suite de particules : à grande vitesse, elles forment un chapelet de boules.
- Vérifier chaque image dans le jeu, à côté des autres. Pièges déjà vus : damier de transparence dessiné dans l'image, silhouettes à contre-jour, têtes ou membres en double sur les images générées.
- Respecter « mouvements réduits » : pas de secousse, pas de roulis, pas de caméra qui tourne.
- Noter chaque image, police ou son repris dans un fichier de crédits, avec sa licence.

- Demander un effet par son nom technique, jamais « plus beau » : bruit d'érosion (montagnes), matières physiques, vagues calculées, diffusion atmosphérique, nuages en volume, flou de mouvement et étalonnage. Tout est prêt dans `image.js` ; un jeu l'obtient par `A.scene(canvas, { ..., air: {...}, nuages: {...}, flou })`.
- Après un changement d'image, vérifier que l'on distingue toujours la route, les cibles et les textes. Figer la partie avant la capture : sans joueur, la voiture sort de la route.

- Ville, route mouillée, enseignes : voir `cite()` dans `jeux/rallye.js`, les matières `facade` et `mouille`, l'option `miroir: true` (sol plat à y = 0) et `air.allume`. Styles dessinés : `A.image.style`, de 0 à 9 ; un style peut devenir l'identité d'un jeu.

**Portails (CrazyGames…)**
- Langue anglaise, premier geste appris en jouant, moins de 20 Mo, aucun lien ni publicité extérieurs. `outils/portail.js` fabrique l'archive, `outils/couvertures.js` les images.
- Publicités (règles de CrazyGames) : jamais pendant l'action ni sur un bouton de menu ; son coupé seulement quand la vidéo démarre ; le jeu repart toujours, vidéo ou non ; récompense seulement si la vidéo est finie ; « refuser » aussi visible que « accepter » ; pas d'offre à chaque défaite ; jamais deux propositions entre deux parties. `sim.ranime()` suffit à brancher un jeu, `outils/controle.js` vérifie le reste.
- Un clic au plus avant de jouer, texte d'au moins 11 px, pas de bouton plein écran, pas de lien vers d'autres jeux, contenu adapté dès 12 ans.
- Ne cocher une exigence que si elle est vraie : une partie complète par une autre personne et un essai sur un vrai téléphone ne se remplacent pas par un essai automatique.

**Viralité**
- Une partie tient dans un code court (`rallye-42-1-0-0-1-0`), avec un défi du jour identique pour tous.
- Le résultat se copie en une ligne, sans dévoiler la solution.
- Chercher le moment qui se comprend en trois secondes sans le son. Ne jamais truquer une partie montrée en vidéo.
- S'inspirer d'une mécanique, jamais du nom, des images ou des niveaux d'un autre jeu. Idées prêtes : `games/atelier-de-jeux/idees.js`.
- Pas de coffres payants ni de fausse urgence.

## Publier

Dans un artefact, seuls les liens `#nom` avec lettres, chiffres et tirets passent. Pas de téléchargement ni de partage natif : proposer « Copier ». Servir Three.js depuis `lib/`, sans dépendre d'un autre site. Publier tous les fichiers du dossier sauf `outils/` et `README.md`.

## Honnêteté

Dire ce qui a été essayé et ce qui ne l'a pas été. Le navigateur de test n'a pas de carte graphique : la fluidité se juge sur un vrai téléphone.
