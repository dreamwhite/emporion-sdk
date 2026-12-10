import type { PluginConfigSchema } from './types';
type PluginConfig = Record<string, unknown>;

type RecordValue = Record<string, unknown>;

const isObject = (value: unknown): value is RecordValue =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const typeMatches = (type: unknown, value: unknown): boolean => {
  switch (type) {
    case 'object': return isObject(value);
    case 'array': return Array.isArray(value);
    case 'string': return typeof value === 'string';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'boolean': return typeof value === 'boolean';
    default: return true;
  }
};

const validateNode = (schema: unknown, value: unknown, path: string, errors: string[]): void => {
  if (!isObject(schema)) {
    errors.push(`${path}: schema must be an object`);
    return;
  }
  if (!typeMatches(schema.type, value)) errors.push(`${path}: has invalid type`);
  if (Array.isArray(schema.enum) && !schema.enum.some((candidate) => Object.is(candidate, value))) {
    errors.push(`${path}: must be one of the declared values`);
  }
  if (typeof value === 'string') {
    if (typeof schema.minLength === 'number' && value.length < schema.minLength) errors.push(`${path}: is too short`);
    if (typeof schema.maxLength === 'number' && value.length > schema.maxLength) errors.push(`${path}: is too long`);
    if (typeof schema.pattern === 'string') {
      try {
        if (!new RegExp(schema.pattern).test(value)) errors.push(`${path}: has an invalid format`);
      } catch {
        errors.push(`${path}: schema pattern is invalid`);
      }
    }
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${path}: is below minimum`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${path}: is above maximum`);
  }
  if (Array.isArray(value)) {
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) errors.push(`${path}: has too few items`);
    if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) errors.push(`${path}: has too many items`);
    if (schema.items !== undefined) value.forEach((item, index) => validateNode(schema.items, item, `${path}[${index}]`, errors));
  }
  if (isObject(value) && schema.type === 'object') {
    const properties = isObject(schema.properties) ? schema.properties : {};
    const required = Array.isArray(schema.required) ? schema.required : [];
    for (const key of required) {
      if (typeof key === 'string' && value[key] === undefined) errors.push(`${path}.${key}: is required`);
    }
    for (const [key, child] of Object.entries(properties)) {
      if (value[key] !== undefined) validateNode(child, value[key], `${path}.${key}`, errors);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) if (!(key in properties)) errors.push(`${path}.${key}: is not allowed`);
    }
  }
};

export const validatePluginConfig = (
  schema: PluginConfigSchema | undefined,
  config: unknown,
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  if (schema) validateNode(schema, config, 'config', errors);
  else if (!isObject(config)) errors.push('config: must be an object');
  return { valid: errors.length === 0, errors };
};

export const validatePluginConfigSchema = (schema: unknown): string[] => {
  const errors: string[] = [];
  if (!isObject(schema) || schema.type !== 'object' || !isObject(schema.properties)) {
    errors.push('schema: must define an object with properties');
  }
  return errors;
};

export const getPluginConfigDefaults = (schema: PluginConfigSchema): PluginConfig => {
  const result: RecordValue = {};
  const properties = isObject(schema.properties) ? schema.properties : {};
  for (const [key, child] of Object.entries(properties)) {
    if (!isObject(child)) continue;
    if (child.default !== undefined) result[key] = clone(child.default);
    else if (child.type === 'object' && isObject(child.properties)) result[key] = getPluginConfigDefaults(child as unknown as PluginConfigSchema);
    else if (child.type === 'array') result[key] = [];
  }
  return result;
};

export const projectPluginPublicConfig = (
  config: PluginConfig,
  publicProperties: readonly string[],
): PluginConfig => {
  const result: RecordValue = {};
  for (const key of publicProperties) if (Object.prototype.hasOwnProperty.call(config, key)) result[key] = clone(config[key]);
  return result;
};
