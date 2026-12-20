import { Hono } from 'hono'
import { pgHandle } from '../../shared/pg-api'

const app = new Hono()
  .get('/employees/report', c => pgHandle(c.req.raw, 'report'))
  .get('/employees', c => pgHandle(c.req.raw, 'list'))
  .get('/employees/:id', c => pgHandle(c.req.raw, 'get', c.req.param('id')))
  .post('/employees', c => pgHandle(c.req.raw, 'create'))
  .patch('/employees/:id', c => pgHandle(c.req.raw, 'patch', c.req.param('id')))
  .delete('/employees/:id', c => pgHandle(c.req.raw, 'delete', c.req.param('id')))
Bun.serve({ hostname: '127.0.0.1', port: Number(process.env.PORT), fetch: app.fetch })
console.log('ready')
