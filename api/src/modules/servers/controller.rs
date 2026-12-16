use axum::{
    Json,
    extract::{Path, Query, State},
    http::StatusCode,
};
use tower_sessions::Session;
use uuid::Uuid;

use crate::{
    AppState,
    modules::{
        auth::{models::AuthenticatedUser, service as auth_service},
        servers::{
            models::{Server, ServerFilters, ServerInput},
            service::{self, ServerError},
        },
    },
};

pub async fn list(
    State(state): State<AppState>,
    Query(filters): Query<ServerFilters>,
    session: Session,
) -> Result<Json<Vec<Server>>, StatusCode> {
    let user = optional_user(&state, &session).await?;
    let viewer = user.map(|user| (user.id, user.role == "admin"));
    service::list(&state.db, filters, viewer)
        .await
        .map(Json)
        .map_err(map_service_error)
}

pub async fn get_one(
    State(state): State<AppState>,
    Path(server_id): Path<Uuid>,
    session: Session,
) -> Result<Json<Server>, StatusCode> {
    let user = optional_user(&state, &session).await?;
    let viewer = user.map(|user| (user.id, user.role == "admin"));
    service::get_one(&state.db, server_id, viewer)
        .await
        .map(Json)
        .map_err(map_service_error)
}

pub async fn create(
    State(state): State<AppState>,
    session: Session,
    Json(payload): Json<ServerInput>,
) -> Result<(StatusCode, Json<Server>), StatusCode> {
    let user = authenticated_user(&state, &session).await?;
    service::create(&state.db, user.id, payload)
        .await
        .map(|server| (StatusCode::CREATED, Json(server)))
        .map_err(map_service_error)
}

pub async fn update(
    State(state): State<AppState>,
    session: Session,
    Path(server_id): Path<Uuid>,
    Json(payload): Json<ServerInput>,
) -> Result<Json<Server>, StatusCode> {
    let user = authenticated_user(&state, &session).await?;
    service::update(&state.db, server_id, user.id, payload)
        .await
        .map(Json)
        .map_err(map_service_error)
}

pub async fn remove(
    State(state): State<AppState>,
    session: Session,
    Path(server_id): Path<Uuid>,
) -> Result<StatusCode, StatusCode> {
    let user = authenticated_user(&state, &session).await?;
    service::remove(&state.db, server_id, user.id, user.role == "admin")
        .await
        .map(|()| StatusCode::NO_CONTENT)
        .map_err(map_service_error)
}

async fn authenticated_user(
    state: &AppState,
    session: &Session,
) -> Result<AuthenticatedUser, StatusCode> {
    optional_user(state, session)
        .await?
        .ok_or(StatusCode::UNAUTHORIZED)
}

async fn optional_user(
    state: &AppState,
    session: &Session,
) -> Result<Option<AuthenticatedUser>, StatusCode> {
    match auth_service::current_user(&state.db, session).await {
        Ok(user) => Ok(Some(user)),
        Err(auth_service::AuthError::Unauthorized) => Ok(None),
        Err(auth_service::AuthError::Internal(error)) => {
            tracing::error!(%error, "failed to authenticate server-list request");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
        Err(auth_service::AuthError::BadRequest | auth_service::AuthError::Conflict) => {
            tracing::error!("unexpected auth service error while checking server-list session");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

fn map_service_error(error: ServerError) -> StatusCode {
    match error {
        ServerError::BadRequest => StatusCode::BAD_REQUEST,
        ServerError::NotFound => StatusCode::NOT_FOUND,
        ServerError::Forbidden => StatusCode::FORBIDDEN,
        ServerError::Internal(error) => {
            tracing::error!(%error, "server service operation failed");
            StatusCode::INTERNAL_SERVER_ERROR
        }
    }
}
