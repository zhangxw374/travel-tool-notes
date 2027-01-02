# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：处理 2027-01-02 用户追加的遗留项（公网 Railway 中转、低优先修复、真实模型与 Gist 验证），延续此前独立审查修复的交付状态。
- 当前交付状态：
  - 已上线：第一批数据安全修复 `e9f64fd`；第二批求解器/条件核对、模型协议、自动同步和工具上下文 `5cfa9c3`；第三批求解器预算与界面/无障碍 `f780601`；第四批 relay 防护、同步口令和配额提示 `7a905bb`；toast 主题修正 `88ef758`；本轮跟进修复 `0582f11`（资源版本 `20270102-1029`）；状态提交 `48370f3`；部署/文档修正 `ef9151a`。
  - 本轮已完成并通过交付门禁、已上线核对：Gist 列表分页、OAuth Token 中转信任说明（UI/README/relay README）、≤900 px 文本控件 16px、后台 AI 进度行 tripId 守卫、同步对话框并发风险提示、README 实测更新与自动测试 50 项。
  - 本轮真实验证：使用真实 GitHub Token 完成临时私有 Gist 的创建、读取、合并、大文件回读和删除；完成并发/覆盖探测；使用真实 DeepSeek Key 完成连接和流式工具往返。智谱真实调用因账号额度返回 429；Gemini 因当前网络不可达未调用；未用真实 MintCN Key。
  - 公网中转已更新（2027-01-02）：通过原 `ssh railway.new` 免费 VM 入口上传 `server.mjs`（28,151 字节）和 `guard.mjs`（2,291 字节）。公网 `/health` 返回 200 且不再含 `upstream`，天气路由可用，未鉴权模型路由返回本地 401；并从 VM 的另一出口 IP 验证公网 `/health` 可达。
- 验收标准：`listSyncGists` 能跨页取回并按更新时间排序、对条目去重，到短页或重复页停止；同步 UI、README 和 relay README 明示 OAuth 中转经手 Token 的信任边界且能选择手动 Token；≤900 px 的文本类表单控件为 16px、桌面还原、无横向溢出；后台 AI 请求不把进度写进另一行程的当前等待行；并发限制与真实服务结果有证据；`npm test` 50 项与交付门禁可复跑；本轮资源发布后线上哈希、冒烟和 Actions 核对通过。公网 relay 已通过原 SSH VM 入口部署新版，候选端口验证 Host 拒绝、61 次请求中的限流（60×401 + 1×429）、CORS 和 health 不含 upstream，公网 health/天气/模型路由验证通过；该 VM 是当前 Railway 账号项目 `creative-enjoyment` 的 factory VM，不是标准 service。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、独立邮箱/密码账号、通用街道底图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；不从本机读取/打印真实密钥值到日志或文档；GitHub OAuth App 只需要公开 Client ID；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 已包含功能提交 `0582f11`、状态提交 `48370f3` 和部署/文档修正 `ef9151a`；本次门禁记录随后提交。
- 基准提交 / 当前功能提交：基线 `b259d10`；本轮功能提交 `0582f11 Finish Gist pagination and document service trust limits`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器和条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 公网中转托管：`ssh railway.new` 的 Railway free VM `fvm-a04a1083-1d79-40a6-8ce3-2f337a86b3de-1-0`（同一 SSH key 命中同一 VM）；VM 环境 `RAILWAY_PROJECT_ID=9eadb1d4-bd81-45f0-bb46-229dc88d6408`、`RAILWAY_ENVIRONMENT_ID=4ff8e624-0cb8-42f2-819a-f86ac5863bca`，对应当前 Railway 账号下的 `creative-enjoyment` 项目（factory VM，不出现在普通 service 列表）。当前文件 `/app/server.mjs`、`/app/guard.mjs`，旧版备份 `/app/server.mjs.bak-20270102T0257Z`。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 50 项）；`.github/workflows/test.yml` 在 main 推送和拉取请求时运行。交付前运行 `node scripts/check-web-project.mjs` 本地门禁。
- 基线结果：前四批与 toast 修正已上线；本轮保留既有 49 项并新增 1 项 Gist 分页测试，前端资源版本升级到 `20270102-1029`。

## 3. 当前计划与进度

- 已上线历史：前四批已完成数据一致性、自动同步、求解器、模型协议、无障碍和 relay 防护等审查修复。其详细交接证据保留在 Git 历史与前期门禁报告中，本文件聚焦当前状态。
- 本轮已完成并通过交付门禁、已上线核对（功能提交 `0582f11`）：
  - Gist 列表分页：`listSyncGists` 用 `per_page=100&page=N` 翻页，直到页长度小于 100 或整页无新 ID；过滤同步 Gist、按 ID 去重并按 `updated_at` 倒序。新增 Node 测试覆盖“第一页恰好 100 条其他 Gist、第二页同步 Gist、页内重复”。
  - OAuth 信任边界：同步对话框明确说明一键登录时 GitHub Token 会经过中转，中转代码不保存/不记录但托管方可接触；手动 Token 直接发给 GitHub。README 与 `relay/README.md` 同步说明；外部 `projects/travel-planner-relay/README.md` 已同步。
  - 窄屏输入字号：`assets/chat.css` 在 `max-width: 900px` 下把文本输入、文本域和下拉框设为 16px（排除复选框/单选/滑块/文件），避免 iOS Safari 聚焦时自动缩放；桌面仍为 13/14px。`chat.css` 的版本引用也升级。
  - 同步对话框新增“手动上传整份覆盖、自动同步仍有后写覆盖窗口”的可见提示。
  - `updateLiveAiRow` 增加 `entry.tripId === selectedTripId` 守卫，后台 AI 进度不再改写另一个行程的当前等待行；这项为低风险代码审查，无专门浏览器回归。
  - 文档更新：README 记录 Gist 无事务锁、分页/真实 Gist/真实模型证据，并更新测试数量与范围说明。
- 真实验证结果：
  - 临时私有 Gist 全链路成功；1,134,804 字节备份被 GitHub API 标记 `truncated`，`raw_url` 回读并解密成功；所有临时私有 Gist 都在结束时删除（DELETE 204，随后 GET 404）。
  - 后一次基于旧快照的上传会整份覆盖先上传的行程；两个真正同时的 PATCH 中一个成功、另一个 HTTP 409。ETag `If-Match` 条件 PATCH 返回 400，未发现可用的 Gist 乐观锁；并发限制已写入 README 和同步 UI 提示。
  - DeepSeek `deepseek-flash`：真实模型列表、连接测试、流式工具调用、工具结果回传和最终回答全部成功。
- 智谱：模型列表可访问（13 个），真实连接返回 HTTP 429（账号余额/资源包不足）；Gemini：Google API 在当前网络不可达（系统代理关闭、无本地代理）；MintCN：未使用真实 Key。
  - 公网中转部署：先把 `server.mjs` 传到 `/app/server.candidate.mjs`；在 8081 端口验证新 health 无 `upstream`、错误 Host 403、CORS 204、61 次未鉴权聊天请求发出 60×401 + 1×429。随后停止候选、备份旧文件、替换 `/app/server.mjs`、停止旧 PID 37、启动新 PID 292；公网 `/health` 200、`/api/weather` 200、未鉴权 `/v1/models` 本地 401。远端 `server.mjs`/`guard.mjs` 哈希与本机一致。
  - 托管归属核对：VM 环境项目 ID 正是此前被误判为“无关空项目”的 `creative-enjoyment`；项目创建于 `2026-12-31T02:29:56.356Z`、更新于 `02:44:19.019Z`，与最初创建/认领时间吻合。该项目无普通 service 节点，所以 `railway service` 列表为空；此前“服务在另一个 Railway 账号”的结论错误。
- 进行中：无。本轮代码和资源版本 `20270102-1029` 已提交并上线；公网 relay 已通过原 SSH 入口更新并验证。
- 下一步（1–3 个具体动作）：与账号所有者确认该 free VM 的认领/计费/生命周期状态并决定是否迁移到常规 Node 托管；补真实 iPhone 聚焦缩放/软键盘验证；如需要，确认 LICENSE 许可类型并处理剩余低优先加固项。

## 4. 改动范围

- 修改文件（本轮）：`assets/sync.js`、`tests/sync.test.mjs`、`assets/app.js`、`assets/chat.css`、`index.html`、`README.md`、`relay/README.md`、`PROJECT_STATE.md`。
- 本次部署与文档修正：上传 VM `/app/guard.mjs` 和 `/app/server.mjs`（旧版保留备份 `/app/server.mjs.bak-20270102T0257Z`）；修正 `README.md`、`relay/README.md`、`PROJECT_STATE.md` 的部署说明。
- 新增文件：无（只新增 1 项测试）。
- 提交状态：功能代码与资源版本 `20270102-1029` 已在提交 `0582f11` 中上线；relay 部署与文档修正已提交为 `ef9151a`；本次门禁记录随后提交到 `main` 和 `gh-pages`。
- 外部部署目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-relay` 的 `server.mjs`、`guard.mjs`、`README.md` 与仓库内 `relay/` 一致；已实际部署到 VM 的 `/app`。
- 证据附件：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-followup-services.md`（模型/Gist/浏览器实测）；`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`（公网中转创建、归属、部署与外部可达性证据）。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 自动测试 | `npm test` | 通过 | 50 项全通过：语法逐文件、ID、合并/加解密、Gist 回退/大小/分页、13 项 planner 反例、7 项模型协议、6 项搜索预算、3 项 relay 守卫、3 项 relay 集成、澳门样例；约 1.37 秒 |
| 跨天/条件核对/模型协议/搜索预算 | Node 单元与集成测试（沿用前四批） | 通过 | 包含在 50 项：跨天转场、条件核对反例、Anthropic/Gemini 模拟协议、搜索预算和澳门样例通过 |
| 自动同步与同步口令 | Playwright 模拟 Gist + Node | 通过 | 本机空白拉取、删除墓碑、失败退避；查看/切换配置不覆盖已验证口令，换口令上传前确认，配额失败提示；真实 Gist 流程见下行 |
| Relay 防护 | `node --test tests/relay-guard.test.mjs tests/relay.test.mjs`（含在 `npm test`） | 通过 | 错误 Host 403；health 不含 upstream；同 IP 第 3 次返回 429 且 Retry-After；上游响应头延迟 504；guard 窗口/键隔离测试通过 |
| 公网中转候选验证 | `ssh railway.new`；候选 `/app/server.candidate.mjs` 在 8081 端口 | 通过 | 新 `/health` 返回 `{"ok":true,"service":"travel-tool-notes-mintcn-relay"}`；`Host: evil.example` 返回 403；允许来源的 CORS 预检返回 204；61 次未鉴权本地聊天路由请求（测试 XFF）返回 60×401 + 1×429；旧 8080 服务全程未中断 |
| 公网中转正式部署 | 脱离 SSH 会话执行 `/tmp/ttn-deploy-relay.sh`，备份后替换并重启 | 通过 | 备份 `/app/server.mjs.bak-20270102T0257Z`（25,665 字节，旧哈希 `05070e8b…`）；停旧 PID 37、启动新 PID 292，日志 `deploy_ok`；公网 `/health` 200 且无 `upstream`，`/api/weather?location=Macau&days=1` 200，未鉴权 `/v1/models` 返回本地 401；新 `/app/server.mjs`/`guard.mjs` 哈希 `4aa5c68c…`/`e54ae5ce…` 与本机一致 |
| 公网中转归属与外部可达 | VM 环境变量 + Railway CLI 项目查询 + VM 出站访问公网 | 通过 | VM `RAILWAY_PROJECT_ID=9eadb1d4…` 且环境 `4ff8e624…` 对应当前账号的 `creative-enjoyment` 项目（无普通 service 节点）；project createdAt `2026-12-31T02:29:56Z`、updatedAt `02:44:19Z`；从 VM 出口 IP `152.55.188.99`（非本机）访问公网 `/health` 返回 200 和新 JSON；远端进程 PID 292 对应文件哈希一致 |
| Gist 分页 | `node --test tests/sync.test.mjs` | 通过 | 第一页 100 条其他 Gist，第二页 3 条同步 Gist（其中 1 条重复）；结果 2 条且按 updated_at 倒序，请求包含 per_page=100&page=1/2 |
| 真实 Gist | `gh auth token` 注入临时 Node 进程（Token、口令、密文均未落盘/打印） | 通过 | 私有创建、GET/解密、查找、设备 A/B 顺序合并（trips=trip-a,trip-b,trip-base；chat=m0,mA,mB）、并发探测、大文件 raw_url、删除均成功；所有临时私有 Gist 都在 `finally` 中删除（204，随后 GET 404） |
| Gist 并发探测 | 临时私有 Gist，旧快照顺序写 + 同时 PATCH + If-Match | 通过 | 顺序旧快照：最终只有 `trip-base,trip-from-b`，`stale_write_lost_update true`；同时 PATCH：`fulfilled` 与 409 `Gist cannot be updated.`；ETag If-Match：错误/当前均 400 且内容未变。探测完成，但说明 Gist 无事务锁，不宣称并发合并绝对安全 |
| 真实模型 API（DeepSeek） | Node 调用真实 `assets/models.js` 的 `listModels`、`testModelConnection`、`chatTurn` | 通过 | 2 个模型、`deepseek-flash` 可用、连接成功、流式工具调用 `args_ok true`、工具结果回传后最终回答命中标记 |
| 其他真实模型服务商 | Node 调用真实 `listModels`/`testModelConnection` | 阻塞 | 智谱：13 个模型但连接 429（余额/资源包不足）；Gemini：当前网络 fetch failed（无系统/本地代理）；Anthropic/MintCN 无真实成功调用 |
| 信任说明/窄屏输入 | Playwright WebKit+Chromium × 390×844/1440×900，本地与线上 | 通过 | 本地与线上四组信任说明均可见、无 console/page error、文档/对话框/内层 overflow 均相等、同步对话框 axe serious/critical=0；390 宽 token/passphrase/select/composer 计算字号均 16px，1440 宽分别 13/13/13/14px；线上 index 含信任说明与并发提示标记 |
| 多标签/断点/界面无障碍 | 前四批独立浏览器复测 | 通过 | 标签保存合并、跨 900px 重渲染、表单错误焦点、弹窗拖选、删除默认聚焦取消、朗读状态、长文本、对比度；详见 Git 历史与前期门禁报告 |
| 交付门禁 | `node scripts/check-web-project.mjs /private/tmp/ttn-gate-0582f11 --url http://127.0.0.1:8899/ --out /Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-103153-followup --audit --json` | 通过 | 2027-01-02 10:31（Asia/Shanghai），退出码 0；在提交 `0582f11` 的干净 worktree（临时本地服务端口 8899）运行；`scripts` 50/50 通过；web-smoke Chrome/WebKit×桌面/手机四组均 200 且 0 console/page/请求/HTTP/axe 严重或关键问题；Lighthouse performance=0.86、accessibility=1、best-practices=1、seo=1；报告 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-103153-followup/web-gate.json` |
| 部署/文档门禁 | `node scripts/check-web-project.mjs /Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web --url http://127.0.0.1:8899/ --out /Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-110634-relaydocs --audit --json` | 通过 | 2027-01-02 11:06（Asia/Shanghai），退出码 0；在干净提交 `ef9151a` 的工作区（本地服务端口 8899）运行；`scripts` 50/50 通过；web-smoke Chrome/WebKit×桌面/手机四组均 200 且 0 console/page/请求/HTTP/axe 严重或关键问题；Lighthouse performance=0.84、accessibility=1、best-practices=1、seo=1；报告 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-110634-relaydocs/web-gate.json` |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 索引含 5 处 `v=20270102-1029`（app/chat/icon/base/site）；提交 `0582f11` 的索引与线上索引哈希均为 `3e0633973ca8dedcd78e4c3c21b7173fef6ec02edefac67cdca8df49663409ce`；`app.js`、`sync.js`、`chat.css` 线上 SHA-256 与本地一致；线上 `index.html` 含信任说明与并发警告，`chat.css` 含 16px 规则 |
| GitHub Actions | `gh run list --commit 0582f11 --workflow=test.yml` | 通过 | 两次 `push` 工作流均 `completed/success`（53236342895、53236336278）；已含 50 项测试 |
| 线上冒烟 | `web-smoke 'https://zhangxw374.github.io/travel-tool-notes/?v=followup-live-1029' --browsers=chrome,webkit --views=desktop,mobile --out=/tmp/ttn-followup-live-smoke` | 通过 | 四个组合均 HTTP 200，0 控制台错误、0 页面异常、0 失败请求、0 HTTP 错误、0 axe serious/critical |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- **公网中转托管方式与认领状态**：已通过原始 `ssh railway.new` 入口更新并对外验证，但它是 Railway 免费 **factory VM**，不是标准 Railway service。VM 环境项目 ID 与当前 Railway 账号的 `creative-enjoyment` 项目一致，项目的创建/更新时间也与最初创建/认领吻合；该账号的 `railway service` 列表为空，普通 CLI 服务部署不适用于它。VM 已存活超过免费文档写的 24h 认领窗口，之前的会话也显示 10:41 给出认领链接、用户 10:46 回复已配置，强烈表明已认领；但认领/计费/长期保留状态仍应由账号所有者确认。如未认领或被回收，预览 URL 的可访问范围和文件持久性没有保证，应迁到常规 Node 主机或受管理的 Railway service。
- **公网可达性的独立验证范围**：从 VM 自身出口 IP `152.55.188.99`（非本机）访问公网 health 成功，说明该 URL 至少能从 Railway 网络访问；本机用三个第三方代理探测均失败或超时，不能作为反证，也没有完成任意第三方网络的独立访问测试。
- **Gist 无事务锁**：已实测旧快照顺序写入会整份覆盖，真正同时的 PATCH 会被 GitHub 409 拒绝，`If-Match` 条件写入返回 400。自动同步会先拉取合并，但两设备都基于旧快照的竞态无法由客户端完全消除；手动上传是整份覆盖。README 和同步对话框已增加可见警告，但这不是并发安全保证。
- **窄屏输入**：已在 WebKit/Chromium 390 px 下验证计算字号为 16 px、无横向溢出；没有在真实 iPhone Safari 上验证聚焦放大、键盘行为和视觉手感。规则覆盖所有 ≤900 px，而不是仅 iOS。
- **真实模型范围**：DeepSeek 只做了最小连接和 `travel_planner_probe` 工具往返，没有用真实模型跑完整旅行工具/路线生成；智谱因账号 429 未验证工具；Gemini 因当前网络不可达未调用；Anthropic 无真实 Key；未使用真实 MintCN Key。Claude 实际 tokenizer 与 8192 上限、Gemini 文本/thinking 签名保全仍未验证。
- **真实 GitHub 授权范围**：Gist 实测使用 `gh` 登录 Token 在 Node 中调用产品同步函数，并非在浏览器里完成 GitHub OAuth 设备码授权；设备码 UI 仍用模拟响应验证。真实多设备并发只做了单机双客户端探测，不是多台实体设备/网络测试。
- 低优先剩余：仓库 LICENSE 未添加（需用户选择许可）；朗读文本/思维签名保全等未处理；`updateLiveAiRow` tripId 守卫没有专门浏览器回归；P2-4 人工确认清除仍只有此前代码修改与测试，没有独立浏览器回归。
- 求解器：没有 Worker/取消能力，搜索预算只用 DFS 枚举的全局工作量收敛；后续报告生成仍同步。
- 本地新增 16px 规则使某些窄屏表单控件比旧版更大，可能出现更高表单/更多滚动；四组当前页面与同步对话框实测无横向溢出。

## 7. 关键决策

- 决策：Gist 列表用 `per_page=100&page=N` 翻页，直到短页或整页无新 ID；过滤、去重后按 `updated_at` 倒序。
- 原因：原实现只读第 1 页 100 条，超过 100 个 Gist 的账号可能找不到同步备份；短页/重复页停止避免无意义的持续请求。
- 决策：OAuth 设备码登录经中转的信任边界在同步 UI、README、relay README 明示；手动填写 Token 不经过登录中转。
- 原因：运行中转的托管方可以接触返回 Token，代码不记录不等于传输中不可见；用户需要能选择避开该边界。
- 决策：窄屏 16px 规则覆盖所有 ≤900 px 浏览器，而不是用 `-webkit-touch-callout` 只针对 iOS。
- 原因：Playwright 桌面 WebKit 不启用该查询，无法在本地验证；统一窄屏规则可跨引擎验证，也避免 iOS Safari 聚焦缩放。桌面字号保持不变。
- 决策：Gist 并发只做真实探测并明确写出限制，不宣称客户端锁/乐观锁成功。
- 原因：Gist API 对 `If-Match` 返回 400，两个 PATCH 可 409；没有可验证的事务机制，误称并发安全会误导多设备用户。通过先合并再上传和可见警告降低风险。
- 决策：真实服务测试只在用户明确要求下使用现有本机凭据做少量调用；Token/Key 只走子进程环境变量，不写日志或仓库；临时 Gist 全部删除。
- 原因：避免费用、数据泄漏和遗留外部数据；同时用真实接口验证而非继续用模拟结果。
- 决策：公网 relay 通过原始的 `ssh railway.new` 免费 VM 路径更新，先上传 `server.mjs`+`guard.mjs` 到候选文件并在 8081 端口验证，再备份、替换、重启 8080；不通过 Railway 普通 service 部署。
- 原因：该 VM 是 factory VM，项目 `creative-enjoyment` 的普通 service 列表为空；此前把该项目误判为“无关空项目”，错误地要求用户登录另一个账号。环境项目 ID 已与此账号项目匹配，SSH 是原始且可用的维护入口。
- 决策：文档明确写出当前公网预览依赖 Railway 免费 SSH VM（非标准 managed service），并记录免费 VM 的认领/IP 限制；长期托管需要迁移，不在 README 中把它描述成永久可用的 Railway 服务。
- 原因：避免后续维护者再次依赖“登录 Railway 账号就能部署”的错误前提；同时如实说明免费预览的生命周期和可达性边界。
- 之前决策保留：Trip 级 AI 撤销、随机 ID 和占位转正换号、原子 `update_trip`、加载 salvage 与原始备份、标签页保存前合并、relay Host/限流/超时、同步口令验证、本机配额提示、跨天求解与预算、Anthropic 8192 预算及 Gemini thoughtSignature 回传等。

## 8. 待确认问题

- 请账号所有者确认 `creative-enjoyment` 项目的认领、计费和长期保留状态（当前 VM 是免费 factory VM，不是普通 service）；如果未认领或希望更稳定，安排迁移到常规 Node/Railway 服务。不要在同一聊天里发送任何 Token。
- 是否需要真实 iPhone 上再验证输入缩放；如要添加 LICENSE，需要用户选择许可类型。
- 如需完整验证真实模型/账号问题：智谱需充值或可用资源包；Gemini 需可访问 Google 的网络；并可在有真实 MintCN Key 且用户同意费用时测试工具/图片。
- 真实 GitHub 设备码授权仍需用户在浏览器完成；本轮使用的是现有 `gh` Token。

## 9. 相关文档与链接

- 当前线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=21
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 公网中转健康检查：https://preview-1723e70eb5eef967.up.railway.app/health
- 外部部署目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-relay`
- 真实服务/浏览器证据汇总：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-followup-services.md`
- 公网 relay 部署/归属/可达性证据：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`
- 本轮交付门禁报告：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-103153-followup/web-gate.json`
- 部署/文档门禁报告：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-110634-relaydocs/web-gate.json`
- Railway 免费 VM 文档：https://railway.com/free-vm
- 审查报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-review-2026-12-31.md`
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/guard.mjs`、`relay/README.md`
