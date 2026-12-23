# OrderFlow - Product Microservice

## Overview

An independently running product catalogue microservice
built with Next.js, TypeScript and REST APIs.

## Implemented Features

- Independent service running on port 4001
- REST API route handlers
- TypeScript product data model
- In-memory product catalogue
- Health check endpoint
- JSON API responses
- Separation of data and API logic

## Technology Stack

- Next.js
- TypeScript
- Node.js
- npm Workspaces
- ESLint

## API Endpoints

| Method | Endpoint      | Description                |
| ------ | ------------- | -------------------------- |
| GET    | /api/health   | Check service availability |
| GET    | /api/products | Retrieve all products      |

## Run Locally

From the root OrderFlow directory:

```bash
npm install
npm run dev --workspace=apps/product-service
```

Service URL: http://localhost:4001

## Code Quality and Build

```bash
npm run lint --workspace=apps/product-service
npm run build --workspace=apps/product-service
```

## Upcoming Features

- Product CRUD operations
- PostgreSQL database integration
- Prisma ORM
- Search and filtering
- Sorting and pagination
- Request validation
- Automated API testing
- API Gateway integration

## Current Limitations

The service currently uses static in-memory sample data.
Database persistence and authentication are not yet implemented.
