# Security model for contributors

The SDK defines safe interfaces; Emporion Core enforces the production
security boundary.

## Contributor responsibilities

- declare only the permissions and configuration fields that are required;
- keep runtime entries self-contained;
- escape dynamic values before returning HTML;
- use HTTPS for external links;
- never place credentials or secrets in a manifest, public configuration, or
  packaged artifact;
- test invalid input and unsafe HTML paths.

## Host responsibilities

The host must independently enforce:

- archive and path validation;
- permission grants and authorization;
- immutable revisions and replacement lifecycle;
- runtime worker isolation and resource limits;
- configuration schema validation;
- `publicProperties` filtering;
- HTML sanitization and browser CSP;
- cache freshness and failure handling.

The SDK validator and Testkit are not substitutes for these controls. The
Testkit's VM is intentionally a local feedback mechanism, not a sandbox.
