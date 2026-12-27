# Figurines retouchées

`refaire.py` contient une recette par figurine (image de départ, corrections, socle) ; `appliquer.py` branche les images dans `unites.json`.

```
python3 outils/figurines/refaire.py <dossier img du jeu> [clés…]     # écrit img/bibliotheque/retouches/
python3 outils/figurines/appliquer.py                                 # image et hauteur à l'écran, rien d'autre
```

Il faut Python avec numpy, Pillow et OpenCV, et ffmpeg (agrandissement xBR). Les anciens dessins à plat sont gardés dans `img/anciens/`.
Attention : un tir part du bout de l'arme dessinée. Changer une image peut déplacer un peu les cotes de l'Arène ; les recompter avec `film.cent`.

Encore à plat ou peu détaillés : les habitants (`img/vie/`), quelques bâtiments (`img/batiments/*.svg`), l'icône des ressources.

Les images de `rep-batisseur` et `rep-general` viennent maintenant de `outils/images/duo.py` : ne pas les refaire avec `refaire.py`.
