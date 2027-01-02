# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：核对并处理 2027-01-02 复审报告 `/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md` 中已确认的缺陷。优先 P1（旧 ID 迁移、自动同步跨标签页覆盖、外币缺汇率），随后处理可复现的 P2/P3 正确性回归。
- 当前交付状态：复审第一批修复已提交为 `821bcaf`，通过交付门禁并完成线上核对（资源版本 `20270102-1214`）；Node 61/61、两套独立 Chromium 回归、线上冒烟和 Actions 均通过。剩余复审项（P2-12～P2-15、P3 布局/ARIA、UX 专查等）待后续批次，本批不包含 UX 报告中的产品级改造。
- 本批已修复：
  - P1-1：旧确定性 Trip ID 迁移（加载/导入/云端恢复/同步合并），旧占位换号，撞号的旧 Trip 不再互相覆盖；导入与云端恢复的重复 ID/坏 Trip 走隔离恢复。
  - P1-2：自动同步在应用云端结果前重新读取并合并 `localStorage` 的其他标签页保存；写回时的持久化合并不再在 `applyingCloudSync` 下跳过。
  - P1-3：非人民币当地交通没有 `localToCny` 时，方案的人民币费用保持未知，预算审计标 `unverified`，不再按 1:1 估算。
  - P2-1～P2-6：外币预算不再依赖有限黑名单；必去项支持更多分隔符并从实际方案的行程事件取地点；天数覆盖按实际行程事件；不可解析的每日起止时间标 `unverified`；团队人数/团队总计与预算口径统一；缺失或非数字的人均费用回退到团队总计。
  - P2-7、P2-9～P2-11：AI 生成期间禁止重命名同一行程；导入/云端恢复重复 ID salvage；未验证同步口令草稿只在表单中、不进入运行时或存储；`update_trip` 写入失败时内存回滚并返回失败。
  - P2-8、P2-16、P3-1：恢复原始备份无法额外写入存储时保护旧 `state.v1`，下载原始备份后才解除保护；朗读按钮局部更新不丢焦点；自动同步失败退避不再被 focus/visibility 的 500ms 调度缩短。
- 验收标准：61 项 Node 测试通过；旧 ID/占位/重复导入、恢复配额保护、口令草稿隔离、朗读焦点在独立浏览器通过；P1-2 在真实自动同步流程（延迟模拟 Gist 请求 + 外部 localStorage 保存）中不丢 B 的标题/消息并保留云端新增 Trip；未给汇率的非 CNY 当地交通不能被预算审计判为通过；提交历史、交付门禁、线上资源、冒烟和 Actions 可复核。
- 不在范围：实时票价、余位、自动订票/支付、专用票务 API、独立账号体系、对本报告 UX 专查的大规模改版；UX 项另列后续/product 决策。
- 约束条件：不使用真实 MintCN API Key；不在仓库、日志或文档写入真实 Token/Key；临时 Gist、浏览器测试和部署脚本结束后清理。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 版本控制 / 分支：Git；进入本批前 `main`、`gh-pages`、`origin` 均为 `30c7797 Record relay deployment gate verification`；本批功能提交 `821bcaf` 已同步到 `main` 和 `gh-pages`。
- 基准提交 / 当前功能提交：基线 `30c7797`；本批复审修复第一批为 `821bcaf Fix legacy ID migration and rereview audit gaps`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器/条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 61 项，10 个测试文件）；`.github/workflows/test.yml` 在 main 推送和拉取请求时运行。交付前运行 `node scripts/check-web-project.mjs` 本地门禁。
- 当前资源版本：`20270102-1214`（app/base/site/chat/icon 引用及 `sync.js` 内部 `ids.js` 导入均已同步），已上线；上一版是 `20270102-1029`。
- 当前已上线背景：上一交付阶段已完成四批审查修复、Gist 分页、真实 Gist/模型验证，并通过 `ssh railway.new` 把公网 relay 更新到含 `guard.mjs` 的版本；本轮没有改 relay。证据汇总见 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`。

## 3. 当前计划与进度

- 本批已完成并通过交付门禁、已上线核对（功能提交 `821bcaf`）：
  - `assets/ids.js`：`migrateLegacyTrip(s)` 以旧 ID + Trip 内容的稳定序列化做 128-bit 内容指纹，生成非日期型的 `trip-legacy-*`/`new-chat-legacy-*` 新 ID；相同快照确定性收敛，不同内容撞旧 ID 时保留两条，重复产生的同指纹再随机换号；旧占位参与迁移，原 `activeTripId` 映射到新 ID。
  - `assets/sync.js`：`mergeWorkspaces` 在按 ID 合并前先迁移两侧旧 ID；内部导入 `./ids.js?v=...` 跟随资源版本。
  - `assets/app.js`：`normalizeState`、`recoverWorkspaceState`、`normalizeWorkspaceSafely` 统一迁移与 salvage；启动检测旧 ID 后持久化新 ID；导入、云端恢复、自动同步远端、外部存储合并全部改走安全入口；自动同步在 fetch 后读取外部存储、应用后写回时再次合并；`applyCloudMergedWorkspace` 使用安全恢复。
  - `assets/planner.js`：外币缺汇率、预算残余检测、必去/避开按实际事件与更多分隔符、天数按实际事件、不可解析时间 unverified、预算数值空值安全、`options.travelers` 驱动力团队总价和 `costCnyGroup`。
  - 同步口令与恢复：未验证草稿不再写入 `syncConfig`/`localStorage`；额外备份写入失败的恢复会保护旧数据直到用户下载；`originalStorageProtected` 阻止覆盖。
  - 交互：AI pending 时禁止重命名；`update_trip` 持久化失败回滚并失败；朗读使用 `refreshSpeechButtons` 局部更新；退避调度保留较长退避。
  - 测试：新增 `tests/rereview-planner.test.mjs`（7 个审计/求解器测试）并在 `tests/ids.test.mjs` 加 2 项、在 `tests/sync.test.mjs` 加 2 项；总数 61。
- 独立 Chromium 回归：
  - 主套件 29 PASS：旧 ID/占位迁移、重复导入 salvage、恢复备份配额保护、口令草稿不落盘、朗读焦点。
  - P1-2 套件 11 PASS：真实页面自动同步流程中，Gist GET 延迟期间修改 localStorage（模拟另一标签保存），释放后最终 localStorage 和上传密文同时保留 B 标题/消息与云端新增 Trip。
- 进行中：无。本批已提交、发布并核对线上；剩余复审项保留在下方供后续轮次。
- 仍待后续轮次处理（本批未修改）：
  - P2-12：Anthropic 固定 8192 对旧低上限模型不兼容；提供可调 `maxTokens`/兼容策略。
  - P2-13：Gemini 只保存 functionCall part 的 thoughtSignature，文本/thinking part 签名未保全。
  - P2-14：relay 的 Origin 仍硬编码，缺 `RELAY_ALLOWED_ORIGINS`。
  - P2-15：XFF 信任首个值的部署风险；公网实测 Railway 边缘控制了该头，自建直连需受信代理配置。
  - P3-2：chunked >8MB 直接断连接而非 413；P3-4/P3-5/P3-9：证据来源、对话框长标题、badge 长文本溢出；P3-6/P3-7/P3-8：固定 `aria-describedby`、错误离屏/焦点、断点/关闭对话框焦点。
  - P2-7/P2-11/P3-1 仅代码审查/语法检查，尚缺专门自动化回归。
  - UX 专查 UX-1～UX-11（无 Key 入门、方案切换、结果可编辑、可信度标签、表单负担、术语、触控目标、导出等）尚未实施，属于产品级改造。
  - 旧版墓碑按旧确定性 ID 删除迁移后的 Trip 的边界未覆盖；多标签 storage 写仍非原子。
  - 上一阶段遗留：人工确认清除的独立回归、真实 iPhone 输入缩放、free VM 认领/计费状态确认。
- 下一步（1–3 个具体动作）：下一轮先处理 relay 自建 Origin/受信代理、模型输出预算/Gemini 签名与剩余 P3 布局/ARIA；UX 项按产品优先级另行确认。

## 4. 改动范围

- 修改文件（本批）：`assets/ids.js`、`assets/sync.js`、`assets/app.js`、`assets/planner.js`、`index.html`、`tests/ids.test.mjs`、`tests/sync.test.mjs`、`README.md`、`PROJECT_STATE.md`。
- 新增文件（本批）：`tests/rereview-planner.test.mjs`；证据附件 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch1.md`。
- 未提交 / 未合并内容：本批功能、测试、README 和资源版本 `20270102-1214` 已提交为 `821bcaf` 并同步到 `main`/`gh-pages`；本次门禁与线上核对记录写入本状态文件并随状态提交发布。
- 外部部署目录：`projects/travel-planner-relay` 未在本批修改，仍与已部署的 `relay/server.mjs`、`guard.mjs` 一致（已上线 public health 不含 upstream）。
- 本轮未改动：`assets/models.js`、`relay/server.mjs`、`relay/guard.mjs`、真实 Gist/模型测试脚本（临时脚本已清理；真实 Gist 历史证据见状态文件与报告）。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 自动测试 | `npm test` | 通过 | 61 项全通过，10 个测试文件，约 1.37 秒；含新增旧 ID 内容迁移、同步碰撞合并、外币缺汇率、预算残余、必去、天数、时间、人数、空值等测试 |
| 旧 ID 迁移纯函数 | `node --test tests/ids.test.mjs tests/sync.test.mjs` | 通过 | 旧 `trip-20261231`/`new-chat-2026-12-31` 迁移为非日期 ID；同内容同号、不同内容不同号；相同快照合并为 1、不同标题撞号保留 2；重复同指纹有唯一号 |
| 规划器审计反例 | `node --test tests/rereview-planner.test.mjs` | 通过 | 泰铢/港幣/台幣/SGD/迪拉姆/新西兰元预算 unverified；mustSee `A B`/`A/B`/`A|B`/`A和B` 在只安排 A 时 unverified，安排两者 pass；缺 day2/多 day3 fail；不可解析时间 unverified；USD 缺汇率费用 null、预算 unverified、`complete=false`；3 人方案 total 900；null/空串人均回退团队总价 |
| Chromium 交互回归 | 独立脚本 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-browser.mjs`（本地 8899） | 通过 | 29 PASS，0 FAIL：旧 ID/占位迁移、重复导入、恢复配额保护、口令草稿、朗读焦点；各场景页面/控制台 0 错误 |
| P1-2 自动同步竞态 | 独立脚本 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-p1-2-browser.mjs`（真实页面 + 延迟 mock Gist + 外部 localStorage 写） | 通过 | 11 PASS：最终 localStorage 含 B 标题/消息与 `remote-new`；上传 PATCH 的密文解密后也同时包含三者；0 页面错误 |
| 既有行为回归 | `npm test` 现有 IDs/合并/模型/中转/搜索预算/planner 测试 | 通过 | 原 50 项在扩展后全部仍通过（总 61） |
| 交付门禁 | `node scripts/check-web-project.mjs /Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web --url http://127.0.0.1:8899/ --out /Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-121804-rereview --audit --json` | 通过 | 2027-01-02 12:18（Asia/Shanghai），退出码 0；在提交 `821bcaf` 的干净工作区上本地端口 8899 运行；`scripts` 61/61；web-smoke Chrome/WebKit×桌面/手机四组均 200 且 0 console/page/请求/HTTP/axe 严重或关键问题；Lighthouse performance=0.83、accessibility=1、best-practices=1、seo=1；报告 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-121804-rereview/web-gate.json` |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引 5 处 `v=20270102-1214`；提交索引与线上索引哈希均 `22e5bca550d48504e89d358f91411314682404e16cd3a94896c78f32ea08fadb`；`app.js`、`planner.js`、`sync.js`、`ids.js`、`models.js` 线上哈希与本地一致；线上 app/sync 含 `migrateLegacyTrips`，planner/app 含外币汇率空值处理 |
| GitHub Actions | `gh run list --commit 821bcaf --workflow=test.yml` | 通过 | 两次 push 工作流均 completed/success（53247257043、53247250358） |
| 线上冒烟 | `web-smoke https://zhangxw374.github.io/travel-tool-notes/?v=rereview-1214 --browsers=chrome,webkit --views=desktop,mobile` | 通过 | 四个组合均 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |
| 公网 relay | 上一批已通过 `ssh railway.new` 更新 | 通过（历史） | `/health` 200 且不含 `upstream`；`/api/weather` 200；未鉴权 `/v1/models` 本地 401；VM 出口 IP 也返回 200；证据见以下附件 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- P1-1 的迁移是**内容派生**的确定性新号，不是随机 UUID；这解决同旧号不同内容的覆盖，但同一逻辑 Trip 在两台旧设备上内容已经分叉时会以两条保留，而不是自动判同一条。旧墓碑/删除记录仍按旧 ID，迁移后的 Trip 可能无法被另一端的旧 ID 墓碑删除；这一边界未在本次补测试或修复。
- P1-2 消除了显式的 `applyingCloudSync` 写前合并跳过并验证了请求在途的外部保存；但浏览器 `localStorage` 没有原子 compare-and-swap，两个真正同时的“读-合并-写”仍可能有最后一写的竞态。P1-2 的回归用单页外部 storage 写模拟另一标签，不是两个进程/真实网络。
- P2-8 的恢复配额测试只在浏览器模拟了 `RECOVERY_KEY` 写入失败；并非真实磁盘/配额满。恢复成功但用户未下载备份就关闭页面的行为依赖浏览器下载 UI；页面会继续保护旧存储。
- P2-7、P2-11、P3-1 没有专门自动化回归（分别需要 AI pending 流程、注入存储失败的工具调用、带定时器的自动同步失败场景）；目前由代码审查、语法和已有相关路径覆盖，不能宣称已验证。
- P2-12～P2-15 尚未修改：Anthropic 输出预算不可调、Gemini 文本/思考签名不保全、relay Origin 不可配、XFF 信任边界只在 Railway 代理条件下实测安全。
- P3-2～P3-9 与 UX-1～UX-11 尚未处理。UX 专查没有真实用户访谈/任务测试和真实付费模型生成质量评估，属于产品改造而非本批缺陷修复。
- 测试盲区仍在：`app.js` 没有可导入的 DOM 单测；新增页面竞态与交互证据依赖临时 Playwright 脚本。后续可把关键自动同步/迁移逻辑提取为可测试纯函数或建立 CI 浏览器测试。
- 真实 iPhone Safari、VoiceOver/NVDA、Firefox、真实多设备同步、Anthropic/Claude 旧模型输出上限、Gemini thinking 文本签名、真实 MintCN Key 仍未验证。
- 上一阶段遗留：free VM 认领/计费状态需账号所有者确认；真实 iPhone 输入缩放、人工确认清除独立回归仍未补。

## 7. 关键决策

- 决策：旧 ID 迁移使用“旧 ID + 稳定序列化的完整 Trip 内容”做 128-bit 指纹，生成非 legacy 新 ID；不同内容撞号保留为两条，相同内容收敛；同指纹重复再随机换号。
- 原因：旧日期型 ID 在不同设备/同一天可撞号，单靠按 ID 合并会静默覆盖；纯随机迁移会让同一旧 Trip 在两台设备变成两条，内容指纹既避免覆盖又在相同快照时收敛。代价是分叉旧数据会产生保留式重复，优先不丢数据。
- 决策：合并前迁移、应用层 `normalizeState`/`recoverWorkspaceState` 迁移、导入/云端恢复与外部存储合并统一走 `normalizeWorkspaceSafely` 的隔离恢复，而不是整份拒绝。
- 原因：旧 Gist、旧本机数据和旧占位都可能重复/坏一条；拒绝整个工作区不可恢复，按 Trip 隔离并提示修复数量更可用。
- 决策：自动同步在 fetch 后重新读取外部 `localStorage` 三方合并；`persistState` 即使 `applyingCloudSync` 也先合并外部变化。
- 原因：请求在途时另一标签页保存会在旧内存快照中被覆盖，P1-2 已复现；显式重新读合并修复该窗口，但浏览器没有原子 CAS，仍保留极端竞态提示。
- 决策：非 CNY `localCurrency` 且未提供 `localToCny` 时不抛错，而是当地交通费用未知、`costCnyPerPerson/costCnyGroup=null`，预算审计 unverified，UI 显示待补汇率。
- 原因：拒绝求解会让只需位置/时间的不含付费当地交通路线整体不可用；保留方案同时禁止错误的预算通过更安全。
- 决策：预算解析去掉数字、数字量级和允许的人民币/限定词后，若仍有残余字符就 unverified；外币识别不再维护有限币种黑名单。
- 原因：泰铢、港幣、台幣、SGD、迪拉姆等会漏过旧名单，残余法能覆盖任意未声明币种/口径。
- 决策：必去/避开取实际方案的行程事件名称；天数覆盖取实际 itinerary 的 day；每日起止不可解析时间按 unverified；缺失/非数字人均费用回退团队总价；求解器用 `options.travelers` 让团队总计与预算口径一致。
- 原因：此前按模型阶段和黑名单口径能让计划漏掉必须去的点或把外币预算判通过；审计必须跟实际方案和用户输入一致。
- 决策：同步口令草稿只在表单和已发起操作的 draft 中使用；只有成功解密/上传后才进入 `verifiedSyncPassphrase`、运行时 `syncConfig` 和存储。
- 原因：旧实现会保存未验证口令并在刷新后当作已验证，随后自动同步持续失败或跳过覆盖确认；现在未验证输入不会污染已有已验证状态。
- 决策：恢复备份写入失败时阻止覆盖旧 `state.v1`，要求下载原始备份后再解除保护；朗读只更新按钮，不重渲染；AI pending 时禁止重命名；`update_trip` 持久化失败回滚内存并返回失败。
- 原因：统一遵循“原始数据先保全、焦点不乱跳、在途 AI 不覆盖人工改名、AI 不把未落盘的修改报告成成功”。
- 延续决定：真实服务凭据只按用量最小化使用；relay 免费 VM 通过 `ssh railway.new` 维护，README/状态不再把它误写成普通 Railway 管理服务。

## 8. 待确认问题

- UX 专查 UX-1～UX-11 需要产品层决定是否进行以及优先级（尤其示例入口、方案切换、证据/缺口编辑、可信度标签与文案、表单缩短、导出能力）。本批仅处理正确性，未擅自做大规模信息和交互重构。
- 外币方案没有汇率时当前选择“方案保留、费用待补汇率、预算 unverified”；是否需要在 UI 增加汇率录入/换算入口，可后续确认。
- P2-12 是否允许用户显式设置 Anthropic `maxTokens`（及默认兼容旧模型策略）需确认界面与兼容范围。
- P2-15 自建 relay 的受信代理配置方式（环境变量/连接地址白名单）需结合最终自托管方案决定。
- 是否继续清理上一阶段遗留：人工确认清除的独立浏览器回归、真实 iPhone 输入缩放测试、free VM 认领/计费状态。

## 9. 相关文档与链接

- 当前线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=22
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 本批验证汇总：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch1.md`
- 本批交付门禁报告：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-121804-rereview/web-gate.json`
- 上一批 relay 部署证据：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`
- 上一版交付门禁：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-110634-relaydocs/web-gate.json`
- 公网中转健康检查：https://preview-1723e70eb5eef967.up.railway.app/health
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 外部部署目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-relay`
- 中转源码：`relay/server.mjs`、`relay/guard.mjs`、`relay/README.md`
