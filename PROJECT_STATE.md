# Project State

> 当前项目的可交接状态。用事实覆盖旧值，不追加聊天日志；不写密钥、Token、密码或个人隐私数据。

## 1. 当前任务

- 目标：在静态旅行工作台中补上 AI 单步撤销与工具调用自检、实时天气、步行/驾车路线、加密 GitHub Gist 多设备同步、图片输入和浏览器语音输入/朗读。
- 交付物：已发布到 GitHub Pages 的页面、Railway 中转更新、源码与 README、本状态文件。
- 验收标准：浏览器用模拟模型跑通 AI 新建行程 → 单步撤销；模型设置能测试工具调用；真实中转能返回天气和路线；图片请求能送达支持相应协议的模型；加密云同步能上传、恢复并覆盖本机；390/360 px 布局不溢出；线上静态资源和功能存在。
- 不在范围：实时票价、余位、自动订票/支付、视频、嵌入等专用 API、完整账号系统/OAuth 登录、自动双向同步、通用地图可视化、对所有模型的字面兼容。
- 约束条件：不使用真实 MintCN API Key、真实 GitHub Token；GitHub Pages 从 `gh-pages` 分支根目录发布；页面仍是无构建步骤的静态 ES Modules。

## 2. 项目与基线

- 项目目录：`/Users/apple/Documents/deepseek-harness/default-workspace/projects/travel-planner-web`
- 版本控制 / 分支：Git；`main` 与 `gh-pages` 包含功能提交 `f74ee55` 及其后的交接文档/中转注释提交；最终提交以 `git log -1` 为准。
- 基准提交 / 当前提交：上一阶段 `820cbf1`；当前功能提交 `f74ee55 Add AI undo, weather and route tools, encrypted sync, and image/voice input`。
- 技术栈：原生 HTML/CSS/ES Modules；`assets/planner.js` 为确定性求解器；`assets/sync.js` 使用 Web Crypto 与 GitHub Gist API；`relay/server.mjs` 为 Node.js 22+ 中转。
- 入口 / 启动方式：`python3 -m http.server 8787 --bind 127.0.0.1`，打开 `http://127.0.0.1:8787/`；中转 `PORT=8080 node relay/server.mjs`。
- 安装 / 测试 / 构建 / Lint 命令：无构建步骤；`node --check assets/app.js assets/models.js assets/sync.js relay/server.mjs`；浏览器 QA 使用 Playwright MCP；临时 Node 脚本测试协议适配、加密和 Gist 客户端。
- 环境前提：浏览器能访问模型服务；MintCN 预设、天气、路线和搜索依赖 Railway 中转；云同步需要访问 `api.github.com`；GitHub Token 需要 Gist 读取/写入权限。
- 基线结果：上一阶段已经发布 AI 工具调用、流式输出/停止、重命名/删除对话、联网搜索和单步撤销的先前版本；本阶段在此基础上扩展。

## 3. 当前计划与进度

- 方案：保留原生工具调用与 SSE 流式架构；用事务前快照实现单步撤销；增加 `travel_planner_probe` 工具测试；把天气和路线请求集中到现有中转；用 AES-GCM/PBKDF2 加密完整 workspace 后存 GitHub 私有 Gist，支持自动上传但恢复需确认；图片经各协议内容块发送且不落盘；语音使用浏览器 Web Speech API。
- 已完成：AI 单步撤销、工具调用测试、Open-Meteo 天气、Nominatim/OSRM 路线、中转端点与 8 MB 请求体上限、加密 Gist 同步/自动上传、图片输入、语音输入和朗读入口、文档和版本缓存更新。
- 进行中：更新本状态文件、清理测试进程和临时文件。
- 下一步（1–3 个具体动作）：提交本状态文件；关闭本地测试服务器和浏览器；如继续，先决定是否接入真实票务/支付供应商 API 或完整 OAuth 云账号，而不是继续用公开搜索暗示实时票价。

## 4. 改动范围

- 修改文件：`index.html`、`assets/app.js`、`assets/models.js`、`assets/chat.css`、`relay/server.mjs`、`relay/README.md`、`README.md`。
- 新增文件：`assets/sync.js`（功能提交）、本状态文件将随后提交。
- 未提交 / 未合并内容：本状态文件在功能提交后单独提交。
- 其他未完成改动：`projects/travel-planner-relay` 已同步中转源码与 README；Railway VM 上的 `/app/server.mjs` 已更新并重启；无其他未合并代码。

## 5. 验证证据

| 检查项 | 命令或操作 | 结果 | 证据（输出/日志/截图路径） |
|---|---|---|---|
| 语法 | `node --check assets/app.js assets/models.js assets/sync.js relay/server.mjs` | 通过 | 四条命令均退出 0 |
| 单步撤销 | Playwright MCP，本地模拟模型新建成都行程后点击「撤销这次修改」 | 通过 | 新建行程、路线模型和 AI 最终回复被恢复掉；澳门行程保留；用户请求仍在；撤销条和本地撤销记录消失 |
| 工具自检 | Playwright MCP，模拟模型返回 `travel_planner_probe` 工具调用 | 通过 | 模型设置显示「工具调用可用：自定义接口 · mock-model 发起了 travel_planner_probe 调用」 |
| 天气 | 线上中转 GET `/api/weather?location=成都&days=3`；浏览器模拟模型调用 `get_weather` | 通过 | 返回 Open-Meteo 当前观测和 3 天预报；模型回复含来源、当前温度与天气 |
| 路线 | 线上中转 GET `/api/map/route`，澳门外港客运码头到大三巴牌坊，mode=walk；浏览器调用 `map_route` | 通过 | 返回约 2,407 米、32 分钟；浏览器模拟模型输出来源和距离/时间 |
| 图片 | Node 请求体测试三种协议；Playwright 通过文件选择事件发送 PNG | 通过 | OpenAI `image_url`、Anthropic `image/source`、Gemini `inlineData` 均存在；浏览器中模拟模型收到 `hasImage=true`，页面显示图片数量且对话 JSON 不含 `data:image` |
| 加密与 Gist 客户端 | 临时 Node 脚本，使用 210,000 次 PBKDF2 与 AES-GCM；模拟 GitHub API | 通过 | 明密文不包含行程内容；正确口令可解密，错误口令失败；Gist 列表/创建/读取 helpers 通过 |
| 云端同步 UI | Playwright 注入模拟的 GitHub Gist API | 通过 | 上传生成私有 Gist 密文；恢复需确认，确认后覆盖本机新增行程；Token、口令、AI 配置、同步配置各自保存在独立 localStorage 键 |
| 自动上传 | Playwright 勾选自动上传后触发一次本地数据变化 | 通过 | 约 3.5 秒后模拟 Gist 的 `updated_at` 和密文内容改变 |
| 图片/自动同步失败路径 | 浏览器状态清理前测试 | 通过 | 一次由模拟测试配置触发的真实 GitHub 401 只产生控制台网络错误；状态清理后无页面脚本错误 |
| 响应式 | Playwright 390×844 和 360×780 | 通过 | 页面、侧栏底部 4 个操作按钮、同步对话框和输入区工具按钮无横向溢出 |
| 线上资源 | GitHub Pages 拉取与 SHA-256 对比 | 通过 | `index.html`、`app.js`、`models.js`、`sync.js`、`chat.css` 哈希一致，资源版本引用为 `20261231-1200` |
| 线上中转 | `curl` 健康、天气、路线、搜索、CORS | 通过 | health 200；天气 200；路线 200；搜索 200（Wikipedia 降级）；CORS 预检 204 |
| 线上页面 | Playwright 打开 `https://zhangxw374.github.io/travel-tool-notes/?refresh=2` | 通过 | 新版本资源加载；同步按钮、图片输入和语音按钮存在；无控制台错误 |

状态只用：`通过` / `失败` / `未运行` / `未验证` / `阻塞`。

## 6. 未验证项、假设与残余风险

- 未覆盖或未测试的场景：真实 MintCN Key 的工具调用/视觉成功响应；真实 GitHub Token 的 Gist 创建、更新和私密性；真实端点下的语音识别和可听朗读；真实计费模型的多模态图片响应；多个浏览器同时自动同步。
- 当前依赖的假设：MintCN 托管模型支持工具调用；Railway 中转持续在线；Open-Meteo、Nominatim、OSRM、DuckDuckGo/Wikipedia 可达；GitHub API 保持 CORS 与 Gist 接口可用。
- 已知问题：云同步只有自动上传，恢复必须手动确认覆盖；不是自动双向合并，也没有冲突解决，后上传版本会覆盖云端。图片只随单次请求发送，不保存在历史。搜索主提供方常降级到 Wikipedia。
- 外部阻塞：实时票价、余位、自动订票/支付没有接入任何票务或支付供应商 API；视频和嵌入接口未接入；完整账号系统/OAuth 登录未实现。
- 残余风险：AI 生成的路线、坐标、开放时间和交通时间可能不准确；单步撤销只覆盖最近一次 AI 操作，发送新消息或手动改动后失效；自动上传依赖本机保存的 GitHub Token，共享电脑上不应勾选记住；中转/公开服务可用性不由本站保证。

## 7. 关键决策

- 决策：单步撤销使用完整 workspace 前置快照，存独立 localStorage 键，且在任何后续手动变更/新消息时失效。
- 原因：比逐字段反向操作更可靠；限制为单步，避免误删后续修改。
- 决策：天气和路线通过现有中转而不是浏览器直连多个服务。
- 原因：统一解决 CORS 与网络可达性，并集中限流/缓存；代价是增加中转依赖。
- 决策：云同步使用 GitHub Gist + 用户 Token + 口令加密。
- 原因：不引入新的后端、不把行程明文交给服务端；代价是用户需要创建 Token，且不是完整 OAuth 账号系统。
- 决策：自动上传只做单向，不自动拉取。
- 原因：缺少可靠的多端冲突解决，自动拉取可能覆盖离线修改；恢复由用户确认。
- 考虑过但未采用的方案：自定义后端账号系统（没有账号基础设施）、自动双向 Gist 合并（冲突/删除语义复杂）、客户端直接调用票务平台（无授权 API，自动支付风险高）。

## 8. 待确认问题

- 是否需要接入具体票务/天气/地图商业 API，以及愿意提供哪些账号或 API Key。
- 是否继续做完整 OAuth 推登录与自动双向同步（需要自建后端或 GitHub OAuth App）。
- 是否继续扩展视频、嵌入或图像生成，以及对应服务商。

## 9. 相关文档与链接

- 线上预览：https://zhangxw374.github.io/travel-tool-notes/?refresh=2
- 仓库：https://github.com/zhangxw374/travel-tool-notes
- 中转源码：`relay/server.mjs`、`relay/README.md`
- MintCN 文档：https://mint-doc.macaron.xin/zh/model-api/ 、https://mint-doc.macaron.xin/zh/model-api/parameters/
- Open-Meteo：https://open-meteo.com/en/docs
- OpenStreetMap/Nominatim/OSRM：https://operations.osmfoundation.org/policies/nominatim/ 、https://project-osrm.org/
- GitHub Gist API：https://docs.github.com/en/rest/gists/gists
