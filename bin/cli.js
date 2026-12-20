#!/usr/bin/env node
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import * as claude from '../src/sources/claude.js';
import * as codex from '../src/sources/codex.js';
import { computeStats } from '../src/stats.js';
import { renderTerminal } from '../src/terminal.js';
import { renderHtml } from '../src/html.js';
import { demoEvents } from '../src/demo.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const SOURCES = { claude, codex };

const MSG = {
  en: {
    reading: 'reading your agent logs locally…',
    none: (y) => `No AI coding activity found for ${y === 'all' ? 'any year' : y}.`,
    found: (ys, last) => `Found activity in: ${ys} → try --year ${last} or --all`,
    looked: 'Looked in ~/.claude/projects and ~/.codex/sessions. Try --demo to see what it looks like.',
    ready: (f) => `✦ Your story is ready: ${f}`,
    open: 'open it in a browser to watch & download your card',
  },
  fr: {
    reading: 'lecture de tes logs d\'agents en local…',
    none: (y) => `Aucune activité de code IA trouvée pour ${y === 'all' ? 'aucune année' : y}.`,
    found: (ys, last) => `Activité trouvée en : ${ys} → essaie --year ${last} ou --all`,
    looked: 'Dossiers lus : ~/.claude/projects et ~/.codex/sessions. Essaie --demo pour voir à quoi ça ressemble.',
    ready: (f) => `✦ Ta story est prête : ${f}`,
    open: 'ouvre-la dans un navigateur pour la regarder et télécharger ta carte',
  },
};

const HELP = `
  vibe-wrapped ${pkg.version}
  Spotify Wrapped for your AI coding agents. 100% local.

  Usage
    npx @enigmavibes/vibe-wrapped [options]

  Options
    --year <yyyy>        Year to wrap (default: current year)
    --all                Use your whole history instead of one year
    --source <list>      Comma-separated sources: claude,codex (default: all found)
    --out <file>         Where to write the story page (default: ./vibe-wrapped-<year>.html)
    --no-open            Don't open the story page in your browser
    --no-html            Terminal summary only
    --json               Print raw stats as JSON (no prompt text, ever)
    --hide-projects      Replace project names with "secret project #n"
    --lang <en|fr>       Language of the story and summary (default: en, or fr if your system is French)
    --demo               Use generated demo data (try it without any logs)
    -v, --version        Print version
    -h, --help           Show this help
`;

function openInBrowser(file) {
  const cmd = process.platform === 'win32' ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '""', `"${file}"`] : [file];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true, windowsVerbatimArguments: process.platform === 'win32' }).on('error', () => {}).unref();
  } catch {
    /* no browser available: the path is printed anyway */
  }
}

async function* merge(iters) {
  for (const it of iters) yield* it;
}

async function main() {
  const { values: o } = parseArgs({
    options: {
      year: { type: 'string' },
      all: { type: 'boolean', default: false },
      source: { type: 'string' },
      out: { type: 'string' },
      'no-open': { type: 'boolean', default: false },
      'no-html': { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      'hide-projects': { type: 'boolean', default: false },
      lang: { type: 'string' },
      demo: { type: 'boolean', default: false },
      version: { type: 'boolean', short: 'v', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: false,
  });

  if (o.help) return void console.log(HELP);
  if (o.version) return void console.log(pkg.version);

  const year = o.year ? Number(o.year) : new Date().getFullYear();
  if (!Number.isInteger(year) || year < 2000 || year > 3000) throw new Error(`Invalid --year: ${o.year}`);

  const sysLang = (process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || '').toLowerCase();
  const lang = (o.lang || (sysLang.startsWith('fr') ? 'fr' : 'en')).toLowerCase();
  if (!['en', 'fr'].includes(lang)) throw new Error(`Unsupported --lang "${o.lang}". Available: en, fr`);

  const m = MSG[lang];

  let iter;
  if (o.demo) iter = demoEvents(year);
  else {
    const wanted = o.source ? o.source.split(',').map((x) => x.trim().toLowerCase()) : Object.keys(SOURCES);
    for (const w of wanted) if (!SOURCES[w]) throw new Error(`Unknown source "${w}". Available: ${Object.keys(SOURCES).join(', ')}`);
    iter = merge(wanted.map((w) => SOURCES[w].events()));
  }

  if (!o.json) process.stderr.write(`  ${m.reading}\r`);
  const stats = await computeStats(iter, { year, all: o.all, hideProjects: o['hide-projects'], lang });
  if (!o.json) process.stderr.write(process.stderr.isTTY ? '\r\x1b[K' : '\n');
  if (o.demo) stats.demo = true;

  if (o.json) return void console.log(JSON.stringify(stats, null, 2));

  if (!stats.totals.prompts) {
    const others = stats.availableYears.filter((y) => y !== year);
    console.error(`\n  ${m.none(o.all ? 'all' : year)}`);
    if (others.length && !o.all) console.error(`  ${m.found(others.join(', '), others[others.length - 1])}`);
    else console.error(`  ${m.looked}`);
    process.exitCode = 1;
    return;
  }

  console.log(renderTerminal(stats));

  if (!o['no-html']) {
    const out = resolve(o.out || `vibe-wrapped-${stats.year}.html`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, renderHtml(stats));
    console.log(`  ${m.ready(out)}`);
    if (!o['no-open']) openInBrowser(out);
    else console.log(`    ${m.open}`);
    console.log('');
  }
}

main().catch((err) => {
  console.error(`\n  vibe-wrapped: ${err.message}`);
  process.exitCode = 1;
});
