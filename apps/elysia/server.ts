import { Elysia } from 'elysia'
import { createApi } from '../../shared/api'
import { createMetrics, settings } from '../../shared/runtime'

const config = settings('elysia')
const api = createApi(config.path, config.benchmark)
const metrics = createMetrics()
const app = new Elysia()
  .get('/employees', ({ request }) => api.handle(request, 'list'))
  .get('/employees/:id', ({ request }) => api.handle(request, 'get'))
  .post('/employees', ({ request }) => api.handle(request, 'create'), { parse: 'none' })
  .put('/employees/:id', ({ request }) => api.handle(request, 'put'), { parse: 'none' })
  .patch('/employees/:id', ({ request }) => api.handle(request, 'patch'), { parse: 'none' })
  .delete('/employees/:id', ({ request }) => api.handle(request, 'delete'))
if (config.benchmark) app.get('/_bench/:action', ({ params }) => metrics.handle(params.action))
app.listen({ port: config.port, hostname: '127.0.0.1' })
console.log(JSON.stringify({ ready: true, port: app.server?.port }))
