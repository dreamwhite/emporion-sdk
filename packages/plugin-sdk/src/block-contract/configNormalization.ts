import {
  asObjectRecord,
  asSchemaNode,
  scalarTypeDefault,
  type BlockSchemaNode,
} from './schema'

/**
 * Builds a complete block configuration object using `default` values and
 * scalar fallbacks from a supported schema node.
 */
export const buildDefaultConfigFromSchema = (schema: unknown): Record<string, unknown> => {
  const node = asSchemaNode(schema)
  const build = (current: BlockSchemaNode): unknown => {
    if (current.default !== undefined) return current.default
    const schemaType = typeof current.type === 'string' ? current.type : undefined
    if (schemaType === 'object') {
      const sourceProperties = asObjectRecord(current.properties)
      const value: Record<string, unknown> = {}
      Object.entries(sourceProperties).forEach(([key, rawProp]) => {
        value[key] = build(asSchemaNode(rawProp))
      })
      return value
    }
    if (schemaType === 'array') return []
    return scalarTypeDefault(schemaType || '')
  }
  return asObjectRecord(build(node))
}

/**
 * Coerces incoming block config values to the supported schema shape while
 * falling back to a known-good config for invalid or missing values.
 */
export const normalizeBlockConfigWithSchema = ({
  schema,
  incomingConfig,
  fallbackConfig,
}: {
  schema: unknown
  incomingConfig: unknown
  fallbackConfig: Record<string, unknown>
}): Record<string, unknown> => {
  const node = asSchemaNode(schema)
  const normalize = (current: BlockSchemaNode, rawValue: unknown, fallbackValue: unknown): unknown => {
    const schemaType = typeof current.type === 'string' ? current.type : undefined
    if (!schemaType) return rawValue ?? fallbackValue

    if (schemaType === 'object') {
      const source = asObjectRecord(rawValue)
      const fallback = asObjectRecord(fallbackValue)
      const properties = asObjectRecord(current.properties)
      const output: Record<string, unknown> = {}
      Object.entries(properties).forEach(([key, rawProp]) => {
        output[key] = normalize(asSchemaNode(rawProp), source[key], fallback[key])
      })
      return output
    }

    if (schemaType === 'array') {
      if (!Array.isArray(rawValue)) return Array.isArray(fallbackValue) ? fallbackValue : []
      const itemSchema = asSchemaNode(current.items)
      if (!itemSchema.type) return rawValue
      return rawValue.map((entry) => normalize(itemSchema, entry, undefined))
    }

    if (schemaType === 'string') return typeof rawValue === 'string' ? rawValue : String(fallbackValue ?? '')
    if (schemaType === 'boolean') return typeof rawValue === 'boolean' ? rawValue : Boolean(fallbackValue)
    if (schemaType === 'number' || schemaType === 'integer') {
      if (typeof rawValue === 'number' && Number.isFinite(rawValue)) return rawValue
      if (typeof rawValue === 'string' && rawValue.trim()) {
        const parsed = Number(rawValue)
        if (Number.isFinite(parsed)) return parsed
      }
      return typeof fallbackValue === 'number' && Number.isFinite(fallbackValue)
        ? fallbackValue
        : (scalarTypeDefault(schemaType) as number)
    }
    return rawValue ?? fallbackValue
  }

  return asObjectRecord(normalize(node, incomingConfig, fallbackConfig))
}
