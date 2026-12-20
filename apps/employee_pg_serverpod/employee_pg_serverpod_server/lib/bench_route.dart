import 'dart:convert';
import 'dart:io';
import 'package:serverpod/serverpod.dart';
import 'src/store.dart';

class EmployeeRoute extends Route {
  EmployeeRoute() : super(methods: {Method.get, Method.post, Method.patch, Method.delete});

  @override
  Future<Result> handleCall(Session session, Request request) async {
    try {
      final store = EmployeeStore((sql, parameters) async {
        final result = await session.db.unsafeQuery(sql,
          parameters: QueryParameters.named(parameters));
        return result.map((row) => row.toColumnMap()).toList();
      });
      final method = request.method.name.toUpperCase();
      final input = method == 'POST' || method == 'PATCH'
        ? jsonDecode(await request.readAsString()) : null;
      final (status, data) = await store.handle(method, request.url.path, input);
      if (status == 204) return Response.noContent();
      return Response(status, body: Body.fromString(jsonEncode(data), mimeType: MimeType.json));
    } catch (e) {
      stderr.writeln(e);
      return Response.internalServerError();
    }
  }
}
