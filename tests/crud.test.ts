import { describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'

const frameworks = process.env.TEST_FRAMEWORK
  ? [process.env.TEST_FRAMEWORK]
  : ['elysia', 'hono', ...(process.env.TEST_DOX === '1' ? ['dox'] : [])]
for (const framework of frameworks) {
  describe(framework + ' HTTP API', () => {
    test('employee lifecycle and validation', async () => {
      const exe = process.platform === 'win32' ? '.exe' : ''
      const command = framework === 'dox'
        ? process.env.TEST_AOT === '1'
          ? [resolve('apps/dox/build/cli/bundle/bin', 'server' + exe)]
          : [process.env.DART_PATH || resolve('.tools/dart-sdk/bin', 'dart' + exe), 'run', 'bin/server.dart']
        : process.env.TEST_AOT === '1'
          ? [resolve('dist', 'aot', framework + exe)]
          : [process.execPath, 'apps/' + framework + '/server.ts']
      const child = Bun.spawn(command, {
        cwd: framework === 'dox' && process.env.TEST_AOT !== '1' ? resolve('apps/dox') : process.cwd(),
        env: { ...process.env, PORT: '0', DB_PATH: ':memory:', BENCHMARK: '0' },
        stdout: 'pipe', stderr: 'inherit'
      })
      try {
        const reader = child.stdout.getReader()
        let line = ''
        let port = 0
        while (!port) {
          const chunk = await reader.read()
          if (chunk.done) throw new Error('Server exited: ' + line)
          line += new TextDecoder().decode(chunk.value)
          const lines = line.split('\n')
          line = lines.pop() ?? ''
          for (const entry of lines) {
            try {
              const ready = JSON.parse(entry.trim()) as { ready?: boolean; port?: number }
              if (ready.ready && ready.port) port = ready.port
            } catch { /* Ignore startup logs */ }
          }
        }
        const base = 'http://127.0.0.1:' + port
        const send = (method: string, path: string, body?: unknown) => fetch(base + path, {
          method, ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        })
        const employee = { name: 'Ada', email: 'ada@example.com', department: 'Engineering', salary: 70000 }
        const created = await send('POST', '/employees', employee)
        expect(created.status).toBe(201)
        const row = await created.json() as { id: number }
        const path = '/employees/' + row.id
        expect(await (await send('GET', path)).json()).toEqual({ id: row.id, ...employee })
        expect((await send('POST', '/employees', employee)).status).toBe(409)
        expect((await send('POST', '/employees', { ...employee, salary: -1 })).status).toBe(400)
        expect((await send('GET', '/employees?limit=0')).status).toBe(400)
        expect((await send('GET', '/employees/nope')).status).toBe(400)
        const patched = await send('PATCH', path, { salary: 80000 })
        expect(patched.status).toBe(200)
        expect((await patched.json() as { salary: number }).salary).toBe(80000)
        const replaced = await send('PUT', path, { ...employee, name: 'Ada Lovelace' })
        expect(replaced.status).toBe(200)
        expect((await replaced.json() as { name: string }).name).toBe('Ada Lovelace')
        const list = await send('GET', '/employees?limit=10&offset=0')
        expect((await list.json() as unknown[]).length).toBe(1)
        expect((await send('DELETE', path)).status).toBe(204)
        expect((await send('GET', path)).status).toBe(404)
        expect((await send('DELETE', path)).status).toBe(404)
        expect((await send('GET', '/_bench/start')).status).toBe(404)
      } finally {
        child.kill()
        await child.exited
      }
    }, 60000)
  })
}
