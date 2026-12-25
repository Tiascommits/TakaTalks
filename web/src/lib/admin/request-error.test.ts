import { describe, expect, it } from "vitest";
import { adminErrorMessage } from "./request-error";

describe("adminErrorMessage", () => {
  it("blames the password only when the server did", () => {
    expect(adminErrorMessage("Invalid email or password")).toBe("Invalid email or password");
    for (const code of ["too_many_requests", "offline", "failed"]) {
      expect(adminErrorMessage(code)).not.toMatch(/password/i);
      expect(adminErrorMessage(code)).not.toBe(code);
    }
    expect(adminErrorMessage("too_many_requests")).toMatch(/15 minutes/);
    expect(adminErrorMessage("offline")).toMatch(/connection/i);
  });
});
