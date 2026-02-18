//! API 日志数据类型定义

use serde::{Deserialize, Serialize};

/// API 调用状态
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ApiLogStatus {
    /// 成功
    Success,
    /// 错误
    Error,
    /// 速率限制
    RateLimited,
    /// 配额超限
    QuotaExceeded,
}

impl std::fmt::Display for ApiLogStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ApiLogStatus::Success => write!(f, "success"),
            ApiLogStatus::Error => write!(f, "error"),
            ApiLogStatus::RateLimited => write!(f, "rate_limited"),
            ApiLogStatus::QuotaExceeded => write!(f, "quota_exceeded"),
        }
    }
}

/// API 调用日志条目
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiLogEntry {
    /// 唯一标识
    pub id: String,
    /// 凭据 ID
    pub credential_id: u64,
    /// 客户端 IP
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_ip: Option<String>,
    /// 时间戳（RFC3339）
    pub timestamp: String,
    /// 模型名称
    pub model: String,
    /// 输入 tokens（来自 ContextUsageEvent 或估算）
    pub input_tokens: i32,
    /// 输出 tokens
    pub output_tokens: i32,
    /// 是否为流式请求
    pub stream: bool,
    /// 调用状态
    pub status: ApiLogStatus,
    /// 耗时（毫秒）
    pub duration_ms: u64,
    /// 错误信息（如果有）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl ApiLogEntry {
    /// 创建新的日志条目
    pub fn new(
        credential_id: u64,
        client_ip: Option<String>,
        model: String,
        input_tokens: i32,
        output_tokens: i32,
        stream: bool,
        status: ApiLogStatus,
        duration_ms: u64,
        error: Option<String>,
    ) -> Self {
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            credential_id,
            client_ip,
            timestamp: chrono::Utc::now().to_rfc3339(),
            model,
            input_tokens,
            output_tokens,
            stream,
            status,
            duration_ms,
            error,
        }
    }

    /// 获取总 tokens
    pub fn total_tokens(&self) -> i32 {
        self.input_tokens + self.output_tokens
    }
}

/// 日志查询参数
#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LogQueryParams {
    /// 凭据 ID 过滤
    pub credential_id: Option<u64>,
    /// 状态过滤
    pub status: Option<ApiLogStatus>,
    /// 分页：偏移量
    #[serde(default)]
    pub offset: usize,
    /// 分页：限制数量（默认 50）
    #[serde(default = "default_limit")]
    pub limit: usize,
}

fn default_limit() -> usize {
    50
}

/// 日志查询响应
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogsResponse {
    /// 日志条目列表
    pub entries: Vec<ApiLogEntry>,
    /// 总数量
    pub total: usize,
    /// 是否有更多
    pub has_more: bool,
}

/// Token 统计数据
#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TokenStats {
    /// 总输入 tokens
    pub total_input_tokens: i64,
    /// 总输出 tokens
    pub total_output_tokens: i64,
    /// 总请求数
    pub total_requests: u64,
    /// 成功请求数
    pub success_requests: u64,
    /// 成功率（百分比，0-100）
    pub success_rate: f64,
    /// 每日统计
    pub daily_stats: Vec<DailyStats>,
    /// 按凭据统计
    pub credential_stats: Vec<CredentialStats>,
    /// 按模型统计
    pub model_stats: Vec<ModelStats>,
}

/// 每日统计
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyStats {
    /// 日期（YYYY-MM-DD）
    pub date: String,
    /// 输入 tokens
    pub input_tokens: i64,
    /// 输出 tokens
    pub output_tokens: i64,
    /// 请求数
    pub requests: u64,
}

/// 按凭据统计
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CredentialStats {
    /// 凭据 ID
    pub credential_id: u64,
    /// 输入 tokens
    pub input_tokens: i64,
    /// 输出 tokens
    pub output_tokens: i64,
    /// 请求数
    pub requests: u64,
}

/// 按模型统计
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelStats {
    /// 模型名称
    pub model: String,
    /// 输入 tokens
    pub input_tokens: i64,
    /// 输出 tokens
    pub output_tokens: i64,
    /// 请求数
    pub requests: u64,
}
