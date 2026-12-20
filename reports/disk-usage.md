# Disk usage

Sizes are MiB. Allocated bytes use Windows file allocation size or Unix allocated blocks. File identities are deduplicated within each measurement. Directory and filesystem metadata are excluded.

| Framework | Packages | Dependency logical MiB | Dependency allocated MiB | App source logical MiB | AOT logical MiB | AOT allocated MiB |
|---|---:|---:|---:|---:|---:|---:|
| hono | 1 | 0.68 | 1.22 | 0.02 | 73.36 | 73.36 |
| elysia | 17 | 3.60 | 5.78 | 0.02 | 82.72 | 82.72 |
| dox | 39 | 16.87 | 21.10 | 0.02 | 10.45 | 10.46 |

## Source installation including runtime

| Framework | Dependencies + app allocated MiB | Runtime allocated MiB | Total allocated MiB |
|---|---:|---:|---:|
| hono | 1.25 | 155.04 | 156.29 |
| elysia | 5.82 | 155.04 | 160.85 |
| dox | 21.12 | 621.04 | 642.16 |

## Runtime and tooling

- bunExecutable — 155.03 MiB logical, 155.04 MiB allocated.
- dartSdk — 618.51 MiB logical, 621.04 MiB allocated.

Bun dependencies include installed declared dependencies, optional dependencies and required peers. Optional peers and root development tools are excluded. Dart includes all packages in the app package configuration. Each framework is measured independently, so shared packages can appear in multiple rows. Package directories include their published documentation and tests.

AOT artifacts include the embedded Bun runtime for Elysia and Hono and the complete Dart executable plus native libraries for Dox. The source application column includes shared TypeScript code and root manifests for both Bun apps. Source installation totals count the full Dart SDK for dart run, including development tools. AOT totals need no separately installed SDK or Bun executable. Package caches outside the selected trees, build intermediates, databases and benchmark files are excluded. See [raw data](disk-usage.json) for package lists and unresolved dependencies.
