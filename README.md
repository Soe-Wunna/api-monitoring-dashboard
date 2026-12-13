# API Monitoring Dashboard

This dashboard checks four local API routes and shows how quickly each one responds. It uses Express for the demo server and monitoring API, React and Vite for the interface, and Chart.js for the response-time history.

I built this project for the TAMK AI Project course (5G00GC15) to practise working with Codex CLI. I wrote the [requirements](SPEC.md) and [instructions for Codex](AGENTS.md), then reviewed the server, monitoring logic, scheduling and dashboard in separate stages.

## Run on Windows

Use Git and Node.js 22.12 or later in the 22.x series. Keep ports 3000 and 5173 free.

In PowerShell, clone the repository and start the backend.

```powershell
git clone https://github.com/Soe-Wunna/api-monitoring-dashboard.git
Set-Location api-monitoring-dashboard
npm.cmd ci
npm.cmd start
```

Leave that terminal running. Open a second PowerShell terminal in the cloned `api-monitoring-dashboard` folder and start the frontend.

```powershell
npm.cmd run dev
```

Open [the local dashboard](http://127.0.0.1:5173/). Allow about three seconds for the first check. Press Ctrl+C in each terminal to stop the servers.

## What to check

The demo intentionally produces four different results under normal local conditions.

| Route | Simulated response | Expected status |
|---|---|---|
| `/demo/healthy` | HTTP 200 immediately | Healthy |
| `/demo/slow` | HTTP 200 after 1.5 seconds | Slow |
| `/demo/error` | HTTP 500 immediately | Down |
| `/demo/timeout` | The route takes 5 seconds, but the monitor stops waiting after 3 seconds | Timeout |

Select an endpoint and click **Refresh** to add a measurement. The server also checks all four routes every 30 seconds. Overlapping refresh requests share one run. Each endpoint keeps its latest 20 results in memory until the backend restarts.

## Tests and build

Run these commands from the project folder after installing the dependencies.

```powershell
npm.cmd test
npm.cmd run build
```

The 15 tests cover status rules, timeouts, network errors, history, scheduling and the dashboard API. For the final requirement change, I asked Codex to write [tests for per-endpoint thresholds](test/monitor-threshold.test.js) before changing the implementation. Two new tests failed initially. All 15 passed after the change.

To try the change, set `slowThresholdsByEndpoint` in [server/config.js](server/config.js) to `{ '/demo/slow': 2000 }` and restart the backend. A successful response taking 1,500 ms now counts as Healthy for that route. Set the map back to `{}` to restore the 1,000 ms default.
