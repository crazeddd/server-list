use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct ServerInput {
    pub name: String,
    pub network: String,
    pub port: u16,
    pub description: String,
    #[serde(default)]
    pub banner_url: String,
    pub region: String,
    pub tags: Vec<String>,
}

#[derive(Deserialize, Default)]
pub struct ServerFilters {
    pub q: Option<String>,
    pub tag: Option<String>,
    pub region: Option<String>,
    pub online: Option<bool>,
}

#[derive(FromRow, Serialize)]
pub struct Server {
    pub id: Uuid,
    pub owner_id: Option<Uuid>,
    pub name: String,
    pub network: String,
    pub game: String,
    pub port: i32,
    pub description: String,
    pub banner_url: String,
    pub region: String,
    pub tags: Vec<String>,
    pub status: String,
    pub online: Option<bool>,
    pub players_online: Option<i32>,
    pub players_max: Option<i32>,
    pub latency_ms: Option<i32>,
    pub last_checked_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Clone, FromRow)]
pub struct ServerTarget {
    pub id: Uuid,
    pub network: String,
    pub port: i32,
}

pub struct ProbeResult {
    pub players_online: Option<i32>,
    pub players_max: Option<i32>,
    pub latency_ms: Option<i32>,
}
