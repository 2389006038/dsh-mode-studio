window.__ModuleLoader__.load({
  id: 'dsh-mode-studio',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useId, useMemo, useRef, useState } = React

    const PACKAGE_NAME = 'dsh-mode-studio'
    const API_PATH = '/api/modeStudio'
    const LOCALE_NS = 'modeStudio'

    const zh = {
      summary: '创建可持久保存的 Agent 模式，并精确选择每个模式可用的工具。',
      heading: 'Agent 模式工作室',
      intro: '为不同类型的任务创建专属 Agent 模式。关闭的工具不会出现在该模式的工具列表与工具指引中，让精简模式占用更少上下文。',
      newMode: '新建模式',
      loading: '正在读取模式…',
      loadFailed: '无法读取 Agent 模式',
      retry: '重试',
      emptyTitle: '还没有自定义模式',
      emptyBody: '创建一个模式，只勾选它需要的工具。保存后，它会出现在 Agent 模式选择器中。',
      emptyAction: '创建第一个模式',
      toolsEnabled: '已启用 {selected} / {total} 个工具',
      edit: '编辑',
      delete: '删除',
      deleteTitle: '删除模式“{name}”？',
      deleteBody: '正在使用该模式的会话会保留当前版本直到结束；之后新建的会话将不再看到它。保存的模式定义会被移除。',
      cancel: '取消',
      dismiss: '关闭',
      confirmDelete: '删除模式',
      deleting: '正在删除…',
      createdNotice: '已创建模式“{name}”。现在可在 Agent 模式选择器中使用。',
      updatedNotice: '已更新模式“{name}”。新建或重新选择该模式的会话会使用新的工具组合。',
      deletedNotice: '已删除模式“{name}”。',
      defaultResetNotice: '原默认模式“{from}”已不可用，已自动切换到“{to}”。',
      editorCreateTitle: '新建 Agent 模式',
      editorEditTitle: '编辑 Agent 模式',
      editorIntro: '只向模型提供你勾选的工具。为某一种工作定制指令与工具集，保存后会立即出现在模式选择器中。',
      backToList: '返回模式列表',
      nameLabel: '名称（必填）',
      namePlaceholder: '例如：只读研究',
      nameHint: '最多 60 个字符，显示在 Agent 模式选择器中。保存时会自动生成唯一 ID。',
      nameHintEdit: '最多 60 个字符，显示在 Agent 模式选择器中。模式 ID：{id}',
      descriptionLabel: '描述（可选）',
      descriptionPlaceholder: '这个模式适合做什么？',
      descriptionHint: '最多 240 个字符，显示在模式名称下方。',
      instructionsLabel: '模式指令（可选）',
      instructionsPlaceholder: '添加这个模式的专属系统指令；留空则使用默认的编程 Agent 角色。',
      instructionsHint: '最多 4000 个字符。请勿在这里使用双花括号模板变量。',
      toolsLabel: '工具',
      toolsHelp: '被关闭的工具不会向模型声明；某组工具全部关闭时，对应的功能包也不会加载。其他插件直接注入给 Agent 的工具（例如启用 Computer Use 时的 cua_run_code）不受此列表控制。',
      recommended: '恢复推荐',
      selectAll: '全选',
      clearAll: '清空',
      selectedCounter: '已选择 {selected} / {total}',
      saveCreate: '创建模式',
      saveEdit: '保存更改',
      saving: '正在保存…',
      requiredName: '请输入模式名称。',
      instructionsBraces: '模式指令中不能包含双花括号（{{…}}），请移除后重试。',
      genericError: '操作失败，请稍后重试。',
      discardConfirm: '放弃尚未保存的更改？',
      'error.network': '无法连接到宿主服务，请确认 DSH 正在运行后重试。',
      'error.unreadable_response': '宿主返回了无法解析的响应，请重试。',
      'error.name_required': '请输入模式名称。',
      'error.name_too_long': '模式名称最多 60 个字符。',
      'error.description_too_long': '描述最多 240 个字符。',
      'error.instructions_too_long': '模式指令最多 4000 个字符。',
      'error.instructions_template_syntax': '模式指令中不能包含双花括号（{{…}}），请移除后重试。',
      'error.tools_required': '工具列表无效，请刷新后重试。',
      'error.invalid_tool': '所选工具无效，请刷新后重试。',
      'error.unknown_tool': '所选工具当前不可用，请刷新后重试。',
      'error.duplicate_name': '已有同名模式，请换一个名称。',
      'error.not_found': '该模式已不存在，请刷新列表。',
      'error.preset_failed': '模式激活失败：{message}',
      'error.id_generation_failed': '无法生成唯一模式 ID，请重试。',
      'error.invalid_json': '请求格式无效，请重试。',
      'error.operation_failed': '操作失败，请稍后重试。',
      activationFailed: '模式激活失败：{message}',
      runtimeInspectFailed: '无法读取该模式的工具列表：{message}',
      storedWarning: '读取已保存的模式时出现提示：{message}',
      footer: '模式保存在插件本地的 modes.json 文件中，压缩设置保存在 compaction.json 中（未自定义时继承宿主配置），DSH 重启后会自动重新载入。修改只影响之后新建或切换模式的会话；已经运行的会话保留开始时的版本。',
      hostToolFallback: '由宿主或其他插件注册的工具。',
      compactionTitle: '长对话压缩',
      compactionIntro: '调整本插件创建的自定义模式使用的压缩策略。默认继承宿主配置；保存后仅覆盖这些自定义模式，不影响内置模式。',
      compactionOpen: '调整压缩参数',
      compactionCurrentSource: '当前来源：{source}',
      'compactionSource.plugin': '插件自定义',
      'compactionSource.host': '继承宿主配置',
      'compactionSource.default': '库默认值',
      compactionThresholdShort: '触发阈值',
      compactionHeadroomShort: '额外余量',
      compactionMaxTokensShort: '摘要上限',
      compactionRetentionShort: '近期保留',
      compactionAutoShort: '自动压缩',
      compactionSummaryModelShort: '摘要模型',
      compactionOn: '开启',
      compactionOff: '关闭',
      compactionInheritModel: '沿用对话模型',
      compactionRetainTokensValue: '{value} tokens',
      compactionRetainRatioValue: '比例 {value}',
      compactionLoadWarning: '无法读取已保存的压缩设置：{message}',
      compactionEditorTitle: '压缩参数设置',
      compactionEditorIntro: '配置自定义模式在长对话中何时压缩、保留多少近期上下文，以及使用哪个模型生成摘要。保存后会重新载入所有自定义模式；运行中的会话保留当前版本。',
      compactionSectionTrigger: '触发与预算',
      compactionSectionTriggerDesc: '决定何时开始压缩，以及为路由输出和摘要预留多少 token 空间。',
      compactionAutoLabel: '启用自动压缩（auto）',
      compactionAutoHint: '关闭后不会在步骤边界自动压缩或从上下文溢出中恢复；仍可手动执行 /compact。',
      compactionThresholdLabel: '触发阈值比例（thresholdRatio）',
      compactionThresholdHint: '取值 (0, 1]，默认 0.8。触发 token = min(上下文窗口 × 比例, 窗口 − 输出预留 − 额外余量)。',
      compactionHeadroomLabel: '额外压力余量（headroomTokens）',
      compactionHeadroomHint: '非负整数 token，默认 65536。在路由请求输出预留之外额外留出的压力空间。',
      compactionMaxTokensLabel: '摘要输出上限（maxTokens）',
      compactionMaxTokensHint: '正整数 token，默认跟随额外余量。限制每次摘要请求的输出长度（包含推理 token）。',
      compactionSectionRetention: '近期上下文保留',
      compactionSectionRetentionDesc: '压缩时逐字保留的最近对话预算；比例与固定 token 数二选一。',
      compactionRetainModeLabel: '保留方式',
      compactionRetainModeRatio: '按上下文比例（retainRatio）',
      compactionRetainModeTokens: '固定 token 数（retainTokens）',
      compactionRetainRatioLabel: '保留比例（retainRatio）',
      compactionRetainRatioHint: '取值 (0, 1]，默认 0.16，并且必须小于触发阈值比例。',
      compactionRetainTokensLabel: '保留 token 数（retainTokens）',
      compactionRetainTokensHint: '非负整数。运行时必须小于该模型解析出的触发阈值。',
      compactionSectionSummary: '摘要模型',
      compactionSectionSummaryDesc: '两项同时填写时由指定提供方与模型生成摘要；同时留空时沿用产生最新助手消息的模型。',
      compactionProviderLabel: '摘要提供方（summarizationProvider）',
      compactionProviderPlaceholder: '留空则沿用对话模型',
      compactionModelLabel: '摘要模型（summarizationModel）',
      compactionModelPlaceholder: '留空则沿用对话模型',
      compactionFallbackShort: '摘要备用',
      compactionFallbackNone: '未配置',
      compactionSectionFallback: '摘要备用模型链',
      compactionSectionFallbackDesc: '主摘要模型失败且请求未被取消时，按顺序在本次摘要调用内改用备用模型；上层压缩事务仍只看到一次摘要调用。留空表示不启用。',
      compactionFallbackTitle: '备用模型 {index}',
      compactionFallbackProviderPlaceholder: '备用提供方（留空省略）',
      compactionFallbackModelPlaceholder: '备用模型（留空省略）',
      compactionFallbackHint: '最多 2 个备用模型。提供方与模型必须成对填写，不能与主摘要模型或彼此重复；取消请求时不会切换。',
      compactionErrFallbackPair: '备用模型的提供方与模型必须同时填写或同时留空。',
      compactionErrFallbackDuplicate: '备用模型不能与主摘要模型或彼此重复。',
      compactionSectionPreview: '触发点预览',
      compactionSectionPreviewDesc: '输入上下文窗口与请求输出预留，按官方公式预览消息预算、触发点和保留原文。仅作计算，不会保存。',
      compactionPreviewWindowLabel: '上下文窗口（tokens）',
      compactionPreviewReserveLabel: '请求输出预留（tokens）',
      compactionPreviewMessageBudget: '消息预算',
      compactionPreviewRatioLimit: '比例上限',
      compactionPreviewPressureLimit: '余量上限',
      compactionPreviewThreshold: '触发点',
      compactionPreviewRetain: '保留原文',
      compactionPreviewBoundByRatio: '触发点由阈值比例决定',
      compactionPreviewBoundByHeadroom: '触发点由额外余量决定',
      compactionPreviewInvalidWindow: '请输入正整数上下文窗口。',
      compactionPreviewInvalidReserve: '请求输出预留必须是非负整数。',
      compactionPreviewNoBudget: '输出预留占满了上下文窗口，没有消息预算。',
      compactionPreviewNoPressure: '扣除额外余量后没有压力预算，请降低余量或输出预留。',
      compactionPreviewRetainTooLarge: '保留原文不小于触发点，该路由会拒绝此策略。',
      compactionSectionRetries: '重试与恢复',
      compactionCompactionRetriesLabel: '额外压缩重试次数（compactionRetries）',
      compactionCompactionRetriesHint: '非负整数，默认 1。首次压缩后压力仍高于阈值时的额外尝试次数。',
      compactionMaxOverflowRetriesLabel: '溢出恢复重试次数（maxOverflowRetries）',
      compactionMaxOverflowRetriesHint: '非负整数，默认 1；设为 0 只关闭上下文溢出恢复。',
      compactionAdvancedTitle: '按模型覆盖策略（modelPolicies，高级）',
      compactionAdvancedDesc: '可选 JSON 数组。每一项用精确的 provider 与 model 匹配路由，并覆盖上述任一策略字段；留空或 [] 表示不使用按模型覆盖。',
      compactionPoliciesLabel: 'modelPolicies JSON',
      compactionPoliciesPlaceholder: '[\n  { "provider": "your-provider", "model": "your-model", "thresholdRatio": 0.7 }\n]',
      compactionPoliciesHint: '支持字段：provider、model、thresholdRatio、headroomTokens、retainRatio / retainTokens、maxTokens、summarizationProvider / summarizationModel、compactionRetries、maxOverflowRetries。provider 与 model 必填且组合不能重复。',
      compactionReset: '恢复宿主配置',
      compactionResetConfirm: '恢复为宿主配置并清除插件自定义的压缩参数？',
      compactionSave: '保存压缩设置',
      compactionSavedNotice: '压缩设置已保存，并已应用到所有自定义模式。',
      compactionResetNotice: '已恢复为宿主压缩配置（宿主未配置时使用库默认值）。',
      compactionErrThreshold: '触发阈值比例必须是 (0, 1] 之间的数字。',
      compactionErrHeadroom: '额外压力余量必须是非负整数。',
      compactionErrMaxTokens: '摘要输出上限必须是正整数。',
      compactionErrRetainRatio: '保留比例必须是 (0, 1] 之间的数字。',
      compactionErrRetainLessThanThreshold: '保留比例必须小于触发阈值比例。',
      compactionErrRetainTokens: '保留 token 数必须是非负整数。',
      compactionErrPair: '摘要提供方与摘要模型必须同时填写或同时留空。',
      compactionErrRetries: '重试次数必须是非负整数。',
      compactionErrPoliciesJson: '按模型覆盖策略必须是有效的 JSON。',
      compactionErrPoliciesArray: '按模型覆盖策略必须是 JSON 数组。',
      'error.invalid_compaction': '压缩设置无效：{message}',
      compactionThresholdHintV2: '取值 (0, 1]，默认 0.9。触发 token = min(上下文窗口 × 比例, 窗口 − 额外余量)；0.4 的压力预算不再扣除输出预留。',
      compactionHeadroomHintV2: '非负整数 token，默认 32768。直接从上下文窗口扣除的压力余量；与输出预留无关。',
      compactionMaxTokensHintV2: '正整数 token。未设置时跟随额外余量，两者都未设置时默认 65536。限制每次摘要请求的输出长度（包含推理 token）。',
      compactionMinSummaryTokensLabel: '摘要最小输出（minSummaryTokens）',
      compactionMinSummaryTokensHint: '正整数，默认 min(16384, maxTokens)。未配置专用摘要模型时，触发点之后必须仍能容纳这么多摘要输出 token。',
      compactionMinSummaryTokensErr: '摘要最小输出必须是不超过摘要输出上限的正整数。',
      compactionSectionRetentionDescV2: '0.4 支持两种近期上下文策略：开启 retainTail 时逐字保留对话尾部；关闭时使用引用模式，以 quote 参数限制摘要中的近期对话。',
      compactionRetainTailLabel: '逐字保留对话尾部（retainTail）',
      compactionRetainTailHint: '默认关闭。开启后使用 retainRatio / retainTokens 逐字保留近期消息；关闭时改用下方引用模式。',
      compactionRetainRatioHintV2: '取值 (0, 1]，默认 0.16。仅在开启 retainTail 时生效，并且必须小于触发阈值比例；按（窗口 − 输出预留）计算。',
      compactionRetainTokensHintV2: '非负整数。仅在开启 retainTail 时生效；运行时的保留 token 必须小于触发点。',
      compactionQuoteRatioLabel: '引用比例上限（quoteRatio）',
      compactionQuoteRatioHint: '取值 (0, 1]，默认 0.16。未开启 retainTail 时，引用上限取 quoteTokens 与 floor(窗口 × 比例) 的较小值。',
      compactionQuoteTokensLabel: '引用 token 上限（quoteTokens）',
      compactionQuoteTokensHint: '非负整数，默认 32768。限制压缩检查点中引用近期对话的绝对长度。',
      compactionQuoteBeforeSummaryLabel: '先引用近期对话再生成摘要（quoteBeforeSummary）',
      compactionQuoteBeforeSummaryHint: '默认关闭。开启后先把受上限保护的近期对话放入摘要输入，再生成摘要。',
      compactionIncludeFailedToolCallsLabel: '在近期引用中包含失败的工具调用（includeFailedToolCalls）',
      compactionIncludeFailedToolCallsHint: '默认关闭。开启后失败的工具调用也会进入近期对话引用与摘要输入。',
      compactionQuoteModeValue: '引用模式（上限 {tokens} tokens，比例 {ratio}）',
      compactionSectionPreviewDescV2: '输入上下文窗口与请求输出预留，按 0.4 公式预览：压力预算只扣除额外余量；关闭 retainTail 时显示引用上限，开启时显示逐字保留；未配置专用摘要模型时还会检查摘要输出容量。仅作计算，不会保存。',
      compactionPreviewQuote: '近期引用上限',
      compactionPreviewSummaryCap: '摘要输出容量',
      compactionPreviewNoPressureV2: '扣除额外余量后没有压力预算，请降低额外余量。',
      compactionPreviewSummaryTooSmall: '未配置专用摘要模型时，触发点之后可用的摘要输出容量小于 minSummaryTokens，该路由会拒绝此策略。',
      compactionMaxPressureFailuresLabel: '压力失败上限（maxPressureFailures）',
      compactionMaxPressureFailuresHint: '正整数，默认 3。连续压力压缩失败达到上限后停止自动重试。',
      compactionMaxPressureFailuresErr: '压力失败上限必须是正整数。',
      compactionMaxSummaryOmissionsLabel: '摘要省略上限（maxSummaryOmissions）',
      compactionMaxSummaryOmissionsHint: '非负整数，默认 3。限制摘要中可省略内容段落的数量。',
      compactionMaxSummaryOmissionsErr: '摘要省略上限必须是非负整数。',
      compactionLimitThresholdLabel: '工具结果裁剪阈值字符数（summaryToolResultLimits.thresholdChars）',
      compactionLimitThresholdHint: '正整数，默认 2048。同时必须满足 headChars + 39（裁剪标记）+ tailChars 不超过该值。',
      compactionLimitHeadLabel: '裁剪保留头部字符数（headChars）',
      compactionLimitHeadHint: '非负整数，默认 1536。',
      compactionLimitTailLabel: '裁剪保留尾部字符数（tailChars）',
      compactionLimitTailHint: '非负整数，默认 448。',
      compactionErrQuoteRatio: '引用比例必须是 (0, 1] 之间的数字。',
      compactionErrQuoteTokens: '引用 token 上限必须是非负整数。',
      compactionErrToolLimits: 'summaryToolResultLimits 的各字段必须是符合要求的整数。',
      compactionErrToolLimitsFit: 'headChars + 39（裁剪标记）+ tailChars 不能超过 thresholdChars。',
      compactionPoliciesHintV2: '支持字段：provider、model、thresholdRatio、headroomTokens、retainTail、retainRatio / retainTokens、quoteRatio、quoteTokens、quoteBeforeSummary、includeFailedToolCalls、maxTokens、minSummaryTokens、maxSummaryOmissions、summaryToolResultLimits、maxPressureFailures、summarizationProvider / summarizationModel、maxOverflowRetries。provider 与 model 必填且组合不能重复。',
      'group.files.title': '文件',
      'group.files.desc': '读取、创建、编辑和批量修改工作区文件。',
      'group.search.title': '搜索',
      'group.search.desc': '按路径或内容定位代码和文件。',
      'group.shell.title': '终端',
      'group.shell.desc': '运行命令并按需启动后台任务；Windows 使用 pwsh，其他平台使用 bash。',
      'group.jobs.title': '后台任务',
      'group.jobs.desc': '读取、列出和停止由命令启动的后台任务。',
      'group.web.title': '网络',
      'group.web.desc': '搜索网络并抓取网页内容。',
      'group.planning.title': '规划与目标',
      'group.planning.desc': '维护任务清单和可持久化的长任务目标。',
      'group.interaction.title': '对话与交付',
      'group.interaction.desc': '向用户确认选择，并声明最终交付的文件。',
      'group.schedule.title': '定时任务',
      'group.schedule.desc': '创建和管理在指定时间运行的提醒或任务。',
      'group.skills.title': '技能',
      'group.skills.desc': '发现并加载工作区或用户技能。',
      'group.delegation.title': '子代理与工作流',
      'group.delegation.desc': '把独立工作委派给子代理，或编排多代理工作流。只需要其中一个工具时也可以只勾选它，其余工具会被隐藏。',
      'group.developer.title': '开发与插件',
      'group.developer.desc': '检查 DSH 运行时 API，管理已安装的插件。',
      'group.host.title': '宿主与其他插件',
      'group.host.desc': '由宿主或其他插件全局注册的工具。未勾选的扩展工具同样会从这个模式中隐藏。',
      'group.host.count': '已选择 {selected} / {total}',
      'tool.read.label': '读取文件',
      'tool.read.hint': '按行读取工作区中的文本文件。',
      'tool.read_image.label': '读取图片',
      'tool.read_image.hint': '让模型查看 PNG、JPEG、WebP 或 GIF 图片。',
      'tool.write.label': '写入文件',
      'tool.write.hint': '创建或整体覆盖文本文件。',
      'tool.edit.label': '精确编辑',
      'tool.edit.hint': '通过字面替换修改已有文件。',
      'tool.apply_patch.label': '应用补丁',
      'tool.apply_patch.hint': '在一次调用中添加、更新、删除或移动多个文件。',
      'tool.glob.label': '查找文件',
      'tool.glob.hint': '按路径模式查找工作区文件。',
      'tool.grep.label': '搜索内容',
      'tool.grep.hint': '用正则表达式搜索文件内容。',
      'tool.pwsh.label': '运行 PowerShell',
      'tool.pwsh.hint': '执行 PowerShell 命令，并可启动后台任务。',
      'tool.bash.label': '运行 Shell 命令',
      'tool.bash.hint': '执行 Bash 命令，并可启动后台任务。',
      'tool.job_output.label': '读取任务输出',
      'tool.job_output.hint': '读取后台任务的输出或等待它完成。',
      'tool.job_list.label': '列出后台任务',
      'tool.job_list.hint': '查看当前 Agent 的后台任务及状态。',
      'tool.job_kill.label': '终止后台任务',
      'tool.job_kill.hint': '请求取消一个正在运行的后台任务。',
      'tool.web_search.label': '搜索网络',
      'tool.web_search.hint': '搜索当前信息并返回来源链接。',
      'tool.web_fetch.label': '抓取网页',
      'tool.web_fetch.hint': '读取指定网址的正文内容。',
      'tool.todo_write.label': '更新任务清单',
      'tool.todo_write.hint': '创建或更新当前会话的待办事项列表。',
      'tool.get_goal.label': '读取目标',
      'tool.get_goal.hint': '读取当前会话的持久化目标及修订号。',
      'tool.create_goal.label': '创建目标',
      'tool.create_goal.hint': '根据用户的明确请求创建长任务目标。',
      'tool.update_goal.label': '更新目标',
      'tool.update_goal.hint': '编辑、暂停、恢复或完成当前目标。',
      'tool.ask_user_question.label': '向用户提问',
      'tool.ask_user_question.hint': '在需要用户决定时询问选择题或补充信息。',
      'tool.present.label': '交付文件',
      'tool.present.hint': '把已生成的最终文件声明为可交付成果。',
      'tool.schedule_create.label': '创建定时任务',
      'tool.schedule_create.hint': '按一次性或重复的时间规则安排消息。',
      'tool.schedule_list.label': '列出定时任务',
      'tool.schedule_list.hint': '查看当前 DSH 中的定时任务。',
      'tool.schedule_view.label': '查看定时任务',
      'tool.schedule_view.hint': '读取一个定时任务的完整设置。',
      'tool.schedule_edit.label': '修改定时任务',
      'tool.schedule_edit.hint': '更新、暂停、恢复或删除定时任务。',
      'tool.skill.label': '加载技能',
      'tool.skill.hint': '从会话技能目录中加载完整技能说明。',
      'tool.subagent.label': '启动子代理',
      'tool.subagent.hint': '把独立工作交给拥有独立上下文的新子代理。',
      'tool.subagent_fork.label': '分叉上下文子代理',
      'tool.subagent_fork.hint': '让子代理继承当前对话的已完成内容再继续工作。',
      'tool.list_subagent_models.label': '查看子代理模型',
      'tool.list_subagent_models.hint': '查看允许子代理使用的模型与分析强度。',
      'tool.send_message.label': '给代理发消息',
      'tool.send_message.hint': '向同一代理树中的其他代理发送消息。',
      'tool.list_agents.label': '列出代理树',
      'tool.list_agents.hint': '查看当前代理树及每个代理的状态。',
      'tool.wait_agent.label': '等待代理消息',
      'tool.wait_agent.hint': '等待子代理完成通知或发来的消息。',
      'tool.interrupt_agent.label': '中断子代理',
      'tool.interrupt_agent.hint': '停止一个子代理当前正在执行的回合。',
      'tool.workflow.label': '运行工作流',
      'tool.workflow.hint': '用 JavaScript 编排大量子代理任务。',
      'tool.cordis_inspect.label': '检查运行时 API',
      'tool.cordis_inspect.hint': '只读查询 DSH 的 Host、Client、配置与工具契约。',
      'tool.plugin_manager.label': '管理插件',
      'tool.plugin_manager.hint': '安装、启用、停用或移除当前配置的插件包。',
    }

    const en = {
      summary: 'Create persistent Agent modes and choose exactly which tools each mode can use.',
      heading: 'Agent mode studio',
      intro: 'Build focused Agent modes for different kinds of work. Tools you turn off are left out of that mode\'s tool list and tool guidance, so lean modes use less context.',
      newMode: 'New mode',
      loading: 'Loading modes…',
      loadFailed: 'Could not load Agent modes',
      retry: 'Retry',
      emptyTitle: 'No custom modes yet',
      emptyBody: 'Create a mode and select only the tools it needs. Once saved, it appears in the Agent mode picker.',
      emptyAction: 'Create your first mode',
      toolsEnabled: '{selected} of {total} tools enabled',
      edit: 'Edit',
      delete: 'Delete',
      deleteTitle: 'Delete mode “{name}”?',
      deleteBody: 'Sessions already using this mode keep their current revision until they end. New sessions will no longer see it. The saved definition is removed.',
      cancel: 'Cancel',
      dismiss: 'Dismiss',
      confirmDelete: 'Delete mode',
      deleting: 'Deleting…',
      createdNotice: 'Mode “{name}” was created. It is now available in the Agent mode picker.',
      updatedNotice: 'Mode “{name}” was updated. New sessions and newly selected blank sessions use the new tool selection.',
      deletedNotice: 'Mode “{name}” was deleted.',
      defaultResetNotice: 'The previous default mode “{from}” was unavailable, so the default was switched to “{to}”.',
      editorCreateTitle: 'New Agent mode',
      editorEditTitle: 'Edit Agent mode',
      editorIntro: 'The model receives only the tools you select. Tailor the instructions and toolset to one kind of work; after saving, the mode is immediately available in the mode picker.',
      backToList: 'Back to modes',
      nameLabel: 'Name (required)',
      namePlaceholder: 'e.g. Read-only research',
      nameHint: 'Up to 60 characters. Shown in the Agent mode picker. A unique ID is generated when you save.',
      nameHintEdit: 'Up to 60 characters. Shown in the Agent mode picker. Mode ID: {id}',
      descriptionLabel: 'Description (optional)',
      descriptionPlaceholder: 'What is this mode for?',
      descriptionHint: 'Up to 240 characters. Shown below the mode name.',
      instructionsLabel: 'Mode instructions (optional)',
      instructionsPlaceholder: 'Add system instructions for this mode. Leave empty to use the default coding-agent persona.',
      instructionsHint: 'Up to 4000 characters. Do not use double-brace template variables here.',
      toolsLabel: 'Tools',
      toolsHelp: 'Disabled tools are not declared to the model. When every tool in a pack is off, that pack is not loaded at all. Tools another plugin injects directly into an Agent, such as cua_run_code with Computer Use enabled, are outside this list\'s control.',
      recommended: 'Use recommended',
      selectAll: 'Select all',
      clearAll: 'Clear',
      selectedCounter: '{selected} of {total} selected',
      saveCreate: 'Create mode',
      saveEdit: 'Save changes',
      saving: 'Saving…',
      requiredName: 'Please enter a mode name.',
      instructionsBraces: 'Mode instructions cannot contain double braces ({{…}}). Remove them and try again.',
      genericError: 'Something went wrong. Please try again.',
      discardConfirm: 'Discard unsaved changes?',
      'error.network': 'Could not reach the Host service. Check that DSH is running and try again.',
      'error.unreadable_response': 'The Host returned an unreadable response. Please try again.',
      'error.name_required': 'Please enter a mode name.',
      'error.name_too_long': 'Mode names can be at most 60 characters.',
      'error.description_too_long': 'Descriptions can be at most 240 characters.',
      'error.instructions_too_long': 'Instructions can be at most 4000 characters.',
      'error.instructions_template_syntax': 'Mode instructions cannot contain double braces ({{…}}). Remove them and try again.',
      'error.tools_required': 'The tool list is invalid. Refresh and try again.',
      'error.invalid_tool': 'A selected tool is invalid. Refresh and try again.',
      'error.unknown_tool': 'A selected tool is not available right now. Refresh and try again.',
      'error.duplicate_name': 'An Agent mode with this name already exists. Choose another name.',
      'error.not_found': 'That Agent mode no longer exists. Refresh the list.',
      'error.preset_failed': 'The mode could not be activated: {message}',
      'error.id_generation_failed': 'Could not generate a unique mode id. Please try again.',
      'error.invalid_json': 'The request was not valid. Please try again.',
      'error.operation_failed': 'Something went wrong. Please try again.',
      activationFailed: 'The mode failed to activate: {message}',
      runtimeInspectFailed: 'Could not read this mode\'s tool list: {message}',
      storedWarning: 'Saved data warning: {message}',
      footer: 'Modes are stored in the plugin\'s local modes.json file and compaction settings in compaction.json (inherited from the host until customized); both reload automatically when DSH restarts. Edits affect sessions created or switched afterward; sessions already running keep the revision they started with.',
      hostToolFallback: 'A tool registered by the Host or another plugin.',
      compactionTitle: 'Long-conversation compaction',
      compactionIntro: 'Adjust the compaction policy used by custom modes created by this plugin. It inherits the host settings by default; saving overrides them only for these custom modes, not built-in modes.',
      compactionOpen: 'Adjust compaction',
      compactionCurrentSource: 'Current source: {source}',
      'compactionSource.plugin': 'Plugin override',
      'compactionSource.host': 'Inherits host',
      'compactionSource.default': 'Library defaults',
      compactionThresholdShort: 'Threshold',
      compactionHeadroomShort: 'Headroom',
      compactionMaxTokensShort: 'Summary cap',
      compactionRetentionShort: 'Retain',
      compactionAutoShort: 'Auto compaction',
      compactionSummaryModelShort: 'Summary model',
      compactionOn: 'On',
      compactionOff: 'Off',
      compactionInheritModel: 'Follow conversation model',
      compactionRetainTokensValue: '{value} tokens',
      compactionRetainRatioValue: 'ratio {value}',
      compactionLoadWarning: 'Saved compaction settings could not be loaded: {message}',
      compactionEditorTitle: 'Compaction settings',
      compactionEditorIntro: 'Choose when custom modes compact long conversations, how much recent context stays verbatim, and which model writes summaries. Saving reloads all custom modes; sessions already running keep their current revision.',
      compactionSectionTrigger: 'Trigger and budgets',
      compactionSectionTriggerDesc: 'Decide when compaction starts and how many tokens to reserve for routed output and summaries.',
      compactionAutoLabel: 'Enable automatic compaction (auto)',
      compactionAutoHint: 'When off, step-boundary pressure compaction and overflow recovery are disabled; /compact remains available manually.',
      compactionThresholdLabel: 'Trigger threshold ratio (thresholdRatio)',
      compactionThresholdHint: 'Between 0 (exclusive) and 1 (inclusive); defaults to 0.8. Threshold tokens = min(window × ratio, window − output reservation − headroomTokens).',
      compactionHeadroomLabel: 'Extra pressure headroom (headroomTokens)',
      compactionHeadroomHint: 'Non-negative integer tokens; defaults to 65536. Extra room kept beyond the routed output reservation.',
      compactionMaxTokensLabel: 'Summary output cap (maxTokens)',
      compactionMaxTokensHint: 'Positive integer tokens; defaults to headroomTokens. Caps each summarization request output, including provider-counted reasoning tokens.',
      compactionSectionRetention: 'Recent context retention',
      compactionSectionRetentionDesc: 'Budget of recent conversation kept verbatim during compaction; choose either a ratio or a fixed token count.',
      compactionRetainModeLabel: 'Retention mode',
      compactionRetainModeRatio: 'Fraction of context (retainRatio)',
      compactionRetainModeTokens: 'Fixed token budget (retainTokens)',
      compactionRetainRatioLabel: 'Retention ratio (retainRatio)',
      compactionRetainRatioHint: 'Between 0 (exclusive) and 1 (inclusive); defaults to 0.16 and must be less than the resolved threshold ratio.',
      compactionRetainTokensLabel: 'Retention tokens (retainTokens)',
      compactionRetainTokensHint: 'Non-negative integer. At runtime it must stay below the model\'s resolved threshold.',
      compactionSectionSummary: 'Summarization model',
      compactionSectionSummaryDesc: 'Set both provider and model to use a dedicated summarizer; leave both empty to follow the model that produced the latest assistant message.',
      compactionProviderLabel: 'Summarization provider (summarizationProvider)',
      compactionProviderPlaceholder: 'Leave empty to follow the conversation model',
      compactionModelLabel: 'Summarization model (summarizationModel)',
      compactionModelPlaceholder: 'Leave empty to follow the conversation model',
      compactionFallbackShort: 'Summary fallbacks',
      compactionFallbackNone: 'Not configured',
      compactionSectionFallback: 'Summary fallback chain',
      compactionSectionFallbackDesc: 'If the primary summarization model fails and the request was not cancelled, try these backup routes in order inside the same summarization call; the outer compaction transaction still sees one call. Leave empty to disable.',
      compactionFallbackTitle: 'Fallback model {index}',
      compactionFallbackProviderPlaceholder: 'Fallback provider (leave empty to omit)',
      compactionFallbackModelPlaceholder: 'Fallback model (leave empty to omit)',
      compactionFallbackHint: 'Up to 2 fallback models. Provider and model must be filled in together, must not duplicate the primary summarization model or each other, and are not used after cancellation.',
      compactionErrFallbackPair: 'A fallback provider and model must both be filled in or both be left empty.',
      compactionErrFallbackDuplicate: 'Fallback models must not duplicate the primary summarization model or each other.',
      compactionSectionPreview: 'Trigger preview',
      compactionSectionPreviewDesc: 'Enter a context window and request output reservation to preview the message budget, trigger point, and verbatim retention with the official formula. This is local-only and is not saved.',
      compactionPreviewWindowLabel: 'Context window (tokens)',
      compactionPreviewReserveLabel: 'Request output reservation (tokens)',
      compactionPreviewMessageBudget: 'Message budget',
      compactionPreviewRatioLimit: 'Ratio limit',
      compactionPreviewPressureLimit: 'Headroom limit',
      compactionPreviewThreshold: 'Trigger point',
      compactionPreviewRetain: 'Verbatim retention',
      compactionPreviewBoundByRatio: 'Trigger is limited by the threshold ratio',
      compactionPreviewBoundByHeadroom: 'Trigger is limited by the extra headroom',
      compactionPreviewInvalidWindow: 'Enter a positive integer context window.',
      compactionPreviewInvalidReserve: 'Request output reservation must be a non-negative integer.',
      compactionPreviewNoBudget: 'The output reservation fills the context window, leaving no message budget.',
      compactionPreviewNoPressure: 'No pressure budget remains after headroom; lower the headroom or output reservation.',
      compactionPreviewRetainTooLarge: 'Verbatim retention is not below the trigger point; the route would reject this policy.',
      compactionSectionRetries: 'Retries and recovery',
      compactionCompactionRetriesLabel: 'Extra compaction retries (compactionRetries)',
      compactionCompactionRetriesHint: 'Non-negative integer; defaults to 1. Extra attempts when pressure remains above threshold after the first compaction.',
      compactionMaxOverflowRetriesLabel: 'Overflow recovery retries (maxOverflowRetries)',
      compactionMaxOverflowRetriesHint: 'Non-negative integer; defaults to 1. Set to 0 to disable context-overflow recovery only.',
      compactionAdvancedTitle: 'Per-model overrides (modelPolicies, advanced)',
      compactionAdvancedDesc: 'Optional JSON array. Each entry matches an exact provider/model route and overrides any policy fields above; leave empty or [] for no per-model overrides.',
      compactionPoliciesLabel: 'modelPolicies JSON',
      compactionPoliciesPlaceholder: '[\n  { "provider": "your-provider", "model": "your-model", "thresholdRatio": 0.7 }\n]',
      compactionPoliciesHint: 'Supported fields: provider, model, thresholdRatio, headroomTokens, retainRatio / retainTokens, maxTokens, summarizationProvider / summarizationModel, compactionRetries, maxOverflowRetries. provider and model are required and each pair must be unique.',
      compactionReset: 'Use host settings',
      compactionResetConfirm: 'Restore host compaction settings and clear the plugin override?',
      compactionSave: 'Save compaction settings',
      compactionSavedNotice: 'Compaction settings were saved and applied to all custom modes.',
      compactionResetNotice: 'Host compaction settings were restored (or library defaults when the host declares none).',
      compactionErrThreshold: 'The trigger threshold ratio must be a number in (0, 1].',
      compactionErrHeadroom: 'Extra pressure headroom must be a non-negative integer.',
      compactionErrMaxTokens: 'The summary output cap must be a positive integer.',
      compactionErrRetainRatio: 'The retention ratio must be a number in (0, 1].',
      compactionErrRetainLessThanThreshold: 'The retention ratio must be less than the trigger threshold ratio.',
      compactionErrRetainTokens: 'Retention tokens must be a non-negative integer.',
      compactionErrPair: 'Summarization provider and model must both be filled in or both be empty.',
      compactionErrRetries: 'Retry counts must be non-negative integers.',
      compactionErrPoliciesJson: 'Per-model overrides must be valid JSON.',
      compactionErrPoliciesArray: 'Per-model overrides must be a JSON array.',
      'error.invalid_compaction': 'Compaction settings are invalid: {message}',
      compactionThresholdHintV2: 'Between 0 (exclusive) and 1 (inclusive); defaults to 0.9. Threshold tokens = min(window × ratio, window − headroomTokens); DSH 0.4 pressure no longer subtracts the output reservation.',
      compactionHeadroomHintV2: 'Non-negative integer tokens; defaults to 32768. Pressure headroom subtracted directly from the context window, independent of the output reservation.',
      compactionMaxTokensHintV2: 'Positive integer tokens. Follows headroomTokens when unset, or defaults to 65536 when neither is set. Caps each summarization request output, including provider-counted reasoning tokens.',
      compactionMinSummaryTokensLabel: 'Minimum summary output (minSummaryTokens)',
      compactionMinSummaryTokensHint: 'Positive integer; defaults to min(16384, maxTokens). Without a dedicated summarization model, enough output room must remain beyond the trigger point for this many tokens.',
      compactionMinSummaryTokensErr: 'Minimum summary output must be a positive integer no greater than the summary output cap.',
      compactionSectionRetentionDescV2: 'DSH 0.4 offers two recent-context strategies: with retainTail on, keep the conversation tail verbatim; with it off, quote mode caps recent dialogue with the quote settings.',
      compactionRetainTailLabel: 'Keep conversation tail verbatim (retainTail)',
      compactionRetainTailHint: 'Off by default. When on, retainRatio / retainTokens keep recent messages verbatim; when off, the quote mode below applies.',
      compactionRetainRatioHintV2: 'Between 0 (exclusive) and 1 (inclusive); defaults to 0.16. Used only when retainTail is on and must be less than the threshold ratio; scaled from window − output reservation.',
      compactionRetainTokensHintV2: 'Non-negative integer. Used only when retainTail is on; at runtime it must stay below the trigger point.',
      compactionQuoteRatioLabel: 'Quote window fraction (quoteRatio)',
      compactionQuoteRatioHint: 'Between 0 (exclusive) and 1 (inclusive); defaults to 0.16. With retainTail off, the quote cap is the smaller of quoteTokens and floor(window × ratio).',
      compactionQuoteTokensLabel: 'Quote token cap (quoteTokens)',
      compactionQuoteTokensHint: 'Non-negative integer; defaults to 32768. Caps the absolute recent dialogue quoted in a compaction checkpoint.',
      compactionQuoteBeforeSummaryLabel: 'Quote recent dialogue before summarizing (quoteBeforeSummary)',
      compactionQuoteBeforeSummaryHint: 'Off by default. When on, the capped recent dialogue is included in the summary input before summarizing.',
      compactionIncludeFailedToolCallsLabel: 'Include failed tool calls in recent quotes (includeFailedToolCalls)',
      compactionIncludeFailedToolCallsHint: 'Off by default. When on, failed tool calls are also included in the recent dialogue quote and summary input.',
      compactionQuoteModeValue: 'Quote mode (cap {tokens} tokens, ratio {ratio})',
      compactionSectionPreviewDescV2: 'Enter a context window and request output reservation to preview the DSH 0.4 formula: pressure subtracts only headroom; with retainTail off the quote cap is shown, with it on verbatim retention is shown; without a dedicated summarization model summary output capacity is checked too. This is local-only and is not saved.',
      compactionPreviewQuote: 'Recent quote cap',
      compactionPreviewSummaryCap: 'Summary output capacity',
      compactionPreviewNoPressureV2: 'No pressure budget remains after headroom; lower the headroom.',
      compactionPreviewSummaryTooSmall: 'Without a dedicated summarization model, the summary output capacity beyond the trigger point is below minSummaryTokens; the route would reject this policy.',
      compactionMaxPressureFailuresLabel: 'Pressure failure limit (maxPressureFailures)',
      compactionMaxPressureFailuresHint: 'Positive integer; defaults to 3. Automatic retries stop after this many consecutive pressure compaction failures.',
      compactionMaxPressureFailuresErr: 'The pressure failure limit must be a positive integer.',
      compactionMaxSummaryOmissionsLabel: 'Summary omission limit (maxSummaryOmissions)',
      compactionMaxSummaryOmissionsHint: 'Non-negative integer; defaults to 3. Caps how many content spans the summary may omit.',
      compactionMaxSummaryOmissionsErr: 'The summary omission limit must be a non-negative integer.',
      compactionLimitThresholdLabel: 'Tool result prune threshold chars (summaryToolResultLimits.thresholdChars)',
      compactionLimitThresholdHint: 'Positive integer; defaults to 2048. headChars + 39 (prune marker) + tailChars must not exceed this value.',
      compactionLimitHeadLabel: 'Prune kept head chars (headChars)',
      compactionLimitHeadHint: 'Non-negative integer; defaults to 1536.',
      compactionLimitTailLabel: 'Prune kept tail chars (tailChars)',
      compactionLimitTailHint: 'Non-negative integer; defaults to 448.',
      compactionErrQuoteRatio: 'The quote ratio must be a number in (0, 1].',
      compactionErrQuoteTokens: 'The quote token cap must be a non-negative integer.',
      compactionErrToolLimits: 'summaryToolResultLimits fields must be integers of the required kind.',
      compactionErrToolLimitsFit: 'headChars + 39 (prune marker) + tailChars must not exceed thresholdChars.',
      compactionPoliciesHintV2: 'Supported fields: provider, model, thresholdRatio, headroomTokens, retainTail, retainRatio / retainTokens, quoteRatio, quoteTokens, quoteBeforeSummary, includeFailedToolCalls, maxTokens, minSummaryTokens, maxSummaryOmissions, summaryToolResultLimits, maxPressureFailures, summarizationProvider / summarizationModel, maxOverflowRetries. provider and model are required and each pair must be unique.',
      'group.files.title': 'Files',
      'group.files.desc': 'Read, create, edit, and patch workspace files.',
      'group.search.title': 'Search',
      'group.search.desc': 'Find code and files by path or content.',
      'group.shell.title': 'Terminal',
      'group.shell.desc': 'Run commands and start background jobs when needed. Windows uses pwsh; other platforms use bash.',
      'group.jobs.title': 'Background jobs',
      'group.jobs.desc': 'Read, list, and stop background jobs started by commands.',
      'group.web.title': 'Web',
      'group.web.desc': 'Search the web and fetch page content.',
      'group.planning.title': 'Planning and goals',
      'group.planning.desc': 'Maintain a task list and a durable goal for long-running work.',
      'group.interaction.title': 'Interaction and delivery',
      'group.interaction.desc': 'Ask the user to choose or confirm, and declare final files as deliverables.',
      'group.schedule.title': 'Scheduled tasks',
      'group.schedule.desc': 'Create and manage reminders or tasks that run at chosen times.',
      'group.skills.title': 'Skills',
      'group.skills.desc': 'Discover and load workspace or user skills.',
      'group.delegation.title': 'Subagents and workflows',
      'group.delegation.desc': 'Delegate independent work to subagents or orchestrate multi-agent workflows. You can select a single tool; the rest of the pack is hidden.',
      'group.developer.title': 'Development and plugins',
      'group.developer.desc': 'Inspect DSH runtime APIs and manage installed plugins.',
      'group.host.title': 'Host and other plugins',
      'group.host.desc': 'Tools registered globally by the Host or other plugins. Unchecked extras are hidden from this mode too.',
      'group.host.count': '{selected} of {total} selected',
      'tool.read.label': 'Read files',
      'tool.read.hint': 'Read workspace text files with line numbers.',
      'tool.read_image.label': 'Read images',
      'tool.read_image.hint': 'Let the model view PNG, JPEG, WebP, or GIF images.',
      'tool.write.label': 'Write files',
      'tool.write.hint': 'Create or fully replace a text file.',
      'tool.edit.label': 'Edit files',
      'tool.edit.hint': 'Change an existing file with a literal replacement.',
      'tool.apply_patch.label': 'Apply patches',
      'tool.apply_patch.hint': 'Add, update, delete, or move several files in one call.',
      'tool.glob.label': 'Find files',
      'tool.glob.hint': 'Find workspace files by path pattern.',
      'tool.grep.label': 'Search contents',
      'tool.grep.hint': 'Search file contents with a regular expression.',
      'tool.pwsh.label': 'Run PowerShell',
      'tool.pwsh.hint': 'Run PowerShell commands, optionally in the background.',
      'tool.bash.label': 'Run shell commands',
      'tool.bash.hint': 'Run Bash commands, optionally in the background.',
      'tool.job_output.label': 'Read job output',
      'tool.job_output.hint': 'Read output from a background job or wait for it to finish.',
      'tool.job_list.label': 'List background jobs',
      'tool.job_list.hint': 'See this Agent\'s background jobs and their status.',
      'tool.job_kill.label': 'Stop background jobs',
      'tool.job_kill.hint': 'Request cancellation of a running background job.',
      'tool.web_search.label': 'Search the web',
      'tool.web_search.hint': 'Search for current information and return source links.',
      'tool.web_fetch.label': 'Fetch web pages',
      'tool.web_fetch.hint': 'Read the main text of a specific URL.',
      'tool.todo_write.label': 'Update todo list',
      'tool.todo_write.hint': 'Create or update the todo list for this session.',
      'tool.get_goal.label': 'Read goal',
      'tool.get_goal.hint': 'Read this session\'s persistent goal and revision.',
      'tool.create_goal.label': 'Create goal',
      'tool.create_goal.hint': 'Infer and create a long-running goal from a direct human request.',
      'tool.update_goal.label': 'Update goal',
      'tool.update_goal.hint': 'Edit, pause, resume, or complete the current goal.',
      'tool.ask_user_question.label': 'Ask the user',
      'tool.ask_user_question.hint': 'Ask for a choice or missing information when a user decision is needed.',
      'tool.present.label': 'Present files',
      'tool.present.hint': 'Declare finished files as deliverables the user can open.',
      'tool.schedule_create.label': 'Create scheduled task',
      'tool.schedule_create.hint': 'Schedule a message with a one-time or repeating rule.',
      'tool.schedule_list.label': 'List scheduled tasks',
      'tool.schedule_list.hint': 'See scheduled tasks in this DSH installation.',
      'tool.schedule_view.label': 'View scheduled task',
      'tool.schedule_view.hint': 'Read all settings of one scheduled task.',
      'tool.schedule_edit.label': 'Edit scheduled task',
      'tool.schedule_edit.hint': 'Update, pause, resume, or delete a scheduled task.',
      'tool.skill.label': 'Load skills',
      'tool.skill.hint': 'Load the full instructions of a skill from the session catalog.',
      'tool.subagent.label': 'Start a subagent',
      'tool.subagent.hint': 'Delegate independent work to a fresh child with its own context.',
      'tool.subagent_fork.label': 'Fork-context subagent',
      'tool.subagent_fork.hint': 'Give a child the completed conversation so far and let it continue independently.',
      'tool.list_subagent_models.label': 'List subagent models',
      'tool.list_subagent_models.hint': 'See which models and reasoning efforts children may use.',
      'tool.send_message.label': 'Message an agent',
      'tool.send_message.hint': 'Send a message to another agent in the same tree.',
      'tool.list_agents.label': 'List agent tree',
      'tool.list_agents.hint': 'See the current agent tree and each agent\'s status.',
      'tool.wait_agent.label': 'Wait for agent input',
      'tool.wait_agent.hint': 'Wait for a child completion notice or message.',
      'tool.interrupt_agent.label': 'Interrupt a subagent',
      'tool.interrupt_agent.hint': 'Stop a child\'s current turn while keeping the child available.',
      'tool.workflow.label': 'Run a workflow',
      'tool.workflow.hint': 'Orchestrate many subagent tasks from a JavaScript script.',
      'tool.cordis_inspect.label': 'Inspect runtime APIs',
      'tool.cordis_inspect.hint': 'Read Host, Client, config, and tool contracts from the running Harness.',
      'tool.plugin_manager.label': 'Manage plugins',
      'tool.plugin_manager.hint': 'Install, enable, disable, or remove bundles in this profile.',
    }

    const CSS = [
      '.dms-root { box-sizing: border-box; width: 100%; min-width: 0; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.5; }',
      '.dms-root *, .dms-root *::before, .dms-root *::after { box-sizing: border-box; }',
      '.dms-root code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }',
      '.dms-stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }',
      '.dms-summary { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.5; }',
      '.dms-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }',
      '.dms-header-copy { min-width: 0; flex: 1 1 320px; }',
      '.dms-header-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }',
      '.dms-title { margin: 0 0 6px; font-size: 20px; line-height: 1.3; font-weight: 650; letter-spacing: -0.01em; }',
      '.dms-intro { margin: 0; max-width: 76ch; color: var(--dsw-alias-label-secondary); font-size: 13.5px; }',
      '.dms-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 500; line-height: 1.2; cursor: pointer; white-space: nowrap; transition: background .12s ease, border-color .12s ease, opacity .12s ease; }',
      '.dms-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }',
      '.dms-btn:focus-visible, .dms-input:focus-visible, .dms-checkbox:focus-visible, .dms-back:focus-visible, .dms-linkbtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dms-btn:disabled { opacity: .55; cursor: default; }',
      '.dms-btn-primary { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font-weight: 600; }',
      '.dms-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 21%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-brand-primary); }',
      '.dms-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l1)); }',
      '.dms-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, var(--dsw-alias-bg-layer-1)); border-color: var(--dsw-alias-state-error-primary); }',
      '.dms-btn svg { flex: none; }',
      '.dms-back { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; padding: 2px 0; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; cursor: pointer; }',
      '.dms-back:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }',
      '.dms-back:disabled { opacity: .5; cursor: default; }',
      '.dms-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); padding: 16px; min-width: 0; }',
      '.dms-modes { display: flex; flex-direction: column; gap: 12px; }',
      '.dms-mode:hover { border-color: var(--dsw-alias-border-l2); }',
      '.dms-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }',
      '.dms-card-title { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 650; overflow-wrap: anywhere; }',
      '.dms-id { display: inline-block; padding: 1px 6px; border-radius: 6px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }',
      '.dms-card-desc { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; overflow-wrap: anywhere; }',
      '.dms-meta { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }',
      '.dms-toolrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 12px; }',
      '.dms-chip { padding: 1px 6px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 11.5px; line-height: 1.6; }',
      '.dms-chip-more { border-style: dashed; color: var(--dsw-alias-label-secondary); background: transparent; }',
      '.dms-card-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }',
      '.dms-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 128px; padding: 22px 16px; text-align: center; }',
      '.dms-state-title { margin: 0; font-size: 15px; font-weight: 650; }',
      '.dms-state-body { margin: 0 0 6px; max-width: 56ch; color: var(--dsw-alias-label-secondary); font-size: 13px; }',
      '.dms-notice { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid; border-radius: 10px; font-size: 13px; overflow-wrap: anywhere; }',
      '.dms-notice-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1)); }',
      '.dms-notice-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 50%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1)); }',
      '.dms-notice-warn { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 50%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, var(--dsw-alias-bg-layer-1)); }',
      '.dms-notice-text { min-width: 0; white-space: pre-wrap; }',
      '.dms-diagnostic { margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); font-size: 12.5px; white-space: pre-wrap; overflow-wrap: anywhere; }',
      '.dms-confirm { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }',
      '.dms-confirm-title { margin: 0 0 4px; font-size: 15px; font-weight: 650; overflow-wrap: anywhere; }',
      '.dms-confirm-body { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; }',
      '.dms-confirm-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 12px; }',
      '.dms-loadbar { position: relative; height: 2px; width: 100%; max-width: 220px; overflow: hidden; border-radius: 2px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-bg-layer-1)); }',
      '.dms-loadbar::after { content: ""; position: absolute; inset: 0 auto 0 0; width: 38%; border-radius: 2px; background: var(--dsw-alias-brand-primary); animation: dms-slide 1.1s ease-in-out infinite; }',
      '@keyframes dms-slide { from { transform: translateX(-110%); } to { transform: translateX(310%); } }',
      '@media (prefers-reduced-motion: reduce) { .dms-loadbar::after { animation: none; width: 100%; } .dms-btn, .dms-checkbox, .dms-tool { transition: none; } }',
      '.dms-editor { display: flex; flex-direction: column; gap: 16px; }',
      '.dms-editor-head { display: flex; flex-direction: column; gap: 4px; }',
      '.dms-editor-title { margin: 0; font-size: 19px; font-weight: 650; line-height: 1.35; }',
      '.dms-editor-intro { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; }',
      '.dms-form { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; border: 0; min-width: 0; }',
      '.dms-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }',
      '.dms-label { font-size: 13px; font-weight: 600; }',
      '.dms-input { width: 100%; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 8px 10px; font: inherit; font-size: 13.5px; line-height: 1.5; }',
      '.dms-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .78; }',
      '.dms-input:hover { border-color: var(--dsw-alias-border-l2); }',
      '.dms-input:disabled { opacity: .62; cursor: default; }',
      '.dms-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary); }',
      '.dms-textarea { min-height: 108px; resize: vertical; }',
      '.dms-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }',
      '.dms-field-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 12.5px; line-height: 1.45; overflow-wrap: anywhere; }',
      '.dms-tools { display: flex; flex-direction: column; gap: 10px; padding-top: 16px; border-top: 1px solid var(--dsw-alias-border-l1); min-width: 0; }',
      '.dms-tools-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 12px; }',
      '.dms-tools-title { margin: 0; font-size: 15px; font-weight: 650; }',
      '.dms-tools-count { color: var(--dsw-alias-label-secondary); font-size: 12.5px; font-variant-numeric: tabular-nums; }',
      '.dms-tools-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }',
      '.dms-linkbtn { padding: 2px 4px; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12.5px; font-weight: 550; cursor: pointer; }',
      '.dms-linkbtn:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 2px; }',
      '.dms-linkbtn:disabled { opacity: .5; cursor: default; }',
      '.dms-groups { display: flex; flex-direction: column; gap: 10px; }',
      '.dms-group { min-width: 0; margin: 0; padding: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }',
      '.dms-group-legend { width: 100%; padding: 0; margin-bottom: 9px; }',
      '.dms-group-title { display: block; font-size: 13.5px; font-weight: 650; line-height: 1.4; color: var(--dsw-alias-label-primary); }',
      '.dms-group-desc { display: block; margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; }',
      '.dms-host-extras { min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }',
      '.dms-host-summary { display: block; padding: 12px; cursor: pointer; border-radius: 10px; }',
      '.dms-host-summary:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-2)); }',
      '.dms-host-summary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dms-host-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }',
      '.dms-host-count { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }',
      '.dms-host-body { padding: 0 12px 12px; }',
      '.dms-group-inner { border: 0; border-top: 1px solid var(--dsw-alias-border-l1); border-radius: 0; background: transparent; padding: 10px 0 0; }',
      '.dms-tool-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(228px, 1fr)); gap: 6px; }',
      '.dms-tool { display: flex; align-items: flex-start; gap: 9px; min-width: 0; padding: 8px 9px; border: 1px solid transparent; border-radius: 8px; cursor: pointer; transition: background .12s ease, border-color .12s ease; }',
      '.dms-tool:hover { background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l1); }',
      '.dms-tool--on { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-2)); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1)); }',
      '.dms-tool--on:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-2)); }',
      '.dms-checkbox { flex: none; width: 16px; height: 16px; margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }',
      '.dms-checkbox:disabled { cursor: default; }',
      '.dms-tool-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }',
      '.dms-tool-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 7px; }',
      '.dms-tool-label { font-size: 13px; font-weight: 550; line-height: 1.4; overflow-wrap: anywhere; }',
      '.dms-tool-code { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; overflow-wrap: anywhere; }',
      '.dms-tool-hint { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.42; overflow-wrap: anywhere; }',
      '.dms-editor-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; padding-top: 16px; border-top: 1px solid var(--dsw-alias-border-l1); }',
      '.dms-editor-actions .dms-btn-reset { margin-right: auto; }',
      '.dms-compaction-heading { min-width: 0; }',
      '.dms-badge { display: inline-flex; align-items: center; padding: 2px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.6; white-space: nowrap; }',
      '.dms-badge-plugin { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); }',
      '.dms-metrics { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }',
      '.dms-metric { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 4px; min-width: 0; overflow-wrap: anywhere; }',
      '.dms-metric-label { font-size: 12px; }',
      '.dms-metric-value { color: var(--dsw-alias-label-primary); font-weight: 550; font-variant-numeric: tabular-nums; }',
      '.dms-preview { margin-top: 10px; padding: 10px 12px; border: 1px dashed var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); min-width: 0; }',
      '.dms-preview .dms-metrics { margin-top: 0; }',
      '.dms-preview .dms-notice { margin-top: 8px; }',
      '.dms-fallback-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }',
      '.dms-preview-note { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; }',
      '.dms-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; min-width: 0; }',
      '.dms-field-wide { grid-column: 1 / -1; }',
      '.dms-checkrow { display: inline-flex; align-items: flex-start; gap: 8px; cursor: pointer; }',
      '.dms-checkrow .dms-checkbox { margin-top: 2px; }',
      '.dms-checkcopy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }',
      '.dms-editor-error { margin: 0; }',
      '.dms-footer { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }',
      '@media (max-width: 560px) { .dms-header { gap: 10px; } .dms-title { font-size: 18px; } .dms-card { padding: 13px; } .dms-group { padding: 10px; } .dms-tool-grid { grid-template-columns: 1fr; } .dms-card-actions { justify-content: flex-start; } .dms-editor-actions { justify-content: stretch; } .dms-editor-actions .dms-btn { flex: 1 1 130px; } }',
    ].join('\n')

    function SlidersIcon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 5h14M3 10h14M3 15h14', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
        h('circle', { cx: 7.4, cy: 5, r: 2.1, fill: 'currentColor' }),
        h('circle', { cx: 13, cy: 10, r: 2.1, fill: 'currentColor' }),
        h('circle', { cx: 9.2, cy: 15, r: 2.1, fill: 'currentColor' }),
      )
    }

    function PlusIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M8 3v10M3 8h10', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
      )
    }

    async function apiCall(payload, signal) {
      let response
      try {
        response = await fetch(API_PATH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          credentials: 'same-origin',
          signal,
        })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        const failure = new Error('The Host API could not be reached. Check that DSH is running and try again.')
        failure.code = 'network'
        throw failure
      }
      let data
      try {
        data = await response.json()
      } catch {
        const failure = new Error('The Host returned an unreadable response (HTTP ' + response.status + ').')
        failure.code = 'unreadable_response'
        throw failure
      }
      if (!response.ok || !data || data.ok !== true) {
        const message = data && data.error && data.error.message ? data.error.message : 'The request failed (HTTP ' + response.status + ').'
        const error = new Error(message)
        if (data && data.error && data.error.code) error.code = data.error.code
        if (data && data.error && data.error.field) error.field = data.error.field
        throw error
      }
      return data
    }

    function localizeError(t, error) {
      if (error && typeof error.code === 'string') {
        const key = 'error.' + error.code
        const localized = t(key, { message: error.message || '' })
        if (localized !== key) return localized
      }
      return error && error.message ? error.message : t('genericError')
    }

    function Notice({ kind, text, onDismiss, t }) {
      const role = kind === 'success' ? 'status' : 'alert'
      return h('div', { className: 'dms-notice dms-notice-' + kind, role },
        h('span', { className: 'dms-notice-text' }, text),
        onDismiss ? h('button', { type: 'button', className: 'dms-linkbtn', onClick: onDismiss }, t('dismiss')) : null,
      )
    }

    function ModeCard({ mode, totalKnown, t, onEdit, onDelete, disabled }) {
      const selectedNames = mode.tools.filter(name => name !== 'run_code')
      const preview = selectedNames.slice(0, 8)
      const rest = selectedNames.length - preview.length
      return h('article', { className: 'dms-card dms-mode' },
        h('div', { className: 'dms-card-head' },
          h('h4', { className: 'dms-card-title' }, mode.name),
          h('code', { className: 'dms-id' }, mode.id),
        ),
        mode.description ? h('p', { className: 'dms-card-desc' }, mode.description) : null,
        mode.broken ? h('div', { className: 'dms-diagnostic dms-notice-error', role: 'alert' }, t('activationFailed', { message: mode.broken })) : null,
        mode.runtimeError ? h('div', { className: 'dms-diagnostic', role: 'alert' }, t('runtimeInspectFailed', { message: mode.runtimeError })) : null,
        h('div', { className: 'dms-toolrow' },
          h('span', { className: 'dms-meta' }, t('toolsEnabled', { selected: selectedNames.length, total: totalKnown })),
          preview.map(name => h('code', { className: 'dms-chip', key: name }, name)),
          rest > 0 ? h('span', { className: 'dms-chip dms-chip-more' }, '+' + rest) : null,
        ),
        h('div', { className: 'dms-card-actions' },
          h('button', { type: 'button', className: 'dms-btn', onClick: event => onEdit(mode, event), disabled }, t('edit')),
          h('button', { type: 'button', className: 'dms-btn dms-btn-danger', onClick: event => onDelete(mode, event), disabled }, t('delete')),
        ),
      )
    }

    function ToolOption({ name, selected, hint, label, onToggle, disabled }) {
      const id = 'dms-tool-' + name.replace(/[^a-zA-Z0-9_-]/g, '-')
      return h('label', { className: 'dms-tool' + (selected ? ' dms-tool--on' : ''), htmlFor: id },
        h('input', {
          id,
          type: 'checkbox',
          className: 'dms-checkbox',
          checked: selected,
          onChange: () => onToggle(name),
          disabled,
        }),
        h('span', { className: 'dms-tool-body' },
          h('span', { className: 'dms-tool-head' },
            h('span', { className: 'dms-tool-label' }, label),
            h('code', { className: 'dms-tool-code' }, name),
          ),
          h('span', { className: 'dms-tool-hint' }, hint),
        ),
      )
    }

    function ToolGroup({ id, title, description, names, extras, selected, onToggle, t, disabled, hideLegend }) {
      return h('fieldset', { className: 'dms-group' + (hideLegend ? ' dms-group-inner' : ''), 'aria-labelledby': 'dms-group-' + id },
        hideLegend ? null : h('legend', { className: 'dms-group-legend' },
          h('span', { className: 'dms-group-title', id: 'dms-group-' + id }, title),
          h('span', { className: 'dms-group-desc' }, description),
        ),
        h('div', { className: 'dms-tool-grid' },
          names.map(name => {
            const extra = extras ? extras.find(item => item.name === name) : undefined
            const label = extras ? name : t('tool.' + name + '.label')
            const hint = extras ? (extra && extra.description ? extra.description : t('hostToolFallback')) : t('tool.' + name + '.hint')
            return h(ToolOption, { key: name, name, selected: selected.has(name), hint, label, onToggle, disabled })
          }),
        ),
      )
    }

    function ModeEditor({ isNew, mode, state, t, onCancel, onSaved }) {
      const [name, setName] = useState(mode ? mode.name : '')
      const [description, setDescription] = useState(mode ? mode.description : '')
      const [instructions, setInstructions] = useState(mode ? mode.instructions : '')
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)
      const nameRef = useRef(null)
      const descRef = useRef(null)
      const instructionsRef = useRef(null)
      const ids = useId()
      const nameId = ids + '-name'
      const descId = ids + '-desc'
      const instructionsId = ids + '-instructions'

      const knownNames = useMemo(() => {
        const names = []
        const seen = new Set()
        for (const group of state.catalog) {
          for (const toolName of group.tools) {
            if (!seen.has(toolName)) { seen.add(toolName); names.push(toolName) }
          }
        }
        for (const extra of state.hostTools) {
          if (!seen.has(extra.name)) { seen.add(extra.name); names.push(extra.name) }
        }
        return names
      }, [state.catalog, state.hostTools])

      const initialTools = useMemo(
        () => (mode ? mode.tools : state.defaultTools).filter(toolName => knownNames.includes(toolName)),
        [mode, state.defaultTools, knownNames],
      )
      const [selected, setSelected] = useState(() => new Set(initialTools))

      useEffect(() => {
        if (nameRef.current) nameRef.current.focus()
      }, [])

      function toggle(toolName) {
        if (saving) return
        setSelected(previous => {
          const next = new Set(previous)
          if (next.has(toolName)) next.delete(toolName)
          else next.add(toolName)
          return next
        })
      }

      function replaceSelection(names) {
        if (saving) return
        setSelected(new Set(names))
      }

      function requestCancel() {
        if (saving) return
        const toolsChanged = selected.size !== initialTools.length || initialTools.some(toolName => !selected.has(toolName))
        const dirty = name !== (mode ? mode.name : '')
          || description !== (mode ? mode.description : '')
          || instructions !== (mode ? mode.instructions : '')
          || toolsChanged
        if (dirty && !window.confirm(t('discardConfirm'))) return
        onCancel()
      }

      async function submit(event) {
        event.preventDefault()
        if (saving) return
        const trimmed = name.trim()
        if (trimmed === '') {
          setError({ text: t('requiredName'), field: 'name' })
          if (nameRef.current) nameRef.current.focus()
          return
        }
        if (instructions.includes('{{')) {
          setError({ text: t('instructionsBraces'), field: 'instructions' })
          if (instructionsRef.current) instructionsRef.current.focus()
          return
        }
        setSaving(true)
        setError(null)
        try {
          const payload = {
            action: isNew ? 'create' : 'update',
            ...(isNew ? {} : { id: mode.id }),
            draft: {
              name: trimmed,
              description: description.trim(),
              instructions: instructions.trim(),
              tools: knownNames.filter(toolName => selected.has(toolName)),
            },
          }
          const data = await apiCall(payload)
          onSaved(data, isNew ? t('createdNotice', { name: trimmed }) : t('updatedNotice', { name: trimmed }))
        } catch (caught) {
          const field = caught && typeof caught.field === 'string' ? caught.field : undefined
          setError({ text: localizeError(t, caught), ...(field === undefined ? {} : { field }) })
          if (field === 'name') nameRef.current?.focus()
          else if (field === 'description') descRef.current?.focus()
          else if (field === 'instructions') instructionsRef.current?.focus()
          setSaving(false)
        }
      }

      const count = selected.size
      const total = knownNames.length

      return h('div', { className: 'dms-stack' },
        h('style', null, CSS),
        h('button', { type: 'button', className: 'dms-back', onClick: requestCancel, disabled: saving }, '← ', t('backToList')),
        h('section', { className: 'dms-card dms-editor', 'aria-labelledby': 'dms-editor-title' },
          h('div', { className: 'dms-editor-head' },
            h('h3', { className: 'dms-editor-title', id: 'dms-editor-title' }, isNew ? t('editorCreateTitle') : t('editorEditTitle')),
            h('p', { className: 'dms-editor-intro' }, t('editorIntro')),
          ),
          h('form', { className: 'dms-form', onSubmit: submit, noValidate: true },
            h('div', { className: 'dms-field' },
              h('label', { className: 'dms-label', htmlFor: nameId }, t('nameLabel')),
              h('input', {
                ref: nameRef,
                id: nameId,
                className: 'dms-input',
                type: 'text',
                value: name,
                onChange: event => setName(event.target.value),
                placeholder: t('namePlaceholder'),
                maxLength: 60,
                autoComplete: 'off',
                disabled: saving,
                'aria-required': true,
                'aria-invalid': error && error.field === 'name' ? true : undefined,
                'aria-describedby': error && error.field === 'name' ? nameId + '-error' : undefined,
              }),
              h('p', { className: 'dms-hint' }, isNew ? t('nameHint') : t('nameHintEdit', { id: mode.id })),
              error && error.field === 'name' ? h('p', { className: 'dms-field-error', id: nameId + '-error', role: 'alert' }, error.text) : null,
            ),
            h('div', { className: 'dms-field' },
              h('label', { className: 'dms-label', htmlFor: descId }, t('descriptionLabel')),
              h('input', {
                ref: descRef,
                id: descId,
                className: 'dms-input',
                type: 'text',
                value: description,
                onChange: event => setDescription(event.target.value),
                placeholder: t('descriptionPlaceholder'),
                maxLength: 240,
                autoComplete: 'off',
                disabled: saving,
                'aria-invalid': error && error.field === 'description' ? true : undefined,
                'aria-describedby': error && error.field === 'description' ? descId + '-error' : undefined,
              }),
              h('p', { className: 'dms-hint' }, t('descriptionHint')),
              error && error.field === 'description' ? h('p', { className: 'dms-field-error', id: descId + '-error', role: 'alert' }, error.text) : null,
            ),
            h('div', { className: 'dms-field' },
              h('label', { className: 'dms-label', htmlFor: instructionsId }, t('instructionsLabel')),
              h('textarea', {
                ref: instructionsRef,
                id: instructionsId,
                className: 'dms-input dms-textarea',
                value: instructions,
                onChange: event => setInstructions(event.target.value),
                placeholder: t('instructionsPlaceholder'),
                maxLength: 4000,
                rows: 4,
                disabled: saving,
                'aria-invalid': error && error.field === 'instructions' ? true : undefined,
                'aria-describedby': error && error.field === 'instructions' ? instructionsId + '-error' : undefined,
              }),
              h('p', { className: 'dms-hint' }, t('instructionsHint')),
              error && error.field === 'instructions' ? h('p', { className: 'dms-field-error', id: instructionsId + '-error', role: 'alert' }, error.text) : null,
            ),
            h('section', { className: 'dms-tools', 'aria-labelledby': 'dms-tools-title' },
              h('div', { className: 'dms-tools-head' },
                h('h4', { className: 'dms-tools-title', id: 'dms-tools-title' }, t('toolsLabel')),
                h('span', { className: 'dms-tools-count', 'aria-live': 'polite' }, t('selectedCounter', { selected: count, total })),
              ),
              h('div', { className: 'dms-tools-actions' },
                h('button', { type: 'button', className: 'dms-linkbtn', onClick: () => replaceSelection(state.defaultTools), disabled: saving }, t('recommended')),
                h('button', { type: 'button', className: 'dms-linkbtn', onClick: () => replaceSelection(knownNames), disabled: saving }, t('selectAll')),
                h('button', { type: 'button', className: 'dms-linkbtn', onClick: () => replaceSelection([]), disabled: saving }, t('clearAll')),
              ),
              h('p', { className: 'dms-hint' }, t('toolsHelp')),
              h('div', { className: 'dms-groups' },
                state.catalog.map(group => h(ToolGroup, {
                  key: group.id,
                  id: group.id,
                  title: t('group.' + group.id + '.title'),
                  description: t('group.' + group.id + '.desc'),
                  names: group.tools,
                  selected,
                  onToggle: toggle,
                  t,
                  disabled: saving,
                })),
                state.hostTools.length > 0 ? h('details', { key: 'host', className: 'dms-host-extras' },
                  h('summary', { className: 'dms-host-summary' },
                    h('span', { className: 'dms-host-heading' },
                      h('span', { className: 'dms-group-title', id: 'dms-group-host' }, t('group.host.title')),
                      h('span', { className: 'dms-host-count' }, t('group.host.count', {
                        selected: state.hostTools.filter(item => selected.has(item.name)).length,
                        total: state.hostTools.length,
                      })),
                    ),
                    h('span', { className: 'dms-group-desc' }, t('group.host.desc')),
                  ),
                  h('div', { className: 'dms-host-body' }, h(ToolGroup, {
                    id: 'host',
                    title: t('group.host.title'),
                    description: t('group.host.desc'),
                    names: state.hostTools.map(item => item.name),
                    extras: state.hostTools,
                    selected,
                    onToggle: toggle,
                    t,
                    disabled: saving,
                    hideLegend: true,
                  })),
                ) : null,
              ),
            ),
            error && (!error.field || error.field === 'tools') ? h(Notice, { kind: 'error', text: error.text }) : null,
            h('div', { className: 'dms-editor-actions' },
              h('button', { type: 'button', className: 'dms-btn', onClick: requestCancel, disabled: saving }, t('cancel')),
              h('button', { type: 'submit', className: 'dms-btn dms-btn-primary', disabled: saving }, saving ? t('saving') : (isNew ? t('saveCreate') : t('saveEdit'))),
            ),
          ),
        ),
      )
    }

    function formNumber(value) {
      const text = String(value).trim()
      if (text === '') return NaN
      const number = Number(text)
      return Number.isFinite(number) ? number : NaN
    }

    function compactionPreview(values) {
      const isV2 = values.schema === 'v2'
      const windowText = String(values.previewWindow ?? '').trim()
      const reserveText = String(values.previewReserve ?? '').trim()
      const windowValue = formNumber(windowText)
      const reserveValue = reserveText === '' ? 0 : formNumber(reserveText)
      if (windowText === '' || !Number.isInteger(windowValue) || windowValue <= 0) {
        return windowText === '' ? null : { kind: 'invalid', field: 'window' }
      }
      if (!Number.isInteger(reserveValue) || reserveValue < 0) {
        return { kind: 'invalid', field: 'reserve' }
      }
      const threshold = formNumber(values.thresholdRatio)
      const headroom = formNumber(values.headroomTokens)
      if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1 || !Number.isInteger(headroom) || headroom < 0) {
        return null
      }

      if (isV2) {
        const retainTail = values.retainTail === true
        let retainRatioValue
        let retainTokensValue
        let quoteRatioValue
        let quoteTokensValue
        if (retainTail) {
          if (values.retentionMode === 'ratio') {
            retainRatioValue = formNumber(values.retainRatio)
            if (!Number.isFinite(retainRatioValue) || retainRatioValue <= 0 || retainRatioValue > 1) return null
          } else {
            retainTokensValue = formNumber(values.retainTokens)
            if (!Number.isInteger(retainTokensValue) || retainTokensValue < 0) return null
          }
        } else {
          quoteRatioValue = formNumber(values.quoteRatio)
          quoteTokensValue = formNumber(values.quoteTokens)
          if (!Number.isFinite(quoteRatioValue) || quoteRatioValue <= 0 || quoteRatioValue > 1) return null
          if (!Number.isInteger(quoteTokensValue) || quoteTokensValue < 0) return null
        }
        const messageBudget = windowValue - reserveValue
        const pressureBudget = windowValue - headroom
        const ratioLimit = Math.floor(windowValue * threshold)
        const base = {
          kind: 'result',
          schema: 'v2',
          contextWindow: windowValue,
          reserved: reserveValue,
          messageBudget,
          pressureBudget,
          ratioLimit,
        }
        if (pressureBudget <= 0) return { ...base, error: 'pressure_budget' }
        const boundBy = windowValue * threshold <= pressureBudget ? 'ratio' : 'headroom'
        const trigger = Math.floor(Math.min(windowValue * threshold, pressureBudget))
        let summaryCap
        if (values.hasDedicatedSummary !== true) {
          const maxOutputValue = formNumber(values.maxTokens)
          const minSummaryValue = formNumber(values.minSummaryTokens)
          if (!Number.isInteger(maxOutputValue) || maxOutputValue <= 0) return null
          if (!Number.isInteger(minSummaryValue) || minSummaryValue <= 0) return null
          const room = windowValue - trigger
          summaryCap = Math.min(maxOutputValue, Math.floor(room - Math.min(32768, room / 4)))
        }
        const resultBase = { ...base, trigger, boundBy, ...(summaryCap === undefined ? {} : { summaryCap }) }
        if (summaryCap !== undefined && summaryCap < formNumber(values.minSummaryTokens)) {
          return { ...resultBase, error: 'summary_budget' }
        }
        if (retainTail) {
          let retain
          if (values.retentionMode === 'ratio') {
            if (messageBudget <= 0) return { ...resultBase, error: 'message_budget' }
            retain = Math.floor(messageBudget * retainRatioValue)
          } else {
            retain = retainTokensValue
          }
          if (retain >= trigger) return { ...resultBase, retain, error: 'retain_not_below_threshold' }
          return { ...resultBase, retain, error: null }
        }
        const quote = Math.min(quoteTokensValue, Math.floor(windowValue * quoteRatioValue))
        return { ...resultBase, retain: 0, quote, error: null }
      }

      let retainRatioValue
      let retainTokensValue
      if (values.retentionMode === 'ratio') {
        retainRatioValue = formNumber(values.retainRatio)
        if (!Number.isFinite(retainRatioValue) || retainRatioValue <= 0 || retainRatioValue > 1) return null
      } else {
        retainTokensValue = formNumber(values.retainTokens)
        if (!Number.isInteger(retainTokensValue) || retainTokensValue < 0) return null
      }
      const messageBudget = windowValue - reserveValue
      const pressureBudget = messageBudget - headroom
      const ratioLimit = Math.floor(windowValue * threshold)
      const base = {
        kind: 'result',
        contextWindow: windowValue,
        reserved: reserveValue,
        messageBudget,
        pressureBudget,
        ratioLimit,
      }
      if (messageBudget <= 0) return { ...base, error: 'message_budget' }
      if (pressureBudget <= 0) return { ...base, error: 'pressure_budget' }
      const boundBy = windowValue * threshold <= pressureBudget ? 'ratio' : 'headroom'
      const trigger = Math.floor(Math.min(windowValue * threshold, pressureBudget))
      const retain = values.retentionMode === 'ratio'
        ? Math.floor(messageBudget * retainRatioValue)
        : retainTokensValue
      if (retain >= trigger) return { ...base, trigger, retain, boundBy, error: 'retain_not_below_threshold' }
      return { ...base, trigger, retain, boundBy, error: null }
    }

    function CompactionCard({ compaction, t, onOpen, disabled }) {
      const config = compaction.config
      const isV2 = compaction.schema === 'v2'
      const source = t('compactionSource.' + compaction.source)
      let retention
      if (isV2 && config.retainTail !== true) {
        retention = t('compactionQuoteModeValue', { tokens: config.quoteTokens, ratio: config.quoteRatio })
      } else {
        retention = config.retainTokens !== undefined
          ? t('compactionRetainTokensValue', { value: config.retainTokens })
          : t('compactionRetainRatioValue', { value: config.retainRatio })
      }
      const summaryModel = config.summarizationProvider && config.summarizationModel
        ? config.summarizationProvider + ' / ' + config.summarizationModel
        : t('compactionInheritModel')
      const fallbacks = Array.isArray(config.summaryFallbacks) ? config.summaryFallbacks : []
      const fallbackText = fallbacks.length > 0
        ? fallbacks.map(item => item.provider + ' / ' + item.model).join(' → ')
        : t('compactionFallbackNone')
      return h('section', { className: 'dms-card dms-compaction-card', 'aria-labelledby': 'dms-compaction-title' },
        h('div', { className: 'dms-card-head' },
          h('div', { className: 'dms-compaction-heading' },
            h('h4', { className: 'dms-card-title', id: 'dms-compaction-title' }, t('compactionTitle')),
            h('p', { className: 'dms-card-desc' }, t('compactionIntro')),
          ),
          h('span', { className: 'dms-badge' + (compaction.source === 'plugin' ? ' dms-badge-plugin' : '') }, source),
        ),
        h('div', { className: 'dms-metrics' },
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionThresholdShort')),
            h('span', { className: 'dms-metric-value' }, String(config.thresholdRatio)),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionHeadroomShort')),
            h('span', { className: 'dms-metric-value' }, String(config.headroomTokens)),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionMaxTokensShort')),
            h('span', { className: 'dms-metric-value' }, String(config.maxTokens)),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionRetentionShort')),
            h('span', { className: 'dms-metric-value' }, retention),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionAutoShort')),
            h('span', { className: 'dms-metric-value' }, config.auto ? t('compactionOn') : t('compactionOff')),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionSummaryModelShort')),
            h('span', { className: 'dms-metric-value' }, summaryModel),
          ),
          h('span', { className: 'dms-metric' },
            h('span', { className: 'dms-metric-label' }, t('compactionFallbackShort')),
            h('span', { className: 'dms-metric-value' }, fallbackText),
          ),
        ),
        compaction.loadWarning
          ? h(Notice, { kind: 'warn', text: t('compactionLoadWarning', { message: compaction.loadWarning }) })
          : null,
        h('div', { className: 'dms-card-actions' },
          h('button', { type: 'button', className: 'dms-btn', onClick: onOpen, disabled }, h(SlidersIcon), t('compactionOpen')),
        ),
      )
    }

    function CompactionNumberField({ id, label, hint, value, onChange, min, max, step, disabled, placeholder }) {
      return h('div', { className: 'dms-field' },
        h('label', { className: 'dms-label', htmlFor: id }, label),
        h('input', {
          id,
          className: 'dms-input',
          type: 'number',
          value,
          onChange: event => onChange(event.target.value),
          min,
          max,
          step,
          inputMode: 'decimal',
          autoComplete: 'off',
          placeholder,
          disabled,
        }),
        hint ? h('p', { className: 'dms-hint' }, hint) : null,
      )
    }

    function CompactionEditor({ compaction, t, onCancel, onSaved }) {
      const initial = compaction.config
      const schema = compaction.schema === 'v2' ? 'v2' : 'v1'
      const isV2 = schema === 'v2'
      const initialRetentionMode = initial.retainTokens !== undefined ? 'tokens' : 'ratio'
      const initialFallbacks = Array.isArray(initial.summaryFallbacks) ? initial.summaryFallbacks : []
      const initialLimits = initial.summaryToolResultLimits && typeof initial.summaryToolResultLimits === 'object'
        ? initial.summaryToolResultLimits
        : {}
      const initialMinSummaryTokens = initial.minSummaryTokens ?? Math.min(16384, Number(initial.maxTokens) || 16384)
      const fallbackRows = index => ({
        provider: typeof initialFallbacks[index]?.provider === 'string' ? initialFallbacks[index].provider : '',
        model: typeof initialFallbacks[index]?.model === 'string' ? initialFallbacks[index].model : '',
      })
      const [autoEnabled, setAutoEnabled] = useState(initial.auto !== false)
      const [thresholdRatio, setThresholdRatio] = useState(String(initial.thresholdRatio))
      const [headroomTokens, setHeadroomTokens] = useState(String(initial.headroomTokens))
      const [maxTokens, setMaxTokens] = useState(String(initial.maxTokens))
      const [retentionMode, setRetentionMode] = useState(initialRetentionMode)
      const [retainRatio, setRetainRatio] = useState(String(initial.retainRatio ?? 0.16))
      const [retainTokens, setRetainTokens] = useState(initial.retainTokens === undefined ? '' : String(initial.retainTokens))
      const [compactionRetries, setCompactionRetries] = useState(String(initial.compactionRetries ?? ''))
      const [maxOverflowRetries, setMaxOverflowRetries] = useState(String(initial.maxOverflowRetries))
      const [retainTail, setRetainTail] = useState(initial.retainTail === true)
      const [quoteRatio, setQuoteRatio] = useState(String(initial.quoteRatio ?? 0.16))
      const [quoteTokens, setQuoteTokens] = useState(String(initial.quoteTokens ?? 32768))
      const [quoteBeforeSummary, setQuoteBeforeSummary] = useState(initial.quoteBeforeSummary === true)
      const [includeFailedToolCalls, setIncludeFailedToolCalls] = useState(initial.includeFailedToolCalls === true)
      const [minSummaryTokens, setMinSummaryTokens] = useState(String(initialMinSummaryTokens))
      const [maxSummaryOmissions, setMaxSummaryOmissions] = useState(String(initial.maxSummaryOmissions ?? 3))
      const [maxPressureFailures, setMaxPressureFailures] = useState(String(initial.maxPressureFailures ?? 3))
      const [limitThresholdChars, setLimitThresholdChars] = useState(String(initialLimits.thresholdChars ?? 2048))
      const [limitHeadChars, setLimitHeadChars] = useState(String(initialLimits.headChars ?? 1536))
      const [limitTailChars, setLimitTailChars] = useState(String(initialLimits.tailChars ?? 448))
      const [provider, setProvider] = useState(initial.summarizationProvider || '')
      const [model, setModel] = useState(initial.summarizationModel || '')
      const [fallbacks, setFallbacks] = useState([fallbackRows(0), fallbackRows(1)])
      const [previewWindow, setPreviewWindow] = useState('')
      const [previewReserve, setPreviewReserve] = useState('')
      const [policiesText, setPoliciesText] = useState(JSON.stringify(initial.modelPolicies || [], null, 2))
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)
      const ids = useId()
      const thresholdId = ids + '-threshold'
      const headroomId = ids + '-headroom'
      const maxTokensId = ids + '-max-tokens'
      const autoId = ids + '-auto'
      const minSummaryTokensId = ids + '-min-summary'
      const retentionModeId = ids + '-retention-mode'
      const retainRatioId = ids + '-retain-ratio'
      const retainTokensId = ids + '-retain-tokens'
      const retainTailId = ids + '-retain-tail'
      const quoteRatioId = ids + '-quote-ratio'
      const quoteTokensId = ids + '-quote-tokens'
      const quoteBeforeSummaryId = ids + '-quote-before-summary'
      const includeFailedToolCallsId = ids + '-failed-tool-calls'
      const compactionRetriesId = ids + '-compaction-retries'
      const maxOverflowRetriesId = ids + '-overflow-retries'
      const maxPressureFailuresId = ids + '-pressure-failures'
      const maxSummaryOmissionsId = ids + '-summary-omissions'
      const limitThresholdId = ids + '-limit-threshold'
      const limitHeadId = ids + '-limit-head'
      const limitTailId = ids + '-limit-tail'
      const providerId = ids + '-provider'
      const modelId = ids + '-model'
      const policiesId = ids + '-policies'
      const previewWindowId = ids + '-preview-window'
      const previewReserveId = ids + '-preview-reserve'

      function updateFallback(index, field, value) {
        setFallbacks(rows => rows.map((row, rowIndex) => (
          rowIndex === index ? { ...row, [field]: value } : row
        )))
      }

      const baselineSnapshot = JSON.stringify([
        initial.auto !== false,
        String(initial.thresholdRatio),
        String(initial.headroomTokens),
        String(initial.maxTokens),
        initialRetentionMode,
        String(initial.retainRatio ?? 0.16),
        initial.retainTokens === undefined ? '' : String(initial.retainTokens),
        String(initial.compactionRetries ?? ''),
        String(initial.maxOverflowRetries),
        initial.retainTail === true,
        String(initial.quoteRatio ?? 0.16),
        String(initial.quoteTokens ?? 32768),
        initial.quoteBeforeSummary === true,
        initial.includeFailedToolCalls === true,
        String(initialMinSummaryTokens),
        String(initial.maxSummaryOmissions ?? 3),
        String(initial.maxPressureFailures ?? 3),
        String(initialLimits.thresholdChars ?? 2048),
        String(initialLimits.headChars ?? 1536),
        String(initialLimits.tailChars ?? 448),
        initial.summarizationProvider || '',
        initial.summarizationModel || '',
        fallbackRows(0),
        fallbackRows(1),
        JSON.stringify(initial.modelPolicies || [], null, 2),
      ])
      const currentSnapshot = JSON.stringify([
        autoEnabled,
        thresholdRatio,
        headroomTokens,
        maxTokens,
        retentionMode,
        retainRatio,
        retainTokens,
        compactionRetries,
        maxOverflowRetries,
        retainTail,
        quoteRatio,
        quoteTokens,
        quoteBeforeSummary,
        includeFailedToolCalls,
        minSummaryTokens,
        maxSummaryOmissions,
        maxPressureFailures,
        limitThresholdChars,
        limitHeadChars,
        limitTailChars,
        provider,
        model,
        fallbacks,
        policiesText,
      ])

      function requestCancel() {
        if (saving) return
        if (currentSnapshot !== baselineSnapshot && !window.confirm(t('discardConfirm'))) return
        onCancel()
      }

      function fail(key, field) {
        setError({ text: t(key), field })
      }

      async function submit(event) {
        event.preventDefault()
        if (saving) return
        const threshold = formNumber(thresholdRatio)
        if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
          fail('compactionErrThreshold', 'thresholdRatio')
          return
        }
        const headroom = formNumber(headroomTokens)
        if (!Number.isInteger(headroom) || headroom < 0) {
          fail('compactionErrHeadroom', 'headroomTokens')
          return
        }
        const maxOutput = formNumber(maxTokens)
        if (!Number.isInteger(maxOutput) || maxOutput <= 0) {
          fail('compactionErrMaxTokens', 'maxTokens')
          return
        }
        let ratioValue
        let tokensValue
        let quoteRatioValue
        let quoteTokensValue
        let minSummaryOutput
        let summaryOmissions
        let pressureFailures
        let limitThreshold
        let limitHead
        let limitTail
        let retries
        if (!isV2 || retainTail) {
          if (retentionMode === 'ratio') {
            ratioValue = formNumber(retainRatio)
            if (!Number.isFinite(ratioValue) || ratioValue <= 0 || ratioValue > 1) {
              fail('compactionErrRetainRatio', 'retainRatio')
              return
            }
            if (ratioValue >= threshold) {
              fail('compactionErrRetainLessThanThreshold', 'retainRatio')
              return
            }
          } else {
            tokensValue = formNumber(retainTokens)
            if (!Number.isInteger(tokensValue) || tokensValue < 0) {
              fail('compactionErrRetainTokens', 'retainTokens')
              return
            }
          }
        } else {
          quoteRatioValue = formNumber(quoteRatio)
          if (!Number.isFinite(quoteRatioValue) || quoteRatioValue <= 0 || quoteRatioValue > 1) {
            fail('compactionErrQuoteRatio', 'quoteRatio')
            return
          }
          quoteTokensValue = formNumber(quoteTokens)
          if (!Number.isInteger(quoteTokensValue) || quoteTokensValue < 0) {
            fail('compactionErrQuoteTokens', 'quoteTokens')
            return
          }
        }
        if (!isV2) {
          retries = formNumber(compactionRetries)
          if (!Number.isInteger(retries) || retries < 0) {
            fail('compactionErrRetries', 'compactionRetries')
            return
          }
        }
        const overflowRetries = formNumber(maxOverflowRetries)
        if (!Number.isInteger(overflowRetries) || overflowRetries < 0) {
          fail('compactionErrRetries', 'maxOverflowRetries')
          return
        }
        if (isV2) {
          minSummaryOutput = formNumber(minSummaryTokens)
          if (!Number.isInteger(minSummaryOutput) || minSummaryOutput <= 0 || minSummaryOutput > maxOutput) {
            fail('compactionMinSummaryTokensErr', 'minSummaryTokens')
            return
          }
          summaryOmissions = formNumber(maxSummaryOmissions)
          if (!Number.isInteger(summaryOmissions) || summaryOmissions < 0) {
            fail('compactionMaxSummaryOmissionsErr', 'maxSummaryOmissions')
            return
          }
          pressureFailures = formNumber(maxPressureFailures)
          if (!Number.isInteger(pressureFailures) || pressureFailures <= 0) {
            fail('compactionMaxPressureFailuresErr', 'maxPressureFailures')
            return
          }
          limitThreshold = formNumber(limitThresholdChars)
          limitHead = formNumber(limitHeadChars)
          limitTail = formNumber(limitTailChars)
          if (!Number.isInteger(limitThreshold) || limitThreshold <= 0
            || !Number.isInteger(limitHead) || limitHead < 0
            || !Number.isInteger(limitTail) || limitTail < 0) {
            fail('compactionErrToolLimits', 'summaryToolResultLimits')
            return
          }
          if (limitHead + 39 + limitTail > limitThreshold) {
            fail('compactionErrToolLimitsFit', 'summaryToolResultLimits')
            return
          }
        }
        const providerText = provider.trim()
        const modelText = model.trim()
        if ((providerText === '') !== (modelText === '')) {
          fail('compactionErrPair', 'summarizationProvider')
          return
        }
        const fallbackRoutes = []
        const seenSummaryRoutes = new Set()
        if (providerText !== '' && modelText !== '') {
          seenSummaryRoutes.add(providerText + '\u0000' + modelText)
        }
        for (let index = 0; index < fallbacks.length; index += 1) {
          const fallbackProvider = fallbacks[index].provider.trim()
          const fallbackModel = fallbacks[index].model.trim()
          if ((fallbackProvider === '') !== (fallbackModel === '')) {
            fail('compactionErrFallbackPair', `summaryFallbacks[${index}].provider`)
            return
          }
          if (fallbackProvider === '') continue
          const routeKey = fallbackProvider + '\u0000' + fallbackModel
          if (seenSummaryRoutes.has(routeKey)) {
            fail('compactionErrFallbackDuplicate', `summaryFallbacks[${index}].provider`)
            return
          }
          seenSummaryRoutes.add(routeKey)
          fallbackRoutes.push({ provider: fallbackProvider, model: fallbackModel })
        }
        let modelPolicies
        const policiesRaw = policiesText.trim()
        try {
          modelPolicies = policiesRaw === '' ? [] : JSON.parse(policiesRaw)
        } catch {
          fail('compactionErrPoliciesJson', 'modelPolicies')
          return
        }
        if (!Array.isArray(modelPolicies)) {
          fail('compactionErrPoliciesArray', 'modelPolicies')
          return
        }
        const config = isV2
          ? {
            thresholdRatio: threshold,
            headroomTokens: headroom,
            maxTokens: maxOutput,
            retainTail,
            ...(retainTail
              ? (retentionMode === 'ratio' ? { retainRatio: ratioValue } : { retainTokens: tokensValue })
              : { quoteRatio: quoteRatioValue, quoteTokens: quoteTokensValue }),
            quoteBeforeSummary,
            includeFailedToolCalls,
            summarizationProvider: providerText,
            summarizationModel: modelText,
            summaryFallbacks: fallbackRoutes,
            minSummaryTokens: minSummaryOutput,
            maxSummaryOmissions: summaryOmissions,
            summaryToolResultLimits: { thresholdChars: limitThreshold, headChars: limitHead, tailChars: limitTail },
            maxPressureFailures: pressureFailures,
            maxOverflowRetries: overflowRetries,
            modelPolicies,
            auto: autoEnabled,
          }
          : {
            thresholdRatio: threshold,
            headroomTokens: headroom,
            maxTokens: maxOutput,
            ...(retentionMode === 'ratio' ? { retainRatio: ratioValue } : { retainTokens: tokensValue }),
            summarizationProvider: providerText,
            summarizationModel: modelText,
            summaryFallbacks: fallbackRoutes,
            compactionRetries: retries,
            maxOverflowRetries: overflowRetries,
            modelPolicies,
            auto: autoEnabled,
          }
        setSaving(true)
        setError(null)
        try {
          const data = await apiCall({ action: 'save-compaction', config })
          onSaved(data, t('compactionSavedNotice'))
        } catch (caught) {
          const field = caught && typeof caught.field === 'string' && caught.field !== '' ? caught.field : undefined
          setError({ text: localizeError(t, caught), ...(field === undefined ? {} : { field }) })
          setSaving(false)
        }
      }

      async function resetCompaction() {
        if (saving) return
        if (!window.confirm(t('compactionResetConfirm'))) return
        setSaving(true)
        setError(null)
        try {
          const data = await apiCall({ action: 'reset-compaction' })
          onSaved(data, t('compactionResetNotice'))
        } catch (caught) {
          const field = caught && typeof caught.field === 'string' && caught.field !== '' ? caught.field : undefined
          setError({ text: localizeError(t, caught), ...(field === undefined ? {} : { field }) })
          setSaving(false)
        }
      }

      const preview = compactionPreview({
        schema,
        previewWindow,
        previewReserve,
        thresholdRatio,
        headroomTokens,
        retentionMode,
        retainRatio,
        retainTokens,
        retainTail,
        quoteRatio,
        quoteTokens,
        maxTokens,
        minSummaryTokens,
        hasDedicatedSummary: provider.trim() !== '' && model.trim() !== '',
      })
      const previewMetric = (label, value) => h('span', { className: 'dms-metric' },
        h('span', { className: 'dms-metric-label' }, label),
        h('span', { className: 'dms-metric-value' }, String(value)),
      )

      return h('div', { className: 'dms-stack' },
        h('style', null, CSS),
        h('button', { type: 'button', className: 'dms-back', onClick: requestCancel, disabled: saving }, '← ', t('backToList')),
        h('section', { className: 'dms-card dms-editor', 'aria-labelledby': 'dms-compaction-editor-title' },
          h('div', { className: 'dms-editor-head' },
            h('h3', { className: 'dms-editor-title', id: 'dms-compaction-editor-title' }, t('compactionEditorTitle')),
            h('p', { className: 'dms-editor-intro' }, t('compactionEditorIntro')),
            h('p', { className: 'dms-hint' }, t('compactionCurrentSource', { source: t('compactionSource.' + compaction.source) })),
          ),
          compaction.loadWarning
            ? h(Notice, { kind: 'warn', text: t('compactionLoadWarning', { message: compaction.loadWarning }) })
            : null,
          h('form', { className: 'dms-form', onSubmit: submit, noValidate: true },
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionTrigger')),
                h('span', { className: 'dms-group-desc' }, t('compactionSectionTriggerDesc')),
              ),
              h('div', { className: 'dms-form-grid' },
                h('div', { className: 'dms-field dms-field-wide' },
                  h('label', { className: 'dms-checkrow', htmlFor: autoId },
                    h('input', {
                      id: autoId,
                      type: 'checkbox',
                      className: 'dms-checkbox',
                      checked: autoEnabled,
                      onChange: event => setAutoEnabled(event.target.checked),
                      disabled: saving,
                    }),
                    h('span', { className: 'dms-checkcopy' },
                      h('span', { className: 'dms-label' }, t('compactionAutoLabel')),
                      h('span', { className: 'dms-hint' }, t('compactionAutoHint')),
                    ),
                  ),
                ),
                h(CompactionNumberField, {
                  id: thresholdId,
                  label: t('compactionThresholdLabel'),
                  hint: t(isV2 ? 'compactionThresholdHintV2' : 'compactionThresholdHint'),
                  value: thresholdRatio,
                  onChange: setThresholdRatio,
                  min: '0',
                  max: '1',
                  step: '0.01',
                  disabled: saving,
                }),
                h(CompactionNumberField, {
                  id: headroomId,
                  label: t('compactionHeadroomLabel'),
                  hint: t(isV2 ? 'compactionHeadroomHintV2' : 'compactionHeadroomHint'),
                  value: headroomTokens,
                  onChange: setHeadroomTokens,
                  min: '0',
                  step: '1',
                  disabled: saving,
                }),
                h(CompactionNumberField, {
                  id: maxTokensId,
                  label: t('compactionMaxTokensLabel'),
                  hint: t(isV2 ? 'compactionMaxTokensHintV2' : 'compactionMaxTokensHint'),
                  value: maxTokens,
                  onChange: setMaxTokens,
                  min: '1',
                  step: '1',
                  disabled: saving,
                }),
                isV2 ? h(CompactionNumberField, {
                  id: minSummaryTokensId,
                  label: t('compactionMinSummaryTokensLabel'),
                  hint: t('compactionMinSummaryTokensHint'),
                  value: minSummaryTokens,
                  onChange: setMinSummaryTokens,
                  min: '1',
                  step: '1',
                  disabled: saving,
                }) : null,
              ),
            ),
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionRetention')),
                h('span', { className: 'dms-group-desc' }, t(isV2 ? 'compactionSectionRetentionDescV2' : 'compactionSectionRetentionDesc')),
              ),
              h('div', { className: 'dms-form-grid' },
                isV2 ? h('div', { className: 'dms-field dms-field-wide' },
                  h('label', { className: 'dms-checkrow', htmlFor: retainTailId },
                    h('input', {
                      id: retainTailId,
                      type: 'checkbox',
                      className: 'dms-checkbox',
                      checked: retainTail,
                      onChange: event => setRetainTail(event.target.checked),
                      disabled: saving,
                    }),
                    h('span', { className: 'dms-checkcopy' },
                      h('span', { className: 'dms-label' }, t('compactionRetainTailLabel')),
                      h('span', { className: 'dms-hint' }, t('compactionRetainTailHint')),
                    ),
                  ),
                ) : null,
                (!isV2 || retainTail) ? h('div', { className: 'dms-field' },
                  h('label', { className: 'dms-label', htmlFor: retentionModeId }, t('compactionRetainModeLabel')),
                  h('select', {
                    id: retentionModeId,
                    className: 'dms-input',
                    value: retentionMode,
                    onChange: event => setRetentionMode(event.target.value),
                    disabled: saving,
                  },
                    h('option', { value: 'ratio' }, t('compactionRetainModeRatio')),
                    h('option', { value: 'tokens' }, t('compactionRetainModeTokens')),
                  ),
                ) : null,
                (!isV2 || retainTail)
                  ? (retentionMode === 'ratio'
                    ? h(CompactionNumberField, {
                      id: retainRatioId,
                      label: t('compactionRetainRatioLabel'),
                      hint: t(isV2 ? 'compactionRetainRatioHintV2' : 'compactionRetainRatioHint'),
                      value: retainRatio,
                      onChange: setRetainRatio,
                      min: '0',
                      max: '1',
                      step: '0.01',
                      disabled: saving,
                    })
                    : h(CompactionNumberField, {
                      id: retainTokensId,
                      label: t('compactionRetainTokensLabel'),
                      hint: t(isV2 ? 'compactionRetainTokensHintV2' : 'compactionRetainTokensHint'),
                      value: retainTokens,
                      onChange: setRetainTokens,
                      min: '0',
                      step: '1',
                      disabled: saving,
                    }))
                  : [
                    h(CompactionNumberField, {
                      id: quoteRatioId,
                      key: 'quote-ratio',
                      label: t('compactionQuoteRatioLabel'),
                      hint: t('compactionQuoteRatioHint'),
                      value: quoteRatio,
                      onChange: setQuoteRatio,
                      min: '0',
                      max: '1',
                      step: '0.01',
                      disabled: saving,
                    }),
                    h(CompactionNumberField, {
                      id: quoteTokensId,
                      key: 'quote-tokens',
                      label: t('compactionQuoteTokensLabel'),
                      hint: t('compactionQuoteTokensHint'),
                      value: quoteTokens,
                      onChange: setQuoteTokens,
                      min: '0',
                      step: '1',
                      disabled: saving,
                    }),
                  ],
                isV2 ? h('div', { className: 'dms-field dms-field-wide' },
                  h('label', { className: 'dms-checkrow', htmlFor: quoteBeforeSummaryId },
                    h('input', {
                      id: quoteBeforeSummaryId,
                      type: 'checkbox',
                      className: 'dms-checkbox',
                      checked: quoteBeforeSummary,
                      onChange: event => setQuoteBeforeSummary(event.target.checked),
                      disabled: saving,
                    }),
                    h('span', { className: 'dms-checkcopy' },
                      h('span', { className: 'dms-label' }, t('compactionQuoteBeforeSummaryLabel')),
                      h('span', { className: 'dms-hint' }, t('compactionQuoteBeforeSummaryHint')),
                    ),
                  ),
                ) : null,
                isV2 ? h('div', { className: 'dms-field dms-field-wide' },
                  h('label', { className: 'dms-checkrow', htmlFor: includeFailedToolCallsId },
                    h('input', {
                      id: includeFailedToolCallsId,
                      type: 'checkbox',
                      className: 'dms-checkbox',
                      checked: includeFailedToolCalls,
                      onChange: event => setIncludeFailedToolCalls(event.target.checked),
                      disabled: saving,
                    }),
                    h('span', { className: 'dms-checkcopy' },
                      h('span', { className: 'dms-label' }, t('compactionIncludeFailedToolCallsLabel')),
                      h('span', { className: 'dms-hint' }, t('compactionIncludeFailedToolCallsHint')),
                    ),
                  ),
                ) : null,
              ),
            ),
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionPreview')),
                h('span', { className: 'dms-group-desc' }, t(isV2 ? 'compactionSectionPreviewDescV2' : 'compactionSectionPreviewDesc')),
              ),
              h('div', { className: 'dms-form-grid' },
                h(CompactionNumberField, {
                  id: previewWindowId,
                  label: t('compactionPreviewWindowLabel'),
                  value: previewWindow,
                  onChange: setPreviewWindow,
                  min: '1',
                  step: '1',
                  placeholder: '131072',
                  disabled: saving,
                }),
                h(CompactionNumberField, {
                  id: previewReserveId,
                  label: t('compactionPreviewReserveLabel'),
                  value: previewReserve,
                  onChange: setPreviewReserve,
                  min: '0',
                  step: '1',
                  placeholder: '16384',
                  disabled: saving,
                }),
              ),
              preview === null
                ? null
                : preview.kind === 'invalid'
                  ? h('div', { className: 'dms-preview' },
                    h(Notice, {
                      kind: 'warn',
                      text: t(preview.field === 'window' ? 'compactionPreviewInvalidWindow' : 'compactionPreviewInvalidReserve'),
                    }),
                  )
                  : h('div', { className: 'dms-preview' },
                    h('div', { className: 'dms-metrics' },
                      previewMetric(t('compactionPreviewMessageBudget'), preview.messageBudget),
                      previewMetric(t('compactionPreviewRatioLimit'), preview.ratioLimit),
                      previewMetric(t('compactionPreviewPressureLimit'), preview.pressureBudget),
                      preview.trigger === undefined ? null : previewMetric(t('compactionPreviewThreshold'), preview.trigger),
                      preview.retain === undefined ? null : previewMetric(t('compactionPreviewRetain'), preview.retain),
                      preview.quote === undefined ? null : previewMetric(t('compactionPreviewQuote'), preview.quote),
                      typeof preview.summaryCap === 'number' ? previewMetric(t('compactionPreviewSummaryCap'), preview.summaryCap) : null,
                    ),
                    preview.error === 'message_budget'
                      ? h(Notice, { kind: 'warn', text: t('compactionPreviewNoBudget') })
                      : preview.error === 'pressure_budget'
                        ? h(Notice, { kind: 'warn', text: t(isV2 ? 'compactionPreviewNoPressureV2' : 'compactionPreviewNoPressure') })
                        : preview.error === 'retain_not_below_threshold'
                          ? h(Notice, { kind: 'warn', text: t('compactionPreviewRetainTooLarge') })
                          : preview.error === 'summary_budget'
                            ? h(Notice, { kind: 'warn', text: t('compactionPreviewSummaryTooSmall') })
                            : preview.boundBy
                              ? h('p', { className: 'dms-preview-note' },
                                t(preview.boundBy === 'ratio' ? 'compactionPreviewBoundByRatio' : 'compactionPreviewBoundByHeadroom'),
                              )
                              : null,
                  ),
            ),
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionSummary')),
                h('span', { className: 'dms-group-desc' }, t('compactionSectionSummaryDesc')),
              ),
              h('div', { className: 'dms-form-grid' },
                h('div', { className: 'dms-field' },
                  h('label', { className: 'dms-label', htmlFor: providerId }, t('compactionProviderLabel')),
                  h('input', {
                    id: providerId,
                    className: 'dms-input',
                    type: 'text',
                    value: provider,
                    onChange: event => setProvider(event.target.value),
                    placeholder: t('compactionProviderPlaceholder'),
                    autoComplete: 'off',
                    spellCheck: false,
                    disabled: saving,
                  }),
                ),
                h('div', { className: 'dms-field' },
                  h('label', { className: 'dms-label', htmlFor: modelId }, t('compactionModelLabel')),
                  h('input', {
                    id: modelId,
                    className: 'dms-input',
                    type: 'text',
                    value: model,
                    onChange: event => setModel(event.target.value),
                    placeholder: t('compactionModelPlaceholder'),
                    autoComplete: 'off',
                    spellCheck: false,
                    disabled: saving,
                  }),
                ),
              ),
            ),
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionFallback')),
                h('span', { className: 'dms-group-desc' }, t('compactionSectionFallbackDesc')),
              ),
              h('div', { className: 'dms-form-grid' },
                fallbacks.map((row, index) => h('div', { className: 'dms-field dms-field-wide', key: index },
                  h('span', { className: 'dms-label' }, t('compactionFallbackTitle', { index: index + 1 })),
                  h('div', { className: 'dms-fallback-row' },
                    h('input', {
                      id: `${ids}-fallback-${index}-provider`,
                      className: 'dms-input',
                      type: 'text',
                      value: row.provider,
                      onChange: event => updateFallback(index, 'provider', event.target.value),
                      placeholder: t('compactionFallbackProviderPlaceholder'),
                      'aria-label': t('compactionFallbackTitle', { index: index + 1 }) + ' ' + t('compactionProviderLabel'),
                      autoComplete: 'off',
                      spellCheck: false,
                      disabled: saving,
                    }),
                    h('input', {
                      id: `${ids}-fallback-${index}-model`,
                      className: 'dms-input',
                      type: 'text',
                      value: row.model,
                      onChange: event => updateFallback(index, 'model', event.target.value),
                      placeholder: t('compactionFallbackModelPlaceholder'),
                      'aria-label': t('compactionFallbackTitle', { index: index + 1 }) + ' ' + t('compactionModelLabel'),
                      autoComplete: 'off',
                      spellCheck: false,
                      disabled: saving,
                    }),
                  ),
                )),
              ),
              h('p', { className: 'dms-hint' }, t('compactionFallbackHint')),
            ),
            h('fieldset', { className: 'dms-group' },
              h('legend', { className: 'dms-group-legend' },
                h('span', { className: 'dms-group-title' }, t('compactionSectionRetries')),
              ),
              h('div', { className: 'dms-form-grid' },
                ...(isV2 ? [] : [h(CompactionNumberField, {
                  key: 'compaction-retries',
                  id: compactionRetriesId,
                  label: t('compactionCompactionRetriesLabel'),
                  hint: t('compactionCompactionRetriesHint'),
                  value: compactionRetries,
                  onChange: setCompactionRetries,
                  min: '0',
                  step: '1',
                  disabled: saving,
                })]),
                h(CompactionNumberField, {
                  key: 'overflow-retries',
                  id: maxOverflowRetriesId,
                  label: t('compactionMaxOverflowRetriesLabel'),
                  hint: t('compactionMaxOverflowRetriesHint'),
                  value: maxOverflowRetries,
                  onChange: setMaxOverflowRetries,
                  min: '0',
                  step: '1',
                  disabled: saving,
                }),
                ...(isV2 ? [
                  h(CompactionNumberField, {
                    key: 'pressure-failures',
                    id: maxPressureFailuresId,
                    label: t('compactionMaxPressureFailuresLabel'),
                    hint: t('compactionMaxPressureFailuresHint'),
                    value: maxPressureFailures,
                    onChange: setMaxPressureFailures,
                    min: '1',
                    step: '1',
                    disabled: saving,
                  }),
                  h(CompactionNumberField, {
                    key: 'summary-omissions',
                    id: maxSummaryOmissionsId,
                    label: t('compactionMaxSummaryOmissionsLabel'),
                    hint: t('compactionMaxSummaryOmissionsHint'),
                    value: maxSummaryOmissions,
                    onChange: setMaxSummaryOmissions,
                    min: '0',
                    step: '1',
                    disabled: saving,
                  }),
                  h(CompactionNumberField, {
                    key: 'limit-threshold',
                    id: limitThresholdId,
                    label: t('compactionLimitThresholdLabel'),
                    hint: t('compactionLimitThresholdHint'),
                    value: limitThresholdChars,
                    onChange: setLimitThresholdChars,
                    min: '0',
                    step: '1',
                    disabled: saving,
                  }),
                  h(CompactionNumberField, {
                    key: 'limit-head',
                    id: limitHeadId,
                    label: t('compactionLimitHeadLabel'),
                    hint: t('compactionLimitHeadHint'),
                    value: limitHeadChars,
                    onChange: setLimitHeadChars,
                    min: '0',
                    step: '1',
                    disabled: saving,
                  }),
                  h(CompactionNumberField, {
                    key: 'limit-tail',
                    id: limitTailId,
                    label: t('compactionLimitTailLabel'),
                    hint: t('compactionLimitTailHint'),
                    value: limitTailChars,
                    onChange: setLimitTailChars,
                    min: '0',
                    step: '1',
                    disabled: saving,
                  }),
                ] : []),
              ),
            ),
            h('details', { className: 'dms-host-extras' },
              h('summary', { className: 'dms-host-summary' },
                h('span', { className: 'dms-group-title' }, t('compactionAdvancedTitle')),
                h('span', { className: 'dms-group-desc' }, t('compactionAdvancedDesc')),
              ),
              h('div', { className: 'dms-host-body' },
                h('div', { className: 'dms-field' },
                  h('label', { className: 'dms-label', htmlFor: policiesId }, t('compactionPoliciesLabel')),
                  h('textarea', {
                    id: policiesId,
                    className: 'dms-input dms-textarea',
                    value: policiesText,
                    onChange: event => setPoliciesText(event.target.value),
                    placeholder: t('compactionPoliciesPlaceholder'),
                    rows: 6,
                    autoComplete: 'off',
                    spellCheck: false,
                    disabled: saving,
                  }),
                  h('p', { className: 'dms-hint' }, t(isV2 ? 'compactionPoliciesHintV2' : 'compactionPoliciesHint')),
                ),
              ),
            ),
            error ? h(Notice, { kind: 'error', text: error.text }) : null,
            h('div', { className: 'dms-editor-actions' },
              compaction.hasOverride
                ? h('button', { type: 'button', className: 'dms-btn dms-btn-reset', onClick: () => { void resetCompaction() }, disabled: saving }, t('compactionReset'))
                : null,
              h('button', { type: 'button', className: 'dms-btn', onClick: requestCancel, disabled: saving }, t('cancel')),
              h('button', { type: 'submit', className: 'dms-btn dms-btn-primary', disabled: saving }, saving ? t('saving') : t('compactionSave')),
            ),
          ),
        ),
      )
    }

    function PageView({ t }) {
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(null)
      const [editor, setEditor] = useState(null)
      const [pendingDelete, setPendingDelete] = useState(null)
      const [deleting, setDeleting] = useState(false)
      const [deleteError, setDeleteError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [compactionOpen, setCompactionOpen] = useState(false)
      const aliveRef = useRef(true)
      const newModeRef = useRef(null)
      const compactionTriggerRef = useRef(null)
      const cancelDeleteRef = useRef(null)
      const deleteTriggerRef = useRef(null)
      const editorReturnFocusRef = useRef(null)

      async function loadState() {
        setLoading(true)
        setLoadError(null)
        try {
          const data = await apiCall({ action: 'state' })
          if (!aliveRef.current) return
          setState(data.state)
        } catch (error) {
          if (!aliveRef.current) return
          setLoadError(localizeError(t, error))
        } finally {
          if (aliveRef.current) setLoading(false)
        }
      }

      useEffect(() => {
        aliveRef.current = true
        void loadState()
        return () => { aliveRef.current = false }
      }, [])

      useEffect(() => {
        if (!notice || notice.kind !== 'success') return undefined
        const timer = setTimeout(() => setNotice(null), 6500)
        return () => clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        if (pendingDelete && cancelDeleteRef.current) cancelDeleteRef.current.focus()
      }, [pendingDelete])

      function openEditor(mode, trigger) {
        editorReturnFocusRef.current = trigger || document.activeElement
        setNotice(null)
        setPendingDelete(null)
        setDeleteError(null)
        setCompactionOpen(false)
        setEditor({ mode })
      }

      function closeEditor() {
        setEditor(null)
        setTimeout(() => {
          if (editorReturnFocusRef.current && typeof editorReturnFocusRef.current.focus === 'function') {
            editorReturnFocusRef.current.focus()
          }
        }, 0)
      }

      function handleSaved(data, message) {
        const repairNotice = data.defaultRepair ? ' ' + t('defaultResetNotice', data.defaultRepair) : ''
        setState(data.state)
        setEditor(null)
        setPendingDelete(null)
        setNotice({ kind: 'success', text: message + repairNotice })
        setTimeout(() => newModeRef.current?.focus(), 0)
      }

      function openCompaction() {
        setNotice(null)
        setPendingDelete(null)
        setDeleteError(null)
        setEditor(null)
        setCompactionOpen(true)
      }

      function closeCompaction() {
        setCompactionOpen(false)
        setTimeout(() => compactionTriggerRef.current?.focus(), 0)
      }

      function handleCompactionSaved(data, message) {
        setState(data.state)
        setCompactionOpen(false)
        setPendingDelete(null)
        setNotice({ kind: 'success', text: message })
        setTimeout(() => compactionTriggerRef.current?.focus(), 0)
      }

      function cancelDelete() {
        if (deleting) return
        setPendingDelete(null)
        setDeleteError(null)
        setTimeout(() => deleteTriggerRef.current?.focus(), 0)
      }

      async function confirmDelete() {
        if (!pendingDelete || deleting) return
        setDeleting(true)
        setDeleteError(null)
        const deletingName = pendingDelete.name
        try {
          const data = await apiCall({ action: 'delete', id: pendingDelete.id })
          setState(data.state)
          setPendingDelete(null)
          const repairNotice = data.defaultRepair ? ' ' + t('defaultResetNotice', data.defaultRepair) : ''
          setNotice({ kind: 'success', text: t('deletedNotice', { name: deletingName }) + repairNotice })
          setTimeout(() => newModeRef.current?.focus(), 0)
        } catch (error) {
          setDeleteError(localizeError(t, error))
        } finally {
          setDeleting(false)
        }
      }

      if (compactionOpen && state && state.compaction) {
        return h(CompactionEditor, {
          key: 'compaction',
          compaction: state.compaction,
          t,
          onCancel: closeCompaction,
          onSaved: handleCompactionSaved,
        })
      }

      if (editor) {
        return h(ModeEditor, {
          key: editor.mode ? editor.mode.id : 'new',
          isNew: editor.mode === null,
          mode: editor.mode,
          state,
          t,
          onCancel: closeEditor,
          onSaved: handleSaved,
        })
      }

      const totalKnown = state
        ? new Set([...state.catalog.flatMap(group => group.tools), ...state.hostTools.map(item => item.name)]).size
        : 0

      return h('div', { className: 'dms-stack' },
        h('style', null, CSS),
        h('div', { className: 'dms-header' },
          h('div', { className: 'dms-header-copy' },
            h('h3', { className: 'dms-title' }, t('heading')),
            h('p', { className: 'dms-intro' }, t('intro')),
          ),
          state ? h('div', { className: 'dms-header-actions' },
            state.compaction ? h('button', {
              ref: compactionTriggerRef,
              type: 'button',
              className: 'dms-btn',
              onClick: openCompaction,
            }, h(SlidersIcon), t('compactionOpen')) : null,
            h('button', { ref: newModeRef, type: 'button', className: 'dms-btn dms-btn-primary', onClick: event => openEditor(null, event.currentTarget) },
              h(PlusIcon),
              t('newMode'),
            ),
          ) : null,
        ),
        notice ? h(Notice, { kind: notice.kind, text: notice.text, onDismiss: () => setNotice(null), t }) : null,
        state && state.loadError ? h(Notice, { kind: 'warn', text: t('storedWarning', { message: state.loadError }) }) : null,
        state && state.loadWarnings && state.loadWarnings.length > 0 ? h('div', { className: 'dms-stack' },
          state.loadWarnings.map((warning, index) => h(Notice, { key: index, kind: 'warn', text: t('storedWarning', { message: warning }) })),
        ) : null,
        state && state.compaction ? h(CompactionCard, {
          compaction: state.compaction,
          t,
          onOpen: openCompaction,
          disabled: deleting,
        }) : null,
        loading && !state ? h('div', { className: 'dms-card dms-state', role: 'status' },
          h('div', { className: 'dms-loadbar', role: 'progressbar', 'aria-label': t('loading') }),
          h('p', { className: 'dms-state-body' }, t('loading')),
        ) : null,
        loadError && !state ? h('div', { className: 'dms-card dms-state', role: 'alert' },
          h('p', { className: 'dms-state-title' }, t('loadFailed')),
          h('p', { className: 'dms-state-body' }, loadError),
          h('button', { type: 'button', className: 'dms-btn', onClick: () => { void loadState() } }, t('retry')),
        ) : null,
        state && pendingDelete ? h('div', {
          className: 'dms-card dms-confirm',
          role: 'alertdialog',
          'aria-labelledby': 'dms-delete-title',
          'aria-describedby': 'dms-delete-body',
          onKeyDown: event => {
            if (event.key === 'Escape' && !deleting) {
              event.stopPropagation()
              cancelDelete()
            }
          },
        },
          h('h4', { className: 'dms-confirm-title', id: 'dms-delete-title' }, t('deleteTitle', { name: pendingDelete.name })),
          h('p', { className: 'dms-confirm-body', id: 'dms-delete-body' }, t('deleteBody')),
          deleteError ? h('div', { className: 'dms-diagnostic', role: 'alert' }, deleteError) : null,
          h('div', { className: 'dms-confirm-actions' },
            h('button', { ref: cancelDeleteRef, type: 'button', className: 'dms-btn', onClick: cancelDelete, disabled: deleting }, t('cancel')),
            h('button', { type: 'button', className: 'dms-btn dms-btn-danger', onClick: () => { void confirmDelete() }, disabled: deleting }, deleting ? t('deleting') : t('confirmDelete')),
          ),
        ) : null,
        state && state.modes.length === 0 ? h('div', { className: 'dms-card dms-state' },
          h('p', { className: 'dms-state-title' }, t('emptyTitle')),
          h('p', { className: 'dms-state-body' }, t('emptyBody')),
          h('button', { type: 'button', className: 'dms-btn dms-btn-primary', onClick: event => openEditor(null, event.currentTarget) }, h(SlidersIcon), t('emptyAction')),
        ) : null,
        state && state.modes.length > 0 ? h('div', { className: 'dms-modes' },
          state.modes.map(mode => h(ModeCard, {
            key: mode.id,
            mode,
            totalKnown,
            t,
            disabled: deleting,
            onEdit: (value, event) => openEditor(value, event.currentTarget),
            onDelete: (value, event) => {
              deleteTriggerRef.current = event.currentTarget
              setNotice(null)
              setDeleteError(null)
              setPendingDelete(value)
              setEditor(null)
            },
          })),
        ) : null,
        state && state.modes.length > 0 ? h('p', { className: 'dms-footer' }, t('footer')) : null,
        // Keep the summary view's copy available to the bundle list without fetching.
      )
    }

    function StudioView({ view, t }) {
      if (view !== 'page') {
        return h('div', { className: 'dms-root' }, h('style', null, CSS), h('p', { className: 'dms-summary' }, t('summary')))
      }
      return h('div', { className: 'dms-root' }, h(PageView, { t }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(LOCALE_NS, { zh, en }), 'mode-studio: dictionaries')
        const t = ctx.locale.bind(LOCALE_NS)
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: PACKAGE_NAME,
        }, props => h(StudioView, { view: props.view, t })))
      },
    }
  },
})
