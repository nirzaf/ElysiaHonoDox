# Framework comparison

| Framework | Workers | Trial | req/s | Peak RSS MiB | p95 ms | Errors |
|---|---:|---:|---:|---:|---:|---:|
| elysia | 8 | 1 | 5202.3 | 48.6 | 2.7 | 0 |
| hono | 8 | 1 | 5419.3 | 41.2 | 2.6 | 0 |
| dox | 8 | 1 | 8298.5 | 320.5 | 1.3 | 0 |
| elysia | 32 | 1 | 5682.3 | 50.3 | 16.6 | 0 |
| hono | 32 | 1 | 5248.9 | 42.8 | 18.0 | 0 |
| dox | 32 | 1 | 10546.6 | 321.6 | 10.0 | 0 |
| elysia | 128 | 1 | 6114.7 | 46.5 | 41.0 | 0 |
| hono | 128 | 1 | 6178.9 | 41.3 | 37.7 | 0 |
| dox | 128 | 1 | 10818.7 | 329.1 | 28.4 | 0 |

See [benchmark.md](benchmark.md) for methodology and per-operation results.
