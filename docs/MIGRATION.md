# Migration Notes

This repository is extracted from the ecommerce monorepo to make plugin authoring contracts reusable.

## What has been extracted

- Manifest contracts (`PluginManifest` and provider metadata types)
- Manifest validation (`validatePluginManifest`)
- Host service detection (`detectHostService`)

## Suggested adoption path

1. Replace duplicated manifest validation logic in host services.
2. Replace local plugin manifest interfaces with SDK imports.
3. Add CI checks that validate plugin manifests with this SDK.

## Current scope

This SDK currently focuses on contracts and validation.
Runtime execution and sandboxing stay in host services.
