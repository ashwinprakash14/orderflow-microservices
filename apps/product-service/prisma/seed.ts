
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { products } from "../src/data/products";

async function main() {
  console.log("Starting product database seeding...");

  await prisma.$transaction(
    products.map((product) =>
      prisma.product.upsert({
        where: {
          id: product.id,
        },
        update: {},
        create: product,
      })
    )
  );

  const totalProducts = await prisma.product.count();

  console.log("Product database seeding completed!");
  console.log(`Seed products processed: ${products.length}`);
  console.log(`Total products in database: ${totalProducts}`);
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
