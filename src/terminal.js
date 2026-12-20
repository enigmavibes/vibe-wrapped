import { compact, hourLabel, WEEKDAYS, duration, pct } from './format.js';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c('1');
const dim = c('2');
const pink = c('38;5;205');
const cyan = c('38;5;51');
const yellow = c('38;5;221');
const green = c('38;5;120');

const BLOCKS = ' ▁▂▃▄▅▆▇█';

function spark(values) {
  const max = Math.max(...values, 1);
  return values.map((v) => BLOCKS[Math.round((v / max) * 8)]).join('');
}

function bar(value, max, width = 18) {
  const n = max ? Math.max(1, Math.round((value / max) * width)) : 0;
  return '█'.repeat(n) + dim('░'.repeat(width - n));
}

function list(title, items, key) {
  if (!items.length) return [];
  const max = items[0][key];
  const w = Math.max(...items.map((x) => x.name.length));
  return [
    '',
    bold(title),
    ...items.map((x, i) => `  ${dim(String(i + 1) + '.')} ${x.name.padEnd(w)}  ${cyan(bar(x[key], max))} ${dim(compact(x[key]))}`),
  ];
}

export function renderTerminal(s) {
  const t = s.totals;
  const L = [];
  L.push('');
  L.push(pink(bold(`  ✦ VIBE WRAPPED ${s.year === 'all' ? '· ALL TIME' : s.year} ✦`)));
  L.push(dim('  your year with AI coding agents'));
  L.push('');
  L.push(`  ${bold(yellow(compact(t.prompts)))} prompts   ${bold(yellow(compact(t.tokens)))} tokens   ${bold(yellow(t.activeDays))} active days   ${bold(yellow(compact(t.hours)))} hours`);
  L.push(`  ${bold(compact(t.sessions))} sessions   ${bold(compact(t.toolCalls))} tool calls   ${bold(compact(t.linesWritten))} lines written by AI   ${bold(compact(t.filesEdited))} files touched`);
  L.push('');
  L.push(bold('When you vibe'));
  L.push(`  ${cyan(spark(s.hours))}  ${dim('00h → 23h')}`);
  L.push(`  peak hour ${bold(hourLabel(s.peakHour))} · favourite day ${bold(WEEKDAYS[s.peakWeekday] || '—')} · ${bold(pct(s.nightShare))} after midnight · ${bold(pct(s.weekendShare))} on weekends`);
  L.push(`  longest streak ${bold(green(s.streak.days + ' days'))} · longest session ${bold(duration(s.longestSession.minutes))}`);
  L.push(...list('Top projects', s.topProjects, 'prompts'));
  L.push(...list('Top languages', s.topLanguages, 'count'));
  L.push(...list('Top tools', s.topTools, 'count'));
  L.push(...list('Models', s.models, 'tokens'));
  L.push('');
  L.push(bold('How you prompt'));
  L.push(`  ${bold(s.prompting.avgWords)} words per prompt on average · longest: ${bold(compact(s.prompting.longestWords))} words`);
  L.push(`  said please/thanks ${bold(s.prompting.polite)} times · asked ${bold(s.prompting.questions)} questions · CAPS-LOCK RAGE ×${bold(s.prompting.shouty)}`);
  const ach = s.achievements || [];
  const got = ach.filter((a) => a.unlocked);
  if (ach.length) {
    L.push('');
    L.push(`${bold('Achievements')} ${dim(`${got.length}/${ach.length}`)}`);
    L.push(`  ${got.map((a) => `${a.emoji} ${a.title}`).join(dim(' · ')) || dim('none yet')}`);
  }
  L.push('');
  L.push(`  ${pink('Your persona:')} ${bold(`${s.persona.emoji} ${s.persona.title}`)}`);
  L.push(`  ${dim(s.persona.tagline)}`);
  if (s.traits.length) L.push(`  ${dim('also:')} ${s.traits.map((x) => `${x.emoji} ${x.title}`).join(dim(' · '))}`);
  L.push('');
  return L.join('\n');
}
