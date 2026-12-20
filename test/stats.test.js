import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, prettyModel, normalizeTool } from '../src/stats.js';
import { demoEvents } from '../src/demo.js';
import { renderHtml } from '../src/html.js';

async function* from(arr) {
  yield* arr;
}
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();

test('streaks, peak hour, persona and year filter', async () => {
  const ev = [];
  for (const d of [1, 2, 3, 5]) {
    ev.push({ source: 'claude', kind: 'prompt', ts: at(2026, 1, d, 2), session: 's' + d, project: 'p', text: 'please fix it' });
    ev.push({ source: 'claude', kind: 'response', ts: at(2026, 1, d, 2, 5), session: 's' + d, model: 'claude-opus-5-5', tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 } });
  }
  ev.push({ source: 'claude', kind: 'prompt', ts: at(2025, 6, 1), session: 'old', project: 'p', text: 'old year' });
  const s = await computeStats(from(ev), { year: 2026 });
  assert.equal(s.totals.prompts, 4);
  assert.equal(s.totals.tokens, 40);
  assert.equal(s.streak.days, 3);
  assert.equal(s.streak.from, '2026-01-01');
  assert.equal(s.peakHour, 2);
  assert.equal(s.nightShare, 1);
  assert.equal(s.persona.id, 'night-owl');
  assert.deepEqual(s.availableYears, [2025, 2026]);
  assert.equal(s.totals.hours, 0.3); // 4 sessions × 5 min
});

test('prompt text never leaks into the report', async () => {
  const secret = 'my-super-secret-api-key-do-not-share';
  const s = await computeStats(from([{ source: 'claude', kind: 'prompt', ts: at(2026, 2, 2), session: 'a', project: 'p', text: `use ${secret} now` }]), { year: 2026 });
  assert.ok(!JSON.stringify(s).includes(secret));
});

test('hide-projects anonymises names', async () => {
  const s = await computeStats(from([{ source: 'claude', kind: 'prompt', ts: at(2026, 2, 2), session: 'a', project: 'acme-internal', text: 'hi' }]), { year: 2026, hideProjects: true });
  assert.ok(!JSON.stringify(s).includes('acme-internal'));
});

test('demo data produces a full report', async () => {
  const s = await computeStats(demoEvents(2026), { year: 2026 });
  assert.ok(s.totals.prompts > 1000);
  assert.ok(s.topLanguages.length > 3);
  assert.ok(s.persona.title);
});

test('html escapes data so it cannot break out of the script tag', async () => {
  const s = await computeStats(from([{ source: 'claude', kind: 'prompt', ts: at(2026, 2, 2), session: 'a', project: '</script><img src=x onerror=alert(1)>', text: 'hi' }]), { year: 2026 });
  const html = renderHtml(s);
  assert.ok(!html.includes('</script><img'));
  assert.ok(html.includes('\\u003c/script>'));
});

test('model and tool names are prettified', () => {
  assert.equal(prettyModel('claude-opus-5-5'), 'Opus 5.5');
  assert.equal(prettyModel('claude-3-5-sonnet-20241022'), 'Sonnet 3.5');
  assert.equal(prettyModel('claude-sonnet-4-20250514'), 'Sonnet 4');
  assert.equal(prettyModel('gpt-5-codex'), 'GPT-5-codex');
  assert.equal(normalizeTool('mcp__github__create_issue'), 'MCP · github');
  assert.equal(normalizeTool('shell'), 'Bash');
  assert.equal(normalizeTool('ExitPlanMode'), null);
});

test('achievements unlock from stats', async () => {
  const ev = [];
  for (let d = 1; d <= 8; d++) ev.push({ source: 'claude', kind: 'prompt', ts: at(2026, 3, d), session: 's' + d, project: 'p', text: 'go' });
  const s = await computeStats(from(ev), { year: 2026 });
  const got = new Set(s.achievements.filter((a) => a.unlocked).map((a) => a.id));
  assert.ok(got.has('hello-world'));
  assert.ok(got.has('on-fire'), '8-day streak unlocks On Fire');
  assert.ok(!got.has('unstoppable'));
  assert.ok(s.achievements.length >= 15);
});

test('French localization of persona and achievements', async () => {
  const s = await computeStats(from([{ source: 'claude', kind: 'prompt', ts: at(2026, 2, 2, 2), session: 'a', project: 'p', text: 'hi' }]), { year: 2026, lang: 'fr' });
  assert.equal(s.lang, 'fr');
  assert.match(s.persona.title, /^(Le |La |L')/);
  assert.equal(s.achievements.find((a) => a.id === 'on-fire').title, 'En feu');
});

test('number formats follow the language', async () => {
  const { compact, pct, duration } = await import('../src/format.js');
  assert.equal(compact(1_700_000_000, 'en'), '1.7B');
  assert.equal(compact(1_700_000_000, 'fr'), '1,7 Md');
  assert.equal(compact(5030, 'fr'), '5 030');
  assert.equal(pct(0.13, 'fr'), '13 %');
  assert.equal(duration(95, 'fr'), '1 h 35');
});
