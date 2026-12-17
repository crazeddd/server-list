use anyhow::{Context, Result};
use axum::{Json, Router, http::Request, routing::get};
use serde::Serialize;
use tokio::net::TcpListener;
use tower_http::trace::TraceLayer;

mod config;
mod db;
mod modules {
    pub mod auth;
    pub mod servers;
}
mod state;

use config::Config;
use db::{connect, seed};
use modules::auth::{routes::routes as auth_routes, service::create_session_layer};
use modules::servers::{monitor::start_monitor, routes::routes as server_routes};
use state::AppState;

#[derive(Serialize)]
struct HealthResponse {
    status: String,
    service: String,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
        service: "server-list".to_string(),
    })
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt::init();
    let config = Config::load()?;
    let db = connect(&config.database_url).await?;
    seed(&db).await?;
    start_monitor(db.clone());

    let session_layer = create_session_layer(&config.redis_url, config.production)
        .await
        .context("failed to initialize Redis sessions")?;
    let state = AppState { db };

    let app = Router::new()
        .route("/api/v1/health", get(health))
        .nest("/api/v1/auth", auth_routes())
        .nest("/api/v1/servers", server_routes())
        .layer(session_layer)
        .layer(
            TraceLayer::new_for_http().make_span_with(|request: &Request<_>| {
                tracing::info_span!(
                    "http_request",
                    method = %request.method(),
                    path = %request.uri().path(),
                )
            }),
        )
        .with_state(state);

    let listener = TcpListener::bind(format!("0.0.0.0:{}", config.port))
        .await
        .expect("Failed to bind port");

    println!("Listening on http://0.0.0.0:{}", config.port);

    axum::serve(listener, app).await.expect("Server failed");
    Ok(())
}
