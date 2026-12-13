const host = '127.0.0.1';
const port = 3000;
const endpoints = [
  '/demo/healthy',
  '/demo/slow',
  '/demo/error',
  '/demo/timeout',
];

module.exports = {
  host,
  port,
  endpoints,
  timeoutMs: 3000,
  slowThresholdMs: 1000,
  slowThresholdsByEndpoint: {},
  historyLimit: 20,
  checkIntervalMs: 30000,
};
