# PostgreSQL benchmark

Run date 2026-12-20T11:01:23.358Z. Mode Bun AOT / Dart AOT. PostgreSQL 16.16, Bun 1.5.0, Dart 3.14.4.

Windows, AMD EPYC 7763 64-Core Processor                , 4 logical CPUs, 16383.6 MiB RAM. All processes and PostgreSQL share the same machine.

Each trial uses 5s of load after 1s warmup, with 2 trials. Connections are capped at 10 per application. The final in-flight cycle drains before timing ends.

The database contains 100,000 seeded employees and 20 departments. CRUD workers repeat create, read, patch, list 20 and delete. The report workload joins and aggregates all seeded employees by department. All implementations use parameterized SQL with equivalent operations.

## Results

Values are medians of per-trial values. Latency includes client scheduling, HTTP and body consumption. Peak RSS is the sum of Windows process lifetime peak working sets, which can overstate simultaneous memory use. CPU is application process-tree CPU time between snapshots, excluding PostgreSQL.

### CRUD · 8 workers

| Framework | req/s | p50 ms | p95 ms | p99 ms | Peak RSS MiB | CPU s | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| hono | 3741.6 | 2.3 | 4.5 | 7.6 | 101.0 | 2.70 | 0 |
| elysia | 4105.4 | 2.3 | 3.8 | 5.8 | 35.8 | 2.80 | 0 |
| dox | 12.8 | 640.9 | 941.7 | 941.9 | 24.2 | 0.01 | 0 |
| frog | 1781.5 | 4.5 | 7.2 | 10.3 | 25.4 | 4.88 | 0 |
| serverpod | 133.6 | 54.4 | 95.2 | 132.3 | 33.0 | 0.10 | 0 |

### REPORT · 8 workers

| Framework | req/s | p50 ms | p95 ms | p99 ms | Peak RSS MiB | CPU s | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| hono | 27.2 | 234.1 | 578.4 | 730.3 | 101.0 | 0.05 | 0 |
| elysia | 26.6 | 222.6 | 596.4 | 715.5 | 35.8 | 0.08 | 0 |
| dox | 10.4 | 838.6 | 1256.3 | 1350.2 | 26.2 | 0.03 | 0 |
| frog | 26.6 | 245.3 | 609.0 | 682.3 | 25.4 | 0.09 | 0 |
| serverpod | 25.3 | 262.1 | 599.0 | 729.6 | 33.0 | 0.06 | 0 |

### CRUD · 32 workers

| Framework | req/s | p50 ms | p95 ms | p99 ms | Peak RSS MiB | CPU s | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| hono | 5203.0 | 6.0 | 11.4 | 14.6 | 102.9 | 2.63 | 0 |
| elysia | 5534.2 | 5.7 | 10.7 | 13.7 | 36.0 | 2.74 | 0 |
| dox | 14.4 | 2155.6 | 2972.7 | 3123.8 | 26.6 | 0.02 | 0 |
| frog | 1743.4 | 18.0 | 23.3 | 29.4 | 27.7 | 5.15 | 0 |
| serverpod | 177.7 | 178.1 | 256.6 | 300.5 | 34.2 | 0.13 | 0 |

### REPORT · 32 workers

| Framework | req/s | p50 ms | p95 ms | p99 ms | Peak RSS MiB | CPU s | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| hono | 27.6 | 917.3 | 1979.9 | 2398.6 | 102.9 | 0.05 | 0 |
| elysia | 29.0 | 878.9 | 1804.8 | 2261.5 | 36.0 | 0.07 | 0 |
| dox | 12.1 | 2521.9 | 4170.1 | 4172.5 | 26.7 | 0.02 | 0 |
| frog | 31.5 | 922.5 | 1436.2 | 1642.2 | 27.7 | 0.19 | 0 |
| serverpod | 31.0 | 918.1 | 1495.8 | 1866.7 | 34.2 | 0.08 | 0 |

## Startup

Median process launch to the first successful list response, with warm OS caches.

| Framework | Startup ms |
|---|---:|
| hono | 362 |
| elysia | 353 |
| dox | 259 |
| frog | 256 |
| serverpod | 660 |

## Method and limitations

- Hono and Elysia use Bun experimental AOT executables. Their AOT trials ran separately after the Dart trials. Bun source results remain in results.json. Dox, Dart Frog and Serverpod use Dart AOT executables in the AOT run. The Serverpod route uses its web server and session database API. This measures REST, not generated RPC.
- Dox and Dart Frog use the Dart postgres driver. The separate Dox native PostgreSQL driver did not complete a standalone query on this Windows machine within five seconds, so its performance is unmeasured.
- Dox uses its native HTTP server with one serving isolate. Serverpod session logging is disabled. The benchmark uses raw SQL rather than comparing ORM implementations.
- Warmup is short, trials are few, and the load generator shares CPU with the applications and database. No database CPU, I/O or lock-wait telemetry was collected. Results are specific to this Windows host and workload.
- Each framework is restarted per trial and order is reversed on alternate trials. The same database remains warm across runs. Startup timings in results.json include readiness and process launch, with OS caches intact.
- The benchmark does not measure authentication, production networking, TLS, cloud deployment or AI token consumption.

[Original run](results.json) · [Hono AOT](bun-aot-hono.json) · [Elysia AOT](bun-aot-elysia.json) · [Runner and setup](../../bench/postgres/README.md)
