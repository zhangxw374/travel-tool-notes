# 行旅 · 工具手记

公开预览：[https://zhangxw374.github.io/travel-tool-notes/](https://zhangxw374.github.io/travel-tool-notes/)

一个无构建步骤、无后端的静态旅行工作台，以对话框方式组织行程：左侧是类似 DeepSeek 的对话列表，右侧是当前行程的聊天线程和结果卡片。每趟旅行是一个独立对话，可以新建、切换、搜索、导入和导出；求解器在浏览器里直接运行。

页面默认是纯本地模式，不调用任何模型。你可以选择在浏览器里填入自己的大模型 API Key，让普通问题由真实模型回答；本地指令、路线求解和行程数据管理始终可用。

## 界面与操作

- **左侧对话列表**：顶部是「新建旅行」，下面是搜索框和按最近更新时间分组的对话列表（今天 / 昨天 / 7 天内 / 更早）。每行是一个 Trip，显示名称、目的地和日期；发送消息会更新最近时间并把该对话排到顶部。底部是导入、导出、模型设置入口和本机保存状态。
- **右侧聊天线程**：顶部显示当前旅行名称、目的地与日期。线程开头是这趟旅行的需求摘要与约束；之后是本地指令回复，以及配置模型后的 AI 回复。结果卡片跟随最新一条回复显示。
- **结果卡片**：包含地图点、步数、往返城际费用、待核实数量，以及「方案 / 行程 / 证据 / 缺口」四个视图。卡片里的标签、计划卡、时间线、证据和缺口沿用原有结构与数据。
- **底部输入区**：支持本地指令；配置模型后，普通问题也会发给该模型。Enter 发送、Shift+Enter 换行。快捷按钮有重新求解、新建旅行、模型设置、帮助。
- **模式按钮**：输入区底部的圆点文字会显示「本地模式 · 未连接 AI」「AI · 服务商 · 模型」或「缺少 API Key · 服务商」。点击它，或点击左下角「模型」，打开模型设置。
- **生成中状态**：等待模型回复时，输入框和三个快捷按钮暂时不可用，对话底部显示等待动画；仍可切换行程或新建旅行。回复只写入发起问题的那趟行程，返回后输入区自动恢复。
- **窄屏**：屏幕宽度不超过 900 px 时，对话列表变为抽屉，可通过顶栏按钮或键盘 Escape 打开、关闭；点击遮罩或选中对话也会关闭。390 px 和 360 px 宽度下没有横向溢出。
- **桌面侧栏**：可以收起和展开；收起后主区扩展至全宽，切换时保留聊天滚动位置。
- **主题**：跟随系统的明暗配色。浅色为暖纸色与墨线，深色为暖黑底与米白字，均不加载外部字体或图片。

## 模型设置与接入

点击左下角「模型」、输入区快捷栏的「模型设置」、底部的模式按钮，或输入本地指令 `模型设置`，打开「模型设置」对话框。

1. 选择**服务商**。选择预设会填入 Base URL、接口协议和一个常用模型示例。模型名可以直接修改。
2. 填入该服务商的 **API Key**。本地 Ollama / LM Studio 或不需要密钥的自定义网关可以留空。
3. 可选：点击**获取模型列表**。页面会用当前填写的 Base URL 和 API Key 读取服务商的模型列表，并放到「可用模型」下拉框中；也可以继续手动输入模型名。Azure OpenAI 请手动填写部署名。
4. 可选：点击**测试连接**。这会发送一条极小的真实模型请求，可能产生少量模型费用。结果会显示在对话框内。
5. 点击**保存**。模式按钮和输入区占位文字会更新；普通问题开始发给模型，本地指令仍由浏览器处理。
6. 「在此浏览器记住 API Key」默认勾选。取消勾选后，密钥只保留在当前页面的内存里；刷新或关闭页面后需要重新填写，模式会提示「缺少 API Key」。点击**清除配置**会移除保存的接口地址、模型和密钥，并重新关闭 AI 对话。

配置保存在浏览器本地，使用单独的 `localStorage` 键 `travel-tool-notes.ai.v1`。它不会写入行程导出文件。

### 内置服务商预设

Macaron / MintCN（内置中转）、DeepSeek、OpenAI、Anthropic（Claude）、Google Gemini、通义千问 · 阿里云百炼、Kimi · Moonshot、智谱 GLM、xAI Grok、Mistral AI、OpenRouter、硅基流动 SiliconFlow、Groq、Together AI、Fireworks AI、Perplexity、Azure OpenAI、Ollama（本机）、LM Studio（本机）、自定义 / 自建网关。

预设中的模型名是常用示例，会随服务商更新而过时；请用「获取模型列表」刷新，或直接修改。Base URL 也可以编辑，例如通义千问国际区、企业 API 网关或 LiteLLM 代理。

「Macaron / MintCN（内置中转）」预设通过一个只转发文本聊天请求的 HTTPS 中转访问 MintCN，解决 MintCN 官方接口不允许浏览器跨域直连的问题。在 `mintcn.macaron.xin` 创建 `sk-` 开头的 API Key 后选择这个预设即可使用；中转不保存密钥，但请求和密钥会先经过中转服务再转发给 MintCN。中转源码在 `relay/server.mjs`，当前地址保存在 `assets/models.js` 的 `macaron-mintcn` 预设中；若该地址不可用，可改用自己的支持 CORS 的网关。

### 支持的接口协议

| 协议 | 请求路径 | 鉴权方式 |
| --- | --- | --- |
| OpenAI 兼容 | `{base}/chat/completions` | `Authorization: Bearer <key>` |
| Anthropic Messages | `{base}/v1/messages` | `x-api-key`、`anthropic-version: 2023-06-01`、`anthropic-dangerous-direct-browser-access: true` |
| Google Gemini | `{base}/models/{model}:generateContent` | `x-goog-api-key` |
| Azure OpenAI | `{base}/openai/deployments/{deployment}/chat/completions?api-version=...` | `api-key` 请求头 |

「获取模型列表」使用 OpenAI 兼容服务的 `GET /models`、Anthropic 的 `GET /v1/models` 和 Gemini 的 `GET /models`。Gemini 会过滤掉不支持 `generateContent` 的模型。OpenAI 兼容格式可以覆盖大量模型和网关，例如 DeepSeek、Qwen、Kimi、智谱、Groq、Mistral、xAI、OpenRouter、硅基流动、Together、Fireworks、Perplexity 和本地模型服务。

**兼容范围需要明确：** 这不是逐个 SDK 适配，也不能承诺字面意义上覆盖「所有模型」。浏览器直连受制于服务商是否允许跨域、账号/组织策略、接口格式和鉴权方式：

- 各服务商可能限制、调整或禁止浏览器直接请求；Anthropic 的直连还要求请求带专用声明头，部分组织会直接禁止。
- 需要 AWS SigV4、Google OAuth、Entra ID、Vertex 等云端签名的服务不能由这个静态页直接签名。可以先用 LiteLLM、One API、OpenRouter 等网关暴露一个 OpenAI 兼容地址，再在「自定义 / 自建网关」里填写。
- 一些服务商没有可用的 `GET /models`，或不允许浏览器请求；这时手动填写模型名、或使用支持浏览器直连的网关。
- 在 HTTPS 的 GitHub Pages 上访问本机 HTTP 服务（如 Ollama）可能被浏览器的混合内容规则阻止；本地预览页面或 HTTPS 网关通常更合适。
- 请求失败会在对话中明确显示 401/403、404、429、5xx、网络或跨域问题，不会静默失败。

**范围：** 这里只接入文本聊天类接口（上述四类协议）。图像生成、语音、视频、向量嵌入、Realtime、Assistants/Responses 专用 API，以及本地模型的下载和管理不在范围内。部分 OpenAI 兼容服务的模型列表会混有非聊天模型，请选择该服务商标注为对话用途的模型。模型预设和默认模型示例只是便捷起点，不代表对所有厂商、所有型号或未来版本的兼容承诺。

## AI 对话的上下文与边界

配置模型后，发送普通问题会请求你填写的 Base URL。请求包含：

- 系统说明：模型是一个旅行规划助手、不能直接修改本页数据、不能声称已联网查询或订票、不要索取 API Key。
- 当前行程的紧凑快照：标题、目的地、日期、摘要、约束、方案、行程、证据、缺口和 `routeModel` 的简化信息。
- 最近一段对话历史（最多 16 条、约 1.6 万字符，并进行上下文长度截断）。AI 请求失败消息不会继续发送给模型。

页面不会为模型附加联网搜索、地图、订票、文件或云端签名工具。模型回复以纯文本显示，不会执行其中的 HTML 或 Markdown；也不会自动修改行程、路线模型或方案，更不会替你运行求解器。它适合解释取舍、基于当前行程回答问题、寻找行程中的风险或列出需要核实的事项。需要更新行程时，请使用本地指令、导入 `routeModel`、编辑并重新导入完整 Trip，或新建旅行。

AI 回复和调用失败消息都会写进当前 Trip 的 `chat` 历史；成功或失败的回复下方会标注 `AI 生成` 或 `AI 调用失败`、服务商与模型。失败时原方案保持不变，可以修正 API Key、模型或接口地址后重试。

AI 对话是本地指令模式的补充：`重新求解`、`查看行程`、`新建旅行`、`导入`、`导出`、`帮助`、`模型设置` 等指令始终优先在本地处理，不会被发送给模型。

## 本地指令

指令可以带或不带结尾标点，空白会被忽略。以下是常用写法：

| 输入 | 行为 |
| --- | --- |
| `重新求解`、`重算`、`求解` | 在当前浏览器运行确定性求解器，重算当前行程并更新结果卡片，同时把结果写进对话。 |
| `查看方案`、`查看行程`、`查看证据`、`查看缺口`（也可用「打开…」「切到…」「show…」） | 切换到对应结果视图，并定位到最新对话与结果卡片。 |
| `新建旅行`、`新建一趟旅行` | 打开新建旅行对话框；创建的是独立空白 Trip，不继承其他行程的数据。 |
| `导入` | 打开导入对话框。 |
| `导出` | 下载当前浏览器中全部行程与对话的完整 JSON。 |
| `模型设置`、`模型`、`API Key`、`key` | 打开模型设置对话框。 |
| `帮助` | 显示当前可用的本地指令和 AI 配置状态。 |
| 其他自由文本 | 已配置模型且可用时，交给模型回答；否则明确提示本地未连接 AI，并说明如何配置模型。 |

侧栏的「新建旅行」、导入、导出、模型按钮和结果卡片里的四个标签同样可以点击操作。每个行程的输入草稿在切换行程时保留到页面关闭；已发送的对话和每条行程的求解结果会保存在本机浏览器中。

每个 Trip 自己保存日期、目的地、约束、`routeModel`、方案、行程、证据、缺口、求解状态和 `chat` 历史。新建行程只有名称、目的地、日期、同行与偏好等基本条件；需要为它单独导入路线模型后再求解。关闸线稿和蛋挞圆章只属于澳门行程，其他行程使用通用的素线分隔和普通推荐徽标。

## 数据与保存

- 页面会把你新建或修改后的行程、对话和求解结果保存在当前浏览器的 `localStorage` 键 `travel-tool-notes.state.v1` 中，不会上传到本站服务器。
- 模型接口与 API Key 单独保存在 `travel-tool-notes.ai.v1`。只有勾选「记住 API Key」时才把密钥写进这个键；否则刷新后只剩接口地址和模型名，需要重新填写 Key。
- **API Key 不会写入页面代码，也不会写入行程导出文件。** 使用模型时，请求会发往你填写的 Base URL。使用「内置中转」预设时，请求（包括 API Key）会先经过中转服务再转发给 MintCN；中转代码不保存、不记录 Key，但中转托管环境在技术上可以接触传输内容，请使用限额、可随时撤销的 Key。
- API Key 保存在浏览器本地存储中，本页脚本和浏览器扩展理论上可以读取。请使用限额、可随时撤销的 Key，不要在共享电脑上勾选「记住」，使用后可在设置中「清除配置」。
- 浏览器禁用本地存储时，页面仍可在本次会话中使用，但左下角会显示「仅本次会话」，刷新或关闭后改动会丢失；模型配置也只在本次会话有效。
- 未配置模型时，页面只加载本站静态文件，不使用外部字体、图片、统计脚本或第三方库。配置模型后，页面会请求你指定的模型服务地址（使用内置中转时，会先请求中转地址）。

## 最简单的使用流程

1. 打开[公开预览](https://zhangxw374.github.io/travel-tool-notes/)。左侧出现内置的「澳门一日游」对话，右侧显示需求摘要和当前结果卡片。
2. 点底部「重新求解」或输入 `重新求解`。页面回复「已按当前模型重算：2 个方案已更新。…」，结果卡片随最新回复更新；刷新页面后对话和结果仍然保留。
3. 可选：点击左下角「模型」，选择服务商，填入自己的 API Key 和模型名（或先获取模型列表），测试并保存。之后直接输入普通问题，例如「这条路线为什么这样安排？」，由模型结合当前行程回答。
4. 点「新建旅行」，填写名称、目的地、日期、同行与起点、偏好与约束。新对话出现在左侧列表顶部，内容只有这趟新旅行的信息，没有继承澳门的路线、证据或方案。
5. 为新行程准备 `routeModel` JSON。输入 `导入` 或点左下角「导入」，粘贴模型并提交；输入 `重新求解` 生成方案。也可以直接导入一份完整的 Trip JSON。
6. 点左下角「导出」，得到 `travel-tool-notes-YYYYMMDD.json`。换设备时用导入对话框选择文件或粘贴 JSON。导入是**合并**：同 id 的 Trip 覆盖，新 id 追加；纯 `routeModel` JSON 则应用到当前行程。

一份最小的模型骨架：

```json
{
  "version": 1,
  "places": { "a": { "name": "地点甲", "lat": 30.25, "lon": 120.16, "visitMinutes": 30 } },
  "depots": { "start": { "name": "出发点", "lat": 30.24, "lon": 120.15 } },
  "stages": [{ "id": "day1", "label": "第一天", "entryNode": "start", "startAt": "09:00", "places": ["a"] }],
  "journey": [{ "type": "stage", "ref": "day1" }],
  "variants": [{ "id": "A", "name": "默认", "recommended": true, "allowedModes": ["walk"], "maxLocalTransport": 0 }],
  "pricing": { "travelers": 1, "intercityCnyPerPerson": 0, "localCurrency": "CNY", "localToCny": 1, "ticketsCnyPerPerson": 0 }
}
```

字段细节由 `assets/planner.js` 的校验器约束；它支持地点、阶段、固定接驳、开放时间/星期闭馆、步行矩阵与替代交通、交通预算、多目标和每阶段最多 8 个景点的精确顺序枚举。

`routeModel` 的本地求解不需要 AI；模型对话和路线求解是两条独立的路径。模型不会直接生成或修改已保存的路线模型。

## 文件

- `index.html`：页面入口、加载占位、新建旅行、导入和模型设置对话框。
- `assets/app.js`：行程状态与本地存储、聊天渲染、本地指令、AI 对话生命周期、上下文和历史裁剪、多行程、导入导出。
- `assets/models.js`：服务商预设、四种接口协议的请求/解析适配、模型列表与连接测试。
- `assets/planner.js`：与 DSH 插件共用的纯浏览器确定性路线求解器。
- `assets/base.css`：复用的视觉层与结果卡片组件样式。
- `assets/site.css`：独立站点的配色、表单、对话框等基础样式。
- `assets/chat.css`：左侧对话列表、聊天线程、结果卡片布局、输入区、模型设置、AI 状态、移动端抽屉和提示条。
- `relay/server.mjs`、`relay/README.md`：可选的 MintCN 浏览器中转服务与部署说明（默认由独立 Node 服务运行）。
- `assets/icon.svg`、`data/trips.json`：网站图标与澳门示例行程。
- `.nojekyll`：让 GitHub Pages 原样提供静态资源。

## 本地预览

页面使用 ES Modules 和 `fetch`，不能直接双击 `index.html` 打开。在项目目录启动一个本地静态服务器：

```bash
python3 -m http.server 8787
# 打开 http://127.0.0.1:8787/
```

本地 HTTP 预览也方便连接本机模型服务，或配合支持 CORS 的模拟接口做测试。

## 部署

GitHub Pages 从本仓库的 `gh-pages` 分支根目录发布；`main` 是开发主线。改动完成后把 `main` 同步到 `gh-pages` 并推送即可重新发布，不需要构建命令：

```bash
git push origin main
git branch -f gh-pages main
git push origin gh-pages
```

页面不依赖 GitHub Actions 或任何服务器运行时。API Key 不在仓库里，也不在构建产物里；每位访问者在自己的浏览器中填写。

GitHub Pages 对页面、脚本和样式可能返回约 10 分钟的缓存（`cache-control: max-age=600`）。`index.html` 里的静态资源链接带有 `?v=` 发布标记；更新这些文件时同步更新它，可以让浏览器立即请求新的脚本和样式。若刚发布后仍看到旧界面，用带不同查询参数的链接打开，或强制刷新一次即可。

## 验证

已在本地无界面 Chrome 中通过实际操作验证：

- 原有本地功能：澳门示例、两个方案（约 19,000 / 13,300 步）、四个结果标签、多行程新建与切换、搜索、侧栏收起与展开、导入 routeModel 后求解、导出与整包重新导入、结果卡片跟随最新回复、草稿按行程保留。
- 模型设置：20 个服务商预设、4 个协议选项和分组显示；DeepSeek 默认地址与模型示例；切换到 Anthropic、Gemini、Azure 或自定义时字段联动，切换服务商时清空旧 Key，Azure 显示部署名与 API 版本并禁用模型列表按钮；密钥显示/隐藏切换；空 Key 校验。
- 内置 MintCN 中转：从 GitHub Pages 来源发起的 CORS 预检返回 204 和正确的允许头；经中转对 MintCN 的 `/v1/chat/completions`、`/v1/messages`、`/v1/models` 用无效测试 Key 请求时，上游返回 401 且浏览器能读取响应；错误来源返回 403，缺少 Key 会在中转本地返回 401。在页面里选择 Macaron / MintCN（内置中转）并用无效 Key 点击「测试连接」时，显示的是 MintCN 的 Key 无效提示，而不是跨域错误。没有使用真实 MintCN Key 发起成功请求或产生费用。
- OpenAI 兼容链路（本地模拟服务）：读取 3 个模型并选择；测试连接成功；用 5 秒延迟模型发送问题时显示等待行、禁用输入与快捷按钮、只显示一张结果卡片；回复写入历史并带「AI 生成 · 自定义接口 · mock-slow」标记；刷新后对话与设置保留；导出 JSON 不含测试 Key，也不含 `travel-tool-notes.ai.v1`。
- 其他协议（本地模拟服务）：Anthropic 使用 `x-api-key`、`anthropic-version`、直连声明头和 `max_tokens`；Gemini 使用 `x-goog-api-key`，请求体包含 `systemInstruction`，模型列表会过滤掉不支持文本生成的条目；Azure 使用 `api-key`、部署路径和 `api-version`。三者的连接测试与真实聊天请求均成功。
- 本地指令优先：配置模型后执行 `重新求解`，回复仍由本地求解器给出，模拟模型收到的请求数为 0。
- 错误与密钥处理：401 显示在对话中并标注「AI 调用失败」，不泄露 Key；CORS 失败给出网络/跨域提示且不会发出 POST；取消勾选「记住」后 Key 只在内存中使用，刷新后模式显示缺少 API Key、不会发送无密钥请求；不需要 Key 的自定义网关在刷新后仍能正常调用且请求不含鉴权头；「清除配置」会删除本机模型配置；无模型配置时自由文本返回本地提示，不发起请求。
- 响应式：390 px 和 360 px 下，模型设置对话框在视口内、可纵向滚动到底部操作，无横向溢出；从移动端抽屉打开设置后抽屉自动收起；在 Macau 的模型请求进行中切换到另一趟行程，回复仍只写入 Macau，切回 Macau 可看到回复与来源标记；对话列表会按最近更新时间排序。没有控制台脚本错误。
- 主题：深色模式下模型设置对话框的标题、说明、字段标签、下拉框、输入框、安全提示与按钮文字对比度检查通过（按计算样式，最低约 6.6:1），对话框无横向溢出。
- **测试范围说明：** 模型协议测试使用本地模拟服务；MintCN 只使用无效测试 Key 验证到中转和上游鉴权层，没有使用真实计费 API Key 发起成功调用。真实服务商是否允许浏览器直连取决于跨域策略、账号与组织设置；保存后可使用「测试连接」或直接发送问题验证，失败时页面会显示具体 HTTP 或跨域提示。

## 接口与模型示例参考

服务商列表、接口路径和示例模型名参考了各服务商的公开文档；接口和模型会变化，以官方文档和「获取模型列表」的返回为准：

- [DeepSeek API 文档](https://api-docs.deepseek.com/zh-cn/)
- [OpenAI API 模型文档](https://developers.openai.com/api/docs/models)
- [Anthropic 身份验证（浏览器直连声明头）](https://platform.claude.com/docs/zh-CN/manage-claude/authentication)、[Claude 模型概览](https://platform.claude.com/docs/en/models/overview)
- [Gemini API：生成内容](https://ai.google.dev/api/generate-content)、[Gemini 模型](https://ai.google.dev/gemini-api/docs/models)
- [OpenRouter OpenAI 兼容说明](https://openrouter.ai/docs/guides/features/compatibility)
- [Kimi API 文档](https://platform.kimi.com/docs/overview)
- [智谱 GLM 模型文档](https://docs.bigmodel.cn/cn/guide/models/vlm/glm-5.3-flash)
- [xAI 模型列表](https://docs.x.ai/api/models)
- [Groq OpenAI 兼容说明](https://console.groq.com/docs/openai)、[Groq 模型列表](https://console.groq.com/docs/models)
- [阿里云百炼模型价格与模型 ID](https://www.alibabacloud.com/help/zh/model-studio/model-pricing)
- [Azure：在 OpenAI 与 Azure OpenAI 端点之间切换](https://learn.microsoft.com/zh-cn/azure/developer/ai/how-to/switching-endpoints)
- [硅基流动模型中心](https://www.siliconflow.cn/models)
- [Mistral AI 文档](https://docs.mistral.ai/)、[Together AI 文档](https://docs.together.ai/)、[Fireworks AI 文档](https://docs.fireworks.ai/)、[Perplexity API 文档](https://docs.perplexity.ai/)、[Ollama 文档](https://docs.ollama.com/)

## 来源

求解器、示例数据和原始视觉层来自本机的 DSH 旅行规划器插件，独立部署后与 DSH 没有运行时依赖。模型接入是在浏览器中直接请求用户选择的模型服务商；本仓库不包含 API Key、不提供中转服务器，也不保证任何第三方模型的可用性、价格或输出准确性。
