import { homedir } from 'node:os';
import { join } from 'node:path';
import { walk, readJsonl, toMs, basename } from '../util.js';

export const id = 'codex';
export const label = 'Codex';

export function defaultDirs(env = process.env) {
  const home = env.CODEX_HOME || join(homedir(), '.codex');
  return [join(home, 'sessions'), join(home, 'archived_sessions')];
}

/** Files touched and lines added by an apply_patch payload. */
export function parsePatch(patch) {
  const files = [];
  let linesAdded = 0;
  if (typeof patch !== 'string') return { files, linesAdded };
  for (const line of patch.split('\n')) {
    const m = /^\*\*\* (?:Add|Update) File: (.+)$/.exec(line);
    if (m) files.push(m[1].trim());
    else if (line.startsWith('+') && !line.startsWith('+++')) linesAdded++;
  }
  return { files, linesAdded };
}

function parseArgs(a) {
  if (a && typeof a === 'object') return a;
  try {
    return JSON.parse(a);
  } catch {
    return null;
  }
}

export async function* parseFile(file, seen = new Set()) {
  let session = file;
  let project = null;
  let model = null;
  let lastTotal = -1;
  for await (const rec of readJsonl(file)) {
    const p = rec && rec.payload;
    if (!p || typeof p !== 'object') continue;
    const ts = toMs(rec.timestamp);

    if (rec.type === 'session_meta') {
      session = p.id || session;
      if (p.cwd) project = basename(p.cwd);
      continue;
    }
    if (rec.type === 'turn_context') {
      if (p.model) model = p.model;
      if (p.cwd) project = basename(p.cwd);
      continue;
    }
    if (!Number.isFinite(ts)) continue;
    const base = { source: id, ts, session, project };

    if (rec.type === 'event_msg' && p.type === 'user_message' && typeof p.message === 'string') {
      const text = p.message.trim();
      if (!text || text.startsWith('<')) continue;
      const key = `cx:u:${session}:${ts}`;
      if (seen.has(key)) continue;
      seen.add(key);
      yield { ...base, kind: 'prompt', text };
    } else if (rec.type === 'event_msg' && p.type === 'token_count' && p.info) {
      const total = p.info.total_token_usage && p.info.total_token_usage.total_tokens;
      if (typeof total === 'number') {
        if (total === lastTotal) continue; // re-emitted (e.g. rate-limit refresh)
        lastTotal = total;
      }
      const u = p.info.last_token_usage;
      if (!u) continue;
      const key = `cx:r:${session}:${ts}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const cached = u.cached_input_tokens || 0;
      yield {
        ...base,
        kind: 'response',
        model,
        tokens: {
          input: Math.max(0, (u.input_tokens || 0) - cached),
          output: u.output_tokens || 0,
          cacheRead: cached,
          cacheWrite: 0,
        },
      };
    } else if (rec.type === 'response_item' && (p.type === 'function_call' || p.type === 'custom_tool_call' || p.type === 'local_shell_call')) {
      const key = `cx:t:${session}:${p.call_id || p.id || ts}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let tool = p.name || (p.type === 'local_shell_call' ? 'shell' : 'tool');
      let patch = null;
      if (tool === 'apply_patch') patch = typeof p.input === 'string' ? p.input : (parseArgs(p.arguments) || {}).input;
      else if (tool === 'shell' || tool === 'container.exec') {
        const args = parseArgs(p.arguments) || (p.action || {});
        const cmd = args.command;
        if (Array.isArray(cmd) && cmd[0] === 'apply_patch') {
          tool = 'apply_patch';
          patch = cmd[1];
        } else tool = 'shell';
      }
      const { files, linesAdded } = parsePatch(patch);
      yield { ...base, kind: 'tool', tool, files, linesAdded, edit: tool === 'apply_patch' };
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
