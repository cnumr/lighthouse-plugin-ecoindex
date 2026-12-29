# Tests

`pnpm test` (voir [`scripts/test-sequencially.sh`](../scripts/test-sequencially.sh)) génère les rapports
de chaque package de test, puis **vérifie automatiquement chaque sortie** : le résultat est vert ou rouge,
sans ouvrir les HTML.

## Packages de test

| Package                                                | Dossier                       | Ce qu'il lance                                           |
| ------------------------------------------------------ | ----------------------------- | -------------------------------------------------------- |
| `@ecoindex-lh-test/courses`                            | `test-ecoindex-lh-courses/`   | `runCourses` de la lib courses (input-file et objets JS) |
| `@ecoindex-lh-test/plugin-core`                        | `test-ecoindex-lh-plugin-ts/` | LHCI avec le plugin core                                 |
| `@ecoindex-lh-test/cli`                                | `test-ecoindex-lh-cli/`       | la CLI `lighthouse-plugin-ecoindex collect`              |
| `@ecoindex-lh-test/test-org-thegreenwebfoundation-api` | `test-org-…`                  | API Green Web Foundation (assertions Bruno, hors vérif)  |

Les pages testées sont servies par `test-pages/` (`http://localhost:3000/<page>`), démarré par le script.

## Fichiers de vérification

| Fichier                            | Rôle                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `expected-outputs.mjs`             | Attentes **structurelles** par scénario : dossier, locale, catégories, formats           |
| `test-pages/expected-results.json` | Attentes **chiffrées** par page : score Ecoindex, nœuds, requêtes, audits BP             |
| `verify-outputs.mjs <scenario>`    | CLI : applique toutes les règles, affiche tous les échecs, code 1 si au moins un         |
| `verify/*.mjs`                     | Vérificateurs purs `(données, attentes) → failures[]`, une famille de règles par fichier |
| `verify.test.mjs`                  | Tests unitaires des vérificateurs (fixtures minimales, sans navigateur)                  |
| `schema.test.mjs`                  | Versions du schéma `input-file.json` : `$id`, docs, copie du package, `manage-schema.sh` |

Lancer une vérification à la main, après un `pnpm test` :

```bash
cd test && node verify-outputs.mjs courses-file
```

## Scénarios

| Scénario                | Généré par                                    | Dossier vérifié                                   | Locale |
| ----------------------- | --------------------------------------------- | ------------------------------------------------- | ------ |
| `cli-file`              | `cli` `test:input-json`                       | `test-ecoindex-lh-cli/reports/file/<date>/`       | `en`   |
| `cli-url`               | `cli` `test:url`                              | `test-ecoindex-lh-cli/reports/<date>/`            | `fr`   |
| `courses-file`          | `courses` `test-file-esm.mjs`                 | `test-ecoindex-lh-courses/reports/file/<date>/`   | `en`   |
| `courses-obj`           | `courses` `test-obj-esm.mjs`                  | `test-ecoindex-lh-courses/reports/obj/`           | `fr`   |
| `courses-obj-puppeteer` | `courses` `test-obj-esm-custom-puppeteer.mjs` | `test-ecoindex-lh-courses/reports/obj-puppeteer/` | `en`   |
| `plugin-core`           | `plugin-core` `lhci collect`                  | `test-ecoindex-lh-plugin-ts/.lighthouseci/`       | `fr`   |

- Scénarios `*-file` : les cours, leurs URLs et le cours `is-best-pages` sont **lus dans l'`input-file.json`**
  du package. Ajouter un cours ne demande aucune modification des attentes.
- Autres scénarios : URLs de `TEST_URLS`, un rapport `generic`.
- Catégories : tous les tests demandent `ALL_CATEGORIES` (`audit-category`), et chaque rapport doit les
  contenir toutes.
- `plugin-core` : LHCI utilise le Lighthouse du projet grâce à l'override `@lhci/cli>lighthouse` du
  `package.json` racine (même instance que le plugin, nécessaire à la locale `fr`). Catégories attendues :
  défauts de ce Lighthouse + ecoindex.

## Règles

Un échec s'affiche `[règle] fichier: message`.

| Règle | Vérifie                                                                                                    |
| ----- | ---------------------------------------------------------------------------------------------------------- |
| F1    | Le dossier existe et n'est pas vide                                                                        |
| F2    | Liste **exacte** des fichiers (`expectedFiles`) : un fichier manquant **ou** en trop échoue                |
| F3    | Aucun fichier vide                                                                                         |
| L1    | `lighthouseVersion` = Lighthouse installé (sinon `node_modules` périmé : `pnpm install --frozen-lockfile`) |
| L2    | Pas de `runtimeError`                                                                                      |
| L3    | `configSettings.locale` = locale du scénario                                                               |
| L4    | Catégories du rapport = catégories attendues                                                               |
| L5    | Aucun audit ecoindex en `scoreDisplayMode: "error"`                                                        |
| L6    | Steps `navigation` = URLs du cours, dans l'ordre                                                           |
| L7    | Valeurs par page conformes à `expected-results.json` ; une page sans entrée échoue                         |
| H1    | Le HTML embarque un JSON Lighthouse parsable                                                               |
| H2    | Ce JSON correspond au `.json` voisin (URL, `fetchTime`, score ecoindex par step)                           |
| S1    | `summary/report.json` : une entrée par cours, URLs dans l'ordre                                            |
| S2    | Score, grade, nœuds, requêtes du résumé = ceux des rapports                                                |
| D1    | Déclaration : `version_api`, `date`, `best_pages` = cours `is-best-pages`, `courses` = les autres          |
| D2    | Valeurs par page de la déclaration = celles des rapports                                                   |
| D3    | Score de cours = `Math.round(moyenne)` exactement ; grade A–G ; eau et GES > 0                             |
| D4    | Markdown et HTML contiennent chaque cours et son grade ; assets référencés présents                        |

## Faire vivre les tests

**Toute évolution de `libs/` ou `apps/` qui change une sortie met à jour les attentes dans le même
commit**, avec la justification dans le message.

| Si tu modifies…                                   | Mets à jour                                                                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Une page de `test-pages/` ou en ajoutes une       | `expected-results.json`, `TEST_URLS`, URLs de `.lighthouserc.cjs` et des tests                                                 |
| Un format ou un fichier de sortie                 | `expectedFiles` dans `expected-outputs.mjs` (+ une règle si contenu neuf)                                                      |
| Les catégories acceptées (ex. `agentic-browsing`) | `ALL_CATEGORIES`, `audit-category` des tests `test-obj-*.mjs`, enum du dernier schéma (`docs/static/schema/`)                  |
| Le calcul Ecoindex ou des seuils                  | `expected-results.json`                                                                                                        |
| Un champ de la déclaration ou du résumé           | `verify/statement.mjs` / `verify/summary.mjs` + leurs tests                                                                    |
| La locale ou les options d'un test                | le scénario dans `expected-outputs.mjs`                                                                                        |
| La version de Lighthouse                          | `pnpm update:lighthouse` (met aussi à jour l'override `@lhci/cli>lighthouse`) ; si L1 échoue, `pnpm install --frozen-lockfile` |
| La version de `@lhci/cli`                         | rien : l'override impose le Lighthouse du projet                                                                               |

### Ajouter un scénario

1. Générer la sortie dans un package de test.
2. Ajouter l'entrée dans `scenarios` (`expected-outputs.mjs`).
3. Appeler `node ../verify-outputs.mjs <scenario>` à la fin du script de test.
4. Mettre à jour la table des scénarios ci-dessus.

### Ajouter une règle

1. Écrire d'abord un cas valide et un cas cassé dans `verify.test.mjs`, constater l'échec.
2. Implémenter dans `verify/<famille>.mjs` (fonction pure, retourne des `{ rule, file, message }`).
3. L'appeler dans `verify-outputs.mjs`, l'ajouter à la table des règles.
