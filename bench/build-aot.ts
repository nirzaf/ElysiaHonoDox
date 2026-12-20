import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

export function buildAot() {
  mkdirSync('dist/aot', { recursive: true })
  for (const framework of ['elysia', 'hono']) {
    const output = resolve('dist', 'aot', framework + (process.platform === 'win32' ? '.exe' : ''))
    const build = Bun.spawnSync([process.execPath, 'build', 'apps/' + framework + '/server.ts',
      '--compile', '--aot', '--minify', '--outfile', output], { stdout: 'inherit', stderr: 'inherit' })
    if (build.exitCode !== 0) throw new Error('AOT build failed for ' + framework)
  }
}

if (import.meta.main) buildAot()
