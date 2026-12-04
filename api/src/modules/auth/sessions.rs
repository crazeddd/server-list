use anyhow::Result;
use time::Duration;
use tower_sessions::{Expiry, SessionManagerLayer, cookie::SameSite};
use tower_sessions_redis_store::{RedisStore, fred::prelude::*};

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
