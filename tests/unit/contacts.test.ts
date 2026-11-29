/**
 * Phone numbers from the phone's contact picker (src/lib/contacts.ts).
 */
import { describe, expect, it } from "vitest";
import { contactNumbers } from "@/lib/contacts";
import { storedForm } from "@/lib/data/find-people";

describe("contacts", () => {
  it("keeps the US numbers, once each, named after the first contact with them", () => {
    const numbers = contactNumbers([
      { name: "Mika Chen", phones: ["(202) 555-0101", "+1 202 555 0109"] },
      { name: "Sam Okafor", phones: ["+1-415-555-0102"] },
      { name: "Renée", phones: ["+44 20 7946 0958"] },
      { name: "Mika again", phones: ["202-555-0101"] },
    ]);
    expect([...numbers]).toEqual([
      ["+12025550101", "Mika Chen"],
      ["+12025550109", "Mika Chen"],
      ["+14155550102", "Sam Okafor"],
    ]);
  });

  it("are looked up in the form the database stores", () => {
    expect(storedForm("+12025550101")).toBe("12025550101");
    expect(storedForm("(202) 555-0101")).toBe("12025550101");
  });
});
