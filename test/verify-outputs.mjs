#!/usr/bin/env node
// Verify the outputs of one test scenario: node test/verify-outputs.mjs <scenario>
// Rules F → L → H → S → D are all evaluated, then the process exits 1 on any failure.
// Documentation: test/README.md.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  ALL_CATEGORIES,
  expectedFiles,
  scenarios,
  slug,
} from './expected-outputs.mjs'
import { checkFiles, latestDir } from './verify/files.mjs'
import { checkHtml } from './verify/html.mjs'
import {
  checkLhr,
  checkNavigation,
  checkPageValues,
  lhrsOf,
} from './verify/lhr.mjs'
import { checkStatement } from './verify/statement.mjs'
import { checkSummary } from './verify/summary.mjs'

const testDir = path.dirname(fileURLToPath(import.meta.url))
const name = process.argv[2]
const scenario = scenarios[name]
if (!scenario) {
  console.error(
    `Unknown scenario "${name}". Known: ${Object.keys(scenarios).join(', ')}`,
  )
  process.exit(1)
}

const pkgDir = path.join(testDir, scenario.pkg)
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))

/** The Lighthouse that actually produced the reports (L1) and its default config. */
function lighthouseOf() {
  let require = createRequire(path.join(pkgDir, 'package.json'))
  if (scenario.lighthouseFrom)
    require = createRequire(
      require.resolve(`${scenario.lighthouseFrom}/package.json`),
    )
  const pkgJson = require.resolve('lighthouse/package.json')
  return { version: readJson(pkgJson).version, root: path.dirname(pkgJson) }
}

async function expectedCategories(lighthouseRoot) {
  if (scenario.categories) return scenario.categories
  if (!scenario.lhci) return ALL_CATEGORIES
  const config = await import(
    pathToFileURL(path.join(lighthouseRoot, 'core/config/default-config.js'))
  )
  return [
    ...Object.keys(config.default.categories),
    'lighthouse-plugin-ecoindex-core',
  ]
}

const dir = latestDir(path.join(pkgDir, scenario.base))
const courses = scenario.inputFile
  ? readJson(path.join(pkgDir, scenario.inputFile)).courses.map(c => ({
      name: c.name,
      isBest: Boolean(c['is-best-pages']),
      urls: c.urls,
      file: `${slug(c.name)}.report.json`,
    }))
  : null

const failures = checkFiles(dir, expectedFiles(scenario, courses))
const lighthouse = lighthouseOf()
const expectations = {
  lighthouseVersion: lighthouse.version,
  locale: scenario.locale,
  categories: await expectedCategories(lighthouse.root),
}
const expectedResults = readJson(
  path.join(testDir, 'test-pages/expected-results.json'),
)
const exists = rel => fs.existsSync(path.join(dir, rel))

// L — every JSON report; course order and URLs come from the input file or the scenario.
const jsonFiles = fs.existsSync(dir)
  ? fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.json'))
      .sort()
  : []
const reports = new Map(jsonFiles.map(f => [f, readJson(path.join(dir, f))]))
for (const [file, report] of reports) {
  for (const lhr of lhrsOf(report)) {
    failures.push(...checkLhr(lhr, expectations, file))
    if (lhr.gatherMode === 'navigation')
      failures.push(...checkPageValues(lhr, expectedResults, file))
  }
}
if (scenario.lhci) {
  // One LHR per URL; file names are timestamps, so sorted names = run order.
  const steps = [...reports.values()].map(lhr => ({ lhr }))
  failures.push(...checkNavigation({ steps }, scenario.urls, scenario.base))
} else if (courses) {
  for (const c of courses)
    if (reports.has(c.file))
      failures.push(...checkNavigation(reports.get(c.file), c.urls, c.file))
} else if (reports.has('generic.report.json')) {
  failures.push(
    ...checkNavigation(
      reports.get('generic.report.json'),
      scenario.urls,
      'generic.report.json',
    ),
  )
}

// H — every HTML report embeds the same report as its .json sibling.
for (const file of fs.existsSync(dir)
  ? fs.readdirSync(dir).filter(f => f.endsWith('.html'))
  : []) {
  const sibling = reports.get(file.replace(/\.html$/, '.json'))
  const { failures: h, embedded } = checkHtml(
    fs.readFileSync(path.join(dir, file), 'utf8'),
    sibling,
    file,
  )
  failures.push(...h)
  if (embedded && !sibling)
    for (const lhr of lhrsOf(embedded))
      failures.push(...checkLhr(lhr, expectations, file))
}

// S and D — only for input-file scenarios, once every course report exists.
if (courses && courses.every(c => reports.has(c.file))) {
  const withReports = courses.map(c => ({ ...c, report: reports.get(c.file) }))
  if (exists('summary/report.json')) {
    failures.push(
      ...checkSummary(
        readJson(path.join(dir, 'summary/report.json')),
        withReports.map(c => c.report),
        'summary/report.json',
      ),
    )
  }
  const statement = ext =>
    path.join(dir, `statements/ecoindex-environmental-statement.${ext}`)
  if (
    scenario.formats.includes('statement') &&
    ['json', 'md', 'html'].every(e => fs.existsSync(statement(e)))
  ) {
    failures.push(
      ...checkStatement(
        {
          json: readJson(statement('json')),
          md: fs.readFileSync(statement('md'), 'utf8'),
          html: fs.readFileSync(statement('html'), 'utf8'),
          assetExists: exists,
        },
        withReports,
        'statements/ecoindex-environmental-statement',
      ),
    )
  }
}

const where = path.relative(testDir, dir)
if (failures.length === 0) {
  console.log(`✅ ${name}: ${reports.size} report(s) verified in ${where}`)
} else {
  console.error(`❌ ${name}: ${failures.length} failure(s) in ${where}`)
  for (const f of failures.sort((a, b) => a.rule.localeCompare(b.rule))) {
    console.error(`  [${f.rule}] ${f.file}: ${f.message}`)
  }
  process.exit(1)
}
