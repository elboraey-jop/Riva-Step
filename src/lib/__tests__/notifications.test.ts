import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/notifications";

describe("escapeHtml", () => {
  it("escapes HTML-sensitive characters", () => {
    expect(
      escapeHtml(`<img src=x onerror="alert('xss')">&`)
    ).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;"
    );
  });

  it("handles null and undefined", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
});
