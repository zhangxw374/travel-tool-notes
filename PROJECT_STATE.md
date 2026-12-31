# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：完成 GitHub OAuth 设备码登录和私有 Gist 自动双向同步。
- 当前交付状态：自动双向同步、删除墓碑、冲突合并、地图视图、AI 回复链接化均已上线；GitHub OAuth 登录已接入（公开 Client ID 已配置，中转已部署设备码申请/轮询端点）。真实 GitHub 用户授权由用户回来完成；本机验证只到设备码申请阶段和模拟登录 UI。空白行程提示旁只保留「让 AI 生成路线并求解 / 配置 AI 模型 / 开启 AI 工具」主操作；手动导入仅在侧栏保留给已有数据/备份。
- 验收标准：用户打开同步对话框点击「使用 GitHub 登录」，在 GitHub 输入设备码后页面取得 Gist 权限 Token、显示 GitHub 用户名；之后可使用 Gist 同步并自动双向合并。
- 不在范围：实时票价、余位、自动订票/支付、视频/嵌入等专用 API、Supabase 独立账号、通用街道底图地图、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub OAuth App 只需要公开 Client ID，不需要 Client Secret；GitHub Pages 从 `gh-pages` 根目录发布。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 包含自动同步 `31f35f3`、地图/链接 `a483a2e`、GitHub 登录 `39a8fc4`、空白行程入口 `79fb7fb`、简化空状态 `7fca771` 及其后的交接文档提交；最终提交以 `git log -1` 为准。
- 基准提交 / 当前功能提交：上一阶段 `f74ee55`；GitHub 登录 `39a8fc4`；空白行程入口 `79fb7fb`；简化空状态 `7fca771 De-emphasize routeModel import in empty trip onboarding`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 为确定性求解器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试合并、加密、Gist 客户端。
- 环境前提：GitHub OAuth App 已注册并启用 Device Flow；公开 Client ID 配置在 `index.html` 的 `web-config.githubOAuthClientId`；Railway 中转必须在线；云同步需要访问 `api.github.com`。
- 基线结果：上一阶段已发布自动双向 Gist 同步、地图和链接化；本阶段接入 GitHub OAuth 设备码登录。

## 3. 当前计划与进度

- 方案：OAuth 使用 GitHub Device Flow；浏览器通过现有 Railway 中转申请设备码并轮询令牌；中转返回的 Token 只保存在浏览器，scope 为 `gist`；手动 Token 方式保留为回退。
- 已完成：中转 `/api/github/device/start` 与 `/api/github/device/poll`；页面 GitHub 登录按钮、一次性设备码面板、自动轮询、登录状态/用户名显示、退出登录、Token 自动填入同步表单；同步配置和自动双向同步联动；空白行程的 AI 生成/配置按钮；文档和缓存版本更新。
- 进行中：用户回来点击「使用 GitHub 登录」完成真实授权；尚未用真实 GitHub 用户完成整个 OAuth 流程。
- 下一步（1–3 个具体动作）：用户打开同步对话框登录；验证授权后 Token 可用于查找/创建 Gist；如 OAuth App 需要调整权限或 Device Flow 设置，根据 GitHub 返回修正。

## 4. 改动范围

- 修改文件：`assets/app.js`、`assets/chat.css`、`index.html`、`README.md`、`PROJECT_STATE.md`（本轮空白行程入口）；此前 OAuth 相关文件已提交。
- 新增文件：无。
- 未提交 / 未合并内容：本状态文件将在功能提交后单独提交。
- 其他未完成改动：Railway VM 上的 `/app/server.mjs` 已更新并重启，包含 GitHub 设备码代理；`projects/travel-planner-relay` 已同步源码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/sync.js relay/server.mjs` | 通过 | 全部退出 0 |
| 真实设备码申请 | `curl` 经已部署中转 POST `/api/github/device/start`，使用真实公开 Client ID | 通过 | HTTP 200，返回 `device_code`、`user_code`、`verification_uri`、`expires_in=899`、`interval=5`；未在 GitHub 输入代码或授权 |
| 设备码轮询代理 | `curl` POST `/api/github/device/poll`，使用无效 device code | 通过 | HTTP 200，GitHub 返回 `incorrect_device_code`，确认代理链路可用；未获取任何真实 Token |
| OAuth 登录 UI | Playwright 模拟设备码/轮询与 `/user` | 通过 | 点击登录后显示 `ABCD-1234` 设备码面板；轮询一次取得模拟 Token；页面显示「已登录 GitHub：@test-user」，Token 写入同步配置；退出登录清除 Token，保留口令/Gist 等配置 |
| 真实应用发起登录 | Playwright 在本地页面点击「使用 GitHub 登录」，经线上中转请求真实 Client ID | 通过 | 页面显示真实的 15 分钟设备码面板；随即关闭对话框，未输入设备码、未批准授权、未保存 Token |
| 自动同步与合并 | 之前用模拟 Gist API 的 Playwright/Node 测试 | 通过 | 远端新增/删除、本机新增/删除、墓碑、对话合并和字段较新者优先均已验证 |
| 地图与链接 | 之前 Playwright 地图标签与链接注入测试 | 通过 | 17 个标记、2 条阶段路线、3 段转场、图例；URL 链接化且中文标点不并入链接 |
| 空白行程入口 | Playwright 新建空白行程并切换模型配置 | 通过 | 未配置时只显示「配置 AI 模型」；配置模拟模型并开启工具后显示「让 AI 生成路线并求解」；关闭工具后显示「开启 AI 工具」；侧栏「导入」仍保留 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | 资源版本引用为 `20261231-1415`；功能提交后核对页面状态 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 GitHub 用户在浏览器中输入设备码并批准授权的完整流程；真实 OAuth Token 的 Gist 创建/更新；真实 OAuth Token 的自动双向同步；真实两台设备同时编辑同一 Trip。
- 当前依赖的假设：OAuth App 已启用 Device Flow 且具有 `gist` 权限；Railway 中转在线；GitHub API 保持 CORS 与设备码接口可用。
- 已知问题：退出登录只清除本机 Token，不会撤销 GitHub 上的应用授权；Gist 无事务锁，自动同步的并发写仍可能丢失一次合并结果；没有实现独立的邮箱/密码账号体系。
- 外部阻塞：实时票价/余位/订票支付、视频/嵌入等专用 API 仍未接入。
- 残余风险：OAuth Token 存在浏览器 localStorage（勾选记住时）；自动同步在页面打开、聚焦、可见性变化和约 30 秒轮询时运行；共享电脑需谨慎。

## 7. 关键决策

- 决策：OAuth 采用 GitHub Device Flow，通过现有 Railway 中转代理设备码和令牌轮询。
- 原因：设备码流程不需要 Client Secret，适合静态页面；GitHub 不允许浏览器直接调用设备码端点，所以使用中转；Client ID 是公开信息。
- 决策：保留手动 Token 作为回退，同时提供 GitHub 登录。
- 原因：OAuth App 配置、权限或网络异常时用户仍能使用同步。
- 决策：自动同步采用“较新的 Trip 非聊天字段 + 对话按消息 id 合并 + 墓碑删除”。
- 原因：无后端情况下覆盖个人多设备场景，避免整份覆盖导致聊天丢失。

## 8. 待确认问题

- 用户回来点击「使用 GitHub 登录」并完成 GitHub 设备码授权；如果 GitHub 返回权限或 Device Flow 相关错误，需要根据响应检查 OAuth App 设置。
- 若要做面向陌生用户的独立账号体系（邮箱/密码、Google 登录、实时多人协作），应改用 Supabase 或其他后端。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=8
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- GitHub OAuth App：https://github.com/settings/applications/new
- GitHub OAuth 设备流文档：https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- 中转源码：`relay/server.mjs`、`relay/README.md`
