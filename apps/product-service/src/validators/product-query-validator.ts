
import type {
  ProductQuery,
  ProductSortBy,
  SortOrder,
} from "../types/product-query";

type QueryValidationResult =
  | { success: true; data: ProductQuery }
  | { success: false; message: string };

const ALLOWED_PARAMETERS = new Set([
  "search",
  "category",
  "minPrice",
  "maxPrice",
  "inStock",
  "sortBy",
  "sortOrder",
  "page",
  "limit",
]);

const ALLOWED_SORT_FIELDS: readonly ProductSortBy[] = [
  "id",
  "name",
  "category",
  "price",
  "stock",
  "createdAt",
];

const MAX_PRICE = 9999999999.99;
const MAX_LIMIT = 100;
const MAX_OFFSET = 2147483647;

function invalid(message: string): QueryValidationResult {
  return {
    success: false,
    message,
  };
}

function isProductSortBy(value: string): value is ProductSortBy {
  return ALLOWED_SORT_FIELDS.some((field) => field === value);
}

function isValidPrice(value: string): boolean {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return false;
  }

  const price = Number(value);

  return (
    Number.isFinite(price) &&
    price >= 0 &&
    price <= MAX_PRICE
  );
}

function isPositiveInteger(value: string): boolean {
  return (
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

export function validateProductQuery(
  params: URLSearchParams
): QueryValidationResult {
  // Reject unsupported and duplicate parameters
  for (const key of params.keys()) {
    if (!ALLOWED_PARAMETERS.has(key)) {
      return invalid(`Unsupported query parameter: ${key}`);
    }

    if (params.getAll(key).length > 1) {
      return invalid(`Duplicate query parameter: ${key}`);
    }
  }

  // Default query values
  const query: ProductQuery = {
    sortBy: "id",
    sortOrder: "asc",
    page: 1,
    limit: 10,
  };

  // Search validation
  const search = params.get("search");

  if (search !== null) {
    const value = search.trim();

    if (value.length === 0 || value.length > 150) {
      return invalid(
        "Search must contain between 1 and 150 characters"
      );
    }

    query.search = value;
  }

  // Category validation
  const category = params.get("category");

  if (category !== null) {
    const value = category.trim();

    if (value.length === 0 || value.length > 100) {
      return invalid(
        "Category must contain between 1 and 100 characters"
      );
    }

    query.category = value;
  }

  // Minimum price validation
  const minPrice = params.get("minPrice");

  if (minPrice !== null) {
    if (!isValidPrice(minPrice)) {
      return invalid(
        "minPrice must be a valid non-negative price"
      );
    }

    query.minPrice = Number(minPrice);
  }

  // Maximum price validation
  const maxPrice = params.get("maxPrice");

  if (maxPrice !== null) {
    if (!isValidPrice(maxPrice)) {
      return invalid(
        "maxPrice must be a valid non-negative price"
      );
    }

    query.maxPrice = Number(maxPrice);
  }

  // Validate price range
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    return invalid("minPrice cannot exceed maxPrice");
  }

  // Stock availability validation
  const inStock = params.get("inStock");

  if (inStock !== null) {
    if (inStock !== "true" && inStock !== "false") {
      return invalid("inStock must be true or false");
    }

    query.inStock = inStock === "true";
  }

  // Sorting field validation
  const sortBy = params.get("sortBy");

  if (sortBy !== null) {
    if (!isProductSortBy(sortBy)) {
      return invalid("Invalid sortBy field");
    }

    query.sortBy = sortBy;
  }

  // Sorting direction validation
  const sortOrder = params.get("sortOrder");

  if (sortOrder !== null) {
    if (sortOrder !== "asc" && sortOrder !== "desc") {
      return invalid("sortOrder must be asc or desc");
    }

    query.sortOrder = sortOrder as SortOrder;
  }

  // Page validation
  const page = params.get("page");

  if (page !== null) {
    if (!isPositiveInteger(page)) {
      return invalid("Page must be a positive integer");
    }

    query.page = Number(page);
  }

  // Limit validation
  const limit = params.get("limit");

  if (limit !== null) {
    if (
      !isPositiveInteger(limit) ||
      Number(limit) > MAX_LIMIT
    ) {
      return invalid("Limit must be an integer between 1 and 100");
    }

    query.limit = Number(limit);
  }

  // Prevent excessively large pagination offsets
  const offset = (query.page - 1) * query.limit;

  if (!Number.isSafeInteger(offset) || offset > MAX_OFFSET) {
    return invalid("Pagination offset exceeds the allowed range");
  }

  return {
    success: true,
    data: query,
  };
}
