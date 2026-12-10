import {
  asObjectRecord,
  asSchemaNode,
  isPlainObject,
  type BlockSchemaNode,
} from './schema'

/**
 * Returns whether a block config already conforms to the supported schema
 * subset used by the SDK block contract helpers.
 */
export const validateBlockConfigWithSchema = (schema: unknown, config: unknown): boolean => {
  const node = asSchemaNode(schema)
  const validate = (current: BlockSchemaNode, value: unknown): boolean => {
    const schemaType = typeof current.type === 'string' ? current.type : undefined
    if (!schemaType) return true
    if (schemaType === 'object') {
      if (!isPlainObject(value)) return false
      const properties = asObjectRecord(current.properties)
      return Object.entries(properties).every(([key, rawProp]) =>
        validate(asSchemaNode(rawProp), (value as Record<string, unknown>)[key]),
      )
    }
    if (schemaType === 'array') {
      if (!Array.isArray(value)) return false
      const itemSchema = asSchemaNode(current.items)
      if (!itemSchema.type) return true
      return value.every((entry) => validate(itemSchema, entry))
    }
    if (schemaType === 'string') return typeof value === 'string'
    if (schemaType === 'boolean') return typeof value === 'boolean'
    if (schemaType === 'number' || schemaType === 'integer') return typeof value === 'number' && Number.isFinite(value)
    return true
  }
  return validate(node, config)
}
