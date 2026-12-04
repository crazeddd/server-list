use anyhow::{Context, Result};
use axum::{Json, Router, routing::get};
use serde::Serialize;
use std::{env, path::Path};
use tokio::net::TcpListener;

mod db;
mod modules {
    pub mod auth;
}
mod state;

use db::{connect, seed};
use modules::auth::{routes::routes as auth_routes, sessions::create_session_layer};
use state::AppState;

#[derive(Serialize)]
struct HealthResponse {
    status: String,
    service: String,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
        service: "kibi-backend".to_string(),
    })
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt::init();
    if Path::new("api/.env").exists() {
        dotenvy::from_filename("api/.env")?;
    } else if Path::new(".env").exists() {
        dotenvy::dotenv()?;
    }

    let database_url = env::var("POSTGRES_URL")?;
    let redis_url = env::var("REDIS_URL")?;
    let db = connect(&database_url).await?;
    seed(&db).await?;

    let production = env::var("APP_ENV").is_ok_and(|value| value == "production");
    let session_layer = create_session_layer(&redis_url, production)
        .await
        .context(
            "failed to initialize Redis sessions; when running outside Docker, use 127.0.0.1 instead of the Compose hostname `redis`",
        )?;
    let state = AppState { db };

    let app = Router::new()
        .route("/api/v1/health", get(health))
        .nest("/api/v1/auth", auth_routes())
        .layer(session_layer)
        .with_state(state);

    let listener = TcpListener::bind("0.0.0.0:8080")
        .await
        .expect("Failed to bind port");

    println!("Backend listening on http://127.0.0.1:8080");

    axum::serve(listener, app).await.expect("Server failed");
    Ok(())
}
