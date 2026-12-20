import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Run = {
  framework: string; concurrency: number; trial: number; requestsPerSecond: number
  overall: { count: number; errors: number; p95Ms: number }
  server: { peakMemoryBytes: { rss: number } }
}
type Report = {
  environment: { bun: string; os: string; arch: string; cpu: string; logicalCpus: number; date: string }
  config: { duration: number; warmup: number; levels: number[]; repeats: number }
  results: Run[]
}
const read = (mode: string) => JSON.parse(readFileSync('reports/dox/' + mode + '/benchmark.json', 'utf8')) as Report
const source = read('source'), aot = read('aot')
for (const key of ['bun', 'os', 'arch', 'cpu', 'logicalCpus'] as const)
  if (source.environment[key] !== aot.environment[key]) throw new Error('Environment mismatch: ' + key)
if (JSON.stringify(source.config) !== JSON.stringify(aot.config)) throw new Error('Configuration mismatch')
const dart = process.env.DART_PATH || resolve('.tools/dart-sdk/bin', process.platform === 'win32' ? 'dart.exe' : 'dart')
const version = Bun.spawnSync([dart, '--version'])
const dartVersion = new TextDecoder().decode(version.stdout).trim() || new TextDecoder().decode(version.stderr).trim()
const mib = (n: number) => (n / 1048576).toFixed(1)
const rows: string[] = []
for (const s of source.results) {
  const a = aot.results.find(r => r.framework === s.framework && r.concurrency === s.concurrency && r.trial === s.trial)
  if (!a) throw new Error('Missing matching AOT trial')
  rows.push(`| ${s.framework} | ${s.concurrency} | ${s.trial} | ${s.requestsPerSecond.toFixed(1)} | ${a.requestsPerSecond.toFixed(1)} | ${mib(s.server.peakMemoryBytes.rss)} | ${mib(a.server.peakMemoryBytes.rss)} | ${s.overall.p95Ms.toFixed(1)} | ${a.overall.p95Ms.toFixed(1)} | ${s.overall.errors} / ${a.overall.errors} |`)
}
const total = [...source.results, ...aot.results].reduce((n, r) => n + r.overall.count, 0)
const errors = [...source.results, ...aot.results].reduce((n, r) => n + r.overall.errors, 0)
const lines = ['# Dox, Elysia and Hono benchmark', '',
  `Bun ${source.environment.bun}, Dox core 3.2.20, SQLite 3.9.3 Dart package. ${dartVersion}.`, '',
  `${source.environment.os}, ${source.environment.arch}, ${source.environment.cpu.trim()}, ${source.environment.logicalCpus} logical CPUs. Source results recorded ${source.environment.date}. AOT results recorded ${aot.environment.date}.`, '',
  `Each trial targets ${source.config.duration}s after ${source.config.warmup}s warmup. Total measured requests ${total.toLocaleString('en-US')}. Errors ${errors}.`, '',
  '| Framework | Workers | Trial | Source req/s | AOT req/s | Source RSS MiB | AOT RSS MiB | Source p95 ms | AOT p95 ms | Errors source / AOT |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|', ...rows, '',
  '## Method', '',
  'Each worker creates an employee, reads it, patches it, lists 20 employees and deletes it. Each trial uses a fresh file-backed SQLite database with 100 seed rows, WAL and synchronous=NORMAL. Both Bun applications use bun:sqlite. Dox uses sqlite3 directly with prepared SQL and the default Dox native HTTP server, with one Dart serving isolate. Native server threads may still run. Dox source uses Dart JIT and its AOT bundle uses dart build cli. Bun AOT uses --compile --aot --minify.', '',
  'RSS is sampled every 100 ms in the server process and can miss short peaks. Dox heap and external memory are unavailable through this instrumentation. The load generator shares the machine with the server. These are sequential runs with one trial per configuration in the saved results. Runtime and SQLite implementations differ, and results can vary with OS caching and CPU contention.', '',
  '[Source details](source/benchmark.md) · [AOT details](aot/benchmark.md)', '']
writeFileSync('reports/dox/comparison.md', lines.join('\n'))
console.log('Wrote reports/dox/comparison.md')
