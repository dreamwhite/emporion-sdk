# Usage Guide

## Install

Using a git dependency:

```bash
pnpm add github:dreamwhite/Stackify-SDK
```

Or after publishing to npm:

```bash
pnpm add @stackify/plugin-sdk
```

## Validate a plugin manifest

```ts
import { validatePluginManifest } from '@stackify/plugin-sdk/manifest';

const result = validatePluginManifest(manifestFromJson);
if (!result.valid) {
  throw new Error(result.errors.join('; '));
}
```

## Detect host service

```ts
import { detectHostService } from '@stackify/plugin-sdk/manifest';

const host = detectHostService({
  capabilities: ['block-provider'],
});

// host -> 'cms-service'
```

## Use shared manifest types

```ts
import type { PluginManifest } from '@stackify/plugin-sdk/types';

const manifest: PluginManifest = {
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
};
```
