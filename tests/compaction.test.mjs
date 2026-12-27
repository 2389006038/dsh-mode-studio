import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CompactionConfigError,
  COMPACTION_DEFAULTS,
  COMPACTION_DEFAULTS_V2,
  COMPACTION_SCHEMA_V1,
  COMPACTION_SCHEMA_V2,
  compactionBasicConfig,
  compactionConfigKeys,
  completeCompactionConfig,
  migrateCompactionConfig,
  normalizeCompactionConfig,
  previewCompactionBudget,
  resolveEffectiveCompaction,
  SUMMARY_FALLBACK_LIMIT,
} from '../lib/compaction.js'

function rejectsWithField(input, field) {
  assert.throws(() => normalizeCompactionConfig(input), error => {
    assert.equal(error instanceof CompactionConfigError, true)
    assert.equal(error.field, field)
    return true
  })
}

test('complete compaction config fills library defaults and derives maxTokens', () => {
  assert.deepEqual(completeCompactionConfig(undefined), {
    thresholdRatio: COMPACTION_DEFAULTS.thresholdRatio,
    headroomTokens: COMPACTION_DEFAULTS.headroomTokens,
    maxTokens: COMPACTION_DEFAULTS.headroomTokens,
    compactionRetries: COMPACTION_DEFAULTS.compactionRetries,
    maxOverflowRetries: COMPACTION_DEFAULTS.maxOverflowRetries,
    summarizationProvider: '',
    summarizationModel: '',
    summaryFallbacks: [],
    modelPolicies: [],
    auto: true,
    retainRatio: COMPACTION_DEFAULTS.retainRatio,
  })
  assert.deepEqual(completeCompactionConfig({ headroomTokens: 16384, maxTokens: 8192 }), {
    thresholdRatio: 0.8,
    headroomTokens: 16384,
    maxTokens: 8192,
    compactionRetries: 1,
    maxOverflowRetries: 1,
    summarizationProvider: '',
    summarizationModel: '',
    summaryFallbacks: [],
    modelPolicies: [],
    auto: true,
    retainRatio: 0.16,
  })
  const tokens = completeCompactionConfig({ retainTokens: 2048, auto: false })
  assert.equal(tokens.retainTokens, 2048)
  assert.equal('retainRatio' in tokens, false)
  assert.equal(tokens.auto, false)
  assert.equal(tokens.maxTokens, 65536)
})

test('normalize compaction config accepts and trims valid settings', () => {
  const normalized = normalizeCompactionConfig({
    thresholdRatio: 0.75,
    headroomTokens: 16384,
    maxTokens: 8192,
    retainRatio: 0.2,
    summarizationProvider: '  provider-a  ',
    summarizationModel: '  model-b  ',
    compactionRetries: 2,
    maxOverflowRetries: 0,
    auto: false,
    modelPolicies: [
      {
        provider: ' provider-c ',
        model: ' model-d ',
        thresholdRatio: 0.6,
        retainTokens: 1024,
        maxTokens: 4096,
      },
    ],
  })
  assert.deepEqual(normalized, {
    thresholdRatio: 0.75,
    headroomTokens: 16384,
    maxTokens: 8192,
    retainRatio: 0.2,
    summarizationProvider: 'provider-a',
    summarizationModel: 'model-b',
    compactionRetries: 2,
    maxOverflowRetries: 0,
    auto: false,
    modelPolicies: [
      {
        provider: 'provider-c',
        model: 'model-d',
        thresholdRatio: 0.6,
        retainTokens: 1024,
        maxTokens: 4096,
      },
    ],
  })

  const emptyPair = normalizeCompactionConfig({
    summarizationProvider: '   ',
    summarizationModel: '',
  })
  assert.equal('summarizationProvider' in emptyPair, false)
  assert.equal('summarizationModel' in emptyPair, false)
})

test('normalize compaction config rejects malformed scalar settings', () => {
  assert.throws(() => normalizeCompactionConfig(null), CompactionConfigError)
  assert.throws(() => normalizeCompactionConfig([]), CompactionConfigError)
  rejectsWithField({ unknownKey: 1 }, 'unknownKey')
  rejectsWithField({ thresholdRatio: 0 }, 'thresholdRatio')
  rejectsWithField({ thresholdRatio: 1.2 }, 'thresholdRatio')
  rejectsWithField({ thresholdRatio: '0.8' }, 'thresholdRatio')
  rejectsWithField({ headroomTokens: -1 }, 'headroomTokens')
  rejectsWithField({ headroomTokens: 1.5 }, 'headroomTokens')
  rejectsWithField({ headroomTokens: 0 }, 'maxTokens')
  rejectsWithField({ maxTokens: 0 }, 'maxTokens')
  rejectsWithField({ retainRatio: 0 }, 'retainRatio')
  rejectsWithField({ retainRatio: 1.2 }, 'retainRatio')
  rejectsWithField({ retainTokens: -1 }, 'retainTokens')
  rejectsWithField({ retainRatio: 0.2, retainTokens: 100 }, 'retainRatio')
  rejectsWithField({ compactionRetries: -1 }, 'compactionRetries')
  rejectsWithField({ maxOverflowRetries: 0.5 }, 'maxOverflowRetries')
  rejectsWithField({ auto: 'yes' }, 'auto')

  assert.equal('auto' in normalizeCompactionConfig({ headroomTokens: 0, maxTokens: 100 }), false)
  assert.deepEqual(normalizeCompactionConfig({ headroomTokens: 0, maxTokens: 100 }), {
    headroomTokens: 0,
    maxTokens: 100,
  })
})

test('normalize compaction config rejects retention conflicts and invalid summarization pairs', () => {
  rejectsWithField({ thresholdRatio: 0.2, retainRatio: 0.2 }, 'retainRatio')
  rejectsWithField({ thresholdRatio: 0.2, retainRatio: 0.3 }, 'retainRatio')
  assert.deepEqual(normalizeCompactionConfig({ thresholdRatio: 0.2, retainRatio: 0.1 }), {
    thresholdRatio: 0.2,
    retainRatio: 0.1,
  })
  rejectsWithField({ summarizationProvider: 'provider-a' }, 'summarizationProvider')
  rejectsWithField({ summarizationModel: 'model-a' }, 'summarizationProvider')
  rejectsWithField({ summarizationProvider: 'provider-a', summarizationModel: '   ' }, 'summarizationProvider')
  rejectsWithField({ summarizationProvider: '   ', summarizationModel: 'model-a' }, 'summarizationProvider')
  rejectsWithField({ summarizationProvider: 1, summarizationModel: 'model-a' }, 'summarizationProvider')
  rejectsWithField({ summarizationProvider: 'provider-a', summarizationModel: 1 }, 'summarizationModel')
})

test('normalize compaction config validates exact-target model policies', () => {
  rejectsWithField({ modelPolicies: {} }, 'modelPolicies')
  rejectsWithField({ modelPolicies: [null] }, 'modelPolicies[0]')
  rejectsWithField({ modelPolicies: [{ model: 'm' }] }, 'modelPolicies[0].provider')
  rejectsWithField({ modelPolicies: [{ provider: '', model: 'm' }] }, 'modelPolicies[0].provider')
  rejectsWithField({ modelPolicies: [{ provider: 'p', model: '  ' }] }, 'modelPolicies[0].model')
  rejectsWithField({ modelPolicies: [{ provider: 'p', model: 'm', extra: 1 }] }, 'modelPolicies[0].extra')
  rejectsWithField({
    modelPolicies: [{ provider: 'p', model: 'm' }, { provider: ' p ', model: ' m ' }],
  }, 'modelPolicies[1].provider')
  rejectsWithField({
    modelPolicies: [{ provider: 'p', model: 'm', thresholdRatio: 0.1 }],
  }, 'modelPolicies[0].retainRatio')
  rejectsWithField({
    modelPolicies: [{ provider: 'p', model: 'm', headroomTokens: 0 }],
  }, 'modelPolicies[0].maxTokens')

  assert.deepEqual(normalizeCompactionConfig({
    modelPolicies: [{ provider: 'p', model: 'm', headroomTokens: 0, maxTokens: 2048, retainTokens: 512 }],
  }), {
    modelPolicies: [
      { provider: 'p', model: 'm', headroomTokens: 0, maxTokens: 2048, retainTokens: 512 },
    ],
  })
  assert.deepEqual(normalizeCompactionConfig({
    thresholdRatio: 0.5,
    retainRatio: 0.1,
    modelPolicies: [{ provider: 'p', model: 'm', thresholdRatio: 0.4 }],
  }), {
    thresholdRatio: 0.5,
    retainRatio: 0.1,
    modelPolicies: [{ provider: 'p', model: 'm', thresholdRatio: 0.4 }],
  })
})

test('effective compaction prefers plugin override then host then library defaults', () => {
  const host = { headroomTokens: 16384, maxTokens: 8192, summarizationProvider: 'host-provider', summarizationModel: 'host-model' }
  const override = { thresholdRatio: 0.7, retainTokens: 2048, auto: false }
  const plugin = resolveEffectiveCompaction(override, host)
  assert.equal(plugin.source, 'plugin')
  assert.equal(plugin.config.thresholdRatio, 0.7)
  assert.equal(plugin.config.retainTokens, 2048)
  assert.equal(plugin.config.auto, false)
  assert.equal(plugin.config.headroomTokens, 65536)
  assert.equal('retainRatio' in plugin.config, false)

  const inherited = resolveEffectiveCompaction(null, host)
  assert.equal(inherited.source, 'host')
  assert.equal(inherited.config.headroomTokens, 16384)
  assert.equal(inherited.config.maxTokens, 8192)
  assert.equal(inherited.config.summarizationProvider, 'host-provider')

  const fallback = resolveEffectiveCompaction(null, undefined)
  assert.equal(fallback.source, 'default')
  assert.equal(fallback.config.headroomTokens, 65536)
})

test('normalize compaction config validates summary fallback routes', () => {
  assert.deepEqual(normalizeCompactionConfig({
    summaryFallbacks: [
      { provider: ' backup-a ', model: ' model-a ' },
      { provider: 'backup-b', model: 'model-b' },
    ],
  }), {
    summaryFallbacks: [
      { provider: 'backup-a', model: 'model-a' },
      { provider: 'backup-b', model: 'model-b' },
    ],
  })
  assert.deepEqual(normalizeCompactionConfig({
    summarizationProvider: 'primary',
    summarizationModel: 'main-model',
    summaryFallbacks: [{ provider: 'backup-a', model: 'main-model' }],
  }), {
    summarizationProvider: 'primary',
    summarizationModel: 'main-model',
    summaryFallbacks: [{ provider: 'backup-a', model: 'main-model' }],
  })
  assert.equal('summaryFallbacks' in normalizeCompactionConfig({ summaryFallbacks: [] }), false)

  rejectsWithField({ summaryFallbacks: 'backup' }, 'summaryFallbacks')
  rejectsWithField({
    summaryFallbacks: Array.from({ length: SUMMARY_FALLBACK_LIMIT + 1 }, (_, index) => ({
      provider: 'p' + index,
      model: 'm' + index,
    })),
  }, 'summaryFallbacks')
  rejectsWithField({ summaryFallbacks: [null] }, 'summaryFallbacks[0]')
  rejectsWithField({
    summaryFallbacks: [{ provider: 'p', model: 'm', extra: 1 }],
  }, 'summaryFallbacks[0].extra')
  rejectsWithField({ summaryFallbacks: [{ provider: '', model: 'm' }] }, 'summaryFallbacks[0].provider')
  rejectsWithField({ summaryFallbacks: [{ provider: 'p', model: '   ' }] }, 'summaryFallbacks[0].model')
  rejectsWithField({
    summaryFallbacks: [{ provider: 'p', model: 'm' }, { provider: ' p ', model: ' m ' }],
  }, 'summaryFallbacks[1].provider')
  rejectsWithField({
    summarizationProvider: ' p ',
    summarizationModel: ' m ',
    summaryFallbacks: [{ provider: 'p', model: 'm' }],
  }, 'summaryFallbacks[0].provider')
})

test('complete compaction config carries sanitized summary fallback routes', () => {
  const completed = completeCompactionConfig({
    summarizationProvider: ' primary ',
    summarizationModel: ' main ',
    summaryFallbacks: [
      { provider: ' backup ', model: ' model ' },
      { provider: 'partial', model: '' },
    ],
  })
  assert.deepEqual(completed.summaryFallbacks, [{ provider: 'backup', model: 'model' }])
  assert.deepEqual(completeCompactionConfig({ summaryFallbacks: 'bad' }).summaryFallbacks, [])
})

test('compactionBasicConfig strips plugin-only settings and detaches data', () => {
  assert.equal(compactionBasicConfig(undefined), undefined)
  assert.equal(compactionBasicConfig('bad'), undefined)
  assert.equal(compactionBasicConfig({}), undefined)
  assert.equal(compactionBasicConfig({ summaryFallbacks: [{ provider: 'p', model: 'm' }] }), undefined)

  const source = {
    thresholdRatio: 0.7,
    headroomTokens: 16384,
    maxTokens: 8192,
    retainRatio: 0.2,
    summarizationProvider: 'p',
    summarizationModel: 'm',
    summaryFallbacks: [{ provider: 'backup', model: 'model' }],
    modelPolicies: [{ provider: 'x', model: 'y', thresholdRatio: 0.5 }],
    auto: false,
  }
  const official = compactionBasicConfig(source)
  assert.equal('summaryFallbacks' in official, false)
  assert.deepEqual(official, {
    thresholdRatio: 0.7,
    headroomTokens: 16384,
    maxTokens: 8192,
    retainRatio: 0.2,
    summarizationProvider: 'p',
    summarizationModel: 'm',
    modelPolicies: [{ provider: 'x', model: 'y', thresholdRatio: 0.5 }],
    auto: false,
  })
  assert.notEqual(official.modelPolicies, source.modelPolicies)
  assert.notEqual(official.modelPolicies[0], source.modelPolicies[0])
})

test('previewCompactionBudget reports headroom-bound and ratio-bound triggers', () => {
  const headroomBound = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 65536, retainRatio: 0.16 },
    { contextWindow: 131072, reservedCompletionTokens: 0 },
  )
  assert.equal(headroomBound.ok, true)
  assert.equal(headroomBound.boundBy, 'headroom')
  assert.equal(headroomBound.messageBudgetTokens, 131072)
  assert.equal(headroomBound.pressureBudgetTokens, 65536)
  assert.equal(headroomBound.ratioLimitTokens, 104857)
  assert.equal(headroomBound.thresholdTokens, 65536)
  assert.equal(headroomBound.retainTokens, 20971)

  const ratioBound = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 10000, retainRatio: 0.16 },
    { contextWindow: 500000, reservedCompletionTokens: 0 },
  )
  assert.equal(ratioBound.ok, true)
  assert.equal(ratioBound.boundBy, 'ratio')
  assert.equal(ratioBound.thresholdTokens, 400000)
  assert.equal(ratioBound.retainTokens, 80000)

  const withRetainTokens = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 10000, retainTokens: 4096 },
    { contextWindow: 131072, reservedCompletionTokens: 8192 },
  )
  assert.equal(withRetainTokens.ok, true)
  assert.equal(withRetainTokens.messageBudgetTokens, 122880)
  assert.equal(withRetainTokens.retainTokens, 4096)
})

test('previewCompactionBudget reports invalid or impossible routes', () => {
  assert.deepEqual(
    previewCompactionBudget({}, { contextWindow: 0 }),
    { ok: false, error: 'invalid_context_window' },
  )
  assert.deepEqual(
    previewCompactionBudget({}, { contextWindow: 1.5 }),
    { ok: false, error: 'invalid_context_window' },
  )
  assert.deepEqual(
    previewCompactionBudget({}, { contextWindow: 131072, reservedCompletionTokens: -1 }),
    { ok: false, error: 'invalid_reserved_tokens' },
  )

  const noMessageBudget = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 0, maxTokens: 1024 },
    { contextWindow: 1024, reservedCompletionTokens: 1024 },
  )
  assert.equal(noMessageBudget.ok, false)
  assert.equal(noMessageBudget.error, 'message_budget')
  assert.equal(noMessageBudget.thresholdTokens, null)
  assert.equal(noMessageBudget.retainTokens, null)

  const noPressureBudget = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 2048, maxTokens: 1024 },
    { contextWindow: 2048, reservedCompletionTokens: 0 },
  )
  assert.equal(noPressureBudget.ok, false)
  assert.equal(noPressureBudget.error, 'pressure_budget')
  assert.equal(noPressureBudget.thresholdTokens, null)

  const retainTooLarge = previewCompactionBudget(
    { thresholdRatio: 0.2, headroomTokens: 0, maxTokens: 1024, retainTokens: 500 },
    { contextWindow: 1000, reservedCompletionTokens: 0 },
  )
  assert.equal(retainTooLarge.ok, false)
  assert.equal(retainTooLarge.error, 'retain_not_below_threshold')
  assert.equal(retainTooLarge.thresholdTokens, 200)
  assert.equal(retainTooLarge.retainTokens, 500)
})

function rejectsV2(input, field) {
  assert.throws(() => normalizeCompactionConfig(input, COMPACTION_SCHEMA_V2), error => {
    assert.equal(error instanceof CompactionConfigError, true)
    assert.equal(error.field, field)
    return true
  })
}

test('complete compaction config v2 fills 0.4 defaults', () => {
  assert.deepEqual(completeCompactionConfig(undefined, COMPACTION_SCHEMA_V2), {
    thresholdRatio: COMPACTION_DEFAULTS_V2.thresholdRatio,
    headroomTokens: COMPACTION_DEFAULTS_V2.headroomTokens,
    maxTokens: COMPACTION_DEFAULTS_V2.maxTokens,
    retainTail: false,
    quoteRatio: COMPACTION_DEFAULTS_V2.quoteRatio,
    quoteTokens: COMPACTION_DEFAULTS_V2.quoteTokens,
    quoteBeforeSummary: false,
    includeFailedToolCalls: false,
    minSummaryTokens: COMPACTION_DEFAULTS_V2.minSummaryTokens,
    maxSummaryOmissions: COMPACTION_DEFAULTS_V2.maxSummaryOmissions,
    summaryToolResultLimits: { ...COMPACTION_DEFAULTS_V2.summaryToolResultLimits },
    maxPressureFailures: COMPACTION_DEFAULTS_V2.maxPressureFailures,
    maxOverflowRetries: COMPACTION_DEFAULTS_V2.maxOverflowRetries,
    summarizationProvider: '',
    summarizationModel: '',
    summaryFallbacks: [],
    modelPolicies: [],
    auto: true,
    retainRatio: COMPACTION_DEFAULTS_V2.retainRatio,
  })
  assert.equal('compactionRetries' in completeCompactionConfig(undefined, COMPACTION_SCHEMA_V2), false)

  const small = completeCompactionConfig({ headroomTokens: 8192, summaryToolResultLimits: { headChars: 512 } }, COMPACTION_SCHEMA_V2)
  assert.equal(small.maxTokens, 8192)
  assert.equal(small.minSummaryTokens, 8192)
  assert.deepEqual(small.summaryToolResultLimits, { thresholdChars: 2048, headChars: 512, tailChars: 448 })

  const tokens = completeCompactionConfig({ retainTokens: 2048, retainTail: true }, COMPACTION_SCHEMA_V2)
  assert.equal(tokens.retainTokens, 2048)
  assert.equal('retainRatio' in tokens, false)
  assert.equal(tokens.retainTail, true)
})

test('normalize compaction config v2 accepts official settings and policies', () => {
  const normalized = normalizeCompactionConfig({
    thresholdRatio: 0.85,
    headroomTokens: 16384,
    maxTokens: 32768,
    retainTail: false,
    quoteRatio: 0.2,
    quoteTokens: 4096,
    quoteBeforeSummary: true,
    includeFailedToolCalls: true,
    minSummaryTokens: 8192,
    maxSummaryOmissions: 0,
    summaryToolResultLimits: { thresholdChars: 4096, headChars: 1024, tailChars: 512 },
    maxPressureFailures: 2,
    maxOverflowRetries: 0,
    auto: false,
    summarizationProvider: ' primary ',
    summarizationModel: ' main ',
    summaryFallbacks: [{ provider: ' backup ', model: ' m2 ' }],
    modelPolicies: [
      {
        provider: ' p ',
        model: ' m ',
        thresholdRatio: 0.5,
        retainTail: true,
        retainRatio: 0.2,
        quoteRatio: 0.1,
        quoteTokens: 100,
        quoteBeforeSummary: true,
        includeFailedToolCalls: false,
        maxTokens: 8192,
        minSummaryTokens: 2048,
        maxSummaryOmissions: 1,
        summaryToolResultLimits: { headChars: 512 },
        maxPressureFailures: 1,
      },
    ],
  }, COMPACTION_SCHEMA_V2)
  assert.deepEqual(normalized, {
    thresholdRatio: 0.85,
    headroomTokens: 16384,
    maxTokens: 32768,
    retainTail: false,
    quoteRatio: 0.2,
    quoteTokens: 4096,
    quoteBeforeSummary: true,
    includeFailedToolCalls: true,
    minSummaryTokens: 8192,
    maxSummaryOmissions: 0,
    summaryToolResultLimits: { thresholdChars: 4096, headChars: 1024, tailChars: 512 },
    maxPressureFailures: 2,
    maxOverflowRetries: 0,
    auto: false,
    summarizationProvider: 'primary',
    summarizationModel: 'main',
    summaryFallbacks: [{ provider: 'backup', model: 'm2' }],
    modelPolicies: [
      {
        provider: 'p',
        model: 'm',
        thresholdRatio: 0.5,
        retainTail: true,
        retainRatio: 0.2,
        quoteRatio: 0.1,
        quoteTokens: 100,
        quoteBeforeSummary: true,
        includeFailedToolCalls: false,
        maxTokens: 8192,
        minSummaryTokens: 2048,
        maxSummaryOmissions: 1,
        summaryToolResultLimits: { headChars: 512 },
        maxPressureFailures: 1,
      },
    ],
  })

  assert.deepEqual(normalizeCompactionConfig({}, COMPACTION_SCHEMA_V2), { retainTail: false })
  assert.deepEqual(normalizeCompactionConfig({ retainTokens: 100 }, COMPACTION_SCHEMA_V2), {
    retainTokens: 100,
    retainTail: false,
  })
  assert.deepEqual(
    normalizeCompactionConfig({ thresholdRatio: 0.2, retainRatio: 0.3 }, COMPACTION_SCHEMA_V2),
    { thresholdRatio: 0.2, retainRatio: 0.3, retainTail: false },
  )
  assert.deepEqual(
    normalizeCompactionConfig({ retainTail: true, thresholdRatio: 0.3, retainRatio: 0.1 }, COMPACTION_SCHEMA_V2),
    { retainTail: true, thresholdRatio: 0.3, retainRatio: 0.1 },
  )
  assert.equal('summarizationProvider' in normalizeCompactionConfig({
    summarizationProvider: '  ', summarizationModel: '',
  }, COMPACTION_SCHEMA_V2), false)
})

test('normalize compaction config v2 rejects 0.4-invalid settings', () => {
  rejectsV2({ compactionRetries: 1 }, 'compactionRetries')
  rejectsV2({ retainTail: 'yes' }, 'retainTail')
  rejectsV2({ retainTail: true, thresholdRatio: 0.2, retainRatio: 0.2 }, 'retainRatio')
  rejectsV2({ retainTail: true, thresholdRatio: 0.2, retainRatio: 0.3 }, 'retainRatio')
  rejectsV2({ quoteRatio: 0 }, 'quoteRatio')
  rejectsV2({ quoteRatio: 1.2 }, 'quoteRatio')
  rejectsV2({ quoteTokens: -1 }, 'quoteTokens')
  rejectsV2({ quoteTokens: 1.5 }, 'quoteTokens')
  rejectsV2({ quoteBeforeSummary: 1 }, 'quoteBeforeSummary')
  rejectsV2({ includeFailedToolCalls: 'true' }, 'includeFailedToolCalls')
  rejectsV2({ minSummaryTokens: 0 }, 'minSummaryTokens')
  rejectsV2({ maxTokens: 4096, minSummaryTokens: 8192 }, 'minSummaryTokens')
  rejectsV2({ maxSummaryOmissions: -1 }, 'maxSummaryOmissions')
  rejectsV2({ maxPressureFailures: 0 }, 'maxPressureFailures')
  rejectsV2({ summaryToolResultLimits: null }, 'summaryToolResultLimits')
  rejectsV2({ summaryToolResultLimits: [] }, 'summaryToolResultLimits')
  rejectsV2({ summaryToolResultLimits: 'limits' }, 'summaryToolResultLimits')
  rejectsV2({ summaryToolResultLimits: { thresholdChars: 0 } }, 'summaryToolResultLimits.thresholdChars')
  rejectsV2({ summaryToolResultLimits: { headChars: -1 } }, 'summaryToolResultLimits.headChars')
  rejectsV2({ summaryToolResultLimits: { tailChars: 1.5 } }, 'summaryToolResultLimits.tailChars')
  rejectsV2({ summaryToolResultLimits: { thresholdChars: 100, headChars: 80, tailChars: 20 } }, 'summaryToolResultLimits')

  // Only active tail retention enforces the ratio < threshold rule.
  assert.deepEqual(
    normalizeCompactionConfig({ thresholdRatio: 0.9, retainRatio: 0.95, retainTail: false }, COMPACTION_SCHEMA_V2),
    { thresholdRatio: 0.9, retainRatio: 0.95, retainTail: false },
  )
})

test('normalize compaction config v2 validates policy inheritance', () => {
  rejectsV2({
    modelPolicies: [{ provider: 'p', model: 'm', compactionRetries: 1 }],
  }, 'modelPolicies[0].compactionRetries')
  rejectsV2({
    retainTail: true,
    thresholdRatio: 0.5,
    retainRatio: 0.1,
    modelPolicies: [{ provider: 'p', model: 'm', retainRatio: 0.6 }],
  }, 'modelPolicies[0].retainRatio')
  rejectsV2({
    minSummaryTokens: 16384,
    maxTokens: 32768,
    modelPolicies: [{ provider: 'p', model: 'm', maxTokens: 8192 }],
  }, 'modelPolicies[0].minSummaryTokens')
  rejectsV2({
    headroomTokens: 16384,
    modelPolicies: [{ provider: 'p', model: 'm', headroomTokens: 0 }],
  }, 'modelPolicies[0].maxTokens')
  rejectsV2({
    modelPolicies: [{ provider: 'p', model: 'm', summaryToolResultLimits: { thresholdChars: 100, headChars: 50, tailChars: 20 } }],
  }, 'modelPolicies[0].summaryToolResultLimits')

  assert.deepEqual(normalizeCompactionConfig({
    retainTail: true,
    thresholdRatio: 0.5,
    retainRatio: 0.1,
    modelPolicies: [{ provider: 'p', model: 'm', retainTail: false, retainRatio: 0.6 }],
  }, COMPACTION_SCHEMA_V2), {
    retainTail: true,
    thresholdRatio: 0.5,
    retainRatio: 0.1,
    modelPolicies: [{ provider: 'p', model: 'm', retainTail: false, retainRatio: 0.6 }],
  })
  assert.deepEqual(normalizeCompactionConfig({
    headroomTokens: 16384,
    maxTokens: 4096,
    modelPolicies: [{ provider: 'p', model: 'm', headroomTokens: 0 }],
  }, COMPACTION_SCHEMA_V2), {
    headroomTokens: 16384,
    maxTokens: 4096,
    retainTail: false,
    modelPolicies: [{ provider: 'p', model: 'm', headroomTokens: 0 }],
  })
})

test('compactionBasicConfig forwards only v2 official keys', () => {
  const source = {
    thresholdRatio: 0.85,
    headroomTokens: 16384,
    retainTail: true,
    retainRatio: 0.2,
    quoteRatio: 0.1,
    quoteTokens: 2048,
    quoteBeforeSummary: true,
    includeFailedToolCalls: true,
    minSummaryTokens: 4096,
    maxSummaryOmissions: 2,
    summaryToolResultLimits: { thresholdChars: 4096, headChars: 1024, tailChars: 512 },
    maxPressureFailures: 2,
    maxOverflowRetries: 0,
    compactionRetries: 3,
    unknownKey: 1,
    summaryFallbacks: [{ provider: 'backup', model: 'model' }],
    modelPolicies: [{ provider: 'x', model: 'y', quoteRatio: 0.05 }],
    auto: false,
  }
  assert.deepEqual(compactionConfigKeys(COMPACTION_SCHEMA_V2).includes('compactionRetries'), false)
  assert.equal(compactionConfigKeys(COMPACTION_SCHEMA_V2).includes('retainTail'), true)
  const official = compactionBasicConfig(source, COMPACTION_SCHEMA_V2)
  assert.deepEqual(official, {
    thresholdRatio: 0.85,
    headroomTokens: 16384,
    retainTail: true,
    retainRatio: 0.2,
    quoteRatio: 0.1,
    quoteTokens: 2048,
    quoteBeforeSummary: true,
    includeFailedToolCalls: true,
    minSummaryTokens: 4096,
    maxSummaryOmissions: 2,
    summaryToolResultLimits: { thresholdChars: 4096, headChars: 1024, tailChars: 512 },
    maxPressureFailures: 2,
    maxOverflowRetries: 0,
    modelPolicies: [{ provider: 'x', model: 'y', quoteRatio: 0.05 }],
    auto: false,
  })
  assert.notEqual(official.summaryToolResultLimits, source.summaryToolResultLimits)
  assert.equal('compactionRetries' in official, false)
  assert.equal('unknownKey' in official, false)
  assert.equal('summaryFallbacks' in official, false)
  assert.deepEqual(compactionBasicConfig({ compactionRetries: 1 }, COMPACTION_SCHEMA_V2), undefined)
})

test('migrateCompactionConfig converts saved overrides between schema generations', () => {
  const legacy = {
    thresholdRatio: 0.7,
    retainRatio: 0.1,
    compactionRetries: 2,
    summaryFallbacks: [{ provider: 'backup', model: 'model' }],
    unknownKey: 1,
  }
  assert.deepEqual(migrateCompactionConfig(legacy, COMPACTION_SCHEMA_V2), {
    thresholdRatio: 0.7,
    retainRatio: 0.1,
    summaryFallbacks: [{ provider: 'backup', model: 'model' }],
    retainTail: true,
  })
  assert.deepEqual(migrateCompactionConfig({ compactionRetries: 1 }, COMPACTION_SCHEMA_V2), { retainTail: true })
  assert.deepEqual(
    migrateCompactionConfig({ retainTail: false, retainRatio: 0.1, quoteRatio: 0.2 }, COMPACTION_SCHEMA_V2),
    { retainTail: false, retainRatio: 0.1, quoteRatio: 0.2 },
  )
  assert.deepEqual(migrateCompactionConfig({
    modelPolicies: [{ provider: 'p', model: 'm', retainRatio: 0.1, compactionRetries: 2 }],
  }, COMPACTION_SCHEMA_V2), {
    modelPolicies: [{ provider: 'p', model: 'm', retainRatio: 0.1 }],
    retainTail: true,
  })

  const v2 = {
    thresholdRatio: 0.9,
    retainTail: false,
    retainRatio: 0.2,
    quoteRatio: 0.1,
    quoteTokens: 2048,
    quoteBeforeSummary: true,
    includeFailedToolCalls: true,
    minSummaryTokens: 4096,
    maxSummaryOmissions: 2,
    summaryToolResultLimits: { thresholdChars: 4096 },
    maxPressureFailures: 2,
    modelPolicies: [{ provider: 'p', model: 'm', quoteRatio: 0.1 }],
  }
  assert.deepEqual(migrateCompactionConfig(v2, COMPACTION_SCHEMA_V1), {
    thresholdRatio: 0.9,
    retainRatio: 0.2,
    modelPolicies: [{ provider: 'p', model: 'm' }],
  })
  assert.deepEqual(migrateCompactionConfig({ summaryFallbacks: 'bad' }, COMPACTION_SCHEMA_V2), { summaryFallbacks: 'bad' })
  assert.equal(migrateCompactionConfig(null, COMPACTION_SCHEMA_V2), null)

  // A migrated override must round-trip through the target normalizer.
  const migrated = migrateCompactionConfig(legacy, COMPACTION_SCHEMA_V2)
  const normalized = normalizeCompactionConfig(migrated, COMPACTION_SCHEMA_V2)
  assert.equal(normalized.retainTail, true)
  assert.equal('compactionRetries' in normalized, false)
  assert.deepEqual(migrateCompactionConfig(normalized, COMPACTION_SCHEMA_V2), normalized)
})

test('previewCompactionBudget v2 follows 0.4 pressure, quote and retention rules', () => {
  const base = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 32768, maxTokens: 65536, retainTail: false, quoteRatio: 0.16, quoteTokens: 32768 },
    { contextWindow: 131072, reservedCompletionTokens: 16384, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(base.schema, 'v2')
  assert.equal(base.ok, true)
  assert.equal(base.messageBudgetTokens, 114688)
  assert.equal(base.pressureBudgetTokens, 98304)
  assert.equal(base.ratioLimitTokens, 117964)
  assert.equal(base.boundBy, 'headroom')
  assert.equal(base.thresholdTokens, 98304)
  assert.equal(base.retainTokens, 0)
  assert.equal(base.quoteTokens, 20971)
  assert.equal(base.summaryOutputCapTokens, 24576)

  const noReserve = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 32768, maxTokens: 65536, retainTail: false },
    { contextWindow: 131072, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(noReserve.messageBudgetTokens, 131072)
  assert.equal(noReserve.pressureBudgetTokens, base.pressureBudgetTokens)
  assert.equal(noReserve.thresholdTokens, base.thresholdTokens)
  assert.equal(noReserve.quoteTokens, base.quoteTokens)

  const retainTail = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 32768, retainTail: true, retainRatio: 0.16 },
    { contextWindow: 131072, reservedCompletionTokens: 16384, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(retainTail.ok, true)
  assert.equal(retainTail.thresholdTokens, 98304)
  assert.equal(retainTail.retainTokens, 18350)
  assert.equal(retainTail.quoteTokens, 0)

  const explicitRetain = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 1000, maxTokens: 2048, minSummaryTokens: 100, retainTail: true, retainTokens: 500 },
    { contextWindow: 10000, reservedCompletionTokens: 10000, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(explicitRetain.ok, true)
  assert.equal(explicitRetain.messageBudgetTokens, 0)
  assert.equal(explicitRetain.retainTokens, 500)

  const noMessageBudget = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 1000, maxTokens: 2048, minSummaryTokens: 100, retainTail: true, retainRatio: 0.1 },
    { contextWindow: 10000, reservedCompletionTokens: 10000, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(noMessageBudget.ok, false)
  assert.equal(noMessageBudget.error, 'message_budget')
  assert.equal(noMessageBudget.thresholdTokens, 9000)

  const summaryTooSmall = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 20000 },
    { contextWindow: 100000, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(summaryTooSmall.ok, false)
  assert.equal(summaryTooSmall.error, 'summary_budget')
  assert.equal(summaryTooSmall.thresholdTokens, 80000)
  assert.equal(summaryTooSmall.summaryOutputCapTokens, 15000)

  const dedicatedSummary = previewCompactionBudget(
    {
      thresholdRatio: 0.8,
      headroomTokens: 20000,
      summarizationProvider: 'provider-a',
      summarizationModel: 'model-a',
    },
    { contextWindow: 100000, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(dedicatedSummary.ok, true)
  assert.equal(dedicatedSummary.summaryOutputCapTokens, 15000)
  assert.equal(dedicatedSummary.quoteTokens, 16000)

  const loweredMinimum = previewCompactionBudget(
    { thresholdRatio: 0.8, headroomTokens: 20000, minSummaryTokens: 12000 },
    { contextWindow: 100000, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(loweredMinimum.ok, true)

  const noPressure = previewCompactionBudget(
    { thresholdRatio: 0.9, headroomTokens: 1000, maxTokens: 100, minSummaryTokens: 100 },
    { contextWindow: 1000, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(noPressure.ok, false)
  assert.equal(noPressure.error, 'pressure_budget')
  assert.equal(noPressure.thresholdTokens, null)

  const retainTooLarge = previewCompactionBudget(
    { thresholdRatio: 0.2, headroomTokens: 1000, maxTokens: 100, minSummaryTokens: 100, retainTail: true, retainRatio: 0.2 },
    { contextWindow: 10000, reservedCompletionTokens: 0, schema: COMPACTION_SCHEMA_V2 },
  )
  assert.equal(retainTooLarge.ok, false)
  assert.equal(retainTooLarge.error, 'retain_not_below_threshold')
  assert.equal(retainTooLarge.thresholdTokens, 2000)
  assert.equal(retainTooLarge.retainTokens, 2000)

  assert.deepEqual(
    previewCompactionBudget({}, { contextWindow: 0, schema: COMPACTION_SCHEMA_V2 }),
    { ok: false, error: 'invalid_context_window' },
  )
  assert.deepEqual(
    previewCompactionBudget({}, { contextWindow: 1000, reservedCompletionTokens: -1, schema: COMPACTION_SCHEMA_V2 }),
    { ok: false, error: 'invalid_reserved_tokens' },
  )
})

test('effective compaction expands v2 defaults from host or plugin settings', () => {
  const host = { headroomTokens: 16384, quoteTokens: 4096 }
  const inherited = resolveEffectiveCompaction(null, host, COMPACTION_SCHEMA_V2)
  assert.equal(inherited.source, 'host')
  assert.equal(inherited.config.quoteTokens, 4096)
  assert.equal(inherited.config.retainTail, false)
  assert.equal(inherited.config.maxTokens, 16384)
  assert.equal('compactionRetries' in inherited.config, false)

  const fallback = resolveEffectiveCompaction(null, undefined, COMPACTION_SCHEMA_V2)
  assert.equal(fallback.source, 'default')
  assert.equal(fallback.config.maxTokens, COMPACTION_DEFAULTS_V2.maxTokens)
  assert.equal(fallback.config.retainTail, false)
})
