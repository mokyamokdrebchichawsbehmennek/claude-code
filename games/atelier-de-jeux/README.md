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
```

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `moteur.js` | Hasard à graine, codes, défi du jour, parties sans image, puis affichage, particules, son, qualité adaptative |
| `jeux/*.js` | Un jeu par fichier : `cree` (règles), `ia` (pilote automatique), `vue` (affichage) |
| `page.js` | Accueil, commandes, boucle, fin de partie |
| `idees.js` | Dix idées de jeux et leurs sources |
| `lib/three.min.js` | Three.js r128, licence MIT (`lib/three-LICENSE.txt`) |

Polices Saira et Saira Condensed (OFL), chargées depuis Google Fonts ; sans réseau, le jeu utilise celles de l'appareil.

## Ajouter un jeu

Copier la forme de `jeux/ciel.js` : `Atelier.jeu({ id, nom, phrase, pas, manette, reglages, boutons, aide, cree, ia, vue })`. L'ajouter dans `index.html` et `outils/essais.js`.
La méthode complète est dans `.claude/skills/createur-de-jeux/SKILL.md`.
Changer l'ordre des réglages ou de leurs choix casse les codes déjà partagés : ajouter à la fin.

## À savoir

- Sans donner d'ordre, l'armée « Mur » perd le plus souvent face à la poudre (époques 1 et 2).
- La fluidité a été vérifiée côté calcul (moins de 2 ms par pas pour 1 700 soldats sur la machine d'essai), pas sur un vrai téléphone.
