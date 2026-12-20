import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir, cpus, totalmem, platform, release, arch } from 'node:os'
import { join, resolve } from 'node:path'
import { writeComparison } from './compare'

const duration = Number(process.env.BENCH_SECONDS ?? 28)
const warmup = Number(process.env.WARMUP_SECONDS ?? 2)
const levels = (process.env.CONCURRENCY ?? '8,32,128').split(',').map(Number)
const repeats = Number(process.env.REPEATS ?? 1)
const mode = process.env.BENCH_MODE ?? 'source'
if (mode !== 'source' && mode !== 'aot') throw new Error('BENCH_MODE must be source or aot')
const group = process.env.BENCH_GROUP ?? 'bun'
if (group !== 'bun' && group !== 'dox') throw new Error('BENCH_GROUP must be bun or dox')
const reportDir = group === 'dox' ? 'reports/dox/' + mode : mode === 'aot' ? 'reports/aot' : 'reports'
type Framework = 'elysia' | 'hono' | 'dox'
const dart = process.env.DART_PATH || resolve('.tools/dart-sdk/bin', process.platform === 'win32' ? 'dart.exe' : 'dart')
if (!(duration > 0 && duration < 30) || !(warmup > 0 && warmup < 30) ||
    !levels.length || levels.some(n => !Number.isSafeInteger(n) || n < 1 || n > 512) ||
    !Number.isSafeInteger(repeats) || repeats < 1)
  throw new Error('Use 0 < BENCH_SECONDS,WARMUP_SECONDS < 30, concurrency 1–512 and positive REPEATS')

const operations = ['create', 'get', 'patch', 'list', 'delete'] as const
type Op = typeof operations[number]
const expected: Record<Op, number> = { create: 201, get: 200, patch: 200, list: 200, delete: 204 }
const maxBucket = 300000
function histogram() {
  return { count: 0, errors: 0, sumMs: 0, maxMs: 0, buckets: new Uint32Array(maxBucket + 1) }
}
type Histogram = ReturnType<typeof histogram>
function record(h: Histogram, ms: number, ok: boolean) {
  h.count++
  if (!ok) h.errors++
  h.sumMs += ms
  h.maxMs = Math.max(h.maxMs, ms)
  h.buckets[Math.min(maxBucket, Math.ceil(ms * 10))]!++
}
function summarize(h: Histogram) {
  function percentile(p: number) {
    if (!h.count) return 0
    const target = Math.ceil(h.count * p)
    let total = 0
    for (let i = 0; i <= maxBucket; i++) {
      total += h.buckets[i]!
      if (total >= target) return i / 10
    }
    return h.maxMs
  }
  return { count: h.count, errors: h.errors, meanMs: h.count ? h.sumMs / h.count : 0,
    p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: h.maxMs }
}

async function load(base: string, seconds: number, concurrency: number, measured: boolean) {
  const stats = Object.fromEntries(operations.map(op => [op, histogram()])) as Record<Op, Histogram>
  const all = histogram()
  let failures = 0
  const examples: string[] = []
  const started = performance.now()
  const deadline = started + seconds * 1000
  async function request(op: Op, path: string, method: string, body?: unknown) {
    const t = performance.now()
    let ok = false
    try {
      const res = await fetch(base + path, { method,
        ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) })
      const bytes = await res.arrayBuffer()
      if (res.status !== expected[op]) throw new Error('HTTP ' + res.status + ' ' + new TextDecoder().decode(bytes).slice(0, 100))
      const created = op === 'create' ? JSON.parse(new TextDecoder().decode(bytes)) as { id: number } : undefined
      if (op === 'create' && !created?.id) throw new Error('Missing employee id')
      ok = true
      return created
    } catch (e) {
      failures++
      if (examples.length < 5) examples.push(op + ': ' + String(e))
      return undefined
    } finally {
      if (measured) {
        const ms = performance.now() - t
        record(stats[op], ms, ok)
        record(all, ms, ok)
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, async (_, worker) => {
    let sequence = 0
    while (performance.now() < deadline) {
      const email = 'w' + worker + '-' + sequence++ + '-' + Math.random().toString(36).slice(2) + '@example.test'
      const employee = await request('create', '/employees', 'POST',
        { name: 'Benchmark Employee', email, department: 'Engineering', salary: 60000 })
      if (!employee?.id) continue
      const path = '/employees/' + employee.id
      await request('get', path, 'GET')
      await request('patch', path, 'PATCH', { salary: 61000 })
      await request('list', '/employees?limit=20&offset=0', 'GET')
      await request('delete', path, 'DELETE')
    }
  }))
  const elapsedMs = performance.now() - started
  return { elapsedMs, requestsPerSecond: all.count / (elapsedMs / 1000),
    overall: summarize(all), byOperation: Object.fromEntries(operations.map(op => [op, summarize(stats[op])])), failures, examples }
}

async function runOne(framework: Framework, concurrency: number, trial: number, dir: string) {
  const dbPath = join(dir, framework + '-' + concurrency + '-' + trial + '.sqlite')
  const exe = process.platform === 'win32' ? '.exe' : ''
  const command = framework === 'dox'
    ? mode === 'aot'
      ? [resolve('apps/dox/build/cli/bundle/bin', 'server' + exe)]
      : [dart, 'run', 'bin/server.dart']
    : mode === 'aot'
      ? [resolve('dist', 'aot', framework + exe)]
      : [process.execPath, resolve('apps', framework, 'server.ts')]
  const proc = Bun.spawn(command, {
    cwd: framework === 'dox' && mode === 'source' ? resolve('apps/dox') : process.cwd(),
    env: { ...process.env, PORT: '0', DB_PATH: dbPath, BENCHMARK: '1' },
    stdout: 'pipe', stderr: 'inherit'
  })
  try {
    const reader = proc.stdout.getReader()
    let output = ''
    let port = 0
    while (!port) {
      const chunk = await reader.read()
      if (chunk.done) throw new Error('Server exited before readiness: ' + output)
      output += new TextDecoder().decode(chunk.value)
      const lines = output.split('\n')
      output = lines.pop() ?? ''
      for (const line of lines) {
        try {
          const ready = JSON.parse(line.trim()) as { ready?: boolean; port?: number }
          if (ready.ready && ready.port) port = ready.port
        } catch { /* Framework startup log */ }
      }
    }
    const base = 'http://127.0.0.1:' + port
    const pre = await load(base, warmup, concurrency, false)
    if (pre.failures) throw new Error('Warmup failed: ' + pre.examples.join('; '))
    await fetch(base + '/_bench/start').then(r => { if (!r.ok) throw new Error('Metrics start failed') })
    const result = await load(base, duration, concurrency, true)
    const server = await fetch(base + '/_bench/stop').then(r => r.json()) as {
      elapsedMs: number; cpuMicroseconds: { user: number; system: number } | null;
      peakMemoryBytes: { rss: number; heapUsed: number | null; external: number | null }; endMemoryBytes: Record<string, number>
    }
    return { framework, concurrency, trial, ...result, server }
  } finally {
    proc.kill()
    await proc.exited
  }
}

const dir = mkdtempSync(join(tmpdir(), 'employee-crud-bench-'))
const results: Awaited<ReturnType<typeof runOne>>[] = []
try {
  for (let trial = 1; trial <= repeats; trial++) {
    for (const concurrency of levels) {
      const order: Framework[] = group === 'dox'
        ? trial % 2 ? ['elysia', 'hono', 'dox'] : ['dox', 'hono', 'elysia']
        : trial % 2 ? ['elysia', 'hono'] : ['hono', 'elysia']
      for (const framework of order) {
        console.log(`Running ${framework}, concurrency ${concurrency}, trial ${trial}`)
        const result = await runOne(framework, concurrency, trial, dir)
        results.push(result)
        console.log(`${result.overall.count} requests, ${result.requestsPerSecond.toFixed(0)} req/s, ${result.overall.errors} errors`)
      }
    }
  }
  const environment = { date: new Date().toISOString(), bun: Bun.version, mode, os: platform() + ' ' + release(),
    arch: arch(), cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramBytes: totalmem() }
  mkdirSync(reportDir, { recursive: true })
  writeFileSync(join(reportDir, 'benchmark.json'), JSON.stringify({ environment, config: { duration, warmup, levels, repeats }, results }, null, 2))
  const mib = (bytes: number | null | undefined) => bytes == null ? 'N/A' : (bytes / 1048576).toFixed(1)
  const lines = [
    '# Employee CRUD benchmark', '',
    `Date: ${environment.date}`, '',
    `Bun ${environment.bun} · ${mode === 'aot' ? 'standalone --compile --aot --minify' : 'source'} · ${environment.os} · ${environment.arch} · ${environment.cpu} · ${environment.logicalCpus} logical CPUs · ${mib(environment.ramBytes)} MiB RAM`, '',
    `Each trial targets ${duration}s of load after ${warmup}s warmup. Concurrency is the number of independent workers. Each worker repeats create, read, patch, list 20, delete. The final cycle drains before timing stops. Each framework uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. ${group === 'dox' ? 'Dox runs on Dart with one serving isolate; Elysia and Hono run on Bun.' : 'Both run on Bun.'} The load generator runs in a separate process on the same machine.`, '',
    '## Overall', '',
    '| Framework | Workers | Trial | Requests | req/s | Errors | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Peak heap used MiB | Peak external MiB | CPU s |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'
  ]
  for (const r of results) {
    const h = r.overall, m = r.server.peakMemoryBytes, c = r.server.cpuMicroseconds
    lines.push(`| ${r.framework} | ${r.concurrency} | ${r.trial} | ${h.count} | ${r.requestsPerSecond.toFixed(1)} | ${h.errors} | ${h.meanMs.toFixed(2)} | ${h.p50Ms.toFixed(1)} | ${h.p95Ms.toFixed(1)} | ${h.p99Ms.toFixed(1)} | ${h.maxMs.toFixed(2)} | ${mib(m.rss)} | ${mib(m.heapUsed)} | ${mib(m.external)} | ${c ? ((c.user + c.system) / 1e6).toFixed(2) : 'N/A'} |`)
  }
  lines.push('', '## Per operation', '', '| Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |', '|---|---:|---:|---|---:|---:|---:|---:|---:|---:|')
  for (const r of results) for (const op of operations) {
    const h = r.byOperation[op]!
    lines.push(`| ${r.framework} | ${r.concurrency} | ${r.trial} | ${op} | ${h.count} | ${h.errors} | ${h.meanMs.toFixed(2)} | ${h.p50Ms.toFixed(1)} | ${h.p95Ms.toFixed(1)} | ${h.p99Ms.toFixed(1)} |`)
  }
  lines.push('', '## Interpretation and limits', '',
    'Latency includes HTTP, response body consumption and client scheduling. Percentiles use 0.1 ms buckets, capped at 30,000 ms. Memory is sampled every 100 ms in the server, including its baseline; short peaks can be missed. CPU is server user plus system time during the metrics window. Heap and external peaks are independently sampled and should not be added to RSS. SQLite and OS cache behavior, runtime versions, thermal state and the shared load-generator CPU affect results. A single trial cannot establish statistical significance. See benchmark.json for exact elapsed times, error examples and memory snapshots.', '')
  writeFileSync(join(reportDir, 'benchmark.md'), lines.join('\n'))
  writeComparison(results, reportDir)
  console.log('Wrote benchmark.md, benchmark.json and comparison.md in ' + reportDir)
  if (results.some(r => r.failures)) process.exitCode = 1
} finally {
  // Windows can retain SQLite file handles briefly after a server exits.
  let removed = false
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      rmSync(dir, { recursive: true, force: true })
      removed = true
      break
    } catch {
      await Bun.sleep(200)
    }
  }
  if (!removed) console.warn('Could not remove temporary benchmark directory: ' + dir)
}
