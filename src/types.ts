export type HostService =
  | 'cms-service'
  | 'orders-service'
  | 'catalog-service'
  | 'frontend';

export type PluginCapability = string;

export interface PluginPermissions {
  externalHosts: string[];
  data: string[];
}

export interface PluginConfigSchema {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
}

export type CatalogFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'richtext'
  | 'media'
  | 'date'
  | 'checkbox'
  | 'file-upload';

export interface CatalogFieldOption {
  value: string;
  label?: string;
}

export interface CatalogFieldUi {
  zone?: string;
  order?: number;
  width?: 'full' | 'half';
}

export interface CatalogFieldStorefront {
  zone?: string;
  order?: number;
  renderer?: string;
}

export interface CatalogProductField {
  id: string;
  key?: string;
  label: string;
  type: CatalogFieldType;
  required?: boolean;
  placeholder?: string;
  description?: string;
  options?: CatalogFieldOption[];
  defaultValue?: string | number | boolean | string[] | null;
  multiple?: boolean;
  accept?: string[];
  ui?: CatalogFieldUi;
  storefront?: CatalogFieldStorefront;
}

export interface CatalogMetadata {
  productFields: CatalogProductField[];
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

export interface BlockMetadata {
  type: BlockType;
  category: BlockCategory;
  icon?: string;
  preview?: string;
  isContainer?: boolean;
  defaultProps?: Record<string, unknown>;
  propsSchema?: Record<string, unknown>;
}

export interface PluginManifest {
  id: string;
  name: string;
  description?: string;
  version: string;
  entry: string;
  hostService?: HostService;
  capabilities: PluginCapability[];
  requestedPermissions: PluginPermissions;
  config?: Record<string, unknown>;
  configSchema?: PluginConfigSchema;
  blockMetadata?: BlockMetadata;
  catalogMetadata?: CatalogMetadata;
  author?: {
    name: string;
    email?: string;
    url?: string;
  };
}
