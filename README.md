# OrderFlow - Microservices Order Management System

## Overview

OrderFlow is a distributed order management system being developed to demonstrate microservices architecture, REST APIs, data fetching, database integration and CI/CD pipelines using Next.js and TypeScript.

## Planned Technology Stack

- Next.js
- TypeScript
- React
- Tailwind CSS
- PostgreSQL
- Prisma ORM
- REST APIs
- Docker
- GitHub Actions
- Vitest
- npm Workspaces

## Planned Architecture

```mermaid
flowchart TD
    UI[Next.js Frontend] --> GW[API Gateway]
    GW --> PS[Product Service]
    GW --> CS[Customer Service]
    GW --> OS[Order Service]
    OS --> PS
    OS --> CS
    OS --> IS[Inventory Service]
    OS --> PAY[Payment Service]
    PS --> PDB[(Product Database)]
    CS --> CDB[(Customer Database)]
    OS --> ODB[(Order Database)]
    IS --> IDB[(Inventory Database)]
    PAY --> PYDB[(Payment Database)]
```

## Development Roadmap

- [x] Initialize Git repository
- [x] Configure npm workspaces
- [x] Establish project architecture
- [x] Initialize Product Service
- [x] Product catalogue API
- [x] Product CRUD operations
- [x] Request validation and error handling
- [ ] PostgreSQL integration
- [ ] Customer Service
- [ ] Order Service
- [ ] Multiple API integration
- [ ] Inventory Service
- [ ] Simulated Payment Service
- [ ] API Gateway
- [ ] Frontend dashboard
- [ ] Advanced database queries
- [ ] Automated testing
- [ ] Docker containerization
- [ ] CI/CD pipelines
- [ ] Application monitoring

## Current Status

### Day 1 - Project Initialization

- Initialized the Git repository.
- Configured npm workspaces.
- Established the project architecture.
- Configured the GitHub repository.

### Day 2 - Product Microservice

- Initialized the Product Microservice using Next.js.
- Configured the service to run independently on port 4001.
- Created the TypeScript product model.
- Implemented sample product data.
- Implemented the health check API.
- Implemented the product catalogue API.

### Day 3 - Product CRUD Operations

- Implemented GET, POST, PUT and DELETE APIs.
- Created a reusable product service layer.
- Implemented mutable in-memory product storage.
- Implemented UUID-based product ID generation.
- Created centralized request validation.
- Implemented structured API responses.
- Implemented HTTP status code handling.
- Implemented invalid JSON request handling.
- Configured dynamic API routes.
- Performed manual CRUD API testing.
- Verified ESLint, TypeScript and production build.

## Product Microservice

The Product Microservice manages product catalogue information and provides REST API endpoints for creating, retrieving, updating and deleting products.

### Service Configuration

| Property        | Value           |
| --------------- | --------------- |
| Service Name    | product-service |
| Framework       | Next.js         |
| Language        | TypeScript      |
| Port            | 4001            |
| API Type        | REST            |
| Current Storage | In-memory       |

### API Endpoints

| Method | Endpoint          | Description                |
| ------ | ----------------- | -------------------------- |
| GET    | /api/health       | Check service health       |
| GET    | /api/products     | Retrieve all products      |
| GET    | /api/products/:id | Retrieve a product by ID   |
| POST   | /api/products     | Create a new product       |
| PUT    | /api/products/:id | Update an existing product |
| DELETE | /api/products/:id | Delete a product           |

### HTTP Status Codes

| Status Code | Description                    |
| ----------- | ------------------------------ |
| 200         | Successful retrieval or update |
| 201         | Product created successfully   |
| 204         | Product deleted successfully   |
| 400         | Invalid request data           |
| 404         | Product not found              |
| 500         | Internal server error          |

### Sample Product Request

```json
{
  "name": "Portable SSD",
  "description": "1TB external solid state drive",
  "category": "Electronics",
  "price": 5999,
  "currency": "INR",
  "stock": 20
}
```

### Sample API Response

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "PRD-550e8400-e29b-41d4-a716-446655440000",
    "name": "Portable SSD",
    "description": "1TB external solid state drive",
    "category": "Electronics",
    "price": 5999,
    "currency": "INR",
    "stock": 20
  }
}
```

### Request Validation

The Product Microservice uses a reusable validation function for incoming POST and PUT requests.

Validation rules:

- Product name must be a non-empty string.
- Product description must be a non-empty string.
- Product category must be a non-empty string.
- Price must be a finite, non-negative number.
- Currency must be a three-letter uppercase code.
- Stock must be a non-negative integer.
- Invalid JSON requests return HTTP 400.

### Product Service Architecture

```mermaid
flowchart TD
    CLIENT[API Client] --> API[REST API Layer]
    API -->|POST / PUT| VALIDATOR[Validation Layer]
    VALIDATOR -->|Valid Request| SERVICE[Product Service Layer]
    VALIDATOR -->|Invalid Request| ERROR[400 Bad Request]
    API -->|GET / DELETE| SERVICE
    SERVICE --> DATA[(In-Memory Product Store)]
```

The Product Microservice follows a layered architecture:

- API Layer: Handles HTTP requests and responses.
- Validation Layer: Validates incoming product data.
- Service Layer: Implements product business logic.
- Data Layer: Provides initial sample product data.
- Type Layer: Defines the TypeScript product model.

## Project Structure

```text
orderflow-microservices/
├── apps/
│   └── product-service/
│       ├── public/
│       ├── src/
│       │   ├── app/
│       │   │   └── api/
│       │   │       ├── health/
│       │   │       │   └── route.ts
│       │   │       └── products/
│       │   │           ├── route.ts
│       │   │           └── [id]/
│       │   │               └── route.ts
│       │   ├── data/
│       │   │   └── products.ts
│       │   ├── services/
│       │   │   └── product-service.ts
│       │   ├── types/
│       │   │   └── product.ts
│       │   └── validators/
│       │       └── product-validator.ts
│       └── package.json
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/ashwinprakash14/orderflow-microservices.git
```

### Navigate to the Project

```bash
cd orderflow-microservices
```

### Install Dependencies

```bash
npm install
```

### Start the Product Microservice

```bash
cd apps/product-service
npm run dev
```

The Product Microservice runs at:

http://localhost:4001

### Health Check

http://localhost:4001/api/health

### Product Catalogue

http://localhost:4001/api/products

## Code Quality Verification

Run the following commands from the Product Microservice directory.

### ESLint

```bash
npm run lint
```

### TypeScript Verification

```bash
npx tsc --noEmit
```

### Production Build

```bash
npm run build
```

### Current Verification Status

| Verification        | Status    |
| ------------------- | --------- |
| ESLint              | Passed    |
| TypeScript          | Passed    |
| Production Build    | Passed    |
| Manual CRUD Testing | Performed |
| Health Check        | Passed    |
| Automated Testing   | Planned   |

## Current Limitations

- Product data is currently stored in memory.
- Data changes are not persisted across server restarts.
- In-memory storage is not shared across multiple service instances.
- PostgreSQL and Prisma integration are planned for a future development phase.
- Automated testing, authentication and deployment infrastructure are not yet implemented.

## Author

Ashwin Prakash

GitHub: https://github.com/ashwinprakash14

## Day 5 - PostgreSQL-backed Product CRUD

The Product Microservice now uses PostgreSQL as its persistent
data storage layer through Prisma ORM, replacing the previous
in-memory product store.

### Implemented Features

- Reusable Prisma Client instance.
- PostgreSQL driver adapter using @prisma/adapter-pg.
- Database connection pooling.
- Development-mode Prisma Client reuse.
- Database connectivity testing script.
- Idempotent product database seeding.
- Asynchronous database-backed CRUD operations.
- Automatic UUID-based product ID generation.
- Decimal price serialization into JSON numbers.
- Database-aware input validation.
- Missing-record handling using Prisma error code P2025.
- Persistent product storage across application restarts.

### Database Architecture

Client Request
-> Next.js API Route
-> Product Validator (for POST and PUT)
-> Product Service
-> Prisma ORM
-> PostgreSQL Database

The Product Service separates business and database operations
from the HTTP API route handlers.

### Database Connectivity Test

From the repository root:

```bash
cd apps/product-service
npx tsx scripts/test-db.ts
```

The script establishes a PostgreSQL connection, retrieves the
total product count and disconnects after execution.

### Database Seeding

```bash
npx tsx prisma/seed.ts
```

The seed script inserts five initial product records using
Prisma upsert operations inside a transaction.

The script is idempotent and does not overwrite existing
product records with matching IDs.

### Product REST API Endpoints

| Method | Endpoint          | Description              |
| ------ | ----------------- | ------------------------ |
| GET    | /api/health       | Service health check     |
| GET    | /api/products     | Retrieve all products    |
| GET    | /api/products/:id | Retrieve a product by ID |
| POST   | /api/products     | Create a product         |
| PUT    | /api/products/:id | Update a product         |
| DELETE | /api/products/:id | Delete a product         |

### HTTP Response Status Codes

| Status Code | Description                           |
| ----------- | ------------------------------------- |
| 200         | Successful retrieval or update        |
| 201         | Product created successfully          |
| 204         | Product deleted successfully          |
| 400         | Invalid request or validation failure |
| 404         | Product not found                     |
| 500         | Unexpected internal server error      |

### Product Validation Rules

- Name is required and limited to 150 characters.
- Description is required.
- Category is required and limited to 100 characters.
- Price must be a finite, non-negative number.
- Price must not exceed 9999999999.99.
- Price supports a maximum of two decimal places.
- Currency must contain three uppercase letters.
- Stock must be a non-negative integer.
- Stock must not exceed 2147483647.
- Malformed JSON requests are rejected.

PostgreSQL constraints provide an additional layer of
data integrity.

### Data Persistence Verification

The following persistence lifecycle was verified:

1. Seeded five initial products.
2. Created a new Gaming Monitor product.
3. Verified that the product count increased to six.
4. Updated the product price and stock.
5. Verified the updated product through the REST API.
6. Stopped and restarted the Next.js application.
7. Confirmed that all six products remained available.
8. Deleted the temporary test product.
9. Verified that the product was no longer available.
10. Confirmed five remaining products directly in PostgreSQL.

This demonstrates persistent database storage independent
of the application server lifecycle.

### Code Quality and Build Verification

The following checks were completed successfully:

- Prisma schema validation.
- Database migration status verification.
- TypeScript type checking.
- ESLint validation.
- PostgreSQL connectivity testing.
- Next.js production build.
- Git whitespace verification.

### Dependency Security Status

Security audit performed on December 28, 2026.

- Production dependency audit: 0 reported vulnerabilities.
- Full dependency audit: 4 high-severity findings.
- Affected transitive development dependencies: effect and mysql2.

The current automated remediation recommends a breaking
Prisma major-version upgrade.

Prisma 7.10.1 is retained temporarily for compatibility.
The outstanding development dependency vulnerabilities
remain documented technical debt and will be reviewed
before future dependency upgrades.

### Environment and Generated Files

The following files and directories are excluded from Git:

- .env
- Generated Prisma Client files.

Database credentials must never be committed to the repository.

For a fresh checkout, configure the local environment
variables and generate the Prisma Client before building:

```bash
npx prisma generate
```

### Day 6 - Upcoming Implementation

- SQL query fundamentals.
- Product filtering.
- Product sorting.
- Search functionality.
- Pagination.
- Database aggregation.
- Query optimization.
