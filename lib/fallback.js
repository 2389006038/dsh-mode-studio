/**
 * Summary fallback chain for Mode Studio custom modes.
 *
 * The idea follows `dsh-compact-manager`: when the primary summarization model
 * fails, try configured backup routes inside the same `summarize` callback so
 * the surrounding compaction transaction still observes a single summarization
 * call. This file is an independent implementation for Mode Studio; it does
 * not copy the reference plugin's code.
 *
 * It works with the public shape of `@deepseek-ai/dsh-compaction-basic`'s
 * engine: `summarize(input, agent, signal)` reads `this.config` and
 * `this.ctx`. Creating a shadow object that inherits the engine keeps all
 * private helpers and dependencies working while only swapping the resolved
 * summarization route.
 */

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function validFallback(value) {
  return typeof value === 'object'
    && value !== null
    && typeof value.provider === 'string'
    && value.provider.trim() !== ''
    && typeof value.model === 'string'
    && value.model.trim() !== ''
}

/**
 * Build the per-attempt config used by one fallback route.
 *
 * `modelPolicies` entries can also override `summarizationProvider` and
 * `summarizationModel`; those two fields are removed so a fallback attempt
 * really uses the fallback route for the active conversation target, while
 * every other policy field (threshold, retention, retries) stays intact.
 *
 * @param {object} baseConfig Engine's resolved compaction config.
 * @param {{ provider: string, model: string }} fallback Backup route.
 * @returns {object} Detached config for a shadow engine.
 */
export function buildFallbackConfig(baseConfig, fallback) {
  const base = typeof baseConfig === 'object' && baseConfig !== null ? baseConfig : {}
  const config = {
    ...base,
    summarizationProvider: fallback.provider,
    summarizationModel: fallback.model,
  }
  if (Array.isArray(base.modelPolicies)) {
    config.modelPolicies = base.modelPolicies.map((policy) => {
      if (typeof policy !== 'object' || policy === null) return policy
      const copy = { ...policy }
      delete copy.summarizationProvider
      delete copy.summarizationModel
      return copy
    })
  }
  return config
}

/**
 * Run one summarization with primary-first fallback attempts.
 *
 * Rules:
 * - No fallback configured: behave exactly like the original call.
 * - A request cancelled by the caller never switches to a fallback route.
 * - A fallback attempt runs the original summarizer with `this` replaced by a
 *   shadow engine whose config points to the fallback route.
 * - If every fallback fails, the thrown error carries the original error and
 *   every fallback error for logging/diagnostics.
 *
 * @param {Function} originalSummarize Prototype summarize method.
 * @param {object} engine Live compaction engine (`this` for the primary call).
 * @param {unknown} input Replayed summarization input.
 * @param {unknown} agent Owning Agent.
 * @param {AbortSignal | undefined} signal Optional cancellation signal.
 * @param {{ fallbacks: { provider: string, model: string }[], onFallbackSuccess?: Function }} options
 * @returns {Promise<unknown>} Result of whichever summarization attempt succeeded.
 */
export async function summarizeWithFallback(originalSummarize, engine, input, agent, signal, options = {}) {
  const fallbacks = Array.isArray(options.fallbacks) ? options.fallbacks.filter(validFallback) : []
  if (fallbacks.length === 0) return originalSummarize.call(engine, input, agent, signal)

  let primaryError
  try {
    return await originalSummarize.call(engine, input, agent, signal)
  } catch (error) {
    primaryError = error
    if (signal?.aborted) throw error
  }

  const attempts = [primaryError]
  for (const fallback of fallbacks) {
    if (signal?.aborted) throw primaryError
    const shadow = Object.create(engine)
    shadow.config = buildFallbackConfig(engine.config, fallback)
    try {
      const result = await originalSummarize.call(shadow, input, agent, signal)
      options.onFallbackSuccess?.({ fallback, primaryError, result })
      return result
    } catch (error) {
      attempts.push(error)
      if (signal?.aborted) throw error
    }
  }

  const lastError = attempts[attempts.length - 1]
  const summaryError = new Error(
    `Summary failed for the primary model and ${fallbacks.length} fallback model(s): ${errorMessage(lastError)}`,
    { cause: lastError },
  )
  summaryError.errors = attempts
  throw summaryError
}

/**
 * Wrap one engine method with a live fallback provider lookup.
 *
 * @param {Function} originalSummarize The engine's `summarize` before wrapping.
 * @param {() => { provider: string, model: string }[]} getFallbacks Read current configured backups.
 * @param {{ onFallbackSuccess?: Function }} [hooks]
 * @returns {Function} Replacement method suitable for assigning on the engine instance.
 */
export function createSummaryFallbackWrapper(originalSummarize, getFallbacks, hooks = {}) {
  const wrapper = async function summarizeWithConfiguredFallbacks(input, agent, signal) {
    const fallbacks = typeof getFallbacks === 'function' ? getFallbacks(agent) : []
    if (!Array.isArray(fallbacks) || fallbacks.length === 0) {
      return originalSummarize.call(this, input, agent, signal)
    }
    return summarizeWithFallback(originalSummarize, this, input, agent, signal, {
      fallbacks,
      onFallbackSuccess: info => hooks.onFallbackSuccess?.({ ...info, agent, engine: this }),
    })
  }
  wrapper.__modeStudioSummaryFallback = true
  return wrapper
}
