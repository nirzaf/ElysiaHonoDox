import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export type Employee = { id: number; name: string; email: string; department: string; salary: number }
export type EmployeeInput = Omit<Employee, 'id'>

export function openEmployees(path: string, seed = false) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path, { create: true, strict: true })
  db.exec(`PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL, salary REAL NOT NULL CHECK(salary >= 0)
    )`)
  const create = db.query<Employee, [string, string, string, number]>(
    'INSERT INTO employees (name,email,department,salary) VALUES (?,?,?,?) RETURNING *')
  const get = db.query<Employee, [number]>('SELECT * FROM employees WHERE id = ?')
  const list = db.query<Employee, [number, number]>('SELECT * FROM employees ORDER BY id LIMIT ? OFFSET ?')
  const update = db.query<Employee, [string, string, string, number, number]>(
    'UPDATE employees SET name=?,email=?,department=?,salary=? WHERE id=? RETURNING *')
  const remove = db.query<Employee, [number]>('DELETE FROM employees WHERE id=? RETURNING id')
  if (seed) {
    db.transaction(() => {
      for (let i = 0; i < 100; i++) create.get('Seed ' + i, 'seed' + i + '@example.test', 'Engineering', 50000 + i)
    })()
  }
  return { db, create, get, list, update, remove }
}
