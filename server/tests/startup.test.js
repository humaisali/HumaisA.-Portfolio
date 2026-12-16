import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';

test('a failed MongoDB connection leaves the HTTP server available and retrying', { timeout: 60000 }, async t => {
  const child = spawn(process.execPath, ['index.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, NODE_ENV: 'production', PORT: '0', MONGODB_URI: 'invalid-test-uri' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(child, 'close');
  t.after(async () => {
    child.kill();
    await closed;
  });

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
    closed.then(([code]) => { throw new Error(`API exited during startup (code ${code})`); }),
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
