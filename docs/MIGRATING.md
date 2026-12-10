# Migration and compatibility

## Legacy v1 to composable v2

Existing v1 plugins remain valid. The compatibility validator recognizes the
historical v1 shape and normalizes it in memory. Stored installations do not
need a destructive migration.

For a new v2 package:

1. set `manifestSchemaVersion` to `"2.0"`;
2. move each capability into `contributions[]`;
3. give each contribution a stable plugin-scoped `id`;
4. use canonical `@v1` contract identifiers;
5. declare runtime entries relative to the package root;
6. validate and pack with the public CLI.

Do not mix legacy top-level v1 contribution metadata with a v2 manifest.

## Versioning

- patch: bug fixes and metadata corrections that preserve behavior;
- minor: backward-compatible optional additions;
- major: breaking changes to public types, schemas, or runtime semantics.

The package version and contract version are independent. A new contract must
have an explicit compatibility review and documentation update.

## Historical package name

The public package is `@emporion/plugin-sdk`. Projects using the historical
`@stackify/plugin-sdk` package should migrate imports and verify their
manifest against the current schemas before publishing a new artifact.
