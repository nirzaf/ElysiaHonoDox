import 'dart:convert';
import 'dart:io';
import 'package:dart_frog/dart_frog.dart';
import 'package:postgres/postgres.dart';
import 'store.dart';

final pool = Pool.withEndpoints(
  [Endpoint(host: '127.0.0.1', port: 55439, database: 'employee_bench',
    username: 'benchuser', password: '')],
  settings: const PoolSettings(maxConnectionCount: 10, sslMode: SslMode.disable));
final store = EmployeeStore((sql, params) async {
  final result = await pool.execute(Sql.named(sql), parameters: params);
  return result.map((row) => row.toColumnMap()).toList();
});
Future<Response> handle(RequestContext context) async {
  try {
    final request = context.request;
    final body = request.method == HttpMethod.post || request.method == HttpMethod.patch
      ? await request.json() : null;
    final (status, data) = await store.handle(request.method.value, request.uri.path, body);
    return Response(statusCode: status, body: data == null ? null : jsonEncode(data),
      headers: {'content-type': 'application/json'});
  } catch (e) {
    stderr.writeln(e);
    return Response.json(statusCode: 500, body: {'error': 'Request failed'});
  }
}
