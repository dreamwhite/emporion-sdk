import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import AdmZip from 'adm-zip'
import {
  getPluginManifestEntries,
  validateVersionedPluginManifest,
  validateProductTypeDefinition,
  validateProductTypePackage,
  validateRendererPackage,
} from '@emporion/plugin-sdk'
import { listArtifactFiles } from './files'
import { assertValidArtifact } from './validate'

const FIXED_DATE = new Date('1980-01-01T00:00:00.000Z')

export const packArtifact = (target: string, output?: string): string => {
  const validation = assertValidArtifact(target)
  const root = validation.root
  const outputPath = path.resolve(output ?? path.join(path.dirname(root), `${path.basename(root)}.zip`))
  if (outputPath.startsWith(`${root}${path.sep}`)) throw new Error('ZIP output cannot be inside the artifact directory')
  mkdirSync(path.dirname(outputPath), { recursive: true })
  const zip = new AdmZip()
  const prefix = validation.kind === 'plugin' ? `${path.basename(root)}/` : ''
  for (const relative of listArtifactFiles(root)) {
    const entry = zip.addFile(`${prefix}${relative}`, readFileSync(path.join(root, relative)))
    entry.header.time = FIXED_DATE
  }
  const buffer = zip.toBuffer()
  const reopened = new AdmZip(buffer)
  const names = reopened.getEntries().filter((entry) => !entry.isDirectory).map((entry) => entry.entryName)
  const manifestName = `${prefix}manifest.json`
  const manifests = names.filter((name) => name === 'manifest.json' || name.endsWith('/manifest.json'))
  if (manifests.length !== 1 || manifests[0] !== manifestName) {
    throw new Error('Packed ZIP failed validation: expected exactly one manifest.json at the artifact root')
  }
  const manifest = JSON.parse(reopened.readAsText(manifestName)) as Record<string, unknown>
  const productPackageValidation = manifest.type === 'product-type-package'
    ? validateProductTypePackage(manifest)
    : undefined
  const packedValidation = productPackageValidation ??
    (manifest.type === 'renderer-package'
      ? validateRendererPackage(manifest)
      : validateVersionedPluginManifest(manifest))
  if (!packedValidation.valid) {
    throw new Error(`Packed ZIP failed validation:\n${packedValidation.errors.join('\n')}`)
  }
  if (manifest.type === 'product-type-package') {
    const definitionName = `${prefix}product-type.json`
    if (!names.includes(definitionName)) {
      throw new Error('Packed ZIP failed validation: product-type.json is missing')
    }
    const definition = validateProductTypeDefinition(
      JSON.parse(reopened.readAsText(definitionName)),
    )
    if (!definition.valid) {
      throw new Error(`Packed ZIP failed validation:\n${definition.errors.join('\n')}`)
    }
    if (
      productPackageValidation?.normalized &&
      definition.normalized &&
      productPackageValidation.normalized.productTypeKey !== definition.normalized.key
    ) {
      throw new Error('Packed ZIP failed validation: productTypeKey must match product-type.json key')
    }
  }
  const normalized = packedValidation.normalized
  const entries = normalized && 'manifestSchemaVersion' in normalized ? getPluginManifestEntries(normalized)
    : typeof manifest.entry === 'string' ? [{ path: 'entry', entry: manifest.entry }] : []
  for (const { path: issuePath, entry } of entries) {
    if (!names.includes(prefix + entry)) throw new Error(`Packed ZIP failed validation: ${issuePath} file is missing (${entry})`)
  }
  writeFileSync(outputPath, buffer)
  return outputPath
}
