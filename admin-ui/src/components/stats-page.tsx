// ════════════════════════════════════════════════════════════════
// Token Usage Statistics — Samsung One UI 8.0 Dark Mode Aesthetic
// ════════════════════════════════════════════════════════════════

import { RefreshCw, Activity, Zap } from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useTokenStats } from '@/hooks/use-logs'

/* ─── One UI 8.0 Accent Palette ──────────────────────────────── */
const A = {
  blue:   '#5B9EF4',
  cyan:   '#4DD8C0',
  purple: '#A78BFA',
  orange: '#F59E42',
  green:  '#4ECC8F',
  rose:   '#F472B6',
} as const

const PIE_COLORS = [
  A.blue, A.green, A.purple, A.orange,
  A.rose, A.cyan, '#FFD60A', '#FF6B6B',
]

/* ─── Format Helpers ─────────────────────────────────────────── */

function formatNumber(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString()
}

/* ─── Circular Progress Ring ─────────────────────────────────── */

function Ring({
  value,
  max,
  size = 64,
  strokeWidth = 5,
  color = A.blue,
  children,
}: {
  value: number
  max: number
  size?: number
  strokeWidth?: number
  color?: string
  children?: React.ReactNode
}) {
  const r = (size - strokeWidth) / 2
  const C = 2 * Math.PI * r
  const ratio = max > 0 ? Math.min(value / max, 1) : 0
  const offset = C - ratio * C

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      {/* Soft ambient glow */}
      <div
        className="absolute inset-0 rounded-full blur-xl opacity-[0.1] dark:opacity-[0.18]"
        style={{ backgroundColor: color }}
      />
      <svg
        width={size}
        height={size}
        className="relative"
        role="img"
        aria-label="Progress"
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={C}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="transition-all duration-[1200ms] ease-out"
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  )
}

/* ─── Micro Bar Chart (7-day inline sparkline) ───────────────── */

function Bars({
  data,
  color,
  height = 38,
}: {
  data: number[]
  color: string
  height?: number
}) {
  const max = Math.max(...data, 1)

  return (
    <div
      className="flex items-end gap-[3px] flex-shrink-0"
      style={{ height }}
      role="img"
      aria-label="7-day trend"
    >
      {data.map((v, i) => (
        <div
          key={i}
          className="rounded-full transition-all duration-700 ease-out"
          style={{
            width: 4,
            height: `${Math.max((v / max) * 100, 6)}%`,
            backgroundColor: color,
            opacity: 0.2 + (i / Math.max(data.length - 1, 1)) * 0.8,
          }}
        />
      ))}
    </div>
  )
}

/* ─── Stadium Metric Pill ────────────────────────────────────── */

function Pill({
  label,
  value,
  sub,
  color,
  delay = 0,
  large,
  children,
}: {
  label: string
  value: string
  sub?: string
  color: string
  delay?: number
  large?: boolean
  children?: React.ReactNode
}) {
  return (
    <div className="oneui-pill" style={{ animationDelay: `${delay}ms` }}>
      {children && <div className="flex-shrink-0">{children}</div>}

      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-muted-foreground tracking-wide uppercase">
          {label}
        </p>
        <p
          className={`font-extrabold leading-none tracking-tight font-display tabular-nums text-foreground ${
            large ? 'text-[34px] mt-1.5' : 'text-[28px] mt-1'
          }`}
        >
          {value}
        </p>
        {sub && (
          <p className="text-[11px] text-muted-foreground/60 mt-1.5">{sub}</p>
        )}
      </div>

      {/* Accent indicator dot */}
      <div
        className="absolute top-5 right-5 w-2 h-2 rounded-full opacity-50"
        style={{ backgroundColor: color }}
      />
    </div>
  )
}

/* ─── Chart Tooltips ─────────────────────────────────────────── */

function TrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="oneui-tooltip">
      <p className="font-display font-semibold text-sm text-foreground mb-2">
        {label}
      </p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2 py-0.5">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: p.color }}
          />
          <span className="text-xs text-muted-foreground">{p.name}</span>
          <span className="text-xs font-mono font-semibold text-foreground ml-auto">
            {formatNumber(p.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

function PieTooltipContent({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="oneui-tooltip">
      <p className="font-display font-bold text-sm text-foreground">
        {d.displayName || d.name}
      </p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex justify-between gap-6">
          <span className="text-muted-foreground">输入</span>
          <span className="font-mono font-semibold text-foreground">
            {formatNumber(d.input)}
          </span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-muted-foreground">输出</span>
          <span className="font-mono font-semibold text-foreground">
            {formatNumber(d.output)}
          </span>
        </div>
        <div className="flex justify-between gap-6 pt-1 border-t border-border/50">
          <span className="text-muted-foreground">请求</span>
          <span className="font-mono text-foreground">
            {formatNumber(d.requests)}
          </span>
        </div>
      </div>
    </div>
  )
}

/* ─── Empty State ────────────────────────────────────────────── */

function EmptyState({
  icon: Icon,
  message,
}: {
  icon: React.ElementType
  message: string
}) {
  return (
    <div className="h-[240px] flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto">
          <Icon className="w-5 h-5 text-muted-foreground/40" />
        </div>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   StatsPage — Samsung One UI 8.0 Dark Mode
   ═══════════════════════════════════════════════════════════════ */

export function StatsPage() {
  const { data: stats, refetch, isLoading } = useTokenStats()

  // 7-day chart data
  const daily = stats?.dailyStats.slice(-7) ?? []
  const chartData = daily.map((d) => ({
    date: d.date.slice(5),
    输入: d.inputTokens,
    输出: d.outputTokens,
  }))

  // Micro-bar sparkline data
  const inputBars  = daily.map((d) => d.inputTokens)
  const outputBars = daily.map((d) => d.outputTokens)
  const reqBars    = daily.map((d) => d.requests)
  const emptyBars  = [0, 0, 0, 0, 0, 0, 0]

  // Derived totals
  const total      = stats ? stats.totalInputTokens + stats.totalOutputTokens : 0
  const inputRatio = total > 0 ? stats!.totalInputTokens / total : 0

  return (
    <div className="space-y-8">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold font-display text-foreground">
            统计看板
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Token 使用量和 API 调用统计
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="oneui-btn-refresh"
          aria-label="刷新统计数据"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
          />
          <span className="text-sm font-medium">刷新</span>
        </button>
      </div>

      {/* ── Primary Metric Pills ─────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Total Tokens — hero pill with ring */}
        <Pill
          label="Total Tokens"
          value={stats ? formatNumber(total) : '—'}
          sub={
            stats
              ? `输入 ${(inputRatio * 100).toFixed(0)}% · 输出 ${((1 - inputRatio) * 100).toFixed(0)}%`
              : undefined
          }
          color={A.blue}
          delay={0}
          large
        >
          <Ring
            value={stats?.totalInputTokens ?? 0}
            max={total || 1}
            size={64}
            color={A.blue}
          >
            <Zap className="w-4 h-4" style={{ color: A.blue }} />
          </Ring>
        </Pill>

        {/* Input Tokens — with micro bar chart */}
        <Pill
          label="Input Tokens"
          value={stats ? formatNumber(stats.totalInputTokens) : '—'}
          sub="累计消耗的输入 tokens"
          color={A.cyan}
          delay={80}
        >
          <Bars
            data={inputBars.length ? inputBars : emptyBars}
            color={A.cyan}
          />
        </Pill>

        {/* Output Tokens — with micro bar chart */}
        <Pill
          label="Output Tokens"
          value={stats ? formatNumber(stats.totalOutputTokens) : '—'}
          sub="累计生成的输出 tokens"
          color={A.purple}
          delay={160}
        >
          <Bars
            data={outputBars.length ? outputBars : emptyBars}
            color={A.purple}
          />
        </Pill>
      </div>

      {/* ── Secondary Metric Pills ───────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Total Requests — with micro bar chart */}
        <Pill
          label="Total Requests"
          value={stats ? formatNumber(stats.totalRequests) : '—'}
          sub="API 调用总次数"
          color={A.orange}
          delay={240}
        >
          <Bars
            data={reqBars.length ? reqBars : emptyBars}
            color={A.orange}
          />
        </Pill>

        {/* Success Rate — with progress ring */}
        <Pill
          label="Success Rate"
          value={
            stats?.successRate != null
              ? `${stats.successRate.toFixed(1)}%`
              : '—'
          }
          sub={
            stats
              ? `${formatNumber(stats.successRequests)} / ${formatNumber(stats.totalRequests)} 成功`
              : undefined
          }
          color={A.green}
          delay={320}
        >
          <Ring
            value={stats?.successRate ?? 0}
            max={100}
            size={64}
            color={A.green}
          >
            <span
              className="text-[11px] font-bold font-display"
              style={{ color: A.green }}
            >
              {stats?.successRate != null
                ? `${Math.round(stats.successRate)}`
                : '—'}
            </span>
          </Ring>
        </Pill>
      </div>

      {/* ── 7-Day Trend Chart ────────────────────────────── */}
      <div className="oneui-card" style={{ animationDelay: '400ms' }}>
        <div className="flex items-baseline gap-2 mb-6">
          <h3 className="text-base font-bold font-display text-foreground">
            Token 消耗趋势
          </h3>
          <span className="text-xs text-muted-foreground">最近 7 天</span>
        </div>

        {chartData.length > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient
                    id="oneui-g-input"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={A.cyan} stopOpacity={0.25} />
                    <stop
                      offset="100%"
                      stopColor={A.cyan}
                      stopOpacity={0}
                    />
                  </linearGradient>
                  <linearGradient
                    id="oneui-g-output"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={A.purple}
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="100%"
                      stopColor={A.purple}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="hsl(var(--border))"
                  strokeOpacity={0.4}
                  strokeDasharray="4 4"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{
                    fill: 'hsl(var(--muted-foreground))',
                    fontSize: 12,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fill: 'hsl(var(--muted-foreground))',
                    fontSize: 12,
                  }}
                  tickFormatter={formatNumber}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TrendTooltip />} />

                <Area
                  type="monotone"
                  dataKey="输入"
                  stroke={A.cyan}
                  strokeWidth={2.5}
                  fill="url(#oneui-g-input)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    fill: 'hsl(var(--card))',
                    stroke: A.cyan,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="输出"
                  stroke={A.purple}
                  strokeWidth={2.5}
                  fill="url(#oneui-g-output)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    fill: 'hsl(var(--card))',
                    stroke: A.purple,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-5">
              {[
                { color: A.cyan, label: '输入 Tokens' },
                { color: A.purple, label: '输出 Tokens' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <span
                    className="w-3 h-[3px] rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="h-[280px] flex items-center justify-center">
            <div className="text-center space-y-3">
              <Activity className="h-10 w-10 mx-auto text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">暂无统计数据</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Distribution Charts ──────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Credential Distribution */}
        <div className="oneui-card" style={{ animationDelay: '480ms' }}>
          <h3 className="text-base font-bold font-display text-foreground mb-4">
            凭据 Token 分布
          </h3>

          {stats?.credentialStats && stats.credentialStats.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={stats.credentialStats.map((c) => ({
                      name: `#${c.credentialId}`,
                      displayName: `凭据 #${c.credentialId}`,
                      value: c.inputTokens + c.outputTokens,
                      input: c.inputTokens,
                      output: c.outputTokens,
                      requests: c.requests,
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {stats.credentialStats.map((_, i) => (
                      <Cell
                        key={i}
                        fill={PIE_COLORS[i % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-3">
                {stats.credentialStats.map((c, i) => (
                  <div
                    key={c.credentialId}
                    className="flex items-center gap-1.5"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[i % PIE_COLORS.length],
                      }}
                    />
                    <span className="text-xs font-mono text-muted-foreground">
                      #{c.credentialId}
                    </span>
                    <span className="text-xs text-muted-foreground/50">
                      {formatNumber(c.inputTokens + c.outputTokens)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={Zap} message="暂无凭据统计数据" />
          )}
        </div>

        {/* Model Distribution */}
        <div className="oneui-card" style={{ animationDelay: '560ms' }}>
          <h3 className="text-base font-bold font-display text-foreground mb-4">
            模型 Token 分布
          </h3>

          {stats?.modelStats && stats.modelStats.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={stats.modelStats.map((m) => ({
                      name: m.model
                        .replace(/^claude-/, '')
                        .replace(/-\d+$/, ''),
                      displayName: m.model,
                      value: m.inputTokens + m.outputTokens,
                      input: m.inputTokens,
                      output: m.outputTokens,
                      requests: m.requests,
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {stats.modelStats.map((_, i) => (
                      <Cell
                        key={i}
                        fill={PIE_COLORS[i % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-3 mt-3">
                {stats.modelStats.map((m, i) => (
                  <div key={m.model} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[i % PIE_COLORS.length],
                      }}
                    />
                    <code className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-muted/70 text-muted-foreground">
                      {m.model}
                    </code>
                    <span className="text-xs text-muted-foreground/50">
                      {formatNumber(m.inputTokens + m.outputTokens)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={Activity} message="暂无模型统计数据" />
          )}
        </div>
      </div>
    </div>
  )
}
