export function compact(n, lang = 'en') {
  if (n == null || !Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  const fr = lang === 'fr';
  const fmt = (v, s) => {
    const r = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
    return fr ? `${String(r).replace('.', ',')} ${s}` : r + s;
  };
  if (abs >= 1e12) return fmt(n / 1e12, 'T');
  if (abs >= 1e9) return fmt(n / 1e9, fr ? 'Md' : 'B');
  if (abs >= 1e6) return fmt(n / 1e6, 'M');
  if (abs >= 1e4) return fmt(n / 1e3, fr ? 'k' : 'K');
  // French groups thousands with a narrow no-break space; use a plain space for terminals.
  return fr ? Math.round(n).toLocaleString('fr-FR').replace(/\s/g, ' ') : Math.round(n).toLocaleString('en-US');
}

export function hourLabel(h) {
  if (h == null) return '—';
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function duration(min, lang = 'en') {
  if (!min) return '0 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === 'fr') return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function pct(x, lang = 'en') {
  return `${Math.round((x || 0) * 100)}${lang === 'fr' ? ' %' : '%'}`;
}
