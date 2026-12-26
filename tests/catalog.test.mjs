import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  buildPresetDefinition,
  getCatalog,
  getDefaultTools,
  getManagedToolNames,
  mirrorCompactionConfig,
  presetCompactionConfig,
  TOOL_GROUPS,
} from '../lib/catalog.js'
import { inject } from '../index.js'

const names = rows => rows.map(row => row.id)

test('catalog has unique tools and only one platform shell', () => {
  for (const platform of ['win32', 'linux']) {
    const tools = getManagedToolNames(platform)
    assert.equal(new Set(tools).size, tools.length)
    assert.equal(tools.includes('pwsh'), platform === 'win32')
    assert.equal(tools.includes('bash'), platform !== 'win32')
    assert.equal(tools.includes('read'), true)
    assert.equal(tools.includes('workflow'), true)
    assert.equal(tools.includes('plugin_manager'), true)
    assert.equal(tools.length, 34)
    const defaults = getDefaultTools(platform)
    assert.equal(defaults.every(name => tools.includes(name)), true)
    assert.equal(defaults.includes('pwsh'), platform === 'win32')
    assert.equal(defaults.includes('bash'), platform !== 'win32')
    assert.equal(defaults.includes('workflow'), false)
  }
  assert.equal(TOOL_GROUPS.length, 11)
})

test('empty mode mounts only baseline context', () => {
  const definition = buildPresetDefinition({
    id: 'ms-empty-a1b2', name: 'Empty', description: '', instructions: '', tools: [],
  }, { platform: 'win32', order: 100 })
  assert.deepEqual(names(definition.plugins), ['persona', 'agent-instructions', 'time-context', 'compaction'])
  assert.equal(definition.order, 100)
  assert.equal(definition.id, 'ms-empty-a1b2')
  assert.equal(definition.name, 'Empty')
  assert.match(definition.description, /0/)
  assert.deepEqual(definition.plugins[0].config, { prefix: 'You are a coding agent powered by the {{model}} model. Use the tools available in this mode carefully and follow the user\'s instructions.' })
})

test('filesystem switches are exact', () => {
  const definition = buildPresetDefinition({
    id: 'ms-read-a1b2', name: 'Read only', description: 'Reads files', instructions: 'Be brief.', tools: ['read', 'apply_patch'],
  }, { platform: 'linux' })
  const fs = definition.plugins.find(row => row.id === 'tool-fs')
  assert.deepEqual(fs.config, { read: true, readImage: false, write: false, edit: false, applyPatch: true })
  assert.equal(definition.plugins.find(row => row.id === 'persona').config.prefix, 'Be brief.')
  assert.equal(names(definition.plugins).includes('tool-fs-search'), false)
})

test('a partial multi-tool pack mounts with per-tool switches', () => {
  const definition = buildPresetDefinition({
    id: 'ms-research-a1b2', name: 'Research', tools: ['glob', 'job_output', 'web_fetch', 'todo_write', 'subagent', 'interrupt_agent'],
  }, { platform: 'win32' })
  const ids = names(definition.plugins)
  assert.equal(ids.includes('tool-pwsh'), false)
  assert.equal(ids.includes('tool-fs'), false)
  assert.equal(ids.includes('tool-fs-search'), true)
  assert.equal(ids.includes('tool-jobs'), true)
  assert.equal(ids.includes('tool-web'), true)
  assert.equal(ids.includes('tool-todo'), true)
  assert.equal(ids.includes('tool-goal'), false)
  assert.equal(ids.includes('delegation'), true)
  assert.equal(ids.includes('tool-schedule'), false)
  assert.equal(ids.includes('tool-ask-user'), false)
  assert.equal(ids.includes('tool-present'), false)
  assert.equal(ids.includes('tool-skill'), false)
  assert.equal(ids.includes('tool-cordis'), false)
  const fsSearch = definition.plugins.find(row => row.id === 'tool-fs-search')
  assert.deepEqual(fsSearch.config, { sampleOverCapGlobResults: false })
  const web = definition.plugins.find(row => row.id === 'tool-web')
  assert.deepEqual(web.config, { search: false, fetch: true, searchTimeoutMs: 60000 })
  assert.deepEqual(definition.plugins.find(row => row.id === 'tool-todo').config, { allowParallelInProgress: true })
  const delegation = definition.plugins.find(row => row.id === 'delegation')
  assert.equal(delegation.group, true)
  assert.deepEqual(delegation.isolate, { workflowEngine: true })
  assert.deepEqual(names(delegation.config), ['tool-subagent-control', 'tool-subagent', 'tool-subagent-fork', 'workflow-ptc', 'tool-workflow'])
  assert.deepEqual(delegation.config.find(row => row.id === 'tool-subagent-control').config, { interrupt: true })
  assert.deepEqual(delegation.config.find(row => row.id === 'tool-subagent').config, {
    provider: 'spawn', toolName: 'subagent', modelSelection: true, modelDiscovery: false,
  })
})

test('platform-specific shell and model discovery', () => {
  const selection = ['bash', 'list_subagent_models', 'ask_user_question', 'present', 'skill', 'schedule_view', 'create_goal', 'cordis_inspect', 'plugin_manager', 'workflow']
  const linux = buildPresetDefinition({ id: 'ms-linux-a1b2', name: 'Linux', tools: selection }, { platform: 'linux' })
  const windows = buildPresetDefinition({ id: 'ms-win-a1b2', name: 'Windows', tools: selection }, { platform: 'win32' })
  assert.equal(names(linux.plugins).includes('tool-bash'), true)
  assert.equal(names(windows.plugins).includes('tool-bash'), false)
  assert.equal(names(windows.plugins).includes('tool-pwsh'), false)
  for (const definition of [linux, windows]) {
    const delegation = definition.plugins.find(row => row.id === 'delegation')
    assert.equal(delegation.config.find(row => row.id === 'tool-subagent').config.modelDiscovery, true)
    assert.equal(delegation.config.find(row => row.id === 'tool-subagent-control').config.interrupt, false)
    for (const id of ['skill-filesystem', 'tool-skill', 'tool-goal', 'tool-ask-user', 'tool-present', 'tool-schedule', 'tool-cordis', 'tool-plugin-manager']) {
      assert.equal(names(definition.plugins).includes(id), true, `${id} should be mounted`)
    }
  }
})

test('definition is plain JSON and keeps caller metadata', () => {
  const mode = { id: 'ms-json-a1b2', name: 'JSON', description: '  ', tools: getDefaultTools('win32') }
  const definition = buildPresetDefinition(mode, { platform: 'win32', order: 130 })
  assert.deepEqual(JSON.parse(JSON.stringify(definition)), definition)
  assert.equal(definition.order, 130)
  assert.equal(definition.name, 'JSON')
  assert.equal(definition.description, '自定义 Agent 模式 · ' + mode.tools.length + ' 个工具')
})

test('compaction follows the host configuration when provided', () => {
  const host = {
    thresholdRatio: 0.8,
    headroomTokens: 16384,
    maxTokens: 8192,
    summarizationProvider: 'host-provider',
    summarizationModel: 'host-model',
    modelPolicies: [{ provider: 'p', model: 'm', maxTokens: 4096 }],
    auto: true,
  }
  const definition = buildPresetDefinition({
    id: 'ms-compact-a1b2', name: 'Compact', tools: [],
  }, { platform: 'win32', compaction: host })
  const row = definition.plugins
    .find(item => item.id === 'compaction')
    .config.find(item => item.id === 'compaction-basic')
  assert.deepEqual(row.config, host)
  assert.notEqual(row.config, host)
  row.config.maxTokens = 1
  assert.equal(host.maxTokens, 8192)

  const plain = buildPresetDefinition({ id: 'ms-plain-a1b2', name: 'Plain', tools: [] }, { platform: 'win32' })
  const plainRow = plain.plugins
    .find(item => item.id === 'compaction')
    .config.find(item => item.id === 'compaction-basic')
  assert.equal('config' in plainRow, false)
})

test('compaction settings are mirrored from a loaded preset declaration', () => {
  const entries = [
    {
      options: {
        name: '@deepseek-ai/dsh-agent-preset',
        config: {
          id: 'custom-first',
          plugins: [{ id: 'persona', name: '@deepseek-ai/dsh-persona' }],
        },
      },
    },
    {
      options: {
        name: '@deepseek-ai/dsh-agent-preset',
        config: {
          id: 'standard',
          plugins: [
            {
              id: 'compaction',
              name: 'cordis:group',
              group: true,
              isolate: { compaction: true, toolResultPruner: true },
              config: [
                {
                  id: 'compaction-basic',
                  name: '@deepseek-ai/dsh-compaction-basic',
                  config: {
                    headroomTokens: 16384,
                    maxTokens: 8192,
                    summarizationProvider: 'host-provider',
                    summarizationModel: 'host-model',
                    unknownKey: 'dropped',
                  },
                },
                { id: 'command-compact', name: '@deepseek-ai/dsh-command-compact' },
              ],
            },
          ],
        },
      },
    },
  ]
  const mirrored = presetCompactionConfig(entries, ['custom-first', 'standard'])
  assert.deepEqual(mirrored, {
    headroomTokens: 16384,
    maxTokens: 8192,
    summarizationProvider: 'host-provider',
    summarizationModel: 'host-model',
  })
  mirrored.maxTokens = 1
  assert.equal(presetCompactionConfig(entries, ['standard']).maxTokens, 8192)
  assert.equal(presetCompactionConfig([], ['standard']), undefined)
  assert.equal(mirrorCompactionConfig({ unknownKey: 1 }), undefined)
})

test('host plugin does not wait for a root compaction service', () => {
  assert.equal(inject.includes('compaction'), false)
})

test('catalog groups map to all managed tools', () => {
  const grouped = getCatalog('win32').flatMap(group => group.tools)
  assert.deepEqual(grouped, getManagedToolNames('win32'))
})

test('saved mode data is valid version 1 storage and maps to presets', () => {
  const store = JSON.parse(readFileSync(fileURLToPath(new URL('../data/modes.json', import.meta.url)), 'utf8'))
  assert.equal(store.version, 1)
  assert.equal(Array.isArray(store.modes), true)
  const ids = new Set()
  for (const mode of store.modes) {
    assert.match(mode.id, /^ms-[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(ids.has(mode.id), false)
    ids.add(mode.id)
    assert.equal(typeof mode.name, 'string')
    assert.equal(mode.name.trim().length > 0, true)
    assert.equal(Array.isArray(mode.tools), true)
    assert.equal(mode.tools.every(tool => typeof tool === 'string'), true)
    assert.equal(typeof mode.instructions, 'string')
    assert.equal(mode.instructions.includes('{{'), false)
    const definition = buildPresetDefinition(mode, { platform: 'win32' })
    assert.equal(definition.id, mode.id)
    assert.equal(Array.isArray(definition.plugins), true)
    assert.equal(JSON.parse(JSON.stringify(definition)).id, mode.id)
  }
})
