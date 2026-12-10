import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeRuntimeHtml } from './htmlPolicy';
import { HTML_POLICY_FIXTURES } from './htmlPolicyFixtures';

for (const fixture of HTML_POLICY_FIXTURES) {
  test(`HTML policy: ${fixture.name}`, () => {
    const output = sanitizeRuntimeHtml(fixture.input);
    for (const expected of fixture.includes) assert.ok(output.includes(expected), output);
    for (const forbidden of fixture.excludes) assert.ok(!output.includes(forbidden), output);
  });
}
