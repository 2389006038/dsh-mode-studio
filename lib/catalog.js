/**
 * Tool catalog and preset composition for Agent Mode Studio.
 *
 * This module is dependency-free on purpose: the Host half imports it from
 * the installed bundle, and the tests import it directly with Node.
 */
import { compactionBasicConfig, compactionConfigKeys } from './compaction.js'

export const PACKAGE_NAME = 'dsh-mode-studio'

/** Legacy v1 key list kept for callers that mirror settings directly. */
export const COMPACTION_CONFIG_KEYS = compactionConfigKeys('v1')

/**
 * Copy known compaction-basic settings as detached plain data.
 * @param {unknown} raw Compaction configuration from a service or preset declaration.
 * @param {'v1' | 'v2'} [schema] Key set accepted by the running DSH version.
 * @returns {object | undefined} Mirrored settings, or undefined when none are present.
 */
export function mirrorCompactionConfig(raw, schema = 'v1') {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined
  const mirrored = {}
  for (const key of compactionConfigKeys(schema)) {
    if (raw[key] === undefined) continue
    try {
      mirrored[key] = JSON.parse(JSON.stringify(raw[key]))
    } catch {
      // A non-serializable value cannot be forwarded through a plain preset definition.
    }
  }
  return Object.keys(mirrored).length === 0 ? undefined : mirrored
}

function presetPluginsCompaction(rows, schema) {
  if (!Array.isArray(rows)) return undefined
  for (const row of rows) {
    if (typeof row !== 'object' || row === null) continue
    if (Array.isArray(row.config)) {
      const nested = presetPluginsCompaction(row.config, schema)
      if (nested !== undefined) return nested
      continue
    }
    if (row.name !== '@deepseek-ai/dsh-compaction-basic') continue
    const mirrored = mirrorCompactionConfig(row.config, schema)
    if (mirrored !== undefined) return mirrored
  }
  return undefined
}

/**
 * Read compaction-basic settings declared inside loaded Agent presets.
 *
 * Web hosts keep compaction out of the root service realm: each preset mounts
 * its own isolated compaction-basic row, so a host plugin cannot rely on
 * `ctx.get('compaction')`. Loader entries still carry each preset's declared
 * plugin rows, which lets generated custom modes mirror the same settings.
 * @param {Iterable<{ options?: { name?: unknown, config?: unknown } }>} entries Loader entries.
 * @param {(string | undefined)[]} [preferredIds] Preset ids to prefer, such as the default preset.
 * @returns {object | undefined} Mirrored settings from the preferred preset or the first one that declares them.
 */
export function presetCompactionConfig(entries, preferredIds = [], schema = 'v1') {
  const configs = new Map()
  for (const entry of entries) {
    const options = entry?.options
    const definition = options?.config
    if (options?.name !== '@deepseek-ai/dsh-agent-preset') continue
    if (typeof definition !== 'object' || definition === null || typeof definition.id !== 'string') continue
    if (configs.has(definition.id)) continue
    const mirrored = presetPluginsCompaction(definition.plugins, schema)
    if (mirrored !== undefined) configs.set(definition.id, mirrored)
  }
  for (const id of preferredIds) {
    if (typeof id === 'string' && configs.has(id)) return structuredClone(configs.get(id))
  }
  for (const config of configs.values()) return structuredClone(config)
  return undefined
}

export const DEFAULT_PERSONA = 'You are a coding agent powered by the {{model}} model. Use the tools available in this mode carefully and follow the user\'s instructions.'

/** Grouped tools exposed by the mode editor. Only names, never callbacks, are stored. */
export const TOOL_GROUPS = [
  {
    id: 'files',
    tools: ['read', 'read_image', 'write', 'edit', 'apply_patch'],
  },
  {
    id: 'search',
    tools: ['glob', 'grep'],
  },
  {
    id: 'shell',
    tools: [
      { name: 'pwsh', platform: 'win32' },
      { name: 'bash', platform: 'posix' },
    ],
  },
  {
    id: 'jobs',
    tools: ['job_output', 'job_list', 'job_kill'],
  },
  {
    id: 'web',
    tools: ['web_search', 'web_fetch'],
  },
  {
    id: 'planning',
    tools: ['todo_write', 'get_goal', 'create_goal', 'update_goal'],
  },
  {
    id: 'interaction',
    tools: ['ask_user_question', 'present'],
  },
  {
    id: 'schedule',
    tools: ['schedule_create', 'schedule_list', 'schedule_view', 'schedule_edit'],
  },
  {
    id: 'skills',
    tools: ['skill'],
  },
  {
    id: 'delegation',
    tools: [
      'subagent',
      'subagent_fork',
      'list_subagent_models',
      'send_message',
      'list_agents',
      'wait_agent',
      'interrupt_agent',
      'workflow',
    ],
  },
  {
    id: 'developer',
    tools: ['cordis_inspect', 'plugin_manager'],
  },
]

/** Tools selected in a new mode by default: a lean, general coding toolset. */
export const RECOMMENDED_TOOLS = [
  'read',
  'read_image',
  'write',
  'edit',
  'apply_patch',
  'glob',
  'grep',
  'pwsh',
  'bash',
  'job_output',
  'job_list',
  'job_kill',
  'web_search',
  'web_fetch',
  'todo_write',
  'ask_user_question',
  'present',
  'skill',
]

export const FS_TOOLS = new Set(['read', 'read_image', 'write', 'edit', 'apply_patch'])
export const GOAL_TOOLS = new Set(['get_goal', 'create_goal', 'update_goal'])
export const SCHEDULE_TOOLS = new Set(['schedule_create', 'schedule_list', 'schedule_view', 'schedule_edit'])
export const DELEGATION_TOOLS = new Set([
  'subagent',
  'subagent_fork',
  'list_subagent_models',
  'send_message',
  'list_agents',
  'wait_agent',
  'interrupt_agent',
  'workflow',
])

const platformMatches = (wanted, platform) => wanted === (platform === 'win32' ? 'win32' : 'posix')
const workflowAvailable = capabilities => capabilities?.workflow !== false
const compactionSchemaOf = capabilities => (capabilities?.compactionSchema === 'v2' ? 'v2' : 'v1')

/**
 * Return the groups and exact tool names available on one platform.
 * @param {string} platform Node's process.platform value.
 * @param {{ workflow?: boolean }} [capabilities] Runtime capabilities; DSH 0.4 removed workflow tools.
 * @returns {{ id: string, tools: string[] }[]}
 */
export function getCatalog(platform = process.platform, capabilities = {}) {
  const workflow = workflowAvailable(capabilities)
  return TOOL_GROUPS.map(group => ({
    id: group.id,
    tools: group.tools
      .filter(tool => {
        if (typeof tool === 'string') {
          return workflow || tool !== 'workflow'
        }
        return platformMatches(tool.platform, platform)
      })
      .map(tool => typeof tool === 'string' ? tool : tool.name),
  })).filter(group => group.tools.length > 0)
}

/** Every tool name managed by a built-in pack on this platform. */
export function getManagedToolNames(platform = process.platform, capabilities = {}) {
  return getCatalog(platform, capabilities).flatMap(group => group.tools)
}

/** Recommended defaults that are actually available on this platform. */
export function getDefaultTools(platform = process.platform, capabilities = {}) {
  const available = new Set(getManagedToolNames(platform, capabilities))
  return RECOMMENDED_TOOLS.filter(name => available.has(name))
}

const hasAny = (selected, names) => [...names].some(name => selected.has(name))

/**
 * Translate one stored mode into a declarative Agent preset.
 *
 * Only selected tool packs are mounted. Tools sharing a pack with a selected
 * tool are hidden per agent by the Host half, so a disabled tool never gets a
 * schema or guidance section of its own. Context rows (persona, workspace
 * instructions, time and compaction) are always present.
 *
 * @param {object} mode Stored mode.
 * @param {{ platform?: string, order?: number, compaction?: object, capabilities?: { workflow?: boolean, compactionSchema?: 'v1' | 'v2' } }} [options]
 *   `compaction` is the Host's resolved compaction-basic configuration,
 *   forwarded to the generated compaction row so custom modes follow the
 *   deployment's compaction policy instead of library defaults.
 *   `capabilities` describes the running DSH build: 0.4 removed the workflow
 *   packages and replaced the compaction schema with v2.
 * @returns {object} A PresetDefinition accepted by ctx.agentPresets.register().
 */
export function buildPresetDefinition(mode, options = {}) {
  const platform = options.platform ?? process.platform
  const capabilities = options.capabilities ?? {}
  const workflow = workflowAvailable(capabilities)
  const compactionSchema = compactionSchemaOf(capabilities)
  const selected = new Set(mode.tools)
  const has = name => selected.has(name)
  const plugins = []
  const compaction = compactionBasicConfig(options.compaction, compactionSchema)
  const delegationTools = workflow
    ? DELEGATION_TOOLS
    : new Set([...DELEGATION_TOOLS].filter(name => name !== 'workflow'))

  plugins.push({
    id: 'persona',
    name: '@deepseek-ai/dsh-persona',
    config: { prefix: typeof mode.instructions === 'string' && mode.instructions.trim() !== '' ? mode.instructions.trim() : DEFAULT_PERSONA },
  })
  plugins.push({
    id: 'agent-instructions',
    name: '@deepseek-ai/dsh-agent-instructions',
    config: { maxBytes: 65536 },
  })
  plugins.push({ id: 'time-context', name: '@deepseek-ai/dsh-time-context' })

  if (hasAny(selected, FS_TOOLS)) {
    plugins.push({
      id: 'tool-fs',
      name: '@deepseek-ai/dsh-tool-fs',
      config: {
        read: has('read'),
        readImage: has('read_image'),
        write: has('write'),
        edit: has('edit'),
        applyPatch: has('apply_patch'),
      },
    })
  }
  if (has('glob') || has('grep')) {
    plugins.push({
      id: 'tool-fs-search',
      name: '@deepseek-ai/dsh-tool-fs-search',
      config: { sampleOverCapGlobResults: false },
    })
  }
  if (platform === 'win32' && has('pwsh')) {
    plugins.push({ id: 'tool-pwsh', name: '@deepseek-ai/dsh-tool-pwsh' })
  }
  if (platform !== 'win32' && has('bash')) {
    plugins.push({ id: 'tool-bash', name: '@deepseek-ai/dsh-tool-bash' })
  }
  if (has('job_output') || has('job_list') || has('job_kill')) {
    plugins.push({ id: 'tool-jobs', name: '@deepseek-ai/dsh-tool-jobs' })
  }
  if (has('web_search') || has('web_fetch')) {
    plugins.push({
      id: 'tool-web',
      name: '@deepseek-ai/dsh-tool-web',
      config: {
        search: has('web_search'),
        fetch: has('web_fetch'),
        searchTimeoutMs: 60000,
      },
    })
  }
  if (has('todo_write')) {
    plugins.push({
      id: 'tool-todo',
      name: '@deepseek-ai/dsh-tool-todo',
      config: { allowParallelInProgress: true },
    })
  }
  if (hasAny(selected, GOAL_TOOLS)) {
    plugins.push({ id: 'tool-goal', name: '@deepseek-ai/dsh-tool-goal' })
  }
  if (has('ask_user_question')) {
    plugins.push({ id: 'tool-ask-user', name: '@deepseek-ai/dsh-tool-ask-user' })
  }
  if (has('present')) {
    plugins.push({ id: 'tool-present', name: '@deepseek-ai/dsh-tool-present' })
  }
  if (hasAny(selected, SCHEDULE_TOOLS)) {
    plugins.push({ id: 'tool-schedule', name: '@deepseek-ai/dsh-tool-schedule' })
  }
  if (has('skill')) {
    plugins.push({
      id: 'skill-filesystem',
      name: '@deepseek-ai/dsh-skill-filesystem',
      config: { watch: true },
    })
    plugins.push({ id: 'tool-skill', name: '@deepseek-ai/dsh-tool-skill' })
  }
  if (hasAny(selected, delegationTools)) {
    const delegationConfig = [
      {
        id: 'tool-subagent-control',
        name: '@deepseek-ai/dsh-tool-subagent-control',
        config: { interrupt: has('interrupt_agent') },
      },
      {
        id: 'tool-subagent',
        name: '@deepseek-ai/dsh-tool-subagent',
        config: {
          provider: 'spawn',
          toolName: 'subagent',
          modelSelection: true,
          modelDiscovery: has('list_subagent_models'),
        },
      },
      {
        id: 'tool-subagent-fork',
        name: '@deepseek-ai/dsh-tool-subagent',
        config: { provider: 'fork', toolName: 'subagent_fork' },
      },
      ...(workflow ? [
        {
          id: 'workflow-ptc',
          name: '@deepseek-ai/dsh-workflow-ptc',
          config: { provider: 'spawn' },
        },
        { id: 'tool-workflow', name: '@deepseek-ai/dsh-tool-workflow' },
      ] : []),
    ]
    plugins.push({
      id: 'delegation',
      name: 'cordis:group',
      group: true,
      // DSH 0.4 removed the workflow engine, so the group no longer isolates it.
      ...(workflow ? { isolate: { workflowEngine: true } } : {}),
      config: delegationConfig,
    })
  }
  if (has('cordis_inspect')) {
    plugins.push({ id: 'tool-cordis', name: '@deepseek-ai/dsh-tool-cordis' })
  }
  if (has('plugin_manager')) {
    plugins.push({ id: 'tool-plugin-manager', name: '@deepseek-ai/dsh-plugin-manager/tools' })
  }

  // Keep long sessions recoverable even in a lean mode. This group is part of
  // the composition, not a model-callable tool, and is isolated like Standard.
  plugins.push({
    id: 'compaction',
    name: 'cordis:group',
    group: true,
    isolate: { compaction: true, toolResultPruner: true },
    config: [
      {
        id: 'compaction-basic',
        name: '@deepseek-ai/dsh-compaction-basic',
        ...(compaction === undefined ? {} : { config: compaction }),
      },
      { id: 'command-compact', name: '@deepseek-ai/dsh-command-compact' },
      {
        id: 'tool-result-pruner',
        name: '@deepseek-ai/dsh-compaction-tool-result-pruner',
        config: { thresholdChars: 8192, headChars: 4096, tailChars: 1024 },
      },
    ],
  })

  const description = typeof mode.description === 'string' && mode.description.trim() !== ''
    ? mode.description.trim()
    : `自定义 Agent 模式 · ${mode.tools.length} 个工具`

  return {
    id: mode.id,
    name: mode.name,
    description,
    ...(Number.isFinite(options.order) ? { order: options.order } : {}),
    plugins,
  }
}
