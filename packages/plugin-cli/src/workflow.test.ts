import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import AdmZip from 'adm-zip'
import { buildArtifact } from './build'
import { packArtifact } from './pack'
import {
  createBlock,
  createCatalogProvider,
  createProductType,
  createRenderer,
} from './scaffold'
import { validateArtifact } from './validate'

const withTemp = async (run: (root: string) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(path.join(tmpdir(), 'emporion-cli-'))
  try {
    await run(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('block contributor flow creates, builds, validates, and deterministically packs', async () => {
  await withTemp(async (root) => {
    const artifact = await createBlock({ cwd: root, id: 'hello-block' })
    assert.equal(validateArtifact(artifact).valid, false, 'entry is intentionally absent before build')
    await buildArtifact(artifact)
    const validation = validateArtifact(artifact)
    assert.equal(validation.valid, true, validation.errors.join('\n'))

    const first = packArtifact(artifact, path.join(root, 'first.zip'))
    const second = packArtifact(artifact, path.join(root, 'second.zip'))
    const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex')
    assert.equal(digest(first), digest(second))

    const zip = new AdmZip(first)
    const entries = zip.getEntries().map((entry) => entry.entryName)
    assert.ok(entries.includes('hello-block/manifest.json'))
    assert.ok(entries.includes('hello-block/index.cjs'))
    assert.ok(!entries.some((entry) => entry.includes('src/')))
    assert.ok(!entries.some((entry) => entry.includes('node_modules')))
  })
})

test('all SDK v1 scaffold families emit valid canonical manifests', async () => {
  await withTemp(async (root) => {
    const catalog = await createCatalogProvider({ cwd: root, id: 'shoe-fields' })
    await buildArtifact(catalog)
    assert.equal(validateArtifact(catalog).valid, true)

    const productType = await createProductType({ cwd: root, id: 'shoe' })
    assert.equal(validateArtifact(productType).valid, true)

    const renderer = await createRenderer({ cwd: root, id: 'size-badge' })
    await buildArtifact(renderer)
    assert.equal(validateArtifact(renderer).valid, true)
  })
})
