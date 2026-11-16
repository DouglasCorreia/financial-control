// Test file for verification.ts utilities
import {
  createTestUser,
  formatCurrency,
  testUserCreation,
  testCurrencyFormatting,
  isSuccessfulResponse,
  type ApiResponse,
  ButtonProps,
  testStore,
  TEST_CONSTANTS,
  generateRandomId,
  waitFor,
  testDataFactories,
  withTimeout,
} from "./test-verification";

describe("Test Verification Utilities", () => {
  describe("User creation utilities", () => {
    test("createTestUser creates user with correct properties", () => {
      const user = createTestUser("1", "Test User", "test@example.com");

      expect(user.id).toBe("1");
      expect(user.name).toBe("Test User");
      expect(user.email).toBe("test@example.com");
    });

    test("testUserCreation function works correctly", () => {
      const user = testUserCreation();

      expect(user.id).toBe("1");
      expect(user.name).toBe("Test User");
      expect(user.email).toBe("test@example.com");
    });
  });

  describe("Currency formatting utilities", () => {
    test("formatCurrency formats Brazilian Real correctly", () => {
      expect(formatCurrency(1000)).toBe("R$1.000,00");
      expect(formatCurrency(1500.5)).toBe("R$1.500,50");
      expect(formatCurrency(0)).toBe("R$0,00");
    });

    test("testCurrencyFormatting function works correctly", () => {
      testCurrencyFormatting();
    });
  });

  describe("Type guard utilities", () => {
    test("isSuccessfulResponse correctly identifies success responses", () => {
      const successResponse: ApiResponse<{ message: string }> = {
        data: { message: "Success" },
        success: true,
      };

      const failureResponse = {
        data: null,
        success: false,
        error: "Something went wrong",
      };

      expect(isSuccessfulResponse(successResponse)).toBe(true);
      expect(isSuccessfulResponse(failureResponse)).toBe(false);
      expect(isSuccessfulResponse(null)).toBe(false);
      expect(isSuccessfulResponse({})).toBe(false);
    });
  });

  describe("Constants and types", () => {
    test("TEST_CONSTANTS contains expected values", () => {
      expect(TEST_CONSTANTS.VALID_EMAIL).toBe("test@example.com");
      expect(TEST_CONSTANTS.INVALID_EMAIL).toBe("invalid-email");
      expect(TEST_CONSTANTS.MIN_PASSWORD_LENGTH).toBe(8);
      expect(TEST_CONSTANTS.MAX_EXPENSE_NAME_LENGTH).toBe(100);
    });

    test("ButtonProps type is correctly exported", () => {
      const props: ButtonProps = {
        variant: "default",
        size: "default",
        disabled: false,
      };

      expect(props.variant).toBe("default");
      expect(props.size).toBe("default");
      expect(props.disabled).toBe(false);
    });
  });

  describe("Store utilities", () => {
    test("testStore can be used for state management", () => {
      expect(testStore.count).toBe(0);

      testStore.increment();
      expect(testStore.count).toBe(1);

      testStore.reset();
      expect(testStore.count).toBe(0);
    });
  });

  describe("Utility functions", () => {
    test("generateRandomId generates unique IDs", () => {
      const id1 = generateRandomId();
      const id2 = generateRandomId();

      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe("string");
      expect(id1.length).toBeGreaterThan(0);
    });

    test("testDataFactories creates test data", () => {
      const user = testDataFactories.createUser({
        id: "test-123",
        name: "Factory User",
        email: "factory@example.com",
      });

      expect(user.id).toBe("test-123");
      expect(user.name).toBe("Factory User");
      expect(user.email).toBe("factory@example.com");
    });

    test("withTimeout rejects on timeout", async () => {
      await expect(
        withTimeout(waitFor(100), 50) // 50ms timeout for 100ms operation
      ).rejects.toThrow("Test timed out");
    }, 10000); // Increase timeout for this test
  });
});

describe("Integration Tests", () => {
  test("all exported functions work together", () => {
    const user = createTestUser(
      "int-test",
      "Integration Test",
      "integration@test.com"
    );
    expect(user.id).toBe("int-test");

    const formatted = formatCurrency(5000);
    expect(formatted).toBe("R$5.000,00");

    const id = generateRandomId();
    expect(typeof id).toBe("string");

    expect(TEST_CONSTANTS.VALID_EMAIL).toContain("@");
  });
});
