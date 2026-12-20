import { Elysia } from 'elysia'
import { pgHandle } from '../../shared/pg-api'

new Elysia()
  .get('/employees/report', ({ request }) => pgHandle(request, 'report'))
  .get('/employees', ({ request }) => pgHandle(request, 'list'))
  .get('/employees/:id', ({ request, params }) => pgHandle(request, 'get', params.id))
  .post('/employees', ({ request }) => pgHandle(request, 'create'), { parse: 'none' })
  .patch('/employees/:id', ({ request, params }) => pgHandle(request, 'patch', params.id), { parse: 'none' })
  .delete('/employees/:id', ({ request, params }) => pgHandle(request, 'delete', params.id))
  .listen({ hostname: '127.0.0.1', port: Number(process.env.PORT) })
console.log('ready')
