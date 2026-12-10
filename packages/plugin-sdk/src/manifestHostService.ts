import type { HostService, PluginManifest } from './types';
import {
  CAPABILITY_CONTRACT_VERSION_SUFFIX_REGEX,
  isBlockProviderCapabilityBase,
  isCatalogProviderCapabilityBase,
} from './capabilityContracts';

export const resolveCapabilityBase = (capability: string): string =>
  capability.replace(CAPABILITY_CONTRACT_VERSION_SUFFIX_REGEX, '');

export const detectHostService = (
  manifest: Pick<PluginManifest, 'hostService' | 'capabilities'>,
): HostService => {
  if (manifest.hostService) {
    return manifest.hostService;
  }

  const caps = manifest.capabilities || [];

  if (caps.some((cap) => isBlockProviderCapabilityBase(resolveCapabilityBase(cap)))) return 'cms-service';
  if (caps.some((cap) => isCatalogProviderCapabilityBase(resolveCapabilityBase(cap)))) {
    return 'catalog-service';
  }
  if (caps.some((cap) => cap.startsWith('i18n-provider'))) return 'frontend';

  return 'cms-service';
};
