// S — summary/report.json: one entry per course report, consistent with the page reports.
const navigations = report =>
  report.steps.map(s => s.lhr).filter(l => l.gatherMode === 'navigation')

/**
 * @param {object[][]} summary parsed summary/report.json
 * @param {object[]} reports course flow reports, in course order
 */
export function checkSummary(summary, reports, file) {
  const failures = []
  const fail = (rule, message) => failures.push({ rule, file, message })

  if (summary.length !== reports.length) {
    fail('S1', `${summary.length} course entries, expected ${reports.length}`)
    return failures
  }
  reports.forEach((report, c) => {
    const lhrs = navigations(report)
    const rows = summary[c]
    const urls = rows.map(r => r.url).join(', ')
    const expected = lhrs.map(l => l.finalDisplayedUrl).join(', ')
    if (urls !== expected) {
      fail('S1', `course #${c + 1}: urls [${urls}], expected [${expected}]`)
      return
    }
    rows.forEach((row, i) => {
      const l = lhrs[i]
      const score = (
        (l.categories['best-practices']?.score +
          l.categories.seo?.score +
          l.categories.accessibility?.score +
          l.categories.performance?.score) /
        4
      ).toFixed(2)
      const pairs = [
        ['score', row.score, score],
        [
          'eco-index-score',
          row.ecoindex['eco-index-score']?.score,
          l.audits['eco-index-score'].numericValue.toFixed(2),
        ],
        [
          'eco-index-grade',
          row.ecoindex['eco-index-grade']?.score,
          l.audits['eco-index-grade']?.numericValue,
        ],
        [
          'eco-index-nodes',
          row.ecoindex['eco-index-nodes']?.score,
          l.audits['eco-index-nodes']?.numericValue,
        ],
        [
          'eco-index-requests',
          row.ecoindex['eco-index-requests']?.score,
          l.audits['eco-index-requests']?.numericValue,
        ],
      ]
      for (const [label, actual, wanted] of pairs) {
        if (String(actual) !== String(wanted)) {
          fail('S2', `${row.url}: ${label} ${actual}, report says ${wanted}`)
        }
      }
    })
  })
  return failures
}
