use sqlx::{PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use super::models::{Server, ServerFilters, ServerInput};

#[derive(Debug, thiserror::Error)]
pub enum ServerError {
    #[error("invalid server listing")]
    BadRequest,
    #[error("server listing not found")]
    NotFound,
    #[error("user does not own this listing")]
    Forbidden,
    #[error(transparent)]
    Internal(anyhow::Error),
}

pub async fn list(
    db: &PgPool,
    filters: ServerFilters,
    viewer: Option<(Uuid, bool)>,
) -> Result<Vec<Server>, ServerError> {
    let mut query = QueryBuilder::<Postgres>::new(
        "SELECT id, owner_id, name, network, game, port, description, banner_url, region, tags, status, online, players_online, players_max, latency_ms, last_checked_at, created_at
         FROM servers WHERE deleted_at IS NULL AND owner_id IS NOT NULL",
    );
    if let Some((user_id, is_admin)) = viewer {
        query
            .push(" AND (status <> 'pending' OR owner_id = ")
            .push_bind(user_id)
            .push(" OR ")
            .push_bind(is_admin)
            .push(")");
    } else {
        query.push(" AND status <> 'pending'");
    }

    if let Some(search) = filters
        .q
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let pattern = format!("%{}%", search);
        query
            .push(" AND (name ILIKE ")
            .push_bind(pattern.clone())
            .push(" OR description ILIKE ")
            .push_bind(pattern.clone())
            .push(" OR network ILIKE ")
            .push_bind(pattern)
            .push(")");
    }

    if let Some(tag) = filters
        .tag
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        query
            .push(" AND ")
            .push_bind(tag.to_lowercase())
            .push(" = ANY(tags)");
    }

    if let Some(region) = filters
        .region
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        query
            .push(" AND region ILIKE ")
            .push_bind(region.to_string());
    }

    if let Some(online) = filters.online {
        query.push(" AND online = ").push_bind(online);
    }

    query.push(" ORDER BY online DESC NULLS LAST, players_online DESC NULLS LAST, created_at DESC LIMIT 100");
    query
        .build_query_as::<Server>()
        .fetch_all(db)
        .await
        .map_err(|error| internal("failed to list servers", error))
}

pub async fn get_one(
    db: &PgPool,
    id: Uuid,
    viewer: Option<(Uuid, bool)>,
) -> Result<Server, ServerError> {
    let mut query = QueryBuilder::<Postgres>::new(
        "SELECT id, owner_id, name, network, game, port, description, banner_url, region, tags, status, online, players_online, players_max, latency_ms, last_checked_at, created_at
         FROM servers WHERE id = ",
    );
    query
        .push_bind(id)
        .push(" AND deleted_at IS NULL AND owner_id IS NOT NULL");
    if let Some((user_id, is_admin)) = viewer {
        query
            .push(" AND (status <> 'pending' OR owner_id = ")
            .push_bind(user_id)
            .push(" OR ")
            .push_bind(is_admin)
            .push(")");
    } else {
        query.push(" AND status <> 'pending'");
    }
    query
        .build_query_as::<Server>()
        .fetch_optional(db)
        .await
        .map_err(|error| internal("failed to retrieve server", error))?
        .ok_or(ServerError::NotFound)
}

pub async fn create(
    db: &PgPool,
    owner_id: Uuid,
    input: ServerInput,
) -> Result<Server, ServerError> {
    let input = validate(input)?;
    let server = sqlx::query_as::<_, Server>(
        "INSERT INTO servers (id, owner_id, name, network, game, port, description, banner_url, region, tags)
         VALUES ($1, $2, $3, $4, 'minecraft_java', $5, $6, $7, $8, $9)
         RETURNING id, owner_id, name, network, game, port, description, banner_url, region, tags, status, online, players_online, players_max, latency_ms, last_checked_at, created_at",
    )
    .bind(Uuid::new_v4())
    .bind(owner_id)
    .bind(input.name)
    .bind(input.network)
    .bind(i32::from(input.port))
    .bind(input.description)
    .bind(input.banner_url)
    .bind(input.region)
    .bind(input.tags)
    .fetch_one(db)
    .await
    .map_err(|error| internal("failed to create server listing", error))?;
    Ok(server)
}

pub async fn update(
    db: &PgPool,
    id: Uuid,
    owner_id: Uuid,
    input: ServerInput,
) -> Result<Server, ServerError> {
    let input = validate(input)?;
    let current_owner = sqlx::query_scalar::<_, Option<Uuid>>(
        "SELECT owner_id FROM servers WHERE id = $1 AND deleted_at IS NULL",
    )
    .bind(id)
    .fetch_optional(db)
    .await
    .map_err(|error| internal("failed to check server ownership", error))?
    .ok_or(ServerError::NotFound)?;

    if current_owner != Some(owner_id) {
        return Err(ServerError::Forbidden);
    }

    sqlx::query_as::<_, Server>(
        "UPDATE servers
         SET name = $3, network = $4, game = 'minecraft_java', port = $5, description = $6, banner_url = $7, region = $8, tags = $9, updated_at = NOW()
         WHERE id = $1 AND owner_id = $2 AND deleted_at IS NULL
         RETURNING id, owner_id, name, network, game, port, description, banner_url, region, tags, status, online, players_online, players_max, latency_ms, last_checked_at, created_at",
    )
    .bind(id)
    .bind(owner_id)
    .bind(input.name)
    .bind(input.network)
    .bind(i32::from(input.port))
    .bind(input.description)
    .bind(input.banner_url)
    .bind(input.region)
    .bind(input.tags)
    .fetch_one(db)
    .await
    .map_err(|error| internal("failed to update server listing", error))
}

pub async fn remove(
    db: &PgPool,
    id: Uuid,
    owner_id: Uuid,
    is_admin: bool,
) -> Result<(), ServerError> {
    let result = sqlx::query(
        "UPDATE servers SET deleted_at = NOW(), updated_at = NOW()
         WHERE id = $1 AND (owner_id = $2 OR $3) AND deleted_at IS NULL",
    )
    .bind(id)
    .bind(owner_id)
    .bind(is_admin)
    .execute(db)
    .await
    .map_err(|error| internal("failed to remove server listing", error))?;

    if result.rows_affected() == 1 {
        Ok(())
    } else {
        let exists = sqlx::query_scalar::<_, bool>(
            "SELECT EXISTS(SELECT 1 FROM servers WHERE id = $1 AND deleted_at IS NULL)",
        )
        .bind(id)
        .fetch_one(db)
        .await
        .map_err(|error| internal("failed to check server listing", error))?;
        if exists {
            Err(ServerError::Forbidden)
        } else {
            Err(ServerError::NotFound)
        }
    }
}

fn validate(input: ServerInput) -> Result<ServerInput, ServerError> {
    let name = input.name.trim();
    let network = input
        .network
        .trim()
        .trim_end_matches('.')
        .to_ascii_lowercase();
    let description = input.description.trim();
    let banner_url = input.banner_url.trim();
    let region = input.region.trim();

    if !(2..=80).contains(&name.len())
        || !(1..=253).contains(&network.len())
        || !valid_host(&network)
        || input.port == 0
        || description.len() > 1000
        || banner_url.len() > 2048
        || !valid_banner_url(banner_url)
        || region.len() > 80
        || input.tags.len() > 10
    {
        return Err(ServerError::BadRequest);
    }

    let mut tags = Vec::new();
    for tag in input.tags {
        let tag = tag.trim().to_ascii_lowercase();
        if !(2..=24).contains(&tag.len())
            || !tag
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
        {
            return Err(ServerError::BadRequest);
        }
        if !tags.contains(&tag) {
            tags.push(tag);
        }
    }

    Ok(ServerInput {
        name: name.to_string(),
        network,
        port: input.port,
        description: description.to_string(),
        banner_url: banner_url.to_string(),
        region: region.to_string(),
        tags,
    })
}

fn valid_banner_url(value: &str) -> bool {
    if value.is_empty() {
        return true;
    }

    let Ok(uri) = value.parse::<axum::http::Uri>() else {
        return false;
    };
    uri.host().is_some()
        && uri.scheme_str().is_some_and(|scheme| {
            scheme.eq_ignore_ascii_case("http") || scheme.eq_ignore_ascii_case("https")
        })
}

fn valid_host(host: &str) -> bool {
    if host.parse::<std::net::IpAddr>().is_ok() {
        return true;
    }
    host.split('.').all(|label| {
        !label.is_empty()
            && label.len() <= 63
            && label.as_bytes()[0].is_ascii_alphanumeric()
            && label
                .as_bytes()
                .last()
                .is_some_and(u8::is_ascii_alphanumeric)
            && label
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
    })
}

fn internal(context: &'static str, error: impl Into<anyhow::Error>) -> ServerError {
    ServerError::Internal(error.into().context(context))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn input(network: &str) -> ServerInput {
        ServerInput {
            name: "  Cozy SMP  ".to_string(),
            network: network.to_string(),
            port: 25565,
            description: "A friendly survival world".to_string(),
            banner_url: String::new(),
            region: "EU".to_string(),
            tags: vec!["Survival".to_string(), "survival".to_string()],
        }
    }

    #[test]
    fn normalizes_listing_fields_and_deduplicates_tags() {
        let normalized = validate(input("MC.Example.COM.")).unwrap();
        assert_eq!(normalized.name, "Cozy SMP");
        assert_eq!(normalized.network, "mc.example.com");
        assert_eq!(normalized.tags, ["survival"]);
    }

    #[test]
    fn rejects_urls_and_invalid_tag_characters() {
        assert!(validate(input("https://mc.example.com")).is_err());
        let mut bad_tag = input("mc.example.com");
        bad_tag.tags = vec!["survival fun".to_string()];
        assert!(validate(bad_tag).is_err());
    }

    #[test]
    fn trims_and_accepts_http_banner_urls() {
        let mut listing = input("mc.example.com");
        listing.banner_url = " https://cdn.example.com/banner.gif ".to_string();

        assert_eq!(
            validate(listing).unwrap().banner_url,
            "https://cdn.example.com/banner.gif"
        );
    }

    #[test]
    fn rejects_non_http_banner_urls() {
        let mut listing = input("mc.example.com");
        listing.banner_url = "javascript:alert(1)".to_string();

        assert!(validate(listing).is_err());
    }
}
