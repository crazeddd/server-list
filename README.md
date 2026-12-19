# Server List

A web client and API for the Server List project.

## Project structure

- `client/` — SolidJS, TanStack Router and Query, Vite, and Tailwind CSS.
- `api/` — Rust API built with Axum and Tokio.
- `compose.yml` — local PostgreSQL and Redis services.

## Local development

Start the local services:

```sh
docker compose up -d
```

Create `api/.env` with:

```dotenv
PORT=8000
POSTGRES_URL=postgres://admin:password@localhost:5432/main
REDIS_URL=redis://localhost:6379
```

In one terminal, start the API:

```sh
cargo run --manifest-path api/Cargo.toml
```

In another terminal, install the client dependencies and start the client:

```sh
cd client
bun install
bun run dev
```

The client runs at [http://localhost:3000](http://localhost:3000) and proxies `/api/v1` requests to the API on port `8000`.

## Tests

Run the client tests from `client/`:

```sh
bun run test
```

Run the API tests from the repository root:

```sh
cargo test --manifest-path api/Cargo.toml
```
