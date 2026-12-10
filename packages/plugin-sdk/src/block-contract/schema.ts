/**
 * Minimal JSON-schema-like node shape supported by the block config helpers.
 *
 * The SDK intentionally accepts `unknown` schema input at API boundaries; this
 * type documents the subset used for defaults, normalization, and validation.
 */
export type BlockSchemaNode = {
  type?: unknown
  default?: unknown
  properties?: Record<string, unknown>
  items?: unknown
}

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

export const asObjectRecord = (value: unknown): Record<string, unknown> =>
  (isPlainObject(value) ? (value as Record<string, unknown>) : {})

export const asSchemaNode = (value: unknown): BlockSchemaNode =>
  (isPlainObject(value) ? (value as BlockSchemaNode) : {})

export const scalarTypeDefault = (schemaType: string): unknown => {
  switch (schemaType) {
    case 'string':
      return ''
    case 'number':
    case 'integer':
      return 0
    case 'boolean':
      return false
    case 'array':
      return []
    case 'object':
      return {}
    default:
      return null
  }
}
