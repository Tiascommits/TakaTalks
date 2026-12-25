import { afterEach, describe, expect, it, vi } from "vitest";
import { postForErrorCode, requestErrorMessage } from "./request-error";

describe("requestErrorMessage", () => {
  it("tells a rate-limited person to wait, not just to retry", () => {
    expect(requestErrorMessage(429).en).toMatch(/wait a minute/i);
  });

  it("points at the fields when the server rejects the values", () => {
    expect(requestErrorMessage(400).en).toMatch(/check/i);
  });

  it("says what to do when the entry limit is reached", () => {
    expect(requestErrorMessage(409).en).toMatch(/delete/i);
  });

  it("blames the connection when the request never got an answer", () => {
    expect(requestErrorMessage(null).en).toMatch(/connection/i);
  });

  it("owns server failures and always has Bangla", () => {
    for (const status of [500, 503, 404, 429, 400, null]) {
      expect(requestErrorMessage(status).bn.length).toBeGreaterThan(0);
    }
    expect(requestErrorMessage(500).en).toMatch(/our side/i);
  });
});

describe("postForErrorCode", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("never throws, so a form can always unlock its button", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await postForErrorCode("/x", {})).toBe("offline");
    fetchMock.mockResolvedValueOnce(Response.json({ error: "too_soon" }, { status: 429 }));
    expect(await postForErrorCode("/x", {})).toBe("too_soon");
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 500 }));
    expect(await postForErrorCode("/x", {})).toBe("failed");
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    expect(await postForErrorCode("/x", {})).toBeNull();
  });
});
