# @emporion/plugin-testkit

Local test utilities for Emporion block, field-renderer, and packaged runtime
contributions.

The Testkit freezes inputs, applies local timeout and output limits, uses the
shared HTML policy, provides catalog mocks and snapshots, and verifies final
packages.

The Node `vm` simulation is for contributor feedback only. It is not a
production security boundary and does not replace the host runner's worker
isolation, authorization, or resource limits.

Use it from a plugin project:

```ts
import { runBlockRenderer } from '@emporion/plugin-testkit'

const result = await runBlockRenderer({
  module: rendererModule,
  props: { title: 'Featured products' },
  data: {},
})
```
