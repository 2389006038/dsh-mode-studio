/** Host half of Agent Mode Studio: durable modes, live presets and their API. */
import { randomBytes } from 'node:crypto'
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildPresetDefinition,
  DELEGATION_TOOLS,
  getCatalog,
  getDefaultTools,
  getManagedToolNames,
  mirrorCompactionConfig,
  presetCompactionConfig,
} from './lib/catalog.js'
import {
  COMPACTION_STORE_VERSION,
  CompactionConfigError,
  normalizeCompactionConfig,
  resolveEffectiveCompaction,
} from './lib/compaction.js'

export const name = 'mode-studio'
export const inject = ['agentPresets', 'tools', 'agents', 'connection']

const STUDIO_API = '/api/modeStudio'
const STORE_VERSION = 1
const ID_PATTERN = /^ms-[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATA_DIR = fileURLToPath(new URL('./data/', import.meta.url))
const DATA_FILE = path.join(DATA_DIR, 'modes.json')
const COMPACTION_FILE = path.join(DATA_DIR, 'compaction.json')

/**
 * Read the deployment's compaction-basic configuration as plain data.
 *
 * Generated presets isolate their own compaction group, so without this copy
 * they ignore the deployment's compaction settings and fall back to library
 * defaults. Hosts that provide a root `compaction` service are read first;
 * otherwise the declared settings of loaded presets are mirrored, which is
 * where Web hosts mount compaction-basic. Unknown keys are dropped to stay
 * valid for compaction-basic.
 * @param {object} ctx Plugin context on the Host tree.
 * @returns {object | undefined} Settings to forward, or undefined when no
 *   compatible compaction configuration is available.
 */
function hostCompactionConfig(ctx) {
  try {
    const direct = mirrorCompactionConfig(ctx.get('compaction')?.config)
    if (direct !== undefined) return direct
    const entries = ctx.get('loader')?.entries()
    if (entries === undefined) return undefined
    return presetCompactionConfig(entries, [ctx.agentPresets.defaultId, 'standard'])
  } catch (error) {
    ctx.logger?.warn?.(`mode-studio: could not read compaction settings: ${String(error)}`)
    return undefined
  }
}

class StudioError extends Error {
  constructor(code, message, status = 400, field) {
    super(message)
    this.name = 'StudioError'
    this.code = code
    this.status = status
    this.field = field
  }
}

function nowIso() {
  return new Date().toISOString()
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function makeId(name, taken) {
  const words = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .split('-')
    .filter(Boolean)
    .slice(0, 4)
    .join('-')
    .slice(0, 28)
    .replace(/-+$/g, '')
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const id = `ms-${words || 'mode'}-${randomBytes(2).toString('hex')}`
    if (!taken.has(id)) return id
  }
  throw new StudioError('id_generation_failed', 'Could not generate a unique mode id. Try again.', 500)
}

function validTimestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined
}

/** Keep only well-formed stored records. A bad row is skipped, never trusted. */
function normalizeStoredMode(raw) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined
  const id = typeof raw.id === 'string' ? raw.id : ''
  const name = cleanText(raw.name)
  if (!ID_PATTERN.test(id) || id.length > 64 || name === '' || name.length > 60) return undefined
  const description = typeof raw.description === 'string' ? raw.description.trim() : ''
  const instructions = typeof raw.instructions === 'string' ? raw.instructions.trim() : ''
  if (description.length > 240 || instructions.length > 4000 || instructions.includes('{{')) return undefined
  const tools = Array.isArray(raw.tools)
    ? [...new Set(raw.tools.filter(tool => typeof tool === 'string'))]
    : []
  if (tools.length !== (Array.isArray(raw.tools) ? raw.tools.length : 0)) return undefined
  const createdAt = validTimestamp(raw.createdAt) ?? nowIso()
  const updatedAt = validTimestamp(raw.updatedAt) ?? createdAt
  const order = Number.isFinite(raw.order) ? raw.order : undefined
  return { id, name, description, instructions, tools, createdAt, updatedAt, ...(order === undefined ? {} : { order }) }
}

function parseStore(text) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('The saved mode file is not valid JSON.')
  }
  if (typeof parsed !== 'object' || parsed === null || parsed.version !== STORE_VERSION || !Array.isArray(parsed.modes)) {
    throw new Error(`Expected a version ${STORE_VERSION} mode file.`)
  }
  const modes = []
  const warnings = []
  const ids = new Set()
  for (const raw of parsed.modes) {
    const mode = normalizeStoredMode(raw)
    if (mode === undefined) {
      warnings.push('A malformed mode record was skipped.')
      continue
    }
    if (ids.has(mode.id)) {
      warnings.push(`Duplicate mode id "${mode.id}" was skipped.`)
      continue
    }
    ids.add(mode.id)
    modes.push(mode)
  }
  return { modes, warnings }
}

async function writeStore(modes) {
  await mkdir(DATA_DIR, { recursive: true })
  const temporary = `${DATA_FILE}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`
  const body = `${JSON.stringify({ version: STORE_VERSION, modes }, null, 2)}\n`
  try {
    await writeFile(temporary, body, { encoding: 'utf8' })
    await rename(temporary, DATA_FILE)
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {})
    throw error
  }
}

async function writeCompactionStore(config) {
  if (config === null) {
    await rm(COMPACTION_FILE, { force: true })
    return
  }
  await mkdir(DATA_DIR, { recursive: true })
  const temporary = `${COMPACTION_FILE}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`
  const body = `${JSON.stringify({ version: COMPACTION_STORE_VERSION, config }, null, 2)}\n`
  try {
    await writeFile(temporary, body, { encoding: 'utf8' })
    await rename(temporary, COMPACTION_FILE)
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {})
    throw error
  }
}

export async function apply(ctx) {
  const logger = ctx.logger
  const platform = process.platform
  /** @type {{ id: string, name: string, description: string, instructions: string, tools: string[], createdAt: string, updatedAt: string, order: number }[]} */
  let modes = []
  let loadError = null
  let loadWarnings = []
  let preserveCorruptStore = false
  /** @type {object | null} */
  let compactionOverride = null
  let compactionLoadWarning = null
  let preserveCorruptCompaction = false
  /** @type {Map<string, { dispose: () => Promise<void>, def: object, mode: object }>} */
  const registrations = new Map()
  /** @type {Map<string, string>} */
  const registrationErrors = new Map()
  /** @type {Map<object, { dispose: () => void, presetId: string }>} */
  const agentRestrictions = new Map()
  let disposed = false
  let mutationQueue = Promise.resolve()
  let defaultRepairTask
  let defaultCheckTimer
  let defaultRepairRetries = 0

  function serializeMutation(task) {
    const run = mutationQueue.then(task, task)
    mutationQueue = run.then(() => undefined, () => undefined)
    return run
  }

  function nextOrder() {
    return modes.reduce((highest, mode) => Math.max(highest, mode.order ?? 0), 90) + 10
  }

  async function persistModes(next) {
    if (preserveCorruptStore) {
      const backup = `${DATA_FILE}.corrupt-${Date.now()}.json`
      try {
        await copyFile(DATA_FILE, backup)
        logger.warn(`mode-studio: unreadable saved data was preserved at ${backup}`)
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
    }
    await writeStore(next)
    preserveCorruptStore = false
    loadError = null
    loadWarnings = []
  }

  async function persistCompaction(config) {
    if (preserveCorruptCompaction) {
      const backup = `${COMPACTION_FILE}.corrupt-${Date.now()}.json`
      try {
        await copyFile(COMPACTION_FILE, backup)
        logger.warn(`mode-studio: unreadable saved compaction data was preserved at ${backup}`)
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
    }
    await writeCompactionStore(config)
    preserveCorruptCompaction = false
    compactionLoadWarning = null
  }

  function effectiveCompaction() {
    if (compactionOverride !== null) return structuredClone(compactionOverride)
    return hostCompactionConfig(ctx)
  }

  function compactionSnapshot() {
    const effective = resolveEffectiveCompaction(compactionOverride, hostCompactionConfig(ctx))
    return {
      source: effective.source,
      hasOverride: compactionOverride !== null,
      config: effective.config,
      ...(compactionLoadWarning === null ? {} : { loadWarning: compactionLoadWarning }),
    }
  }

  function hostTools() {
    const managed = new Set(getManagedToolNames(platform))
    let allTools
    try {
      allTools = ctx.tools.getAll()
    } catch (error) {
      logger.warn(`mode-studio: could not enumerate Host tools: ${String(error)}`)
      allTools = []
    }
    const seen = new Set()
    const result = []
    for (const tool of allTools) {
      if (tool === null || typeof tool !== 'object' || typeof tool.name !== 'string') continue
      if (tool.name === 'run_code' || managed.has(tool.name) || seen.has(tool.name)) continue
      seen.add(tool.name)
      result.push({
        name: tool.name,
        description: typeof tool.description === 'string' ? tool.description.replace(/\s+/g, ' ').slice(0, 240) : '',
      })
    }
    return result
  }

  function knownToolNames() {
    return new Set([...getManagedToolNames(platform), ...hostTools().map(tool => tool.name)])
  }

  function normalizeDraft(raw, known) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new StudioError('invalid_draft', 'The mode draft must be an object.', 400)
    }
    const name = cleanText(raw.name)
    if (name === '') throw new StudioError('name_required', 'Please enter a mode name.', 400, 'name')
    if (name.length > 60) throw new StudioError('name_too_long', 'Mode names can be at most 60 characters.', 400, 'name')
    const description = typeof raw.description === 'string' ? raw.description.trim() : ''
    if (description.length > 240) throw new StudioError('description_too_long', 'Descriptions can be at most 240 characters.', 400, 'description')
    const instructions = typeof raw.instructions === 'string' ? raw.instructions.trim() : ''
    if (instructions.length > 4000) throw new StudioError('instructions_too_long', 'Instructions can be at most 4000 characters.', 400, 'instructions')
    if (instructions.includes('{{')) {
      throw new StudioError('instructions_template_syntax', 'Mode instructions cannot contain double braces ({{...}}); remove them and try again.', 400, 'instructions')
    }
    if (!Array.isArray(raw.tools)) throw new StudioError('tools_required', 'Choose the tools for this mode.', 400, 'tools')
    const selected = []
    const seen = new Set()
    for (const candidate of raw.tools) {
      if (typeof candidate !== 'string') throw new StudioError('invalid_tool', 'Tool names must be strings.', 400, 'tools')
      if (seen.has(candidate)) continue
      if (!known.has(candidate)) throw new StudioError('unknown_tool', `Unknown or unavailable tool: ${candidate}`, 400, 'tools')
      seen.add(candidate)
      selected.push(candidate)
    }
    return { name, description, instructions, tools: selected }
  }

  async function assertUniqueName(candidateName, currentId) {
    const wanted = candidateName.toLocaleLowerCase()
    const roster = await ctx.agentPresets.list()
    for (const preset of roster) {
      if (preset.id === currentId) continue
      if (typeof preset.name === 'string' && preset.name.toLocaleLowerCase() === wanted) {
        throw new StudioError('duplicate_name', `An Agent mode named "${candidateName}" already exists. Choose another name.`, 409, 'name')
      }
    }
  }

  async function registerMode(mode) {
    const def = buildPresetDefinition(mode, {
      platform,
      order: mode.order,
      compaction: effectiveCompaction(),
    })
    const dispose = await ctx.agentPresets.register(def)
    const snapshot = { ...mode, tools: [...mode.tools] }
    registrations.set(mode.id, { dispose, def, mode: snapshot })
    registrationErrors.delete(mode.id)
  }

  async function unregisterMode(id) {
    const registration = registrations.get(id)
    if (registration === undefined) return
    registrations.delete(id)
    await registration.dispose()
  }

  async function brokenReason(id) {
    try {
      return (await ctx.agentPresets.list()).find(preset => preset.id === id)?.broken
    } catch (error) {
      return `Could not inspect the Agent preset: ${String(error)}`
    }
  }

  async function unregisterAllModes() {
    for (const mode of [...modes]) {
      try {
        await unregisterMode(mode.id)
      } catch (error) {
        logger.warn(`mode-studio: could not unregister ${mode.id} while updating compaction settings: ${String(error)}`)
      }
    }
  }

  async function registerAllModes(ignoreBrokenIds) {
    const nextErrors = new Map()
    let failure = null
    for (const mode of modes) {
      try {
        await registerMode(mode)
        const broken = await brokenReason(mode.id)
        if (broken !== undefined) {
          nextErrors.set(mode.id, broken)
          if (!ignoreBrokenIds.has(mode.id) && failure === null) {
            failure = new StudioError(
              'preset_failed',
              `The compaction settings were not saved because mode "${mode.name}" failed to activate: ${broken}`,
              422,
            )
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        nextErrors.set(mode.id, message)
        if (!ignoreBrokenIds.has(mode.id) && failure === null) {
          failure = error instanceof StudioError
            ? error
            : new StudioError(
              'preset_failed',
              `The compaction settings were not saved because mode "${mode.name}" failed to activate: ${message}`,
              422,
            )
        }
      }
    }
    registrationErrors.clear()
    for (const [id, message] of nextErrors) registrationErrors.set(id, message)
    return failure
  }

  async function replaceCompaction(nextOverride) {
    const previousOverride = compactionOverride
    const previouslyBroken = new Set(registrationErrors.keys())
    await unregisterAllModes()
    compactionOverride = nextOverride
    let failure = await registerAllModes(previouslyBroken)
    if (failure === null) {
      try {
        await persistCompaction(nextOverride)
      } catch (error) {
        failure = error
      }
    }
    if (failure !== null) {
      await unregisterAllModes()
      compactionOverride = previousOverride
      await registerAllModes(previouslyBroken)
      throw failure
    }
  }

  function notifyPresetRosterChanged() {
    // The shipped Agent-preset UI invalidates its cached roster on this
    // forwarded settings event. The registry itself is already live.
    try {
      ctx.emit('settings/document-updated', 'agent-preset-registry', Date.now())
    } catch (error) {
      logger.warn(`mode-studio: could not announce roster change: ${String(error)}`)
    }
  }

  /**
   * The preset registry stores the user's last default in a volatile
   * `selectedDefault` field and keeps it after its declaration disappears.
   * If that happens — or this studio deletes a mode that was the default —
   * new Sessions fail with `agent-preset/not-found`. Move the saved default
   * back to the deployment default (normally Standard) or the first healthy
   * preset, using the settings service's supported persistence path.
   * @returns {Promise<{ from: string | null, to: string } | null>} Repair details when a change was made.
   */
  async function ensureUsableDefault() {
    if (disposed) return null
    if (defaultRepairTask !== undefined) return defaultRepairTask
    defaultRepairTask = (async () => {
      const roster = await ctx.agentPresets.list()
      const healthy = roster.filter(preset => preset.broken === undefined)
      const current = ctx.agentPresets.defaultId ?? null
      if (current !== null && healthy.some(preset => preset.id === current)) {
        defaultRepairRetries = 0
        return null
      }

      const configuredDefault = ctx.agentPresets.config?.default
      const candidates = [configuredDefault, 'standard', ...healthy.map(preset => preset.id)]
      const target = candidates.find(id => typeof id === 'string' && id !== current && healthy.some(preset => preset.id === id))
      if (target === undefined) {
        logger.warn('mode-studio: the saved default Agent mode is unavailable, and no healthy fallback exists')
        return null
      }
      const settings = ctx.get('settings')
      if (settings === undefined || typeof settings.update !== 'function') {
        logger.warn(`mode-studio: default Agent mode "${String(current)}" is unavailable, but the settings service cannot repair it`)
        return null
      }
      await settings.update('agent-preset-registry', { selectedDefault: target })
      defaultRepairRetries = 0
      logger.warn(`mode-studio: default Agent mode "${String(current)}" is unavailable; restored "${target}"`)
      return { from: current, to: target }
    })().catch((error) => {
      logger.warn(`mode-studio: could not repair the saved default Agent mode: ${String(error)}`)
      if (!disposed && defaultRepairRetries < 3) {
        defaultRepairRetries += 1
        scheduleDefaultCheck(1500)
      }
      return null
    }).finally(() => {
      defaultRepairTask = undefined
    })
    return defaultRepairTask
  }

  /** Defer a repair until the Loader/HMR transaction that triggered it has settled. */
  function scheduleDefaultCheck(delay = 1000) {
    if (disposed) return
    if (defaultCheckTimer !== undefined) clearTimeout(defaultCheckTimer)
    defaultCheckTimer = setTimeout(() => {
      defaultCheckTimer = undefined
      if (!disposed) void ensureUsableDefault()
    }, delay)
    defaultCheckTimer.unref?.()
  }

  async function snapshot() {
    const roster = await ctx.agentPresets.list()
    const byId = new Map(roster.map(preset => [preset.id, preset]))
    const modesOut = []
    for (const mode of modes) {
      const info = byId.get(mode.id)
      let runtimeTools = []
      let runtimeError = null
      const broken = info?.broken ?? registrationErrors.get(mode.id)
      if (info !== undefined && info.broken === undefined) {
        try {
          const scope = await ctx.agentPresets.acquireScope(mode.id)
          try {
            runtimeTools = ctx.tools.getAll(scope.key).map(tool => tool.name).sort()
          } finally {
            await scope[Symbol.asyncDispose]()
          }
        } catch (error) {
          runtimeError = error instanceof Error ? error.message : String(error)
        }
      }
      modesOut.push({
        ...mode,
        tools: [...mode.tools],
        ...(broken === undefined ? {} : { broken }),
        runtimeTools,
        ...(runtimeError === null ? {} : { runtimeError }),
      })
    }
    return {
      version: STORE_VERSION,
      platform,
      modes: modesOut,
      compaction: compactionSnapshot(),
      catalog: getCatalog(platform),
      defaultTools: getDefaultTools(platform),
      hostTools: hostTools(),
      ...(loadError === null ? {} : { loadError }),
      ...(loadWarnings.length === 0 ? {} : { loadWarnings }),
    }
  }

  function applyAgentRestriction(agent) {
    if (disposed || agentRestrictions.has(agent)) return
    const presetId = ctx.agentPresets.composedPreset(agent.ctx)
    if (!presetId || !registrations.has(presetId)) return
    const registration = registrations.get(presetId)
    if (registration === undefined) return
    const selected = new Set(registration.mode.tools)
    const managed = new Set(getManagedToolNames(platform))
    const denied = new Set([...managed].filter(name => !selected.has(name)))
    let visibleNow = []
    try {
      visibleNow = ctx.tools.getAll(agent).map(tool => tool.name)
    } catch (error) {
      logger.warn(`mode-studio: could not inspect tools for ${String(agent.id)}: ${String(error)}`)
    }
    for (const name of visibleNow) {
      if (name !== 'run_code' && !managed.has(name) && !selected.has(name)) denied.add(name)
    }
    if (denied.size === 0) return
    try {
      const dispose = agent.ctx.effect(
        () => agent.ctx.tools.restrict({ deny: [...denied] }),
        'mode-studio: selected tools only',
      )
      agentRestrictions.set(agent, { dispose, presetId })
    } catch (error) {
      logger.warn(`mode-studio: could not apply tool selection to ${String(agent.id)}: ${String(error)}`)
    }
  }

  function clearAgentRestriction(agent) {
    const restriction = agentRestrictions.get(agent)
    if (restriction === undefined) return
    agentRestrictions.delete(agent)
    try {
      restriction.dispose()
    } catch (error) {
      logger.warn(`mode-studio: could not clear tool selection: ${String(error)}`)
    }
  }

  function reapplyAgentRestriction(agent) {
    clearAgentRestriction(agent)
    applyAgentRestriction(agent)
  }

  // The plugin's own cleanup must also remove registrations installed on
  // agent contexts, which do not unload when this plugin unloads.
  ctx.effect(() => async () => {
    disposed = true
    if (defaultCheckTimer !== undefined) {
      clearTimeout(defaultCheckTimer)
      defaultCheckTimer = undefined
    }
    for (const agent of [...agentRestrictions.keys()]) clearAgentRestriction(agent)
    for (const registration of [...registrations.values()]) {
      try {
        await registration.dispose()
      } catch (error) {
        logger.warn(`mode-studio: failed to unregister a mode during cleanup: ${String(error)}`)
      }
    }
    registrations.clear()
  }, 'mode-studio: registrations and per-agent tool selections')

  try {
    const text = await readFile(DATA_FILE, 'utf8')
    const stored = parseStore(text)
    modes = stored.modes.map((mode, index) => ({ ...mode, order: mode.order ?? 100 + index * 10 }))
    loadWarnings = stored.warnings
    for (const warning of loadWarnings) logger.warn(`mode-studio: ${warning}`)
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      loadError = error instanceof Error ? error.message : String(error)
      preserveCorruptStore = true
      logger.warn(`mode-studio: saved modes could not be loaded: ${loadError}`)
    }
  }

  try {
    const text = await readFile(COMPACTION_FILE, 'utf8')
    const parsed = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null || parsed.version !== COMPACTION_STORE_VERSION || !('config' in parsed)) {
      throw new Error(`Expected a version ${COMPACTION_STORE_VERSION} compaction settings file.`)
    }
    compactionOverride = parsed.config === null ? null : normalizeCompactionConfig(parsed.config)
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      compactionLoadWarning = error instanceof Error ? error.message : String(error)
      preserveCorruptCompaction = true
      logger.warn(`mode-studio: saved compaction settings could not be loaded: ${compactionLoadWarning}`)
    }
  }

  for (const mode of modes) {
    try {
      await registerMode(mode)
      const broken = await brokenReason(mode.id)
      if (broken !== undefined) registrationErrors.set(mode.id, broken)
    } catch (error) {
      registrationErrors.set(mode.id, error instanceof Error ? error.message : String(error))
      logger.warn(`mode-studio: mode ${mode.id} failed to register: ${String(error)}`)
    }
  }

  // New Agents bind to a preset before agent/created listeners run. A blank
  // Session can also switch presets through recompose, which is announced by
  // agent-preset/selected rather than another agent/created event.
  ctx.on('agent/created', ({ agent }) => {
    applyAgentRestriction(agent)
  })
  ctx.on('agent-preset/selected', (_sessionId, agentPreset) => {
    for (const agent of ctx.agents.list()) {
      if (ctx.agentPresets.composedPreset(agent.ctx) === agentPreset) reapplyAgentRestriction(agent)
    }
  })
  ctx.on('agent/disposed', ({ agent }) => {
    clearAgentRestriction(agent)
  })
  ctx.on('plugin-manager/changed', () => {
    scheduleDefaultCheck(1000)
  })
  ctx.on('app-boot/config-reload', () => {
    scheduleDefaultCheck(1000)
  })

  // Cover Agents that were already alive when this Host plugin (re)loaded.
  for (const agent of ctx.agents.list()) applyAgentRestriction(agent)
  // Also recover a stale saved default left by an earlier external deletion,
  // after the current activation/HMR transaction has finished.
  scheduleDefaultCheck(1000)

  async function handleAction(body) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new StudioError('invalid_request', 'Expected a JSON request object.', 400)
    }
    const action = body.action
    if (action === 'state') {
      await ensureUsableDefault()
      return { state: await snapshot() }
    }

    if (action === 'create') {
      const known = knownToolNames()
      const draft = normalizeDraft(body.draft, known)
      await assertUniqueName(draft.name)
      const roster = await ctx.agentPresets.list()
      const taken = new Set([...roster.map(preset => preset.id), ...modes.map(mode => mode.id)])
      const id = makeId(draft.name, taken)
      const timestamp = nowIso()
      const mode = { id, ...draft, createdAt: timestamp, updatedAt: timestamp, order: nextOrder() }
      await registerMode(mode)
      let broken
      try {
        broken = await brokenReason(id)
        if (broken === undefined) {
          await persistModes([...modes, mode])
        }
      } catch (error) {
        broken = undefined
        await unregisterMode(id).catch(() => {})
        throw error
      }
      if (broken !== undefined) {
        await unregisterMode(id).catch(() => {})
        throw new StudioError('preset_failed', `The mode was not saved because its composition failed to activate: ${broken}`, 422)
      }
      modes = [...modes, mode]
      registrationErrors.delete(id)
      const defaultRepair = await ensureUsableDefault()
      notifyPresetRosterChanged()
      return { modeId: id, state: await snapshot(), ...(defaultRepair === null ? {} : { defaultRepair }) }
    }

    if (action === 'update') {
      const id = body.id
      const index = modes.findIndex(mode => mode.id === id)
      if (index < 0) throw new StudioError('not_found', 'That Agent mode no longer exists. Refresh the list.', 404)
      const known = knownToolNames()
      const draft = normalizeDraft(body.draft, known)
      await assertUniqueName(draft.name, id)
      const previous = modes[index]
      const updated = { ...previous, ...draft, updatedAt: nowIso() }
      const next = modes.map((mode, i) => i === index ? updated : mode)
      await unregisterMode(id)
      try {
        await registerMode(updated)
        const broken = await brokenReason(id)
        if (broken !== undefined) throw new StudioError('preset_failed', `The mode was not saved because its composition failed to activate: ${broken}`, 422)
        await persistModes(next)
      } catch (error) {
        await unregisterMode(id).catch(() => {})
        try {
          await registerMode(previous)
        } catch (restoreError) {
          logger.warn(`mode-studio: could not restore ${id} after a failed update: ${String(restoreError)}`)
        }
        throw error
      }
      modes = next
      registrationErrors.delete(id)
      const defaultRepair = await ensureUsableDefault()
      notifyPresetRosterChanged()
      return { modeId: id, state: await snapshot(), ...(defaultRepair === null ? {} : { defaultRepair }) }
    }

    if (action === 'delete') {
      const id = body.id
      const index = modes.findIndex(mode => mode.id === id)
      if (index < 0) throw new StudioError('not_found', 'That Agent mode no longer exists. Refresh the list.', 404)
      const previous = modes[index]
      const next = modes.filter(mode => mode.id !== id)
      await unregisterMode(id)
      try {
        await persistModes(next)
      } catch (error) {
        await registerMode(previous).catch(restoreError => logger.warn(`mode-studio: could not restore ${id} after a failed delete: ${String(restoreError)}`))
        throw error
      }
      modes = next
      registrationErrors.delete(id)
      const defaultRepair = await ensureUsableDefault()
      notifyPresetRosterChanged()
      return { modeId: id, state: await snapshot(), ...(defaultRepair === null ? {} : { defaultRepair }) }
    }

    if (action === 'save-compaction') {
      let normalized
      try {
        normalized = normalizeCompactionConfig(body.config)
      } catch (error) {
        if (error instanceof CompactionConfigError) {
          throw new StudioError('invalid_compaction', error.message, 400, error.field || undefined)
        }
        throw error
      }
      await replaceCompaction(normalized)
      notifyPresetRosterChanged()
      return { state: await snapshot() }
    }

    if (action === 'reset-compaction') {
      await replaceCompaction(null)
      notifyPresetRosterChanged()
      return { state: await snapshot() }
    }

    throw new StudioError('unknown_action', `Unknown action: ${String(action)}`, 400)
  }

  ctx.effect(() => ctx.connection.fetch.register({
    path: STUDIO_API,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
      let body
      try {
        body = await request.json()
      } catch {
        return new Response(JSON.stringify({ ok: false, error: { code: 'invalid_json', message: 'Request body must be valid JSON.' } }), { status: 400, headers })
      }
      try {
        const value = await serializeMutation(() => handleAction(body))
        return new Response(JSON.stringify({ ok: true, ...value }), { status: 200, headers })
      } catch (error) {
        const status = error instanceof StudioError ? error.status : 500
        const code = error instanceof StudioError ? error.code : 'operation_failed'
        const message = error instanceof Error ? error.message : String(error)
        if (!(error instanceof StudioError)) logger.warn(`mode-studio: request failed: ${String(error)}`)
        return new Response(JSON.stringify({ ok: false, error: { code, message, ...(error instanceof StudioError && error.field ? { field: error.field } : {}) } }), { status, headers })
      }
    },
  }), 'mode-studio: browser API')

  if (modes.length > 0) notifyPresetRosterChanged()
}
