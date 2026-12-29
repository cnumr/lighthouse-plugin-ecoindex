// L — Lighthouse reports (flow steps or plain LHCI LHRs).
const ECO = 'lighthouse-plugin-ecoindex-core'

/** Flow report → its step LHRs; plain LHR → [lhr]. */
export function lhrsOf(report) {
  return Array.isArray(report.steps) ? report.steps.map(s => s.lhr) : [report]
}

/** L1–L5 on one LHR. */
export function checkLhr(lhr, { lighthouseVersion, locale, categories }, file) {
  const failures = []
  const fail = (rule, message) =>
    failures.push({
      rule,
      file,
      message: `${lhr.requestedUrl ?? lhr.gatherMode}: ${message}`,
    })

  if (lhr.lighthouseVersion !== lighthouseVersion) {
    fail(
      'L1',
      `lighthouseVersion ${lhr.lighthouseVersion}, expected ${lighthouseVersion} (stale node_modules? run pnpm install --frozen-lockfile)`,
    )
  }
  if (lhr.runtimeError) {
    fail(
      'L2',
      `runtimeError ${lhr.runtimeError.code}: ${lhr.runtimeError.message}`,
    )
  }
  if (lhr.configSettings?.locale !== locale) {
    fail('L3', `locale ${lhr.configSettings?.locale}, expected ${locale}`)
  }
  const actual = Object.keys(lhr.categories ?? {}).sort()
  const wanted = [...categories].sort()
  if (actual.join() !== wanted.join()) {
    fail('L4', `categories [${actual}], expected [${wanted}]`)
  }
  for (const { id } of lhr.categories?.[ECO]?.auditRefs ?? []) {
    const audit = lhr.audits?.[id]
    if (audit?.scoreDisplayMode === 'error') {
      fail('L5', `audit ${id} in error: ${audit.errorMessage ?? ''}`)
    }
  }
  return failures
}

/** L6: navigation steps = course URLs, in order. */
export function checkNavigation(report, urls, file) {
  const actual = lhrsOf(report)
    .filter(l => l.gatherMode === 'navigation')
    .map(l => l.requestedUrl)
  if (actual.join('\n') === urls.join('\n')) return []
  return [
    {
      rule: 'L6',
      file,
      message: `navigation URLs [${actual.join(', ')}], expected [${urls.join(', ')}]`,
    },
  ]
}

/** Key of a test page in expected-results.json: last path segment of the URL. */
export const pageKey = url =>
  new URL(url).pathname.split('/').filter(Boolean).at(-1)

/** L7: per-page values against test/test-pages/expected-results.json. */
export function checkPageValues(lhr, expectedResults, file) {
  const key = pageKey(lhr.requestedUrl)
  const failures = []
  const fail = message =>
    failures.push({ rule: 'L7', file, message: `${key}: ${message}` })
  const expected = expectedResults[key]
  if (!expected) {
    fail(`no entry "${key}" in test/test-pages/expected-results.json`)
    return failures
  }

  const inRange = (label, actual, { value, tolerance }) => {
    if (actual < value - tolerance || actual > value + tolerance) {
      fail(`${label} ${actual}, expected ${value} ± ${tolerance}`)
    }
  }
  if (expected.expectedScore) {
    const score = Math.round(lhr.categories[ECO].score * 100)
    const { min, max } = expected.expectedScore
    if (score < min || score > max)
      fail(`score ${score}, expected ${min}-${max}`)
  }
  if (expected.expectedNodes) {
    inRange(
      'nodes',
      lhr.audits['eco-index-nodes']?.numericValue,
      expected.expectedNodes,
    )
  }
  if (expected.expectedRequests) {
    inRange(
      'requests',
      lhr.audits['eco-index-requests']?.numericValue,
      expected.expectedRequests,
    )
  }
  for (const [id, score] of Object.entries(expected.expectedBPAudits ?? {})) {
    const actual = lhr.audits[id]?.score
    if (actual !== score)
      fail(`BP audit ${id} score ${actual}, expected ${score}`)
  }
  return failures
}
