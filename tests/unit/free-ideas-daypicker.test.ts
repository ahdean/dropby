import { describe, expect, it } from "vitest";
import { quickDays } from "@/components/calendar/DayPicker";
import { ideaBlurb } from "@/lib/activities";

describe("day picker quick picks", () => {
  it("offers today, tomorrow, the coming weekend and a week on", () => {
    // Thursday 24 December 2026
    expect(quickDays("2026-12-24")).toEqual([
      { label: "Today", day: "2026-12-24" },
      { label: "Tomorrow", day: "2026-12-25" },
      { label: "This weekend", day: "2026-12-26" },
      { label: "Next week", day: "2026-12-31" },
    ]);
  });

  it("on a weekend, means the next one", () => {
    expect(quickDays("2026-12-26").find((q) => q.label === "Next weekend")?.day).toBe("2027-01-02"); // a Saturday
    expect(quickDays("2026-12-27").find((q) => q.label === "Next weekend")?.day).toBe("2027-01-02"); // a Sunday
  });
});

describe("the words under an idea on Free time", () => {
  it("say where it is, when it has a place", () => {
    expect(ideaBlurb({ title: "Jazz at the park", place: "Stern Grove, 19th Ave & Sloat Blvd" })).toBe("Stern Grove, 19th Ave & Sloat Blvd");
    expect(ideaBlurb({ title: "Tacos", place: "La Taqueria · https://maps.app.goo.gl/abc123" })).toBe("La Taqueria");
  });

  it("say what kind of thing it is and how long it takes, for one from the list", () => {
    expect(ideaBlurb({ title: "Brunch" })).toMatch(/^Food & drink · about \d/);
  });

  it("fall back to 'Your idea' for one of your own", () => {
    expect(ideaBlurb({ title: "Build a blanket fort" })).toBe("Your idea");
  });
});
