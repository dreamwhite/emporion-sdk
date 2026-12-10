import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  FieldRendererInput,
  FieldRendererModule,
  FieldRendererRuntimeResponse,
  RendererRuntimeManifest,
} from './rendererRuntime';

test('renderer runtime contract uses normalized canonical renderer metadata', async () => {
  const manifest: RendererRuntimeManifest = {
    formatVersion: '1.0',
    type: 'renderer',
    rendererKey: 'wifi-badge',
    name: 'Wi-Fi badge',
    description: 'Renders a Wi-Fi badge',
    version: '1.0.0',
    entry: 'index.js',
    supportedFieldTypes: ['text'],
    surfaces: ['storefront'],
  };

  const render: FieldRendererModule['render'] = async (input) =>
    `<span data-renderer="${input.rendererKey}">${String(input.value ?? '')}</span>`;

  const input: FieldRendererInput = {
    rendererKey: 'wifi-badge',
    field: {
      id: 'wifi',
      label: 'Wi-Fi',
      type: 'text',
      rendererKey: 'wifi-badge',
      storefront: {
        renderer: 'wifi-badge',
      },
    },
    product: {
      id: 'product-1',
      slug: 'sample-product',
      productType: 'appliance',
    },
    value: 'Included',
    context: {
      surface: 'storefront',
      runtimeMode: 'storefront-field-renderer',
    },
    manifest,
  };

  const html = await render(input);
  assert.equal(html, '<span data-renderer="wifi-badge">Included</span>');

  const response: FieldRendererRuntimeResponse = {
    ok: true,
    html,
    rendererKey: 'wifi-badge',
    version: '1.0.0',
    hash: 'a'.repeat(64),
  };
  assert.equal(response.ok, true);
  assert.equal(response.hash, 'a'.repeat(64));
});
