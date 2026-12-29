// Input-file schema versioning (docs/static/schema/<X.Y>/), see AGENTS.md « Schéma input-file.json ».
// Schema X.Y = major.minor of the lib that introduces it; every URL is on unpkg.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { ALL_CATEGORIES } from './expected-outputs.mjs'

const ROOT = path.join(import.meta.dirname, '..')
const url = v =>
  `https://unpkg.com/lighthouse-plugin-ecoindex-core@~${v}.0/input-file/schema.json`

const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const versions = root =>
  fs
    .readdirSync(path.join(root, 'docs/static/schema'))
    .filter(v => /^\d+\.\d+$/.test(v))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
const schemaOf = (root, v) =>
  JSON.parse(read(root, `docs/static/schema/${v}/schema.json`))

// 5.1 predates unpkg publication (input-file/ published since core 6.0.7): no URL for it.
function checkSchemaDocs(root) {
  const all = versions(root)
  const latest = all.at(-1)
  for (const v of all.filter(v => v !== '5.1'))
    assert.equal(schemaOf(root, v).$id, url(v), `${v}: $id`)

  assert.equal(
    read(root, 'libs/ecoindex-lh-plugin-ts/input-file/schema.json'),
    read(root, `docs/static/schema/${latest}/schema.json`),
    'package copy = latest schema',
  )

  const guide = read(root, 'docs/guides/20-input-file-json.md')
  const index = read(root, 'docs/static/schema/README.md')
  for (const [name, doc] of [
    ['guide', guide],
    ['index', index],
  ]) {
    assert.doesNotMatch(doc, /greenit\.eco\/static\/schema|novagaia|@\^/, name)
    for (const v of all.filter(v => v !== latest && v !== '5.1'))
      assert.ok(doc.includes(url(v)), `${name}: ${v} url`)
  }

  assert.match(guide, new RegExp(`Latest Schema \\(v${latest}\\)`))
  const sections = [...guide.matchAll(/^## Version (\S+) \[(\w+)\]$/gm)]
  assert.deepEqual(
    sections.map(m => `${m[1]} ${m[2]}`),
    all.toReversed().map(v => `${v} ${v === latest ? 'ACTUAL' : 'DEPRECATED'}`),
    'guide sections',
  )
  assert.match(
    index,
    new RegExp(`## CURRENT\\n\\n- ${latest} : ${url(latest)}\\n`),
  )
  assert.match(index, new RegExp(`## DEPRECATED\\n\\n- ${all.at(-2)} : `))
}

test('schema docs, $id and package copy follow the versioning rules', () => {
  checkSchemaDocs(ROOT)
})

test('latest schema audit-category default = every category run by default', () => {
  const schema = schemaOf(ROOT, versions(ROOT).at(-1))
  const auditCategory = schema.properties['audit-category']
  assert.deepEqual(auditCategory.default.toSorted(), ALL_CATEGORIES.toSorted())
  assert.doesNotMatch(auditCategory.description, /Default is "lighthouse/)
})

test('manage-schema.sh create + update, from any directory', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lhex-schema-'))
  for (const rel of [
    'scripts/manage-schema.sh',
    'docs/static/schema',
    'docs/guides/20-input-file-json.md',
    'libs/ecoindex-lh-plugin-ts/package.json',
    'libs/ecoindex-lh-plugin-ts/input-file',
  ])
    fs.cpSync(path.join(ROOT, rel), path.join(tmp, rel), { recursive: true })
  const pkgPath = path.join(tmp, 'libs/ecoindex-lh-plugin-ts/package.json')
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  fs.writeFileSync(pkgPath, JSON.stringify({ ...pkg, version: '9.8.3' }))

  const run = (...args) =>
    execFileSync(path.join(tmp, 'scripts/manage-schema.sh'), args, {
      cwd: os.tmpdir(),
      encoding: 'utf8',
    })
  const before = versions(tmp).at(-1)
  run('create') // default: next minor of the lib → 9.9
  assert.equal(versions(tmp).at(-1), '9.9')
  assert.deepEqual(
    { ...schemaOf(tmp, '9.9'), $id: undefined },
    { ...schemaOf(tmp, before), $id: undefined },
  )
  run('update')
  checkSchemaDocs(tmp)
  // update is idempotent
  const guide = read(tmp, 'docs/guides/20-input-file-json.md')
  run('update')
  assert.equal(read(tmp, 'docs/guides/20-input-file-json.md'), guide)
  // a schema older than the latest is refused
  assert.throws(() => run('create', '7.0'), /Command failed/)
})
