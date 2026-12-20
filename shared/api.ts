import { openEmployees, type EmployeeInput } from './database'

export type Operation = 'list' | 'get' | 'create' | 'put' | 'patch' | 'delete'
export const json = (data: unknown, status = 200) => Response.json(data, { status })
const fail = (message: string, status: number) => json({ error: message }, status)
const fields = ['name', 'email', 'department', 'salary'] as const

function validInput(value: unknown, partial: boolean): value is Partial<EmployeeInput> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj)
  if (!keys.length || keys.some(k => !fields.includes(k as typeof fields[number]))) return false
  if (!partial && fields.some(k => !(k in obj))) return false
  for (const k of keys) {
    const v = obj[k]
    if (k === 'salary') {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return false
    } else if (typeof v !== 'string' || !v.trim() || v.length > 254) return false
    else if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return false
  }
  return true
}

export function createApi(path: string, seed = false) {
  const store = openEmployees(path, seed)
  async function handle(request: Request, operation: Operation): Promise<Response> {
    const url = new URL(request.url)
    const id = Number(url.pathname.split('/').pop())
    if (operation !== 'list' && operation !== 'create' && (!Number.isSafeInteger(id) || id < 1))
      return fail('Invalid employee id', 400)
    try {
      if (operation === 'list') {
        const limit = Number(url.searchParams.get('limit') ?? 100)
        const offset = Number(url.searchParams.get('offset') ?? 0)
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000 || !Number.isSafeInteger(offset) || offset < 0)
          return fail('Invalid pagination', 400)
        return json(store.list.all(limit, offset))
      }
      if (operation === 'get') {
        const row = store.get.get(id)
        return row ? json(row) : fail('Employee not found', 404)
      }
      if (operation === 'delete') {
        return store.remove.get(id) ? new Response(null, { status: 204 }) : fail('Employee not found', 404)
      }
      let body: unknown
      try { body = await request.json() } catch { return fail('Invalid JSON', 400) }
      if (!validInput(body, operation === 'patch')) return fail('Invalid employee fields', 400)
      if (operation === 'create') {
        const b = body as EmployeeInput
        return json(store.create.get(b.name, b.email, b.department, b.salary), 201)
      }
      const existing = store.get.get(id)
      if (!existing) return fail('Employee not found', 404)
      const b = { ...existing, ...body }
      const row = store.update.get(b.name, b.email, b.department, b.salary, id)
      return row ? json(row) : fail('Employee not found', 404)
    } catch (error) {
      if (String(error).includes('UNIQUE constraint failed')) return fail('Email already exists', 409)
      console.error(error)
      return fail('Internal server error', 500)
    }
  }
  return { handle, close: () => store.db.close() }
}
