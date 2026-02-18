import { useState, useMemo } from 'react'
import { RefreshCw, Radio, Trash2, Filter, ChevronDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useLogs, useRealtimeLogs } from '@/hooks/use-logs'
import type { ApiLogEntry, ApiLogStatus, LogQueryParams } from '@/types/logs'

// Status Badge Component
function StatusBadge({ status }: { status: ApiLogStatus }) {
  const variants: Record<ApiLogStatus, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' }> = {
    success: { label: '成功', variant: 'success' },
    error: { label: '错误', variant: 'destructive' },
    rate_limited: { label: '限流', variant: 'warning' },
    quota_exceeded: { label: '配额', variant: 'warning' },
  }

  const { label, variant } = variants[status]

  return <Badge variant={variant} className="text-[10px] px-1.5 py-0">{label}</Badge>
}

// Log Row Component
function LogRow({ log }: { log: ApiLogEntry }) {
  const timestamp = new Date(log.timestamp)
  const timeStr = timestamp.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <tr className="border-b border-border/50 transition-colors hover:bg-muted/30">
      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap font-mono">
        {timeStr}
      </td>
      <td className="px-4 py-2.5">
        <code className="text-xs bg-muted/70 px-2 py-0.5 rounded-md font-mono">
          {log.model}
        </code>
      </td>
      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap font-mono">
        {log.clientIp || '-'}
      </td>
      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-mono">
        {log.inputTokens.toLocaleString()}
      </td>
      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-mono">
        {log.outputTokens.toLocaleString()}
      </td>
      <td className="px-4 py-2.5 text-center">
        <StatusBadge status={log.status} />
      </td>
      <td className="px-4 py-2.5 text-sm text-right tabular-nums text-muted-foreground font-mono">
        {log.durationMs}ms
      </td>
      <td className="px-4 py-2.5 text-xs text-muted-foreground font-mono">
        #{log.credentialId}
      </td>
    </tr>
  )
}

export function LogsPage() {
  const [realtimeEnabled, setRealtimeEnabled] = useState(true)
  const [filter, setFilter] = useState<LogQueryParams>({ limit: 100 })
  const [showFilter, setShowFilter] = useState(false)

  // Historical logs
  const { data: historyData, refetch, isLoading } = useLogs(filter)

  // Realtime logs
  const { logs: realtimeLogs, connected, clearLogs } = useRealtimeLogs(realtimeEnabled)

  // Merge logs (realtime first)
  const displayLogs = useMemo(() => {
    if (realtimeEnabled && realtimeLogs.length > 0) {
      return realtimeLogs
    }
    return historyData?.entries || []
  }, [realtimeEnabled, realtimeLogs, historyData])

  const handleToggleRealtime = () => {
    if (realtimeEnabled) {
      clearLogs()
    }
    setRealtimeEnabled(!realtimeEnabled)
  }

  const handleFilterChange = (
    key: keyof LogQueryParams,
    value: string | number | undefined
  ) => {
    setFilter((prev) => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }))
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Left: Mode Toggle */}
        <div className="flex items-center gap-3">
          <Button
            variant={realtimeEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={handleToggleRealtime}
            className="gap-2"
          >
            <Radio
              className={`h-4 w-4 ${
                connected ? 'text-success animate-pulse' : ''
              }`}
            />
            {realtimeEnabled ? '实时' : '历史'}
          </Button>

          {realtimeEnabled && connected && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
              </span>
              已连接
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {realtimeEnabled && realtimeLogs.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearLogs} className="gap-2 text-xs">
              <Trash2 className="h-3.5 w-3.5" />
              清空
            </Button>
          )}

          {!realtimeEnabled && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFilter(!showFilter)}
                className="gap-2 text-xs"
              >
                <Filter className="h-3.5 w-3.5" />
                筛选
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${showFilter ? 'rotate-180' : ''}`}
                />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                className="gap-2 text-xs"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                刷新
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filter Panel */}
      {showFilter && !realtimeEnabled && (
        <Card className="animate-scale-in">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground">状态</label>
                <select
                  className="text-sm border rounded-lg px-3 py-1.5 bg-background transition-colors hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                  value={filter.status || ''}
                  onChange={(e) =>
                    handleFilterChange('status', e.target.value as ApiLogStatus)
                  }
                >
                  <option value="">全部</option>
                  <option value="success">成功</option>
                  <option value="error">错误</option>
                  <option value="rate_limited">限流</option>
                  <option value="quota_exceeded">配额超限</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground">凭据 ID</label>
                <input
                  type="number"
                  className="text-sm border rounded-lg px-3 py-1.5 w-20 bg-background transition-colors hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring"
                  value={filter.credentialId || ''}
                  onChange={(e) =>
                    handleFilterChange(
                      'credentialId',
                      e.target.value ? parseInt(e.target.value) : undefined
                    )
                  }
                  placeholder="全部"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground">数量</label>
                <select
                  className="text-sm border rounded-lg px-3 py-1.5 bg-background transition-colors hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                  value={filter.limit || 100}
                  onChange={(e) =>
                    handleFilterChange('limit', parseInt(e.target.value))
                  }
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
                  <option value={500}>500</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Log Table */}
      <div className="oneui-card !p-0 overflow-hidden" style={{ animation: 'oneui-enter 0.5s ease-out both', animationDelay: '100ms' }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50 bg-muted/20">
                <th className="px-4 py-3.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Time
                </th>
                <th className="px-4 py-3.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  模型
                </th>
                <th className="px-4 py-3.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  IP
                </th>
                <th className="px-4 py-3.5 text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  输入
                </th>
                <th className="px-4 py-3.5 text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  输出
                </th>
                <th className="px-4 py-3.5 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  状态
                </th>
                <th className="px-4 py-3.5 text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  耗时
                </th>
                <th className="px-4 py-3.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  凭据
                </th>
              </tr>
            </thead>
            <tbody>
              {displayLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    <div className="space-y-2">
                      <p className="text-sm">
                        {realtimeEnabled
                          ? '等待新日志...'
                          : '暂无日志记录'}
                      </p>
                      {realtimeEnabled && (
                        <div className="flex justify-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" />
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                displayLogs.map((log) => <LogRow key={log.id} log={log} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {!realtimeEnabled && historyData && (
          <div className="px-5 py-3 text-xs text-muted-foreground border-t border-border/50 bg-muted/10 flex items-center justify-between rounded-b-2xl">
            <span>
              共 {historyData.total} 条记录
            </span>
            {historyData.hasMore && (
              <span>显示最近 {filter.limit} 条</span>
            )}
          </div>
        )}
        {realtimeEnabled && realtimeLogs.length > 0 && (
          <div className="px-5 py-3 text-xs text-muted-foreground border-t border-border/50 bg-muted/10 flex items-center gap-2 rounded-b-2xl">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-success" />
            </span>
            实时接收 {realtimeLogs.length} 条记录
          </div>
        )}
      </div>
    </div>
  )
}
