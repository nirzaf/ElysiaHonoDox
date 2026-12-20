import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cpus, totalmem } from 'node:os'

// Windows source-mode benchmark. The local database must contain schema.sql.
if (process.platform !== 'win32') throw new Error('Process metrics currently require Windows')
const dart = resolve(process.env.DART_PATH || '.tools/dart-sdk/bin/dart.exe')
const url = 'postgres://benchuser@127.0.0.1:55439/employee_bench'
if (process.env.DATABASE_URL && process.env.DATABASE_URL !== url)
  throw new Error('All five apps must use the isolated local benchmark database')
const port = 3415
const seconds = Number(process.env.BENCH_SECONDS || 5)
const repeats = Number(process.env.REPEATS || 2)
const levels = (process.env.CONCURRENCY || '8,32').split(',').map(Number)
const selected = (process.env.FRAMEWORKS || 'hono,elysia,dox,frog,serverpod').split(',')
const mode = process.env.PG_MODE || 'aot'
if (mode !== 'aot' && mode !== 'source') throw new Error('PG_MODE must be aot or source')
const aot = resolve(process.env.PG_AOT_DIR || '.tools')
const bunAot = process.env.BUN_AOT === '1'
const resultsFile = process.env.PG_RESULTS_FILE || 'reports/postgres/results.json'
if (!(seconds > 0 && seconds < 30) || !Number.isInteger(repeats) || repeats < 1 ||
    levels.some(n => !Number.isInteger(n) || n < 1 || n > 512)) throw new Error('Invalid benchmark settings')
const specs: Record<string, { cmd: string[], cwd?: string }> = {
  hono: { cmd: bunAot ? [resolve(aot, 'pg-aot-hono.exe')] : [process.execPath, resolve('apps/hono/pg-server.ts')] },
  elysia: { cmd: bunAot ? [resolve(aot, 'pg-aot-elysia.exe')] : [process.execPath, resolve('apps/elysia/pg-server.ts')] },
  dox: { cmd: mode === 'aot' ? [resolve(aot, 'pg-aot-dox/bundle/bin/dox.exe')] : [dart, 'run', 'bin/dox.dart'], cwd: resolve('apps/pg-dart') },
  frog: { cmd: mode === 'aot' ? [resolve(aot, 'pg-aot-frog/bundle/bin/server.exe')] : [dart, 'run', 'build/bin/server.dart'], cwd: resolve('apps/pg-dart') },
  serverpod: { cmd: [...(mode === 'aot' ? [resolve(aot, 'pg-aot-serverpod/bundle/bin/bench.exe')] : [dart, 'run', 'bin/bench.dart']), '--mode', 'production'],
    cwd: resolve('apps/employee_pg_serverpod/employee_pg_serverpod_server') },
}
function snapshot(pid: number): { cpu: number, rss: number, peak: number, pids: number[] } {
  const script = `$ids = @(${pid}); $front = @(${pid}); while ($front.Count) { $next = @(); foreach ($parent in $front) { $next += @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $parent" | ForEach-Object { [int]$_.ProcessId }) }; $next = @($next | Where-Object { $_ -notin $ids }); $ids += $next; $front = $next }; $ps = @(Get-Process -Id $ids -ErrorAction SilentlyContinue); @{cpu=[double](($ps | Measure-Object CPU -Sum).Sum); rss=[long](($ps | Measure-Object WorkingSet64 -Sum).Sum); peak=[long](($ps | Measure-Object PeakWorkingSet64 -Sum).Sum); pids=@($ps.Id)} | ConvertTo-Json -Compress`
  const result = Bun.spawnSync(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', script])
  if (result.exitCode !== 0) throw new Error('Process snapshot failed: ' + result.stderr.toString())
  return JSON.parse(result.stdout.toString())
}
type Stats = { count: number, errors: number, sum: number, bins: Uint32Array }
function stats(): Stats { return { count: 0, errors: 0, sum: 0, bins: new Uint32Array(60001) } }
function add(s: Stats, ms: number, ok: boolean) {
  s.count++; if (!ok) s.errors++; s.sum += ms
  s.bins[Math.min(60000, Math.ceil(ms * 10))]!++
}
function summary(s: Stats) {
  const percentile = (p: number) => {
    let n = 0
    for (let i = 0; i < s.bins.length; i++) if ((n += s.bins[i]!) >= Math.ceil(s.count * p)) return i / 10
    return 6000
  }
  return { count: s.count, errors: s.errors, meanMs: s.count ? s.sum / s.count : 0,
    p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99) }
}
async function load(kind: string, duration: number, workers: number) {
  const all = stats(), ops: Record<string, Stats> = {}
  const errors: string[] = []
  const base = 'http://127.0.0.1:' + port
  const start = performance.now(), end = start + duration * 1000
  async function request(op: string, path: string, method = 'GET', body?: unknown) {
    const t = performance.now(); let ok = false
    try {
      const res = await fetch(base + path, { method, ...(body === undefined ? {} : {
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) })
      const data = await res.text()
      const expected = op === 'create' ? 201 : op === 'delete' ? 204 : 200
      if (res.status !== expected) throw new Error(res.status + ' ' + data.slice(0, 100))
      const parsed = data ? JSON.parse(data) : null
      if (op === 'create' && !parsed?.id) throw new Error('Missing id')
      if (op === 'report' && (!Array.isArray(parsed) || parsed.length !== 20)) throw new Error('Invalid report')
      ok = true
      return parsed
    } catch (e) {
      if (errors.length < 5) errors.push(op + ': ' + String(e))
      return null
    } finally {
      const ms = performance.now() - t
      add(all, ms, ok); add(ops[op] ??= stats(), ms, ok)
    }
  }
  await Promise.all(Array.from({ length: workers }, async () => {
    while (performance.now() < end) {
      if (kind === 'report') { await request('report', '/employees/report'); continue }
      const row = await request('create', '/employees', 'POST', { name: 'Benchmark Employee',
        email: crypto.randomUUID() + '@example.test', department: 'D0', salary: 60000 })
      if (!row?.id) continue
      const path = '/employees/' + row.id
      await request('get', path)
      await request('patch', path, 'PATCH', { salary: 61000 })
      await request('list', '/employees')
      await request('delete', path, 'DELETE')
    }
  }))
  const elapsedMs = performance.now() - start
  return { elapsedMs, reqPerSecond: all.count * 1000 / elapsedMs, overall: summary(all),
    operations: Object.fromEntries(Object.entries(ops).map(([k, v]) => [k, summary(v)])), errors }
}
const results: any[] = []
for (let trial = 1; trial <= repeats; trial++)
  for (const framework of (trial % 2 ? selected : [...selected].reverse())) {
    const spec = specs[framework]
    if (!spec) throw new Error('Unknown framework ' + framework)
    console.log('Starting', framework, 'trial', trial)
    const started = performance.now()
    const proc = Bun.spawn(spec.cmd, { cwd: spec.cwd, stdout: 'inherit', stderr: 'inherit',
      env: { ...process.env, PORT: String(port), DATABASE_URL: url, SERVERPOD_PASSWORD_database: 'benchpass',
        SERVERPOD_PASSWORD_serviceSecret: 'local-benchmark-only-secret' } })
    try {
      let ready = false
      while (performance.now() - started < 90000 && proc.exitCode === null) {
        try {
          const res = await fetch('http://127.0.0.1:' + port + '/employees', { signal: AbortSignal.timeout(1000) })
          if (res.ok) { await res.arrayBuffer(); ready = true; break }
        } catch {}
        await Bun.sleep(200)
      }
      if (!ready) throw new Error(framework + ' failed readiness, exit=' + proc.exitCode)
      const startupMs = performance.now() - started
      for (const workers of levels) for (const kind of ['crud', 'report']) {
      console.log('Measuring', framework, kind, workers, 'trial', trial)
      const warm = await load(kind, 1, workers)
      if (warm.overall.errors) throw new Error('Warmup failed ' + warm.errors.join('; '))
      const before = snapshot(proc.pid)
      const result = await load(kind, seconds, workers)
      const after = snapshot(proc.pid)
      const row = { framework, kind, workers, trial, startupMs, ...result,
        processCpuSeconds: after.cpu - before.cpu, rssBytes: after.rss,
        peakWorkingSetBytes: after.peak, processIds: after.pids }
      results.push(row)
      console.log(framework, kind, workers, result.reqPerSecond.toFixed(1), 'req/s', result.overall.errors, 'errors')
      if (result.overall.errors) throw new Error('Measured errors ' + result.errors.join('; '))
      mkdirSync('reports/postgres', { recursive: true })
      writeFileSync(resultsFile, JSON.stringify({ environment: {
        date: new Date().toISOString(), os: 'Windows', cpu: cpus()[0]?.model,
        logicalCpus: cpus().length, ramBytes: totalmem(), bun: Bun.version,
        postgres: '16.16', dart: '3.14.4', mode: 'Bun ' + (bunAot ? 'aot' : 'source') + ' / Dart ' + mode,
      }, config: { seconds, warmupSeconds: 1, repeats, levels, selected }, results }, null, 2))
      }
    } finally {
      // Only terminate the process tree created by this benchmark.
      Bun.spawnSync(['taskkill.exe', '/PID', String(proc.pid), '/T', '/F'])
      await proc.exited
      await Bun.sleep(300)
    }
  }
