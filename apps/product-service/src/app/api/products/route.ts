
import { NextResponse, connection } from "next/server";

import {
  queryProducts,
  createProduct,
} from "../../../services/product-service";

import { validateProduct } from "../../../validators/product-validator";

import {
  validateProductQuery,
} from "../../../validators/product-query-validator";

// GET - Search, filter, sort and paginate products
export async function GET(request: Request) {
  await connection();

  try {
    // Extract URL query parameters
    const { searchParams } = new URL(request.url);

    // Validate incoming query parameters
    const validation = validateProductQuery(searchParams);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
        },
        { status: 400 }
      );
    }

    // Retrieve filtered, sorted and paginated products
    const result = await queryProducts(validation.data);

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
    console.error("GET products error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

// POST - Create a product
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = validateProduct(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
        },
        { status: 400 }
      );
    }

    const newProduct = await createProduct(validation.data);

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully",
        data: newProduct,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON request body",
        },
        { status: 400 }
      );
    }

    console.error("POST product error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

