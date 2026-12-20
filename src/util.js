import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, extname } from 'node:path';

/** Recursively list files under `dir` whose name matches `test`. Missing dirs yield []. */
export function walk(dir, test) {
  const out = [];
  if (!dir || !existsSync(dir)) return out;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile() && test(e.name)) out.push(p);
    }
  }
  return out;
}

/** Yield parsed JSON objects from a JSONL file, silently skipping broken lines. */
export async function* readJsonl(file) {
  const rl = createInterface({ input: createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line || line[0] !== '{') continue;
    try {
      yield JSON.parse(line);
    } catch {
      /* partial line or corrupt record: ignore */
    }
  }
}

export function fileMtime(file) {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}

export function toMs(ts) {
  if (ts == null) return NaN;
  if (typeof ts === 'number') return ts < 1e12 ? ts * 1000 : ts;
  return Date.parse(ts);
}

export function basename(p) {
  if (!p || typeof p !== 'string') return null;
  const parts = p.split(/[\\/]+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
}

export function countLines(s) {
  if (typeof s !== 'string' || !s.length) return 0;
  let n = 1;
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
  if (s.endsWith('\n')) n--;
  return n;
}

const LANGS = {
  '.ts': 'TypeScript', '.tsx': 'TypeScript', '.mts': 'TypeScript', '.cts': 'TypeScript',
  '.js': 'JavaScript', '.jsx': 'JavaScript', '.mjs': 'JavaScript', '.cjs': 'JavaScript',
  '.py': 'Python', '.pyi': 'Python', '.ipynb': 'Python',
  '.rs': 'Rust', '.go': 'Go', '.java': 'Java', '.kt': 'Kotlin', '.kts': 'Kotlin',
  '.swift': 'Swift', '.rb': 'Ruby', '.php': 'PHP', '.cs': 'C#', '.fs': 'F#',
  '.c': 'C', '.h': 'C', '.cpp': 'C++', '.cc': 'C++', '.hpp': 'C++', '.cxx': 'C++',
  '.m': 'Objective-C', '.scala': 'Scala', '.ex': 'Elixir', '.exs': 'Elixir',
  '.erl': 'Erlang', '.hs': 'Haskell', '.clj': 'Clojure', '.dart': 'Dart', '.lua': 'Lua',
  '.zig': 'Zig', '.nim': 'Nim', '.r': 'R', '.jl': 'Julia', '.sol': 'Solidity',
  '.vue': 'Vue', '.svelte': 'Svelte', '.astro': 'Astro',
  '.html': 'HTML', '.htm': 'HTML', '.css': 'CSS', '.scss': 'CSS', '.sass': 'CSS', '.less': 'CSS',
  '.sql': 'SQL', '.sh': 'Shell', '.bash': 'Shell', '.zsh': 'Shell', '.fish': 'Shell',
  '.ps1': 'PowerShell', '.psm1': 'PowerShell', '.bat': 'Batch', '.cmd': 'Batch',
  '.md': 'Markdown', '.mdx': 'Markdown', '.json': 'JSON', '.jsonc': 'JSON',
  '.yml': 'YAML', '.yaml': 'YAML', '.toml': 'TOML', '.xml': 'XML',
  '.gradle': 'Gradle', '.tf': 'Terraform', '.dockerfile': 'Docker', '.proto': 'Protobuf',
  '.graphql': 'GraphQL', '.gql': 'GraphQL', '.prisma': 'Prisma', '.glsl': 'GLSL', '.wgsl': 'WGSL',
};

export function languageOf(file) {
  if (!file || typeof file !== 'string') return null;
  const name = basename(file).toLowerCase();
  if (name === 'dockerfile') return 'Docker';
  if (name === 'makefile') return 'Make';
  return LANGS[extname(name)] || null;
}
