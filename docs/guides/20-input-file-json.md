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

## Version 7.5 [ACTUAL]

`audit-category` accepte `agentic-browsing` (catégorie GEO de Lighthouse 13.9+).

=== Modèle de fichier JSON
:::code source="../../docs/static/schema/7.5/input-file.json" :::
===

## Version 6.0 [DEPRECATED]

==- Modèle de fichier JSON
:::code source="../../docs/static/schema/6.0/input-file.json" :::
===

## Version 5.1 [DEPRECATED]

**Schema**: https://unpkg.com/lighthouse-plugin-ecoindex-core@^5.1.0/input-file/schema.json

==- Modèle de fichier JSON
:::code source="../../docs/static/schema/5.1/input-file.json" :::
===

## Schemas

[!button size="l" text="Plus d'informations" icon="checklist"](../static/schema/README.md)
