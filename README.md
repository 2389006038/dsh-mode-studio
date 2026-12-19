# Agent 模式工作室

为 DeepSeek Harness 增加一个可视化的工作台，用来创建**可持久保存的 Agent 模式**，并逐个工具决定这个模式能看到什么。适合为核心编码、只读研究、写作、轻量本地模型等工作准备不同的模式。

## 功能

- 在现有 Agent Presets 注册表中创建自定义模式，沿用 DSH 的新建会话选择器、空白会话切换、默认模式和会话记录。
- 每个模式可逐项开关工具：文件读写、文件搜索、Shell、后台任务、Web、规划/目标、用户交互、定时任务、技能、子代理/工作流、开发与插件管理。
- 被关闭的工具会从该模式的模型工具定义和工具指引中移除。某组工具全部关闭时，对应功能包根本不加载；同组只启用一部分时，只保留已选工具的 schema。宿主或其他插件全局注册的额外工具也列在界面中，可单独隐藏。
- 保存后立即生效，无需重启。模式定义写入插件目录下的 `data/modes.json`，DSH 重启或插件重载后会重新注册。

本插件本身不会给模型增加任何常驻工具、提示词或会话事件；它只在后台注册你创建的模式。

## 使用

1. 在左侧打开 **插件**，找到 **Agent 模式工作室** 并打开它的详情页。
2. 在详情页的「Agent 模式工作室」区域点击 **新建模式**。
3. 填写名称、可选描述和模式指令，再勾选这个模式需要的工具。右侧/下方会实时显示已选工具数量。
4. 点击 **创建模式**。插件会校验输入、挂载预设，并写盘保存。
5. 回到新建会话页面，在 **Agent 模式** 选择器中就能看到新模式。也可以在尚未发送消息的空白会话中切换过去。

编辑模式会改变之后新建的会话，以及之后重新切换到这个模式的空白会话。已经运行的会话保留它们开始时绑定的模式版本。删除模式后，新会话不再提供该模式；已经在使用旧版本的会话结束前仍可继续运行。

## 默认上下文与工具组合

每个自定义模式始终包含以下基础上下文：

- 角色前缀（未填写自定义指令时使用与 Standard 相同的 `{{model}}` 角色表述）
- 工作区指令加载（`AGENTS.md` / `CLAUDE.md`）
- 当前时间上下文
- 长对话压缩与工具结果裁剪

工具按需挂载。新建模式的「推荐」组合是一套通用的精简编码工具：文件读写/补丁、查找与内容搜索、当前平台的 Shell（Windows 上是 `pwsh`，其他平台是 `bash`）、后台任务、Web 搜索与抓取、待办清单、用户提问、文件交付和技能。目标管理、定时任务、子代理、工作流和开发工具默认关闭，可以随时在编辑器中打开。

当前版本覆盖的内置工具：

| 工具组 | 工具 |
|---|---|
| 文件 | `read` `read_image` `write` `edit` `apply_patch` |
| 搜索 | `glob` `grep` |
| 终端 | `pwsh`（Windows）或 `bash`（其他平台） |
| 后台任务 | `job_output` `job_list` `job_kill` |
| 网络 | `web_search` `web_fetch` |
| 规划与目标 | `todo_write` `get_goal` `create_goal` `update_goal` |
| 对话与交付 | `ask_user_question` `present` |
| 定时任务 | `schedule_create` `schedule_list` `schedule_view` `schedule_edit` |
| 技能 | `skill` |
| 子代理与工作流 | `subagent` `subagent_fork` `list_subagent_models` `send_message` `list_agents` `wait_agent` `interrupt_agent` `workflow` |
| 开发与插件 | `cordis_inspect` `plugin_manager` |

宿主或其他插件全局注册的工具（例如 Connector 工具）会自动出现在「宿主与其他插件」组中。它们默认不随「推荐」组合启用，因此自定义模式默认是精简的；勾选后即可让该模式使用这些工具。

## 持久化与卸载

- 数据文件：本插件目录下的 `data/modes.json`（UTF-8 JSON，版本 1），例如通过本地目录安装时为 `dsh-mode-studio/data/modes.json`。
- 文件采用临时文件 + 重命名的原子写入。写入或注册失败会回滚本次操作，不会把失败的模式留在磁盘上。
- 文件损坏时，模式页会给出提示，插件不会崩溃；旧内容不会被信任。下一次成功保存会把原损坏文件另存为 `modes.json.corrupt-<时间戳>.json` 后再写入新数据。
- 停用或卸载插件会注销这些模式，但不会删除 `data/modes.json`；重新启用后会恢复。
- 文件只保存模式 ID、名称、描述、指令、工具名与时间戳，不保存对话内容或凭据。
- 如果 `agent-preset-registry` 保存的默认模式已不存在（例如在插件管理中删除了默认预设，或在本页删除了正被设为默认的自定义模式），插件会在启动完成、插件配置变更或下一次列表读取时自动把默认模式回退到部署默认（通常是 Standard）或首个健康预设，并通过设置服务写回。这样新建会话不会因残留的 `selectedDefault` 报 `agent-preset/not-found`。通过本页删除默认模式时，成功提示会说明已自动切换。

## 边界与说明

- 自定义模式使用原生工具注册表，不生成 PTC 的 `run_code` 编程模式；不支持在自定义模式里直接组合任意的 Cordis 插件，只支持上表的内置功能包和已有的宿主全局工具。
- 没有包含 Standard 中的 Office 文档工具和插件市场工具；它们不属于本版本的可选工具目录。Office 文档可继续在 Standard / Creator 等内置模式中处理。
- 禁用工具节省的是**工具定义（schema）与工具指引**。基础上下文（角色前缀、工作区指令、时间、压缩）仍会出现；仅禁用多工具包中的部分工具时，该包自己的通用说明可能仍保留，但被禁用工具的 schema 与专属 guidance 会被移除。
- DeepSeek Harness 的 Computer Use 插件会绕过工具掩码，直接给每个 Agent 注入它自己的程序工具。启用 Computer Use 时，自定义模式仍会收到 `cua_run_code`（以及它的操作指引），即使这个工具不在上表或模式的已选工具中；它只能在 Computer Use 插件层面关闭，本插件无法按模式隐藏它。其他按 Agent 动态注册的第三方工具也有同样边界。
- `plugin_manager` 的变更能力受 DSH 自身权限与审批策略约束，本插件不绕过这些约束。
- 工具列表按当前平台生成：在 Windows 创建的模式保存 `pwsh`，不会在 Linux/macOS 上自动变成 `bash`。
- 模式 ID 以 `ms-` 开头，保存后不可修改。同名模式会被拒绝。

## 安装与开发

这是一个无第三方依赖的本地 DSH bundle：

```text
dsh-mode-studio/
├─ package.json
├─ cordis.patch.yml
├─ index.js              Host 插件：模式注册、持久化、工具过滤、同源 API
├─ client.js             Web 插件：插件详情页里的可视化编辑器
├─ lib/catalog.js        工具目录与声明式 preset 生成
├─ locale/{en,zh}.json   插件管理器显示的元数据
├─ icon.svg              原创滑块图标
├─ tests/                Node 内置测试
└─ README.md
```

在 DSH 的插件管理中把本目录作为本地 bundle 安装（本次开发通过 Host 的 `plugin_manager` 安装到 Desktop profile）。可以用 Node 直接运行纯函数测试：

```powershell
node tests/catalog.test.mjs
node tests/client-static.test.mjs
```

## 插件市场信息

**一句话价值**：为 DeepSeek Harness 增加一个可视化工作台，创建可持久保存的 Agent 模式，并按模式精细开关工具以节省上下文。

**能力分类**：技能与智能体（角色与人格）／工具与能力（工具管理）。

### 安装

通过 DSH CLI 从 GitHub 源码安装：

```powershell
dsh plugin --profile web add github:2389006038/dsh-mode-studio
```

也可以下载 [v1.0.0 tgz bundle](https://github.com/2389006038/dsh-mode-studio/releases/download/v1.0.0/dsh-mode-studio-1.0.0.tgz)，解压后在 DSH 的插件管理中作为本地 bundle 安装；或把本仓库克隆后的目录直接作为本地 bundle 安装。安装后无需额外配置，打开「插件」→「Agent 模式工作室」即可使用。

### 兼容与运行要求

- DeepSeek Harness `^0.3.0-rc.3`
- Windows（终端工具为 `pwsh`）与 Linux / macOS（终端工具为 `bash`）
- 无第三方 npm 依赖，仅使用 Node.js 内置模块

### 权限与隐私

- 仅在插件自身目录下读写 `data/modes.json`，保存模式 ID、名称、描述、指令、工具名与时间戳。
- 不访问网络、不读取凭据或会话内容、不上报任何数据。
- 工具开关只在 DSH 授权的工具注册范围内生效，不绕过宿主或插件管理器的权限与审批策略。
- 不会注入常驻工具、提示词或会话事件；其他插件直接注入到 Agent 的工具不受本插件控制（详见「边界与说明」）。

### 收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

### 许可证

[MIT](LICENSE)
