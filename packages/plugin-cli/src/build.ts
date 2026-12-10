import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { getPluginManifestEntries, validateVersionedPluginManifest } from '@emporion/plugin-sdk'
import { isSafeRelativePath, readJson } from './files'

const SDK_ENTRY = fileURLToPath(import.meta.resolve('@emporion/plugin-sdk'))

const buildEntry = async (root: string, entry: string, sourceName: string): Promise<string> => {
  if (!isSafeRelativePath(entry)) throw new Error(`Unsafe runtime entry: ${entry}`)
  const sourceCandidates = [
    path.join(root, 'src', `${sourceName}.ts`),
    path.join(root, 'src', `${sourceName}.js`),
  ]
  const source = sourceCandidates.find(existsSync)
  if (!source) {
    if (existsSync(path.join(root, entry))) return path.join(root, entry)
    throw new Error(`Source entry not found; expected src/${sourceName}.ts or src/${sourceName}.js`)
  }
  const output = path.join(root, entry)
  await build({
    entryPoints: [source],
    outfile: output,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    minify: false,
    sourcemap: false,
    legalComments: 'none',
    footer: {
      js: 'var __emporionRender = module.exports.render; module.exports = Object.create(null); module.exports.render = __emporionRender;',
    },
    packages: 'bundle',
    alias: {
      '@emporion/plugin-sdk': SDK_ENTRY,
    },
    logLevel: 'silent',
  })
  return output
}

export const buildArtifact = async (target: string): Promise<string | null> => {
  const root = path.resolve(target)
  const manifest = readJson(path.join(root, 'manifest.json'))
  if (manifest.type === 'product-type-package') return null
  if (manifest.manifestSchemaVersion !== '2.0') {
    const entry = String(manifest.entry ?? '')
    if (!entry) throw new Error('manifest.json: entry is required')
    return buildEntry(root, entry, 'index')
  }
  const validation = validateVersionedPluginManifest(manifest)
  if (!validation.normalized) throw new Error(validation.errors.join('\n'))
  const entries = [...new Set(getPluginManifestEntries(validation.normalized).map(({ entry }) => entry))]
  const outputs: string[] = []
  for (const entry of entries) {
    const parsed = path.posix.parse(entry)
    outputs.push(await buildEntry(root, entry, path.posix.join(parsed.dir, parsed.name)))
  }
  return outputs.length ? outputs.join('\n') : null
}
