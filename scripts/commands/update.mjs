import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import * as tar from 'tar';
import { isConfig, mergeConfig } from '../lib/update-config.mjs';

const project = 'rawfeed-11ty';
const repository = 'https://api.github.com/repos/rawfeed/' + project;
const tagArchive = tag => 'https://codeload.github.com/rawfeed/' + project + '/tar.gz/refs/tags/' + tag;
const versionPattern = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const managed = /^(?:package(?:-lock)?\.json$|(?:scripts|docs|tests)\/|\.eleventy\.js$|src\/(?:_(?:includes|layouts)\/|(?:scripts|styles|lib|templates)\/|assets\/(?:fonts|icons|vendors)\/|[^\/]+\.(?:mjs|js)$))/;

async function stat(file) {
  return fs.lstat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
}

async function safePath(root, relative) {
  let current = root;
  const parts = relative.split('/');
  for (const [index, part] of parts.entries()) {
    if (!part || part === '.' || part === '..' || /[:\\]/.test(part)) {
      throw new Error('Invalid project path: ' + relative);
    }
    current = path.join(current, part);
    const info = await stat(current);
    if (info && (index === parts.length - 1 ? !info.isFile() : !info.isDirectory())) {
      throw new Error('Expected a regular file path: ' + relative);
    }
  }
  return current;
}

async function read(root, relative) {
  const file = await safePath(root, relative);
  return stat(file).then(info => info ? fs.readFile(file) : null);
}

async function manifest(root) {
  const data = await read(root, 'package.json');
  if (!data) throw new Error('package.json is missing');
  const pkg = JSON.parse(data);
  if (pkg.name !== project || !versionPattern.test(pkg.version)) {
    throw new Error('Unexpected project or version in ' + root);
  }
  return pkg;
}

function compare(left, right) {
  const a = versionPattern.exec(left).slice(1).map(BigInt);
  const b = versionPattern.exec(right).slice(1).map(BigInt);
  const different = a.findIndex((part, i) => part !== b[i]);
  if (different === -1) return 0;
  return a[different] > b[different] ? 1 : -1;
}

async function list(root, directory = '') {
  const files = [];
  const entries = await fs.readdir(path.join(root, directory), { withFileTypes: true });
  for (const entry of entries) {
    const file = directory ? directory + '/' + entry.name : entry.name;
    if (entry.isDirectory() && !['.git', 'node_modules', 'tmp'].includes(entry.name)) {
      files.push(...await list(root, file));
    } else if (managed.test(file) || isConfig(file)) {
      if (!entry.isFile() && !entry.isDirectory() && !entry.isSymbolicLink()) {
        throw new Error('Unsupported source entry: ' + file);
      }
      if (!entry.isDirectory() && entry.isFile()) files.push(file);
      if (entry.isSymbolicLink() && (managed.test(file) || isConfig(file))) {
        throw new Error('Symbolic link in source: ' + file);
      }
    }
  }
  return files;
}

async function source(url, directory, request) {
  await fs.mkdir(directory);
  const archive = path.join(directory, 'source.tar.gz');
  const response = await request(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok || !response.body) throw new Error('Download failed (' + response.status + '): ' + url);
  const finalUrl = new URL(response.url || url);
  if (finalUrl.protocol !== 'https:' || !['codeload.github.com', 'api.github.com', 'github.com'].includes(finalUrl.hostname)) {
    throw new Error('Unexpected archive host: ' + finalUrl.hostname);
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));
  let prefix;
  let rejected;
  const seen = new Set();
  await tar.t({ file: archive, strict: true, onReadEntry(entry) {
    const segments = entry.path.replace(/\/$/, '').split('/');
    prefix ??= segments[0];
    if (segments.some(segment => !segment || segment === '.' || segment === '..' || /[:\\]/.test(segment)) ||
        segments[0] !== prefix || !['File', 'Directory'].includes(entry.type) ||
        (segments.length === 1 && entry.type !== 'Directory') || seen.has(segments.join('/'))) {
      rejected ??= entry.path;
    }
    seen.add(segments.join('/'));
  } });
  if (rejected !== undefined) throw new Error('Unsafe release archive entry: ' + rejected);
  const extracted = path.join(directory, 'source');
  await fs.mkdir(extracted);
  await tar.x({ file: archive, cwd: extracted, strip: 1, strict: true });
  return extracted;
}

const equal = (a, b) => a === b || Boolean(a && b && a.equals(b));

async function mergeCode(file, base, local, incoming, scratch) {
  if (equal(local, base)) return incoming;
  if (equal(incoming, base) || equal(local, incoming)) return local;
  if (![base, local, incoming].every(value => value && !value.includes(0) &&
    Buffer.from(value.toString('utf8')).equals(value))) {
    throw new Error('Conflicting file addition, deletion or binary change: ' + file);
  }
  const paths = ['merge-local', 'merge-base', 'merge-release'].map(name => path.join(scratch, name));
  await Promise.all(paths.map((name, i) => fs.writeFile(name, [local, base, incoming][i])));
  const result = spawnSync('git', ['merge-file', '-p', ...paths], { maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Cannot merge ' + file + (result.stderr.length ? '\n' + result.stderr : ''));
  return result.stdout;
}

async function plan(root, base, next, scratch) {
  const changes = [];
  const conflicts = [];
  const files = new Set([...await list(base), ...await list(next)]);
  for (const file of [...files].sort()) {
    try {
      const [old, incoming] = await Promise.all([read(base, file), read(next, file)]);
      if (equal(old, incoming)) continue;
      const local = await read(root, file);
      let result;
      let keys = [];
      if (isConfig(file)) {
        if (!incoming || (!local && old)) continue;
        if (!local) result = incoming;
        else {
          const merged = mergeConfig(file, old?.toString() ?? null, local.toString(), incoming.toString());
          result = Buffer.from(merged.text);
          keys = merged.keys;
        }
      } else {
        result = await mergeCode(file, old, local, incoming, scratch);
      }
      if (!equal(local, result)) {
        const mode = result ? (await stat(await safePath(local ? root : next, file))).mode : undefined;
        changes.push({ file, local, result, keys, mode });
      }
    } catch (error) {
      conflicts.push(file + ': ' + error.message);
    }
  }
  if (conflicts.length) throw new Error('Update conflicts:\n' + conflicts.join('\n'));
  return changes;
}

async function install(root, stage, changes) {
  for (const file of ['package.json', 'package-lock.json', '.npmrc']) {
    const change = changes.find(entry => entry.file === file);
    const data = change ? change.result : await read(root, file);
    if (data) await fs.writeFile(path.join(stage, file), data);
  }
  const npm = process.env.npm_execpath;
  const result = npm
    ? spawnSync(process.execPath, [npm, 'ci'], { cwd: stage, stdio: 'inherit' })
    : spawnSync('npm', ['ci'], { cwd: stage, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('npm ci failed');
}

async function apply(root, changes, dependencies, expectedVersion) {
  const temporary = path.join(root, 'tmp');
  await fs.mkdir(temporary, { recursive: true });
  if (!(await stat(temporary)).isDirectory()) throw new Error('tmp must be a real directory');
  const lock = path.join(temporary, 'rawfeed-update.lock');
  await fs.mkdir(lock);
  const undo = [];
  const dirs = [];
  let backup;
  let staging;
  try {
    const current = await manifest(root);
    if (current.version !== expectedVersion) throw new Error('Project version changed during planning');
    for (const change of changes) {
      if (!equal(await read(root, change.file), change.local)) {
        throw new Error('File changed during planning: ' + change.file);
      }
    }
    staging = await fs.mkdtemp(path.join(temporary, 'rawfeed-staging-'));
    if (dependencies) await install(root, staging, changes);
    for (const change of changes) {
      if (!equal(await read(root, change.file), change.local)) {
        throw new Error('File changed during preparation: ' + change.file);
      }
    }
    backup = await fs.mkdtemp(path.join(temporary, 'rawfeed-update-backup-'));
    for (const { file, local } of changes) {
      if (!local) continue;
      const previous = path.join(backup, file);
      const mode = (await stat(await safePath(root, file))).mode;
      await fs.mkdir(path.dirname(previous), { recursive: true });
      await fs.writeFile(previous, local, { mode });
    }
    await fs.writeFile(path.join(backup, 'changes.json'),
      JSON.stringify(changes.map(({ file, local }) => ({ file, existed: local !== null })), null, 2) + '\n');
    for (const { file, local, result, mode } of changes) {
      const destination = await safePath(root, file);
      const previous = path.join(backup, file);
      if (result) {
        const created = await fs.mkdir(path.dirname(destination), { recursive: true });
        if (created) {
          for (let dir = path.dirname(destination); dir !== path.dirname(created); dir = path.dirname(dir)) dirs.push(dir);
        }
        const prepared = path.join(staging, 'replacement');
        await fs.writeFile(prepared, result, { mode });
        await fs.rename(prepared, destination);
      } else {
        await fs.unlink(destination);
      }
      undo.push(async () => local ? fs.copyFile(previous, destination) : fs.unlink(destination));
    }
    if (dependencies) {
      const modules = path.join(root, 'node_modules');
      const previous = path.join(backup, 'node_modules');
      const installed = path.join(staging, 'node_modules');
      if (await stat(modules)) {
        await fs.rename(modules, previous);
        undo.push(() => fs.rename(previous, modules));
      }
      if (await stat(installed)) {
        await fs.rename(installed, modules);
        undo.push(() => fs.rename(modules, installed));
      }
    }
    return backup;
  } catch (error) {
    const failures = [];
    for (const restore of undo.reverse()) {
      try { await restore(); } catch (failure) { failures.push(failure.message); }
    }
    for (const directory of dirs) await fs.rmdir(directory).catch(() => {});
    if (failures.length) throw new Error(error.message + '\nRestore from ' + backup + ': ' + failures.join('; '));
    throw error;
  } finally {
    if (staging) await fs.rm(staging, { recursive: true, force: true });
    await fs.rmdir(lock);
  }
}

export async function update({ root = '.', base: baseline, dryRun = false, request = fetch } = {}) {
  root = await fs.realpath(root);
  const installed = await manifest(root);
  const response = await request(repository + '/releases/latest', {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) throw new Error('No published stable release found for ' + project);
  if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status);
  const release = await response.json();
  const tag = release.tag_name;
  if (!versionPattern.test(tag) || release.draft || release.prerelease) throw new Error('Unexpected stable release');
  const version = tag.replace(/^v/, '');
  if (compare(version, installed.version) <= 0) {
    console.log(project + ' ' + installed.version + ' is already up to date.');
    return;
  }
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'rawfeed-update-'));
  try {
    const next = await source(tagArchive(tag), path.join(scratch, 'release'), request);
    const base = baseline
      ? await fs.realpath(baseline)
      : await source(tagArchive('v' + installed.version), path.join(scratch, 'baseline'), request)
        .catch(error => { throw new Error(error.message + '\nPass --base with a pristine copy of ' + installed.version); });
    if ((await manifest(base)).version !== installed.version || (await manifest(next)).version !== version) {
      throw new Error('Archive version does not match the release or installed version');
    }
    const changes = await plan(root, base, next, scratch);
    const packageChange = changes.find(change => change.file === 'package.json');
    if (!packageChange?.result || JSON.parse(packageChange.result).version !== version) {
      throw new Error('Merged package.json does not contain the new release version');
    }
    console.log(project + ' ' + installed.version + ' → ' + version);
    for (const { file, result, keys } of changes) {
      console.log((result ? 'Update ' : 'Remove ') + file + (keys.length ? ' (' + keys.join(', ') + ')' : ''));
    }
    if (dryRun) return;
    const dependencies = changes.some(change => ['package.json', 'package-lock.json'].includes(change.file));
    const backup = await apply(root, changes, dependencies, installed.version);
    console.log('Updated to ' + version + '. Backup: ' + backup);
  } finally {
    await fs.rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      'dry-run': { type: 'boolean' }, base: { type: 'string' },
      project: { type: 'string' }, help: { type: 'boolean' },
    } });
    if (values.help) {
      console.log('Usage: npm run update -- [--dry-run] [--base <pristine-directory>]');
    } else {
      await update({ root: values.project, base: values.base, dryRun: values['dry-run'] });
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
