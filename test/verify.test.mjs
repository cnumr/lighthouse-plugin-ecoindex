// Unit tests of the output verifiers (test/verify/*.mjs).
// No browser, no server: minimal fixtures built in memory or in a temp dir.
// Each rule has at least one passing case and one failing case.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { checkFiles, latestDir } from './verify/files.mjs'
import {
  checkLhr,
  checkNavigation,
  checkPageValues,
  lhrsOf,
} from './verify/lhr.mjs'
import { checkHtml, extractEmbeddedJson } from './verify/html.mjs'
import { checkStatement } from './verify/statement.mjs'
import { checkSummary } from './verify/summary.mjs'

const rules = failures => failures.map(f => f.rule)

function tmpTree(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhex-verify-'))
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    fs.writeFileSync(path.join(dir, rel), content)
  }
  return dir
}

// ---------- F — files ----------

test('latestDir returns the most recent dated subdirectory, else the base', () => {
  const dir = tmpTree({
    '2026-01-01_10-00-00/a': 'x',
    '2026-02-01_10-00-00/a': 'x',
  })
  assert.equal(latestDir(dir), path.join(dir, '2026-02-01_10-00-00'))
  const flat = tmpTree({ 'a.json': '{}' })
  assert.equal(latestDir(flat), flat)
})

test('F: exact file list passes', () => {
  const dir = tmpTree({ 'a.json': '{}', 'sub/b.md': '# b' })
  assert.deepEqual(checkFiles(dir, ['a.json', 'sub/b.md']), [])
})

test('F1: missing or empty directory fails', () => {
  assert.deepEqual(rules(checkFiles('/nope/lhex', ['a.json'])), ['F1'])
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'lhex-verify-'))
  assert.deepEqual(rules(checkFiles(empty, ['a.json'])), ['F1'])
})

test('F2: missing and unexpected files both fail', () => {
  const dir = tmpTree({ 'a.json': '{}', 'extra.txt': 'x' })
  const failures = checkFiles(dir, ['a.json', 'b.json'])
  assert.deepEqual(rules(failures), ['F2', 'F2'])
  assert.match(failures[0].message, /missing.*b\.json/)
  assert.match(failures[1].message, /unexpected.*extra\.txt/)
})

test('F2: expected entries may be regular expressions', () => {
  const dir = tmpTree({ 'lhr-123.json': '{}', 'lhr-456.json': '{}' })
  assert.deepEqual(checkFiles(dir, [/^lhr-\d+\.json$/, /^lhr-\d+\.json$/]), [])
  assert.deepEqual(rules(checkFiles(dir, [/^lhr-\d+\.json$/])), ['F2'])
})

test('F3: empty file fails', () => {
  const dir = tmpTree({ 'a.json': '' })
  assert.deepEqual(rules(checkFiles(dir, ['a.json'])), ['F3'])
})

// ---------- L — Lighthouse reports ----------

const ECO = 'lighthouse-plugin-ecoindex-core'

function lhr(overrides = {}) {
  return {
    lighthouseVersion: '13.4.1',
    requestedUrl: 'http://localhost:3000/simple',
    fetchTime: '2026-12-29T10:00:00.000Z',
    gatherMode: 'navigation',
    configSettings: { locale: 'fr' },
    categories: {
      performance: { score: 1, auditRefs: [] },
      [ECO]: { score: 0.97, auditRefs: [{ id: 'eco-index-score' }] },
    },
    audits: {
      'eco-index-score': { score: 0.97, numericValue: 0.97 },
      'eco-index-nodes': { numericValue: 17 },
      'eco-index-requests': { numericValue: 1 },
      'rweb-title-meta': { score: 1 },
    },
    ...overrides,
  }
}

const lhrExpect = {
  lighthouseVersion: '13.4.1',
  locale: 'fr',
  categories: ['performance', ECO],
}

test('lhrsOf handles flow reports and plain LHRs', () => {
  const a = lhr()
  assert.deepEqual(lhrsOf({ steps: [{ lhr: a }, { lhr: a }] }), [a, a])
  assert.deepEqual(lhrsOf(a), [a])
})

test('L: valid LHR passes', () => {
  assert.deepEqual(checkLhr(lhr(), lhrExpect, 'f'), [])
})

test('L1: Lighthouse version mismatch fails (stale node_modules)', () => {
  const failures = checkLhr(
    lhr({ lighthouseVersion: '13.3.0' }),
    lhrExpect,
    'f',
  )
  assert.deepEqual(rules(failures), ['L1'])
  assert.match(failures[0].message, /13\.3\.0.*13\.4\.1/)
})

test('L2: runtimeError fails', () => {
  const failures = checkLhr(
    lhr({ runtimeError: { code: 'NO_FCP', message: 'boom' } }),
    lhrExpect,
    'f',
  )
  assert.deepEqual(rules(failures), ['L2'])
})

test('L3: wrong locale fails', () => {
  assert.deepEqual(
    rules(
      checkLhr(lhr({ configSettings: { locale: 'en-US' } }), lhrExpect, 'f'),
    ),
    ['L3'],
  )
})

test('L4: missing or extra category fails', () => {
  const missing = lhr()
  delete missing.categories.performance
  assert.deepEqual(rules(checkLhr(missing, lhrExpect, 'f')), ['L4'])
  const extra = lhr()
  extra.categories.seo = { score: 1, auditRefs: [] }
  assert.deepEqual(rules(checkLhr(extra, lhrExpect, 'f')), ['L4'])
})

test('L5: ecoindex audit in error fails', () => {
  const broken = lhr()
  broken.audits['eco-index-score'].scoreDisplayMode = 'error'
  broken.audits['eco-index-score'].errorMessage = 'gatherer failed'
  const failures = checkLhr(broken, lhrExpect, 'f')
  assert.deepEqual(rules(failures), ['L5'])
  assert.match(failures[0].message, /eco-index-score.*gatherer failed/)
})

test('L6: navigation steps must match the course URLs, in order', () => {
  const a = lhr({ requestedUrl: 'http://localhost:3000/simple' })
  const b = lhr({ requestedUrl: 'http://localhost:3000/svg' })
  const timespan = lhr({ gatherMode: 'timespan', requestedUrl: undefined })
  const urls = ['http://localhost:3000/simple', 'http://localhost:3000/svg']
  const report = { steps: [{ lhr: a }, { lhr: timespan }, { lhr: b }] }
  assert.deepEqual(checkNavigation(report, urls, 'f'), [])
  const swapped = { steps: [{ lhr: b }, { lhr: a }] }
  assert.deepEqual(rules(checkNavigation(swapped, urls, 'f')), ['L6'])
  assert.deepEqual(rules(checkNavigation({ steps: [{ lhr: a }] }, urls, 'f')), [
    'L6',
  ])
})

const expectedResults = {
  simple: {
    expectedScore: { min: 95, max: 100 },
    expectedNodes: { value: 17, tolerance: 3 },
    expectedRequests: { value: 1, tolerance: 1 },
    expectedBPAudits: { 'rweb-title-meta': 1 },
  },
}

test('L7: page values within expected-results.json pass', () => {
  assert.deepEqual(checkPageValues(lhr(), expectedResults, 'f'), [])
})

test('L7: out-of-range values fail', () => {
  const bad = lhr()
  bad.categories[ECO].score = 0.5
  bad.audits['eco-index-nodes'].numericValue = 100
  bad.audits['eco-index-requests'].numericValue = 9
  bad.audits['rweb-title-meta'].score = 0
  assert.deepEqual(rules(checkPageValues(bad, expectedResults, 'f')), [
    'L7',
    'L7',
    'L7',
    'L7',
  ])
})

test('L7: a test page without entry in expected-results.json fails', () => {
  const failures = checkPageValues(
    lhr({ requestedUrl: 'http://localhost:3000/new-page' }),
    expectedResults,
    'f',
  )
  assert.deepEqual(rules(failures), ['L7'])
  assert.match(failures[0].message, /new-page/)
})

// ---------- H — HTML reports ----------

const flowJson = { name: 'x', steps: [{ name: 's', lhr: lhr() }] }
const flowHtml = json =>
  `<html><script>window.__LIGHTHOUSE_FLOW_JSON__ = ${JSON.stringify(json).replace(/</g, '\\u003c')};</script></html>`

test('H1: embedded JSON is extracted (flow and plain LHR)', () => {
  assert.deepEqual(extractEmbeddedJson(flowHtml(flowJson)), flowJson)
  const plain = `<script>window.__LIGHTHOUSE_JSON__ = ${JSON.stringify(lhr())};</script>`
  assert.deepEqual(extractEmbeddedJson(plain), lhr())
})

test('H1: missing marker or invalid JSON fails', () => {
  assert.deepEqual(rules(checkHtml('<html></html>', null, 'f').failures), [
    'H1',
  ])
  const invalid = '<script>window.__LIGHTHOUSE_FLOW_JSON__ = {oops;</script>'
  assert.deepEqual(rules(checkHtml(invalid, null, 'f').failures), ['H1'])
})

test('H2: HTML matching its sibling JSON passes, and returns the embedded report', () => {
  const { failures, embedded } = checkHtml(flowHtml(flowJson), flowJson, 'f')
  assert.deepEqual(failures, [])
  assert.deepEqual(embedded, flowJson)
})

test('H2: HTML diverging from its sibling JSON fails', () => {
  const other = structuredClone(flowJson)
  other.steps[0].lhr.fetchTime = '2026-12-30T10:00:00.000Z'
  assert.deepEqual(rules(checkHtml(flowHtml(other), flowJson, 'f').failures), [
    'H2',
  ])
})

// ---------- S — summary/report.json ----------

function pageLhr(url, eco = 0.97) {
  const l = lhr({ requestedUrl: url, finalDisplayedUrl: url })
  l.categories = {
    performance: { score: 1 },
    accessibility: { score: 0.9 },
    'best-practices': { score: 1 },
    seo: { score: 0.9 },
    [ECO]: { score: eco },
  }
  l.audits['eco-index-score'].numericValue = eco
  l.audits['eco-index-grade'] = { numericValue: 'A' }
  l.audits['eco-index-water'] = { numericValue: 1.5 }
  l.audits['eco-index-ghg'] = { numericValue: 1.0 }
  return l
}

function summaryRow(l) {
  return {
    url: l.finalDisplayedUrl,
    score: '0.95',
    detail: Object.fromEntries(
      Object.entries(l.categories).map(([id, c]) => [id, c.score]),
    ),
    ecoindex: {
      'eco-index-score': {
        score: l.audits['eco-index-score'].numericValue.toFixed(2),
      },
      'eco-index-grade': { score: l.audits['eco-index-grade'].numericValue },
      'eco-index-nodes': { score: l.audits['eco-index-nodes'].numericValue },
      'eco-index-requests': {
        score: l.audits['eco-index-requests'].numericValue,
      },
    },
  }
}

const U1 = 'http://localhost:3000/simple'
const U2 = 'http://localhost:3000/svg'
const reportA = { steps: [{ lhr: pageLhr(U1) }] }
const reportB = { steps: [{ lhr: pageLhr(U1) }, { lhr: pageLhr(U2, 0.9) }] }
const summaryOf = reports =>
  reports.map(r => r.steps.map(s => summaryRow(s.lhr)))

test('S: summary consistent with reports passes', () => {
  assert.deepEqual(
    checkSummary(summaryOf([reportA, reportB]), [reportA, reportB], 'f'),
    [],
  )
})

test('S1: missing course or wrong page order fails', () => {
  assert.deepEqual(
    rules(checkSummary(summaryOf([reportA]), [reportA, reportB], 'f')),
    ['S1'],
  )
  const swapped = summaryOf([reportA, reportB])
  swapped[1].reverse()
  assert.ok(
    rules(checkSummary(swapped, [reportA, reportB], 'f')).includes('S1'),
  )
})

test('S2: value diverging from the page report fails', () => {
  const s = summaryOf([reportA])
  s[0][0].ecoindex['eco-index-nodes'].score = 999
  s[0][0].score = '0.10'
  assert.deepEqual(rules(checkSummary(s, [reportA], 'f')), ['S2', 'S2'])
})

// ---------- D — environmental statement ----------

function statementCourse(name, report) {
  const pages = report.steps.map(({ lhr: l }) => ({
    requestedUrl: l.requestedUrl,
    'eco-index-grade': l.audits['eco-index-grade'].numericValue,
    'eco-index-score': Math.round(
      l.audits['eco-index-score'].numericValue * 100,
    ),
    'eco-index-nodes': l.audits['eco-index-nodes'].numericValue,
    'eco-index-requests': l.audits['eco-index-requests'].numericValue,
  }))
  const mean =
    pages.reduce((a, p) => a + p['eco-index-score'], 0) / pages.length
  return {
    'course-name': name,
    summary: {
      'eco-index-grade': 'A',
      'eco-index-score': Math.round(mean),
      'eco-index-water': '1.50',
      'eco-index-ghg': '1.00',
    },
    pages,
  }
}

const dCourses = [
  { name: 'Best', isBest: true, report: reportA },
  { name: 'Other', isBest: false, report: reportB },
]

function statement() {
  const json = {
    version_api: '1.0.0',
    date: '2026-12-29',
    best_pages: statementCourse('Best', reportA),
    courses: [statementCourse('Other', reportB)],
  }
  return {
    json,
    md: '### Parcours 1 : Other\n|Page|Grade|\n|x|A|',
    html: '<h3>Other</h3><span>A</span><img src="../assets/logo.svg">',
    assetExists: rel => rel === 'assets/logo.svg',
  }
}

test('D: consistent statement passes', () => {
  assert.deepEqual(checkStatement(statement(), dCourses, 'f'), [])
})

test('D1: wrong best_pages or courses fails', () => {
  const s = statement()
  s.json.best_pages['course-name'] = 'Other'
  s.json.courses = []
  delete s.json.version_api
  assert.deepEqual(rules(checkStatement(s, dCourses, 'f')), ['D1', 'D1', 'D1'])
})

test('D2: page values diverging from the page report fail', () => {
  const s = statement()
  s.json.courses[0].pages[1]['eco-index-score'] = 12
  assert.ok(rules(checkStatement(s, dCourses, 'f')).includes('D2'))
})

test('D3: course score must equal the rounded mean of its pages', () => {
  const s = statement()
  s.json.courses[0].summary['eco-index-score'] += 1
  assert.deepEqual(rules(checkStatement(s, dCourses, 'f')), ['D3'])
  const t = statement()
  t.json.courses[0].summary['eco-index-grade'] = 'undefined'
  t.json.courses[0].summary['eco-index-water'] = -1
  const d3 = rules(checkStatement(t, dCourses, 'f')).filter(r => r === 'D3')
  assert.equal(d3.length, 2)
})

test('D4: md/html missing a course or html referencing a missing asset fails', () => {
  const s = statement()
  s.md = '# nothing'
  assert.deepEqual(rules(checkStatement(s, dCourses, 'f')), ['D4'])
  const t = statement()
  t.html += '<img src="../assets/missing.png">'
  assert.deepEqual(rules(checkStatement(t, dCourses, 'f')), ['D4'])
})

// ── Scenarios and CLI ──────────────────────────────────────────────

import { spawnSync } from 'node:child_process'
import {
  ALL_CATEGORIES,
  expectedFiles,
  scenarios,
  slug,
} from './expected-outputs.mjs'

test('slug matches the courses lib file names', () => {
  assert.equal(slug('Simple Test Page'), 'simple-test-page')
  assert.equal(slug('BP Violations Test'), 'bp-violations-test')
})

test('every scenario declares dir, package, locale and courses', () => {
  for (const [name, s] of Object.entries(scenarios)) {
    for (const key of ['pkg', 'base', 'locale', 'formats']) {
      assert.ok(s[key], `${name}.${key}`)
    }
    assert.ok(s.inputFile || s.urls, `${name}: inputFile or urls`)
  }
})

test('expectedFiles derives course reports and statement files', () => {
  const courses = [{ name: 'A b' }, { name: 'C' }]
  const files = expectedFiles(
    { formats: ['html', 'json', 'statement'] },
    courses,
  )
  for (const f of [
    'a-b.report.html',
    'c.report.json',
    'summary/report.json',
    'statements/ecoindex-environmental-statement.md',
    'assets/logo-asso-greenit.svg',
    'README.md',
  ]) {
    assert.ok(files.includes(f), f)
  }
  assert.deepEqual(expectedFiles({ formats: ['html'], urls: ['x'] }, null), [
    'generic.report.html',
  ])
  assert.equal(
    expectedFiles({ formats: ['html', 'json'], lhci: true, urls: [1, 2] }, null)
      .length,
    4,
  )
  // @lhci/cli >= 0.18 names reports lhr-<timestamp>-<suffix>.<format>
  const [html, json] = expectedFiles(
    { formats: ['html', 'json'], lhci: true, urls: [1] },
    null,
  )
  assert.ok(html.test('lhr-1798557445099-302458.html'))
  assert.ok(json.test('lhr-1798557445099-302458.json'))
  assert.ok(!html.test('lhr-1798557445099-302458.json'))
})

test('verify-outputs exits 1 on an unknown scenario', () => {
  const r = spawnSync(
    process.execPath,
    [new URL('./verify-outputs.mjs', import.meta.url).pathname, 'nope'],
    {
      encoding: 'utf8',
    },
  )
  assert.equal(r.status, 1)
  assert.match(r.stderr, /Unknown scenario/)
})

// The latest input-file schema (docs/static/schema/<x.y>/) must accept every category the tests request.
test('latest input-file schema accepts ALL_CATEGORIES', () => {
  const schemaRoot = path.join(import.meta.dirname, '../docs/static/schema')
  const latest = fs
    .readdirSync(schemaRoot)
    .filter(v => /^\d+\.\d+$/.test(v))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .at(-1)
  const schema = JSON.parse(
    fs.readFileSync(path.join(schemaRoot, latest, 'schema.json'), 'utf8'),
  )
  const enumValues = schema.properties['audit-category'].items.enum
  for (const c of ALL_CATEGORIES)
    assert.ok(enumValues.includes(c), `${latest}: ${c}`)
})
