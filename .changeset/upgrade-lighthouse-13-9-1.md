---
'lighthouse-plugin-ecoindex': patch
'lighthouse-plugin-ecoindex-core': patch
'lighthouse-plugin-ecoindex-courses': patch
---

chore: upgrade Lighthouse from 13.4.1 to 13.9.1 and Puppeteer from 25.5.0 to 26.3.0

- Lighthouse 13.9.1 depends on `puppeteer-core` ^26.2.0: Puppeteer 26.3.0 aligns the plugin with it.
- Node.js 22.19 or later is required (Lighthouse 13.9.1): `engines.node` is now declared in the published packages (`>=22.19`).
- Lighthouse CI guide: examples updated (Node 22, `@lhci/cli` 0.18, Lighthouse 13.9.1, Puppeteer 26.3.0, plugin 7.4, `actions/*@v4`, `circleci/browser-tools` 2.4.3).
