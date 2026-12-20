"""Measure installed package trees and built artifacts without changing them."""
import ctypes
import json
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
WINDOWS = os.name == 'nt'

if WINDOWS:
    from ctypes import wintypes
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.CreateFileW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                                   wintypes.LPVOID, wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
    kernel.CreateFileW.restype = wintypes.HANDLE
    kernel.GetFileInformationByHandleEx.argtypes = [wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD]
    kernel.GetFileInformationByHandleEx.restype = wintypes.BOOL
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    class StandardInfo(ctypes.Structure):
        _fields_ = [('allocation', ctypes.c_longlong), ('end', ctypes.c_longlong),
                    ('links', wintypes.DWORD), ('delete_pending', ctypes.c_ubyte),
                    ('directory', ctypes.c_ubyte)]

def allocated(path, stat):
    if not WINDOWS:
        return getattr(stat, 'st_blocks', 0) * 512
    handle = kernel.CreateFileW(str(path), 0x80, 7, None, 3, 0x80, None)
    if handle == ctypes.c_void_p(-1).value:
        raise OSError(ctypes.get_last_error(), str(path))
    try:
        info = StandardInfo()
        if not kernel.GetFileInformationByHandleEx(handle, 1, ctypes.byref(info), ctypes.sizeof(info)):
            raise OSError(ctypes.get_last_error(), str(path))
        return info.allocation
    finally:
        kernel.CloseHandle(handle)

cache = {}
def file_info(path):
    path = path.resolve()
    if path not in cache:
        stat = path.stat()
        identity = (stat.st_dev, stat.st_ino) if stat.st_ino else str(path)
        cache[path] = (identity, stat.st_size, allocated(path, stat))
    return cache[path]

def files(path, excluded=frozenset()):
    if path.is_file():
        yield path
    elif path.is_dir():
        for directory, dirs, names in os.walk(path, followlinks=False):
            dirs[:] = [d for d in dirs if d not in excluded and not (Path(directory) / d).is_symlink()]
            for name in names:
                p = Path(directory) / name
                if p.is_file() and not p.is_symlink():
                    yield p

def measure(paths):
    seen = set()
    logical = disk = count = 0
    for path in paths:
        key, size, allocation = file_info(path)
        if key in seen:
            continue
        seen.add(key)
        logical += size
        disk += allocation
        count += 1
    return {'files': count, 'logicalBytes': logical, 'allocatedBytes': disk}

def resolve_package(name, start):
    for base in [start, *start.parents]:
        candidate = base / 'node_modules' / name
        if (candidate / 'package.json').is_file():
            return candidate.resolve()
    return None

def bun_packages(framework):
    start = ROOT / 'apps' / framework
    pending = [(framework, start)]
    found, missing = {}, set()
    while pending:
        name, parent = pending.pop()
        path = resolve_package(name, parent)
        if path is None:
            missing.add(name)
            continue
        if path in found:
            continue
        spec = json.loads((path / 'package.json').read_text(encoding='utf-8'))
        found[path] = spec['name'] + '@' + spec['version']
        deps = set(spec.get('dependencies', {})) | set(spec.get('optionalDependencies', {}))
        for peer in spec.get('peerDependencies', {}):
            if not spec.get('peerDependenciesMeta', {}).get(peer, {}).get('optional', False):
                deps.add(peer)
        pending.extend((dep, path) for dep in deps)
    return found, sorted(missing)

def package_files(paths):
    for p in paths:
        yield from files(p, {'node_modules', '.git'})

def dart_packages():
    config = json.loads((ROOT / 'apps/dox/.dart_tool/package_config.json').read_text(encoding='utf-8'))
    found = {}
    for pkg in config['packages']:
        if pkg['name'] == 'employee_dox':
            continue
        uri = urlparse(pkg['rootUri'])
        if uri.scheme != 'file':
            continue
        path = unquote(uri.path)
        if WINDOWS and path.startswith('/'):
            path = path[1:]
        p = Path(path)
        found[p] = pkg['name']
    return found

def main():
    report = {}
    for framework in ('elysia', 'hono'):
        packages, missing = bun_packages(framework)
        report[framework] = {
            'packages': list(packages.values()), 'unresolved': missing,
            'dependencies': measure(package_files(packages)),
            'app': measure([ROOT / f'apps/{framework}/server.ts', ROOT / f'apps/{framework}/package.json',
                            ROOT / 'package.json', ROOT / 'bun.lock', ROOT / 'tsconfig.json',
                            *files(ROOT / 'shared')]),
            'aot': measure(files(ROOT / f'dist/aot/{framework}{".exe" if WINDOWS else ""}'))
        }
    packages = dart_packages()
    report['dox'] = {
        'packages': sorted(packages.values()), 'unresolved': [],
        'dependencies': measure(package_files(packages)),
        'app': measure([*files(ROOT / 'apps/dox/bin'), ROOT / 'apps/dox/pubspec.yaml', ROOT / 'apps/dox/pubspec.lock']),
        'aot': measure(files(ROOT / 'apps/dox/build/cli/bundle'))
    }
    bun = os.environ.get('BUN_PATH')
    if not bun:
        import shutil
        bun = shutil.which('bun')
        if WINDOWS and bun and Path(bun).suffix.lower() in ('.ps1', '.cmd', ''):
            candidate = Path(bun).parent / 'node_modules/bun/bin/bun.exe'
            if candidate.exists():
                bun = str(candidate)
    tooling = {}
    if bun and Path(bun).is_file():
        tooling['bunExecutable'] = measure([Path(bun)])
    dart = Path(os.environ.get('DART_PATH', ROOT / '.tools/dart-sdk/bin' / ('dart.exe' if WINDOWS else 'dart')))
    if dart.is_file():
        tooling['dartSdk'] = measure(files(dart.parent.parent))
    report['tooling'] = tooling
    out = ROOT / 'reports/disk-usage.json'
    out.write_text(json.dumps(report, indent=2), encoding='utf-8')
    mib = lambda n: f'{n / 1048576:.2f}'
    lines = ['# Disk usage', '',
             'Sizes are MiB. Allocated bytes use Windows file allocation size or Unix allocated blocks. File identities are deduplicated within each measurement. Directory and filesystem metadata are excluded.', '',
             '| Framework | Packages | Dependency logical MiB | Dependency allocated MiB | App source logical MiB | AOT logical MiB | AOT allocated MiB |',
             '|---|---:|---:|---:|---:|---:|---:|']
    for framework in ('hono', 'elysia', 'dox'):
        r = report[framework]
        lines.append(f"| {framework} | {len(r['packages'])} | {mib(r['dependencies']['logicalBytes'])} | {mib(r['dependencies']['allocatedBytes'])} | {mib(r['app']['logicalBytes'])} | {mib(r['aot']['logicalBytes'])} | {mib(r['aot']['allocatedBytes'])} |")
    lines += ['', '## Source installation including runtime', '',
              '| Framework | Dependencies + app allocated MiB | Runtime allocated MiB | Total allocated MiB |',
              '|---|---:|---:|---:|']
    for framework in ('hono', 'elysia', 'dox'):
        r = report[framework]
        runtime = tooling.get('dartSdk' if framework == 'dox' else 'bunExecutable')
        subtotal = r['dependencies']['allocatedBytes'] + r['app']['allocatedBytes']
        lines.append(f"| {framework} | {mib(subtotal)} | {mib(runtime['allocatedBytes']) if runtime else 'N/A'} | {mib(subtotal + runtime['allocatedBytes']) if runtime else 'N/A'} |")
    lines += ['', '## Runtime and tooling', '']
    for name, size in tooling.items():
        lines.append(f"- {name} — {mib(size['logicalBytes'])} MiB logical, {mib(size['allocatedBytes'])} MiB allocated.")
    lines += ['', 'Bun dependencies include installed declared dependencies, optional dependencies and required peers. Optional peers and root development tools are excluded. Dart includes all packages in the app package configuration. Each framework is measured independently, so shared packages can appear in multiple rows. Package directories include their published documentation and tests.', '',
              'AOT artifacts include the embedded Bun runtime for Elysia and Hono and the complete Dart executable plus native libraries for Dox. The source application column includes shared TypeScript code and root manifests for both Bun apps. Source installation totals count the full Dart SDK for dart run, including development tools. AOT totals need no separately installed SDK or Bun executable. Package caches outside the selected trees, build intermediates, databases and benchmark files are excluded. See [raw data](disk-usage.json) for package lists and unresolved dependencies.', '']
    (ROOT / 'reports/disk-usage.md').write_text('\n'.join(lines), encoding='utf-8')

if __name__ == '__main__':
    main()
