/**
 * Badges unlocked by a year of stats. `test(s)` receives the signals built in stats.js.
 * Texts exist in every supported language so the story can be localized.
 */
export const ACHIEVEMENTS = [
  { id: 'hello-world', emoji: '👋', test: (s) => s.prompts >= 1,
    en: ['Hello, World', 'Sent your first prompt'], fr: ['Hello, World', 'Premier prompt envoyé'] },
  { id: 'on-fire', emoji: '🔥', test: (s) => s.streak >= 7,
    en: ['On Fire', 'A 7-day streak'], fr: ['En feu', '7 jours d\'affilée'] },
  { id: 'unstoppable', emoji: '🚀', test: (s) => s.streak >= 30,
    en: ['Unstoppable', 'A 30-day streak'], fr: ['Inarrêtable', '30 jours d\'affilée'] },
  { id: 'regular', emoji: '📅', test: (s) => s.activeDays >= 100,
    en: ['Regular', '100 active days'], fr: ['Habitué', '100 jours actifs'] },
  { id: 'centurion', emoji: '💯', test: (s) => s.busiestDay >= 100,
    en: ['Centurion', '100 prompts in a single day'], fr: ['Centurion', '100 prompts en une journée'] },
  { id: 'midnight', emoji: '🌙', test: (s) => s.nightPrompts >= 50,
    en: ['Midnight Shipper', '50 prompts between midnight and 5 AM'], fr: ['Livreur de minuit', '50 prompts entre minuit et 5 h'] },
  { id: 'marathon', emoji: '🏃', test: (s) => s.longestSessionMin >= 180,
    en: ['Marathon', 'A 3-hour session'], fr: ['Marathon', 'Une session de 3 heures'] },
  { id: 'millionaire', emoji: '💰', test: (s) => s.tokens >= 1e6,
    en: ['Token Millionaire', '1M tokens processed'], fr: ['Millionnaire', '1 M de tokens traités'] },
  { id: 'billionaire', emoji: '🌌', test: (s) => s.tokens >= 1e9,
    en: ['Token Billionaire', '1B tokens processed'], fr: ['Milliardaire', '1 Md de tokens traités'] },
  { id: 'novelist', emoji: '📚', test: (s) => s.novels >= 10,
    en: ['Novelist', 'Your agents wrote 10 novels'], fr: ['Romancier', 'Tes agents ont écrit 10 romans'] },
  { id: 'line-lord', emoji: '✍️', test: (s) => s.linesWritten >= 100_000,
    en: ['Line Lord', '100K lines written by AI'], fr: ['Seigneur des lignes', '100 K lignes écrites par l\'IA'] },
  { id: 'toolsmith', emoji: '🛠️', test: (s) => s.toolCalls >= 10_000,
    en: ['Toolsmith', '10K tool calls'], fr: ['Forgeron', '10 K appels d\'outils'] },
  { id: 'fleet', emoji: '🧑‍✈️', test: (s) => s.agentCalls >= 100,
    en: ['Fleet Commander', 'Launched 100 sub-agents'], fr: ['Amiral', '100 sous-agents lancés'] },
  { id: 'polyglot', emoji: '🌍', test: (s) => s.languages >= 5,
    en: ['Polyglot', '5 languages touched'], fr: ['Polyglotte', '5 langages touchés'] },
  { id: 'gentle', emoji: '🎩', test: (s) => s.polite >= 100,
    en: ['Gentle Soul', 'Said please 100 times'], fr: ['Âme bien élevée', '100 « s\'il te plaît »'] },
  { id: 'rage', emoji: '🔊', test: (s) => s.shouty >= 10,
    en: ['CAPS LOCK', 'Shouted at your agent 10 times'], fr: ['MAJUSCULES', 'A crié sur son agent 10 fois'] },
  { id: 'two-agents', emoji: '🤝', test: (s) => s.sources >= 2,
    en: ['Open Relationship', 'Used more than one agent'], fr: ['Infidèle', 'A utilisé plusieurs agents'] },
];

export function unlockAchievements(signals, lang = 'en') {
  return ACHIEVEMENTS.map(({ id, emoji, test, ...t }) => {
    const [title, desc] = t[lang] || t.en;
    return { id, emoji, title, desc, unlocked: !!test(signals) };
  });
}
