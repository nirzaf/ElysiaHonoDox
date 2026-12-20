"""Render GitHub Actions job and step timings from a jobs API response."""
import json
import sys
from datetime import datetime
from pathlib import Path

def seconds(start, end):
    if not start or not end:
        return None
    return round((datetime.fromisoformat(end.replace('Z', '+00:00')) -
                  datetime.fromisoformat(start.replace('Z', '+00:00'))).total_seconds())

def main():
    raw = sys.stdin.read() if sys.argv[1] == '-' else Path(sys.argv[1]).read_text(encoding='utf-8-sig')
    data = json.loads(raw.lstrip('\ufeff'))
    run_url = sys.argv[2]
    lines = ['# GitHub Actions timings', '', f'[Workflow run]({run_url})', '',
             '| Framework | Result | Job s | Tool setup s | Dependency install s | Static checks s | Source tests s | AOT build s | AOT tests s | Artifact upload s |',
             '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for job in data['jobs']:
        steps = {s['name']: seconds(s.get('started_at'), s.get('completed_at')) for s in job['steps'] if s.get('conclusion') != 'skipped'}
        def value(name):
            n = steps.get(name)
            return str(n) if n is not None else '—'
        install = sum(steps.get(n) or 0 for n in ('Install Bun dependencies', 'Install Dart dependencies'))
        setup = sum(steps.get(n) or 0 for n in ('Set up Node.js', 'Set up Bun', 'Set up Dart'))
        upload = steps.get('Deliver Bun artifact') if job['name'] != 'dox' else steps.get('Deliver Dox artifact')
        duration = seconds(job.get('started_at'), job.get('completed_at'))
        lines.append(f"| {job['name']} | {job['conclusion']} | {duration if duration is not None else '—'} | {setup} | {install} | {value('Static checks')} | {value('Source CRUD tests')} | {value('Build AOT')} | {value('AOT CRUD tests')} | {upload if upload is not None else '—'} |")
    lines += ['', 'Job time includes runner setup, checkout and all steps. Step times use GitHub timestamps rounded to seconds. Jobs run in parallel. Artifact upload delivers downloadable builds; no production deployment is configured.', '']
    Path('reports/ci-timings.md').write_text('\n'.join(lines), encoding='utf-8')

if __name__ == '__main__':
    main()
