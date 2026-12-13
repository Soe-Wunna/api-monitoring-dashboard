const { endpoints, checkIntervalMs } = require('./config');
const { createMonitor } = require('./monitor');

function createMonitoringService(monitor = createMonitor()) {
  let activeCheck = null;
  let lastCompletedAt = null;

  function runCheck() {
    if (!activeCheck) {
      activeCheck = Promise.resolve()
        .then(() => monitor.checkAll())
        .then(() => {
          lastCompletedAt = new Date().toISOString();
        })
        .finally(() => {
          activeCheck = null;
        });
    }
    return activeCheck;
  }

  function getSnapshot() {
    const history = Object.fromEntries(
      endpoints.map((endpoint) => [endpoint, monitor.getHistory(endpoint)]),
    );
    return {
      latest: Object.values(history).flatMap((readings) => readings.slice(-1)),
      history,
      running: activeCheck !== null,
      lastCompletedAt,
    };
  }

  function start(onError) {
    const tick = () => runCheck().catch(onError);
    tick();
    const timer = setInterval(tick, checkIntervalMs);
    return () => clearInterval(timer);
  }

  return { runCheck, getSnapshot, start };
}

module.exports = { createMonitoringService };
