#!/bin/sh
# Fabrique les deux archives à mettre en ligne : outils/paquet.sh <dossier img du jeu> <dossier de sortie> [dossier presse]
#   rixe-nations-site.zip : le site avec le jeu dans jeu/ (Cloudflare Pages, Netlify, GitHub Pages…)
#   rixe-nations-itch.zip : le jeu seul, index.html à la racine (itch.io)
set -e
R=$(cd "$(dirname "$0")/.." && pwd); IMG=$(cd "$1" && pwd); mkdir -p "$2"; S=$(cd "$2" && pwd); T=$(mktemp -d)
# Le fichier du jeu est une page sans en-tête (l'artefact l'ajoute) : on lui en donne une ici.
mkdir -p "$T/jeu"
{ printf '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n'; sed "s|<title>Escarmouche</title>|<title>Rixe Nations</title>|" "$R/index.html"; printf '\n</body></html>\n'; } > "$T/jeu/index.html"
cp "$R/unites.json" "$R/CREDITS.md" "$T/jeu/"; cp -rL "$IMG" "$T/jeu/img"; mkdir -p "$T/jeu/son"; cp -r "$R/son/conte" "$R/son/musique" "$T/jeu/son/"
rm -f "$S/rixe-nations-itch.zip" "$S/rixe-nations-site.zip"
(cd "$T/jeu" && zip -qr9 "$S/rixe-nations-itch.zip" .)
mkdir "$T/site"; cp -r "$R/site/." "$T/site/"; mv "$T/jeu" "$T/site/jeu"
# Dossier de presse téléchargeable depuis presse.html (logos, captures, PDF : voir outils/kit).
if [ -n "$3" ]; then (cd "$3" && zip -qr9 "$T/site/presse.zip" .); else echo "attention : pas de dossier presse, le lien de presse.html sera vide"; fi
(cd "$T/site" && zip -qr9 "$S/rixe-nations-site.zip" .)
for z in itch site; do echo "$z : $(unzip -l "$S/rixe-nations-$z.zip" | tail -1), plus gros fichier $(unzip -l "$S/rixe-nations-$z.zip" | awk 'NR>3{print $1}' | sort -n | tail -2 | head -1) octets"; done
rm -rf "$T"
