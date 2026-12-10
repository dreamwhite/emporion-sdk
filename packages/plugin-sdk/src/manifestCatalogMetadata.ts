import { CATALOG_FIELD_ALLOWED_TYPES } from './capabilityContracts';

const pushError = (errors: string[], message: string): void => {
  errors.push(message);
};

const validateCatalogProductTypeMetadata = (productType: unknown, errors: string[]): void => {
  if (productType === undefined) return;
  if (!productType || typeof productType !== 'object') {
    pushError(errors, 'catalogMetadata.productType must be an object');
    return;
  }

  const record = productType as Record<string, unknown>;
  const key = typeof record.key === 'string' ? record.key.trim() : '';
  const displayLabel = typeof record.displayLabel === 'string' ? record.displayLabel.trim() : '';

  if (!key) {
    pushError(errors, 'catalogMetadata.productType.key is required');
  }
  if (!displayLabel) {
    pushError(errors, 'catalogMetadata.productType.displayLabel is required');
  }
};

export const validateCatalogMetadata = (catalogMetadata: unknown, errors: string[]): void => {
  if (!catalogMetadata || typeof catalogMetadata !== 'object') {
    pushError(errors, 'catalog-field-provider plugins must include catalogMetadata');
    return;
  }

  const metadata = catalogMetadata as { productFields?: unknown };
  validateCatalogProductTypeMetadata((metadata as { productType?: unknown }).productType, errors);

  if (!Array.isArray(metadata.productFields) || metadata.productFields.length === 0) {
    pushError(errors, 'catalogMetadata.productFields must be a non-empty array');
    return;
  }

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
    if (!CATALOG_FIELD_ALLOWED_TYPES.has(type)) {
      pushError(
        errors,
        `catalogMetadata.productFields[${index}].type must be one of: ${Array.from(CATALOG_FIELD_ALLOWED_TYPES).join(', ')}`,
      );
    }
    if (type === 'select') {
      const options = field.options;
      if (!Array.isArray(options) || options.length === 0) {
        pushError(errors, `catalogMetadata.productFields[${index}].options is required for select fields`);
      }
    }
    if (type === 'media' && field.accept !== undefined) {
      if (!Array.isArray(field.accept) || field.accept.some((item) => typeof item !== 'string')) {
        pushError(errors, `catalogMetadata.productFields[${index}].accept must be an array of strings`);
      }
    }
  });
};
