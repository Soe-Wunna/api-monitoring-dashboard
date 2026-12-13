const express = require('express');
const { host, port } = require('./config');
const { createMonitoringService } = require('./monitoring-service');

function createApp(monitoring) {
  const app = express();

  app.get('/demo/healthy', (req, res) => {
    res.sendStatus(200);
  });

  app.get('/demo/slow', (req, res) => {
    setTimeout(() => res.sendStatus(200), 1500);
  });

  app.get('/demo/error', (req, res) => {
    res.sendStatus(500);
  });

  app.get('/demo/timeout', (req, res) => {
    setTimeout(() => res.sendStatus(200), 5000);
  });

  app.get('/api/monitoring', (req, res) => {
    res.set('Cache-Control', 'no-store').json(monitoring.getSnapshot());
  });

  app.post('/api/monitoring/refresh', async (req, res) => {
    try {
      await monitoring.runCheck();
      res.json(monitoring.getSnapshot());
    } catch (error) {
      console.error('Monitoring check failed:', error);
      res.status(500).json({ error: 'Monitoring check failed' });
    }
  });

  return app;
}

if (require.main === module) {
  const monitoring = createMonitoringService();
  const server = createApp(monitoring).listen(port, host, (error) => {
    if (error) throw error;

    console.log(`Demo server listening on http://${host}:${port}`);
    const stop = monitoring.start((error) => console.error('Monitoring check failed:', error));
    server.once('close', stop);
  });
}

module.exports = { createApp };
