/** Synthetic but plausible events, so anyone can try `vibe-wrapped --demo` without logs. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PROJECTS = ['rocket-api', 'pixel-forge', 'dotfiles', 'side-hustle-saas', 'ml-playground', 'portfolio'];
const FILES = ['src/server.ts', 'src/app.tsx', 'lib/engine.rs', 'train.py', 'README.md', 'styles.css', 'deploy.yml', 'cli.go', 'Dockerfile', 'schema.sql'];
const PROMPTS = [
  'fix the failing test please',
  'add dark mode to the settings page',
  'why is this so slow?',
  'refactor the auth module so tokens refresh automatically and add tests for the edge cases',
  'ship it',
  'thanks! now deploy to staging',
  'make the button bigger',
  'WHY IS PROD DOWN',
  'write a migration for the users table',
  'explain this regex',
];
const TOOLS = ['Read', 'Read', 'Edit', 'Edit', 'Bash', 'Bash', 'Grep', 'Write', 'Glob', 'Agent', 'WebSearch', 'TodoWrite'];
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2', 'gpt-5.5-codex'];

export async function* demoEvents(year = new Date().getFullYear()) {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const start = Date.UTC(year, 0, 1);
  for (let day = 0; day < 365; day++) {
    if (r() < 0.28) continue;
    const sessionsToday = 1 + Math.floor(r() * 3);
    for (let s = 0; s < sessionsToday; s++) {
      const hour = r() < 0.12 ? Math.floor(r() * 3) : 9 + Math.floor(r() * 14);
      let ts = start + day * 86_400_000 + hour * 3_600_000 + Math.floor(r() * 3_600_000) + new Date().getTimezoneOffset() * 60_000;
      const session = `demo-${day}-${s}`;
      const project = pick(PROJECTS);
      const source = r() < 0.8 ? 'claude' : 'codex';
      const model = source === 'codex' ? MODELS[3] : pick(MODELS.slice(0, 3));
      const turns = 3 + Math.floor(r() * 14);
      for (let i = 0; i < turns; i++) {
        yield { source, kind: 'prompt', ts, session, project, text: pick(PROMPTS) };
        const steps = 2 + Math.floor(r() * 6);
        for (let k = 0; k < steps; k++) {
          ts += 5_000 + Math.floor(r() * 40_000);
          yield {
            source, kind: 'response', ts, session, project, model,
            tokens: { input: 20, output: 300 + Math.floor(r() * 1500), cacheRead: 40_000 + Math.floor(r() * 60_000), cacheWrite: Math.floor(r() * 8000) },
          };
          const tool = pick(TOOLS);
          const file = pick(FILES);
          const edit = tool === 'Edit' || tool === 'Write';
          yield { source, kind: 'tool', ts, session, project, tool, files: ['Read', 'Edit', 'Write'].includes(tool) ? [file] : [], linesAdded: edit ? 5 + Math.floor(r() * 60) : 0, edit };
        }
        ts += 60_000 + Math.floor(r() * 300_000);
      }
    }
  }
}
