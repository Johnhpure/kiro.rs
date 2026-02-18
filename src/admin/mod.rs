//! Admin API 模块
//!
//! 提供凭据管理和监控功能的 HTTP API
//!
//! # 功能
//! - 查询所有凭据状态
//! - 启用/禁用凭据
//! - 修改凭据优先级
//! - 重置失败计数
//! - 查询凭据余额
//! - API 调用日志和统计
//!
//! # 使用
//! ```ignore
//! let admin_service = AdminService::new(token_manager.clone());
//! let log_store = ApiLogStore::with_defaults();
//! let admin_state = AdminState::new(admin_api_key, admin_service, log_store);
//! let admin_router = create_admin_router(admin_state);
//! ```

pub mod api_log;
mod error;
mod handlers;
mod log_handlers;
mod middleware;
mod router;
mod service;
pub mod types;

pub use api_log::ApiLogStore;
pub use middleware::AdminState;
pub use router::create_admin_router;
pub use service::AdminService;
