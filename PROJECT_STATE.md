# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人信息。

## 1. 当前任务

- 目标：检查 GitHub 仓库 `zhangxw374/travel-tool-notes` 与 GitHub Pages 线上「行旅 · 工具手记」程序，确认仓库/CI/部署状态，并用独立浏览器复测关键流程，修复检查中确认的问题。
- 当前交付状态：检查基线为 `735adc6`（资源版本 `20270102-1833`）；GitHub Actions Test 成功、Pages `built`、Issue/PR 为 0，线上文件与本地一致。本批修复提交 `3b689f4` 已推送 `origin/main` 与 `gh-pages`，Pages 构建成功并上线资源版本 `20270102-1905`，独立 Chromium 已在线复测；状态记录提交随后同步。
- 本批验收标准与结果：
  1. 修复「路线搜索达到工作量上限且没有旧方案」时的空状态主按钮：不再指向因已有 routeModel 而必然失败的 AI 生成入口，改为可用的本地「重新求解」。**通过**：线上注入合法 limited 行程，按钮点击后生成 1 个方案、solver 变 `solved`，无控制台错误。
  2. 修复尚无路线模型时输入「重新求解」仍提示导入 routeModel-only JSON 的过期文案；改为先由 AI 根据条件生成路线。**通过**：线上新建临时行程后执行该指令，得到新提示，旧导入文案不再出现。
  3. 前序能力不回归：创建/刷新/删除行程、无标题校验、提交条件后自动规划、内部指令隐藏、方案与核对渲染。**通过**。
  4. GitHub 与线上依赖健康：Actions、Pages、线上资源版本/哈希、relay `/health`、搜索、天气、路线和 GitHub 设备码申请端点。**通过**（设备码仅验证申请，不做真实授权）。
  5. 交付证据：Node 测试、语法检查、Chrome/WebKit 桌面/手机冒烟与 axe、Lighthouse、独立 Chromium 线上关键流程。**通过**。
- 本批验证摘要：`npm test` 111/111（19 组）；`node --check` 通过；`check-web-project` 退出码 0，四组 HTTP 200、0 控制台/页面/请求/HTTP 错误、0 axe serious-critical，Lighthouse 0.78/1/1/1；线上 `web-smoke` 四组通过；线上模拟 AI 提交 3 天条件后自动请求 `get_route_model_guide → apply_route_model → final`，生成 1 个方案、`stage.day` 1–3、`planningAudit.complete=true`、页面无内部提示，控制台 0 错误；线上临时行程创建/刷新/删除正常。详见第 5 节本批行。
- 不在范围：不处理真实模型 DSML 原始工具标记/偶发请求失败（延续已知未修复项），不改模型协议、relay、同步格式、求解器算法；不触碰用户正常 Safari 数据。
- 约束条件：不引入构建工具或第三方依赖；保持前序 111 项测试；只改本次确认的两处界面行为及资源版本；用户已授权功能提交、推送和 GitHub Pages 部署。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`（末节包含 UX-1～UX-11 的产品体验专查）
- 接手基线 / 当前分支：`main`、`origin/main`、`gh-pages` 当前均为 `3b689f4`；检查基线为 `735adc6`；此前 `ac0d9d9`（自动规划）等提交均已推送。Pages 从 `gh-pages` 根目录部署。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器/条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` 可选 Node.js 中转
- 入口 / 启动方式：`python3 -m http.server 8899 --bind 127.0.0.1 --protocol HTTP/1.1`，打开 `http://127.0.0.1:8899/`；中转 `PORT=8080 node relay/server.mjs`。README 的本地预览命令绑定回环并使用 HTTP/1.1。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 **111 项**，测试文件 19 组）；交付前运行 `node scripts/check-web-project.mjs` 本地门禁
- 当前资源版本：`20270102-1905`；`index.html` 与 `assets/app.js`、`assets/sync.js`、`assets/trip-export.js` 的模块导入已同步；`assets/route-plan.js`、`assets/ai-timeout.js` 及前序各模块保持；本批仅改 `assets/app.js` 两处界面逻辑和版本引用，其余 JS 行为未动。
- 本批修改前基线：`npm test` 111/111（19 组）通过；线上 `web-smoke` 四组通过；本批不新增测试文件，沿用 111 项测试与浏览器回归。

## 3. 当前计划与进度

- 已完成——GitHub 线上健康检查与两处修复（当前，2027-01-02）：
  - 仓库与部署：`main`/`gh-pages` 在检查前均为 `735adc6`；GitHub Actions `Test` 两次均 success，`pages build and deployment` success；Pages 最新构建 `built`、来源 `gh-pages`、`https_enforced=true`；Issue 与 PR 均为 0；线上 `index.html` 含 5 处 `v=20270102-1833`，核心静态文件与本地哈希一致；relay `/health` 200，`/api/search`、`/api/weather?location=...`、`/api/map/route` 200，`/api/github/device/start` 200（未完成真实授权）。
  - 线上复现问题 1：向线上页面注入 `routeModel` + `solver.status='limited'` + 无 `plans` 的合法行程，配置模拟 AI 后空状态出现「重新生成路线并求解」（`data-action="plan-route"`）；点击仅 toast「当前行程无法再生成路线方案，请检查条件或配置。」，因为 `canGenerateRoutePlan` 对有 `routeModel` 的行程返回 false；同一状态用输入框「重新求解」可成功。根因是 `renderPlans` 的 limited 分支复用了只能用于无路线模型状态的 `renderPlanStartActions()`。
  - 修复 1：`assets/app.js` 的 limited 分支改为直接渲染本地快捷指令按钮 `<button data-action="quick-command" data-command="重新求解">重新求解</button>`；不改变 `canGenerateRoutePlan` 的保护，不自动覆盖已有 routeModel。
  - 线上复现问题 2：新建无 routeModel 的行程后输入「重新求解」，回复仍为「这趟旅行还没有路线模型。可以在「导入」里粘贴包含 routeModel 的 JSON。」，与当前已移除 routeModel-only JSON 导入不一致。
  - 修复 2：`solveTrip` 的无 routeModel 提示改为「这趟旅行还没有路线模型。请先让 AI 根据条件生成路线，然后再重新求解。」。
  - 资源版本由 `20270102-1833` 升至 `20270102-1905`：`index.html`、`assets/app.js`、`assets/sync.js`、`assets/trip-export.js` 的 `?v=` 引用同步。
  - 修复后验证：本地 Chrome 注入 limited 状态，按钮文案「重新求解」、点击后 1 个方案且 solver `solved`，控制台 0 错误；本地新建行程后「重新求解」显示新提示；线上部署后同样复测通过。
  - 提交与部署：功能提交 `3b689f4`（`Fix limited search retry and stale route guidance`）已推送 `origin/main` 与 `origin/gh-pages`（两者同为 `3b689f4`）；Pages 构建 `built`（2027-01-02T11:06:59Z），线上 `index.html` 引 `v=20270102-1905`；Actions `Test` 两次 success，`pages build and deployment` success。
  - 线上回归：独立 Chromium 对线上新版复测空标题校验、创建「线上检查-临时」、刷新后保留、搜索/缺省提示、删除行程；路由级模拟 AI 复测 3 天自动规划（`days=3`、`stage.day=[1,2,3]`、1 plan、审计 pass、页面无隐藏指令），均 0 控制台错误；DSML 模拟文本仍原样显示（已知未修复项，本次未改协议）。
- 已完成——UX 第一批：无 Key 的“查看示例/导入已有路线”入口、示例幂等载入、方案 A/B 选择联动行程/地图/指标/核对/持久化与旧数据回退；新增 `assets/plans.js` 与 3 项 Node 测试。
- 已完成——UX 第二批：`verified` 显示为“已附来源”，证据可点 URL 来源；待核实 KPI 包含未决缺口 + 未核实证据；人工确认可撤销，徽标/摘要区分系统自动项与用户自行确认；模型 prompt 要求直接查阅来源才标 verified。
- 已完成——UX 第三批：缺口页可填写处理说明并标记解决，已解决可重新打开；安全/持久化/焦点、阻塞缺口 replan 标记、AI pending 时禁用；新增 `assets/gaps.js` 与 3 项 Node 测试。
- 已完成——UX 第四批：新对话表单标题默认为空，阻止“新对话”误建正式行程；可选区默认折叠；未提交草稿写入 `travel-tool-notes.new-trip-draft.v1`，刷新/重开恢复、成功创建清除，编辑已有行程不复用草稿。
- 已完成——UX 第五批：证据页可手动新增/编辑；标题/内容/状态校验、`verified` 必须来源；编辑保留 ID/位置/detail；旧行程缺省证据数组可新增；新增 `assets/evidence.js` 与 3 项 Node 测试。
- 已完成——UX 第六批：空白新对话在滚动区与输入区之间增加常驻“创建行程”提交栏；内嵌表单底部重复按钮隐藏；编辑对话框保留“保存条件”；真实 Chromium 覆盖首屏可见、校验、滚动不遮挡、键盘创建和 320/390/1024/1440 布局。
- 已完成——UX 第七批：行程页编辑模式可对阶段内景点上移/下移或跳过/恢复；写入 `routeModel.stages[].fixedOrder` / `skippedPlaces` 并立即重新求解；失败回滚；新增 `assets/route-edit.js` 与 4 项 Node 测试。
- 已完成——UX 第八批：行程页“调整时间”，按日期分组平移当天所有事件并保留时长/“左右”后缀；只修改当前方案，核对有效时重算核对，支持还原；新增 `assets/day-time.js` 与 3 项 Node 测试。
- 已完成——UX 第九批：窄屏方案比较卡排在核对卡之前，完整核对日志收进默认折叠的“核对详情”；确认/撤销后保持展开与焦点；窄屏标签、编辑条件、确认按钮等提升到 44px。
- 已完成——UX 第十批：结果卡增加“复制行程文本 / 下载 Markdown / 打印 / PDF”；顶栏增加“查看结果”，选中带结果行程/载入示例时自动定位；新增 `assets/trip-export.js` 与 3 项 Node 测试。
- 已完成——UX 第十一批：
  - `assets/evidence.js` 新增 `deleteTripEvidence(trip, evidenceId, evidenceIndex)`：按 ID 或索引定位、只 `splice` 目标、返回 `removed` 和 `index`；找不到或 Trip 缺失返回失败；新增 `tests/evidence.test.mjs` 删除用例（按 ID、按索引回退、缺失、空 Trip）。
  - `assets/app.js` 的 `renderEvidence` 在每条证据的“编辑”旁增加“删除”，通过 `data-action="delete-evidence"`、证据 ID/索引定位，AI pending 时与编辑一样禁用。
  - 新增 `#evidence-delete-dialog`：`aria-labelledby`/`aria-describedby`、说明文字、取消/“删除这条证据”按钮；打开时默认聚焦取消，不删除任何数据。
  - 新增 `openEvidenceDeleteDialog` / `confirmDeleteEvidence`：打开前检查 AI pending；确认时再次检查 pending，调用纯逻辑删除，清除 AI 撤销，持久化并重渲染；更新 KPI；删除后优先聚焦下一条/上一条证据的“编辑”，无剩余证据时聚焦“添加证据”。
  - 取消/Escape/遮罩走通用 dialog close，焦点回原“删除”按钮；确认删除时清空 `deletingEvidence` 以免关闭监听回焦点到已删除按钮。
  - `base.css` 证据操作栏改为可换行并加间距；≤900px 下所有 `.sheet-actions .web-btn` 至少 44px，删除对话框的取消/确认按钮实测 44px。README 已同步删除说明和 96 项测试。
- 已完成——原生 Safari 本地专项（自动化 Safari 实例）：
  - 环境：macOS 27.2.1、原生 Safari 27.2（WebKit 605.1.15），通过 Safari MCP 控制本地 `http://127.0.0.1:8899/` 测试窗口；桌面视口实测约 1024×664 至 1440×848（窗口状态变化），再用窗口 bounds 切到 390×844，最后恢复桌面。
  - 覆盖：首次创建/校验/草稿自动恢复与可选区展开、编辑隔离、示例载入、A/B 切换与各视图、证据增改删、缺口解决/重开/阻塞、示例跳过/恢复与重叠失败回滚、合成多日路线成功重排、按日调时/核对重算/方案隔离/清除、模型设置校验/保存/清除、拦截 fetch 模拟 AI pending 禁用与停止、复制到系统剪贴板、真实 Markdown 下载、打印调用、查看结果跳转、390px 抽屉/布局/对话框/触控尺寸。
  - 发现并修复：Safari 不应用原生 `<select>` 的 `min-height`，实际高度 23px。`assets/chat.css` 的 `.web-field select` 增补 `height: 42px`，并在 `≤900px` 下覆盖为 `46px`；修复后新行程节奏、证据状态、模型服务商/协议下拉框均实测 46px，无横向溢出。
  - 实测确认：Safari 复制成功，`pbpaste` 读到完整 Markdown；下载文件保存到桌面，文件名与内容正确（测试后移至 `/tmp/ttn-safari-native-qa/`）；对话框 Escape 真实按键可关闭并恢复焦点；AI pending 时相关按钮禁用、停止后恢复（fetch 被替换为等待 Promise，没有真实网络请求）。
- 已完成——用户真实 Safari + 多设备矩阵（前一批）：
  - 用户指出先前的 Safari MCP 控制的是自动化实例；通过 macOS CUA 定位到正常 Safari 实例（pid 2323）的 GitHub Pages 窗口，页面模式为 `AI · Macaron · deepseek-flash`，原有行程「深圳大鹏半岛一日游」「澳门一日游」保持不变。
  - 在这个真实页面中创建临时行程「Safari 真实模型验收-临时」，真实调用 Macaron/deepseek-flash：约 59.7 秒生成 4 个景点、5,800 步、自动核对通过的方案；普通只读问答约 2.8 秒返回“模型连通正常”；刷新后路线/方案/配置保留。
  - 真实模型写入证据时第一次约 5.4 秒出现网络/跨域类失败提示，原方案保留；等待约 7 秒重试约 6.9 秒成功，页面显示「已执行：记录证据」和证据；点击「撤销这次修改」成功移除新证据并恢复操作前状态。
  - 真实模型发现（未修复）：路线生成时模型正文中夹带带 `DSML` 前缀的原始工具调用标记（含两个 `add_gap` 调用）；页面把内部标记显示给用户，且这两个 `add_gap` 未实际执行。已记录到专项报告，未在未确认协议/安全边界前强行解析或静默删除。
  - 清理：在用户页面删除临时行程并恢复空白新对话；原有两条行程、模型配置保留，无测试行程/证据留在界面。
  - 响应式：Playwright Chromium 检查 22 个视口的 5 个结果标签、18 个视口的 3 个关键对话框、24 个视口的新行程表单；发现并修复 `568×320` 极矮横屏输入区超出视口 14px。
  - `assets/chat.css` 新增短高度规则：`max-height:480px` 压缩顶栏/输入区/提交栏并隐藏 `.chat-disclaimer`，`max-height:420px` 隐藏 `.chat-inline-submit-note`；按钮仍 44px 可见。修复后 480×320、568×320、568×280、480×280、667×375、568×360、640×320 等空白表单，以及 568×320、600×320、640×360、667×375、844×390、932×430、568×280 等带结果页面，输入区底边都在视口内且无横向溢出。
- 已通过：
  - `npm test` **96/96**，0 失败，约 1.7 秒（2027-01-02）；日志 `/tmp/ttn-responsive-fix-tests.txt`。
  - `check-web-project` 退出码 **0**：项目测试 96/96；Chrome/WebKit × 桌面/手机四组均 HTTP 200、0 控制台/页面/请求/HTTP 错误、0 axe serious-critical；Lighthouse performance 0.78、accessibility 1、best-practices 1、seo 1。
  - 多设备矩阵：22 个视口 × 5 个结果标签、18 个视口 × 3 个关键对话框、24 个新行程表单视口；全部无横向溢出、对话框不越界、窄屏主要控件 44px；修复 568×320 后复测 280–430px 高横屏均无底部溢出。
  - 用户真实 Safari 在线模型：路线生成、普通问答、刷新持久化、工具写证据、AI 撤销通过；原有行程未改、临时行程已删除；模型 DSML 正文泄漏和一次瞬时网络失败已记录为未修复发现。
  - 原生 Safari：核心流程均通过；详见第 5 节“原生 Safari 实测”与 `/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-safari-native-qa-2027-01-02.md`。
  - 桌面初始：示例证据 7 条，每条均有编辑/删除（删除按钮高 44px），添加证据存在；待核实 2 项、待核实证据 0 条。
  - 添加一条 unresolved 证据后：证据 8 条，KPI 变为待核实 3 项/待核实证据 1 条；删除对话框说明“确定删除证据「待删除的待核实项」？删除后它会从证据列表和待核实统计中移除；此操作不能撤销。”，默认焦点“取消”，`aria-describedby=evidence-delete-text`、`aria-labelledby=evidence-delete-title`。
  - Escape 取消：对话框关闭、证据仍 8 条、焦点回到该证据的“删除”按钮；取消按钮与点击遮罩同样不删除并回焦点。
  - 确认删除该 unresolved 证据：证据 7 条，KPI 回到待核实 2 项/待核实证据 0 条，焦点到上一条“步数估算”的“编辑”按钮，toast“已删除证据「待删除的待核实项」。”
  - 删除中间证据 `bus-168`：其余 ID 顺序为 `point-list, return-bus, border, shuttles, time-windows, walking-model`，焦点到原下一条 `return-bus` 的“编辑”按钮；连续删除剩余证据后，证据 0 条、显示“还没有来源记录。”并聚焦“添加证据”；刷新后仍为 0 条空状态。
  - 移动 390×844（注入两条证据）：无横向溢出，编辑/删除/添加按钮均 44px；删除对话框 354×213、无内部横向溢出，取消/确认按钮 44px，默认焦点取消；确认第一条后剩 1 条，焦点到剩余 `mobile-2` 的“编辑”，KPI 同步从 3 项降到 2 项。
  - 浏览器错误级别：0 errors / 0 warnings；无失败网络请求。
  - 前十批保持：示例/导入、方案 A/B、证据新增/编辑、缺口、草稿/提交栏、路线编辑、时间调整、窄屏核对折叠、导出/打印/查看结果。
- 已完成——会话列表可见性（前一批）：
  - 新增 `assets/sessions.js`，集中导出 `isBlankTripData`、`isFreshConversation`、`visibleSidebarTrips`；`assets/app.js` 的 `sidebarTrips()` 先过滤空白占位再执行搜索/排序，`renderConversationList()` 在无行程且无搜索词时显示“还没有保存的对话”，搜索无匹配时保留“没有匹配的对话”。
  - 资源版本升至 `20270102-1815`；`app.js` 导入新模块，`sync.js`/`trip-export.js` 同步版本导入，`index.html` 的 CSS/图标/入口脚本同步；`tests/syntax.test.mjs` 加入 `assets/sessions.js`。
  - 新增 `tests/sessions.test.mjs` 3 项：空白占位隐藏且正式 Trip（含主动命名为“新对话”）保留；占位一旦有 chat/planning/routeModel/destination/summary/constraints/evidence/plans 即视为已开始内容而可见；非数组和异常项安全过滤。
  - Playwright Chromium 桌面 1440×900：清空本机数据并刷新后，左侧 `.chat-conversation` 为 0，显示“还没有保存的对话”，主区仍是“新对话”且内嵌表单聚焦标题；空标题 Enter 显示“请填写行程名称。”，0 个 Trip、左侧仍为空。
  - 填写标题“成都周末”、目的地“成都”、预算“2 人共 3000 元”后在目的地字段按 Enter：正式 Trip 建立，左侧立即出现“成都周末 / 成都 · 2027-01-02”（今天、当前项），页面标题与 toast 正确，草稿清除，焦点回输入区；点“新建旅行”后左侧仍只有该正式 Trip。
  - 再填写“西安周末 / 西安”并在标题字段按 Enter：左侧出现两个用户标题（西安周末、先前正式行程主动改名后的“新对话”）；没有出现空白占位。
  - 搜索“西安”只显示匹配项，“不存在”显示“没有匹配的对话”，清空恢复两项；刷新后此前状态保持（刷新前验证一项“成都周末”，并保留一个当前空白占位且不出现在侧栏）。
  - 用户通过重命名对话框把正式行程“成都周末”改为“新对话”：该正式 Trip 仍显示在左侧并保持 active；本机存储同时有正式 `placeholder:null` 与隐藏的空白 `placeholder:true`，侧栏只显示前者。
  - 手机 390×844：清空后打开抽屉显示“还没有保存的对话”、0 条会话、页面无横向溢出；关闭抽屉后填写“重庆周末 / 重庆”按 Enter 创建，标题正确；再打开抽屉只显示“重庆周末”，无空白占位、无横向溢出。
  - `npm test` **100/100**，0 失败，约 1.8 秒；独立 `tests/sessions.test.mjs` 3/3，0 失败；无旧 `20270102-1749` 的 `?v=` 引用。最终门禁四组通过，Lighthouse performance 0.79、accessibility 1、best-practices 1、seo 1。
  - 部署：`e5fff7c` 已推送 `main` 与 `gh-pages`；Pages 最新构建为 `e5fff7c`、状态 `built`（2027-01-02T10:23:30Z）；线上 `index.html`、`app.js` 引用 `v=20270102-1815`，线上 `assets/sessions.js` 含三个导出函数。
  - 线上独立 Chromium：实际加载 `app.js?v=20270102-1815`。清空测试 profile 后左侧 0 项、空提示正确；填写“线上验收-临时 / 杭州”按 Enter 后左侧显示该标题并成为当前项；刷新后标题保留且空白占位不出现在左侧；清空测试 profile 后恢复空列表。测试未触碰用户正常 Safari 存储。
  - 用户正常 Safari：CUA 只读窗口枚举发现窗口当前显示已有正式行程且不在当前桌面；为避免打断用户或改变当前会话，没有激活、刷新或修改该窗口，也没有在其中复核本批界面。下次用户刷新或重新打开页面会加载 1815。
- 已完成——规划流程与界面清理（前一批）：
  - 移除空白新对话的常驻 `chat-inline-submit` 提交栏、必填说明文案与外层重复提交按钮；`prepareNewTripForm` 中的隐藏对话框提交按钮仍保留给编辑场景。新增内嵌表单 `keydown`：单行 input 上 Enter 走 `requestSubmit()`，多行文本框 Enter 仍换行；空标题校验、草稿与移动端行为保持。
  - 侧栏 footer 改为四列 grid，四个操作 `white-space:nowrap`、居中且不收缩，本机保存状态独占第二行；在 320/360/390/568×320/900/1024/1440 复测标签均为 22×15.4px 单行，无横向溢出。
  - 新增 `assets/route-plan.js`：`canGenerateRoutePlan`/`shouldAutoStartRoutePlan` 决定仅在 AI ready、工具开启、正式 planning-only Trip 且无规划尝试标记时自动执行；`ROUTE_PLAN_INTERNAL_INSTRUCTION` 作为系统内部规则注入，`ROUTE_PLAN_USER_TEXT` 作为隐藏用户消息保存以保持对话历史；`hideSupersededRoutePlanErrors` 在重试替换前隐藏旧自动规划错误。
  - `assets/app.js`：创建/编辑条件、选择已有仅条件 Trip、配置/开启工具后触发 `maybeStartRoutePlan`；该函数写入 `autoPlanAttemptedAt`，提示“正在根据条件生成路线和方案”，并调用 `startAiRequest(...,{autoPlan:true})`。手动重试按钮 `data-action="plan-route"` 使用 `force`；自动规划最多 10 个工具轮次，普通仍 6 轮；`renderPlanStartActions` 不再生成内部技术指令字符串；移除主区「导入已有路线」按钮、`applyRouteModelToCurrent` 和只含 routeModel 的导入分支。
  - 新增 `assets/ai-timeout.js`：空闲 120 秒、普通总预算 300 秒、自动规划总预算 600 秒；`chatTurn` 新增 `onActivity` 在响应头和每个 SSE 事件触发，`runAiConversation` 在每轮/工具前后调用 `entry.touch()`；`startAiRequest` 使用可续期定时器，错误文案区分空闲超时与总时长超时。`models.test.mjs` 增加 SSE 活动回调回归。
  - 浏览器实测（Playwright Chromium + 本地 OpenAI 兼容 mock 服务）：1440×900 与 390/320/568×320 无提交栏/无说明、左栏四项横排；5 天崇左条件按 Enter 后无点击自动完成 3 次模型请求，`stage.day` 1–5、1 个方案、操作记录「导入路线模型」，页面无旧/新内部指令；未配置/工具关闭有引导，开启工具并保存后自动生成 1 日方案；选择旧 planning-only Trip 首次自动规划；慢速流式在 50 倍加速时钟下 2.77 秒真实（等效超过 120 秒）成功，无超时；另一组 500 倍计时模拟空闲超时显示「重新生成路线并求解」，换回正常速度的 mock 配置重试成功后旧错误隐藏；routeModel-only JSON 被拒绝，单趟 Trip 导入成功。
  - `npm test` **111/111**，0 失败（19 组）；`node --check` 通过；无旧 `20270102-1815` 引用，`?v=20270102-1833` 21 处；交付门禁四组通过，Lighthouse performance 0.78、accessibility 1、best-practices 1、seo 1；浏览器控制台 0 errors / 0 warnings。
- 部署与线上验证：功能提交 `ac0d9d9` 已推送 `main`/`gh-pages`；GitHub Pages 构建 `ac0d9d9` 状态 `built`（2027-01-02T10:50:26Z），线上 `index.html` 与 `app.js` 引用 `v=20270102-1833`，`route-plan.js`/`ai-timeout.js` 可访问。独立 Chromium 打开线上页：加载 1833；空白页无提交栏/必填说明、侧栏四项同一行；配置路由级模拟 AI 后填写 5 天 “线上自动规划验收” 并按 Enter，自动完成 3 次模型请求，生成 5 日方案（`stage.day` 1–5、1 个 plan），页面无旧/新内部提示，操作记录「导入路线模型」。线上页无横向溢出。用户正常 Safari 窗口本批未访问/刷新。
- 待办：本批本地实现、浏览器验证、交付门禁、提交、推送、Pages 构建与独立 Chromium 线上验证已完成；正常 Safari 用户窗口未强制刷新。下一批可继续处理真实模型 DSML 原始工具文本/瞬时请求失败、AI onboarding、`.ics`/分享链接、删除撤销/回收站。

## 4. 改动范围

- 本批修改文件：`assets/app.js`（limited 分支按钮、无 routeModel 提示、模块 `?v=` 引用）、`assets/sync.js` 与 `assets/trip-export.js`（仅 `?v=` 引用）、`index.html`（`?v=` 引用）、`README.md`、`PROJECT_STATE.md`。
- 本批新增文件：无。
- 未改动/未纳入：`assets/planner.js`、`assets/models.js`、`assets/sync.js`/`assets/trip-export.js` 业务逻辑、`assets/route-plan.js`、`assets/ai-timeout.js`、`relay/`、`data/trips.json`、`tests/`；不处理真实模型 DSML 原始工具文本/瞬时请求失败或 `canGenerateRoutePlan` 的既有保护规则。
- 回滚方式：回滚功能提交 `3b689f4`（以及状态记录提交）并把 `index.html`、`assets/*.js` 的 `?v=` 恢复为 `20270102-1833`；随后同步 `main` 与 `gh-pages` 并等待 Pages 重新构建。若只回滚状态记录，保留功能修复。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据 |
|---|---|---|---|
| 本批 GitHub 仓库/CI/Pages 检查 | `gh run list`、`gh api .../pages/builds/latest`、`git ls-remote` | 通过 | 检查前 main/gh-pages 均 `735adc6`；Actions Test 两次 success；Pages built；Issue/PR 0；relay `/health`、search/weather/map/device-start 均 200 |
| 本批修改前基线 | `npm test`（`735adc6`）；线上 `web-smoke` | 通过 | 111/111（19 组）；线上四组 200、0 错误、0 axe serious-critical |
| 本批问题 1 复现（修复前） | 线上注入合法 `routeModel`+`limited`+无 plans 行程，点击空状态 `plan-route` 按钮 | 已复现 | 按钮「重新生成路线并求解」；toast「当前行程无法再生成路线方案，请检查条件或配置。」；同一状态输入框「重新求解」成功 |
| 本批修复 1（本地/线上） | 点击新的本地「重新求解」按钮 | 通过 | 生成 1 个方案、solver `solved`、方案核对通过；0 控制台错误 |
| 本批问题 2 复现与修复（本地/线上） | 新建无 routeModel 行程后输入「重新求解」 | 通过 | 修复前提示导入 routeModel-only JSON；修复后提示「这趟旅行还没有路线模型。请先让 AI 根据条件生成路线，然后再重新求解。」 |
| 本批完整测试 | `node --check assets/app.js assets/sync.js assets/trip-export.js`；`npm test` | 通过 | 语法 0 退出；111/111（19 组），0 失败 |
| 本批交付门禁 | `node scripts/check-web-project.mjs projects/travel-planner-web --url http://127.0.0.1:8899/ --out /tmp/ttn-check-fix-gate-20270102-1906 --audit --json` | 通过，退出码 0 | `/tmp/ttn-check-fix-gate-20270102-1906/web-gate.json`；四组 200/0 错误/0 axe；Lighthouse 0.78/1/1/1 |
| 本批推送与 Pages | `git push origin main main:gh-pages`、`gh api .../pages/builds/latest` | 通过 | `3b689f4` 推送 main/gh-pages；Pages `built`（updated_at 2027-01-02T11:06:59Z）；Actions Test/pages deployment success |
| 本批线上复测 | 独立 Chromium + 线上 GitHub Pages | 通过 | 加载 `app.js?v=20270102-1905`；limited 按钮点击生成方案；无路线提示更新；创建/刷新/删除 0 控制台错误；3 天自动规划 3 次工具链、1 plan、审计 pass、内部提示不出现 |
| 本批线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/ --browsers=chrome,webkit --views=desktop,mobile` | 通过 | `/tmp/ttn-github-live-smoke-after/report.json`；四组 200、0 console/page/request/http error、0 axe serious-critical |
| 本批已知未修复 | 模拟 DSML 文本/真实模型历史 | 已知未修复 | 页面仍原样显示模型返回的 DSML 原始文本；真实模型偶发网络类失败仍为历史记录，本批未改协议 |
| 接手基线 | `npm test` at `3ee09a2` | 通过 | 69/69；`/tmp/ttn-baseline-20270102.txt` |
| 本批修改前基线 | `npm test`（版本 1815） | 通过 | 100/100，17 组；`/tmp/ttn-planning-ux-baseline-tests.txt` |
| 上一批会话纯逻辑 | `node --test tests/sessions.test.mjs` | 通过 | 3/3；`/tmp/ttn-ux-sidebar-sessions-tests.txt` |
| 本批完整测试 | `npm test`（2027-01-02，版本 1833） | 通过 | 111/111，0 失败；`/tmp/ttn-planning-ux-tests-final.txt` |
| 语法/静态 | `node --check` app/models/route-plan/ai-timeout；无旧 `?v=` 引用 | 通过 | 0 退出；`?v=20270102-1833` 共 21 处 |
| 最终交付门禁 | `node scripts/check-web-project.mjs /Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web --url http://127.0.0.1:8899/ --out /tmp/ttn-planning-ux-gate-20270102-184451 --audit --json` | 通过，退出码 0 | `/tmp/ttn-planning-ux-gate-20270102-184451/web-gate.json`；项目测试 111/111；四组浏览器/axe 通过；Lighthouse 0.78/1/1/1 |
| 本批提交栏与侧栏布局 | Chromium 1440×900、390×844、320×800、360×800、568×320、900×700、1024×768 | 通过 | `.chat-inline-submit`/必填说明/可见“创建行程”均为 0；四个侧栏文字同为 y 单行、span 22×15.4px，保存状态独立行，`scrollWidth=clientWidth`、文档横向溢出 0 |
| 本批自动规划（5 天） | 本地 OpenAI 兼容 mock 服务 + Chromium，5 天崇左条件 | 通过 | 3 次请求 guide→apply→final；`stage.day=[1,2,3,4,5]`、1 个方案、操作「导入路线模型」；无自动重试循环，无技术提示出现在页面 |
| 本批配置/旧 Trip | 未配置、关闭 AI 工具后保存开启、旧 planning-only Trip | 通过 | 未配置提示“配置 AI 模型”；工具关闭显示“开启 AI 工具”，开启并保存后自动生成 1 日方案；选中已有仅条件 Trip 自动生成 5 日方案；`autoPlanAttemptedAt` 已记录 |
| 本批隐藏提示 | 注入旧技术提示并继续发送消息 | 通过 | DOM 无旧/新内部提示；服务端请求日志中旧提示 0 次、内部规划规则只在 system；后续用户消息历史正常 |
| 本批超时与重试 | mock-slow SSE + 50×/500×加速时钟 | 通过 | 50×：2.77 秒真实流式（等效>120 秒）未误超时；500×：空闲超时文案出现、重试按钮可见；换正常时钟重试成功后 1 日方案出现，旧超时错误被隐藏 |
| 本批路线导入移除 | 空白/仅条件页面 + 导入对话框 | 通过 | 主区无「导入已有路线」；routeModel-only JSON 报错且不新增 Trip；单趟 Trip JSON 成功导入并选中；左下角备份导入仍可用 |
| 本批控制台 | Playwright 全页 error/warning 级别 | 通过 | 0 errors / 0 warnings |
| 本批推送 | `git push origin main gh-pages` | 通过 | `origin/main`、`origin/gh-pages` 均为 `ac0d9d9`；提交 `Auto-plan trips from submitted conditions` |
| 本批 Pages 构建 | `gh api repos/zhangxw374/travel-tool-notes/pages/builds/latest` | 通过 | commit `ac0d9d9`，status `built`，2027-01-02T10:50:26Z |
| 本批线上资源 | `curl https://zhangxw374.github.io/travel-tool-notes/` 与 `assets/route-plan.js`/`ai-timeout.js` | 通过 | HTTP 200；`index.html` 与 `app.js`/`chat.css` 引用 1833；导入提示已更新；两个新模块含预期导出 |
| 本批线上 Chromium | Playwright 独立 context，线上 GitHub Pages + 路由级模拟 AI | 通过 | 实际加载 `app.js?v=20270102-1833`；空白页无提交栏、侧栏标签单行；5 天线上验收自动 3 次模型请求后生成 1 个 5 日方案、`stage.day` 1–5、操作「导入路线模型」；页面不含旧/新内部提示，横向溢出 0 |
| 上一批推送 | `git push origin main gh-pages` | 通过 | `origin/main`、`origin/gh-pages` 均为 `e5fff7c`；提交 `Hide blank fresh conversation from sidebar` |
| 上一批 Pages 构建 | `gh api repos/zhangxw374/travel-tool-notes/pages/builds/latest` | 通过 | commit `e5fff7c`，status `built`，2027-01-02T10:23:30Z |
| 上一批线上资源 | `curl https://zhangxw374.github.io/travel-tool-notes/` 与 `assets/sessions.js?v=20270102-1815` | 通过 | HTTP 200；index/app 引用 1815；线上模块导出 `isBlankTripData`/`isFreshConversation`/`visibleSidebarTrips` |
| 上一批线上 Chromium | Playwright Chromium，线上 GitHub Pages，清空独立测试 profile | 通过 | 实际加载 1815；初始左侧 0 项；Enter 创建“线上验收-临时”后显示标题；刷新后保留；无横向溢出 |
| 上一批用户正常 Safari | CUA 只读窗口枚举 | 未刷新 | 窗口当前显示已有正式行程且不在当前桌面；未激活/刷新/修改，未在用户窗口复核该批界面 |
| 多视口结果页矩阵 | Chromium，22 个视口 × 5 个标签；紧凑高矩阵重测 7 个横屏 | 通过 | 无横向溢出；方案/核对顺序与触控 44px 正确；短横屏修复后输入区底边等于视口 |
| 对话框矩阵 | Chromium，18 个视口 × 模型/证据新增/证据删除 | 通过 | 对话框均不越界无横向溢出；select 实际高 46px（≤900）/42px（>900）；横屏内部滚动 |
| 新行程表单矩阵 | Chromium，24 个视口 + 修复后 7 个极矮横屏 | 发现并修复 | 修复前 568×320 输入区 bottom 334/320；修复后 280–375px 高横屏全部底边贴合、提交按钮 44px 可见 |
| 用户真实 Safari | 正常 Safari（GitHub Pages，Macaron/deepseek-flash） | 已实测 | 真实路线生成 4 点/5,800 步/核对通过；只读问答 2.8s；刷新持久化；工具写证据后撤销成功；临时行程已删除 |
| 真实模型异常 | 同一用户页面 | 已记录未修复 | 59.7s 路线回复正文夹带 DSML 原始工具标记；一次网络类失败 5.4s、等待后重试 6.9s 成功 |
| 推送 | `git push origin main gh-pages` | 通过 | `origin/main` 与 `origin/gh-pages` 均为 `dbc935f`；`git status` 干净 |
| Pages 构建 | `gh api repos/zhangxw374/travel-tool-notes/pages/builds/latest` | 通过 | commit `dbc935f`，status `built`，2027-01-02T10:02:51Z |
| 线上资源 | `curl https://zhangxw374.github.io/travel-tool-notes/` 与 `assets/chat.css?v=20270102-1749` | 通过 | HTTP 200；index 与 `app.js`/`chat.css` 引用 1749；CSS 含 46px select 和 max-height 480/420 规则 |
| 部署后正常 Safari | 用户正常 Safari 刷新 GitHub Pages | 通过 | 新 UI：标题空、两个可选区默认折叠；模型仍为 Macaron/deepseek-flash；原有两条行程仍在 |
| 原生 Safari 环境 | macOS 27.2.1、Safari 27.2 / WebKit 605.1.15 | 已实测 | Safari MCP，本地测试窗口；桌面视口约 1024×664 至 1440×848，窄屏 390×844 |
| Safari 创建/草稿 | Safari 原生页面 | 通过 | 空标题校验；草稿标题/目的地/预算/可选字段刷新后恢复，可选区自动展开；创建后草稿清除；编辑隔离保持 |
| Safari 示例/方案 | 原生 Safari | 通过 | 示例载入 2 个 Trip/39 行程/7 证据/2 缺口；A/B 切换步数 19,000↔13,300、费用 ¥33.6↔¥43.6，地图/行程同步 |
| Safari 证据/缺口 | 原生 Safari | 通过 | 新增/编辑/删除与校验、KPI 变化、刷新持久化；缺口解决/重开/阻塞重解提示；对话框 Escape/焦点正常 |
| Safari 路线/时间 | 原生 Safari | 通过 | 示例跳过/恢复步数 13,300→15,300→13,300、成本同步、地图同步；回滚；多日成功重排 6,200→10,300；按天调时、方案隔离、核对 fail→pass |
| Safari 导出/打印 | 原生 Safari + `pbpaste` + Downloads | 通过 | 剪贴板读到 1,955 字符 Markdown；下载到桌面并校验 3,792 字节；打印调用/DOM/清理由 stub 验证 |
| Safari AI pending | 替换 fetch 为永久等待并停止 | 通过 | 生成中：方案切换消失、证据/缺口/路线/编辑/输入禁用；停止后恢复，当前输入框 disabled 复核为真 |
| Safari 窄屏 | Safari 390×844 | 发现并修复 | 无横向溢出；标签/编辑/查看结果/输出/证据删除 44px；下拉框 23px→46px；修复后重新跑测试/门禁 |
| 删除入口 | 示例证据页 | 通过 | 7 条证据各有编辑/删除；删除按钮 44px；无证据保留添加入口 |
| 确认对话框 | 删除新加的 unresolved 证据 | 通过 | 默认焦点取消；标题/影响文案完整；aria 关联正确；Escape/取消/遮罩均不删除并回焦点 |
| 确认删除与 KPI | 删除 unresolved 证据；删除中间项；删空 | 通过 | KPI 3→2；中间删除保留其余 ID/顺序；空状态和刷新持久化；焦点到相邻编辑/添加证据 |
| 移动端 | Chromium 390×844 | 通过 | 无横向溢出；编辑/删除/添加 44px；对话框 354×213、取消/确认 44px；确认后焦点和 KPI 正确 |
| 控制台/网络 | Playwright MCP 错误级别与网络请求 | 通过 | 0 errors / 0 warnings；无失败网络请求 |
| 前十批回归 | Chromium 桌面/移动与 Node | 通过 | 示例/导入、A/B、证据新增/编辑、缺口、草稿/提交栏、路线编辑、时间调整、窄屏核对折叠、导出/查看结果 |

## 6. 未验证项、假设与残余风险

- 本批（线上检查）未使用真实模型 API Key，只用路由级模拟 OpenAI 兼容响应验证自动规划；真实 Macaron/deepseek-flash 的 DSML 原始工具标记与偶发请求失败仍是已知未修复项，不应当作已修复。
- 本批 limited 状态通过向线上页面注入合法 `routeModel`/solver 状态复现，未用真实复杂路线触发 200 万节点上限；`renderPlans` 各分支的布局只用本地门禁和线上独立 Chromium 覆盖，未重做完整 22 视口矩阵。
- GitHub 设备码端点仅验证 `device/start` 返回 200，未完成真实用户授权；真实 Gist 写入/读取未在本批复测；relay 以外的第三方服务只做了只读查询。
- 本批未访问、刷新或修改用户正常 Safari 窗口/本机用户数据；线上复测为独立 Chromium context；测试脚本与报告均在 `/tmp`，不进入仓库。
- AI pending 的禁用测试使用替换 `window.fetch` 为永不 resolve 的 Promise 模拟；原生 Safari 已确认按钮禁用、停止后恢复，但未在 pending 时强行调用处理函数验证拒绝路径。用户真实 Safari 上另做了真实模型路线生成、问答、工具写入和撤销。
- 删除不可撤销：没有回收站/撤销删除，也没有批量删除；用户需要先自行导出整库备份。删除会清除 AI 撤销快照，这一行为符合当前数据保护策略。
- 已在 macOS 原生 Safari 27.2（自动化实例）与用户正常 Safari 的线上页实测；没有新增/输出 API Key，没有使用 Gist；真实 Macaron/deepseek-flash 通过用户现有本机配置调用。未用真实 iPhone/iPad Safari、VoiceOver/NVDA、Firefox 或 Safari 最终打印对话框/PDF 输出验证。
- 真实模型测试发现两个未修复问题：① 线上路线生成回复正文夹带带 `DSML` 的原始工具调用文字（含两个 `add_gap`），它们未被解析成真实缺口，页面待核实仍为 0；② 一次真实模型请求约 5.4 秒后以“请求没有到达模型服务”等通用错误失败，等待约 7 秒重试成功。当前 `assets/models.js` 没有针对 DSML 正文标记的处理；该模型协议异常不应被误报为已修复。
- Safari 原生测试发现仍有一些次要按钮/快捷指令低于 44px（如会话列表抽屉开关 34px、底部快捷指令约 25px、侧栏穿透操作约 25px）；这些未在本轮改动，核心标签、编辑条件、查看结果、证据操作和对话框按钮已达标。
- 响应式矩阵用 Playwright Chromium 22 个结果视口、18 个对话框视口、24 个新表单视口，以及原生 Safari 390×844 和桌面；不能构成对所有真实设备、字体缩放和软键盘动态视口的绝对保证。本批补测侧栏底部在 320/360/390/568×320/900/1024/1440 均为四列单行；短横屏（max-height ≤480）只隐藏输入区 `.chat-disclaimer`，不再隐藏已移除的提交栏次级提示。
- 移动端对话框按钮 44px 是通用 `.sheet-actions .web-btn` 规则；Safari 与矩阵只覆盖代表性弹窗。`.web-field select` 通过显式 42px/46px 高度绕过 Safari 忽略 `min-height`，已验证多个下拉框，不保证系统级自定义字体/缩放下外观完全一致。
- 用户正常 Safari 的临时测试行程已删除并恢复空白新对话，原有两条行程未改；删除可能在本机同步状态里留下该临时随机 ID 的墓碑。先前的自动化 Safari 测试把行程 Markdown 写入过系统剪贴板（已用 `pbpaste` 验证），下载文件移至 `/tmp/ttn-safari-native-qa/`；本地测试 origin 的数据不会影响用户正常 Safari 的 GitHub Pages 存储。
- 前序功能提交 `dbc935f` 已按用户授权推送到 `origin/main` 和 `gh-pages`；其 GitHub Pages 构建成功，线上静态资源为 `v=20270102-1749`。前序正常 Safari 已刷新并确认当版 UI、AI 配置与原有行程保留。
- 前一批功能提交 `e5fff7c` 已推送 `main`/`gh-pages`，Pages 构建成功并上线 `v=20270102-1815`；前一批线上复核在独立 Playwright Chromium 测试 profile 完成，未使用或修改用户正常 Safari 的存储。
- 前一批浏览器测试在本地独立 profile 中创建了“成都周末”“西安周末”“重庆周末”，并把其中正式行程重命名为“新对话”；这些数据只位于 `127.0.0.1:8899` 的测试 profile。线上 Chromium 测试另创建“线上验收-临时”，随后清空该独立 profile。
- 用户正常 Safari 窗口在前一批只读窗口枚举时已显示一趟已有正式行程，且不在当前桌面。为避免打断用户或改变当前会话，没有激活或刷新窗口，因此前一批没有在用户正常 Safari 实例中对 1815 界面做直接复核；WebKit 由四组门禁覆盖，Chromium 已在线上验证。正常 Safari 下次刷新/打开就会加载 1815。
- 前一批自动化 Safari MCP 连接在收尾复核时返回 `MCP connection closed`，未用其重跑线上验证；不影响本地 WebKit 门禁和独立 Chromium 线上验证。
- 本批自动规划/超时验证使用本地 OpenAI 兼容模拟服务（含工具调用与慢速 SSE）和加速时钟，**没有**在本批重新调用真实 Macaron/deepseek-flash，也没有在用户正常 Safari 当前窗口操作；真实服务商可能仍会返回慢响应、限流、超时或协议异常。前端本次修复的是固定 120 秒总超时误中止与内部提示展示，不能保证服务端一定在预算内完成。
- 超时测试的 50×/500× 加速时钟分别只用于验证“活动续期”和“空闲超时/重试”，并非真实等待 120 秒或 10 分钟；测试预算单测覆盖 120/300/600 秒常量和边界。手动重试成功使用正常速度上下文和 mock-auto。
- 本批新增模拟服务与测试只存在 `/tmp`，未纳入仓库或页面；真实模型回归（Macaron/deepseek-flash）仍是上线后的剩余人工/真实链路验证项。

## 7. 关键决策

- 决策：`limited` 且无方案的空状态主按钮走本地「重新求解」快捷指令，不复用 `renderPlanStartActions()`；已有 `routeModel` 时不自动让 AI 覆盖路线模型，保持 `canGenerateRoutePlan` 保护。
- 决策：无 routeModel 时的求解提示不再提已被移除的 routeModel-only JSON 导入，改为先用 AI 根据条件生成路线；不改变导入对完整备份/单趟 Trip 的支持。
- 决策：删除证据采用带确认的不可撤销操作，只移除目标条目；不提供批量删除/回收站。删除前明确显示证据标题和影响，避免误删。
- 决策：删除后焦点优先到下一条证据的编辑按钮，其次上一条；无剩余证据时聚焦“添加证据”，保持键盘操作连续性。
- 决策：取消/Escape/遮罩关闭确认对话框时把焦点还给原“删除”按钮；确认路径在重渲染后聚焦相邻编辑按钮。
- 决策：证据删除在纯逻辑模块实现并单测，DOM 层只负责确认、持久化、KPI 与焦点；AI pending 时禁用并二次拒绝。
- 决策：为修复 Safari 忽略原生 `<select>` 的 `min-height`，对 `.web-field select` 使用显式 `height`（桌面 42px、窄屏 46px），不改变原生控件外观。
- 决策：针对极矮横屏，`max-height:480px` 压缩顶栏/输入区/滚动区留白并隐藏免责声明；本批已移除常驻提交栏和 420px 的次级提示规则，表单校验、Enter 提交和输入区仍可用。
- 决策：真实模型返回的 DSML 原始工具标记、一次瞬时请求失败只记录为已证实发现；在没有明确协议兼容设计与真实模型回归前不擅自执行或静默吞掉模型文本，本轮不修改 AI 协议层。
- 决策：导出采用当前方案的 Markdown/打印视图，打印使用页面内隐藏 `#print-root` 与 `@media print` 专用样式；顶栏“查看结果”和自动定位解决结果卡可达性。
- 决策：窄屏方案顺序通过 JS 条件返回不同 DOM 顺序，完整核对日志折叠并在确认/撤销时保持展开与焦点；桌面保持原布局。
- 决策：时间调整采用当前方案的 `manualTimeShift` 覆盖层，不写回 routeModel；调时前核对有效时重算，失效时清空；还原恢复原始快照和人工确认。
- 决策：路线修正写入 routeModel 并立即重新求解；`fixedOrder` 是 stage 完整访问顺序，`skippedPlaces` 保存跳过的景点和原顺序位；失败快照回滚。
- 决策：方案选择使用 `selectedPlanId`，保留 `recommendedPlanId` 为求解器推荐；旧数据回退推荐/首个方案；切换更新 itinerary、pointsCovered、当前 audit 并清除 AI 撤销/人工确认。
- 决策：空白对话只保留“查看示例行程”和必要的模型配置入口；移除“导入已有路线”主入口与 routeModel-only JSON 导入，左下角完整备份/单趟 Trip 导入仍保留；示例按 Trip ID 幂等加载。
- 决策：证据 `verified` 文案改为“已附来源”，不宣称系统核验；来源 URL 可点击；确认和系统自动项分开显示且可撤销。
- 决策：缺口由用户通过对话框手动解决/重开；处理说明必填并持久化；只有阻塞缺口状态变化需要重新求解。
- 决策：新行程草稿只在 creating inline form 读写，独立于 Trip 状态；编辑已有 Trip 绝不读写该草稿；创建成功且持久化后才删除。
- 决策：自动规划只在 `shouldAutoStartRoutePlan` 为真时触发（正式 Trip、有 planning、无 routeModel/plans、无 `autoPlanAttemptedAt`、AI ready、工具开启、无 pending），并在创建/编辑条件、选中旧仅条件 Trip 或保存开启工具配置后调用；`autoPlanAttemptedAt` 防止刷新/切换重复发送，失败后只显示手动「重新生成路线并求解」，不自动无限重试。自动规划多给 10 个工具轮次。
- 决策：自动规划的内部技术要求通过 `ROUTE_PLAN_INTERNAL_INSTRUCTION` 追加到 system，用户消息使用 `meta.hidden` 保存到历史但不出现在 UI；旧版内部 user prompt 在显示和 `buildAiHistory` 中过滤；重试前用 `hideSupersededRoutePlanErrors` 隐藏旧自动规划错误，避免成功结果旁保留已过时失败。
- 决策：AI 请求超时从单一 120 秒总计时改为活动可续期：空闲 120 秒、普通总预算 300 秒、自动规划总预算 600 秒；`chatTurn` 的响应头和每个 SSE 事件触发 `onActivity`，工具轮次前后也 `touch()`；空闲和总预算分别有错误文案，仍可用停止按钮主动中止。
- 决策：移除内嵌表单常驻提交栏/重复提示与相关 CSS 媒体规则；用 `keydown` 在单行 input 上调用 `requestSubmit()`，保持空标题/日期校验；侧栏 footer 改为四列 grid 并把本机保存状态独占第二行。
- 决策：左侧会话列表的可见性由纯模块 `visibleSidebarTrips` 决定：隐藏 `placeholder:true` 且无 chat、条件、路线、方案、行程、证据、缺口的空白占位；不按标题过滤，因此用户主动命名为“新对话”的正式 Trip 仍显示。空白占位继续留在内存中承担内嵌表单与草稿；一旦用户提交或占位已有聊天/内容，则按其正式状态进入列表。
- 决策：会话列表无数据且无搜索词时显示“还没有保存的对话”，有搜索词无匹配时显示“没有匹配的对话”，避免把空状态文案误认为一个可打开会话。
- 决策：用户已明确要求提交、推送和 GitHub Pages 部署自动执行；功能提交 `ac0d9d9` 已同步 `main`/`gh-pages`，Pages 构建成功并上线 `20270102-1833`，独立 Chromium 已验证线上自动规划。用户正在使用的正常 Safari 窗口本批未访问/强制刷新，避免打断当前会话；下次刷新/打开自然加载新版。

## 8. 待确认问题

- 本批 GitHub 线上检查与两处修复已完成并部署；真实模型 DSML 原始工具标记/偶发请求失败、AI onboarding、`.ics`/分享链接、删除撤销/回收站等前序待办仍在，需另起任务。
- 真实模型 DSML 原始工具标记（含未执行的 `add_gap`）与一次瞬时请求失败需要如何处理？建议作为单独的模型协议兼容任务：解析/隐藏并补真实模型回归，而不是把这次失败当作已修复。
- 是否需要为证据删除提供撤销/回收站，或批量删除？当前先完成带确认的单条删除闭环。
- 下一批 UX 优先级：AI onboarding、`.ics`/分享链接、结果卡被聊天历史压制（UX-11 已部分处理）、真实用户测试？

## 9. 相关文档与链接

- 本批交付门禁：`/tmp/ttn-check-fix-gate-20270102-1906/web-gate.json`
- 本批线上冒烟：`/tmp/ttn-github-live-smoke-after/report.json`
- 本批线上复测 JSON：`/tmp/ttn-after-limited.json`、`/tmp/ttn-after-interact.json`、`/tmp/ttn-after-autoplan.json`
- 本批测试脚本（临时）：`/tmp/ttn-live-limited.cjs`、`/tmp/ttn-live-interact.cjs`、`/tmp/ttn-live-autoplan.cjs`
- 复审报告与 UX 专查：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 项目 README：`README.md`（已更新本批线上健康检查与两处修复，并保留前序自动规划、提交栏移除、侧栏布局、内部提示隐藏、超时预算、路线导入移除、`route-plan`/`ai-timeout` 模块、111 项测试、Safari、证据、导出、路线编辑等记录）
- 本批最终门禁报告：`/tmp/ttn-planning-ux-gate-20270102-184451/web-gate.json`
- 本批测试日志：`/tmp/ttn-planning-ux-tests-final.txt`
- 上一批最终门禁报告：`/tmp/ttn-ux-sidebar-gate-20270102-182017/web-gate.json`
- 上一批测试日志：`/tmp/ttn-ux-sidebar-tests-final.txt`
- 上一批会话纯逻辑测试日志：`/tmp/ttn-ux-sidebar-sessions-tests.txt`
- 上一批最终门禁报告：`/tmp/ttn-responsive-fix-gate-20270102-175427/web-gate.json`
- 上一批测试日志：`/tmp/ttn-responsive-fix-tests.txt`
- 证据删除专项测试日志：`/tmp/ttn-evidence-delete-tests.txt`
- 原生 Safari 专项报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-safari-native-qa-2027-01-02.md`
- 用户真实 Safari + 多设备复测报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-live-safari-responsive-qa-2027-01-02.md`
- 本批会话列表可见性 QA 记录：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-sidebar-visibility-qa-2027-01-02.md`
- 本批规划流程与界面清理 QA 记录：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-planning-ux-qa-2027-01-02.md`
- Safari 真实下载验证文件：`/tmp/ttn-safari-native-qa/澳门一日游-2027-01-03.md`
- 历史导出/查看结果门禁：`/tmp/ttn-trip-export-gate-20270102-170522/web-gate.json`
- 历史窄屏门禁：`/tmp/ttn-mobile-audit-gate-20270102-150925/web-gate.json`
- 历史时间调整门禁：`/tmp/ttn-day-time-gate-20270102-150400/web-gate.json`
- 历史路线编辑门禁：`/tmp/ttn-route-edit-gate-20270102-145324/web-gate.json`
- 历史基线证据：命令记录在复审报告与 Git 历史中的 `821bcaf`、`3ee09a2`
- 仓库：<https://github.com/zhangxw374/travel-tool-notes>
- 本地预览：本次验证服务器已关闭；如需复现，按第 2 节命令重新启动。
