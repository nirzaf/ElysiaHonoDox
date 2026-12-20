typedef Query = Future<List<Map<String, dynamic>>> Function(
  String sql, Map<String, dynamic> parameters);

class EmployeeStore {
  EmployeeStore(this.query);
  final Query query;

  Future<(int, Object?)> handle(String method, String path, Object? input) async {
    final parts = path.split('/').where((s) => s.isNotEmpty).toList();
    final id = parts.length > 1 ? int.tryParse(parts[1]) : null;
    const columns = 'id, name, email, department, salary';
    if (method == 'GET' && parts.length == 2 && parts[1] == 'report') {
      return (200, await query('''SELECT d.name, count(*)::int AS count,
        avg(e.salary)::float8 AS average FROM employees e
        JOIN departments d ON d.code=e.department WHERE e.email LIKE 'seed%'
        GROUP BY d.name ORDER BY d.name''', {}));
    }
    if (method == 'GET' && parts.length == 1) {
      return (200, await query('SELECT $columns FROM employees ORDER BY id LIMIT 20', {}));
    }
    if (method != 'POST' && (id == null || id < 1)) {
      return (400, {'error': 'Invalid id'});
    }
    if (method == 'GET') {
      final rows = await query('SELECT $columns FROM employees WHERE id=@id', {'id': id});
      return rows.isEmpty ? (404, {'error': 'Not found'}) : (200, rows.first);
    }
    if (method == 'DELETE') {
      final rows = await query('DELETE FROM employees WHERE id=@id RETURNING id', {'id': id});
      return rows.isEmpty ? (404, {'error': 'Not found'}) : (204, null);
    }
    if (input is! Map) return (400, {'error': 'Invalid fields'});
    if (method == 'PATCH') {
      final salary = input['salary'];
      if (salary is! num || salary < 0) return (400, {'error': 'Invalid salary'});
      final rows = await query('UPDATE employees SET salary=@salary WHERE id=@id RETURNING $columns',
        {'salary': salary, 'id': id});
      return rows.isEmpty ? (404, {'error': 'Not found'}) : (200, rows.first);
    }
    if (input['name'] is! String || input['email'] is! String ||
        input['department'] is! String || input['salary'] is! num ||
        (input['salary'] as num) < 0) return (400, {'error': 'Invalid fields'});
    final rows = await query('''INSERT INTO employees (name,email,department,salary)
      VALUES (@name,@email,@department,@salary) RETURNING $columns''',
      Map<String, dynamic>.from(input));
    return (201, rows.first);
  }
}
