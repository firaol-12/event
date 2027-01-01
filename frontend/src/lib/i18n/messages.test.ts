import { describe, expect, it } from "vitest";
import { messages, type MessageKey } from "./messages";
import { translate } from "./index";
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
// Parts of a sentence that one language needs and another doesn't (word order differs)
const mayBeEmpty = /^(hero\.title[13]|\w+\.panel[12])$/;
describe("translations", () => {
  const keys = Object.keys(messages.en) as MessageKey[];
  for (const lang of ["am", "om"] as const) {
    it(`${lang} has every key, with the same {placeholders} as English`, () => {
      for (const k of keys) {
        const s = messages[lang][k];
        expect(typeof s, k).toBe("string");
        if (!mayBeEmpty.test(k)) expect(s.trim().length, k).toBeGreaterThan(0);
        expect(vars(s), k).toEqual(vars(messages.en[k]));
      }
    });
  }
  it("fills placeholders", () => {
    expect(translate("en", "events.count", { n: 14 })).toBe("14 events");
    expect(translate("om", "events.count", { n: 14 })).toBe("Taateewwan 14");
  });
});
