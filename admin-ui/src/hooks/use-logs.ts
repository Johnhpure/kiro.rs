import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useCallback, useRef } from 'react'
import { getLogs, getStats, subscribeLogsWithAuth } from '@/api/logs'
import type { LogQueryParams, ApiLogEntry } from '@/types/logs'

// 查询日志列表
export function useLogs(params?: LogQueryParams) {
  return useQuery({
    queryKey: ['logs', params],
    queryFn: () => getLogs(params),
    refetchInterval: 30000,
  })
}

// 查询 Token 统计
export function useTokenStats() {
  return useQuery({
    queryKey: ['token-stats'],
    queryFn: getStats,
    refetchInterval: 30000,
  })
}

// 实时日志订阅 Hook
export function useRealtimeLogs(enabled: boolean = true) {
  const [logs, setLogs] = useState<ApiLogEntry[]>([])
  const [connected, setConnected] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const clearLogs = useCallback(() => {
    setLogs([])
  }, [])

  useEffect(() => {
    if (!enabled) {
      setConnected(false)
      return
    }

    const abortController = new AbortController()
    abortControllerRef.current = abortController
    setConnected(true)

    subscribeLogsWithAuth(
      (log) => {
        setLogs((prev) => {
          const next = [log, ...prev]
          // 最多保留 200 条
          return next.length > 200 ? next.slice(0, 200) : next
        })
      },
      () => {
        setConnected(false)
      },
      abortController.signal
    )

    return () => {
      abortController.abort()
      abortControllerRef.current = null
      setConnected(false)
    }
  }, [enabled])

  return { logs, connected, clearLogs }
}
