import 'package:employee_pg_serverpod_server/bench_route.dart';
import 'package:employee_pg_serverpod_server/src/generated/serverpod.dart';

Future<void> main(List<String> args) async {
  final pod = Serverpod(args);
  final route = EmployeeRoute();
  pod.webServer.addRoute(route, '/employees');
  pod.webServer.addRoute(route, '/employees/report');
  pod.webServer.addRoute(route, '/employees/:id');
  await pod.start();
  print('ready');
}
