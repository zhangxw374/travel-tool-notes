# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人信息。

## 1. 当前任务

- 目标：接手 `travel-tool-notes` 开发。十一批 UX 和线上 Safari/多设备复测已完成；当前修复会话列表展示：空白“新对话”只是页面内的新建草稿入口，不应出现在左侧会话列表；用户填写名称/条件并提交（按 Enter 或点击创建）后，才创建正式 Trip 并显示会话标题。
- 当前交付状态：接手基线为 `3ee09a2`。本批已完成实现、100 项测试、真实 Chromium 桌面/移动验证与交付门禁；功能提交 `e5fff7c` 已推送 `origin/main` 与 `gh-pages`，GitHub Pages 构建成功（2027-01-02T10:23:30Z），当前上线资源版本 `20270102-1815`；后续状态记录提交同步推送。
- 当前批次验收标准与结果：
  1. 首次打开/刷新页面时，左侧会话列表中没有“新对话”项，也没有隐藏占位项可被点击或聚焦；无已保存行程时显示非会话空提示“还没有保存的对话”，有已保存行程时只显示真实 Trip。**通过**。
  2. 从已有行程点击“新建旅行/新建对话”进入空白条件表单，或多次点击新建，左侧列表不会出现“新对话”占位；页面仍保留主区的“新对话”标题与条件表单草稿入口。**通过**。
  3. 用户填写标题/条件并在表单中按 Enter（或点击“创建行程”）后，正式 Trip 立即创建并在左侧显示用户输入的标题，置于当前/今天；刷新后标题与位置保留，草稿清除。**通过**。
  4. 空标题/无效提交仍被拦截、不会创建正式 Trip、不会在左侧出现占位项；过滤逻辑不影响用户主动命名为“新对话”的正式 Trip。**通过**。
  5. 纯逻辑测试覆盖 `isFreshConversation`/侧栏过滤，至少包含空白占位隐藏、正式 Trip 与同名正式 Trip 保留、带聊天/条件/证据的占位转为可见、非数组输入安全；Node 测试、真实 Chromium（桌面/移动）、原生 Safari 或线上验证与交付门禁通过，前序功能不回归。**通过**：100/100，四组浏览器门禁通过；线上验证见部署记录。
- 不在范围：本轮只改左侧会话列表的占位显示，不删除页面内的新建条件表单，不改“新对话”主区标题、不改变 AI 对话/同步/导出格式；不处理 DSML 模型协议遗留问题。
- 约束条件：不覆盖前序修复；不引入构建工具或第三方依赖；用户已授权提交、推送和部署 GitHub Pages。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`（末节包含 UX-1～UX-11 的产品体验专查）
- 接手基线 / 当前分支：`main`、`origin/main`、`gh-pages` 接手时均为 `3ee09a2`；前序功能提交 `dbc935f` 和状态记录 `c93a115`、本批功能提交 `e5fff7c` 已推送到 `origin/main` 与 `origin/gh-pages`；Pages 从 `gh-pages` 根目录部署，本批状态记录随后同步
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器/条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` 可选 Node.js 中转
- 入口 / 启动方式：`python3 -m http.server 8899 --bind 127.0.0.1 --protocol HTTP/1.1`，打开 `http://127.0.0.1:8899/`；中转 `PORT=8080 node relay/server.mjs`。README 的本地预览命令绑定回环并使用 HTTP/1.1。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 **100 项**，测试文件 17 组）；交付前运行 `node scripts/check-web-project.mjs` 本地门禁
- 当前资源版本：`20270102-1815`；`index.html` 与 `assets/app.js`、`assets/sync.js`、`assets/trip-export.js` 的模块导入已同步；新增 `assets/sessions.js` 并加入导入和语法检查；前序 `assets/plans.js`、`assets/gaps.js`、`assets/evidence.js`、`assets/route-edit.js`、`assets/day-time.js`、`assets/trip-export.js` 保持；`assets/chat.css` 含 Safari 下拉框显式高度修复和极矮横屏布局规则
- 本批修改前基线：`npm test` 96/96（16 组）；新增 `tests/sessions.test.mjs` 3 项与 `assets/sessions.js` 语法检查 1 项，当前 100/100（17 组）。

## 3. 当前计划与进度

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
- 已完成——UX 第十一批（当前）：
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
- 已完成——会话列表可见性（当前）：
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
- 待办：本批本地实现、测试、提交、推送、Pages 构建与独立浏览器线上验证已完成；正常 Safari 当前窗口未强制刷新。下一批可继续处理真实模型 DSML 原始工具文本/瞬时请求失败、AI onboarding、`.ics`/分享链接、删除撤销/回收站。

## 4. 改动范围

- 本批修改文件：`PROJECT_STATE.md`、`README.md`、`assets/app.js`、`assets/sync.js`（仅版本号导入）、`assets/trip-export.js`（仅版本号导入）、`index.html`（资源版本）、`tests/syntax.test.mjs`。
- 本批新增文件：`assets/sessions.js`、`tests/sessions.test.mjs`。
- 未改动/未纳入本批：`assets/models.js`、`assets/ids.js`、`assets/chat.css`、`assets/base.css`、`assets/planner.js`、relay 代码、`data/trips.json`、导出/同步/模型业务逻辑；本轮不处理模型协议遗留问题。
- 回滚方式：撤回本批 diff 并删除两个新增文件，即可回到资源版本 `20270102-1749`、96 项测试与前序已上线行为。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据 |
|---|---|---|---|
| 接手基线 | `npm test` at `3ee09a2` | 通过 | 69/69；`/tmp/ttn-baseline-20270102.txt` |
| 本批修改前基线 | `npm test`（版本 1749） | 通过 | 96/96；`/tmp/ttn-responsive-fix-tests.txt` |
| 本批会话纯逻辑 | `node --test tests/sessions.test.mjs` | 通过 | 3/3；`/tmp/ttn-ux-sidebar-sessions-tests.txt` |
| 本批完整测试 | `npm test`（2027-01-02，版本 1815） | 通过 | 100/100，0 失败；`/tmp/ttn-ux-sidebar-tests-final.txt` |
| 语法/静态 | `node --check` app/sessions；无旧 `?v=` 引用 | 通过 | 0 退出；`?v=20270102-1815` 共 19 处 |
| 最终交付门禁 | `node scripts/check-web-project.mjs /Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web --url http://127.0.0.1:8899/ --out /tmp/ttn-ux-sidebar-gate-20270102-182017 --audit --json` | 通过，退出码 0 | `/tmp/ttn-ux-sidebar-gate-20270102-182017/web-gate.json`；100/100 测试；四组浏览器/axe 通过；Lighthouse 0.79/1/1/1 |
| 本批推送 | `git push origin main gh-pages` | 通过 | `origin/main`、`origin/gh-pages` 均为 `e5fff7c`；提交 `Hide blank fresh conversation from sidebar` |
| 本批 Pages 构建 | `gh api repos/zhangxw374/travel-tool-notes/pages/builds/latest` | 通过 | commit `e5fff7c`，status `built`，2027-01-02T10:23:30Z |
| 本批线上资源 | `curl https://zhangxw374.github.io/travel-tool-notes/` 与 `assets/sessions.js?v=20270102-1815` | 通过 | HTTP 200；index/app 引用 1815；线上模块导出 `isBlankTripData`/`isFreshConversation`/`visibleSidebarTrips` |
| 本批线上 Chromium | Playwright Chromium，线上 GitHub Pages，清空独立测试 profile | 通过 | 实际加载 1815；初始左侧 0 项；Enter 创建“线上验收-临时”后显示标题；刷新后保留；无横向溢出 |
| 用户正常 Safari | CUA 只读窗口枚举 | 未刷新 | 窗口当前显示已有正式行程且不在当前桌面；未激活/刷新/修改，未在用户窗口复核本批界面 |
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

- AI pending 的禁用测试使用替换 `window.fetch` 为永不 resolve 的 Promise 模拟；原生 Safari 已确认按钮禁用、停止后恢复，但未在 pending 时强行调用处理函数验证拒绝路径。用户真实 Safari 上另做了真实模型路线生成、问答、工具写入和撤销。
- 删除不可撤销：没有回收站/撤销删除，也没有批量删除；用户需要先自行导出整库备份。删除会清除 AI 撤销快照，这一行为符合当前数据保护策略。
- 已在 macOS 原生 Safari 27.2（自动化实例）与用户正常 Safari 的线上页实测；没有新增/输出 API Key，没有使用 Gist；真实 Macaron/deepseek-flash 通过用户现有本机配置调用。未用真实 iPhone/iPad Safari、VoiceOver/NVDA、Firefox 或 Safari 最终打印对话框/PDF 输出验证。
- 真实模型测试发现两个未修复问题：① 线上路线生成回复正文夹带带 `DSML` 的原始工具调用文字（含两个 `add_gap`），它们未被解析成真实缺口，页面待核实仍为 0；② 一次真实模型请求约 5.4 秒后以“请求没有到达模型服务”等通用错误失败，等待约 7 秒重试成功。当前 `assets/models.js` 没有针对 DSML 正文标记的处理；该模型协议异常不应被误报为已修复。
- Safari 原生测试发现仍有一些次要按钮/快捷指令低于 44px（如会话列表抽屉开关 34px、底部快捷指令约 25px、侧栏穿透操作约 25px）；这些未在本轮改动，核心标签、编辑条件、查看结果、证据操作和对话框按钮已达标。
- 响应式矩阵用 Playwright Chromium 22 个结果视口、18 个对话框视口、24 个新表单视口，以及原生 Safari 390×844 和桌面；不能构成对所有真实设备、字体缩放和软键盘动态视口的绝对保证。短横屏（max-height ≤480/≤420）为保住提交区，会隐藏 `.chat-disclaimer` 与 `.chat-inline-submit-note`。
- 移动端对话框按钮 44px 是通用 `.sheet-actions .web-btn` 规则；Safari 与矩阵只覆盖代表性弹窗。`.web-field select` 通过显式 42px/46px 高度绕过 Safari 忽略 `min-height`，已验证多个下拉框，不保证系统级自定义字体/缩放下外观完全一致。
- 用户正常 Safari 的临时测试行程已删除并恢复空白新对话，原有两条行程未改；删除可能在本机同步状态里留下该临时随机 ID 的墓碑。先前的自动化 Safari 测试把行程 Markdown 写入过系统剪贴板（已用 `pbpaste` 验证），下载文件移至 `/tmp/ttn-safari-native-qa/`；本地测试 origin 的数据不会影响用户正常 Safari 的 GitHub Pages 存储。
- 前序功能提交 `dbc935f` 已按用户授权推送到 `origin/main` 和 `gh-pages`；其 GitHub Pages 构建成功，线上静态资源为 `v=20270102-1749`。前序正常 Safari 已刷新并确认当版 UI、AI 配置与原有行程保留。
- 本批功能提交 `e5fff7c` 已推送 `main`/`gh-pages`，Pages 构建成功并上线 `v=20270102-1815`；线上复核在独立 Playwright Chromium 测试 profile 完成，未使用或修改用户正常 Safari 的存储。
- 本批浏览器测试在本地独立 profile 中创建了“成都周末”“西安周末”“重庆周末”，并把其中正式行程重命名为“新对话”；这些数据只位于 `127.0.0.1:8899` 的测试 profile。线上 Chromium 测试另创建“线上验收-临时”，随后清空该独立 profile。
- 用户正常 Safari 窗口在最终只读窗口枚举时已显示一趟已有正式行程，且不在当前桌面。为避免打断用户或改变当前会话，没有激活或刷新窗口，因此本批没有在用户正常 Safari 实例中对 1815 界面做直接复核；WebKit 由四组门禁覆盖，Chromium 已在线上验证。正常 Safari 下次刷新/打开就会加载 1815。
- 自动化 Safari MCP 连接在收尾复核时返回 `MCP connection closed`，未用其重跑本批线上验证；这不影响已完成的本地 WebKit 门禁和独立 Chromium 线上验证。

## 7. 关键决策

- 决策：删除证据采用带确认的不可撤销操作，只移除目标条目；不提供批量删除/回收站。删除前明确显示证据标题和影响，避免误删。
- 决策：删除后焦点优先到下一条证据的编辑按钮，其次上一条；无剩余证据时聚焦“添加证据”，保持键盘操作连续性。
- 决策：取消/Escape/遮罩关闭确认对话框时把焦点还给原“删除”按钮；确认路径在重渲染后聚焦相邻编辑按钮。
- 决策：证据删除在纯逻辑模块实现并单测，DOM 层只负责确认、持久化、KPI 与焦点；AI pending 时禁用并二次拒绝。
- 决策：为修复 Safari 忽略原生 `<select>` 的 `min-height`，对 `.web-field select` 使用显式 `height`（桌面 42px、窄屏 46px），不改变原生控件外观。
- 决策：针对极矮横屏，`max-height:480px` 压缩顶栏/输入区/滚动区留白并隐藏免责声明，`max-height:420px` 再隐藏常驻提交栏的次级提示；44px 提交按钮和表单校验保留，换取内容区和输入区都位于视口内。
- 决策：真实模型返回的 DSML 原始工具标记、一次瞬时请求失败只记录为已证实发现；在没有明确协议兼容设计与真实模型回归前不擅自执行或静默吞掉模型文本，本轮不修改 AI 协议层。
- 决策：导出采用当前方案的 Markdown/打印视图，打印使用页面内隐藏 `#print-root` 与 `@media print` 专用样式；顶栏“查看结果”和自动定位解决结果卡可达性。
- 决策：窄屏方案顺序通过 JS 条件返回不同 DOM 顺序，完整核对日志折叠并在确认/撤销时保持展开与焦点；桌面保持原布局。
- 决策：时间调整采用当前方案的 `manualTimeShift` 覆盖层，不写回 routeModel；调时前核对有效时重算，失效时清空；还原恢复原始快照和人工确认。
- 决策：路线修正写入 routeModel 并立即重新求解；`fixedOrder` 是 stage 完整访问顺序，`skippedPlaces` 保存跳过的景点和原顺序位；失败快照回滚。
- 决策：方案选择使用 `selectedPlanId`，保留 `recommendedPlanId` 为求解器推荐；旧数据回退推荐/首个方案；切换更新 itinerary、pointsCovered、当前 audit 并清除 AI 撤销/人工确认。
- 决策：无 Key 入口把示例作为空白主按钮，无路线模型的 Trip 提供“导入已有路线”；示例按 Trip ID 幂等加载。
- 决策：证据 `verified` 文案改为“已附来源”，不宣称系统核验；来源 URL 可点击；确认和系统自动项分开显示且可撤销。
- 决策：缺口由用户通过对话框手动解决/重开；处理说明必填并持久化；只有阻塞缺口状态变化需要重新求解。
- 决策：新行程草稿只在 creating inline form 读写，独立于 Trip 状态；编辑已有 Trip 绝不读写该草稿；创建成功且持久化后才删除。
- 决策：左侧会话列表的可见性由纯模块 `visibleSidebarTrips` 决定：隐藏 `placeholder:true` 且无 chat、条件、路线、方案、行程、证据、缺口的空白占位；不按标题过滤，因此用户主动命名为“新对话”的正式 Trip 仍显示。空白占位继续留在内存中承担内嵌表单与草稿；一旦用户提交或占位已有聊天/内容，则按其正式状态进入列表。
- 决策：会话列表无数据且无搜索词时显示“还没有保存的对话”，有搜索词无匹配时显示“没有匹配的对话”，避免把空状态文案误认为一个可打开会话。
- 决策：用户已明确要求提交、推送和 GitHub Pages 部署自动执行；本批验证后同步 `main` 与 `gh-pages`，等待 Pages 构建成功，并在独立 Chromium 复核线上左侧列表。用户正在使用的正常 Safari 窗口若不在当前桌面/已有活动行程，不强制激活或刷新；下次刷新自然加载新版。

## 8. 待确认问题

- 本批已提交、推送并完成 Pages 构建和独立 Chromium 线上验证；正常 Safari 当前窗口未强制刷新。是否继续处理下面两个真实模型遗留问题？
- 真实模型 DSML 原始工具标记（含未执行的 `add_gap`）与一次瞬时请求失败需要如何处理？建议作为单独的模型协议兼容任务：解析/隐藏并补真实模型回归，而不是把这次失败当作已修复。
- 是否需要为证据删除提供撤销/回收站，或批量删除？当前先完成带确认的单条删除闭环。
- 下一批 UX 优先级：AI onboarding、`.ics`/分享链接、结果卡被聊天历史压制（UX-11 已部分处理）、真实用户测试？

## 9. 相关文档与链接

- 复审报告与 UX 专查：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 项目 README：`README.md`（已更新会话列表可见性、`assets/sessions.js`、100 项测试，以及前序十一批 UX、原生 Safari、多设备与极矮横屏修复、证据删除、导出/打印、HTTP/1.1 本地预览、窄屏方案/核对、时间调整、路线编辑、常驻提交栏、证据新增/编辑、草稿/表单、缺口操作、可信度和确认撤销）
- 本批最终门禁报告：`/tmp/ttn-ux-sidebar-gate-20270102-182017/web-gate.json`
- 本批测试日志：`/tmp/ttn-ux-sidebar-tests-final.txt`
- 本批会话纯逻辑测试日志：`/tmp/ttn-ux-sidebar-sessions-tests.txt`
- 上一批最终门禁报告：`/tmp/ttn-responsive-fix-gate-20270102-175427/web-gate.json`
- 上一批测试日志：`/tmp/ttn-responsive-fix-tests.txt`
- 证据删除专项测试日志：`/tmp/ttn-evidence-delete-tests.txt`
- 原生 Safari 专项报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-safari-native-qa-2027-01-02.md`
- 用户真实 Safari + 多设备复测报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-live-safari-responsive-qa-2027-01-02.md`
- 本批会话列表可见性 QA 记录：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-sidebar-visibility-qa-2027-01-02.md`
- Safari 真实下载验证文件：`/tmp/ttn-safari-native-qa/澳门一日游-2027-01-03.md`
- 历史导出/查看结果门禁：`/tmp/ttn-trip-export-gate-20270102-170522/web-gate.json`
- 历史窄屏门禁：`/tmp/ttn-mobile-audit-gate-20270102-150925/web-gate.json`
- 历史时间调整门禁：`/tmp/ttn-day-time-gate-20270102-150400/web-gate.json`
- 历史路线编辑门禁：`/tmp/ttn-route-edit-gate-20270102-145324/web-gate.json`
- 历史基线证据：命令记录在复审报告与 Git 历史中的 `821bcaf`、`3ee09a2`
- 仓库：<https://github.com/zhangxw374/travel-tool-notes>
- 本地预览：本次验证服务器已关闭；如需复现，按第 2 节命令重新启动。
