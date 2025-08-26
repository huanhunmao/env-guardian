
import { walk, readFileSafe, uniq } from './utils.js';

/**
 * Scan source files for environment variables.
 * Supports: process.env.FOO  and import.meta.env.VITE_BAR
 */
export function scanEnvVars(cwd = process.cwd()) {
  const files = walk(cwd);
  const envRegex = /process\.env\.([A-Z0-9_]+)/g;
  const viteRegex = /import\.meta\.env\.([A-Z0-9_]+)/g;
  const found = new Set();
  for (const f of files) {
    const content = readFileSafe(f);
    let m;
    while ((m = envRegex.exec(content)) !== null) found.add(m[1]);
    while ((m = viteRegex.exec(content)) !== null) found.add(m[1]);
  }
  return uniq(Array.from(found));
}
