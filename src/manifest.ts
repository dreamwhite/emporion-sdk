import type { HostService, PluginManifest } from './types.js';

const PLUGIN_ID_REGEX = /^[a-z0-9-_]+$/;
const SEMVER_LIKE_REGEX = /^\d+\.\d+\.\d+/;

const pushError = (errors: string[], message: string): void => {
  errors.push(message);
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const validateCatalogMetadata = (catalogMetadata: unknown, errors: string[]): void => {
  if (!catalogMetadata || typeof catalogMetadata !== 'object') {
    pushError(errors, 'catalog-field-provider plugins must include catalogMetadata');
    return;
  }

  const metadata = catalogMetadata as { productFields?: unknown };
  if (!Array.isArray(metadata.productFields) || metadata.productFields.length === 0) {
    pushError(errors, 'catalogMetadata.productFields must be a non-empty array');
    return;
  }

  const allowedTypes = new Set(['text', 'textarea', 'number', 'select', 'checkbox', 'file-upload']);
  const seenIds = new Set<string>();

  metadata.productFields.forEach((rawField, index) => {
    if (!rawField || typeof rawField !== 'object') {
      pushError(errors, `catalogMetadata.productFields[${index}] must be an object`);
      return;
    }

    const field = rawField as Record<string, unknown>;
    const id = typeof field.id === 'string' ? field.id.trim() : '';
    const label = typeof field.label === 'string' ? field.label.trim() : '';
    const type = typeof field.type === 'string' ? field.type.trim() : '';

    if (!id) {
      pushError(errors, `catalogMetadata.productFields[${index}].id is required`);
    } else {
      if (!/^[a-zA-Z0-9._-]+$/.test(id)) {
        pushError(errors, `catalogMetadata.productFields[${index}].id has invalid format`);
      }
      if (seenIds.has(id)) {
        pushError(errors, `Duplicate field id in catalogMetadata.productFields: ${id}`);
      }
      seenIds.add(id);
    }

    if (!label) {
      pushError(errors, `catalogMetadata.productFields[${index}].label is required`);
    }

    if (!allowedTypes.has(type)) {
      pushError(
        errors,
        `catalogMetadata.productFields[${index}].type must be one of: ${Array.from(allowedTypes).join(', ')}`,
      );
    }

    if (type === 'select') {
      const options = field.options;
      if (!Array.isArray(options) || options.length === 0) {
        pushError(errors, `catalogMetadata.productFields[${index}].options is required for select fields`);
      }
    }

    if (type === 'file-upload' && field.accept !== undefined) {
      if (!Array.isArray(field.accept) || field.accept.some((item) => typeof item !== 'string')) {
        pushError(errors, `catalogMetadata.productFields[${index}].accept must be an array of strings`);
      }
    }
  });
};

export const detectHostService = (manifest: Pick<PluginManifest, 'hostService' | 'capabilities'>): HostService => {
  if (manifest.hostService) {
    return manifest.hostService;
  }

  const caps = manifest.capabilities || [];

  if (caps.some((cap) => cap.startsWith('block-provider'))) return 'cms-service';
  if (caps.some((cap) => cap === 'catalog-field-provider' || cap.startsWith('catalog-field-provider:'))) {
    return 'catalog-service';
  }
  if (caps.some((cap) => cap.startsWith('i18n-provider'))) return 'frontend';

  return 'cms-service';
};

export const validatePluginManifest = (
  manifest: unknown,
): { valid: boolean; errors: string[]; normalized?: PluginManifest & { hostService: HostService } } => {
  const errors: string[] = [];

  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be an object'] };
  }

  const m = manifest as Record<string, unknown>;

  const required = ['id', 'name', 'version', 'capabilities', 'requestedPermissions', 'entry'];
  for (const field of required) {
    if (!m[field]) {
      pushError(errors, `Missing required field in manifest: ${field}`);
    }
  }

  const id = typeof m.id === 'string' ? m.id.trim() : '';
  if (id && !PLUGIN_ID_REGEX.test(id)) {
    pushError(errors, 'Plugin ID must contain only lowercase letters, numbers, hyphens, and underscores');
  }

  const version = typeof m.version === 'string' ? m.version.trim() : '';
  if (version && !SEMVER_LIKE_REGEX.test(version)) {
    pushError(errors, 'Version must follow semantic versioning (e.g., 1.0.0)');
  }

  if (!Array.isArray(m.capabilities) || m.capabilities.length === 0) {
    pushError(errors, 'Capabilities must be a non-empty array');
  }

  const requestedPermissions = m.requestedPermissions as { externalHosts?: unknown; data?: unknown } | undefined;
  if (!requestedPermissions || !Array.isArray(requestedPermissions.externalHosts) || !Array.isArray(requestedPermissions.data)) {
    pushError(errors, 'requestedPermissions must have externalHosts and data arrays');
  }

  const caps = Array.isArray(m.capabilities) ? m.capabilities.filter((cap): cap is string => typeof cap === 'string') : [];

  if (caps.some((cap) => cap.startsWith('block-provider'))) {
    const blockMetadata = m.blockMetadata as { type?: unknown; category?: unknown } | undefined;
    if (!blockMetadata) {
      pushError(errors, 'Block provider plugins must include blockMetadata');
    } else {
      if (!isNonEmptyString(blockMetadata.type)) {
        pushError(errors, 'blockMetadata.type is required');
      }
      if (!isNonEmptyString(blockMetadata.category)) {
        pushError(errors, 'blockMetadata.category is required');
      }
    }
  }

  if (caps.some((cap) => cap === 'catalog-field-provider' || cap.startsWith('catalog-field-provider:'))) {
    validateCatalogMetadata(m.catalogMetadata, errors);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const normalized = {
    ...(m as unknown as PluginManifest),
    id,
    version,
    hostService: detectHostService({
      hostService: m.hostService as HostService | undefined,
      capabilities: caps,
    }),
    capabilities: caps,
  };

  return { valid: true, errors, normalized };
};

export const assertValidPluginManifest = (
  manifest: unknown,
): PluginManifest & { hostService: HostService } => {
  const result = validatePluginManifest(manifest);
  if (!result.valid || !result.normalized) {
    throw new Error(result.errors[0] || 'Invalid plugin manifest');
  }
  return result.normalized;
};
