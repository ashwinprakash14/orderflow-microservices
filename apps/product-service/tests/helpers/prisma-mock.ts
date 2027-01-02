
import { vi } from "vitest";

export const prismaMock = {
  product: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },

  $transaction: vi.fn(),
};

export function resetPrismaMock(): void {
  prismaMock.product.findMany.mockReset();
  prismaMock.product.count.mockReset();
  prismaMock.product.findUnique.mockReset();
  prismaMock.product.create.mockReset();
  prismaMock.product.update.mockReset();
  prismaMock.product.delete.mockReset();

  prismaMock.$transaction.mockReset();
}
