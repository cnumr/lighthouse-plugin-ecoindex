// F — files: presence, exact list, no empty file.
import fs from 'node:fs'
import path from 'node:path'

/** Most recent dated subdirectory (`2026-...`) of `base`, else `base` itself. */
export function latestDir(base) {
  if (!fs.existsSync(base)) return base
  const dated = fs
    .readdirSync(base, { withFileTypes: true })
    .filter(e => e.isDirectory() && /^\d{4}/.test(e.name))
    .map(e => e.name)
    .sort()
  return dated.length ? path.join(base, dated.at(-1)) : base
}

/** Recursive list of files, relative to `dir`, with `/` separators. */
export function listFiles(dir) {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e =>
      path
        .relative(dir, path.join(e.parentPath, e.name))
        .split(path.sep)
        .join('/'),
    )
    .sort()
}

/**
 * @param {string} dir
 * @param {(string|RegExp)[]} expected one entry per expected file (a RegExp matches one file)
 */
export function checkFiles(dir, expected) {
  if (!fs.existsSync(dir)) {
    return [{ rule: 'F1', file: dir, message: 'output directory not found' }]
  }
  const files = listFiles(dir)
  if (files.length === 0) {
    return [{ rule: 'F1', file: dir, message: 'output directory is empty' }]
  }

  const failures = []
  const remaining = [...files]
  for (const want of expected) {
    const i = remaining.findIndex(f =>
      want instanceof RegExp ? want.test(f) : f === want,
    )
    if (i === -1)
      failures.push({ rule: 'F2', file: dir, message: `missing file: ${want}` })
    else remaining.splice(i, 1)
  }
  for (const f of remaining) {
    failures.push({ rule: 'F2', file: dir, message: `unexpected file: ${f}` })
  }
  for (const f of files) {
    if (fs.statSync(path.join(dir, f)).size === 0) {
      failures.push({ rule: 'F3', file: f, message: 'empty file' })
    }
  }
  return failures
}
