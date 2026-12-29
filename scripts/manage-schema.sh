#!/usr/bin/env bash
# Manage input-file schema versions (docs/static/schema/<X.Y>/), from any directory.
# Schema X.Y = major.minor of the lib release that introduces it (see AGENTS.md « Schéma input-file.json »).
#
# Usage: scripts/manage-schema.sh create [X.Y]  new schema copied from the latest one
#                                               (default X.Y: next minor of lighthouse-plugin-ecoindex-core)
#        scripts/manage-schema.sh update        latest schema becomes [ACTUAL] in the docs, the previous
#                                               one [DEPRECATED]; refreshes the package copy

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCHEMAS="$ROOT/docs/static/schema"
GUIDE="$ROOT/docs/guides/20-input-file-json.md"
INDEX="$SCHEMAS/README.md"
PACKAGE="$ROOT/libs/ecoindex-lh-plugin-ts"

die() { echo "❌ $*" >&2; exit 1; }
url() { echo "https://unpkg.com/lighthouse-plugin-ecoindex-core@~$1.0/input-file/schema.json"; }
versions() { ls "$SCHEMAS" | grep -E '^[0-9]+\.[0-9]+$' | sort -V; }
LATEST=$(versions | tail -1)

case "${1:-}" in
  create)
    VERSION="${2:-$(node -p "const [M, m] = require('$PACKAGE/package.json').version.split('.'); M + '.' + (+m + 1)")}"
    [[ "$VERSION" =~ ^[0-9]+\.[0-9]+$ ]] || die "Version must be major.minor (e.g. 7.5)"
    [ -d "$SCHEMAS/$VERSION" ] && die "Schema $VERSION already exists"
    [ "$(printf '%s\n' "$LATEST" "$VERSION" | sort -V | tail -1)" = "$VERSION" ] ||
      die "Schema $VERSION must be newer than the latest one ($LATEST)"
    mkdir "$SCHEMAS/$VERSION"
    sed "s|\"\$id\": \"[^\"]*\"|\"\$id\": \"$(url "$VERSION")\"|" \
      "$SCHEMAS/$LATEST/schema.json" > "$SCHEMAS/$VERSION/schema.json"
    cp "$SCHEMAS/$LATEST/input-file.json" "$SCHEMAS/$VERSION/input-file.json"
    echo "✅ Schema $VERSION created from $LATEST. Next: edit $SCHEMAS/$VERSION/schema.json, then $0 update"
    ;;

  update)
    VERSION="$LATEST"
    PREV=$(versions | tail -2 | head -1)
    if grep -qxF "## Version $VERSION [ACTUAL]" "$GUIDE"; then
      echo "ℹ️  Docs already on schema $VERSION"
    else
      grep -qxF "## Version $PREV [ACTUAL]" "$GUIDE" || die "No '## Version $PREV [ACTUAL]' section in $GUIDE"
      awk -v v="$VERSION" -v p="$PREV" -v pu="$(url "$PREV")" '
        /^\*\*Latest Schema \(v/ { sub(/\(v[0-9.]+\)/, "(v" v ")") }
        $0 == "## Version " p " [ACTUAL]" {
          print "## Version " v " [ACTUAL]"; print ""
          print "=== Modèle de fichier JSON"
          print ":::code source=\"../../docs/static/schema/" v "/input-file.json\" :::"
          print "==="; print ""
          print "## Version " p " [DEPRECATED]"; print ""; print "**Schema**: " pu
          dep = 1; next
        }
        dep && /^=== Modèle/ { sub(/^===/, "==-"); dep = 0 }
        { print }' "$GUIDE" > "$GUIDE.tmp" && mv "$GUIDE.tmp" "$GUIDE"
      awk -v v="$VERSION" -v u="$(url "$VERSION")" -v p="$PREV" -v pu="$(url "$PREV")" '
        /^## CURRENT$/ { print; print ""; print "- " v " : " u; print ""; skip = 1; next }
        /^## DEPRECATED$/ { print; print ""; print "- " p " : " pu; skip = 0; drop = 1; next }
        skip { next }
        drop && /^$/ { drop = 0; next }
        { drop = 0; print }' "$INDEX" > "$INDEX.tmp" && mv "$INDEX.tmp" "$INDEX"
      echo "✅ Docs: schema $VERSION [ACTUAL], $PREV [DEPRECATED]. Add a note on what changed in $GUIDE"
    fi
    mkdir -p "$PACKAGE/input-file"
    cp "$SCHEMAS/$VERSION/schema.json" "$PACKAGE/input-file/schema.json"
    ;;

  *)
    sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
