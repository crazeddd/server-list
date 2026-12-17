use anyhow::{Context, Result};
use sqlx::{PgPool, postgres::PgPoolOptions};

pub async fn connect(database_url: &str) -> Result<PgPool> {
    PgPoolOptions::new()
        .max_connections(10)
        .connect(database_url)
        .await
        .context("failed to connect to Postgres")
}

pub async fn seed(db: &PgPool) -> Result<()> {
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            verified BOOLEAN NOT NULL DEFAULT FALSE,
            role TEXT NOT NULL DEFAULT 'user',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )",
    )
    .execute(db)
    .await?;

    sqlx::query(
        "DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'users' AND column_name = 'password'
            ) AND NOT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'users' AND column_name = 'password_hash'
            ) THEN
                ALTER TABLE users RENAME COLUMN password TO password_hash;
            END IF;
        END $$",
    )
    .execute(db)
    .await?;

    sqlx::query("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'")
        .execute(db)
        .await?;

    sqlx::query(
        "CREATE TABLE IF NOT EXISTS servers (
            id UUID PRIMARY KEY,
            owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
            name TEXT NOT NULL,
            network TEXT NOT NULL,
            game TEXT NOT NULL DEFAULT 'minecraft_java',
            port INTEGER NOT NULL DEFAULT 25565,
            description TEXT NOT NULL DEFAULT '',
            banner_url TEXT NOT NULL DEFAULT '',
            links JSONB NOT NULL DEFAULT '[]'::jsonb,
            gallery_urls TEXT[] NOT NULL DEFAULT '{}',
            minecraft_version_min TEXT NOT NULL DEFAULT '',
            minecraft_version_max TEXT NOT NULL DEFAULT '',
            minecraft_server_category TEXT NOT NULL DEFAULT 'vanilla',
            minecraft_server_software TEXT NOT NULL DEFAULT 'vanilla',
            region TEXT NOT NULL DEFAULT '',
            tags TEXT[] NOT NULL DEFAULT '{}',
            status TEXT NOT NULL DEFAULT 'pending',
            online BOOLEAN,
            players_online INTEGER,
            players_max INTEGER,
            last_checked_at TIMESTAMPTZ,
            deleted_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )",
    )
    .execute(db)
    .await?;

    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES users(id) ON DELETE SET NULL")
        .execute(db)
        .await?;
    sqlx::query(
        "ALTER TABLE servers ADD COLUMN IF NOT EXISTS game TEXT NOT NULL DEFAULT 'minecraft_java'",
    )
    .execute(db)
    .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS port INTEGER NOT NULL DEFAULT 25565")
        .execute(db)
        .await?;
    sqlx::query(
        "ALTER TABLE servers ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT ''",
    )
    .execute(db)
    .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS banner_url TEXT NOT NULL DEFAULT ''")
        .execute(db)
        .await?;
    sqlx::query(
        "ALTER TABLE servers ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb",
    )
    .execute(db)
    .await?;
    sqlx::query(
        "ALTER TABLE servers ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] NOT NULL DEFAULT '{}'",
    )
    .execute(db)
    .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS minecraft_version_min TEXT NOT NULL DEFAULT ''")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS minecraft_version_max TEXT NOT NULL DEFAULT ''")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS minecraft_server_category TEXT NOT NULL DEFAULT 'vanilla'")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS minecraft_server_software TEXT NOT NULL DEFAULT 'vanilla'")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT ''")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}'")
        .execute(db)
        .await?;
    sqlx::query(
        "ALTER TABLE servers ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'",
    )
    .execute(db)
    .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS online BOOLEAN")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS players_online INTEGER")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS players_max INTEGER")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers DROP COLUMN IF EXISTS latency_ms")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ")
        .execute(db)
        .await?;
    sqlx::query("ALTER TABLE servers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ")
        .execute(db)
        .await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS servers_active_created_idx ON servers (deleted_at, created_at DESC)")
        .execute(db)
        .await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS servers_owner_idx ON servers (owner_id)")
        .execute(db)
        .await?;

    Ok(())
}
