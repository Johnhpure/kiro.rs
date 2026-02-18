// API 日志条目
export interface ApiLogEntry {
  id: string
  credentialId: number
  clientIp?: string
  timestamp: string
  model: string
  inputTokens: number
  outputTokens: number
  stream: boolean
  status: ApiLogStatus
  durationMs: number
  error: string | null
}

// 日志状态枚举
export type ApiLogStatus = 'success' | 'error' | 'rate_limited' | 'quota_exceeded'

// 日志查询参数
export interface LogQueryParams {
  credentialId?: number
  status?: ApiLogStatus
  limit?: number
  offset?: number
}

// 日志列表响应
export interface LogsResponse {
  entries: ApiLogEntry[]
  total: number
  hasMore: boolean
}

// Token 统计数据
export interface TokenStats {
  totalInputTokens: number
  totalOutputTokens: number
  totalRequests: number
  successRequests: number
  successRate: number
  dailyStats: DailyStats[]
  credentialStats: CredentialStats[]
  modelStats: ModelStats[]
}

// 日统计
export interface DailyStats {
  date: string
  inputTokens: number
  outputTokens: number
  requests: number
}

// 凭据统计
export interface CredentialStats {
  credentialId: number
  inputTokens: number
  outputTokens: number
  requests: number
}

// 模型统计
export interface ModelStats {
  model: string
  inputTokens: number
  outputTokens: number
  requests: number
}
