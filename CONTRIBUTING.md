# Contributing

Thanks for wanting to help! The project is intentionally small and has **zero dependencies**. Please keep it that way.

```bash
git clone https://github.com/enigmavibes/vibe-wrapped
cd vibe-wrapped
npm test
node bin/cli.js --demo     # try it with fake data
node bin/cli.js            # try it with your own logs
```

## Adding a new agent (source)

Every source lives in `src/sources/<name>.js` and exports:

```js
export const id = 'cursor';
export const label = 'Cursor';
export function defaultDirs(env) { /* where the logs live */ }
export async function* events({ dirs }) { /* yield normalized events */ }
```

Then register it in `bin/cli.js` (`SOURCES`). A source yields three kinds of events:

```js
{ kind: 'prompt',   source, ts, session, project, text }               // something the human typed
{ kind: 'response', source, ts, session, project, model, tokens: { input, output, cacheRead, cacheWrite } }
{ kind: 'tool',     source, ts, session, project, tool, files: [], linesAdded, edit }
```

- `ts` is epoch milliseconds, `project` is a folder name (not a full path).
- Only yield a `prompt` for text a human actually typed (skip injected context, slash commands, tool results).
- Count each API response's usage **once**.
- Add a test with a tiny fixture in `test/parsers.test.js`. **Never commit real logs.**

## Adding a persona

Add an entry to `PERSONAS` in `src/persona.js`. `score(signals)` should return `>= 1` when someone qualifies. The highest score wins. Keep taglines short and kind: people will post these.

## Privacy rules (non-negotiable)

- No network calls. Ever.
- Prompt text must never end up in the stats object or the HTML page.
