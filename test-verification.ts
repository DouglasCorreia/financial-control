// Test file to verify TypeScript compilation and testing setup
// This should be picked up by Jest for testing

interface TestUser {
  id: string;
  name: string;
  email: string;
}

function createTestUser(id: string, name: string, email: string): TestUser {
  return { id, name, email };
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amount);
}

// Test function that should be picked up by Jest
export function testUserCreation() {
  const user = createTestUser("1", "Test User", "test@example.com");

  expect(user.id).toBe("1");
  expect(user.name).toBe("Test User");
  expect(user.email).toBe("test@example.com");

  return user;
}

export function testCurrencyFormatting() {
  expect(formatCurrency(1000)).toBe("R$\xa01.000,00");
  expect(formatCurrency(1500.5)).toBe("R$\xa01.500,50");
  expect(formatCurrency(0)).toBe("R$\xa00,00");
}

// Type guard for testing
type ApiResponse<T> = {
  data: T;
  success: boolean;
  error?: string;
};

function isSuccessfulResponse<T>(
  response: unknown
): response is ApiResponse<T> {
  return (
    typeof response === "object" &&
    response !== null &&
    "data" in response &&
    "success" in response &&
    response.success === true
  );
}

export { isSuccessfulResponse, type ApiResponse };

// Component prop types for testing
interface ButtonProps {
  variant?:
    "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  disabled?: boolean;
  onClick?: () => void;
}

export type { ButtonProps };

// Store types for testing
interface TestStoreState {
  count: number;
  increment: () => void;
  reset: () => void;
}

export const testStore: TestStoreState = {
  count: 0,
  increment: () => {
    testStore.count++;
  },
  reset: () => {
    testStore.count = 0;
  },
};

// Component test utilities
export const renderWithProviders = (component: React.ReactElement) => {
  // This would normally be a custom render function
  // For now, just return the component
  return component;
};

// Test constants
export const TEST_CONSTANTS = {
  VALID_EMAIL: "test@example.com",
  INVALID_EMAIL: "invalid-email",
  MIN_PASSWORD_LENGTH: 8,
  MAX_EXPENSE_NAME_LENGTH: 100,
} as const;

// Test helper functions
export function generateRandomId(): string {
  return Math.random().toString(36).substr(2, 9);
}

export function waitFor(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Test data factories
export const testDataFactories = {
  createUser: (overrides: Partial<TestUser> = {}) => ({
    id: generateRandomId(),
    name: "Test User",
    email: "test@example.com",
    ...overrides,
  }),

  createExpense: (
    overrides: Partial<{
      id: string;
      categoria_id: string;
      nome: string;
      valor: number;
      data_gasto: string;
    }> = {}
  ) => ({
    id: generateRandomId(),
    categoria_id: "test-category-id",
    nome: "Test Expense",
    valor: 100,
    data_gasto: "2024-01-01",
    ...overrides,
  }),
};

// Utility for testing async operations
export async function withTimeout<T>(
  promise: Promise<T>,
  timeout: number = 5000
): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("Test timed out")), timeout);
  });

  return Promise.race([promise, timeoutPromise]);
}

console.log("Test utilities loaded successfully");
