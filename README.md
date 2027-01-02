# quickpizza-k6-test

[![k6 Tests](https://github.com/kittiyaeaj/quickpizza-k6-test/actions/workflows/k6.yml/badge.svg)](https://github.com/kittiyaeaj/quickpizza-k6-test/actions/workflows/k6.yml)

Performance tests for [QuickPizza](https://quickpizza.grafana.com), a demo site that Grafana made for practicing k6.

## Tests

| Test | Users | Time | What it checks | File |
|---|---|---|---|---|
| Smoke | 1 | 10s | The script and the site work | `tests/smoke.js` |
| Load | 10 | 3m | Home page with normal traffic | `tests/load.js` |
| Stress | 10, 20, 30 | 5m | Home page with more traffic than normal | `tests/stress.js` |
| Spike | 10, 30, 10 | 4m 10s | Traffic jumps in 5 seconds, then drops back | `tests/spike.js` |
| API load | 10 | 2m | Open the home page, then order a pizza through the API | `tests/api-load.js` |
| Page load | 10 | 2m | Every API call the browser makes to open the page and order | `tests/page-load.js` |

10 users as normal traffic is my own assumption. On a real project this number would come from usage data.

## Pass criteria

- p95 response time under 1 second
- Less than 1% failed requests
- More than 99% of checks pass (all tests except smoke)

The API load test has two more, based on custom metrics:

- `order_flow_duration`: total waiting time for the home page and the order, p95 under 2 seconds
- `pizzas_ordered`: at least one pizza was ordered

## Results

Run from my machine in Bangkok. No request failed in any of these runs.

| Test | Requests | p95 |
|---|---|---|
| Load | 1159 | 380 ms |
| Stress, run 1 | 4127 | 302 ms |
| Stress, run 2 | 4063 | 518 ms |
| Spike | 2716 | 302 ms |
| API load | 674 | home 360 ms, order 665 ms, both together 1.02 s |
| Page load | 1272 | open page 348 ms, order 465 ms |

What I see in the results:

- The site handled 30 users without slowing down. Requests per second went up together with the number of users, and the spike didn't change the response time.
- Some runs had short slow periods, where p95 went over 1 second for a few seconds. They also happened with only 10 users, so they don't look related to traffic. Two stress runs with the same script gave 302 ms and 518 ms, so one run is not enough to compare versions.
- Ordering a pizza is slower than opening the home page. If traffic grows, that is the first thing I would watch.
- Most of the response time looks like network distance. Opening a connection takes around 270 ms from here, close to the median waiting time of the home page.

## Setup

Install [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/). Nothing else is needed.

## Run

```bash
k6 run tests/smoke.js
```

To see live graphs while a test runs, in PowerShell:

```powershell
$env:K6_WEB_DASHBOARD="true"
k6 run tests/stress.js
```

Then open http://localhost:5665.

## CI

GitHub Actions runs the smoke test on pull requests to `main` and on push to `main`. The other tests are started by hand from the Actions tab, because QuickPizza is a shared site and they don't need to run on every change.

## Notes

- `setup()` creates a user and logs in once, then all virtual users share the token. There is no token in the code.
- Requests are tagged, so each step has its own p95. With one combined number, the fast home page hides the slower order request.
- `pizzas_ordered` is there because k6 can pass a test that did nothing. If the script breaks before the order is sent, nothing counts as a failed request and every other threshold stays green.
- `page-load.js` started as a k6 Studio recording. I removed the recorded token and extra headers, moved login to `setup()`, and added thresholds.
- I stop at 30 users. The goal is to practice reading results, not to find the limit of someone else's site.

## Not tested

- Soak and breakpoint tests
- WebSocket (`/ws`), which the page also opens
- Time to draw the page in a real browser