# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：按独立审查报告修复已确认的数据一致性、条件核对、模型协议、求解性能和界面问题，并补可执行测试与 CI。
- 当前交付状态：第一批数据安全修复已上线（功能提交 `e9f64fd`）；第二批求解器/条件核对、模型协议、自动同步和工具上下文修复已上线（功能提交 `5cfa9c3`）；第三批求解器搜索预算与界面/无障碍修复已上线并核对线上资源（功能提交 `f780601`）。仍剩 relay 限流、上传新口令提示等中低优先项。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：跨天转场可解；条件核对不再把已确认反例报成通过；Claude/Gemini 多轮工具调用协议正确；自动同步在空白、删除和失败场景可见且不反复拉取；求解器达到工作量上限时不冻结数十秒且不误报不可行；表单错误、弹窗拖选、键盘焦点、朗读状态、长文本和对比度可用；测试可复跑。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已包含第三批功能提交 `f780601`，此前有 `e9f64fd`、`5cfa9c3` 两批修复和相应验证提交。
- 基准提交 / 当前功能提交：上一阶段验证状态 `50e899f Record planner, model, and sync fix batch verification`；第三批 `f780601 Bound solver search and improve form and dialog accessibility`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器和条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 42 项）；`.github/workflows/test.yml` 在 main 推送和拉取请求时运行。
- 基线结果：前两批修复已上线。第三批处理 P1-8 的用户可见卡顿和 P2-12 的大部分界面项。

## 3. 当前计划与进度

- 第三批已完成（本地、未提交）：
  - 求解器：所有 variant/stage 共享全局工作量预算，默认 1000 ms / 2,000,000 节点。受限时 `search.limited=true`，保留旧方案并标 `replanRequested`，不把未完成当成不可行；新增 `tests/planner-search-budget.test.mjs` 六项测试。8 景点最坏输入在默认预算下约 1 秒停止，不再卡数十秒。
  - 应用衔接：`solveTrip` 用 `limited` 保存新的 solver 状态和搜索元数据，生成“搜索未完成”的专用开场/空状态/错误文案；系统提示和 `run_solver` 工具定义说明 limited 不等于不可行或最优。
  - 表单与弹窗：错误会聚焦出错的行程名称或日期字段、设置 `aria-invalid` 和 `aria-describedby`；输入修正时清除错误状态。弹窗只在遮罩按下和松开都发生在遮罩上时关闭，拖选文字滑出不会关闭或丢编辑。
  - 焦点与删除：切换或重命名对话后焦点留在对应侧栏项；删除确认默认聚焦「取消」，确认按钮和对话框均关联不可撤销说明。
  - 朗读与排版：朗读按钮在播放/结束/停止时更新“朗读/停止朗读”和 `aria-pressed`；超长方案名和步骤在卡片内换行；浅色警告标签改用更深文字；深色危险按钮改用深色文字，实测对比度 7.91:1。
  - 测试与独立回归：`npm test` 42 项通过；用独立 Playwright 浏览器在本地验证错误焦点、弹窗拖选/遮罩、删除焦点、切换/重命名焦点、朗读状态、60 字长名称和受限求解 UI。
- 进行中：第三批已提交、发布并核对线上资源；其余中低优先项尚未开始。
- 下一步（1–3 个具体动作）：处理 P2-8 relay 限流/Host/上游超时、P2-9 上传新口令前的确认；检查 P2-10 配额失败提示；真实 iPhone/iOS 输入缩放仍未验证。

## 4. 改动范围

- 修改文件（第三批）：`assets/app.js`、`assets/base.css`、`assets/planner.js`、`assets/site.css`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件（第三批）：`tests/planner-search-budget.test.mjs`。
- 未提交 / 未合并内容：第三批代码、测试、文档和资源版本 `20261231-1804`（app/base/site/icon 等）已提交并同步到 `gh-pages`；当前只有本交接状态文件的线上核对更新待提交。工作区仍有并行的 `assets/chat.css` toast 样式改动和 index 中对应的 `?v=20261231-1750` 引用，不属于本次审查修复；必须保留、不要回退。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 自动测试 | `npm test` | 通过 | 42 项全通过：语法逐文件、ID、合并/加解密、Gist 回退/大小、13 项 planner 反例、7 项模型协议、6 项搜索预算、澳门样例 |
| 跨天转场回归 | Node 真实 `validateRouteModel`/`solveModel` | 通过 | 次日 10:00 转场与次日 08:00 转场均返回 1 个方案，转场 day=2、阶段 day 对齐；样例澳门仍 19000/13300 两方案 |
| 条件核对反例 | Node 真实 `auditPlanAgainstPlanning` | 通过 | 跨午夜 fail、外币 unverified、1 万/5千/1万元正确、必去中文切分 unverified、到达前事件 fail、晚上返程 unverified、步长/全程步行 fail、模糊全程 unverified |
| 模型协议 | Node 模拟 `chatTurn`/`buildChatRequest` | 通过 | Anthropic 默认 `max_tokens=8192`，显式 17/16000 覆盖；Gemini JSON/SSE 签名保留并在下一轮 functionCall part 原样回传，不复制到并行调用，OpenAI/Anthropic 不含该字段；无真实 API Key |
| 自动同步空白拉取 | Playwright 模拟 GitHub Gist | 通过 | 本机只有空白占位时自动拉取远端正式行程，侧栏得到「云端行程」「新对话」，1 个空白占位，无 PATCH |
| 删除最后一程 | 本机仅空白 + 删除墓碑，模拟 Gist | 通过 | 捕获 PATCH，解密后 trips=[]、deletedTrips 含被删远端行程；本机保留空白对话 |
| 自动同步失败/等待 | Playwright 模拟 500 与打开导入对话框 | 通过 | 关闭对话框时显示「自动同步失败…」；重试间隔内仅 1 次请求；打开导入对话框 4.5 秒内 0 次 GET，关闭后才拉取并合并 |
| 工具上下文 | 独立浏览器模拟两轮工具请求 | 通过 | 第一轮 system 含旧标题，第二轮已含新标题且不含旧标题；`get_trip_state` 的工具结果 `trip.planning.days=2`，包含 `planningAudit`（null）和 `planningAuditStale=true`；`update_trip` 返回 `completed=false`、`needsRevision=true` |
| 搜索预算 | Node + 独立浏览器 | 通过 | 8 景点最坏输入默认约 1 秒停止；浏览器 `重新求解` 返回 `solverStatus=limited`、`plans=[]`、`replanRequested=true`，空状态为「路线搜索超出工作量上限」；交互约 1.04 秒，页面不再卡数十秒 |
| 界面/无障碍 | 独立 Chromium 自动化 | 通过 | 空格标题提交后焦点回到名称输入并标 `aria-invalid`、空输入后清除；拖选滑出编辑弹窗仍打开、真实遮罩点击关闭；删除默认焦点「取消」并关联说明；切换/重命名后焦点在侧栏对应项；朗读按钮文本与 `aria-pressed` 开始/结束/停止切换；60 字连续名称在 360 px 换行；深色危险按钮对比度 7.91:1 |
| 多标签/断点 | 第一批浏览器复测 | 通过 | 第二标签保存前合并外部新行程；跨 900px 断点重渲染，main 不 inert、输入框可聚焦 |
| 跨引擎冒烟 | `web-smoke http://127.0.0.1:8787/?v=round3-1804 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引含 4 处 `v=20261231-1804`（app/icon/base/site）和 1 处 `chat.css v=20261231-1734`；提交版 `HEAD:index.html` 与线上一致；`app.js`、`planner.js`、`base.css`、`site.css` 线上哈希与本地一致 |
| GitHub Actions | `gh run list --commit f780601 --workflow=test.yml` | 通过 | 两次 test 工作流均 `completed/success`（52945160036、52945169228）；前两批也成功 |
| 线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/?v=round3-live-1804 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合均 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 高优先项已无未修：P1-8 以工作量预算收敛（默认 1 秒/200 万节点），但没有 Worker/取消，最坏仍会同步阻塞约 1 秒；受限时即使找到候选也不返回方案，这是保守策略。
- 仍未修的已确认中优先/低优先：P2-8 relay 限流、Host 校验和上游超时、P2-9 上传新口令前确认、P2-10 配额失败提示细化；P2-4 的人工确认清除只有代码修改，尚无独立浏览器回归；P2-12 的 iOS 输入聚焦缩放未在真机验证。P2-6、P2-7、P2-9 的口令提前覆盖已在本批/前批修复，P2-6 已用独立浏览器验证。P2-1~P2-3 自动同步仍只用模拟 Gist/API 验证，真实多设备与网络环境未测。
- 模型：Anthropic/Gemini 只做请求体和模拟响应测试，没有真实付费 Key；Claude 实际 tokenizer 与 8192 上限是否覆盖更长路线未知；Gemini 签名只保留 functionCall part，文本/thinking part 签名未处理。
- 求解器：新增的日期/时间校验可能让过去能通过但日期非法的模型报错，这是预期收紧。搜索预算只限 DFS 枚举，后续报告生成仍同步；没有取消能力。
- 真实 GitHub 登录/Token 的 Gist 操作、两个设备同时编辑同一 Trip、真实移动网络限流、真实 iPhone Safari 与软键盘未验证。
- 工作区并行 toast 样式改动不属于本轮；合并或发布时注意不要误提交/覆盖。

## 7. 关键决策

- 决策：以 `day` 构造绝对分钟（`(day-1)*1440 + parseClock`），并让没有 `day` 的转场继承 next stage day（同一天则 previous day）。
- 原因：跨日转场曾把次日 10:00 当作第 1 天 10:00 截止，合法的多日路线会被判不可行；旧数据仍按 day=1 保持兼容。
- 决策：条件核对对无法可靠解析或非人民币的条件保守标 unverified/fail，而不是猜测成通过。
- 原因：条件核对是产品核心承诺，误报通过比多要求人工确认更伤可信度。
- 决策：Anthropic 默认 8192 输出预算，Gemini functionCall part 的 thoughtSignature 作为不透明字段随该调用回传，不复制到并行调用或其他协议。
- 原因：完整路线模型超过 2048 token，且 Gemini 3 系列工具往返需要原签名；显式小预算（连接/工具测试）仍保留。
- 决策：自动同步等待可用时机时暂停拉取，并在可用时再取最新远端；错误时页面提示并对同一错误去重，按 30 秒起指数退避、最长 300 秒。
- 原因：原实现会在打开对话框期间每 1.8 秒重新 GET+PBKDF2+解密；失败在对话框关闭时静默或无限施压。
- 决策：允许仅含墓碑的工作区加密同步；本机只有空白占位时也参与合并拉取，但上传仍排除空白占位。
- 原因：删除最后一趟行程需要跨设备传播，而空白占位不是正式数据；空工作区不能当成损坏文件拒绝解密。
- 决策：求解器使用所有 variant/stage 共享的全局预算（默认 1000 ms、2,000,000 节点）；达到预算时标记 `search.limited`、`solverStatus="limited"`，保留旧方案并标需要重解，不把未完成称为不可行或最优，也不返回未经证明的候选作为方案。
- 原因：原实现会对 8 景点多备选模型同步阻塞数十秒；受限时保守不覆盖，避免用户把不完整搜索的候选当成结论。
- 决策：弹窗只在指针按下和松开都落在遮罩上时关闭；表单报错聚焦名称/日期字段并设置 `aria-invalid`；删除确认默认聚焦取消并关联风险说明；切换/重命名后恢复侧栏焦点；朗读按钮展示播放状态；长文本使用 `overflow-wrap:anywhere`；浅色警告标签和深色危险按钮提高文字对比度。
- 原因：这些交互问题会丢未保存编辑、让键盘/读屏用户失去上下文或降低可读性；无需数据模型变化即可修正。
- 之前决策保留：Trip 级 AI 撤销、随机 ID 和占位转正换号、原子 `update_trip`、加载时数据 salvage 与原始备份下载、标签页保存前合并、断点重渲染、Gist raw_url 回退与 10 MB 大小保护。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=18
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
