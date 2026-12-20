import { languageOf } from './util.js';
import { pickPersona } from './persona.js';
import { unlockAchievements } from './achievements.js';

const SESSION_GAP_MS = 20 * 60 * 1000;
const NOVEL_TOKENS = 120_000; // ~90k words
const POLITE = /\b(please|pls|plz|thanks|thank you|thx|ty|merci|stp|svp|s'il te pla[iî]t|s'il vous pla[iî]t|bitte|danke|gracias|por favor|grazie|per favore|obrigad[oa])\b/i;
const OPENER_STOP = new Set(['i', 'the', 'a', 'an', 'ok', 'okay', 'so', 'and', 'but', 'hey', 'hi', 'yes', 'no', 'je', 'le', 'la', 'les', 'un', 'une', 'et', 'ok,', 'alors', 'bon', 'is', 'it', 'can', 'you', 'we', 'tu', 'on', 'est', 'ce', 'il', 'que']);

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Harness plumbing that isn't really "work" the agent did.
const HIDDEN_TOOLS = /^(SubagentHandback|EnterPlanMode|ExitPlanMode|ToolSearch|AskUserQuestion|mcp__ccd_.*)$/;

export function normalizeTool(name) {
  if (!name) return 'Other';
  if (HIDDEN_TOOLS.test(name)) return null;
  if (name.startsWith('mcp__')) {
    const server = name.split('__')[1] || 'mcp';
    return `MCP · ${server}`;
  }
  const map = { shell: 'Bash', PowerShell: 'Bash', apply_patch: 'Edit', MultiEdit: 'Edit', Task: 'Agent', update_plan: 'TodoWrite', TaskCreate: 'TodoWrite', TaskUpdate: 'TodoWrite' };
  return map[name] || name;
}

export function prettyModel(m) {
  if (!m) return 'unknown';
  let s = m.replace(/^(anthropic\/|us\.anthropic\.|openai\/)/, '').replace(/-\d{8}$/, '').replace(/-v\d+:\d+$/, '').replace(/\[.*\]$/, '');
  const c = /^claude-(?:(\d+(?:-\d+)?)-)?(opus|sonnet|haiku|fable)(?:-(\d+(?:-\d+)?))?/.exec(s);
  if (c) {
    const ver = (c[3] || c[1] || '').replace('-', '.');
    return `${c[2][0].toUpperCase()}${c[2].slice(1)}${ver ? ' ' + ver : ''}`;
  }
  return s.replace(/^gpt/i, 'GPT');
}

function topN(map, n, key = 'count') {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, v]) => ({ name, [key]: v }));
}

function longestStreak(days) {
  const sorted = [...days].sort();
  let best = { days: 0, from: null, to: null };
  let run = 0;
  let start = null;
  let prev = null;
  for (const d of sorted) {
    const t = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
    if (prev !== null && t - prev === 86_400_000) run++;
    else {
      run = 1;
      start = d;
    }
    if (run > best.days) best = { days: run, from: start, to: d };
    prev = t;
  }
  return best;
}

/**
 * Aggregate normalized events into a JSON-serializable report.
 * Prompt text is analysed in memory only; it never appears in the result.
 */
export async function computeStats(eventIter, { year = new Date().getFullYear(), all = false, hideProjects = false, lang = 'en' } = {}) {
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0); // Monday first
  const months = Array(12).fill(0);
  const days = new Map();
  const projects = new Map();
  const languages = new Map();
  const tools = new Map();
  const models = new Map();
  const openers = new Map();
  const sources = new Map();
  const sessions = new Map();
  const files = new Set();
  const years = new Set();

  const t = { prompts: 0, responses: 0, toolCalls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, linesWritten: 0 };
  const p = { words: 0, longest: 0, polite: 0, questions: 0, shouty: 0 };

  for await (const e of eventIter) {
    if (!Number.isFinite(e.ts)) continue;
    const d = new Date(e.ts);
    years.add(d.getFullYear());
    if (!all && d.getFullYear() !== year) continue;
    sources.set(e.source, (sources.get(e.source) || 0) + 1);

    let s = sessions.get(e.session);
    if (!s) sessions.set(e.session, (s = { ts: [], project: e.project, prompts: 0 }));
    s.ts.push(e.ts);
    if (!s.project && e.project) s.project = e.project;

    if (e.kind === 'prompt') {
      t.prompts++;
      s.prompts++;
      hours[d.getHours()]++;
      weekdays[(d.getDay() + 6) % 7]++;
      months[d.getMonth()]++;
      const k = dayKey(d);
      days.set(k, (days.get(k) || 0) + 1);
      if (e.project) projects.set(e.project, (projects.get(e.project) || 0) + 1);

      const text = e.text || '';
      const words = text.split(/\s+/).filter(Boolean);
      p.words += words.length;
      if (words.length > p.longest) p.longest = words.length;
      if (POLITE.test(text)) p.polite++;
      if (text.trimEnd().endsWith('?')) p.questions++;
      const letters = text.replace(/[^a-zA-Z]/g, '');
      if (letters.length >= 8 && letters === letters.toUpperCase()) p.shouty++;
      const first = (words[0] || '').toLowerCase().replace(/[^\p{L}'-]/gu, '');
      if (first.length >= 2 && !OPENER_STOP.has(first)) openers.set(first, (openers.get(first) || 0) + 1);
    } else if (e.kind === 'response') {
      t.responses++;
      const k = e.tokens || {};
      t.input += k.input || 0;
      t.output += k.output || 0;
      t.cacheRead += k.cacheRead || 0;
      t.cacheWrite += k.cacheWrite || 0;
      const name = prettyModel(e.model);
      const m = models.get(name) || { tokens: 0, responses: 0 };
      m.tokens += (k.input || 0) + (k.output || 0) + (k.cacheRead || 0) + (k.cacheWrite || 0);
      m.responses++;
      models.set(name, m);
    } else if (e.kind === 'tool') {
      const name = normalizeTool(e.tool);
      if (name) {
        t.toolCalls++;
        tools.set(name, (tools.get(name) || 0) + 1);
      }
      t.linesWritten += e.linesAdded || 0;
      for (const f of e.files || []) {
        const lang = languageOf(f);
        if (lang) languages.set(lang, (languages.get(lang) || 0) + 1);
        if (e.edit) files.add(f);
      }
    }
  }

  // Sessions: active time = sum of gaps shorter than SESSION_GAP_MS.
  let activeMs = 0;
  let longest = { minutes: 0, project: null, date: null };
  let realSessions = 0;
  for (const s of sessions.values()) {
    if (!s.prompts) continue;
    realSessions++;
    s.ts.sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < s.ts.length; i++) {
      const gap = s.ts[i] - s.ts[i - 1];
      if (gap < SESSION_GAP_MS) ms += gap;
    }
    activeMs += ms;
    if (ms / 60000 > longest.minutes) longest = { minutes: Math.round(ms / 60000), project: s.project || null, date: dayKey(new Date(s.ts[0])) };
  }

  const totalTokens = t.input + t.output + t.cacheRead + t.cacheWrite;
  const toolTotal = t.toolCalls || 1;
  const share = (...names) => names.reduce((n, x) => n + (tools.get(x) || 0), 0) / toolTotal;
  const prompts = t.prompts || 0;
  const nightShare = prompts ? hours.slice(0, 5).reduce((a, b) => a + b, 0) / prompts : 0;
  const weekendShare = prompts ? (weekdays[5] + weekdays[6]) / prompts : 0;
  const streak = longestStreak(days.keys());
  const busiest = topN(days, 1)[0] || null;
  const avgWords = prompts ? p.words / prompts : 0;

  const { persona, traits } = pickPersona({
    prompts,
    nightShare,
    weekendShare,
    avgWords,
    politeShare: prompts ? p.polite / prompts : 0,
    languages: languages.size,
    longestSessionMin: longest.minutes,
    streak: streak.days,
    activeDays: days.size,
    toolShare: { agent: share('Agent'), shell: share('Bash'), read: share('Read', 'Grep', 'Glob', 'LS') },
  }, lang);

  let topProjects = topN(projects, 5, 'prompts');
  if (hideProjects) {
    topProjects = topProjects.map((x, i) => ({ ...x, name: lang === 'fr' ? `projet secret n° ${i + 1}` : `secret project #${i + 1}` }));
    longest.project = null;
  }

  return {
    year: all ? 'all' : year,
    lang,
    availableYears: [...years].sort(),
    generatedAt: new Date().toISOString(),
    sources: [...sources.entries()].map(([id, events]) => ({ id, events })),
    totals: {
      prompts,
      responses: t.responses,
      sessions: realSessions,
      activeDays: days.size,
      hours: Math.round((activeMs / 3_600_000) * 10) / 10,
      tokens: totalTokens,
      inputTokens: t.input,
      outputTokens: t.output,
      cacheReadTokens: t.cacheRead,
      cacheWriteTokens: t.cacheWrite,
      toolCalls: t.toolCalls,
      linesWritten: t.linesWritten,
      filesEdited: files.size,
      projects: projects.size,
    },
    hours,
    weekdays,
    months,
    daily: Object.fromEntries([...days.entries()].sort()),
    peakHour: prompts ? hours.indexOf(Math.max(...hours)) : null,
    peakWeekday: prompts ? weekdays.indexOf(Math.max(...weekdays)) : null,
    nightShare,
    weekendShare,
    streak,
    busiestDay: busiest ? { date: busiest.name, prompts: busiest.count } : null,
    longestSession: longest,
    topProjects,
    topLanguages: topN(languages, 6),
    topTools: topN(tools, 6),
    models: [...models.entries()].sort((a, b) => b[1].tokens - a[1].tokens).slice(0, 5).map(([name, v]) => ({ name, ...v })),
    prompting: {
      avgWords: Math.round(avgWords * 10) / 10,
      longestWords: p.longest,
      polite: p.polite,
      politeShare: prompts ? p.polite / prompts : 0,
      questions: p.questions,
      shouty: p.shouty,
      topOpener: (topN(openers, 1)[0] || {}).name || null,
    },
    fun: {
      novels: Math.round((t.output / NOVEL_TOKENS) * 10) / 10,
    },
    persona,
    traits,
    achievements: unlockAchievements({
      prompts,
      streak: streak.days,
      activeDays: days.size,
      busiestDay: busiest ? busiest.count : 0,
      nightPrompts: hours.slice(0, 5).reduce((a, b) => a + b, 0),
      longestSessionMin: longest.minutes,
      tokens: totalTokens,
      novels: t.output / NOVEL_TOKENS,
      linesWritten: t.linesWritten,
      toolCalls: t.toolCalls,
      agentCalls: tools.get('Agent') || 0,
      languages: languages.size,
      polite: p.polite,
      shouty: p.shouty,
      sources: sources.size,
    }, lang),
  };
}
