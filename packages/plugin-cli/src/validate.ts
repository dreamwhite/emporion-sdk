import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  validateArtifactCompatibility,
  getPluginManifestEntries,
  validateVersionedPluginManifest,
  validateProductTypeDefinition,
  validateProductTypePackage,
  validateRendererPackage,
  type ValidationIssue,
  type VersionedPluginManifest,
} from '@emporion/plugin-sdk'
import { isSafeRelativePath, readJson } from './files'
import type { ArtifactKind, ArtifactValidation } from './types'

const message = (issue: ValidationIssue): string =>
  `${issue.path || '<root>'}: ${issue.message}${issue.suggestion ? ` — ${issue.suggestion}` : ''}`

export const validateArtifact = (target: string): ArtifactValidation => {
  const root = path.resolve(target)
  const errors: string[] = []
  const warnings: string[] = []
  const issues: ValidationIssue[] = []
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    return { valid: false, kind: 'plugin', root, errors: [`Artifact directory not found: ${root}`], warnings, issues }
  }
  const manifestPath = path.join(root, 'manifest.json')
  if (!existsSync(manifestPath)) {
    return { valid: false, kind: 'plugin', root, errors: ['manifest.json: file is required'], warnings, issues }
  }
  let manifest: Record<string, unknown>
  try {
    manifest = readJson(manifestPath)
  } catch (error) {
    return {
      valid: false,
      kind: 'plugin',
      root,
      errors: [`manifest.json: invalid JSON (${error instanceof Error ? error.message : String(error)})`],
      warnings,
      issues,
    }
  }

  let kind: ArtifactKind = 'plugin'
  let normalizedPlugin: VersionedPluginManifest | undefined
  let validation
  if (manifest.type === 'product-type-package') {
    kind = 'product-type'
    validation = validateProductTypePackage(manifest)
    const definitionPath = path.join(root, 'product-type.json')
    if (!existsSync(definitionPath)) errors.push('product-type.json: file is required')
    else {
      try {
        const definition = validateProductTypeDefinition(readJson(definitionPath))
        issues.push(...definition.issues)
        errors.push(...definition.issues.filter((issue) => issue.severity === 'error').map(message))
        warnings.push(...definition.issues.filter((issue) => issue.severity === 'warning').map(message))
        if (
          validation.normalized &&
          definition.normalized &&
          validation.normalized.productTypeKey !== definition.normalized.key
        ) errors.push('productTypeKey: must match product-type.json key')
      } catch (error) {
        errors.push(`product-type.json: invalid JSON (${error instanceof Error ? error.message : String(error)})`)
      }
    }
  } else if (manifest.type === 'renderer-package') {
    kind = 'renderer'
    validation = validateRendererPackage(manifest)
  } else {
    validation = validateVersionedPluginManifest(manifest)
    normalizedPlugin = validation.normalized
    if (validation.normalized) {
      const compatibility = validateArtifactCompatibility(validation.normalized)
      issues.push(...compatibility.issues)
      errors.push(...compatibility.issues.filter((issue) => issue.severity === 'error').map(message))
      warnings.push(...compatibility.issues.filter((issue) => issue.severity === 'warning').map(message))
    }
  }
  issues.push(...validation.issues)
  errors.push(...validation.issues.filter((issue) => issue.severity === 'error').map(message))
  warnings.push(...validation.issues.filter((issue) => issue.severity === 'warning').map(message))
  const entries = normalizedPlugin ? getPluginManifestEntries(normalizedPlugin)
    : validation.normalized && 'entry' in validation.normalized ? [{ path: 'entry', entry: validation.normalized.entry }] : []
  for (const { path: issuePath, entry } of entries) {
    let issue: ValidationIssue | undefined
    if (!isSafeRelativePath(entry)) issue = { code: 'invalid_entry', path: issuePath, message: `unsafe relative path "${entry}"`, severity: 'error' }
    else {
      const file = path.join(root, entry)
      if (!existsSync(file) || !statSync(file).isFile()) issue = {
        code: 'missing_entry', path: issuePath, message: `file not found (${entry}); run "emporion build ${root}"`, severity: 'error',
      }
    }
    if (issue) {
      issues.push(issue)
      errors.push(message(issue))
    }
  }
  if (path.basename(root) !== String(
    kind === 'plugin'
      ? validation.normalized && 'id' in validation.normalized ? validation.normalized.id : ''
      : kind === 'renderer'
        ? validation.normalized && 'rendererKey' in validation.normalized ? validation.normalized.rendererKey : ''
        : validation.normalized && 'productTypeKey' in validation.normalized ? validation.normalized.productTypeKey : '',
  )) {
    warnings.push('folder: artifact folder should match its canonical ID')
  }
  return {
    valid: errors.length === 0, kind, root, errors, warnings, issues, manifest,
    ...(normalizedPlugin ? { normalizedPlugin } : {}),
  }
}

export const assertValidArtifact = (target: string): ArtifactValidation => {
  const validation = validateArtifact(target)
  if (!validation.valid) throw new Error(validation.errors.join('\n'))
  return validation
}
