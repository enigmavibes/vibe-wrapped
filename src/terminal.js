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

function list(title, items, key, lang) {
  if (!items.length) return [];
  const max = items[0][key];
  const w = Math.max(...items.map((x) => x.name.length));
  return [
    '',
    bold(title),
    ...items.map((x, i) => `  ${dim(String(i + 1) + '.')} ${x.name.padEnd(w)}  ${cyan(bar(x[key], max))} ${dim(compact(x[key], lang))}`),
  ];
}

const T = {
  en: {
    title: (y) => `✦ VIBE WRAPPED ${y === 'all' ? '· ALL TIME' : y} ✦`, sub: 'your year with AI coding agents',
    l1: (t, b, y) => `${b(t.prompts)} prompts   ${b(t.tokens)} tokens   ${b(t.activeDays, true)} active days   ${b(t.hours)} hours`,
    l2: (t, b) => `${b(t.sessions)} sessions   ${b(t.toolCalls)} tool calls   ${b(t.linesWritten)} lines written by AI   ${b(t.filesEdited)} files touched`,
    when: 'When you vibe', peak: 'peak hour', fav: 'favourite day', night: 'after midnight', weekend: 'on weekends',
    streak: 'longest streak', days: 'days', session: 'longest session',
    projects: 'Top projects', languages: 'Top languages', tools: 'Top tools', models: 'Models',
    how: 'How you prompt', words: 'words per prompt on average', longest: 'longest', wordsUnit: 'words',
    polite: (n, q, c) => `said please/thanks ${n} times · asked ${q} questions · CAPS-LOCK RAGE ×${c}`,
    ach: 'Achievements', none: 'none yet', persona: 'Your persona:', also: 'also:', weekdays: WEEKDAYS,
  },
  fr: {
    title: (y) => `✦ VIBE WRAPPED ${y === 'all' ? '· DEPUIS TOUJOURS' : y} ✦`, sub: 'ton année avec les agents de code IA',
    l1: (t, b) => `${b(t.prompts)} prompts   ${b(t.tokens)} tokens   ${b(t.activeDays, true)} jours actifs   ${b(t.hours)} heures`,
    l2: (t, b) => `${b(t.sessions)} sessions   ${b(t.toolCalls)} appels d'outils   ${b(t.linesWritten)} lignes écrites par l'IA   ${b(t.filesEdited)} fichiers modifiés`,
    when: 'Quand tu codes', peak: 'heure de pointe', fav: 'jour préféré', night: 'après minuit', weekend: 'le week-end',
    streak: 'plus longue série', days: 'jours', session: 'plus longue session',
    projects: 'Projets', languages: 'Langages', tools: 'Outils', models: 'Modèles',
    how: 'Ta façon de prompter', words: 'mots par prompt en moyenne', longest: 'le plus long', wordsUnit: 'mots',
    polite: (n, q, c) => `${n} merci/s'il te plaît · ${q} questions · ${c} prompts EN MAJUSCULES`,
    ach: 'Succès', none: 'aucun pour l\'instant', persona: 'Ton profil :', also: 'aussi :',
    weekdays: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  },
};

export function renderTerminal(s) {
  const t = s.totals;
  const x = T[s.lang] || T.en;
  const fr = x === T.fr;
  const hour = (h) => (h == null ? '—' : fr ? `${h} h` : hourLabel(h));
  const n = (v) => compact(v, s.lang);
  const b = (v, raw) => bold(yellow(raw ? v : n(v)));
  const L = [];
  L.push('');
  L.push(pink(bold(`  ${x.title(s.year)}`)));
  L.push(dim(`  ${x.sub}`));
  L.push('');
  L.push(`  ${x.l1(t, b)}`);
  L.push(`  ${x.l2(t, (v) => bold(n(v)))}`);
  L.push('');
  L.push(bold(x.when));
  L.push(`  ${cyan(spark(s.hours))}  ${dim('00h → 23h')}`);
  L.push(`  ${x.peak} ${bold(hour(s.peakHour))} · ${x.fav} ${bold(x.weekdays[s.peakWeekday] || '—')} · ${bold(pct(s.nightShare, s.lang))} ${x.night} · ${bold(pct(s.weekendShare, s.lang))} ${x.weekend}`);
  L.push(`  ${x.streak} ${bold(green(s.streak.days + ' ' + x.days))} · ${x.session} ${bold(duration(s.longestSession.minutes, s.lang))}`);
  L.push(...list(x.projects, s.topProjects, 'prompts', s.lang));
  L.push(...list(x.languages, s.topLanguages, 'count', s.lang));
  L.push(...list(x.tools, s.topTools, 'count', s.lang));
  L.push(...list(x.models, s.models, 'tokens', s.lang));
  L.push('');
  L.push(bold(x.how));
  L.push(`  ${bold(s.lang === 'fr' ? String(s.prompting.avgWords).replace('.', ',') : s.prompting.avgWords)} ${x.words} · ${x.longest}${s.lang === 'fr' ? ' ' : ''}: ${bold(n(s.prompting.longestWords))} ${x.wordsUnit}`);
  L.push(`  ${x.polite(bold(s.prompting.polite), bold(s.prompting.questions), bold(s.prompting.shouty))}`);
  const ach = s.achievements || [];
  const got = ach.filter((a) => a.unlocked);
  if (ach.length) {
    L.push('');
    L.push(`${bold(x.ach)} ${dim(`${got.length}/${ach.length}`)}`);
    L.push(`  ${got.map((a) => `${a.emoji} ${a.title}`).join(dim(' · ')) || dim(x.none)}`);
  }
  L.push('');
  L.push(`  ${pink(x.persona)} ${bold(`${s.persona.emoji} ${s.persona.title}`)}`);
  L.push(`  ${dim(s.persona.tagline)}`);
  if (s.traits.length) L.push(`  ${dim(x.also)} ${s.traits.map((y) => `${y.emoji} ${y.title}`).join(dim(' · '))}`);
  L.push('');
  return L.join('\n');
}
