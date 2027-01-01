import { describe, expect, it } from "vitest";
import { dayKey, formatPrice, formatTime, seatsLabel } from "./format";
describe("format", () => {
  it("uses Addis Ababa time, so late UTC evenings land on the next day", () => {
    // 22:30 UTC is 01:30 the next morning in Addis Ababa (UTC+3)
    expect(dayKey("2027-01-16T22:30:00Z")).toBe("2027-01-17");
    expect(formatTime("2027-01-16T16:00:00Z")).toBe("7:00 PM");
  });
  it("prices and seat labels", () => {
    expect(formatPrice(0, "ETB")).toBe("Free");
    expect(formatPrice(1500, "ETB")).toBe("1,500 ETB");
    expect(seatsLabel({ seatsLeft: 0, status: "published" })).toBe("Sold out");
    expect(seatsLabel({ seatsLeft: 4, status: "published" })).toBe("Only 4 left");
    expect(seatsLabel({ seatsLeft: 4, status: "completed" })).toBe("Ended");
  });
});
