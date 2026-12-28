# Rixe Nations

Jeu de stratégie en temps réel jouable dans le navigateur (téléphone et ordinateur).

- `index.html` : tout le code du jeu.
- `unites.json` : les données (unités, bâtiments, économie, IA, cartes).
- Les images (`img/…`) sont publiées avec l'artefact « Escarmouche », qui est la version jouable ;
  seules les images reprises de banques libres sont aussi dans ce dépôt (voir `CREDITS.md`).

- `UNIVERS.md` : la bible de l'univers (thèse, lois de l'Escale, chronologie, peuples, panthéon,
  direction artistique).
- `ETUDE-SUCCES.md` : pourquoi les grands jeux de stratégie marchent, critères par génération
  et facteurs de succès prévus pour 2026–2040.
- `GRAPHISMES-ET-CARTES.md` : la méthode pour les images (design system, formats, filières, sources libres)
  et pour les cartes (Atelier, règles d'équité, couche peinte).
- `CREDITS.md` : les images reprises de banques libres et leur licence.

## Derniers changements

### Images redessinées

- 25 bâtiments, 5 figurines, 3 gisements, 3 rochers, 5 tas de ressources, 5 icônes, 24 habitants et animaux : `outils/images/LISEZMOI.md`.
- Restes de damier gris et blanc effacés sur 45 figurines, choisis à l'œil (`outils/images/nettoie.py`).
- Le sol rocheux ne vire plus au violet : une texture dont la couleur est trop éloignée de la teinte voulue garde seulement son grain (`solTile`).
- Les combats donnent les mêmes résultats qu'avant : les figurines gardent la taille de leur image.

### Coups reçus redessinés

- Les impacts (lame, griffes, choc, balle) sont dessinés au trait par `drawImpact`, sans image : l'ancienne image du coup d'épée contenait un
  faux fond transparent en damier gris et blanc.
- Une cible touchée se teinte par à-coups (rouge pour la chair, ambre pour le métal et la pierre) et recule un peu, au lieu de devenir blanche.
  Le socle garde ses couleurs. Avec « mouvements calmes », la teinte est plus légère et le recul disparaît.
- Les figurines tombées sont assombries une fois par image, sans filtre à chaque image : environ deux fois moins de calcul dans une grosse mêlée.
- Rien ne change dans les combats : mêmes graines, mêmes résultats.

### Défi du jour, codes de créateurs, figurines refaites

- **Défi du jour** : la même armée à battre pour tout le monde, trois essais, un budget. Résultat à partager en carrés (`#/jour`). Les étoiles
  se comparent à la meilleure armée trouvée par l'ordinateur (`outils/defis/calculer.js`, 92 jours calculés ; à refaire si un prix change).
- **Le pari voyage** : un lien de défi porte le pari de la personne qui l'envoie (`~p1`).
- **Codes de créateurs** (`~c-LEA`) : la bannière du créateur s'affiche, et le code suit chaque défi partagé. Partenaires et boutique se règlent
  dans `site/reglages.js`. Un code reçu par lien n'est pas enregistré dans l'appareil.
- **Pack Fondateur** : un code débloque un filet doré et une couronne pour les géants. Décor seulement. Le jeu ne contient que l'empreinte du code.
- **101 figurines refaites** (`img/bibliotheque/retouches/`, recettes dans `outils/figurines/`) : dessins à plat remplacés, têtes coupées
  refermées, faux fond en damier effacé, socles peints pour le Syndicat (eau) et Passepartout (ferraille). Seules l'image et la hauteur à
  l'écran changent.

### Arène, shorts et site

- **Mode Arène** (menu principal) : deux armées composées librement, un pari, un combat sans base ni économie. « Défier un ami » donne un
  lien (`#/arene/roy-chevalier.8_rep-raptor.12~neige`) qui ouvre la même affiche ; on peut aussi coller un défi reçu.
- Le combat avance par pas fixe d'un soixantième de seconde, avec une disposition et un ordre de passage neutres : les chances sont les
  mêmes sur tous les écrans et pour les deux camps (vérifié sur des batailles miroir).
- **Usine à shorts** : `outils/shorts/` filme de vraies batailles en vidéos verticales, avec titres, musique et bruitages.
- **Kit de communication** : `outils/kit/` fabrique logo, bannières, couvertures, publications, stories, captures et dossier de presse.
- **Site** : `site/`, une page avec quiz et image à partager, affiches, tournoi, et une page Presse avec la bande-annonce. `outils/paquet.sh` prépare les archives à mettre en ligne.
- Un géant touché sans arrêt ne clignote presque plus.
- À savoir : à valeur égale, les armées des Militaires et des Reptiliens perdent souvent contre les cinq autres peuples. Les prix sont à revoir.

### Téléphone : la carte d'abord

- Sur un écran de 360 × 700, la carte occupe environ 77 % de l'écran en jeu (24 % avant) ; en paysage, environ 67 % (2 % avant).
- Ressources sur une ligne, boutons ronds pour le menu et le miracle, barre de six onglets. Un toucher ouvre un panneau,
  un second le referme. En paysage, les onglets passent à droite et le panneau s'ouvre à côté.
- **Appui long** : sélectionne les unités autour du doigt ; en glissant ensuite, on les encadre.
- Unités choisies : Attaquer, Repli, Garder, Stop sous le pouce. Conseil en une ligne, qu'on peut écarter.
- Bouton plein écran quand le navigateur l'autorise. Menus en deux colonnes, bouton « Lancer » toujours visible.

### Musique originale « Conte »

- 14 morceaux composés pour le jeu : flûtes, ukulélé, marimba, kalimba, pizzicatos, accordéon, percussions à main.
  Plusieurs reprennent le même petit thème, celui de l'Escale.
- C'est le style par défaut ; les 14 morceaux « Médiéval » restent au choix (Confort de jeu).
- Partitions et rendu : `outils/musique/` (Python, numpy, ffmpeg ; à lancer à côté de clones de VCSL et VSCO-2-CE :
  `ins.py` prépare les instruments, `pieces.py` joue les morceaux, `harm.py` contrôle l'harmonie).

### Musique

- **14 morceaux** libres (CC0) dans `son/musique/`, qui suivent la partie : accueil, paix, combat, présage, Dévoreur,
  victoire, défaite. Chaque terre a ses airs ; le désert a aussi son thème de bataille.
- Les morceaux s'enchaînent en fondu. Le combat s'installe après environ 1,5 s d'échanges et retombe en 15 s.
- **Réglage** : coupée, douce ou forte (accueil, préparation, menu, touche M), gardé d'une partie à l'autre.
  Coupée d'office si le téléphone est en économie de données.
- Lecture en flux : un morceau (0,3 à 2,4 Mo) n'est téléchargé que lorsqu'il sert.

### Grandes cartes, intendant, recrutement, jeu plus simple

- **Sept nouvelles cartes** : Plaine des sources, Marais de la Couvée, Casse des mondes, Col de Givre et Côte des
  mirages (3600 × 1944), Val Roux (4800 × 2592) et la petite Clairière du Chroniqueur pour l'apprentissage.
  Les trois cartes d'origine restent, marquées « (ancienne) ».
  - Le terrain est peint par le jeu : sols mélangés, relief ombré, rivières et gués, falaises, forêts de saison,
    lieux remarquables et routes. De 8 à 10 points à capturer sur les grandes cartes.
  - L'Atelier gagne trois tailles de monde, sept sols, les falaises et les lieux.
- **Intendant** (onglet Bâtir) : les génies bâtissent, réparent, remplacent leurs pertes et étendent le territoire seuls.
  Cinq réglages : Équilibre, Économie, Armée, Défense, Arrêté. Une réserve reste toujours pour recruter.
- **Production** : population 110, 150 puis 200 (70, 95, 120 avant) ; deux chaînes par bâtiment, trois dès l'âge II ;
  files de 20 ; lots ×1, ×5, ×10 ; logements, extraction et stock de départ augmentés.
- **Onglet Recruter** : toutes les unités au même endroit, envoyées au bâtiment le moins occupé, et « Armée équilibrée ×10 ».
- **Plus simple** : bouton « Partie rapide », réglages avancés repliés, ligne « Conseil » qui propose et fait la prochaine
  bonne action, boutons Attaquer et Défendre, ordres rares rangés sous « Plus d'ordres ».
- **IA** : ses vagues grossissent peu à peu au lieu d'arriver d'un bloc, et son camp s'agrandit avec le temps.
- **Compatibilité** : anciennes sauvegardes et anciens codes de carte se chargent toujours.

### Les six priorités de l'étude, jouables

- **Apprendre à jouer** (accueil, environ 5 minutes) : une vraie partie guidée par le Chroniqueur, en huit étapes.
  On y apprend à regarder, choisir, ordonner, trouver un génie, bâtir, recruter, ouvrir le Monde et repousser
  trois rejetons de la Faille. Pendant l'apprentissage : ni vagues, ni événements, ni Bête.
  À la fin, on continue la partie ou on revient à l'accueil.
- **Coop à deux en ligne** (accueil, version publiée) : deux chefs commandent la même nation contre l'IA,
  les voisins et la Bête.
  - L'hôte fait foi ; l'invité envoie ses ordres : déplacer, attaquer, bâtir, recruter.
  - L'état réel revient trois fois par seconde, compressé.
  - Cadre de vue de l'allié sur la minicarte ; salle ouverte par un code à cinq signes.
- **Palabre libre** (choix « Parler librement » en parlementant) : on écrit ce qu'on veut au chef, joué par
  Claude dans sa voix.
  - Ses humeurs pèsent sur la relation, dans des bornes fixées par le jeu : au plus +12 ou −20 par audience,
    une seule trêve arrachée par la parole, un présent ou un renseignement.
  - Cinq répliques par audience.
- **Atelier des cartes** (accueil) : générer une carte par graine, la retoucher au pinceau (eau, rochers, ruines,
  bosquets, gisements, base), lire le rapport d'équité (chemins ouverts, ressources justes), jouer.
  - Partage par code `RIXE1.…` ou par la galerie des joueurs.
  - Export d'un calque à repeindre et import d'un fond peint.
  - Quatre sols : prairie, steppe, neige, cendres.
- **Confort de jeu** (accueil et préparation) : texte plus grand, couleurs pour daltoniens (palette Okabe-Ito,
  socles en pointillés pour les autres camps), animations calmes, vitesse « Lente ».
- **Carte de fin à partager** : une image 1200 × 630, avec carte, nations, dieu, chiffres, courbe de force et épilogue.

### Graphismes

- Effets d'après le design system : balles traçantes, flèches empennées, dards de venin, obus fumants,
  étincelles sur les armures, éclats sur les bâtiments, apparition des unités, reflets sur l'eau,
  ombres de nuages, vignette. Tout respecte « animations calmes ».
- Deux bâtiments d'économie repeints à partir d'un pack libre (CC0), harmonisés à l'encre du jeu :
  Habitations des Militaires et Mare à larves des Reptiliens.

### Chroniques de l'Escale

- **Codex** (bouton « Chroniques de l'Escale » à l'accueil et dans le menu) : 28 pages en cinq onglets
  (monde, peuples, dieux, lieux, bestiaire), débloquées en jouant et gardées d'une partie à l'autre.
- **Un secret** : la dernière page ne s'ouvre qu'après avoir vaincu le Dévoreur.
- **Couleurs** : le violet est réservé à la Faille ; Mordax passe à l'argent et le Royaume au rose.

### Histoire et identité (inspiré des jeux à classes et à dieux, tout est original)

- **Le monde** : depuis la Fracture, des portails arrachent des peuples à leurs mondes. Sept dieux, les Sept,
  se disputent leur foi ; sous la terre, la Faille attend son heure. Texte d'accueil, onglet d'aide « Histoire »
  et épilogue de fin de partie.
- **Dieu protecteur** (choisi dans « Préparer la bataille ») : chaque dieu est une voie, avec un bonus permanent
  et un miracle payé en **ferveur** (bouton sous Menu). Aurel (bâtisseurs), Brannoc (guerriers), Ilyse (soigneurs),
  Vesper (archers), Mordax (ombres), Orlo (horlogers), Dame Pile (joueurs). L'adversaire prie un autre dieu et
  lance son miracle pendant ses assauts.
- **Dialogues** : les chefs de chaque peuple parlent (portrait, nom, réplique) : défis, assauts, retraites,
  alliances, union contre la Bête.
- **Événements aléatoires** (cartes à choix, certains au d20) : étoiles filantes, caravane, réfugiés, déserteurs,
  fête des moissons, prophète, filon, sécheresse, duel de champions, fièvre, sanctuaire.
- **Sommets** (toutes les 5 min) : les nations votent une motion (trêve sacrée, sanctions contre l'agresseur,
  libre-échange, réarmement, pacte contre la Faille). Voter, faire campagne ou s'abstenir.
- **Parlementer** (onglet Monde) : flatter, offrir, menacer un voisin ; proposer une trêve, provoquer ou sonder l'adversaire.
- **La Faille et le Dévoreur** : vers la 10e minute, un monstre sort de terre, engendre des rejetons et marche sur
  le QG le plus proche. Les peuples appellent à l'**union** : la rejoindre suspend toute guerre et partage la vision ;
  refuser permet de frapper un ennemi distrait, au prix de la réputation. La relique revient au camp qui frappe le plus fort.

### Avant

- **Vétérans** : une unité qui abat 2, 5 puis 10 ennemis monte en grade (chevrons dorés),
  avec plus de dégâts et de PV. Le grade survit à une évacuation par l'escouade de secours
  et aux sauvegardes.
- **Production en boucle** : le bouton « ↻ Boucle » d'un bâtiment remet en file chaque unité
  sortie, dès que les ressources et le logement le permettent.
- **Alerte de vague** : le bandeau d'objectif signale la vague en préparation et l'assaut en cours.
- **Nom de l'adversaire** : les messages citent la nation réellement affrontée (ils disaient
  toujours « Reptiliens », même en jouant les Reptiliens).
- **Population** : les policiers et miliciens des refuges ne bloquent plus la sortie des unités.
