import { resolve } from 'node:path'
import { buildAot } from './build-aot'

const aot = process.argv.includes('--aot')
const dart = process.env.DART_PATH || resolve('.tools/dart-sdk/bin', process.platform === 'win32' ? 'dart.exe' : 'dart')
if (aot) {
  buildAot()
  const build = Bun.spawnSync([dart, 'build', 'cli', '--output', 'build/cli', '--target', 'bin/server.dart'],
    { cwd: resolve('apps/dox'), stdout: 'inherit', stderr: 'inherit' })
  if (build.exitCode !== 0) throw new Error('Dox AOT build failed')
}
process.env.BENCH_GROUP = 'dox'
process.env.BENCH_MODE = aot ? 'aot' : 'source'
await import('./run')
