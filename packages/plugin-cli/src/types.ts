import type { ValidationIssue, VersionedPluginManifest } from '@emporion/plugin-sdk'

export type ArtifactKind = 'plugin' | 'product-type' | 'renderer'

export interface ArtifactValidation {
  valid: boolean
  kind: ArtifactKind
  root: string
  errors: string[]
  warnings: string[]
  issues: ValidationIssue[]
  manifest?: Record<string, unknown>
  normalizedPlugin?: VersionedPluginManifest
}

export interface CreateOptions {
  cwd?: string
  id: string
  name?: string
  target?: string
  force?: boolean
}
