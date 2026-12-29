// Declarative expectations for every test scenario.
// Maintenance rules: see test/README.md ("si tu modifies X → mets à jour Y").

/** Categories every test requests (`audit-category`) and every report must contain (L4). */
export const ALL_CATEGORIES = [
  'performance',
  'accessibility',
  'best-practices',
  'seo',
  'agentic-browsing',
  'lighthouse-plugin-ecoindex-core',
]

/** Pages served by test/test-pages, in the order the URL-based tests request them. */
export const TEST_URLS = [
  'simple',
  'svg',
  'shadow-dom',
  'svg-shadow-dom',
  'complex',
  'heavy',
  'bp-violations',
].map(p => `http://localhost:3000/${p}`)

/**
 * pkg: test package dir (also used to resolve the expected Lighthouse version, L1).
 * base: output dir relative to pkg; the latest dated subdir is used when present.
 * inputFile: courses come from this input-file.json; otherwise `urls` → one `generic` report.
 * categories: defaults to ALL_CATEGORIES.
 */
export const scenarios = {
  'cli-file': {
    pkg: 'test-ecoindex-lh-cli',
    base: 'reports/file',
    inputFile: 'input-file.json',
    locale: 'en',
    formats: ['html', 'json', 'statement'],
  },
  'cli-url': {
    pkg: 'test-ecoindex-lh-cli',
    base: 'reports',
    urls: TEST_URLS,
    locale: 'fr',
    formats: ['html', 'json'],
  },
  'courses-file': {
    pkg: 'test-ecoindex-lh-courses',
    base: 'reports/file',
    inputFile: 'input-file.json',
    locale: 'en',
    formats: ['html', 'json', 'statement'],
  },
  'courses-obj': {
    pkg: 'test-ecoindex-lh-courses',
    base: 'reports/obj',
    urls: TEST_URLS,
    locale: 'fr',
    formats: ['html', 'json'],
  },
  'courses-obj-puppeteer': {
    pkg: 'test-ecoindex-lh-courses',
    base: 'reports/obj-puppeteer',
    urls: TEST_URLS,
    locale: 'en',
    formats: ['html', 'json'],
  },
  // LHCI runs the project's Lighthouse (root override `@lhci/cli>lighthouse`), with
  // `extends: 'lighthouse:default'`: categories = that Lighthouse's defaults + ecoindex.
  'plugin-core': {
    pkg: 'test-ecoindex-lh-plugin-ts',
    base: '.lighthouseci',
    urls: TEST_URLS,
    locale: 'fr',
    formats: ['html', 'json'],
    lhci: true,
  },
}

/** Same result as `slugify` in libs/ecoindex-lh-courses/src/commands.ts for ASCII names. */
export const slug = name =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\W/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()

/** Exact file list (F2) for a scenario; `courses` is the input-file courses or null. */
export function expectedFiles(scenario, courses) {
  const reportFormats = scenario.formats.filter(
    f => f === 'html' || f === 'json',
  )
  if (scenario.lhci) {
    return scenario.urls.flatMap(() =>
      // @lhci/cli >= 0.18: lhr-<timestamp>-<suffix>.<format>
      reportFormats.map(f => new RegExp(`^lhr-\\d+-\\d+\\.${f}$`)),
    )
  }
  if (!courses) return reportFormats.map(f => `generic.report.${f}`)
  const files = courses.flatMap(c =>
    reportFormats.map(f => `${slug(c.name)}.report.${f}`),
  )
  if (reportFormats.includes('json')) {
    files.push(
      'summary/report.json',
      'summary/best-practices.report.json',
      'summary/best-practices.report.md',
    )
  }
  if (scenario.formats.includes('statement')) {
    files.push(
      'README.md',
      'assets/eco-conception.png',
      'assets/logo-asso-greenit.svg',
      ...['html', 'json', 'md'].map(
        f => `statements/ecoindex-environmental-statement.${f}`,
      ),
    )
  }
  return files
}
