<div align="center">

# ✦ vibe-wrapped ✦

### Spotify Wrapped, but for your AI coding agents.

Turn your local **Claude Code** and **Codex** history into an animated year-in-review story,<br>
plus a shareable card. One command, zero dependencies, **100% offline**.

[![npm](https://img.shields.io/npm/v/@enigmavibes/vibe-wrapped?color=ff2e93)](https://www.npmjs.com/package/@enigmavibes/vibe-wrapped)
[![CI](https://github.com/enigmavibes/vibe-wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/enigmavibes/vibe-wrapped/actions/workflows/ci.yml)
![node](https://img.shields.io/badge/node-%E2%89%A518-3c873a)
![dependencies](https://img.shields.io/badge/dependencies-0-ff2e93)
![privacy](https://img.shields.io/badge/data-never%20leaves%20your%20machine-7b2fff)
[![license](https://img.shields.io/badge/license-MIT-blue)](https://github.com/enigmavibes/vibe-wrapped/blob/main/LICENSE)

**[🌐 Website](https://enigmavibes.github.io/vibe-wrapped/) · [▶ Live demo](https://enigmavibes.github.io/vibe-wrapped/demo/)**

<img src="https://raw.githubusercontent.com/enigmavibes/vibe-wrapped/main/assets/preview.png" alt="vibe-wrapped story slides and share card" width="100%">

</div>

## Get your Wrapped

```bash
npx @enigmavibes/vibe-wrapped
```

That's it. It reads your local agent logs, prints a summary in your terminal and opens your story in the browser.
Tap through it, then hit **Share my card**.

> No logs yet, or just curious? `npx @enigmavibes/vibe-wrapped --demo`
>
> Want the latest `main`? `npx github:enigmavibes/vibe-wrapped`
>
> 🇫🇷 En français : `npx @enigmavibes/vibe-wrapped --lang fr`

### The story

- **14 animated slides**: from your totals to a GitHub-style heatmap of your year, your golden hour, your top projects, languages, tools and models.
- **Stories-style controls**: tap or <kbd>→</kbd> to advance, <kbd>←</kbd> to go back, **hold** (or <kbd>P</kbd>) to pause, click a progress bar to jump.
- **A share card** (1080×1350 PNG) drawn on the spot. On mobile, *Share my card* opens your phone's share sheet.
- **A single HTML file** with no external requests, so it works offline and you can keep it forever.

## What's inside your Wrapped

| | |
|---|---|
| 💬 **Prompts, sessions, hours** | How much you actually talked to your agents this year |
| 🔥 **Tokens** | Everything your agents read and wrote, converted to *novels* |
| 🕐 **Golden hour** | Your peak coding hour, night-owl and weekend share |
| 📁 **Top projects** | Where your prompts went (or `--hide-projects`) |
| 🧑‍💻 **Top languages** | Your real stack, based on the files your agents touched |
| 🛠️ **Top tools** | Bash? Edit? Sub-agents? What your agents actually did |
| 🤖 **Models** | Which model carried you, ranked by tokens |
| 🗓️ **Your year** | A day-by-day heatmap and your biggest month |
| 📅 **Streaks** | Longest daily streak, busiest day, longest session |
| 🎩 **Prompt style** | Words per prompt, how often you said *please*, CAPS-LOCK RAGE count |
| 🏆 **Achievements** | 17 badges to unlock, from a 7-day streak to a billion tokens |
| ✨ **Your persona** | One of 12 coding archetypes, plus your secondary traits |

### The personas

<img src="https://raw.githubusercontent.com/enigmavibes/vibe-wrapped/main/assets/card.png" alt="share card" width="300" align="right">

| | Persona | You get it when… |
|---|---|---|
| 🦉 | The Night Owl | lots of prompts between midnight and 5 AM |
| ⚔️ | The Weekend Warrior | Saturday and Sunday are your main days |
| 🧑‍✈️ | The Delegator | you spin up sub-agents like it's nothing |
| 🧙 | The Shell Wizard | your agents live in the terminal |
| 🏺 | The Archaeologist | you read far more code than you write |
| 📐 | The Architect | your prompts are full specs |
| ⚡ | The Speedrunner | "fix it." "again." "ship it." |
| 🎩 | The Diplomat | you say please to the AI |
| 🌍 | The Polyglot | 7+ languages in one year |
| 🏃 | The Marathoner | sessions measured in hours |
| 🤖 | The Machine | streaks that never end |
| ✨ | The Vibe Coder | the default, and honestly a vibe |

Which one are you? Post your card and tag it **#VibeWrapped**.

<br clear="right">

## Privacy

This was built for people who paste API keys into their prompts by accident.

- **Nothing is uploaded.** No network calls, no telemetry, no account. You can run it offline.
- **Your prompts never leave memory.** They're only used to count words and spot a "please". The report (and the HTML page) contains numbers, never prompt text. [There's a test for that.](https://github.com/enigmavibes/vibe-wrapped/blob/main/test/stats.test.js)
- **Zero dependencies**, so there's no supply chain to trust. Read the ~1,200 lines in [`src/`](https://github.com/enigmavibes/vibe-wrapped/tree/main/src) yourself.
- Want to share without exposing client names? Use `--hide-projects`.

## Options

```
--year <yyyy>        Year to wrap (default: current year)
--all                Use your whole history
--source <list>      claude,codex (default: every source found)
--out <file>         Where to write the story page
--hide-projects      Replace project names with "secret project #n"
--lang <en|fr>       Story language (defaults to French on a French system)
--no-open            Don't open the browser
--no-html            Terminal summary only
--json               Raw stats as JSON, for your own dashboards
--demo               Generated demo data
```

## Supported agents

| Agent | Where it reads | Status |
|---|---|---|
| Claude Code | `~/.claude/projects` (or `$CLAUDE_CONFIG_DIR`) | ✅ |
| OpenAI Codex CLI | `~/.codex/sessions` (or `$CODEX_HOME`) | ✅ |
| Cursor, Gemini CLI, Aider, Copilot… | | 🙋 [help wanted](https://github.com/enigmavibes/vibe-wrapped/blob/main/CONTRIBUTING.md) |

Adding an agent means writing one file that turns its logs into a few event types. See [CONTRIBUTING.md](https://github.com/enigmavibes/vibe-wrapped/blob/main/CONTRIBUTING.md).

## How it works

```
~/.claude/projects/**/*.jsonl ─┐
                               ├─▶ normalized events ─▶ stats + persona ─▶ terminal summary
~/.codex/sessions/**/*.jsonl ──┘   (prompt/response/tool)                   └▶ self-contained HTML story
                                                                                └▶ PNG card (canvas)
```

Token usage is deduplicated per API response, resumed sessions aren't double-counted, and "hours" only counts time when you were actually active: gaps over 20 minutes are dropped.

## FAQ

**Why are my token numbers so big?** Most of it is *cache reads*: agents re-read your codebase context on every turn. `--json` shows the input / output / cache breakdown.

**It says no activity found.** Try `--all`, or `--year 2025`. The CLI tells you which years it found.

**Can I use it in my own tooling?** `--json` gives you everything as structured data.

## Contributing

Issues and PRs are welcome, especially **new agent sources**, **new personas** and **slide ideas**. Start with [CONTRIBUTING.md](https://github.com/enigmavibes/vibe-wrapped/blob/main/CONTRIBUTING.md).

If this made you smile, a ⭐ helps other people find it.

## License

[MIT](https://github.com/enigmavibes/vibe-wrapped/blob/main/LICENSE)
