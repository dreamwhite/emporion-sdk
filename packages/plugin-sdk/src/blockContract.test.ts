import assert from 'node:assert/strict'
import test from 'node:test'
import {
  normalizeBlockConfigWithSchema,
  normalizeBlockRuntimeMetadata,
  resolveBlockConfigVersion,
} from './blockContract'

test('normalizeBlockRuntimeMetadata sanitizes plugin metadata safely', () => {
  const valid = normalizeBlockRuntimeMetadata({
    pluginId: 'brand-logos-block',
    runtimeMode: 'storefront-runtime',
    configVersion: 2,
  })
  assert.deepEqual(valid, {
    pluginId: 'brand-logos-block',
    runtimeMode: 'storefront-runtime',
    configVersion: 2,
  })

  const invalid = normalizeBlockRuntimeMetadata({
    pluginId: 'bad plugin id',
    runtimeMode: 'not-valid',
    configVersion: -1,
  }, {
    preserveRuntimeModeWithoutPluginId: true,
  })
  assert.deepEqual(invalid, {})
})

test('resolveBlockConfigVersion marks old config for normalization and rejects future versions', () => {
  const migrated = resolveBlockConfigVersion({
    incomingConfig: { title: 'legacy' },
    incomingVersion: 1,
    supportedVersion: 2,
  })
  assert.equal(migrated.migrated, true)
  assert.equal(migrated.unsupportedFutureVersion, false)
  assert.equal(migrated.configVersion, 2)
  assert.equal(migrated.config.title, 'legacy')

  const future = resolveBlockConfigVersion({
    incomingConfig: { title: 'future' },
    incomingVersion: 4,
    supportedVersion: 2,
  })
  assert.equal(future.migrated, false)
  assert.equal(future.unsupportedFutureVersion, true)
  assert.equal(future.configVersion, 4)
})

test('normalizeBlockConfigWithSchema normalizes scalar and object fields', () => {
  const normalized = normalizeBlockConfigWithSchema({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        count: { type: 'number' },
      },
    },
    fallbackConfig: { title: '', count: 0 },
    incomingConfig: { title: 99, count: '5' },
  })
  assert.deepEqual(normalized, {
    title: '',
    count: 5,
  })
})
