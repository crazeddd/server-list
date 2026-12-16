use anyhow::Result;
use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash},
};
use sqlx::PgPool;
use time::Duration;
use tower_sessions::{Expiry, Session, SessionManagerLayer, cookie::SameSite};
use tower_sessions_redis_store::{RedisStore, fred::prelude::*};
use uuid::Uuid;

use super::models::{AuthenticatedUser, UserAuth};

#[derive(Debug, thiserror::Error)]
pub enum AuthError {
    #[error("invalid signup request")]
    BadRequest,
    #[error("email already registered")]
    Conflict,
    #[error("unauthorized")]
    Unauthorized,
    #[error(transparent)]
    Internal(anyhow::Error),
}

pub async fn create_session_layer(
    redis_url: &str,
    production: bool,
) -> Result<SessionManagerLayer<RedisStore<Pool>>> {
    let config = Config::from_url(redis_url)?;
    let pool = Pool::new(config, None, None, None, 6)?;
    pool.init().await?;

    let store = RedisStore::with_prefix(pool, "sessions:".to_string());
    Ok(SessionManagerLayer::new(store)
        .with_name("session")
        .with_http_only(true)
        .with_secure(production)
        .with_same_site(SameSite::Lax)
        .with_expiry(Expiry::OnInactivity(Duration::days(7))))
}

pub async fn current_user(db: &PgPool, session: &Session) -> Result<AuthenticatedUser, AuthError> {
    let user_id = session
        .get::<Uuid>("user_id")
        .await
        .map_err(|error| internal("failed to read session user", error))?
        .ok_or(AuthError::Unauthorized)?;

    sqlx::query_as::<_, AuthenticatedUser>("SELECT id, email, role FROM users WHERE id = $1")
        .bind(user_id)
        .fetch_optional(db)
        .await
        .map_err(|error| internal("failed to load authenticated user", error))?
        .ok_or(AuthError::Unauthorized)
}

pub async fn signup(db: &PgPool, email: &str, password: &str) -> Result<(), AuthError> {
    let email = email.trim().to_lowercase();
    if !email.contains('@') || password.len() < 8 {
        return Err(AuthError::BadRequest);
    }

    let password_hash = Argon2::default()
        .hash_password(password.as_bytes())
        .map_err(|error| internal("failed to hash account password", error))?
        .to_string();

    let result = sqlx::query("INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)")
        .bind(Uuid::new_v4())
        .bind(email)
        .bind(password_hash)
        .execute(db)
        .await;

    match result {
        Ok(_) => Ok(()),
        Err(error)
            if error
                .as_database_error()
                .is_some_and(|database_error| database_error.is_unique_violation()) =>
        {
            Err(AuthError::Conflict)
        }
        Err(error) => Err(internal("failed to create account", error)),
    }
}

pub async fn login(
    db: &PgPool,
    session: &Session,
    email: &str,
    password: &str,
) -> Result<(), AuthError> {
    let email = email.trim().to_lowercase();
    let user =
        sqlx::query_as::<_, UserAuth>("SELECT id, password_hash FROM users WHERE email = $1")
            .bind(email)
            .fetch_optional(db)
            .await
            .map_err(|error| internal("failed to look up account", error))?
            .ok_or(AuthError::Unauthorized)?;

    let parsed_hash = PasswordHash::new(&user.password_hash)
        .map_err(|error| internal("stored password hash is invalid", error))?;

    if Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_err()
    {
        return Err(AuthError::Unauthorized);
    }

    session
        .cycle_id()
        .await
        .map_err(|error| internal("failed to rotate login session", error))?;

    session
        .insert("user_id", user.id)
        .await
        .map_err(|error| internal("failed to store login session", error))?;

    Ok(())
}

pub async fn logout(session: &Session) -> Result<(), AuthError> {
    session
        .flush()
        .await
        .map_err(|error| internal("failed to clear login session", error))
}

fn internal(context: &'static str, error: impl Into<anyhow::Error>) -> AuthError {
    AuthError::Internal(error.into().context(context))
}
