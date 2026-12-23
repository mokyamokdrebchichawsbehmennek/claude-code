# Graphismes et création de cartes : la méthode

Ce guide répond à une question : **quelle est la meilleure façon de travailler les graphismes et les cartes
de Rixe Nations**, pour une petite équipe, sans moteur lourd, en gardant une identité forte ?

En résumé :

1. **Une seule direction artistique écrite** : le design system « Rixe Nations », avec des figurines
   peintes sur socle rond, un contour d'encre et une lumière venue du haut à gauche. Toute image passe par elle.
2. **Ce qui bouge est dessiné par le code** : tirs, flèches, éclats, eau, ombres de nuages.
   Ce qui ne bouge pas est peint, par un artiste, une IA retouchée ou une banque libre harmonisée.
3. **Les cartes sont des données, pas des images** : on les règle dans l'Atelier des cartes, le jeu
   vérifie l'équité, et un peintre peut ensuite habiller le fond d'une couche peinte.

---

## 1. Les règles de l'image (design system)

| Règle | Valeur |
| --- | --- |
| Encre (contours, ombres dures) | `#1b1410`, de 2 à 3 px à l'échelle du jeu |
| Lumière | en haut à gauche ; ombre portée en bas à droite |
| Socle | rond ou rocheux, toujours visible sous la figurine |
| Couleurs de camp | joueur `#4a9de0`, adversaire `#e0603f`, Royaume `#ec8fb4` |
| Violet | réservé à la Faille et au Dévoreur |
| Effets | tir militaire `#ffd36b`, venin `#8dff5a`, magie `#c08bff`, soin `#8dff9a` |
| Fond d'interface | ardoise `#12181d` / `#1d262d`, texte `#e9eef0`, secondaire `#9fb0b9` |
| Interdits | dégradés violet-bleu, texte dans les images, damier de transparence dessiné |

Ces règles sont le contrat. Une image peut venir de n'importe où, pourvu qu'elle les respecte.

> À corriger dans le design system : il donne encore `camp-royaume = #b58cff` (violet). Le jeu est passé au
> rose `#ec8fb4`, car le violet appartient désormais à la Faille.

## 2. Formats et tailles

| Élément | Format | Taille source | Taille dans le jeu (`h` des données) |
| --- | --- | --- | --- |
| Unité | WebP transparent, figurine de face sur socle | 512 px de haut | 40 à 120 px |
| Bâtiment | WebP transparent, socle compris | 512 à 768 px de large | 80 à 130 px |
| Fond de carte importé | WebP aux proportions 2400 × 1296 | idem | plein monde |
| Icône d'interface | SVG d'un seul trait, `currentColor` | 24 × 24 | 16 à 24 px |
| Portrait (dialogue) | WebP carré | 256 px | 64 px |

- **WebP qualité 80 à 88.** Un bâtiment pèse de 20 à 40 Kio, une carte de 200 à 500 Kio.
- **Le bas du socle est le point d'ancrage.** Le jeu pose l'image sur `(x, y)` à cet endroit.
  Pas de marge vide sous le socle.
- **Une figurine par fichier, pas de planche.** Le jeu anime par le code : rebond de marche, recul,
  éclair de tir, apparition, puis tombe en ruine. Pas besoin d'images d'animation.

## 3. D'où viennent les images : quatre filières, par ordre de préférence

1. **Commande à un artiste** (héros, QG, Bête, portraits des chefs). Le brief, c'est le tableau du §1
   plus une figurine existante comme modèle. C'est la seule filière qui crée une vraie signature.
2. **Image générée puis retouchée**, pour la masse : unités secondaires et bâtiments d'économie.
   - On génère en gardant toujours le même cadrage, figurine de face sur socle.
   - On détoure.
   - On repeint à la main : silhouette, lumière, couleurs de camp.
   - On ajoute le contour d'encre, voir la commande ci-dessous.
3. **Banques libres (CC0) harmonisées.** On recadre, on désature légèrement, on ajoute une teinte chaude
   et le contour d'encre `#1b1410`. Le script `ink()` utilisé pour les deux premiers bâtiments est décrit
   au §5. Chaque fichier repris est noté dans `CREDITS.md`, même quand la licence ne le demande pas.
4. **Dessin par le code**, pour tout ce qui bouge ou se répète : projectiles, impacts, eau, nuages,
   vignette, terrain procédural de l'Atelier. C'est gratuit, léger, et sur la palette par construction.

### Sources libres vérifiées (décembre 2026)

| Source | Licence | Ce qu'on y trouve | Usage conseillé |
| --- | --- | --- | --- |
| `github.com/zuujis-cc0/free-game-assets-buildings` | CC0 | 270 bâtiments peints isométriques (maisons, fermes, marais, ateliers…) | **Déjà utilisé** : Habitations des Militaires, Mare à larves des Reptiliens |
| `github.com/zuujis-cc0` (autres dépôts) | CC0 | miroirs Poly Haven, ambientCG et OpenGameArt (CC0 uniquement), effets, décors | textures de sol pour l'Atelier, effets de fumée |
| `github.com/game-icons/icons` (game-icons.net) | CC BY 3.0, créditer l'auteur | 4 000 icônes SVG d'un seul trait (épées, boucliers, ressources…) | icônes d'interface si on veut remplacer les nôtres |
| Kenney (kenney.nl, miroirs GitHub) | CC0 | kits 2D et 3D génériques | prototypes seulement : style trop « jouet » |
| Poly Haven / ambientCG | CC0 | textures photo de sol, pierre, bois | fond des cartes de l'Atelier, réduit en 512 px et repeint |

Mises en garde :

- Le pack Zuujis indique qu'il a été produit avec une IA puis versé au domaine public. Le statut CC0 est clair,
  mais ce n'est pas une œuvre d'auteur au sens fort. Il convient pour l'économie, pas pour les héros.
- Les bâtiments Zuujis sont **modernes et propres**. Ils collent aux Militaires, une brigade venue de la Terre
  du XXIe siècle, et à quelques lieux de marais. Ils ne collent ni au Royaume ni aux Reptiliens « sauvages ».
  On ne force pas : huttes, abattis, taille de pierre et fosse à minerai restent à peindre (filière 1 ou 2).

## 4. Ce qui reste trop simple (priorités)

1. Économie reptilienne : Huttes de couvée, Abattis, Taille de pierre, Fosse à minerai (SVG provisoires).
2. Six unités provisoires (`img/unites/*.svg`) : mortier, char, garde, plongeur, exo, et le béhémoth
   ou ses variantes.
3. Habitants des villes (`img/vie/*.svg`) : à garder simples, mais à passer au contour d'encre et au socle.
4. Portraits des chefs pour la palabre. Ils reprennent aujourd'hui l'image de l'unité.
5. Logo et carte de fin, à refaire quand le logo existera.

## 5. Recette d'harmonisation (banques libres → style Rixe)

```python
# python3 -I harmonise.py  (Pillow)
from PIL import Image, ImageFilter, ImageEnhance
im = Image.open(src).convert('RGBA'); im = im.crop(im.getbbox())
rgb, a = im.convert('RGB'), im.getchannel('A')
rgb = ImageEnhance.Color(rgb).enhance(0.85)          # un peu moins saturé
rgb = ImageEnhance.Brightness(rgb).enhance(0.92)     # un peu plus sombre
rgb = Image.blend(rgb, Image.new('RGB', rgb.size, (120, 110, 90)), 0.12)  # lumière chaude
# contour d'encre #1b1410 : alpha dilaté de 3 px, posé sous l'image
```

Comparez toujours le résultat **en jeu**, à côté d'une figurine existante, avant de l'adopter.

---

## 6. Créer une carte : l'Atelier des cartes

Accueil → **Atelier des cartes**. Une carte est un petit objet de données :

```json
{ "nom": "Val des Essais", "style": "prairie", "recit": "Texte lu par le Chroniqueur au début.",
  "joueur": { "x": 1300, "y": 860 },
  "mares":     [{ "x": 700, "y": 500, "r": 60 }],
  "obstacles": [{ "x": 1600, "y": 800, "r": 40, "h": 60, "t": "ruine" }],
  "gisements": [{ "type": "metal", "x": 1000, "y": 1150 }],
  "fond": null }
```

### La méthode en cinq temps

1. **Générer** (« Générer une carte ») : une graine donne un relief jouable, avec une rivière et son gué,
   des mares, des obstacles et des gisements équitables. On garde la graine qui plaît.
2. **Retoucher** avec les pinceaux : eau, falaises, rochers, lieux, ruines, bosquets, bois, pierre, métal, source,
   position de ta base, gomme.
3. **Lire le rapport d'équité**, sous la carte. Il vérifie que les chemins sont ouverts vers chaque base
   et que les ressources sont à distance juste de toi et de l'adversaire. Une carte rouge ne se publie pas.
4. **Jouer**, une partie entière. Le Journal des parties garde la courbe de force. Si une carte se gagne
   toujours de la même façon, on la retouche.
5. **Habiller** (facultatif) avec « Exporter le calque ». Il donne une image de la carte à sa taille.
   - Sur une carte immense, le calque est réduit à 3600 px de large.
   - Un peintre la repeint dans Krita, Procreate ou Photoshop, sans déplacer l'eau ni les obstacles.
   - On la recharge avec « Importer un fond ».
   - Les zones de jeu restent celles des données : le peintre décore, il ne change pas les règles.

### Cartes livrées : une recette courte

Dans `unites.json` (`CARTES`), une carte officielle est une recette que le jeu déplie :

```json
{ "id": "val-roux", "nom": "Val Roux", "style": "automne", "seed": 88, "monde": [4800, 2592],
  "recette": {
    "rivieres":  [{ "p": [[3140, -20], [3060, 320]], "l": 44, "gues": [0.4] }],
    "lacs":      [[1700, 520, 110]],
    "forets":    [{ "p": [[760, 520], [1240, 560]], "r": 66 }],
    "falaises":  [{ "p": [[980, 300], [1360, 480]], "r": 54, "h": 84, "cols": [0.5] }],
    "rochers":   [[2340, 1020, 30]],
    "lieux":     [["hameau", 1240, 2300, 78]] },
  "points": [], "gisements": [] }
```

- `p` est un tracé, `l` et `r` des demi-largeurs, `gues` et `cols` des ouvertures (0 au début du tracé, 1 à la fin).
- Les bases suivent les coins du monde ; rien ne se pose dessus.
- Les styles (sols, teintes, arbres) sont dans `MAP_STYLES`, le peintre dans `renderCustomTerrain`.

### Partager

- **Code de carte** (`RIXE1.…`, environ 900 signes) : à coller dans un message. L'autre joueur l'importe.
- **Galerie des joueurs** (version publiée) : chacun y dépose jusqu'à 5 cartes et joue celles des autres.
- Les sauvegardes embarquent la carte : une partie sur carte maison se recharge partout.

### Règles d'équité (à respecter pour une carte « officielle »)

- Chaque base a un accès terrestre à toutes les autres. L'eau ralentit sans bloquer, les obstacles bloquent.
- Bois, pierre, métal et eau : un gisement de chaque à moins de 450 px de chaque QG. L'écart entre le joueur
  et l'adversaire ne dépasse pas 25 %.
- Un gisement disputé au centre, pour provoquer la rencontre.
- Pas d'obstacle dans les zones réservées : bases, territoires des voisins, enceinte adverse.
- Le texte du Chroniqueur tient en deux phrases et donne un enjeu (« le premier qui tient le gué… »).

## 7. Et un moteur (Unity, Godot) ?

- Le jeu est un fichier HTML et canvas, publié comme artefact.
- Un plugin Unity ne sert qu'en cas de portage complet. Ce portage reste possible plus tard : les données
  de `unites.json` sont déjà pensées comme des ScriptableObjects.
- Pour les graphismes et les cartes, le gain de la méthode ci-dessus est immédiat. Celui d'un moteur viendrait
  après plusieurs semaines de portage.
