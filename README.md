# OrderFlow - Microservices Order Management System

## Overview

OrderFlow is a distributed order management system built to demonstrate microservices architecture, REST APIs, data fetching, database integration and CI/CD pipelines using Next.js and TypeScript.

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
- [x] Product Service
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

Day 2: Product microservice initialized with working
health check and product catalogue REST APIs.

The service runs independently on port 4001.

## Author

Ashwin Prakash

GitHub: https://github.com/ashwinprakash14
