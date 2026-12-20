# Bun 1.5.0 AOT versus source

Source run: 2026-12-20T06:09:56.315Z. AOT run: 2026-12-20T06:14:13.865Z.

win32 10.0.19044, x64, AMD EPYC 7763 64-Core Processor, 4 logical CPUs. Each trial targets 28s after 2s warmup.

## Throughput and memory

| Framework | Workers | Trial | Source req/s | AOT req/s | Throughput change | Source peak RSS MiB | AOT peak RSS MiB | RSS change |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 6305.8 | 6049.3 | -4.1% | 48.5 | 30.7 | -36.6% |
| hono | 8 | 1 | 6003.0 | 6095.1 | +1.5% | 41.7 | 26.2 | -37.2% |
| elysia | 32 | 1 | 6283.3 | 6132.0 | -2.4% | 49.4 | 31.0 | -37.2% |
| hono | 32 | 1 | 6233.4 | 6317.9 | +1.4% | 40.5 | 26.7 | -34.0% |
| elysia | 128 | 1 | 6726.5 | 6123.2 | -9.0% | 48.2 | 31.6 | -34.3% |
| hono | 128 | 1 | 6056.5 | 6516.4 | +7.6% | 40.7 | 27.3 | -33.0% |

## Latency and CPU

| Framework | Workers | Trial | Source mean / p95 / p99 ms | AOT mean / p95 / p99 ms | Source CPU s | AOT CPU s | Source / AOT errors |
|---|---:|---:|---|---|---:|---:|---:|
| elysia | 8 | 1 | 1.3 / 2.0 / 14.5 | 1.3 / 2.1 / 15.0 | 24.42 | 24.42 | 0 / 0 |
| hono | 8 | 1 | 1.3 / 2.2 / 15.3 | 1.3 / 2.0 / 15.7 | 24.36 | 24.31 | 0 / 0 |
| elysia | 32 | 1 | 5.1 / 9.8 / 23.3 | 5.2 / 9.2 / 24.0 | 24.66 | 24.52 | 0 / 0 |
| hono | 32 | 1 | 5.1 / 9.8 / 23.7 | 5.1 / 8.9 / 23.5 | 24.69 | 24.59 | 0 / 0 |
| elysia | 128 | 1 | 19.0 / 36.5 / 40.8 | 20.9 / 37.6 / 43.4 | 24.70 | 24.78 | 0 / 0 |
| hono | 128 | 1 | 21.1 / 38.1 / 45.7 | 19.6 / 36.8 / 41.6 | 24.20 | 24.70 | 0 / 0 |

## Method and limitations

Changes are relative to source. A negative RSS change means lower sampled server-process memory. Both modes use the same HTTP CRUD cycle and fresh file-backed SQLite databases. AOT uses standalone executables built with --compile --aot --minify. Source runs use Bun to execute TypeScript. The load generator runs separately on the same machine.

The saved runs were sequential, with one trial per configuration. Runtime warmup, OS caching and shared CPU contention can affect the differences. RSS is sampled every 100 ms and can miss short peaks. These observations do not establish statistical significance. See [source details](benchmark.md) and [AOT details](aot/benchmark.md).
