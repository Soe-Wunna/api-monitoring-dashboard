const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createMonitoringService } = require('../server/monitoring-service');

test('starts immediately and checks every 30 seconds, sharing active runs', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let calls = 0;
  const pending = Promise.withResolvers();
  const monitoring = createMonitoringService({
    checkAll: () => {
      calls++;
      return pending.promise;
    },
    getHistory: () => [],
  });
  const stop = monitoring.start((error) => assert.fail(error));
  t.after(stop);

  const startup = monitoring.runCheck();
  assert.equal(monitoring.runCheck(), startup);
  assert.equal(monitoring.getSnapshot().running, true);
  await Promise.resolve();
  assert.equal(calls, 1);

  t.mock.timers.tick(30000);
  await Promise.resolve();
  assert.equal(calls, 1);
  pending.resolve();
  await startup;
  assert.equal(monitoring.getSnapshot().running, false);
  assert.ok(monitoring.getSnapshot().lastCompletedAt);

  t.mock.timers.tick(29999);
  await Promise.resolve();
  assert.equal(calls, 1);
  t.mock.timers.tick(1);
  await Promise.resolve();
  assert.equal(calls, 2);
  await monitoring.runCheck();

  stop();
  t.mock.timers.tick(30000);
  await Promise.resolve();
  assert.equal(calls, 2);
});

test('a failed scheduled check is reported and the next tick can recover', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const failure = new Error('check failed');
  const reported = Promise.withResolvers();
  let attempts = 0;
  const monitoring = createMonitoringService({
    checkAll: () => {
      if (++attempts === 1) throw failure;
    },
    getHistory: () => [],
  });
  t.after(monitoring.start(reported.resolve));
  assert.equal(await reported.promise, failure);
  assert.equal(monitoring.getSnapshot().running, false);
  assert.equal(monitoring.getSnapshot().lastCompletedAt, null);

  t.mock.timers.tick(30000);
  await monitoring.runCheck();
  assert.equal(attempts, 2);
  assert.ok(monitoring.getSnapshot().lastCompletedAt);
});
