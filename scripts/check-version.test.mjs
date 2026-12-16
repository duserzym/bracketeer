import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { checkVersion } from './check-version.mjs';

function fixture(check) {
  const root = mkdtempSync(join(tmpdir(), 'release-version-'));
  try {
    mkdirSync(join(root, 'src-tauri'));
    for (const path of ['package.json', 'src-tauri/tauri.conf.json'])
      writeFileSync(join(root, path), JSON.stringify({ version: '1.2.3' }));
    writeFileSync(
      join(root, 'src-tauri/Cargo.toml'),
      '[package]\nname = "bracketeer"\nversion = "1.2.3"\n',
    );
    writeFileSync(
      join(root, 'src-tauri/Cargo.lock'),
      '[[package]]\nname = "bracketeer"\nversion = "1.2.3"\n',
    );
    check(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('checks matching version copies and rejects every out-of-date copy', () => {
  fixture((root) => assert.equal(checkVersion(root), '1.2.3'));
  for (const path of [
    'package.json',
    'src-tauri/tauri.conf.json',
    'src-tauri/Cargo.toml',
    'src-tauri/Cargo.lock',
  ]) {
    fixture((root) => {
      writeFileSync(
        join(root, path),
        path.endsWith('.json')
          ? '{"version":"9.9.9"}'
          : '[package]\nname = "bracketeer"\nversion = "9.9.9"\n',
      );
      assert.throws(() => checkVersion(root));
    });
  }
});
