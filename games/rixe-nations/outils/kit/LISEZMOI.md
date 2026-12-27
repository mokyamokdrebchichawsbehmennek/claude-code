# Le kit de communication

Tout se refabrique à partir des figurines du jeu et de ces scripts.

```
outils/kit/agrandir.sh <dossier img du jeu> figurines
python3 outils/kit/ombre.py figurines/devoreur.png figurines/militaires.png figurines/royaume.png figurines/syndicat.png
node outils/kit/visuels.js figurines sortie                       # logo, bannières, couvertures, publications, stories
node outils/kit/captures.js http://localhost:8765/index.html sortie/7-captures
node outils/kit/dossier.js figurines captures-jpg sortie/8-presse/dossier-de-presse.pdf
node outils/shorts/tourner.js bande-annonce sortie                # figurines servies dans up/ à côté du jeu
```

- `visuels.js <figurines> <sortie> tournoi` ne refait que les visuels dont le nom contient « tournoi ».
- Les figurines en grand viennent aussi de `HAUTEUR=640 SORTIE=dossier python3 outils/figurines/refaire.py <img> <clés>` ; `dore.py` fait le chevalier
  du Pack Fondateur.
- Chaque partenaire inscrit dans `site/reglages.js` reçoit sa story `10-partenaires/codes/<CODE>-story.png`.
- Couleurs : violet `#5B32B4`, jaune `#FFD45C`, corail `#FF5B3A`, encre `#21182F`. Polices : Lilita One et Nunito (OFL).
- Les captures montrent le vrai jeu, interface comprise. La bande-annonce ne contient que des scènes du jeu et des cartons.
