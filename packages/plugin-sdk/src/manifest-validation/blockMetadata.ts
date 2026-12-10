import {
  SEMVER_LIKE_REGEX,
  isNonEmptyString,
  isPlainObject,
  isPositiveInteger,
  pushValidationError,
} from './common';

const BLOCK_RUNTIME_MODE_VALUES = new Set(['storefront-runtime', 'preview-only', 'admin-only']);
const BLOCK_STOREFRONT_LAYOUT_VALUES = new Set(['contained', 'full-bleed', 'raw']);
const BUILDER_FIELD_TYPE_ALIASES: Record<string, string> = {
  image: 'media-picker',
  richtext: 'rich-text',
};
const BUILDER_FIELD_TYPE_VALUES = new Set([
  'text',
  'textarea',
  'number',
  'boolean',
  'select',
  'multi-select',
  'color',
  'icon-picker',
  'media-picker',
  'category-picker',
  'product-picker',
  'repeater',
  'rich-text',
]);

const isSupportedBuilderFieldType = (value: unknown): boolean => {
  if (typeof value !== 'string') return false;
  const normalized = value.trim();
  if (!normalized.length) return false;
  return BUILDER_FIELD_TYPE_VALUES.has(BUILDER_FIELD_TYPE_ALIASES[normalized] ?? normalized);
};

const validateExplicitBuilderFieldTypes = (
  schema: unknown,
  errors: string[],
  path = 'blockMetadata.schema',
): void => {
  if (!isPlainObject(schema)) return;
  const builder = isPlainObject(schema['x-builder'])
    ? schema['x-builder']
    : isPlainObject(schema.xBuilder)
      ? schema.xBuilder
      : null;
  const explicitType = builder?.fieldType ?? builder?.type;
  if (explicitType !== undefined && !isSupportedBuilderFieldType(explicitType)) {
    pushValidationError(errors, `${path} has unsupported x-builder field type "${String(explicitType)}"`);
  }
  const normalizedExplicitType =
    typeof explicitType === 'string'
      ? BUILDER_FIELD_TYPE_ALIASES[explicitType.trim()] ?? explicitType.trim()
      : '';
  if (normalizedExplicitType === 'icon-picker' && schema.type !== 'string') {
    pushValidationError(errors, `${path} has x-builder field type "icon-picker" but schema type is not "string"`);
  }

  if (isPlainObject(schema.properties)) {
    Object.entries(schema.properties).forEach(([key, childSchema]) => {
      validateExplicitBuilderFieldTypes(childSchema, errors, `${path}.properties.${key}`);
    });
  }
  if (schema.items !== undefined) {
    validateExplicitBuilderFieldTypes(schema.items, errors, `${path}.items`);
  }
};

const validateCategoryDataRequirement = (
  value: unknown,
  errors: string[],
): void => {
  if (!isPlainObject(value)) {
    pushValidationError(errors, 'blockMetadata.dataRequirements.categories must be an object when provided');
    return;
  }

  if (!isNonEmptyString(value.idsProp)) {
    pushValidationError(errors, 'blockMetadata.dataRequirements.categories.idsProp is required');
  }
};

const validateDataRequirements = (
  value: unknown,
  errors: string[],
): void => {
  if (value === undefined) return;
  if (!isPlainObject(value)) {
    pushValidationError(errors, 'blockMetadata.dataRequirements must be an object when provided');
    return;
  }
  if (value.categories !== undefined) {
    validateCategoryDataRequirement(value.categories, errors);
  }
};

export const validateBlockProviderMetadataV1 = (
  blockMetadata: unknown,
  errors: string[],
): void => {
  if (!isPlainObject(blockMetadata)) {
    pushValidationError(errors, 'Block provider plugins must include blockMetadata');
    return;
  }

  if (!isNonEmptyString(blockMetadata.type)) {
    pushValidationError(errors, 'blockMetadata.type is required');
  }
  if (!isNonEmptyString(blockMetadata.category)) {
    pushValidationError(errors, 'blockMetadata.category is required');
  }
  if (!isNonEmptyString(blockMetadata.labelKey) && !isNonEmptyString(blockMetadata.label)) {
    pushValidationError(errors, 'blockMetadata.labelKey or blockMetadata.label is required');
  }
  if (!isNonEmptyString(blockMetadata.version) || !SEMVER_LIKE_REGEX.test(String(blockMetadata.version))) {
    pushValidationError(errors, 'blockMetadata.version must follow semantic versioning (e.g., 1.0.0)');
  }

  const runtimeMode = typeof blockMetadata.runtimeMode === 'string' ? blockMetadata.runtimeMode.trim() : '';
  if (!runtimeMode || !BLOCK_RUNTIME_MODE_VALUES.has(runtimeMode)) {
    pushValidationError(
      errors,
      'blockMetadata.runtimeMode is required and must be one of storefront-runtime, preview-only, admin-only',
    );
  }
  if (
    blockMetadata.storefrontLayout !== undefined &&
    (typeof blockMetadata.storefrontLayout !== 'string' ||
      !BLOCK_STOREFRONT_LAYOUT_VALUES.has(blockMetadata.storefrontLayout.trim()))
  ) {
    pushValidationError(
      errors,
      'blockMetadata.storefrontLayout must be one of contained, full-bleed, raw when provided',
    );
  }

  const defaultConfig = isPlainObject(blockMetadata.defaultConfig)
    ? blockMetadata.defaultConfig
    : isPlainObject(blockMetadata.defaultProps)
      ? blockMetadata.defaultProps
      : null;
  if (!defaultConfig) {
    pushValidationError(errors, 'blockMetadata.defaultConfig (or legacy defaultProps) is required');
  }

  const schema = isPlainObject(blockMetadata.schema)
    ? blockMetadata.schema
    : isPlainObject(blockMetadata.configSchema)
      ? blockMetadata.configSchema
      : isPlainObject(blockMetadata.propsSchema)
        ? blockMetadata.propsSchema
        : null;
  if (
    blockMetadata.schema !== undefined &&
    !isPlainObject(blockMetadata.schema)
  ) {
    pushValidationError(errors, 'blockMetadata.schema must be an object when provided');
  }
  if (
    blockMetadata.configSchema !== undefined &&
    !isPlainObject(blockMetadata.configSchema)
  ) {
    pushValidationError(errors, 'blockMetadata.configSchema must be an object when provided');
  }
  if (
    blockMetadata.propsSchema !== undefined &&
    !isPlainObject(blockMetadata.propsSchema)
  ) {
    pushValidationError(errors, 'blockMetadata.propsSchema must be an object when provided');
  }
  if (!schema) {
    pushValidationError(
      errors,
      'blockMetadata.schema (or configSchema/propsSchema) is required for block-provider@v1',
    );
  } else {
    validateExplicitBuilderFieldTypes(schema, errors);
  }

  if (blockMetadata.configVersion !== undefined && !isPositiveInteger(blockMetadata.configVersion)) {
    pushValidationError(errors, 'blockMetadata.configVersion must be a positive integer when provided');
  }

  validateDataRequirements(blockMetadata.dataRequirements, errors);
};
