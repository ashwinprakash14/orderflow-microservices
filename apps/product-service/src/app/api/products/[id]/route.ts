
import { NextResponse, connection } from "next/server";
import {
  getProductById,
  updateProduct,
  deleteProduct,
} from "../../../../services/product-service";
import { validateProduct } from "../../../../validators/product-validator";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET - Fetch a product by ID
export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  await connection();

  const { id } = await params;

  const product = getProductById(id);

  if (!product) {
    return NextResponse.json(
      {
        success: false,
        message: "Product not found",
      },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: product,
    },
    { status: 200 }
  );
}

// PUT - Update an existing product
export async function PUT(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    const existingProduct = getProductById(id);

    if (!existingProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found",
        },
        { status: 404 }
      );
    }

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

    const updatedProduct = updateProduct(
      id,
      validation.data
    );

    if (!updatedProduct) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully",
        data: updatedProduct,
      },
      { status: 200 }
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

    console.error("Error updating product:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

// DELETE - Remove an existing product
export async function DELETE(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    const deleted = deleteProduct(id);

    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          message: "Product not found",
        },
        { status: 404 }
      );
    }

    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    console.error("Error deleting product:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
