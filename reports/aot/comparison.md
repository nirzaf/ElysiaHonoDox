# Elysia and Hono comparison

| Workers | Trial | Elysia req/s | Hono req/s | Throughput lead | Elysia peak RSS MiB | Hono peak RSS MiB | Elysia p95 ms | Hono p95 ms |
|---:|---:|---:|---:|---|---:|---:|---:|---:|
| 8 | 1 | 6049.3 | 6095.1 | Hono +0.8% | 30.7 | 26.2 | 2.1 | 2.0 |
| 32 | 1 | 6132.0 | 6317.9 | Hono +3.0% | 31.0 | 26.7 | 9.2 | 8.9 |
| 128 | 1 | 6123.2 | 6516.4 | Hono +6.4% | 31.6 | 27.3 | 37.6 | 36.8 |

Total measured requests: **1,043,570**. Errors: **0**.

Highest observed throughput: **hono**, 128 workers, **6516.4 req/s**.

Throughput lead is relative to the slower framework at the same worker count and trial. Peak RSS is sampled server-process memory. Each measurement includes the final in-flight cycles. See [benchmark.md](benchmark.md) for per-operation latency, CPU, methodology and limitations.
