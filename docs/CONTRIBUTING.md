# Contributing

## Scope

Changes in this repository must remain usable by an external plugin author
without access to Emporion Core.

Do not add imports from Core services, internal HTTP DTOs, Mongo models,
frontend applications, deployment scripts, or private credentials.

## Change checklist

For a contract change:

1. update the TypeScript types;
2. update the matching JSON Schema;
3. add valid and invalid fixtures;
4. document compatibility and migration behavior;
5. update CLI/Testkit behavior when relevant;
6. run `pnpm qa`;
7. inspect generated tarballs before publishing.

## Pull requests

Describe the public API change, compatibility impact, security implications,
and the exact verification commands. Keep unrelated Core refactors out of
this repository.
