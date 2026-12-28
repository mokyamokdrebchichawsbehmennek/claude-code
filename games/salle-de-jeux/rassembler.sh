#!/usr/bin/env bash
# Recopie dans jeux/ la dernière version poussée de chaque jeu, puis y ajoute pont.js.
# Les jeux se modifient dans leur propre branche, jamais ici : ce script écrase jeux/.
set -euo pipefail
ici="$(cd "$(dirname "$0")" && pwd)"
cd "$ici" && cd "$(git rev-parse --show-toplevel)"

# nom | branche | dossier dans la branche
sources="phare|claude/phare-puzzle-game-bg455t|phare
luciole|claude/jeu-video-creation-4jy247|games/luciole
atelier-de-jeux|claude/kind-hawking-toub79|games/atelier-de-jeux"

tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
while IFS='|' read -r nom branche dossier; do
  git fetch -q --depth 1 origin "$branche"
  mkdir -p "$tmp/$nom"
  git archive "FETCH_HEAD:$dossier" | tar x -C "$tmp/$nom"
  rm -rf "$tmp/$nom/outils" "$tmp/$nom/README.md"
  page="$tmp/$nom/index.html"
  # Une page sans en-tête (Luciole) afficherait mal les accents.
  if ! grep -qi '<meta charset' "$page"; then
    { echo '<!DOCTYPE html><html lang="fr"><meta charset="utf-8">'; cat "$page"; } > "$page.neuf" && mv "$page.neuf" "$page"
  fi
  # Le pont se charge en dernier, une fois le jeu prêt.
  if grep -q '</body>' "$page"; then
    sed -i 's#</body>#<script src="../../pont.js"></script>\n</body>#' "$page"
  else
    printf '\n<script src="../../pont.js"></script>\n' >> "$page"
  fi
  echo "$nom : $(git rev-parse --short FETCH_HEAD) ($branche)"
done <<< "$sources" | tee "$tmp/VERSIONS.txt"
rm -rf "$ici/jeux" && mkdir "$ici/jeux" && cp -r "$tmp"/. "$ici/jeux/"
