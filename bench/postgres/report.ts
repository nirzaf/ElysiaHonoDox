import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const data = JSON.parse(readFileSync('reports/postgres/results.json', 'utf8'))
let rows: any[] = data.results
const aotFiles = ['hono', 'elysia'].map(name => `reports/postgres/bun-aot-${name}.json`)
const hasBunAot = aotFiles.every(existsSync)
if (hasBunAot) {
  const extra = aotFiles.flatMap(file => JSON.parse(readFileSync(file, 'utf8')).results)
  rows = [...rows.filter(r => r.framework !== 'hono' && r.framework !== 'elysia'), ...extra]
}
const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b), m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}
const mib = (n: number) => (n / 1048576).toFixed(1)
const out = [
  '# PostgreSQL benchmark', '',
  `Run date ${data.environment.date}. Mode ${hasBunAot ? 'Bun AOT / Dart AOT' : data.environment.mode}. PostgreSQL ${data.environment.postgres}, Bun ${data.environment.bun}, Dart ${data.environment.dart}.`, '',
  `Windows, ${data.environment.cpu}, ${data.environment.logicalCpus} logical CPUs, ${mib(data.environment.ramBytes)} MiB RAM. All processes and PostgreSQL share the same machine.`, '',
  `Each trial uses ${data.config.seconds}s of load after ${data.config.warmupSeconds}s warmup, with ${data.config.repeats} trials. Connections are capped at 10 per application. The final in-flight cycle drains before timing ends.`, '',
  'The database contains 100,000 seeded employees and 20 departments. CRUD workers repeat create, read, patch, list 20 and delete. The report workload joins and aggregates all seeded employees by department. All implementations use parameterized SQL with equivalent operations.', '',
  '## Results', '',
  'Values are medians of per-trial values. Latency includes client scheduling, HTTP and body consumption. Peak RSS is the sum of Windows process lifetime peak working sets, which can overstate simultaneous memory use. CPU is application process-tree CPU time between snapshots, excluding PostgreSQL.', '',
]
for (const workers of data.config.levels) for (const kind of ['crud', 'report']) {
  out.push(`### ${kind.toUpperCase()} · ${workers} workers`, '',
    '| Framework | req/s | p50 ms | p95 ms | p99 ms | Peak RSS MiB | CPU s | Errors |',
    '|---|---:|---:|---:|---:|---:|---:|---:|')
  for (const name of data.config.selected) {
    const set = rows.filter(r => r.framework === name && r.kind === kind && r.workers === workers)
    if (!set.length) continue
    const med = (fn: (r: any) => number) => median(set.map(fn))
    out.push(`| ${name} | ${med(r => r.reqPerSecond).toFixed(1)} | ${med(r => r.overall.p50Ms).toFixed(1)} | ${med(r => r.overall.p95Ms).toFixed(1)} | ${med(r => r.overall.p99Ms).toFixed(1)} | ${mib(med(r => r.peakWorkingSetBytes))} | ${med(r => r.processCpuSeconds).toFixed(2)} | ${set.reduce((n, r) => n + r.overall.errors, 0)} |`)
  }
  out.push('')
}
out.push('## Startup', '',
  'Median process launch to the first successful list response, with warm OS caches.', '',
  '| Framework | Startup ms |', '|---|---:|')
for (const name of data.config.selected) {
  const trials = rows.filter(r => r.framework === name && r.kind === 'crud' && r.workers === data.config.levels[0])
  if (trials.length) out.push(`| ${name} | ${median(trials.map(r => r.startupMs)).toFixed(0)} |`)
}
out.push('')
out.push('## Method and limitations', '',
  '- ' + (hasBunAot ? 'Hono and Elysia use Bun experimental AOT executables. Their AOT trials ran separately after the Dart trials. Bun source results remain in results.json.' : 'Hono and Elysia run on Bun from source.') + ' Dox, Dart Frog and Serverpod use Dart AOT executables in the AOT run. The Serverpod route uses its web server and session database API. This measures REST, not generated RPC.',
  '- Dox and Dart Frog use the Dart postgres driver. The separate Dox native PostgreSQL driver did not complete a standalone query on this Windows machine within five seconds, so its performance is unmeasured.',
  '- Dox uses its native HTTP server with one serving isolate. Serverpod session logging is disabled. The benchmark uses raw SQL rather than comparing ORM implementations.',
  '- Warmup is short, trials are few, and the load generator shares CPU with the applications and database. No database CPU, I/O or lock-wait telemetry was collected. Results are specific to this Windows host and workload.',
  '- Each framework is restarted per trial and order is reversed on alternate trials. The same database remains warm across runs. Startup timings in results.json include readiness and process launch, with OS caches intact.',
  '- The benchmark does not measure authentication, production networking, TLS, cloud deployment or AI token consumption.', '',
  '[Original run](results.json)' + (hasBunAot ? ' · [Hono AOT](bun-aot-hono.json) · [Elysia AOT](bun-aot-elysia.json)' : '') + ' · [Runner and setup](../../bench/postgres/README.md)', '')
writeFileSync('reports/postgres/benchmark.md', out.join('\n'))
