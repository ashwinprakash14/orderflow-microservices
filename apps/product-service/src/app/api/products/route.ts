import { NextResponse, connection } from "next/server";

import {
  queryProducts,
  createProduct,
} from "../../../services/product-service";

import { handleApiError } from "../../../lib/error-handler";
import { parseJsonBody } from "../../../lib/parse-json-body";
import { parseProductQuery } from "../../../lib/parse-product-query";
import { validateSchema } from "../../../lib/validate-schema";

import {
  createProductSchema,
} from "../../../validators/product-schema";

// GET - Search, filter, sort and paginate products
export async function GET(request: Request) {
  try {
    await connection();

    // Extract incoming query parameters
    const { searchParams } = new URL(request.url);

    // Validate and parse query parameters
    const query = parseProductQuery(searchParams);

    // Retrieve products
    const result = await queryProducts(query);

    return NextResponse.json(
      {
        success: true,
        count: result.count,
        pagination: result.pagination,
        data: result.data,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, {
      method: "GET",
      route: "/api/products",
    });
  }
}

// POST - Create a new product
export async function POST(request: Request) {
  try {
    // Safely parse the JSON request body
    const body = await parseJsonBody(request);

    // Validate product data using Zod
    const data = validateSchema(
      createProductSchema,
      body
    );

    // Create the product
    const newProduct = await createProduct(data);

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully",
        data: newProduct,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, {
      method: "POST",
      route: "/api/products",
    });
  }
}