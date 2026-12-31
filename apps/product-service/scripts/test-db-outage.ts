
import "dotenv/config";

import { prisma } from "../src/lib/prisma";
import { mapPrismaError } from "../src/lib/prisma-error-handler";
import { handleApiError } from "../src/lib/error-handler";
import { queryProducts } from "../src/services/product-service";

async function testOperation(
  name: string,
  operation: () => Promise<unknown>
): Promise<boolean> {
  console.log(`\n--- ${name} ---`);

  try {
    await operation();

    console.error(
      "FAIL: Database operation unexpectedly succeeded"
    );

    return false;
  } catch (error) {
    const mappedError = mapPrismaError(error);

    console.log("Mapped application error:", {
      name: mappedError?.name,
      statusCode: mappedError?.statusCode,
      code: mappedError?.code,
      message: mappedError?.message,
    });

    const response = handleApiError(error, {
      method: "GET",
      route: "/api/products",
    });

    const body = await response.json();

    console.log("HTTP status:", response.status);
    console.log("Response body:", JSON.stringify(body, null, 2));
    console.log(
      "Request ID:",
      response.headers.get("X-Request-ID")
    );

    const passed =
      response.status === 503 &&
      body.success === false &&
      body.error?.code === "DATABASE_UNAVAILABLE";

    console.log(
      passed
        ? "PASS: Database outage correctly classified"
        : "FAIL: Incorrect database outage classification"
    );

    return passed;
  }
}

async function main() {
  console.log("Testing database outage classification...");

  const databaseUrl = new URL(
    process.env.DATABASE_URL ?? ""
  );

  if (
    databaseUrl.hostname !== "127.0.0.1" ||
    databaseUrl.port !== "59999"
  ) {
    throw new Error(
      "Outage test requires the isolated test database URL"
    );
  }

  const simpleQueryPassed = await testOperation(
    "Simple database query",
    () => prisma.product.count()
  );

  const transactionPassed = await testOperation(
    "Database transaction",
    () =>
      prisma.$transaction([
        prisma.product.findMany({
          take: 10,
        }),
        prisma.product.count(),
      ])
  );

  const productQueryPassed = await testOperation(
  "Actual product service query",
  () =>
    queryProducts({
      sortBy: "id",
      sortOrder: "asc",
      page: 1,
      limit: 10,
    })
);

if (
  simpleQueryPassed &&
  transactionPassed &&
  productQueryPassed
) {    console.log("\nAll outage classification checks passed!");
  } else {
    console.error("\nOutage classification checks failed.");
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error("Outage diagnostic failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

