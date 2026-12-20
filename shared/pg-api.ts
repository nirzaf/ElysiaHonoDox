import { SQL } from 'bun'

const sql = new SQL(process.env.DATABASE_URL!, { max: 10 })
const json = (value: unknown, status = 200) => Response.json(value, { status })

export async function pgHandle(request: Request, op: string, id?: string) {
  try {
    if (op === 'report') {
      const rows = await sql`SELECT d.name, count(*)::int AS count, avg(e.salary)::float8 AS average
        FROM employees e JOIN departments d ON d.code=e.department
        WHERE e.email LIKE 'seed%' GROUP BY d.name ORDER BY d.name`
      return json(rows)
    }
    if (op === 'list') {
      return json(await sql`SELECT id, name, email, department, salary FROM employees ORDER BY id LIMIT 20`)
    }
    const key = Number(id)
    if (op !== 'create' && (!Number.isSafeInteger(key) || key < 1)) return json({ error: 'Invalid id' }, 400)
    if (op === 'get') {
      const rows = await sql`SELECT id, name, email, department, salary FROM employees WHERE id=${key}`
      return rows.length ? json(rows[0]) : json({ error: 'Not found' }, 404)
    }
    if (op === 'delete') {
      const rows = await sql`DELETE FROM employees WHERE id=${key} RETURNING id`
      return rows.length ? new Response(null, { status: 204 }) : json({ error: 'Not found' }, 404)
    }
    const body = await request.json() as Record<string, unknown>
    if (op === 'patch') {
      if (typeof body.salary !== 'number' || body.salary < 0) return json({ error: 'Invalid salary' }, 400)
      const rows = await sql`UPDATE employees SET salary=${body.salary} WHERE id=${key} RETURNING id, name, email, department, salary`
      return rows.length ? json(rows[0]) : json({ error: 'Not found' }, 404)
    }
    if (typeof body.name !== 'string' || typeof body.email !== 'string' ||
        typeof body.department !== 'string' || typeof body.salary !== 'number' || body.salary < 0)
      return json({ error: 'Invalid fields' }, 400)
    const rows = await sql`INSERT INTO employees (name,email,department,salary)
      VALUES (${body.name},${body.email},${body.department},${body.salary})
      RETURNING id, name, email, department, salary`
    return json(rows[0], 201)
  } catch (error) {
    console.error(error)
    return json({ error: 'Request failed' }, 500)
  }
}
