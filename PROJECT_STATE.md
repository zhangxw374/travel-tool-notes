# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人信息。

## 1. 当前任务

- 目标：接手 `travel-tool-notes` 开发。十一批 UX 已完成；用户进一步要求使用其一直打开的真实 Safari 页面（GitHub Pages、已连接 Macaron/deepseek-flash）做全流程实测，确认改动后其他设备尺寸仍可用，并授权提交、推送与部署。
- 当前交付状态：接手基线为 `3ee09a2`。真实 Safari/模型测试、多设备响应式矩阵、Safari 下拉框高度修复和短横屏布局修复已完成；功能提交 `dbc935f` 已推送 `origin/main` 和 `gh-pages`，GitHub Pages 构建成功，当前资源版本 `20270102-1749` 已上线；本轮后续的状态记录提交也同步推送。工作区当前无未提交改动。
- 当前批次验收标准与结果：
  1. 每条证据卡片有“编辑”和“删除”入口；无证据时仍只有“添加证据”；AI pending 时删除按钮禁用，处理函数再次拒绝打开。**通过（AI pending 仅代码检查）**。
  2. 点击删除打开确认对话框，说明将删除的证据标题和影响；默认焦点在“取消”，取消、Escape、点击遮罩都关闭且不删除；确认后只移除目标证据，其他证据保持原 ID/顺序，持久化并清除 AI 撤销。**通过**。
  3. 删除未解决（unresolved）证据后，顶栏待核实数量随删除更新；删到最后一条时显示空状态和“添加证据”；删除/取消后的焦点分别回到相邻证据的编辑按钮或原删除按钮。**通过**。
  4. 对话框带正确 aria-labelledby/aria-describedby；移动端按钮至少 44px、无横向溢出；新增纯逻辑删除测试、真实 Chromium（桌面/移动）和交付门禁通过，前十批不回归。**通过**。
  5. 原生 macOS Safari 专项实测：用原生 Safari 27.2 和真实页面交互覆盖创建/草稿、示例/方案、证据、缺口、路线/时间、导出/打印、模型校验、AI pending 和 390×844 窄屏。**通过**；测试发现 Safari 忽略 `<select>` 的 `min-height`（渲染高度 23px），已修复为桌面 42px、窄屏 46px，并重新通过 96 项测试和四组门禁。
  6. 用户实际 Safari（正常实例、GitHub Pages、已配置模型）实测：通过 CUA 在真实页面创建临时行程，用真实 Macaron/deepseek-flash 完成路线生成、普通问答、工具写证据、刷新持久化和 AI 撤销；最后删除临时行程并恢复空白新对话。**通过**；实测同时发现 DSML 原始工具标记进入正文和一次短暂网络失败（重试成功），详见专项报告。
  7. 多设备保证：检查 22 个视口的五个结果标签、18 个视口的三个关键对话框、24 个视口的新行程表单，无横向溢出；发现 568×320 极矮横屏下输入区底部越界 14px，增加短高度媒体查询后复测多组 280–430px 高横屏全部适配。**通过**（不宣称所有真实设备/字体缩放绝对无问题）。
  8. 按用户授权提交、推送并部署到 GitHub Pages。**通过**；功能提交 `dbc935f` 已推送 `origin/main` 与 `origin/gh-pages`，Pages 构建成功，线上资源版本 1749；正常 Safari 刷新后看到新版 UI 且模型配置保留。
- 不在范围：本轮不做 DSML 工具文本的解析/执行、不重写 AI 协议；不做删除撤销/回收站、批量删除、AI onboarding、`.ics`/分享链接，也不向线上写入测试用的真实模型数据。
- 约束条件：不覆盖前序修复；不引入构建工具或第三方依赖；只在用户当前真实 Safari 的临时测试行程上调用真实模型，不动原有行程；不读取或输出 API Key；用户已明确授权提交、推送和部署。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`（末节包含 UX-1～UX-11 的产品体验专查）
- 接手基线 / 当前分支：`main`、`origin/main`、`gh-pages` 接手时均为 `3ee09a2`；功能提交 `dbc935f` 已推送到 `origin/main` 与 `origin/gh-pages`，Pages 从 `gh-pages` 根目录部署；随后的状态记录提交同步到同一分支
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器/条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` 可选 Node.js 中转
- 入口 / 启动方式：`python3 -m http.server 8899 --bind 127.0.0.1 --protocol HTTP/1.1`，打开 `http://127.0.0.1:8899/`；中转 `PORT=8080 node relay/server.mjs`。README 的本地预览命令绑定回环并使用 HTTP/1.1。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 **96 项**，测试文件 16 组）；交付前运行 `node scripts/check-web-project.mjs` 本地门禁
- 当前资源版本：`20270102-1749`；`index.html` 与 `assets/app.js`、`assets/sync.js` 的模块导入已同步，`assets/plans.js`、`assets/gaps.js`、`assets/evidence.js`、`assets/route-edit.js`、`assets/day-time.js`、`assets/trip-export.js` 已加入导入和语法检查；`assets/chat.css` 含 Safari 下拉框显式高度修复和极矮横屏布局规则
- 本批修改前基线：`npm test` 96/96；本轮只改 CSS/版本/文档，未增加或修改测试文件。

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
- 已完成——用户真实 Safari + 多设备矩阵（当前）：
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
- 待办：本轮功能提交已按用户授权提交、推送并部署到 GitHub Pages。下一批可继续处理真实模型 DSML 原始工具文本/瞬时请求失败、AI onboarding、`.ics`/分享链接、删除撤销/回收站。

## 4. 改动范围

- 修改文件：`PROJECT_STATE.md`、`README.md`、`assets/app.js`、`assets/base.css`、`assets/chat.css`、`assets/planner.js`、`assets/sync.js`（仅版本号导入）、`index.html`（资源版本、删除确认对话框）、`tests/syntax.test.mjs`。
- 新增文件：`assets/plans.js`、`assets/gaps.js`、`assets/evidence.js`、`assets/route-edit.js`、`assets/day-time.js`、`assets/trip-export.js`、`tests/plans.test.mjs`、`tests/gaps.test.mjs`、`tests/evidence.test.mjs`、`tests/route-edit.test.mjs`、`tests/day-time.test.mjs`、`tests/trip-export.test.mjs`。
- 未改动/未纳入本批：`assets/models.js`、`assets/ids.js`、relay 代码、已有测试（仅扩展 evidence 测试）、`data/trips.json`；本轮改动只做本地 Git 提交，push/部署未执行。
- 回滚方式：十一批改动是独立工作区 diff，可整体撤销上述修改并删除十二个新增文件恢复基线；本批可单独撤回删除按钮、确认对话框、`deleteTripEvidence`、通用窄屏 dialog 按钮样式和 README 段落。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据 |
|---|---|---|---|
| 接手基线 | `npm test` at `3ee09a2` | 通过 | 69/69；`/tmp/ttn-baseline-20270102.txt` |
| 本批修改前基线 | `npm test`（版本 1658） | 通过 | 95/95；`/tmp/ttn-trip-export-tests-final.txt` |
| 本批证据纯逻辑 | `node --test tests/evidence.test.mjs` | 通过 | 5/5；`/tmp/ttn-evidence-delete-tests.txt` |
| 本批完整测试 | `npm test`（2027-01-02，版本 1749） | 通过 | 96/96，0 失败；`/tmp/ttn-responsive-fix-tests.txt` |
| 语法/静态 | `node --check` app/evidence；无旧 `?v=` 引用 | 通过 | 0 退出 |
| 最终交付门禁 | `node scripts/check-web-project.mjs /Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web --url http://127.0.0.1:8899/ --out /tmp/ttn-responsive-fix-gate-20270102-175427 --audit --json` | 通过，退出码 0 | `/tmp/ttn-responsive-fix-gate-20270102-175427/web-gate.json`；96/96 测试；四组浏览器/axe 通过；Lighthouse 0.78/1/1/1 |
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
- 功能提交 `dbc935f` 已按用户授权推送到 `origin/main` 和 `gh-pages`；GitHub Pages 构建成功，线上静态资源已变为 `v=20270102-1749`。正常 Safari 已刷新并确认新版 UI、AI 配置与原有行程保留。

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
- 决策：用户明确授权本轮提交和发布；功能提交 `dbc935f` 同时推送 `main` 与 `gh-pages`，让 GitHub Pages 从 `gh-pages` 根目录自动构建。

## 8. 待确认问题

- 功能提交 `dbc935f` 已推送到 `origin/main` 和 `origin/gh-pages`，Pages 构建成功并验证线上 1749；是否继续处理下面两个真实模型遗留问题？
- 真实模型 DSML 原始工具标记（含未执行的 `add_gap`）与一次瞬时请求失败需要如何处理？建议作为单独的模型协议兼容任务：解析/隐藏并补真实模型回归，而不是把这次失败当作已修复。
- 是否需要为证据删除提供撤销/回收站，或批量删除？当前先完成带确认的单条删除闭环。
- 下一批 UX 优先级：AI onboarding、`.ics`/分享链接、结果卡被聊天历史压制（UX-11 已部分处理）、真实用户测试？

## 9. 相关文档与链接

- 复审报告与 UX 专查：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 项目 README：`README.md`（已更新十一批 UX 功能、原生 Safari 专项、多设备与极矮横屏修复、证据删除、导出/打印、HTTP/1.1 本地预览、窄屏方案/核对、时间调整、路线编辑、常驻提交栏、证据新增/编辑、草稿/表单、缺口操作、可信度、确认撤销和 96 项测试）
- 本批最终门禁报告：`/tmp/ttn-responsive-fix-gate-20270102-175427/web-gate.json`
- 本批测试日志：`/tmp/ttn-responsive-fix-tests.txt`
- 本批证据专项测试日志：`/tmp/ttn-evidence-delete-tests.txt`
- 原生 Safari 专项报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-safari-native-qa-2027-01-02.md`
- 用户真实 Safari + 多设备复测报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-live-safari-responsive-qa-2027-01-02.md`
- Safari 真实下载验证文件：`/tmp/ttn-safari-native-qa/澳门一日游-2027-01-03.md`
- 历史导出/查看结果门禁：`/tmp/ttn-trip-export-gate-20270102-170522/web-gate.json`
- 历史窄屏门禁：`/tmp/ttn-mobile-audit-gate-20270102-150925/web-gate.json`
- 历史时间调整门禁：`/tmp/ttn-day-time-gate-20270102-150400/web-gate.json`
- 历史路线编辑门禁：`/tmp/ttn-route-edit-gate-20270102-145324/web-gate.json`
- 历史基线证据：命令记录在复审报告与 Git 历史中的 `821bcaf`、`3ee09a2`
- 仓库：<https://github.com/zhangxw374/travel-tool-notes>
- 本地预览：<http://127.0.0.1:8899/>（本次验证服务器，收尾时关闭）
