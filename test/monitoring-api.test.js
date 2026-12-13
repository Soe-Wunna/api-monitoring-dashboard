const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { endpoints, host } = require('../server/config');
const { createApp } = require('../server');
const { createMonitor } = require('../server/monitor');
const { createMonitoringService } = require('../server/monitoring-service');

test('GET reports pending state and POST returns a completed check with history', async (t) => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const monitoring = createMonitoringService(createMonitor({
    request: async () => {
      started.resolve();
      await release.promise;
      return new Response(null, { status: 200 });
    },
  }));
  const server = createApp(monitoring).listen(0, host);
  t.after(async () => {
    release.resolve();
    await new Promise((resolve) => server.close(resolve));
  });
  await once(server, 'listening');
  const url = `http://${host}:${server.address().port}/api/monitoring`;

  const initial = await fetch(url);
  assert.equal(initial.status, 200);
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await initial.json(), {
    latest: [],
    history: Object.fromEntries(endpoints.map((endpoint) => [endpoint, []])),
    running: false,
    lastCompletedAt: null,
  });

  const refresh = fetch(`${url}/refresh`, { method: 'POST' });
  await started.promise;
  const pending = await (await fetch(url)).json();
  assert.equal(pending.running, true);
  assert.equal(pending.lastCompletedAt, null);
  assert.deepEqual(pending.latest, []);

  release.resolve();
  const refreshed = await refresh;
  assert.equal(refreshed.status, 200);
  const completed = await refreshed.json();
  assert.equal(completed.running, false);
  assert.ok(Number.isFinite(Date.parse(completed.lastCompletedAt)));
  assert.deepEqual(completed.latest.map(({ endpoint }) => endpoint), endpoints);
  for (const result of completed.latest) {
    assert.equal(result.httpStatus, 200);
    assert.deepEqual(completed.history[result.endpoint], [result]);
  }
  assert.deepEqual(await (await fetch(url)).json(), completed);
});
