use anyhow::Result;
use std::{env, path::Path};

pub struct Config {
    pub port: u16,
    pub database_url: String,
    pub redis_url: String,
    pub production: bool,
}

impl Config {
    pub fn load() -> Result<Self> {
        if Path::new("api/.env").exists() {
            dotenvy::from_filename("api/.env")?;
        } else if Path::new(".env").exists() {
            dotenvy::dotenv()?;
        }

        Ok(Self {
            port: env::var("PORT")?.parse()?,
            database_url: env::var("POSTGRES_URL")?,
            redis_url: env::var("REDIS_URL")?,
            production: env::var("APP_ENV").is_ok_and(|value| value == "prod"),
        })
    }
}
