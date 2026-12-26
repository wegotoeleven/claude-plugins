import { expect, test } from 'claude-code/testing'

const NOW = Date.parse('2026-01-01T00:00:00Z')
const inHours = (h: number) => new Date(NOW + h * 3_600_000).toISOString()

const LINE = {
  plugin: 'statusline',
  component: 'StatusLine',
  surface: 'terminal',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 5, columns: 120 },
} as const

test('draws model, context and both limits', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { window: 200_000, tokens: 84_000, percent: 42 },
      rateLimits: [
        // 80% used, 20% elapsed: far ahead of pace, red.
        { kind: 'five_hour', percentUsed: 80, resetsAt: inHours(4) },
        // 60% used, about 86% elapsed: behind pace, green.
        { kind: 'seven_day', percentUsed: 60, resetsAt: inHours(24) },
      ],
    },
  }))

  const ui = await $.ui.mount(LINE)
  const line = await ui.find({ type: 'Text', text: /context/ })
  expect(line?.text).toBe(
    'Opus 5.6 (200k context) | [████░░░░░░] 42% | [████████░░] 5h  [██████░░░░] 7d',
  )
  const red = await ui.find({ type: 'Text', text: /^████████$/ })
  expect(red?.props.color).toBe('error')
  const green = await ui.find({ type: 'Text', text: /^██████$/ })
  expect(green?.props.color).toBe('success')
  await ui.unmount()
})

test('leaves the limits out when there are none', async ($, on) => {
  on('session.model', () => ({ value: 'claude-sonnet-5-6' }))
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({
    value: { startedAt: NOW, context: { window: 1_000_000 }, rateLimits: [] },
  }))

  const ui = await $.ui.mount(LINE)
  const line = await ui.find({ type: 'Text', text: /context/ })
  expect(line?.text).toBe('Sonnet 5.6 (1M context) | [░░░░░░░░░░] 0%')
  await ui.unmount()
})

test('drops detail to fit a narrow terminal', async ($, on) => {
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { window: 200_000, tokens: 84_000, percent: 42 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 80, resetsAt: inHours(4) },
        { kind: 'seven_day', percentUsed: 60, resetsAt: inHours(24) },
      ],
    },
  }))

  const full =
    'Opus 5.6 (200k context) | [████░░░░░░] 42% | [████████░░] 5h  [██████░░░░] 7d'
  const compact = 'Opus 5.6 | [██░░░] 42% | [████░] 5h  [███░░] 7d'
  const minimal = 'Opus 5.6 | 42% | 80% 5h  60% 7d'

  // Each layout at the narrowest width it fits, and one column under it.
  for (const [columns, expected] of [
    [full.length + 4, full],
    [full.length + 3, compact],
    [compact.length + 4, compact],
    [compact.length + 3, minimal],
    [20, minimal],
  ] as const) {
    const ui = await $.ui.mount({ ...LINE, props: { ...LINE.props, columns } })
    const line = await ui.find({ type: 'Text', text: /^Opus/ })
    expect(line?.text).toBe(expected)
    await ui.unmount()
  }
})
