# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：把首次启动从自动加载内置「澳门一日游」改为空白「新对话」，并让新对话与填写条件、手动新建、AI 新建、导入以及已有本机数据自然衔接。
- 当前交付状态：首次启动新对话、旧数据兼容、损坏数据回退、占位对话替换和摘要修正已在本地实现并验证，待提交发布。此前的完整流程、条件核对、人工确认、多日求解、AI 工具、同步、地图和 OAuth 登录保持已上线。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：没有本机已保存工作区时，页面显示一个标题为「新对话」的空白会话，不请求 `data/trips.json`，不显示澳门卡片、伪造的用户需求气泡或未设定的日期；已有本机保存数据照常恢复；从新对话填写条件、手动新建或让 AI 新建正式旅行后，占位对话自动移除；损坏的本机数据回退到新对话并给出提示。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 当前已发布 `060699f`，包含自动同步、地图/链接、GitHub 登录、新建条件、多日日期/条件编辑、条件核对闭环及其交接状态。
- 基准提交 / 当前功能提交：上一阶段 `060699f Record planning audit closure and verification`；本轮首次启动新对话待提交。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 包含确定性求解器和条件核对器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试求解器、条件核对、合并、加密和 Gist 客户端。
- 环境前提：GitHub OAuth App 已启用 Device Flow；公开 Client ID 在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布条件核对闭环；本阶段修改首次启动体验，不迁移或清空已有本机行程。

## 3. 当前计划与进度

- 方案：`createInitialWorkspace()` 在没有已保存工作区时创建一个 `placeholder: true`、标题为「新对话」、日期为当地今天、其余为空的 Trip；启动不再调用 `fetch('./data/trips.json')`。`isFreshConversation` 识别占位对话，界面显示新对话说明、填写条件和模型配置入口，不显示伪需求气泡。正式新建、导入合并、云端合并或 AI `create_trip` 后由 `removeFreshPlaceholders` 移除占位；首次交互会把它作为普通会话保存。
- 已完成：初始工作区创建、空对话渲染、顶部和侧栏日期隐藏、从新对话填写条件和摘要更新、手动和 AI 新建时替换占位、已有本机数据加载、损坏数据回退、导入/云端合并清理、测试与文档。
- 进行中：提交并发布本轮首次启动改造，核对线上资源。
- 下一步（1–3 个具体动作）：用户刷新或新开无痕窗口查看空白「新对话」；已有本机数据的浏览器继续显示原行程。后续可按需增加“显式恢复到新对话”的操作，但不要自动清掉用户已保存的数据。

## 4. 改动范围

- 修改文件：`assets/app.js`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件：无。
- 未提交 / 未合并内容：本轮新对话代码、README 和资源版本待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0 |
| 首次空白启动 | Playwright 清空 `localStorage` 后刷新 | 通过 | 标题为「新对话」，侧栏只有一个「新对话」；没有用户需求气泡，顶部/侧栏无日期；开场文案说明可直接描述需求或填写条件，操作为「填写旅行条件」和「配置 AI 模型」；资源列表没有 `data/trips.json`（只有应用、样式和图标），控制台 0 错误 |
| 从新对话填写条件 | Playwright 在新对话打开「编辑旅行条件」并保存 1 天成都行程 | 通过 | 表单预填标题「新对话」、当地日期、1 天、1 位成人；保存后占位标记移除，`planning` 与约束生成，摘要为「我想规划 1 天的成都行程。」；显示基本条件而不是无路线模型时的错误重算提示 |
| 新建正式旅行替换占位 | Playwright 在首次空白页手动新建「成都周末」 | 通过 | 状态中只剩 1 个正式 Trip，`new-chat-2026-12-31` 不留在侧栏；id `trip-20270115`、2 天摘要和条件正常，侧栏无多余条目 |
| AI 从新对话创建旅行 | 本地模拟模型调用 `create_trip`，请求文本移到新行程 | 通过 | AI 新建后只剩「成都周末」一项，原占位被移除；用户消息和 AI 回复都在新行程中，资源和界面文案正常 |
| 已有数据兼容 | Playwright 注入 `data/trips.json` 后刷新 | 通过 | 仍显示「澳门一日游」、原始摘要和 1 个 Trip；没有插入占位或立碑，已有保存数据未被覆盖 |
| 损坏数据回退 | 把本机状态写成非法 JSON 后刷新 | 通过 | 显示新空白对话并提示“浏览器里的旧行程无法读取，已新建一趟新对话”；不会加载内置示例；后续发消息可覆盖损坏状态 |
| 移动端首屏 | Playwright 在 360 px 打开首次空白页 | 通过 | 页面 `scrollWidth=360` 无横向溢出；两个首屏按钮同行可见，输入框可正常使用；标题与模型模式显示正常 |
| 条件核对器 | Node 导入 `assets/planner.js` 测试通过、失败、无法验证、人工确认、无效格式、步数换算、人均/总额预算 | 通过 | 三日样例可 `pass`（9 项自动通过）；低预算、少步行、晚于时间窗、避开项冲突为 fail；仅饮食限制为 `partial`；非人民币预算/无法解析时间为 `unverified`；无 `planning` 的澳门旧行程返回 null |
| 浏览器核对闭环 | Playwright 新建成都三日行程，载入三日模型并求解；改条件重求解 | 通过 | 先显示 9 项全部通过；改条件后旧核对立即失效为“需要重新求解”；重新求解显示 4 项未满足；改回并加饮食限制后显示自动通过但 1 项需人工确认；人工确认后方案卡同步为通过 |
| AI 核对契约 | 本地模拟模型调用 `run_solver`，抓取系统上下文和工具结果 | 通过 | 系统 JSON 含 `planningAudit`；未确认时返回 `completed=false`、`needsRevision=true`、audit=partial；确认后返回 `completed=true`、audit=pass，确认数 1 |
| 之前已发布主流程 | 之前 Playwright/Node 测试 | 通过 | 25 项条件、手动编辑、AI `create_trip`/`update_trip`、多日日期与缺日校验、澳门示例 19,000 / 13,300 步、五个结果视图、地图/链接、OAuth UI、Gist 自动同步、工具调用、撤销、图片/语音 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 未验证 | 待本轮提交后核对 `20261231-1555` 资源版本与本地哈希 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户完成设备码授权、真实 Token 的 Gist 操作；真实两台设备同时编辑同一 Trip；真实 AI 服务商生成多日路线时是否总会标全 `day`；真实 AI 是否总会根据核对失败继续修正；真实搜索/证据流程是否足以避免虚构营业时间和交通数据；通过导入和云端合并移除占位对话的端到端 UI；真实多设备同步初始占位对话。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。
- 已知行为与边界：首次新对话在首个实际交互前不写入 `localStorage`；只要本机已有保存的工作区就继续使用已有数据，澳门示例不会自动删除。新对话被正式行程替换时会写入删除墓碑；`data/trips.json` 保留为测试/参考文件但不再自动加载。新对话填写条件后 `replanRequested` 可能为真，但无路线模型时开场优先显示“只有基本条件”，不会先要求重算。`planningAudit` 只能核对能从路线模型与行程事件读出的条件；预算按人民币比较，信息不完整或含排除项的描述会标为无法验证；必去/必做和避开项按地点名称匹配，语义类体验需人工确认；步行数和时间按行程事件估算；`partial`/`unverified` 是诚实提示，不代表路线不可用，用户可逐项人工确认。条件核对通过不等于原始坐标、营业时间和价格都是真实资料，仍需要证据或人工核对。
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
- 决策：首次没有本机工作区时创建带 `placeholder` 标记的「新对话」，而不是把澳门示例改组名或清空已有数据。
- 原因：新用户应看到空白会话；已有用户保存的数据必须保留；占位对话在没有实际内容时随正式行程创建被替换，避免侧栏留下无用的空会话。
- 决策：启动时不再请求 `data/trips.json`，仅保留该文件作为测试和参考数据。
- 原因：示例不应成为默认产品内容；保留文件便于回归验证澳门方案与 AI 流程。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=12
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
