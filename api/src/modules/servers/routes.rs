use axum::{Router, routing::get};

use super::controller;
use crate::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/", get(controller::list).post(controller::create))
        .route(
            "/{server_id}",
            get(controller::get_one)
                .put(controller::update)
                .delete(controller::remove),
        )
}
