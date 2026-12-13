const config = require('./config');
const {
  host, port, endpoints, timeoutMs, slowThresholdMs, historyLimit,
} = config;

function createMonitor({
  request = fetch,
  now = () => performance.now(),
  slowThresholdsByEndpoint = config.slowThresholdsByEndpoint,
} = {}) {
  const history = new Map(endpoints.map((endpoint) => [endpoint, []]));

  async function checkEndpoint(endpoint) {
    const checkedAt = new Date().toISOString();
    const controller = new AbortController();
    const startedAt = now();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let httpStatus = null;
    let status;
    let elapsedMs;

    try {
      const response = await request(`http://${host}:${port}${endpoint}`, {
        signal: controller.signal,
        redirect: 'manual',
      });
      httpStatus = response.status;
      elapsedMs = now() - startedAt;
      // The status check ends at the response headers. Release the unused body.
      response.body?.cancel().catch(() => {});
      if (!response.ok) {
        status = 'Down';
      } else {
        const thresholdMs = slowThresholdsByEndpoint[endpoint] ?? slowThresholdMs;
        status = elapsedMs < thresholdMs ? 'Healthy' : 'Slow';
      }
    } catch {
      elapsedMs = now() - startedAt;
      status = controller.signal.aborted ? 'Timeout' : 'Down';
    } finally {
      clearTimeout(timer);
    }

    return { endpoint, checkedAt, status, elapsedMs, httpStatus };
  }

  async function checkAll() {
    const results = await Promise.all(endpoints.map(checkEndpoint));
    for (const result of results) {
      const readings = history.get(result.endpoint);
      if (readings.length === historyLimit) {
        readings.shift();
      }
      readings.push(result);
    }
    return results.map((result) => ({ ...result }));
  }

  function getHistory(endpoint) {
    return history.get(endpoint)?.map((result) => ({ ...result })) ?? [];
  }

  return { checkAll, getHistory };
}

module.exports = { createMonitor };
