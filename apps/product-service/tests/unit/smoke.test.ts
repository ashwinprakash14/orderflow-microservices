import { describe, it, expect } from "vitest";

describe("Vitest environment", () => {
  it("should execute a basic assertion", () => {
    expect(2 + 3).toBe(5);
  });

  it("should calculate total inventory value", () => {
    // Arrange
    const price = 799;
    const stock = 50;

    // Act
    const inventoryValue = price * stock;

    // Assert
    expect(inventoryValue).toBe(39950);
  });

  it("should identify an out-of-stock product", () => {
    // Arrange
    const stock = 0;

    // Act
    const isInStock = stock > 0;

    // Assert
    expect(isInStock).toBe(false);
  });
});