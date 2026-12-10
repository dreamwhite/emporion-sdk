import type {
  BlockProviderManifestV1,
  BlockRenderModule,
  CatalogFieldProviderManifestV1,
  PluginManifestV1,
  ProductTypeDefinitionV1,
} from './types';
import type { FieldRendererInput, FieldRendererModule } from './rendererRuntime';

/** Identity builders preserve literal types and contributor-side inference. */
export const definePluginManifest = <const Manifest extends PluginManifestV1>(
  manifest: Manifest,
): Manifest => manifest;

export const defineBlockProvider = <
  const Config extends Record<string, unknown>,
  const Manifest extends BlockProviderManifestV1<Config>,
>(
  manifest: Manifest,
): Manifest => manifest;

export const defineCatalogFieldProvider = <
  const Manifest extends CatalogFieldProviderManifestV1,
>(
  manifest: Manifest,
): Manifest => manifest;

export const defineProductType = <
  const Definition extends ProductTypeDefinitionV1,
>(
  definition: Definition,
): Definition => definition;

export const defineBlockRenderer = <
  Props extends Record<string, unknown>,
  Data extends Record<string, unknown>,
>(
  module: BlockRenderModule<Props, Data>,
): BlockRenderModule<Props, Data> => module;

export const defineFieldRenderer = <Input extends FieldRendererInput>(
  module: FieldRendererModule<Input>,
): FieldRendererModule<Input> => module;
