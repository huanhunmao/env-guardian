
import fs from 'fs';
import path from 'path';
import { loadDotEnv } from './utils.js';

function parseDirectives(lines, idx) {
  // Look upward for contiguous comment block
  const meta = { type: 'string', required: true, example: null, desc: '' };
  for (let i = idx - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line.startsWith('#')) break;
    const mType = line.match(/@type\s*=\s*([^\s]+)/);
    if (mType) meta.type = mType[1];
    const mReq = line.match(/@required\s*=\s*(true|false)/i);
    if (mReq) meta.required = mReq[1].toLowerCase() === 'true';
    const mEx = line.match(/@example\s*=\s*(.*)$/);
    if (mEx) meta.example = mEx[1];
    const mDesc = line.match(/@desc\s*=\s*(.*)$/);
    if (mDesc) meta.desc = mDesc[1];
  }
  return meta;
}

function parseExampleSchema(examplePath) {
  const content = fs.readFileSync(examplePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const schema = {};
  lines.forEach((line, idx) => {
    const m = line.match(/^([A-Z0-9_\.]+)\s*=/);
    if (m) {
      const key = m[1];
      const meta = parseDirectives(lines, idx);
      schema[key] = meta;
    }
  });
  return schema;
}

function coerce(type, value) {
  if (value == null) return value;
  if (type.startsWith('enum:')) {
    const opts = type.slice('enum:'.length).split(',');
    if (!opts.includes(value)) throw new Error(`应为枚举值之一: ${opts.join(', ')}`);
    return value;
  }
  switch (type) {
    case 'string': return String(value);
    case 'number': {
      const n = Number(value);
      if (Number.isNaN(n)) throw new Error('应为 number');
      return n;
    }
    case 'boolean': {
      const v = String(value).toLowerCase();
      if (!['true','false','1','0','yes','no'].includes(v)) throw new Error('应为 boolean');
      return ['true','1','yes'].includes(v);
    }
    case 'json': {
      try { return JSON.parse(value); } catch { throw new Error('应为有效 JSON'); }
    }
    default: return String(value);
  }
}

export function validateEnv(cwd = process.cwd(), exampleFile = '.env.example', dotenvFile = '.env') {
  const examplePath = path.join(cwd, exampleFile);
  const dotenvPath = path.join(cwd, dotenvFile);
  if (!fs.existsSync(examplePath)) throw new Error(`${exampleFile} 不存在，请先运行 generate`);

  const schema = parseExampleSchema(examplePath);
  const env = loadDotEnv(dotenvPath);
  const report = { ok: true, missing: [], invalid: [], unused: [] };
  const usedKeys = new Set(Object.keys(schema));

  // required & type
  for (const [key, meta] of Object.entries(schema)) {
    const raw = env[key];
    if ((raw == null || raw === '') && meta.required) {
      report.ok = false;
      report.missing.push({ key, meta });
      continue;
    }
    if (raw != null && raw !== '') {
      try { coerce(meta.type, raw); } catch (e) {
        report.ok = false;
        report.invalid.push({ key, meta, reason: e.message, value: raw });
      }
    }
  }
  // unused
  for (const k of Object.keys(env)) {
    if (!usedKeys.has(k)) report.unused.push(k);
  }
  return report;
}

export function generateTypes(cwd = process.cwd(), exampleFile = '.env.example', outFile = 'env.d.ts') {
  const examplePath = path.join(cwd, exampleFile);
  if (!fs.existsSync(examplePath)) throw new Error(`${exampleFile} 不存在，请先运行 generate`);
  const content = fs.readFileSync(examplePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const fields = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^([A-Z0-9_\.]+)\s*=/);
    if (m) {
      const key = m[1];
      // naive type parse
      let type = 'string';
      for (let j = i-1; j >= 0; j--) {
        if (!lines[j].startsWith('#')) break;
        const t = lines[j].match(/@type\s*=\s*([^\s]+)/);
        if (t) { type = t[1]; break; }
      }
      let tsType = 'string';
      if (type.startsWith('enum:')) tsType = type.split(':')[1].split(',').map(s=>`'${s}'`).join(' | ');
      else if (type === 'number') tsType = 'number';
      else if (type === 'boolean') tsType = 'boolean';
      else if (type === 'json') tsType = 'any';
      fields.append
      fields.push(`  ${key}: ${tsType};`);
    }
  }
  const dts = `declare namespace NodeJS {\n  interface ProcessEnv {\n${fields.join('\n')}\n  }\n}\n`;
  const outPath = path.join(cwd, outFile);
  fs.writeFileSync(outPath, dts, 'utf8');
  return outFile;
}
