# API Monitoring Dashboard

## Goal

Help a developer see which local APIs are working, slow, failing or timing out. Show how each endpoint has behaved over the last few checks.

## First version

Use Node.js 22, Express, React with Vite, Chart.js and the built-in Node.js test runner. Run locally on Windows. Store results in memory until the backend restarts.

The backend checks four fixed local demo routes over HTTP. The frontend displays the measured results. Keep endpoint addresses in the server configuration.

| Route | Simulated behaviour | Expected status under normal local conditions |
|---|---|---|
| /demo/healthy | Respond with HTTP 200 immediately | Healthy |
| /demo/slow | Respond with HTTP 200 after 1,500 ms | Slow |
| /demo/error | Respond with HTTP 500 immediately | Down |
| /demo/timeout | Respond with HTTP 200 after 5,000 ms | Timeout |

## Rules

- Start a check on startup and every 30 seconds. A manual refresh requests one check of all four routes. Reuse an active check if another request arrives during it.
- Check the four routes concurrently. Measure elapsed time for each request separately. Abort a request at 3,000 ms and mark it Timeout.
- A network failure or a non-2xx response counts as Down. A successful response is Healthy below its slow-response threshold and Slow at or above it.
- The default slow-response threshold is 1,000 ms. To override it for an endpoint, add its route and threshold in milliseconds to `slowThresholdsByEndpoint` in `server/config.js`. For example, `{ '/demo/slow': 2000 }` sets a 2,000 ms threshold for that route. The shipped configuration uses the default for all four routes, and the 3,000 ms timeout applies to every route.
- Record endpoint, check time, status, elapsed milliseconds and HTTP status code when available. Keep the latest 20 results per endpoint.
- Show counts by status, a table of latest results, a manual refresh button and a response-time chart for a selected endpoint. Show when checks are pending or the dashboard cannot reach the backend.

## How to verify

- Test the status rules with controlled values. HTTP 200 at 999, 1,000 and 1,001 ms should give Healthy, Slow and Slow respectively. A delayed HTTP 500 still counts as Down.
- With a 2,000 ms override, HTTP 200 at 1,999, 2,000 and 2,001 ms should give Healthy, Slow and Slow respectively. An HTTP 200 at 1,523.4 ms is Slow with the default and Healthy with that override.
- Cover network failure, timeout and the 20-result history limit. Use deterministic tests for precise timing boundaries.
- Run the local dashboard. Confirm all four statuses, refresh it, then wait for an automatic check. Check that the selected endpoint's history grows and the counts agree with the table.

Keep the first version focused on these four local endpoints. Leave deployment, user accounts, external services and persistent storage out of scope.
