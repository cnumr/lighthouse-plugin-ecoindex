---
'lighthouse-plugin-ecoindex': patch
'lighthouse-plugin-ecoindex-core': patch
'lighthouse-plugin-ecoindex-courses': patch
---

chore: upgrade Lighthouse from 13.4.1 to 13.9.1 and Puppeteer from 25.5.0 to 26.3.0

- Lighthouse 13.9.1 depends on `puppeteer-core` ^26.2.0: Puppeteer 26.3.0 aligns the plugin with it.
- The root pnpm override `@lhci/cli>lighthouse` moves from 13.2.0 to 13.9.1, so Lighthouse CI runs the same Lighthouse as the plugin (French locale, and categories such as `agentic-browsing`).
- `@lhci/cli` 0.15.1 → 0.18.0 in the test packages, and Puppeteer 26.3.0 in `custom-puppeteer-script-example`, whose new `pnpm-workspace.yaml` allows Puppeteer's install script so Chrome is downloaded (not published).
- Node.js 22.19 or later is required (Lighthouse 13.9.1, `@lhci/cli` 0.18): `engines.node` is now declared in the published packages (`>=22.19`), and the root `engines`, `.nvmrc` and CI move from Node 20 to 22.
- Lighthouse CI guide: examples updated (Node 22, `@lhci/cli` 0.18, Lighthouse 13.9.1, Puppeteer 26.3.0, plugin 7.4, `actions/*@v4`, `circleci/browser-tools` 2.4.3).
- `@lhci/cli` 0.18 names reports `lhr-<timestamp>-<suffix>.(html|json)`; LHCI still reads the old `lhr-<timestamp>` names.
