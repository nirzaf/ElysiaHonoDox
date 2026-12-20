import 'dart:async';
import 'dart:convert';
import 'dart:ffi';
import 'dart:io';
import 'dart:math';

import 'package:dox_core/dox_core.dart';
import 'package:ffi/ffi.dart';
import 'package:sqlite3/sqlite3.dart';

final env = Platform.environment;
late final Employees employees;
final metrics = Metrics();

class Employees {
  late final Database db;
  late final PreparedStatement create, get, list, update, remove;

  Employees(String path, bool seed) {
    if (path != ':memory:') File(path).parent.createSync(recursive: true);
    db = sqlite3.open(path);
    db.execute('PRAGMA journal_mode=WAL');
    db.execute('PRAGMA busy_timeout=5000');
    db.execute('PRAGMA synchronous=NORMAL');
    db.execute('''CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL, salary REAL NOT NULL CHECK(salary >= 0))''');
    create = db.prepare('INSERT INTO employees (name,email,department,salary) VALUES (?,?,?,?) RETURNING *');
    get = db.prepare('SELECT * FROM employees WHERE id=?');
    list = db.prepare('SELECT * FROM employees ORDER BY id LIMIT ? OFFSET ?');
    update = db.prepare('UPDATE employees SET name=?,email=?,department=?,salary=? WHERE id=? RETURNING *');
    remove = db.prepare('DELETE FROM employees WHERE id=? RETURNING id');
    if (seed) {
      db.execute('BEGIN');
      for (var i = 0; i < 100; i++) {
        create.select(['Seed $i', 'seed$i@example.test', 'Engineering', 50000 + i]);
      }
      db.execute('COMMIT');
    }
  }

  Map<String, dynamic>? one(PreparedStatement statement, List<Object?> args) {
    final rows = statement.select(args);
    return rows.isEmpty ? null : Map<String, dynamic>.from(rows.first);
  }
}

DoxResponse answer(Object? body, [int status = 200]) => response(body).statusCode(status);
DoxResponse fail(String message, int status) => answer({'error': message}, status);
const fields = ['name', 'email', 'department', 'salary'];
final emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

bool validInput(Map<String, dynamic> body, bool partial) {
  if (body.isEmpty || body.keys.any((k) => !fields.contains(k))) return false;
  if (!partial && fields.any((k) => !body.containsKey(k))) return false;
  for (final entry in body.entries) {
    final v = entry.value;
    if (entry.key == 'salary') {
      if (v is! num || !v.isFinite || v < 0) return false;
    } else {
      if (v is! String || v.trim().isEmpty || v.length > 254) return false;
      if (entry.key == 'email' && !emailPattern.hasMatch(v)) return false;
    }
  }
  return true;
}

class EmployeeRouter extends Router {
  @override
  void register() {
    Route.get('/employees', (DoxRequest r) => handle(r, 'list'));
    Route.get('/employees/{id}', (DoxRequest r) => handle(r, 'get'));
    Route.post('/employees', (DoxRequest r) => handle(r, 'create'));
    Route.put('/employees/{id}', (DoxRequest r) => handle(r, 'put'));
    Route.patch('/employees/{id}', (DoxRequest r) => handle(r, 'patch'));
    Route.delete('/employees/{id}', (DoxRequest r) => handle(r, 'delete'));
    if (env['BENCHMARK'] == '1') {
      Route.get('/_bench/{action}', (DoxRequest r) => metrics.handle(r.param['action'].toString()));
    }
  }

  DoxResponse handle(DoxRequest r, String op) {
    final id = int.tryParse(r.param['id']?.toString() ?? '');
    if (op != 'list' && op != 'create' && (id == null || id < 1)) {
      return fail('Invalid employee id', 400);
    }
    try {
      if (op == 'list') {
        final limit = int.tryParse(r.query['limit']?.toString() ?? '100');
        final offset = int.tryParse(r.query['offset']?.toString() ?? '0');
        if (limit == null || limit < 1 || limit > 1000 || offset == null || offset < 0) {
          return fail('Invalid pagination', 400);
        }
        return answer(employees.list.select([limit, offset]).map((r) => Map<String, dynamic>.from(r)).toList());
      }
      if (op == 'get') {
        final row = employees.one(employees.get, [id]);
        return row == null ? fail('Employee not found', 404) : answer(row);
      }
      if (op == 'delete') {
        return employees.one(employees.remove, [id]) == null
          ? fail('Employee not found', 404) : answer('', 204);
      }
      Map<String, dynamic> body;
      try {
        body = r.body;
      } catch (_) {
        return fail('Invalid JSON', 400);
      }
      if (!validInput(body, op == 'patch')) return fail('Invalid employee fields', 400);
      if (op == 'create') {
        return answer(employees.one(employees.create, [body['name'], body['email'], body['department'], body['salary']]), 201);
      }
      final existing = employees.one(employees.get, [id]);
      if (existing == null) return fail('Employee not found', 404);
      final b = {...existing, ...body};
      return answer(employees.one(employees.update, [b['name'], b['email'], b['department'], b['salary'], id]));
    } on SqliteException catch (e) {
      if (e.message.contains('UNIQUE constraint failed')) return fail('Email already exists', 409);
      stderr.writeln(e);
      return fail('Internal server error', 500);
    }
  }
}

// Windows process CPU time in 100 ns units. Other platforms report it as unavailable.
class WindowsCpu {
  late final Pointer<Void> Function() current;
  late final int Function(Pointer<Void>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>) times;
  late final Pointer<Uint64> values;
  WindowsCpu() {
    final lib = DynamicLibrary.open('kernel32.dll');
    current = lib.lookupFunction<Pointer<Void> Function(), Pointer<Void> Function()>('GetCurrentProcess');
    times = lib.lookupFunction<
      Int32 Function(Pointer<Void>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>),
      int Function(Pointer<Void>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>, Pointer<Uint64>)
    >('GetProcessTimes');
    values = calloc<Uint64>(4);
  }
  List<int> read() {
    if (times(current(), values, values + 1, values + 2, values + 3) == 0) return [0, 0];
    return [values[3] ~/ 10, values[2] ~/ 10];
  }
}

class Metrics {
  final cpu = Platform.isWindows ? WindowsCpu() : null;
  final watch = Stopwatch();
  Timer? timer;
  List<int>? initialCpu;
  int peak = 0;
  void sample() { peak = max(peak, ProcessInfo.currentRss); }
  DoxResponse handle(String action) {
    if (action == 'start') {
      timer?.cancel();
      peak = ProcessInfo.currentRss;
      initialCpu = cpu?.read();
      watch..reset()..start();
      timer = Timer.periodic(const Duration(milliseconds: 100), (_) => sample());
      return answer({'started': true});
    }
    if (action == 'stop') {
      sample();
      timer?.cancel();
      watch.stop();
      final end = cpu?.read();
      return answer({
        'elapsedMs': watch.elapsedMicroseconds / 1000,
        'cpuMicroseconds': end == null || initialCpu == null ? null : {
          'user': end[0] - initialCpu![0], 'system': end[1] - initialCpu![1]
        },
        'peakMemoryBytes': {'rss': peak, 'heapUsed': null, 'external': null},
        'endMemoryBytes': {'rss': ProcessInfo.currentRss}
      });
    }
    return fail('Unknown action', 404);
  }
}

Future<void> main() async {
  employees = Employees(env['DB_PATH'] ?? 'data/dox.sqlite', env['BENCHMARK'] == '1');
  final random = Random.secure();
  final key = env['APP_KEY'] ?? List.generate(32, (_) => random.nextInt(16).toRadixString(16)).join();
  Dox().initialize(AppConfig(
    appKey: key, serverPort: int.tryParse(env['PORT'] ?? '3003') ?? 3003,
    host: '127.0.0.1', totalIsolate: 1, routers: [EmployeeRouter()],
  ));
  Dox().onServerStarted((url) => print(jsonEncode({'ready': true, 'port': url.port})));
  await Dox().startServer();
}
