import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  verifyTurnstileToken,
} from "@/lib/rateLimit";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  delete process.env.TURNSTILE_REQUIRED;
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.restoreAllMocks();
});

describe("checkRateLimit (in-memory fallback)", () => {
  it("allows up to the limit then blocks", async () => {
    const key = `test-limit-${Date.now()}-${Math.random()}`;
    expect((await checkRateLimit(key, 2, 60)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60)).allowed).toBe(true);
    const third = await checkRateLimit(key, 2, 60);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it("resets after the window expires", async () => {
    const key = `test-reset-${Date.now()}-${Math.random()}`;
    const now = Date.now();
    const spy = vi.spyOn(Date, "now").mockReturnValue(now);
    await checkRateLimit(key, 1, 10);
    expect((await checkRateLimit(key, 1, 10)).allowed).toBe(false);
    spy.mockReturnValue(now + 11_000);
    expect((await checkRateLimit(key, 1, 10)).allowed).toBe(true);
  });
});

describe("getClientIp", () => {
  it("prefers platform-provided headers", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "1.1.1.1, 10.0.0.1",
      "x-real-ip": "2.2.2.2",
      "x-forwarded-for": "3.3.3.3, 4.4.4.4",
    });
    expect(getClientIp(headers)).toBe("1.1.1.1");
  });

  it("uses the right-most x-forwarded-for entry as fallback", () => {
    const headers = new Headers({
      "x-forwarded-for": "spoofed, 5.6.7.8",
    });
    expect(getClientIp(headers)).toBe("5.6.7.8");
  });

  it("returns unknown when no IP header exists", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("verifyTurnstileToken", () => {
  it("is optional when keys are missing and not required", async () => {
    await expect(verifyTurnstileToken(undefined, "1.1.1.1")).resolves.toBe(
      true
    );
  });

  it("fails closed when TURNSTILE_REQUIRED=true and keys are missing", async () => {
    process.env.TURNSTILE_REQUIRED = "true";
    await expect(verifyTurnstileToken("token", "1.1.1.1")).resolves.toBe(
      false
    );
  });

  it("rejects missing tokens when keys are configured", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "site";
    await expect(verifyTurnstileToken(undefined, "1.1.1.1")).resolves.toBe(
      false
    );
  });
});
