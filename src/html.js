import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TEMPLATE = fileURLToPath(new URL('./template.html', import.meta.url));

/** Embed the stats JSON safely (no `</script>` breakout) into the self-contained story page. */
export function renderHtml(stats) {
  const json = JSON.stringify(stats).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const tpl = readFileSync(TEMPLATE, 'utf8');
  return tpl.replace('/*__DATA__*/null', () => json);
}
