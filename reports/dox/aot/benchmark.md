# Employee CRUD benchmark

Date: 2026-12-20T06:55:37.686Z

Bun 1.5.0 · standalone --compile --aot --minify · win32 10.0.19044 · x64 · AMD EPYC 7763 64-Core Processor                 · 4 logical CPUs · 16383.6 MiB RAM

Each trial targets 28s of load after 2s warmup. Concurrency is the number of independent workers. Each worker repeats create, read, patch, list 20, delete. The final cycle drains before timing stops. Each framework uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Dox runs on Dart with one serving isolate; Elysia and Hono run on Bun. The load generator runs in a separate process on the same machine.

## Overall

| Framework | Workers | Trial | Requests | req/s | Errors | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Peak heap used MiB | Peak external MiB | CPU s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 140225 | 5005.1 | 0 | 1.60 | 1.1 | 2.9 | 15.5 | 60.76 | 30.7 | 10.1 | 10.2 | 18.56 |
| hono | 8 | 1 | 156240 | 5579.2 | 0 | 1.43 | 1.1 | 2.4 | 14.9 | 45.55 | 26.4 | 13.0 | 13.0 | 22.78 |
| dox | 8 | 1 | 278380 | 9941.5 | 0 | 0.80 | 0.6 | 1.0 | 14.1 | 73.79 | 20.2 | N/A | N/A | 22.28 |
| elysia | 32 | 1 | 155520 | 5551.8 | 0 | 5.76 | 4.5 | 16.3 | 24.6 | 160.96 | 30.9 | 10.8 | 10.5 | 22.95 |
| hono | 32 | 1 | 166850 | 5952.5 | 0 | 5.37 | 4.3 | 10.9 | 22.6 | 82.27 | 26.5 | 12.3 | 12.6 | 24.33 |
| dox | 32 | 1 | 324530 | 11585.7 | 0 | 2.76 | 2.1 | 5.9 | 19.3 | 70.39 | 20.3 | N/A | N/A | 21.72 |
| elysia | 128 | 1 | 172105 | 6132.8 | 0 | 20.85 | 18.2 | 36.7 | 43.6 | 181.67 | 31.6 | 11.9 | 11.6 | 24.63 |
| hono | 128 | 1 | 182365 | 6499.0 | 0 | 19.67 | 17.4 | 36.6 | 42.4 | 62.04 | 27.4 | 12.6 | 13.6 | 24.77 |
| dox | 128 | 1 | 349110 | 12452.3 | 0 | 10.27 | 7.6 | 25.2 | 29.3 | 38.71 | 21.0 | N/A | N/A | 21.02 |

## Per operation

| Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | create | 28045 | 0 | 1.64 | 1.2 | 2.9 | 15.8 |
| elysia | 8 | 1 | get | 28045 | 0 | 1.53 | 1.0 | 2.7 | 16.0 |
| elysia | 8 | 1 | patch | 28045 | 0 | 1.60 | 1.1 | 2.8 | 15.2 |
| elysia | 8 | 1 | list | 28045 | 0 | 1.71 | 1.1 | 3.2 | 17.6 |
| elysia | 8 | 1 | delete | 28045 | 0 | 1.50 | 1.1 | 2.9 | 8.7 |
| hono | 8 | 1 | create | 31248 | 0 | 1.47 | 1.1 | 2.4 | 15.9 |
| hono | 8 | 1 | get | 31248 | 0 | 1.38 | 1.0 | 2.3 | 15.5 |
| hono | 8 | 1 | patch | 31248 | 0 | 1.43 | 1.1 | 2.3 | 10.2 |
| hono | 8 | 1 | list | 31248 | 0 | 1.53 | 1.1 | 2.5 | 16.6 |
| hono | 8 | 1 | delete | 31248 | 0 | 1.35 | 1.1 | 2.4 | 7.1 |
| dox | 8 | 1 | create | 55676 | 0 | 0.86 | 0.6 | 1.0 | 15.0 |
| dox | 8 | 1 | get | 55676 | 0 | 0.75 | 0.6 | 0.9 | 12.5 |
| dox | 8 | 1 | patch | 55676 | 0 | 0.82 | 0.6 | 1.0 | 14.3 |
| dox | 8 | 1 | list | 55676 | 0 | 0.79 | 0.6 | 1.0 | 11.8 |
| dox | 8 | 1 | delete | 55676 | 0 | 0.80 | 0.6 | 1.0 | 14.5 |
| elysia | 32 | 1 | create | 31104 | 0 | 5.81 | 4.5 | 16.7 | 24.9 |
| elysia | 32 | 1 | get | 31104 | 0 | 5.75 | 4.4 | 17.5 | 24.5 |
| elysia | 32 | 1 | patch | 31104 | 0 | 5.78 | 4.5 | 15.6 | 24.7 |
| elysia | 32 | 1 | list | 31104 | 0 | 5.83 | 4.5 | 17.7 | 24.7 |
| elysia | 32 | 1 | delete | 31104 | 0 | 5.64 | 4.5 | 12.3 | 23.8 |
| hono | 32 | 1 | create | 33370 | 0 | 5.43 | 4.4 | 10.7 | 22.8 |
| hono | 32 | 1 | get | 33370 | 0 | 5.34 | 4.3 | 11.4 | 22.7 |
| hono | 32 | 1 | patch | 33370 | 0 | 5.34 | 4.4 | 10.1 | 22.5 |
| hono | 32 | 1 | list | 33370 | 0 | 5.45 | 4.3 | 16.5 | 22.6 |
| hono | 32 | 1 | delete | 33370 | 0 | 5.30 | 4.3 | 9.6 | 22.4 |
| dox | 32 | 1 | create | 64906 | 0 | 2.80 | 2.1 | 6.0 | 19.5 |
| dox | 32 | 1 | get | 64906 | 0 | 2.69 | 2.0 | 5.1 | 19.2 |
| dox | 32 | 1 | patch | 64906 | 0 | 2.77 | 2.1 | 5.8 | 19.3 |
| dox | 32 | 1 | list | 64906 | 0 | 2.76 | 2.1 | 5.7 | 19.3 |
| dox | 32 | 1 | delete | 64906 | 0 | 2.78 | 2.0 | 7.5 | 19.3 |
| elysia | 128 | 1 | create | 34421 | 0 | 19.98 | 17.6 | 35.8 | 41.8 |
| elysia | 128 | 1 | get | 34421 | 0 | 19.96 | 17.7 | 35.7 | 41.2 |
| elysia | 128 | 1 | patch | 34421 | 0 | 20.59 | 17.8 | 36.8 | 43.5 |
| elysia | 128 | 1 | list | 34421 | 0 | 22.19 | 18.5 | 38.3 | 48.5 |
| elysia | 128 | 1 | delete | 34421 | 0 | 21.56 | 19.0 | 36.5 | 43.7 |
| hono | 128 | 1 | create | 36473 | 0 | 18.38 | 15.9 | 34.4 | 39.0 |
| hono | 128 | 1 | get | 36473 | 0 | 19.01 | 17.1 | 36.0 | 43.4 |
| hono | 128 | 1 | patch | 36473 | 0 | 19.17 | 16.7 | 37.1 | 43.1 |
| hono | 128 | 1 | list | 36473 | 0 | 21.04 | 17.6 | 38.4 | 42.9 |
| hono | 128 | 1 | delete | 36473 | 0 | 20.76 | 18.6 | 36.3 | 43.0 |
| dox | 128 | 1 | create | 69822 | 0 | 10.39 | 7.7 | 25.3 | 29.4 |
| dox | 128 | 1 | get | 69822 | 0 | 10.23 | 7.6 | 25.1 | 29.1 |
| dox | 128 | 1 | patch | 69822 | 0 | 10.20 | 7.6 | 25.1 | 29.2 |
| dox | 128 | 1 | list | 69822 | 0 | 10.12 | 7.6 | 25.0 | 29.2 |
| dox | 128 | 1 | delete | 69822 | 0 | 10.42 | 7.6 | 25.3 | 29.4 |

## Interpretation and limits

Latency includes HTTP, response body consumption and client scheduling. Percentiles use 0.1 ms buckets, capped at 30,000 ms. Memory is sampled every 100 ms in the server, including its baseline; short peaks can be missed. CPU is server user plus system time during the metrics window. Heap and external peaks are independently sampled and should not be added to RSS. SQLite and OS cache behavior, runtime versions, thermal state and the shared load-generator CPU affect results. A single trial cannot establish statistical significance. See benchmark.json for exact elapsed times, error examples and memory snapshots.
