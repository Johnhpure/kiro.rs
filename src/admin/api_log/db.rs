//! SQLite 数据库操作层
//!
//! 提供 API 日志的持久化存储，支持插入、查询和统计聚合

use std::path::Path;

use rusqlite::{Connection, params};

use super::types::{
    ApiLogEntry, ApiLogStatus, CredentialStats, DailyStats, LogQueryParams, LogsResponse,
    ModelStats, TokenStats,
};

/// SQLite 数据库包装
pub struct Database {
    conn: Connection,
}

impl Database {
    /// 打开或创建数据库，并初始化 schema
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        let conn = Connection::open(path)?;

        // 性能优化
        conn.execute_batch(
            "PRAGMA journal_mode = WAL;
             PRAGMA synchronous = NORMAL;
             PRAGMA busy_timeout = 5000;",
        )?;

        // 创建表和索引
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS api_logs (
                id            TEXT PRIMARY KEY,
                credential_id INTEGER NOT NULL,
                client_ip     TEXT,
                timestamp     TEXT NOT NULL,
                model         TEXT NOT NULL,
                input_tokens  INTEGER NOT NULL,
                output_tokens INTEGER NOT NULL,
                stream        INTEGER NOT NULL,
                status        TEXT NOT NULL,
                duration_ms   INTEGER NOT NULL,
                error         TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON api_logs(timestamp DESC);
            CREATE INDEX IF NOT EXISTS idx_logs_cred_id ON api_logs(credential_id, timestamp DESC);
            CREATE INDEX IF NOT EXISTS idx_logs_status ON api_logs(status, timestamp DESC);",
        )?;

        Self::ensure_client_ip_column(&conn)?;

        Ok(Self { conn })
    }

    fn ensure_client_ip_column(conn: &Connection) -> rusqlite::Result<()> {
        let mut stmt = conn.prepare("PRAGMA table_info(api_logs)")?;
        let mut rows = stmt.query([])?;
        let mut has_client_ip = false;

        while let Some(row) = rows.next()? {
            let column_name: String = row.get(1)?;
            if column_name == "client_ip" {
                has_client_ip = true;
                break;
            }
        }

        if !has_client_ip {
            conn.execute("ALTER TABLE api_logs ADD COLUMN client_ip TEXT", [])?;
        }

        Ok(())
    }

    /// 插入一条日志
    pub fn insert_entry(&self, entry: &ApiLogEntry) -> rusqlite::Result<()> {
        self.conn.execute(
            "INSERT INTO api_logs (id, credential_id, client_ip, timestamp, model, input_tokens, output_tokens, stream, status, duration_ms, error)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                entry.id,
                entry.credential_id,
                entry.client_ip,
                entry.timestamp,
                entry.model,
                entry.input_tokens,
                entry.output_tokens,
                entry.stream as i32,
                entry.status.to_string(),
                entry.duration_ms,
                entry.error,
            ],
        )?;
        Ok(())
    }

    /// 查询日志（支持过滤 + 分页）
    pub fn query_entries(&self, params: &LogQueryParams) -> rusqlite::Result<LogsResponse> {
        // 根据过滤条件构建不同的 SQL
        // 这里使用静态查询分支来避免动态绑定的复杂性
        let cred_id = params.credential_id;
        let status_str = params.status.map(|s| s.to_string());
        let limit = params.limit as i64;
        let offset = params.offset as i64;

        // 查询总数
        let total: usize = match (cred_id, &status_str) {
            (Some(c), Some(s)) => {
                self.conn.query_row(
                    "SELECT COUNT(*) FROM api_logs WHERE credential_id = ?1 AND status = ?2",
                    params![c, s],
                    |row| row.get(0),
                )?
            }
            (Some(c), None) => {
                self.conn.query_row(
                    "SELECT COUNT(*) FROM api_logs WHERE credential_id = ?1",
                    params![c],
                    |row| row.get(0),
                )?
            }
            (None, Some(s)) => {
                self.conn.query_row(
                    "SELECT COUNT(*) FROM api_logs WHERE status = ?1",
                    params![s],
                    |row| row.get(0),
                )?
            }
            (None, None) => {
                self.conn.query_row("SELECT COUNT(*) FROM api_logs", [], |row| row.get(0))?
            }
        };

        // 查询数据
        let base_select = "SELECT id, credential_id, client_ip, timestamp, model, input_tokens, output_tokens, stream, status, duration_ms, error FROM api_logs";
        let order_limit = "ORDER BY timestamp DESC LIMIT ?1 OFFSET ?2";

        let entries: Vec<ApiLogEntry> = match (cred_id, &status_str) {
            (Some(c), Some(s)) => {
                let sql = format!("{} WHERE credential_id = ?1 AND status = ?2 {}", base_select, order_limit.replace("?1", "?3").replace("?2", "?4"));
                let mut stmt = self.conn.prepare(&sql)?;
                stmt.query_map(params![c, s, limit, offset], |row| Self::row_to_entry(row))?
                    .collect::<rusqlite::Result<Vec<_>>>()?
            }
            (Some(c), None) => {
                let sql = format!("{} WHERE credential_id = ?1 {}", base_select, order_limit.replace("?1", "?2").replace("?2", "?3"));
                let mut stmt = self.conn.prepare(&sql)?;
                stmt.query_map(params![c, limit, offset], |row| Self::row_to_entry(row))?
                    .collect::<rusqlite::Result<Vec<_>>>()?
            }
            (None, Some(s)) => {
                let sql = format!("{} WHERE status = ?1 {}", base_select, order_limit.replace("?1", "?2").replace("?2", "?3"));
                let mut stmt = self.conn.prepare(&sql)?;
                stmt.query_map(params![s, limit, offset], |row| Self::row_to_entry(row))?
                    .collect::<rusqlite::Result<Vec<_>>>()?
            }
            (None, None) => {
                let sql = format!("{} {}", base_select, order_limit);
                let mut stmt = self.conn.prepare(&sql)?;
                stmt.query_map(params![limit, offset], |row| Self::row_to_entry(row))?
                    .collect::<rusqlite::Result<Vec<_>>>()?
            }
        };

        let has_more = params.offset + entries.len() < total;

        Ok(LogsResponse {
            entries,
            total,
            has_more,
        })
    }

    /// 获取统计数据
    pub fn get_stats(&self) -> rusqlite::Result<TokenStats> {
        // 总量统计
        let (total_input, total_output, total_requests, success_requests): (i64, i64, u64, u64) =
            self.conn.query_row(
                "SELECT
                    COALESCE(SUM(input_tokens), 0),
                    COALESCE(SUM(output_tokens), 0),
                    COUNT(*),
                    SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)
                 FROM api_logs",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
            )?;

        let success_rate = if total_requests > 0 {
            (success_requests as f64 / total_requests as f64) * 100.0
        } else {
            0.0
        };

        // 每日统计
        let mut stmt = self.conn.prepare(
            "SELECT substr(timestamp, 1, 10) as date,
                    SUM(input_tokens), SUM(output_tokens), COUNT(*)
             FROM api_logs
             GROUP BY date
             ORDER BY date",
        )?;
        let daily_stats = stmt
            .query_map([], |row| {
                Ok(DailyStats {
                    date: row.get(0)?,
                    input_tokens: row.get(1)?,
                    output_tokens: row.get(2)?,
                    requests: row.get(3)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<DailyStats>>>()?;

        // 按凭据统计
        let mut stmt = self.conn.prepare(
            "SELECT credential_id, SUM(input_tokens), SUM(output_tokens), COUNT(*)
             FROM api_logs
             GROUP BY credential_id
             ORDER BY credential_id",
        )?;
        let credential_stats = stmt
            .query_map([], |row| {
                Ok(CredentialStats {
                    credential_id: row.get(0)?,
                    input_tokens: row.get(1)?,
                    output_tokens: row.get(2)?,
                    requests: row.get(3)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<CredentialStats>>>()?;

        // 按模型统计
        let mut stmt = self.conn.prepare(
            "SELECT model, SUM(input_tokens), SUM(output_tokens), COUNT(*)
             FROM api_logs
             GROUP BY model
             ORDER BY model",
        )?;
        let model_stats = stmt
            .query_map([], |row| {
                Ok(ModelStats {
                    model: row.get(0)?,
                    input_tokens: row.get(1)?,
                    output_tokens: row.get(2)?,
                    requests: row.get(3)?,
                })
            })?
            .collect::<rusqlite::Result<Vec<ModelStats>>>()?;

        Ok(TokenStats {
            total_input_tokens: total_input,
            total_output_tokens: total_output,
            total_requests,
            success_requests,
            success_rate,
            daily_stats,
            credential_stats,
            model_stats,
        })
    }

    /// 获取最近 N 条日志
    pub fn get_recent(&self, count: usize) -> rusqlite::Result<Vec<ApiLogEntry>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, credential_id, client_ip, timestamp, model, input_tokens, output_tokens, stream, status, duration_ms, error
             FROM api_logs
             ORDER BY timestamp DESC
             LIMIT ?",
        )?;
        let entries = stmt
            .query_map(params![count as i64], |row| {
                Ok(Self::row_to_entry(row)?)
            })?
            .collect::<rusqlite::Result<Vec<ApiLogEntry>>>()?;
        Ok(entries)
    }

    /// 从数据库行转换为 ApiLogEntry
    fn row_to_entry(row: &rusqlite::Row) -> rusqlite::Result<ApiLogEntry> {
        let stream_int: i32 = row.get(7)?;
        let status_str: String = row.get(8)?;
        let status = match status_str.as_str() {
            "success" => ApiLogStatus::Success,
            "error" => ApiLogStatus::Error,
            "rate_limited" => ApiLogStatus::RateLimited,
            "quota_exceeded" => ApiLogStatus::QuotaExceeded,
            _ => ApiLogStatus::Error,
        };

        Ok(ApiLogEntry {
            id: row.get(0)?,
            credential_id: row.get(1)?,
            client_ip: row.get(2)?,
            timestamp: row.get(3)?,
            model: row.get(4)?,
            input_tokens: row.get(5)?,
            output_tokens: row.get(6)?,
            stream: stream_int != 0,
            status,
            duration_ms: row.get(9)?,
            error: row.get(10)?,
        })
    }
}
