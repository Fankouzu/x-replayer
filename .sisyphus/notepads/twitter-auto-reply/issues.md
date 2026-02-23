## TypeScript Build Issues
- Encountered `TS2835: Relative import paths need explicit file extensions` when using `NodeNext` module resolution.
- `edit` tool behavior was inconsistent when trying to replace lines in `tsconfig.json`, resorted to `write` after `read`.
- `allowImportingTsExtensions` conflict with `noEmit: false` caused build failure initially.

