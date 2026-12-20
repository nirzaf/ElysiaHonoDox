# ElysiaHonoDox

Three SQLite-backed Employee CRUD APIs, with source and AOT benchmarks for Elysia, Hono and Dox.

The [five-framework PostgreSQL benchmark](reports/postgres/benchmark.md) also includes Serverpod and Dart Frog. See the [architecture comparison](reports/postgres-framework-comparison.md) and [benchmark setup](bench/postgres/README.md).

## Applications

| Framework | Runtime | Default port |
|---|---|---:|
| Elysia | Bun 1.5.0 | 3001 |
| Hono | Bun 1.5.0 | 3002 |
| Dox 3.2.20 | Dart 3.14.4 | 3003 |

All three expose the same endpoints.

| Method | Path | Result |
|---|---|---|
| POST | `/employees` | Create, 201 |
| GET | `/employees?limit=100&offset=0` | List, 200 |
| GET | `/employees/:id` | Read, 200 |
| PUT | `/employees/:id` | Replace, 200 |
| PATCH | `/employees/:id` | Update fields, 200 |
| DELETE | `/employees/:id` | Delete, 204 |

POST and PUT accept `{"name":"Ada","email":"ada@example.com","department":"Engineering","salary":70000}`. Invalid fields return 400, missing employees 404 and duplicate emails 409. Each app creates its own database under `data/`. Set `PORT` and `DB_PATH` to override defaults.

## Run locally

Install Bun 1.5.0 and Dart 3.13 or newer. The saved results use Dart 3.14.4. Run from the repository root.

```sh
bun install --frozen-lockfile
bun run elysia
# In separate terminals
bun run hono
cd apps/dox
dart pub get --enforce-lockfile
dart run bin/server.dart
```

For benchmark scripts, set `DART_PATH` to the absolute path of the Dart executable if it is not installed under `.tools/dart-sdk/bin/`. Use `dart.exe` on Windows.

## Verify and build

```sh
bun run typecheck
bun test
bun run build:aot
cd apps/dox
dart analyze
dart build cli --output build/cli --target bin/server.dart
```

Bun AOT uses the experimental `--compile --aot --minify` compiler. Dox uses Dart AOT. Keep the Dox bundle's `bin/` and `lib/` directories together. Set `TEST_DOX=1` to include Dox in the HTTP tests and `TEST_AOT=1` to test built executables.

## Benchmarks

<!-- benchmarks:start -->
### Employee CRUD performance

Windows x64, AMD EPYC 7763, 4 logical CPUs, 16 GiB RAM. Bun 1.5.0, Dart 3.14.4 and Dox 3.2.20. Each trial targets 28 seconds after 2 seconds of warmup. One trial per configuration.

Workers repeat create, read, patch, list 20 and delete over HTTP. Each trial uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Dox uses its native HTTP server with one Dart serving isolate and direct prepared SQLite statements. Bun apps use bun:sqlite. The load generator runs on the same machine.

| Mode | Framework | Workers | Requests | req/s | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Heap MiB | External MiB | CPU s | Errors |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| source | elysia | 8 | 145,800 | 5,202.3 | 1.54 | 1.1 | 2.7 | 16.4 | 85.93 | 48.6 | 12.0 | 11.3 | 21.67 | 0 |
| source | hono | 8 | 151,760 | 5,419.3 | 1.47 | 1.1 | 2.6 | 15.7 | 113.90 | 41.2 | 13.9 | 13.6 | 22.67 | 0 |
| source | dox | 8 | 232,385 | 8,298.5 | 0.96 | 0.7 | 1.3 | 15.5 | 129.86 | 320.5 | N/A | N/A | 22.38 | 0 |
| source | elysia | 32 | 159,185 | 5,682.3 | 5.63 | 4.3 | 16.6 | 24.9 | 74.65 | 50.3 | 12.6 | 11.1 | 23.02 | 0 |
| source | hono | 32 | 147,170 | 5,248.9 | 6.09 | 4.6 | 18.0 | 26.7 | 113.50 | 42.8 | 14.9 | 14.5 | 21.41 | 0 |
| source | dox | 32 | 295,515 | 10,546.6 | 3.03 | 2.2 | 10.0 | 20.9 | 37.52 | 321.6 | N/A | N/A | 21.38 | 0 |
| source | elysia | 128 | 171,500 | 6,114.7 | 20.91 | 18.3 | 41.0 | 51.2 | 80.73 | 46.5 | 12.6 | 12.0 | 21.50 | 0 |
| source | hono | 128 | 173,330 | 6,178.9 | 20.70 | 17.8 | 37.7 | 45.1 | 159.44 | 41.3 | 13.4 | 13.4 | 23.42 | 0 |
| source | dox | 128 | 303,240 | 10,818.7 | 11.82 | 8.5 | 28.4 | 34.5 | 89.87 | 329.1 | N/A | N/A | 19.34 | 0 |
| aot | elysia | 8 | 140,225 | 5,005.1 | 1.60 | 1.1 | 2.9 | 15.5 | 60.76 | 30.7 | 10.1 | 10.2 | 18.56 | 0 |
| aot | hono | 8 | 156,240 | 5,579.2 | 1.43 | 1.1 | 2.4 | 14.9 | 45.55 | 26.4 | 13.0 | 13.0 | 22.78 | 0 |
| aot | dox | 8 | 278,380 | 9,941.5 | 0.80 | 0.6 | 1.0 | 14.1 | 73.79 | 20.2 | N/A | N/A | 22.28 | 0 |
| aot | elysia | 32 | 155,520 | 5,551.8 | 5.76 | 4.5 | 16.3 | 24.6 | 160.96 | 30.9 | 10.8 | 10.5 | 22.95 | 0 |
| aot | hono | 32 | 166,850 | 5,952.5 | 5.37 | 4.3 | 10.9 | 22.6 | 82.27 | 26.5 | 12.3 | 12.6 | 24.33 | 0 |
| aot | dox | 32 | 324,530 | 11,585.7 | 2.76 | 2.1 | 5.9 | 19.3 | 70.39 | 20.3 | N/A | N/A | 21.72 | 0 |
| aot | elysia | 128 | 172,105 | 6,132.8 | 20.85 | 18.2 | 36.7 | 43.6 | 181.67 | 31.6 | 11.9 | 11.6 | 24.62 | 0 |
| aot | hono | 128 | 182,365 | 6,499.0 | 19.67 | 17.4 | 36.6 | 42.4 | 62.04 | 27.4 | 12.6 | 13.6 | 24.77 | 0 |
| aot | dox | 128 | 349,110 | 12,452.3 | 10.27 | 7.6 | 25.2 | 29.3 | 38.71 | 21.0 | N/A | N/A | 21.02 | 0 |

**3,705,210 measured requests, 0 errors.** RSS is sampled every 100 ms. Dox heap and external memory are unavailable. AOT uses Bun experimental machine-code compilation or Dart AOT. Results can vary with shared CPU, OS caching and runtime warmup.

[Combined report](reports/dox/comparison.md) · [Source detail](reports/dox/source/benchmark.md) · [AOT detail](reports/dox/aot/benchmark.md) · [Source JSON](reports/dox/source/benchmark.json) · [AOT JSON](reports/dox/aot/benchmark.json)

<details><summary>Per-operation latency</summary>

| Mode | Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |
|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| source | elysia | 8 | 1 | create | 29,160 | 0 | 1.56 | 1.1 | 2.7 | 16.5 |
| source | elysia | 8 | 1 | get | 29,160 | 0 | 1.47 | 1.0 | 2.6 | 16.5 |
| source | elysia | 8 | 1 | patch | 29,160 | 0 | 1.56 | 1.1 | 2.7 | 17.0 |
| source | elysia | 8 | 1 | list | 29,160 | 0 | 1.64 | 1.1 | 2.8 | 17.7 |
| source | elysia | 8 | 1 | delete | 29,160 | 0 | 1.44 | 1.1 | 2.7 | 8.4 |
| source | hono | 8 | 1 | create | 30,352 | 0 | 1.52 | 1.1 | 2.6 | 16.4 |
| source | hono | 8 | 1 | get | 30,352 | 0 | 1.42 | 1.0 | 2.5 | 16.1 |
| source | hono | 8 | 1 | patch | 30,352 | 0 | 1.48 | 1.1 | 2.5 | 15.1 |
| source | hono | 8 | 1 | list | 30,352 | 0 | 1.56 | 1.0 | 2.6 | 16.8 |
| source | hono | 8 | 1 | delete | 30,352 | 0 | 1.39 | 1.1 | 2.6 | 7.3 |
| source | dox | 8 | 1 | create | 46,477 | 0 | 1.00 | 0.8 | 1.3 | 15.9 |
| source | dox | 8 | 1 | get | 46,477 | 0 | 0.90 | 0.7 | 1.2 | 13.8 |
| source | dox | 8 | 1 | patch | 46,477 | 0 | 1.00 | 0.8 | 1.3 | 16.2 |
| source | dox | 8 | 1 | list | 46,477 | 0 | 0.95 | 0.8 | 1.3 | 14.2 |
| source | dox | 8 | 1 | delete | 46,477 | 0 | 0.96 | 0.7 | 1.3 | 15.8 |
| source | elysia | 32 | 1 | create | 31,837 | 0 | 5.68 | 4.3 | 16.5 | 25.5 |
| source | elysia | 32 | 1 | get | 31,837 | 0 | 5.63 | 4.2 | 18.4 | 24.9 |
| source | elysia | 32 | 1 | patch | 31,837 | 0 | 5.56 | 4.3 | 13.3 | 24.6 |
| source | elysia | 32 | 1 | list | 31,837 | 0 | 5.75 | 4.3 | 18.8 | 25.3 |
| source | elysia | 32 | 1 | delete | 31,837 | 0 | 5.52 | 4.3 | 12.4 | 24.5 |
| source | hono | 32 | 1 | create | 29,434 | 0 | 6.16 | 4.6 | 18.8 | 27.2 |
| source | hono | 32 | 1 | get | 29,434 | 0 | 6.11 | 4.5 | 19.1 | 27.0 |
| source | hono | 32 | 1 | patch | 29,434 | 0 | 6.06 | 4.6 | 17.5 | 26.7 |
| source | hono | 32 | 1 | list | 29,434 | 0 | 6.18 | 4.5 | 18.8 | 26.8 |
| source | hono | 32 | 1 | delete | 29,434 | 0 | 5.95 | 4.6 | 13.5 | 25.8 |
| source | dox | 32 | 1 | create | 59,103 | 0 | 3.09 | 2.2 | 10.8 | 21.1 |
| source | dox | 32 | 1 | get | 59,103 | 0 | 2.96 | 2.2 | 9.0 | 20.7 |
| source | dox | 32 | 1 | patch | 59,103 | 0 | 3.06 | 2.2 | 10.5 | 21.0 |
| source | dox | 32 | 1 | list | 59,103 | 0 | 3.01 | 2.2 | 9.3 | 20.8 |
| source | dox | 32 | 1 | delete | 59,103 | 0 | 3.05 | 2.2 | 10.6 | 21.0 |
| source | elysia | 128 | 1 | create | 34,300 | 0 | 26.41 | 21.9 | 44.7 | 53.5 |
| source | elysia | 128 | 1 | get | 34,300 | 0 | 16.22 | 15.3 | 28.0 | 39.6 |
| source | elysia | 128 | 1 | patch | 34,300 | 0 | 16.38 | 15.3 | 30.1 | 41.9 |
| source | elysia | 128 | 1 | list | 34,300 | 0 | 23.89 | 18.9 | 45.5 | 56.6 |
| source | elysia | 128 | 1 | delete | 34,300 | 0 | 21.65 | 18.0 | 38.9 | 48.9 |
| source | hono | 128 | 1 | create | 34,666 | 0 | 21.76 | 18.7 | 38.5 | 46.2 |
| source | hono | 128 | 1 | get | 34,666 | 0 | 18.98 | 17.0 | 36.4 | 41.2 |
| source | hono | 128 | 1 | patch | 34,666 | 0 | 19.87 | 16.8 | 37.9 | 46.9 |
| source | hono | 128 | 1 | list | 34,666 | 0 | 22.84 | 18.3 | 38.7 | 49.3 |
| source | hono | 128 | 1 | delete | 34,666 | 0 | 20.04 | 17.5 | 36.1 | 41.1 |
| source | dox | 128 | 1 | create | 60,648 | 0 | 11.99 | 8.6 | 28.6 | 34.5 |
| source | dox | 128 | 1 | get | 60,648 | 0 | 11.68 | 8.5 | 28.1 | 33.8 |
| source | dox | 128 | 1 | patch | 60,648 | 0 | 11.83 | 8.5 | 28.4 | 34.7 |
| source | dox | 128 | 1 | list | 60,648 | 0 | 11.75 | 8.5 | 28.5 | 35.1 |
| source | dox | 128 | 1 | delete | 60,648 | 0 | 11.86 | 8.5 | 28.5 | 34.5 |
| aot | elysia | 8 | 1 | create | 28,045 | 0 | 1.64 | 1.2 | 2.9 | 15.8 |
| aot | elysia | 8 | 1 | get | 28,045 | 0 | 1.53 | 1.0 | 2.7 | 16.0 |
| aot | elysia | 8 | 1 | patch | 28,045 | 0 | 1.60 | 1.1 | 2.8 | 15.2 |
| aot | elysia | 8 | 1 | list | 28,045 | 0 | 1.71 | 1.1 | 3.2 | 17.6 |
| aot | elysia | 8 | 1 | delete | 28,045 | 0 | 1.50 | 1.1 | 2.9 | 8.7 |
| aot | hono | 8 | 1 | create | 31,248 | 0 | 1.47 | 1.1 | 2.4 | 15.9 |
| aot | hono | 8 | 1 | get | 31,248 | 0 | 1.38 | 1.0 | 2.3 | 15.5 |
| aot | hono | 8 | 1 | patch | 31,248 | 0 | 1.43 | 1.1 | 2.3 | 10.2 |
| aot | hono | 8 | 1 | list | 31,248 | 0 | 1.53 | 1.1 | 2.5 | 16.6 |
| aot | hono | 8 | 1 | delete | 31,248 | 0 | 1.35 | 1.1 | 2.4 | 7.1 |
| aot | dox | 8 | 1 | create | 55,676 | 0 | 0.86 | 0.6 | 1.0 | 15.0 |
| aot | dox | 8 | 1 | get | 55,676 | 0 | 0.75 | 0.6 | 0.9 | 12.5 |
| aot | dox | 8 | 1 | patch | 55,676 | 0 | 0.82 | 0.6 | 1.0 | 14.3 |
| aot | dox | 8 | 1 | list | 55,676 | 0 | 0.79 | 0.6 | 1.0 | 11.8 |
| aot | dox | 8 | 1 | delete | 55,676 | 0 | 0.80 | 0.6 | 1.0 | 14.5 |
| aot | elysia | 32 | 1 | create | 31,104 | 0 | 5.81 | 4.5 | 16.7 | 24.9 |
| aot | elysia | 32 | 1 | get | 31,104 | 0 | 5.75 | 4.4 | 17.5 | 24.5 |
| aot | elysia | 32 | 1 | patch | 31,104 | 0 | 5.78 | 4.5 | 15.6 | 24.7 |
| aot | elysia | 32 | 1 | list | 31,104 | 0 | 5.83 | 4.5 | 17.7 | 24.7 |
| aot | elysia | 32 | 1 | delete | 31,104 | 0 | 5.64 | 4.5 | 12.3 | 23.8 |
| aot | hono | 32 | 1 | create | 33,370 | 0 | 5.43 | 4.4 | 10.7 | 22.8 |
| aot | hono | 32 | 1 | get | 33,370 | 0 | 5.34 | 4.3 | 11.4 | 22.7 |
| aot | hono | 32 | 1 | patch | 33,370 | 0 | 5.34 | 4.4 | 10.1 | 22.5 |
| aot | hono | 32 | 1 | list | 33,370 | 0 | 5.45 | 4.3 | 16.5 | 22.6 |
| aot | hono | 32 | 1 | delete | 33,370 | 0 | 5.30 | 4.3 | 9.6 | 22.4 |
| aot | dox | 32 | 1 | create | 64,906 | 0 | 2.80 | 2.1 | 6.0 | 19.5 |
| aot | dox | 32 | 1 | get | 64,906 | 0 | 2.69 | 2.0 | 5.1 | 19.2 |
| aot | dox | 32 | 1 | patch | 64,906 | 0 | 2.77 | 2.1 | 5.8 | 19.3 |
| aot | dox | 32 | 1 | list | 64,906 | 0 | 2.76 | 2.1 | 5.7 | 19.3 |
| aot | dox | 32 | 1 | delete | 64,906 | 0 | 2.78 | 2.0 | 7.5 | 19.3 |
| aot | elysia | 128 | 1 | create | 34,421 | 0 | 19.98 | 17.6 | 35.8 | 41.8 |
| aot | elysia | 128 | 1 | get | 34,421 | 0 | 19.96 | 17.7 | 35.7 | 41.2 |
| aot | elysia | 128 | 1 | patch | 34,421 | 0 | 20.59 | 17.8 | 36.8 | 43.5 |
| aot | elysia | 128 | 1 | list | 34,421 | 0 | 22.19 | 18.5 | 38.3 | 48.5 |
| aot | elysia | 128 | 1 | delete | 34,421 | 0 | 21.56 | 19.0 | 36.5 | 43.7 |
| aot | hono | 128 | 1 | create | 36,473 | 0 | 18.38 | 15.9 | 34.4 | 39.0 |
| aot | hono | 128 | 1 | get | 36,473 | 0 | 19.01 | 17.1 | 36.0 | 43.4 |
| aot | hono | 128 | 1 | patch | 36,473 | 0 | 19.17 | 16.7 | 37.1 | 43.1 |
| aot | hono | 128 | 1 | list | 36,473 | 0 | 21.04 | 17.6 | 38.4 | 42.9 |
| aot | hono | 128 | 1 | delete | 36,473 | 0 | 20.76 | 18.6 | 36.3 | 43.0 |
| aot | dox | 128 | 1 | create | 69,822 | 0 | 10.39 | 7.7 | 25.3 | 29.4 |
| aot | dox | 128 | 1 | get | 69,822 | 0 | 10.23 | 7.6 | 25.1 | 29.1 |
| aot | dox | 128 | 1 | patch | 69,822 | 0 | 10.20 | 7.6 | 25.1 | 29.2 |
| aot | dox | 128 | 1 | list | 69,822 | 0 | 10.12 | 7.6 | 25.0 | 29.2 |
| aot | dox | 128 | 1 | delete | 69,822 | 0 | 10.42 | 7.6 | 25.3 | 29.4 |

</details>

### Earlier Bun-only trials

These earlier runs used the same CRUD workload on Bun 1.5.0 and are separate from the three-framework run above.

| Mode | Framework | Workers | req/s | Peak RSS MiB | p95 ms | Errors |
|---|---|---:|---:|---:|---:|---:|
| source | elysia | 8 | 6,305.8 | 48.5 | 2.0 | 0 |
| source | hono | 8 | 6,003.0 | 41.7 | 2.2 | 0 |
| source | elysia | 32 | 6,283.3 | 49.4 | 9.8 | 0 |
| source | hono | 32 | 6,233.4 | 40.5 | 9.8 | 0 |
| source | elysia | 128 | 6,726.5 | 48.2 | 36.5 | 0 |
| source | hono | 128 | 6,056.5 | 40.7 | 38.1 | 0 |
| aot | elysia | 8 | 6,049.3 | 30.7 | 2.1 | 0 |
| aot | hono | 8 | 6,095.1 | 26.2 | 2.0 | 0 |
| aot | elysia | 32 | 6,132.0 | 31.0 | 9.2 | 0 |
| aot | hono | 32 | 6,317.9 | 26.7 | 8.9 | 0 |
| aot | elysia | 128 | 6,123.2 | 31.6 | 37.6 | 0 |
| aot | hono | 128 | 6,516.4 | 27.3 | 36.8 | 0 |

[Earlier source report](reports/benchmark.md) · [Earlier AOT report](reports/aot/benchmark.md) · [Earlier mode comparison](reports/aot-vs-source.md)

### Disk usage

Windows allocated file bytes, measured independently per framework. Source installation includes the Bun executable or the full Dart SDK. AOT bundles include their runtime and native libraries.

| Framework | Packages | Dependencies MiB | Source + runtime + dependencies MiB | AOT bundle MiB |
|---|---:|---:|---:|---:|
| hono | 1 | 1.22 | 156.29 | 73.36 |
| elysia | 17 | 5.78 | 160.85 | 82.72 |
| dox | 39 | 21.10 | 642.16 | 10.46 |

[Disk measurement method](reports/disk-usage.md) · [Raw disk data](reports/disk-usage.json)
<!-- benchmarks:end -->

## Architecture assessment

[AI-assisted backend architecture report](reports/ai-backend-architecture.md) compares agent readiness, guardrails, portability and performance.

## GitHub Actions CI and delivery

The [workflow](.github/workflows/ci-cd.yml) runs a parallel Linux job per framework. It selects the latest Node.js LTS with `lts/*` and `check-latest: true`, then sets up Bun and Dart as needed. Each job installs dependencies, checks the source, tests the API, builds AOT, tests the executable and uploads a downloadable artifact. There is no production deployment.

<!-- ci:start -->
### Latest recorded Actions run

[Workflow run](https://github.com/nirzaf/ElysiaHonoDox/actions/runs/50594789245)

| Framework | Result | Job s | Tool setup s | Dependency install s | Static checks s | Source tests s | AOT build s | AOT tests s | Artifact upload s |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| elysia | success | 17 | 6 | 0 | 0 | 0 | 2 | 0 | 4 |
| dox | success | 31 | 11 | 1 | 2 | 4 | 5 | 0 | 2 |
| hono | success | 20 | 7 | 1 | 0 | 0 | 1 | 0 | 4 |

Job time includes runner setup, checkout and all steps. Step times use GitHub timestamps rounded to seconds. Jobs run in parallel. Artifact upload delivers downloadable builds; no production deployment is configured.
<!-- ci:end -->

## Reproduce

```sh
bun run bench:dox
bun run bench:dox:aot
bun run bench:dox:report
python bench/disk-usage.py
python bench/update-readme-benchmarks.py
```

The AOT benchmark rebuilds all three apps. Set `BENCH_SECONDS` below 30, `WARMUP_SECONDS`, `CONCURRENCY` and `REPEATS` to customize trials. Reports are overwritten by new runs. Disk measurement requires installed packages and AOT builds.

## Layout

- `apps/` contains the three servers.
- `shared/` contains the Bun apps' SQL and API behavior.
- `bench/` contains the load generator and report scripts.
- `tests/` contains HTTP lifecycle tests.
- `reports/` contains benchmark data and detailed reports.
