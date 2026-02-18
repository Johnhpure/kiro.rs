import axios from 'axios'
import { storage } from '@/lib/storage'
import type {
  LogsResponse,
  LogQueryParams,
  TokenStats,
  ApiLogEntry,
} from '@/types/logs'

// 创建 axios 实例
const api = axios.create({
  baseURL: '/api/admin',
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器添加 API Key
api.interceptors.request.use((config) => {
  const apiKey = storage.getApiKey()
  if (apiKey) {
    config.headers['x-api-key'] = apiKey
  }
  return config
})

// 获取日志列表
export async function getLogs(params?: LogQueryParams): Promise<LogsResponse> {
  const { data } = await api.get<LogsResponse>('/logs', { params })
  return data
}

// 获取 Token 统计数据
export async function getStats(): Promise<TokenStats> {
  const { data } = await api.get<TokenStats>('/stats')
  return data
}

// SSE 订阅实时日志
export function subscribeLogs(
  onMessage: (log: ApiLogEntry) => void,
  onError?: (error: Event) => void
): EventSource {
  const url = `/api/admin/logs/stream`

  // EventSource 不支持自定义 header，使用 fetch 实现的 subscribeLogsWithAuth 替代
  const eventSource = new EventSource(url)

  eventSource.onmessage = (event) => {
    try {
      const log = JSON.parse(event.data) as ApiLogEntry
      onMessage(log)
    } catch (e) {
      console.error('Failed to parse SSE message:', e)
    }
  }

  eventSource.onerror = (event) => {
    console.error('SSE connection error:', event)
    onError?.(event)
  }

  return eventSource
}

// 使用 fetch 实现 SSE（支持自定义 header）
export async function subscribeLogsWithAuth(
  onMessage: (log: ApiLogEntry) => void,
  onError?: (error: Error) => void,
  signal?: AbortSignal
): Promise<void> {
  const apiKey = storage.getApiKey()

  try {
    const response = await fetch('/api/admin/logs/stream', {
      headers: {
        'x-api-key': apiKey || '',
      },
      signal,
    })

    if (!response.ok) {
      throw new Error(`SSE connection failed: ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('No response body')
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      // 解析 SSE 数据
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const log = JSON.parse(line.slice(6)) as ApiLogEntry
            onMessage(log)
          } catch (e) {
            console.error('Failed to parse SSE data:', e)
          }
        }
      }
    }
  } catch (error) {
    if (error instanceof Error && error.name !== 'AbortError') {
      onError?.(error)
    }
  }
}
