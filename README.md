# Emporion Plugin SDK

Public contracts and contributor tooling for Emporion plugins.

This repository is intentionally independent from Emporion Core. It contains
the APIs a plugin author needs to declare, validate, build, test, and package a
plugin. It does not contain the Core services, production authorization,
MongoDB models, internal HTTP routes, deployment code, or the production
runtime sandbox.

## Packages

| Package | Purpose |
| --- | --- |
| `@emporion/plugin-sdk` | Types, manifest schemas, validators, builders, runtime contracts, and HTML policy. |
| `@emporion/plugin-cli` | Scaffold, build, validate, inspect, and deterministic package workflows. |
| `@emporion/plugin-testkit` | Local renderer execution, fixtures, snapshots, limits, and package checks. |

## Supported contracts

- `block-provider@v1`
- `catalog-field-provider@v1`
- `storefront-extension@v1`
- `admin-extension@v1`
- manifest schema `1.0` and composable manifest schema `2.0`
- Product Type packages `formatVersion: "1.0"`
- renderer packages `formatVersion: "1.0"`

The contract version is part of the artifact identity. A plugin using
`storefront-extension@v1` remains compatible with a Core release that supports
that contract; new optional metadata must not change the meaning of existing
fields.

## Install

```bash
pnpm add @emporion/plugin-sdk
pnpm add -D @emporion/plugin-cli @emporion/plugin-testkit
```

The CLI can then be invoked with:

```bash
pnpm exec emporion create block --id featured-products
pnpm exec emporion validate ./featured-products
pnpm exec emporion build ./featured-products
pnpm exec emporion pack ./featured-products
```

## A composable extension manifest

```json
{
  "manifestSchemaVersion": "2.0",
  "id": "whatsapp",
  "name": "WhatsApp",
  "version": "1.0.0",
  "platformApiVersion": "1.0.0",
  "minRunnerVersion": "1.0.0",
  "contributions": [
    {
      "id": "floating-button",
      "contract": "storefront-extension@v1",
      "entry": "runtime/whatsapp.cjs",
      "supportedPositions": ["bottom-right", "bottom-left", "top-right", "top-left"],
      "defaultPosition": "bottom-right"
    },
    {
      "id": "settings",
      "contract": "admin-extension@v1",
      "sidebar": {
        "title": "WhatsApp",
        "icon": "brand-whatsapp",
        "group": "extensions",
        "order": 30
      },
      "settingsPage": {
        "title": "WhatsApp settings",
        "schema": { "type": "object", "properties": {} },
        "publicProperties": ["visible", "destination", "message", "label", "position"]
      }
    }
  ]
}
```

The host validates the complete manifest, authorizes requested permissions,
stores configuration privately, and exposes only the declared
`publicProperties` to the storefront. A plugin cannot grant itself access by
declaring a sidebar item or a public property.

## Documentation

- [Contract reference](docs/CONTRACTS.md)
- [Contributor guide](docs/CONTRIBUTING.md)
- [Security model](docs/SECURITY.md)
- [Migration and compatibility](docs/MIGRATING.md)
- [Release policy](docs/RELEASING.md)
- [CLI guide](packages/plugin-cli/README.md)
- [Testkit guide](packages/plugin-testkit/README.md)

## Development

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm qa
```

`pnpm qa` runs typechecking, package tests, and builds all public packages.

## License

MIT. See [LICENSE](LICENSE).
