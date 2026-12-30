import { NextResponse, connection } from "next/server";

import {
  getProductById,
  updateProduct,
  deleteProduct,
} from "../../../../services/product-service";

import {
  handleApiError,
} from "../../../../lib/error-handler";

import {
  parseJsonBody,
} from "../../../../lib/parse-json-body";

import {
  validateSchema,
} from "../../../../lib/validate-schema";

import {
  updateProductSchema,
} from "../../../../validators/product-schema";

import {
  NotFoundError,
} from "../../../../errors/not-found-error";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// GET - Fetch a product by ID
export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    await connection();

    const { id } = await context.params;

    const product = await getProductById(id);

    if (!product) {
      throw new NotFoundError(
        "Product not found",
        "PRODUCT_NOT_FOUND"
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: product,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, {
      method: "GET",
      route: "/api/products/:id",
    });
  }
}

// PUT - Update an existing product
export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    // Check whether the product exists
    const existingProduct = await getProductById(id);

    if (!existingProduct) {
      throw new NotFoundError(
        "Product not found",
        "PRODUCT_NOT_FOUND"
      );
    }

    // Safely parse the request body
    const body = await parseJsonBody(request);

    // Validate the complete product update
    const data = validateSchema(
      updateProductSchema,
      body
    );

    // Update the product
    const updatedProduct = await updateProduct(
      id,
      data
    );

    if (!updatedProduct) {
      throw new NotFoundError(
        "Product not found",
        "PRODUCT_NOT_FOUND"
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
    return handleApiError(error, {
      method: "PUT",
      route: "/api/products/:id",
    });
  }
}

// DELETE - Remove an existing product
export async function DELETE(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    const deleted = await deleteProduct(id);

    if (!deleted) {
      throw new NotFoundError(
        "Product not found",
        "PRODUCT_NOT_FOUND"
      );
    }

    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    return handleApiError(error, {
      method: "DELETE",
      route: "/api/products/:id",
    });
  }
}