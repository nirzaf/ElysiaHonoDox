# Employee CRUD benchmark

Date: 2026-12-20T06:09:56.315Z

Bun 1.5.0 · win32 10.0.19044 · x64 · AMD EPYC 7763 64-Core Processor                 · 4 logical CPUs · 16383.6 MiB RAM

Each trial targets 28s of load after 2s warmup. Concurrency is the number of independent workers. Each worker repeats create, read, patch, list 20, delete. The final cycle drains before timing stops. Each framework uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Both run on Bun. The load generator runs in a separate process on the same machine.

## Overall

| Framework | Workers | Trial | Requests | req/s | Errors | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Peak heap used MiB | Peak external MiB | CPU s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 176585 | 6305.8 | 0 | 1.27 | 1.0 | 2.0 | 14.5 | 34.92 | 48.5 | 12.0 | 11.4 | 24.42 |
| hono | 8 | 1 | 168100 | 6003.0 | 0 | 1.33 | 1.0 | 2.2 | 15.3 | 105.36 | 41.7 | 13.6 | 14.0 | 24.36 |
| elysia | 32 | 1 | 176015 | 6283.3 | 0 | 5.09 | 4.1 | 9.8 | 23.3 | 37.45 | 49.4 | 12.9 | 11.6 | 24.66 |
| hono | 32 | 1 | 174625 | 6233.4 | 0 | 5.13 | 4.2 | 9.8 | 23.7 | 42.44 | 40.5 | 15.0 | 14.7 | 24.69 |
| elysia | 128 | 1 | 188765 | 6726.5 | 0 | 19.02 | 16.5 | 36.5 | 40.8 | 69.96 | 48.2 | 11.5 | 10.7 | 24.70 |
| hono | 128 | 1 | 170060 | 6056.5 | 0 | 21.11 | 17.8 | 38.1 | 45.7 | 84.18 | 40.7 | 15.6 | 15.2 | 24.20 |

## Per operation

| Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | create | 35317 | 0 | 1.31 | 1.0 | 2.1 | 15.7 |
| elysia | 8 | 1 | get | 35317 | 0 | 1.18 | 0.9 | 1.9 | 13.9 |
| elysia | 8 | 1 | patch | 35317 | 0 | 1.28 | 1.0 | 2.0 | 14.7 |
| elysia | 8 | 1 | list | 35317 | 0 | 1.37 | 1.0 | 2.1 | 16.5 |
| elysia | 8 | 1 | delete | 35317 | 0 | 1.19 | 1.0 | 2.0 | 4.2 |
| hono | 8 | 1 | create | 33620 | 0 | 1.37 | 1.1 | 2.2 | 16.1 |
| hono | 8 | 1 | get | 33620 | 0 | 1.26 | 0.9 | 2.1 | 15.4 |
| hono | 8 | 1 | patch | 33620 | 0 | 1.35 | 1.1 | 2.1 | 15.2 |
| hono | 8 | 1 | list | 33620 | 0 | 1.42 | 1.0 | 2.3 | 16.6 |
| hono | 8 | 1 | delete | 33620 | 0 | 1.26 | 1.0 | 2.2 | 4.5 |
| elysia | 32 | 1 | create | 35203 | 0 | 5.16 | 4.1 | 10.1 | 23.5 |
| elysia | 32 | 1 | get | 35203 | 0 | 5.09 | 4.0 | 10.5 | 23.6 |
| elysia | 32 | 1 | patch | 35203 | 0 | 5.08 | 4.1 | 9.4 | 23.3 |
| elysia | 32 | 1 | list | 35203 | 0 | 5.14 | 4.1 | 15.6 | 23.3 |
| elysia | 32 | 1 | delete | 35203 | 0 | 4.98 | 4.1 | 8.5 | 23.0 |
| hono | 32 | 1 | create | 34925 | 0 | 5.29 | 4.3 | 10.7 | 24.3 |
| hono | 32 | 1 | get | 34925 | 0 | 5.10 | 4.1 | 13.3 | 23.5 |
| hono | 32 | 1 | patch | 34925 | 0 | 4.99 | 4.2 | 8.6 | 23.5 |
| hono | 32 | 1 | list | 34925 | 0 | 5.29 | 4.2 | 17.4 | 23.9 |
| hono | 32 | 1 | delete | 34925 | 0 | 4.99 | 4.2 | 8.4 | 23.0 |
| elysia | 128 | 1 | create | 37753 | 0 | 17.65 | 15.1 | 35.3 | 38.1 |
| elysia | 128 | 1 | get | 37753 | 0 | 18.19 | 16.2 | 36.1 | 40.8 |
| elysia | 128 | 1 | patch | 37753 | 0 | 18.56 | 15.8 | 37.0 | 41.4 |
| elysia | 128 | 1 | list | 37753 | 0 | 20.60 | 16.8 | 37.6 | 41.6 |
| elysia | 128 | 1 | delete | 37753 | 0 | 20.09 | 17.9 | 36.1 | 40.5 |
| hono | 128 | 1 | create | 34012 | 0 | 22.07 | 18.5 | 38.9 | 46.5 |
| hono | 128 | 1 | get | 34012 | 0 | 20.65 | 17.6 | 37.6 | 45.8 |
| hono | 128 | 1 | patch | 34012 | 0 | 20.28 | 17.3 | 37.7 | 45.5 |
| hono | 128 | 1 | list | 34012 | 0 | 21.72 | 17.8 | 38.7 | 47.2 |
| hono | 128 | 1 | delete | 34012 | 0 | 20.86 | 17.8 | 37.8 | 43.7 |

## Interpretation and limits

Latency includes HTTP, response body consumption and client scheduling. Percentiles use 0.1 ms buckets, capped at 30,000 ms. Memory is sampled every 100 ms in the server, including its baseline; short peaks can be missed. CPU is server user plus system time during the metrics window. Heap and external peaks are independently sampled and should not be added to RSS. SQLite and OS cache behavior, runtime versions, thermal state and the shared load-generator CPU affect results. A single trial cannot establish statistical significance. See benchmark.json for exact elapsed times, error examples and memory snapshots.
