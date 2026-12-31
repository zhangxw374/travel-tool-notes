# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：让用户每次打开网页以及每次点击「新建旅行」时，都先进入一个空白的「新对话」；只有点击「填写旅行条件」或「编辑条件」才打开条件表单。
- 当前交付状态：页面打开始终显示新对话、新建旅行进入空白新对话、空白对话的原生条件填写、自动同步隔离和既有行程保留已上线并核对线上资源；功能提交为 `210c281`。此前的完整规划流程、条件核对、多日日期、桌面适配、GitHub OAuth 和云同步保持已上线。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：有或没有本机历史行程时，打开网页当前页都是空白「新对话」，已有行程仍保留在侧栏；点击「新建旅行」或输入 `新建旅行` 都进入新的空白新对话且不弹表单；点击「填写旅行条件」才打开 NEW TRIP 条件表单，填写后占位对话转换为正式行程；重复刷新不堆积空白占位；空白占位不进入云端同步。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已发布 `210c281`，包含自动同步、地图/链接、GitHub 登录、新建条件、多日日期/条件编辑、条件核对闭环、首次启动新对话、桌面适配及“打开和新建都进入空白新对话”。
- 基准提交 / 当前功能提交：上一阶段 `4b8a3c0 Record desktop layout verification and first-launch state`；本轮 `210c281 Open blank new conversations on load and new-trip actions`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 包含确定性求解器和条件核对器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node/Playwright 脚本测试求解器、条件核对、同步过滤、合并和加密客户端。
- 环境前提：GitHub OAuth App 已启用 Device Flow；公开 Client ID 在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布桌面适配与首次启动新对话；本阶段把“新的空白对话”扩展到每次启动和每次新建旅行，同时避免占位进入云备份。

## 3. 当前计划与进度

- 方案：初始化和每次进入页面时由 `ensureFreshConversation()` 复用或创建 `placeholder: true` 的空白 Trip 并选中；侧栏和快捷栏的「新建旅行」、本地指令都调用 `startNewConversation()`。条件表单仅由 `openEditTripDialog()` 从「填写旅行条件/编辑条件」打开，空白 Trip 保存时转为正式行程。`withoutFreshConversations()` 让自动/手动同步忽略空白占位；云端合并应用 `applyCloudMergedWorkspace()` 时保留当前空白对话。
- 已完成：启动选择逻辑、新建按钮与命令、表单标题和按钮动态文案、条件创建提示、拾取原有行程、同步上传/拉取/自动合并过滤、空白占位保留、回归测试与文档。
- 进行中：无。本轮“新建/打开都进入空白新对话”的交互已提交、发布并核对线上资源。
- 下一步（1–3 个具体动作）：用户刷新或重新打开网页、点「新建旅行」和「填写旅行条件」确认；后续可考虑给首次发出的对话自动生成标题，避免多条对话长期同名「新对话」。

## 4. 改动范围

- 修改文件：`assets/app.js`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件：无。
- 未提交 / 未合并内容：功能、文档和资源版本已提交并同步到 `gh-pages`；当前只有本交接状态文件的发布核对更新待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0 |
| 无数据打开 | Playwright 清空 `localStorage` 后加载 | 通过 | 显示「新对话」，侧栏仅一个「新对话」，无需求气泡、无元数据日期；操作只有「填写旅行条件」和「配置 AI 模型」；不请求 `data/trips.json`，无残留弹窗 |
| 已有数据打开 | 注入澳门和成都行程后刷新 | 通过 | 页面仍先显示空白「新对话」并选中，侧栏可见旧行程；本机持久化中的澳门数据没被改写，点旧行程仍能查看 |
| 新建按钮与命令 | 在澳门行程点击侧栏「新建旅行」及输入 `新建旅行` | 通过 | 均切换到空白新对话，`#new-trip-dialog.close`，没有弹条件表单；侧栏只有一个未使用的「新对话」，不重复；命令回复说明先进入新对话 |
| 空白对话填写条件 | 在空白对话点「填写旅行条件」并保存成都行程 | 通过 | 对话框标题为「填写旅行条件」、kicker 为 NEW TRIP、按钮为「创建行程」；填入名称、目的地、2 天、2 成人、预算后创建成功，`placeholder` 被移除，`planning`、摘要和约束生成，旧空白项被替换 |
| 重复打开 | 在已保存行程的情况下多次刷新 | 通过 | 每次仍先选空白「新对话」，但只保留一个未使用占位，不重复堆积；旧行程保留且可切换 |
| 损坏数据回退 | 写入非法 JSON 后刷新 | 通过 | 显示新的空白对话并发出读取失败提示；不加载澳门示例，不自动弹表单 |
| 同步隔离 | Playwright 拦截 `api.github.com` 模拟 Gist，使用加密工作区触发自动同步 | 通过 | 远端合并后页面仍选「新对话」；捕获的 PATCH 备份解密后有 3 趟正式 Trip，`uploadedHasPlaceholder=false`；本机仍保留唯一的空白占位，云端备份不含它 |
| 之前主流程回归 | 之前 Playwright/Node 测试 | 通过 | 条件表单、手动编辑、AI `create_trip`/`update_trip`、多日日期、条件核对与人工确认、OAuth UI、Gist 自动同步、把路线模型交给本地求解器、地图/证据/缺口和单步撤销 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引 5 处 `v=20261231-1625`；`index.html`、`app.js` 线上哈希与本地一致；“新建旅行进入空白对话”的文案和 `ensureFreshConversation()` 等标记已出现 |
| 线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/ --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合均 HTTP 200，标题「新对话 · 行旅 · 工具手记」，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户完成设备码授权、真实 Token 的 Gist 操作；真实两台设备同时编辑同一 Trip；真实 AI 服务商生成多日路线时是否总会标全 `day`；真实 AI 是否总会根据核对失败继续修正；真实搜索/证据流程是否足以避免虚构营业时间和交通数据；手动上传/恢复路径对空白占位的端到端验证；多个浏览器标签同时打开时的空白占位竞争。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。同步隔离通过模拟 Gist 验证，真实 GitHub 授权和网络路径未重新实测。
- 已知行为与边界：每次打开都先进入空白新对话，旧行程保留在侧栏；空白新对话是占位对话，在开始聊天、填写条件、由 AI 创建行程或切换到正式行程时按规则持久化/替换。若在线空白对话已被发送消息，它会成为普通对话并继续保留，下一次打开还会出现新的空白新对话。同步过滤依赖空白占位标记；旧版本已经同步到云端的空占位不会自动删除。桌面宽度 901–1180 px 方案单列、901–1120 px 使用较小指标字号（此前改动）。
- 多日路线模型必须覆盖 `planning.days`；未标 `day` 的旧阶段按第 1 天处理，同一天多个阶段允许重复 `day`。编辑没有 `planning` 的旧行程首次保存时会生成结构化条件。
- 退出 GitHub 登录只清除本机 Token，不会撤销 GitHub 应用授权；Gist 无事务锁，并发写可能丢失一次合并结果；没有独立邮箱/密码账号体系。实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：OAuth Token 存在浏览器 localStorage（勾选记住时）；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；共享电脑需谨慎。Firefox 当前不可用，原生 Safari 与真实 Windows 系统字体未单独做自动化验证。

## 7. 关键决策

- 决策：每次打开网页都调用 `ensureFreshConversation`，始终把空白「新对话」设为当前行程；已有正式行程保留在侧栏。
- 原因：用户明确选择“打开网页和点击新建旅行都先显示空白新对话欢迎页”。复用已有的空白占位可避免每次刷新堆积无意义的会话。
- 决策：侧栏/快捷栏「新建旅行」和本地指令都不再打开条件表单，只切换到空白新对话；条件表单只从「填写旅行条件」或「编辑条件」打开。
- 原因：把“开始什么旅行”和“填写详细条件”分成两步，避免用户一打开网页就面对长表单；命名「新建旅行」也应真正新建一个对话。
- 决策：空白占位从自动同步、上传和手动恢复中排除；自动合并仍保留当前空白占位及用户的修改。
- 原因：占位是界面状态而非正式行程，写入 Gist 会制造重复条目或与他端编辑冲突。
- 决策：表单保存时复用当前空白占位并转为正式 Trip；首次成功创建后不改用另一个新建转场，减少跳转。
- 原因：用户从欢迎页填写条件后应直接看到这趟行程的结果页。
- 之前的决策保留：路线求解与条件核对分开；条件/人工确认带签名失效；多日阶段用 1 起始 `day`；桌面保留 860 px 阅读列，仅窄桌面折叠方案卡与指标。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=14
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
