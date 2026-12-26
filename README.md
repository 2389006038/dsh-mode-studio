# Agent 模式工作室

为 DeepSeek Harness（DSH）提供可视化工作台：创建**可持久保存的 Agent 模式**，并逐个工具决定每个模式能看到什么。适合为核心编码、只读研究、写作、轻量本地模型等场景准备不同模式。

## 功能

- 在现有 Agent Presets 注册表中创建模式，沿用 DSH 的新建会话选择器、空白会话切换、默认模式与会话记录。
- 逐项开关内置工具及宿主/其他插件全局注册的工具（如 Connector 工具）。
- 被关闭的工具会从该模式的工具定义（schema）与专属指引中移除：整组关闭时对应功能包不加载，部分关闭时只保留已选工具的 schema，从而节省上下文。
- 保存后立即生效，无需重启；不向模型注入任何常驻工具、提示词或会话事件，只注册你创建的模式。
- 自定义模式的压缩组件继承宿主 `compaction-basic` 当前生效的配置（阈值、headroom、摘要模型等），沿用部署策略而非库默认值。

## 安装

```bash
dsh plugin --profile web add github:2389006038/dsh-mode-studio
```

也可下载 [v1.0.1 tgz bundle](https://github.com/2389006038/dsh-mode-studio/releases/download/v1.0.1/dsh-mode-studio-1.0.1.tgz) 解压后作为本地 bundle 安装，或直接把本仓库克隆目录作为本地 bundle 安装。无需额外配置，打开「插件」→「Agent 模式工作室」即可使用。

**兼容要求**：DeepSeek Harness `>=0.2.3-alpha.3`（不设上限，不锁版本）。最低版本取决于本插件依赖的 `agentPresets` 服务，该服务自 `0.2.3-alpha.3` 引入，`0.2.2-rc.5` 及更早版本缺少它；已在 `0.3.0-rc.3`（Desktop NEXT 2.0.29-next）实测运行，并核对 `0.2.3-alpha.3`–`0.3.0-rc.4` 的核心接口契约一致。支持 Windows（`pwsh`）与 Linux / macOS（`bash`），仅用 Node.js 内置模块，无第三方依赖。

## 使用

1. 左侧打开 **插件** → **Agent 模式工作室** 详情页。
2. 点击 **新建模式**，填写名称、可选描述与模式指令，勾选需要的工具（界面实时显示已选数量）。
3. 点击 **创建模式**，插件校验输入、挂载预设并写盘保存。
4. 在新建会话的 **Agent 模式** 选择器中即可选用，也可在尚未发送消息的空白会话中切换。

编辑/删除模式只影响之后新建的会话，以及之后重新切换到该模式的空白会话；运行中的会话保留开始时绑定的模式版本。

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

- 模式保存在插件目录下的 `data/modes.json`（UTF-8 JSON，版本 1，例如本地目录安装时的 `dsh-mode-studio/data/modes.json`），仅含模式 ID、名称、描述、指令、工具名与时间戳，**不保存对话内容或凭据**。
- 采用临时文件 + 重命名的原子写入；写入或注册失败会回滚，不留下失败模式。
- 文件损坏时模式页给出提示而不崩溃，下次成功保存会把损坏文件另存为 `modes.json.corrupt-<时间戳>.json`。
- 停用或卸载插件会注销模式但不删除该文件，重新启用后恢复。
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
├─ client.js      Web 插件：插件详情页的可视化编辑器
├─ lib/catalog.js 工具目录与声明式 preset 生成
├─ locale/{en,zh}.json  插件管理器元数据
├─ icon.svg       原创滑块图标
├─ data/modes.json 模式数据（空模板）
└─ tests/         Node 内置测试
```

```bash
node tests/catalog.test.mjs
node tests/client-static.test.mjs
```

## 收录与许可

**分类**：技能与智能体（角色与人格）／工具与能力（工具管理）。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

许可证：[MIT](LICENSE)
