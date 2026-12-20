import { buildAot } from './build-aot'

buildAot()
process.env.BENCH_MODE = 'aot'
await import('./run')
