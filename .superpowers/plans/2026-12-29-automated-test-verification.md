# Plan — Vérification automatique des sorties de test

Spec : `.superpowers/specs/2026-12-29-automated-test-verification-design.md`
Branche : `feat/automated-test-verification`

## Principes

- TDD : pour chaque vérificateur, écrire d'abord les cas dans `test/verify.test.mjs`
  (un cas valide + un cas cassé par règle), constater l'échec, puis implémenter.
- Vérificateurs **purs** : `(données, attentes) => failures[]`, où
  `failure = { rule: 'L3', file, message }`. Aucun `process.exit` dans `test/verify/`.
  Seule la CLI `verify-outputs.mjs` lit le disque, agrège et sort en code 1.
- Pas de nouvelle dépendance : `node:test`, `node:assert`, `node:fs`, `node:path`.
- Fixtures construites dans les tests (objets minimaux, dossiers temporaires `os.tmpdir()`),
  jamais de rapports réels de plusieurs Mo dans le dépôt.

## Tâches

### 1. Refacto `test/test-pages/verify-results.js` → exports

- Exporter `verifyResultsWithLHR(lhr, key)` en version pure retournant des failures
  (règle L7) ; la CLI actuelle reste fonctionnelle (wrapper qui affiche et sort).
- Ajouter L7 « page servie sans entrée dans `expected-results.json` = échec ».
- Vérif : `node test/test-pages/verify-results.js <dossier>` donne le même résultat qu'avant
  sur les rapports fraîchement générés.

### 2. `test/verify/files.mjs` — règles F1–F3

- `latestDir(base)` (dernier sous-dossier daté, sinon `base`) — repris de `verify-all.mjs`.
- `checkFiles(dir, expectedRelPaths)` : dossier présent et non vide (F1), liste exacte
  récursive, manquants + inattendus (F2), fichiers vides (F3).
- Tests : dossier absent, fichier manquant, fichier en trop, fichier vide, cas OK.

### 3. `test/verify/lhr.mjs` — règles L1–L6

- `stepsOf(report)` : flow (`steps[].lhr`) ou LHR simple (LHCI) → liste de LHR.
- `checkReport(report, { lighthouseVersion, locale, categories, urls })`.
- L1 : version attendue passée en paramètre ; la CLI la résout via
  `createRequire(<package de test>).resolve('lighthouse/package.json')`.
- L5 : audits référencés par `categories['lighthouse-plugin-ecoindex-core'].auditRefs`.
- L6 : steps `gatherMode === 'navigation'`, `requestedUrl` dans l'ordre.
- Tests : un cas cassé par règle.

### 4. `test/verify/html.mjs` — règles H1–H2

- `extractEmbeddedJson(html)` : texte après `window.__LIGHTHOUSE_FLOW_JSON__ = ` ou
  `window.__LIGHTHOUSE_JSON__ = ` jusqu'au `;</script>` suivant, `JSON.parse` (gérer
  l'échappement `<` de Lighthouse, naturellement décodé par `JSON.parse`).
- `checkHtmlMatchesJson(embedded, json)` : steps, `requestedUrl`, `fetchTime`, score ecoindex.
- Tests : marqueur absent, JSON invalide, divergence de `fetchTime`, cas OK.

### 5. `test/verify/summary.mjs` — règles S1–S2

- Entrée : `summary.report.json` (tableau de cours → tableau de pages) + rapports par cours.
- Tests : cours manquant, ordre faux, score divergent, cas OK.

### 6. `test/verify/statement.mjs` — règles D1–D4

- D1 `best_pages` / `courses` vs `input-file.json` ; D2 valeurs par page vs LHR
  (même conversion que `converters.ts` : score `Math.round(numericValue*100)`, grade =
  `numericValue` de `eco-index-grade`) ; D3 égalité exacte ; D4 md/html contiennent le nom
  des cours de `courses` et leur grade, `assets/...` référencés existants.
- Vérifier au passage si le nom du cours `best_pages` apparaît dans md/html ; sinon ne pas
  l'exiger (documenter).
- Tests : best page erronée, page divergente, moyenne fausse, md sans un cours, asset absent.

### 7. `test/expected-outputs.mjs` + `test/verify-outputs.mjs`

- `expected-outputs.mjs` : un objet par scénario (`cli-file`, `cli-url`, `courses-file`,
  `courses-obj`, `courses-obj-puppeteer`, `plugin-core`) : dossier, package (pour L1),
  locale, catégories, source des cours (input-file ou liste d'URLs), formats.
  Constante unique `ALL_CATEGORIES` (5) ; `plugin-core` dérive les siennes de
  `lighthouse/core/config/default-config.js` + ecoindex.
  Liste F2 générée à partir des cours et formats (slug identique à `slugify` de la lib —
  vérifier le cas des noms actuels, sinon importer `slugify` depuis
  `lighthouse-plugin-ecoindex-courses`).
- `verify-outputs.mjs <scenario>` : charge, applique F → L → H → S → D, affiche toutes les
  failures groupées par règle, résumé `✅ N checks` / `❌ N failures`, code 1 si échec.
- Test unitaire : scénario inconnu → code 1.

### 8. Branchement dans les tests

- `test-ecoindex-lh-cli/package.json` : `verify:file` → `node ../verify-outputs.mjs cli-file`,
  `verify:url` → `cli-url`.
- `test-ecoindex-lh-courses/*.mjs` : `verify-all.mjs <type>` → `../verify-outputs.mjs courses-*` ;
  supprimer `verify-all.mjs` (avec `trash`).
- `test-obj-esm.mjs` : `output: ['html', 'json']` ; `test-obj-esm.mjs` et
  `test-obj-esm-custom-puppeteer.mjs` : `audit-category` = 5 catégories.
- `test-ecoindex-lh-plugin-ts/package.json` : `verify` → `node ../verify-outputs.mjs plugin-core`.
- `scripts/test-sequencially.sh` : `node --test test/*.test.mjs` couvre `verify.test.mjs` ;
  ajouter `pnpm --filter @ecoindex-lh-test/courses test:unit`.

### 9. Documentation

- `test/README.md` (nouveau) : packages de test, scénarios, règles, lire un échec, table
  « si tu modifies X → mets à jour Y », comment ajouter un scénario / une règle.
- `AGENTS.md` section Tests : règle « toute évolution de sortie met à jour les attentes et
  `test/README.md` dans le même commit, changement d'attente justifié dans le message ».
- `scripts/README.md` : section `test-sequencially.sh` ; `test-pages/README.md` si concerné.

### 10. Validation finale

- `pnpm build && pnpm test` vert.
- Mutations manuelles (puis restauration) : supprimer `statements/*.json` d'une sortie,
  modifier la locale d'un rapport, changer `lighthouseVersion` dans un JSON, retirer une
  entrée de `expected-results.json` → chacune fait échouer `verify-outputs.mjs` avec la bonne règle.
- `npx prettier --check` sur les fichiers touchés, lint/typecheck via le hook de commit.
- Pas de changeset (rien de publié modifié).

## Commits prévus

1. `refactor(test): export pure checks from verify-results`
2. `test: add output verifiers with unit tests` (tâches 2–6, éventuellement un commit par vérificateur)
3. `test: add scenario expectations and verify-outputs CLI`
4. `test: wire verify-outputs into test packages and request all categories`
5. `docs: document test verification and maintenance rules`

## Écarts à l'exécution

- Tâche 1 : `verify-results.js` supprimé plutôt que refactoré ; L7 vit dans `verify/lhr.mjs`
  (`checkPageValues`), avec `pageKey` pour retrouver l'entrée d'`expected-results.json`.
- `scripts/test-sequencially.sh` : propagation des codes de sortie (`status`), ajout de
  `node --test test/*.test.mjs` avant les tests navigateur.
- Écarts de la spec (résumé, LHCI, `links.json`, `date`) : voir la section
  « Écarts constatés à l'implémentation » de la spec.
