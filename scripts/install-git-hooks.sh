# Install the versioned git hooks from scripts/git-hooks/ into the git hooks directory.
# Existing hooks are kept: a call line is appended, once.
# Usage: pnpm hooks:install

HOOKS_DIR="$(git rev-parse --git-path hooks)"
mkdir -p "$HOOKS_DIR"

for hook in post-merge; do
  target="$HOOKS_DIR/$hook"
  line="sh \"\$(git rev-parse --show-toplevel)/scripts/git-hooks/$hook\" \"\$@\""

  [ -f "$target" ] || printf '#!/bin/sh\n' > "$target"
  grep -qF "scripts/git-hooks/$hook" "$target" || printf '\n%s\n' "$line" >> "$target"
  chmod +x "$target"
  echo "✅ $hook hook installed in $target"
done
