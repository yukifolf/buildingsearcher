# BuildingSearcher GraphQL API

GraphQL backend for managing U.S. property records. New properties trigger a Weatherstack call to enrich the record with current weather and coordinates. Weather responses are cached in Redis for 10 minutes and reused when a request is within 1 km of the last fetched location.

## Features
- Query all properties with filtering by `city`, `state`, and `zipCode` plus sorting by creation date.
- Fetch a single property by `id`.
- Create a property (calls Weatherstack once during creation to attach `weatherData.current`, `lat`, and `long`; Redis cache reused if the location is within 1 km and the cached data is <10 minutes old).
- Delete a property.
- MariaDB persistence for properties; Redis for weather caching.

## Prerequisites
- Node.js 18+
- MariaDB and Redis (or run via `docker-compose`)
- Environment variables:
  - `WEATHERSTACK_ACCESS_KEY` (required for live weather calls)
  - `DATABASE_HOST` (default: `localhost`)
  - `DATABASE_PORT` (default: `3306`)
  - `DATABASE_USER` (default: `root`)
  - `DATABASE_PASSWORD` (default: `password`)
  - `DATABASE_NAME` (default: `properties`)
  - `REDIS_URL` (default: `redis://localhost:6379`)

## Setup
```bash
npm install
```

## Running
```bash
# dev with live reload (set env vars or use defaults)
npm run start:dev

# production build + run
npm run build
npm run start:prod
```

GraphQL playground is available at `http://localhost:3000/graphql`.

## Docker
Build and start API + MariaDB + Redis:
```bash
docker-compose up --build
```

The compose file maps port `3000` for the API, `3306` for MariaDB, and `6379` for Redis. Override env vars in `docker-compose.yml` or with an `.env` file.

## GraphQL quickstart
Create a property:
```graphql
mutation {
  createProperty(
    input: {
      city: "Fountain Hills"
      street: "15528 E Golden Eagle Blvd"
      state: "AZ"
      zipCode: "85268"
    }
  ) {
    id
    city
    state
    zipCode
    lat
    long
    weatherData { current { temperature weatherDescriptions } }
    createdAt
  }
}
```

List with filtering and sorting:
```graphql
query {
  properties(filter: { city: "Fountain Hills", state: "AZ" }, sortOrder: DESC) {
    id
    city
    createdAt
  }
}
```

Fetch one and delete:
```graphql
query { property(id: "PROPERTY_ID") { id city weatherData { current { temperature } } } }
mutation { deleteProperty(id: "PROPERTY_ID") }
```

## Testing
```bash
npm run test       # unit tests
npm run test:e2e   # e2e GraphQL flow (Weatherstack is stubbed)
```

## Notes
- Weatherstack is called only during the `createProperty` mutation.
- `zipCode` is treated as a string to preserve leading zeros.
- Sorting defaults to most recent (`sortOrder: DESC`).
- Weather cache: Redis stores the last fetched weather payload along with coordinates; if a new request is within 1 km and the cached entry is <10 minutes old, the cached payload is returned.
- `NODE_ENV=test` switches TypeORM to an in-memory SQLite database and caching is effectively disabled by overriding the Redis provider in tests.
