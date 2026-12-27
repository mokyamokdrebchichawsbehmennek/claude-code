# Détecteur d'entreprises sans site web

Liste les entreprises d'une commune (ou d'un fichier CSV) qui n'ont pas de site
web, ou dont le site ne fonctionne pas. Python 3.9+, rien à installer, aucune clé.

```sh
python3 detecteur.py --ville "Annecy"
python3 detecteur.py --ville "Annecy" --categories restaurants artisans
python3 detecteur.py --ville Nantes Rennes Brest --contactables
python3 detecteur.py --ville "Namur" --pays be
python3 detecteur.py --csv entreprises.csv --tout
```

L'outil produit `resultats.csv` (s'ouvre dans Excel) et `resultats.html`
(tableau avec filtres). `--sortie` change le nom, `--help` liste les options.
Pour un premier essai, ajoutez `--limite 50`.

Le CSV d'entrée doit avoir une colonne `nom` ; sont aussi reconnues `site`,
`telephone`, `email`, `adresse`, `code_postal`, `ville`, `categorie`, `facebook`.

## Statuts

| Statut | Signification |
| --- | --- |
| `sans_site` | Aucun site dans la fiche, ni aux adresses probables |
| `site_hs` | Domaine disparu, connexion refusée, erreur HTTP, certificat invalide, domaine à vendre, page vide ou en construction |
| `reseaux_seulement` | Uniquement une page Facebook, Instagram, Planity, etc. |
| `site_degrade` | En ligne, mais sans HTTPS, non adapté aux mobiles ou très ancien |
| `a_verifier` | Résultat incertain, souvent un site qui bloque les robots ou ne répond pas |
| `ok` | Fonctionnel ; affiché seulement avec `--tout` |

## Limites

- **`sans_site` est une piste, pas une preuve.** Beaucoup de fiches OpenStreetMap
  n'indiquent pas le site existant. L'outil essaie le domaine de l'e-mail et
  `nom.fr` / `nom.com`, mais il en manquera : utilisez le lien « rechercher »
  du rapport avant de contacter l'entreprise.
- OpenStreetMap ne recense pas toutes les entreprises, surtout celles sans vitrine.
- Les enseignes de chaînes sont exclues ; `--chaines` les réintègre.
- Les domaines introuvables sont confirmés auprès du DNS public de Google.
- Nominatim et Overpass sont des services gratuits partagés : évitez les
  lancements en boucle. Les données sont © contributeurs OpenStreetMap (ODbL).
- Les coordonnées d'un indépendant sont des données personnelles : la
  prospection doit respecter le RGPD (information, droit d'opposition).

## Tests

```sh
python3 -m unittest
```
