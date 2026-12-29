# lighthouse-plugin-ecoindex-courses

## 7.5.0

### Minor Changes

- d7253c1: feat: run the Lighthouse GEO category `agentic-browsing` (Lighthouse 13.9+) by default
  - `agentic-browsing` is added to the default `audit-category` of the CLI and of `runCourses`, and to the `audit-category` types.
  - New input-file schema 7.5 (schemas are numbered after the lib version that introduces them): `audit-category` accepts `agentic-browsing`. 6.0 is deprecated.

### Patch Changes

- 75d9ee1: chore: upgrade Lighthouse from 13.4.1 to 13.9.1 and Puppeteer from 25.5.0 to 26.3.0
  - Lighthouse 13.9.1 depends on `puppeteer-core` ^26.2.0: Puppeteer 26.3.0 aligns the plugin with it.
  - Node.js 22.19 or later is required (Lighthouse 13.9.1): `engines.node` is now declared in the published packages (`>=22.19`).
  - Lighthouse CI guide: examples updated (Node 22, `@lhci/cli` 0.18, Lighthouse 13.9.1, Puppeteer 26.3.0, plugin 7.4, `actions/*@v4`, `circleci/browser-tools` 2.4.3).

- Updated dependencies [d7253c1]
- Updated dependencies [223fe1b]
- Updated dependencies [f0a7f35]
- Updated dependencies [75d9ee1]
  - lighthouse-plugin-ecoindex-core@7.5.0

## 7.4.2

### Patch Changes

- Updated dependencies [1b03763]
  - lighthouse-plugin-ecoindex-core@7.4.2

## 7.4.1

### Patch Changes

- Updated dependencies [93e371b]
  - lighthouse-plugin-ecoindex-core@7.4.1

## 7.4.0

### Minor Changes

- 319c8e1: Generate JSON and Markdown reports of RWEB and generic eco-design best-practice results by course and page.

### Patch Changes

- 35c6299: Update Puppeteer, Lighthouse, and Lighthouse CI dependencies.
- Updated dependencies [35c6299]
  - lighthouse-plugin-ecoindex-core@7.4.0

## 7.3.4

### Patch Changes

- 6360f35: **lighthouse-plugin-ecoindex-core**
  - Renomme les fichiers d'audit `badly-sized-images`, `unoptimized-images` et `thegreenwebfoundation` avec le préfixe `bp-` pour cohérence avec les autres audits du dossier
  - Corrige les IDs correspondants (`bp-badly-sized-images`, `bp-unoptimized-images`) dans `plugin.ts`
  - Réorganise les audits `rweb-*` dans `plugin.ts` par ordre croissant de leur identifiant RWEB (RWEB_0009 → RWEB_0112)
  - Sépare clairement les sections `rweb-*` et `bp-*` dans `audits` et `auditRefs`

  **lighthouse-plugin-ecoindex-courses**
  - Supprime la dépendance `handlebars` (abandonnée, 8 CVE dont 1 critique) et la remplace par des fonctions TypeScript natives (`renderMarkdown`, `renderHtml`). Les fichiers `.md` et `.html` générés restent équivalents.
  - Synchronise `puppeteer-core` sur `25.1.0` (était `24.8.0` dans certains packages de test)
  - Corrige le conflit de types `puppeteer-core@25` / `puppeteer-core@24` (interne à lighthouse) dans `run.ts`

  **lighthouse-plugin-ecoindex**
  - Met à jour `lighthouse` de `13.0.1` → `13.3.0` (alignement avec les autres packages du monorepo)

- Updated dependencies [6360f35]
  - lighthouse-plugin-ecoindex-core@7.3.4

## 7.3.3

### Patch Changes

- Updated dependencies [db1eede]
  - lighthouse-plugin-ecoindex-core@7.3.3

## 7.3.2

### Patch Changes

- Updated dependencies [66fbc8b]
  - lighthouse-plugin-ecoindex-core@7.3.2

## 7.3.1

### Patch Changes

- Updated dependencies [3dc823e]
  - lighthouse-plugin-ecoindex-core@7.3.1

## 7.3.0

### Minor Changes

- 51d7ccb: feat(i18n): add --lang option and propagate locale to Lighthouse settings

### Patch Changes

- Updated dependencies [215fe14]
- Updated dependencies [72f6457]
- Updated dependencies [e7c0cf7]
  - lighthouse-plugin-ecoindex-core@7.3.0

## 7.2.2

### Patch Changes

- Updated dependencies [b830700]
  - lighthouse-plugin-ecoindex-core@7.2.2

## 7.2.1

### Patch Changes

- 02b5f0b: Fix TypeScript type inconsistencies and enable stricter compiler options
  - `installMandatoryBrowser`: add default value `Browser.CHROMEHEADLESSSHELL` so it can be called without arguments
  - `checkIfMandatoryBrowserInstalled`: correct return type from `InstalledBrowser | ''` to `InstalledBrowser | null`
  - Enable `noUnusedLocals` and `noUnusedParameters` in all tsconfigs
  - Add missing `@types/node` devDependency to `lighthouse-plugin-ecoindex-courses`
  - lighthouse-plugin-ecoindex-core@7.2.1

## 7.2.0

### Minor Changes

- 9764d21: Update vulnerable dependencies: bump @usebruno/cli to 3.3.0 (fixes critical axios supply chain alert), add pnpm overrides for postcss@^8.5.14 and fast-uri@^3.1.2.

### Patch Changes

- 9764d21: Improve browser installation log: add explicit message when browser is not installed instead of printing null.
- Updated dependencies [9764d21]
- Updated dependencies [9764d21]
  - lighthouse-plugin-ecoindex-core@7.2.0

## 7.1.0

### Minor Changes

- f614978: Add 36 RWEB GreenIT best-practice audits

  First batch: rweb-no-autoplay, rweb-no-canvas, rweb-no-inline-assets, rweb-no-gif, rweb-title-meta, rweb-no-embedded-docs, rweb-no-animations, rweb-service-worker, rweb-no-social-sdk, rweb-limit-analytics, rweb-limit-domains, rweb-no-redirects, rweb-hsts, rweb-no-cookie-on-static, rweb-limit-fonts, rweb-print-css, rweb-css-containment, rweb-no-carousel.

  Second batch: rweb-cache-control, rweb-http-compression, rweb-uses-http2, rweb-cookie-size, rweb-no-http-errors, rweb-limit-css-files, rweb-combine-assets, rweb-lazy-loading, rweb-no-document-write, rweb-no-hidden-images, rweb-no-js-errors, rweb-no-plugins, rweb-minification, rweb-optimize-svg, rweb-prefer-css, rweb-no-bitmap-ui, rweb-no-unused-code, rweb-css-splitting.

  Includes BPGatherer for DOM-based detection, refs-urls.ts RWEB entries, and a `refs:update` script to regenerate RWEB documentation URLs.

### Patch Changes

- Updated dependencies [f614978]
  - lighthouse-plugin-ecoindex-core@7.1.0

## 7.0.1

### Patch Changes

- b7b4690: Update lighthouse from 13.0.1 to 13.2.0 and puppeteer from 24.26.1 to 24.42.0.
- Updated dependencies [b7b4690]
  - lighthouse-plugin-ecoindex-core@7.0.1

## 7.0.0

### Minor Changes

- 1c02665: Add high-impact test page and fix null/undefined metric handling
  - Add `/heavy` route (800+ DOM nodes) to cover pages with no external network requests
  - Guard `TotalByteWeight.audit` with try-catch to prevent crash on pages with no network records
  - Add `Number.isFinite` guards in `computeEcoindexResults` to safely handle null/undefined inputs
  - Add `getExplanationForMetric` helper and populate `explanation` field in audit results
  - Fix missing `return` on `createErrorResult` calls in audit classes
  - Use optional chaining in `printSummary` to prevent `TypeError` when audit values are missing
  - Fix `stopServer` to kill all processes bound to the port (not only the PID-tracked one)

### Patch Changes

- Updated dependencies [1c02665]
  - lighthouse-plugin-ecoindex-core@7.0.0

## 6.0.7

### Patch Changes

- ba38609: Validation et ajout des flags Chrome dans la configuration Puppeteer :
  - `--enable-automation` : active le mode automation
  - `--disable-save-password-bubble` : désactive les bulles de sauvegarde de mot de passe
  - `--disable-notifications` : désactive les notifications push

  Ces flags sont corrects et nécessaires pour l'automatisation en mode headless.

  Référence: #103

- 2f895f6: **Added**: Schema published to unpkg.com for IDE autocomplete
  - Input-file schema now available at `https://unpkg.com/lighthouse-plugin-ecoindex-core@latest/input-file/schema.json`
  - Automatic schema copy to package during build
  - Updated all test files to reference unpkg URL
  - Created `scripts/manage-schema.sh` to automate schema version management

  **Refactored**: Test infrastructure with automatic verification
  - All test projects now automatically verify results after generation
  - Created unified `test/ensure-test-server.mjs` for centralized server management
  - Added automatic verification to `@ecoindex-lh-test/plugin-core`, `@ecoindex-lh-test/courses`, and `@ecoindex-lh-test/cli`
  - Created local test pages for predictable testing (simple, svg, shadow-dom, svg-shadow-dom, complex)
  - Verification script detects latest timestamped subdirectories automatically

  **Improved**: Script organization and documentation
  - Moved all utility scripts to `scripts/` directory
  - Added comprehensive `scripts/README.md` documentation
  - Updated all script paths in package.json and documentation
  - Added npm commands: `schema:create`, `schema:update`, `test:server:*`

- Updated dependencies [2f895f6]
  - lighthouse-plugin-ecoindex-core@6.0.7

## 6.0.6

### Patch Changes

- bf6e97f: Upgraded to Lighthouse 13.0.1 with breaking changes adaptation and `extra-header` fix

  **Major Changes (Lighthouse 12 → 13):**
  - Upgraded Lighthouse dependency from 12.4.0 to 13.0.1
  - **Breaking Changes Addressed:**
    - Changed `artifacts.devtoolsLogs[Audit.DEFAULT_PASS]` to `artifacts.DevtoolsLog` (API change)
    - Removed `DOMStats` artifact usage (no longer available in Lighthouse 13+)
    - Added defensive handling for `OptimizedImages` and `ImageElements` artifacts (may be deprecated)
    - Updated `requiredArtifacts` in audits to use `'DevtoolsLog'` instead of `'devtoolsLogs'`

  **Refactored:**
  - Split monolithic `calcul-helper.ts` into focused modules:
    - `network-metrics.ts` - Network metrics extraction
    - `score-helper.ts` - Score calculation logic
    - `format-helper.ts` - Display formatting
    - `table-helper.ts` - Table generation
  - Enhanced code readability and maintainability

  **Fixed:**
  - Fixed DOM counting logic for SVG children (now correctly counts only direct children, not recursive descendants)
  - Fixed `extra-header` parsing error when provided as an object in JSON file (`input-file.json`) vs string from CLI
  - Fixed circular dependency issue between `extractDOMSize` and `getEcoindexNodes`
  - Added proper type checking to handle both string (CLI) and object (JSON file) formats for `extra-header`
  - Improved error handling for external `extra-header` file references

  **Improved:**
  - Added comprehensive JSDoc documentation to `dom-informations.ts` gatherer
  - Documented DOM counting logic according to Ecoindex specifications (SVG children exclusion, Shadow DOM support)
  - Enhanced code comments explaining the recursive counting algorithms

  The fix ensures `extra-header` works correctly in all three scenarios:
  - String JSON from CLI: `--extra-header '{"Cookie":"value"}'`
  - Object from JSON file: `{"extra-header": {"Cookie":"value"}}`
  - External file reference: `--extra-header ./headers.json`

- Updated dependencies [bf6e97f]
  - lighthouse-plugin-ecoindex-core@6.0.6

## 6.0.5

### Patch Changes

- 5ddc1b4: Fix extra-header baddly convert
- Updated dependencies [5ddc1b4]
  - lighthouse-plugin-ecoindex-core@6.0.5

## 6.0.4

### Patch Changes

- 34d996e: Update Course to match EcoindexApp
- Updated dependencies [34d996e]
  - lighthouse-plugin-ecoindex-core@6.0.4

## 6.0.3

### Patch Changes

- b969940: Fix error on puppeteer-script
- Updated dependencies [b969940]
  - lighthouse-plugin-ecoindex-core@6.0.3

## 6.0.2

### Patch Changes

- b34be47: bump
- Updated dependencies [b34be47]
  - lighthouse-plugin-ecoindex-core@6.0.2

## 6.0.1

### Patch Changes

- 2c51205: Add logs and fix test.
- Updated dependencies [2c51205]
  - lighthouse-plugin-ecoindex-core@6.0.1

## 6.0.0

### Minor Changes

- 6f29d32: fix: modification de la fonction checkIfMandatoryBrowserInstalled pour retourner null au lieu de quitter le processus si aucun navigateur obligatoire n'est installé

### Patch Changes

- 789eb47: - fix: amélioration de la gestion des erreurs lors de l'importation du script Puppeteer, ajout d'un message d'erreur si le fichier n'est pas trouvé.
  - feat: mise à jour de l'importation dynamique du script Puppeteer pour inclure des options supplémentaires (position et urls) dans l'appel de la fonction
  - docs: ajout d'une section sur l'utilisation de fichiers de script Puppeteer personnalisés pour les audits avec authentification complexe, incluant des avertissements et des exemples de configuration.
- 1c50a53: Disable the retype action from secondary actions from changeset
- f3d3bae: Passage au mono-repo
- 6f29d32: Fix les fichiers non publiés dans npm
- 6f29d32: ajout de peerDependencies pour les plugins lighthouse dans les fichiers package.json des projets ecoindex-lh-cli et ecoindex-lh-courses
- 2200618: Adds the ability to use your own puppeteer script to manage authentication that is more complex than the one provided.
- 6c4de97: Many changes:
  - Update schema and add `audit-category` in the schema
  - Add `audit-category` in the process of the measure
  - Update tests in `@ecoindex-lh-test/courses`
  - Update tests in `@ecoindex-lh-test/cli`
  - Update description of the audit `warn-nodes-count`
  - Update the description of the audits to be more Lightouse like

- 6f29d32: Change reading Node Count because of baddly implement #shadow-root (Shadow DOM).
  1. Fix error when getting page
  2. Fix unoptimized images audit
  3. Fix bad sized images audit
  4. fix: update Lighthouse configuration to include screen emulation and throttling parameters in settings
  5. Better count nodes with #shadow-root

- 56b7be4: better node count
- 90ba012: Documenatation and missing demo file
- 6f29d32: Change CliFlags type pour rendre la plupart des attributs optionels. Changement dans la gestion de l'installation des navagateurs pour peppeteer.
- 6f29d32: Meilleur gestion des Browser puppetter et des tests
- 6f29d32: - Move old plugin to ./legacy
  - fix error with puppeteer auto-install
- 6f29d32: Change CliFlags type pour rendre la plupart des attributs optionels.
- 6f29d32: Déplacement de la logique d'installation des browsers puppeter dans `lighthouse-plugin-ecoindex-courses` au lien de `lighthouse-plugin-ecoindex-core`.
- 6f29d32: Ajout de private true sur les package de test
- 6f29d32: change config of changeset
- 6f29d32: test publish and changeset (1)
- 6f29d32: feat: mise à jour de la configuration personnalisée en remplaçant le chemin du Gatherer par une implémentation directe du Gatherer dom-informations
- 6f29d32: fix: distribution de fichiers .js ESM et nettoyages des exports
- 6f29d32: - Add workflows for retype
  - Add audit better error message caused by timeout on Green Web Foundation API.
  - Add audit handler for localhost mesurement with The Green Web Foundation API.
- 6f29d32: huge roolback
- 6f29d32: fixing lighthouse version to `12.5.1` because of breaking change in lib. Must investigate with `artifacts.devtoolsLogs` see https://github.com/GoogleChrome/lighthouse/issues/15306
- 6f29d32: Fix le chemin de l'auto-install du browser Puppeteer
- 998653b: Update version of ecoindex lib (2.0.1)
- 6f29d32: - Add Bruno configuration to test thegreenwebfoundation.org api
  - Change the gatherer path to be absolute
  - Add an export of the custom config to be used in the courses package
  - Fix the courses lighthouse config baddly merged with the core config
- 6f29d32: Mise à jour de la doc pour générer une MR
- 6f29d32: Add configuration from https://lirantal.com/blog/introducing-changesets-simplify-project-versioning-with-semantic-releases
- 6f29d32: Fix wrong browser version installation.
- fb5fe3b: Cleaner Audits name and update GHG and Water display
- 6f29d32: Auto commit des changesets
- Updated dependencies [789eb47]
- Updated dependencies [1c50a53]
- Updated dependencies [f3d3bae]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [2200618]
- Updated dependencies [6c4de97]
- Updated dependencies [6f29d32]
- Updated dependencies [56b7be4]
- Updated dependencies [90ba012]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [998653b]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [fb5fe3b]
- Updated dependencies [6f29d32]
  - lighthouse-plugin-ecoindex-core@6.0.0

## 6.0.0-next.0

### Minor Changes

- 6f29d32: fix: modification de la fonction checkIfMandatoryBrowserInstalled pour retourner null au lieu de quitter le processus si aucun navigateur obligatoire n'est installé

### Patch Changes

- 6f29d32: Fix les fichiers non publiés dans npm
- 6f29d32: ajout de peerDependencies pour les plugins lighthouse dans les fichiers package.json des projets ecoindex-lh-cli et ecoindex-lh-courses
- 6f29d32: Change reading Node Count because of baddly implement #shadow-root (Shadow DOM).
  1. Fix error when getting page
  2. Fix unoptimized images audit
  3. Fix bad sized images audit
  4. fix: update Lighthouse configuration to include screen emulation and throttling parameters in settings
  5. Better count nodes with #shadow-root

- 6f29d32: Change CliFlags type pour rendre la plupart des attributs optionels. Changement dans la gestion de l'installation des navagateurs pour peppeteer.
- 6f29d32: Meilleur gestion des Browser puppetter et des tests
- 6f29d32: - Move old plugin to ./legacy
  - fix error with puppeteer auto-install
- 6f29d32: Change CliFlags type pour rendre la plupart des attributs optionels.
- 6f29d32: Déplacement de la logique d'installation des browsers puppeter dans `lighthouse-plugin-ecoindex-courses` au lien de `lighthouse-plugin-ecoindex-core`.
- 6f29d32: Ajout de private true sur les package de test
- 6f29d32: change config of changeset
- 6f29d32: test publish and changeset (1)
- 6f29d32: feat: mise à jour de la configuration personnalisée en remplaçant le chemin du Gatherer par une implémentation directe du Gatherer dom-informations
- 6f29d32: fix: distribution de fichiers .js ESM et nettoyages des exports
- 6f29d32: - Add workflows for retype
  - Add audit better error message caused by timeout on Green Web Foundation API.
  - Add audit handler for localhost mesurement with The Green Web Foundation API.
- 6f29d32: huge roolback
- 6f29d32: fixing lighthouse version to `12.5.1` because of breaking change in lib. Must investigate with `artifacts.devtoolsLogs` see https://github.com/GoogleChrome/lighthouse/issues/15306
- 6f29d32: Fix le chemin de l'auto-install du browser Puppeteer
- 6f29d32: - Add Bruno configuration to test thegreenwebfoundation.org api
  - Change the gatherer path to be absolute
  - Add an export of the custom config to be used in the courses package
  - Fix the courses lighthouse config baddly merged with the core config
- 6f29d32: Mise à jour de la doc pour générer une MR
- 6f29d32: Add configuration from https://lirantal.com/blog/introducing-changesets-simplify-project-versioning-with-semantic-releases
- 6f29d32: Fix wrong browser version installation.
- 6f29d32: Auto commit des changesets
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
- Updated dependencies [6f29d32]
  - lighthouse-plugin-ecoindex-core@6.0.0-next.0

## 1.1.0

### Minor Changes

- fe82722: Prepare publish

### Patch Changes

- Updated dependencies [fe82722]
  - lighthouse-plugin-ecoindex-core@1.1.0

## 5.3.0

### Minor Changes

- 6495067: test changeset publishing

### Patch Changes

- Updated dependencies [6495067]
  - lighthouse-plugin-ecoindex-core@5.3.0

## 5.2.0

### Minor Changes

- b273aae: test changesets

### Patch Changes

- Updated dependencies [b273aae]
  - lighthouse-plugin-ecoindex-core@5.2.0
