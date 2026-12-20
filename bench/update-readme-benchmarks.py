"""Refresh the benchmark and CI sections of README.md from saved reports."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8-sig'))

def replace_section(text, name, content):
    start, end = f'<!-- {name}:start -->', f'<!-- {name}:end -->'
    before, remainder = text.split(start, 1)
    _, after = remainder.split(end, 1)
    return before + start + '\n' + content.strip() + '\n' + end + after

def mib(value):
    return 'N/A' if value is None else f'{value / 1048576:.1f}'

def main():
    lines = [
        '### Employee CRUD performance', '',
        'Windows x64, AMD EPYC 7763, 4 logical CPUs, 16 GiB RAM. Bun 1.5.0, Dart 3.14.4 and Dox 3.2.20. Each trial targets 28 seconds after 2 seconds of warmup. One trial per configuration.', '',
        'Workers repeat create, read, patch, list 20 and delete over HTTP. Each trial uses a fresh file-backed SQLite database with 100 seeded rows, WAL and synchronous=NORMAL. Dox uses its native HTTP server with one Dart serving isolate and direct prepared SQLite statements. Bun apps use bun:sqlite. The load generator runs on the same machine.', '',
        '| Mode | Framework | Workers | Requests | req/s | Mean ms | p50 ms | p95 ms | p99 ms | Max ms | Peak RSS MiB | Heap MiB | External MiB | CPU s | Errors |',
        '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'
    ]
    operations = []
    total = errors = 0
    for mode in ('source', 'aot'):
        report = read(f'reports/dox/{mode}/benchmark.json')
        for r in report['results']:
            h, m = r['overall'], r['server']['peakMemoryBytes']
            cpu = r['server']['cpuMicroseconds']
            cpu_s = f"{(cpu['user'] + cpu['system']) / 1e6:.2f}" if cpu else 'N/A'
            total += h['count']
            errors += h['errors']
            lines.append(f"| {mode} | {r['framework']} | {r['concurrency']} | {h['count']:,} | {r['requestsPerSecond']:,.1f} | {h['meanMs']:.2f} | {h['p50Ms']:.1f} | {h['p95Ms']:.1f} | {h['p99Ms']:.1f} | {h['maxMs']:.2f} | {mib(m['rss'])} | {mib(m.get('heapUsed'))} | {mib(m.get('external'))} | {cpu_s} | {h['errors']} |")
            for op, v in r['byOperation'].items():
                operations.append(f"| {mode} | {r['framework']} | {r['concurrency']} | {r['trial']} | {op} | {v['count']:,} | {v['errors']} | {v['meanMs']:.2f} | {v['p50Ms']:.1f} | {v['p95Ms']:.1f} | {v['p99Ms']:.1f} |")
    lines += ['', f'**{total:,} measured requests, {errors} errors.** RSS is sampled every 100 ms. Dox heap and external memory are unavailable. AOT uses Bun experimental machine-code compilation or Dart AOT. Results can vary with shared CPU, OS caching and runtime warmup.', '',
              '[Combined report](reports/dox/comparison.md) · [Source detail](reports/dox/source/benchmark.md) · [AOT detail](reports/dox/aot/benchmark.md) · [Source JSON](reports/dox/source/benchmark.json) · [AOT JSON](reports/dox/aot/benchmark.json)', '',
              '<details><summary>Per-operation latency</summary>', '',
              '| Mode | Framework | Workers | Trial | Operation | Requests | Errors | Mean ms | p50 ms | p95 ms | p99 ms |',
              '|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|', *operations, '', '</details>', '',
              '### Earlier Bun-only trials', '',
              'These earlier runs used the same CRUD workload on Bun 1.5.0 and are separate from the three-framework run above.', '',
              '| Mode | Framework | Workers | req/s | Peak RSS MiB | p95 ms | Errors |',
              '|---|---|---:|---:|---:|---:|---:|']
    for mode, path in [('source', 'reports/benchmark.json'), ('aot', 'reports/aot/benchmark.json')]:
        for r in read(path)['results']:
            lines.append(f"| {mode} | {r['framework']} | {r['concurrency']} | {r['requestsPerSecond']:,.1f} | {mib(r['server']['peakMemoryBytes']['rss'])} | {r['overall']['p95Ms']:.1f} | {r['overall']['errors']} |")
    lines += ['', '[Earlier source report](reports/benchmark.md) · [Earlier AOT report](reports/aot/benchmark.md) · [Earlier mode comparison](reports/aot-vs-source.md)', '',
              '### Disk usage', '',
              'Windows allocated file bytes, measured independently per framework. Source installation includes the Bun executable or the full Dart SDK. AOT bundles include their runtime and native libraries.', '',
              '| Framework | Packages | Dependencies MiB | Source + runtime + dependencies MiB | AOT bundle MiB |',
              '|---|---:|---:|---:|---:|']
    disk = read('reports/disk-usage.json')
    for fw in ('hono', 'elysia', 'dox'):
        r = disk[fw]
        runtime = disk['tooling']['dartSdk' if fw == 'dox' else 'bunExecutable']['allocatedBytes']
        total = runtime + r['dependencies']['allocatedBytes'] + r['app']['allocatedBytes']
        lines.append(f"| {fw} | {len(r['packages'])} | {r['dependencies']['allocatedBytes'] / 1048576:.2f} | {total / 1048576:.2f} | {r['aot']['allocatedBytes'] / 1048576:.2f} |")
    lines += ['', '[Disk measurement method](reports/disk-usage.md) · [Raw disk data](reports/disk-usage.json)', '']
    path = ROOT / 'README.md'
    text = replace_section(path.read_text(encoding='utf-8'), 'benchmarks', '\n'.join(lines))
    ci = ROOT / 'reports/ci-timings.md'
    if ci.exists():
        timing = ci.read_text(encoding='utf-8').replace('# GitHub Actions timings', '### Latest recorded Actions run')
        timing = timing.replace('[Workflow run]', '[Workflow run]')
        text = replace_section(text, 'ci', timing)
    path.write_text(text, encoding='utf-8')
    print('Updated README.md')

if __name__ == '__main__':
    main()
