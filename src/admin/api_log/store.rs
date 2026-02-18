//! API 日志存储
//!
//! 使用 SQLite 持久化存储日志，并提供 broadcast channel 用于实时推送

use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::broadcast;

use super::db::Database;
use super::types::{ApiLogEntry, LogQueryParams, LogsResponse, TokenStats};

/// 默认数据库文件名
const DEFAULT_DB_FILENAME: &str = "kiro_data.db";

/// API 日志存储
#[derive(Clone)]
pub struct ApiLogStore {
    db: Arc<parking_lot::Mutex<Database>>,
    /// 广播通道发送端
    tx: broadcast::Sender<ApiLogEntry>,
}

impl ApiLogStore {
    /// 创建新的日志存储，指定数据库路径
    pub fn new(db_path: PathBuf) -> anyhow::Result<Self> {
        let db = Database::open(&db_path).map_err(|e| {
            anyhow::anyhow!("打开数据库 {} 失败: {}", db_path.display(), e)
        })?;
        let (tx, _rx) = broadcast::channel(256);
        Ok(Self {
            db: Arc::new(parking_lot::Mutex::new(db)),
            tx,
        })
    }

    /// 使用默认配置创建（数据库文件: kiro_data.db）
    pub fn with_defaults() -> anyhow::Result<Self> {
        Self::new(PathBuf::from(DEFAULT_DB_FILENAME))
    }

    /// 添加日志条目
    pub async fn add_entry(&self, entry: ApiLogEntry) {
        // 广播到订阅者
        let _ = self.tx.send(entry.clone());

        // 持久化到数据库
        let db = self.db.clone();
        let entry_clone = entry.clone();
        tokio::task::spawn_blocking(move || {
            let db = db.lock();
            if let Err(e) = db.insert_entry(&entry_clone) {
                tracing::error!("写入日志到数据库失败: {}", e);
            }
        })
        .await
        .ok();
    }

    /// 查询日志
    pub async fn query(&self, params: &LogQueryParams) -> LogsResponse {
        let db = self.db.clone();
        let params = params.clone();
        tokio::task::spawn_blocking(move || {
            let db = db.lock();
            db.query_entries(&params).unwrap_or_else(|e| {
                tracing::error!("查询日志失败: {}", e);
                LogsResponse {
                    entries: Vec::new(),
                    total: 0,
                    has_more: false,
                }
            })
        })
        .await
        .unwrap_or_else(|e| {
            tracing::error!("spawn_blocking 失败: {}", e);
            LogsResponse {
                entries: Vec::new(),
                total: 0,
                has_more: false,
            }
        })
    }

    /// 获取统计数据
    pub async fn get_stats(&self) -> TokenStats {
        let db = self.db.clone();
        tokio::task::spawn_blocking(move || {
            let db = db.lock();
            db.get_stats().unwrap_or_else(|e| {
                tracing::error!("获取统计数据失败: {}", e);
                TokenStats::default()
            })
        })
        .await
        .unwrap_or_else(|e| {
            tracing::error!("spawn_blocking 失败: {}", e);
            TokenStats::default()
        })
    }

    /// 订阅实时日志
    pub fn subscribe(&self) -> broadcast::Receiver<ApiLogEntry> {
        self.tx.subscribe()
    }

    /// 获取最近 N 条日志
    pub async fn get_recent(&self, count: usize) -> Vec<ApiLogEntry> {
        let db = self.db.clone();
        tokio::task::spawn_blocking(move || {
            let db = db.lock();
            db.get_recent(count).unwrap_or_else(|e| {
                tracing::error!("获取最近日志失败: {}", e);
                Vec::new()
            })
        })
        .await
        .unwrap_or_else(|e| {
            tracing::error!("spawn_blocking 失败: {}", e);
            Vec::new()
        })
    }
}
