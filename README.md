
# env-guardian 🛡️

> 一款**小而强**的开源工具：自动扫描代码中的环境变量、生成 `.env.example`、校验 `.env` 完整性与类型，并提供**运行时代码**安全加载配置。适合前端/Node/全栈项目，一分钟接入。

## 优势

- **刚需痛点**：团队经常缺 `.env.example`、线上因缺变量或类型不对而翻车。
- **0 侵入**：不用改现有项目结构，直接跑 CLI。
- **类型友好**：从注释生成 `env.d.ts`，TS 代码智能提示。
- **可读可维护**：在 `.env.example` 里用注释声明类型/可选性/示例值。

## 快速开始

```bash
pnpm add -D env-guardian
# 或者
npm i -D env-guardian
yarn add -D env-guardian
```

在你的项目根目录执行：

```bash
npx env-guardian generate   # 扫描并生成 .env.example（含注释）
npx env-guardian validate   # 基于 .env.example 校验 .env
npx env-guardian types      # 生成 env.d.ts（可选）
```

> 默认扫描后缀：`.js .ts .jsx .tsx .vue`，忽略 `node_modules/.git/dist/build` 等。

## 注释指令（写在变量上方）

- `@type=<string|number|boolean|json|enum:a,b,c>`
- `@required=<true|false>`（默认 `true`）
- `@example=<示例值>`
- `@desc=<变量描述>`

示例：

```dotenv
# @type=enum:dev,staging,prod
# @required=true
# @example=dev
# @desc=当前运行环境
NODE_ENV=

# @type=number
# @required=false
# @example=6379
# @desc=Redis 端口（可选）
REDIS_PORT=
```

## 运行时校验与加载

在你的应用入口（如 `src/main.ts`）中：

```ts
// ESM
import { loadEnv } from 'env-guardian/dist/runtime'; // 或 src/runtime.js（本仓库）

// 先校验，再加载到 process.env，失败会抛错
loadEnv({ strict: true });

// 之后安全使用：
const port = Number(process.env.PORT);
```

> 若你直接在项目中引入本仓库源码：`import { loadEnv } from './src/runtime'` 即可。

## GitHub Actions 集成（防止把错/漏配置发到生产）

`.github/workflows/env-validate.yml`：

```yaml
name: env-validate
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm i -D env-guardian
      - run: npx env-guardian generate
      - run: npx env-guardian validate
```

## 常见问题

- **找不到所有变量？** 目前基于静态正则扫描 `process.env.FOO`、`import.meta.env.VITE_BAR`，如果你动态拼接键名将无法识别，建议在代码中明确键名。  
- **类型更复杂怎么办？** 可用 `@type=json` 并写 JSON 字符串，或将复杂对象写到配置文件再用路径变量引用。  
- **Monorepo 支持？** 在每个 package 里分别执行即可；后续版本可增加 `--root`、`--ignore` 等参数。

## 开发

```bash
pnpm i
pnpm dev
```

目录结构：

```
env-guardian/
  bin/cli.js
  src/
    generate.js
    scanner.js
    validator.js
    runtime.js
    utils.js
  package.json
  README.md
  LICENSE
```

## Roadmap

- [ ] CLI 参数：`--include/--exclude/--root`
- [ ] Monorepo 一键扫描与聚合 schema
- [ ] VSCode 扩展（高亮缺失变量）
- [ ] 更多框架适配（Next/Nuxt/Svelte/VitePress 等）

## 许可

MIT
