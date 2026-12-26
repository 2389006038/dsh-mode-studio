/**
 * Compaction-basic settings validation and form shaping for Agent Mode Studio.
 *
 * Mirrors the load-time rules of `@deepseek-ai/dsh-compaction-basic` so the
 * plugin can reject invalid settings before a generated preset fails to
 * activate. Dependency-free so the Host half and tests can import it directly.
 */

export const COMPACTION_STORE_VERSION = 1

const POLICY_CONFIG_KEYS = [
  'thresholdRatio',
  'headroomTokens',
  'retainRatio',
  'retainTokens',
  'summarizationProvider',
  'summarizationModel',
  'maxTokens',
  'compactionRetries',
  'maxOverflowRetries',
]

const TOP_LEVEL_KEYS = new Set([...POLICY_CONFIG_KEYS, 'modelPolicies', 'auto'])
const MODEL_POLICY_KEYS = new Set(['provider', 'model', ...POLICY_CONFIG_KEYS])

export const COMPACTION_DEFAULTS = Object.freeze({
  thresholdRatio: 0.8,
  headroomTokens: 65536,
  retainRatio: 0.16,
  compactionRetries: 1,
  maxOverflowRetries: 1,
  auto: true,
})

/** Validation failure with the dotted field path that caused it. */
export class CompactionConfigError extends Error {
  /**
   * @param {string} field Field path such as `thresholdRatio` or `modelPolicies[0].maxTokens`.
   * @param {string} message Actionable validation message.
   */
  constructor(field, message) {
    super(message)
    this.name = 'CompactionConfigError'
    this.field = field
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function assertRatio(field, value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 1) {
    throw new CompactionConfigError(field, `${field} (${String(value)}) must be a number in (0, 1].`)
  }
}

function assertNonNegativeInteger(field, value) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new CompactionConfigError(field, `${field} (${String(value)}) must be a non-negative integer.`)
  }
}

function assertPositiveInteger(field, value) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new CompactionConfigError(field, `${field} (${String(value)}) must be a positive integer.`)
  }
}

function normalizePolicyFields(source, prefix) {
  const field = name => (prefix === '' ? name : `${prefix}.${name}`)
  const scope = prefix === '' ? 'Compaction settings' : prefix.replace(/\.$/, '')
  const output = {}
  if (source.thresholdRatio !== undefined) {
    assertRatio(field('thresholdRatio'), source.thresholdRatio)
    output.thresholdRatio = source.thresholdRatio
  }
  if (source.headroomTokens !== undefined) {
    assertNonNegativeInteger(field('headroomTokens'), source.headroomTokens)
    output.headroomTokens = source.headroomTokens
  }
  if (source.retainRatio !== undefined) {
    assertRatio(field('retainRatio'), source.retainRatio)
    output.retainRatio = source.retainRatio
  }
  if (source.retainTokens !== undefined) {
    assertNonNegativeInteger(field('retainTokens'), source.retainTokens)
    output.retainTokens = source.retainTokens
  }
  if (output.retainRatio !== undefined && output.retainTokens !== undefined) {
    throw new CompactionConfigError(
      field('retainRatio'),
      `${scope} cannot set retainRatio and retainTokens together.`,
    )
  }
  if (source.maxTokens !== undefined) {
    assertPositiveInteger(field('maxTokens'), source.maxTokens)
    output.maxTokens = source.maxTokens
  }
  if (source.compactionRetries !== undefined) {
    assertNonNegativeInteger(field('compactionRetries'), source.compactionRetries)
    output.compactionRetries = source.compactionRetries
  }
  if (source.maxOverflowRetries !== undefined) {
    assertNonNegativeInteger(field('maxOverflowRetries'), source.maxOverflowRetries)
    output.maxOverflowRetries = source.maxOverflowRetries
  }

  const provider = source.summarizationProvider
  const model = source.summarizationModel
  if (provider !== undefined && typeof provider !== 'string') {
    throw new CompactionConfigError(field('summarizationProvider'), `${field('summarizationProvider')} must be a string.`)
  }
  if (model !== undefined && typeof model !== 'string') {
    throw new CompactionConfigError(field('summarizationModel'), `${field('summarizationModel')} must be a string.`)
  }
  if (provider !== undefined || model !== undefined) {
    if (provider === undefined || model === undefined) {
      throw new CompactionConfigError(
        field('summarizationProvider'),
        `${scope}: summarizationProvider and summarizationModel must be set together.`,
      )
    }
    const trimmedProvider = provider.trim()
    const trimmedModel = model.trim()
    if ((trimmedProvider.length === 0) !== (trimmedModel.length === 0)) {
      throw new CompactionConfigError(
        field('summarizationProvider'),
        `${scope}: summarizationProvider and summarizationModel must both be empty or both be non-empty.`,
      )
    }
    if (trimmedProvider !== '') {
      output.summarizationProvider = trimmedProvider
      output.summarizationModel = trimmedModel
    }
  }
  return output
}

function validateRetentionRatio(field, thresholdRatio, retention) {
  if (retention.retainRatio !== undefined && retention.retainRatio >= thresholdRatio) {
    throw new CompactionConfigError(
      `${field}retainRatio`,
      `${field}retainRatio (${retention.retainRatio}) must be less than the resolved thresholdRatio (${thresholdRatio}).`,
    )
  }
}

/**
 * Validate and normalize plain compaction-basic settings.
 *
 * Unknown keys, wrong types and cross-field conflicts are rejected the same
 * way compaction-basic rejects them at load time. Empty summarization pairs
 * are omitted so the model of the latest routed request is used.
 *
 * @param {unknown} raw Untrusted settings object.
 * @returns {object} Detached settings safe to persist and forward to presets.
 */
export function normalizeCompactionConfig(raw) {
  if (!isRecord(raw)) {
    throw new CompactionConfigError('', 'Compaction settings must be an object.')
  }
  for (const key of Object.keys(raw)) {
    if (!TOP_LEVEL_KEYS.has(key)) {
      throw new CompactionConfigError(key, `Unknown compaction setting "${key}".`)
    }
  }
  const output = normalizePolicyFields(raw, '')
  const thresholdRatio = output.thresholdRatio ?? COMPACTION_DEFAULTS.thresholdRatio
  const headroomTokens = output.headroomTokens ?? COMPACTION_DEFAULTS.headroomTokens
  const maxTokens = output.maxTokens ?? headroomTokens
  if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
    throw new CompactionConfigError(
      'maxTokens',
      `maxTokens (${String(maxTokens)}) must be a positive integer; set maxTokens explicitly when headroomTokens is 0.`,
    )
  }

  const topRetention = output.retainTokens !== undefined
    ? { retainTokens: output.retainTokens }
    : { retainRatio: output.retainRatio ?? COMPACTION_DEFAULTS.retainRatio }
  validateRetentionRatio('', thresholdRatio, topRetention)

  if (raw.auto !== undefined && typeof raw.auto !== 'boolean') {
    throw new CompactionConfigError('auto', 'Compaction setting auto must be a boolean.')
  }
  if (raw.auto !== undefined) output.auto = raw.auto

  if (raw.modelPolicies !== undefined) {
    if (!Array.isArray(raw.modelPolicies)) {
      throw new CompactionConfigError('modelPolicies', 'Compaction setting modelPolicies must be an array.')
    }
    const seen = new Set()
    output.modelPolicies = raw.modelPolicies.map((source, index) => {
      const prefix = `modelPolicies[${index}]`
      if (!isRecord(source)) {
        throw new CompactionConfigError(prefix, `${prefix} must be an object.`)
      }
      for (const key of Object.keys(source)) {
        if (!MODEL_POLICY_KEYS.has(key)) {
          throw new CompactionConfigError(`${prefix}.${key}`, `${prefix}: unknown key "${key}".`)
        }
      }
      if (typeof source.provider !== 'string' || source.provider.trim() === '') {
        throw new CompactionConfigError(`${prefix}.provider`, `${prefix}.provider must be a non-empty string.`)
      }
      if (typeof source.model !== 'string' || source.model.trim() === '') {
        throw new CompactionConfigError(`${prefix}.model`, `${prefix}.model must be a non-empty string.`)
      }
      const provider = source.provider.trim()
      const model = source.model.trim()
      const key = `${provider}\u0000${model}`
      if (seen.has(key)) {
        throw new CompactionConfigError(`${prefix}.provider`, `${prefix}: duplicate model policy for ${provider}/${model}.`)
      }
      seen.add(key)
      const fields = normalizePolicyFields(source, prefix)
      const policy = { provider, model, ...fields }

      const policyThresholdRatio = policy.thresholdRatio ?? thresholdRatio
      const policyRetention = policy.retainTokens !== undefined
        ? { retainTokens: policy.retainTokens }
        : policy.retainRatio !== undefined
          ? { retainRatio: policy.retainRatio }
          : topRetention
      validateRetentionRatio(`${prefix}.`, policyThresholdRatio, policyRetention)

      let policyMaxTokens = policy.maxTokens
      if (policyMaxTokens === undefined && output.maxTokens === undefined && policy.headroomTokens !== undefined) {
        policyMaxTokens = policy.headroomTokens
      }
      policyMaxTokens = policyMaxTokens ?? maxTokens
      if (!Number.isInteger(policyMaxTokens) || policyMaxTokens <= 0) {
        throw new CompactionConfigError(
          `${prefix}.maxTokens`,
          `${prefix}.maxTokens (${String(policyMaxTokens)}) must be a positive integer.`,
        )
      }
      return policy
    })
  }
  return output
}

/**
 * Expand stored or host settings into the complete shape shown by the editor.
 *
 * @param {unknown} raw Partial compaction-basic configuration.
 * @returns {object} Complete form-ready configuration.
 */
export function completeCompactionConfig(raw) {
  const source = isRecord(raw) ? raw : {}
  const headroomTokens = source.headroomTokens ?? COMPACTION_DEFAULTS.headroomTokens
  const maxTokens = source.maxTokens ?? headroomTokens
  const config = {
    thresholdRatio: source.thresholdRatio ?? COMPACTION_DEFAULTS.thresholdRatio,
    headroomTokens,
    maxTokens,
    compactionRetries: source.compactionRetries ?? COMPACTION_DEFAULTS.compactionRetries,
    maxOverflowRetries: source.maxOverflowRetries ?? COMPACTION_DEFAULTS.maxOverflowRetries,
    summarizationProvider: typeof source.summarizationProvider === 'string' ? source.summarizationProvider : '',
    summarizationModel: typeof source.summarizationModel === 'string' ? source.summarizationModel : '',
    modelPolicies: Array.isArray(source.modelPolicies)
      ? JSON.parse(JSON.stringify(source.modelPolicies))
      : [],
    auto: typeof source.auto === 'boolean' ? source.auto : COMPACTION_DEFAULTS.auto,
  }
  if (source.retainTokens !== undefined) {
    config.retainTokens = source.retainTokens
  } else {
    config.retainRatio = source.retainRatio ?? COMPACTION_DEFAULTS.retainRatio
  }
  return config
}

/**
 * Pick the settings used by generated presets and describe where they came from.
 *
 * @param {object | null | undefined} override Plugin-saved override.
 * @param {object | null | undefined} host Settings mirrored from the host.
 * @returns {{ source: 'plugin' | 'host' | 'default', config: object }}
 */
export function resolveEffectiveCompaction(override, host) {
  if (override !== null && override !== undefined) {
    return { source: 'plugin', config: completeCompactionConfig(override) }
  }
  if (host !== null && host !== undefined) {
    return { source: 'host', config: completeCompactionConfig(host) }
  }
  return { source: 'default', config: completeCompactionConfig(undefined) }
}
