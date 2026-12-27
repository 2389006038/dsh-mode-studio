import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { getCatalog, getManagedToolNames } from '../lib/catalog.js'

const source = readFileSync(fileURLToPath(new URL('../client.js', import.meta.url)), 'utf8')
let definition
const fakeWindow = { __ModuleLoader__: { load(value) { definition = value } } }
new Function('window', source)(fakeWindow)

const ReactStub = {
  createElement(type, props, ...children) { return { type, props: props ?? {}, children } },
  useState() { throw new Error('not rendered in this static test') },
  useEffect() {},
  useId() { return 'id' },
  useMemo(fn) { return fn() },
  useRef() { return { current: null } },
}

test('client module registers the bundle config slot and both locale dictionaries', () => {
  assert.equal(definition.id, 'dsh-mode-studio')
  let registered
  let locale
  const plugin = definition.factory(() => ReactStub)
  assert.deepEqual(plugin.inject, ['slots', 'locale'])
  const ctx = {
    locale: {
      register(ns, dicts) {
        locale = { ns, dicts }
        return () => {}
      },
      bind() { return (key) => key },
    },
    slots: {
      inject(owner, callback) {
        assert.equal(owner, 'plugins.bundle.config')
        callback()
      },
      register(options, component) {
        registered = { options, component }
        return () => {}
      },
    },
    effect(callback) { callback(); return () => {} },
  }
  plugin.apply(ctx)
  assert.equal(locale.ns, 'modeStudio')
  assert.deepEqual(Object.keys(locale.dicts).sort(), ['en', 'zh'])
  assert.equal(registered.options.name, 'plugins.bundle.config')
  assert.equal(registered.options.key, 'dsh-mode-studio')
  assert.equal(typeof registered.component, 'function')

  const zhKeys = Object.keys(locale.dicts.zh).sort()
  const enKeys = Object.keys(locale.dicts.en).sort()
  assert.deepEqual(zhKeys, enKeys, 'both baseline dictionaries carry the same keys')
  for (const key of zhKeys) {
    assert.equal(typeof locale.dicts.zh[key], 'string')
    assert.equal(typeof locale.dicts.en[key], 'string')
    assert.notEqual(locale.dicts.zh[key].trim(), '')
    assert.notEqual(locale.dicts.en[key].trim(), '')
  }
  const expected = []
  for (const group of getCatalog('win32')) {
    expected.push('group.' + group.id + '.title', 'group.' + group.id + '.desc')
    for (const toolName of group.tools) expected.push('tool.' + toolName + '.label', 'tool.' + toolName + '.hint')
  }
  for (const key of expected) {
    assert.equal(zhKeys.includes(key), true, 'missing zh key ' + key)
  }
  assert.equal(expected.length, 2 * 11 + 2 * getManagedToolNames('win32').length)
  for (const key of [
    'compactionThresholdHintV2',
    'compactionMinSummaryTokensLabel',
    'compactionRetainTailLabel',
    'compactionQuoteRatioLabel',
    'compactionPreviewSummaryCap',
    'compactionPreviewNoPressureV2',
    'compactionPreviewSummaryTooSmall',
    'compactionMaxPressureFailuresLabel',
    'compactionLimitThresholdLabel',
    'compactionErrToolLimitsFit',
    'compactionPoliciesHintV2',
  ]) {
    assert.equal(zhKeys.includes(key), true, 'missing zh v2 key ' + key)
    assert.equal(enKeys.includes(key), true, 'missing en v2 key ' + key)
  }
  const usedKeys = [...source.matchAll(/\bt\(\s*'([^']+)'/g)]
    .map(match => match[1])
    .filter(key => !key.endsWith('.') && !key.endsWith('-'))
  for (const key of usedKeys) {
    assert.equal(zhKeys.includes(key), true, 'referenced zh key missing from dictionary: ' + key)
    assert.equal(enKeys.includes(key), true, 'referenced en key missing from dictionary: ' + key)
  }
  assert.match(source, /schema: 'v2'/)
  assert.match(source, /retainTail/)
  assert.deepEqual(definition.factory(() => ReactStub).inject, ['slots', 'locale'])
})

test('summary view renders through the localized dictionary without calling hooks', () => {
  let registered
  const plugin = definition.factory(() => ReactStub)
  const ctx = {
    locale: { register() { return () => {} }, bind() { return key => key } },
    slots: {
      inject(_owner, callback) { callback() },
      register(options, component) { registered = component; return () => {} },
    },
    effect(callback) { callback(); return () => {} },
  }
  plugin.apply(ctx)
  const output = registered({ view: 'summary' })
  assert.ok(output && typeof output === 'object')
  assert.equal(output.props.view, 'summary')
})
