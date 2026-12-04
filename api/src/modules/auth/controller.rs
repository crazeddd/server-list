use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash},
};
use axum::{Json, extract::State, http::StatusCode};
use tower_sessions::Session;
use uuid::Uuid;

use crate::{
    AppState,
    modules::auth::models::{AuthenticatedUser, LoginRequest, SignUpRequest, UserAuth},
};

pub async fn me(
    State(state): State<AppState>,
    session: Session,
) -> Result<Json<AuthenticatedUser>, StatusCode> {
    let user_id: Option<uuid::Uuid> = session.get("user_id").await.map_err(|error| {
        tracing::error!(%error, "failed to read session user");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    let Some(user_id) = user_id else {
        return Err(StatusCode::UNAUTHORIZED);
    };

    let user = sqlx::query_as::<_, AuthenticatedUser>("SELECT id, email FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_optional(&state.db)
        .await
        .map_err(|error| {
            tracing::error!(%error, "failed to load authenticated user");
            StatusCode::INTERNAL_SERVER_ERROR
        })?;

    let Some(user) = user else {
        return Err(StatusCode::UNAUTHORIZED);
    };

    Ok(Json(user))
}

pub async fn signup(
    State(state): State<AppState>,
    Json(payload): Json<SignUpRequest>,
) -> Result<StatusCode, StatusCode> {
    let email = payload.email.trim().to_lowercase();
    if !email.contains('@') || payload.password.len() < 8 {
        return Err(StatusCode::BAD_REQUEST);
    }

    let password_hash = Argon2::default()
        .hash_password(payload.password.as_bytes())
        .map_err(|error| {
            tracing::error!(%error, "failed to hash account password");
            StatusCode::INTERNAL_SERVER_ERROR
        })?
        .to_string();

    let result = sqlx::query("INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)")
        .bind(Uuid::new_v4())
        .bind(email)
        .bind(password_hash)
        .execute(&state.db)
        .await;

    match result {
        Ok(_) => Ok(StatusCode::CREATED),
        Err(error)
            if error
                .as_database_error()
                .is_some_and(|database_error| database_error.is_unique_violation()) =>
        {
            Err(StatusCode::CONFLICT)
        }
        Err(error) => {
            tracing::error!(%error, "failed to create account");
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

pub async fn login(
    State(state): State<AppState>,
    session: Session,
    Json(payload): Json<LoginRequest>,
) -> Result<StatusCode, StatusCode> {
    let email = payload.email.trim().to_lowercase();
    let user =
        sqlx::query_as::<_, UserAuth>("SELECT id, password_hash FROM users WHERE email = $1")
            .bind(email)
            .fetch_optional(&state.db)
            .await
            .map_err(|error| {
                tracing::error!(%error, "failed to look up account");
                StatusCode::INTERNAL_SERVER_ERROR
            })?;

    let Some(user) = user else {
        return Err(StatusCode::UNAUTHORIZED);
    };

    let parsed_hash = PasswordHash::new(&user.password_hash).map_err(|error| {
        tracing::error!(%error, "stored password hash is invalid");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    if Argon2::default()
        .verify_password(payload.password.as_bytes(), &parsed_hash)
        .is_err()
    {
        return Err(StatusCode::UNAUTHORIZED);
    }

    session.cycle_id().await.map_err(|error| {
        tracing::error!(%error, "failed to rotate login session");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    session.insert("user_id", user.id).await.map_err(|error| {
        tracing::error!(%error, "failed to store login session");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    Ok(StatusCode::OK)
}

pub async fn logout(session: Session) -> Result<StatusCode, StatusCode> {
    session.flush().await.map_err(|error| {
        tracing::error!(%error, "failed to clear login session");
        StatusCode::INTERNAL_SERVER_ERROR
    })?;

    Ok(StatusCode::NO_CONTENT)
}
