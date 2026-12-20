# Elysia and Hono comparison

| Workers | Trial | Elysia req/s | Hono req/s | Throughput lead | Elysia peak RSS MiB | Hono peak RSS MiB | Elysia p95 ms | Hono p95 ms |
|---:|---:|---:|---:|---|---:|---:|---:|---:|
| 8 | 1 | 6305.8 | 6003.0 | Elysia +5.0% | 48.5 | 41.7 | 2.0 | 2.2 |
| 32 | 1 | 6283.3 | 6233.4 | Elysia +0.8% | 49.4 | 40.5 | 9.8 | 9.8 |
| 128 | 1 | 6726.5 | 6056.5 | Elysia +11.1% | 48.2 | 40.7 | 36.5 | 38.1 |

Total measured requests: **1,054,150**. Errors: **0**.

Highest observed throughput: **elysia**, 128 workers, **6726.5 req/s**.

Throughput lead is relative to the slower framework at the same worker count and trial. Peak RSS is sampled server-process memory. Each measurement includes the final in-flight cycles. See [benchmark.md](benchmark.md) for per-operation latency, CPU, methodology and limitations.
