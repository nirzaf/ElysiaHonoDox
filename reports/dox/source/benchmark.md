# Employee CRUD benchmark

Date: 2026-12-20T06:50:24.700Z

Bun 1.5.0 · source · win32 10.0.19044 · x64 · AMD EPYC 7763 64-Core Processor                 · 4 logical CPUs · 16383.6 MiB RAM

Each trial targets 28s of load after 2s warmup. Concurrency is the number of independent workers. Each worker repeats create, read, patch, list 20, delete. The final cycle drains before timing stops. Each framework uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Dox runs on Dart with one serving isolate; Elysia and Hono run on Bun. The load generator runs in a separate process on the same machine.

## Overall

| Framework | Workers | Trial | Requests | req/s | Errors | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Peak heap used MiB | Peak external MiB | CPU s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 145800 | 5202.3 | 0 | 1.54 | 1.1 | 2.7 | 16.4 | 85.93 | 48.6 | 12.0 | 11.3 | 21.67 |
| hono | 8 | 1 | 151760 | 5419.3 | 0 | 1.47 | 1.1 | 2.6 | 15.7 | 113.90 | 41.2 | 13.9 | 13.6 | 22.67 |
| dox | 8 | 1 | 232385 | 8298.5 | 0 | 0.96 | 0.7 | 1.3 | 15.5 | 129.86 | 320.5 | N/A | N/A | 22.38 |
| elysia | 32 | 1 | 159185 | 5682.3 | 0 | 5.63 | 4.3 | 16.6 | 24.9 | 74.65 | 50.3 | 12.6 | 11.1 | 23.02 |
| hono | 32 | 1 | 147170 | 5248.9 | 0 | 6.09 | 4.6 | 18.0 | 26.7 | 113.50 | 42.8 | 14.9 | 14.5 | 21.41 |
| dox | 32 | 1 | 295515 | 10546.6 | 0 | 3.03 | 2.2 | 10.0 | 20.9 | 37.52 | 321.6 | N/A | N/A | 21.38 |
| elysia | 128 | 1 | 171500 | 6114.7 | 0 | 20.91 | 18.3 | 41.0 | 51.2 | 80.73 | 46.5 | 12.6 | 12.0 | 21.50 |
| hono | 128 | 1 | 173330 | 6178.9 | 0 | 20.70 | 17.8 | 37.7 | 45.1 | 159.44 | 41.3 | 13.4 | 13.4 | 23.42 |
| dox | 128 | 1 | 303240 | 10818.7 | 0 | 11.82 | 8.5 | 28.4 | 34.5 | 89.87 | 329.1 | N/A | N/A | 19.34 |

## Per operation

| Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | create | 29160 | 0 | 1.56 | 1.1 | 2.7 | 16.5 |
| elysia | 8 | 1 | get | 29160 | 0 | 1.47 | 1.0 | 2.6 | 16.5 |
| elysia | 8 | 1 | patch | 29160 | 0 | 1.56 | 1.1 | 2.7 | 17.0 |
| elysia | 8 | 1 | list | 29160 | 0 | 1.64 | 1.1 | 2.8 | 17.7 |
| elysia | 8 | 1 | delete | 29160 | 0 | 1.44 | 1.1 | 2.7 | 8.4 |
| hono | 8 | 1 | create | 30352 | 0 | 1.52 | 1.1 | 2.6 | 16.4 |
| hono | 8 | 1 | get | 30352 | 0 | 1.42 | 1.0 | 2.5 | 16.1 |
| hono | 8 | 1 | patch | 30352 | 0 | 1.48 | 1.1 | 2.5 | 15.1 |
| hono | 8 | 1 | list | 30352 | 0 | 1.56 | 1.0 | 2.6 | 16.8 |
| hono | 8 | 1 | delete | 30352 | 0 | 1.39 | 1.1 | 2.6 | 7.3 |
| dox | 8 | 1 | create | 46477 | 0 | 1.00 | 0.8 | 1.3 | 15.9 |
| dox | 8 | 1 | get | 46477 | 0 | 0.90 | 0.7 | 1.2 | 13.8 |
| dox | 8 | 1 | patch | 46477 | 0 | 1.00 | 0.8 | 1.3 | 16.2 |
| dox | 8 | 1 | list | 46477 | 0 | 0.95 | 0.8 | 1.3 | 14.2 |
| dox | 8 | 1 | delete | 46477 | 0 | 0.96 | 0.7 | 1.3 | 15.8 |
| elysia | 32 | 1 | create | 31837 | 0 | 5.68 | 4.3 | 16.5 | 25.5 |
| elysia | 32 | 1 | get | 31837 | 0 | 5.63 | 4.2 | 18.4 | 24.9 |
| elysia | 32 | 1 | patch | 31837 | 0 | 5.56 | 4.3 | 13.3 | 24.6 |
| elysia | 32 | 1 | list | 31837 | 0 | 5.75 | 4.3 | 18.8 | 25.3 |
| elysia | 32 | 1 | delete | 31837 | 0 | 5.52 | 4.3 | 12.4 | 24.5 |
| hono | 32 | 1 | create | 29434 | 0 | 6.16 | 4.6 | 18.8 | 27.2 |
| hono | 32 | 1 | get | 29434 | 0 | 6.11 | 4.5 | 19.1 | 27.0 |
| hono | 32 | 1 | patch | 29434 | 0 | 6.06 | 4.6 | 17.5 | 26.7 |
| hono | 32 | 1 | list | 29434 | 0 | 6.18 | 4.5 | 18.8 | 26.8 |
| hono | 32 | 1 | delete | 29434 | 0 | 5.95 | 4.6 | 13.5 | 25.8 |
| dox | 32 | 1 | create | 59103 | 0 | 3.09 | 2.2 | 10.8 | 21.1 |
| dox | 32 | 1 | get | 59103 | 0 | 2.96 | 2.2 | 9.0 | 20.7 |
| dox | 32 | 1 | patch | 59103 | 0 | 3.06 | 2.2 | 10.5 | 21.0 |
| dox | 32 | 1 | list | 59103 | 0 | 3.01 | 2.2 | 9.3 | 20.8 |
| dox | 32 | 1 | delete | 59103 | 0 | 3.05 | 2.2 | 10.6 | 21.0 |
| elysia | 128 | 1 | create | 34300 | 0 | 26.41 | 21.9 | 44.7 | 53.5 |
| elysia | 128 | 1 | get | 34300 | 0 | 16.22 | 15.3 | 28.0 | 39.6 |
| elysia | 128 | 1 | patch | 34300 | 0 | 16.38 | 15.3 | 30.1 | 41.9 |
| elysia | 128 | 1 | list | 34300 | 0 | 23.89 | 18.9 | 45.5 | 56.6 |
| elysia | 128 | 1 | delete | 34300 | 0 | 21.65 | 18.0 | 38.9 | 48.9 |
| hono | 128 | 1 | create | 34666 | 0 | 21.76 | 18.7 | 38.5 | 46.2 |
| hono | 128 | 1 | get | 34666 | 0 | 18.98 | 17.0 | 36.4 | 41.2 |
| hono | 128 | 1 | patch | 34666 | 0 | 19.87 | 16.8 | 37.9 | 46.9 |
| hono | 128 | 1 | list | 34666 | 0 | 22.84 | 18.3 | 38.7 | 49.3 |
| hono | 128 | 1 | delete | 34666 | 0 | 20.04 | 17.5 | 36.1 | 41.1 |
| dox | 128 | 1 | create | 60648 | 0 | 11.99 | 8.6 | 28.6 | 34.5 |
| dox | 128 | 1 | get | 60648 | 0 | 11.68 | 8.5 | 28.1 | 33.8 |
| dox | 128 | 1 | patch | 60648 | 0 | 11.83 | 8.5 | 28.4 | 34.7 |
| dox | 128 | 1 | list | 60648 | 0 | 11.75 | 8.5 | 28.5 | 35.1 |
| dox | 128 | 1 | delete | 60648 | 0 | 11.86 | 8.5 | 28.5 | 34.5 |

## Interpretation and limits

Latency includes HTTP, response body consumption and client scheduling. Percentiles use 0.1 ms buckets, capped at 30,000 ms. Memory is sampled every 100 ms in the server, including its baseline; short peaks can be missed. CPU is server user plus system time during the metrics window. Heap and external peaks are independently sampled and should not be added to RSS. SQLite and OS cache behavior, runtime versions, thermal state and the shared load-generator CPU affect results. A single trial cannot establish statistical significance. See benchmark.json for exact elapsed times, error examples and memory snapshots.
