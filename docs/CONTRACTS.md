# Emporion plugin contracts

This document is the public contract reference. It describes what plugin
authors may declare and what the host must enforce. It does not document
Emporion's private implementation.

## Manifest generations

### v1 manifest

Manifest schema `1.0` represents one legacy artifact family per manifest. The
canonical fields are:

- `id`, `name`, `version`;
- `platformApiVersion`, `minRunnerVersion`;
- `entry`;
- `requestedPermissions`;
- one supported host contribution, such as `block-provider@v1` or
  `catalog-field-provider@v1`.

Historical v1 aliases are accepted by the compatibility validator and produce
warnings. New artifacts should use canonical fields only.

### v2 manifest

Manifest schema `2.0` composes independent contributions under one plugin
identity. Each contribution has a stable `id` scoped to that plugin and a
versioned `contract`.

The host validates every contribution before installing the archive. A single
invalid contribution invalidates the package.

## Storefront extension

`storefront-extension@v1` is a server-rendered HTML contribution. Its entry
module receives the configuration selected by the host and returns HTML or a
promise of HTML.

```json
{
  "id": "floating-button",
  "contract": "storefront-extension@v1",
  "entry": "runtime/button.cjs",
  "supportedPositions": ["bottom-right", "bottom-left", "top-right", "top-left"],
  "defaultPosition": "bottom-right"
}
```

The selected position is mutable configuration. Repositioning an extension
does not require reinstalling the plugin. The host owns the slot layout and
must prevent overlap between multiple extensions on desktop and mobile.

The storefront receives only the public configuration allowlisted by the
admin contribution. Secrets and private configuration never cross that
boundary.

## Admin extension

`admin-extension@v1` is declarative. It registers a sidebar item and a schema
backed settings page in the host's existing admin registry.

```json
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
    "schema": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "visible": { "type": "boolean" },
        "position": {
          "type": "string",
          "enum": ["bottom-right", "bottom-left", "top-right", "top-left"]
        }
      }
    },
    "publicProperties": ["visible", "position"]
  }
}
```

The host, not the plugin, owns validation and authorization. A user with the
host's plugin-configuration capability may edit settings. Users without that
capability receive `403` for protected admin operations. Public storefront
rendering is independent from admin login and permissions.

## Permissions and configuration

Requested permissions are declarations, not grants. The host intersects them
with the platform policy and persists the resulting grants. A plugin cannot
access data merely by listing a permission or a public property.

Configuration schemas define the accepted shape. `publicProperties` is an
allowlist, not a projection hint: properties not listed there must be removed
before storefront delivery.

## Runtime output

Runtime entries must be self-contained CommonJS artifacts after packaging.
They cannot rely on undeclared external dependencies, filesystem access,
network access, process APIs, timers, WebSocket, or dynamic module loading.

Returned HTML is subject to the shared policy. Safe HTTPS links are allowed;
scripts, event handlers, executable embeds, forms, and dangerous CSS are not.

## Lifecycle

Installation, replacement, enablement, disablement, health, cache invalidation,
and removal are host lifecycle operations. Plugin code must not assume a
particular database, HTTP route, React version, or persistence model.
