import type {
  ArtifactCompatibilityOptions,
  BlockMetadataV1,
  BlockProviderCapabilityV1,
  CatalogFieldType,
  CatalogMetadataV1,
  PluginCapabilityV1,
  PluginConfigSchema,
  PluginDataPermission,
  PluginManifestV1,
  PluginManifestV2,
  PluginContribution,
  VersionedPluginManifest,
  ProductTypeDefinitionV1,
  ProductTypeFieldV1,
  ProductTypeLayoutSectionV1,
  ProductTypePackageManifestV1,
  ProductTypeVariantConfigV1,
  CatalogFieldProviderCapabilityV1,
  RendererPackageManifestV1,
  RendererSupportedFieldType,
  RendererSurface,
  ValidationIssue,
  ValidationResult,
  StorefrontPositionV1,
  AdminExtensionIconV1,
} from './types';
import { validatePluginConfigSchema } from './pluginConfig';

export const EXACT_SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;
export const SDK_MANIFEST_SCHEMA_VERSION = '1.0' as const;
export const SDK_ARTIFACT_FORMAT_VERSION = '1.0' as const;
export const DEFAULT_PLATFORM_API_VERSION = '1.0.0' as const;
export const DEFAULT_RUNNER_VERSION = '1.0.0' as const;

const ID_PATTERN = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/;
const ENTRY_PATTERN = /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))(?!.*\\)[a-zA-Z0-9._/-]+$/;
const NAMESPACED_EXTENSION_PATTERN = /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/;
const CAPABILITY_PATTERN = /^(block-provider|catalog-field-provider)(?::([a-z0-9][a-z0-9._-]*))?@v1$/;
const STOREFRONT_POSITIONS = new Set<StorefrontPositionV1>(['bottom-right', 'bottom-left', 'top-right', 'top-left']);
const ADMIN_EXTENSION_ICONS = new Set<AdminExtensionIconV1>([
  'brand-whatsapp', 'message-circle', 'settings', 'puzzle', 'megaphone', 'phone', 'shopping-bag', 'circle-help',
]);

const CATALOG_FIELD_TYPES = new Set<CatalogFieldType>([
  'text',
  'textarea',
  'number',
  'boolean',
  'select',
  'richtext',
  'media',
  'date',
]);
const BUILDER_FIELD_TYPES = new Set([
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
const LAYOUT_ZONES = new Set(['summary', 'highlights', 'specs', 'details', 'sidebar', 'documents']);
const LAYOUT_TYPES = new Set(['stack', 'spec-table', 'accordion', 'rich-text', 'two-column', 'grid', 'list']);
const RENDERER_SURFACES = new Set<RendererSurface>(['admin', 'storefront', 'both']);
const RENDERER_FIELD_TYPES = new Set<RendererSupportedFieldType>([
  'text', 'textarea', 'number', 'boolean', 'select',
]);
const SUPPORTED_DATA_PERMISSIONS = new Set<PluginDataPermission>([
  'read:catalog.categories',
  'read:catalog.products',
]);

type RecordValue = Record<string, unknown>;

const isObject = (value: unknown): value is RecordValue =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const clone = <T>(value: T): T =>
  JSON.parse(JSON.stringify(value)) as T;

const addIssue = (
  issues: ValidationIssue[],
  code: string,
  path: string,
  message: string,
  severity: ValidationIssue['severity'] = 'error',
  suggestion?: string,
): void => {
  issues.push({ code, path, message, severity, ...(suggestion ? { suggestion } : {}) });
};

const result = <Normalized>(
  issues: ValidationIssue[],
  normalized?: Normalized,
): ValidationResult<Normalized> => {
  const errors = issues
    .filter((issue) => issue.severity === 'error')
    .map((issue) => `${issue.path}: ${issue.message}`);
  const warnings = issues
    .filter((issue) => issue.severity === 'warning')
    .map((issue) => `${issue.path}: ${issue.message}`);
  return {
    valid: errors.length === 0,
    issues,
    errors,
    warnings,
    ...(errors.length === 0 && normalized !== undefined ? { normalized } : {}),
  };
};

const requireText = (
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): string => {
  const normalized = text(value);
  if (!normalized) addIssue(issues, 'required', path, 'is required');
  return normalized;
};

const validateId = (
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): string => {
  const normalized = requireText(value, path, issues);
  if (normalized && !ID_PATTERN.test(normalized)) {
    addIssue(
      issues,
      'invalid_id',
      path,
      'must use lowercase letters, numbers, dots, underscores, or hyphens and cannot end with punctuation',
    );
  }
  return normalized;
};

const validateSemver = (
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): string => {
  const normalized = requireText(value, path, issues);
  if (normalized && !EXACT_SEMVER_PATTERN.test(normalized)) {
    addIssue(issues, 'invalid_semver', path, 'must be an exact semantic version (x.y.z)');
  }
  return normalized;
};

const validateUnknownProperties = (
  value: RecordValue,
  allowed: readonly string[],
  path: string,
  issues: ValidationIssue[],
  severity: ValidationIssue['severity'],
): void => {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(value)) {
    if (!allowedSet.has(key)) {
      addIssue(
        issues,
        'unknown_property',
        path ? `${path}.${key}` : key,
        'is not part of the v1 contract; put namespaced future metadata in extensions',
        severity,
      );
    }
  }
};

const validateExtensions = (
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): void => {
  if (value === undefined) return;
  if (!isObject(value)) {
    addIssue(issues, 'invalid_extensions', path, 'must be an object');
    return;
  }
  for (const key of Object.keys(value)) {
    if (!NAMESPACED_EXTENSION_PATTERN.test(key)) {
      addIssue(
        issues,
        'invalid_extension_namespace',
        `${path}.${key}`,
        'extension keys must be namespaced (for example com.example.feature)',
      );
    }
  }
};

const normalizeSchemaProperty = (
  value: unknown,
  path: string,
  issues: ValidationIssue[],
  legacy: boolean,
): RecordValue => {
  if (!isObject(value)) {
    addIssue(issues, 'invalid_schema', path, 'must be an object');
    return {};
  }
  const output = clone(value);
  const legacyBuilder = isObject(output.xBuilder) ? output.xBuilder : undefined;
  if (legacyBuilder && output['x-builder'] === undefined) {
    output['x-builder'] = legacyBuilder;
    delete output.xBuilder;
    addIssue(
      issues,
      'legacy_alias',
      `${path}.xBuilder`,
      'xBuilder is deprecated; use x-builder',
      legacy ? 'warning' : 'error',
    );
  }
  if (isObject(output['x-builder'])) {
    const builder = output['x-builder'];
    if (builder.type !== undefined && builder.fieldType === undefined) {
      builder.fieldType = builder.type;
      delete builder.type;
      addIssue(
        issues,
        'legacy_alias',
        `${path}.x-builder.type`,
        'type is deprecated; use fieldType',
        legacy ? 'warning' : 'error',
      );
    }
    if (!BUILDER_FIELD_TYPES.has(text(builder.fieldType))) {
      addIssue(
        issues,
        'unsupported_builder_field',
        `${path}.x-builder.fieldType`,
        `has unsupported x-builder field type "${text(builder.fieldType)}"`,
      );
    }
    if (text(builder.fieldType) === 'icon-picker' && output.type !== 'string') {
      addIssue(
        issues,
        'builder_schema_mismatch',
        `${path}.x-builder.fieldType`,
        'icon-picker requires schema type string',
      );
    }
    if (builder.multiple !== undefined && typeof builder.multiple !== 'boolean') {
      addIssue(issues, 'invalid_builder_multiple', `${path}.x-builder.multiple`, 'must be boolean');
    }
    if (builder.visibleWhen !== undefined && !isObject(builder.visibleWhen)) {
      addIssue(issues, 'invalid_builder_visibility', `${path}.x-builder.visibleWhen`, 'must be an object');
    }
    if (builder.picker !== undefined && !isObject(builder.picker)) {
      addIssue(issues, 'invalid_builder_picker', `${path}.x-builder.picker`, 'must be an object');
    }
    if (builder.repeater !== undefined && !isObject(builder.repeater)) {
      addIssue(issues, 'invalid_builder_repeater', `${path}.x-builder.repeater`, 'must be an object');
    }
  }
  if (isObject(output.properties)) {
    for (const [key, child] of Object.entries(output.properties)) {
      output.properties[key] = normalizeSchemaProperty(child, `${path}.properties.${key}`, issues, legacy);
    }
  }
  if (output.items !== undefined) {
    output.items = normalizeSchemaProperty(output.items, `${path}.items`, issues, legacy);
  }
  return output;
};

const normalizeDataRequirements = (
  value: unknown,
  issues: ValidationIssue[],
): BlockMetadataV1['dataRequirements'] => {
  if (value === undefined) return undefined;
  if (!isObject(value)) {
    addIssue(issues, 'invalid_data_requirements', 'blockMetadata.dataRequirements', 'must be an object');
    return undefined;
  }
  validateUnknownProperties(value, ['categories', 'products'], 'blockMetadata.dataRequirements', issues, 'error');
  const output: NonNullable<BlockMetadataV1['dataRequirements']> = {};
  if (value.categories !== undefined) {
    if (!isObject(value.categories)) {
      addIssue(issues, 'invalid_category_requirement', 'blockMetadata.dataRequirements.categories', 'must be an object');
    } else {
      const idsProp = requireText(
        value.categories.idsProp,
        'blockMetadata.dataRequirements.categories.idsProp',
        issues,
      );
      validateUnknownProperties(value.categories, ['idsProp'], 'blockMetadata.dataRequirements.categories', issues, 'error');
      if (idsProp) output.categories = { idsProp };
    }
  }
  if (value.products !== undefined) {
    const product = value.products;
    if (!isObject(product) || !isObject(product.manual) || !isObject(product.automatic)) {
      addIssue(
        issues,
        'invalid_product_requirement',
        'blockMetadata.dataRequirements.products',
        'must define sourceProp, manual.idsProp, and automatic limit/sort settings',
      );
    } else {
      const sourceProp = requireText(product.sourceProp, 'blockMetadata.dataRequirements.products.sourceProp', issues);
      const idsProp = requireText(product.manual.idsProp, 'blockMetadata.dataRequirements.products.manual.idsProp', issues);
      const limitProp = requireText(product.automatic.limitProp, 'blockMetadata.dataRequirements.products.automatic.limitProp', issues);
      const sortBy = text(product.automatic.sortBy);
      const sortOrder = text(product.automatic.sortOrder);
      if (!['createdAt', 'updatedAt', 'name', 'price', 'quantity'].includes(sortBy)) {
        addIssue(issues, 'invalid_product_sort', 'blockMetadata.dataRequirements.products.automatic.sortBy', 'is unsupported');
      }
      if (!['asc', 'desc'].includes(sortOrder)) {
        addIssue(issues, 'invalid_product_sort_order', 'blockMetadata.dataRequirements.products.automatic.sortOrder', 'must be asc or desc');
      }
      if (sourceProp && idsProp && limitProp && sortBy && sortOrder) {
        output.products = {
          sourceProp,
          manual: { idsProp },
          automatic: {
            limitProp,
            sortBy: sortBy as NonNullable<typeof output.products>['automatic']['sortBy'],
            sortOrder: sortOrder as 'asc' | 'desc',
          },
        };
      }
    }
  }
  return output;
};

const normalizeBlockMetadata = (
  raw: unknown,
  issues: ValidationIssue[],
  legacy: boolean,
): BlockMetadataV1 => {
  const value = isObject(raw) ? clone(raw) : {};
  if (!isObject(raw)) addIssue(issues, 'required', 'blockMetadata', 'is required for block-provider@v1');

  if (value.defaultConfig === undefined && isObject(value.defaultProps)) {
    value.defaultConfig = value.defaultProps;
    addIssue(issues, 'legacy_alias', 'blockMetadata.defaultProps', 'use defaultConfig', legacy ? 'warning' : 'error');
  }
  if (value.schema === undefined) {
    const alias = isObject(value.configSchema)
      ? value.configSchema
      : isObject(value.propsSchema)
        ? value.propsSchema
        : undefined;
    if (alias) {
      value.schema = alias;
      addIssue(
        issues,
        'legacy_alias',
        isObject(value.configSchema) ? 'blockMetadata.configSchema' : 'blockMetadata.propsSchema',
        'use schema',
        legacy ? 'warning' : 'error',
      );
    }
  }

  const type = requireText(value.type, 'blockMetadata.type', issues);
  if (!legacy && type && !ID_PATTERN.test(type)) {
    addIssue(issues, 'invalid_id', 'blockMetadata.type', 'must be a canonical lowercase ID');
  }
  const category = requireText(value.category, 'blockMetadata.category', issues);
  if (!text(value.label) && !text(value.labelKey)) {
    addIssue(issues, 'required', 'blockMetadata.label', 'label or labelKey is required');
  }
  const runtimeMode = requireText(value.runtimeMode, 'blockMetadata.runtimeMode', issues);
  if (runtimeMode && !['storefront-runtime', 'preview-only', 'admin-only'].includes(runtimeMode)) {
    addIssue(issues, 'unsupported_runtime_mode', 'blockMetadata.runtimeMode', 'is unsupported');
  }
  const layout = text(value.storefrontLayout);
  if (layout && !['contained', 'full-bleed', 'raw'].includes(layout)) {
    addIssue(issues, 'unsupported_storefront_layout', 'blockMetadata.storefrontLayout', 'is unsupported');
  }
  const version = validateSemver(value.version, 'blockMetadata.version', issues);
  let configVersion = value.configVersion;
  if (configVersion === undefined && legacy) {
    configVersion = 1;
    addIssue(issues, 'legacy_default', 'blockMetadata.configVersion', 'missing value defaults to 1', 'warning');
  } else if (!Number.isInteger(configVersion) || Number(configVersion) < 1) {
    addIssue(issues, 'invalid_config_version', 'blockMetadata.configVersion', 'must be a positive integer');
  }
  if (!isObject(value.defaultConfig)) {
    addIssue(issues, 'required', 'blockMetadata.defaultConfig', 'must be an object');
  }
  const schema = normalizeSchemaProperty(value.schema, 'blockMetadata.schema', issues, legacy);
  if (schema.type !== 'object' || !isObject(schema.properties)) {
    addIssue(issues, 'invalid_config_schema', 'blockMetadata.schema', 'must define an object with properties');
  }
  validateExtensions(value.extensions, 'blockMetadata.extensions', issues);
  validateUnknownProperties(
    value,
    [
      'type', 'category', 'labelKey', 'label', 'icon', 'preview', 'isContainer',
      'runtimeMode', 'storefrontLayout', 'version', 'configVersion', 'defaultConfig',
      'schema', 'dataRequirements', 'extensions',
      ...(legacy ? ['defaultProps', 'propsSchema', 'configSchema'] : []),
    ],
    'blockMetadata',
    issues,
    legacy ? 'warning' : 'error',
  );

  return {
    type,
    category,
    ...(text(value.labelKey) ? { labelKey: text(value.labelKey) } : {}),
    ...(text(value.label) ? { label: text(value.label) } : {}),
    ...(text(value.icon) ? { icon: text(value.icon) } : {}),
    ...(text(value.preview) ? { preview: text(value.preview) } : {}),
    ...(typeof value.isContainer === 'boolean' ? { isContainer: value.isContainer } : {}),
    runtimeMode: runtimeMode as BlockMetadataV1['runtimeMode'],
    ...(layout ? { storefrontLayout: layout as BlockMetadataV1['storefrontLayout'] } : {}),
    version: version as BlockMetadataV1['version'],
    configVersion: Number(configVersion),
    defaultConfig: isObject(value.defaultConfig) ? value.defaultConfig : {},
    schema: schema as unknown as PluginConfigSchema,
    ...(normalizeDataRequirements(value.dataRequirements, issues)
      ? { dataRequirements: normalizeDataRequirements(value.dataRequirements, []) }
      : {}),
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  };
};

const normalizeLayoutSections = (
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
): ProductTypeLayoutSectionV1[] => {
  if (!Array.isArray(raw)) {
    addIssue(issues, 'invalid_layout_sections', path, 'must be an array');
    return [];
  }
  const seen = new Set<string>();
  return raw.flatMap((candidate, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isObject(candidate)) {
      addIssue(issues, 'invalid_layout_section', itemPath, 'must be an object');
      return [];
    }
    const id = validateId(candidate.id, `${itemPath}.id`, issues);
    if (seen.has(id)) addIssue(issues, 'duplicate_id', `${itemPath}.id`, `duplicates layout section ${id}`);
    seen.add(id);
    const title = requireText(candidate.title, `${itemPath}.title`, issues);
    const zone = text(candidate.zone);
    const layoutType = text(candidate.layoutType);
    if (!LAYOUT_ZONES.has(zone)) addIssue(issues, 'unsupported_layout_zone', `${itemPath}.zone`, 'is unsupported');
    if (!LAYOUT_TYPES.has(layoutType)) addIssue(issues, 'unsupported_layout_type', `${itemPath}.layoutType`, 'is unsupported');
    if (!Number.isInteger(candidate.order)) addIssue(issues, 'invalid_order', `${itemPath}.order`, 'must be an integer');
    if (candidate.visibility !== undefined && !isObject(candidate.visibility)) {
      addIssue(issues, 'invalid_visibility', `${itemPath}.visibility`, 'must be an object');
    }
    validateUnknownProperties(candidate, ['id', 'title', 'zone', 'layoutType', 'order', 'visibility'], itemPath, issues, 'error');
    return [{
      id,
      title,
      zone: zone as ProductTypeLayoutSectionV1['zone'],
      layoutType: layoutType as ProductTypeLayoutSectionV1['layoutType'],
      order: Number(candidate.order),
      ...(isObject(candidate.visibility)
        ? {
            visibility: {
              ...(typeof candidate.visibility.collapsible === 'boolean'
                ? { collapsible: candidate.visibility.collapsible }
                : {}),
              ...(typeof candidate.visibility.defaultExpanded === 'boolean'
                ? { defaultExpanded: candidate.visibility.defaultExpanded }
                : {}),
            },
          }
        : {}),
    }];
  });
};

const normalizeProductTypeFields = (
  raw: unknown,
  issues: ValidationIssue[],
  legacy: boolean,
): ProductTypeFieldV1[] => {
  if (!Array.isArray(raw) || raw.length === 0) {
    addIssue(issues, 'invalid_product_fields', 'fields', 'must be a non-empty array');
    return [];
  }
  const seen = new Set<string>();
  return raw.flatMap((candidate, index) => {
    const path = `fields[${index}]`;
    if (!isObject(candidate)) {
      addIssue(issues, 'invalid_product_field', path, 'must be an object');
      return [];
    }
    const value = clone(candidate);
    if (value.displayLabel === undefined && value.label !== undefined) {
      value.displayLabel = value.label;
      addIssue(issues, 'legacy_alias', `${path}.label`, 'use displayLabel', legacy ? 'warning' : 'error');
    }
    if (!isObject(value.storefront)) value.storefront = {};
    const storefront = value.storefront as RecordValue;
    if (value.storefrontZone !== undefined && storefront.zone === undefined) {
      storefront.zone = value.storefrontZone;
      addIssue(issues, 'legacy_alias', `${path}.storefrontZone`, 'use storefront.zone', legacy ? 'warning' : 'error');
    }
    if (value.sectionId !== undefined && storefront.sectionId === undefined) {
      storefront.sectionId = value.sectionId;
      addIssue(issues, 'legacy_alias', `${path}.sectionId`, 'use storefront.sectionId', legacy ? 'warning' : 'error');
    }
    if (value.position !== undefined && storefront.order === undefined) {
      storefront.order = value.position;
      addIssue(issues, 'legacy_alias', `${path}.position`, 'use storefront.order', legacy ? 'warning' : 'error');
    }
    if (storefront.renderer !== undefined && value.rendererKey === undefined) {
      value.rendererKey = storefront.renderer;
      addIssue(issues, 'legacy_alias', `${path}.storefront.renderer`, 'use rendererKey', legacy ? 'warning' : 'error');
    }
    delete storefront.renderer;
    const id = validateId(value.id, `${path}.id`, issues);
    if (seen.has(id)) addIssue(issues, 'duplicate_id', `${path}.id`, `duplicates field ${id}`);
    seen.add(id);
    const displayLabel = requireText(value.displayLabel, `${path}.displayLabel`, issues);
    const type = text(value.type);
    if (!CATALOG_FIELD_TYPES.has(type as CatalogFieldType)) {
      addIssue(issues, 'unsupported_field_type', `${path}.type`, 'is unsupported');
    }
    if (type === 'select' && (!Array.isArray(value.options) || value.options.length === 0)) {
      addIssue(issues, 'missing_select_options', `${path}.options`, 'is required for select fields');
    }
    validateExtensions(value.extensions, `${path}.extensions`, issues);
    const canonical = clone(value) as ProductTypeFieldV1 & RecordValue;
    canonical.id = id;
    canonical.displayLabel = displayLabel;
    canonical.type = type as CatalogFieldType;
    canonical.storefront = storefront;
    delete canonical.label;
    delete canonical.storefrontZone;
    delete canonical.sectionId;
    delete canonical.position;
    return [canonical as ProductTypeFieldV1];
  });
};

const normalizeVariantConfig = (
  raw: unknown,
  issues: ValidationIssue[],
): ProductTypeVariantConfigV1 | undefined => {
  if (raw === undefined) return undefined;
  if (!isObject(raw)) {
    addIssue(issues, 'invalid_variant_config', 'variantConfig', 'must be an object');
    return undefined;
  }
  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') {
    addIssue(issues, 'invalid_variant_config', 'variantConfig.enabled', 'must be boolean');
  }
  if (raw.attributes !== undefined && (!Array.isArray(raw.attributes) || raw.attributes.some((item) => !text(item)))) {
    addIssue(issues, 'invalid_variant_config', 'variantConfig.attributes', 'must be an array of field IDs');
  }
  if (raw.optionLabels !== undefined && !isObject(raw.optionLabels)) {
    addIssue(issues, 'invalid_variant_config', 'variantConfig.optionLabels', 'must be an object');
  }
  return clone(raw) as ProductTypeVariantConfigV1;
};

const normalizeCatalogMetadata = (
  raw: unknown,
  issues: ValidationIssue[],
  legacy: boolean,
): CatalogMetadataV1 => {
  if (!isObject(raw)) {
    addIssue(issues, 'required', 'catalogMetadata', 'is required for catalog-field-provider@v1');
    return { productFields: [] };
  }
  const fieldsIssues: ValidationIssue[] = [];
  const productFields = normalizeProductTypeFields(raw.productFields, fieldsIssues, legacy);
  for (const issue of fieldsIssues) {
    issues.push({ ...issue, path: `catalogMetadata.product${issue.path[0]?.toUpperCase() ?? ''}${issue.path.slice(1)}` });
  }
  let productType: CatalogMetadataV1['productType'];
  if (raw.productType !== undefined) {
    if (!isObject(raw.productType)) {
      addIssue(issues, 'invalid_product_type_identity', 'catalogMetadata.productType', 'must be an object');
    } else {
      productType = {
        key: validateId(raw.productType.key, 'catalogMetadata.productType.key', issues),
        displayLabel: requireText(raw.productType.displayLabel, 'catalogMetadata.productType.displayLabel', issues),
        ...(text(raw.productType.description) ? { description: text(raw.productType.description) } : {}),
      };
    }
  }
  return {
    ...(productType ? { productType } : {}),
    productFields,
    ...(raw.layoutSections !== undefined
      ? { layoutSections: normalizeLayoutSections(raw.layoutSections, 'catalogMetadata.layoutSections', issues) }
      : {}),
    ...(normalizeVariantConfig(raw.variantConfig, issues)
      ? { variantConfig: normalizeVariantConfig(raw.variantConfig, []) }
      : {}),
    ...(isObject(raw.extensions) ? { extensions: raw.extensions } : {}),
  };
};

const normalizeCapabilities = (
  raw: unknown,
  issues: ValidationIssue[],
  legacy: boolean,
): PluginCapabilityV1[] => {
  if (!Array.isArray(raw) || raw.length === 0) {
    addIssue(issues, 'required', 'capabilities', 'must be a non-empty array');
    return [];
  }
  const capabilities: PluginCapabilityV1[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    let capability = text(raw[index]);
    const path = `capabilities[${index}]`;
    if (!capability) {
      addIssue(issues, 'invalid_capability', path, 'must be a string');
      continue;
    }
    if (!capability.includes('@') && /^(block-provider|catalog-field-provider)(?::.+)?$/.test(capability)) {
      capability = `${capability}@v1`;
      addIssue(issues, 'legacy_capability', path, 'capability without @v1 is deprecated', legacy ? 'warning' : 'error');
    }
    const legacyCapabilityPattern = /^(block-provider|catalog-field-provider)(?::([a-zA-Z0-9][a-zA-Z0-9._-]*))?@v1$/;
    if (!(legacy ? legacyCapabilityPattern : CAPABILITY_PATTERN).test(capability)) {
      const hasInvalidSuffix = capability.includes('@') && !/@v1$/.test(capability);
      addIssue(
        issues,
        hasInvalidSuffix ? 'invalid_capability_suffix' : 'unsupported_capability',
        path,
        hasInvalidSuffix
          ? `Capability "${capability}" has invalid contract suffix; use @v1`
          : 'must be block-provider@v1, block-provider:<type>@v1, catalog-field-provider@v1, or catalog-field-provider:<id>@v1',
      );
      continue;
    }
    capabilities.push(capability as PluginCapabilityV1);
  }
  return capabilities;
};

const normalizePermissions = (
  raw: unknown,
  issues: ValidationIssue[],
  legacy: boolean,
): PluginManifestV1['requestedPermissions'] => {
  if (!isObject(raw) || !Array.isArray(raw.externalHosts) || !Array.isArray(raw.data)) {
    addIssue(issues, 'invalid_permissions', 'requestedPermissions', 'must contain externalHosts and data arrays');
    return { externalHosts: [], data: [] };
  }
  const externalHosts = raw.externalHosts.filter((item): item is string => Boolean(text(item)));
  if (externalHosts.length > 0) {
    addIssue(
      issues,
      'network_unavailable',
      'requestedPermissions.externalHosts',
      'direct network access is unavailable in SDK v1; all plugin data must arrive through context.data',
      legacy ? 'warning' : 'error',
    );
  }
  const data: PluginDataPermission[] = [];
  raw.data.forEach((item, index) => {
    const permission = text(item);
    if (SUPPORTED_DATA_PERMISSIONS.has(permission as PluginDataPermission)) {
      data.push(permission as PluginDataPermission);
    } else {
      addIssue(
        issues,
        'unsupported_permission',
        `requestedPermissions.data[${index}]`,
        `"${permission}" is not backed by an SDK v1 resolver`,
        legacy ? 'warning' : 'error',
      );
    }
  });
  return { externalHosts: [], data };
};

const validateRequirementPermissions = (
  manifest: Pick<PluginManifestV1, 'blockMetadata' | 'requestedPermissions'>,
  issues: ValidationIssue[],
): void => {
  if (!('blockMetadata' in manifest) || !manifest.blockMetadata?.dataRequirements) return;
  const requirements = manifest.blockMetadata.dataRequirements;
  const permissions = new Set(manifest.requestedPermissions.data);
  if (requirements.categories && !permissions.has('read:catalog.categories')) {
    addIssue(
      issues,
      'missing_requirement_permission',
      'requestedPermissions.data',
      'categories data requirement needs read:catalog.categories',
    );
  }
  if (requirements.products && !permissions.has('read:catalog.products')) {
    addIssue(
      issues,
      'missing_requirement_permission',
      'requestedPermissions.data',
      'products data requirement needs read:catalog.products',
    );
  }
};

const normalizePluginManifestInternal = (
  input: unknown,
  legacy: boolean,
): ValidationResult<PluginManifestV1> => {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, 'invalid_manifest', '', 'manifest must be an object');
    return result(issues);
  }
  const value = clone(input);
  let schemaVersion = text(value.manifestSchemaVersion);
  if (!schemaVersion) {
    schemaVersion = SDK_MANIFEST_SCHEMA_VERSION;
    addIssue(
      issues,
      'legacy_schema_version',
      'manifestSchemaVersion',
      'missing version defaults to 1.0; add manifestSchemaVersion',
      legacy ? 'warning' : 'error',
    );
  } else if (schemaVersion === '1') {
    schemaVersion = SDK_MANIFEST_SCHEMA_VERSION;
    addIssue(
      issues,
      'legacy_schema_version',
      'manifestSchemaVersion',
      '"1" is deprecated; use "1.0"',
      legacy ? 'warning' : 'error',
    );
  } else if (schemaVersion !== SDK_MANIFEST_SCHEMA_VERSION) {
    addIssue(issues, 'unsupported_schema_version', 'manifestSchemaVersion', 'only 1.0 is supported');
  }
  const id = validateId(value.id, 'id', issues);
  const name = requireText(value.name, 'name', issues);
  const version = validateSemver(value.version, 'version', issues);
  let platformApiVersion = text(value.platformApiVersion);
  if (!platformApiVersion && legacy) {
    platformApiVersion = DEFAULT_PLATFORM_API_VERSION;
    addIssue(issues, 'legacy_default', 'platformApiVersion', 'missing value defaults to 1.0.0', 'warning');
  } else {
    platformApiVersion = validateSemver(value.platformApiVersion, 'platformApiVersion', issues);
  }
  let minRunnerVersion = text(value.minRunnerVersion);
  if (!minRunnerVersion && legacy) {
    minRunnerVersion = DEFAULT_RUNNER_VERSION;
    addIssue(issues, 'legacy_default', 'minRunnerVersion', 'missing value defaults to 1.0.0', 'warning');
  } else {
    minRunnerVersion = validateSemver(value.minRunnerVersion, 'minRunnerVersion', issues);
  }
  const entry = requireText(value.entry, 'entry', issues);
  if (entry && !ENTRY_PATTERN.test(entry)) {
    addIssue(issues, 'invalid_entry', 'entry', 'must be a relative portable path without traversal');
  }
  const capabilities = normalizeCapabilities(value.capabilities, issues, legacy);
  const permissions = normalizePermissions(value.requestedPermissions, issues, legacy);
  const blockCapabilities = capabilities.filter((capability) => capability.startsWith('block-provider'));
  const catalogCapabilities = capabilities.filter((capability) => capability.startsWith('catalog-field-provider'));
  if (blockCapabilities.length > 0 && catalogCapabilities.length > 0) {
    addIssue(issues, 'mixed_capabilities', 'capabilities', 'a v1 manifest cannot mix block and catalog providers');
  }
  validateExtensions(value.extensions, 'extensions', issues);
  validateUnknownProperties(
    value,
    [
      'manifestSchemaVersion', 'id', 'name', 'description', 'version', 'platformApiVersion',
      'minRunnerVersion', 'entry', 'hostService', 'capabilities', 'requestedPermissions',
      'config', 'configSchema', 'blockMetadata', 'catalogMetadata', 'author', 'extensions',
    ],
    '',
    issues,
    legacy ? 'warning' : 'error',
  );

  let normalized: PluginManifestV1;
  const common = {
    manifestSchemaVersion: schemaVersion as '1.0',
    id,
    name,
    ...(text(value.description) ? { description: text(value.description) } : {}),
    version: version as PluginManifestV1['version'],
    platformApiVersion: platformApiVersion as PluginManifestV1['platformApiVersion'],
    minRunnerVersion: minRunnerVersion as PluginManifestV1['minRunnerVersion'],
    entry,
    requestedPermissions: permissions,
    ...(isObject(value.config) ? { config: value.config } : {}),
    ...(isObject(value.configSchema) ? { configSchema: value.configSchema as unknown as PluginConfigSchema } : {}),
    ...(isObject(value.author)
      ? {
          author: {
            name: text(value.author.name),
            ...(text(value.author.email) ? { email: text(value.author.email) } : {}),
            ...(text(value.author.url) ? { url: text(value.author.url) } : {}),
          },
        }
      : {}),
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  };
  if (blockCapabilities.length > 0 || catalogCapabilities.length === 0) {
    const blockMetadata = normalizeBlockMetadata(value.blockMetadata, issues, legacy);
    const hostService = text(value.hostService) || 'cms-service';
    if (hostService !== 'cms-service') addIssue(issues, 'host_capability_mismatch', 'hostService', 'block providers must use cms-service');
    for (const capability of blockCapabilities) {
      const capabilityType = capability
        .replace(/^block-provider:/, '')
        .replace(/@v1$/, '');
      if (capability.includes(':') && capabilityType !== blockMetadata.type) {
        addIssue(
          issues,
          'block_type_mismatch',
          'blockMetadata.type',
          `must match capability block type "${capabilityType}"`,
        );
      }
    }
    normalized = {
      ...common,
      hostService: 'cms-service',
      capabilities: blockCapabilities as BlockProviderCapabilityV1[],
      blockMetadata,
    };
  } else {
    const catalogMetadata = normalizeCatalogMetadata(value.catalogMetadata, issues, legacy);
    const hostService = text(value.hostService) || 'catalog-service';
    if (hostService !== 'catalog-service') addIssue(issues, 'host_capability_mismatch', 'hostService', 'catalog providers must use catalog-service');
    normalized = {
      ...common,
      hostService: 'catalog-service',
      capabilities: catalogCapabilities as CatalogFieldProviderCapabilityV1[],
      catalogMetadata,
    };
  }
  validateRequirementPermissions(normalized, issues);
  return result(issues, normalized);
};

export const parseLegacyPluginManifest = (
  input: unknown,
): ValidationResult<PluginManifestV1> =>
  normalizePluginManifestInternal(input, true);

export const normalizePluginManifest = parseLegacyPluginManifest;

export const validatePluginManifestV1 = (
  input: unknown,
): ValidationResult<PluginManifestV1> =>
  normalizePluginManifestInternal(input, false);

/** Legacy-compatible validation entry used by host services and old scripts. */
export const validatePluginManifest = parseLegacyPluginManifest;

export const validatePluginManifestV2 = (input: unknown): ValidationResult<PluginManifestV2> => {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, 'invalid_manifest', '', 'manifest must be an object');
    return result(issues);
  }
  const value = clone(input);
  validateUnknownProperties(value, [
    'manifestSchemaVersion', 'id', 'name', 'description', 'version', 'platformApiVersion',
    'minRunnerVersion', 'author', 'extensions', 'contributions',
  ], '', issues, 'error');
  if (value.manifestSchemaVersion !== '2.0') {
    addIssue(issues, 'unsupported_schema_version', 'manifestSchemaVersion', 'must be "2.0"');
  }
  const id = validateId(value.id, 'id', issues);
  const name = requireText(value.name, 'name', issues);
  const version = validateSemver(value.version, 'version', issues) as PluginManifestV2['version'];
  const platformApiVersion = validateSemver(value.platformApiVersion, 'platformApiVersion', issues) as PluginManifestV2['platformApiVersion'];
  const minRunnerVersion = validateSemver(value.minRunnerVersion, 'minRunnerVersion', issues) as PluginManifestV2['minRunnerVersion'];
  validateExtensions(value.extensions, 'extensions', issues);
  if (value.description !== undefined && typeof value.description !== 'string') {
    addIssue(issues, 'invalid_type', 'description', 'must be a string');
  }
  let author: PluginManifestV2['author'];
  if (isObject(value.author)) {
    validateUnknownProperties(value.author, ['name', 'email', 'url'], 'author', issues, 'error');
    author = { name: requireText(value.author.name, 'author.name', issues) };
    for (const key of ['email', 'url'] as const) {
      if (value.author[key] !== undefined) author[key] = requireText(value.author[key], 'author.' + key, issues);
    }
  } else if (value.author !== undefined) {
    addIssue(issues, 'invalid_type', 'author', 'must be an object');
  }

  const contributions: PluginContribution[] = [];
  const ids = new Set<string>();
  const blockTypes = new Set<string>();
  const fieldKeys = new Set<string>();
  let adminExtensionCount = 0;
  if (!Array.isArray(value.contributions) || value.contributions.length === 0) {
    addIssue(issues, 'required', 'contributions', 'must be a non-empty array');
    return result(issues);
  }
  value.contributions.forEach((item, index) => {
    const path = `contributions[${index}]`;
    if (!isObject(item)) {
      addIssue(issues, 'invalid_type', path, 'must be an object');
      return;
    }
    const contributionIssues: ValidationIssue[] = [];
    const contributionId = validateId(item.id, 'id', contributionIssues);
    if (ids.has(contributionId)) addIssue(contributionIssues, 'duplicate_id', 'id', 'contribution IDs must be unique');
    ids.add(contributionId);
    if (item.contract === 'block-provider@v1') {
      validateUnknownProperties(item, ['id', 'contract', 'entry', 'requestedPermissions', 'blockMetadata'], '', contributionIssues, 'error');
      const entry = requireText(item.entry, 'entry', contributionIssues);
      if (entry && (!ENTRY_PATTERN.test(entry) || entry.split('/').some((part) => !part || part === '.') ||
        entry === 'manifest.json' || entry.endsWith('/manifest.json'))) {
        addIssue(contributionIssues, 'invalid_entry', 'entry', 'must name a runtime file relative to the manifest');
      }
      const blockMetadata = normalizeBlockMetadata(item.blockMetadata, contributionIssues, false);
      if (blockMetadata.type.length > 120) {
        addIssue(contributionIssues, 'invalid_block_type', 'blockMetadata.type', 'must be at most 120 characters');
      }
      const requestedPermissions = normalizePermissions(item.requestedPermissions, contributionIssues, false);
      if (isObject(item.requestedPermissions)) {
        validateUnknownProperties(item.requestedPermissions, ['externalHosts', 'data'], 'requestedPermissions', contributionIssues, 'error');
        if (Array.isArray(item.requestedPermissions.externalHosts) && item.requestedPermissions.externalHosts.length) {
          addIssue(contributionIssues, 'network_unavailable', 'requestedPermissions.externalHosts', 'must be empty');
        }
      }
      if (new Set(requestedPermissions.data).size !== requestedPermissions.data.length) {
        addIssue(contributionIssues, 'duplicate_permission', 'requestedPermissions.data', 'permissions must be unique');
      }
      validateRequirementPermissions({ blockMetadata, requestedPermissions }, contributionIssues);
      if (blockTypes.has(blockMetadata.type)) addIssue(contributionIssues, 'duplicate_block_type', 'blockMetadata.type', 'block types must be unique within the plugin');
      blockTypes.add(blockMetadata.type);
      contributions.push({ id: contributionId, contract: item.contract, entry, requestedPermissions, blockMetadata });
    } else if (item.contract === 'catalog-field-provider@v1') {
      validateUnknownProperties(item, ['id', 'contract', 'catalogMetadata'], '', contributionIssues, 'error');
      const catalogMetadata = normalizeCatalogMetadata(item.catalogMetadata, contributionIssues, false);
      if (isObject(item.catalogMetadata)) {
        validateUnknownProperties(item.catalogMetadata, [
          'productType', 'productFields', 'layoutSections', 'variantConfig', 'extensions',
        ], 'catalogMetadata', contributionIssues, 'error');
        validateExtensions(item.catalogMetadata.extensions, 'catalogMetadata.extensions', contributionIssues);
      }
      for (const [fieldIndex, field] of catalogMetadata.productFields.entries()) {
        const key = text(field.key) || `${id}.${field.id}`;
        if (fieldKeys.has(key)) {
          addIssue(contributionIssues, 'duplicate_field', `catalogMetadata.productFields[${fieldIndex}]`, 'effective catalog field keys must be unique within the plugin');
        }
        fieldKeys.add(key);
      }
      contributions.push({ id: contributionId, contract: item.contract, catalogMetadata });
    } else if (item.contract === 'storefront-extension@v1') {
      validateUnknownProperties(item, ['id', 'contract', 'entry', 'supportedPositions', 'defaultPosition'], '', contributionIssues, 'error');
      const entry = requireText(item.entry, 'entry', contributionIssues);
      if (entry && (!ENTRY_PATTERN.test(entry) || entry === 'manifest.json' || entry.endsWith('/manifest.json'))) {
        addIssue(contributionIssues, 'invalid_entry', 'entry', 'must name a runtime file relative to the manifest');
      }
      if (!Array.isArray(item.supportedPositions) || item.supportedPositions.length === 0) {
        addIssue(contributionIssues, 'invalid_positions', 'supportedPositions', 'must be a non-empty array');
      }
      const supportedPositions = Array.isArray(item.supportedPositions)
        ? item.supportedPositions.map((position, positionIndex) => {
            const normalizedPosition = text(position) as StorefrontPositionV1;
            if (!STOREFRONT_POSITIONS.has(normalizedPosition)) addIssue(contributionIssues, 'invalid_position', `supportedPositions[${positionIndex}]`, 'is unsupported');
            return normalizedPosition;
          })
        : [];
      if (new Set(supportedPositions).size !== supportedPositions.length) addIssue(contributionIssues, 'duplicate_position', 'supportedPositions', 'positions must be unique');
      const defaultPosition = text(item.defaultPosition) as StorefrontPositionV1;
      if (!STOREFRONT_POSITIONS.has(defaultPosition)) addIssue(contributionIssues, 'invalid_position', 'defaultPosition', 'is unsupported');
      if (defaultPosition && supportedPositions.length > 0 && !supportedPositions.includes(defaultPosition)) addIssue(contributionIssues, 'invalid_default_position', 'defaultPosition', 'must be included in supportedPositions');
      contributions.push({ id: contributionId, contract: item.contract, entry, supportedPositions, defaultPosition });
    } else if (item.contract === 'admin-extension@v1') {
      adminExtensionCount += 1;
      validateUnknownProperties(item, ['id', 'contract', 'sidebar', 'settingsPage'], '', contributionIssues, 'error');
      if (!isObject(item.sidebar)) addIssue(contributionIssues, 'invalid_sidebar', 'sidebar', 'must be an object');
      const sidebar = isObject(item.sidebar) ? item.sidebar : {};
      validateUnknownProperties(sidebar, ['title', 'icon', 'group', 'order'], 'sidebar', contributionIssues, 'error');
      const sidebarTitle = requireText(sidebar.title, 'sidebar.title', contributionIssues);
      const icon = text(sidebar.icon) as AdminExtensionIconV1;
      if (!ADMIN_EXTENSION_ICONS.has(icon)) addIssue(contributionIssues, 'invalid_icon', 'sidebar.icon', 'is unsupported');
      const group = sidebar.group === undefined ? 'extensions' : text(sidebar.group);
      if (group !== 'extensions') addIssue(contributionIssues, 'invalid_group', 'sidebar.group', 'must be extensions');
      if (sidebar.order !== undefined && !Number.isInteger(sidebar.order)) addIssue(contributionIssues, 'invalid_order', 'sidebar.order', 'must be an integer');
      if (!isObject(item.settingsPage)) addIssue(contributionIssues, 'invalid_settings_page', 'settingsPage', 'must be an object');
      const settingsPage = isObject(item.settingsPage) ? item.settingsPage : {};
      validateUnknownProperties(settingsPage, ['title', 'schema', 'publicProperties'], 'settingsPage', contributionIssues, 'error');
      const schemaErrors = validatePluginConfigSchema(settingsPage.schema);
      schemaErrors.forEach((message) => addIssue(contributionIssues, 'invalid_config_schema', 'settingsPage.schema', message));
      const publicProperties = Array.isArray(settingsPage.publicProperties) ? settingsPage.publicProperties.map((property) => text(property)) : [];
      if (!Array.isArray(settingsPage.publicProperties)) addIssue(contributionIssues, 'invalid_public_properties', 'settingsPage.publicProperties', 'must be an array');
      if (new Set(publicProperties).size !== publicProperties.length) addIssue(contributionIssues, 'duplicate_public_property', 'settingsPage.publicProperties', 'properties must be unique');
      const schemaProperties = isObject(settingsPage.schema) && isObject(settingsPage.schema.properties) ? settingsPage.schema.properties : {};
      publicProperties.forEach((property, propertyIndex) => {
        if (!property || !(property in schemaProperties)) addIssue(contributionIssues, 'unknown_public_property', `settingsPage.publicProperties[${propertyIndex}]`, 'must reference a schema property');
      });
      contributions.push({
        id: contributionId,
        contract: item.contract,
        sidebar: {
          title: sidebarTitle,
          icon,
          group: 'extensions',
          ...(Number.isInteger(sidebar.order) ? { order: Number(sidebar.order) } : {}),
        },
        settingsPage: {
          ...(text(settingsPage.title) ? { title: text(settingsPage.title) } : {}),
          schema: (settingsPage.schema ?? {}) as PluginConfigSchema,
          publicProperties,
        },
      });
    } else {
      addIssue(contributionIssues, 'unsupported_contract', 'contract', 'must be block-provider@v1, catalog-field-provider@v1, storefront-extension@v1, or admin-extension@v1');
    }
    issues.push(...contributionIssues.map((issue) => ({
      ...issue, path: issue.path ? `${path}.${issue.path}` : path,
    })));
  });
  const storefront = contributions.find((item) => item.contract === 'storefront-extension@v1');
  const admin = contributions.find((item) => item.contract === 'admin-extension@v1');
  if (adminExtensionCount > 1) addIssue(issues, 'duplicate_admin_extension', 'contributions', 'only one admin-extension@v1 contribution is supported per plugin');
  if (storefront && admin) {
    const positionSchema = admin.settingsPage.schema.properties?.position;
    if (!positionSchema || !Array.isArray(positionSchema.enum)) {
      addIssue(issues, 'invalid_position_binding', 'contributions', 'admin settings schema must expose position as an enum when paired with a storefront extension');
    } else if (positionSchema.enum.some((position) => !storefront.supportedPositions.includes(position as StorefrontPositionV1))) {
      addIssue(issues, 'invalid_position_binding', 'contributions', 'admin position enum must be contained in storefront supportedPositions');
    }
  }
  return result(issues, {
    manifestSchemaVersion: '2.0', id, name, version, platformApiVersion, minRunnerVersion, contributions,
    ...(typeof value.description === 'string' ? { description: value.description } : {}),
    ...(author ? { author } : {}),
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  });
};

/** Dispatch new artifact consumers while retaining the legacy v1 API. */
export const validateVersionedPluginManifest = (input: unknown): ValidationResult<VersionedPluginManifest> =>
  isObject(input) && input.manifestSchemaVersion === '2.0'
    ? validatePluginManifestV2(input)
    : validatePluginManifest(input);

export const getPluginManifestEntries = (manifest: VersionedPluginManifest): Array<{ path: string; entry: string }> =>
  manifest.manifestSchemaVersion === '1.0'
    ? [{ path: 'entry', entry: manifest.entry }]
    : manifest.contributions.flatMap((item, index) => item.contract === 'block-provider@v1' || item.contract === 'storefront-extension@v1'
      ? [{ path: `contributions[${index}].entry`, entry: item.entry }]
      : []);

export const validateProductTypeDefinition = (
  input: unknown,
): ValidationResult<ProductTypeDefinitionV1> => {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, 'invalid_product_type', '', 'product type definition must be an object');
    return result(issues);
  }
  const value = clone(input);
  let displayLabel = text(value.displayLabel);
  if (!displayLabel && (text(value.label) || text(value.name))) {
    displayLabel = text(value.label) || text(value.name);
    addIssue(issues, 'legacy_alias', text(value.label) ? 'label' : 'name', 'use displayLabel', 'warning');
  }
  const fields = normalizeProductTypeFields(value.fields, issues, true);
  const layoutSections = normalizeLayoutSections(value.layoutSections ?? [], 'layoutSections', issues);
  const sectionIds = new Set(layoutSections.map((section) => section.id));
  for (const [index, field] of fields.entries()) {
    if (field.storefront?.sectionId && !sectionIds.has(field.storefront.sectionId)) {
      addIssue(
        issues,
        'unknown_layout_section',
        `fields[${index}].storefront.sectionId`,
        `references missing layout section "${field.storefront.sectionId}"`,
      );
    }
  }
  const rendererKeys = new Set(fields.map((field) => field.rendererKey).filter(Boolean));
  if (rendererKeys.has('')) addIssue(issues, 'invalid_renderer_reference', 'fields', 'rendererKey cannot be empty');
  const normalized: ProductTypeDefinitionV1 = {
    key: validateId(value.key, 'key', issues),
    displayLabel: displayLabel || requireText(value.displayLabel, 'displayLabel', issues),
    version: validateSemver(value.version, 'version', issues) as ProductTypeDefinitionV1['version'],
    ...(text(value.description) ? { description: text(value.description) } : {}),
    ...(text(value.language) ? { language: text(value.language) } : {}),
    fields,
    layoutSections,
    ...(normalizeVariantConfig(value.variantConfig, issues)
      ? { variantConfig: normalizeVariantConfig(value.variantConfig, []) }
      : {}),
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  };
  return result(issues, normalized);
};

export const validateProductTypePackage = (
  input: unknown,
): ValidationResult<ProductTypePackageManifestV1> => {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, 'invalid_product_type_package', '', 'package manifest must be an object');
    return result(issues);
  }
  const value = clone(input);
  if (text(value.formatVersion) !== SDK_ARTIFACT_FORMAT_VERSION) {
    addIssue(issues, 'unsupported_format_version', 'formatVersion', 'must be 1.0');
  }
  if (text(value.type) !== 'product-type-package') {
    addIssue(issues, 'invalid_artifact_type', 'type', 'must be product-type-package');
  }
  let displayLabel = text(value.displayLabel);
  if (!displayLabel && (text(value.label) || text(value.name))) {
    displayLabel = text(value.label) || text(value.name);
    addIssue(issues, 'legacy_alias', text(value.label) ? 'label' : 'name', 'use displayLabel', 'warning');
  }
  const bundledRenderers: ProductTypePackageManifestV1['bundledRenderers'] = [];
  if (!Array.isArray(value.bundledRenderers)) {
    addIssue(issues, 'invalid_bundled_renderers', 'bundledRenderers', 'must be an array');
  } else {
    value.bundledRenderers.forEach((item, index) => {
      if (!isObject(item)) {
        addIssue(issues, 'invalid_renderer_reference', `bundledRenderers[${index}]`, 'must be an object');
        return;
      }
      let rendererKey = text(item.rendererKey);
      if (!rendererKey && text(item.key)) {
        rendererKey = text(item.key);
        addIssue(issues, 'legacy_alias', `bundledRenderers[${index}].key`, 'use rendererKey', 'warning');
      }
      rendererKey = validateId(rendererKey, `bundledRenderers[${index}].rendererKey`, issues);
      const version = text(item.version)
        ? validateSemver(item.version, `bundledRenderers[${index}].version`, issues)
        : undefined;
      bundledRenderers.push({
        rendererKey,
        ...(version ? { version: version as `${number}.${number}.${number}` } : {}),
        ...(text(item.hash) ? { hash: text(item.hash) } : {}),
      });
    });
  }
  const normalized: ProductTypePackageManifestV1 = {
    formatVersion: '1.0',
    type: 'product-type-package',
    productTypeKey: validateId(value.productTypeKey, 'productTypeKey', issues),
    displayLabel: displayLabel || requireText(value.displayLabel, 'displayLabel', issues),
    version: validateSemver(value.version, 'version', issues) as ProductTypePackageManifestV1['version'],
    ...(text(value.description) ? { description: text(value.description) } : {}),
    ...(text(value.language) ? { language: text(value.language) } : {}),
    includesRenderers: value.includesRenderers === true,
    bundledRenderers,
    ...(text(value.exportedAt) ? { exportedAt: text(value.exportedAt) } : {}),
    ...(isObject(value.compatibility) && value.compatibility.model === 'guided-zones-v1'
      ? { compatibility: { model: 'guided-zones-v1' } }
      : {}),
    ...(isObject(value.rendererCompatibility) && value.rendererCompatibility.model === 'field-renderers-v1'
      ? { rendererCompatibility: { model: 'field-renderers-v1' } }
      : {}),
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  };
  if (normalized.includesRenderers !== (normalized.bundledRenderers.length > 0)) {
    addIssue(
      issues,
      'renderer_bundle_mismatch',
      'includesRenderers',
      'must match whether bundledRenderers contains entries',
    );
  }
  return result(issues, normalized);
};

export const validateRendererPackage = (
  input: unknown,
): ValidationResult<RendererPackageManifestV1> => {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, 'invalid_renderer_package', '', 'renderer manifest must be an object');
    return result(issues);
  }
  const value = clone(input);
  if (text(value.formatVersion) !== '1.0') addIssue(issues, 'unsupported_format_version', 'formatVersion', 'must be 1.0');
  if (text(value.type) !== 'renderer-package') addIssue(issues, 'invalid_artifact_type', 'type', 'must be renderer-package');
  let rendererKey = text(value.rendererKey);
  if (!rendererKey && text(value.key)) {
    rendererKey = text(value.key);
    addIssue(issues, 'legacy_alias', 'key', 'use rendererKey', 'warning');
  }
  const supportedFieldTypes = Array.isArray(value.supportedFieldTypes)
    ? value.supportedFieldTypes.flatMap((item, index) => {
        const fieldType = text(item) as RendererSupportedFieldType;
        if (!RENDERER_FIELD_TYPES.has(fieldType)) {
          addIssue(issues, 'unsupported_field_type', `supportedFieldTypes[${index}]`, 'is unsupported');
          return [];
        }
        return [fieldType];
      })
    : [];
  if (supportedFieldTypes.length === 0) {
    addIssue(issues, 'required', 'supportedFieldTypes', 'must contain at least one supported field type');
  }
  const surfaces = Array.isArray(value.surfaces)
    ? value.surfaces.flatMap((item, index) => {
        const surface = text(item) as RendererSurface;
        if (!RENDERER_SURFACES.has(surface)) {
          addIssue(issues, 'unsupported_surface', `surfaces[${index}]`, 'is unsupported');
          return [];
        }
        return [surface];
      })
    : [];
  if (surfaces.length === 0) addIssue(issues, 'required', 'surfaces', 'must contain at least one surface');
  const defaultFieldType = text(value.defaultFieldType) as RendererSupportedFieldType;
  if (value.controlsFieldType === true && !defaultFieldType) {
    addIssue(issues, 'required', 'defaultFieldType', 'is required when controlsFieldType is true');
  }
  if (defaultFieldType && !supportedFieldTypes.includes(defaultFieldType)) {
    addIssue(issues, 'renderer_field_type_mismatch', 'defaultFieldType', 'must be included in supportedFieldTypes');
  }
  const entry = requireText(value.entry, 'entry', issues);
  if (entry && !ENTRY_PATTERN.test(entry)) addIssue(issues, 'invalid_entry', 'entry', 'must be a safe relative path');
  const normalized: RendererPackageManifestV1 = {
    formatVersion: '1.0',
    type: 'renderer-package',
    rendererKey: validateId(rendererKey, 'rendererKey', issues),
    name: requireText(value.name, 'name', issues),
    description: requireText(value.description, 'description', issues),
    version: validateSemver(value.version, 'version', issues) as RendererPackageManifestV1['version'],
    entry,
    supportedFieldTypes,
    ...(typeof value.controlsFieldType === 'boolean' ? { controlsFieldType: value.controlsFieldType } : {}),
    ...(defaultFieldType ? { defaultFieldType } : {}),
    ...(text(value.author) ? { author: text(value.author) } : {}),
    ...(text(value.icon) ? { icon: text(value.icon) } : {}),
    surfaces,
    ...(isObject(value.extensions) ? { extensions: value.extensions } : {}),
  };
  return result(issues, normalized);
};

const parseTuple = (value: string): [number, number, number] =>
  value.split('.').map(Number) as [number, number, number];

const compareTuple = (left: [number, number, number], right: [number, number, number]): number => {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] > right[index] ? 1 : -1;
  }
  return 0;
};

export const validateArtifactCompatibility = (
  artifact: Pick<PluginManifestV1, 'platformApiVersion' | 'minRunnerVersion'>,
  options: ArtifactCompatibilityOptions = {},
): ValidationResult => {
  const issues: ValidationIssue[] = [];
  const currentPlatform = options.platformApiVersion ?? DEFAULT_PLATFORM_API_VERSION;
  const currentRunner = options.runnerVersion ?? DEFAULT_RUNNER_VERSION;
  if (!EXACT_SEMVER_PATTERN.test(artifact.platformApiVersion)) {
    addIssue(issues, 'invalid_semver', 'platformApiVersion', 'must be an exact semantic version (x.y.z)');
  } else if (!EXACT_SEMVER_PATTERN.test(currentPlatform)) {
    addIssue(issues, 'invalid_host_version', 'compatibility.platformApiVersion', 'host version must be exact semver');
  } else {
    const requested = parseTuple(artifact.platformApiVersion);
    const current = parseTuple(currentPlatform);
    if (requested[0] !== current[0] || compareTuple(requested, current) > 0) {
      addIssue(
        issues,
        'incompatible_platform_api',
        'platformApiVersion',
        `requires ${artifact.platformApiVersion}, current platform is ${currentPlatform}`,
      );
    }
  }
  if (!EXACT_SEMVER_PATTERN.test(artifact.minRunnerVersion)) {
    addIssue(issues, 'invalid_semver', 'minRunnerVersion', 'must be an exact semantic version (x.y.z)');
  } else if (EXACT_SEMVER_PATTERN.test(currentRunner) &&
    compareTuple(parseTuple(currentRunner), parseTuple(artifact.minRunnerVersion)) < 0) {
    addIssue(
      issues,
      'incompatible_runner',
      'minRunnerVersion',
      `requires ${artifact.minRunnerVersion}, current runner is ${currentRunner}`,
    );
  }
  return result(issues);
};

export const assertValidPluginManifest = (input: unknown): PluginManifestV1 => {
  const validation = validatePluginManifest(input);
  if (!validation.valid || !validation.normalized) {
    throw new Error(validation.errors[0] || 'Invalid plugin manifest');
  }
  return validation.normalized;
};
