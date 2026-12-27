/**
 * Compaction-basic settings validation and form shaping for Agent Mode Studio.
 *
 * Mirrors the load-time rules of `@deepseek-ai/dsh-compaction-basic` so the
 * plugin can reject invalid settings before a generated preset fails to
 * activate. Two schema generations are supported:
 *
 * - `v1` (DSH 0.2.3 / 0.3.0): tail retention is always active, retries use
 *   `compactionRetries`, and pressure subtracts the output reservation.
 * - `v2` (DSH 0.4.0): tail retention is opt-in via `retainTail`, recent
 *   dialogue quotes are capped with `quoteRatio`/`quoteTokens`, and pressure
 *   only subtracts `headroomTokens`.
 *
 * Dependency-free so the Host half and tests can import it directly.
 */

export const COMPACTION_STORE_VERSION = 1

export const COMPACTION_SCHEMA_V1 = 'v1'
export const COMPACTION_SCHEMA_V2 = 'v2'

const POLICY_CONFIG_KEYS_V1 = [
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

const POLICY_CONFIG_KEYS_V2 = [
  'thresholdRatio',
  'headroomTokens',
  'retainTail',
  'retainRatio',
  'retainTokens',
  'quoteRatio',
  'quoteTokens',
  'quoteBeforeSummary',
  'includeFailedToolCalls',
  'summarizationProvider',
  'summarizationModel',
  'maxTokens',
  'minSummaryTokens',
  'maxSummaryOmissions',
  'summaryToolResultLimits',
  'maxPressureFailures',
  'maxOverflowRetries',
]

const SCHEMA_KEYS = {
  v1: {
    policy: POLICY_CONFIG_KEYS_V1,
    official: new Set([...POLICY_CONFIG_KEYS_V1, 'modelPolicies', 'auto']),
    topLevel: new Set([...POLICY_CONFIG_KEYS_V1, 'modelPolicies', 'auto', 'summaryFallbacks']),
    modelPolicy: new Set(['provider', 'model', ...POLICY_CONFIG_KEYS_V1]),
  },
  v2: {
    policy: POLICY_CONFIG_KEYS_V2,
    official: new Set([...POLICY_CONFIG_KEYS_V2, 'modelPolicies', 'auto']),
    topLevel: new Set([...POLICY_CONFIG_KEYS_V2, 'modelPolicies', 'auto', 'summaryFallbacks']),
    modelPolicy: new Set(['provider', 'model', ...POLICY_CONFIG_KEYS_V2]),
  },
}

/** Maximum number of fallback summarization routes a custom mode may declare. */
export const SUMMARY_FALLBACK_LIMIT = 2

/** Code-point length of the tool-result pruner marker (`\n\n[...]\n\n` with line breaks). */
export const PRUNE_MARKER_CHARS = 39

export const COMPACTION_DEFAULTS = Object.freeze({
  thresholdRatio: 0.8,
  headroomTokens: 65536,
  retainRatio: 0.16,
  compactionRetries: 1,
  maxOverflowRetries: 1,
  auto: true,
})

export const COMPACTION_DEFAULTS_V2 = Object.freeze({
  thresholdRatio: 0.9,
  headroomTokens: 32768,
  maxTokens: 65536,
  retainTail: false,
  retainRatio: 0.16,
  quoteRatio: 0.16,
  quoteTokens: 32768,
  quoteBeforeSummary: false,
  includeFailedToolCalls: false,
  minSummaryTokens: 16384,
  maxSummaryOmissions: 3,
  summaryToolResultLimits: Object.freeze({
    thresholdChars: 2048,
    headChars: 1536,
    tailChars: 448,
  }),
  maxPressureFailures: 3,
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

function resolveSchema(schema) {
  return schema === COMPACTION_SCHEMA_V2 ? COMPACTION_SCHEMA_V2 : COMPACTION_SCHEMA_V1
}

/**
 * Official top-level compaction-basic keys for one schema, used when mirroring
 * host or preset settings through plain preset definitions.
 * @param {'v1' | 'v2'} [schema]
 * @returns {string[]}
 */
export function compactionConfigKeys(schema = COMPACTION_SCHEMA_V1) {
  return [...SCHEMA_KEYS[resolveSchema(schema)].official]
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

function assertBoolean(field, value) {
  if (typeof value !== 'boolean') {
    throw new CompactionConfigError(field, `${field} (${String(value)}) must be a boolean.`)
  }
}

function normalizePolicyFields(source, prefix, schema) {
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
  if (schema === 'v2' && source.retainTail !== undefined) {
    assertBoolean(field('retainTail'), source.retainTail)
    output.retainTail = source.retainTail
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
  if (schema === 'v2') {
    if (source.quoteRatio !== undefined) {
      assertRatio(field('quoteRatio'), source.quoteRatio)
      output.quoteRatio = source.quoteRatio
    }
    if (source.quoteTokens !== undefined) {
      assertNonNegativeInteger(field('quoteTokens'), source.quoteTokens)
      output.quoteTokens = source.quoteTokens
    }
    if (source.quoteBeforeSummary !== undefined) {
      assertBoolean(field('quoteBeforeSummary'), source.quoteBeforeSummary)
      output.quoteBeforeSummary = source.quoteBeforeSummary
    }
    if (source.includeFailedToolCalls !== undefined) {
      assertBoolean(field('includeFailedToolCalls'), source.includeFailedToolCalls)
      output.includeFailedToolCalls = source.includeFailedToolCalls
    }
  }
  if (source.maxTokens !== undefined) {
    assertPositiveInteger(field('maxTokens'), source.maxTokens)
    output.maxTokens = source.maxTokens
  }
  if (schema === 'v2') {
    if (source.minSummaryTokens !== undefined) {
      assertPositiveInteger(field('minSummaryTokens'), source.minSummaryTokens)
      output.minSummaryTokens = source.minSummaryTokens
    }
    if (source.maxSummaryOmissions !== undefined) {
      assertNonNegativeInteger(field('maxSummaryOmissions'), source.maxSummaryOmissions)
      output.maxSummaryOmissions = source.maxSummaryOmissions
    }
    if (source.summaryToolResultLimits !== undefined) {
      const limitsField = field('summaryToolResultLimits')
      if (!isRecord(source.summaryToolResultLimits)) {
        throw new CompactionConfigError(limitsField, `${limitsField} must be an object.`)
      }
      const limits = {}
      const rawLimits = source.summaryToolResultLimits
      if (rawLimits.thresholdChars !== undefined) {
        assertPositiveInteger(`${limitsField}.thresholdChars`, rawLimits.thresholdChars)
        limits.thresholdChars = rawLimits.thresholdChars
      }
      if (rawLimits.headChars !== undefined) {
        assertNonNegativeInteger(`${limitsField}.headChars`, rawLimits.headChars)
        limits.headChars = rawLimits.headChars
      }
      if (rawLimits.tailChars !== undefined) {
        assertNonNegativeInteger(`${limitsField}.tailChars`, rawLimits.tailChars)
        limits.tailChars = rawLimits.tailChars
      }
      if (Object.keys(limits).length > 0) output.summaryToolResultLimits = limits
    }
    if (source.maxPressureFailures !== undefined) {
      assertPositiveInteger(field('maxPressureFailures'), source.maxPressureFailures)
      output.maxPressureFailures = source.maxPressureFailures
    }
  }
  if (schema === 'v1' && source.compactionRetries !== undefined) {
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

function mergeToolResultLimits(base, override) {
  return {
    thresholdChars: override?.thresholdChars ?? base.thresholdChars,
    headChars: override?.headChars ?? base.headChars,
    tailChars: override?.tailChars ?? base.tailChars,
  }
}

function assertToolResultLimitsFit(prefix, limits) {
  const keptChars = limits.headChars + PRUNE_MARKER_CHARS + limits.tailChars
  if (keptChars > limits.thresholdChars) {
    const field = prefix === '' ? 'summaryToolResultLimits' : `${prefix}.summaryToolResultLimits`
    throw new CompactionConfigError(
      field,
      `${field}: headChars + marker + tailChars (${keptChars}) must be at most thresholdChars (${limits.thresholdChars}).`,
    )
  }
}

function normalizeSummaryFallbacks(raw, primary) {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    throw new CompactionConfigError('summaryFallbacks', 'Compaction setting summaryFallbacks must be an array.')
  }
  if (raw.length > SUMMARY_FALLBACK_LIMIT) {
    throw new CompactionConfigError(
      'summaryFallbacks',
      `summaryFallbacks supports at most ${SUMMARY_FALLBACK_LIMIT} entries.`,
    )
  }
  const seen = new Set()
  if (primary !== undefined) seen.add(`${primary.provider}\u0000${primary.model}`)
  return raw.map((source, index) => {
    const prefix = `summaryFallbacks[${index}]`
    if (!isRecord(source)) {
      throw new CompactionConfigError(prefix, `${prefix} must be an object.`)
    }
    for (const key of Object.keys(source)) {
      if (key !== 'provider' && key !== 'model') {
        throw new CompactionConfigError(`${prefix}.${key}`, `${prefix}: unknown key "${key}".`)
      }
    }
    const provider = typeof source.provider === 'string' ? source.provider.trim() : ''
    const model = typeof source.model === 'string' ? source.model.trim() : ''
    if (provider === '') {
      throw new CompactionConfigError(`${prefix}.provider`, `${prefix}.provider must be a non-empty string.`)
    }
    if (model === '') {
      throw new CompactionConfigError(`${prefix}.model`, `${prefix}.model must be a non-empty string.`)
    }
    const key = `${provider}\u0000${model}`
    if (seen.has(key)) {
      throw new CompactionConfigError(
        `${prefix}.provider`,
        `${prefix}: duplicate summarization route ${provider}/${model}.`,
      )
    }
    seen.add(key)
    return { provider, model }
  })
}

function normalizeModelPolicies(raw, schema, context) {
  if (!Array.isArray(raw)) {
    throw new CompactionConfigError('modelPolicies', 'Compaction setting modelPolicies must be an array.')
  }
  const keys = SCHEMA_KEYS[schema].modelPolicy
  const seen = new Set()
  return raw.map((source, index) => {
    const prefix = `modelPolicies[${index}]`
    if (!isRecord(source)) {
      throw new CompactionConfigError(prefix, `${prefix} must be an object.`)
    }
    for (const key of Object.keys(source)) {
      if (!keys.has(key)) {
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
    const fields = normalizePolicyFields(source, prefix, schema)
    const policy = { provider, model, ...fields }

    const policyThresholdRatio = policy.thresholdRatio ?? context.thresholdRatio
    const policyMaxTokens = policy.maxTokens
      ?? (context.explicitMaxTokens === undefined && policy.headroomTokens !== undefined
        ? policy.headroomTokens
        : undefined)
      ?? context.maxTokens
    if (!Number.isInteger(policyMaxTokens) || policyMaxTokens <= 0) {
      const message = schema === 'v1'
        ? `${prefix}.maxTokens (${String(policyMaxTokens)}) must be a positive integer; set maxTokens explicitly when headroomTokens is 0.`
        : `${prefix}.maxTokens (${String(policyMaxTokens)}) must be a positive integer.`
      throw new CompactionConfigError(`${prefix}.maxTokens`, message)
    }

    if (schema === 'v1') {
      const policyRetention = policy.retainTokens !== undefined
        ? { retainTokens: policy.retainTokens }
        : policy.retainRatio !== undefined
          ? { retainRatio: policy.retainRatio }
          : context.topRetention
      validateRetentionRatio(`${prefix}.`, policyThresholdRatio, policyRetention)
      return policy
    }

    const policyRetainTail = policy.retainTail ?? context.retainTail
    if (policyRetainTail) {
      const policyRetention = policy.retainTokens !== undefined
        ? { retainTokens: policy.retainTokens }
        : policy.retainRatio !== undefined
          ? { retainRatio: policy.retainRatio }
          : context.topRetention
      validateRetentionRatio(`${prefix}.`, policyThresholdRatio, policyRetention)
    }
    const configuredMinSummary = policy.minSummaryTokens ?? context.minSummaryTokens
    if (configuredMinSummary !== undefined && configuredMinSummary > policyMaxTokens) {
      throw new CompactionConfigError(
        `${prefix}.minSummaryTokens`,
        `${prefix}.minSummaryTokens (${configuredMinSummary}) must not exceed maxTokens (${policyMaxTokens}).`,
      )
    }
    assertToolResultLimitsFit(prefix, mergeToolResultLimits(context.topToolResultLimits, policy.summaryToolResultLimits))
    return policy
  })
}

function normalizeCompactionConfigV1(raw) {
  if (!isRecord(raw)) {
    throw new CompactionConfigError('', 'Compaction settings must be an object.')
  }
  for (const key of Object.keys(raw)) {
    if (!SCHEMA_KEYS.v1.topLevel.has(key)) {
      throw new CompactionConfigError(key, `Unknown compaction setting "${key}".`)
    }
  }
  const output = normalizePolicyFields(raw, '', 'v1')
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

  const primarySummary = output.summarizationProvider === undefined
    ? undefined
    : { provider: output.summarizationProvider, model: output.summarizationModel }
  const fallbacks = normalizeSummaryFallbacks(raw.summaryFallbacks, primarySummary)
  if (fallbacks.length > 0) output.summaryFallbacks = fallbacks

  if (raw.modelPolicies !== undefined) {
    output.modelPolicies = normalizeModelPolicies(raw.modelPolicies, 'v1', {
      thresholdRatio,
      maxTokens,
      explicitMaxTokens: output.maxTokens,
      topRetention,
    })
  }
  return output
}

function normalizeCompactionConfigV2(raw) {
  if (!isRecord(raw)) {
    throw new CompactionConfigError('', 'Compaction settings must be an object.')
  }
  for (const key of Object.keys(raw)) {
    if (!SCHEMA_KEYS.v2.topLevel.has(key)) {
      throw new CompactionConfigError(key, `Unknown compaction setting "${key}".`)
    }
  }
  const output = normalizePolicyFields(raw, '', 'v2')
  const thresholdRatio = output.thresholdRatio ?? COMPACTION_DEFAULTS_V2.thresholdRatio
  const headroomTokens = output.headroomTokens ?? COMPACTION_DEFAULTS_V2.headroomTokens
  const maxTokens = output.maxTokens ?? output.headroomTokens ?? COMPACTION_DEFAULTS_V2.maxTokens
  if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
    throw new CompactionConfigError(
      'maxTokens',
      `maxTokens (${String(maxTokens)}) must be a positive integer; set maxTokens explicitly when headroomTokens is 0.`,
    )
  }
  const retainTail = output.retainTail ?? COMPACTION_DEFAULTS_V2.retainTail
  const topRetention = output.retainTokens !== undefined
    ? { retainTokens: output.retainTokens }
    : { retainRatio: output.retainRatio ?? COMPACTION_DEFAULTS_V2.retainRatio }
  if (retainTail) validateRetentionRatio('', thresholdRatio, topRetention)
  const topToolResultLimits = mergeToolResultLimits(COMPACTION_DEFAULTS_V2.summaryToolResultLimits, output.summaryToolResultLimits)
  assertToolResultLimitsFit('', topToolResultLimits)
  if (output.minSummaryTokens !== undefined && output.minSummaryTokens > maxTokens) {
    throw new CompactionConfigError(
      'minSummaryTokens',
      `minSummaryTokens (${output.minSummaryTokens}) must not exceed maxTokens (${maxTokens}).`,
    )
  }

  // Keep the retention mode explicit in persisted settings so a later load
  // cannot mistake a v2 config for a legacy v1 one that always retained a tail.
  output.retainTail = retainTail

  if (raw.auto !== undefined && typeof raw.auto !== 'boolean') {
    throw new CompactionConfigError('auto', 'Compaction setting auto must be a boolean.')
  }
  if (raw.auto !== undefined) output.auto = raw.auto

  const primarySummary = output.summarizationProvider === undefined
    ? undefined
    : { provider: output.summarizationProvider, model: output.summarizationModel }
  const fallbacks = normalizeSummaryFallbacks(raw.summaryFallbacks, primarySummary)
  if (fallbacks.length > 0) output.summaryFallbacks = fallbacks

  if (raw.modelPolicies !== undefined) {
    output.modelPolicies = normalizeModelPolicies(raw.modelPolicies, 'v2', {
      thresholdRatio,
      maxTokens,
      explicitMaxTokens: output.maxTokens,
      retainTail,
      topRetention,
      topToolResultLimits,
      minSummaryTokens: output.minSummaryTokens,
    })
  }
  return output
}

/**
 * Validate and normalize plain compaction-basic settings.
 *
 * Unknown keys, wrong types and cross-field conflicts are rejected the same
 * way compaction-basic rejects them at load time. Empty summarization pairs
 * are omitted so the model of the latest routed request is used.
 *
 * @param {unknown} raw Untrusted settings object.
 * @param {'v1' | 'v2'} [schema] Host compaction-basic configuration schema.
 * @returns {object} Detached settings safe to persist and forward to presets.
 */
export function normalizeCompactionConfig(raw, schema = COMPACTION_SCHEMA_V1) {
  return resolveSchema(schema) === COMPACTION_SCHEMA_V2
    ? normalizeCompactionConfigV2(raw)
    : normalizeCompactionConfigV1(raw)
}

function completeSummaryFallbacks(raw) {
  return Array.isArray(raw)
    ? raw
      .filter(item => isRecord(item))
      .map(item => ({
        provider: typeof item.provider === 'string' ? item.provider.trim() : '',
        model: typeof item.model === 'string' ? item.model.trim() : '',
      }))
      .filter(item => item.provider !== '' && item.model !== '')
    : []
}

function completeModelPolicies(raw) {
  return Array.isArray(raw) ? JSON.parse(JSON.stringify(raw)) : []
}

/**
 * Expand stored or host settings into the complete shape shown by the editor.
 *
 * @param {unknown} raw Partial compaction-basic configuration.
 * @param {'v1' | 'v2'} [schema] Host compaction-basic configuration schema.
 * @returns {object} Complete form-ready configuration.
 */
export function completeCompactionConfig(raw, schema = COMPACTION_SCHEMA_V1) {
  const source = isRecord(raw) ? raw : {}
  if (resolveSchema(schema) === COMPACTION_SCHEMA_V2) {
    const defaults = COMPACTION_DEFAULTS_V2
    const headroomTokens = source.headroomTokens ?? defaults.headroomTokens
    const maxTokens = source.maxTokens ?? source.headroomTokens ?? defaults.maxTokens
    const limitsSource = isRecord(source.summaryToolResultLimits) ? source.summaryToolResultLimits : {}
    const config = {
      thresholdRatio: source.thresholdRatio ?? defaults.thresholdRatio,
      headroomTokens,
      maxTokens,
      retainTail: typeof source.retainTail === 'boolean' ? source.retainTail : defaults.retainTail,
      quoteRatio: source.quoteRatio ?? defaults.quoteRatio,
      quoteTokens: source.quoteTokens ?? defaults.quoteTokens,
      quoteBeforeSummary: typeof source.quoteBeforeSummary === 'boolean' ? source.quoteBeforeSummary : defaults.quoteBeforeSummary,
      includeFailedToolCalls: typeof source.includeFailedToolCalls === 'boolean' ? source.includeFailedToolCalls : defaults.includeFailedToolCalls,
      minSummaryTokens: typeof source.minSummaryTokens === 'number'
        ? source.minSummaryTokens
        : Math.min(defaults.minSummaryTokens, maxTokens),
      maxSummaryOmissions: source.maxSummaryOmissions ?? defaults.maxSummaryOmissions,
      summaryToolResultLimits: mergeToolResultLimits(defaults.summaryToolResultLimits, limitsSource),
      maxPressureFailures: source.maxPressureFailures ?? defaults.maxPressureFailures,
      maxOverflowRetries: source.maxOverflowRetries ?? defaults.maxOverflowRetries,
      summarizationProvider: typeof source.summarizationProvider === 'string' ? source.summarizationProvider : '',
      summarizationModel: typeof source.summarizationModel === 'string' ? source.summarizationModel : '',
      summaryFallbacks: completeSummaryFallbacks(source.summaryFallbacks),
      modelPolicies: completeModelPolicies(source.modelPolicies),
      auto: typeof source.auto === 'boolean' ? source.auto : defaults.auto,
    }
    if (source.retainTokens !== undefined) {
      config.retainTokens = source.retainTokens
    } else {
      config.retainRatio = source.retainRatio ?? defaults.retainRatio
    }
    return config
  }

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
    summaryFallbacks: completeSummaryFallbacks(source.summaryFallbacks),
    modelPolicies: completeModelPolicies(source.modelPolicies),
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
 * Keep only settings that `@deepseek-ai/dsh-compaction-basic` understands.
 *
 * Mode Studio adds plugin-only fields (currently `summaryFallbacks`) to its
 * own store so it can drive its runtime summary wrapper. Those fields must be
 * stripped before a generated preset row receives the configuration, otherwise
 * compaction-basic's load-time validation would reject the preset.
 *
 * @param {unknown} raw Plugin or host compaction settings.
 * @param {'v1' | 'v2'} [schema] Host compaction-basic configuration schema.
 * @returns {object | undefined} Detached official settings, or undefined when empty.
 */
export function compactionBasicConfig(raw, schema = COMPACTION_SCHEMA_V1) {
  if (!isRecord(raw)) return undefined
  const output = {}
  for (const key of SCHEMA_KEYS[resolveSchema(schema)].official) {
    if (raw[key] === undefined) continue
    output[key] = JSON.parse(JSON.stringify(raw[key]))
  }
  return Object.keys(output).length === 0 ? undefined : output
}

function clonePlain(value) {
  try {
    return JSON.parse(JSON.stringify(value))
  } catch {
    return undefined
  }
}

/**
 * Convert plugin-saved compaction settings between schema generations.
 *
 * - Loading an older v1 override on 0.4 drops `compactionRetries` and restores
 *   the always-on tail retention as `retainTail: true` when the old config
 *   expressed it through `retainRatio`/`retainTokens` or `compactionRetries`.
 * - Loading a v2 override on 0.2/0.3 drops keys the older engine rejects.
 * `summaryFallbacks` is plugin-only and survives either direction.
 *
 * @param {unknown} raw Stored settings.
 * @param {'v1' | 'v2'} [schema] Target schema.
 * @returns {unknown} Migrated settings (detached when it is an object).
 */
export function migrateCompactionConfig(raw, schema = COMPACTION_SCHEMA_V1) {
  if (!isRecord(raw)) return raw
  const resolved = resolveSchema(schema)
  const keys = SCHEMA_KEYS[resolved]
  const output = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key === 'summaryFallbacks' || keys.official.has(key)) {
      if (key === 'modelPolicies' && Array.isArray(value)) {
        output.modelPolicies = value.map(item => {
          if (!isRecord(item)) return item
          const policy = {}
          for (const [policyKey, policyValue] of Object.entries(item)) {
            if (!keys.modelPolicy.has(policyKey)) continue
            const cloned = clonePlain(policyValue)
            if (cloned !== undefined) policy[policyKey] = cloned
          }
          return policy
        })
        continue
      }
      const cloned = clonePlain(value)
      if (cloned !== undefined) output[key] = cloned
    }
  }
  if (resolved === COMPACTION_SCHEMA_V2 && raw.retainTail === undefined) {
    const hasLegacyTail = raw.retainRatio !== undefined
      || raw.retainTokens !== undefined
      || raw.compactionRetries !== undefined
      || (Array.isArray(raw.modelPolicies) && raw.modelPolicies.some(policy => isRecord(policy)
        && (policy.retainRatio !== undefined || policy.retainTokens !== undefined)))
    if (hasLegacyTail) output.retainTail = true
  }
  return output
}

function fittedOutputCap(maxTokens, contextWindow, inputTokens) {
  const room = contextWindow - inputTokens
  return Math.min(maxTokens, Math.floor(room - Math.min(32768, room / 4)))
}

function previewCompactionBudgetV1(config, options) {
  const contextWindow = Number(options.contextWindow)
  const reservedCompletionTokens = Number(options.reservedCompletionTokens ?? 0)
  if (!Number.isInteger(contextWindow) || contextWindow <= 0) {
    return { ok: false, error: 'invalid_context_window' }
  }
  if (!Number.isInteger(reservedCompletionTokens) || reservedCompletionTokens < 0) {
    return { ok: false, error: 'invalid_reserved_tokens' }
  }
  const ratio = config.thresholdRatio
  const headroomTokens = config.headroomTokens
  const messageBudgetTokens = contextWindow - reservedCompletionTokens
  const pressureBudgetTokens = messageBudgetTokens - headroomTokens
  const ratioLimitTokens = Math.floor(contextWindow * ratio)
  const base = {
    contextWindow,
    reservedCompletionTokens,
    messageBudgetTokens,
    pressureBudgetTokens,
    ratioLimitTokens,
    thresholdRatio: ratio,
    headroomTokens,
  }
  if (messageBudgetTokens <= 0) {
    return { ...base, ok: false, error: 'message_budget', thresholdTokens: null, retainTokens: null }
  }
  if (pressureBudgetTokens <= 0) {
    return { ...base, ok: false, error: 'pressure_budget', thresholdTokens: null, retainTokens: null }
  }
  const boundBy = contextWindow * ratio <= pressureBudgetTokens ? 'ratio' : 'headroom'
  const thresholdTokens = Math.floor(Math.min(contextWindow * ratio, pressureBudgetTokens))
  const retainTokens = config.retainTokens !== undefined
    ? config.retainTokens
    : Math.floor(messageBudgetTokens * config.retainRatio)
  const result = {
    ...base,
    ok: true,
    boundBy,
    thresholdTokens,
    retainTokens,
    ...(config.retainTokens === undefined ? { retainRatio: config.retainRatio } : {}),
  }
  if (retainTokens >= thresholdTokens) {
    return { ...result, ok: false, error: 'retain_not_below_threshold' }
  }
  return result
}

function previewCompactionBudgetV2(config, options) {
  const contextWindow = Number(options.contextWindow)
  const reservedCompletionTokens = Number(options.reservedCompletionTokens ?? 0)
  if (!Number.isInteger(contextWindow) || contextWindow <= 0) {
    return { ok: false, error: 'invalid_context_window' }
  }
  if (!Number.isInteger(reservedCompletionTokens) || reservedCompletionTokens < 0) {
    return { ok: false, error: 'invalid_reserved_tokens' }
  }
  const ratio = config.thresholdRatio
  const headroomTokens = config.headroomTokens
  const messageBudgetTokens = contextWindow - reservedCompletionTokens
  // 0.4 pressure is capped by window minus headroom; the output reservation is
  // only subtracted when scaling tail retention from a ratio.
  const pressureBudgetTokens = contextWindow - headroomTokens
  const ratioLimitTokens = Math.floor(contextWindow * ratio)
  const base = {
    schema: COMPACTION_SCHEMA_V2,
    contextWindow,
    reservedCompletionTokens,
    messageBudgetTokens,
    pressureBudgetTokens,
    ratioLimitTokens,
    thresholdRatio: ratio,
    headroomTokens,
    retainTail: config.retainTail,
    quoteRatio: config.quoteRatio,
    quoteTokens: config.quoteTokens,
    minSummaryTokens: config.minSummaryTokens,
  }
  if (pressureBudgetTokens <= 0) {
    return { ...base, ok: false, error: 'pressure_budget', thresholdTokens: null, retainTokens: null, quoteTokens: null }
  }
  const boundBy = contextWindow * ratio <= pressureBudgetTokens ? 'ratio' : 'headroom'
  const thresholdTokens = Math.floor(Math.min(contextWindow * ratio, pressureBudgetTokens))
  const summaryOutputCapTokens = fittedOutputCap(config.maxTokens, contextWindow, thresholdTokens)
  const resultBase = {
    ...base,
    boundBy,
    thresholdTokens,
    summaryOutputCapTokens,
  }
  if (config.summarizationProvider === '' && summaryOutputCapTokens < config.minSummaryTokens) {
    return {
      ...resultBase,
      ok: false,
      error: 'summary_budget',
      retainTokens: null,
      quoteTokens: null,
    }
  }
  let retainTokens = 0
  let quoteTokens = 0
  if (config.retainTail) {
    if (config.retainTokens === undefined) {
      if (messageBudgetTokens <= 0) {
        return { ...resultBase, ok: false, error: 'message_budget', retainTokens: null, quoteTokens: null }
      }
      retainTokens = Math.floor(messageBudgetTokens * config.retainRatio)
    } else {
      retainTokens = config.retainTokens
    }
  } else {
    quoteTokens = Math.min(config.quoteTokens, Math.floor(contextWindow * config.quoteRatio))
  }
  const result = {
    ...resultBase,
    ok: true,
    retainTokens,
    quoteTokens,
  }
  if (config.retainTail && retainTokens >= thresholdTokens) {
    return { ...result, ok: false, error: 'retain_not_below_threshold' }
  }
  return result
}

/**
 * Preview the official compaction trigger and retention budgets for a route.
 *
 * v1 uses the 0.2/0.3 arithmetic:
 * `messageBudget = contextWindow - reservedCompletionTokens`,
 * `pressureBudget = messageBudget - headroomTokens`,
 * `threshold = floor(min(contextWindow * thresholdRatio, pressureBudget))`,
 * `retain = retainTokens ?? floor(messageBudget * retainRatio)`.
 *
 * v2 uses the 0.4 arithmetic:
 * `pressureBudget = contextWindow - headroomTokens`,
 * `threshold = floor(min(contextWindow * thresholdRatio, pressureBudget))`;
 * `retainTail` controls whether tail retention or a recent-dialogue quote cap
 * applies, and summary output capacity is checked against `minSummaryTokens`
 * when no dedicated summarizer is configured.
 *
 * @param {unknown} raw Compaction settings (plugin fields are ignored).
 * @param {{ contextWindow: number, reservedCompletionTokens?: number, schema?: 'v1' | 'v2' }} options Route estimate.
 * @returns {object} Preview values; `ok` is false with an `error` code when
 *   compaction-basic would reject this route.
 */
export function previewCompactionBudget(raw, options = {}) {
  const schema = resolveSchema(options.schema)
  const config = completeCompactionConfig(raw, schema)
  return schema === COMPACTION_SCHEMA_V2
    ? previewCompactionBudgetV2(config, options)
    : previewCompactionBudgetV1(config, options)
}

/**
 * Pick the settings used by generated presets and describe where they came from.
 *
 * @param {object | null | undefined} override Plugin-saved override.
 * @param {object | null | undefined} host Settings mirrored from the host.
 * @param {'v1' | 'v2'} [schema] Host compaction-basic configuration schema.
 * @returns {{ source: 'plugin' | 'host' | 'default', config: object }}
 */
export function resolveEffectiveCompaction(override, host, schema = COMPACTION_SCHEMA_V1) {
  if (override !== null && override !== undefined) {
    return { source: 'plugin', config: completeCompactionConfig(override, schema) }
  }
  if (host !== null && host !== undefined) {
    return { source: 'host', config: completeCompactionConfig(host, schema) }
  }
  return { source: 'default', config: completeCompactionConfig(undefined, schema) }
}
