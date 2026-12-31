# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：把新建旅行条件、AI 工具、多日求解、条件核对、编辑重算、证据/缺口和导出同步整理成完整产品闭环；在程序层防止把“求解器有方案”误当成“已经满足全部条件”。
- 当前交付状态：主流程已经贯通并上线：新建/编辑 25 项条件 → AI 读取条件并生成路线模型 → 浏览器内求解器按日计算 → 条件核对与人工确认 → 结果查看、导出或加密同步。条件核对、人工确认及 AI 状态返回已完成本地测试和线上核对；新建条件、多日日期、编辑条件、GitHub OAuth 登录、云同步、地图和空行程入口均已上线。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：每次求解后生成 `planningAudit`，区分自动通过、未满足、无法验证和需人工确认；条件、日期或模型改动的旧核对自动失效；只有所有自动检查通过且无未确认的人工项才 `complete=true`；人工确认可记录并在依赖变化后失效；AI 上下文和求解工具返回值携带核对结果。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已发布 `9693035`，包含自动同步、地图/链接、GitHub 登录、空行程入口、新建条件、多日日期/条件编辑和条件核对闭环。
- 基准提交 / 当前功能提交：上一阶段 `b58c377 Record multi-day dates and condition editing verification`；本轮条件核对与人工确认 `9693035 Add planning audit gate and manual confirmations`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 包含确定性求解器和条件核对器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试求解器、条件核对、合并、加密和 Gist 客户端。
- 环境前提：GitHub OAuth App 已启用 Device Flow；公开 Client ID 在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布新建条件、多日日期、条件编辑和 AI 条件更新；本阶段补齐求解后的条件核对、人工确认和 AI 完成状态契约。

## 3. 当前计划与进度

- 方案：`planner.js` 导出纯函数 `auditPlanAgainstPlanning(plan, trip)`，根据 `planning` 检查方案天数、日期、时间窗、到达/返程、预算、步行上限、必去/避免项；不可自动判断的同行、住宿、交通、饮食、行动、固定安排列为人工确认。`app.js` 在求解后生成带签名的 `planningAudit`，把结果接入方案页、AI 上下文和工具返回；`planningConfirmations` 绑定 `planningSignature`、`modelSignature`、`date` 和 `planId`，任一条件变化自动失效。
- 已完成：核对器及边界测试、求解集成、签名和 stale 状态、首选方案和方案卡状态、人工确认按钮、AI 系统上下文和工具返回字段、AI 完成判定提示、空行程生成按钮的核对指令、360 px 适配、README 和资源版本更新。
- 进行中：无。条件核对闭环已提交、发布并核对线上资源。
- 下一步（1–3 个具体动作）：用户刷新页面，在「方案」查看核对报告；失败项让 AI 修正路线模型后重新求解，无法验证/需人工确认项逐条检查后可点「确认已核对」。后续可增强结构化条件映射和真实资料核验。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/planner.js`、`assets/base.css`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件：无。
- 未提交 / 未合并内容：功能代码、README 和资源版本已提交并同步到 `gh-pages`；当前只有本交接状态文件的发布核对更新待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0 |
| 条件核对器 | Node 导入 `assets/planner.js` 测试通过、失败、无法验证、人工确认、无效格式、步数换算、人均/总额预算 | 通过 | 三日样例可 `pass`（9 项自动通过）；低预算、少步行、晚于时间窗、避开项冲突为 fail；仅饮食限制为 `partial`；非人民币预算/无法解析时间为 `unverified`；无 `planning` 的澳门旧行程返回 null |
| 浏览器核对闭环 | Playwright 新建成都三日行程，载入三日模型并求解；改条件重求解 | 通过 | 先显示 9 项全部通过；编辑每天结束时间、预算、步行上限、避开项并保存后，旧核对立即失效为“需要重新求解”；重新求解显示 4 项未满足；改回并加饮食限制后显示自动通过但 1 项需人工确认 |
| 人工确认 | Playwright 点击「确认已核对」，改变条件后重新求解 | 通过 | 饮食和“避开爬山”均可由用户确认，方案与方案卡同步为通过；条件变化后旧确认不生效，重新求解需再次确认；确认存在 `planningConfirmations`，签名不匹配自动忽略 |
| AI 核对契约 | 本地模拟模型调用 `run_solver`，抓取系统上下文和工具结果 | 通过 | 系统 JSON 含 `planningAudit`、状态、计数与人工项，请求带 13 个工具；未确认时返回 `completed=false`、`needsRevision=true`、audit=partial；确认后返回 `completed=true`、audit=pass，确认数 1 |
| 移动端核对 | Playwright 在 360 px 检查方案核对面板 | 通过 | 核对面板宽 314 px、无横向溢出；人工确认按钮和方案卡状态可见 |
| 之前已发布主流程 | 之前 Playwright/Node 测试 | 通过 | 新建 25 项条件、手动编辑、AI `create_trip`/`update_trip`、多日日期与缺日校验、澳门示例 19,000 / 13,300 步、五个结果视图、地图/链接、OAuth UI、Gist 自动同步、工具调用、撤销、图片/语音 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引有 5 处 `v=20261231-1520`；`index.html`、`app.js`、`planner.js`、`base.css`、`chat.css` 的线上哈希与本地一致；应用核对/确认标记、核对器导出与确认按钮样式均已出现 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户完成设备码授权、真实 Token 的 Gist 操作；真实两台设备同时编辑同一 Trip；真实 AI 服务商生成多日路线时是否总会标全 `day`；真实 AI 是否总会根据核对失败继续修正；真实搜索/证据流程是否足以避免虚构营业时间和交通数据。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。
- 已知行为与边界：`planningAudit` 只能核对能从路线模型与行程事件读出的条件；预算按人民币比较，信息不完整或含排除项的描述会标为无法验证；必去/必做和避开项按地点名称匹配，语义类体验需人工确认；步行数和时间按行程事件估算；`partial`/`unverified` 是诚实提示，不代表路线不可用，用户可逐项人工确认。条件核对通过不等于原始坐标、营业时间和价格都是真实资料，仍需要证据或人工核对。
- 多日路线模型必须覆盖 `planning.days`；未标 `day` 的旧阶段按第 1 天处理，同一天多个阶段允许重复 `day`。编辑没有 `planning` 的旧行程首次保存时会生成结构化条件，并尽量保留已有约束。
- 退出 GitHub 登录只清除本机 Token，不会撤销 GitHub 应用授权；Gist 无事务锁，并发写可能丢失一次合并结果；没有独立邮箱/密码账号体系。实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：OAuth Token 存在浏览器 localStorage（勾选记住时）；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；共享电脑需谨慎。

## 7. 关键决策

- 决策：OAuth 使用 GitHub Device Flow，通过现有 Railway 中转代理设备码和轮询；保留手动 Token 回退，原因是没有 Client Secret 的静态页也能登录。
- 决策：自动同步采用“较新的 Trip 非聊天字段 + 对话按消息 id 合并 + 墓碑删除”，原因是在无后端条件下覆盖个人多设备场景并避免整份覆盖丢失聊天。
- 决策：新建条件保存为 `trip.planning` 并汇总到约束与 AI 上下文；表单只把名称和日期设为必填，其余可留空，让 AI 追问。
- 决策：多日模型用每个 stage 的可选 `day`（1 起始）表示第几天，日期由 `trip.date` 加偏移计算，不把 stage 序号直接当日期；这样同一天多阶段可行且改日期后自动平移，兼容旧模型。
- 决策：编辑条件保存时保留路线模型与对话并设置 `replanRequested`，不自动重算，避免模型不满足新条件时清掉旧方案。
- 决策：求解结果和条件核对分开：`solver.status=solved` 只证明给定模型内存在可行路线；`planningAudit.complete` 才证明自动可核对条件均满足且没有未确认的人工项。
- 决策：条件核对和人工确认都绑定签名，条件、日期或路线模型变动后自动失效；未能自动验证的条件显示为 `unverified`/`partial`，由用户确认或要求 AI 修正，不默认为通过。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=11
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
