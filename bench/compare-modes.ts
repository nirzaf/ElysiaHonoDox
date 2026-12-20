import { readFileSync, writeFileSync } from 'node:fs'

type Run = {
  framework: string; concurrency: number; trial: number; requestsPerSecond: number
  overall: { count: number; errors: number; meanMs: number; p95Ms: number; p99Ms: number }
  server: { peakMemoryBytes: { rss: number }; cpuMicroseconds: { user: number; system: number } }
}
type Report = {
  environment: { bun: string; os: string; arch: string; cpu: string; logicalCpus: number; date: string; mode?: string }
  config: { duration: number; warmup: number; levels: number[]; repeats: number }
  results: Run[]
}
const source = JSON.parse(readFileSync('reports/benchmark.json', 'utf8')) as Report
const aot = JSON.parse(readFileSync('reports/aot/benchmark.json', 'utf8')) as Report
for (const key of ['bun', 'os', 'arch', 'cpu', 'logicalCpus'] as const)
  if (source.environment[key] !== aot.environment[key]) throw new Error('Environment mismatch: ' + key)
if (JSON.stringify(source.config) !== JSON.stringify(aot.config)) throw new Error('Benchmark configurations differ')
const delta = (before: number, after: number) => {
  const p = (after / before - 1) * 100
  return (p >= 0 ? '+' : '') + p.toFixed(1) + '%'
}
const mib = (n: number) => (n / 1048576).toFixed(1)
const cpu = (r: Run) => (r.server.cpuMicroseconds.user + r.server.cpuMicroseconds.system) / 1e6
const pairs = source.results.map(s => {
  const a = aot.results.find(r => r.framework === s.framework && r.concurrency === s.concurrency && r.trial === s.trial)
  if (!a) throw new Error('Missing matching AOT result')
  return { s, a }
})
if (pairs.length !== aot.results.length) throw new Error('Unmatched AOT results')
const lines = [
  '# Bun ' + source.environment.bun + ' AOT versus source', '',
  `Source run: ${source.environment.date}. AOT run: ${aot.environment.date}.`, '',
  `${source.environment.os}, ${source.environment.arch}, ${source.environment.cpu.trim()}, ${source.environment.logicalCpus} logical CPUs. Each trial targets ${source.config.duration}s after ${source.config.warmup}s warmup.`, '',
  '## Throughput and memory', '',
  '| Framework | Workers | Trial | Source req/s | AOT req/s | Throughput change | Source peak RSS MiB | AOT peak RSS MiB | RSS change |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|'
]
for (const { s, a } of pairs) lines.push(
  `| ${s.framework} | ${s.concurrency} | ${s.trial} | ${s.requestsPerSecond.toFixed(1)} | ${a.requestsPerSecond.toFixed(1)} | ${delta(s.requestsPerSecond, a.requestsPerSecond)} | ${mib(s.server.peakMemoryBytes.rss)} | ${mib(a.server.peakMemoryBytes.rss)} | ${delta(s.server.peakMemoryBytes.rss, a.server.peakMemoryBytes.rss)} |`)
lines.push('', '## Latency and CPU', '',
  '| Framework | Workers | Trial | Source mean / p95 / p99 ms | AOT mean / p95 / p99 ms | Source CPU s | AOT CPU s | Source / AOT errors |',
  '|---|---:|---:|---|---|---:|---:|---:|')
const latency = (r: Run) => [r.overall.meanMs, r.overall.p95Ms, r.overall.p99Ms].map(n => n.toFixed(1)).join(' / ')
for (const { s, a } of pairs) lines.push(
  `| ${s.framework} | ${s.concurrency} | ${s.trial} | ${latency(s)} | ${latency(a)} | ${cpu(s).toFixed(2)} | ${cpu(a).toFixed(2)} | ${s.overall.errors} / ${a.overall.errors} |`)
lines.push('', '## Method and limitations', '',
  'Changes are relative to source. A negative RSS change means lower sampled server-process memory. Both modes use the same HTTP CRUD cycle and fresh file-backed SQLite databases. AOT uses standalone executables built with --compile --aot --minify. Source runs use Bun to execute TypeScript. The load generator runs separately on the same machine.', '',
  'The saved runs were sequential, with one trial per configuration. Runtime warmup, OS caching and shared CPU contention can affect the differences. RSS is sampled every 100 ms and can miss short peaks. These observations do not establish statistical significance. See [source details](benchmark.md) and [AOT details](aot/benchmark.md).', '')
writeFileSync('reports/aot-vs-source.md', lines.join('\n'))
console.log('Wrote reports/aot-vs-source.md')
