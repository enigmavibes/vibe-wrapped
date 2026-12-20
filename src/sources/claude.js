import { homedir } from 'node:os';
import { join } from 'node:path';
import { walk, readJsonl, toMs, basename, countLines } from '../util.js';

export const id = 'claude';
export const label = 'Claude Code';

export function defaultDirs(env = process.env) {
  const dirs = [];
  if (env.CLAUDE_CONFIG_DIR) {
    for (const d of env.CLAUDE_CONFIG_DIR.split(/[;,]/)) if (d.trim()) dirs.push(join(d.trim(), 'projects'));
  }
  dirs.push(join(homedir(), '.claude', 'projects'));
  dirs.push(join(homedir(), '.config', 'claude', 'projects'));
  return [...new Set(dirs)];
}

const NOT_TYPED_PREFIXES = ['<command-', '<local-command', '<system-reminder', '<user-prompt-submit-hook', 'Caveat:', '[Request interrupted'];

/** Extract the text a human actually typed, or null if this user record isn't a typed prompt. */
export function promptText(rec) {
  if (rec.isMeta || rec.isSidechain || rec.isCompactSummary || rec.textNotTyped || rec.hostSaysNotTyped) return null;
  if (rec.toolUseResult !== undefined || rec.sourceToolUseID) return null;
  const c = rec.message && rec.message.content;
  let text = null;
  if (typeof c === 'string') text = c;
  else if (Array.isArray(c)) {
    if (c.some((b) => b && b.type === 'tool_result')) return null;
    text = c.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
  }
  if (!text) return null;
  const t = text.trim();
  if (!t || NOT_TYPED_PREFIXES.some((p) => t.startsWith(p))) return null;
  return t;
}

function filesFromToolInput(input) {
  if (!input || typeof input !== 'object') return [];
  const out = [];
  for (const k of ['file_path', 'notebook_path', 'path']) if (typeof input[k] === 'string') out.push(input[k]);
  return out;
}

function linesWritten(name, input) {
  if (!input) return 0;
  if (name === 'Write') return countLines(input.content);
  if (name === 'Edit') return countLines(input.new_string);
  if (name === 'MultiEdit' && Array.isArray(input.edits)) return input.edits.reduce((n, e) => n + countLines(e && e.new_string), 0);
  if (name === 'NotebookEdit') return countLines(input.new_source);
  return 0;
}

/**
 * Parse one Claude Code transcript file into normalized events.
 * `seen` dedupes across files (resumed sessions copy history into new files).
 */
export async function* parseFile(file, seen = new Set()) {
  let project = null;
  for await (const rec of readJsonl(file)) {
    if (!rec || typeof rec !== 'object') continue;
    const ts = toMs(rec.timestamp);
    if (rec.cwd && !project) project = basename(rec.cwd);
    const session = rec.sessionId || file;
    const base = { source: id, ts, session, project: rec.cwd ? basename(rec.cwd) : project };

    if (rec.type === 'user') {
      if (!Number.isFinite(ts)) continue;
      const text = promptText(rec);
      if (text == null) continue;
      const key = 'u:' + (rec.uuid || session + ts);
      if (seen.has(key)) continue;
      seen.add(key);
      yield { ...base, kind: 'prompt', text };
    } else if (rec.type === 'assistant') {
      if (!Number.isFinite(ts)) continue;
      const msg = rec.message || {};
      if (rec.isApiErrorMessage || msg.model === '<synthetic>') continue;
      // A single API response is written as several lines (one per content block) that repeat the same usage.
      const respKey = 'r:' + (msg.id || '') + ':' + (rec.requestId || '');
      if (msg.id && !seen.has(respKey)) {
        seen.add(respKey);
        const u = msg.usage || {};
        yield {
          ...base,
          kind: 'response',
          model: msg.model || null,
          sidechain: !!rec.isSidechain,
          tokens: {
            input: u.input_tokens || 0,
            output: u.output_tokens || 0,
            cacheRead: u.cache_read_input_tokens || 0,
            cacheWrite: u.cache_creation_input_tokens || 0,
          },
        };
      }
      for (const b of Array.isArray(msg.content) ? msg.content : []) {
        if (!b || b.type !== 'tool_use' || !b.name) continue;
        const key = 't:' + (b.id || respKey + b.name);
        if (seen.has(key)) continue;
        seen.add(key);
        yield {
          ...base,
          kind: 'tool',
          tool: b.name,
          files: filesFromToolInput(b.input),
          linesAdded: linesWritten(b.name, b.input),
          edit: ['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(b.name),
        };
      }
    }
  }
}

export async function* events({ dirs = defaultDirs() } = {}) {
  const seen = new Set();
  for (const dir of dirs) {
    for (const file of walk(dir, (n) => n.endsWith('.jsonl'))) {
      yield* parseFile(file, seen);
    }
  }
}
