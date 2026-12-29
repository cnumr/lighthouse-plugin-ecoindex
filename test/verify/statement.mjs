// D — environmental statement (json / md / html), consistent with the page reports.
const navigations = report =>
  report.steps.map(s => s.lhr).filter(l => l.gatherMode === 'navigation')
const GRADES = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

/**
 * @param {{ json: object, md: string, html: string, assetExists: (rel: string) => boolean }} statement
 * @param {{ name: string, isBest: boolean, report: object }[]} courses in input order
 */
export function checkStatement({ json, md, html, assetExists }, courses, file) {
  const failures = []
  const fail = (rule, message) => failures.push({ rule, file, message })

  // D1 — structure
  for (const key of ['version_api', 'date']) {
    if (!json[key]) fail('D1', `missing ${key}`)
  }
  const best = courses.find(c => c.isBest)
  const others = courses.filter(c => !c.isBest)
  if (json.best_pages?.['course-name'] !== best?.name) {
    fail(
      'D1',
      `best_pages is "${json.best_pages?.['course-name']}", expected "${best?.name}"`,
    )
  }
  const names = (json.courses ?? []).map(c => c['course-name'])
  if (names.join('\n') !== others.map(c => c.name).join('\n')) {
    fail('D1', `courses [${names}], expected [${others.map(c => c.name)}]`)
  }

  const pairs = [
    ...(best && json.best_pages?.pages ? [[json.best_pages, best]] : []),
    ...others
      .map(c => [json.courses?.find(s => s['course-name'] === c.name), c])
      .filter(([s]) => s),
  ]
  for (const [entry, course] of pairs) {
    const where = `"${course.name}"`
    // D2 — page values
    const lhrs = navigations(course.report)
    if (entry.pages.length !== lhrs.length) {
      fail(
        'D2',
        `${where}: ${entry.pages.length} pages, report has ${lhrs.length}`,
      )
    }
    entry.pages.forEach((page, i) => {
      const l = lhrs[i]
      if (!l) return
      const wanted = {
        requestedUrl: l.requestedUrl,
        'eco-index-grade': l.audits['eco-index-grade']?.numericValue,
        'eco-index-score': Math.round(
          l.audits['eco-index-score'].numericValue * 100,
        ),
        'eco-index-nodes': l.audits['eco-index-nodes']?.numericValue,
        'eco-index-requests': l.audits['eco-index-requests']?.numericValue,
      }
      for (const [key, value] of Object.entries(wanted)) {
        if (page[key] !== value)
          fail(
            'D2',
            `${where} page ${i + 1}: ${key} ${page[key]}, report says ${value}`,
          )
      }
    })
    // D3 — course summary
    const s = entry.summary
    const mean =
      entry.pages.reduce((a, p) => a + p['eco-index-score'], 0) /
      entry.pages.length
    if (s['eco-index-score'] !== Math.round(mean)) {
      fail(
        'D3',
        `${where}: score ${s['eco-index-score']}, expected Math.round(${mean}) = ${Math.round(mean)}`,
      )
    }
    if (!GRADES.includes(s['eco-index-grade']))
      fail('D3', `${where}: grade "${s['eco-index-grade']}"`)
    for (const key of ['eco-index-water', 'eco-index-ghg']) {
      if (!(Number(s[key]) > 0))
        fail('D3', `${where}: ${key} ${s[key]} should be > 0`)
    }
    // D4 — md / html mention each listed course and its grade
    if (!course.isBest) {
      for (const [kind, text] of [
        ['md', md],
        ['html', html],
      ]) {
        if (
          !text.includes(course.name) ||
          !text.includes(s['eco-index-grade'])
        ) {
          fail(
            'D4',
            `${kind} does not mention ${where} with grade ${s['eco-index-grade']}`,
          )
        }
      }
    }
  }
  // D4 — html assets
  for (const [, rel] of html.matchAll(
    /["'(](?:\.\.\/|\.\/)*(assets\/[^"')]+)/g,
  )) {
    if (!assetExists(rel)) fail('D4', `html references missing ${rel}`)
  }
  return failures
}
