# Releasing the public SDK

Releases are made from a clean checkout and publish the three packages with
the same release version unless a package-specific release is intentional.

## Before release

```bash
pnpm install --frozen-lockfile
pnpm qa
pnpm pack --filter @emporion/plugin-sdk --pack-destination ./artifacts
pnpm pack --filter @emporion/plugin-cli --pack-destination ./artifacts
pnpm pack --filter @emporion/plugin-testkit --pack-destination ./artifacts
```

Inspect the tarballs and confirm they contain only public files, declarations,
schemas, README, and license. Never publish `.env` files, credentials, source
checkout paths, or Core code.

## Publish

After the release commit has been reviewed:

```bash
pnpm publish --filter @emporion/plugin-sdk --access public --no-git-checks
pnpm publish --filter @emporion/plugin-cli --access public --no-git-checks
pnpm publish --filter @emporion/plugin-testkit --access public --no-git-checks
```

Use the repository's configured provenance and two-factor authentication policy
when publishing. The commands above publish packages only; they do not publish
Emporion Core or deploy a runtime.
