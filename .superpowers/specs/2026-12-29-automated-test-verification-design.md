# Vérification automatique des sorties de test

## Objectif

Aujourd'hui, `pnpm test` génère les rapports (HTML, JSON, déclarations) puis un humain
ouvre les HTML pour juger s'ils sont corrects. L'objectif est que `pnpm test` soit
**vert ou rouge sans validation humaine** : chaque sortie générée est vérifiée par un
script, à partir des JSON (moins coûteux et plus précis que l'inspection visuelle).

Les tests doivent rester **vivants** : toute évolution des libs ou de la CLI qui change
une sortie doit faire évoluer les attentes dans le même commit. La documentation
(`test/README.md`) explique comment.

## Hors périmètre

- Rendu visuel des HTML (captures d'écran, navigateur headless).
- `@ecoindex-lh-test/test-org-thegreenwebfoundation-api` : déjà assertée par Bruno.
- Modification des libs publiées : seuls `test/`, `scripts/` et la doc changent.

## Constat

| Existant                                       | Ce qu'il vérifie                                             |
| ---------------------------------------------- | ------------------------------------------------------------ |
| `test/test-pages/verify-results.js`            | Par page : score Ecoindex, nœuds, requêtes, audits BP ciblés |
| `test/test-ecoindex-lh-courses/verify-all.mjs` | Appelle le précédent sur le dernier dossier daté             |
| `test/rweb-prefer-css.test.mjs`                | Régression d'un audit (`node --test`)                        |

Trous :

1. **Présence des fichiers** non vérifiée : une déclaration ou un `summary.report.json`
   manquant ne fait pas échouer le test.
2. **Déclaration environnementale** (`.json`, `.md`, `.html`) et **`summary.report.json`**
   jamais vérifiés.
3. **Passages silencieux** : `verify-all.mjs` saute la vérification s'il ne trouve pas
   d'URL `localhost:3000` ; `reports/obj/` ne produit pas de JSON donc rien n'y est vérifié.
4. **Pas de cohérence croisée** entre rapport de page, résumé et déclaration.
5. **Version et environnement** non vérifiés : les rapports actuels sur disque portent
   `lighthouseVersion: 13.3.0` alors que le lockfile impose 13.4.1, sans que rien ne le signale.
6. Les HTML ne sont pas contrôlés : rien ne garantit qu'ils contiennent le bon rapport.

## Conception

### Vue d'ensemble

```
test/
├── README.md                    # NOUVEAU — doc de maintenance des tests
├── expected-outputs.mjs         # NOUVEAU — attentes déclaratives par scénario
├── verify-outputs.mjs           # NOUVEAU — CLI : node verify-outputs.mjs <scenario>
├── verify/                      # NOUVEAU — vérificateurs purs (testables)
│   ├── files.mjs                #   présence / non-vide / liste exacte
│   ├── lhr.mjs                  #   rapports Lighthouse (flow ou LHR simple)
│   ├── html.mjs                 #   JSON embarqué dans le HTML
│   ├── summary.mjs              #   summary.report.json
│   └── statement.mjs            #   déclaration json / md / html
├── verify.test.mjs              # NOUVEAU — tests unitaires des vérificateurs (fixtures minimales)
└── test-pages/
    ├── expected-results.json    # INCHANGÉ — valeurs attendues par page de test
    └── verify-results.js        # REFACTO — exporte ses fonctions, CLI conservée
```

- **Une seule source d'attentes par sujet** : les valeurs par page restent dans
  `expected-results.json` ; la structure des sorties par scénario va dans
  `expected-outputs.mjs` (JS pour pouvoir commenter et dériver des listes de l'input).
- Les scripts de test existants (`verify:file`, `verify:url`, `verify`, `verify-all.mjs`)
  appellent `verify-outputs.mjs <scenario>` à la place de `verify-results.js`.
  `verify-all.mjs` est supprimé (sa logique « dernier dossier daté » passe dans `files.mjs`).
- Chaque échec affiche : scénario, fichier, règle, valeur obtenue / attendue. Toutes les
  règles sont évaluées avant de sortir (code 1 si au moins un échec), pour tout voir en
  un seul run.

### Scénarios

| Scénario                | Dossier (dernier sous-dossier daté si présent)    | Source des cours            | Locale | Catégories                        |
| ----------------------- | ------------------------------------------------- | --------------------------- | ------ | --------------------------------- |
| `cli-file`              | `test-ecoindex-lh-cli/reports/file/<date>/`       | `input-file.json` (6 cours) | `en`   | 5 (perf, a11y, bp, seo, ecoindex) |
| `cli-url`               | `test-ecoindex-lh-cli/reports/<date>/`            | 7 URLs → `generic`          | `fr`   | 5                                 |
| `courses-file`          | `test-ecoindex-lh-courses/reports/file/<date>/`   | `input-file.json` (5 cours) | `en`   | 5                                 |
| `courses-obj`           | `test-ecoindex-lh-courses/reports/obj/`           | 7 URLs → `generic`          | `fr`   | 5                                 |
| `courses-obj-puppeteer` | `test-ecoindex-lh-courses/reports/obj-puppeteer/` | 7 URLs → `generic`          | `en`   | 5                                 |
| `plugin-core`           | `test-ecoindex-lh-plugin-ts/.lighthouseci/`       | 7 URLs LHCI (LHR simples)   | `fr`   | défaut Lighthouse + ecoindex      |

Pour les scénarios `*-file`, la liste des cours, leurs URLs et le cours `is-best-pages`
sont **lus dans l'`input-file.json`** du test : ajouter un cours ne demande pas de
modifier les attentes à la main.

**Catégories : on les teste toutes.** Chaque test demande toutes les catégories que la lib
accepte dans `audit-category` (aujourd'hui les 5 : performance, accessibility,
best-practices, seo, lighthouse-plugin-ecoindex-core), et L4 vérifie qu'elles sont toutes
présentes. La liste attendue vit à un seul endroit (`expected-outputs.mjs`).
Pour `plugin-core` (LHCI, `extends: 'lighthouse:default'`), la liste attendue est **dérivée**
des catégories de `lighthouse/core/config/default-config.js` + ecoindex : elle inclut déjà
`agentic-browsing` (GEO) avec Lighthouse 13.4.1 et suivra les montées de version.
La branche GEO ajoutera `agentic-browsing` à `audit-category` et donc aux autres scénarios.

Changements de tests associés :

- `test-obj-esm.mjs` passe à `output: ['html', 'json']`. La sortie « HTML seul » reste
  couverte indirectement par la règle H1 (JSON embarqué).
- `test-obj-esm.mjs` et `test-obj-esm-custom-puppeteer.mjs` demandent les 5 catégories
  au lieu de `accessibility` + ecoindex.

### Règles

**F — Fichiers**

- F1. Le dossier existe et contient au moins un rapport ; sinon échec (fin des passages silencieux).
- F2. La liste des fichiers est **exactement** celle attendue (manquant **ou** inattendu = échec) :
  - un `<slug-du-cours>.report.html` / `.json` par cours et par format demandé ;
  - `summary.report.json`, `README.md`, `assets/eco-conception.png`, `assets/logo-asso-greenit.svg`,
    `statements/ecoindex-environmental-statement.{html,json,md}` quand `statement` est demandé ;
  - LHCI : 7 × `lhr-*.html` + 7 × `lhr-*.json` + `links.json`.
- F3. Aucun fichier vide.

**L — Rapports Lighthouse** (chaque step d'un flow, ou chaque LHR LHCI)

- L1. `lighthouseVersion` = version de `lighthouse` résolue depuis le package de test
  (détecte un `node_modules` périmé).
- L2. Pas de `runtimeError`.
- L3. `configSettings.locale` = locale du scénario.
- L4. Catégories présentes = catégories attendues du scénario.
- L5. Aucun audit de la catégorie `lighthouse-plugin-ecoindex-core` en `scoreDisplayMode: "error"`.
- L6. Nombre de steps `navigation` = nombre d'URLs du cours ; `requestedUrl` dans l'ordre de l'input.
- L7. Valeurs par page (existant) : score, nœuds, requêtes, audits BP selon `expected-results.json`.
  Toute page servie par `test-pages` doit avoir une entrée (clé manquante = échec).

**H — HTML de rapport**

- H1. Le HTML contient le JSON embarqué (`__LIGHTHOUSE_FLOW_JSON__` ou `__LIGHTHOUSE_JSON__`),
  parsable.
- H2. Le JSON embarqué correspond au `.json` voisin : mêmes steps, `requestedUrl`, `fetchTime`
  et score Ecoindex par step. Sans `.json` voisin, les règles L s'appliquent au JSON embarqué.

**S — `summary.report.json`**

- S1. Une entrée par cours, dans l'ordre de l'input, avec une ligne par URL.
- S2. Pour chaque URL : `score`, `eco-index-grade`, `eco-index-nodes`, `eco-index-requests`
  identiques aux valeurs du rapport de page correspondant.

**D — Déclaration environnementale**

- D1. JSON : `version_api` et `date` présents ; `best_pages` = le cours `is-best-pages: true` ;
  `courses` = tous les autres cours, dans l'ordre.
- D2. Chaque page de la déclaration : grade, score, nœuds, requêtes = ceux du rapport de page.
- D3. Résumé de cours : score **égal** à `Math.round(moyenne des scores de ses pages)` (les scores
  de page sont déjà des entiers, cf. `converters.ts` : calcul déterministe, pas de tolérance) ;
  grade A–G non vide ; eau et GES numériques > 0.
- D4. Markdown et HTML : contiennent le nom de chaque cours et son grade ; le HTML ne référence
  que des `assets/` existants.

### Tests du vérificateur (TDD)

`test/verify.test.mjs` (`node --test`, sans navigateur ni serveur) construit des fixtures
minimales en mémoire / dans un dossier temporaire et vérifie, pour chaque règle, qu'un cas
valide passe et qu'un cas cassé échoue avec un message explicite. Il est lancé en tête de
`scripts/test-sequencially.sh`, à côté de `rweb-prefer-css.test.mjs` (rapide, échoue tôt).
`test:unit` des courses (`test-templates.mjs`), aujourd'hui hors `pnpm test`, y est ajouté.

## Documentation et maintenance

- **`test/README.md`** (nouveau) : rôle de chaque package de test, scénarios, règles,
  comment lire un échec, et une table **« si tu modifies X → mets à jour Y »** :

  | Changement                                    | À mettre à jour                                    |
  | --------------------------------------------- | -------------------------------------------------- |
  | Nouvelle page dans `test-pages/`              | `expected-results.json` + listes d'URLs des tests  |
  | Nouveau format / fichier de sortie            | F2 dans `expected-outputs.mjs` + règle dédiée      |
  | Nouvelle catégorie (ex. `agentic-browsing`)   | catégories des scénarios (L4)                      |
  | Changement du calcul Ecoindex / des seuils    | `expected-results.json` (justifier dans le commit) |
  | Nouveau champ dans la déclaration / le résumé | règles S / D                                       |
  | Montée de Lighthouse                          | rien si L1 passe ; sinon `pnpm install`            |

- **`AGENTS.md`** (section Tests) : règle explicite — toute modification de `libs/` ou `apps/`
  qui change une sortie met à jour `test/expected-outputs.mjs`, `expected-results.json` et
  `test/README.md` dans le même commit ; un changement d'attente doit être justifié dans le
  message de commit.
- `scripts/README.md` : mise à jour de la section `test-sequencially.sh`.

## Décisions

1. Catégories : toutes testées, et toutes demandées par les tests (voir Scénarios).
2. D3 : égalité exacte (calcul déterministe).
3. F2 en liste exacte : un nouveau fichier légitime (ex. rapport BP) doit être ajouté aux
   attentes, sinon le test échoue — voulu.

## Critères de succès

- `pnpm test` sur `main` à jour passe sans intervention humaine.
- Chaque règle a au moins un test unitaire qui la fait échouer.
- Casser volontairement une sortie (supprimer la déclaration, changer la locale, lancer avec
  un `node_modules` périmé) fait échouer `pnpm test` avec un message qui nomme le problème.

## Écarts constatés à l'implémentation

- Le résumé s'écrit dans `summary/report.json` (+ `summary/best-practices.report.{json,md}`),
  pas `summary.report.json`, et seulement si la sortie `json` est demandée.
- LHCI n'écrit pas de `links.json` dans `.lighthouseci/` (upload non configuré).
- LHCI embarque **son propre Lighthouse** (13.2.0 via `@lhci/cli` 0.15.1) : version (L1) et
  catégories (L4) de `plugin-core` sont résolues depuis `@lhci/cli`, pas depuis le projet.
- `verify-results.js` n'est pas refactoré mais **supprimé** (L7 le remplace), tout comme
  `test-ecoindex-lh-courses/verify-all.mjs`.
- `test-sequencially.sh` ignorait les codes de sortie de `turbo test` : `pnpm test` était
  vert même en échec. Chaque package lance désormais `|| status=1`, et le script sort en 1
  à la fin.
- `date` de la déclaration : fourni par l'appelant via `cliFlags.generationDate` (CLI,
  EcoindexApp). Le test `test-file-esm.mjs` appelle `runCourses` directement, il le passe
  donc lui-même. La lib n'est pas modifiée (choix de conception assumé).
