import 'dart:io';
import 'package:dox_core/dox_core.dart';
import 'package:postgres/postgres.dart';
import 'package:employee_pg_dart/store.dart';

late final EmployeeStore store;
class EmployeesRouter extends Router {
  @override
  void register() {
    Route.get('/employees', (DoxRequest r) => handle(r, 'GET', '/employees'));
    Route.get('/employees/report', (DoxRequest r) => handle(r, 'GET', '/employees/report'));
    Route.get('/employees/{id}', (DoxRequest r) => handle(r, 'GET', '/employees/${r.param['id']}'));
    Route.post('/employees', (DoxRequest r) => handle(r, 'POST', '/employees'));
    Route.patch('/employees/{id}', (DoxRequest r) => handle(r, 'PATCH', '/employees/${r.param['id']}'));
    Route.delete('/employees/{id}', (DoxRequest r) => handle(r, 'DELETE', '/employees/${r.param['id']}'));
  }
  Future<DoxResponse> handle(DoxRequest r, String method, String path) async {
    try {
      final (status, data) = await store.handle(method, path,
        method == 'POST' || method == 'PATCH' ? r.body : null);
      return response(data).statusCode(status);
    } catch (e) {
      stderr.writeln(e);
      return response({'error': 'Request failed'}).statusCode(500);
    }
  }
}
Future<void> main() async {
  final env = Platform.environment;
  final pool = Pool.withEndpoints(
    [Endpoint(host: '127.0.0.1', port: 55439, database: 'employee_bench',
      username: 'benchuser', password: '')],
    settings: const PoolSettings(maxConnectionCount: 10, sslMode: SslMode.disable));
  store = EmployeeStore((sql, params) async {
    final result = await pool.execute(Sql.named(sql), parameters: params);
    return result.map((row) => row.toColumnMap()).toList();
  });
  Dox().initialize(AppConfig(appKey: '0123456789abcdef0123456789abcdef',
    serverPort: int.parse(env['PORT']!), host: '127.0.0.1', totalIsolate: 1,
    routers: [EmployeesRouter()]));
  Dox().onServerStarted((_) => print('ready'));
  await Dox().startServer();
}
