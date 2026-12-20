# Production backend comparison with PostgreSQL

This extends the [AI-assisted architecture assessment](ai-backend-architecture.md) to Serverpod and Dart Frog. It compares the five frameworks for AI-assisted development and PostgreSQL-backed APIs. See the [PostgreSQL benchmark](postgres/benchmark.md) for measured five-way results and the [SQLite benchmark](dox/comparison.md) for the earlier three-way results.

## Architecture and AI workflows

| Framework | Strengths | Main trade-off | Best fit |
|---|---|---|---|
| Hono | Small Web Standards API, RPC types, broad runtime support, in-process request tests | Assemble validation, ORM, auth and queues; preserve route inference | Portable TypeScript REST APIs and edge services |
| Elysia | Bun integration, schema validation, Eden typed client, plugins | Bun-first design and lifecycle/plugin inference require care | Bun-first TypeScript APIs with a typed frontend |
| Dox | Dart, native HTTP option, ORM, validation, migrations, auth and queue packages; package-specific agent skills | Newer specialized APIs need version-matched context and checks | Integrated Dart REST services and compact native deployments |
| Serverpod | Generated Dart/Flutter client and server models, ORM, migrations, auth, agent skills and development MCP tooling | Generated workspace and RPC conventions add complexity for external REST consumers | Flutter-first full-stack applications with shared Dart types |
| Dart Frog | Small shelf-based HTTP layer, file routing, hot reload, plain handler tests | Choose and integrate database, migrations and other services yourself; more route files can add context overhead | Thin Dart APIs and backend-for-frontend services |

Serverpod exposes a separate web routing layer for REST and webhooks. Its generated client is especially useful for first-party Flutter apps. Dart Frog supports shelf interoperability and has optional packages such as authentication. Dox provides package-level skills and `llms.txt` / `llms-full.txt`. Serverpod documents agent setup and an MCP server. No equivalent official Dart Frog agent bundle was verified in this review. [Serverpod development workflow](https://docs.serverpod.dev/how-it-works) · [Serverpod web server](https://docs.serverpod.dev/concepts/web-server/overview) · [Dox agent guidance](https://dartondox.dev/3.x/getting-started/ai-agents/) · [Dart Frog routes](https://dart-frog.dev/basics/routes/) · [Dart Frog package](https://pub.dev/packages/dart_frog)

## PostgreSQL under load

| Framework | PostgreSQL access | Pool and deployment considerations |
|---|---|---|
| Hono | Bun SQL on Bun, or a compatible driver/ORM on the selected runtime | Pool settings depend on driver and runtime; edge needs a compatible connection strategy |
| Elysia | Bun SQL or another compatible driver/ORM | Same Bun SQL pool option as Hono when using Bun |
| Dox | `dox_orm` with `dox_postgres_native` | Native Rust driver with configurable pool; verify native libraries in the deployed bundle |
| Serverpod | Generated ORM backed by PostgreSQL | Configurable pool, documented default maximum 10; watch session logging under load |
| Dart Frog | Choose a Dart PostgreSQL driver and optional ORM | Pooling and query behavior depend on the chosen libraries |

Sources — [Bun SQL](https://bun.com/docs/runtime/sql), [Dox database](https://dartondox.dev/3.x/database/), [Serverpod connections](https://docs.serverpod.dev/concepts/database/connection/), [Serverpod load testing](https://docs.serverpod.dev/concepts/operations/load-testing), [Dart Frog design](https://verygood.ventures/blog/dart-frog-1-0-release/).

With expensive SQL, PostgreSQL query plans, CPU, I/O, locks and pool waits can dominate. Additional replicas multiply connection demand. Size pools against the database connection budget and measure p95/p99 as concurrency rises. Large responses can shift the bottleneck to serialization. No throughput ranking for PostgreSQL follows from the SQLite results.

## Architectural scorecard

Scores are **subjective architectural judgments** from 1 (limited) to 5 (excellent), for a general production API with AI agents. They are not measured token usage, hallucination rates or performance. A Flutter-first team should weight client typing more heavily.

| Metric | Hono | Elysia | Dox | Serverpod | Dart Frog |
|---|---:|---:|---:|---:|---:|
| Official AI context/tooling | 5 | 4 | 5 | 5 | 3 |
| Expected model familiarity | 4 | 4 | 2 | 3 | 3 |
| Small-feature token efficiency | 5 | 4 | 3 | 3 | 4 |
| Static typing | 4 | 5 | 5 | 5 | 5 |
| Validation ergonomics | 4 | 5 | 4 | 4 | 3 |
| Typed client workflow | 5 | 5 | 3 | 5 | 2 |
| Fast feedback potential | 5 | 4 | 3 | 4 | 4 |
| Runtime portability | 5 | 4 | 3 | 3 | 3 |
| PostgreSQL integration | 4 | 4 | 5 | 5 | 3 |
| Integrated backend features | 3 | 4 | 5 | 5 | 2 |

Scores are directional. Actual token use depends on the task, model, context selection, generated files and repair attempts. For a small handler Dart Frog can be concise. Serverpod can save substantial hand-written client and serialization work on Flutter features. Dox skills can reduce context search, while conventional models and migrations can increase the number of files an agent touches. Measure complete tasks before claiming token savings.

## Performance evidence

| Framework | SQLite AOT req/s at 128 workers | SQLite peak RSS | PostgreSQL CRUD req/s at 32 workers | PostgreSQL join/aggregate req/s at 32 workers |
|---|---:|---:|---|
| Hono | 6,499 | 27.4 MiB | 5,203 | 27.6 |
| Elysia | 6,133 | 31.6 MiB | 5,534 | 29.0 |
| Dox | 12,452 | 21.0 MiB | 14.4 | 12.1 |
| Serverpod | Not measured | Not measured | 177.7 | 31.0 |
| Dart Frog | Not measured | Not measured | 1,743 | 31.5 |

The SQLite results are single-trial Windows measurements. PostgreSQL values are medians of two five-second AOT trials on Windows with 100,000 seeded employees. Bun AOT trials ran separately. Dox used the Dart postgres driver after its native driver failed to complete a standalone query on this host. Its unusually low CRUD rate warrants further investigation. Heavy aggregation narrowed the gap considerably. See [latency, memory, CPU and limitations](postgres/benchmark.md).

The test used one database, equivalent SQL, 10-connection pools, HTTP REST routes and disabled Serverpod session logging. Database CPU and pool waits remain unmeasured. Repeat on Linux with longer runs, native Dox driver coverage and database telemetry. Test Serverpod generated RPC separately from REST.

## Recommendations

- **Choose Hono** for portable TypeScript REST services and fast isolated request tests. Preserve inferred routes for RPC and validate external input.
- **Choose Elysia** for Bun-first TypeScript and schema-driven Eden clients. Check lifecycle scope and plugin inference.
- **Choose Dox** for integrated Dart REST services and native deployment. Pin skills to package versions and verify generated code and native artifacts.
- **Choose Serverpod** for Flutter-first products where generated client types, auth and migrations accelerate the whole team. Run generation and analysis in CI and review migrations.
- **Choose Dart Frog** for a small Dart BFF or custom HTTP layer. Give agents explicit conventions for validation, SQL, errors and dependency injection.

For a heavy PostgreSQL system, benchmark the actual queries and deployment topology before choosing on throughput. For AI coding, run the same feature tasks across candidates and record tokens, elapsed time, test failures and human corrections.
