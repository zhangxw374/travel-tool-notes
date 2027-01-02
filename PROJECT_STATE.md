# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：核对并处理 2027-01-02 复审报告 `/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md` 中已确认的缺陷。优先 P1（旧 ID 迁移、自动同步跨标签页覆盖、外币缺汇率），随后处理可复现的 P2/P3 正确性回归，并完成门禁与发布验证。
- 当前交付状态：复审第一批已上线（功能提交 `821bcaf`，状态提交 `d88dc6f`，资源版本 `20270102-1214`）。复审第二批代码、测试和文档已在工作区完成：Node 69/69、独立 Chromium P3 回归 47 PASS、模型/页面回归 18 PASS；待提交、交付门禁、线上发布和公网 relay 更新。UX 专查属于单独的产品级范围。
- 本轮已修复：
  - P2-12：Anthropic 可选 `maxTokens` 设置；模型设置只在 Anthropic 协议显示「最大输出 tokens」，留空默认 8192，显式连接/工具测试预算优先。
  - P2-13：Gemini 响应中的 text/thought/functionCall part 及 `thoughtSignature` 按顺序保存在 `geminiParts`，流式增量合并到对应 part，下一轮仅向 Gemini 原样回传；OpenAI/Anthropic/Azure 不携带。
  - P2-14：relay 支持 `RELAY_ALLOWED_ORIGINS` 覆盖生产允许来源，保留回环开发来源，非法项与通配符忽略。
  - P2-15：relay 默认不信任 `X-Forwarded-For`；`RELAY_TRUST_PROXY` 显式开启，按受信跳数从右向左取代理追加的客户端地址，非法值回退到 socket 地址。
  - P3-2：chunked 超限不再 `req.destroy()` 让客户端看到重置，而是返回 HTTP 413 并关闭连接；`RELAY_MAX_BODY_BYTES` 可配置上限。
  - P3-4/P3-5/P3-9：长证据 URL、长对话框标题/说明、长 toast、45 字符 badge 在 360px 下换行且不溢出。
  - P3-6/P3-7/P3-8：新建、重命名、导入表单的错误关联与焦点/ARIA 状态；移动端错误文字移到字段附近；断点切换恢复可见控件焦点；窄屏对话框 Escape 后不再落到 BODY。
  - 补充回归：P2-7 AI pending 禁止重命名、P2-11 `update_trip` 写盘失败回滚均有独立浏览器断言。
- 验收标准：69 项 Node 测试通过；三个独立页面回归套件（本批复审 P3 47 项、模型 18 项，以及上一批 40 项）无失败；P3 长文本/ARIA/焦点退化、Gemini 签名跨轮回传、P2-7/P2-11 边界、relay Origin/XFF/413 均可复现；功能提交通过 `check-web-project`；线上资源版本、哈希、四组冒烟、Actions 和公网 relay 可复核。
- 不在范围：P3-3 的流式响应当前作为已披露的设计边界保留（响应头后无总生成时限）；UX-1～UX-11 的产品级改造需要单独范围和优先级；真实付费模型/Key、真实 iPhone/VoiceOver/Firefox 不在本轮验证范围。
- 约束条件：不使用真实 MintCN/模型 API Key；不在仓库、日志或文档写入真实 Token/Key；临时测试和部署脚本结束后清理。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 版本控制 / 分支：工作区 `main`、`gh-pages`、`origin` 的上一功能基线为 `d88dc6f Record rereview batch 1 gate and online verification`；本批改动尚未提交。
- 基准提交 / 当前功能提交：基线 `d88dc6f`；本批复审第二批待门禁后提交。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 确定性求解器/条件核对器；`assets/sync.js` Web Crypto + GitHub Gist；`relay/server.mjs` Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8899 --bind 127.0.0.1`，打开 `http://127.0.0.1:8899/`；中转 `PORT=8080 node relay/server.mjs`。
- 测试命令：`npm test`（Node 22，无第三方依赖，当前 69 项，10 个测试文件）；`.github/workflows/test.yml` 在 main 推送和拉取请求时运行。交付前运行 `node scripts/check-web-project.mjs` 本地门禁。
- 当前资源版本：`20270102-1247`（app/base/site/chat/icon 引用及 `sync.js` 内部 `ids.js` 导入均已同步），尚未上线；线上仍是 `20270102-1214`。
- 当前公网 relay：上一批文件仍运行在 Railway free VM（`ssh railway.new`，`/app/server.mjs` + `/app/guard.mjs`，端口 8080）；本批 relay 代码待部署，需以 `RELAY_TRUST_PROXY=1` 启动。部署历史与证据见 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`。

## 3. 当前计划与进度

- 本批已完成、待提交和门禁：
  - `assets/models.js`：`normalizeAiConfig` 保存正整数 `maxTokens`；Anthropic 请求显式 `maxTokens` > 配置上限 > 默认 8192。新增 `sanitizeGeminiParts`、`geminiParts` 跟踪（流式/非流式 text、thought、functionCall 及签名），聊天结果返回 `geminiParts`，归一化和 `toGeminiContents` 只在 Gemini 请求回放。
  - `assets/app.js`：模型表单字段读取/校验/启用/禁用；AI 流式轮次把 `geminiParts` 随 assistant tool-loop 消息传入并把最终结果写入 `meta.geminiParts`（仅 `status=ok`），`buildAiHistory` 在下一轮带上；新建/重命名/导入表单错误动态关联并清错；断点切换捕获和恢复焦点；对话框关闭兜底焦点；新建表单启用 `novalidate` 自定义校验。
  - `index.html`：新增 `#model-max-tokens-field` / `#model-max-tokens`；新建错误移到字段附近并移除固定共享 `aria-describedby`；新建、重命名表单 `novalidate`。
  - `assets/base.css`、`assets/site.css`、`assets/chat.css`：`.tp-chip`、`.tp-badges`、`.tp-evidence-source`、`.sheet-inner/.sheet-head/.sheet-title/.sheet-intro`、`.web-form-error`、`#toast-root` 的换行、最小宽度、box-sizing。
  - `relay/guard.mjs`：`parseOriginAllowlist`、`parseTrustProxyHops`、按受信跳数从右向左取 XFF（默认关闭，使用 socket 地址）。
  - `relay/server.mjs`：Origin/受信代理/请求体上限环境配置；chunked 和声明过长都返回 413 并 `Connection: close`；请求体读取器处理错误和 aborted。
  - `tests/models.test.mjs`：新增 Anthropic 可配置预算、Gemini 非流式签名回放、Gemini 流式签名累加回放三项测试。
  - `tests/relay-guard.test.mjs`、`tests/relay.test.mjs`：覆盖 Origin allowlist、受信跳数、XFF 默认忽略/按右端选择、配置 Origin 集成、chunked 413、轮换 XFF 不能绕过默认限流。
  - `relay/README.md`、`README.md`、`assets/models.js` 注释：记录新配置和行为。
- 独立 Chromium 回归（本地 8899，资源版本 1247 上重跑）：
  - P3 套件 47 PASS：360px 长 URL/长标题/长 toast/badge 不溢出；新建/重命名/导入错误的焦点、`aria-invalid`、动态 `aria-describedby`、清错和移动端可见性；窄屏重命名/删除/导入 Escape 焦点；900px 断点下 tab、侧栏搜索与可见 toggle 的焦点恢复。
  - 模型套件 18 PASS：Anthropic 字段只在 Anthropic 显示、值加载/保存/重开；Gemini 第一轮 thought/text 签名写入 `meta.geminiParts`，第二轮请求原样回放；AI pending 时重命名被拒且不打开对话框；模拟 `localStorage.setItem` 失败时 `update_trip` 内存/存储保持原标题且工具结果返回失败。
- 上一批保留证据：`npm test` 61 项、浏览器主套件 29 PASS、P1-2 自动同步竞态 11 PASS，功能提交 `821bcaf`、状态提交 `d88dc6f`，证据 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch1.md`。
- 进行中：提交本批、运行交付门禁、同步 `main`/`gh-pages`、部署公网 relay、线上核对。
- 后续未做：P3-1 的退避计时专门回归仍缺（当前只有第一轮代码修复和代码审查）；P3-3 流式总时限作为已披露设计边界保留；UX-1～UX-11 需要产品层单独排期。

## 4. 改动范围

- 修改文件（本批）：`assets/models.js`、`assets/app.js`、`assets/sync.js`（仅资源版本导入）、`assets/base.css`、`assets/site.css`、`assets/chat.css`、`index.html`、`relay/guard.mjs`、`relay/server.mjs`、`tests/models.test.mjs`、`tests/relay-guard.test.mjs`、`tests/relay.test.mjs`、`README.md`、`relay/README.md`、`PROJECT_STATE.md`。
- 新增证据附件（本批）：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2.md`、`travel-tool-notes-20270102-rereview-batch2-p3-browser.mjs`、`travel-tool-notes-20270102-rereview-batch2-model-browser.mjs` 及对应运行日志。
- 未提交 / 未合并内容：本批全部功能、测试、文档和资源版本 `20270102-1247`；功能提交待门禁后写入本文件。
- 外部部署目录：`projects/travel-planner-relay` 尚未同步本批 relay 代码；公网 VM 仍运行上一版，待部署。
- 本轮未改动：`assets/planner.js`、`assets/ids.js` 逻辑、真实模型/Gist 测试脚本、上一批证据与 reviewer 临时产物。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 自动测试 | `npm test` | 通过 | 69/69，10 个测试文件；最终版本 `20270102-1247` 上重跑通过；含 Anthropic 可配置预算、Gemini 非流式/流式签名回放、relay Origin/trust proxy/413 回归 |
| 模型协议单测 | `node --test tests/models.test.mjs`（由 `npm test` 执行） | 通过 | 新增 `normalizeAiConfig` 上限、Gemini thought/text/functionCall 签名在非流式/流式下的保存与回放，且签名不进入 OpenAI/Anthropic 请求 |
| relay 单元/子进程测试 | `node --test tests/relay-guard.test.mjs tests/relay.test.mjs`（由 `npm test` 执行） | 通过 | Origin 配置与本地开发来源、默认忽略 XFF、受信 1/2 跳取右端、非法值回退、配置 Origin 预检、chunked 413 且上游未收到、默认轮换 XFF 仍限流 |
| P3 页面回归 | 独立 Chromium 脚本 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2-p3-browser.mjs` | 通过 | 47 PASS / 0 FAIL；360px/390px/断点场景，全部 0 页面/控制台错误 |
| 模型页面回归 | 独立 Chromium 脚本 `/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2-model-browser.mjs` | 通过 | 18 PASS / 0 FAIL；Anthropic 设置、Gemini 跨轮签名回放、pending 重命名拒绝、`update_trip` 失败回滚 |
| 上一批回归 | 已存档脚本与证据 | 通过（历史） | 功能提交 `821bcaf` 上 61 项 Node、29 PASS 主套件、11 PASS 自动同步套件通过；本批未重复运行真实 Gist/长延迟同步 |
| 交付门禁 | 待本批提交后运行 `node scripts/check-web-project.mjs <项目> --url http://127.0.0.1:8899/ --out <新目录> --audit --json` | 未运行 | 待提交后填入报告路径与结果 |
| 线上资源 / Actions / 冒烟 | 待同步 `main`/`gh-pages` 后检查 | 未验证 | 预计资源版本 `20270102-1247`；待核对 GitHub Pages 哈希、四组冒烟、Actions |
| 公网 relay 本批部署 | 待 `ssh railway.new` 更新并验证 | 未验证 | 当前仍是上一版；待部署后填入 8080 进程、`RELAY_TRUST_PROXY=1`、公网 401/429 与候选环境验证 |

## 6. 未验证项、假设与残余风险

- P3-3：流式响应在响应头之后没有总生成时限，README 已披露；本轮保持设计边界，不宣称已解决。
- P3-1：第一轮修复了 focus/visibility 缩短退避的问题，但没有专门的定时自动同步回归；仍需在真实同步失败与定时器路径下验证。
- 模型协议测试全部是本地模拟响应和假 Key；未用真实 Anthropic 旧模型验证 4096 上限，也未用真实 Gemini thinking 文本签名响应验证 4xx/质量变化。页面回归证明请求体和存储链路，不等同于真实 API 兼容性。
- relay 的自建部署仅覆盖配置解析、默认不信任 XFF 和受信代理右端取值；真实公网 Railway 边缘行为需部署后再测，真实自建多跳代理未验证。`RELAY_TRUST_PROXY` 的错误配置可能导致限流过粗，不会在默认关闭时打开 XFF 绕过。
- P3 页面回归只在 Chromium 360/390px 和桌面断点运行；真实 iPhone Safari、VoiceOver/NVDA、Firefox 未验证。主站门禁的 Chrome/WebKit 冒烟覆盖桌面和移动端，但不覆盖每个 ARIA/焦点细节。
- UX-1～UX-11 未实施：无 Key 入门闭环、方案选择、结果页编辑、可信度标签、表单负担、术语、人工确认备注/撤销、移动端方案顺序与导出/打印能力属于产品级改造，需要单独范围。
- 上一批保留风险：旧墓碑 ID 不映射迁移后的 Trip、浏览器 storage 无原子 CAS、恢复配额模拟、真实 iPhone、free VM 认领/计费状态确认；`app.js` 没有可导入的仓库内 DOM 单测，页面回归依赖存档脚本而非 CI。
- 本批未重新用真实付费 Gist/模型 Key，也未验证真实 MintCN Key；所有新页面和 relay 测试使用本地 mock/假凭据。

## 7. 关键决策

- 决策：Anthropic 输出预算在配置里使用可选正整数 `maxTokens`；请求优先级为显式参数 > 配置 > 8192，连接与工具探针继续使用小预算。
- 原因：旧 Claude/兼容模型 4096 上限会拒绝固定 8192，但探针需要保持极小成本；让用户可配同时避免回归。
- 决策：Gemini 采用有序 `geminiParts` 而非只依赖 functionCall 上的签名，按响应顺序记录 text/thought/functionCall，流式文本合并，重放时只对 Gemini 发出。
- 原因：thinking 上下文签名不能丢、不能重排、不能泄漏到其他协议；签名只应跟随产生它的 part。
- 决策：relay 默认把 socket 地址作为限流键并完全忽略 XFF；受信代理由 `RELAY_TRUST_PROXY` 跳数显式配置，从右向左取，值必须为合法 IP。生产 Railway 以 1 跳启动。
- 原因：默认安全地覆盖直接暴露的自建部署；代理追加在左侧的客户端伪值不可信，受信跳数右端才是最近可信代理看到的地址。
- 决策：超限请求读取阶段就发送 413 和 `Connection: close`，响应结束后再释放请求，不再直接 destroy 连接；请求体上限可用 `RELAY_MAX_BODY_BYTES` 覆盖但默认保持 8 MB。
- 原因：客户端应看到可处理的 413 而不是连接重置，同时不再读取/转发超限数据。
- 决策：界面错误状态动态绑定字段；新建表单移动错误到首个字段附近并使用自定义校验，重命名/导入空提交聚焦字段、置 `aria-invalid` 与 `aria-describedby`，输入即清理。断点切换捕获原地焦点并恢复到可见等价控件；对话框关闭后仅在焦点离开应用时兜底到侧栏 toggle。
- 原因：避免一个字段的错误污染另一个字段、移动端错误离屏，以及重组 DOM 后焦点落到 BODY。
- 延续决定：不将 P3-3、UX 改造或真实付费凭据验证伪装成本轮已完成；P3-3 与 UX 明确留作设计和产品范围。

## 8. 待确认问题

- UX-1～UX-11 是否进入下一产品迭代及优先级（无 Key 入门、示例入口、方案切换/采用、证据/缺口编辑、信任标签、表单缩短、导出/打印等）。
- 是否要为 P3-3 增加可选总生成时限及默认值（会截断长思考/长工具回复，需要运营策略）。
- 是否继续补 P3-1 的定时自动同步回归，或为 `app.js` 建立可导入的测试结构；目前页面回归脚本已存档但不在 CI。
- 自建 relay 是否支持多跳受信代理、额外 Origin 列表和请求体上限的生产默认策略；当前通过环境变量处理。
- 上一批残留：人工确认清除的独立回归、真实 iPhone 输入缩放、free VM 认领/计费状态确认。

## 9. 相关文档与链接

- 复审报告：`/Users/apple/Documents/deepseek-harness/default-workspace/research/travel-tool-notes-rereview-2027-01-02.md`
- 当前线上预览（上一批，待本批发布）：https://zhangxw374.github.io/travel-tool-notes/?refresh=22
- 本批验证汇总：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2.md`
- 本批浏览器脚本：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2-p3-browser.mjs`、`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch2-model-browser.mjs`
- 上一批验证汇总：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-rereview-batch1.md`
- 上一批交付门禁：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-121804-rereview/web-gate.json`
- 上一批 relay 部署证据：`/Users/apple/.local/share/ai-tools/web-qa/travel-tool-notes-20270102-relay-deployment.md`
- 公网中转健康检查：https://preview-1723e70eb5eef967.up.railway.app/health
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 外部部署目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-relay`
- 中转源码与配置说明：`relay/server.mjs`、`relay/guard.mjs`、`relay/README.md`
