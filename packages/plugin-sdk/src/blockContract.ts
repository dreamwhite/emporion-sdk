export {
  buildDefaultConfigFromSchema,
  normalizeBlockConfigWithSchema,
} from './block-contract/configNormalization';
export {
  buildRuntimeCacheKey,
  stableStringify,
} from './block-contract/cacheKey';
export {
  validateBlockConfigWithSchema,
} from './block-contract/diagnostics';
export {
  isValidPluginId,
  normalizeBlockRuntimeMetadata,
  resolveBlockRuntimeMode,
} from './block-contract/runtimeMetadata';
export {
  resolveBlockConfigVersion,
} from './block-contract/versioning';
export type {
  BlockSchemaNode,
} from './block-contract/schema';
export type {
  BlockRuntimeMetadata,
  BlockRuntimeMetadataInput,
  BlockRuntimeMode,
} from './block-contract/runtimeMetadata';
export type { BlockConfigVersionResolution } from './block-contract/versioning';
