# @emporion/plugin-sdk

Portable TypeScript contracts and validators for Emporion plugin authors.

The package is browser-safe by design and does not depend on Emporion Core
services, databases, HTTP clients, React, or storage adapters.

## Public subpaths

- `@emporion/plugin-sdk`: aggregate public API
- `@emporion/plugin-sdk/types`: portable TypeScript types
- `@emporion/plugin-sdk/manifest`: parsing and normalization helpers
- `@emporion/plugin-sdk/block-contract`: browser-safe block helpers
- `@emporion/plugin-sdk/renderer-runtime`: field renderer runtime types
- `@emporion/plugin-sdk/browser`: browser-safe aggregate
- `@emporion/plugin-sdk/html-policy`: HTML/SVG sanitization policy
- `@emporion/plugin-sdk/html-policy/fixtures`: shared policy fixtures
- `@emporion/plugin-sdk/schemas/*`: versioned JSON Schemas

## Validation

Use the strict validator for canonical artifacts:

```ts
import { validateVersionedPluginManifest } from '@emporion/plugin-sdk'

const result = validateVersionedPluginManifest(manifest)

if (!result.valid) {
  throw new Error(result.errors.join('; '))
}
```

`validatePluginManifest` remains the compatibility entry point for historical
v1 inputs. It normalizes legacy aliases in memory and reports deprecation
warnings; it never destructively migrates an installed record.

Every validation result includes structured `issues` and compatibility views:

```ts
type ValidationIssue = {
  code: string
  path: string
  message: string
  severity: 'error' | 'warning'
  suggestion?: string
}
```

## Extension contracts

### `storefront-extension@v1`

A contribution declares an entry module and the supported corner positions:

```ts
type StorefrontPositionV1 =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'

type StorefrontExtensionContributionV1 = {
  id: string
  contract: 'storefront-extension@v1'
  entry: string
  supportedPositions: StorefrontPositionV1[]
  defaultPosition: StorefrontPositionV1
}
```

The selected position is configuration, not install-time metadata. The host
may change it without reinstalling the plugin and is responsible for laying
out multiple extensions without overlap, including on mobile.

### `admin-extension@v1`

An admin contribution is declarative. It registers a sidebar item and a
settings schema; it does not ship arbitrary React runtime code:

```ts
type AdminExtensionContributionV1 = {
  id: string
  contract: 'admin-extension@v1'
  sidebar: {
    title: string
    icon: AdminExtensionIconV1
    group?: 'extensions'
    order?: number
  }
  settingsPage: {
    title?: string
    schema: PluginConfigSchema
    publicProperties: string[]
  }
}
```

The host validates the schema, enforces `configure_plugins` for writes, and
returns `403` for unauthorized settings access. Storefront reads remain
public when the plugin is enabled and visible; admin permissions never gate
public storefront rendering.

## Runtime and HTML policy

Plugin runtime modules return sanitized HTML. The shared policy allows safe
`https` links and selected safe URL schemes, while removing scripts, event
handlers, executable embeds, forms, and dangerous CSS. Worker isolation and
browser CSP remain host responsibilities.

Do not treat the Testkit VM or the SDK sanitizer as a production security
boundary.

## Compatibility boundary

The SDK guarantees public contracts and validation behavior. Emporion Core
retains responsibility for installation, persistence, permission grants,
authorization, lifecycle, runtime isolation, caching, and layout.
