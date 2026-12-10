/**
 * Public, portable Emporion plugin contracts.
 *
 * Keep this module free from Node.js, database, transport, React, and storage
 * types so it can be consumed by contributor projects and browser bundles.
 */

export type ExactSemver = `${number}.${number}.${number}`;
export type ManifestSchemaVersionV1 = '1.0';
export type ArtifactFormatVersionV1 = '1.0';

export type HostService = 'cms-service' | 'catalog-service' | 'orders-service' | 'frontend';
export type PluginHostServiceV1 = Extract<HostService, 'cms-service' | 'catalog-service'>;

export type BlockProviderCapabilityV1 =
  | 'block-provider@v1'
  | `block-provider:${string}@v1`;
export type CatalogFieldProviderCapabilityV1 =
  | 'catalog-field-provider@v1'
  | `catalog-field-provider:${string}@v1`;
export type PluginCapabilityV1 =
  | BlockProviderCapabilityV1
  | CatalogFieldProviderCapabilityV1;
/** Backward-compatible public name. Canonical manifests only use v1 capabilities. */
export type PluginCapability = PluginCapabilityV1;

export type PluginDataPermission =
  | 'read:catalog.categories'
  | 'read:catalog.products';

export interface PluginPermissions {
  /** Direct network access is unavailable in SDK v1 and this array must be empty. */
  externalHosts: string[];
  data: PluginDataPermission[];
}

export interface PluginCategoryData {
  id: string;
  name: string;
  slug: string;
  href: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  order: number;
  status: 'active' | 'inactive';
}

export interface PluginProductData {
  id: string;
  name: string;
  slug: string;
  href: string;
  publicCode: string | null;
  description: string | null;
  image: string | null;
  price: number;
  status: 'active' | 'draft' | 'archived';
  isPurchasable: boolean;
  availableStock: number;
  categoryIds: string[];
}

export interface CategoryDataRequirement {
  idsProp: string;
}

/** @deprecated Use CategoryDataRequirement. */
export type PluginCategoryDataRequirement = CategoryDataRequirement;

export interface ProductDataRequirement {
  sourceProp: string;
  manual: {
    idsProp: string;
  };
  automatic: {
    limitProp: string;
    sortBy: 'createdAt' | 'updatedAt' | 'name' | 'price' | 'quantity';
    sortOrder: 'asc' | 'desc';
  };
}

export interface PluginBlockDataRequirements {
  categories?: CategoryDataRequirement;
  products?: ProductDataRequirement;
}

export interface PluginCategoryDataContext {
  categories: PluginCategoryData[];
}

export interface PluginProductDataContext {
  products: PluginProductData[];
}

export type PluginRendererDataContext =
  Partial<PluginCategoryDataContext & PluginProductDataContext>;

export type BlockRuntimeMode =
  | 'storefront-runtime'
  | 'preview-only'
  | 'admin-only';

export type BlockStorefrontLayout = 'contained' | 'full-bleed' | 'raw';

export type DeepReadonly<T> =
  T extends (...args: never[]) => unknown
    ? T
    : T extends readonly (infer Item)[]
      ? readonly DeepReadonly<Item>[]
      : T extends object
        ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
        : T;

export interface BlockRenderContext<
  Data extends Record<string, unknown> = PluginRendererDataContext,
> {
  readonly data: DeepReadonly<Data>;
  readonly locale?: string;
  readonly pageId?: string;
  readonly pageSlug?: string;
  readonly siteId?: string;
  readonly themeMode?: string;
  readonly pluginId?: string;
  readonly blockType?: string;
  readonly runtimeMode?: BlockRuntimeMode;
  readonly configVersion?: number;
}

export interface BlockRenderModule<
  Props extends Record<string, unknown> = Record<string, unknown>,
  Data extends Record<string, unknown> = PluginRendererDataContext,
> {
  render(
    props: DeepReadonly<Props>,
    context: DeepReadonly<BlockRenderContext<Data>>,
  ): string | Promise<string>;
}

export type BuilderFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'multi-select'
  | 'color'
  | 'icon-picker'
  | 'media-picker'
  | 'category-picker'
  | 'product-picker'
  | 'repeater'
  | 'rich-text';

export interface BuilderVisibleWhen {
  field: string;
  equals?: unknown;
  notEquals?: unknown;
  in?: readonly unknown[];
}

export interface BuilderPickerConfig {
  resource?: 'categories' | 'products' | 'media' | 'icons';
  allowSearch?: boolean;
  allowClear?: boolean;
}

export interface BuilderRepeaterConfig {
  itemLabelField?: string;
  addLabel?: string;
  minItems?: number;
  maxItems?: number;
}

export interface BuilderFieldConfig {
  fieldType: BuilderFieldType;
  multiple?: boolean;
  visibleWhen?: BuilderVisibleWhen;
  picker?: BuilderPickerConfig;
  repeater?: BuilderRepeaterConfig;
}

export interface PluginConfigSchemaProperty {
  type?: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object' | 'null';
  title?: string;
  description?: string;
  default?: unknown;
  enum?: readonly unknown[];
  format?: string;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  properties?: Record<string, PluginConfigSchemaProperty>;
  required?: string[];
  items?: PluginConfigSchemaProperty;
  additionalProperties?: boolean;
  'x-builder'?: BuilderFieldConfig;
}

export interface PluginConfigSchema extends PluginConfigSchemaProperty {
  type: 'object';
  properties: Record<string, PluginConfigSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean;
}

export type CatalogFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'richtext'
  | 'media'
  | 'date';

export interface CatalogFieldOption {
  value: string;
  label?: string;
}

export type CatalogFieldOwnership = 'parent' | 'variant' | 'both';
export type CatalogFieldStatus = 'active' | 'deprecated' | 'hidden';

export interface CatalogFieldValidation {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  message?: string;
}

export interface CatalogFieldDisplay {
  label?: string;
  helpText?: string;
  unitPlacement?: 'prefix' | 'suffix';
  showInSummary?: boolean;
  showInSpecs?: boolean;
  order?: number;
}

export interface CatalogFieldSearch {
  searchable?: boolean;
  filterable?: boolean;
  sortable?: boolean;
  facetable?: boolean;
  boost?: number;
}

export interface CatalogFieldAi {
  role?: string;
  prompt?: string;
  examples?: string[];
  synonyms?: string[];
}

export interface CatalogFieldImport {
  aliases?: string[];
  required?: boolean;
}

export interface CatalogFieldVariant {
  attribute?: boolean;
  label?: string;
  order?: number;
}

export interface ProductTypeVariantConfigV1 {
  enabled?: boolean;
  attributes?: string[];
  optionLabels?: Record<string, string>;
}

/** @deprecated Use ProductTypeVariantConfigV1. */
export type CatalogVariantConfig = ProductTypeVariantConfigV1;

export interface CatalogFieldUi {
  zone?: string;
  order?: number;
  width?: 'full' | 'half';
}

export interface ProductTypeFieldStorefrontV1 {
  zone?: string;
  sectionId?: string;
  order?: number;
}

export interface ProductTypeFieldV1 {
  id: string;
  key?: string;
  displayLabel: string;
  type: CatalogFieldType;
  unit?: string;
  required?: boolean;
  placeholder?: string;
  description?: string;
  options?: CatalogFieldOption[];
  defaultValue?: string | number | boolean | string[] | null;
  multiple?: boolean;
  accept?: string[];
  validation?: CatalogFieldValidation;
  ownership?: CatalogFieldOwnership;
  overrideable?: boolean;
  primaryVariantSelector?: boolean;
  display?: CatalogFieldDisplay;
  search?: CatalogFieldSearch;
  ai?: CatalogFieldAi;
  import?: CatalogFieldImport;
  variant?: CatalogFieldVariant;
  status?: CatalogFieldStatus;
  ui?: CatalogFieldUi;
  rendererKey?: string;
  rendererConfig?: Record<string, unknown>;
  storefront?: ProductTypeFieldStorefrontV1;
  extensions?: Record<string, unknown>;
}

/**
 * Compatibility view used by existing host code. New Product Type artifacts
 * should use ProductTypeFieldV1 and `displayLabel`.
 */
export interface CatalogProductField
  extends Omit<ProductTypeFieldV1, 'displayLabel' | 'storefront'> {
  label: string;
  displayLabel?: string;
  storefront?: ProductTypeFieldStorefrontV1 & {
    /** @deprecated Canonical renderer identity is rendererKey. */
    renderer?: string;
  };
  /** @deprecated Use storefront.zone. */
  storefrontZone?: string;
  /** @deprecated Use storefront.sectionId. */
  sectionId?: string;
  /** @deprecated Use storefront.order. */
  position?: number;
}

export type ProductTypeLayoutSectionZoneV1 =
  | 'summary'
  | 'highlights'
  | 'specs'
  | 'details'
  | 'sidebar'
  | 'documents';

export type ProductTypeLayoutTypeV1 =
  | 'stack'
  | 'spec-table'
  | 'accordion'
  | 'rich-text'
  | 'two-column'
  | 'grid'
  | 'list';

export interface ProductTypeLayoutSectionV1 {
  id: string;
  title: string;
  zone: ProductTypeLayoutSectionZoneV1;
  layoutType: ProductTypeLayoutTypeV1;
  order: number;
  visibility?: {
    collapsible?: boolean;
    defaultExpanded?: boolean;
  };
}

export interface ProductTypeDefinitionV1 {
  key: string;
  displayLabel: string;
  version: ExactSemver;
  description?: string;
  language?: string;
  fields: ProductTypeFieldV1[];
  layoutSections: ProductTypeLayoutSectionV1[];
  variantConfig?: ProductTypeVariantConfigV1;
  extensions?: Record<string, unknown>;
}

export interface ProductTypePackageManifestV1 {
  formatVersion: ArtifactFormatVersionV1;
  type: 'product-type-package';
  productTypeKey: string;
  displayLabel: string;
  version: ExactSemver;
  description?: string;
  language?: string;
  includesRenderers: boolean;
  bundledRenderers: Array<{
    rendererKey: string;
    version?: ExactSemver;
    hash?: string;
  }>;
  exportedAt?: string;
  compatibility?: {
    model: 'guided-zones-v1';
  };
  rendererCompatibility?: {
    model: 'field-renderers-v1';
  };
  extensions?: Record<string, unknown>;
}

export type RendererSurface = 'admin' | 'storefront' | 'both';
export type RendererSupportedFieldType = Extract<
  CatalogFieldType,
  'text' | 'textarea' | 'number' | 'boolean' | 'select'
>;

/** Source manifest shipped by a contributor in a renderer package. */
export interface RendererPackageManifestV1 {
  formatVersion: ArtifactFormatVersionV1;
  type: 'renderer-package';
  rendererKey: string;
  name: string;
  description: string;
  version: ExactSemver;
  entry: string;
  supportedFieldTypes: RendererSupportedFieldType[];
  controlsFieldType?: boolean;
  defaultFieldType?: RendererSupportedFieldType;
  author?: string;
  icon?: string;
  surfaces: RendererSurface[];
  extensions?: Record<string, unknown>;
}

export interface CatalogProductTypeMetadata {
  key: string;
  displayLabel: string;
  description?: string;
}

export interface CatalogMetadata {
  productType?: CatalogProductTypeMetadata;
  productFields: CatalogProductField[];
  layoutSections?: ProductTypeLayoutSectionV1[];
  variantConfig?: ProductTypeVariantConfigV1;
}

export interface CatalogMetadataV1 {
  productType?: CatalogProductTypeMetadata;
  productFields: ProductTypeFieldV1[];
  layoutSections?: ProductTypeLayoutSectionV1[];
  variantConfig?: ProductTypeVariantConfigV1;
  extensions?: Record<string, unknown>;
}

export enum BlockType {
  SLIDER = 'slider',
  GALLERY = 'gallery',
  VIDEO = 'video',
  FORM = 'form',
  TEXT = 'text',
  IMAGE = 'image',
  BUTTON = 'button',
  HERO = 'hero',
  TESTIMONIALS = 'testimonials',
  PRICING = 'pricing',
  FAQ = 'faq',
  CUSTOM = 'custom',
}

export enum BlockCategory {
  BASIC = 'basic',
  MEDIA = 'media',
  FORMS = 'forms',
  LAYOUT = 'layout',
  ECOMMERCE = 'ecommerce',
  SOCIAL = 'social',
  CUSTOM = 'custom',
}

export interface BlockMetadataV1<
  Config extends Record<string, unknown> = Record<string, unknown>,
> {
  type: string;
  category: string;
  labelKey?: string;
  label?: string;
  icon?: string;
  preview?: string;
  isContainer?: boolean;
  runtimeMode: BlockRuntimeMode;
  storefrontLayout?: BlockStorefrontLayout;
  version: ExactSemver;
  configVersion: number;
  defaultConfig: Config;
  schema: PluginConfigSchema;
  dataRequirements?: PluginBlockDataRequirements;
  extensions?: Record<string, unknown>;
}

/** Compatibility input view. Canonical output never emits the legacy aliases. */
export interface BlockMetadata
  extends Partial<Omit<BlockMetadataV1, 'version' | 'schema'>> {
  type: string;
  category: string;
  version?: string;
  schema?: Record<string, unknown>;
  /** @deprecated Use defaultConfig. */
  defaultProps?: Record<string, unknown>;
  /** @deprecated Use schema. */
  propsSchema?: Record<string, unknown>;
  /** @deprecated Use schema. */
  configSchema?: Record<string, unknown>;
}

interface PluginManifestV1Base {
  manifestSchemaVersion: ManifestSchemaVersionV1;
  id: string;
  name: string;
  description?: string;
  version: ExactSemver;
  platformApiVersion: ExactSemver;
  minRunnerVersion: ExactSemver;
  entry: string;
  requestedPermissions: PluginPermissions;
  config?: Record<string, unknown>;
  configSchema?: PluginConfigSchema;
  author?: {
    name: string;
    email?: string;
    url?: string;
  };
  extensions?: Record<string, unknown>;
}

export interface BlockProviderManifestV1<
  Config extends Record<string, unknown> = Record<string, unknown>,
> extends PluginManifestV1Base {
  hostService: 'cms-service';
  capabilities: BlockProviderCapabilityV1[];
  blockMetadata: BlockMetadataV1<Config>;
  catalogMetadata?: never;
}

export interface CatalogFieldProviderManifestV1 extends PluginManifestV1Base {
  hostService: 'catalog-service';
  capabilities: CatalogFieldProviderCapabilityV1[];
  catalogMetadata: CatalogMetadataV1;
  blockMetadata?: never;
}

export type PluginManifestV1 =
  | BlockProviderManifestV1
  | CatalogFieldProviderManifestV1;

export interface BlockProviderContributionV1 {
  id: string;
  contract: 'block-provider@v1';
  entry: string;
  requestedPermissions: PluginPermissions;
  blockMetadata: BlockMetadataV1;
}

export interface CatalogFieldProviderContributionV1 {
  id: string;
  contract: 'catalog-field-provider@v1';
  catalogMetadata: CatalogMetadataV1;
}

export type StorefrontPositionV1 = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export type AdminExtensionIconV1 =
  | 'brand-whatsapp'
  | 'message-circle'
  | 'settings'
  | 'puzzle'
  | 'megaphone'
  | 'phone'
  | 'shopping-bag'
  | 'circle-help';

export interface StorefrontExtensionContributionV1 {
  id: string;
  contract: 'storefront-extension@v1';
  entry: string;
  supportedPositions: StorefrontPositionV1[];
  defaultPosition: StorefrontPositionV1;
}

export interface AdminExtensionContributionV1 {
  id: string;
  contract: 'admin-extension@v1';
  sidebar: {
    title: string;
    icon: AdminExtensionIconV1;
    group?: 'extensions';
    order?: number;
  };
  settingsPage: {
    title?: string;
    schema: PluginConfigSchema;
    publicProperties: string[];
  };
}

export type PluginContribution =
  | BlockProviderContributionV1
  | CatalogFieldProviderContributionV1
  | StorefrontExtensionContributionV1
  | AdminExtensionContributionV1;

export interface PluginManifestV2 extends Pick<
  PluginManifestV1Base, 'id' | 'name' | 'description' | 'version' | 'platformApiVersion' |
  'minRunnerVersion' | 'author' | 'extensions'
> {
  manifestSchemaVersion: '2.0';
  contributions: PluginContribution[];
}

export type VersionedPluginManifest = PluginManifestV1 | PluginManifestV2;

/**
 * Legacy-compatible input shape retained for existing host consumers.
 * Contributor code should target PluginManifestV1.
 */
export interface PluginManifest {
  manifestSchemaVersion?: string;
  id: string;
  name: string;
  description?: string;
  version: string;
  platformApiVersion?: string;
  minRunnerVersion?: string;
  entry: string;
  hostService?: HostService;
  capabilities: string[];
  requestedPermissions: {
    externalHosts: string[];
    data: string[];
  };
  config?: Record<string, unknown>;
  configSchema?: PluginConfigSchema;
  blockMetadata?: BlockMetadata;
  catalogMetadata?: CatalogMetadata;
  author?: {
    name: string;
    email?: string;
    url?: string;
  };
  extensions?: Record<string, unknown>;
}

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
  severity: ValidationSeverity;
  suggestion?: string;
}

export interface ValidationResult<Normalized = never> {
  valid: boolean;
  issues: ValidationIssue[];
  /** Backward-compatible derived view of error-severity issue messages. */
  errors: string[];
  warnings: string[];
  normalized?: Normalized;
}

export interface ArtifactCompatibilityOptions {
  platformApiVersion?: ExactSemver;
  runnerVersion?: ExactSemver;
}
