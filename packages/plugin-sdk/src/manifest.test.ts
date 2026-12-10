import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCapabilityContract } from './capabilityContracts'
import { assertValidPluginManifest, validatePluginManifest } from './manifest'
import { detectHostService } from './manifestHostService'

test('parseCapabilityContract resolves base and version suffix correctly', () => {
  assert.deepEqual(parseCapabilityContract('catalog-field-provider@v2'), {
    raw: 'catalog-field-provider@v2',
    base: 'catalog-field-provider',
    contractVersion: 2,
  })

  assert.deepEqual(parseCapabilityContract('block-provider:hero'), {
    raw: 'block-provider:hero',
    base: 'block-provider:hero',
    contractVersion: 1,
  })
})

test('detectHostService resolves host by capability base and keeps explicit override', () => {
  assert.equal(
    detectHostService({
      hostService: undefined,
      capabilities: ['catalog-field-provider@v1'],
    }),
    'catalog-service',
  )

  assert.equal(
    detectHostService({
      hostService: undefined,
      capabilities: ['block-provider:hero@v1'],
    }),
    'cms-service',
  )

  assert.equal(
    detectHostService({
      hostService: 'orders-service',
      capabilities: ['catalog-field-provider@v1'],
    }),
    'orders-service',
  )
})

test('validatePluginManifest accepts valid catalog provider manifest and normalizes host service', () => {
  const manifest = {
    id: 'acme_plugin',
    name: 'Acme Plugin',
    version: '1.0.0',
    capabilities: ['catalog-field-provider@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    catalogMetadata: {
      productType: {
        key: 'air-conditioner',
        displayLabel: 'Condizionatori',
        description: 'Prodotto per climatizzatori',
      },
      productFields: [
        {
          id: 'energy_class',
          label: 'Energy class',
          type: 'select',
          options: [{ value: 'a' }],
        },
      ],
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
  assert.equal(result.normalized?.hostService, 'catalog-service')
  assert.equal(result.normalized?.capabilities[0], 'catalog-field-provider@v1')
})

test('validatePluginManifest rejects catalog product type metadata without displayLabel', () => {
  const manifest = {
    id: 'invalid_catalog_plugin',
    name: 'Invalid Catalog Plugin',
    version: '1.0.0',
    capabilities: ['catalog-field-provider@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    catalogMetadata: {
      productType: {
        key: 'air-conditioner',
      },
      productFields: [
        {
          id: 'energy_class',
          label: 'Energy class',
          type: 'select',
          options: [{ value: 'a' }],
        },
      ],
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((error) => error.includes('displayLabel')))
})

test('validatePluginManifest rejects invalid capability contract suffix and assertValidPluginManifest throws', () => {
  const invalidManifest = {
    id: 'acme_plugin',
    name: 'Acme Plugin',
    version: '1.0.0',
    capabilities: ['catalog-field-provider@x1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
  }

  const result = validatePluginManifest(invalidManifest)
  assert.equal(result.valid, false)
  assert.ok(
    result.errors.some((error) =>
      error.includes('has invalid contract suffix'),
    ),
  )

  assert.throws(
    () => assertValidPluginManifest(invalidManifest),
    /invalid contract suffix/i,
  )
})

test('validatePluginManifest rejects invalid block provider metadata contract', () => {
  const invalidBlockProviderManifest = {
    id: 'brand-logos',
    name: 'Brand Logos',
    version: '1.0.0',
    capabilities: ['block-provider:brandLogos@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'brandLogos',
      category: 'media',
      // missing labelKey/label
      // missing runtimeMode
      // missing version
      // missing defaultConfig/defaultProps
      // missing schema/configSchema/propsSchema
    },
  }

  const result = validatePluginManifest(invalidBlockProviderManifest)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((error) => error.includes('labelKey')))
  assert.ok(result.errors.some((error) => error.includes('runtimeMode')))
  assert.ok(result.errors.some((error) => error.includes('blockMetadata.version')))
  assert.ok(result.errors.some((error) => error.includes('defaultConfig')))
  assert.ok(result.errors.some((error) => error.includes('schema')))
})

test('validatePluginManifest accepts valid block provider metadata contract', () => {
  const validBlockProviderManifest = {
    id: 'brand-logos',
    name: 'Brand Logos',
    version: '1.0.0',
    capabilities: ['block-provider:brandLogos@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'brandLogos',
      category: 'media',
      labelKey: 'blocks.brandLogos',
      runtimeMode: 'preview-only',
      version: '1.0.0',
      configVersion: 1,
      defaultConfig: {
        title: '',
        logos: [],
      },
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          logos: { type: 'array' },
        },
      },
    },
  }

  const result = validatePluginManifest(validBlockProviderManifest)
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
  assert.equal(result.normalized?.hostService, 'cms-service')
})

test('validatePluginManifest rejects unsupported explicit builder field metadata', () => {
  const manifest = {
    id: 'bad-builder-field',
    name: 'Bad Builder Field',
    version: '1.0.0',
    capabilities: ['block-provider:badBuilderField@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'badBuilderField',
      category: 'content',
      label: 'Bad Builder Field',
      runtimeMode: 'preview-only',
      version: '1.0.0',
      defaultConfig: {
        title: '',
      },
      schema: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            'x-builder': {
              fieldType: 'custom-react-editor',
            },
          },
        },
      },
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((error) => error.includes('unsupported x-builder field type')))
})

test('validatePluginManifest accepts icon-picker builder field metadata', () => {
  const manifest = {
    id: 'icon-builder-field',
    name: 'Icon Builder Field',
    version: '1.0.0',
    capabilities: ['block-provider:iconBuilderField@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'iconBuilderField',
      category: 'content',
      label: 'Icon Builder Field',
      runtimeMode: 'preview-only',
      version: '1.0.0',
      defaultConfig: {
        icon: 'shield',
      },
      schema: {
        type: 'object',
        properties: {
          icon: {
            type: 'string',
            'x-builder': {
              fieldType: 'icon-picker',
            },
          },
        },
      },
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
})

test('validatePluginManifest accepts category data requirements for block providers', () => {
  const manifest = {
    id: 'category-data-block',
    name: 'Category Data Block',
    version: '1.0.0',
    capabilities: ['block-provider:categoryDataBlock@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: ['read:catalog.categories'],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'categoryDataBlock',
      category: 'content',
      label: 'Category Data Block',
      runtimeMode: 'storefront-runtime',
      version: '1.0.0',
      defaultConfig: {
        categories: [],
      },
      dataRequirements: {
        categories: {
          idsProp: 'categories',
        },
      },
      schema: {
        type: 'object',
        properties: {
          categories: { type: 'array' },
        },
      },
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, true)
  assert.equal(result.errors.length, 0)
})

test('validatePluginManifest rejects malformed category data requirements', () => {
  const manifest = {
    id: 'bad-category-data-block',
    name: 'Bad Category Data Block',
    version: '1.0.0',
    capabilities: ['block-provider:badCategoryDataBlock@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: ['read:catalog.categories'],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'badCategoryDataBlock',
      category: 'content',
      label: 'Bad Category Data Block',
      runtimeMode: 'storefront-runtime',
      version: '1.0.0',
      defaultConfig: {
        categories: [],
      },
      dataRequirements: {
        categories: {
          idsProp: '',
        },
      },
      schema: {
        type: 'object',
        properties: {
          categories: { type: 'array' },
        },
      },
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((error) => error.includes('categories.idsProp')))
})

test('validatePluginManifest rejects icon-picker metadata on non-string fields', () => {
  const manifest = {
    id: 'bad-icon-builder-field',
    name: 'Bad Icon Builder Field',
    version: '1.0.0',
    capabilities: ['block-provider:badIconBuilderField@v1'],
    requestedPermissions: {
      externalHosts: [],
      data: [],
    },
    entry: 'dist/index.js',
    blockMetadata: {
      type: 'badIconBuilderField',
      category: 'content',
      label: 'Bad Icon Builder Field',
      runtimeMode: 'preview-only',
      version: '1.0.0',
      defaultConfig: {
        icon: 1,
      },
      schema: {
        type: 'object',
        properties: {
          icon: {
            type: 'number',
            'x-builder': {
              fieldType: 'icon-picker',
            },
          },
        },
      },
    },
  }

  const result = validatePluginManifest(manifest)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some((error) => error.includes('icon-picker')))
})
