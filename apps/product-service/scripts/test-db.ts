
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Testing PostgreSQL database connection...");

  await prisma.$connect();

  console.log("Database connection successful!");

  const productCount = await prisma.product.count();

  console.log(`Total products: ${productCount}`);

  console.log("Prisma database connectivity test passed!");
}

main()
  .catch((error) => {
    console.error("Database connectivity test failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
