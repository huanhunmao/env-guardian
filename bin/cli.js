
#!/usr/bin/env node
import minimist from 'minimist';
import chalk from 'chalk';
import { scanEnvVars } from '../src/scanner.js';
import { generateExample } from '../src/generate.js';
import { validateEnv, generateTypes } from '../src/validator.js';
import { loadEnv } from '../src/runtime.js';

const args = minimist(process.argv.slice(2));
const cmd = args._[0] || 'help';
const cwd = process.cwd();

function logJson(obj) { console.log(JSON.stringify(obj, null, 2)); }

switch (cmd) {
  case 'help':
  case undefined:
    console.log(chalk.cyan(`
env-guardian CLI

用法：
  env-guardian scan             扫描代码中的环境变量键名
  env-guardian generate         生成 .env.example（含注释指令）
  env-guardian validate         校验 .env 是否完整、类型是否正确
  env-guardian types            基于 .env.example 生成 env.d.ts 类型声明
  env-guardian load             运行时加载（演示），先校验再注入 process.env
`));
    break;
  case 'scan': {
    const keys = scanEnvVars(cwd);
    console.log(chalk.green(`找到 ${keys.length} 个键：`));
    keys.forEach(k => console.log(' -', k));
    break;
  }
  case 'generate': {
    const { outfile, keys } = generateExample(cwd);
    console.log(chalk.green(`已生成 ${outfile} ，共 ${keys.length} 项`));
    break;
  }
  case 'validate': {
    try {
      const report = validateEnv(cwd);
      logJson(report);
      process.exit(report.ok ? 0 : 1);
    } catch (e) {
      console.error(chalk.red(e.message));
      process.exit(2);
    }
    break;
  }
  case 'types': {
    try {
      const out = generateTypes(cwd);
      console.log(chalk.green(`已生成 ${out}`));
    } catch (e) {
      console.error(chalk.red(e.message));
      process.exit(2);
    }
    break;
  }
  case 'load': {
    try {
      loadEnv({ cwd });
      console.log(chalk.green('环境变量已校验并加载到 process.env'));
    } catch (e) {
      console.error(chalk.red(e.message));
      process.exit(2);
    }
    break;
  }
  default:
    console.error(chalk.red(`未知命令：${cmd}`));
    process.exit(1);
}
