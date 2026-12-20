import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as claude from '../src/sources/claude.js';
import * as codex from '../src/sources/codex.js';

const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
async function collect(it) {
  const out = [];
  for await (const e of it) out.push(e);
  return out;
}

test('claude: prompts, deduped responses, tools, lines', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vw-claude-'));
  mkdirSync(join(dir, 'proj'));
  const base = { sessionId: 's1', cwd: '/home/me/rocket-api' };
  const usage = { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 1000, cache_creation_input_tokens: 50 };
  writeFileSync(
    join(dir, 'proj', 's1.jsonl'),
    jsonl([
      { ...base, type: 'user', uuid: 'u1', timestamp: '2026-03-01T10:00:00Z', message: { role: 'user', content: 'please add tests' } },
      { ...base, type: 'user', uuid: 'u2', timestamp: '2026-03-01T10:00:01Z', isMeta: true, message: { content: 'meta' } },
      { ...base, type: 'user', uuid: 'u3', timestamp: '2026-03-01T10:00:02Z', message: { content: '<command-name>/clear</command-name>' } },
      // same API message split over two lines, sharing usage
      { ...base, type: 'assistant', requestId: 'r1', timestamp: '2026-03-01T10:00:05Z', message: { id: 'm1', model: 'claude-opus-5-5', usage, content: [{ type: 'text', text: 'ok' }] } },
      { ...base, type: 'assistant', requestId: 'r1', timestamp: '2026-03-01T10:00:06Z', message: { id: 'm1', model: 'claude-opus-5-5', usage, content: [{ type: 'tool_use', id: 't1', name: 'Write', input: { file_path: '/x/a.ts', content: 'a\nb\nc\n' } }] } },
      { ...base, type: 'user', uuid: 'u4', timestamp: '2026-03-01T10:00:07Z', message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'ok' }] } },
    ]) + '{"truncated line\n',
  );
  const ev = await collect(claude.events({ dirs: [dir] }));
  const prompts = ev.filter((e) => e.kind === 'prompt');
  const responses = ev.filter((e) => e.kind === 'response');
  const tools = ev.filter((e) => e.kind === 'tool');
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].text, 'please add tests');
  assert.equal(prompts[0].project, 'rocket-api');
  assert.equal(responses.length, 1, 'usage counted once per API message');
  assert.equal(responses[0].tokens.output, 100);
  assert.equal(tools.length, 1);
  assert.equal(tools[0].linesAdded, 3);
  assert.deepEqual(tools[0].files, ['/x/a.ts']);
});

test('codex: rollout format, cached tokens split, apply_patch', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vw-codex-'));
  mkdirSync(join(dir, '2026', '05', '02'), { recursive: true });
  const patch = '*** Begin Patch\n*** Update File: src/main.rs\n@@\n-old\n+new\n+more\n*** End Patch';
  writeFileSync(
    join(dir, '2026', '05', '02', 'rollout-1.jsonl'),
    jsonl([
      { timestamp: '2026-05-02T09:00:00Z', type: 'session_meta', payload: { id: 'cx1', cwd: '/w/pixel-forge' } },
      { timestamp: '2026-05-02T09:00:00Z', type: 'turn_context', payload: { model: 'gpt-5.5-codex', cwd: '/w/pixel-forge' } },
      { timestamp: '2026-05-02T09:00:01Z', type: 'event_msg', payload: { type: 'user_message', message: 'fix the build' } },
      { timestamp: '2026-05-02T09:00:01Z', type: 'event_msg', payload: { type: 'user_message', message: '<environment_context>x</environment_context>' } },
      { timestamp: '2026-05-02T09:00:05Z', type: 'response_item', payload: { type: 'custom_tool_call', name: 'apply_patch', call_id: 'c1', input: patch } },
      { timestamp: '2026-05-02T09:00:06Z', type: 'response_item', payload: { type: 'function_call', name: 'shell', call_id: 'c2', arguments: '{"command":["cargo","build"]}' } },
      { timestamp: '2026-05-02T09:00:07Z', type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { total_tokens: 1200 }, last_token_usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 200 } } } },
      { timestamp: '2026-05-02T09:00:08Z', type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { total_tokens: 1200 }, last_token_usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 200 } } } },
    ]),
  );
  const ev = await collect(codex.events({ dirs: [dir] }));
  const prompts = ev.filter((e) => e.kind === 'prompt');
  const responses = ev.filter((e) => e.kind === 'response');
  const tools = ev.filter((e) => e.kind === 'tool');
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].project, 'pixel-forge');
  assert.equal(responses.length, 1, 'repeated token_count ignored');
  assert.deepEqual(responses[0].tokens, { input: 200, output: 200, cacheRead: 800, cacheWrite: 0 });
  assert.equal(responses[0].model, 'gpt-5.5-codex');
  assert.equal(tools.length, 2);
  assert.equal(tools[0].tool, 'apply_patch');
  assert.equal(tools[0].linesAdded, 2);
  assert.deepEqual(tools[0].files, ['src/main.rs']);
  assert.equal(tools[1].tool, 'shell');
});

test('missing directories yield nothing', async () => {
  assert.deepEqual(await collect(claude.events({ dirs: ['/definitely/not/here'] })), []);
  assert.deepEqual(await collect(codex.events({ dirs: ['/definitely/not/here'] })), []);
});
