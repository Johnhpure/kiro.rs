//! API 日志处理器
//!
//! 提供 Admin API 的日志查询、SSE 实时推送和统计查询端点

use std::convert::Infallible;

use axum::{
    Json,
    body::Body,
    extract::{Query, State},
    http::{StatusCode, header},
    response::Response,
};
use futures::StreamExt;
use tokio_stream::wrappers::BroadcastStream;

use super::api_log::{LogQueryParams, LogsResponse, TokenStats};
use super::middleware::AdminState;

/// GET /logs - 获取 API 日志列表
pub async fn get_api_logs(
    State(state): State<AdminState>,
    Query(params): Query<LogQueryParams>,
) -> Json<LogsResponse> {
    let response = state.log_store.query(&params).await;
    Json(response)
}

/// GET /logs/stream - SSE 实时日志流
pub async fn stream_logs_sse(State(state): State<AdminState>) -> Response {
    let rx = state.log_store.subscribe();

    // 将 broadcast receiver 转换为 SSE 流
    let stream = BroadcastStream::new(rx)
        .filter_map(|result| async move {
            match result {
                Ok(entry) => {
                    let data = serde_json::to_string(&entry).ok()?;
                    Some(Ok::<_, Infallible>(format!("data: {}\n\n", data)))
                }
                Err(_) => None,
            }
        })
        .map(|result: Result<String, Infallible>| result.map(bytes::Bytes::from));

    // 返回 SSE 响应
    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, "text/event-stream")
        .header(header::CACHE_CONTROL, "no-cache")
        .header(header::CONNECTION, "keep-alive")
        .header("X-Accel-Buffering", "no") // 禁用 nginx 缓冲
        .body(Body::from_stream(stream))
        .unwrap()
}

/// GET /stats - 获取 Token 统计数据
pub async fn get_token_stats(State(state): State<AdminState>) -> Json<TokenStats> {
    let stats = state.log_store.get_stats().await;
    Json(stats)
}
