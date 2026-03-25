import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectHostService, validatePluginManifest } from './manifest.js';

test('validatePluginManifest returns normalized manifest for block provider', () => {
  const result = validatePluginManifest({
    id: 'promo-banner-block',
    name: 'Promo Banner Block',
    version: '1.0.0',
    entry: 'index.js',
    capabilities: ['block-provider'],
    requestedPermissions: {
      externalHosts: [],
      data: ['read:pages'],
    },
    blockMetadata: {
      type: 'hero',
      category: 'layout',
    },
  });

  assert.equal(result.valid, true);
  assert.equal(result.normalized?.hostService, 'cms-service');
});

test('detectHostService picks catalog-service for catalog capability', () => {
  const hostService = detectHostService({
    capabilities: ['catalog-field-provider'],
  });

  assert.equal(hostService, 'catalog-service');
});

test('validatePluginManifest reports errors for invalid shape', () => {
  const result = validatePluginManifest({
    id: 'Invalid ID',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.length > 0);
});
