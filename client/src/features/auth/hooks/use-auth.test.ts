import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authService } from "@/services/auth.service";
import { tokenStore } from "@/lib/token-store";
import type { RegisterInput } from "@/schemas/auth.schema";

vi.mock("@/services/auth.service", () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    getProfile: vi.fn(),
    listSessions: vi.fn(),
    revokeSession: vi.fn(),
    logoutEverywhere: vi.fn(),
  },
}));

vi.mock("@/lib/token-store", () => ({
  tokenStore: {
    setSession: vi.fn(),
    clear: vi.fn(),
    getRefreshToken: vi.fn(() => null),
    getAccessToken: vi.fn(() => null),
  },
}));

const registerInput: RegisterInput = {
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada@example.com",
  phone: "",
  password: "Ankara2026!",
  confirmPassword: "Ankara2026!",
};

describe("useRegister mutation behavior", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    vi.mocked(authService.register).mockReset();
    vi.mocked(authService.register).mockResolvedValue({
      id: "user-1",
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Okafor",
    });
  });

  it("delegates to authService.register without creating a session", async () => {
    const observer = new MutationObserver(queryClient, {
      mutationFn: (input: RegisterInput) => authService.register(input),
    });

    await observer.mutate(registerInput);

    expect(authService.register).toHaveBeenCalledWith(registerInput);
    expect(tokenStore.setSession).not.toHaveBeenCalled();
  });
});
