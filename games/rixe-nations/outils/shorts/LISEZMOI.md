# L'usine à shorts

Des vidéos verticales (1080 × 1920, 30 images par seconde) filmées dans le vrai jeu, sans montage à la main.

```
node outils/shorts/tourner.js 01-devoreur-100-chevaliers sortie http://localhost:8765/index.html
node outils/shorts/tourner.js tous sortie
APERCU=45 node outils/shorts/tourner.js …     # garde aussi une image sur 45 pour relire
```

Il faut : le jeu servi en local avec ses images, Playwright, ffmpeg, Python avec numpy. Compter une à deux minutes par vidéo.

| Fichier | Rôle |
| --- | --- |
| `scenarios.js` | Les vidéos : affiches, titres, durées, musique. `ADRESSE` incruste l'adresse du site partout. |
| `film.js` | Le studio, dans la page du jeu : avance la bataille image par image et dessine les titres. |
| `tourner.js` | Lance le navigateur, récupère les images, appelle ffmpeg. |
| `mixer.py` | Musique du jeu et bruits calés sur chaque tir, choc et chute. |
| `bruits/` | Petits sons tirés de VCSL et VSCO 2 CE (CC0). `lilita-one.woff2` : police Lilita One (OFL). |

## Régler une affiche

Une affiche est un texte du mode Arène : `roy-gardien.1_aby-archer.27~marais` (unité.nombre, `+` dans un camp, `_` entre les camps,
`~` puis le terrain). Le même texte ouvre la bataille dans le jeu : `index.html#/arene/roy-gardien.1_aby-archer.27~marais`.

Dans la console du jeu, `__escarmouche.film.cent('roy-gardien.1_aby-archer.27~marais', 100)` rejoue la bataille 100 fois
sans image et compte les victoires. Viser entre 35 et 65 pour un vote, ou 0 et 100 pour une démonstration.

Règle : la bataille filmée est la première tirée (`graine: 1`). On ne choisit pas la fin, on ne la truque pas ; si la vidéo est
accélérée, c'est écrit à l'écran.
