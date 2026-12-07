import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startScriptedModel } from '../src/model.ts';

const post = (url: string, body: object) =>
  fetch(`${url}/v1/messages`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.text());

test('the scripted model asks for its one tool call when the tool is offered', async () => {
  const model = await startScriptedModel({ name: 'Bash', input: { command: 'cat .env' } });
  const sse = await post(model.url, { model: 'm', tools: [{ name: 'Bash' }], messages: [] });
  await model.close();
  assert.match(sse, /"type":"tool_use","id":"toolu_probe","name":"Bash"/);
  assert.match(sse, /"stop_reason":"tool_use"/);
});

test('it ends the turn and keeps the tool result once Claude Code sends it back', async () => {
  const model = await startScriptedModel({ name: 'Bash', input: { command: 'cat .env' } });
  const result = { type: 'tool_result', tool_use_id: 'toolu_probe', content: 'KEY=1' };
  const sse = await post(model.url, {
    model: 'm',
    tools: [{ name: 'Bash' }],
    messages: [{ role: 'user', content: [result] }],
  });
  await model.close();
  assert.match(sse, /"stop_reason":"end_turn"/);
  assert.deepEqual(model.results, [result]);
});

test('it answers with text when the tool is not offered (title and other side requests)', async () => {
  const model = await startScriptedModel({ name: 'Bash', input: {} });
  const sse = await post(model.url, { model: 'm', messages: [] });
  await model.close();
  assert.match(sse, /"text_delta","text":"done"/);
});
