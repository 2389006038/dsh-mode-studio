# Agent 模式工作室

为 DeepSeek Harness（DSH）提供可视化工作台：创建**可持久保存的 Agent 模式**，并逐个工具决定每个模式能看到什么。适合为核心编码、只读研究、写作、轻量本地模型等场景准备不同模式；也可以在同一个详情页直接调整自定义模式的长对话压缩参数。

## 功能

- 在现有 Agent Presets 注册表中创建模式，沿用 DSH 的新建会话选择器、空白会话切换、默认模式与会话记录。
- 逐项开关内置工具及宿主/其他插件全局注册的工具（如 Connector 工具）。
- 被关闭的工具会从该模式的工具定义（schema）与专属指引中移除：整组关闭时对应功能包不加载，部分关闭时只保留已选工具的 schema，从而节省上下文。
- 保存后立即生效，无需重启；不向模型注入任何常驻工具、提示词或会话事件，只注册你创建的模式。
- 自定义模式的压缩组件默认继承宿主 `compaction-basic` 当前生效的配置（阈值、headroom、摘要模型等），沿用部署策略而非库默认值。
- 详情页内置「长对话压缩」设置界面：可视化编辑触发阈值、额外余量、摘要输出上限、近期上下文保留方式、摘要提供方/模型、摘要备用模型链、重试次数、自动压缩开关以及按模型覆盖策略（`modelPolicies`），保存后立即重新载入所有自定义模式；可一键恢复为宿主配置。界面会按运行的 DSH 版本自动切换压缩 schema：0.2/0.3 使用 v1，0.4 使用 v2（新增 `retainTail`、`quoteRatio`/`quoteTokens`、`minSummaryTokens`、`summaryToolResultLimits` 等字段）。
- **摘要备用模型链**：可为每个自定义模式配置最多 2 个备用摘要路由。主摘要失败且请求未被取消时，在同一个 `summarize` 调用回调内依次尝试备用路由；取消请求不会切换路由，备用路由全部失败时汇总抛出各次错误。
- **触发点预览**：压缩设置界面提供本地计算器，输入上下文窗口与请求输出预留后，按当前 DSH 版本的官方预算公式显示消息预算、比例上限、余量上限/压力预算、实际触发点、逐字保留量或引用上限、摘要输出可用量以及由哪一侧决定触发点；不写入配置。

## 安装

```bash
dsh plugin --profile web add github:2389006038/dsh-mode-studio
```

也可下载 [v1.2.0 tgz bundle](https://github.com/2389006038/dsh-mode-studio/releases/download/v1.2.0/dsh-mode-studio-1.2.0.tgz) 解压后作为本地 bundle 安装，或直接把本仓库克隆目录作为本地 bundle 安装。无需额外配置，打开「插件」→「Agent 模式工作室」即可使用。

**兼容要求**：DeepSeek Harness `>=0.2.3-alpha.3 <0.5.0-0`（适配到 0.4.0 系列，不锁定单一版本）。最低版本取决于本插件依赖的 `agentPresets` 服务，该服务自 `0.2.3-alpha.3` 引入，`0.2.2-rc.5` 及更早版本缺少它。已在隔离 profile 中实测 `0.2.3-alpha.3`、`0.2.3-alpha.4`、`0.3.0-rc.1`–`0.3.0-rc.5`、`0.4.0-alpha.1` 与 `0.4.0-rc.1`：Host 加载插件、创建/删除模式、保存/重置压缩设置、自定义模式预设激活及前端客户端组合包下发均正常，对应 DSH Next `2.0.24-beta.3`、`2.0.25-next`–`2.0.29-next` 与 `2.0.30-beta.1`。DSH 的版本检查启用了 `includePrerelease`，所以上限写作 `<0.5.0-0` 而非 `<0.5.0`（后者会误放行 `0.5.0-alpha.*`）。支持 Windows（`pwsh`）与 Linux / macOS（`bash`），仅用 Node.js 内置模块，无第三方依赖。

**DSH 0.4 适配**：0.4.0 移除了 `@deepseek-ai/dsh-workflow-ptc` / `@deepseek-ai/dsh-tool-workflow`，并把 `compaction-basic` 配置升级为 v2。插件启动时从当前 profile 已加载的包探测运行版本能力，探测失败时保守沿用旧布局：

- **工具**：0.4 上目录与编辑器隐藏 `workflow`，子代理组只挂载 `subagent`、`subagent_fork` 与子代理控制，不再引用已移除的包或声明 workflow 引擎隔离；0.2/0.3 仍保留完整子代理/工作流组。
- **压缩设置**：按探测到的 schema（0.2/0.3 为 v1，0.4 为 v2）校验、转发宿主配置并渲染表单。已保存的 v1 覆写在 0.4 首次加载时自动迁移：移除 0.4 不认识的 `compactionRetries`，若原配置显式使用 `retainRatio`/`retainTokens`（或旧的 `compactionRetries`）则补 `retainTail: true`，保持原先始终保留尾部的语义；v2 保存的配置回到旧版本时只保留旧引擎认识的键。`summaryFallbacks` 在两种版本下都保留并继续由运行时包装生效。
- 未显式配置压缩参数时，生成预设不写死任何配置，由对应版本的 `compaction-basic` 使用自身默认值；镜像到的宿主配置只复制该 schema 的官方键。

## 使用

1. 左侧打开 **插件** → **Agent 模式工作室** 详情页。
2. 点击 **新建模式**，填写名称、可选描述与模式指令，勾选需要的工具（界面实时显示已选数量）。
3. 点击 **创建模式**，插件校验输入、挂载预设并写盘保存。
4. 在新建会话的 **Agent 模式** 选择器中即可选用，也可在尚未发送消息的空白会话中切换。
5. 详情页的 **长对话压缩** 卡片显示当前生效策略与来源（继承宿主配置 / 插件自定义 / 库默认值）；点击 **调整压缩参数** 可编辑完整参数、配置摘要备用模型链、使用触发点预览并保存，或点击 **恢复宿主配置** 清除插件覆盖。

编辑/删除模式只影响之后新建的会话，以及之后重新切换到该模式的空白会话；运行中的会话保留开始时绑定的模式版本。压缩设置保存在插件自己的 `data/compaction.json` 中，仅作用于本插件创建的自定义模式，不会修改内置模式或宿主配置；保存后会重新注册自定义模式，同样只影响之后新建或切换模式的会话。摘要备用链由本插件在运行时包装自定义模式的压缩引擎生效，并与模式注册版本一起绑定；生成预设时不会把插件专用字段下发给 `compaction-basic`。

### 压缩设置字段

下表为 DSH 0.2/0.3（schema v1）的字段与默认值：

| 字段 | 说明 | 默认值 |
|---|---|---|
| `auto` | 是否启用自动压缩与上下文溢出恢复；关闭后仍可手动 `/compact` | `true` |
| `thresholdRatio` | 压力触发比例，取值 `(0, 1]` | `0.8` |
| `headroomTokens` | 路由请求输出预留之外的压力余量（非负整数） | `65536` |
| `maxTokens` | 单次摘要输出上限（正整数，含推理 token） | 跟随 `headroomTokens` |
| `retainRatio` | 逐字保留的近期上下文比例，取值 `(0, 1]` 且小于 `thresholdRatio` | `0.16` |
| `retainTokens` | 逐字保留的近期上下文固定 token 数（非负整数，与 `retainRatio` 二选一） | — |
| `summarizationProvider` / `summarizationModel` | 专用摘要提供方与模型；同时留空则沿用产生最新助手消息的模型 | 空 |
| `summaryFallbacks` | 摘要失败时的备用路由数组，最多 2 项，每项为 `{ "provider": "...", "model": "..." }`；提供方与模型必须成对填写，不能与显式主摘要路由或彼此重复。插件运行时专用字段，保存时不下发给 `compaction-basic` | `[]` |
| `compactionRetries` | 首次压缩后压力仍超阈值的额外尝试次数（非负整数）；**仅 v1**，0.4 会拒绝该键 | `1` |
| `maxOverflowRetries` | 已确认上下文溢出后的恢复重试次数（非负整数，`0` 关闭） | `1` |
| `modelPolicies` | 按精确 `provider` / `model` 路由覆盖上述策略字段的 JSON 数组（高级） | `[]` |

DSH 0.4（schema v2）的差异与新增字段：

| 字段 | 说明 | 默认值 |
|---|---|---|
| `thresholdRatio` | 压力触发比例，取值 `(0, 1]` | `0.9` |
| `headroomTokens` | 上下文窗口保留的余量（非负整数）；v2 压力预算不再扣除输出预留 | `32768` |
| `maxTokens` | 单次摘要输出上限（正整数） | 跟随 `headroomTokens`；两者都未设时为 `65536` |
| `retainTail` | 是否启用尾部逐字保留（布尔值）。为 `true` 时才使用 `retainRatio`/`retainTokens`，且比例必须小于触发比例；为 `false` 时改用近期对话引用上限 | `false` |
| `retainRatio` / `retainTokens` | 仅 `retainTail: true` 生效；固定 token 数与比例二选一 | `0.16` / — |
| `quoteRatio` | `retainTail: false` 时近期对话引用比例，取值 `(0, 1]` | `0.16` |
| `quoteTokens` | 近期对话引用 token 上限（非负整数）；实际取 `min(quoteTokens, floor(窗口 × quoteRatio))`，`retainTail: true` 时为 `0` | `32768` |
| `quoteBeforeSummary` | 是否在摘要前引用近期对话（布尔值） | `false` |
| `includeFailedToolCalls` | 摘要时是否包含失败的工具调用（布尔值） | `false` |
| `minSummaryTokens` | 摘要请求至少需要的输出 token 数（正整数且不超过 `maxTokens`） | `min(16384, maxTokens)` |
| `maxSummaryOmissions` | 摘要压缩时最多省略的工具结果数（非负整数） | `3` |
| `summaryToolResultLimits` | 摘要中工具结果的裁剪预算 `{ thresholdChars, headChars, tailChars }`；`thresholdChars` 为正整数，其余为非负整数，且必须满足 `headChars + 39 + tailChars <= thresholdChars` | `{ thresholdChars: 2048, headChars: 1536, tailChars: 448 }` |
| `maxPressureFailures` | 单步内压力压缩失败的最大尝试次数（正整数） | `3` |
| `maxOverflowRetries` | 溢出恢复重试次数（非负整数） | `1` |
| `auto`、`summarizationProvider` / `summarizationModel`、`summaryFallbacks`、`modelPolicies` | 与 v1 含义相同；`modelPolicies` 支持全部 v2 策略字段，并继承顶层 `retainTail`、`thresholdRatio`、摘要最小输出与工具结果裁剪预算 | 同 v1 |

插件会按 `compaction-basic` 的加载期规则校验这些字段（未知键、类型错误、两种保留方式同时设置、启用了尾部保留时比例不小于阈值、`minSummaryTokens` 大于 `maxTokens`、工具结果裁剪预算放不下 39 字符裁剪标记、重复或缺失的按模型覆盖、备用路由半配置或重复等都会在保存时拒绝并提示），避免写入后自定义模式激活失败。

摘要备用链的运行时规则：

- 主摘要成功时不调用备用路由；主摘要失败且请求未被取消时，按配置顺序依次尝试备用路由。
- 每次备用尝试通过继承原压缩引擎的影子对象只替换摘要路由配置，并去掉 `modelPolicies` 中对摘要提供方/模型的覆盖，其余阈值、保留与重试策略保持不变。
- 请求取消后不会切到备用路由；若备用尝试期间请求被取消，立即停止后续尝试。
- 全部失败时抛出的错误包含原始错误、各次备用错误以及最后一次错误作为 `cause`，便于日志排查。

触发点预览按与 `compaction-basic` 相同的预算公式计算：

- **v1（0.2/0.3）**：消息预算为上下文窗口减去请求输出预留；压力预算为消息预算减去额外余量；触发点取 `floor(min(窗口 × thresholdRatio, 压力预算))`；逐字保留量为 `retainTokens` 或 `floor(消息预算 × retainRatio)`。
- **v2（0.4）**：压力预算为上下文窗口减去 `headroomTokens`（不扣输出预留）；触发点同样取 `floor(min(窗口 × thresholdRatio, 压力预算))`。`retainTail: false` 时显示 `min(quoteTokens, floor(窗口 × quoteRatio))` 引用上限；`retainTail: true` 时逐字保留量按 `floor((窗口 − 输出预留) × retainRatio)` 或 `retainTokens` 计算，并要求小于触发点。未配置专用摘要模型时，还会计算触发点以上空间可给出的摘要输出上限 `min(maxTokens, floor(room − min(32768, room / 4)))`，低于 `minSummaryTokens` 时给出警告。

预算不足或保留量不小于触发点时会给出警告。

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

`workflow` 仅在 DSH 0.2/0.3 上提供；0.4 已移除 workflow 包，插件会自动隐藏该工具并让子代理组只挂载其余三项。

## 数据与持久化

- 模式保存在插件目录下的 `data/modes.json`（UTF-8 JSON，版本 1），仅含模式 ID、名称、描述、指令、工具名与时间戳，**不保存对话内容或凭据**。
- 自定义压缩设置保存在同目录的 `data/compaction.json`（UTF-8 JSON，版本 1，仅包含压缩参数及插件专用的 `summaryFallbacks`，**不保存请求头、密钥或凭据**）；文件不存在表示继承宿主配置。生成自定义模式预设时会剥离 `summaryFallbacks`，只向 `compaction-basic` 转发当前 DSH 版本认识的官方字段。跨版本加载时插件会自动裁剪/迁移不兼容字段（详见上文「DSH 0.4 适配」）。该文件与 `modes.json` 都是本机运行数据，发布或打包前请勿把本地生成的文件带入仓库或分发包。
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
- 摘要备用链依赖本插件在宿主中包装自定义模式的压缩引擎。如果其他客户端只加载生成的预设而不加载本插件，预设仍能正常工作，但只会使用显式下发给 `compaction-basic` 的主摘要配置，备用链不会生效。
- 触发点预览仅做本地临时计算，不保存输入窗口与输出预留，也不调用模型或读取具体模型元数据；实际触发仍由 `compaction-basic` 按运行时真实路由计算。
- 插件不记录持久化压缩统计，不提供会话内手动切换按钮或独立的全局设置页；压缩设置仍集中在模式工作室详情页。

## 开发

无第三方依赖的本地 DSH bundle：

```text
dsh-mode-studio/
├─ package.json / cordis.patch.yml   bundle 声明与补丁
├─ index.js       Host 插件：模式注册、持久化、工具过滤、同源 API、摘要备用链包装
├─ client.js      Web 插件：插件详情页的可视化编辑器与压缩设置界面
├─ lib/catalog.js 工具目录与声明式 preset 生成
├─ lib/compaction.js 压缩设置校验、官方配置裁剪、表单数据与触发点预算预览
├─ lib/fallback.js 摘要备用模型链（独立实现）
├─ locale/{en,zh}.json  插件管理器元数据
├─ icon.svg       原创滑块图标
├─ data/modes.json 模式数据（空模板）
└─ tests/         Node 内置测试（catalog / client-static / compaction / fallback）
```

```bash
node --test tests/*.test.mjs
```

## 思路来源

摘要备用模型链与触发点预算预览的设计思路参考了 [`dsh-compact-manager`](https://www.npmjs.com/package/dsh-compact-manager)（如 `1.0.9` 版本）：

- 借鉴其把消息预算、触发点、保留量与约束来源直接展示给用户的做法，在本插件内实现了独立的预算预览计算。
- 借鉴其在单次摘要回调内按顺序尝试备用路由、取消请求不切换、半配置或重复备用路由视为无效的思路，在本插件内独立实现了 `lib/fallback.js` 与相关校验、运行时包装和界面。

以上均为思路借鉴，未复制 `dsh-compact-manager` 的源码。未引入其机械折页、直连/抢救模式切换、独立设置页、会话内手动按钮或持久化统计文件等设计，本插件仍保持轻量、无第三方依赖，并继续作为 `dsh-mode-studio` 的压缩设置能力存在。

## 收录与许可

**分类**：技能与智能体（角色与人格）／工具与能力（工具管理）。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

许可证：[MIT](LICENSE)
