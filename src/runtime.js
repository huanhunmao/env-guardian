
import fs from 'fs';
import path from 'path';
import { validateEnv } from './validator.js';
import * as dotenv from 'dotenv';

export function loadEnv(options = {}) {
  const {
    cwd = process.cwd(),
    exampleFile = '.env.example',
    dotenvFile = '.env',
    strict = true
  } = options;
  const result = validateEnv(cwd, exampleFile, dotenvFile);
  if (!result.ok && strict) {
    const msg = [
      '环境变量校验未通过：',
      ...result.missing.map(m => `缺失：${m.key}`),
      ...result.invalid.map(i => `类型错误：${i.key} (${i.reason})`),
    ].join('\n');
    throw new Error(msg);
  }
  dotenv.config({ path: path.join(cwd, dotenvFile) });
  return process.env;
}
