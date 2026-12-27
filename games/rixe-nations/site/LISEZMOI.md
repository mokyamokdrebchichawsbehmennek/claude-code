# Le site de Rixe Nations

Une page, sans serveur ni cookie : quiz « Quel peuple es-tu ? » avec image à partager, affiches de l'Arène, tournoi, peuples.

- Tout ce qui change est dans `reglages.js` : comptes, résultats du tournoi, mentions légales.
- `partenaires.html` : le programme des Sept Capitaines (codes, calculateur, règles, candidature). Partenaires et boutique : `reglages.js`.
  Un lien `…/#code-LEA` affiche le nom du créateur et fait suivre son code vers le jeu et la boutique.
- `presse.html` : fiche, bande-annonce, captures et dossier à télécharger (`presse.zip`, fabriqué par `paquet.sh` à partir du kit).
- `outils/paquet.sh <dossier img du jeu> <sortie> <dossier presse>` fabrique `rixe-nations-site.zip` (le site avec le jeu dans `jeu/`) et
  `rixe-nations-itch.zip` (le jeu seul).
- Les pourcentages des affiches viennent de 100 batailles simulées (`film.cent`, voir `outils/shorts/LISEZMOI.md`) : les recompter si
  l'équilibrage du jeu change.
- Polices : Lilita One et Nunito (OFL), servies par le site lui-même.
