use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::Json};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct ServerInput {
    pub name: String,
    pub network: String,
    pub port: u16,
    pub description: String,
    #[serde(default)]
    pub banner_url: String,
    #[serde(default)]
    pub links: Vec<ServerLink>,
    #[serde(default)]
    pub gallery_urls: Vec<String>,
    #[serde(default)]
    pub minecraft_version_min: String,
    #[serde(default)]
    pub minecraft_version_max: String,
    #[serde(default = "default_minecraft_category")]
    pub minecraft_server_category: String,
    #[serde(default = "default_minecraft_software")]
    pub minecraft_server_software: String,
    pub region: String,
    pub tags: Vec<String>,
}

#[derive(Clone, Deserialize, Serialize)]
pub struct ServerLink {
    pub label: String,
    pub url: String,
}

fn default_minecraft_category() -> String {
    "vanilla".to_string()
}

fn default_minecraft_software() -> String {
    "vanilla".to_string()
}

#[derive(Deserialize, Default)]
pub struct ServerFilters {
    pub q: Option<String>,
    pub tag: Option<String>,
    pub region: Option<String>,
    pub online: Option<bool>,
    pub version: Option<String>,
    pub category: Option<String>,
    pub software: Option<String>,
    pub game: Option<String>,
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
    pub links: Json<Vec<ServerLink>>,
    pub gallery_urls: Vec<String>,
    pub minecraft_version_min: String,
    pub minecraft_version_max: String,
    pub minecraft_server_category: String,
    pub minecraft_server_software: String,
    pub region: String,
    pub tags: Vec<String>,
    pub status: String,
    pub online: Option<bool>,
    pub players_online: Option<i32>,
    pub players_max: Option<i32>,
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
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn server_links_serialize_as_a_json_array() {
        let links = Json(vec![ServerLink {
            label: "Discord".to_string(),
            url: "https://discord.example.com".to_string(),
        }]);

        assert_eq!(
            serde_json::to_value(links).unwrap(),
            serde_json::json!([{
                "label": "Discord",
                "url": "https://discord.example.com"
            }])
        );
    }
}
