import React, { useState } from 'react';
import HistoryChart from './HistoryChart';
import { useMonitoring } from './useMonitoring';

const statuses = ['Healthy', 'Slow', 'Down', 'Timeout'];
const timestamp = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit',
});

function Time({ value }) {
  return value ? <time dateTime={value}>{timestamp.format(new Date(value))}</time> : '—';
}

export default function App() {
  const { snapshot, requestType, error, refresh } = useMonitoring();
  const [selection, setSelection] = useState('');
  const latest = snapshot?.latest ?? [];
  const history = snapshot?.history ?? {};
  const endpoints = Object.keys(history);
  const endpoint = endpoints.includes(selection) ? selection : (endpoints[0] ?? '');
  const readings = history[endpoint] ?? [];
  const refreshing = requestType === 'POST';
  const pending = refreshing || snapshot?.running;

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>API Monitoring Dashboard</h1>
          <p>Last completed check <strong><Time value={snapshot?.lastCompletedAt} /></strong></p>
        </div>
        <button className="refresh" type="button" onClick={refresh} disabled={requestType !== null}>
          <span className={refreshing ? 'refresh-icon spinning' : 'refresh-icon'} aria-hidden="true">↻</span>
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <div className="monitor-feedback" role="status">
        {error ? (
          <p className="notice error">{error} Retrying automatically.{snapshot && ' Showing last available results.'}</p>
        ) : pending || !snapshot ? (
          <p className="notice">{pending ? 'Monitoring check in progress…' : 'Connecting to the monitoring backend…'}</p>
        ) : null}
      </div>

      <section className="summary" aria-label="Status counts">
        {statuses.map((status) => (
          <div className={`summary-card ${status.toLowerCase()}`} key={status}>
            <div className="status-name"><span className="dot" aria-hidden="true" />{status}</div>
            <strong>{latest.filter((result) => result.status === status).length}</strong>
          </div>
        ))}
      </section>

      <section className="panel" aria-labelledby="results-title">
        <div className="panel-header"><h2 id="results-title">Monitoring results</h2></div>
        <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="results-title">
          <table>
            <thead>
              <tr>
                <th scope="col">Endpoint</th><th scope="col">Status</th>
                <th scope="col">Response time</th><th scope="col">HTTP code</th>
                <th scope="col">Last checked</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((result) => (
                <tr key={result.endpoint}>
                  <th scope="row"><code>{result.endpoint}</code></th>
                  <td><span className={`status-label ${result.status.toLowerCase()}`}>{result.status}</span></td>
                  <td>{result.elapsedMs.toFixed(1)} ms</td>
                  <td>{result.httpStatus ?? '—'}</td>
                  <td><Time value={result.checkedAt} /></td>
                </tr>
              ))}
              {!latest.length && <tr><td className="empty" colSpan={5}>No completed checks yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="history-title">
        <div className="panel-header chart-header">
          <div>
            <h2 id="history-title">Response-time history</h2>
            <p>{readings.length} of 20 measurements</p>
          </div>
          <label className="endpoint-select">
            Endpoint
            <select value={endpoint} onChange={(event) => setSelection(event.target.value)} disabled={!endpoints.length}>
              {!endpoints.length && <option value="">Awaiting endpoints</option>}
              {endpoints.map((path) => <option key={path}>{path}</option>)}
            </select>
          </label>
        </div>
        <div className="chart-area">
          {readings.length ? <HistoryChart readings={readings} endpoint={endpoint} /> : (
            <p className="empty">Response times will appear after the first completed check.</p>
          )}
        </div>
      </section>
    </main>
  );
}
