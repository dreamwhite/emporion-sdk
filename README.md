# Stackify Plugin SDK

TypeScript SDK for Stackify plugin authors and host services.

This package centralizes plugin manifest contracts and validation logic so provider development is consistent across services (CMS blocks, catalog fields, frontend i18n, and more).

## Why this SDK exists

- Avoid duplicated manifest schemas in each service.
- Give plugin authors stable types and validation helpers.
- Keep compatibility contracts explicit and versioned.

## Install

From this private repository:

```bash
pnpm add github:dreamwhite/Stackify-SDK
```

If published later:

```bash
pnpm add @stackify/plugin-sdk
```

## Core exports

- `@stackify/plugin-sdk`
- `@stackify/plugin-sdk/types`
- `@stackify/plugin-sdk/manifest`

## Quick start

```ts
import { validatePluginManifest } from '@stackify/plugin-sdk/manifest';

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

if (!result.valid) {
	throw new Error(result.errors.join('; '));
}

console.log(result.normalized?.hostService); // cms-service
```

## Included contracts

- `PluginManifest`
- `PluginPermissions`
- `BlockMetadata`
- `CatalogMetadata`
- Block and catalog field enums/types

## Docs

- [Usage](docs/USAGE.md)
- [Migration](docs/MIGRATION.md)
- [Example manifest](examples/block-provider/manifest.json)

## Development

```bash
pnpm install
pnpm build
pnpm test
```

## Versioning strategy

- Use semver on manifest contract changes.
- Breaking contract changes require major version bumps.
- Non-breaking validation improvements go in minor/patch releases.
