---
'lighthouse-plugin-ecoindex-core': patch
---

fix: versioned unpkg `$id` and accurate `audit-category` default in the input-file schema

- The schema `$id` points to the version that introduces it (`…core@~7.5.0/input-file/schema.json`) instead of `@latest`.
- `audit-category` default and description list every category run by default, not only `lighthouse-plugin-ecoindex-core`.
- Schema links in the docs use unpkg only.
