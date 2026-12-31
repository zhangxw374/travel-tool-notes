# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：解决新建旅行条件的后续限制：多日路线按天计算并展示真实日期，同时支持手动编辑已保存条件和 AI 的 `update_trip` 更新 `planning`。
- 当前交付状态：条件编辑表单、AI 条件更新和求解器多日日期/星期检查已完成本地验证并上线。此前已上线的 25 个表单字段、条件上下文、自动双向同步、地图视图、GitHub OAuth 登录和空行程 AI 操作入口保持不变。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：多日路线的行程卡片按第 1…N 天显示日期；本地求解器按每天的日期检查 `closedWeekdays`；条件可由顶部「编辑条件」修改，保存后摘要、日期范围、约束和重新求解标记更新且保留路线与对话；AI `update_trip` 能更新 `planning`；天数与模型阶段不一致时给出具体缺日并保留旧方案。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、Supabase 独立账号、通用街道底图地图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 包含自动同步 `31f35f3`、地图/链接 `a483a2e`、GitHub 登录 `39a8fc4`、空白行程入口 `79fb7fb`、简化空状态 `7fca771`、条件表单 `6b92f93`、多日日期与条件编辑 `530e097` 及其后的交接文档提交；最终提交以 `git log -1` 为准。
- 基准提交 / 当前功能提交：上一阶段 `6b92f93 Expand new trip planning conditions and AI context`；本轮多日日期与条件编辑 `530e097 Support multi-day dates and editing trip conditions`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 为确定性求解器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试求解器、合并、加密、Gist 客户端。
- 环境前提：GitHub OAuth App 已注册并启用 Device Flow；公开 Client ID 配置在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转必须在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布新建旅行条件表单及其 AI 上下文；本阶段修复其多日日期和条件编辑限制。

## 3. 当前计划与进度

- 方案：`routeModel.stages[].day` 表示第几天（1 起始）；求解器以 `trip.date + (day-1)` 得到每个阶段日期和星期，用该星期检查开放窗口，并在结果的每个行程事件上附加 `day`、`date`。同一天允许重复 `day` 的多个阶段，旧模型未写 `day` 时按第 1 天处理。手动和 AI 编辑共用 `normalizePlanning`、`planningToConstraints` 和 `mergePlanningConstraints`；编辑后保留路线与对话，只标记 `replanRequested`。
- 已完成：带缓存版本的 solver 导入、日期工具、多日 stage/transfer/event `day` 校验和日期标注、按天分组行程 UI、顶部日期范围与「编辑条件」入口、复用新建对话框的编辑模式、`update_trip` 条件字段 schema 和执行逻辑、旧行程兼容、脚本/浏览器/模拟模型测试、README 更新。
- 进行中：无。本轮已提交、发布并核对线上资源。
- 下一步（1–3 个具体动作）：用户刷新页面，在「行程」中查看多日日期；点击顶部「编辑条件」修改条件并重新求解，或让 AI 用 `update_trip` 更新条件；后续真实 AI 服务商需按新规范为多日阶段标注 `day`。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/planner.js`、`assets/base.css`、`assets/chat.css`、`index.html`、`README.md`、`PROJECT_STATE.md`（本轮多日日期与条件编辑）。
- 新增文件：无。
- 未提交 / 未合并内容：功能代码已提交并同步到 `gh-pages`；当前只有本交接状态文件的发布核对更新待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0 |
| 真实设备码申请 | `curl` 经已部署中转 POST `/api/github/device/start`，使用真实公开 Client ID | 通过 | HTTP 200，返回 `device_code`、`user_code`、`verification_uri`、`expires_in=899`、`interval=5`；未在 GitHub 输入代码或授权 |
| 设备码轮询代理 | `curl` POST `/api/github/device/poll`，使用无效 device code | 通过 | HTTP 200，GitHub 返回 `incorrect_device_code`，确认代理链路可用；未获取任何真实 Token |
| OAuth 登录 UI | Playwright 模拟设备码/轮询与 `/user` | 通过 | 点击登录后显示 `ABCD-1234` 设备码面板；轮询一次取得模拟 Token；页面显示「已登录 GitHub：@test-user」，Token 写入同步配置；退出登录清除 Token，保留口令/Gist 等配置 |
| 真实应用发起登录 | Playwright 在本地页面点击「使用 GitHub 登录」，经线上中转请求真实 Client ID | 通过 | 页面显示真实的 15 分钟设备码面板；随即关闭对话框，未输入设备码、未批准授权、未保存 Token |
| 自动同步与合并 | 之前用模拟 Gist API 的 Playwright/Node 测试 | 通过 | 远端新增/删除、本机新增/删除、墓碑、对话合并和字段较新者优先均已验证 |
| 地图与链接 | 之前 Playwright 地图标签与链接注入测试 | 通过 | 17 个标记、2 条阶段路线、3 段转场、图例；URL 链接化且中文标点不并入链接 |
| 空白行程入口 | Playwright 新建空白行程并切换模型配置 | 通过 | 未配置时只显示「配置 AI 模型」；配置模拟模型并开启工具后显示「让 AI 生成路线并求解」；关闭工具后显示「开启 AI 工具」；侧栏「导入」仍保留 |
| 新建旅行条件 | Playwright 填写 25 个字段并创建三天的成都家庭游 | 通过 | `planning` 完整保存 `days=3`、成人/儿童/老人、时间、预算、兴趣、行动限制等；约束汇总为 8 组；创建后无路线模型时只显示「配置 AI 模型」，侧栏导入保留 |
| 条件汇总与旧行程兼容 | Playwright 检查摘要、默认澳门行程和新建的最小行程 | 通过 | 摘要为「我想规划 3 天的成都行程。」；默认澳门行程 `planning=null`、保留 `routeModel` 和 2 个方案；最小新行程 `planning` 有默认值且 360 px 无横向溢出 |
| AI 条件上下文 | Playwright 配置本地模拟模型并发送消息，捕获请求 JSON | 通过 | 请求 system 内容包含 `planning`、`days:3`、`pace:"balanced"` 和约束数组；模型收到完整行程上下文 |
| 新建表单响应式 | Playwright 在 360 px 打开对话框 | 通过 | 对话框宽 324 px，表单单列，内部可滚动（`scrollHeight` 1699 / `clientHeight` 704），无横向溢出 |
| 求解器多日日期 | Node 直接调用 `assets/planner.js` | 通过 | 澳门示例仍为 19,000 / 13,300 步，所有事件 `day=1/date=2027-01-03`；自定义两日模型在 2027-06-11 求解得到第 1 天 2027-06-11、第 2 天 2027-06-12，跨天转场归入下一天，星期五闭馆条件按第二天日期生效，前后事件日期正确 |
| 浏览器多日求解 | Playwright 载入三阶段三天的模型并点击「重新求解」 | 通过 | 求解器 `solved`、1 个方案、9,200 步；`stageRoutes` 带 day/date；行程视图按「第 1 天 2027-06-11 周五」「第 2 天 2027-06-12 周六」「第 3 天 2027-06-13 周日」分组；360 px 顶部无溢出 |
| 手动编辑条件 | Playwright 新建成都两日行程后点击「编辑条件」并改为三天 | 通过 | 对话框切换为「编辑旅行条件」并预填全部字段；保存后名称、天数、预算、必去、兴趣、偏好、摘要、日期范围与约束同步更新；行程 id、路线模型和对话保留，设置 `replanRequested`；旧澳门行程取消编辑后 `planning` 仍为 null、2 个方案未变 |
| 天数与模型覆盖校验 | Playwright 将已有三日模型的条件改为四天后重新求解 | 通过 | 返回「缺少第 4 天」并提示为阶段设置 `day`，`replanRequested` 保持 true，旧 3 天行程和方案未被覆盖 |
| AI `update_trip` 更新条件 | Playwright 配置本地模拟模型，截获工具调用与请求 JSON | 通过 | 工具 schema 含 28 个字段；模拟模型传 `days:3`、预算、必去、偏好、儿童和饮食后，`planning`、约束和摘要更新，`needsSolve=true`，路线模型保留；`update_trip` 后重新求解三日模型成功。旧澳门行程由 AI 加条件时原约束保留、同 id 约束重编号、旧摘要保留 |
| 缓存版本 | 修改 planner 模块后在旧浏览器缓存上加载 | 通过 | 曾出现旧 planner 缺少导出；已给 `app.js` 导入的 `planner.js` 加版本查询参数并更新资源版本，重载后控制台无错误 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | `index.html`、`app.js`、`planner.js`、`base.css`、`chat.css`、`site.css` 的线上哈希均与本地一致；索引有 5 处 `v=20261231-1450`；应用/求解器/样式标记均已出现 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户在浏览器中输入设备码并批准授权的完整流程；真实 OAuth Token 的 Gist 创建/更新；真实 OAuth Token 的自动双向同步；真实两台设备同时编辑同一 Trip；真实 AI 服务商生成的多日路线是否总会标注完整的 `day`；真实 AI 对条件编辑请求的工具调用质量。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。
- 已知行为与边界：多日路线模型必须为每个阶段标注 `day` 并覆盖 `planning.days` 的每一天；未标注 `day` 的旧阶段按第 1 天处理，行程改成多日后求解器会明确报缺日，不会按阶段序号猜测日期；同一天多个阶段允许重复 `day`。编辑没有 `planning` 的旧行程首次保存时会生成结构化条件，并尽量保留已有约束（冲突 id 会重新编号）。退出登录只清除本机 Token，不会撤销 GitHub 上的应用授权；Gist 无事务锁，并发写仍可能丢失一次合并结果；没有独立邮箱/密码账号体系。
- 外部阻塞：实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：OAuth Token 存在浏览器 localStorage（勾选记住时）；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；共享电脑需谨慎。

## 7. 关键决策

- 决策：OAuth 采用 GitHub Device Flow，通过现有 Railway 中转代理设备码和令牌轮询。
- 原因：设备码流程不需要 Client Secret，适合静态页面；GitHub 不允许浏览器直接调用设备码端点，所以使用中转；Client ID 是公开信息。
- 决策：保留手动 Token 作为回退，同时提供 GitHub 登录。
- 原因：OAuth App 配置、权限或网络异常时用户仍能使用同步。
- 决策：自动同步采用“较新的 Trip 非聊天字段 + 对话按消息 id 合并 + 墓碑删除”。
- 原因：无后端情况下覆盖个人多设备场景，避免整份覆盖导致聊天丢失。
- 决策：新建条件保存为 `trip.planning`，同时由 `planningToConstraints` 生成约束组显示并送入 AI 上下文。
- 原因：既保留结构化字段供以后编辑/求解，又让当前聊天和 AI 工具立即可用；旧行程只有在存在 `planning` 时才规范化，避免默认值污染澳门示例。
- 决策：表单只把必填限定在名称和日期；天数默认为 1，同行数量有默认值，其余条件都可留空。
- 原因：用户可以在信息不全时先建立行程，让 AI 在对话中追问，而不是被 25 个字段拦住。
- 决策：多日模型用每个 stage 的可选 `day`（1 起始）表示在行程的第几天，日期由 `trip.date` 加偏移计算；不把 stage 序号直接当日期。
- 原因：同一天可以有多个阶段（澳门示例就有两个），而且修改出发日期后所有逐日日期应自动平移；同时需兼容没有 `day` 的旧模型。
- 决策：编辑表单复用新建对话框，保存时保留路线模型与对话并设置 `replanRequested`，不自动重算；结构化条件与已有非结构化约束分开保留并合并。
- 原因：编辑条件不一定需要覆盖路线，草稿式修改应可回退；自动重算可能在模型未覆盖新天数时清掉旧方案，明确提示用户重新求解更安全。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞新建旅行条件的本地使用。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=10
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
