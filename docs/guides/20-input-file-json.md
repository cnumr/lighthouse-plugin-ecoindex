---
label: input-file.json
icon: file-badge
order: 100
---

# input-file.json

Le fichier `input-file.json` est un fichier de configuration de mesures de parcours. Il est utilisé pour configurer le plugin Ecoindex en mode CLI (Exemple de command, `npx lighthouse-plugin-ecoindex collect --json-file ./input-file.json`) et l'application [EcoindexApp](../application/00-index.md) (autogénéré par l'application).

!!!
**Latest Schema (v7.5)**: https://unpkg.com/lighthouse-plugin-ecoindex-core@latest/input-file/schema.json
!!!

## Versions du schéma

Le schéma change à chaque évolution du format du fichier, et son numéro reprend la version (majeure.mineure) du
plugin qui l'introduit : le schéma 7.5 est apparu avec `lighthouse-plugin-ecoindex` 7.5.0. Pour toujours valider
contre la dernière version, utilisez l'URL `@latest` ci-dessus. Pour figer une version X.Y :
`https://unpkg.com/lighthouse-plugin-ecoindex-core@~X.Y.0/input-file/schema.json`.

## Version 7.5 [ACTUAL]

`audit-category` accepte `agentic-browsing` (catégorie GEO de Lighthouse 13.9+).

=== Modèle de fichier JSON
:::code source="../../docs/static/schema/7.5/input-file.json" :::
===

## Version 6.0 [DEPRECATED]

**Schema**: https://unpkg.com/lighthouse-plugin-ecoindex-core@~6.0.0/input-file/schema.json

==- Modèle de fichier JSON
:::code source="../../docs/static/schema/6.0/input-file.json" :::
===

## Version 5.1 [DEPRECATED]

Non publié sur unpkg : seul le modèle est disponible.

==- Modèle de fichier JSON
:::code source="../../docs/static/schema/5.1/input-file.json" :::
===

## Schemas

[!button size="l" text="Plus d'informations" icon="checklist"](../static/schema/README.md)
