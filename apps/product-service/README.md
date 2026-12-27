# OrderFlow — Product Microservice

The Product Microservice is an independently running backend service within the OrderFlow Microservices architecture. It manages product catalogue operations through REST APIs and provides the database foundation for persistent product storage.

## Technology Stack

- Next.js 16.5.3
- TypeScript
- Node.js 24.14.1
- PostgreSQL 19
- Prisma ORM 7.10.1
- PostgreSQL Driver Adapter
- REST APIs
- npm Workspaces
- ESLint
- Git and GitHub

## Service Configuration

- Service name: product-service
- Default port: 4001
- Base URL: http://localhost:4001
- Database: orderflow_product_db
- Shadow database: orderflow_product_shadow_db

## Project Structure

```text
product-service/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── app/
│   │   └── api/
│   │       ├── health/
│   │       └── products/
│   ├── data/
│   ├── generated/
│   │   └── prisma/
│   ├── services/
│   ├── types/
│   └── validators/
├── .env.example
├── .gitignore
├── prisma7.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

### 1. Install dependencies

From the monorepo root:

```bash
npm install
```

### 2. Configure PostgreSQL

Install PostgreSQL and ensure the database server is running.

Create a dedicated database user with login privileges and the following databases owned by that user:

- orderflow_product_db
- orderflow_product_shadow_db

The shadow database must be separate from the main database.

### 3. Configure environment variables

Navigate to the Product Microservice directory:

```bash
cd apps/product-service
```

Create a `.env` file using `.env.example` as a template.

```dotenv
DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/orderflow_product_db?schema=public"

SHADOW_DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/orderflow_product_shadow_db?schema=public"
```

Replace the placeholders with your local database credentials. URL-encode special characters in the password.

Never commit the actual `.env` file.

### 4. Apply database migrations

```bash
npx prisma migrate dev
```

Verify migration status:

```bash
npx prisma migrate status
```

### 5. Generate Prisma Client

```bash
npx prisma generate
```

The generated client is stored in `src/generated/prisma` and excluded from version control.

### 6. Start the development server

```bash
npm run dev
```

The service runs at:

http://localhost:4001

## REST API Endpoints

| Method | Endpoint          | Description                    |
| ------ | ----------------- | ------------------------------ |
| GET    | /api/health       | Check service health           |
| GET    | /api/products     | Retrieve all products          |
| GET    | /api/products/:id | Retrieve an individual product |
| POST   | /api/products     | Create a product               |
| PUT    | /api/products/:id | Update a product               |
| DELETE | /api/products/:id | Delete a product               |

## Database Model

The Product model is mapped to the PostgreSQL `products` table.

| Field       | Database Type | Description           |
| ----------- | ------------- | --------------------- |
| id          | VARCHAR(50)   | Primary key           |
| name        | VARCHAR(150)  | Product name          |
| description | TEXT          | Product description   |
| category    | VARCHAR(100)  | Product category      |
| price       | DECIMAL(12,2) | Product price         |
| currency    | VARCHAR(3)    | Default INR           |
| stock       | INTEGER       | Available quantity    |
| created_at  | TIMESTAMP(3)  | Creation timestamp    |
| updated_at  | TIMESTAMP(3)  | Last update timestamp |

## Database Constraints

- Unique product primary key.
- Required product fields.
- Non-negative product price.
- Non-negative stock quantity.
- Default currency of INR.
- Default stock quantity of zero.

## Database Indexes

- Primary key index on product ID.
- Index on product category.
- Index on product price.

These indexes support future product filtering and sorting operations.

## Prisma Studio

Launch the database management interface:

```bash
npx prisma studio
```

Open the local URL displayed in the terminal.

Prisma Studio allows developers to inspect and manage PostgreSQL database records.

## Code Quality and Build Verification

Run ESLint:

```bash
npm run lint
```

Run TypeScript validation:

```bash
npx tsc --noEmit
```

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Dependency Security

Check production dependencies:

```bash
npm audit --omit=dev
```

Check all dependencies:

```bash
npm audit
```

As of December 26, 2026:

- Production dependency audit: zero reported vulnerabilities.
- Development dependency audit: four high-severity findings associated with the Prisma CLI dependency tree.
- Affected transitive dependencies include `effect` and `mysql2`.

These development dependency findings remain under review. Avoid forced dependency upgrades without compatibility testing.

## Development Progress

### Day 1–3

- Initialized the Product Microservice.
- Implemented health check and product catalogue APIs.
- Implemented complete product CRUD operations.
- Added application-level validation and error handling.

### Day 4

- Configured PostgreSQL.
- Created dedicated product and shadow databases.
- Installed and configured Prisma ORM.
- Configured secure database environment variables.
- Defined the Product database model.
- Created and applied the initial database migration.
- Added database constraints and indexes.
- Generated Prisma Client.
- Verified the database using Prisma Studio.
- Successfully completed lint, TypeScript and production build checks.

### Next Milestone — Day 5

- Initialize the reusable Prisma Client connection.
- Replace in-memory product storage with PostgreSQL.
- Implement asynchronous database-backed CRUD operations.
- Seed initial product records.
- Test persistent data storage.
- Handle database errors and decimal price serialization.

## Current Implementation Status

The PostgreSQL database foundation is configured and verified. Existing REST APIs currently use in-memory storage. Database-backed API integration will be implemented in the next development milestone.

## Project

OrderFlow Microservices

Developed as a portfolio project demonstrating microservices architecture, REST API development, database integration, testing, containerization and CI/CD.
