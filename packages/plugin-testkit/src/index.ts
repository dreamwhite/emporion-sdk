import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import AdmZip from 'adm-zip'
import {
  HTML_POLICY_MAX_OUTPUT_CHARACTERS,
  buildDefaultConfigFromSchema,
  normalizeBlockConfigWithSchema,
  sanitizeRuntimeHtml,
  validateBlockConfigWithSchema,
  getPluginManifestEntries,
  validateArtifactCompatibility,
  validateVersionedPluginManifest,
  validateProductTypeDefinition,
  validateProductTypePackage,
  validateRendererPackage,
  type BlockRenderContext,
  type BlockRenderModule,
  type FieldRendererInput,
  type FieldRendererModule,
  type DeepReadonly,
  type PluginCategoryData,
  type PluginProductData,
  type ValidationResult,
  type ValidationIssue,
} from '@emporion/plugin-sdk'

export interface TestkitLimits {
  timeoutMs: number
  maxOutputCharacters: number
}

export const DEFAULT_TESTKIT_LIMITS: Readonly<TestkitLimits> = {
  timeoutMs: 1_000,
  maxOutputCharacters: HTML_POLICY_MAX_OUTPUT_CHARACTERS,
}

export const deepFreeze = <T>(value: T): DeepReadonly<T> => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value as DeepReadonly<T>
  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child)
  return Object.freeze(value) as DeepReadonly<T>
}

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Renderer timed out after ${timeoutMs}ms`)), timeoutMs)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const finalizeHtml = (value: unknown, limits: TestkitLimits): string => {
  if (typeof value !== 'string') throw new Error('Renderer output must be an HTML string')
  if (value.length > limits.maxOutputCharacters) {
    throw new Error(`Renderer output exceeds ${limits.maxOutputCharacters} characters`)
  }
  return sanitizeRuntimeHtml(value, { maxOutputCharacters: limits.maxOutputCharacters })
}

export const runBlockRenderer = async <
  Props extends Record<string, unknown>,
  Data extends Record<string, unknown>,
>({
  module,
  props,
  context,
  limits = DEFAULT_TESTKIT_LIMITS,
}: {
  module: BlockRenderModule<Props, Data>
  props: Props
  context: BlockRenderContext<Data>
  limits?: TestkitLimits
}): Promise<string> => {
  const output = await withTimeout(
    Promise.resolve(module.render(deepFreeze(props), deepFreeze(context))),
    limits.timeoutMs,
  )
  return finalizeHtml(output, limits)
}

export const runFieldRenderer = async <Input extends FieldRendererInput>({
  module,
  input,
  limits = DEFAULT_TESTKIT_LIMITS,
}: {
  module: FieldRendererModule<Input>
  input: Input
  limits?: TestkitLimits
}): Promise<string> => {
  const output = await withTimeout(
    Promise.resolve(module.render(deepFreeze(input) as Readonly<Input>)),
    limits.timeoutMs,
  )
  return finalizeHtml(output, limits)
}

export const loadCommonJsRenderer = ({
  sourceCode,
  filename = 'plugin/index.cjs',
  timeoutMs = DEFAULT_TESTKIT_LIMITS.timeoutMs,
}: {
  sourceCode: string
  filename?: string
  timeoutMs?: number
}): { render: (...args: unknown[]) => unknown } => {
  const sandbox = Object.create(null) as {
    module: { exports: Record<string, unknown> }
    exports: Record<string, unknown>
  }
  sandbox.module = { exports: Object.create(null) as Record<string, unknown> }
  sandbox.exports = sandbox.module.exports
  const context = vm.createContext(sandbox, {
    name: 'emporion-plugin-testkit',
    codeGeneration: { strings: false, wasm: false },
  })
  new vm.Script(`"use strict";\n${sourceCode}`, { filename }).runInContext(context, { timeout: timeoutMs })
  const render = sandbox.module.exports.render
  if (typeof render !== 'function') throw new Error('Plugin module must export render')
  return { render: render as (...args: unknown[]) => unknown }
}

export const createMockCategory = (
  overrides: Partial<PluginCategoryData> = {},
): PluginCategoryData => ({
  id: 'category-1',
  name: 'Category',
  slug: 'category',
  href: '/category',
  description: null,
  image: null,
  parentId: null,
  order: 0,
  status: 'active',
  ...overrides,
})

export const createMockProduct = (
  overrides: Partial<PluginProductData> = {},
): PluginProductData => ({
  id: 'product-1',
  name: 'Product',
  slug: 'product',
  href: '/products/product',
  publicCode: null,
  description: null,
  image: null,
  price: 10,
  status: 'active',
  isPurchasable: true,
  availableStock: 1,
  categoryIds: [],
  ...overrides,
})

export const assertHtmlSnapshot = (actual: string, expected: string): void =>
  assert.equal(actual.replace(/\r\n/g, '\n').trim(), expected.replace(/\r\n/g, '\n').trim())

export const verifyBlockConfig = ({
  schema,
  defaultConfig,
  input,
}: {
  schema: unknown
  defaultConfig?: Record<string, unknown>
  input: unknown
}): {
  valid: boolean
  errors: string[]
  config: Record<string, unknown>
} => {
  const fallback = defaultConfig ?? buildDefaultConfigFromSchema(schema)
  const config = normalizeBlockConfigWithSchema({ schema, incomingConfig: input, fallbackConfig: fallback })
  const valid = validateBlockConfigWithSchema(schema, config)
  return { valid, errors: valid ? [] : ['config does not conform to schema'], config }
}

const packageResult = (validation: ValidationResult<unknown>, issues: ValidationIssue[]): ValidationResult<unknown> => {
  const errors = validation.errors.concat(issues.filter((issue) => issue.severity === 'error')
    .map((issue) => `${issue.path}: ${issue.message}`))
  const { normalized, ...result } = validation
  return {
    ...result,
    valid: errors.length === 0,
    errors,
    warnings: validation.warnings.concat(issues.filter((issue) => issue.severity === 'warning')
      .map((issue) => `${issue.path}: ${issue.message}`)),
    issues: [...result.issues, ...issues],
    ...(errors.length === 0 && normalized !== undefined ? { normalized } : {}),
  }
}

const verifyFiles = (read: (file: string) => Buffer | undefined): ValidationResult<unknown> => {
  const file = read('manifest.json')
  if (!file) return packageResult({ valid: true, errors: [], warnings: [], issues: [] }, [
    missingFile('manifest.json', 'is required'),
  ])
  const manifest = JSON.parse(file.toString('utf8')) as Record<string, unknown>
  if (manifest?.type === 'product-type-package') {
    const validation = validateProductTypePackage(manifest)
    const definitionFile = read('product-type.json')
    if (!definitionFile) return packageResult(validation, [missingFile('product-type.json', 'is required')])
    const definition = validateProductTypeDefinition(JSON.parse(definitionFile.toString('utf8')))
    const issues = [...definition.issues]
    if (validation.normalized && definition.normalized && validation.normalized.productTypeKey !== definition.normalized.key) {
      issues.push({ code: 'identity_mismatch', path: 'productTypeKey', severity: 'error', message: 'must match product-type.json key' })
    }
    return packageResult(validation, issues)
  }
  if (manifest?.type === 'renderer-package') {
    const validation = validateRendererPackage(manifest)
    const entry = validation.normalized?.entry
    return entry && !read(entry) ? packageResult(validation, [missingFile('entry', `file not found (${entry})`)]) : validation
  }
  const validation = validateVersionedPluginManifest(manifest)
  if (!validation.normalized) return validation
  const compatibility = validateArtifactCompatibility(validation.normalized)
  const issues = getPluginManifestEntries(validation.normalized).flatMap(({ path, entry }) =>
    read(entry) ? [] : [missingFile(path, `file not found (${entry})`)])
  return packageResult(validation, [...compatibility.issues, ...issues])
}

const missingFile = (path: string, message: string): ValidationIssue =>
  ({ code: 'missing_file', path, message, severity: 'error' })

export const verifyPackage = (target: string): ValidationResult<unknown> => {
  const empty = { valid: true, errors: [], warnings: [], issues: [] }
  try {
    if (target.endsWith('.zip')) {
      const zip = new AdmZip(target)
      const manifests = zip.getEntries().filter(
        (entry) => !entry.isDirectory && (entry.entryName === 'manifest.json' || entry.entryName.endsWith('/manifest.json')),
      )
      if (manifests.length !== 1) return packageResult(empty, [missingFile('manifest.json', 'ZIP must contain exactly one manifest')])
      const prefix = manifests[0]!.entryName.slice(0, -'manifest.json'.length)
      return verifyFiles((file) => zip.readFile(prefix + file) ?? undefined)
    }
    const root = path.resolve(target)
    return verifyFiles((file) => {
      try {
        return readFileSync(path.join(root, file))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
        throw error
      }
    })
  } catch (error) {
    return packageResult(empty, [{
      code: 'invalid_artifact', path: 'manifest.json', severity: 'error',
      message: error instanceof Error ? error.message : String(error),
    }])
  }
}
