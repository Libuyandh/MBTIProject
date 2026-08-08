# Repository Guidelines

## 项目结构与模块

这是一个 Next.js 15 的单页人格测评应用。页面与 API 路由位于 `app/`：`app/page.tsx` 管理测评流程，`app/api/` 提供事件记录和追问接口；全局样式在 `app/globals.css`。可复用的领域逻辑在 `lib/`，其中 `scoring.ts` 负责量表计算，`report.ts` 生成报告，`followups.ts` 提供安全检查与兜底问题。测试放在 `tests/`，产品约束见 `docs/specs/jianji-ai-personality-mvp.md`。

## 构建、测试与本地开发

使用 pnpm（仓库包含 `pnpm-lock.yaml`）安装依赖并执行脚本：

```bash
pnpm dev          # 启动开发服务器
pnpm build        # 生成生产构建并执行 Next.js 检查
pnpm start        # 运行已构建的应用
pnpm test         # 一次性执行 Vitest 合约测试
pnpm test:watch   # 监听模式运行单元测试
pnpm test:e2e     # 执行 Playwright 端到端测试
```

## 代码风格与命名

使用 TypeScript 严格模式，优先通过 `@/` 导入仓库内模块。沿用现有格式：双引号、分号、两空格缩进，以及对象和数组末尾逗号。React 组件使用 PascalCase（如 `Questionnaire`）；函数、变量使用 camelCase；类型使用 PascalCase；路由文件保持 Next.js 约定（如 `app/api/events/route.ts`）。将计分、报告和安全规则保留在 `lib/`，避免把领域逻辑塞入页面组件。

## 测试要求

测试框架为 Vitest，文件名使用 `*.test.ts` 并放入 `tests/`。修改计分、报告模板、追问或风险处理时，补充相应合约测试；尤其覆盖边界输入、反向计分和兜底行为。提交前运行 `pnpm test`；涉及用户流程或 API 交互时，也运行 `pnpm test:e2e`。当前未配置覆盖率阈值。

## 提交与拉取请求

现有历史采用简短的中文祈使式提交信息，例如 `实现见己人格测评 MVP`。请继续使用中文、聚焦单一变更，例如 `修正反向计分边界`。拉取请求应说明行为变化和测试结果，关联相关需求；改动界面时附截图。不得提交 `.env`、密钥或真实用户输入。追问 API 使用的 `DEEPSEEK_API_KEY` 仅应通过本地环境变量配置。
