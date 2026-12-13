const express = require('express');

const app = express();
const host = '127.0.0.1';
const port = 3000;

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

app.listen(port, host, () => {
  console.log(`Demo server listening on http://${host}:${port}`);
});
