# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：在静态旅行工作台里补上 AI 直接操作行程、流式输出与停止、对话重命名/删除，以及可用的联网搜索入口。
- 交付物：已发布到 GitHub Pages 的页面、Railway 中转更新、源码与 README、本状态文件。
- 验收标准：本地浏览器用模拟模型跑通新建行程 → 读取路线模型规范 → 导入并求解 → 更新日期/重算 → 记录/解决缺口；流式显示与停止后保留部分回复；重命名/删除可操作且持久化；关闭工具后模型不修改行程；中转支持流式转发和搜索降级；线上静态资源版本一致。
- 不在范围：实时票价/余位/天气、地图路线、订票/支付、云端账号与跨设备自动同步、图像/语音/视频/嵌入等专用 API、对所有模型/服务商的字面兼容。
- 约束条件：不使用真实 MintCN API Key；GitHub Pages 从 `gh-pages` 分支根目录发布；页面是静态 ES Modules；Macaron 预设与联网搜索依赖 Railway 中转。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 当前指向 `3057ed7`（功能提交）。
- 基准提交 / 当前提交：基准 `10c9da5`；功能提交 `3057ed7 Add AI trip tools, streaming, search, and conversation management`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 为确定性求解器；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/models.js relay/server.mjs`；浏览器测试使用 Playwright MCP 和本地模拟模型；适配器测试为临时 Node 脚本。
- 环境前提：浏览器能访问模型服务；MintCN 预设需要 Railway 中转；联网搜索需要能访问中转和 DuckDuckGo/Wikipedia。
- 基线结果：修改前页面可加载，已有澳门示例、多行程、求解、导入导出、模型设置和内置 MintCN 中转；旧版 AI 只能文本回答，不能操作行程。

## 3. 当前计划与进度

- 方案：使用接口原生工具调用；所有文本协议支持流式 SSE；工具循环最多 6 轮，失败可降级为无工具最终回复；联网搜索走中转，DuckDuckGo Lite 失败时降级 Wikipedia。
- 已完成：AI 工具循环与行程操作、流式输出与停止、对话重命名/删除、联网搜索工具与中转接口、协议适配测试、中转部署、GitHub Pages 发布。
- 进行中：补写发布后的项目状态并做最终清理。
- 下一步（1–3 个具体动作）：提交本状态文件；关闭测试浏览器和本地服务；按用户选择再决定是否接云端同步、多模态或地图路线。

## 4. 改动范围

- 修改文件：`index.html`、`assets/app.js`、`assets/models.js`、`assets/chat.css`、`relay/server.mjs`、`relay/README.md`、`README.md`。
- 新增文件：`PROJECT_STATE.md`。
- 未提交 / 未合并内容：本状态文件在功能提交后单独提交。
- 其他未完成改动：`projects/travel-planner-relay` 已同步中转源码与 README；无其他未合并代码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js`、`node --check assets/models.js`、`node --check relay/server.mjs` | 通过 | 三条命令均退出 0 |
| 浏览器工具循环 | Playwright MCP，本地页面 + 模拟模型 `http://127.0.0.1:8799` | 通过 | 新建「成都周末」并切换；`plans=1`、`routeModel=true`、`solver=solved`；动作记录「新建旅行、导入路线模型」；随后日期改为 2027-01-17 并重算；缺口记录并解决 |
| 流式与停止 | Playwright MCP 慢速模拟流 | 通过 | 生成时 `#ai-live-row`、`stop` 按钮存在，输入框禁用；停止后状态为 `stopped`，保留部分文本，停止按钮消失 |
| 对话管理 | Playwright MCP | 通过 | 重命名标题更新到侧栏和页头；删除确认后删除行程并选中剩余对话；最后一趟有保护 |
| 工具开关与本地指令 | Playwright MCP | 通过 | 取消工具后模型返回未启用提示且行程数不变；发送「重新求解」不产生模拟模型请求，仍由本地求解器回复 |
| 协议适配 | 临时 `/tmp/ttn-adapter-test.mjs` | 通过 | OpenAI 请求体/非流式、Anthropic SSE 工具调用、Gemini SSE 工具调用均通过；Gemini 流式路径为 `:streamGenerateContent?alt=sse` |
| 中转流式 | 临时 `/tmp/ttn-relay-test.mjs`，本地流式上游 | 通过 | 三块到达时间约 25/723/1426 ms；CORS 预检 204 |
| 线上中转 | `curl` 健康、搜索、预检 | 通过 | health 200；`/api/search?q=Macau+ferry+timetable` 200，来源 `Wikipedia (en)`，返回 5 条；预检 204；无效 Key 经中转返回 MintCN 401 |
| 线上页面 | Playwright MCP 打开 `https://zhangxw374.github.io/travel-tool-notes/?v=20261231-1125` | 通过 | 资源版本 1125；对话操作按钮存在；Macaron 预设与「允许 AI 使用工具」复选框存在；无效 Key 测试显示 401；除该预期 401 外控制台无错误 |
| 响应式 | Playwright MCP，390×844 | 通过 | 无横向溢出；抽屉打开后侧栏宽约 304 px，操作按钮可见 |
| 线上资源哈希 | `shasum -a 256` 对比线上与本地 `index.html`、`app.js`、`models.js`、`chat.css` | 通过 | 四组哈希一致 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 MintCN Key 的工具调用与流式成功响应；真实计费服务商的工具调用；长时间/大上下文工具循环；多个浏览器标签同时编辑；跨设备同步。
- 当前依赖的假设：MintCN 托管模型支持 OpenAI 兼容工具调用；Railway 中转持续可用；DuckDuckGo/Wikipedia 可达。MintCN 文档确认支持工具调用，但未用真实 Key 验证。
- 已知问题：DuckDuckGo Lite 会返回 202 挑战页，搜索通常降级到 Wikipedia，不能提供实时票价/余位；工具修改没有自动回滚；对话和行程数据仍在浏览器本地。
- 外部阻塞：实时订票/支付、可靠实时票价、地图路线和云端账号需要额外第三方服务/账号/后端。
- 残余风险：AI 生成的坐标、开放时间和交通时间可能不准确；自动工具调用会修改本机数据，用户应先导出备份或关闭工具；中转环境由 Railway 承载，需保持可用。

## 7. 关键决策

- 决策：使用模型原生工具调用，而不是解析模型回复里的 JSON 文本。
- 原因：MintCN/OpenAI 兼容、Anthropic、Gemini 都支持原生工具调用；能区分工具结果与普通文本，失败可由模型修正。
- 考虑过但未采用的方案：自定义标签解析（对模型依从性要求高、流式处理复杂）；客户端直接抓取搜索页面（CORS 与浏览器限制）；把 Key 放到中转（增加密钥托管风险）。
- 决策：联网搜索主用 DuckDuckGo Lite，失败降级 Wikipedia，并明确标注来源。
- 原因：无额外搜索 API Key 时，DuckDuckGo 主搜索会被反爬限制；Wikipedia 可提供可用的背景参考，但不能冒充实时信息。

## 8. 待确认问题

- 是否继续做云端/多设备同步（需要选择 GitHub Gist + 细粒度 Token、或自有后端/账号方案）。
- 是否继续做图片输入、语音输入/朗读、地图路线等扩展，以及愿意接受的额外 API Key。
- 是否需要为实时票价/订票接入特定供应商的官方 API；目前只做公开搜索与官方链接建议，不自动购买。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?v=20261231-1125
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 中转源码：`relay/server.mjs`、`relay/README.md`
- MintCN 文档：https://mint-doc.macaron.xin/zh/model-api/ 、https://mint-doc.macaron.xin/zh/model-api/parameters/
