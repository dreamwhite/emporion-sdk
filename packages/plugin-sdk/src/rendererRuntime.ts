import type {
  CatalogFieldType,
  CatalogProductField,
  RendererPackageManifestV1,
  RendererSurface,
} from './types';

/**
 * Canonical runtime field shape for renderer execution.
 *
 * `rendererKey` is the source of truth. Legacy aliases are normalized before
 * this runtime boundary.
 */
export interface FieldRendererField extends CatalogProductField {
  rendererKey?: string;
}

/**
 * Trusted product projection passed to a renderer.
 *
 * The runtime only requires the product identity and the field-value bag; host
 * services may include any additional projection data they already own.
 */
export interface FieldRendererProduct extends Record<string, unknown> {
  id: string;
  key?: string;
  slug: string;
  name?: string;
  description?: string | null;
  status?: 'active' | 'draft' | 'archived';
  productType?: string;
  customFields?: Record<string, unknown>;
  metadata?: Array<{ key: string; value: string }>;
  fields?: Array<{
    field: FieldRendererField;
    value: unknown;
  }>;
}

/**
 * Host-provided execution context for a renderer invocation.
 */
export interface FieldRendererContext extends Record<string, unknown> {
  locale?: string;
  currency?: string;
  timezone?: string;
  surface?: 'storefront' | 'preview' | 'editor';
  runtimeMode?: 'storefront-runtime' | 'storefront-field-renderer' | 'preview-only' | 'admin-only';
  requestId?: string;
  siteUrl?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Renderer invocation payload.
 */
export interface FieldRendererInput {
  rendererKey: string;
  field: FieldRendererField;
  product: FieldRendererProduct;
  value: unknown;
  context: FieldRendererContext;
  manifest?: RendererRuntimeManifest;
  metadata?: Record<string, unknown>;
}

/**
 * Renderer HTML output. Runtime contracts intentionally return HTML strings
 * instead of React nodes.
 */
export type FieldRendererOutput = string;

/**
 * Host-normalized runtime manifest. This is distinct from the contributor's
 * RendererPackageManifestV1 source artifact and contains no legacy aliases.
 */
export interface RendererRuntimeManifest
  extends Omit<RendererPackageManifestV1, 'formatVersion' | 'type' | 'version'> {
  formatVersion: '1.0';
  type: 'renderer';
  rendererKey: string;
  version: string;
  surfaces: RendererSurface[];
}

/**
 * Renderer package payload returned by the internal lookup API.
 */
export interface RendererRuntimePackage {
  rendererKey: string;
  version?: string;
  manifest: RendererRuntimeManifest;
  sourceCode: string;
  hash: string;
  supportedFieldTypes: CatalogFieldType[];
  surfaces?: RendererSurface[];
  status: 'draft' | 'valid' | 'invalid' | 'disabled';
  entry: string;
}

/**
 * Named module contract for renderer packages.
 */
export interface FieldRendererModule<Input extends FieldRendererInput = FieldRendererInput> {
  render(input: Readonly<Input>): FieldRendererOutput | Promise<FieldRendererOutput>;
}

export type FieldRendererRenderFunction = FieldRendererModule['render'];

/**
 * Error codes surfaced by the field-renderer runtime transport.
 */
export type FieldRendererRuntimeErrorCode =
  | 'INVALID_RUNTIME_PAYLOAD'
  | 'INVALID_RUNTIME_RESPONSE'
  | 'RENDERER_LOOKUP_FAILED'
  | 'MISSING_RENDER_EXPORT'
  | 'INVALID_RENDER_EXPORT'
  | 'INVALID_RENDER_OUTPUT'
  | 'RENDER_TIMEOUT'
  | 'RENDER_RUNTIME_FAILURE';

/**
 * Success response returned by the field-renderer runtime transport.
 */
export interface FieldRendererRuntimeSuccessResponse {
  ok: true;
  rendererKey: string;
  html: FieldRendererOutput;
  version?: string;
  hash: string;
}

/**
 * Failure response returned by the field-renderer runtime transport.
 */
export interface FieldRendererRuntimeErrorResponse {
  ok: false;
  code: FieldRendererRuntimeErrorCode;
  message: string;
}

export type FieldRendererRuntimeResponse =
  | FieldRendererRuntimeSuccessResponse
  | FieldRendererRuntimeErrorResponse;

/**
 * Success response returned by the runtime transport layer.
 */
export interface RendererRuntimeSuccessResponse {
  ok: true;
  rendererKey: string;
  html: FieldRendererOutput;
  manifest?: RendererRuntimeManifest;
  warnings?: string[];
  hash: string;
}

/**
 * Failure response returned by the runtime transport layer.
 */
export interface RendererRuntimeErrorResponse {
  ok: false;
  rendererKey?: string;
  error: string;
  warnings?: string[];
}

export type RendererRuntimeResponse =
  | RendererRuntimeSuccessResponse
  | RendererRuntimeErrorResponse;

export interface RendererRuntimeLookupSuccessResponse {
  ok: true;
  data: RendererRuntimePackage;
}

export interface RendererRuntimeLookupErrorResponse {
  ok: false;
  error: string;
  rendererKey?: string;
  warnings?: string[];
}

export type RendererRuntimeLookupResponse =
  | RendererRuntimeLookupSuccessResponse
  | RendererRuntimeLookupErrorResponse;
