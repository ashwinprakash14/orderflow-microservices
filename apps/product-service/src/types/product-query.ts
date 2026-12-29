
import type { Product } from "./product";

// Supported product sorting fields
export type ProductSortBy =
  | "id"
  | "name"
  | "category"
  | "price"
  | "stock"
  | "createdAt";

// Supported sorting directions
export type SortOrder = "asc" | "desc";

// Product search and filtering parameters
export interface ProductQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sortBy: ProductSortBy;
  sortOrder: SortOrder;
  page: number;
  limit: number;
}

// Pagination information
export interface PaginationMetadata {
  page: number;
  limit: number;
  totalProducts: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// Product query service result
export interface ProductQueryResult {
  count: number;
  pagination: PaginationMetadata;
  data: Product[];
}
