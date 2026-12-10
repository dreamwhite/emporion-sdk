export type ParsedCapabilityContract = {
  raw: string;
  base: string;
  contractVersion: number;
};

export const CAPABILITY_CONTRACT_SUFFIX_REGEX = /@v(\d+)$/;
export const CAPABILITY_CONTRACT_VERSION_SUFFIX_REGEX = /@v\d+$/;

export const CATALOG_FIELD_ALLOWED_TYPES = new Set([
  'text',
  'textarea',
  'number',
  'boolean',
  'select',
  'richtext',
  'media',
  'date',
]);

export const parseCapabilityContract = (rawCapability: string): ParsedCapabilityContract => {
  const raw = rawCapability.trim();
  if (!raw.length) {
    throw new Error('Capability entries must not be empty');
  }

  const suffixMatch = raw.match(CAPABILITY_CONTRACT_SUFFIX_REGEX);
  if (!suffixMatch) {
    return {
      raw,
      base: raw,
      contractVersion: 1,
    };
  }

  const contractVersion = Number(suffixMatch[1]);
  if (!Number.isInteger(contractVersion) || contractVersion < 1) {
    throw new Error(`Capability "${raw}" has invalid contract version`);
  }

  const base = raw.slice(0, -suffixMatch[0].length).trim();
  if (!base.length) {
    throw new Error(`Capability "${raw}" has invalid base name`);
  }

  return {
    raw,
    base,
    contractVersion,
  };
};

export const isBlockProviderCapabilityBase = (baseCapability: string): boolean =>
  baseCapability === 'block-provider' || baseCapability.startsWith('block-provider:');

export const isCatalogProviderCapabilityBase = (baseCapability: string): boolean =>
  baseCapability === 'catalog-field-provider' || baseCapability.startsWith('catalog-field-provider:');
