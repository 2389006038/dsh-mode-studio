import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildFallbackConfig,
  createSummaryFallbackWrapper,
  summarizeWithFallback,
} from '../lib/fallback.js'

test('buildFallbackConfig overrides the route and strips policy summarization overrides', () => {
  const base = {
    thresholdRatio: 0.8,
    summarizationProvider: 'primary-p',
    summarizationModel: 'primary-m',
    modelPolicies: [
      { provider: 'p1', model: 'm1', summarizationProvider: 'policy-p', summarizationModel: 'policy-m', maxTokens: 4096 },
      { provider: 'p2', model: 'm2', thresholdRatio: 0.5 },
    ],
    auto: true,
  }
  const fallback = { provider: 'backup-p', model: 'backup-m' }
  const next = buildFallbackConfig(base, fallback)
  assert.equal(next.summarizationProvider, 'backup-p')
  assert.equal(next.summarizationModel, 'backup-m')
  assert.equal(next.thresholdRatio, 0.8)
  assert.deepEqual(next.modelPolicies, [
    { provider: 'p1', model: 'm1', maxTokens: 4096 },
    { provider: 'p2', model: 'm2', thresholdRatio: 0.5 },
  ])
  assert.equal(base.summarizationProvider, 'primary-p')
  assert.equal(base.modelPolicies[0].summarizationProvider, 'policy-p')
  assert.notEqual(next.modelPolicies, base.modelPolicies)
  assert.notEqual(next.modelPolicies[0], base.modelPolicies[0])

  assert.deepEqual(buildFallbackConfig(undefined, fallback), {
    summarizationProvider: 'backup-p',
    summarizationModel: 'backup-m',
  })
  assert.deepEqual(buildFallbackConfig({ modelPolicies: 'invalid' }, fallback), {
    modelPolicies: 'invalid',
    summarizationProvider: 'backup-p',
    summarizationModel: 'backup-m',
  })
})

test('summarizeWithFallback passes through when no valid fallback exists', async () => {
  const calls = []
  const original = async function (input, agent, signal) {
    calls.push({ self: this, input, agent, signal })
    return 'primary-result'
  }
  const engine = { config: {}, ctx: { marker: 'ctx' }, summarize: original }
  const input = { messages: [] }
  const agent = { id: 'agent-1' }

  assert.equal(await summarizeWithFallback(original, engine, input, agent, undefined, {}), 'primary-result')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].self, engine)
  assert.equal(calls[0].input, input)
  assert.equal(calls[0].agent, agent)

  calls.length = 0
  const invalidFallbacks = [{ provider: '  ', model: 'm' }, { provider: 'p' }, null]
  assert.equal(
    await summarizeWithFallback(original, engine, input, agent, undefined, { fallbacks: invalidFallbacks }),
    'primary-result',
  )
  assert.equal(calls.length, 1)
})

test('summarizeWithFallback returns the primary result without using fallbacks', async () => {
  let calls = 0
  const original = async function () {
    calls += 1
    return 'primary-ok'
  }
  const engine = { config: { summarizationProvider: 'p', summarizationModel: 'm' } }
  let hookCalled = false
  const result = await summarizeWithFallback(original, engine, {}, {}, undefined, {
    fallbacks: [{ provider: 'backup-p', model: 'backup-m' }],
    onFallbackSuccess() { hookCalled = true },
  })
  assert.equal(result, 'primary-ok')
  assert.equal(calls, 1)
  assert.equal(hookCalled, false)
})

test('summarizeWithFallback retries a failing primary on a shadow engine', async () => {
  const calls = []
  const primaryError = new Error('primary down')
  const original = async function (input, agent, signal) {
    calls.push({
      self: this,
      provider: this.config.summarizationProvider,
      model: this.config.summarizationModel,
      input,
      agent,
      signal,
      ctx: this.ctx,
    })
    if (this.config.summarizationProvider === 'primary-p') throw primaryError
    return 'fallback-ok'
  }
  const engine = {
    config: {
      summarizationProvider: 'primary-p',
      summarizationModel: 'primary-m',
      modelPolicies: [{ provider: 'x', model: 'y', summarizationProvider: 'policy-p', summarizationModel: 'policy-m' }],
    },
    ctx: { engine: true },
    extra: 'inherited',
    summarize: original,
  }
  const controller = new AbortController()
  const input = { region: 'r1' }
  const agent = { id: 'agent-2' }
  const successes = []
  const result = await summarizeWithFallback(original, engine, input, agent, controller.signal, {
    fallbacks: [
      { provider: 'backup-p', model: 'backup-m' },
      { provider: 'second-p', model: 'second-m' },
    ],
    onFallbackSuccess(info) { successes.push(info) },
  })

  assert.equal(result, 'fallback-ok')
  assert.equal(calls.length, 2)
  assert.equal(calls[0].self, engine)
  assert.notEqual(calls[1].self, engine)
  assert.equal(Object.getPrototypeOf(calls[1].self), engine)
  assert.equal(calls[1].self.extra, 'inherited')
  assert.equal(calls[1].ctx, engine.ctx)
  assert.equal(calls[1].provider, 'backup-p')
  assert.equal(calls[1].model, 'backup-m')
  assert.deepEqual(calls[1].self.config.modelPolicies, [{ provider: 'x', model: 'y' }])
  assert.equal(calls[1].input, input)
  assert.equal(calls[1].agent, agent)
  assert.equal(calls[1].signal, controller.signal)
  assert.equal(engine.config.summarizationProvider, 'primary-p')
  assert.equal(engine.config.modelPolicies[0].summarizationProvider, 'policy-p')
  assert.equal(successes.length, 1)
  assert.deepEqual(successes[0].fallback, { provider: 'backup-p', model: 'backup-m' })
  assert.equal(successes[0].primaryError, primaryError)
  assert.equal(successes[0].result, 'fallback-ok')
})

test('summarizeWithFallback tries fallbacks in order and aggregates all failures', async () => {
  const primaryError = new Error('primary down')
  const firstError = new Error('backup one down')
  const secondError = new Error('backup two down')
  const routes = []
  const original = async function () {
    const route = this.config.summarizationProvider + '/' + this.config.summarizationModel
    routes.push(route)
    if (route === 'primary-p/primary-m') throw primaryError
    if (route === 'backup-p/backup-m') throw firstError
    if (route === 'second-p/second-m') throw secondError
    return 'unexpected'
  }
  const engine = {
    config: { summarizationProvider: 'primary-p', summarizationModel: 'primary-m' },
  }
  let caught
  try {
    await summarizeWithFallback(original, engine, {}, {}, undefined, {
      fallbacks: [
        { provider: 'backup-p', model: 'backup-m' },
        { provider: 'second-p', model: 'second-m' },
      ],
    })
  } catch (error) {
    caught = error
  }
  assert.ok(caught)
  assert.match(caught.message, /2 fallback model\(s\)/)
  assert.match(caught.message, /backup two down/)
  assert.equal(caught.cause, secondError)
  assert.deepEqual(caught.errors, [primaryError, firstError, secondError])
  assert.deepEqual(routes, [
    'primary-p/primary-m',
    'backup-p/backup-m',
    'second-p/second-m',
  ])
})

test('summarizeWithFallback stops on a second fallback success', async () => {
  const original = async function () {
    if (this.config.summarizationProvider === 'primary-p') throw new Error('primary down')
    if (this.config.summarizationProvider === 'backup-p') throw new Error('backup down')
    return 'second-ok'
  }
  const engine = {
    config: { summarizationProvider: 'primary-p', summarizationModel: 'primary-m' },
  }
  const result = await summarizeWithFallback(original, engine, {}, {}, undefined, {
    fallbacks: [
      { provider: 'backup-p', model: 'backup-m' },
      { provider: 'second-p', model: 'second-m' },
    ],
  })
  assert.equal(result, 'second-ok')
})

test('summarizeWithFallback never switches routes after cancellation', async () => {
  const controller = new AbortController()
  const primaryError = new Error('cancelled')
  let calls = 0
  const original = async function () {
    calls += 1
    controller.abort()
    throw primaryError
  }
  const engine = {
    config: { summarizationProvider: 'primary-p', summarizationModel: 'primary-m' },
  }
  await assert.rejects(
    summarizeWithFallback(original, engine, {}, {}, controller.signal, {
      fallbacks: [{ provider: 'backup-p', model: 'backup-m' }],
    }),
    error => error === primaryError,
  )
  assert.equal(calls, 1)

  const fallbackController = new AbortController()
  const fallbackError = new Error('aborted during fallback')
  const routes = []
  const originalTwo = async function () {
    const route = this.config.summarizationProvider
    routes.push(route)
    if (route === 'primary-p') throw new Error('primary down')
    fallbackController.abort()
    throw fallbackError
  }
  await assert.rejects(
    summarizeWithFallback(originalTwo, engine, {}, {}, fallbackController.signal, {
      fallbacks: [
        { provider: 'backup-p', model: 'backup-m' },
        { provider: 'second-p', model: 'second-m' },
      ],
    }),
    error => error === fallbackError,
  )
  assert.deepEqual(routes, ['primary-p', 'backup-p'])
})

test('createSummaryFallbackWrapper reads live routes and forwards hooks', async () => {
  let routes = []
  const calls = []
  const primaryError = new Error('primary down')
  const original = async function (input, agent, signal) {
    calls.push({
      self: this,
      input,
      agent,
      signal,
      provider: this.config.summarizationProvider,
      model: this.config.summarizationModel,
    })
    if (this.config.summarizationProvider === 'primary-p') throw primaryError
    return 'recovered'
  }
  const hooks = []
  const wrapper = createSummaryFallbackWrapper(original, () => routes, {
    onFallbackSuccess(info) { hooks.push(info) },
  })
  assert.equal(wrapper.__modeStudioSummaryFallback, true)
  assert.equal(wrapper.name, 'summarizeWithConfiguredFallbacks')

  const engine = {
    config: { summarizationProvider: 'primary-p', summarizationModel: 'primary-m' },
  }
  const agent = { id: 'agent-3' }
  const signal = { aborted: false }

  await assert.rejects(wrapper.call(engine, 'input-1', agent, signal), error => error === primaryError)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].self, engine)

  routes = [{ provider: 'backup-p', model: 'backup-m' }]
  assert.equal(await wrapper.call(engine, 'input-2', agent, signal), 'recovered')
  assert.equal(calls.length, 3)
  assert.equal(calls[1].self, engine)
  assert.equal(calls[1].input, 'input-2')
  assert.equal(calls[2].self === engine, false)
  assert.equal(Object.getPrototypeOf(calls[2].self), engine)
  assert.equal(calls[2].provider, 'backup-p')
  assert.equal(calls[2].input, 'input-2')
  assert.equal(calls[2].agent, agent)
  assert.equal(calls[2].signal, signal)
  assert.equal(hooks.length, 1)
  assert.equal(hooks[0].agent, agent)
  assert.equal(hooks[0].engine, engine)
  assert.deepEqual(hooks[0].fallback, { provider: 'backup-p', model: 'backup-m' })
  assert.equal(hooks[0].primaryError, primaryError)
  assert.equal(hooks[0].result, 'recovered')

  routes = []
  await assert.rejects(wrapper.call(engine, 'input-3', agent, signal), error => error === primaryError)
  assert.equal(calls.length, 4)
  assert.equal(calls[3].self, engine)
  assert.equal(calls[3].input, 'input-3')
})
