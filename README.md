---

## Day 6 – Advanced Product Queries

**Date:** 29 December 2026
**Branch:** `feature/product-query`
### Implementation

- Implemented case-insensitive product search and category filtering.
- Added minimum and maximum price filters.
- Implemented stock availability filtering.
- Added dynamic ascending and descending sorting.
- Implemented offset-based pagination and pagination metadata.
- Added strict query parameter validation.
- Combined search, filtering, sorting and pagination.
- Used Prisma transactions with Repeatable Read isolation.
- Removed unused product retrieval functionality.

### Learning Outcomes

- PostgreSQL SELECT, WHERE and ORDER BY.
- LIMIT, OFFSET and pagination.
- SQL aggregation, GROUP BY and HAVING.
- Database indexes and EXPLAIN ANALYZE.
- Dynamic Prisma queries and transaction consistency.
- REST API validation and regression testing.

### Testing Report

| Test | Result |
|---|---|
| Search and filtering | Passed |
| Sorting and pagination | Passed |
| Combined API queries | Passed |
| Query validation | 17/17 reported passed |
| CRUD regression testing | Passed |
| PostgreSQL connectivity | Passed |
| Database records | 5 |
| Prisma schema validation | Passed |
| TypeScript | Passed |
| ESLint | Passed |
| Production dependency audit | 0 reported vulnerabilities |
| Full dependency audit | 4 known high-severity findings |
| Production build | Passed |

### API Example

`GET /api/products?category=Electronics&sortBy=price&sortOrder=asc&page=1&limit=2`

### Documentation

### Implementation Screenshots

#### 1. SQL Filtering and Sorting

![SQL Filtering and Sorting](docs/screenshots/day-06/day-06-sql-filtering-sorting.png)

#### 2. SQL Multiple Column Sorting

![SQL Multiple Sorting](docs/screenshots/day-06/day-06-sql-multiple-sorting.png)

#### 3. SQL Pagination

![SQL Pagination](docs/screenshots/day-06/day-06-sql-pagination.png)

#### 4. SQL Aggregation

![SQL Aggregation](docs/screenshots/day-06/day-06-sql-aggregation.png)

#### 5. PostgreSQL Query Execution Plan

![SQL EXPLAIN ANALYZE](docs/screenshots/day-06/day-06-sql-explain.png)

#### 6. Product Search API

![Product Search API](docs/screenshots/day-06/day-06-api-search.png)

#### 7. Product Filtering API

![Product Filtering API](docs/screenshots/day-06/day-06-api-filtering.png)

#### 8. Product Sorting API

![Product Sorting API](docs/screenshots/day-06/day-06-api-sorting.png)

#### 9. Product Pagination API

![Product Pagination API](docs/screenshots/day-06/day-06-api-pagination.png)

#### 10. Combined Product Query API

![Combined Product Query](docs/screenshots/day-06/day-06-api-combined-query.png)

#### 11. API Query Validation Testing

![API Validation Testing](docs/screenshots/day-06/day-06-api-validation.png)

#### 12. Successful Production Build

![Production Build](docs/screenshots/day-06/day-06-production-build.png)

### Technical Notes

- No new database migration required.
- Product listing is paginated by default.
- Large offsets and search indexing require future optimization.
- Prisma development dependency vulnerabilities remain pending remediation.

### Next Steps

Day 7 – Centralized error handling and improved API validation.

---
