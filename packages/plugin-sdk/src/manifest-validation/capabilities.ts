import {
  CAPABILITY_CONTRACT_VERSION_SUFFIX_REGEX,
  isBlockProviderCapabilityBase,
  isCatalogProviderCapabilityBase,
} from '../capabilityContracts';
import { validateCatalogMetadata } from '../manifestCatalogMetadata';
import { resolveCapabilityBase } from '../manifestHostService';
import { validateBlockProviderMetadataV1 } from './blockMetadata';
import { pushValidationError } from './common';

export const normalizeCapabilities = ({
  rawCapabilities,
  errors,
}: {
  rawCapabilities: unknown;
  errors: string[];
}): string[] => {
  if (!Array.isArray(rawCapabilities) || rawCapabilities.length === 0) {
    pushValidationError(errors, 'Capabilities must be a non-empty array');
  }

  const caps = Array.isArray(rawCapabilities)
    ? rawCapabilities.filter((cap): cap is string => typeof cap === 'string')
    : [];

  for (const capability of caps) {
    const trimmedCapability = capability.trim();
    if (!trimmedCapability.length) {
      pushValidationError(errors, 'Capabilities must not include empty values');
      continue;
    }

    const atIndex = trimmedCapability.lastIndexOf('@');
    if (atIndex >= 0) {
      const suffix = trimmedCapability.slice(atIndex);
      if (!CAPABILITY_CONTRACT_VERSION_SUFFIX_REGEX.test(suffix)) {
        pushValidationError(
          errors,
          `Capability "${trimmedCapability}" has invalid contract suffix. Use @v<number> (e.g., catalog-field-provider@v1)`,
        );
      }
    }
  }

  return caps;
};

export const validateCapabilityScopedMetadata = ({
  manifestRecord,
  caps,
  errors,
}: {
  manifestRecord: Record<string, unknown>;
  caps: string[];
  errors: string[];
}): void => {
  if (caps.some((cap) => isBlockProviderCapabilityBase(resolveCapabilityBase(cap)))) {
    validateBlockProviderMetadataV1(manifestRecord.blockMetadata, errors);
  }

  if (caps.some((cap) => isCatalogProviderCapabilityBase(resolveCapabilityBase(cap)))) {
    validateCatalogMetadata(manifestRecord.catalogMetadata, errors);
  }
};
