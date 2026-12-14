import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout } from 'node:timers/promises';

async function until(check) {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      if (await check()) return;
    } catch (error) {
      if (!(error instanceof TypeError && error.message === 'fetch failed')) throw error;
    }
    await setTimeout(150);
  }
  throw new Error('Timed out waiting for the development server to publish the expected route');
}

test('serves drafts under a base path and refreshes added and deleted Markdown pages', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rawfeed-live-'));
  let child;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    await fs.rm(root, { recursive: true, force: true });
  });
  execFileSync(process.execPath, ['scripts/rawfeed.mjs', 'new', root]);
  await fs.symlink(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
  const config = path.join(root, 'src/_data/site.yaml');
  const settings = await fs.readFile(config, 'utf8');
  await fs.writeFile(config, settings.replace('base: ""', 'base: /sub').replace('trailingSlash: ignore', 'trailingSlash: never'));

  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));

  child = spawn(process.execPath, ['scripts/server.mjs', 'serve', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let messages = '';
  child.stdout.on('data', data => { messages += data; });
  child.stderr.on('data', data => { messages += data; });
  t.after(() => { if (messages) t.diagnostic(messages.trim()); });
  const request = (url, options) => fetch('http://127.0.0.1:' + port + '/sub' + url, options);

  await until(async () => (await request('/blog/example-draft-post')).ok);
  const redirect = await request('/blog/example-draft-post/', { redirect: 'manual' });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get('location'), '/sub/blog/example-draft-post');

  const fixture = path.join(root, 'src/pages/reload-fixture.md');
  await fs.writeFile(fixture, '---\nlayout: page\ntitle: Live reload fixture\n---\nA page added while running.\n');
  await until(async () => (await (await request('/reload-fixture')).text()).includes('A page added while running.'));
  await fs.unlink(fixture);
  await until(async () => (await request('/reload-fixture')).status === 404);
});
