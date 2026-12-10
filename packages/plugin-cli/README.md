# @emporion/plugin-cli

Contributor CLI for Emporion plugins. It scaffolds canonical manifests,
bundles TypeScript/ESM into self-contained CommonJS, validates with
`@emporion/plugin-sdk`, and creates deterministic ZIP packages.

## Commands

```bash
pnpm exec emporion create block --id featured-products
pnpm exec emporion create catalog-provider --id product-fields
pnpm exec emporion create product-type --id safety-shoes
pnpm exec emporion create renderer --id price
pnpm exec emporion validate ./plugin
pnpm exec emporion build ./plugin
pnpm exec emporion inspect ./plugin
pnpm exec emporion pack ./plugin
```

The CLI validates before packaging. The archive excludes dependencies, tests,
source maps, temporary files, credentials, and `.env` files.

The CLI does not install plugins or contact Emporion Core. Installation,
authorization, lifecycle, and deployment remain host responsibilities.
