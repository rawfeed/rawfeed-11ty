import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import * as tar from 'tar';
import { update } from '../../scripts/commands/update.mjs';

const project = JSON.parse(await fs.readFile(new URL('../../package.json', import.meta.url))).name;

async function fixture(t, { missingLock = false, maintenanceFiles = false } = {}) {
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'rawfeed-update-test-'));
  t.after(() => fs.rm(temporary, { recursive: true, force: true }));
  const root = path.join(temporary, 'root');
  const base = path.join(temporary, 'base');
  const release = path.join(temporary, 'release');
  async function write(dir, version, code) {
    await fs.mkdir(path.join(dir, 'scripts'), { recursive: true });
    await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ name: project, version }, null, 2));
    await fs.writeFile(path.join(dir, 'package-lock.json'),
      JSON.stringify({ name: project, version, lockfileVersion: 3, packages: { '': { name: project, version } } }, null, 2));
    await fs.writeFile(path.join(dir, 'scripts', 'example.txt'), code);
  }
  await write(base, '1.0.0', 'first\nline two\nline three\nline four\nlast\n');
  await write(root, '1.0.0', 'local\nline two\nline three\nline four\nlast\n');
  await write(release, '1.1.0', 'first\nline two\nline three\nline four\nremote\n');

  const layout = {
    'rawfeed-astro': ['_config/screen/home.ts', value => 'export default ' + value + ';\n'],
    'rawfeed-hugo': ['data/screen/home.yaml', value => value + '\n'],
    'rawfeed-11ty': ['src/_data/screen/home.yaml', value => value + '\n'],
  };
  const [config, format] = layout[project];
  for (const [dir, values] of [
    [base, { home: { title: 'Theme', remove: true } }],
    [root, { home: { title: 'My site' } }],
    [release, { home: { title: 'Theme', remove: true, extra: { echo: 'echo comand' } } }],
  ]) {
    const file = path.join(dir, config);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, format(JSON.stringify(values)));
  }
  if (missingLock) await fs.unlink(path.join(release, 'package-lock.json'));
  if (maintenanceFiles) {
    for (const [dir, text] of [[root, 'Local guide'], [release, 'Release guide']]) {
      await fs.mkdir(path.join(dir, 'docs/user-guide'), { recursive: true });
      await fs.writeFile(path.join(dir, 'docs/user-guide/02-commands.md'), text);
    }
    await fs.mkdir(path.join(release, 'tests'));
    await fs.writeFile(path.join(release, 'tests/release.test.mjs'), '// Release test');
  }
  const archive = path.join(temporary, 'release.tar.gz');
  await tar.c({ file: archive, cwd: temporary, gzip: true }, ['release']);
  const request = async url => url.endsWith('/latest')
    ? Response.json({ tag_name: 'v1.1.0' })
    : new Response(await fs.readFile(archive));
  return { root, base, request, config };
}

test('plans, merges code, retains a backup and handles a second run', async t => {
  const { root, config, ...options } = await fixture(t);
  const file = path.join(root, 'scripts/example.txt');
  await update({ ...options, root, dryRun: true });
  await assert.rejects(fs.stat(path.join(root, 'tmp')), { code: 'ENOENT' });
  assert.match(await fs.readFile(file, 'utf8'), /last/);
  await update({ ...options, root });
  assert.equal(await fs.readFile(file, 'utf8'), 'local\nline two\nline three\nline four\nremote\n');
  const updated = await fs.readFile(path.join(root, config), 'utf8');
  assert.match(updated, /My site/);
  assert.match(updated, /echo comand/);
  assert.doesNotMatch(updated, /remove/);
  const temporary = path.join(root, 'tmp');
  const backups = await fs.readdir(temporary);
  assert.equal(backups.length, 1);
  assert.match(await fs.readFile(path.join(temporary, backups[0], 'scripts/example.txt'), 'utf8'), /last/);
  await update({ ...options, root });
  assert.deepEqual(await fs.readdir(temporary), backups);
});

test('conflicting code changes leave the project untouched', async t => {
  const { root, ...options } = await fixture(t);
  const file = path.join(root, 'scripts/example.txt');
  await fs.writeFile(file, 'first\nline two\nline three\nline four\nconflict\n');
  await assert.rejects(update({ ...options, root }), /Cannot merge scripts\/example.txt/);
  assert.match(await fs.readFile(path.join(root, 'package.json'), 'utf8'), /1.0.0/);
  assert.match(await fs.readFile(file, 'utf8'), /conflict/);
  await assert.rejects(fs.stat(path.join(root, 'tmp')), { code: 'ENOENT' });
});

test('dependency installation failure keeps the original release and settings', async t => {
  const { root, config, ...options } = await fixture(t, { missingLock: true });
  const original = await fs.readFile(path.join(root, config));
  await assert.rejects(update({ ...options, root }), /npm ci failed/);
  assert.match(await fs.readFile(path.join(root, 'package.json'), 'utf8'), /1.0.0/);
  assert.deepEqual(await fs.readFile(path.join(root, config)), original);
  assert.deepEqual(await fs.readdir(path.join(root, 'tmp')), []);
});

test('a failed file replacement restores files already applied', async t => {
  const { root, config, ...options } = await fixture(t);
  const configBefore = await fs.readFile(path.join(root, config));
  const packageBefore = await fs.readFile(path.join(root, 'package.json'));
  const rename = fs.rename;
  t.mock.method(fs, 'rename', (from, to) => {
    if (to === path.join(root, 'scripts/example.txt')) {
      return Promise.reject(new Error('simulated replacement failure'));
    }
    return rename(from, to);
  });

  await assert.rejects(update({ ...options, root }), /simulated replacement failure/);
  assert.deepEqual(await fs.readFile(path.join(root, config)), configBefore);
  assert.deepEqual(await fs.readFile(path.join(root, 'package.json')), packageBefore);
});

test('updates an installed site missing maintenance files changed since the baseline', async t => {
  const { root, base, ...options } = await fixture(t, { maintenanceFiles: true });
  await fs.rm(path.join(root, 'docs'), { recursive: true });
  for (const file of ['docs/user-guide/02-commands.md', 'tests/release.test.mjs']) {
    const previous = path.join(base, file);
    await fs.mkdir(path.dirname(previous), { recursive: true });
    await fs.writeFile(previous, 'Previous release');
  }
  await update({ root, base, ...options, dryRun: true });
  await update({ root, base, ...options });
  assert.equal(JSON.parse(await fs.readFile(path.join(root, 'package.json'))).version, '1.1.0');
  for (const directory of ['docs', 'tests']) {
    await assert.rejects(fs.stat(path.join(root, directory)), { code: 'ENOENT' });
  }
});

test('ignores release documentation and tests while applying a code update', async t => {
  const { root, ...options } = await fixture(t, { maintenanceFiles: true });
  await update({ ...options, root, dryRun: true });
  await assert.rejects(fs.stat(path.join(root, 'tmp')), { code: 'ENOENT' });

  await update({ ...options, root });
  assert.equal(await fs.readFile(path.join(root, 'docs/user-guide/02-commands.md'), 'utf8'), 'Local guide');
  await assert.rejects(fs.stat(path.join(root, 'tests/release.test.mjs')), { code: 'ENOENT' });
  const [backup] = await fs.readdir(path.join(root, 'tmp'));
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'tmp', backup, 'changes.json'), 'utf8'));
  assert.ok(manifest.some(({ file }) => file === 'scripts/example.txt'));
  assert.ok(manifest.every(({ file }) => !/^(docs|tests)\//.test(file)));
});
