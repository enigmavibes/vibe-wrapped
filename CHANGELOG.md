# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-20

### Changed
- Published on npm as `@enigmavibes/vibe-wrapped` (the unscoped name was refused as too close to an existing package). The command is still `vibe-wrapped` once installed.

### Added
- **Achievements**: 17 badges unlocked by your stats (streaks, tokens, night prompts, sub-agents, languages…), shown in a new story slide and in the terminal.
- **French** (`--lang fr`): story, card, personas, achievements and terminal summary, with French number and date formats. Picked automatically on a French system.
- **Story export**: a 1080×1920 version of the card for Instagram / TikTok stories.
- **Website**: https://enigmavibes.github.io/vibe-wrapped/ with the full-screen demo at `/demo/`.

## [0.1.0] - 2026-12-20

### Added
- `npx @enigmavibes/vibe-wrapped`: reads local Claude Code and Codex CLI logs, fully offline.
- Terminal summary with sparkline and rankings.
- 13-slide animated story: totals, tokens, year heatmap, golden hour, top projects, languages, tools, models, streaks, prompt style, persona.
- Stories-style controls: tap, arrow keys, hold or <kbd>P</kbd> to pause, click a progress bar to jump.
- 1080×1350 share card with a year heatmap, native share sheet on mobile.
- 12 coding personas with secondary traits.
- `--year`, `--all`, `--source`, `--out`, `--hide-projects`, `--json`, `--demo`, `--no-open`, `--no-html`.

[0.2.0]: https://github.com/enigmavibes/vibe-wrapped/releases/tag/v0.2.0
[0.1.0]: https://github.com/enigmavibes/vibe-wrapped/releases/tag/v0.1.0
