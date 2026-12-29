// H — HTML reports: embedded JSON present, parsable and equal to the sibling .json.
import { lhrsOf } from './lhr.mjs'

const MARKERS = [
  'window.__LIGHTHOUSE_FLOW_JSON__ = ',
  'window.__LIGHTHOUSE_JSON__ = ',
]

/** JSON report embedded by Lighthouse in an HTML report; throws if absent or invalid. */
export function extractEmbeddedJson(html) {
  for (const marker of MARKERS) {
    const start = html.indexOf(marker)
    if (start === -1) continue
    const from = start + marker.length
    const end = html.indexOf(';</script>', from)
    if (end === -1) throw new Error(`unterminated ${marker.trim()}`)
    return JSON.parse(html.slice(from, end))
  }
  throw new Error('no embedded Lighthouse JSON')
}

const fingerprint = report =>
  lhrsOf(report).map(l => ({
    url: l.requestedUrl,
    fetchTime: l.fetchTime,
    ecoindex: l.audits?.['eco-index-score']?.numericValue,
  }))

/**
 * H1/H2. `sibling` is the parsed .json next to the .html, or null.
 * @returns {{ failures: object[], embedded: object|null }}
 */
export function checkHtml(html, sibling, file) {
  let embedded
  try {
    embedded = extractEmbeddedJson(html)
  } catch (error) {
    return {
      failures: [{ rule: 'H1', file, message: error.message }],
      embedded: null,
    }
  }
  const failures = []
  if (sibling) {
    const a = JSON.stringify(fingerprint(embedded))
    const b = JSON.stringify(fingerprint(sibling))
    if (a !== b) {
      failures.push({
        rule: 'H2',
        file,
        message: `embedded report differs from .json: ${a} ≠ ${b}`,
      })
    }
  }
  return { failures, embedded }
}
