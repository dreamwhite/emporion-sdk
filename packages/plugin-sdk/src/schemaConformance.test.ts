import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import {
  validatePluginManifestV1,
  validatePluginManifestV2,
  validateProductTypeDefinition,
  validateProductTypePackage,
  validateRendererPackage,
} from './validation';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const loadSchema = (name: string): object =>
  JSON.parse(readFileSync(path.join(packageRoot, 'schemas', name), 'utf8')) as object;

const ajv = new Ajv({ allErrors: true, strict: false });

test('manifest v2 schema and SDK agree on the composable fixture and contract requirements', () => {
  const checker = new Ajv({ allErrors: true, strict: false });
  checker.addSchema(loadSchema('plugin-manifest.v1.schema.json'));
  const schema = checker.compile(loadSchema('plugin-manifest.v2.schema.json'));
  const manifest = JSON.parse(readFileSync(path.join(packageRoot, 'fixtures/composable/manifest.json'), 'utf8'));
  assert.equal(schema(manifest), true, JSON.stringify(schema.errors));
  assert.equal(validatePluginManifestV2(manifest).valid, true);

  const invalid = [
    { ...manifest, contributions: [] },
    { ...manifest, contributions: [{ ...manifest.contributions[0], contract: 'block-provider@v2' }] },
    { ...manifest, contributions: [{ ...manifest.contributions[1], entry: 'index.cjs' }] },
    { ...manifest, contributions: [{ ...manifest.contributions[0], entry: '../index.cjs' }] },
    {
      ...manifest,
      contributions: [{
        ...manifest.contributions[0],
        blockMetadata: {
          ...manifest.contributions[0].blockMetadata,
          dataRequirements: { categories: { idsProp: 'categoryIds' } },
        },
      }],
    },
  ];
  for (const candidate of invalid) {
    assert.equal(schema(candidate), false);
    assert.equal(validatePluginManifestV2(candidate).valid, false);
  }
  const duplicate = validatePluginManifestV2({
    ...manifest,
    contributions: [manifest.contributions[0], { ...manifest.contributions[1], id: 'banner' }],
  });
  assert.ok(duplicate.issues.some((issue) => issue.code === 'duplicate_id' && issue.path === 'contributions[1].id'));
});

const fixtures = [
  {
    name: 'plugin manifest',
    schema: 'plugin-manifest.v1.schema.json',
    validate: validatePluginManifestV1,
    valid: {
      manifestSchemaVersion: '1.0',
      id: 'category-grid',
      name: 'Category Grid',
      version: '1.0.0',
      platformApiVersion: '1.0.0',
      minRunnerVersion: '1.0.0',
      entry: 'index.cjs',
      hostService: 'cms-service',
      capabilities: ['block-provider:category-grid@v1'],
      requestedPermissions: {
        externalHosts: [],
        data: ['read:catalog.categories'],
      },
      blockMetadata: {
        type: 'category-grid',
        category: 'commerce',
        label: 'Category Grid',
        runtimeMode: 'storefront-runtime',
        storefrontLayout: 'contained',
        version: '1.0.0',
        configVersion: 1,
        defaultConfig: { categories: [] },
        schema: {
          type: 'object',
          properties: {
            categories: {
              type: 'array',
              'x-builder': { fieldType: 'category-picker', multiple: true },
            },
          },
        },
        dataRequirements: { categories: { idsProp: 'categories' } },
      },
    },
    invalid: { manifestSchemaVersion: '2.0' },
  },
  {
    name: 'product type package',
    schema: 'product-type-package.v1.schema.json',
    validate: validateProductTypePackage,
    valid: {
      formatVersion: '1.0',
      type: 'product-type-package',
      productTypeKey: 'shoe',
      displayLabel: 'Shoe',
      version: '1.0.0',
      includesRenderers: false,
      bundledRenderers: [],
    },
    invalid: { formatVersion: '2.0' },
  },
  {
    name: 'product type definition',
    schema: 'product-type-definition.v1.schema.json',
    validate: validateProductTypeDefinition,
    valid: {
      key: 'shoe',
      displayLabel: 'Shoe',
      version: '1.0.0',
      fields: [{ id: 'size', displayLabel: 'Size', type: 'number' }],
      layoutSections: [],
    },
    invalid: { key: 'shoe', displayLabel: 'Shoe', version: '1.0', fields: [], layoutSections: [] },
  },
  {
    name: 'renderer package',
    schema: 'renderer-package.v1.schema.json',
    validate: validateRendererPackage,
    valid: {
      formatVersion: '1.0',
      type: 'renderer-package',
      rendererKey: 'energy-badge',
      name: 'Energy badge',
      description: 'Renders an energy badge',
      version: '1.0.0',
      entry: 'index.cjs',
      supportedFieldTypes: ['select'],
      surfaces: ['storefront'],
    },
    invalid: { formatVersion: '2.0' },
  },
] as const;

for (const fixture of fixtures) {
  test(`${fixture.name} JSON Schema and programmatic validator agree`, () => {
    const schemaValidate = ajv.compile(loadSchema(fixture.schema));
    assert.equal(schemaValidate(fixture.valid), true, JSON.stringify(schemaValidate.errors));
    assert.equal(fixture.validate(fixture.valid).valid, true);
    assert.equal(schemaValidate(fixture.invalid), false);
    assert.equal(fixture.validate(fixture.invalid).valid, false);
  });
}
