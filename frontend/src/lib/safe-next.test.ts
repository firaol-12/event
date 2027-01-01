import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";
describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/tickets?new=1")).toBe("/tickets?new=1");
  });
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, undefined])(
    "falls back for %s",
    (v) => expect(safeNext(v, "/events")).toBe("/events"),
  );
});
