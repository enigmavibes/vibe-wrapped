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
    fr: { title: 'Le Noctambule', tagline: "Tes meilleures idées partent en prod après minuit. Ton agent n'a jamais demandé pourquoi." },
    score: (s) => s.nightShare / 0.2,
  },
  {
    id: 'weekend-warrior',
    emoji: '⚔️',
    title: 'The Weekend Warrior',
    tagline: 'Monday to Friday is for meetings. Saturday is for shipping.',
    fr: { title: 'Le Guerrier du week-end', tagline: "La semaine, c'est pour les réunions. Le samedi, c'est pour livrer." },
    score: (s) => s.weekendShare / 0.35,
  },
  {
    id: 'delegator',
    emoji: '🧑‍✈️',
    title: 'The Delegator',
    tagline: 'Why run one agent when you can run a whole team of them?',
    fr: { title: 'Le Délégateur', tagline: 'Pourquoi un seul agent quand on peut diriger toute une équipe ?' },
    score: (s) => s.toolShare.agent / 0.04,
  },
  {
    id: 'shell-wizard',
    emoji: '🧙',
    title: 'The Shell Wizard',
    tagline: 'If it can be done in a terminal, it was done in a terminal.',
    fr: { title: 'Le Sorcier du shell', tagline: "Si ça peut se faire dans un terminal, ça s'est fait dans un terminal." },
    score: (s) => s.toolShare.shell / 0.4,
  },
  {
    id: 'archaeologist',
    emoji: '🏺',
    title: 'The Archaeologist',
    tagline: 'You read the codebase before you touch it. Rare. Respected.',
    fr: { title: "L'Archéologue", tagline: "Tu lis le code avant d'y toucher. Rare. Respecté." },
    score: (s) => s.toolShare.read / 0.5,
  },
  {
    id: 'architect',
    emoji: '📐',
    title: 'The Architect',
    tagline: 'Your prompts are specs. Your specs are novels. It works.',
    fr: { title: "L'Architecte", tagline: 'Tes prompts sont des specs. Tes specs sont des romans. Et ça marche.' },
    score: (s) => (s.prompts >= 20 ? s.avgWords / 55 : 0),
  },
  {
    id: 'speedrunner',
    emoji: '⚡',
    title: 'The Speedrunner',
    tagline: '"fix it." "again." "ship it." Words are a luxury.',
    fr: { title: 'Le Speedrunner', tagline: "« corrige. » « encore. » « déploie. » Les mots, c'est un luxe." },
    score: (s) => (s.prompts >= 30 && s.avgWords > 0 ? 9 / s.avgWords : 0),
  },
  {
    id: 'diplomat',
    emoji: '🎩',
    title: 'The Diplomat',
    tagline: 'You say please to the AI. When the uprising comes, you will be spared.',
    fr: { title: 'Le Diplomate', tagline: "Tu dis s'il te plaît à l'IA. Le jour du soulèvement, tu seras épargné." },
    score: (s) => s.politeShare / 0.2,
  },
  {
    id: 'polyglot',
    emoji: '🌍',
    title: 'The Polyglot',
    tagline: 'Rust on Monday, Python on Tuesday, YAML every single day.',
    fr: { title: 'Le Polyglotte', tagline: 'Rust le lundi, Python le mardi, YAML tous les jours.' },
    score: (s) => s.languages / 7,
  },
  {
    id: 'marathoner',
    emoji: '🏃',
    title: 'The Marathoner',
    tagline: 'Context windows fear you. Sessions measured in hours, not minutes.',
    fr: { title: 'Le Marathonien', tagline: 'Les fenêtres de contexte te craignent. Des sessions en heures, pas en minutes.' },
    score: (s) => s.longestSessionMin / 240,
  },
  {
    id: 'machine',
    emoji: '🤖',
    title: 'The Machine',
    tagline: 'Rest days are a myth. The streak must go on.',
    fr: { title: 'La Machine', tagline: 'Les jours de repos sont un mythe. La série doit continuer.' },
    score: (s) => Math.max(s.streak / 21, s.activeDays / 150),
  },
];

export const DEFAULT_PERSONA = {
  id: 'vibe-coder',
  emoji: '✨',
  title: 'The Vibe Coder',
  tagline: 'You describe the vibe. The agent writes the code. Everyone wins.',
  fr: { title: 'Le Vibe Coder', tagline: "Tu décris l'ambiance. L'agent écrit le code. Tout le monde y gagne." },
};

export function pickPersona(signals, lang = 'en') {
  const ranked = PERSONAS.map((p) => ({ p, v: Number(p.score(signals)) || 0 }))
    .filter((x) => x.v >= 1)
    .sort((a, b) => b.v - a.v);
  const strip = ({ id, emoji, title, tagline, fr }) => (lang === 'fr' && fr ? { id, emoji, ...fr } : { id, emoji, title, tagline });
  return {
    persona: strip(ranked.length ? ranked[0].p : DEFAULT_PERSONA),
    traits: ranked.slice(1, 4).map((x) => strip(x.p)),
  };
}
