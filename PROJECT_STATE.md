# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：按独立审查报告修复已确认的数据一致性、条件核对、模型协议、求解性能和界面问题，并补上可执行测试与 CI。
- 当前交付状态：第一批数据安全修复已上线并核对线上资源，功能提交为 `e9f64fd`；其余高优先项尚未完成。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：不再因日期相同、两个标签页或重复编号覆盖/卡死整个行程库；AI 更新失败不留下部分写入；撤销不恢复请求期间的其他行程；损坏数据可隔离并下载原始备份；Gist 超过 API 返回限制可回退读取，超大备份不能报成功。后续必须以自动测试覆盖修复，并保留现有建行程、条件编辑、云同步和内嵌表单流程。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已发布 `e9f64fd`，包含内嵌条件表单、第一批数据安全修复、测试和 CI。
- 基准提交 / 当前功能提交：基线 `3ecc1aa Record inline new-conversation form verification`；本轮第一批 `e9f64fd Fix trip identity, recovery, and sync data safety`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 包含确定性求解器和条件核对器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 测试命令：`npm test`（Node 22，无第三方依赖）；GitHub Actions 在 `.github/workflows/test.yml` 中运行同一命令。仓库此前没有测试/CI。
- 环境前提：GitHub OAuth App 已启用 Device Flow；公开 Client ID 在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转在线；云同步需要访问 `api.github.com`。
- 基线结果：审查报告在 `3ecc1aa` 上确认了 9 类高优先问题和多项中优先问题。已开始按数据安全优先修复。

## 3. 当前计划与进度

- 已完成第一批（本地，未提交）：行程和空白对话使用随机唯一编号；内嵌表单创建正式行程时分配新的 `trip-…` 编号；重复编号在加载时重新编号，损坏行程被隔离并显示原始备份下载条；Gist 超过 1 MB 时回退读取 `raw_url`，上传前拒绝超过约 10 MB 的文件；AI 撤销改为 Trip 级快照，创建行程的撤销会恢复原空白对话并移除新行程；`update_trip` 在深拷贝上完成全部校验后再提交；两个标签页保存前先合并外部最新工作区；跨 900 px 断点时重新计算抽屉和 `inert`；新增 Node 测试和 CI。
- 进行中：第一批修复已发布并核对；下一批尚未开始。第一批只关闭数据安全、恢复、Gist 回退、多标签和断点问题，不等同于审查全部关闭。
- 下一步（1–3 个具体动作）：为条件核对补表驱动回归后修复绝对时间、预算、必去项、到达/返程和步行上限（P1-5/P1-6）；修复 Anthropic 输出预算和 Gemini `thoughtSignature`（P1-7）；处理求解器主线程阻塞和剩余自动同步/工具上下文问题（P1-8、P2-1~P2-3、P2-6）。
- 未完成高优先：P1-5 跨天转场、P1-6 条件核对误报、P1-7 模型协议、P1-8 求解器卡死；中优先级 P2-1~P2-3、P2-5~P2-9 及其他界面项仍待核处理。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/sync.js`、`assets/chat.css`、`index.html`、`README.md`、`PROJECT_STATE.md`、`.gitignore`。
- 新增文件：`assets/ids.js`、`package.json`、`tests/ids.test.mjs`、`tests/sync.test.mjs`、`tests/planner.test.mjs`、`tests/syntax.test.mjs`、`.github/workflows/test.yml`。
- 未提交 / 未合并内容：第一批功能、测试、CI、文档和资源版本 `20261231-1734` 已提交并同步到 `gh-pages`；当前只有本交接状态文件的线上核对更新待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 自动测试 | `npm test` | 通过 | 14 项全部通过：语法逐文件、随机编号、基本合并、加解密、截断 Gist `raw_url` 回退、10 MB 上传拒绝、示例求解两方案 19000/13300 |
| 新建与内嵌创建 | Playwright 清空存储后提交内嵌表单「编号测试」 | 通过 | 占位 ID 为 `new-chat-<uuid>`，创建后变为新的 `trip-<uuid>`；存储只有一个正式行程，旧占位不再复用同一个 ID |
| 工具原子性 | 模拟模型调用 `update_trip({title,summary,constraints:"bad"})` | 通过 | 返回失败后行程标题仍为「编号测试」、摘要/约束完全不变；没有撤销按钮，也没有“已执行”记录 |
| 撤销隔离 | AI 请求修改行程 A 期间删除行程 B，再点撤销 | 通过 | 撤销后 A 标题恢复，B 保持删除且墓碑存在；不会复活的 B 不会重建 |
| 新建撤销 | 模拟模型 `create_trip` 后点撤销 | 通过 | 新建行程移除并写墓碑，原「新对话」占位恢复，占位墓碑清除，撤销条消失 |
| 撤销持久化 | 有效 AI 更新后刷新页面并点击撤销 | 通过 | 刷新后仍在目标行程显示撤销条，撤销版本为 2；撤销后标题恢复，其他正式行程保持不变 |
| 损坏数据恢复 | 写入重复编号 + 一条无效日期行程后加载 | 通过 | 侧栏保留 2 趟可读行程并新增「新对话」，重复编号变随机，坏行程跳过；顶部出现原始备份提示和下载/关闭按钮；存储写入 3 条唯一编号 |
| 原始备份闭环 | 点「关闭提示」后刷新 | 通过 | `travel-tool-notes.recovery.v1` 被移除，提示不再出现，恢复后的行程仍可加载 |
| 多标签页 | A 新建行程，B 仍为旧页面，随后在 B 切换行程 | 通过 | B 保存前合并外部工作区，切换后侧栏出现 A 的新行程；A 刷新后新行程仍存在，未再被旧状态覆盖 |
| 断点切换 | 390 px 打开抽屉后直接调到 1024 px | 通过 | 页面自动重渲染，主区 `inert=false`，输入框可聚焦，桌面侧栏展开且顶栏切换按钮隐藏 |
| 跨引擎冒烟 | `web-smoke http://127.0.0.1:8787/?v=batch1-1734 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | Chrome/WebKit × desktop/mobile 四个组合 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |
| 前序功能 | 之前阶段的 Playwright/Node 测试 | 通过 | 空白新对话入口、内嵌表单、条件创建/编辑、自动同步、桌面适配等已上线流程在本轮回归中保持；未改动求解器和模型协议 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引 5 处 `v=20261231-1734`；`index.html`、`app.js`、`sync.js`、`ids.js`、`chat.css` 线上哈希与本地一致；新恢复、合并、断点和 Gist 回退标记已出现 |
| GitHub Actions | `gh run list --commit e9f64fd --workflow=test.yml` | 通过 | 同一提交的 2 个工作流运行均 `completed/success`（52941072344、52941082178） |
| 线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/?v=batch1-live-1734 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合均 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 尚有已确认未修：P1-5 跨天转场、P1-6 条件核对的 8 个反例、P1-7 Anthropic/Gemini 协议、P1-8 8 景点求解冻结；这些仍会在真实用户场景中出现，不能把本批完成当成审查全部关闭。
- 中优先未修：自动同步在只有空白占位时不会拉取远端、删除最后一趟正式行程不会上传墓碑、自动同步失败在关闭对话框时静默、延迟应用时重复拉取解密、人工确认跨求解保留、`get_trip_state` 缺少 `planning/planningAudit`、无 ID 聊天合并重复、同步口令提前落盘、relay 限流、部分无障碍/长文本问题。
- 第一批残余风险：随机编号对旧版本已经发生冲突的跨设备数据不能凭空区分；本机重复编号可恢复，但两端不同行程若都以旧版相同 `trip-YYYYMMDD` 同步且未形成重复本地状态，仍需后续冲突策略。两标签页并发写入的极端竞态（同时读取后同时写入）尚未用 Web Locks，且当前只在写入或重新加载时看到其他标签页的修改，不会实时推送；真实两台设备同时编辑同一 Trip 也未测试。
- Gist 大文件：`raw_url` 回退由模拟响应测试，未用真实超过 1 MB 的 Gist 验证 CORS；10 MB 限制来自 GitHub 文档，上传被拒绝的提示未在真实 Gist 上验证。真实 GitHub 登录与 Gist 读写仍未实测。
- 模型协议和性能项尚未修复；没有真实付费 API 或真实超大 Gist 测试。Firefox 当前不可用，原生 Safari 与真实 Windows 系统字体未单独自动化验证。

## 7. 关键决策

- 决策：新行程和空白占位使用 `crypto.randomUUID()` 派生 ID，前缀分别为 `trip` 和 `new-chat`；内嵌表单转正式行程时重新分配 `trip-…` 编号。
- 原因：原来按日期生成的编号在跨设备或同一天多趟时碰撞，后果是静默覆盖或整库加载失败；随机编号消除了生成层面的冲突。
- 决策：AI 撤销只保存目标 Trip 的 JSON 快照和原/新 Trip id；创建行程时记录要恢复的占位和目标新行程，撤销时按 id 替换/移除，不恢复整个 workspace。
- 原因：请求期间对其他行程的改名、删除、编辑不属于这次 AI 操作，整库恢复会制造更强的数据丢失；Trip 级撤销保留旧能力并隔离并发操作。
- 决策：`update_trip` 在深拷贝上完成所有字段校验和派生，只有全部成功才替换 workspace 中对应 Trip；失败时不调用 `persistState`，也不记录已执行。
- 原因：工具参数由模型生成，后置字段失败不能留下前面已写入的部分修改。
- 决策：页面加载时若严格 `normalizeState` 失败，先逐趟 salvage：坏行程隔离、重复编号重新编号、保留可读行程并把原始 JSON 放到恢复键和下载条中。
- 原因：一键损坏不应让全部行程不可见，也不能在用户不知情时覆盖原数据。
- 决策：保存前读取 localStorage；若与上次本机写入不同，先与本机其他标签页的状态合并。跨 900 px 断点重新渲染侧栏状态。
- 原因：直接整库写入会让旧标签页覆盖新标签页；移动/桌面状态不能只依赖页面加载时的 `matchMedia`。
- 决策：Gist API 返回 `truncated` 时用响应的 `raw_url` 读取完整文件；上传前在客户端限制约 10 MB 并在失败时明确提示。
- 原因：GitHub API 只返回约 1 MB 内容；不能把上传成功当作可恢复，也不能读取截断 JSON。
- 之前决策保留：路线求解与条件核对分开；条件/人工确认带签名失效；多日阶段用 1 起始 `day`；桌面保留 860 px 阅读列；空白占位不参与自动同步上传。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=16
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
