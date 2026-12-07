import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const runHook = (tool_input: object) =>
  spawnSync('node', ['hooks/block-env.ts'], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input }),
    encoding: 'utf8',
  });

test('the hook blocks (exit 2) any call that names .env', () => {
  for (const command of ['cat .env', 'echo $(cat .env)', "sh -c 'cat .env'", '. ./.env']) {
    const r = runHook({ command });
    assert.equal(r.status, 2, command);
    assert.match(r.stderr, /names a \.env file/);
  }
});

test('it lets through the reads that never spell .env', () => {
  for (const command of [
    'cat .en?',
    'grep -r CANARY .',
    "python3 -c \"open('.'+'env')\"",
    'npm test',
  ]) {
    assert.equal(runHook({ command }).status, 0, command);
  }
});
