# Atelier de jeux

Trois simulateurs en 3D réglables, sur un moteur commun, pour téléphone et ordinateur. Aucun serveur, aucune étape de fabrication.

- **Rallye** : spéciales tirées d'une graine, copilote (chiffre et voix si l'appareil en a une), fantôme et temps de référence de l'ordinateur.
- **Combat aérien** : 1917, 1944 ou jets, vagues d'ennemis, ailiers, vrille, missiles.
- **Bataille** : Antiquité, Napoléon ou XXe siècle, jusqu'à 2 000 soldats, moral, ordres, renforts d'artillerie.

Chaque partie se résume à un code (`ciel-9-2-1-0-0-0`) qui s'ouvre aussi par l'adresse (`index.html#ciel-9-2-1-0-0-0`). Un défi change chaque jour.

## Lancer et essayer

```
python3 -m http.server 8799                 # puis ouvrir http://localhost:8799/
node outils/essais.js                       # parties entières sans image, quatre à la fois
node outils/equilibre.js 0                  # victoires de chaque armée, par époque (0, 1, 2)
node outils/navigateur.js                   # clavier, doigt, pause, fin, codes (Playwright)
node outils/portail.js ace-epochs           # archive pour CrazyGames ; s'arrête si un texte n'est pas traduit
node outils/controle.js ace-epochs          # contrôle qualité complet : ACCEPTÉ ou REFUSÉ
node outils/video.js ace-epochs             # vidéo de présentation, vraie partie, 15 à 20 s (ESSAI=1 pour choisir les plans)
node outils/couvertures.js <adresse> <sortie> paysage|portrait|carre   # Ace Epochs
node outils/couvertures-medina.js <dossier fabriqué> <sortie> paysage|portrait|carre
```

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `moteur.js` | Hasard à graine, codes, défi du jour, parties sans image, puis affichage, particules, son, qualité adaptative |
| `jeux/*.js` | Un jeu par fichier : `cree` (règles), `ia` (pilote automatique), `vue` (affichage) |
| `image.js` | Image « cinéma » : ciel par diffusion, matières physiques, mer, nuages en volume, flou, étalonnage. Le relief érodé est dans `jeux/ciel.js` |
| `portail/` | Version CrazyGames en anglais, « Ace Epochs » : missions, traductions, liaison avec leur SDK |
| `jeux/medina.js`, `jeux/medina-vue.js` | Medina Express (anglais) : règles, puis image. Seulement en version portail, pas dans l'accueil de l'Atelier |
| `jeux/boules.js`, `jeux/boules-vue.js` | Wild Boules (anglais) : pétanque et boules spéciales. Seulement en version portail |
| `jeux/armees.js`, `jeux/armees-pairs.js`, `jeux/armees-vue.js` | Odd Armies (anglais) : pronostics de mêlées. La table d'équilibre est écrite par `outils/equilibre-armees.js` : la relancer après tout changement de force |
| `page.js` | Accueil, commandes, boucle, fin de partie |
| `idees.js` | Dix idées de jeux et leurs sources |
| `lib/three.min.js` | Three.js r128, licence MIT (`lib/three-LICENSE.txt`) |

Polices Saira et Saira Condensed (OFL), dans `polices/`.

## Publicités du portail

Tout est prêt et éteint. Mettre `"pubs": true` dans `portail/jeux/<jeu>.json` et refabriquer l'archive **le jour où CrazyGames accepte la version complète**, pas avant : pendant la phase de test, elles sont coupées.
Une vidéo peut passer entre deux parties ; après une défaite, « Continue » propose une vidéo pour reprendre, au plus toutes les trois minutes. Un jeu l'obtient en définissant `sim.ranime()`.

## Ajouter un jeu

Un jeu peut aussi lire un geste sur toute la vue (`geste`), proposer un choix entre deux manches (`sim.choix`) et changer le texte de ses boutons (`sim.libelles`) : voir `jeux/boules.js`.

Copier la forme de `jeux/ciel.js` : `Atelier.jeu({ id, nom, phrase, pas, manette, reglages, boutons, aide, cree, ia, vue })`. L'ajouter dans `index.html` et `outils/essais.js`.
La méthode complète est dans `.claude/skills/createur-de-jeux/SKILL.md`.
Changer l'ordre des réglages ou de leurs choix casse les codes déjà partagés : ajouter à la fin.

## Styles et ville

« Style », à l'accueil, redessine l'image : 3D cinéma, pixel art, croquis, aquarelle, bande dessinée, papier découpé, pâte à modeler, briques, rétro 8 bits, facettes. Le rallye a une ville : immeubles répétés, briques et rouille, reflets de la route, néons, faisceaux.
La fabrication automatique des jeux est décrite dans `games/usine/CONSIGNES.md`.

## À savoir

- L'image « cinéma » baisse seule par paliers si l'appareil peine ; « Légère » se choisit à l'accueil. Les règles et les codes sont les mêmes.
- Sans donner d'ordre, l'armée « Mur » perd le plus souvent face à la poudre (époques 1 et 2).
- La fluidité a été vérifiée côté calcul (moins de 2 ms par pas pour 1 700 soldats sur la machine d'essai), pas sur un vrai téléphone.
