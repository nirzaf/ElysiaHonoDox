import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

type Result = {
  framework: string; concurrency: number; trial: number; requestsPerSecond: number
  elapsedMs: number; overall: { count: number; errors: number; p95Ms: number }
  server: { peakMemoryBytes: { rss: number } }
}

export function writeComparison(results: Result[], directory = 'reports') {
  if (results.some(r => r.framework === 'dox')) {
    const lines = ['# Framework comparison', '',
      '| Framework | Workers | Trial | req/s | Peak RSS MiB | p95 ms | Errors |',
      '|---|---:|---:|---:|---:|---:|---:|']
    for (const r of results) lines.push(`| ${r.framework} | ${r.concurrency} | ${r.trial} | ${r.requestsPerSecond.toFixed(1)} | ${(r.server.peakMemoryBytes.rss / 1048576).toFixed(1)} | ${r.overall.p95Ms.toFixed(1)} | ${r.overall.errors} |`)
    lines.push('', 'See [benchmark.md](benchmark.md) for methodology and per-operation results.', '')
    writeFileSync(join(directory, 'comparison.md'), lines.join('\n'))
    return
  }
  const lines = [
    '# Elysia and Hono comparison', '',
    '| Workers | Trial | Elysia req/s | Hono req/s | Throughput lead | Elysia peak RSS MiB | Hono peak RSS MiB | Elysia p95 ms | Hono p95 ms |',
    '|---:|---:|---:|---:|---|---:|---:|---:|---:|'
  ]
  const mib = (n: number) => (n / 1048576).toFixed(1)
  for (const e of results.filter(r => r.framework === 'elysia')) {
    const h = results.find(r => r.framework === 'hono' && r.concurrency === e.concurrency && r.trial === e.trial)
    if (!h) continue
    const winner = e.requestsPerSecond >= h.requestsPerSecond ? 'Elysia' : 'Hono'
    const lead = (Math.max(e.requestsPerSecond, h.requestsPerSecond) / Math.min(e.requestsPerSecond, h.requestsPerSecond) - 1) * 100
    lines.push(`| ${e.concurrency} | ${e.trial} | ${e.requestsPerSecond.toFixed(1)} | ${h.requestsPerSecond.toFixed(1)} | ${winner} +${lead.toFixed(1)}% | ${mib(e.server.peakMemoryBytes.rss)} | ${mib(h.server.peakMemoryBytes.rss)} | ${e.overall.p95Ms.toFixed(1)} | ${h.overall.p95Ms.toFixed(1)} |`)
  }
  const best = [...results].sort((a, b) => b.requestsPerSecond - a.requestsPerSecond)[0]
  const count = results.reduce((sum, r) => sum + r.overall.count, 0)
  const errors = results.reduce((sum, r) => sum + r.overall.errors, 0)
  lines.push('', `Total measured requests: **${count.toLocaleString('en-US')}**. Errors: **${errors}**.`, '')
  if (best) lines.push(`Highest observed throughput: **${best.framework}**, ${best.concurrency} workers, **${best.requestsPerSecond.toFixed(1)} req/s**.`, '')
  lines.push('Throughput lead is relative to the slower framework at the same worker count and trial. Peak RSS is sampled server-process memory. Each measurement includes the final in-flight cycles. See [benchmark.md](benchmark.md) for per-operation latency, CPU, methodology and limitations.', '')
  writeFileSync(join(directory, 'comparison.md'), lines.join('\n'))
}

if (import.meta.main) {
  const data = JSON.parse(readFileSync('reports/benchmark.json', 'utf8')) as { results: Result[] }
  writeComparison(data.results)
}
