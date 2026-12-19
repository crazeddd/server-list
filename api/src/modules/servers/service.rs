use sqlx::{PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use super::models::{Server, ServerFilters, ServerInput, ServerLink};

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
    let version = filters
        .version
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    if version.is_some_and(|value| value.len() > 40) {
        return Err(ServerError::BadRequest);
    }

    let mut query = QueryBuilder::<Postgres>::new("");
    if let Some(version) = version {
        query
            .push("WITH requested_version AS (SELECT ")
            .push_bind(version.to_string())
            .push(" AS value) ");
    }
    query.push(
        "SELECT id, owner_id, name, network, game, port, description, banner_url, links, gallery_urls, minecraft_version_min, minecraft_version_max, minecraft_server_category, minecraft_server_software, region, tags, status, online, players_online, players_max, last_checked_at, created_at
         FROM servers",
    );
    if version.is_some() {
        query.push(" CROSS JOIN requested_version");
    }
    query.push(" WHERE deleted_at IS NULL AND owner_id IS NOT NULL");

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

    if let Some(game) = filters
        .game
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
    {
        query.push(" AND game = ").push_bind(game.to_string());
    }

    if let Some(category) = filters
        .category
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
    {
        query
            .push(" AND minecraft_server_category = ")
            .push_bind(category.to_string());
    }

    if let Some(software) = filters
        .software
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
    {
        query
            .push(" AND minecraft_server_software = ")
            .push_bind(software.to_string());
    }

    if version.is_some() {
        let numeric_pattern = r"'^[0-9]+(\.[0-9]+){0,5}$'";
        query.push(
            " AND (
                LOWER(minecraft_version_min) = LOWER(requested_version.value)
                OR LOWER(minecraft_version_max) = LOWER(requested_version.value)
                OR (
                    requested_version.value ~ ",
        );
        query
            .push(numeric_pattern)
            .push(" AND minecraft_version_min ~ ")
            .push(numeric_pattern)
            .push(" AND COALESCE(NULLIF(minecraft_version_max, ''), minecraft_version_min) ~ ")
            .push(numeric_pattern)
            .push(" AND ");
        query
            .push(numeric_version_key("minecraft_version_min"))
            .push(" <= ")
            .push(numeric_version_key("requested_version.value"))
            .push(" AND ")
            .push(numeric_version_key(
                "COALESCE(NULLIF(minecraft_version_max, ''), minecraft_version_min)",
            ))
            .push(" >= ")
            .push(numeric_version_key("requested_version.value"))
            .push("))");
    }

    query.push(" ORDER BY online DESC NULLS LAST, players_online DESC NULLS LAST, created_at DESC LIMIT 100");
    query
        .build_query_as::<Server>()
        .fetch_all(db)
        .await
        .map_err(|error| internal("failed to list servers", error))
}

fn numeric_version_key(expression: &str) -> String {
    let parts = (1..=6)
        .map(|part| {
            format!("COALESCE(NULLIF(split_part({expression}, '.', {part}), '')::NUMERIC, 0)")
        })
        .collect::<Vec<_>>();
    format!("ARRAY[{}]::NUMERIC[]", parts.join(", "))
}

pub async fn get_one(
    db: &PgPool,
    id: Uuid,
    viewer: Option<(Uuid, bool)>,
) -> Result<Server, ServerError> {
    let mut query = QueryBuilder::<Postgres>::new(
        "SELECT id, owner_id, name, network, game, port, description, banner_url, links, gallery_urls, minecraft_version_min, minecraft_version_max, minecraft_server_category, minecraft_server_software, region, tags, status, online, players_online, players_max, last_checked_at, created_at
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
        "INSERT INTO servers (id, owner_id, name, network, game, port, description, banner_url, links, gallery_urls, minecraft_version_min, minecraft_version_max, minecraft_server_category, minecraft_server_software, region, tags)
         VALUES ($1, $2, $3, $4, 'minecraft_java', $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         RETURNING id, owner_id, name, network, game, port, description, banner_url, links, gallery_urls, minecraft_version_min, minecraft_version_max, minecraft_server_category, minecraft_server_software, region, tags, status, online, players_online, players_max, last_checked_at, created_at",
    )
    .bind(Uuid::new_v4())
    .bind(owner_id)
    .bind(input.name)
    .bind(input.network)
    .bind(i32::from(input.port))
    .bind(input.description)
    .bind(input.banner_url)
    .bind(sqlx::types::Json(input.links))
    .bind(input.gallery_urls)
    .bind(input.minecraft_version_min)
    .bind(input.minecraft_version_max)
    .bind(input.minecraft_server_category)
    .bind(input.minecraft_server_software)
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
         SET name = $3, network = $4, game = 'minecraft_java', port = $5, description = $6, banner_url = $7, links = $8, gallery_urls = $9, minecraft_version_min = $10, minecraft_version_max = $11, minecraft_server_category = $12, minecraft_server_software = $13, region = $14, tags = $15, updated_at = NOW()
         WHERE id = $1 AND owner_id = $2 AND deleted_at IS NULL
         RETURNING id, owner_id, name, network, game, port, description, banner_url, links, gallery_urls, minecraft_version_min, minecraft_version_max, minecraft_server_category, minecraft_server_software, region, tags, status, online, players_online, players_max, last_checked_at, created_at",
    )
    .bind(id)
    .bind(owner_id)
    .bind(input.name)
    .bind(input.network)
    .bind(i32::from(input.port))
    .bind(input.description)
    .bind(input.banner_url)
    .bind(sqlx::types::Json(input.links))
    .bind(input.gallery_urls)
    .bind(input.minecraft_version_min)
    .bind(input.minecraft_version_max)
    .bind(input.minecraft_server_category)
    .bind(input.minecraft_server_software)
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
    let minecraft_version_min = input.minecraft_version_min.trim();
    let minecraft_version_max = input.minecraft_version_max.trim();
    let region = input.region.trim();

    if !(2..=80).contains(&name.len())
        || !(1..=253).contains(&network.len())
        || !valid_host(&network)
        || input.port == 0
        || description.len() > 10_000
        || banner_url.len() > 2048
        || !valid_banner_url(banner_url)
        || input.links.len() > 10
        || input.gallery_urls.len() > 10
        || minecraft_version_min.len() > 40
        || minecraft_version_max.len() > 40
        || (!minecraft_version_min.is_empty()
            && !minecraft_version_min.chars().all(|c| !c.is_control()))
        || (!minecraft_version_max.is_empty()
            && !minecraft_version_max.chars().all(|c| !c.is_control()))
        || (!minecraft_version_max.is_empty() && minecraft_version_min.is_empty())
        || !valid_minecraft_software(
            &input.minecraft_server_category,
            &input.minecraft_server_software,
        )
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

    let mut links = Vec::new();
    for link in input.links {
        let label = link.label.trim();
        let url = link.url.trim();
        if !(1..=40).contains(&label.len()) || url.len() > 2048 || !valid_http_url(url) {
            return Err(ServerError::BadRequest);
        }
        links.push(ServerLink {
            label: label.to_string(),
            url: url.to_string(),
        });
    }

    let mut gallery_urls = Vec::new();
    for url in input.gallery_urls {
        let url = url.trim();
        if url.len() > 2048 || !valid_http_url(url) {
            return Err(ServerError::BadRequest);
        }
        gallery_urls.push(url.to_string());
    }

    Ok(ServerInput {
        name: name.to_string(),
        network,
        port: input.port,
        description: description.to_string(),
        banner_url: banner_url.to_string(),
        links,
        gallery_urls,
        minecraft_version_min: minecraft_version_min.to_string(),
        minecraft_version_max: minecraft_version_max.to_string(),
        minecraft_server_category: input.minecraft_server_category,
        minecraft_server_software: input.minecraft_server_software,
        region: region.to_string(),
        tags,
    })
}

fn valid_banner_url(value: &str) -> bool {
    if value.is_empty() {
        return true;
    }

    valid_http_url(value)
}

fn valid_http_url(value: &str) -> bool {
    let Ok(uri) = value.parse::<axum::http::Uri>() else {
        return false;
    };
    uri.host().is_some()
        && uri.scheme_str().is_some_and(|scheme| {
            scheme.eq_ignore_ascii_case("http") || scheme.eq_ignore_ascii_case("https")
        })
}

fn valid_minecraft_software(category: &str, software: &str) -> bool {
    matches!(
        (category, software),
        ("vanilla", "vanilla")
            | (
                "modded",
                "fabric" | "forge" | "quilt" | "neoforge" | "other"
            )
    )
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
            links: Vec::new(),
            gallery_urls: Vec::new(),
            minecraft_version_min: String::new(),
            minecraft_version_max: String::new(),
            minecraft_server_category: "vanilla".to_string(),
            minecraft_server_software: "vanilla".to_string(),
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

    #[test]
    fn normalizes_links_gallery_and_version_range() {
        let mut listing = input("mc.example.com");
        listing.links = vec![ServerLink {
            label: " Discord ".to_string(),
            url: " https://discord.example.com/invite ".to_string(),
        }];
        listing.gallery_urls = vec![" https://cdn.example.com/world.png ".to_string()];
        listing.minecraft_version_min = " 1.20.1 ".to_string();
        listing.minecraft_version_max = " 1.21.4 ".to_string();
        listing.minecraft_server_category = "modded".to_string();
        listing.minecraft_server_software = "fabric".to_string();

        let normalized = validate(listing).unwrap();
        assert_eq!(normalized.links[0].label, "Discord");
        assert_eq!(
            normalized.gallery_urls,
            ["https://cdn.example.com/world.png"]
        );
        assert_eq!(normalized.minecraft_version_min, "1.20.1");
        assert_eq!(normalized.minecraft_version_max, "1.21.4");
    }

    #[test]
    fn rejects_unsafe_links_and_invalid_minecraft_details() {
        let mut listing = input("mc.example.com");
        listing.links = vec![ServerLink {
            label: "Website".to_string(),
            url: "javascript:alert(1)".to_string(),
        }];
        assert!(validate(listing).is_err());

        let mut listing = input("mc.example.com");
        listing.minecraft_version_max = "1.21.4".to_string();
        assert!(validate(listing).is_err());

        let mut listing = input("mc.example.com");
        listing.minecraft_server_category = "vanilla".to_string();
        listing.minecraft_server_software = "forge".to_string();
        assert!(validate(listing).is_err());
    }
}
