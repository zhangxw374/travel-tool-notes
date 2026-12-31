# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：按 GitHub OAuth 设备码登录 + 私有 Gist 方案，实现完整账号登录和自动双向同步。
- 当前交付状态：自动双向同步、删除墓碑和冲突合并已实现并发布；另补充了地图视图和 AI 回复链接化。GitHub OAuth 登录尚未接入，等待用户创建 GitHub OAuth App 并提供公开的 Client ID（不需要 Client Secret）。
- 验收标准：自动同步能在远端/本机新增、修改、删除行程时双向合并；删除墓碑生效；对话按消息 id 合并；390/360 px 布局不溢出；OAuth 登录在拿到 Client ID 后另行实现和验证。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、Supabase 独立账号、通用地图可视化、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key 或真实 GitHub Token；GitHub Pages 从 `gh-pages` 根目录发布；页面为无构建步骤的静态 ES Modules。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 包含自动双向同步功能提交 `31f35f3`、地图/链接功能提交 `a483a2e` 及其后的交接文档提交；最终提交以 `git log -1` 为准。
- 基准提交 / 当前功能提交：上一阶段 `f74ee55`；自动同步 `31f35f3`；地图/链接 `a483a2e Add route map view and linkify AI message URLs`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 为确定性求解器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试合并、加密和 Gist 客户端。
- 环境前提：云同步需要访问 `api.github.com`；GitHub Token 需要 Gist 读取/写入权限；MintCN 预设、搜索、天气和路线依赖 Railway 中转。
- 基线结果：上一阶段已发布 AI 工具、流式输出/停止、单步撤销、天气/路线、图片/语音和 Gist 同步；本阶段把 Gist 同步升级为自动双向合并。

## 3. 当前计划与进度

- 方案：使用自动双向合并（本地变更延迟上传；打开页面、聚焦和约每 30 秒拉取合并）和删除墓碑；OAuth 登录计划采用 GitHub Device Flow，浏览器通过现有 Railway 中转申请设备码和轮询令牌，Client ID 公开，不需要 Client Secret。
- 已完成：工作区 schema 扩展 `deletedTrips`；Trip 删除/导入/新建/重命名的时间戳与墓碑维护；`mergeWorkspaces` 合并逻辑；自动同步调度、焦点/可见性/轮询触发器；同步对话框文案；地图标签（SVG 站点路线示意、阶段与转场图例）；AI 链接化；文档更新和缓存版本刷新。
- 进行中：等待用户提供 GitHub OAuth App Client ID，随后接入 OAuth 设备码登录。
- 下一步（1–3 个具体动作）：用户创建 OAuth App 并勾选 Enable Device Flow 后，提供 Client ID；接入中转的 device-code/token 端点和登录/退出 UI；用模拟 GitHub OAuth 响应和真实 Client ID 分别验证。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/sync.js`、`assets/chat.css`、`index.html`、`README.md`、`PROJECT_STATE.md`。
- 新增文件：无。
- 未提交 / 未合并内容：本状态文件将在功能提交后单独提交。
- 其他未完成改动：OAuth 登录代码尚未开始；Railway 中转本次未修改。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/sync.js assets/models.js relay/server.mjs` | 通过 | 全部退出 0 |
| 合并单元测试 | 临时 `/tmp/ttn-merge-test.mjs` | 通过 | 较新字段优先、对话按 id 合并、远端新增 Trip、墓碑删除、较新 Trip 清除旧墓碑、幂等性均通过 |
| 自动同步：远端新增 | Playwright，本地页面 + 模拟 Gist API；在云端写入额外 Trip 后触发 focus | 通过 | 本机新增 `remote-trip`，侧栏出现「远端行程」，模拟 Gist 也包含该 Trip |
| 自动同步：远端删除 | Playwright；在云端写入 `deletedTrips` 并移除 Trip | 通过 | 本机移除 `remote-trip`，两边都保留 `deletedTrips` 墓碑 |
| 自动同步：本机新建/删除 | Playwright；新建「本地自动同步」再删除 | 通过 | 约 5 秒内模拟 Gist 出现并移除 `trip-20270303`，两边墓碑一致 |
| 自动同步：对话合并 | Node 合并单元测试 | 通过 | 本地消息 m1 和云端消息 m2 合并为 m1,m2，按时间排序 |
| 控制台 | Playwright 自动同步测试后检查 | 通过 | 0 个错误/警告 |
| 地图视图 | Playwright 打开澳门示例的地图标签 | 通过 | 17 个标记、2 条阶段线、3 段转场、图例和首选方案说明存在；360 px 下无横向溢出 |
| 链接化 | 向对话注入含 URL 和中英文标点的消息并重载 | 通过 | 仅 http(s) URL 变成新标签页链接，中文标点不并入 URL，无 HTML 注入 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 资源版本引用为 `20261231-1240`；功能提交后核对页面状态 |
| 兼容性 | 上一阶段验证记录 | 通过 | AI 工具、单步撤销、天气/路线、图片、语音入口、模型自检保持可用；本轮仅改同步相关逻辑 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：GitHub OAuth 设备码登录（尚未实现）；真实 GitHub Token 创建和更新 Gist；真实两台设备同时编辑同一 Trip；真实 Gist 并发写竞争；真实 GitHub 账号的细粒度 Token 登录流程。
- 当前依赖的假设：用户会创建 OAuth App 并提供 Client ID；GitHub API 保持 CORS 与 Gist 接口可用；GitHub OAuth 设备码端点继续可用。
- 已知问题：Gist 没有事务锁。自动同步每次先拉取、合并再写入，但两台设备在极短时间内同时写入时仍可能发生一次合并结果丢失；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；本机正在生成 AI 或有草稿输入时会延后应用远端修改。
- 外部阻塞：OAuth App Client ID 尚未提供；实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：自动同步不依赖后端，因此无法提供严格的实时并发控制；删除墓碑会随工作区及 Gist 保留，超过 500 条会裁剪最旧记录；共享浏览器上保存的 Token/口令可能被读取。

## 7. 关键决策

- 决策：OAuth 采用 GitHub Device Flow，通过现有 Railway 中转代理设备码与令牌轮询。
- 原因：设备码流程不需要 Client Secret，适合静态页面；GitHub 不允许浏览器直接调用设备码端点，所以使用中转；页面只需要公开的 Client ID。
- 决策：自动双向同步采用“较新的 Trip 非聊天字段 + 对话消息按 id 合并 + 墓碑删除”。
- 原因：在无服务器的前提下能覆盖多数个人多设备场景，并避免整份 Gist 后写覆盖导致聊天丢失；不实现复杂的逐字段 CRDT 或服务端事务。
- 考虑过但未采用的方案：Supabase 独立账号系统（需要新项目和用户配置）、自建 Railway 数据库（运维/持久化风险）、自动覆盖式拉取（容易丢离线修改）。

## 8. 待确认问题

- 请用户在 GitHub 创建 OAuth App 并勾选 Enable Device Flow，然后提供 Client ID（不要 Client Secret）。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端；当前方案只提供 GitHub 登录和 Gist 存储。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=5
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App 创建：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
- MintCN 文档：https://mint-doc.macaron.xin/zh/model-api/ 、https://mint-doc.macaron.xin/zh/model-api/parameters/
