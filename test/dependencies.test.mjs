// LHCI must run the project's Lighthouse (root override `@lhci/cli>lighthouse`):
// same instance as the plugin, so the fr locale and the default categories match.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'

const ROOT = path.join(import.meta.dirname, '..')
const readJson = rel =>
  JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

test('@lhci/cli lighthouse override = Lighthouse version of the plugin', () => {
  assert.equal(
    readJson('package.json').pnpm.overrides['@lhci/cli>lighthouse'],
    readJson('libs/ecoindex-lh-plugin-ts/package.json').dependencies.lighthouse,
  )
})

test('update-lighthouse.sh also updates the @lhci/cli lighthouse override', () => {
  const script = fs.readFileSync(
    path.join(ROOT, 'scripts/update-lighthouse.sh'),
    'utf8',
  )
  assert.match(script, /pnpm\.overrides\.@lhci\/cli>lighthouse/)
})
