import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CompactionConfigError,
  COMPACTION_DEFAULTS,
  completeCompactionConfig,
  normalizeCompactionConfig,
  resolveEffectiveCompaction,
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
