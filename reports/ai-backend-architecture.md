# AI-assisted backend architecture assessment

See the [five-framework PostgreSQL comparison](postgres-framework-comparison.md) for Serverpod and Dart Frog alongside the original three frameworks.
Measured PostgreSQL results are in the [five-framework benchmark](postgres/benchmark.md).

## Executive recommendation

| Rank | Framework | Best fit |
|---|---|---|
| 1 | Hono | Fast AI-assisted iteration and portable APIs |
| 2 | ElysiaJS | Bun-first TypeScript applications with typed frontend clients |
| 3 | Dox | Compact native deployments and high-throughput services |

Hono is the default recommendation for autonomous coding agents. ElysiaJS is particularly attractive for TypeScript full-stack teams. Dox is compelling when native deployment efficiency matters most.

## 1. AI agent readiness and context

| Capability | Hono | ElysiaJS | Dox |
|---|---|---|---|
| `llms.txt` | Yes | Yes | Yes |
| `llms-full.txt` | Yes | Yes | Yes |
| Official `AGENTS.md` support | Templates and CLI | Custom project guidance recommended | Starter project |
| Official agent skills | Yes | No equivalent verified | Package-specific skills |
| Agent-oriented CLI | Hono CLI | Bun tooling | Dox CLI |

Hono's CLI supports route inspection, requests, batch tests, snapshots and diffs without starting a server. Dox ships package-aligned skills for routing, ORM, validation and other features. Elysia publishes extensive Markdown documentation for LLM context.

Sources — [Hono for coding agents](https://hono.dev/docs/agents), [Dox AI agents](https://dartondox.dev/3.x/getting-started/ai-agents/), [Elysia LLM index](https://elysiajs.com/llms.txt), [Elysia full docs](https://elysiajs.com/llms-full.txt).

### Familiarity and token efficiency

Hono's small Web Standards API makes it a strong starting point for agents. Elysia adds framework-specific lifecycle and schema conventions. Dox benefits from version-matched skills because its Dart APIs are more specialized.

Actual model training corpora and framework-specific hallucination rates are unavailable. Familiarity scores are judgment-based estimates. No token consumption benchmark was performed.

For a small route, Hono generally requires little scaffolding. Elysia's chained schemas can reduce duplication. Dox's conventional models, DTOs and migrations can add files, although the benchmark's minimal Dox server fits in one file. Project conventions strongly affect token use.

## 2. Feedback loops and guardrails

| Capability | Hono | ElysiaJS | Dox |
|---|---|---|---|
| Static checking | TypeScript | TypeScript | Dart analyzer |
| Validation | Validators and integrations | Built-in schemas and Standard Schema support | Typed DTO validation |
| Client typing | Hono RPC | Eden Treaty | OpenAPI and client generation approach |
| Isolated HTTP tests | `app.request()` | `app.handle()` | Dox testing tools |
| Main guardrail | Preserve route inference | Preserve schema and plugin inference | Keep generated code in sync |

Elysia's schema-driven validation and Eden offer a cohesive end-to-end TypeScript experience. Hono RPC infers types from appropriately typed routes and validators. Dox offers DTOs, serializers and OpenAPI, with code generation available for conventional projects.

Sources — [Hono testing](https://hono.dev/docs/guides/testing), [Hono RPC](https://hono.dev/docs/guides/rpc), [Elysia validation](https://elysiajs.com/essential/validation), [Eden](https://elysiajs.com/eden/overview), [Dox serializers](https://dartondox.dev/3.x/the-basic/serializer/), [Dox OpenAPI](https://dartondox.dev/3.x/packages/openapi/).

### Measured local development timings

| Operation | Hono | ElysiaJS | Dox |
|---|---:|---:|---:|
| Source startup | 51 ms | 113 ms | 3,872 ms |
| Source HTTP tests | 94 ms | 156 ms | 4,039 ms |
| AOT startup | 29 ms | 34 ms | 45 ms |
| AOT HTTP tests | 69 ms | 73 ms | 79 ms |
| AOT build | 0.98 s | 2.92 s | 5.84 s |

These are median wall times on the Windows workspace. Startup measurements used five runs, source HTTP tests and builds three, and AOT HTTP tests five. Source tests launch real servers, including `dart run` for Dox. These measurements do not establish isolated unit-test speed or incremental hot-reload time.

## 3. Core backend and performance

### Runtime portability

| Target | Hono | ElysiaJS | Dox |
|---|---|---|---|
| Bun | Yes | Optimized | No |
| Node.js | Yes | Adapter | No |
| Cloudflare Workers | Yes | Integration | No native target verified |
| Deno | Yes | Integration | No |
| Native executable | Bun compilation | Bun compilation | Dart AOT |
| Linux containers | Yes | Yes | Yes |

Hono's Web Standards foundation supports a broad range of JavaScript environments. Elysia is Bun-optimized and supports additional runtimes through integrations. Dox targets native Dart services.

The benchmark's TypeScript applications use `bun:sqlite`. Node or Workers deployments need a compatible database adapter. Edge deployment also requires suitable persistent storage.

Sources — [Hono Web Standards](https://hono.dev/docs/concepts/web-standard), [Elysia deployment](https://elysiajs.com/patterns/deploy), [Dox deployment](https://dartondox.dev/3.x/digging-deeper/deployment/).

### Measured AOT performance

| Metric at 128 workers | Hono | ElysiaJS | Dox |
|---|---:|---:|---:|
| Requests/s | 6,499 | 6,133 | 12,452 |
| p95 latency | 36.6 ms | 36.7 ms | 25.2 ms |
| Peak RSS | 27.4 MiB | 31.6 MiB | 21.0 MiB |
| AOT deployment size | 73.36 MiB | 82.72 MiB | 10.46 MiB |

Dox achieved approximately 1.92 times Hono's AOT throughput in this SQLite CRUD workload. These are single-trial Windows results using Bun for the TypeScript apps and Dox's native HTTP server with one Dart serving isolate. Results may differ with other databases, workloads and platforms. Cold cloud deployment and production rollout times were not measured.

[Full performance comparison](dox/comparison.md) · [Disk measurements](disk-usage.md)

### Ecosystem

| Area | Hono | ElysiaJS | Dox |
|---|---|---|---|
| ORM | Drizzle, Prisma and others | Drizzle, Prisma and others | Dox ORM |
| Authentication | Middleware and providers | Plugins and integrations | Dox Auth |
| Queues | Runtime or external services | Runtime or external libraries | Dox Queue |
| OpenAPI | Schema integrations | Official plugin | Dox OpenAPI |
| Middleware | Web Standards ecosystem | Plugin and lifecycle system | Integrated middleware |

Hono benefits from JavaScript ecosystem flexibility. Elysia offers cohesive TypeScript integrations. Dox provides an integrated backend suite. Evaluate package maintenance and runtime compatibility for the specific production dependencies you select.

Sources — [Hono middleware](https://hono.dev/docs/middleware/third-party), [Elysia plugins](https://elysiajs.com/plugins/overview), [Dox documentation](https://dartondox.dev/3.x/).

### CI and artifact delivery

| Metric | Hono | ElysiaJS | Dox |
|---|---:|---:|---:|
| GitHub Actions job | 20 s | 17 s | 31 s |
| AOT build | 1 s | 2 s | 5 s |
| Artifact upload | 4 s | 4 s | 2 s |

The workflow builds, tests and uploads artifacts. Timings come from one run and GitHub's second-resolution timestamps. The workflow has no production deployment.

[CI timing report](ci-timings.md) · [Successful workflow run](https://github.com/nirzaf/ElysiaHonoDox/actions/runs/50594789245)

## 4. Architectural scorecard

Scale — 1 poor, 2 limited, 3 adequate, 4 strong, 5 excellent. Scores combine measured project results with architectural judgment.

| Metric | Hono | ElysiaJS | Dox |
|---|---:|---:|---:|
| Official AI context | 5 | 4 | 5 |
| Agent-specific tooling | 5 | 3 | 5 |
| Expected model familiarity | 4 | 4 | 2 |
| Token efficiency | 5 | 4 | 3 |
| Static type safety | 4 | 5 | 5 |
| Schema validation ergonomics | 4 | 5 | 4 |
| End-to-end client typing | 5 | 5 | 3 |
| Local test speed | 5 | 4 | 3 |
| Development startup | 5 | 4 | 2 |
| Runtime portability | 5 | 4 | 3 |
| Measured AOT throughput | 4 | 4 | 5 |
| AOT startup | 5 | 5 | 5 |
| Deployment footprint | 3 | 3 | 5 |
| CI build speed | 5 | 4 | 3 |
| Ecosystem flexibility | 5 | 4 | 3 |
| Integrated backend features | 3 | 4 | 5 |
| **Total / 80** | **72** | **66** | **61** |

The unweighted total reflects this assessment's priorities. Model familiarity and token efficiency are estimates. No controlled AI-agent task benchmark has been run.

## 5. Choose based on the project

### Choose Hono if

- You use Codex, Claude Code or Cursor for frequent autonomous changes.
- Your team knows TypeScript and values fast local tests.
- You may deploy to Node, Bun or Cloudflare Workers.

**AI gotcha** — Preserve inferred route types when splitting routes for RPC. Validate external inputs at runtime.

### Choose ElysiaJS if

- Your team is committed to Bun.
- Your frontend and backend share TypeScript.
- You want schema-driven validation and Eden clients.

**AI gotcha** — Agents can misunderstand lifecycle hook scope, plugin registration and inferred context types. Pin versions and test plugin boundaries.

### Choose Dox if

- Your team already uses Dart or Flutter.
- Compact native binaries and measured CRUD throughput matter.
- You want integrated ORM, migrations, queues and authentication.

**AI gotcha** — Generated models and DTOs can drift from source definitions. Use version-matched Dox skills and run the documented generators and analyzer.

## 6. Production guardrails

- Keep an `AGENTS.md` with build, test and architectural conventions.
- Pin dependencies and use strict static checking.
- Validate all external inputs and enforce API contracts.
- Run fast unit tests alongside HTTP integration tests.
- Check migrations, build artifacts and observability in CI.
- Evaluate PostgreSQL for multiple replicas or concurrent writers. The SQLite benchmark does not establish performance for that architecture.

Before standardizing, run the same 20–30 feature tasks with the preferred coding agent for each framework. Record completion time, tokens, test failures and human corrections to validate the AI-specific ranking.
