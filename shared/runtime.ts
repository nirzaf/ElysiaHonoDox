import { json } from './api'

export const settings = (name: string) => ({
  path: process.env.DB_PATH || `data/${name}.sqlite`,
  port: Number(process.env.PORT ?? (name === 'elysia' ? 3001 : 3002)),
  benchmark: process.env.BENCHMARK === '1'
})

export function createMetrics() {
  let timer: ReturnType<typeof setInterval> | undefined
  let start = 0
  let cpu = process.cpuUsage()
  let peak = process.memoryUsage()
  const sample = () => {
    const m = process.memoryUsage()
    for (const key of Object.keys(m) as (keyof typeof m)[]) peak[key] = Math.max(peak[key], m[key])
  }
  return {
    handle(action: string) {
      if (action === 'start') {
        if (timer) clearInterval(timer)
        peak = process.memoryUsage()
        cpu = process.cpuUsage()
        start = performance.now()
        timer = setInterval(sample, 100)
        return json({ started: true })
      }
      if (action === 'stop') {
        sample()
        if (timer) clearInterval(timer)
        timer = undefined
        const used = process.cpuUsage(cpu)
        return json({ elapsedMs: performance.now() - start, cpuMicroseconds: used, peakMemoryBytes: peak, endMemoryBytes: process.memoryUsage() })
      }
      return json({ error: 'Unknown action' }, 404)
    }
  }
}
