import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import Server from '@11ty/eleventy-dev-server';
import chokidar from 'chokidar';
import { loadConfig } from '../src/lib/config/read.mjs';

const [mode, ...args] = process.argv.slice(2);
const forwarded = args.flatMap((arg, index) => arg === '--host' &&
  (!args[index + 1] || args[index + 1].startsWith('-')) ? ['--host=0.0.0.0'] : [arg]);
const { values } = parseArgs({ args: forwarded, options: {
  port: { type: 'string', default: '4321' },
  host: { type: 'string', default: 'localhost' },
  destination: { type: 'string' },
  output: { type: 'string' },
  outDir: { type: 'string' },
  drafts: { type: 'boolean' },
  livereload: { type: 'boolean' },
  verbose: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} });
if (values.help) {
  console.log(mode + ' [--port <number>] [--host <address>] [--destination <dir>]');
  process.exit(0);
}
const dev = mode === 'serve';
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
const working = dev ? await fs.mkdtemp(path.join(os.tmpdir(), 'rawfeed-serve-')) : null;
const output = working ? path.join(working, 'site') : path.resolve(values.destination ?? values.output ?? values.outDir ?? '_site');
const { base, trailingSlash } = loadConfig().siteConfig;
const prefix = (base || '').replace(/\/$/, '');

class BoundServer extends Server {
  _serverListen(port) {
    this.server.listen({ port, host: values.host });
  }

  mapUrlToFilePath(requestUrl) {
    const result = super.mapUrlToFilePath(requestUrl);
    const url = new URL(requestUrl, 'http://localhost');
    const pathname = url.pathname;
    const missingSlash = result.statusCode === 301 && result.url === pathname + '/';
    if (missingSlash && trailingSlash !== 'always') {
      return super.mapUrlToFilePath(pathname + '/');
    }
    if (trailingSlash === 'never' && pathname.endsWith('/') && pathname !== prefix + '/' &&
        result.filepath?.endsWith(path.sep + 'index.html')) {
      return { statusCode: 308, url: pathname.slice(0, -1) + url.search };
    }
    return result;
  }
}

let server;
let watcher;
let child;
let rebuilding;
let queued = false;
let closed = false;

async function build() {
  const next = path.join(working, 'next');
  await fs.rm(next, { force: true, recursive: true });
  const status = await new Promise((resolve, reject) => {
    child = spawn(process.execPath, ['node_modules/@11ty/eleventy/cmd.cjs', '--output=' + next, '--quiet'], {
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'development' },
    });
    child.once('error', reject);
    child.once('exit', resolve);
  });
  if (status !== 0) throw new Error('Eleventy build failed');
  await fs.rm(output, { force: true, recursive: true });
  await fs.rename(next, output);
}

async function rebuild() {
  queued = true;
  if (rebuilding || closed) return;
  rebuilding = (async () => {
    while (queued && !closed) {
      queued = false;
      try {
        await build();
        server?.reload();
      } catch (error) {
        console.error(error.message);
      }
    }
  })();
  await rebuilding;
  rebuilding = null;
}

async function close() {
  closed = true;
  child?.kill();
  await watcher?.close();
  await rebuilding;
  await server?.close();
  if (working) await fs.rm(working, { force: true, recursive: true });
}

process.once('SIGINT', close);
process.once('SIGTERM', close);
try {
  if (dev) await build();
  else await fs.access(path.join(output, 'index.html'));
  server = new BoundServer('RAWFeed Eleventy', output, {
    pathPrefix: prefix || '/', liveReload: dev,
  });
  if (dev) {
    watcher = chokidar.watch(['src', '.eleventy.js'], {
      ignoreInitial: true, ignored: /(?:\.bak$|~$)/,
      awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 },
    });
    watcher.on('all', rebuild);
    await new Promise((resolve, reject) => {
      watcher.once('ready', resolve);
      watcher.once('error', reject);
    });
  }
  server.serve(port);
} catch (error) {
  await close();
  throw error;
}
