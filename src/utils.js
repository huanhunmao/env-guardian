
import fs from 'fs';
import path from 'path';

export function walk(dir, exts = ['.js', '.ts', '.jsx', '.tsx', '.vue']) {
  const results = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of list) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules','.git','dist','build','.next','.output'].includes(entry.name)) continue;
      results.push(...walk(full, exts));
    } else {
      if (exts.includes(path.extname(entry.name))) results.push(full);
    }
  }
  return results;
}

export function readFileSafe(p) {
  try { return fs.readFileSync(p,'utf8'); } catch { return ''; }
}

export function uniq(arr) {
  return Array.from(new Set(arr)).sort();
}

export function ensureJSON(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

export function loadDotEnv(dotenvPath) {
  const raw = readFileSafe(dotenvPath);
  const lines = raw.split(/\r?\n/);
  const kv = {};
  for (const line of lines) {
    if (!line || /^\s*#/.test(line)) continue;
    const m = line.match(/^\s*([A-Z0-9_\.]+)\s*=\s*(.*)\s*$/);
    if (m) {
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      kv[m[1]] = v;
    }
  }
  return kv;
}
