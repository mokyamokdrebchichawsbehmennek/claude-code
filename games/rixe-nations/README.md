# Rixe Nations

Jeu de stratégie en temps réel jouable dans le navigateur (téléphone et ordinateur).

- `index.html` : tout le code du jeu.
- `unites.json` : les données (unités, bâtiments, économie, IA, cartes).
- Les images (`img/…`) ne sont pas dans ce dépôt : elles sont publiées avec l'artefact
  « Escarmouche », qui est la version jouable.

## Derniers changements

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
