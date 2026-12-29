# Scripts

Utility scripts for the lighthouse-plugin-ecoindex monorepo.

## Available Scripts

All scripts are located in the `scripts/` directory:

- **manage-schema.sh** - Manage schema versions
- **update-lighthouse.sh** - Update Lighthouse version across packages
- **update-puppeteer.sh** - Update Puppeteer version across packages
- **test-sequencially.sh** - Run all tests sequentially with server management
- **install-git-hooks.sh** - Install versioned git hooks from `scripts/git-hooks/`

---

## manage-schema.sh

Manage the `input-file.json` schema versions (`docs/static/schema/X.Y/`). Runs from any directory.

A schema is numbered after the lib version (major.minor) that introduces it: schema 7.5 ships with 7.5.0.
Any change to the config file format creates a new schema version; a published version is never edited.

### Usage

```bash
# Create a new schema version (default X.Y: next minor of lighthouse-plugin-ecoindex-core)
pnpm schema:create          # or ./scripts/manage-schema.sh create [X.Y]

# Make the latest schema [ACTUAL] in the docs
pnpm schema:update          # or ./scripts/manage-schema.sh update
```

### What it does

**Create command:**

1. Refuses a version that exists or is older than the latest schema
2. Copies `schema.json` and `input-file.json` from the latest version into `docs/static/schema/X.Y/`
3. Sets `$id` to `https://unpkg.com/lighthouse-plugin-ecoindex-core@~X.Y.0/input-file/schema.json`

**Update command** (idempotent):

1. `docs/guides/20-input-file-json.md`: latest version in the "Latest Schema" banner, new `[ACTUAL]` section,
   previous version `[DEPRECATED]` with its unpkg URL
2. `docs/static/schema/README.md`: CURRENT and DEPRECATED lists
3. Copies the latest schema to `libs/ecoindex-lh-plugin-ts/input-file/schema.json` (also done at the core
   `postbuild`; Turbo rebuilds the core when `docs/static/schema/` changes)

### Workflow

```bash
pnpm schema:create                        # 1. create X.Y
vim docs/static/schema/X.Y/schema.json    # 2. change the format
pnpm schema:update                        # 3. docs + package copy
# 4. add a note on what changed in the new section of docs/guides/20-input-file-json.md
pnpm build && pnpm test                   # 5. test/schema.test.mjs checks $id, docs and package copy
```

### Schema URLs (unpkg only)

- Latest: `https://unpkg.com/lighthouse-plugin-ecoindex-core@latest/input-file/schema.json` (IDE autocomplete,
  `$schema` of `input-file.json`)
- Version X.Y: `https://unpkg.com/lighthouse-plugin-ecoindex-core@~X.Y.0/input-file/schema.json`
- 5.1 is not on unpkg (`input-file/` published since core 6.0.7): only its model is shown in the guide.

### Requirements

- Bash, awk, sed, Node

---

## update-lighthouse.sh

Update Lighthouse dependency version across all packages.

### Usage

```bash
# Update to specific version
./scripts/update-lighthouse.sh 13.0.1

# Update to latest
./scripts/update-lighthouse.sh latest
```

### What it does

Updates `lighthouse` dependency in:

- `lighthouse-plugin-ecoindex-core`
- `lighthouse-plugin-ecoindex-courses`
- All test packages (`@ecoindex-lh-test/*`)

Uses `pnpm --filter` to update each package individually.

Then sets the root pnpm override `@lhci/cli>lighthouse` to the same version and runs `pnpm install`, so
Lighthouse CI uses the plugin's Lighthouse (fr locale, default categories). `test/dependencies.test.mjs`
fails if the override and the plugin's Lighthouse differ.

**Note:** Always specify a version to avoid conflicts. Avoid using `latest` in production.

---

## update-puppeteer.sh

Update Puppeteer dependency version across all packages.

### Usage

```bash
# Update to specific version
./scripts/update-puppeteer.sh 24.26.1

# Update to latest
./scripts/update-puppeteer.sh latest
```

### What it does

Updates `puppeteer` and `puppeteer-core` dependencies in:

- `lighthouse-plugin-ecoindex-core` (puppeteer-core only)
- `lighthouse-plugin-ecoindex-courses` (both)
- All test packages (`@ecoindex-lh-test/*`)

**Note:** Always specify a version to avoid conflicts.

---

## test-sequencially.sh

Run all test projects sequentially with global server management.

### Usage

```bash
# Run all tests
./scripts/test-sequencially.sh
# or
pnpm test
```

### What it does

1. Builds `lighthouse-plugin-ecoindex-courses` and its dependencies (core)
2. Runs the fast unit tests (fail early): `node --test test/*.test.mjs` (audit regressions and
   output verifiers) and the courses templates tests (`test:unit`)
3. Starts the test server globally (for the entire session)
4. Runs tests for each test project; each one verifies its outputs with
   `test/verify-outputs.mjs <scenario>` (see [`test/README.md`](../test/README.md)):
   - `@ecoindex-lh-test/courses` (installs browser first)
   - `@ecoindex-lh-test/plugin-core`
   - `@ecoindex-lh-test/cli`
   - `@ecoindex-lh-test/test-org-thegreenwebfoundation-api`
5. Stops the test server, then exits `1` if any project failed (all projects run anyway)

### Test Server Management

The script uses `../test/ensure-test-server.mjs` to:

- Start the server in the background
- Wait for it to be ready
- Store PID and logs in `test/test-pages/logs/`
- Stop the server gracefully when done

### Logs

Server logs are stored in:

```
test/test-pages/logs/server.log
test/test-pages/logs/server.pid
```

---

## test/ensure-test-server.mjs

Node.js script to manage the test server lifecycle.

### Usage

```bash
# Start server (if not running)
node test/ensure-test-server.mjs start

# Stop server
node test/ensure-test-server.mjs stop

# Check status
node test/ensure-test-server.mjs check

# Restart server
node test/ensure-test-server.mjs restart
```

### What it does

- Checks if server is already running (via PID file and port check)
- Starts server if not running
- Waits for server to be ready (10 retries, 1s intervals)
- Stores logs and PID for graceful shutdown
- Handles conflicts (doesn't start if already running)

### Integration

Used by:

- `test-sequencially.sh` - Global server for all tests
- Individual test projects (courses, cli) - Manual server management
- LHCI (`plugin-core`) - Via `.lighthouserc.cjs` startServerCommand

**Note:** `@ecoindex-lh-test/plugin-core` uses LHCI which manages the server automatically.

---

## install-git-hooks.sh

Install the versioned git hooks from `scripts/git-hooks/` into the repository hooks directory.

### Usage

```bash
pnpm hooks:install
```

Run it once per clone, and again after a hook update. Worktrees share the hooks of the main repository.

### What it does

- For each hook in `scripts/git-hooks/` (currently `post-merge`), copies its body into `.git/hooks/<hook>` between `# >>> lhex <hook> >>>` markers, creating the file if needed
- Copies instead of referencing the working-tree file, so a merged branch cannot change what the hook runs
- Keeps existing hooks untouched and is idempotent (a previous copy is replaced)

### Hooks

- **post-merge** - After `git pull` / `git merge`, prints a reminder to run `pnpm install --frozen-lockfile` if `pnpm-lock.yaml` changed. It does not run the install itself, so `postinstall` scripts from freshly fetched code never run unattended
