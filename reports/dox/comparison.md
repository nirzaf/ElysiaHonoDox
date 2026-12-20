# Dox, Elysia and Hono benchmark

Bun 1.5.0, Dox core 3.2.20, SQLite 3.9.3 Dart package. Dart SDK version: 3.14.4 (stable) (Tue Dec 15 00:00:34 2026 -0800) on "windows_x64".

win32 10.0.19044, x64, AMD EPYC 7763 64-Core Processor, 4 logical CPUs. Source results recorded 2026-12-20T06:50:24.700Z. AOT results recorded 2026-12-20T06:55:37.686Z.

Each trial targets 28s after 2s warmup. Total measured requests 3,705,210. Errors 0.

| Framework | Workers | Trial | Source req/s | AOT req/s | Source RSS MiB | AOT RSS MiB | Source p95 ms | AOT p95 ms | Errors source / AOT |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 5202.3 | 5005.1 | 48.6 | 30.7 | 2.7 | 2.9 | 0 / 0 |
| hono | 8 | 1 | 5419.3 | 5579.2 | 41.2 | 26.4 | 2.6 | 2.4 | 0 / 0 |
| dox | 8 | 1 | 8298.5 | 9941.5 | 320.5 | 20.2 | 1.3 | 1.0 | 0 / 0 |
| elysia | 32 | 1 | 5682.3 | 5551.8 | 50.3 | 30.9 | 16.6 | 16.3 | 0 / 0 |
| hono | 32 | 1 | 5248.9 | 5952.5 | 42.8 | 26.5 | 18.0 | 10.9 | 0 / 0 |
| dox | 32 | 1 | 10546.6 | 11585.7 | 321.6 | 20.3 | 10.0 | 5.9 | 0 / 0 |
| elysia | 128 | 1 | 6114.7 | 6132.8 | 46.5 | 31.6 | 41.0 | 36.7 | 0 / 0 |
| hono | 128 | 1 | 6178.9 | 6499.0 | 41.3 | 27.4 | 37.7 | 36.6 | 0 / 0 |
| dox | 128 | 1 | 10818.7 | 12452.3 | 329.1 | 21.0 | 28.4 | 25.2 | 0 / 0 |

## Method

Each worker creates an employee, reads it, patches it, lists 20 employees and deletes it. Each trial uses a fresh file-backed SQLite database with 100 seed rows, WAL and synchronous=NORMAL. Both Bun applications use bun:sqlite. Dox uses sqlite3 directly with prepared SQL and the default Dox native HTTP server, with one Dart serving isolate. Native server threads may still run. Dox source uses Dart JIT and its AOT bundle uses dart build cli. Bun AOT uses --compile --aot --minify.

RSS is sampled every 100 ms in the server process and can miss short peaks. Dox heap and external memory are unavailable through this instrumentation. The load generator shares the machine with the server. These are sequential runs with one trial per configuration in the saved results. Runtime and SQLite implementations differ, and results can vary with OS caching and CPU contention.

[Source details](source/benchmark.md) · [AOT details](aot/benchmark.md)
