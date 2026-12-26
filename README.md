# Agent 模式工作室

为 DeepSeek Harness（DSH）提供可视化工作台：创建**可持久保存的 Agent 模式**，并逐个工具决定每个模式能看到什么。适合为核心编码、只读研究、写作、轻量本地模型等场景准备不同模式；也可以在同一个详情页直接调整自定义模式的长对话压缩参数。

## 功能

- 在现有 Agent Presets 注册表中创建模式，沿用 DSH 的新建会话选择器、空白会话切换、默认模式与会话记录。
- 逐项开关内置工具及宿主/其他插件全局注册的工具（如 Connector 工具）。
- 被关闭的工具会从该模式的工具定义（schema）与专属指引中移除：整组关闭时对应功能包不加载，部分关闭时只保留已选工具的 schema，从而节省上下文。
- 保存后立即生效，无需重启；不向模型注入任何常驻工具、提示词或会话事件，只注册你创建的模式。
- 自定义模式的压缩组件默认继承宿主 `compaction-basic` 当前生效的配置（阈值、headroom、摘要模型等），沿用部署策略而非库默认值。
- 详情页内置「长对话压缩」设置界面：可视化编辑触发阈值、额外余量、摘要输出上限、近期上下文保留方式、摘要提供方/模型、重试次数、自动压缩开关以及按模型覆盖策略（`modelPolicies`），保存后立即重新载入所有自定义模式；可一键恢复为宿主配置。

## 安装

```bash
dsh plugin --profile web add github:2389006038/dsh-mode-studio
```

也可下载 [v1.1.0 tgz bundle](https://github.com/2389006038/dsh-mode-studio/releases/download/v1.1.0/dsh-mode-studio-1.1.0.tgz) 解压后作为本地 bundle 安装，或直接把本仓库克隆目录作为本地 bundle 安装。无需额外配置，打开「插件」→「Agent 模式工作室」即可使用。

**兼容要求**：DeepSeek Harness `>=0.2.3-alpha.3`（不设上限，不锁版本）。最低版本取决于本插件依赖的 `agentPresets` 服务，该服务自 `0.2.3-alpha.3` 引入，`0.2.2-rc.5` 及更早版本缺少它；已在 `0.3.0-rc.3`（Desktop NEXT 2.0.29-next）实测运行，并核对 `0.2.3-alpha.3`–`0.3.0-rc.4` 的核心接口契约一致。支持 Windows（`pwsh`）与 Linux / macOS（`bash`），仅用 Node.js 内置模块，无第三方依赖。

## 使用

1. 左侧打开 **插件** → **Agent 模式工作室** 详情页。
2. 点击 **新建模式**，填写名称、可选描述与模式指令，勾选需要的工具（界面实时显示已选数量）。
3. 点击 **创建模式**，插件校验输入、挂载预设并写盘保存。
4. 在新建会话的 **Agent 模式** 选择器中即可选用，也可在尚未发送消息的空白会话中切换。
5. 详情页的 **长对话压缩** 卡片显示当前生效策略与来源（继承宿主配置 / 插件自定义 / 库默认值）；点击 **调整压缩参数** 可编辑完整参数并保存，或点击 **恢复宿主配置** 清除插件覆盖。

编辑/删除模式只影响之后新建的会话，以及之后重新切换到该模式的空白会话；运行中的会话保留开始时绑定的模式版本。压缩设置保存在插件自己的 `data/compaction.json` 中，仅作用于本插件创建的自定义模式，不会修改内置模式或宿主配置；保存后会重新注册自定义模式，同样只影响之后新建或切换模式的会话。

### 压缩设置字段

| 字段 | 说明 | 默认值 |
|---|---|---|
| `auto` | 是否启用自动压缩与上下文溢出恢复；关闭后仍可手动 `/compact` | `true` |
| `thresholdRatio` | 压力触发比例，取值 `(0, 1]` | `0.8` |
| `headroomTokens` | 路由请求输出预留之外的压力余量（非负整数） | `65536` |
| `maxTokens` | 单次摘要输出上限（正整数，含推理 token） | 跟随 `headroomTokens` |
| `retainRatio` | 逐字保留的近期上下文比例，取值 `(0, 1]` 且小于 `thresholdRatio` | `0.16` |
| `retainTokens` | 逐字保留的近期上下文固定 token 数（非负整数，与 `retainRatio` 二选一） | — |
| `summarizationProvider` / `summarizationModel` | 专用摘要提供方与模型；同时留空则沿用产生最新助手消息的模型 | 空 |
| `compactionRetries` | 首次压缩后压力仍超阈值的额外尝试次数（非负整数） | `1` |
| `maxOverflowRetries` | 已确认上下文溢出后的恢复重试次数（非负整数，`0` 关闭） | `1` |
| `modelPolicies` | 按精确 `provider` / `model` 路由覆盖上述策略字段的 JSON 数组（高级） | `[]` |

插件会按 `compaction-basic` 的加载期规则校验这些字段（未知键、类型错误、两种保留方式同时设置、保留比例不小于阈值、重复或缺失的按模型覆盖等都会在保存时拒绝并提示），避免写入后自定义模式激活失败。

## 工具目录

所有自定义模式始终保留基础上下文：角色前缀（未填自定义指令时同 Standard 的 `{{model}}`）、工作区指令（`AGENTS.md` / `CLAUDE.md`）、当前时间、长对话压缩与工具结果裁剪。

新建模式的「推荐」组合是一套精简编码工具（文件读写/补丁、查找与搜索、当前平台 Shell、后台任务、Web、待办、用户提问、文件交付、技能）；目标管理、定时任务、子代理/工作流、开发工具默认关闭，可随时在编辑器开启。宿主与其他插件的全局工具默认不随「推荐」启用，需单独勾选。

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

## 数据与持久化

- 模式保存在插件目录下的 `data/modes.json`（UTF-8 JSON，版本 1），仅含模式 ID、名称、描述、指令、工具名与时间戳，**不保存对话内容或凭据**。
- 自定义压缩设置保存在同目录的 `data/compaction.json`（UTF-8 JSON，版本 1，仅包含压缩参数，**不保存请求头、密钥或凭据**）；文件不存在表示继承宿主配置。该文件与 `modes.json` 都是本机运行数据，发布或打包前请勿把本地生成的文件带入仓库或分发包。
- 采用临时文件 + 重命名的原子写入；写入、重新注册或预设激活失败会回滚到修改前的配置与模式，不留下损坏状态。
- 模式文件或压缩设置文件损坏时页面会给出提示而不崩溃；下次成功保存会把损坏文件另存为 `*.corrupt-<时间戳>.json`。
- 停用或卸载插件会注销模式但不删除这些文件，重新启用后恢复。
- 若 `agent-preset-registry` 中保存的默认模式已不存在，插件会自动回退到部署默认（通常是 Standard）或首个健康预设并写回设置，避免新建会话报 `agent-preset/not-found`；通过本页删除默认模式时，成功提示会说明已自动切换。

## 边界与权限

- 禁用工具节省的是 schema 与专属指引；基础上下文仍保留，多工具包仅禁用部分工具时其通用说明可能仍在。
- 使用原生工具注册表，不生成 PTC 的 `run_code` 编程模式，也不支持在自定义模式里组合任意 Cordis 插件；不包含 Standard 中的 Office 文档工具和插件市场工具（可在 Standard / Creator 等内置模式中使用）。
- Computer Use 插件会绕过工具掩码直接注入 `cua_run_code` 等程序工具，其他按 Agent 动态注册的第三方工具同理；本插件无法按模式隐藏它们，需在对应插件层面关闭。
- `plugin_manager` 的变更能力受 DSH 权限与审批策略约束，本插件不绕过；也不访问网络、不读取凭据或会话内容、不上报数据。
- 工具列表按当前平台生成：Windows 创建的模式保存 `pwsh`，不会在 Linux/macOS 上自动变成 `bash`。
- 模式 ID 以 `ms-` 开头，保存后不可修改；同名模式会被拒绝。

## 开发

无第三方依赖的本地 DSH bundle：

```text
dsh-mode-studio/
├─ package.json / cordis.patch.yml   bundle 声明与补丁
├─ index.js       Host 插件：模式注册、持久化、工具过滤、同源 API
├─ client.js      Web 插件：插件详情页的可视化编辑器与压缩设置界面
├─ lib/catalog.js 工具目录与声明式 preset 生成
├─ lib/compaction.js 压缩设置校验与表单数据整理
├─ locale/{en,zh}.json  插件管理器元数据
├─ icon.svg       原创滑块图标
├─ data/modes.json 模式数据（空模板）
└─ tests/         Node 内置测试（catalog / client-static / compaction）
```

```bash
node --test tests/*.test.mjs
```

## 收录与许可

**分类**：技能与智能体（角色与人格）／工具与能力（工具管理）。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

许可证：[MIT](LICENSE)
