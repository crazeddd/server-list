use axum::{
    Router,
    routing::{get, post},
};

use super::controller;
use crate::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/signup", post(controller::signup))
        .route("/login", post(controller::login))
        .route("/logout", post(controller::logout))
        .route("/me", get(controller::me))
}
