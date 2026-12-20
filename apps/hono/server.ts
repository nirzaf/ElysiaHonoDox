import { Hono } from 'hono'
import { createApi } from '../../shared/api'
import { createMetrics, settings } from '../../shared/runtime'

const config = settings('hono')
const api = createApi(config.path, config.benchmark)
const metrics = createMetrics()
const app = new Hono()
  .get('/employees', c => api.handle(c.req.raw, 'list'))
  .get('/employees/:id', c => api.handle(c.req.raw, 'get'))
  .post('/employees', c => api.handle(c.req.raw, 'create'))
  .put('/employees/:id', c => api.handle(c.req.raw, 'put'))
  .patch('/employees/:id', c => api.handle(c.req.raw, 'patch'))
  .delete('/employees/:id', c => api.handle(c.req.raw, 'delete'))
if (config.benchmark) app.get('/_bench/:action', c => metrics.handle(c.req.param('action')))
const server = Bun.serve({ port: config.port, hostname: '127.0.0.1', fetch: app.fetch })
console.log(JSON.stringify({ ready: true, port: server.port }))
