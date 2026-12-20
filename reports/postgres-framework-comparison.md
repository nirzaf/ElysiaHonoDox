# Production backend comparison with PostgreSQL

This extends the [AI-assisted architecture assessment](ai-backend-architecture.md) to Serverpod and Dart Frog. It compares the five frameworks for AI-assisted development and PostgreSQL-backed APIs. The [existing benchmark](dox/comparison.md) measured only Elysia, Hono and Dox with SQLite. **No five-way or PostgreSQL performance benchmark has been run.**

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

| Framework | SQLite AOT req/s at 128 workers | Peak RSS | PostgreSQL req/s |
|---|---:|---:|---|
| Hono | 6,499 | 27.4 MiB | Not measured |
| Elysia | 6,133 | 31.6 MiB | Not measured |
| Dox | 12,452 | 21.0 MiB | Not measured |
| Serverpod | Not measured | Not measured | Not measured |
| Dart Frog | Not measured | Not measured | Not measured |

The SQLite results are single-trial Windows measurements using Bun AOT or Dart AOT. They do not measure Serverpod or Dart Frog. Serverpod 4.2 documents a Relic 2 native web core, but vendor HTTP benchmarks do not establish comparable PostgreSQL CRUD performance. [Serverpod 4.2 release](https://serverpod.dev/blog/serverpod-4-2)

For a fair PostgreSQL test, use one database instance, identical schemas, indexes, SQL semantics, payloads, pool limits and durability settings. Test indexed reads, joins, writes and paginated lists at multiple concurrency levels. Use production AOT builds, record database CPU and pool waits alongside application RSS, errors, throughput and p95/p99, and repeat trials. For Serverpod compare HTTP routes for REST parity and test generated RPC separately. Disable or align per-request logging and account for any framework session work.

## Recommendations

- **Choose Hono** for portable TypeScript REST services and fast isolated request tests. Preserve inferred routes for RPC and validate external input.
- **Choose Elysia** for Bun-first TypeScript and schema-driven Eden clients. Check lifecycle scope and plugin inference.
- **Choose Dox** for integrated Dart REST services and native deployment. Pin skills to package versions and verify generated code and native artifacts.
- **Choose Serverpod** for Flutter-first products where generated client types, auth and migrations accelerate the whole team. Run generation and analysis in CI and review migrations.
- **Choose Dart Frog** for a small Dart BFF or custom HTTP layer. Give agents explicit conventions for validation, SQL, errors and dependency injection.

For a heavy PostgreSQL system, benchmark the actual queries and deployment topology before choosing on throughput. For AI coding, run the same feature tasks across candidates and record tokens, elapsed time, test failures and human corrections.
