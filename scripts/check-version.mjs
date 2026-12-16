import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

export function checkVersion(
  root = fileURLToPath(new URL('../', import.meta.url)),
) {
  const read = (path) => readFileSync(resolve(root, path), 'utf8');
  const version = JSON.parse(read('package.json')).version;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(
    JSON.parse(read('src-tauri/tauri.conf.json')).version,
    version,
    'Tauri version differs',
  );
  const cargo = read('src-tauri/Cargo.toml')
    .split('[package]')[1]
    .split(/^\[/m)[0];
  assert.equal(
    cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1],
    version,
    'Cargo version differs',
  );
  assert.equal(
    read('src-tauri/Cargo.lock').match(
      /name = "bracketeer"\r?\nversion = "([^"]+)"/,
    )?.[1],
    version,
    'Cargo lock version differs',
  );
  return version;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const version = checkVersion();
  if (process.env.GITHUB_REF?.startsWith('refs/tags/'))
    assert.equal(process.env.GITHUB_REF_NAME, `v${version}`);
  console.log(version);
}
