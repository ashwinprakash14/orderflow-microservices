
import { NextResponse, connection } from "next/server";
import {
  getAllProducts,
  createProduct,
} from "../../../services/product-service";
import { validateProduct } from "../../../validators/product-validator";

// GET - Fetch all products
export async function GET() {
  await connection();

  const products = getAllProducts();

  return NextResponse.json(
    {
      success: true,
      count: products.length,
      data: products,
    },
    { status: 200 }
  );
}

// POST - Create a new product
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

    const newProduct = createProduct(validation.data);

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

    console.error("Error creating product:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
