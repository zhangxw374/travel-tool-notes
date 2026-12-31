# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：把旅行条件表单直接内嵌在空白的「新对话」页面中，省去先点击「填写旅行条件」的步骤。
- 当前交付状态：内嵌条件表单、单份表单复用、已填内容保留、创建与编辑切换、`编辑条件` 本地指令、响应式样式和文档均已上线并核对线上资源；功能提交为 `ea7c262`。前一阶段的“打开和新建都进入空白新对话”、桌面适配、条件核对、多日日期、GitHub OAuth 和云同步保持已上线。真实 GitHub 设备码授权仍需用户回来完成。
- 验收标准：打开网页或点击「新建旅行」时，空白「新对话」的对话流中直接显示条件表单，不再出现单独的「填写旅行条件」按钮；表单仍只有一份，重新渲染不会清空已填字段；填写后可直接创建正式行程并替换占位；已有行程仍通过「编辑条件」打开编辑对话框；旧行程保留，空白占位不进入云同步。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已发布 `ea7c262`，包含自动同步、地图/链接、GitHub 登录、新建条件、多日日期/条件编辑、条件核对闭环、桌面适配、“打开和新建都进入空白新对话”及“新对话内嵌条件表单”。
- 基准提交 / 当前功能提交：上一阶段 `8bec1a4 Record new-conversation entry behavior and verification`；本轮内嵌表单 `ea7c262 Show trip conditions form inline in new conversations`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 包含确定性求解器和条件核对器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；自动化冒烟使用 `web-smoke --browsers=chrome,webkit --views=desktop,mobile`；临时 Playwright 脚本模拟 Gist 自动同步。
- 环境前提：GitHub OAuth App 已启用 Device Flow；公开 Client ID 在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布“打开和新建都进入空白新对话”；本阶段把已有的条件表单直接放进该空白对话的页面，不再复制表单或新增第二套字段监听。

## 3. 当前计划与进度

- 方案：复用唯一的内嵌点 `#new-trip-form`。`render()` 在 `isBlankTripData(trip)` 时输出 `.chat-inline-planner` 与 `#inline-trip-form-host`；`syncInlineTripForm()` 把同一个表单节点移入宿主并添加 `is-inline`，仅当 `dataset.inlineTripId` 变化时调用 `prepareNewTripForm()` 填充默认值，因此聊天或同步触发重渲染时不会清空正在填写的字段。非空白行程由 `restoreNewTripFormToDialog()` 把表单放回隐藏的编辑对话框并移除 `is-inline`。`renderBlankConversationActions()` 不再输出「填写旅行条件」按钮，空白行程的顶栏编辑按钮也隐藏。
- 提交与编辑衔接：`handleNewTripSubmit()` 优先读取 `newTripForm.dataset.inlineTripId`，其次才是 `editingTripId`；只有对话框打开时才调用 `close()`；成功创建后清除 `dataset.inlineTripId`，再渲染正式行程。`openEditTripDialog()` 会先把表单移回对话框、清除内嵌标记并填充当前行程条件。空白行程输入 `编辑条件` 时只聚焦页面内嵌表单，不弹对话框。
- 已完成：内嵌表单渲染与节点迁移、表单字段保留、创建与编辑切换、空白顶栏与本地指令适配、样式与响应式、README 和资源版本更新、桌面/移动/同步回归。
- 进行中：无。本轮“新对话内嵌条件表单”已提交、发布并核对线上资源。
- 下一步（1–3 个具体动作）：用户刷新或重新打开网页确认直接看到条件表单；后续可考虑给首次发出的对话自动生成标题，避免多条对话长期同名「新对话」。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/chat.css`、`assets/site.css`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件：无。
- 未提交 / 未合并内容：内嵌表单代码、样式、文档和资源版本已提交并同步到 `gh-pages`；当前只有本交接状态文件的线上核对更新待提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/planner.js assets/models.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0；`git diff --check` 无输出 |
| 初始内嵌表单 | Playwright 清空 `localStorage` 后加载 | 通过 | 标题「新对话 · 行旅 · 工具手记」，`#new-trip-form` 的父节点为 `#inline-trip-form-host`，全页只有 1 个 `#new-trip-form`，`#new-trip-dialog.open=false`；页面没有 `[data-action="edit-trip"]`，操作区仅「配置 AI 模型」；字段默认标题「新对话」、1 天、1 成人，提交按钮「创建行程」，取消按钮 `display:none` |
| 输入保留与创建 | 填入成都周末、成都、2 天、2 成人、2000 元；输入 `编辑条件` 后点击「创建行程」 | 通过 | 重渲染后同一表单仍在页面内，字段值全部保留，焦点在 `#new-trip-title-input`，没有弹窗；提交后 `placeholder` 移除、标题「成都周末」、`planning={days:2,adults:2}`、摘要「我想规划 2 天的成都行程。」、约束组生成；表单回到隐藏对话框，顶栏出现「编辑条件」，提示「已创建『成都周末』」 |
| 已有行程编辑 | 创建后点顶栏「编辑条件」，再取消 | 通过 | 对话框 `EDIT TRIP/编辑旅行条件/保存条件` 打开，字段与已保存条件一致，取消按钮可见；取消后关闭。新建后旧表单没有被复制 |
| 新建与切换 | 点击「新建旅行」，切换旧行程，再切回新对话 | 通过 | 新空白内嵌表单重置为默认字段并聚焦标题；旧行程选择后内嵌表单隐藏、表单节点回到对话框、顶栏出现编辑按钮；切回空白时表单再次内嵌。创建后刷新仍先选空白「新对话」并显示内嵌表单，旧行程保留在侧栏 |
| 响应式 | 在 1440×900、1024×600、901×720、360×800 检查内嵌表单 | 通过 | 所有尺寸 `documentElement.scrollWidth==innerWidth`；901 px 桌面表单宽约 521.7 px、1024 px 时 636.6 px、1440 px 时 814 px；360 px 时表单宽 304 px、单列网格、卡片宽 338 px；360 px 下聊天区可滚到底，提交按钮完整可见，页面无横向溢出 |
| 同步隔离 | Playwright 拦截 `api.github.com` 模拟 Gist，使用加密工作区触发自动同步 | 通过 | 已捕获 GET 与 PATCH；远端合并并重渲染后，当前页仍为「新对话」且内嵌表单存在；上传备份解密后为澳门一日游（云端）、本地成都、云端丽江 3 趟正式 Trip，不含 placeholder |
| 跨引擎冒烟 | `web-smoke http://127.0.0.1:8787/?v=inline-form-1644 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 资源版本更新后复测；Chrome/WebKit × desktop 1440×900/mobile 390×844 均 HTTP 200，标题「新对话 · 行旅 · 工具手记」，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |
| 前序回归 | 之前阶段的 Playwright/Node 测试 | 通过 | 空白新对话入口、旧行程保留、损坏数据回退、条件核对与人工确认、多日日期、AI `create_trip`/`update_trip`、手动编辑条件、云端同步和桌面适配在新版本中沿用；本轮重新验证了条件创建、已有行程编辑和自动同步 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引 5 处 `v=20261231-1644`；`index.html`、`app.js`、`chat.css` 线上哈希与本地一致；线上脚本出现 `syncInlineTripForm()`、`inline-trip-form-host`、`renderBlankConversationActions()`，样式出现 7 处 `chat-inline-planner` |
| 线上内嵌表单 | Playwright 清空 GitHub Pages 源 `localStorage` 后加载 | 通过 | 线上页面标题「新对话 · 行旅 · 工具手记」；表单在 `#inline-trip-form-host` 内、全页 1 个表单、对话框关闭、没有 `edit-trip` 入口按钮、取消按钮隐藏、提交按钮为「创建行程」、表单宽 814 px、无横向溢出、没有自动写入本地存储 |
| 线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/?v=inline-live-1644 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合均 HTTP 200，标题「新对话 · 行旅 · 工具手记」，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户完成设备码授权、真实 Token 的 Gist 操作；真实两台设备同时编辑同一 Trip；真实 AI 服务商生成多日路线时是否总会标全 `day`；真实 AI 是否总会根据核对失败继续修正；真实搜索/证据流程是否足以避免虚构营业时间和交通数据；手动上传/恢复路径对空白占位的端到端验证；多个浏览器标签同时打开时的空白占位竞争；真实手机浏览器与软键盘开合。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。同步隔离通过模拟 Gist 验证，真实 GitHub 授权和网络路径未重新实测。
- 已知行为与边界：每次打开都先进入空白新对话，旧行程保留在侧栏；空白新对话直接显示条件表单，空占位在创建或由 AI 写入内容后由正式内容替换并隐藏。`isBlankTripData` 忽略聊天历史，因此仅在空白对话里发送消息或本地指令时，表单仍会保留；一旦出现规划、路线、摘要或约束，它就不在内嵌显示。条件表单全页只有一个 DOM 节点；在空白对话与已有行程之间切换时，表单节点在页面和隐藏对话框之间移动，切回同一空白对话且未编辑其他行程时可以保留未提交输入。未提交输入在页面关闭后不保存。空白占位被选择或切换后可能写入本机持久化，但自动同步和上传仍排除它。桌面宽度 901–1180 px 方案单列、901–1120 px 使用较小指标字号（此前改动）。
- 多日路线模型必须覆盖 `planning.days`；未标 `day` 的旧阶段按第 1 天处理，同一天多个阶段允许重复 `day`。编辑没有 `planning` 的旧行程首次保存时会生成结构化条件。
- 内嵌表单在 360 px 下较长（卡片约 1680 px），需要向下滚动聊天区才能看到完成按钮；底部输入区始终留在视口内，按钮可通过正常滚动到达。这是已知的移动端手感取舍。
- 退出 GitHub 登录只清除本机 Token，不会撤销 GitHub 应用授权；Gist 无事务锁，并发写可能丢失一次合并结果；没有独立邮箱/密码账号体系。实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：OAuth Token 存在浏览器 localStorage（勾选记住时）；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；共享电脑需谨慎。Firefox 当前不可用，原生 Safari 与真实 Windows 系统字体未单独做自动化验证。

## 7. 关键决策

- 决策：复用 `index.html` 中唯一的 `#new-trip-form`，在空白新对话中把它从隐藏对话框移动到页面内，而不是复制一份字段和提交逻辑。
- 原因：25 个字段、默认值、校验和事件监听只有一个事实来源；保留现有表单行为并降低两份表单数据不一致的风险。
- 决策：当 `isBlankTripData(trip)` 为真时直接内嵌表单，而不只限于没有聊天记录的 `isFreshConversation`。
- 原因：空对话中先发消息不应让旅行条件随手消失；一旦正式数据出现，它就进入普通对话界面。
- 决策：去掉「填写旅行条件」按钮并隐藏空白行程顶栏的「编辑条件」；空白对话中的 `编辑条件` 命令改为聚焦内嵌表单，已有行程的「编辑条件」仍打开编辑对话框。
- 原因：旅行条件表单已在页面上直接可见，再保留一个打开同一表单的按钮只会多一次点击；已有行程仍需要单独的编辑入口。
- 决策：空白占位从自动同步、上传和手动恢复中排除；自动合并仍保留当前空白占位及其输入。表单提交后，成功创建正式旅行时才清除内嵌标记和占位状态。
- 原因：占位是界面状态而非正式行程，写入 Gist 会制造重复条目或与他端编辑冲突。
- 之前的决策保留：路线求解与条件核对分开；条件/人工确认带签名失效；多日阶段用 1 起始 `day`；桌面保留 860 px 阅读列，仅窄桌面折叠方案卡与指标。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。该项不阻塞行程规划。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=15
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
