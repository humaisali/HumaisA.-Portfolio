import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('a standalone server starts in production and stays available while MongoDB retries', { timeout: 60000 }, async t => {
  const source = fileURLToPath(new URL('../', import.meta.url));
  const staging = await mkdtemp(join(tmpdir(), 'portfolio-startup-'));
  const deployment = join(staging, 'server');
  let child;
  let closed;
  t.after(async () => {
    try {
      if (child) {
        child.kill();
        await closed;
      }
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  });

  const excluded = new Set(['.env', 'node_modules', 'tests']);
  await cp(source, deployment, {
    recursive: true,
    filter: path => !excluded.has(basename(path)),
  });
  // Reuse installed dependencies while leaving the repository's sibling directories out of the deployment.
  await symlink(join(source, 'node_modules'), join(deployment, 'node_modules'), 'junction');

  child = spawn(process.execPath, ['index.js'], {
    cwd: deployment,
    env: { ...process.env, NODE_ENV: 'production', PORT: '0', MONGODB_URI: 'invalid-test-uri' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  closed = once(child, 'close');

  let output = '';
  await Promise.race([
    new Promise(resolve => {
      const onOutput = chunk => {
        output += chunk;
        if (/listening on port (\d+)/.test(output) && output.includes('Retrying in 2s')) resolve();
      };
      child.stdout.on('data', onOutput);
      child.stderr.on('data', onOutput);
    }),
    closed.then(([code]) => { throw new Error(`API exited during startup (code ${code}):\n${output}`); }),
    // Bound this wait even if the child binds a port but never retries.
    new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for a second connection attempt')), 45000);
      t.after(() => clearTimeout(timer));
    }),
  ]);

  const port = output.match(/listening on port (\d+)/)[1];
  const api = `http://127.0.0.1:${port}/api`;
  const health = await fetch(`${api}/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'degraded');
  assert.equal((await fetch(`${api}/ready`)).status, 503);
  assert.equal((await fetch(`${api}/messages`)).status, 503);
});
