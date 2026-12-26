import type { Register, SessionRateLimit } from 'claude-code'

// Most detailed first; the first that fits is drawn. With no bar, the
// percentage takes the colour instead.
const LAYOUTS = [
  { hasContextSize: true, barWidth: 10 },
  { hasContextSize: false, barWidth: 5 },
  { hasContextSize: false, barWidth: 0 },
] as const

// Columns left free for the footer's own padding.
const MARGIN = 4

// At or above this, a rate limit is red whatever the pace.
const RATE_CRITICAL_PCT = 95

const WINDOWS = [
  { kind: 'five_hour', label: '5h', seconds: 18_000 },
  { kind: 'seven_day', label: '7d', seconds: 604_800 },
] as const

type Level = 'success' | 'warning' | 'error'

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n))

const levelFor = (n: number, amber: number, red: number): Level =>
  n < amber ? 'success' : n < red ? 'warning' : 'error'

// Colours a limit by pace rather than level: how far ahead of the elapsed
// share of the window is the usage?
const rateLevel = (
  pct: number,
  limit: SessionRateLimit,
  windowSeconds: number,
  now: number,
): Level => {
  if (pct >= RATE_CRITICAL_PCT) return 'error'

  const resetsAt = Date.parse(limit.resetsAt ?? '')
  if (Number.isNaN(resetsAt)) return levelFor(pct, 50, 75)

  const remaining = Math.max(0, (resetsAt - now) / 1000)
  const elapsedPct = clamp(
    ((windowSeconds - remaining) * 100) / windowSeconds,
    0,
    100,
  )

  return levelFor(pct - Math.trunc(elapsedPct), 10, 30)
}

// "claude-opus-5-6" becomes "Opus 5.6"; any other spelling is left alone.
const modelName = (model: string) => {
  const match = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(model)
  if (!match) return model

  const [, family = '', major, minor] = match
  const version = minor === undefined ? major : `${major}.${minor}`

  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version}`
}

const contextSize = (tokens: number) =>
  tokens >= 1_000_000
    ? `${Math.floor(tokens / 1_000_000)}M`
    : tokens >= 1000
      ? `${Math.floor(tokens / 1000)}k`
      : `${tokens}`

export const register: Register = on => {
  // Fires after each turn, and when a rate limit moves a whole point.
  on('session.measure', ($, e, next) => {
    $.ui.invalidate('ui.render')

    return next(e)
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const { context, rateLimits } = await $.session.usage()
    const model = modelName(await $.session.model())
    const now = await $.clock.now()

    const used = Math.round(context.percent ?? 0)

    // Empty off a subscription, or before the first response.
    const limits = WINDOWS.flatMap(({ kind, label, seconds }) => {
      const limit = rateLimits.find(each => each.kind === kind)
      if (!limit) return []

      const pct = Math.round(limit.percentUsed)

      return [{ label, pct, level: rateLevel(pct, limit, seconds, now) }]
    })

    const titleFor = (hasContextSize: boolean) =>
      hasContextSize && !model.includes('context)')
        ? `${model} (${contextSize(context.window)} context)`
        : model

    // The columns a layout takes, counted as it is drawn below.
    const widthOf = ({ hasContextSize, barWidth }: (typeof LAYOUTS)[number]) => {
      const gauge = (pct: number) =>
        barWidth > 0 ? barWidth + 2 : `${pct}%`.length
      const contextWidth =
        gauge(used) + (barWidth > 0 ? ` ${used}%`.length : 0)
      const limitWidths = limits.map(
        ({ label, pct }) => gauge(pct) + 1 + label.length,
      )
      const limitsWidth = limitWidths.reduce((sum, width) => sum + width, 0)

      return (
        titleFor(hasContextSize).length +
        3 +
        contextWidth +
        (limits.length > 0 ? 3 + limitsWidth + 2 * (limits.length - 1) : 0)
      )
    }

    const available = e.props.columns - MARGIN
    const { hasContextSize, barWidth } =
      LAYOUTS.find(layout => widthOf(layout) <= available) ?? LAYOUTS[2]

    const gauge = (pct: number, level: Level) => {
      if (barWidth === 0) return <Text color={level}>{`${pct}%`}</Text>

      const filled = clamp(Math.floor((pct * barWidth) / 100), 0, barWidth)

      return (
        <Text>
          [<Text color={level}>{'█'.repeat(filled)}</Text>
          {'░'.repeat(barWidth - filled)}]
        </Text>
      )
    }

    const drawn = limits.map(({ label, pct, level }) => (
      <Text>
        {gauge(pct, level)} {label}
      </Text>
    ))

    return (
      <Box flexDirection="column">
        <Text wrap="truncate-end">
          {titleFor(hasContextSize)} | {gauge(used, levelFor(used, 50, 75))}
          {barWidth > 0 ? ` ${used}%` : ''}
          {limits.length > 0 ? ' | ' : ''}
          {drawn[0]}
          {limits.length > 1 ? '  ' : ''}
          {drawn[1]}
        </Text>
        {/* Other mods, and any statusLine command's own output, stay below. */}
        {await next(e)}
      </Box>
    )
  })
}
