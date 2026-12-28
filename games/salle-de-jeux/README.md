# Salle de jeux

Une page qui réunit les jeux de navigateur : une borne par jeu, les défis du jour, les records et un comparatif.

```
python3 -m http.server 8799     # depuis ce dossier, puis http://localhost:8799/
bash rassembler.sh              # reprend la dernière version poussée de chaque jeu
```

| Fichier | Rôle |
| --- | --- |
| `index.html` | La salle : bornes, défis cochés, jeu ouvert en plein écran (`#phare`, `#phare-defi`) |
| `jeux.js` | La liste des jeux et des défis |
| `pont.js` | Ajouté à chaque jeu : ouvre le défi ou le bon simulateur, transmet le record |
| `jeux/` | Copies produites par `rassembler.sh`, avec leurs versions dans `VERSIONS.txt`. **Ne pas modifier ici** |
| `prive.js` | Facultatif et non versionné : section « En chantier » pour les projets de dépôts privés |

Rixe Nations pèse plus de 500 fichiers : sa borne ouvre la version publiée au lieu d'une copie.
Sans `prive.js`, le navigateur signale un fichier manquant ; la page fonctionne quand même.
