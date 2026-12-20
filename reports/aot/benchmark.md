# Employee CRUD benchmark

Date: 2026-12-20T06:14:13.865Z

Bun 1.5.0 · standalone --compile --aot --minify · win32 10.0.19044 · x64 · AMD EPYC 7763 64-Core Processor                 · 4 logical CPUs · 16383.6 MiB RAM

Each trial targets 28s of load after 2s warmup. Concurrency is the number of independent workers. Each worker repeats create, read, patch, list 20, delete. The final cycle drains before timing stops. Each framework uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Both run on Bun. The load generator runs in a separate process on the same machine.

## Overall

| Framework | Workers | Trial | Requests | req/s | Errors | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Peak heap used MiB | Peak external MiB | CPU s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 169400 | 6049.3 | 0 | 1.32 | 1.0 | 2.1 | 15.0 | 34.33 | 30.7 | 10.7 | 10.7 | 24.42 |
| hono | 8 | 1 | 170685 | 6095.1 | 0 | 1.31 | 1.0 | 2.0 | 15.7 | 46.95 | 26.2 | 12.5 | 12.9 | 24.31 |
| elysia | 32 | 1 | 171780 | 6132.0 | 0 | 5.22 | 4.3 | 9.2 | 24.0 | 38.17 | 31.0 | 11.5 | 11.4 | 24.52 |
| hono | 32 | 1 | 176985 | 6317.9 | 0 | 5.06 | 4.2 | 8.9 | 23.5 | 43.09 | 26.7 | 12.2 | 12.6 | 24.59 |
| elysia | 128 | 1 | 171740 | 6123.2 | 0 | 20.89 | 18.2 | 37.6 | 43.4 | 64.39 | 31.6 | 10.2 | 10.6 | 24.78 |
| hono | 128 | 1 | 182980 | 6516.4 | 0 | 19.63 | 17.4 | 36.8 | 41.6 | 223.25 | 27.3 | 14.0 | 13.8 | 24.70 |

## Per operation

| Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | create | 33880 | 0 | 1.36 | 1.1 | 2.1 | 16.4 |
| elysia | 8 | 1 | get | 33880 | 0 | 1.25 | 1.0 | 2.0 | 14.5 |
| elysia | 8 | 1 | patch | 33880 | 0 | 1.33 | 1.1 | 2.0 | 13.0 |
| elysia | 8 | 1 | list | 33880 | 0 | 1.42 | 1.0 | 2.1 | 16.8 |
| elysia | 8 | 1 | delete | 33880 | 0 | 1.25 | 1.0 | 2.1 | 4.3 |
| hono | 8 | 1 | create | 34137 | 0 | 1.34 | 1.1 | 2.1 | 16.5 |
| hono | 8 | 1 | get | 34137 | 0 | 1.27 | 0.9 | 2.0 | 16.9 |
| hono | 8 | 1 | patch | 34137 | 0 | 1.30 | 1.1 | 2.0 | 4.7 |
| hono | 8 | 1 | list | 34137 | 0 | 1.42 | 1.0 | 2.1 | 17.4 |
| hono | 8 | 1 | delete | 34137 | 0 | 1.22 | 1.0 | 2.1 | 4.2 |
| elysia | 32 | 1 | create | 34356 | 0 | 5.28 | 4.3 | 9.5 | 23.8 |
| elysia | 32 | 1 | get | 34356 | 0 | 5.28 | 4.2 | 16.7 | 24.7 |
| elysia | 32 | 1 | patch | 34356 | 0 | 5.16 | 4.3 | 9.0 | 24.1 |
| elysia | 32 | 1 | list | 34356 | 0 | 5.33 | 4.3 | 18.3 | 24.2 |
| elysia | 32 | 1 | delete | 34356 | 0 | 5.03 | 4.4 | 8.2 | 23.1 |
| hono | 32 | 1 | create | 35397 | 0 | 5.10 | 4.1 | 9.8 | 23.6 |
| hono | 32 | 1 | get | 35397 | 0 | 5.14 | 4.1 | 17.4 | 23.6 |
| hono | 32 | 1 | patch | 35397 | 0 | 4.96 | 4.2 | 8.2 | 23.3 |
| hono | 32 | 1 | list | 35397 | 0 | 5.17 | 4.2 | 17.4 | 23.7 |
| hono | 32 | 1 | delete | 35397 | 0 | 4.94 | 4.2 | 8.1 | 22.9 |
| elysia | 128 | 1 | create | 34348 | 0 | 20.17 | 17.0 | 37.3 | 43.0 |
| elysia | 128 | 1 | get | 34348 | 0 | 21.53 | 18.5 | 38.9 | 44.5 |
| elysia | 128 | 1 | patch | 34348 | 0 | 20.98 | 18.0 | 38.2 | 43.8 |
| elysia | 128 | 1 | list | 34348 | 0 | 20.87 | 18.0 | 37.3 | 42.7 |
| elysia | 128 | 1 | delete | 34348 | 0 | 20.89 | 19.0 | 35.8 | 41.8 |
| hono | 128 | 1 | create | 36596 | 0 | 20.91 | 18.9 | 36.2 | 41.9 |
| hono | 128 | 1 | get | 36596 | 0 | 18.27 | 15.8 | 36.2 | 41.9 |
| hono | 128 | 1 | patch | 36596 | 0 | 17.41 | 15.4 | 36.3 | 40.8 |
| hono | 128 | 1 | list | 36596 | 0 | 22.64 | 18.2 | 39.0 | 42.5 |
| hono | 128 | 1 | delete | 36596 | 0 | 18.93 | 16.9 | 33.8 | 39.5 |

## Interpretation and limits

Latency includes HTTP, response body consumption and client scheduling. Percentiles use 0.1 ms buckets, capped at 30,000 ms. Memory is sampled every 100 ms in the server, including its baseline; short peaks can be missed. CPU is server user plus system time during the metrics window. Heap and external peaks are independently sampled and should not be added to RSS. SQLite and OS cache behavior, runtime versions, thermal state and the shared load-generator CPU affect results. A single trial cannot establish statistical significance. See benchmark.json for exact elapsed times, error examples and memory snapshots.
