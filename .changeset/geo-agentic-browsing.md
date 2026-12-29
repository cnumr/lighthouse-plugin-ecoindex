---
'lighthouse-plugin-ecoindex': minor
'lighthouse-plugin-ecoindex-courses': minor
'lighthouse-plugin-ecoindex-core': minor
---

feat: run the Lighthouse GEO category `agentic-browsing` (Lighthouse 13.9+) by default

- `agentic-browsing` is added to the default `audit-category` of the CLI and of `runCourses`, and to the `audit-category` types.
- New input-file schema 7.5 (schemas are numbered after the lib version that introduces them): `audit-category` accepts `agentic-browsing`. 6.0 is deprecated.
