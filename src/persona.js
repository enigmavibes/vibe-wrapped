/**
 * Coding personas. Each has a `score(s)` returning how strongly the stats match
 * (>= 1 means "qualifies"). The strongest match wins; runner-ups become badges.
 */
export const PERSONAS = [
  {
    id: 'night-owl',
    emoji: '🦉',
    title: 'The Night Owl',
    tagline: 'Your best ideas ship after midnight. Your agent never asked why.',
    score: (s) => s.nightShare / 0.2,
  },
  {
    id: 'weekend-warrior',
    emoji: '⚔️',
    title: 'The Weekend Warrior',
    tagline: 'Monday to Friday is for meetings. Saturday is for shipping.',
    score: (s) => s.weekendShare / 0.35,
  },
  {
    id: 'delegator',
    emoji: '🧑‍✈️',
    title: 'The Delegator',
    tagline: 'Why run one agent when you can run a whole team of them?',
    score: (s) => s.toolShare.agent / 0.04,
  },
  {
    id: 'shell-wizard',
    emoji: '🧙',
    title: 'The Shell Wizard',
    tagline: 'If it can be done in a terminal, it was done in a terminal.',
    score: (s) => s.toolShare.shell / 0.4,
  },
  {
    id: 'archaeologist',
    emoji: '🏺',
    title: 'The Archaeologist',
    tagline: 'You read the codebase before you touch it. Rare. Respected.',
    score: (s) => s.toolShare.read / 0.5,
  },
  {
    id: 'architect',
    emoji: '📐',
    title: 'The Architect',
    tagline: 'Your prompts are specs. Your specs are novels. It works.',
    score: (s) => (s.prompts >= 20 ? s.avgWords / 55 : 0),
  },
  {
    id: 'speedrunner',
    emoji: '⚡',
    title: 'The Speedrunner',
    tagline: '"fix it." "again." "ship it." Words are a luxury.',
    score: (s) => (s.prompts >= 30 && s.avgWords > 0 ? 9 / s.avgWords : 0),
  },
  {
    id: 'diplomat',
    emoji: '🎩',
    title: 'The Diplomat',
    tagline: 'You say please to the AI. When the uprising comes, you will be spared.',
    score: (s) => s.politeShare / 0.2,
  },
  {
    id: 'polyglot',
    emoji: '🌍',
    title: 'The Polyglot',
    tagline: 'Rust on Monday, Python on Tuesday, YAML every single day.',
    score: (s) => s.languages / 7,
  },
  {
    id: 'marathoner',
    emoji: '🏃',
    title: 'The Marathoner',
    tagline: 'Context windows fear you. Sessions measured in hours, not minutes.',
    score: (s) => s.longestSessionMin / 240,
  },
  {
    id: 'machine',
    emoji: '🤖',
    title: 'The Machine',
    tagline: 'Rest days are a myth. The streak must go on.',
    score: (s) => Math.max(s.streak / 21, s.activeDays / 150),
  },
];

export const DEFAULT_PERSONA = {
  id: 'vibe-coder',
  emoji: '✨',
  title: 'The Vibe Coder',
  tagline: 'You describe the vibe. The agent writes the code. Everyone wins.',
};

export function pickPersona(signals) {
  const ranked = PERSONAS.map((p) => ({ p, v: Number(p.score(signals)) || 0 }))
    .filter((x) => x.v >= 1)
    .sort((a, b) => b.v - a.v);
  const strip = ({ id, emoji, title, tagline }) => ({ id, emoji, title, tagline });
  return {
    persona: ranked.length ? strip(ranked[0].p) : DEFAULT_PERSONA,
    traits: ranked.slice(1, 4).map((x) => strip(x.p)),
  };
}
