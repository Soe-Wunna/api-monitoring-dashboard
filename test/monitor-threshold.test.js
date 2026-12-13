const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createMonitor } = require('../server/monitor');

for (const [elapsedMs, expectedStatus] of [
  [1523.4, 'Healthy'],
  [1999, 'Healthy'],
  [2000, 'Slow'],
  [2001, 'Slow'],
]) {
  test(`HTTP 200 at ${elapsedMs} ms is Slow by default and ${expectedStatus} at 2000 ms`, async () => {
    let time = 0;
    const monitor = createMonitor({
      slowThresholdsByEndpoint: { '/demo/slow': 2000 },
      now: () => time,
      request: async () => {
        await Promise.resolve();
        time = elapsedMs;
        return new Response(null, { status: 200 });
      },
    });

    const results = await monitor.checkAll();
    const defaultResult = results.find(({ endpoint }) => endpoint === '/demo/healthy');
    const customResult = results.find(({ endpoint }) => endpoint === '/demo/slow');
    assert.equal(defaultResult.elapsedMs, elapsedMs);
    assert.equal(customResult.elapsedMs, elapsedMs);
    assert.equal(defaultResult.status, 'Slow');
    assert.equal(customResult.status, expectedStatus);
  });
}
