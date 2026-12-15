use axum::{Json, extract::State, http::StatusCode};
use tower_sessions::Session;

use crate::{
    AppState,
    modules::auth::{
        models::{AuthenticatedUser, LoginRequest, SignUpRequest},
        service,
    },
};

pub async fn me(
    State(state): State<AppState>,
    session: Session,
) -> Result<Json<AuthenticatedUser>, StatusCode> {
    service::current_user(&state.db, &session)
        .await
        .map(Json)
        .map_err(map_service_error)
}

pub async fn signup(
    State(state): State<AppState>,
    Json(payload): Json<SignUpRequest>,
) -> Result<StatusCode, StatusCode> {
    service::signup(&state.db, &payload.email, &payload.password)
        .await
        .map(|()| StatusCode::CREATED)
        .map_err(map_service_error)
}

pub async fn login(
    State(state): State<AppState>,
    session: Session,
    Json(payload): Json<LoginRequest>,
) -> Result<StatusCode, StatusCode> {
    service::login(&state.db, &session, &payload.email, &payload.password)
        .await
        .map(|()| StatusCode::OK)
        .map_err(map_service_error)
}

pub async fn logout(session: Session) -> Result<StatusCode, StatusCode> {
    service::logout(&session)
        .await
        .map(|()| StatusCode::NO_CONTENT)
        .map_err(map_service_error)
}

fn map_service_error(error: service::AuthError) -> StatusCode {
    match error {
        service::AuthError::BadRequest => StatusCode::BAD_REQUEST,
        service::AuthError::Conflict => StatusCode::CONFLICT,
        service::AuthError::Unauthorized => StatusCode::UNAUTHORIZED,
        service::AuthError::Internal(error) => {
            tracing::error!(%error, "auth service operation failed");
            StatusCode::INTERNAL_SERVER_ERROR
        }
    }
}
