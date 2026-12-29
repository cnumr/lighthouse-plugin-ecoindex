# Install the versioned git hooks from scripts/git-hooks/ into the git hooks directory.
# The hook body is copied (not referenced), so a merged branch cannot change what runs:
# rerun this script after a hook update. Existing hooks are kept.
# Usage: pnpm hooks:install

HOOKS_DIR="$(git rev-parse --git-path hooks)"
mkdir -p "$HOOKS_DIR"

for hook in post-merge; do
  target="$HOOKS_DIR/$hook"
  start="# >>> lhex $hook >>>"
  end="# <<< lhex $hook <<<"

  if [ -f "$target" ]; then
    # Drop a previous copy and the legacy call line to the working-tree file
    sed -e "/^$start\$/,/^$end\$/d" -e "\|scripts/git-hooks/$hook|d" "$target" > "$target.tmp"
    mv "$target.tmp" "$target"
  else
    printf '#!/bin/sh\n' > "$target"
  fi

  { echo "$start"; sed '1{/^#!/d;}' "scripts/git-hooks/$hook"; echo "$end"; } >> "$target"
  chmod +x "$target"
  echo "✅ $hook hook installed in $target"
done
