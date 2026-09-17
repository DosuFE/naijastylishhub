import { describe, expect, it } from "vitest";

import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/schemas/auth.schema";

const validRegisterInput = {
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada@example.com",
  phone: "",
  password: "Ankara2026!",
  confirmPassword: "Ankara2026!",
};

describe("auth.schema loginSchema", () => {
  it("accepts valid login credentials", () => {
    const parsed = loginSchema.safeParse({
      email: "buyer@example.com",
      password: "Ankara2026!",
    });

    expect(parsed.success).toBe(true);
  });

  it("requires a valid email", () => {
    const parsed = loginSchema.safeParse({
      email: "",
      password: "Ankara2026!",
    });

    expect(parsed.success).toBe(false);
  });

  it("requires a password of at least 8 characters", () => {
    const parsed = loginSchema.safeParse({
      email: "buyer@example.com",
      password: "short",
    });

    expect(parsed.success).toBe(false);
  });
});

describe("auth.schema registerSchema", () => {
  it("accepts valid registration details", () => {
    const parsed = registerSchema.safeParse(validRegisterInput);

    expect(parsed.success).toBe(true);
  });

  it("accepts an optional empty phone number", () => {
    const parsed = registerSchema.safeParse({
      ...validRegisterInput,
      phone: "",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const parsed = registerSchema.safeParse({
      ...validRegisterInput,
      confirmPassword: "Different2026!",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects weak passwords", () => {
    const parsed = registerSchema.safeParse({
      ...validRegisterInput,
      password: "alllowercase",
      confirmPassword: "alllowercase",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects invalid Nigerian phone numbers", () => {
    const parsed = registerSchema.safeParse({
      ...validRegisterInput,
      phone: "12345",
    });

    expect(parsed.success).toBe(false);
  });
});

describe("auth.schema forgotPasswordSchema", () => {
  it("accepts a valid email", () => {
    const parsed = forgotPasswordSchema.safeParse({
      email: "buyer@example.com",
    });

    expect(parsed.success).toBe(true);
  });

  it("requires a valid email", () => {
    const parsed = forgotPasswordSchema.safeParse({
      email: "not-an-email",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects emails longer than 255 characters", () => {
    const parsed = forgotPasswordSchema.safeParse({
      email: `${"a".repeat(250)}@example.com`,
    });

    expect(parsed.success).toBe(false);
  });
});

describe("auth.schema resetPasswordSchema", () => {
  it("accepts matching strong passwords", () => {
    const parsed = resetPasswordSchema.safeParse({
      newPassword: "Ankara2026!",
      confirmNewPassword: "Ankara2026!",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects mismatched confirmation passwords", () => {
    const parsed = resetPasswordSchema.safeParse({
      newPassword: "Ankara2026!",
      confirmNewPassword: "Different2026!",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects weak passwords", () => {
    const parsed = resetPasswordSchema.safeParse({
      newPassword: "alllowercase",
      confirmNewPassword: "alllowercase",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects passwords longer than 72 characters", () => {
    const parsed = resetPasswordSchema.safeParse({
      newPassword: `${"Aa1".repeat(25)}x`,
      confirmNewPassword: `${"Aa1".repeat(25)}x`,
    });

    expect(parsed.success).toBe(false);
  });
});
