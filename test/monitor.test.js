const assert = require('node:assert/strict');
const { test } = require('node:test');
const { endpoints } = require('../server/config');
const { createMonitor } = require('../server/monitor');

for (const [httpStatus, elapsedMs, expectedStatus] of [
  [200, 999, 'Healthy'],
  [200, 1000, 'Slow'],
  [200, 1001, 'Slow'],
  [500, 0, 'Down'],
  [500, 1500, 'Down'],
]) {
  test(`HTTP ${httpStatus} after ${elapsedMs} ms is ${expectedStatus}`, async () => {
    let time = 0;
    const monitor = createMonitor({
      now: () => time,
      request: async () => {
        await Promise.resolve();
        time = elapsedMs;
        return new Response(null, { status: httpStatus });
      },
    });

    const results = await monitor.checkAll();
    assert.deepEqual(results.map(({ endpoint }) => endpoint), endpoints);
    for (const result of results) {
      assert.equal(result.status, expectedStatus);
      assert.equal(result.elapsedMs, elapsedMs);
      assert.equal(result.httpStatus, httpStatus);
    }
  });
}

test('a network failure is Down without an HTTP code', async () => {
  const monitor = createMonitor({
    request: async () => { throw new TypeError('fetch failed'); },
  });

  for (const result of await monitor.checkAll()) {
    assert.equal(result.status, 'Down');
    assert.equal(result.httpStatus, null);
  }
});

test('starts all four requests concurrently and aborts the pending request at 3000 ms', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let time = 0;
  const signals = [];
  const monitor = createMonitor({
    now: () => time,
    request: (url, { signal }) => {
      signals.push(signal);
      if (new URL(url).pathname !== '/demo/timeout') {
        return Promise.resolve(new Response(null, { status: 200 }));
      }
      return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    },
  });

  const check = monitor.checkAll();
  assert.equal(new Set(signals).size, 4);
  await Promise.resolve();
  time = 2999;
  t.mock.timers.tick(2999);
  assert.ok(signals.every((signal) => !signal.aborted));
  time = 3000;
  t.mock.timers.tick(1);
  assert.deepEqual(signals.map(({ aborted }) => aborted), [false, false, false, true]);

  const results = await check;
  assert.deepEqual(results.map(({ status }) => status), ['Healthy', 'Healthy', 'Healthy', 'Timeout']);
  assert.equal(results[3].elapsedMs, 3000);
  assert.equal(results[3].httpStatus, null);
});

test('keeps only the latest 20 results for each endpoint', async () => {
  let run = 0;
  const monitor = createMonitor({
    now: () => run * 100,
    request: async () => new Response(null, { status: 200 + run }),
  });
  assert.deepEqual(monitor.getHistory(endpoints[0]), []);

  for (run = 0; run < 21; run++) {
    await monitor.checkAll();
  }

  const expectedCodes = Array.from({ length: 20 }, (_, index) => 201 + index);
  for (const endpoint of endpoints) {
    const history = monitor.getHistory(endpoint);
    assert.deepEqual(history.map(({ httpStatus }) => httpStatus), expectedCodes);
    assert.ok(history.every((result) => result.endpoint === endpoint));
  }
});
