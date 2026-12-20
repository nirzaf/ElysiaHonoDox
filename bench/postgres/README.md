# PostgreSQL benchmark setup

The runner targets Windows and a disposable PostgreSQL instance at `127.0.0.1:55439`, database `employee_bench`, user `benchuser`. The Dart apps and Serverpod configuration use those same values. Use a local test instance only. Never point the seed script at production.

## Prepare

Install Bun 1.5.0, Dart 3.13 or newer and PostgreSQL 16. Create the test database and seed it with `schema.sql`. For example, after starting a disposable local PostgreSQL instance on port 55439:

```powershell
createdb -h 127.0.0.1 -p 55439 -U benchuser employee_bench
psql -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55439 -U benchuser -d employee_bench -f bench/postgres/schema.sql
bun install --frozen-lockfile
dart pub get --directory apps/pg-dart
dart pub get --directory apps/employee_pg_serverpod
```

The Dart clients use local trust authentication in this benchmark. If using password authentication, update the Dart connection settings and Serverpod configuration accordingly.

Build Dart Frog's generated server with `dart_frog_cli` from `apps/pg-dart` using `dart_frog build`. Install the CLI with `dart pub global activate dart_frog_cli` if needed.

Apply Serverpod's checked-in migration once from its server directory.

```powershell
$env:SERVERPOD_PASSWORD_database = 'benchpass'
$env:SERVERPOD_PASSWORD_serviceSecret = 'local-benchmark-only-secret'
Push-Location apps/employee_pg_serverpod/employee_pg_serverpod_server
dart run bin/bench.dart --mode production --apply-migrations
# Stop the server after the migration completes.
Pop-Location
```

## Build and run

From the repository root, create the AOT bundles. Keep each bundle's `bin` and `lib` directories together.

```powershell
$root = (Get-Location).Path
New-Item -ItemType Directory -Force .tools | Out-Null
Push-Location apps/pg-dart
dart build cli --output "$root/.tools/pg-aot-dox" --target bin/dox.dart
Pop-Location
Push-Location apps/pg-dart/build
dart build cli --output "$root/.tools/pg-aot-frog" --target bin/server.dart
Pop-Location
Push-Location apps/employee_pg_serverpod/employee_pg_serverpod_server
dart build cli --output "$root/.tools/pg-aot-serverpod" --target bin/bench.dart
Pop-Location
bun bench/postgres/run.ts
bun bench/postgres/report.ts
```

The runner defaults to Dart AOT and Bun source. Set `PG_MODE=source` for Dart source, `DART_PATH` to an absolute Dart executable path, or `PG_AOT_DIR` to the parent directory of the bundles. The default Dart path is `.tools/dart-sdk/bin/dart.exe`. `BENCH_SECONDS`, `REPEATS`, `CONCURRENCY` and `FRAMEWORKS` control duration, trials, worker levels and selected frameworks. Each load window must be under 30 seconds.

For Bun AOT, build `apps/hono/pg-server.ts` and `apps/elysia/pg-server.ts` with `bun build --compile --aot --minify --outfile .tools/pg-aot-hono.exe` and the corresponding `pg-aot-elysia.exe` output. Set `BUN_AOT=1` and select one framework at a time with `FRAMEWORKS`. Use `PG_RESULTS_FILE=reports/postgres/bun-aot-hono.json` or `bun-aot-elysia.json` under the same directory to retain each run. The report uses those files when both exist.

The runner overwrites `reports/postgres/results.json`. Keep the full framework list and both workloads when producing the combined report. It terminates only the processes it starts.
