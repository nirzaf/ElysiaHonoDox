# Framework comparison

| Framework | Workers | Trial | req/s | Peak RSS MiB | p95 ms | Errors |
|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 5005.1 | 30.7 | 2.9 | 0 |
| hono | 8 | 1 | 5579.2 | 26.4 | 2.4 | 0 |
| dox | 8 | 1 | 9941.5 | 20.2 | 1.0 | 0 |
| elysia | 32 | 1 | 5551.8 | 30.9 | 16.3 | 0 |
| hono | 32 | 1 | 5952.5 | 26.5 | 10.9 | 0 |
| dox | 32 | 1 | 11585.7 | 20.3 | 5.9 | 0 |
| elysia | 128 | 1 | 6132.8 | 31.6 | 36.7 | 0 |
| hono | 128 | 1 | 6499.0 | 27.4 | 36.6 | 0 |
| dox | 128 | 1 | 12452.3 | 21.0 | 25.2 | 0 |

See [benchmark.md](benchmark.md) for methodology and per-operation results.
